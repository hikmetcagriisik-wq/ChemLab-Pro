'use strict';
// What this factory knows about itself: the strength of its own raw materials and the numbers its own dryer and
// column really give. Pure functions. The panel keeps the record in the browser, nothing here goes to a server.
(function(root){
 const node=typeof module!=='undefined'&&module.exports;
 const C=node?require('./ingredient-catalog.js'):root.CLCatalog,G=node?require('./grades.js'):root.CLGrades,K=node?require('./colour-lab.js'):root.CLColourLab,L=node?require('./column-line.js'):root.CLColumn;
 const f=(v,d=2)=>Number(v).toLocaleString('tr-TR',{maximumFractionDigits:d}),pos=v=>typeof v==='number'&&Number.isFinite(v)&&v>0,need=(v,text)=>{if(!v)throw Error(text)};
 const text=(v,n=80)=>String(v??'').replace(/[\u0000-\u001f]/g,' ').trim().slice(0,n),has=(o,k)=>Object.hasOwn(o,k||'');
 const MATS=60,RUNS=300,LAST=5;
 const blank=()=>({v:1,mats:[],runs:[]}),unit=id=>G.RAW[id][2]==='CU'?'CU':'%';
 const choices=()=>Object.keys(G.RAW).map(id=>({id,name:C.get(id).name,unit:unit(id),typical:G.RAW[id][1],forms:[[G.RAW[id][1],G.RAW[id][0]],...(G.FORMS[id]||[])]})).sort((a,z)=>a.name.localeCompare(z.name,'tr'));

 /* ---------- raw materials ---------- */
 function material(x){
  need(has(G.RAW,x?.id),'Ham maddeyi listeden seçin.');need(pos(x.power),'Analiz belgesindeki renk gücünü yazın.');
  need(unit(x.id)==='%'?x.power<=100:x.power<=400000,unit(x.id)==='%'?'Yüzde 100’den büyük olamaz.':'Renk birimi gerçekçi değil.');
  const typical=G.RAW[x.id][1],far=x.power>typical*12||x.power<typical/12;
  return {id:x.id,power:x.power,lot:text(x.lot,40),date:/^\d{4}-\d{2}-\d{2}$/.test(x.date||'')?x.date:'',note:far?'Tipik değer '+G.amount(typical,G.RAW[x.id][2])+'. Birimi ve virgülü denetleyin.':''};
 }
 // The newest entry of a raw material is the one in use.
 function add(own,x){const m=material(x);return {...own,mats:[m,...own.mats.filter(y=>!(y.id===m.id&&y.lot===m.lot))].slice(0,MATS)}}
 const assay=own=>{const out={};for(const m of own.mats)if(!has(out,m.id))out[m.id]=m.power;return out};
 const label=m=>C.get(m.id).name+' · '+G.amount(m.power,G.RAW[m.id][2]);

 /* ---------- measured runs ---------- */
 const day=v=>/^\d{4}-\d{2}-\d{2}$/.test(v||'')?v:'';
 function run(x){
  if(x?.kind==='spray'){
   const r=K.powder({feedE1:x.feedE1,feedSolids:x.feedSolids,moisture:x.moisture??5,feedKg:x.feedKg,powderKg:x.powderKg,powderE1:x.powderE1});
   need(r.collected!==null&&r.kept!==null,'Besleme kilosu, çıkan toz ve tozun renk gücü gerekli.');need(r.level!=='stop'||r.kept<=105&&r.collected<=102,r.title+'. Ölçümü düzeltmeden kaydetmiyorum.');
   return {kind:'spray',date:day(x.date),collected:r.collected,kept:r.kept,say:'Toplama %'+f(r.collected,1)+', korunan renk %'+f(r.kept,1)+'.'};
  }
  need(x?.kind==='column','Sprey veya kolon seçin.');need(has(L.PIGMENTS,x.pigment),'Pigmenti seçin.');
  for(const [k,n] of [['rawKg','Ham madde miktarı'],['rawPower','Ham maddenin renk gücü'],['outKg','Konsantre miktarı'],['outPower','Konsantrenin renk gücü']])need(pos(x[k]),n+' sıfırdan büyük olmalı.');
  const recovery=x.outKg*x.outPower/(x.rawKg*x.rawPower)*100;need(recovery<=102,'Konsantrede ham maddedekinden çok renk görünüyor (%'+f(recovery,0)+'). İki ölçümde aynı yöntemi, aynı pH’ı ve aynı birimi kullanın.');
  return {kind:'column',pigment:x.pigment,date:day(x.date),recovery,say:L.PIGMENTS[x.pigment].name+' kazanımı %'+f(recovery,1)+'.'};
 }
 const record=(own,x)=>({...own,runs:[run(x),...own.runs].slice(0,RUNS)});
 const median=a=>{const v=a.slice().sort((x,y)=>x-y),m=v.length>>1;return v.length%2?v[m]:(v[m-1]+v[m])/2};
 // The middle of the last five runs: one odd batch must not move the plan.
 function learn(own){
  const s=own.runs.filter(r=>r.kind==='spray').slice(0,LAST),column={};
  for(const id of new Set(own.runs.filter(r=>r.kind==='column').map(r=>r.pigment))){const v=own.runs.filter(r=>r.kind==='column'&&r.pigment===id).slice(0,LAST);column[id]={n:v.length,recovery:median(v.map(r=>r.recovery))}}
  return {spray:s.length?{n:s.length,collected:median(s.map(r=>r.collected)),kept:median(s.map(r=>r.kept))}:null,column};
 }
 function valid(raw){
  const own=blank();if(!raw||typeof raw!=='object')return own;
  for(const m of Array.isArray(raw.mats)?raw.mats.slice(0,MATS):[])try{own.mats.push(material(m))}catch{/* an unreadable line is dropped */}
  for(const r of Array.isArray(raw.runs)?raw.runs.slice(0,RUNS):[]){
   if(r?.kind==='spray'&&pos(r.collected)&&r.collected<=102&&pos(r.kept)&&r.kept<=105)own.runs.push({kind:'spray',date:day(r.date),collected:r.collected,kept:r.kept,say:text(r.say,160)});
   else if(r?.kind==='column'&&has(L.PIGMENTS,r.pigment)&&pos(r.recovery)&&r.recovery<=102)own.runs.push({kind:'column',pigment:r.pigment,date:day(r.date),recovery:r.recovery,say:text(r.say,160)});
  }
  return own;
 }
 // What the design engine takes from the record.
 const forDesign=own=>({assay:assay(own),plant:learn(own)});

 /* ---------- where did this lot go ---------- */
 const fold=v=>C.fold(String(v??'')).replace(/\s+/g,' ').trim();
 function trace(files,word){
  const w=fold(word);need(w.length>=2,'En az iki harf veya rakam yazın.');const out=[];
  for(const d of files)for(const x of d.lots||[]){const where=[['no','ürün lotu'],['raw','ham madde lotu'],['to','müşteri']].filter(([k])=>fold(x[k]).includes(w)).map(k=>k[1]);if(where.length)out.push({file:d.id,title:d.title,no:x.no,type:x.type,raw:text(x.raw,160),to:text(x.to,160),at:x.at,kg:x.out,where})}
  return out;
 }

 /* ---------- one backup of everything on this device ---------- */
 const MINE=/^(chemlab|chemTrial|rd[A-Z])/,SECRET=/token|secret|password|parola|access/i;
 const keep=k=>MINE.test(k)&&!SECRET.test(k);
 const pack=entries=>({type:'chemlab-tam-yedek',v:1,at:new Date().toISOString(),data:Object.fromEntries(entries.filter(([k,v])=>keep(k)&&typeof v==='string'))});
 // Nothing is overwritten here: the plan says what is new, what is the same and what differs.
 function unpack(raw,current){
  need(raw?.type==='chemlab-tam-yedek'&&raw.data&&typeof raw.data==='object','Bu dosya ChemLab tam yedeği değil.');
  const add=[],differ=[];let same=0;for(const [k,v] of Object.entries(raw.data)){if(!keep(k)||typeof v!=='string')continue;const now=current(k);if(now===null||now===undefined)add.push([k,v]);else if(now===v)same++;else differ.push([k,v])}
  need(add.length+differ.length+same>0,'Yedekte okunabilir kayıt yok.');return {add,differ,same,at:text(raw.at,40)};
 }
 const api={blank,choices,unit,material,add,assay,label,run,record,learn,valid,forDesign,trace,pack,unpack};
 if(node)module.exports=api;else root.CLOwn=api;
})(globalThis);
