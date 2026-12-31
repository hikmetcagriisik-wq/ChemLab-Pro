'use strict';
(function(root){
 const need=(v,m)=>{if(!v)throw Error(m)};
 const stageMemory=()=>typeof module==='object'?require('./stage-memory'):root.StageMemory;
 const fmt=n=>Number.isFinite(n)?n.toLocaleString('tr-TR',{maximumSignificantDigits:7}):'bilinmiyor';
 const text=(s,n)=>typeof s==='string'&&s.trim().length&&s.length<=n&&!/[\u0000-\u001f]/.test(s);
 const modes={local:'Yerel tasarım',idea:'OpenAI fikri ve yerel reçete',ai:'OpenAI reçetesi',other:'Diğer tasarım'};
 const metrics={
  ph:['pH','pH',0,14],delta:['Renk farkı','ΔE',0,1000],temp:['Ürün sıcaklığı','°C',-273.15,1000],
  seconds:['İşlem süresi','s',0,1e9],viscosity:['Viskozite','mPa·s',0,1e12],haze:['Bulanıklık','NTU',0,1e9],
  active:['Aktif madde','mg/kg',0,1e6],moisture:['Nem','%',0,100],solids:['Kuru madde','%',0,100],
  water:['Su aktivitesi','aw',0,1],yield:['Kütle verimi','%',0,100],retention:['Renk retansiyonu','%',0,1e6]
 };
 const states={inside:'Aralığın içinde',outside:'Aralığın dışında',overlap:'Sınırla örtüşüyor',unknown:'Belirsizlik eksik'};
 const storage='chemlab.factory.v1';
 const read=()=>JSON.parse(localStorage.getItem(storage)||'{"version":1,"records":[]}');
 function identity(d,f){
  const t=d.brief?.intent||{},k=d.brief?.known||{};
  // Deliberately conservative. A changed process, proportion or target starts another series.
  const rows=f.rows.map(x=>[x.name,x.form??null,x.pct]);
  const process=(f.manufacturingSteps||[]).map(x=>typeof x==='string'?x:[x.step,x.settings,x.equipment]);
  return JSON.stringify([t.target,t.app,t.raw,t.phase,t.color,t.form,t.shade,f.kind,f.targetPhase,
   ...['batchKg','ph','temp','seconds','dosePct'].map(v=>k[v]??t.requested?.[v]??null),rows,process,
   // Older records have no commercial form. Their series key stays unchanged.
   ...(t.inputForm||t.outputLiquid?[[t.inputForm||null,!!t.outputLiquid]]:[])]);
 }
 function origin(d,f){
  if(d.ideaLink?.title===f.title&&d.ideaLink?.index===d.report.formulations.indexOf(f))return 'idea';
  if(f.localSupplement||d.status==='offline-pilot')return 'local';
  return d.providers?.length===1&&d.providers[0]==='openai'?'ai':'other';
 }
 function measure(x){
  need(x&&typeof x.metric==='string'&&Object.hasOwn(metrics,x.metric),'Ölçüm türünü seçin.');
  const [,unit,min,max]=metrics[x.metric];
  need(unit===x.unit,'Ölçüm birimi uyuşmuyor.');
  const {low,high,value,uncertainty:u}=x;
  need([low,high,value].every(n=>Number.isFinite(n)&&n>=min&&n<=max)&&low<=high,'Ölçüm ve alt–üst sınırları kontrol edin.');
  need(u===null||Number.isFinite(u)&&u>0&&u<=max-min,'Belirsizlik pozitif olmalı. Bilinmiyorsa boş bırakın.');
  return interval(value,u,low,high);
 }
 function interval(value,u,low,high){
  if(u===null)return 'unknown';
  const tol=8*Number.EPSILON*Math.max(1,Math.abs(value),Math.abs(low),Math.abs(high),u);
  if(value+u<low-tol||value-u>high+tol)return 'outside';
  return value-u>=low-tol&&value+u<=high+tol?'inside':'overlap';
 }
 function validate(x){
  need(x?.v===1&&text(x.id,64)&&typeof x.at==='string'&&Number.isFinite(Date.parse(x.at))&&
   new Date(x.at).toISOString()===x.at&&text(x.scope,60000)&&text(x.project,120)&&text(x.revision,120)&&
   typeof x.mode==='string'&&Object.hasOwn(modes,x.mode)&&text(x.method,100)&&text(x.sample,60)&&text(x.owner,48)&&
   text(x.test,720)&&Number.isFinite(x.kg)&&x.kg>0&&x.kg<=50000,'Deney kimliği, pilot kütlesi, yöntem, numune ve sorumlu rumuzu gerekli.');
  if(x.stagePlan!==undefined)stageMemory().validate(x);
  need(x.state===measure(x),'Deney sonucu ölçüm aralığıyla uyuşmuyor.');
  return x;
 }
 const key=x=>JSON.stringify([x.scope,x.kg,x.sample.normalize().toLocaleUpperCase('tr-TR'),x.metric,x.method.normalize().toLocaleUpperCase('tr-TR')]);
 function merge(existing=[],incoming=[]){
  need(Array.isArray(existing)&&Array.isArray(incoming)&&existing.length<=5000&&incoming.length<=5000,'Deney defteri sınırı aşıldı.');
  const byId=new Map(),seen=new Set();
  for(const x of [...existing,...incoming]){
   validate(x);
   if(byId.has(x.id)){
    need(JSON.stringify(byId.get(x.id))===JSON.stringify(x),'Deney kimliği çakıştı. Önceki kayıt korundu.');continue;
   }
   need(!seen.has(key(x)),'Bu numune ve yöntem kayıtlı. Tekrar ölçümü için ayrı numune kodu girin.');
   seen.add(key(x));byId.set(x.id,x);
  }
  need(byId.size<=5000,'En fazla 5000 deney kaydedilebilir.');
  const rows=[...byId.values()].sort((a,b)=>b.at.localeCompare(a.at));
  cases(rows);return rows;
 }
 const factors={sampling:'Numune hazırlığı',device:'Cihaz kontrolü',lot:'Lot incelemesi',execution:'Uygulama kontrolü',other:'Diğer inceleme'};
 const sameTest=(x,y)=>['scope','kg','test','metric','unit','method','low','high','project','revision','mode'].every(k=>x[k]===y[k]);
 const stamp=v=>typeof v==='string'&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString()===v;
 const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
 // A case is a chain of separate observations. A general passing sample never
 // cancels a deviation. Branches, dangling records and modified bounds stop import.
 function cases(rows,decisions=[]){
  need(Array.isArray(rows)&&rows.length<=5000&&Array.isArray(decisions)&&decisions.length<=10000,'Deney defteri sınırı aşıldı.');
  const byId=new Map(),next=new Map(),review=new Map(),reopened=new Map(),ids=new Set();
  for(const x of rows){
   validate(x);need(!byId.has(x.id),'Deney kimliği çakıştı.');
   byId.set(x.id,x);ids.add(x.id);
   if(x.candidate!==undefined)need(text(x.candidate,360),'Deney adayı geçersiz.');
   if(x.lot!==undefined)need(text(x.lot,60),'Lot rumuzu geçersiz.');
  }
  if(rows.some(x=>x.stagePlan!==undefined))stageMemory().consistency(rows);
  // A trial can carry an operator interpretation of a specific experiment.
  // Old books have no such entries. A detached interpretation invalidates the whole import.
  if(rows.some(x=>x.investigation!==undefined)){
   const review=typeof module==='object'?require('./measurement-review'):root.MeasurementReview;
   review.outcomes(rows);
  }
  for(const d of decisions){
   need(exact(d,['v','id','at','trialId','action','owner','reason'])&&d.v===1&&text(d.id,64)&&!ids.has(d.id)&&stamp(d.at)&&
    text(d.trialId,64)&&['review','reopen'].includes(d.action)&&text(d.owner,48)&&text(d.reason,400),'İnceleme kaydı geçersiz.');
   const x=byId.get(d.trialId),map=d.action==='review'?review:reopened;
   need(x?.retest&&x.state==='inside'&&d.at>=x.at&&!map.has(x.id),'İnceleme için aralık içinde yeni ölçüm gerekli.');
   ids.add(d.id);map.set(x.id,d);
  }
  for(const [id,d] of reopened)need(review.has(id)&&review.get(id).at<=d.at,'İnceleme henüz yapılmamış.');
  for(const x of rows){
   if(x.retest===undefined)continue;
   const r=x.retest;
   need(exact(r,['priorId','factor','change'])&&text(r.priorId,64)&&typeof r.factor==='string'&&Object.hasOwn(factors,r.factor)&&text(r.change,400),'Tekrar ölçüm bağlantısı geçersiz.');
   const prev=byId.get(r.priorId);
   need(prev&&prev.id!==x.id&&!next.has(prev.id)&&x.at>=prev.at&&sameTest(x,prev),'Ölçüm koşulları veya önceki numune uyuşmuyor.');
   need(!review.has(prev.id)||reopened.has(prev.id)&&reopened.get(prev.id).at<=x.at,'Kapatılmış incelemeyi önce yeniden açın.');
   if(r.factor==='lot')need(text(x.lot,60),'Lot incelemesi için lot rumuzu gerekli.');
   next.set(prev.id,x);
  }
  let linked=0;
  const results=[];
  for(const first of rows){
   if(first.retest||first.state!=='outside')continue;
   const chain=[first];let last=first;
   while(next.has(last.id)){
    last=next.get(last.id);chain.push(last);linked++;
   }
   const decision=review.get(last.id),undo=reopened.get(last.id);
   const stage=undo?'reopened':decision?'reviewed':last.state==='inside'?'awaiting':'open';
   results.push({first,last,chain,stage,decision,undo,reviews:chain.flatMap(x=>[review.get(x.id),reopened.get(x.id)].filter(Boolean))});
  }
  need(linked===next.size,'Tekrar ölçüm bir ilk sapmaya bağlanamadı.');
  return results.sort((a,b)=>b.last.at.localeCompare(a.last.at));
 }
 function mergeDecisions(rows,a=[],b=[]){
  need(Array.isArray(a)&&Array.isArray(b)&&a.length<=10000&&b.length<=10000,'İnceleme listesi geçersiz.');
  const map=new Map();
  for(const d of [...a,...b]){
   need(d&&typeof d==='object','İnceleme okunamadı.');
   if(map.has(d.id))need(JSON.stringify(d)===JSON.stringify(map.get(d.id)),'İnceleme kimliği çakıştı.');
   else map.set(d.id,d);
  }
  const result=[...map.values()].sort((a,b)=>String(b.at).localeCompare(String(a.at)));
  cases(rows,result);return result;
 }
 function records(data){
  need(data?.version===1&&Array.isArray(data.records),'Tesis defteri doğrulanamadı.');
  const rows=merge([],data.trials),decisions=mergeDecisions(rows,data.trialReviews);
  const forecasts=mergeForecasts(rows,data.forecasts);
  const issues=cases(rows,decisions);
  const references=reference.scan(rows,issues,data.lotReferences);
  return {rows,decisions,forecasts,issues,references};
 }
 function stats(rows,scope,kg,decisions=[]){
  const matched=rows.filter(x=>x.scope===scope&&x.kg===kg);
  const groups=new Map();
  for(const x of matched){
   validate(x);
   const k=seriesKey(x);
   if(!groups.has(k))groups.set(k,{project:x.project,revision:x.revision,lot:x.lot,mode:x.mode,metric:x.metric,method:x.method,low:x.low,high:x.high,test:x.test,inside:0,outside:0,overlap:0,unknown:0});
   groups.get(k)[x.state]++;
  }
  const issues=cases(rows,decisions).filter(item=>item.first.scope===scope&&item.first.kg===kg);
  const open=issues.filter(x=>x.stage!=='reviewed');
  return {groups:[...groups.values()],rows:matched,issues,open,failed:open.length,reviewed:issues.length-open.length};
 }
 const kgFor=d=>d.brief.basisSource==='pilot-selected'?d.brief.basisKg:d.brief.known?.batchKg??d.brief.intent?.requested?.batchKg??d.brief.basisKg;
 let snapshotRaw,book;
 function currentBook(){
  const raw=localStorage.getItem(storage);
  if(snapshotRaw!==raw||!book){
   book=records(raw===null?{version:1,records:[]}:JSON.parse(raw));snapshotRaw=raw;
  }
  return book;
 }
 function history(d,f,kg=kgFor(d)){
  try{
   const {rows,decisions}=currentBook();
   const scope=identity(d,f),subset=rows.filter(x=>x.scope===scope&&x.kg===kg);
   const ids=new Set(subset.map(x=>x.id));
   return stats(subset,scope,kg,decisions.filter(x=>ids.has(x.trialId)));
  }catch{return {groups:[],rows:[],failed:0,open:[],issues:[],unavailable:true}}
 }
 function hold(d,f,kg=kgFor(d)){
  for(const weight of new Set([kgFor(d),kg])){
   const h=history(d,f,weight);
   if(h.unavailable)return 'Deney defteri okunamadı. Yedeği doğrulayıp çalışmayı yeniden açın.';
   if(h.failed)return fmt(weight)+' kg · '+h.failed+' açık sapma. Deney sonucu ve performans bölümünde tekrar ölçümü inceleyin.';
  }
  return '';
 }
 function match(rd,intent,idea,known,failed=()=>false,specialists){
  need(intent&&idea?.decision==='test'&&/^P[1-9]\d?$/.test(idea.id),'İncelenebilir bir fikir seçin.');
  const d=rd.localReport(intent),index=Number(idea.id.slice(1))-1;
  d.brief.known={...intent.requested};
  for(const k of ['batchKg','ph','temp','seconds','dosePct']){
   need((known?.[k]??null)===(intent.requested?.[k]??null),'Model hedefi ile talep değişti. Yeni bir değerlendirme yapın.');
  }
  if(specialists)d.evidence.specialists=specialists;
  const a=rd.rankedOptions(d).find(a=>a.index===index);
  if(a?.doseCheck?.state==='blocked')throw Error(a.doseCheck.reason);
  need(a?.selectable&&a.f.balanced&&a.f.complete&&!a.f.feedOnly&&a.f.title===idea.title&&a.f.kind===idea.kind&&
   a.f.targetPhase===idea.phase&&!failed(d,a.f),'Pilot, faz veya deney geçmişi değişti. Bu fikir aktarılamadı.');
  // Keep only the route selected by the user. A different, rejected template must not
  // supply its generic process, quality targets or weighing table to this pilot.
  const f=a.f;
  d.report={...d.report,formulations:[f],process:f.manufacturingSteps||[],quality:f.quality||[],
   recommendation:f.reason,dosages:f.applicationDose?[f.applicationDose]:[],alternatives:[],
   parameters:[],summary:'Seçilen fikir için yerel pilot · 100 kg giriş bazında. Ölçüm ve saha doğrulaması gerekir.'};
  d.ideaLink={...idea,index:0};
  d.selectedRecipe=0;d.autoDraft=false;d.pilotQuestion=idea.trial;
  return d;
 }
 // Compare only like-for-like first measurements. Repeat observations are
 // reported separately; changing the sample after a miss cannot erase it.
 function performance(rows){
  const groups=new Map();
  const sorted=merge([],rows),roots=new Map();
  // Repeats belong to their original deviation even after a change of lot.
  for(const c of cases(sorted))for(const y of c.chain)roots.set(y.id,c.first);
  for(const x of sorted){
   const k=seriesKey(roots.get(x.id)||x);
   if(!groups.has(k))groups.set(k,{first:x,inside:0,outside:0,unknown:0,overlap:0,repeats:0});
   const g=groups.get(k);
   if(x.retest)g.repeats++;
   else{g[x.state]++;g.first=x}
  }
  return [...groups.values()].map(g=>{
   const definite=g.inside+g.outside;
   return {...g,definite,unresolved:g.unknown+g.overlap,share:definite?g.inside/definite:null};
  });
 }
 // A prediction is committed separately before its first measurement. It can
 // never be inferred from target limits or an existing observation on import.
 const seriesKey=x=>JSON.stringify([x.scope,x.kg,x.mode,x.project,x.revision,x.candidate,x.lot,x.metric,x.unit,x.method,x.test,x.low,x.high,x.stagePlan?.id]);
 const specimen=x=>JSON.stringify([x.scope,x.kg,x.sample.trim().normalize().toLocaleUpperCase('tr-TR'),x.metric]);
 const forecastFields=['v','id','at','scope','project','revision','mode','kg','candidate','method','sample','lot','owner','test','metric','unit','low','high','expected','tolerance','reference'];
 function prediction(x){
  need(exact(x,x?.stagePlan===undefined?forecastFields:[...forecastFields,'stagePlan'])&&text(x.candidate,360)&&text(x.lot,60)&&stamp(x.at)&&Date.parse(x.at)<=Date.now(),
   'Tahmin için aday, lot ve geçerli kayıt zamanı gerekli.');
  const probe={...x,value:x.expected,uncertainty:x.tolerance};
  need(x.tolerance!==null,'Tahmin için pozitif hata payı belirtin.');
  validate({...probe,state:measure(probe)});
  need(x.reference===null||text(x.reference,64),'Başvuru ölçümü geçersiz.');
 }
 function register(rows,x){
  prediction(x);
  need(!rows.some(y=>specimen(y)===specimen(x)),'Bu numunede ölçüm var. Tahmin için ölçülmemiş numune seçin.');
  // Compare to the last comparable first observation known at registration.
  const prior=rows.filter(y=>!y.retest&&y.at<x.at&&seriesKey(y)===seriesKey(x))
   .sort((a,b)=>b.at.localeCompare(a.at)||a.id.localeCompare(b.id))[0];
  return {...x,reference:prior?.id??null};
 }
 function mergeForecasts(rows,a=[],b=[]){
  need(Array.isArray(a)&&Array.isArray(b)&&a.length<=5000&&b.length<=5000,'Tahmin defteri sınırı aşıldı.');
  const map=new Map(),samples=new Map(),trials=new Map(rows.map(x=>[x.id,x]));
  for(const x of [...a,...b]){
   prediction(x);
   if(map.has(x.id)){
    need(JSON.stringify(map.get(x.id))===JSON.stringify(x),'Tahmin kimliği çakıştı. Önceki kayıt korundu.');continue;
   }
   need(!trials.has(x.id)&&!samples.has(specimen(x)),'Numune için önceden tahmin kaydedilmiş.');
   if(x.reference!==null){
    const y=trials.get(x.reference);
    need(y&&!y.retest&&y.at<x.at&&seriesKey(y)===seriesKey(x),'Tahminin başvuru ölçümü uyuşmuyor.');
   }
   map.set(x.id,x);samples.set(specimen(x),x);
  }
  need(map.size<=5000,'En fazla 5000 tahmin kaydedilebilir.');
  const seen=new Set();
  for(const y of rows){
   const x=samples.get(specimen(y));
   if(y.forecastId===undefined&&(!x||y.at>x.at&&x.method.trim().normalize().toLocaleUpperCase('tr-TR')!==y.method.trim().normalize().toLocaleUpperCase('tr-TR')))continue;
   need(x&&x.id===y.forecastId&&!y.retest&&!seen.has(x.id)&&x.at<y.at&&Date.parse(y.at)<=Date.now()&&
    x.sample===y.sample&&seriesKey(x)===seriesKey(y)&&JSON.stringify(x.stagePlan)===JSON.stringify(y.stagePlan),'Tahmin ile deney uyuşmuyor. Bekleyen tahmin üzerinden ölçümü girin.');
   seen.add(x.id);
  }
  if([...map.values()].some(x=>x.stagePlan!==undefined))stageMemory().consistency([...rows,...map.values()]);
  return [...map.values()].sort((a,b)=>b.at.localeCompare(a.at));
 }
 function observed(x,{value,uncertainty,owner,id,at}){
  prediction(x);
  const {expected,tolerance,reference,...context}=x;
  const y={...context,value,uncertainty,owner,id,at,forecastId:x.id};
  need(x.at<at&&Date.parse(at)<=Date.now(),'Ölçüm zamanı tahminden sonra olmalı.');
  return validate({...y,state:measure(y)});
 }
 function compareForecasts(rows,forecasts){
  const byId=new Map(rows.map(y=>[y.id,y])),pairs=new Map(rows.filter(y=>y.forecastId).map(y=>[y.forecastId,y]));
  const groups=new Map();
  for(const x of mergeForecasts(rows,forecasts)){
   const k=JSON.stringify([seriesKey(x),x.tolerance]);
   if(!groups.has(k))groups.set(k,{first:x,items:[],inside:0,outside:0,unknown:0,overlap:0,pending:0});
   const g=groups.get(k),y=pairs.get(x.id),prior=byId.get(x.reference);
   let state='pending',error=null;
   if(y){
    error=y.value-x.expected;
    // Compare the full uncertainty interval to the error band, which may
    // legitimately extend beyond the physical bounds of the measured property.
    state=interval(y.value,y.uncertainty,x.expected-x.tolerance,x.expected+x.tolerance);
   }
   g[state]++;g.items.push({x,y,prior,error,state});
  }
  return [...groups.values()].map(g=>{
   const done=g.items.filter(t=>t.y),paired=done.filter(t=>t.prior);
   const mean=(list,fn)=>list.length?list.reduce((a,t)=>a+fn(t),0)/list.length:null;
   return {...g,n:done.length,mae:mean(done,t=>Math.abs(t.error)),bias:mean(done,t=>t.error),
    paired:paired.length,pairedMae:mean(paired,t=>Math.abs(t.error)),referenceMae:mean(paired,t=>Math.abs(t.y.value-t.prior.value))};
  });
 }
 const createReference=typeof module==='object'?require('./lot-reference'):root.LotReference;
 const reference=createReference({need,text,stamp,exact,seriesKey,measure});
 // Pair each proposed check with its source. Only an exact project, version,
 // process, scale and attributed plan match can show a linked observation.
 function reviewTrials(panel,context,rows=[]){
  const c=panel?.decision,p=c?.peer;
  if(panel?.assessment?.state!=='test'||c?.state!=='test'||p?.version!==1||p.scope!=='technical'||
   p.incomplete!==false||!Array.isArray(p.records)||!p.records.length||p.records.length!==p.paired||
   p.requested!==p.paired||p.requested!==panel.requested-2||panel.completed!==panel.requested||
   !Array.isArray(panel.reviews)||!Array.isArray(rows)||!Array.isArray(c.tests)||
   !text(context?.project,120)||!text(context.revision,120)||!['idea','ai'].includes(context.mode))return [];
  const mapped=new Map(),roles=new Set();
  for(const r of p.records){
   const owner=panel.reviews.find(x=>x.role===r?.role);
   if(!owner||owner.status!=='completed'||!text(owner.label,100)||r.state!=='test'||
    roles.has(r.role)||r.finding!==owner.findings?.[0]||!text(r.finding,900))return [];
   roles.add(r.role);
   for(const [side,label] of [['audit','Denetçi'],['reply','Koordinatör']]){
    const check=r[side];
    if(check?.state!=='test'||check.role!==r.role||!text(check.reason,300)||!text(check.trial,300)||
     !c.tests.some(x=>x.text===check.trial))return [];
    const old=mapped.get(check.trial);
    const source={role:owner.label,by:label,reason:check.reason,finding:r.finding};
    if(old)old.sources.push(source);
    else mapped.set(check.trial,{test:owner.label+' · '+label+' · '+check.trial,trial:check.trial,sources:[source],samples:[]});
   }
  }
  const byTest=new Map([...mapped.values()].map(x=>[x.test,x]));
  for(const x of rows){
   const item=byTest.get(x.test);
   if(!item||x.scope!==context.scope||x.kg!==context.kg||x.mode!==context.mode||
    x.project!==context.project||x.revision!==context.revision||x.candidate!==context.candidate)continue;
   validate(x);item.samples.push(x);
  }
  return [...mapped.values()];
 }
 const api={reviewTrials,reference,register,mergeForecasts,compareForecasts,observed,measure,merge,stats,origin,identity,match,history,hold,cases,mergeDecisions,records,performance};
 if(typeof module==='object'&&module.exports){module.exports=api;return}
 const add=(p,tag,s,c)=>{const n=document.createElement(tag);if(c)n.className=c;if(s!=null)n.textContent=s;p.append(n);return n};
 const details=(p,s)=>{const el=add(p,'details',null,'expertMore');add(el,'summary',s);return el};
 function board(p,e){
  const panel=e?.specialists,c=panel?.decision;
  if(c?.version!==1)return;
  root.StudioJobs?.reviewStatus?.(p,panel.assessment);
  const names=roles=>roles.map(x=>panel.reviews.find(r=>r.role===x)?.label||x).join(' · ');
  const title=({test:'Doğrulama deneyleri',review:'Teknik inceleme gerekli',hold:'Teknik duruş'})[c.state];
  const section=details(p,title+' · '+panel.completed+'/'+panel.requested+' uzman sonucu');
  section.classList.add('rdDecision');section.open=c.state==='hold'||c.peer?.version===1&&c.state==='review';
  add(section,'p','OpenAI önerileri yerel kurallarla karşılaştırıldı. Belirtilen aralıklar ölçüm veya resmî sınır sayılmaz.');
  for(const h of c.holds){
   add(section,'strong',names(h.roles));
   add(section,'p',h.reason+' '+h.next,'rdHold');
  }
  if(c.peer?.version===1){
   const list=c.peer.records;
   const box=details(section,'Karşı inceleme · '+c.peer.paired+'/'+(c.peer.requested??list.length)+' eşleşme');
   box.classList.add('rdPeer');
   add(box,'p','İki teknik grubun öncelikli bulguları aynı modelin ayrı denetim ve koordinasyon çağrılarında incelendi. Eşleşme sayısı bilimsel doğruluk ölçmez.');
   if(c.peer.scope==='technical'){
    add(box,'p','Her seçili teknik rolün ilk bulgusu için iki yanıt aranır.');
    if(c.peer.missing?.length)add(box,'p','İlk bulgusu eksik · '+names(c.peer.missing),'rdHold');
   }else add(box,'p','Önceki sürümde yalnız öncelikli roller karşılaştırıldı.');
   for(const item of list){
    const cell=details(box,names([item.role])+' · '+({hold:'Duruş',review:'Açık kontrol',test:'Deney önerisi'})[item.state]);
    add(cell,'strong','İlk bulgu');
    add(cell,'p',item.finding);
    if(item.sourceIds.length)add(cell,'p','İlgili kaynak kayıtları · '+item.sourceIds.join(', ')+'. Bulguya doğrudan destek ayrıca incelenmeli.');
    for(const [label,x] of [['Denetçi',item.audit],['Koordinatör',item.reply]]){
     add(cell,'strong',label);
     add(cell,'p',x?x.reason:'Geçerli yanıt eksik.');
     if(x)add(cell,'p','Deney · '+x.trial);
    }
   }
  }
  for(const row of c.comparisons){
   const block=add(section,'div',null,'rdDecisionMetric');
   add(block,'strong',row.label+(row.target!=null?' · hedef '+fmt(row.target)+' '+row.unit:''));
   for(const x of row.list)add(block,'p',names([x.role])+' · '+fmt(x.low)+(x.low!==x.high?'–'+fmt(x.high):'')+' '+row.unit);
  }
  if(c.experiments.length){
   const trial=details(section,'Ayrı deney önerileri · '+c.experiments.length);
   for(const x of c.experiments)add(trial,'p',names([x.role])+' · '+({feed:'Besleme',preparation:'Preparat',application:'Son ürün'})[x.stage]+' · '+(metrics[x.metric]?.[0]||x.metric)+' · '+fmt(x.low)+'–'+fmt(x.high)+' '+x.unit);
  }
  if(c.gaps.length){
   const gaps=details(section,'Açık kontroller · '+c.gaps.length);
   for(const gap of c.gaps)add(gaps,'p',names([gap.role])+' · '+gap.reason);
  }
  if(c.tests.length){
   const plan=details(section,'Önerilen deneyler · '+c.tests.length);
   for(const x of c.tests){add(plan,'strong',names(x.roles));add(plan,'p',x.text)}
  }
 }
 function link(p,d){
  const item=d.ideaLink;
  if(!item)return;
  const box=add(p,'section',null,'rdIdeaLink');
  add(box,'small','OPENAI FİKRİ · YEREL REÇETE');
  add(box,'strong',item.title);
  add(box,'p',item.why);
  add(box,'p','Risk · '+item.risk);
  add(box,'p','İlk deney · '+item.trial);
  root.ClaimTrace?.render(box,item.trace,item.sourceIds,d.ideaSources,800);
  for(const s of d.ideaSources||[]){
   if(s.id===item.trace?.id&&root.ClaimTrace?.lookup(item.trace,item.sourceIds,d.ideaSources,800))continue;
   if(!item.sourceIds?.includes(s.id)||!/^https:\/\//.test(s.url))continue;
   const a=add(box,'a','Fikir kaynağı · '+s.id+' · '+s.title);a.href=s.url;a.target='_blank';a.rel='noopener noreferrer';
  }
 }
 const stageNames={open:'Tekrar ölçüm gerekli',awaiting:'İnceleme bekliyor',reviewed:'İncelendi',reopened:'Yeniden açıldı'};
 const watchers=new WeakMap();
 function update(){
  for(const node of document.querySelectorAll('[data-trial-watch]'))watchers.get(node)?.();
 }
 function watch(node,draw){
  node.dataset.trialWatch='1';watchers.set(node,draw);draw();
 }
 const notify=()=>root.dispatchEvent(new Event('chemlab-trials'));
 root.addEventListener('storage',e=>{if(!e.key||e.key===storage)update()});
 root.addEventListener('chemlab-trials',update);
 function flag(parent,d,f){
  const note=add(parent,'p',null,'rdTrialFlag');note.setAttribute('role','status');
  watch(note,()=>{
   const warning=hold(d,f);
   note.hidden=!warning;note.textContent=warning?'Yalnız inceleme · '+warning:'';
  });
 }
 const makeButton=(p,label,fn)=>{const b=add(p,'button',label,'btn');b.type='button';b.onclick=fn;return b};
 const field=(box,name,max=48,tag='input')=>{
  if(tag==='input'&&max>200)tag='textarea';
  const el=add(add(box,'label',name),tag);el.setAttribute('aria-label',name);
  if(tag==='textarea')el.rows=3;
  if(tag!=='select'){el.maxLength=max;el.autocomplete='off';el.spellcheck=false}
  return el;
 };
 function decimal(input){
  const s=input.value.trim();
  if(!s)return null;
  need(/^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(s),'Sayısal ölçüm girin.');
  return Number(s.replace(',','.'));
 }
 const reading=x=>fmt(x.value)+(x.uncertainty==null?' · ± bilinmiyor':' ± '+fmt(x.uncertainty))+' '+x.unit;
 function describe(parent,item){
  const {first,last,chain,reviews}=item;
  add(parent,'strong',metrics[first.metric][0]+' · '+first.method+' · '+fmt(first.kg)+' kg');
  add(parent,'p',first.test+' · Hedef '+fmt(first.low)+'–'+fmt(first.high)+' '+first.unit);
  for(const [n,row] of chain.entries()){
   const step=add(parent,'div',null,'trialPoint');
   add(step,'small',(n?'Tekrar '+n:'İlk sapma')+' · '+new Date(row.at).toLocaleString('tr-TR')+' · '+row.owner);
   add(step,'strong',row.sample+(row.lot?' / '+row.lot:'')+' · '+reading(row));
   add(step,'span',states[row.state]);
   if(row.retest)add(step,'p',factors[row.retest.factor]+' · '+row.retest.change);
   for(const r of reviews.filter(x=>x.trialId===row.id))add(step,'p',(r.action==='review'?'İncelendi':'Yeniden açıldı')+' · '+r.owner+' · '+new Date(r.at).toLocaleString('tr-TR')+' · '+r.reason);
  }
  if(last!==first)add(parent,'p','İlk ölçüme göre fark '+fmt(last.value-first.value)+' '+last.unit+'. Fark tek başına neden veya iyileşme kanıtı sayılmaz.');
 }
 function casePanel(parent,item,guard,refresh){
  const {first,last,stage}=item;
  const panel=details(parent,stageNames[stage]+' · '+first.sample+' · '+metrics[first.metric][0]);
  panel.classList.add('trialCase');panel.dataset.caseStage=stage;
  panel.addEventListener('toggle',()=>{
   if(!panel.open||panel.dataset.drawn)return;
   panel.dataset.drawn='1';
   describe(panel,item);
   const message=add(panel,'p');message.setAttribute('role','status');
   function commit(action){
    try{
     need(panel.isConnected&&guard(),'Çalışma veya oturum değişti. Pilotu yeniden açın.');
     const raw=localStorage.getItem(storage),data=JSON.parse(raw),actual=records(data).issues.find(x=>x.first.id===first.id);
     need(actual&&JSON.stringify(actual)===JSON.stringify(item),'Deney geçmişi değişti. Kayıtları yenileyin.');
     action(data);records(data);
     need(guard()&&raw===localStorage.getItem(storage),'Kayıt veya oturum değişti. Yenileyip tekrar inceleyin.');
     localStorage.setItem(storage,JSON.stringify(data));
     refresh();notify();
    }catch(e){message.textContent=e.message}
   }
   if(stage==='awaiting'||stage==='reviewed'){
    const undo=stage==='reviewed',box=add(panel,'div',null,'trialAction');
    add(box,'p',undo?'Yeniden açmak bu pilot için tekrar ölçüm gerektirir. Önceki inceleme korunur.':'Sonucu ve yöntemi kontrol edin. Bu karar yalnız cihazdaki deney uyarısını etkiler. Üretim veya kalite onayı vermez.');
    const who=field(box,'İnceleyen rumuzu'),why=field(box,'İnceleme gerekçesi',400);
    makeButton(box,undo?'Sapmayı yeniden aç':'İncelemeyi kaydet',()=>commit(data=>{
     const decision={v:1,id:crypto.randomUUID(),at:new Date().toISOString(),trialId:last.id,action:undo?'reopen':'review',owner:who.value.trim(),reason:why.value.trim()};
     need(decision.owner&&decision.reason,'İnceleyen rumuzu ve gerekçe gerekli.');
     need(confirm(undo?'Bu sapma yeniden açılsın mı?':'Bu ölçümün incelemesi kaydedilsin mi? Bu işlem üretim onayı vermez.'),'Karar kaydedilmedi.');
     data.trialReviews=mergeDecisions(data.trials,data.trialReviews,[decision]);
    }));
    if(undo)return;
   }
   const form=details(panel,'Yeni numuneyle tekrar ölç');form.classList.add('trialAction');
   add(form,'p','Aynı reçete, kütle, proses, yöntem ve sınırlar korunur. Hedef veya reçete değiştiyse ayrı pilot açın.');
   const factor=field(form,'Kontrol edilen etken',0,'select');
   factor.add(new Option('Etken seçin',''));
   for(const [id,label] of Object.entries(factors))factor.add(new Option(label,id));
   const change=field(form,'Yapılan kontrol veya düzeltme',400);
   const grid=add(form,'div',null,'plantRow');
   const sample=field(grid,'Yeni numune kodu',60),owner=field(grid,'Ölçen rumuzu'),lot=field(grid,'Yeni lot rumuzu',60);
   const value=field(grid,'Tekrar sonucu ('+first.unit+')',24),u=field(grid,'Tekrar belirsizliği ±',24);
   value.inputMode=u.inputMode='decimal';
   const outcome=add(form,'p');outcome.setAttribute('role','status');
   let checked='';
   function draft(){
    const {scope,kg,method,test,mode,metric,unit,low,high,project,revision}=first;
    const row={v:1,scope,kg,method,test,mode,metric,unit,low,high,project,revision,sample:sample.value.trim(),owner:owner.value.trim(),
     retest:{priorId:last.id,factor:factor.value,change:change.value.trim()},uncertainty:decimal(u),value:decimal(value)};
    if(first.candidate)row.candidate=first.candidate;
    if(lot.value.trim())row.lot=lot.value.trim();
    need(row.retest.factor&&row.retest.change,'Etkeni seçip değişikliği yazın.');
    row.state=measure(row);return row;
   }
   makeButton(form,'Tekrarı karşılaştır',()=>{
    invalidate();
    try{
     const x=draft();merge(read().trials,[{...x,id:crypto.randomUUID(),at:new Date().toISOString()}]);
     outcome.textContent=states[x.state]+' · '+reading(x)+(x.state==='inside'?' · Kaydettikten sonra inceleme gerekir.':' · Sapma açık kalır.');
     checked=JSON.stringify(x);save.disabled=false;
    }catch(e){outcome.textContent=e.message}
   });
   const save=makeButton(form,'Tekrarı kaydet',()=>commit(data=>{
    const x=draft();need(checked===JSON.stringify(x),'Alanlar değişti. Önce karşılaştırın.');
    data.trials=merge(data.trials,[{...x,id:crypto.randomUUID(),at:new Date().toISOString()}]);
   }));
   function invalidate(){checked='';save.disabled=true;outcome.textContent=''}
   form.oninput=invalidate;invalidate();
  });
  return panel;
 }
 const accuracy={inside:'Hata payı içinde',outside:'Hata payı dışında',overlap:'Sınırla örtüşüyor',unknown:'Belirsizlik eksik'};
 function forecastLog(parent,guard,refresh,context){
  const {rows,forecasts}=currentBook();
  const matches=x=>!context||['scope','mode','kg','project','revision','candidate'].every(k=>x[k]===context[k]);
  const selected=forecasts.filter(matches);
  if(!selected.length)return;
  const linked=new Set(rows.map(y=>y.forecastId));
  const pending=selected.filter(x=>!linked.has(x.id)).length;
  const panel=details(parent,'Tahmin ve ölçüm · '+(selected.length-pending)+' sonuç · '+pending+' bekliyor');
  panel.classList.add('forecastLog');
  panel.addEventListener('toggle',()=>{
   if(!panel.open||panel.dataset.drawn)return;
   panel.dataset.drawn='1';
   add(panel,'p','Tahmini mühendis girer. Tasarım kaynağı reçeteyi belirtir. Fark = ölçüm − tahmin. Her ilk ölçüm hata hesabına girer. Belirsizlik eksikse hata payına uyum açık kalır.');
   add(panel,'p','Tahminli ilk ölçüm '+(selected.length-pending)+' / '+rows.filter(y=>!y.retest&&matches(y)).length+'. Küçük ve seçilmiş seriler genellenemez.');
   const search=field(panel,'Tahminde numune, lot veya yöntem ara',80);
   const list=add(panel,'div');
   const groups=compareForecasts(rows,forecasts).filter(g=>matches(g.first)).sort((a,b)=>Number(!!b.pending)-Number(!!a.pending));
   let count=6;
   const next=makeButton(panel,'6 seri daha',()=>{count+=6;draw()});
   function draw(){
    list.replaceChildren();
    const q=search.value.trim().toLocaleLowerCase('tr-TR');
    const found=groups.filter(g=>g.items.some(({x})=>[x.sample,x.lot,x.method,x.candidate,x.project].join(' ').toLocaleLowerCase('tr-TR').includes(q)));
    next.hidden=found.length<=count;
    if(!found.length)add(list,'p','Eşleşen seri yok.');
    for(const g of found.slice(0,count)){
     const x=g.first,unit=' '+x.unit;
     const card=add(list,'div',null,'forecastCard');
     add(card,'small',modes[x.mode]+' · '+fmt(x.kg)+' kg');
     add(card,'strong',metrics[x.metric][0]+' · '+x.method+' · Lot '+x.lot);
     add(card,'span','Hedef '+fmt(x.low)+'–'+fmt(x.high)+unit+' · Tahmin payı ± '+fmt(x.tolerance)+unit);
     const detail=details(card,'Reçete ve deney planı');
     add(detail,'p',[x.candidate,x.project,x.revision,x.test].join(' · '));
     if(g.n){
      const strip=add(card,'div',null,'forecastStats');
      for(const [label,value] of [['Ort. mutlak hata',g.mae],['Ort. fark',g.bias]]){
       const cell=add(strip,'div');add(cell,'small',label);add(cell,'strong',fmt(value)+unit);
      }
      add(card,'span','Hata payı içinde '+g.inside+' · Dışında '+g.outside+' · Sınırda '+g.overlap+' · Belirsiz '+g.unknown);
      if(g.paired)add(card,'p',g.paired+' eşleşmede ortalama mutlak hata · Tahmin '+fmt(g.pairedMae)+unit+' · Önceki ölçüm '+fmt(g.referenceMae)+unit);
     }
     const hits=g.items.filter(({x})=>[x.sample,x.lot,x.method,x.candidate,x.project].join(' ').toLocaleLowerCase('tr-TR').includes(q));
     if(q)add(card,'small','Özet serinin tümüne aittir. Eşleşen numune '+hits.length);
     hits.sort((a,b)=>Number(!!a.y)-Number(!!b.y));
     const entries=add(card,'div');let n=0;
     const more=makeButton(card,'5 numune daha',()=>{
      for(const {x,y,prior,state,error} of hits.slice(n,n+5)){
       const block=add(entries,'div',null,'forecastReading');
       block.dataset.accuracy=state;
       add(block,'strong',x.sample+' · Tahmin '+fmt(x.expected)+unit);
       if(y){
        add(block,'span','Ölçüm '+reading(y)+' · Fark '+fmt(error)+unit);
        add(block,'strong',accuracy[state]);
        add(block,'span','Deney hedefi · '+states[y.state]);
       }
       if(prior)add(block,'small','Önceki ölçüm · '+prior.sample+' · '+reading(prior));
       const trace=details(block,'Kayıt bilgileri');
       for(const r of [x,y].filter(Boolean))add(trace,'p',(r===x?'Tahmin':'Ölçüm')+' · '+r.owner+' · '+new Date(r.at).toLocaleString('tr-TR'));
       if(!y)pendingReading(block,x,guard,refresh);
      }
      n+=5;more.hidden=n>=hits.length;
     });more.click();
    }
   }
   search.oninput=()=>{count=6;draw()};draw();
  });
 }
 function pendingReading(block,x,guard,refresh){
  const form=details(block,'Bekleyen tahmine ölçüm gir');
  const grid=add(form,'div',null,'plantRow');
  const value=field(grid,'İlk ölçüm ('+x.unit+')'),u=field(grid,'Ölçüm belirsizliği ±'),owner=field(grid,'Ölçen kişi rumuzu');
  value.inputMode=u.inputMode='decimal';
  add(form,'small','Belirsizlik bilinmiyorsa boş bırakın. Kaydettiğiniz ilk sonuç korunur.');
  const status=add(form,'p');status.setAttribute('role','status');
  makeButton(form,'İlk ölçümü kaydet',()=>{
   try{
    need(guard()&&form.isConnected,'Çalışma değişti. Kaydı yeniden açın.');
    const raw=localStorage.getItem(storage),data=read();
    need(records(data).forecasts.some(f=>JSON.stringify(f)===JSON.stringify(x))&&!data.trials?.some(t=>t.forecastId===x.id),'Tahmin veya ölçüm değişti. Yenileyin.');
    const y=observed(x,{value:decimal(value),uncertainty:decimal(u),owner:owner.value.trim(),id:crypto.randomUUID(),at:new Date().toISOString()});
    if(!confirm(x.sample+' · '+reading(y)+' ilk ölçüm olarak kaydedilsin mi?'))return;
    data.trials=merge(data.trials,[y]);records(data);
    need(guard()&&form.isConnected&&raw===localStorage.getItem(storage),'Kayıt değişti. Yenileyin.');
    localStorage.setItem(storage,JSON.stringify(data));
    refresh();notify();
   }catch(e){status.textContent=e.message}
  });
 }
 function lotBook(parent,context,guard,render){
  reference.panel(parent,context,guard,()=>{
   render();
   const panel=parent.querySelector('.lotBook');
   if(panel)panel.open=true;
  },{add,details,field,button:makeButton,decimal,fmt,reading,records,book:currentBook,storage,notify,states,metrics,modes,reference});
 }
 function lotHint(parent,d,f){
  const note=add(parent,'p',null,'lotHint');
  const context={scope:identity(d,f),kg:kgFor(d),candidate:f.title};
  watch(note,()=>{
   let n=0;
   try{n=currentBook().references.reviews.filter(r=>r.status==='active'&&reference.matches(r.first,context)).length}catch{}
   note.hidden=!n;
   note.textContent=n?n+' incelenmiş lot referansı · Deney sonucu ve performans bölümünde yeni lotu karşılaştırın.':'';
  });
 }
 function memory(parent,guard){
  const box=details(parent,'Deney hafızası');box.classList.add('trialMemory');box.id='trialMemory';
  const header=add(box,'div'),grid=add(box,'div',null,'plantRow');
  const filter=field(grid,'Sapma durumu',0,'select'),search=field(grid,'Numune veya proje ara',80);
  for(const [key,label] of Object.entries({active:'Açık sapmalar',awaiting:'İnceleme bekleyenler',reviewed:'İncelenenler',all:'Tüm sapmalar'}))filter.add(new Option(label,key));
  const list=add(box,'div');let count=10;
  const more=makeButton(box,'10 kayıt daha',()=>{count+=10;render()});
  const info=add(box,'p');info.setAttribute('role','status');
  const refresh=()=>{render();info.textContent='Deney defteri güncellendi. Eski ölçümler korundu.'};
  root.ExperimentBackup?.mount(box,guard,refresh);
  const linkedPanel=box.querySelector('.linkedBackup');
  if(linkedPanel)header.before(linkedPanel);
  function render(){
   list.replaceChildren();header.replaceChildren();more.hidden=true;
   if(!box.open)return;
   try{
    const {rows,issues}=currentBook();
    const active=issues.filter(i=>i.stage!=='reviewed').length;
    add(header,'strong',rows.length+' ölçüm · '+active+' açık sapma · '+(issues.length-active)+' incelendi');
    add(header,'p','Bu tarayıcıdaki tüm projeler. Kayıtlar özelliğe ve yönteme göre değerlendirilir. Toplamlar ürün veya model başarı oranı vermez.');
    const reopen=()=>{render();const el=header.querySelector('.forecastLog');if(el)el.open=true};
    forecastLog(header,guard,reopen);
    root.StageMemory?.history(header,rows,issues);
    experimentHistory(header,rows,null,guard);
    lotBook(header,null,guard,render);
    const summary=details(header,'Tasarım kaynağına göre ölçümler');
    for(const [mode,title] of Object.entries(modes)){
     const a=rows.filter(x=>x.mode===mode);
     if(!a.length)continue;
     const n=k=>a.filter(x=>x.state===k).length;
     add(summary,'strong',title+' · '+a.length+' ölçüm');
     add(summary,'p','İçinde '+n('inside')+' · Dışında '+n('outside')+' · Örtüşüyor '+n('overlap')+' · Eksik '+n('unknown')+' · Tekrar '+a.filter(x=>x.retest).length);
    }
    const performanceBox=details(header,'İlk ölçümlerde hedefe uyum');
    performanceBox.addEventListener('toggle',()=>{
     if(!performanceBox.open||performanceBox.dataset.drawn)return;
     performanceBox.dataset.drawn='1';
     add(performanceBox,'p','Aynı proje, sürüm, lot, tasarım kaynağı, reçete, koşul, kütle, yöntem, test ve sınırlar birlikte sayılır. Payda yalnız kesin sınıflanabilen ilk ölçümlerden oluşur. Lot ve numune temsilini ayrıca kontrol edin. Küçük seriler genellenemez.');
     const groups=performance(rows);
     let n=0;
     const results=add(performanceBox,'div');
     const show=makeButton(performanceBox,'10 seri daha',()=>{
      for(const g of groups.slice(n,n+10)){
       const x=g.first,card=add(results,'div',null,'trialStat');
       add(card,'strong',[x.candidate||x.project,modes[x.mode],fmt(x.kg)+' kg'].join(' · '));
       add(card,'p',[x.project,x.revision,'Lot '+(x.lot||'belirtilmedi')].join(' · '));
       add(card,'p',x.test+' · '+x.method+' · '+metrics[x.metric][0]+' · '+fmt(x.low)+'–'+fmt(x.high)+' '+x.unit);
       add(card,'p',g.share===null?'Kesin sınıflanmış ilk ölçüm yok.':'Aralıkta '+g.inside+' / '+g.definite+' · %'+(100*g.share).toLocaleString('tr-TR',{maximumFractionDigits:1}));
       add(card,'p','Dışında '+g.outside+' · Sınırda veya belirsiz '+g.unresolved+' · Ayrı tekrar '+g.repeats);
      }
      n+=10;show.hidden=n>=groups.length;
     });
     show.click();
     if(!groups.length)add(results,'p','Henüz deney kaydı yok.');
    });
    const q=search.value.trim().toLocaleLowerCase('tr-TR');
    const items=issues.filter(x=>(filter.value==='active'?x.stage!=='reviewed':filter.value==='all'||x.stage===filter.value)&&
     x.chain.some(r=>[r.project,r.sample,r.candidate,r.method,r.lot].join(' ').toLocaleLowerCase('tr-TR').includes(q)));
    if(!items.length)add(list,'p','Bu filtreyle eşleşen sapma bulunmadı.');
    for(const item of items.slice(0,count)){
     const x=item.first;
     add(list,'strong',[x.candidate||'Pilot',x.project,x.revision].join(' · '));
     casePanel(list,item,guard,refresh);
    }
    more.hidden=items.length<=count;
   }catch{add(list,'p','Deney defteri doğrulanamadı. Mevcut yedeği ayrı profilde kontrol edin.')}
  }
  box.ontoggle=render;
  watch(box,()=>{if(box.open)info.textContent='Deney defteri güncellendi. Güncel durum için kayıtları yenileyin.'});
  filter.onchange=search.oninput=()=>{count=10;render()};
  makeButton(box,'Kayıtları yenile',render);
  return box;
 }
 function trialPicker(article,panel,context,test,guard){
  const options=reviewTrials(panel,context);
  if(!options.length)return;
  const box=details(article,'Uzmanların deney önerileri');
  box.classList.add('rdTrialPicker');
  test.parentElement.before(box);
  const note=add(box,'p','Seçtiğiniz deney plana eklenir. Yöntemi, kabul sınırlarını ve ölçümü siz girin.');
  const select=field(box,'Öneriyi incele',40,'select');
  const body=add(box,'div'),status=add(box,'p');status.setAttribute('role','status');
  const choose=makeButton(box,'Deney planına aktar',()=>{
   const selected=options.find(x=>x.test===select.value);
   if(!selected||!guard()||!article.isConnected){status.textContent='Çalışma değişti. Pilotu yeniden açın.';return}
   if(test.value!==selected.test&&[...article.querySelectorAll('input')].some(n=>n.value.trim())){
    status.textContent='Açık ölçüm alanları korunuyor. Önce girdiğiniz verileri kaydedin veya temizleyin.';return;
   }
   if(![...test.options].some(o=>o.value===selected.test))test.add(new Option(selected.test,selected.test));
   test.value=selected.test;test.dispatchEvent(new Event('input',{bubbles:true}));test.dispatchEvent(new Event('change'));
   status.textContent='Deney seçildi. Ölçüm kaydedilmedi.';syncChoice();test.focus();
  });
  const syncChoice=()=>{
   const chosen=select.value===test.value;
   choose.textContent=chosen?'Planda seçili':'Deney planına aktar';
   choose.disabled=chosen||!select.value;
  };
  test.addEventListener('change',syncChoice);
  function paint(list){
   body.replaceChildren();status.textContent='';
   const item=list.find(x=>x.test===select.value);
   syncChoice();
   if(!item)return;
   add(body,'strong',item.trial);
   for(const s of item.sources){
    add(body,'p',s.role+' · '+s.by,'rdTrialSource');
    add(body,'p',s.finding);add(body,'p',s.reason);
   }
   add(body,'p',item.samples.length?'Bu sürümdeki ölçümler · '+item.samples.length:'Bu sürümde bu öneriyle eşleşen ölçüm yok.');
   for(const x of item.samples.slice(0,5))add(body,'p',[x.sample,x.lot||'Lot belirtilmedi',x.method,metrics[x.metric][0],fmt(x.value)+(x.uncertainty==null?'':' ± '+fmt(x.uncertainty))+' '+x.unit,states[x.state]].join(' · '));
   if(item.samples.length>5)add(body,'p','Diğer kayıtlar ölçüm geçmişinde.');
  }
  watch(box,()=>{
   const selected=select.value;select.replaceChildren();
   try{
    const list=reviewTrials(panel,context,currentBook().rows);
    const n=list.filter(x=>x.samples.length).length;
    box.querySelector('summary').textContent='Uzmanların deney önerileri · '+n+'/'+list.length+' ölçümle eşleşti';
    for(const item of list){
     const first=item.sources[0];
     select.add(new Option(first.role+' · '+first.by+(item.samples.length?' · '+item.samples.length+' kayıt':''),item.test));
    }
    if(list.some(x=>x.test===selected))select.value=selected;
    select.onchange=()=>paint(list);paint(list);
   }catch{
    paint([]);note.textContent='Deney defteri okunamadı. Yedeğinizi kontrol edin.';
   }
  });
 }
 const plans=new WeakMap();
 function attach(select,description,link,row){
  const plan=root.MeasurementReview.proposal(link,row);
  const choice=new Option(description,description);
  plans.set(choice,{link,plan,raw:localStorage.getItem(storage)});
  select.add(choice);choice.selected=true;
  select.dispatchEvent(new Event('input',{bubbles:true}));
  select.dispatchEvent(new Event('change',{bubbles:true}));
 }
 const linked=select=>plans.get(select.selectedOptions[0]);
 const pairText=item=>{
  const status={spray:'Başlangıç bir kurutma bulgusu. Sayısal fark hesaplanmadı.',
   unknown:'Belirsizlik eksik. Aralıklar karşılaştırılmadı.',overlap:'Ölçüm aralıkları örtüşüyor veya temas ediyor.',
   higher:'Yeni ölçüm aralığı daha yüksek.',lower:'Yeni ölçüm aralığı daha düşük.'};
  if(item.status==='different'){
   const labels={metric:'özellik',method:'yöntem',unit:'birim',lot:'lot',low:'alt sınır',high:'üst sınır'};
   return 'Karşılaştırılamadı. Farklı veya eksik alanlar · '+item.mismatch.map(k=>labels[k]).join(', ');
  }
  return status[item.status]+(item.delta===undefined?'':' Fark (yeni − ilk) '+fmt(item.delta)+' '+item.row.unit+'.');
 };
 function hypotheses(p,plan){
  add(p,'p','İlk hipotez · '+plan.hypothesis);
  add(p,'p','Karşı hipotez · '+plan.alternative);
  add(p,'p','Durdurma koşulu · '+plan.stop);
 }
 function experimentForm(article,test,forecast){
  const box=add(article,'div',null,'rdMeasureDesk experimentPlan');
  forecast.before(box);box.hidden=true;
  const info=add(box,'div');
  const verdict=field(box,'Deneyin yorumu',0,'select');
  verdict.add(new Option('Yorum seçin',''));
  for(const [key,label] of Object.entries(root.MeasurementReview?.verdicts||{}))verdict.add(new Option(label,key));
  const reason=field(box,'Gözlem ve gerekçe',400);
  const note=add(box,'p');
  test.addEventListener('change',()=>{
   const choice=linked(test);
   box.hidden=!choice;forecast.hidden=!!choice;
   info.replaceChildren();reason.value=verdict.value=note.textContent='';
   if(!choice)return;
   const {plan}=choice;
   add(info,'strong','Karşı deney · OpenAI önerisi');
   hypotheses(info,plan);
   const prior=plan.kind==='trial'?currentBook().rows.find(x=>x.id===plan.source):null;
   if(prior)add(info,'p','Başlangıç · '+[prior.sample,prior.method,prior.lot||'Lot eksik',reading(prior),'Hedef '+fmt(prior.low)+'–'+fmt(prior.high)].join(' · '));
   add(info,'p','Yeni numuneyi ve kendi yorumunuzu girin. Hedefe girmek bir hipotezi kanıtlamaz. Deney kaydı önceki sapmayı kapatmaz.');
  });
  article.addEventListener('input',()=>note.textContent='');
  return {
   trace(){
    const choice=linked(test);if(!choice)return {};
    need(choice.raw===localStorage.getItem(storage),'Deney defteri değişti. İncelemeyi güncel kayıtla tekrarlayın.');
    need(verdict.value&&reason.value.trim(),'Deneyin yorumunu seçin ve gözleminizi yazın.');
    return {investigation:{...choice.plan,verdict:verdict.value,reason:reason.value.trim().replace(/\s+/g,' ')}};
   },
   preview(x){
    if(!x.investigation)return;
    const rows=currentBook().rows;
    const draft={...x,id:crypto.randomUUID(),at:new Date().toISOString()};
    merge(rows,[draft]);
    note.textContent=pairText(root.MeasurementReview.compare(draft,new Map(rows.map(r=>[r.id,r]))));
   },
   finish(){
    if(!linked(test))return;
    test.selectedOptions[0].remove();test.selectedIndex=0;test.dispatchEvent(new Event('change'));
   }
  };
 }
 function experimentHistory(parent,rows,context,guard){
  const review=root.MeasurementReview;
  if(!review||!rows.some(x=>x.investigation))return;
  const items=review.outcomes(rows).filter(({row:x})=>!context||
   ['scope','kg','project','revision','mode','candidate'].every(k=>context[k]===x[k]));
  if(!items.length)return;
  const box=details(parent,'Karşı deney sonuçları · '+items.length);
  box.classList.add('investigationLog');
  const counts=Object.entries(review.verdicts).map(([k,title])=>[title,items.filter(x=>x.row.investigation.verdict===k).length]);
  add(box,'strong','Operatör yorumları');
  add(box,'p',counts.filter(([,n])=>n).map(([title,n])=>title+' '+n).join(' · '));
  add(box,'p','Aynı başlangıçtan birden fazla deney gelebilir. Sonuçlar model doğruluğu, neden kanıtı veya ürün kabulü göstermez.');
  const list=add(box,'div');let n=0;
  const more=makeButton(box,'10 deney daha',()=>{
   for(const item of items.slice(n,n+10)){
    const {row,prior}=item,plan=row.investigation;
    const card=details(list,row.sample+' · '+review.verdicts[plan.verdict]);
    card.open=n===0&&list.children.length===1;
    add(card,'strong',[row.candidate||row.project,row.revision,fmt(row.kg)+' kg'].join(' · '));
    add(card,'p',row.test);
    hypotheses(card,plan);
    if(prior)add(card,'p','Başlangıç · '+[prior.sample,prior.method,prior.lot||'Lot eksik',reading(prior)].join(' · '));
    const marker=add(card,'div',null,'sprayOrigin');
    marker.dataset.trace=row.id;
    add(card,'p','Yeni numune · '+[row.sample,row.method,row.lot||'Lot eksik',reading(row),states[row.state]].join(' · '));
    add(card,'strong',pairText(item));
    add(card,'p','Operatör · '+row.owner+' · '+new Date(row.at).toLocaleDateString('tr-TR'));
    add(card,'p',plan.reason);
   }
   n+=10;more.hidden=n>=items.length;
  });
  more.dataset.nextTrials='1';
  more.click();
  root.ExperimentBackup?.inspect(box,rows,guard);
 }
 function stageAt(host,d,f,position,stage){
  if(!root.StageMemory)return;
  const context={scope:identity(d,f),mode:origin(d,f),kg:kgFor(d),project:d.projectId,revision:d.revisionId||'local',candidate:f.title,position};
  const panel=add(host,'div');
  watch(panel,()=>{
   panel.replaceChildren();
   try{
    const {rows,issues}=currentBook();
    root.StageMemory.history(panel,rows,issues,context,stage);
   }catch{add(panel,'p','Geçmiş ölçümler okunamadı. Tesis yedeğini kontrol edin.')}
  });
 }
 function entry(p,d,f,guard){
  const h=history(d,f),mode=origin(d,f),kg=kgFor(d);
  const article=details(p,'Deney sonucu ve performans · '+h.rows.length);
  article.dataset.trial='1';
  article.dataset.pilotPosition=String(d.report?.formulations?.indexOf(f)??-1);
  watch(article,()=>{
   const a=history(d,f);
   article.querySelector('summary').textContent='Deney sonucu ve performans · '+a.rows.length+(a.failed?' · '+a.failed+' açık sapma':'');
  });
  let drawn=false;
  article.addEventListener('toggle',()=>{
   if(drawn||!article.open)return;drawn=true;
   const context={scope:identity(d,f),mode,kg,project:d.projectId,revision:d.revisionId||'local',candidate:f.title};
   const position=Number(article.dataset.pilotPosition);
   const signature=x=>JSON.stringify([x?.projectId,x?.revisionId,x?.brief,x?.report?.formulations?.[position]]);
   const before=signature(d);
   const currentPilot=()=>before===signature(JSON.parse(localStorage.getItem('chemlab_active_rd_v2')||'null')?.data);
   const log=add(article,'div');
   function refresh(){
    const summary=history(d,f);
    article.querySelector('summary').textContent='Deney sonucu ve performans · '+summary.rows.length+(summary.failed?' · '+summary.failed+' açık sapma':'');
    log.replaceChildren();
    if(summary.unavailable){add(log,'p','Deney geçmişi okunamadı. Önce tesis yedeğini kontrol edin.');return}
    const atDisplay=localStorage.getItem(storage);
    const reuse=summary.failed?null:plan=>{
     need(guard()&&article.isConnected&&atDisplay===localStorage.getItem(storage)&&currentPilot(),
      'Pilot veya kayıt değişti. Güncel deneyi açın.');
     root.StageMemory.repeat(test,plan);
    };
    root.StageMemory?.history(log,summary.rows,summary.issues,{...context,position:Number(article.dataset.pilotPosition)},null,reuse);
    experimentHistory(log,summary.rows,context,guard);
    root.MeasurementReview?.trials(log,d,f,summary,guard);
    lotBook(log,context,guard,refresh);
    forecastLog(log,guard,refresh,context);
    const forecastView=log.querySelector('.forecastLog');if(forecastView)forecastView.open=true;
    if(summary.issues.length){
     add(log,'p','Açık sapma '+summary.failed+' · İncelenen '+summary.reviewed+'. İlk sonuçlar korunur. Yeni numune üretim onayı vermez.','trialSummary');
     for(const item of summary.issues)casePanel(log,item,guard,()=>{
      refresh();status.textContent='Deney takibi güncellendi. Önceki ölçüm korundu.';
     });
    }
    if(!summary.groups.length)add(log,'p','Bu reçete, hedefler ve pilot kütlesi için ölçüm bulunamadı.');
    for(const g of summary.groups){
     const el=details(log,[modes[g.mode],metrics[g.metric][0],g.method].join(' · '));el.open=true;
     add(el,'p',[g.project,g.revision,'Lot '+(g.lot||'belirtilmedi'),g.test].join(' · '));
     add(el,'p','Hedef '+fmt(g.low)+'–'+fmt(g.high)+' '+metrics[g.metric][1]);
     add(el,'p','İçinde '+g.inside+' · Dışında '+g.outside+' · Sınırda '+g.overlap+' · Eksik '+g.unknown,'plantSummary');
    }
    if(summary.rows.length){
     const list=details(log,'Ölçüm kayıtları · '+summary.rows.length);
     for(const x of summary.rows)add(list,'p',[new Date(x.at).toLocaleDateString('tr-TR'),x.project,x.sample,x.method,x.owner,
      fmt(x.value)+(x.uncertainty==null?'':' ± '+fmt(x.uncertainty))+' '+x.unit,states[x.state]].join(' · '));
    }
   }
   refresh();
   makeButton(article,'Ölçümleri yenile',refresh);
   add(article,'p',[modes[mode],fmt(kg)+' kg','Yalnız ölçülen özelliğin belirttiğiniz aralıkla karşılaştırmasıdır. Model doğruluğu veya ürün uygunluk kararı vermez.'].join(' · '));
   const control=(p,label,tag='input')=>add(add(p,'label',label),tag);
   const test=control(article,'Deney planı','select');test.setAttribute('aria-label','Deney planı');
   const tests=[mode==='idea'?d.ideaLink.trial:null,...(d.evidence?.specialists?.decision?.tests||[]).map(x=>x.text),
    ...(f.quality||[]).map(x=>typeof x==='string'?x:[x.test,x.method,x.target].filter(Boolean).join(' · '))];
   for(const t of new Set(tests.filter(s=>text(s,720))))test.add(new Option(t,t));
   if(!test.options.length)test.add(new Option('Referansla kontrollü karşılaştırma','Referansla kontrollü karşılaştırma'));
   root.StageMemory?.form(test,{...context,position:Number(article.dataset.pilotPosition)});
   const description=add(article,'p',test.value);test.onchange=()=>description.textContent=test.value;
   trialPicker(article,d.evidence?.specialists,context,test,guard);
   const grid=add(article,'div',null,'plantRow'),metric=control(grid,'Deney özelliği','select');
   metric.setAttribute('aria-label','Deney özelliği');
   for(const [k,[name,unit]] of Object.entries(metrics))metric.add(new Option(name+' · '+unit,k));
   metric.add(new Option('Özellik seçin',''),0);metric.value='';
   const input=(name,max=24)=>{const n=control(grid,name);n.maxLength=max;return n};
   const method=input('Yöntem kodu',100),sample=input('Deney numunesi',60),owner=input('Deneyi yapan',48);
   const lot=input('Lot rumuzu (isteğe bağlı)',60);
   const low=input('Deney alt sınırı'),high=input('Deney üst sınırı'),value=input('Ölçülen sonuç'),u=input('Belirsizlik ±');
   for(const n of [low,high,value,u])n.inputMode='decimal';
   metric.onchange=()=>{for(const n of [low,high,value,u])n.value=''};
   test.addEventListener('change',()=>{
    const plan=root.StageMemory?.choice(test);
    if(!plan)return;
    if(![low,high,value,u].some(n=>n.value))metric.value=plan.advice.metric;
   });
   const readNum=decimal;
   add(article,'p','Aynı birimde sonuç ve belgeli ± belirsizlik girin. Bilinmiyorsa boş bırakın. Numune ve kullanıcı için rumuz kullanın. Kayıtlar bu profilde ve tesis yedeğinde saklanır.');
   const forecast=details(article,'Ölçüm öncesi tahmin');
   forecast.classList.add('forecastForm');
   const experiment=experimentForm(article,test,forecast);
   add(forecast,'p','Önce yukarıda deneyi, yöntemi, lotu, numuneyi, rumuzunuzu ve hedef sınırlarını belirtin. Ölçümü boş bırakın. Tahmin sabitlenir ve sonradan değiştirilemez.');
   const estimate=field(forecast,'Beklediğiniz değer'),margin=field(forecast,'Tahmin hata payı ±');
   estimate.inputMode=margin.inputMode='decimal';
   const hint=add(forecast,'p');
   metric.addEventListener('change',()=>{estimate.value=margin.value='';hint.textContent=''});
   makeButton(forecast,'Tahmini sabitle',()=>{
    try{
     need(guard()&&p.isConnected,'Çalışma değişti. Pilotu yeniden açın.');
     need(!linked(test),'Karşı deneyi ölçüm alanından kaydedin.');
     need(!value.value.trim()&&!u.value.trim(),'Ölçüm girildikten sonra tahmin kaydedilmez.');
     const raw=localStorage.getItem(storage),data=read(),book=records(data);
     const x=register(book.rows,{...conditions(),at:new Date().toISOString(),id:crypto.randomUUID(),
      expected:decimal(estimate),tolerance:decimal(margin),reference:null});
     data.forecasts=mergeForecasts(book.rows,book.forecasts,[x]);
     if(!confirm(x.sample+' · '+fmt(x.expected)+' ± '+fmt(x.tolerance)+' '+x.unit+' tahminini ölçüm öncesinde sabitlemek istiyor musunuz?'))return;
     need(guard()&&p.isConnected&&raw===localStorage.getItem(storage),'Kayıt değişti. Pilotu yeniden açın.');
     localStorage.setItem(storage,JSON.stringify(data));
     clear();estimate.value=margin.value=sample.value='';hint.textContent='';
     forecast.open=false;refresh();notify();
     status.textContent='Tahmin sabitlendi. İlk sonucu Tahmin ve ölçüm bölümünden girin.';
     log.querySelector('.forecastLog')?.scrollIntoView({block:'nearest'});
    }catch(e){hint.textContent=e.message}
   });
   const status=add(article,'p');status.setAttribute('role','status');
   const actions=add(article,'div',null,'plantRow');
   const preview=add(actions,'button','Aralıkları karşılaştır','btn'),save=add(actions,'button','Deney sonucunu kaydet','btn');
   preview.type=save.type='button';save.disabled=true;
   let checked='';
   const conditions=()=>{
    const x={v:1,scope:identity(d,f),mode,kg,project:d.projectId,revision:d.revisionId||'local',
     test:test.value,metric:metric.value,unit:metrics[metric.value]?.[1],method:method.value.trim(),sample:sample.value.trim(),owner:owner.value.trim(),
     low:readNum(low),high:readNum(high)};
    const plan=root.StageMemory?.choice(test);
    if(plan){
     need(currentPilot(),'Pilot içerikleri değişti. Güncel adayı açın.');
     need(plan.advice.metric===x.metric,'Deney özelliği öneriyle eşleşmiyor. Uygun planı seçin.');x.stagePlan=plan}
    if(text(f.title,360))x.candidate=f.title;
    if(lot.value.trim())x.lot=lot.value.trim();
    return x;
   };
   const snapshot=()=>{
    const x={...conditions(),...experiment.trace(),value:readNum(value),uncertainty:readNum(u)};
    x.state=measure(x);return x;
   };
   const clear=()=>{save.disabled=true;checked='';status.textContent=''};
   article.addEventListener('input',clear);
   preview.onclick=()=>{
    clear();
    try{
     const x=snapshot();validate({...x,at:new Date().toISOString(),id:'preview'});experiment.preview(x);
     status.textContent=states[x.state]+(x.uncertainty===null?' · Değerlendirme açık.':' · Ölçüm aralığı '+fmt(x.value-x.uncertainty)+'–'+fmt(x.value+x.uncertainty)+' '+x.unit);
     checked=JSON.stringify(x);save.disabled=false;
    }catch(e){status.textContent=e.message}
   };
   save.onclick=async()=>{
    try{
     if(save.disabled)return;
     need(guard()&&p.isConnected,'Çalışma değişti. Kaydetmeden önce pilotu yeniden açın.');
     const chosen=linked(test);
     if(chosen){
      save.disabled=true;
      need(await root.MeasurementReview.current(chosen.link)&&chosen===linked(test)&&guard()&&p.isConnected,
       'Proje, deneme veya oturum değişti. Güncel ölçümü yeniden açın.');
     }
     const x=snapshot();need(checked===JSON.stringify(x),'Alanlar değişti. Önce karşılaştırın.');
     const data=read();need(data.version===1&&Array.isArray(data.records),'Tesis defteri doğrulanamadı.');
     data.trials=merge(data.trials,[{...x,at:new Date().toISOString(),id:crypto.randomUUID()}]);
     records(data);localStorage.setItem(storage,JSON.stringify(data));
     experiment.finish();clear();refresh();notify();sample.value=value.value=u.value=lot.value='';
     if(x.stagePlan){const box=log.querySelector('.stageHistory');if(box)box.open=true;}
     if(x.investigation){const box=log.querySelector('.investigationLog');if(box)box.open=true;}
     status.textContent='Deney sonucu bu cihazda kaydedildi. Üretim ve resmî kalite kayıtları değişmedi.';
    }catch(e){status.textContent=e.message}
   };
  });
 }
 root.PilotReview={...api,stageAt,attach,entry,link,board,memory,flag,lotHint};
})(globalThis);
