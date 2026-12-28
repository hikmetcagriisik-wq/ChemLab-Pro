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
 function reference(r,earlier){
  const samples=new Map(r.points.map(row=>[row[0],[]]));
  for(const old of earlier)for(const row of old.points){
   if(samples.has(row[0]))samples.get(row[0]).push({last:row});
  }
  return r.points.map(row=>({minute:row[0],bands:compare(row,samples.get(row[0]))}));
 }
 function analyze(r,history=[]){
  validate(r);
  const raw=prediction(r),cut=raw.elapsed,earlier=[],prior=[],excluded={other:0,open:0,time:0,missing:0};
  const runs=merge(history).sort((a,b)=>a.start-b.start);
  for(const old of runs){
   if(id(old)===id(r))continue;
   if(series(old)!==series(r)){excluded.other++;continue}
   if(!old.closed){excluded.open++;continue}
   if(finish(old)>=r.start){excluded.time++;continue}
   earlier.push(old);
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
  // An older advantage can mask a recent reversal. Compare the same pairs in both windows.
  const recent=paired.slice(-3),recentMae=mae(recent),recentCorrectedMae=mean(recent.map(x=>Math.abs(x.correctedError)));
  const degraded=recent.length===3&&recentCorrectedMae>=recentMae;
  const useHistory=learned!==null&&paired.length>=3&&correctedMae<pairedMae&&!degraded;
  const remaining=useHistory?learned:raw.remaining;
  const b=raw.brix;
  const projected=b?.count>=3&&b.steady&&remaining!==null&&remaining<=b.span?r.points.at(-1)[2]+b.rate*remaining:null;
  return {...raw,reference:reference(r,earlier),remaining,baseline:raw.remaining,learned,useHistory,eta:remaining===null?null:cut+remaining,
   brixEnd:valid(projected,2)?projected:null,bands,prior,excluded,n:scored.length,mae:mae(scored),
   bias:mean(scored.map(x=>x.error)),paired:paired.length,pairedMae,correctedMae,recentMae,recentCorrectedMae,degraded};
 }
 const api={analyze,validate,parse,merge,save,series,id,crossing,columns};
 if(typeof module==='object'&&module.exports){module.exports=api;return}
 const fmt=(v,d=2)=>Number.isFinite(v)?v.toLocaleString('tr-TR',{maximumFractionDigits:d}):'—';
 const minutes=v=>v===null?'—':v>0&&v<.1?'<0,1':fmt(v,1);
 const date=v=>new Date(v).toLocaleString('tr-TR',{dateStyle:'short',timeStyle:'short'});
 function chart(parent,r,a,i){
  const el=(tag,attrs,label)=>{
   const n=document.createElementNS('http://www.w3.org/2000/svg',tag);
   for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);
   if(label!==undefined)n.textContent=label;
   return n;
  };
  const svg=el('svg',{viewBox:'0 0 332 155',role:'img','aria-label':'Zamana karşı '+labels[i]+' ölçümleri. Değerler ölçüm listesinde.'});
  const draw=(...args)=>svg.append(el(...args));
  const p=r.points,main=i===axis[r.metric],t0=p[0][0],end=(main?a.eta:null)??a.elapsed;
  const refs=a.reference.map(x=>x.bands.find(b=>b.i===i));
  const values=p.map(x=>x[i]).filter(Number.isFinite).concat(main?[r.target]:[],refs.flatMap(b=>b?[b.low,b.high]:[]));
  const lo=Math.min(...values),hi=Math.max(...values);
  const x=t=>62+256*((t-t0)/(end-t0||1)),y=v=>120-96*((v-lo)/(hi-lo||1));
  const line=(x1,y1,x2,y2,stroke,dash='')=>draw('line',{x1,y1,x2,y2,stroke,'stroke-width':1.7,'stroke-dasharray':dash||'none'});
  const label=(x,y,text,anchor='end')=>draw('text',{x,y,fill:'currentColor','text-anchor':anchor,'font-size':parent.clientWidth<300?16:12},text);
  const short=v=>Math.abs(v)>=10000?v.toExponential(1):fmt(v);
  if(hi!==lo){label(56,28,short(hi));line(62,24,318,24,'currentColor','1 6')}
  label(56,124,short(lo));line(62,120,318,120,'currentColor','1 6');
  label(62,144,minutes(t0),'start');if(end>t0)label(320,144,minutes(end)+' dk');
  if(main){
   line(62,y(r.target),318,y(r.target),'#d58c20','5 4');
   if(a.eta!==null)line(x(a.elapsed),y(a.value),318,y(r.target),'#4099da','3 4');
  }
  p.forEach((row,j)=>{
   const b=refs[j],prev=p[j-1],at=x(row[0]);
   if(b){
    line(at,y(b.low),at,y(b.high),'#9982cd');
    line(at-6,y(b.median),at+6,y(b.median),'#9982cd');
   }
   if(row[i]===null)return;
   if(prev&&prev[i]!==null)line(x(prev[0]),y(prev[i]),at,y(row[i]),'#13ac96');
   draw('circle',{cx:at,cy:y(row[i]),r:3.3,fill:'#13ac96'});
  });
  parent.replaceChildren(svg);
  return 'Yeşil ölçüm'+(main?' · Sarı hedef '+fmt(r.target,4)+' '+r.unit+(a.eta===null?'':' · Mavi tahmin'):'')+
   (refs.some(Boolean)?' · Mor aralık ve ortanca (en az 3 parti)':'');
 }
 function mount(box,d,f,{add,section,btn,field,equipment,kg,read,write,download,review}){
  const scope=JSON.stringify([f.title,root.PilotReview.identity(d,f)]);
  const panel=section(box,'Parti takibi ve süre tahmini');
  panel.dataset.processCurve='1';panel.classList.add('processCurve');
  const form=p=>add(p,'div',null,'curveGrid');
  const text=(p,label)=>{const e=add(add(p,'label',label),'input');e.maxLength=64;return e};
  const select=(p,label)=>add(add(p,'label',label),'select');
  const options=(p,items)=>{p.replaceChildren();for(const [v,t] of Object.entries(items))add(p,'option',t).value=v};
  const clock=ms=>new Date(ms-new Date(ms).getTimezoneOffset()*60000).toISOString().slice(0,16);
  const cols=['dk','Renk','°Bx','°C','pH','Nem %'];
  const table=(p,titles,rows)=>{
   const node=add(p,'div',null,'curveTable');node.tabIndex=0;
   const t=add(node,'table'),tr=add(add(t,'thead'),'tr');
   for(const title of titles)add(tr,'th',title).scope='col';
   const body=add(t,'tbody');
   for(const row of rows){const line=add(body,'tr');for(const value of row)add(line,'td',value)}
  };
  const stageFor=()=>d.brief?.intent?.makeCaramel||/karamel/i.test(f.title)?'caramel':f.kind==='extraction_charge'?'extraction':'other';
  let base,rows=[],history=[],pending,dirty=false,serial=0;
  add(panel,'p','Aynı partiden zaman sırasıyla numune girin. Bu cihazdaki ölçümler modele gitmez. Yalnız kesikli işlemler için kullanın.');
  const nav=add(panel,'div',null,'curveNav'),pick=select(nav,'Bu reçetenin kayıtları');
  const open=btn(nav,'Partiyi aç',()=>restore()),fresh=btn(nav,'Yeni parti',()=>reset());
  const settings=section(panel,'Parti bilgileri');settings.open=true;
  const setup=form(settings),stage=select(setup,'İşlem'),batch=text(setup,'Parti kodu'),start=text(setup,'Parti başlangıcı');
  start.type='datetime-local';
  const line=text(setup,'Üretim hattı'),weight=field(setup,'Parti girişi kg',kg.input.value);
  line.value=equipment.value;
  const route=text(setup,'Proses sürümü'),method=text(setup,'Yöntem kodu'),metric=select(setup,'İzlenen özellik');
  const unit=select(setup,'Renk birimi'),target=field(setup,'Parti hedefi');
  const info=add(settings,'p','Proses sürümünü hammadde, koşul veya rota değişince yenileyin. Aynı cihaz, numune hazırlığı, seyreltme ve ölçüm bazına aynı yöntem kodunu verin. Hat ve kütle ilk açılışta tesis formundan alınır.');
  options(stage,stages);stage.value=stageFor();start.value=clock(Date.now());
  function refreshMetric(v){
   const keys={caramel:['strength'],concentration:['brix'],drying:['moisture']}[stage.value]||['strength','brix','moisture'];
   options(metric,Object.fromEntries(keys.map(k=>[k,labels[axis[k]]])));
   if(keys.includes(v))metric.value=v;
   const values=units[metric.value];options(unit,Object.fromEntries(values.map(x=>[x,x])));
   unit.parentElement.firstChild.textContent=metric.value==='strength'?'Renk birimi':'Hedef birimi';
   target.input.value='';
   info.textContent=info.textContent.split(' • ')[0]+(stage.value==='drying'?' • Kesikli numunede yaş bazda nem izlenir. Sürekli kurutucuda kalış süresi hesaplanmaz.':'');
  }
  refreshMetric();stage.onchange=()=>refreshMetric();metric.onchange=()=>refreshMetric(metric.value);
  const title=add(panel,'strong'),results=add(panel,'div',null,'curveReport');
  results.setAttribute('aria-live','polite');
  const entry=add(panel,'div'),cells=form(entry);
  const inputs=['Dakika','Renk gücü','Brix °Bx','Sıcaklık °C','Ölçülen pH','Nem %'].map(name=>field(cells,name));
  const commands=add(entry,'div',null,'curveNav');
  const append=btn(commands,'Ölçüm ekle',()=>apply([inputs.map(x=>x())]));
  append.classList.add('curveMain');
  const undo=btn(commands,'Son satırı çıkar',()=>{
   need(rows.length>(base?.points.length||0),'Kayıtlı satırlar korunur.');
   rows.pop();paint();
  });
  const csv=section(entry,'CSV ile ölçüm ekle');
  add(csv,'p','Sırasıyla dakika, renk gücü, Brix, °C, pH ve nem %. Boş ölçüm için iki ayıracı bitişik bırakın. Başlık isteğe bağlıdır.');
  add(csv,'code',columns);
  const source=add(add(csv,'label','Altı sütunlu CSV'),'input');source.type='file';source.accept='.csv,text/csv';
  const preview=add(csv,'div');
  const accept=btn(csv,'Satırları ekle',()=>{need(pending,'Önce dosyayı seçin.');apply(pending);csv.open=false});
  function cancel(){serial++;pending=null;source.value='';preview.replaceChildren();accept.disabled=true}
  cancel();
  source.onchange=async()=>{
   const file=source.files[0];cancel();const request=serial;
   if(!file)return;
   try{
    need(file.size>0&&file.size<=100000,'Dosya boş veya 100 KB sınırını aşıyor.');
    const data=await file.text();if(serial!==request||!panel.isConnected)return;
    const points=parse(data,metric.value);
    readings(rows.concat(points),metric.value);
    pending=points;add(preview,'p',points.length+' yeni ölçüm · İlk beş satırı ve birimleri kontrol edin.');
    table(preview,cols,points.slice(0,5).map(row=>row.map(v=>fmt(v,5))));
    accept.disabled=false;
   }catch(e){preview.textContent=e.message}
  };
  const log=section(panel,'Ölçüm listesi'),footer=add(panel,'div',null,'curveNav');
  const persist=btn(footer,'Partiyi sakla',()=>record(false)),close=btn(footer,'Partiyi kapat',()=>record(true));
  btn(footer,'Ölçümleri indir',()=>{
   need(rows.length,'Önce ölçüm girin.');
   download([columns,...rows.map(x=>x.join(';'))].join('\r\n'),'csv','text/csv');
  });
  const assess=review&&btn(footer,'Düzeltmeye aktar',()=>{
   need(base?.closed&&['strength','brix'].includes(base.metric),'Önce renk veya Brix partisini kapatın.');
   review(base);
  });
  const feedback=add(panel,'p');feedback.setAttribute('role','status');
  add(panel,'p','Yalnız saklanan ölçümler tesis yedeğine girer. Tahmin, durdurma emri veya kalite onayı vermez. Ürün ve proses kararını yetkili kişi doğrular.');
  function reload(){
   history=merge(read().processRuns).filter(x=>x.scope===scope).sort((a,b)=>b.start-a.start);
   options(pick,history.length?history.map(x=>x.batch+' · '+x.equipment+' · '+stages[x.stage]+(x.closed?' · Kapalı':' · Açık')):['Henüz parti yok']);
   open.disabled=pick.disabled=!history.length;
  }
  function current(points=rows){
   if(base)return {...base,points};
   return {scope,project:d.projectId||'local',revision:d.revisionId||'local',batch:batch.value.trim(),start:new Date(start.value).getTime(),
    route:route.value.trim(),stage:stage.value,method:method.value.trim(),equipment:line.value.trim(),kg:weight(),
    metric:metric.value,unit:unit.value,target:target(),points,closed:false};
  }
  const configured=()=>Array.from(setup.querySelectorAll('input,select'));
  const typing=()=>inputs.some(x=>x.input.value.trim())||pending;
  function canLeave(){return !((!base&&rows.length)||dirty||typing())||confirm('Saklanmamış girişler bırakılacak. Devam edilsin mi?')}
  function reset(){
   if(!canLeave())return;
   base=undefined;rows=[];batch.value='';start.value=clock(Date.now());settings.open=true;
   inputs.forEach(x=>x.input.value='');reload();paint();batch.focus();
  }
  function restore(){
   const r=history[Number(pick.value)];
   if(!r||!canLeave())return;
   const latest=merge(read().processRuns).find(x=>id(x)===id(r));
   if(!latest||latest.scope!==scope){reload();throw Error('Parti değişti. Güncel listeyi kontrol edin.')}
   base=latest;rows=latest.points.slice();
   stage.value=base.stage;refreshMetric(base.metric);unit.value=base.unit;target.input.value=base.target;
   batch.value=base.batch;line.value=base.equipment;weight.input.value=base.kg;
   route.value=base.route;method.value=base.method;start.value=clock(base.start);
   inputs.forEach(x=>x.input.value='');settings.open=false;paint();
  }
  function apply(extra){
   need(extra===pending?!inputs.some(x=>x.input.value.trim()):!pending,'Dosya ve tek satır girişini ayrı ekleyin.');
   need(!base?.closed,'Parti kapalı.');
   const next=rows.concat(extra);validate(current(next));
   need(finish(current(next))<=Date.now(),'Gelecekteki ölçüm kullanılamaz. Parti başlangıcını kontrol edin.');
   rows=next;inputs.forEach(x=>x.input.value='');settings.open=false;paint();
   results.scrollIntoView({block:'nearest'});
  }
  function record(closed){
   need(panel.isConnected&&!base?.closed,'Partiyi yeniden açın.');
   need(!typing(),'Bekleyen satırı önce ekleyin veya temizleyin.');
   const r=validate({...current(),closed});
   if(closed&&!confirm('Parti kapanınca yeni satır eklenemez. Kayıt geçmiş karşılaştırmasına girebilir. Kapatılsın mı?'))return;
   const book=read(),processRuns=save(book.processRuns,r,base);
   write({...book,processRuns});
   base=r;rows=r.points.slice();reload();pick.value=String(history.findIndex(x=>id(r)===id(x)));paint();
   feedback.textContent=closed?'Parti kapatıldı.':'Ölçümler bu cihazda saklandı.';
  }
  function report(r,a){
   const say=(s,warn=false)=>add(results,'p',s,warn?'curveWarn':null);
   const kpi=add(results,'div',null,'curveKpi');
   for(const [title,value] of [['Son ölçüm',fmt(a.value,4)+' '+r.unit],['Kalan',a.remaining===null?'—':'≈ '+minutes(a.remaining)+' dk'],['Hedef dakika',a.eta===null?'—':'≈ '+minutes(a.eta)]]){
    const cell=add(kpi,'div');add(cell,'span',title);add(cell,'strong',value);
   }
   if(a.reason)say(a.reason,true);
   if(a.eta!==null)say((a.useHistory?'Geçmiş hata düzeltmesi':'Doğrusal tahmin')+' · Yaklaşık '+date(r.start+Math.round(a.eta)*60000)+' · Son numuneden itibaren.');
   const choose=select(results,'Grafikte göster'),plot=add(results,'div'),legend=add(results,'p');
   options(choose,Object.fromEntries(labels.map((name,i)=>[i,name+' · '+(i===axis[r.metric]?r.unit:cols[i])])
    .filter(([i])=>i>0&&r.points.some(row=>row[i]!==null))));
   choose.value=String(axis[r.metric]);
   choose.onchange=()=>{legend.textContent=chart(plot,r,a,Number(choose.value))};
   choose.onchange();
   const speed=x=>fmt(x,5);
   if(a.obs){
    say('Ortalama hız '+speed(a.obs.rate)+' '+r.unit+'/dk · Son aralık '+speed(a.obs.recent)+' '+r.unit+'/dk');
    if(a.remaining!==null&&Math.abs(a.obs.recent)>Math.abs(a.obs.rate))say('Son aralık hızlandı. Hedef aşımı olasılığını yeni numuneyle kontrol edin.',true);
    if(a.remaining!==null&&Math.abs(a.obs.recent)<Math.abs(a.obs.rate))say('Son aralık yavaşladı. Hedefin gerisinde kalma riski var.',true);
   }
   if(a.colour&&r.metric!=='strength')say('Renk gücü değişimi '+speed(a.colour.rate)+' yöntem birimi/dk');
   if(a.brix)say('Brix değişimi '+speed(a.brix.rate)+' °Bx/dk'+(a.brixEnd===null?' · Hedefte Brix tahmini yok.':' · Hedefte ≈ '+fmt(a.brixEnd)+' °Bx'));
   const divergent=a.bands.filter(b=>b.outside);
   if(divergent.length)say('Geçmiş aralığının dışında · '+divergent.map(b=>b.name).join(', ')+'. Yöntem ve numune koşullarını kontrol edin. Geçmiş düzeltmesi kullanılmadı.',true);
   say(a.n?'Geriye dönük sınama · '+a.n+' parti · Doğrusal tahminin ortalama mutlak hatası '+minutes(a.mae)+' dk.':'Bu dakikada sınanabilir geçmiş parti yok. Hata payı bilinmiyor.');
   if(a.degraded&&a.learned!==null)say('Son üç sınamada düzeltme hata ortalamasını azaltmadı. Doğrusal tahmin kullanıldı. Proses değişikliğini kontrol edin.',true);
   if(a.n>0&&a.n<3)say('Bu örnek sayısı hata payını genellemek için yetersiz.');
   if(r.closed)say('Kapalı kayıttaki tahmin son ölçüm anının geriye dönük hesabıdır.');
   const stats=section(results,'Partiler ve tahmin hataları');
   const e=a.excluded;
   add(stats,'p',minutes(a.elapsed)+'. dakikada '+a.prior.length+' önceki kapalı parti. Dışarıda kalanlar · Farklı seri '+e.other+' · Açık '+e.open+' · Sonraki veya çakışan '+e.time+' · Aynı dakika yok '+e.missing+'.');
   add(stats,'p','Aynı reçete, proses, sürüm, hat, kütle, ölçüt, birim, hedef ve yöntem gerekir. Ölçülen aralıklar kontrol limiti değildir. Eksik ölçüm sıfır sayılmaz.');
   if(a.bands.length)table(stats,['Özellik','n','Alt','Ortanca','Üst','Şimdi'],a.bands.map(b=>[b.name,b.n,...[b.low,b.median,b.high,b.value].map(n=>fmt(n,4))]));
   else add(stats,'p','Sapma için aynı dakikada en az üç karşılaştırılabilir parti gerekir.');
   if(a.prior.length){
    add(stats,'p','İlk hedef geçişi dakika cinsinden verilir. İki örnek arasındaki geçiş yaklaşık değerdir. Hedefe ulaşmayan, önceden geçen veya öngörü yapılamayan parti hata ortalamasına girmez.');
    table(stats,['Parti','Doğrusal','Geçiş','Hata (dk)','Düzeltilmiş','Hata (dk)'],a.prior.map(b=>[b.batch,minutes(b.estimate),!b.label?'—':b.label.exact?minutes(b.label.at):'≈ '+minutes(b.label.at)+' ('+minutes(b.label.from)+'–'+minutes(b.label.to)+')',minutes(b.error),minutes(b.corrected),minutes(b.correctedError)]));
   }
   add(stats,'p','Tahmin eksi hedef geçişi · Ortalama hata '+minutes(a.bias)+' dk. İki yöntemin de sınandığı '+a.paired+' partide ortalama mutlak hata · Doğrusal '+minutes(a.pairedMae)+' dk · Düzeltilmiş '+minutes(a.correctedMae)+' dk.');
   if(a.paired>=3)add(stats,'p','Son üç ortak sınamada ortalama mutlak hata · Doğrusal '+minutes(a.recentMae)+' dk · Düzeltilmiş '+minutes(a.recentCorrectedMae)+' dk.');
   add(stats,'p','Önceki en az üç hatanın ortancası süre tahmininden çıkarılır. Bu düzeltme tüm ortak sınamalarda ve son üçünde daha düşük ortalama mutlak hata ve ölçülen süre içinde pozitif bir tahmin gerektirir. Geçmiş sonuç gelecekteki isabeti garanti etmez.');
   if(a.learned!==null)add(stats,'p','Kalan süre · Doğrusal '+minutes(a.baseline)+' dk · Geçmişle düzeltilmiş '+minutes(a.learned)+' dk.');
  }
  function paint(){
   cancel();feedback.textContent='';results.replaceChildren();panel.querySelectorAll('[role=alert]').forEach(n=>n.remove());
   dirty=rows.length>(base?.points.length||0);
   undo.disabled=persist.disabled=!dirty;close.disabled=!rows.length;
   configured().forEach(node=>node.disabled=!!base||!!rows.length);
   entry.hidden=persist.hidden=close.hidden=!!base?.closed;
   if(assess)assess.hidden=!base?.closed||!['strength','brix'].includes(base.metric);
   if(rows.length)cells.querySelectorAll('label').forEach((n,i)=>n.classList.toggle('curveCore',!i||axis[metric.value]===i));
   title.textContent=rows.length?batch.value+' · '+line.value+' · '+stages[stage.value]+' · '+(base?.closed?'Kapalı':dirty?'Saklanmadı':'Açık'):'İlk numune';
   log.replaceChildren();add(log,'summary','Ölçüm listesi · '+rows.length);
   if(rows.length){
    table(log,cols,rows.map(row=>row.map(v=>fmt(v,6))));
    try{const run=current();report(run,analyze(run,read().processRuns))}
    catch{feedback.textContent='Kayıtlar okunamadı. Tesis yedeğini kontrol edin.'}
   }
  }
  settings.addEventListener('input',cancel);
  btn(csv,'Dosyayı bırak',cancel);
  panel.addEventListener('toggle',()=>{
   if(!panel.open)return;
   if(!base&&!rows.length&&!line.value)line.value=equipment.value;
   try{reload()}catch{feedback.textContent='Proses defteri okunamadı. Kayıtlar korundu.'}
  });
  box.addEventListener('process-restored',()=>{reload();paint()});
  paint();
 }
 root.ProcessCurve={...api,mount};
})(globalThis);
