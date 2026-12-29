'use strict';
// A model selects a local pointer. It cannot supply the quotation or the URL.
// A matching pointer proves text availability only, never scientific entailment.
(function(root){
 const readable=s=>s&&typeof s.id==='string'&&/^[A-Za-z][A-Za-z0-9_-]{0,39}$/.test(s.id)&&
  ['retrieved','fetched'].includes(s.liveStatus)&&s.citationStatus!=='excluded'&&
  typeof s.excerpt==='string'&&s.excerpt.trim().length>0;
 function index(sources){
  const result=new Map(),seen=new Set();
  for(const s of Array.isArray(sources)?sources:[]){
   if(!s)continue;
   if(seen.has(s.id))result.delete(s.id);
   else if(readable(s))result.set(s.id,s);
   seen.add(s.id);
  }
  return result;
 }
 function parts(source,limit){
  if(!readable(source))return [];
  const raw=source.excerpt.trim(),text=raw.slice(0,limit);
  const complete=raw.length<=limit?text:text.slice(0,Math.max(0,text.lastIndexOf('. '),text.lastIndexOf('? '),text.lastIndexOf('! '))+1);
  // Split only at sentence boundaries. Keep decimals, units and negative values intact.
  return complete.split(/(?<=[.!?])\s+(?=[\p{Lu}\d[(])/u).map(s=>s.trim())
   .filter(s=>s.length>=20&&s.length<=480&&!/\[[\w-]+:\d+\]/.test(s)).slice(0,12);
 }
 function annotate(sources,limit){
  const allowed=index(sources);
  return sources.filter(s=>s.citationStatus!=='excluded').map(s=>{
   const excerpt=typeof s.excerpt==='string'?s.excerpt.trim().slice(0,limit):'';
   if(!allowed.has(s.id))return {...s,excerpt};
   let next=0,offset=0,result='';
   for(const p of parts(s,limit)){
    const pos=excerpt.indexOf(p,offset);
    result+=excerpt.slice(offset,pos)+'['+s.id+':'+(++next)+'] '+p;
    offset=pos+p.length;
   }
   return {...s,excerpt:result+excerpt.slice(offset)};
  });
 }
 function resolve(key,ids,records,limit){
  const match=typeof key==='string'&&key.match(/^([A-Za-z][A-Za-z0-9_-]{0,39}):([1-9]|1[0-2])$/);
  if(!match||!Array.isArray(ids)||!ids.includes(match[1]))return null;
  const source=records.get(match[1]);
  if(!source||typeof source.url!=='string'||!/^https:\/\/[^/\s]+/i.test(source.url))return null;
  const text=parts(source,limit)[Number(match[2])-1];
  return text?{key,id:source.id,url:source.url,text}:null;
 }
 function lookup(trace,ids,sources,limit){
  if(!trace)return null;
  const book=index(sources),entry=resolve(trace.key,ids,book,limit);
  if(!entry||entry.url!==trace.url||entry.text!==trace.text||entry.id!==trace.id)return null;
  return {source:book.get(entry.id),text:entry.text,key:entry.key};
 }
 function render(host,trace,ids,sources,limit){
  const add=(p,tag,text)=>{const n=document.createElement(tag);n.textContent=text;p.append(n);return n};
  const row=lookup(trace,ids,sources,limit);
  if(!row){
   if(trace)add(host,'p','Metin bağlantısı doğrulanamadı. Kaynağı yeniden inceleyin.');
   return;
  }
  const {source:s,key,text}=row;
  const block=document.createElement('details');block.className='claimPassage';
  const kind=s.type==='regulatory'?'Mevzuat metni':s.type==='industry'?'Üretici sayfası':
   s.type==='chemical'?'Kimlik kaydı':s.liveStatus==='retrieved'?'Kayıt veya özet':
   s.passages>0?'Deney pasajı':'Alınan metin';
  add(block,'summary',kind+' · '+key);
  add(block,'blockquote',text);
  const link=add(block,'a',[s.title,s.year].filter(Boolean).join(' · ')||s.id);
  link.href=s.url;link.target='_blank';link.rel='noopener noreferrer';
  if(s.scope)add(block,'p',s.scope);
  add(block,'p','Modelin seçtiği bölüm. Matris, doz ve deney koşullarının bu talebe uyduğunu ayrıca kontrol edin.');
  host.append(block);
 }
 const api={index,annotate,resolve,lookup,render};
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.ClaimTrace=api;
})(globalThis);
