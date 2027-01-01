'use strict';
// Free literature lookup for a recipe. Two fixed codes in, a fixed English query out: no user text,
// recipe or percentage can reach the public index. Answers are cached for a day.
const V=require('./public/evidence'),{articles}=require('./expert-open-research');
const DAY=864e5,MAX=120;
function createEvidence({search=articles,now=Date.now}={}){
 const cache=new Map(),flying=new Map();
 async function look(topic,why){
  const terms=V.query(topic,why);if(!terms)return null;
  const key=topic+'|'+(Object.hasOwn(V.STRESS,why||'')?why:''),hit=cache.get(key);if(hit&&hit.until>now())return hit.papers;
  if(flying.has(key))return flying.get(key);
  const job=(async()=>{
   let found=await search(terms);if(!found.length&&terms.length>2)found=await search(terms.slice(0,2));
   const papers=found.map(x=>({title:x.title,year:x.year,url:x.url,text:V.key(x.abstract)})).sort((a,z)=>!!z.text-!!a.text).slice(0,4);
   if(cache.size>=MAX)cache.delete(cache.keys().next().value);
   cache.set(key,{until:now()+(papers.length?DAY:DAY/24),papers});return papers;
  })().finally(()=>flying.delete(key));
  flying.set(key,job);return job;
 }
 return {look};
}
function mount(app,{limit,evidence=createEvidence()}){
 app.get('/api/mentor/evidence',limit,async(req,res)=>{
  res.set('Cache-Control','no-store');
  const topic=String(req.query.topic||''),why=String(req.query.why||'');
  if(!V.query(topic,why))return res.status(400).json({ok:false,error:'Konu geçersiz.'});
  try{res.json({ok:true,papers:await evidence.look(topic,why)})}catch(e){res.status(502).json({ok:false,indexes:e.states,error:'Makale dizinine şu an ulaşılamıyor. Hazır dayanaklar geçerli.'})}
 });
}
module.exports={createEvidence,mount};
