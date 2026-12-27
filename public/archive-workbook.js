'use strict';
// Read-only, bounded OOXML subset for local screening. Never evaluate cells,
// fetch relations, render workbook markup, or retain arbitrary worksheet columns.
(function(root){
 const local=typeof module==='object'&&module.exports?require('./archive-local'):root.ChemArchiveLocal;
 const labels={
  file:'Kitap açılamadı veya desteklenmiyor',duplicate:'Aynı dosya',hidden:'Gizli sayfa veya veri',
  size:'Boyut ya da satır sınırı',xml:'Sayfa yapısı veya hücre hatası',formula:'Formüllü girdi',
  header:'Açık yüzde sütunu yok',total:'Toplam satırı bulunamadı',base:'Toplam 1 veya 100 değil',
  ambiguous:'Birden fazla olası tablo',short:'İki pozitif satırdan az',cell:'Geçersiz ad veya oran',balance:'Satırlar %100 etmiyor'
 };
 const maxFile=8*1024**2,limit=4*1024**2;
 const bad=(reason='file')=>{throw new Error(reason)};
 const table=Uint32Array.from({length:256},(_,n)=>{
  for(let j=0;j<8;j++)n=n&1?0xedb88320^(n>>>1):n>>>1;
  return n;
 });
 function crc(data){
  let c=0xffffffff;
  for(const b of data)c=table[(c^b)&255]^(c>>>8);
  return (c^0xffffffff)>>>0;
 }
 const decoder=new TextDecoder('utf-8',{fatal:true});
 function directory(data,budget){
  const view=new DataView(data.buffer,data.byteOffset,data.length);
  const u16=i=>view.getUint16(i,true),u32=i=>view.getUint32(i,true);
  const entries=new Map();
  let end=data.length-22;
  for(;end>=Math.max(0,data.length-65557);end--)if(u32(end)===0x06054b50&&end+22+u16(end+20)===data.length)break;
  if(end<0||u32(end)!==0x06054b50||u32(end+4)||u16(end+8)!==u16(end+10)||u16(end+10)>4096)bad();
  const start=u32(end+16);let pos=start,remaining=32*1024**2;
  if(start+u32(end+12)!==end)bad();
  for(let i=0;i<u16(end+10);i++){
   if(pos+46>end||u32(pos)!==0x02014b50||u16(pos+34)!==0)bad();
   const n=u16(pos+28),name=decoder.decode(data.subarray(pos+46,pos+46+n));
   if(!name||entries.has(name)||/vbaProject\.bin$/i.test(name))bad();
   entries.set(name,pos);
   pos+=46+n+u16(pos+30)+u16(pos+32);
  }
  if(pos!==end)bad();
  async function read(name){
   const i=entries.get(name);
   if(i===undefined)bad();
   const h=u32(i+42),size=u32(i+24),length=u32(i+20),method=u16(i+10);
   if(h+30>start||u32(h)!==0x04034b50||u16(h+8)!==method||u16(i+8)!==u16(h+6)||(u16(i+8)&1)||![0,8].includes(method))bad();
   const a=h+30+u16(h+26),offset=a+u16(h+28);
   if(offset+length>start||decoder.decode(data.subarray(h+30,a))!==name)bad();
   if(size>limit||size>remaining||size>budget.bytes)bad('size');
   remaining-=size;budget.bytes-=size;
   let bytes=data.subarray(offset,offset+length);
   if(method===8){
    const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
    bytes=new Uint8Array(size);let p=0;
    while(true){
     const part=await reader.read();if(part.done)break;
     if(p+part.value.length>size){await reader.cancel();bad()}
     bytes.set(part.value,p);p+=part.value.length;
    }
    if(p!==size)bad();
   }
   if(bytes.length!==size||crc(bytes)!==u32(i+16))bad();
   const text=decoder.decode(bytes);
   if(/<!DOCTYPE|<!ENTITY/i.test(text))bad('xml');
   const doc=new DOMParser().parseFromString(text,'application/xml');
   if(doc.getElementsByTagNameNS('*','parsererror').length)bad('xml');
   return doc.documentElement;
  }
  return {read,has:k=>entries.has(k)};
 }
 const all=(node,tag)=>Array.from(node.getElementsByTagNameNS('*',tag));
 const attr=(n,k)=>n.getAttribute(k)||'';
 const visible=n=>!['true','1'].includes(attr(n,'hidden'));
 const content=node=>all(node,'t').filter(t=>!['rPh','phoneticPr'].includes(t.parentNode.localName)).map(t=>t.textContent).join('');
 function readSheet(doc,strings){
  if(doc.localName!=='worksheet'||all(doc,'sheetData').length!==1)bad('xml');
  if(all(doc,'col').some(n=>!visible(n)))bad('hidden');
  const rows=[],computed=new Set();let previous=0;
  for(const row of all(doc,'row')){
   const r=Number(attr(row,'r'));
   if(!Number.isInteger(r)||r<=previous||r>1048576)bad('xml');
   previous=r;
   const values=[];let last=-1;
   for(const c of all(row,'c')){
    const ref=/^([A-Z]{1,3})([1-9]\d*)$/.exec(attr(c,'r'));
    if(!ref||Number(ref[2])!==r)bad('xml');
    const col=[...ref[1]].reduce((v,x)=>26*v+x.charCodeAt(0)-64,0)-1;
    if(col<=last)bad('xml');last=col;
    const type=attr(c,'t'),formula=all(c,'f'),v=all(c,'v');
    if(v.length>1||formula.length>1||type==='e')bad('xml');
    if(!v.length&&!formula.length&&type!=='inlineStr')continue;
    if(col>=128||rows.length>=120)bad('size');
    if(!visible(row))bad('hidden');
    let value=v[0]?.textContent??'';
    if(formula.length){
     // Array/data table spill cells can have no formula node of their own.
     if(['array','dataTable'].includes(attr(formula[0],'t')))bad('formula');
     computed.add(rows.length+':'+col);
    }
    if(type==='s'){
     if(!/^\d+$/.test(value)||Number(value)>=strings.length)bad('xml');
     value=strings[Number(value)];
    }else if(type==='inlineStr')value=content(c);
    else if(type==='b'||type==='d')value='[tip]';
    else if(!['','n','str'].includes(type))bad('xml');
    if(value.length>32767)bad('size');
    values[col]=value;
   }
   if(values.length)rows.push(values);
  }
  return local.inspect(rows,false,computed);
 }
 async function book(data,budget,signal){
  const {has,read}=directory(data,budget);
  const workbook=await read('xl/workbook.xml'),relations=await read('xl/_rels/workbook.xml.rels');
  if(workbook.localName!=='workbook'||relations.localName!=='Relationships')bad();
  const list=all(workbook,'sheet'),map=new Map(),seen=new Set();
  if(!list.length||list.length>256)bad('size');
  for(const rel of all(relations,'Relationship')){
   const id=attr(rel,'Id');
   if(map.has(id))bad();
   map.set(id,rel);
  }
  const strings=has('xl/sharedStrings.xml')?all(await read('xl/sharedStrings.xml'),'si').map(content):[];
  const items=[];
  for(const s of list){
   signal?.throwIfAborted();
   const name=attr(s,'name');
   if(!name||name.length>64)bad();
   if(!['','visible'].includes(attr(s,'state'))){items.push({reason:'hidden'});continue}
   const id=Array.from(s.attributes).find(a=>a.localName==='id'&&a.prefix)?.value;
   const rel=map.get(id),path=rel&&attr(rel,'Target').replace(/^\/xl\//,'');
   if(!rel||!['','Internal'].includes(attr(rel,'TargetMode'))||!attr(rel,'Type').endsWith('/worksheet')||!/^worksheets\/[A-Za-z0-9_-]+\.xml$/.test(path)||seen.has(path)){
    items.push({name,reason:'xml'});continue;
   }
   seen.add(path);
   try{items.push({name,...readSheet(await read('xl/'+path),strings)})}
   catch(e){items.push({name,reason:Object.hasOwn(labels,e.message)?e.message:'xml'})}
  }
  return items;
 }
 async function scan(input,{signal,progress}={}){
  const files=Array.from(input).filter(f=>/\.xlsx$/i.test(f.name)&&!f.name.startsWith('~$'));
  if(!files.length||files.length>1500||files.reduce((t,f)=>t+f.size,0)>128*1024**2)bad('size');
  if(!root.crypto?.subtle||!root.DecompressionStream)bad('browser');
  const result={files:files.length,duplicates:0,unreadable:0,examined:0,tables:0,profiles:0,cached:0,reasons:{},issues:[],workbooks:[]};
  const seen=new Set(),budget={bytes:256*1024**2};
  function report(source,name,reason){
   result.reasons[reason]=(result.reasons[reason]||0)+1;
   result.issues.push({source,name,reason});
  }
  for(const [index,file] of files.entries()){
   progress?.(index,files.length);
   await new Promise(resolve=>setTimeout(resolve,0));
   signal?.throwIfAborted();
   const source=file.name.slice(0,256),sheets=[];
   let items;
   try{
    if(file.size>maxFile)bad('size');
    const data=new Uint8Array(await file.arrayBuffer());
    const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data))).join('.');
    if(seen.has(digest)){result.duplicates++;report(source,'','duplicate');continue}
    seen.add(digest);
    items=await book(data,budget,signal);
   }catch(e){
    signal?.throwIfAborted();
    result.unreadable++;report(source,'',e.message==='size'?'size':'file');continue;
   }
   for(const {name,reason,values,profile,cachedTotal} of items){
    if(++result.examined>6000)bad('size');
    if(reason){report(source,name||'',reason);continue}
    result.tables++;if(profile)result.profiles++;if(cachedTotal)result.cached++;
    sheets.push({name,cachedTotal,rows:[['Hammadde','%'],...values.map(({name,pct})=>[name,pct]),['Toplam',100]]});
   }
   if(sheets.length)result.workbooks.push({source,sheets});
   if(budget.bytes<=0)bad('size');
  }
  signal?.throwIfAborted();
  progress?.(files.length,files.length);
  return result;
 }
 const api={scan,labels,crc,directory};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.ChemArchiveWorkbook=api;
})(globalThis);
