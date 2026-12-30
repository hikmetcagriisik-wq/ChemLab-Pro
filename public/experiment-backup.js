'use strict';
(function(root){
 const node=typeof module==='object'&&module.exports;
 const projects=()=>node?require('./projects'):root.ChemProjects;
 const review=()=>node?require('./measurement-review'):root.MeasurementReview;
 const factory=()=>node?require('./factory-lab'):root.FactoryLab;
 const need=(ok,msg)=>{if(!ok)throw Error(msg)};
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const empty=()=>({version:1,records:[]});
 const labels={
  matched:'Numune ve kurutma kaydı eşleşti.',
  legacy:'Eski bağlantı · Kimlik ve reçete eşleşti. İlk içeriğin özeti yok.',
  missing:'Kurutma kaydı bulunamadı. Bağlı proje yedeğini açın.',
  ambiguous:'Birden fazla kurutma kaydı aynı kimliği taşıyor.',
  conflict:'Numune, pilot veya kurutma verisi uyuşmuyor.'
 };
 function readBook(data){
  const keys=['version','records','trials','trialReviews','machines','lotReferences','forecasts','processRuns','batchReviews','studies','profile','equipment'];
  need(data&&Object.keys(data).every(k=>keys.includes(k)),'Tesis yedeğinde tanınmayan alan var. Asıl defteri koruyun.');
  const book=factory().mergeBackup(empty(),data);
  if(data.profile!==undefined){
   need(data.profile&&typeof data.profile==='object'&&!Array.isArray(data.profile)&&Object.entries(data.profile).every(([k,v])=>
    ['capacity','litres','resolution'].includes(k)&&(v===null||Number.isFinite(v)&&v>=0)),'Tesis profili geçersiz.');
   book.profile=data.profile;
  }
  if(data.equipment!==undefined){
   need(typeof data.equipment==='string'&&data.equipment.length<=64,'Cihaz kodu geçersiz.');
   book.equipment=data.equipment;
  }
  return book;
 }
 // A second experiment can itself be the parent of another one. Resolve each
 // chain once and retain the original spray record, not the latest pilot result.
 function sources(rows){
  const index=new Map(rows.map(x=>[x.id,x])),byId=new Map();
  for(const row of rows){
   let x=row;
   const chain=[];
   while(x?.investigation?.kind==='trial'&&!byId.has(x.id)){
    chain.push(x);
    need(chain.length<=rows.length,'Tekrarlı deney bağlantısı.');
    x=index.get(x.investigation.source);
   }
   const ref=x?.investigation?.kind==='spray'?x:byId.get(x?.id)||null;
   if(x)byId.set(x.id,ref);
   for(const child of chain)byId.set(child.id,ref);
  }
  return byId;
 }
 function scopeMatches(row,source){
  const scope=JSON.parse(row.scope),parts=scope?.[14];
  return row.project===source.project&&row.revision===source.revision&&row.candidate===source.title&&
   scope[7]==='spray_feed'&&Array.isArray(parts)&&parts.length===source.rows.length&&
   source.rows.every(([name,form,pct],i)=>parts[i]?.[0]===name&&(parts[i][1]||'')===form&&parts[i][2]===pct);
 }
 async function resolve(rows,all){
  const direct=rows.filter(x=>x.investigation?.kind==='spray');
  const wanted=new Set(direct.map(x=>x.investigation.source)),hits=new Map(),checked=new Map();
  for(const raw of all){
   if(!Array.isArray(raw?.events))continue;
   for(const e of raw.events)if(wanted.has(e?.id)){
    if(!hits.has(e.id))hits.set(e.id,[]);
    hits.get(e.id).push(raw);
   }
  }
  const used=new Map(),results=new Map();
  for(const row of direct){
   const {source,pin,code}=row.investigation,found=hits.get(source)||[];
   if(found.length!==1){results.set(row.id,{state:found.length?'ambiguous':'missing'});continue}
   try{
    const raw=found[0];
    if(!checked.has(raw))checked.set(raw,projects().replay(raw));
    const p=checked.get(raw),run=p.events.find(e=>e.id===source);
    const sample=p.events.find(e=>e.id===run.sampleId&&e.type==='sample');
    need(sample&&run.type==='drying'&&run.studio&&scopeMatches(row,run.studio.source));
    need(review().forSpray(run.studio)?.codes.includes(code));
    if(pin){
     const actual=await review().sourcePin(p,run);
     need(['project','sample','hash'].every(k=>actual[k]===pin[k]));
    }
    results.set(row.id,{state:pin?'matched':'legacy',project:p.id,run,sample,otherScale:run.studio.source.batch!==row.kg});
    used.set(p.id,p);
   }catch{results.set(row.id,{state:'conflict'})}
  }
  const links=new Map();
  for(const [id,ref] of sources(rows))if(ref)links.set(id,results.get(ref.id));
  return {links,projects:[...used.values()],count:direct.length,legacy:[...results.values()].filter(x=>x.state==='legacy').length};
 }
 async function pack(data,all){
  const book=readBook(data);
  const checked=await resolve(book.trials||[],all);
  need(checked.count>0,'Henüz kurutmaya bağlı karşı deney yok. Ayrı proje veya tesis yedeğini kullanın.');
  for(const item of checked.links.values())need(item.project,labels[item.state]);
  return {v:1,book,projects:checked.projects};
 }
 async function prepare(file,current,local){
  need(file?.v===1&&Object.keys(file).length===3&&Array.isArray(file.projects)&&file.projects.length>0&&file.projects.length<=5000,
   'Bağlı deney yedeği geçersiz.');
  const incoming=await pack(file.book,file.projects);
  need(incoming.projects.length===file.projects.length,'Yedek, bağlantısı olmayan veya yinelenen bir proje içeriyor.');
  readBook(current);
  const book=factory().mergeBackup(current,incoming.book);
  for(const key of ['profile','equipment'])if(book[key]===undefined&&incoming.book[key]!==undefined)book[key]=incoming.book[key];
  const available=new Map(local.map(p=>[p.id,p])),changes=[];
  for(const after of incoming.projects){
   const raw=available.get(after.id),before=raw&&projects().replay(raw);
   if(before&&(same(before,after)||projects().canExtend(after,before)))continue;
   need(projects().canExtend(before,after),'Proje geçmişleri çakışıyor. Mevcut kayıtlar korundu.');
   changes.push({before,after});
   available.set(after.id,after);
  }
  const checked=await resolve(book.trials||[],[...available.values()]);
  for(const row of incoming.book.trials||[]){
   if(row.investigation?.kind!=='spray')continue;
   const item=checked.links.get(row.id);
   need(item?.project,'Cihazdaki kurutma kayıtları bu yedekle eşleşmiyor.');
  }
  // An incoming project must never make an existing, valid attachment ambiguous.
  for(const item of checked.links.values()){
   if(item.state==='ambiguous'||item.state==='conflict')throw Error('Mevcut bir deney bağlantısı çakışıyor.');
  }
  return {book,changes,added:(book.trials?.length||0)-(current.trials?.length||0),
   ledger:!same(readBook(current),readBook(book)),legacy:checked.legacy,projects:incoming.projects.length};
 }
 const api={resolve,prepare,pack,labels};
 if(node){module.exports=api;return}
 root.ExperimentBackup=api;
})(globalThis);
