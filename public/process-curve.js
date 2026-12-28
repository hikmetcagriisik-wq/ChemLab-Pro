(function(root){
 'use strict';
 // An observation is [elapsed minutes, strength, Brix, Celsius, pH, wet-basis moisture].
 const labels=['Dakika','Renk gücü','Brix','Sıcaklık','pH','Nem'];
 const stages={caramel:'Karamel',extraction:'Ekstraksiyon',concentration:'Konsantrasyon',drying:'Kesikli kurutma',other:'Diğer kesikli proses'};
 const units={strength:['CU','E1%','A','Yöntem birimi'],brix:['°Bx'],moisture:['% yaş baz']};
 const axis={strength:1,brix:2,moisture:5};
 const columns='dakika;renk;brix;sicaklik;ph;nem';
 const need=(ok,reason)=>{if(!ok)throw Error(reason)};
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const code=v=>typeof v==='string'&&v===v.trim()&&v.length>=1&&v.length<=64&&!/[\u0000-\u001f]/.test(v);
 const valid=(n,i)=>Number.isFinite(n)&&n>=[0,0,0,-273.15,0,0][i]&&n<=[1000000,1e9,100,2000,14,100][i];
 const number=s=>{
  if(!s.trim())return null;
  need(/^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(s.trim()),'Yalnız sayısal ölçüm girin.');
  return Number(s.trim().replace(',','.'));
 };
 function readings(points,metric){
  need(Array.isArray(points)&&points.length&&points.length<=500,'Bir parti için 1–500 ölçüm girin.');
  points.forEach((row,j)=>{
   const prefix=(j+1)+'. satır · ';
   need(Array.isArray(row)&&row.length===6,prefix+'Altı sütun gerekiyor.');
   for(let i=0;i<6;i++){
    if(i&&i!==axis[metric]&&row[i]===null)continue;
    need(valid(row[i],i),prefix+labels[i]+' eksik veya sınır dışında.');
   }
   need(!j||row[0]>points[j-1][0],prefix+'Dakika önceki ölçümden büyük olmalı.');
  });
  return points;
 }
 function parse(text,metric){
  need(typeof text==='string'&&text.length<=100000&&Object.hasOwn(axis,metric),'CSV veya ölçüt geçersiz.');
  const lines=text.trim().split(/\r?\n/);
  if(lines[0].trim().toLowerCase()===columns)lines.shift();
  return readings(lines.map(line=>line.split(';').map(number)),metric);
 }
 const keys=['scope','stage','equipment','route','method','kg','metric','unit','target'];
 const fields=[...keys,'project','revision','batch','start','points','closed'];
 const series=r=>JSON.stringify(keys.map(k=>r[k]));
 const id=r=>JSON.stringify([r.equipment,r.stage,r.batch]);
 function validate(r){
  need(r&&same(Object.keys(r).sort(),fields.slice().sort()),'Parti şeması geçersiz.');
  need(typeof r.scope==='string'&&r.scope.length>0&&r.scope.length<=50000&&
   [r.batch,r.route,r.method,r.equipment].every(code),'Parti, hat, rota ve yöntem kodlarını kontrol edin.');
  need([r.project,r.revision].every(x=>typeof x==='string'&&x.length>0&&x.length<=200)&&
   Number.isSafeInteger(r.start)&&r.start>0&&r.start<=8640000000000000-6e10&&typeof r.closed==='boolean','Başlangıç tarihi veya sürüm geçersiz.');
  need(Number.isFinite(r.kg)&&r.kg>0&&r.kg<=1e8,'Giriş kütlesini kg olarak kontrol edin.');
  need(Object.hasOwn(stages,r.stage)&&Object.hasOwn(axis,r.metric)&&units[r.metric].includes(r.unit),'Proses, ölçüt veya birim geçersiz.');
  need(({caramel:'strength',concentration:'brix',drying:'moisture'}[r.stage]||r.metric)===r.metric,'Seçilen proses ile hedef farklı.');
  need(valid(r.target,axis[r.metric])&&(r.target>0||r.metric==='moisture'),'Hedef değeri kontrol edin.');
  readings(r.points,r.metric);
  return r;
 }
 // A saved series can only gain observations or close. Conflicting copies never replace it.
 function merge(existing=[],incoming=[]){
  const map=new Map();
  for(const list of [existing,incoming]){
   need(Array.isArray(list)&&list.length<=1000,'Proses defteri en çok 1000 parti alır.');
   const seen=new Set();
   for(const r of list){
    const k=id(validate(r)),old=map.get(k);
    need(!seen.has(k),'Aynı parti iki kez kayıtlı.');seen.add(k);
    if(!old){map.set(k,r);continue}
    const [a,b]=old.points.length<r.points.length||old.points.length===r.points.length&&!old.closed?[old,r]:[r,old];
    need(fields.every(x=>x==='points'||x==='closed'||a[x]===b[x])&&same(a.points,b.points.slice(0,a.points.length))&&
     (!a.closed||b.closed&&a.points.length===b.points.length),'Parti çakışması. Önceki ölçümler korundu.');
    map.set(k,b);
   }
  }
  need(map.size<=1000,'Proses defteri dolu. Kayıtları yedekleyin.');
  return [...map.values()];
 }
 function save(list,run,base,now=Date.now()){
  validate(run);
  const current=merge(list).find(x=>id(x)===id(run));
  need(!current?.closed&&same(current,base)&&(!base||id(base)===id(run)),'Parti kapalı, mevcut veya değişmiş. Kayıtlı partiyi yeniden açın.');
  need(finish(run)<=now,'İleri tarihli ölçüm kaydedilemez. Başlangıcı ve dakikayı kontrol edin.');
  return merge(list,[run]);
 }
 const finish=r=>r.start+60000*r.points.at(-1)[0];
 const slope=(a,b,i)=>(b[i]-a[i])/(b[0]-a[0]);
 function trend(p,i){
  const rows=p.filter(x=>x[i]!==null);
  if(rows.length<2||rows.at(-1)!==p.at(-1))return null;
  const rate=slope(rows[0],rows.at(-1),i),recent=slope(rows.at(-2),rows.at(-1),i);
  if(!Number.isFinite(rate)||!Number.isFinite(recent))return null;
  return {rate,recent,span:rows.at(-1)[0]-rows[0][0],count:rows.length,
   steady:rows.every((x,j)=>!j||Math.sign(x[i]-rows[j-1][i])===Math.sign(rate))};
 }
 function prediction(r){
  const p=r.points,i=axis[r.metric],last=p.at(-1),dir=i===5?-1:1;
  const obs=trend(p,i),gap=(r.target-last[i])*dir;
  const common={elapsed:last[0],value:last[i],obs,colour:trend(p,1),brix:trend(p,2)};
  function stop(reason){return {...common,reason,remaining:null}}
  if(gap<0)return stop('Hedef aşıldı. Aşırı ilerleme riski için numuneyi doğrulayın.');
  if(gap===0)return stop('Hedef son ölçümde görüldü. Bağımsız ölçümle doğrulayın.');
  if(p.some(x=>(x[i]-r.target)*dir>=0))return stop('Önceki hedef geçişinden sonra geri dönüş var. Ölçümü tekrarlayın.');
  if(p.length<3)return stop('Süre için en az üç ölçüm gerekiyor.');
  if(!obs?.steady||obs.rate*dir<=0)return stop('Durağan veya ters eğri. Eksik ilerleme ve yöntem farkını kontrol edin.');
  const remaining=gap/Math.abs(obs.rate);
  if(!(remaining>0&&remaining<=obs.span))return stop('Hedef ölçülen zaman ufkunun dışında. Yeni ölçüm alın.');
  return {...common,remaining};
 }
 function crossing(r){
  const i=axis[r.metric],dir=i===5?-1:1,p=r.points;
  const j=p.findIndex(row=>(row[i]-r.target)*dir>=0);
  if(j<=0)return null;
  const a=p[j-1],b=p[j];
  const exact=b[i]===r.target;
  return {at:exact?b[0]:a[0]+(b[0]-a[0])*((r.target-a[i])/(b[i]-a[i])),from:a[0],to:b[0],exact};
 }
 const median=xs=>{
  const nums=xs.slice().sort((a,b)=>a-b);
  return nums.length?(nums[Math.floor((nums.length-1)/2)]/2+nums[Math.floor(nums.length/2)]/2):null;
 };
 const mean=xs=>xs.length?xs.reduce((a,b)=>a+b,0)/xs.length:null;
 function compare(last,earlier){
  return labels.map((name,i)=>{
   if(!i||last[i]===null)return null;
   const vals=earlier.map(x=>x.last[i]).filter(v=>v!==null);
   if(vals.length<3)return null;
   const low=Math.min(...vals),high=Math.max(...vals),value=last[i];
   return {i,name,low,high,median:median(vals),value,n:vals.length,outside:value<low||value>high};
  }).filter(Boolean);
 }
 function calibrate(raw,earlier,bands){
  const errors=earlier.filter(x=>x.error!==null).map(x=>x.error);
  if(raw.remaining===null||errors.length<3||bands.some(b=>b.outside))return null;
  const remaining=raw.remaining-median(errors);
  return remaining>0&&remaining<=raw.obs.span?remaining:null;
 }
 function analyze(r,history=[]){
  validate(r);
  const raw=prediction(r),cut=raw.elapsed,prior=[],excluded={other:0,open:0,time:0,missing:0};
  const runs=merge(history).sort((a,b)=>a.start-b.start);
  for(const old of runs){
   if(id(old)===id(r))continue;
   if(series(old)!==series(r)){excluded.other++;continue}
   if(!old.closed){excluded.open++;continue}
   if(finish(old)>=r.start){excluded.time++;continue}
   // Always cut at the same observed minute. Never synthesize a point using the next sample.
   const prefix=old.points.filter(p=>p[0]<=cut),last=prefix.at(-1);
   if(!last||last[0]!==cut){excluded.missing++;continue}
   const before=prior.filter(x=>x.end<old.start);
   const forecast=prediction({...old,points:prefix});
   const learned=calibrate(forecast,before,compare(last,before));
   // Only now reveal the held-out endpoint. Preserve the sample bracket.
   const label=crossing(old),score=forecast.remaining!==null&&label&&label.at>cut;
   prior.push({batch:old.batch,end:finish(old),last,label,
    estimate:forecast.remaining===null?null:cut+forecast.remaining,
    error:score?cut+forecast.remaining-label.at:null,
    corrected:learned===null?null:cut+learned,
    correctedError:score&&learned!==null?cut+learned-label.at:null});
  }
  const bands=compare(r.points.at(-1),prior);
  const learned=calibrate(raw,prior,bands);
  const scored=prior.filter(x=>x.error!==null),paired=scored.filter(x=>x.correctedError!==null);
  const mae=xs=>mean(xs.map(x=>Math.abs(x.error)));
  const correctedMae=mean(paired.map(x=>Math.abs(x.correctedError))),pairedMae=mae(paired);
  const useHistory=learned!==null&&paired.length>=3&&correctedMae<pairedMae;
  const remaining=useHistory?learned:raw.remaining;
  const b=raw.brix;
  const projected=b?.count>=3&&b.steady&&remaining!==null&&remaining<=b.span?r.points.at(-1)[2]+b.rate*remaining:null;
  return {...raw,remaining,baseline:raw.remaining,learned,useHistory,eta:remaining===null?null:cut+remaining,
   brixEnd:valid(projected,2)?projected:null,bands,prior,excluded,n:scored.length,mae:mae(scored),
   bias:mean(scored.map(x=>x.error)),paired:paired.length,pairedMae,correctedMae};
 }
 const api={analyze,validate,parse,merge,save,series,id,crossing,columns};
 if(typeof module==='object'&&module.exports){module.exports=api;return}
 root.ProcessCurve=api;
})(globalThis);
