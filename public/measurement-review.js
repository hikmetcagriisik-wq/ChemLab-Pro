'use strict';
// Public vocabulary only. Measurement values, process inputs and record handles
// belong in the browser. Rebuild the approved text on both sides of the request.
(function(root){
 const families={
  spray:'Sprey kurutma',sauce:'Sos',seasoning:'Toz çeşni',emulsion:'Emülsiyon',
  glaze:'Parlatıcı',colour:'Renklendirici',extraction:'Ekstraksiyon',food:'Gıda prosesi',
  beverage:'İçecek',dairy:'Süt ürünü'
 };
 const metrics={
  ph:['pH','Elektrot kontrolü, numune sıcaklığı ve tamponlama etkisini ayrı inceleyin.'],
  delta:['Renk farkı','Aynı renk uzayında referans, ışık kaynağı ve numune hazırlığını kontrol edin.'],
  temp:['Ürün sıcaklığı','Sensör konumunu ve kalibrasyonunu doğrulayın. Hava sıcaklığıyla ürün sıcaklığını ayırın.'],
  seconds:['İşlem süresi','Başlangıç ve bitiş olaylarını doğrulayın. Duruşları etkin süreden ayırın.'],
  viscosity:['Viskozite','Aynı sıcaklık, kesme hızı ve bekleme süresinde tekrarlayın.'],
  haze:['Bulanıklık','Blank, kabarcık ve bekleme süresini kontrol edin. Karşılaştırma için aynı cihazı kullanın.'],
  active:['Aktif madde','Saflık, birim ve kuru veya yaş numune esasını doğrulayın.'],
  moisture:['Nem','Temsili ikinci numune alın. Kapalı bekletme koşulunu ve nem yöntemini doğrulayın.'],
  solids:['Kuru madde','Numuneyi homojenleştirin. Brix ile toplam kuru maddeyi eşdeğer kabul etmeyin.'],
  water:['Su aktivitesi','Ölçüm sıcaklığını ve dengeye ulaşmayı kontrol edin. Nemi ayrı ölçün.'],
  yield:['Kütle verimi','Girdi ve çıkış tartımlarını aynı temelde karşılaştırın. Numune ve ekipmanda kalan kütleyi kaydedin.'],
  retention:['Renk retansiyonu','Yöntem, seyreltme ve kuru madde düzeltmesini iki numune için doğrulayın.']
 };
 const directions={high:'aralığın üstünde',low:'aralığın altında',overlap:'sınırla örtüşüyor',unknown:'belirsizlik eksik'};
 const topics={};
 for(const [k,[name,test]] of Object.entries(metrics))for(const [dir,state] of Object.entries(directions)){
  const first=dir==='unknown'?'Önce ölçüm belirsizliğini belirleyin. ':dir==='overlap'?'Kesin karar vermeden bağımsız tekrar yapın. ':'';
  topics[k+'_'+dir]=[name+' · '+state,first+test];
 }
 const spray={
  no_powder:['Toz toplanamadı','Giriş kaydını, toplama noktalarını ve kayıp kütleyi kontrol edin. Renk retansiyonu çıkarılamaz.'],
  wet_powder:['Toz nemi hedefin üzerinde','Hedefi kabul sınırı olarak kullanmayın. İkinci numunenin nemini ölçün ve giriş ile çıkış havasını kontrol edin.'],
  flow_gap:['Debi hesabı ve besleme tartımı farklı','Duruşlar çıkarıldıktan sonra etkin süreyi, ortalama debiyi ve tartım belirsizliğini doğrulayın.'],
  colour_basis:['Renk hesabı yüzde yüzü aşıyor','Kuru madde, homojenlik ve eşdeğer ölçüm koşullarını inceleyin. Artışın kimyasal olduğunu varsaymayın.'],
  missing_colour:['Karşılaştırmalı renk ölçümü yok','Besleme ve tozu aynı yöntemle ölçün. Kuru bazda retansiyon ile toplam geri kazanımı ayrı raporlayın.'],
  aw_missing:['Su aktivitesi ölçümü eksik','Su aktivitesini sıcaklığıyla ölçün. Nemden su aktivitesi veya raf ömrü çıkarmayın.']
 };
 Object.assign(topics,spray);
 const need=(ok)=>{if(!ok)throw Error('Ölçüm incelemesinin konusu veya yapısı doğrulanamadı.')};
 const keys=(x,fields)=>need(x&&typeof x==='object'&&!Array.isArray(x)&&fields.length===Object.keys(x).length&&fields.every(k=>Object.hasOwn(x,k)));
 function summary(value){
  keys(value,['v','family','codes']);
  const {v,family,codes}=value;
  need(v===1&&typeof family==='string'&&Object.hasOwn(families,family)&&Array.isArray(codes)&&
   codes.length>=1&&codes.length<=4&&new Set(codes).size===codes.length&&
   codes.every(id=>typeof id==='string'&&Object.hasOwn(topics,id)&&(family==='spray'||!Object.hasOwn(spray,id))));
  return {family:families[family],topics:codes.map(id=>({id,observation:topics[id][0],check:topics[id][1]}))};
 }
 function request(value){
  const {family}=summary(value);
  const manufacturingTarget=({food:'finished_food',beverage:'finished_food',dairy:'finished_food',glaze:'glaze',sauce:'sauce',
   seasoning:'seasoning',extraction:'extraction'})[value.family]||'colorant';
  return {mode:'openai',consult:true,aim:'problem',manufacturingTarget,question:family+' pilot denemesi için kök neden ve kontrol deneyi',
   measurementReview:{v:1,family:value.family,codes:value.codes.slice()}};
 }
 function validate(body){
  const allowed=request(body.measurementReview);
  keys(body,Object.keys(allowed));
  for(const k of ['mode','consult','aim','question','manufacturingTarget'])need(body[k]===allowed[k]);
  return summary(body.measurementReview);
 }
 function forSpray(studio){
  const engine=typeof module==='object'?require('./drying'):root.ChemDrying;
  const {plan,result,delivered}=engine.sprayRecord(studio);
  const m=studio.measured,codes=[];
  if(m.powder===0)codes.push('no_powder');
  if(m.powderMoisture>plan.moisture)codes.push('wet_powder');
  if(delivered!==null&&Math.abs(delivered-m.feedKg)>1e-8*Math.max(delivered,m.feedKg))codes.push('flow_gap');
  if(result.retained>100.00001||result.colourRecovery>100.00001)codes.push('colour_basis');
  if(m.powder>0&&result.retained==null)codes.push('missing_colour');
  if(m.powder>0&&studio.process.aw==null)codes.push('aw_missing');
  return codes.length?{v:1,family:'spray',codes}:null;
 }
 function forTrial(d,f,row){
  const trials=typeof module==='object'?require('./pilot-review'):root.PilotReview;
  const state=trials.measure(row);
  need(row.state===state);
  if(state==='inside')return null;
  const dir=state==='outside'?(row.value<row.low?'low':'high'):state;
  const app=d.brief?.intent?.app;
  const family=f.kind==='spray_feed'?'spray':f.kind==='sauce'?'sauce':f.kind==='dry_seasoning'?'seasoning':
   f.kind==='glaze'?'glaze':f.kind==='extraction_charge'?'extraction':['o_w','w_o'].includes(f.targetPhase)?'emulsion':
   f.kind==='colorant_preparation'?'colour':app==='beverage'?'beverage':app==='dairy'?'dairy':'food';
  return {v:1,family,codes:[row.metric+'_'+dir]};
 }
 const instruction=' measurementReview isimsiz teknik gözlemlerdir. Sayılar, parti bilgisi ve ölçüm belirsizliği paylaşılmadı. Olası nedeni kanıtlanmış sayma. Her başlık için bir ayırt edici deney ve mevcut varsayıma karşı alternatif bir açıklama ver. Üretim veya kalite kabulü verme. Yalnız {"answer":"kısa Türkçe özet","investigations":[{"id":"verilen başlık kodu","hypothesis":"olası neden","alternative":"farklı hipotez","experiment":"iki olasılığı ayıracak ölçüm","stop":"incelemeyi durdurma koşulu","sourceIds":[]}]} biçiminde JSON döndür. Her başlığı bir kez işle. Metinler en çok 600 karakter. Yalnız metni verilen kaynak kimliklerini kullan. Kanıt yoksa liste boş kalsın.';
 function checkAnswers(v,review,sources=[]){
  keys(v,['answer','investigations']);
  const text=x=>typeof x==='string'&&x.trim()&&x.length<=600&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(x);
  const rows=v.investigations;
  need(text(v.answer)&&Array.isArray(rows)&&rows.length===review.topics.length);
  const ids=new Set(sources.filter(s=>['retrieved','fetched'].includes(s.liveStatus)&&typeof s.excerpt==='string'&&s.excerpt.trim()).map(s=>s.id));
  return review.topics.map(({id})=>{
   const x=rows.find(r=>r?.id===id);
   keys(x,['id','hypothesis','alternative','experiment','stop','sourceIds']);
   need([x.hypothesis,x.alternative,x.experiment,x.stop].every(text)&&
    x.hypothesis.trim().toLocaleLowerCase('tr')!==x.alternative.trim().toLocaleLowerCase('tr')&&
    Array.isArray(x.sourceIds)&&x.sourceIds.length<=5&&new Set(x.sourceIds).size===x.sourceIds.length&&
    x.sourceIds.every(k=>typeof k==='string'&&ids.has(k)));
   return x;
  });
 }
 const verdicts={undecided:'Ayırt edilemedi',first:'İlk hipotezi destekliyor',second:'Karşı hipotezi destekliyor',neither:'İkisini de desteklemiyor'};
 const clean=s=>s.replace(/\s+/g,' ').trim();
 const describe=(code,experiment)=>'OpenAI önerisi · '+topics[code][0]+' · '+clean(experiment);
 function proposal(link,row){
  const {id,hypothesis,alternative,experiment,stop}=row;
  need(link.review.codes.includes(id));
  const pin=link.kind==='spray'&&link.pin;
  return {v:pin?2:1,...(pin?{pin:{...pin}}:{}),kind:link.kind,source:link.id,family:link.review.family,code:id,
   hypothesis:clean(hypothesis),alternative:clean(alternative),experiment:clean(experiment),stop:clean(stop)};
 }
 // Only compare intervals between matched samples. No inference of causality or statistical significance.
 function compare(row,index){
  const trace=row.investigation;
  const valid=(s,n)=>typeof s==='string'&&s.length>0&&s.length<=n&&s===clean(s)&&!/[\u0000-\u001f]/.test(s);
  keys(trace,['v',...(trace?.v===2?['pin']:[]),'kind','source','family','code','hypothesis','alternative','experiment','stop','verdict','reason']);
  const {v,kind,source,family,code,hypothesis,alternative,experiment,stop,verdict,reason}=trace;
  if(v===2){
   const pin=trace.pin;
   keys(pin,['project','sample','hash']);
   need(kind==='spray'&&[pin.project,pin.sample].every(s=>typeof s==='string'&&/^[a-zA-Z0-9-]{1,100}$/.test(s))&&
    typeof pin.hash==='string'&&/^[a-f0-9]{64}$/.test(pin.hash));
  }else need(v===1);
  summary({v:1,family,codes:[code]});
  need(valid(source,64)&&source!==row.id&&['trial','spray'].includes(kind)&&
   [hypothesis,alternative,experiment,stop].every(x=>valid(x,600))&&hypothesis.toLocaleLowerCase('tr')!==alternative.toLocaleLowerCase('tr')&&
   typeof verdict==='string'&&Object.hasOwn(verdicts,verdict)&&valid(reason,400)&&row.test===describe(code,experiment)&&
   row.retest===undefined&&row.forecastId===undefined&&row.referenceId===undefined);
  if(kind==='spray'){
   need(family==='spray'&&Object.hasOwn(spray,code));
   return {row,status:'spray'};
  }
  const prior=index.get(source);
  need(prior&&prior.at<row.at&&prior.state!=='inside'&&
   ['project','revision','mode','scope','kg','candidate'].every(k=>prior[k]===row[k])&&
   prior.sample.trim().normalize().toLocaleUpperCase('tr')!==row.sample.trim().normalize().toLocaleUpperCase('tr'));
  const direction=prior.state==='outside'?(prior.value<prior.low?'low':'high'):prior.state;
  need(code===prior.metric+'_'+direction);
  const mismatch=['metric','unit','method','low','high','lot'].filter(k=>prior[k]!==row[k]);
  if(!row.lot&&!mismatch.includes('lot'))mismatch.push('lot');
  if(mismatch.length)return {row,prior,status:'different',mismatch};
  if(prior.uncertainty===null||row.uncertainty===null)return {row,prior,status:'unknown'};
  const delta=row.value-prior.value;
  const tolerance=8*Number.EPSILON*Math.max(1,Math.abs(prior.value),Math.abs(row.value));
  return {row,prior,delta,status:Math.abs(delta)<=prior.uncertainty+row.uncertainty+tolerance?'overlap':delta>0?'higher':'lower'};
 }
 function outcomes(rows){
  const index=new Map(rows.map(x=>[x.id,x]));
  return rows.filter(x=>x.investigation!==undefined).map(x=>compare(x,index));
 }
 const api={proposal,compare,outcomes,verdicts,summary,request,validate,forSpray,forTrial,instruction,checkAnswers};
 const factoryKey='chemlab.factory.v1';
 let projects;
 async function digest(raw){
  return Array.from(new Uint8Array(await root.crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw))),
   n=>n.toString(16).padStart(2,'0')).join('');
 }
 async function sourcePin(project,event){
  const sample=project.events.find(x=>x.type==='sample'&&x.id===event.sampleId);
  need(sample&&event.type==='drying'&&event.studio);
  // Pin the immutable observation and sample. Later entries can extend the same project.
  return {project:project.id,sample:sample.id,hash:await digest(JSON.stringify([project.id,sample,event]))};
 }
 async function pilotStamp(position){
  const d=JSON.parse(localStorage.getItem('chemlab_active_rd_v2')||'null')?.data;
  const f=d?.report?.formulations?.[position];
  need(f&&Number.isSafeInteger(position)&&position>=0);
  return digest(JSON.stringify([d.projectId,d.revisionId,d.brief,f]));
 }
 async function current(link){
  try{
   if(await pilotStamp(link.position)!==link.pilot)return false;
   if(link.kind==='trial'){
    const raw=localStorage.getItem(factoryKey);
    return !!link.id&&JSON.parse(raw)?.trials?.some(x=>x.id===link.id)&&link.digest===await digest(raw)&&raw===localStorage.getItem(factoryKey);
   }
   if(link.kind!=='spray')return false;
   projects??=root.ChemProjects.repository(indexedDB);
   const project=(await projects.all()).find(x=>x.id===link.project);
   if(project?.version!==link.version)return false;
   const current=root.ChemProjects.replay(project),run=current.events.find(e=>e.id===link.id);
   if(!run?.studio||!link.pin||JSON.stringify(await sourcePin(current,run))!==JSON.stringify(link.pin))return false;
   const data=JSON.parse(localStorage.getItem('chemlab_active_rd_v2')||'null')?.data;
   const source=root.ChemDrying.spraySource(data,data.report.formulations[link.position],run.studio.source.batch);
   return JSON.stringify(source)===JSON.stringify(run.studio.source)&&JSON.stringify(forSpray(run.studio))===JSON.stringify(link.review);
  }catch{return false}
 }
 function add(p,type,value,cls){
  const n=document.createElement(type);n.textContent=value||'';if(cls)n.className=cls;p.append(n);return n;
 }
 function card(parent,review,title,guard,link){
  const data=summary(review);
  const panel=add(parent,'details','','expertMore rdMeasurement');
  add(panel,'summary',title+' · '+data.topics.length+' kontrol');
  add(panel,'strong','Yerel inceleme · '+data.family);
  for(const item of data.topics){
   const line=add(panel,'div','','rdCheckLine');
   add(line,'b',item.observation);add(line,'p',item.check);
  }
  add(panel,'p','OpenAI için yalnız yukarıdaki genel konu ve kontrol metinleri ile kök neden ve karşı deney isteği kullanılır. Ölçüm değerleri, reçete, lot, kişi ve yöntem notları cihazda kalır.','muted');
  const start=add(panel,'button','OpenAI incelemesini önizle','btn');start.type='button';
  const msg=add(panel,'p');msg.setAttribute('role','status');
  start.onclick=async()=>{
   if(start.disabled)return;
   start.disabled=true;
   msg.textContent='Kayıt ve oturum kontrol ediliyor…';
   try{
    const pointer={...await link(),review};
    pointer.pilot=await pilotStamp(pointer.position);
    const valid=()=>guard()&&start.isConnected;
    if(!valid()||!await current(pointer)||!valid())throw Error('Kayıt değişti. Güncel ölçümleri yeniden açın.');
    msg.textContent=await root.ChemExpert.reviewMeasurement(pointer,valid)||'';
   }catch(e){msg.textContent=e.message||'İnceleme başlatılamadı.'}
   finally{start.disabled=false}
  };
 }
 function trials(parent,d,f,summary,guard){
  if(!summary.rows.length)return;
  const raw=localStorage.getItem(factoryKey);
  const open=new Set(summary.open.map(x=>x.last.id));
  const prior=new Set(summary.issues.flatMap(x=>x.chain.map(v=>v.id)));
  const rows=summary.rows.filter(x=>x.project===d.projectId&&x.revision===(d.revisionId||'local')&&
    x.state!=='inside'&&(!prior.has(x.id)||open.has(x.id)));
  if(!rows.length)return;
  const box=add(parent,'div','','rdMeasureDesk');
  add(box,'strong','Bu sürümün ölçüm kontrolleri');
  const menu=add(box,'select');menu.setAttribute('aria-label','İncelenecek pilot ölçümü');
  for(const row of rows){
   const review=forTrial(d,f,row);
   add(menu,'option',row.sample+' · '+summaryLabel(review)+' · '+row.method).value=row.id;
  }
  const out=add(box,'div');
  menu.onchange=()=>{
   const row=rows.find(x=>x.id===menu.value);out.replaceChildren();
   if(row)card(out,forTrial(d,f,row),'Nedeni ve sonraki deneyi incele',
    ()=>guard()&&localStorage.getItem(factoryKey)===raw&&menu.value===row.id,
    async()=>({kind:'trial',id:row.id,position:d.report.formulations.indexOf(f),digest:await digest(raw)}));
  };
  menu.onchange();
 }
 const summaryLabel=review=>summary(review).topics[0].observation;
 function saved(parent,project,e,guard){
  const review=forSpray(e.studio);
  if(review)card(parent,review,'Kurutma bulgularını incele',guard,async()=>({
   pin:await sourcePin(project,e),
   kind:'spray',position:e.studio.source.position-1,project:project.id,version:project.version,id:e.id
  }));
 }
 function render(parent,review,d,transfer){
  const data=summary(review);
  const section=add(parent,'div','','rdMeasureDesk');
  add(section,'strong',data.family+' · Model hipotezleri');
  add(section,'p','Bu görüş ölçüm veya kabul kararı değildir. Önceki kayıtlar korunuyor.');
  const items=checkAnswers({answer:d.answer,investigations:d.investigations},data,d.evidence?.sources);
  items.forEach((row,i)=>{
   const box=add(section,'details','','expertMore rdMeasurement');
   box.open=i===0;
   add(box,'summary',data.topics[i].observation);
   for(const [key,title] of Object.entries({hypothesis:'Olası neden',alternative:'Karşı hipotez',experiment:'Ayırt edici deney',stop:'Durdurma koşulu'})){
    add(box,'b',title);add(box,'p',row[key]);
   }
   if(!row.sourceIds.length)add(box,'small','Kaynak gösterilmedi. Deneyle doğrulanmalı.');
   for(const id of row.sourceIds){
    const source=d.evidence.sources.find(s=>s.id===id);
    const refs=add(box,'details','','expertMore');
    add(refs,'summary','Kaynağı incele · '+id);
    add(refs,'p',source.excerpt.slice(0,800));
    if(/^https:\/\//.test(source.url)){
     const a=add(refs,'a',source.title||id);a.href=source.url;a.target='_blank';a.rel='noopener noreferrer';
    }
    add(refs,'small','Kaynak metninin bu hipotezi destekleyip desteklemediğini doğrulayın.');
   }
   if(transfer){
    const b=add(box,'button','Deneyi pilot planına aktar','btn');b.type='button';
    const msg=add(box,'p');msg.setAttribute('role','status');
    b.onclick=async()=>{
     if(b.disabled)return;
     b.disabled=true;
     try{await transfer(describe(row.id,row.experiment),row)}
     catch(e){msg.textContent=e.message}
     finally{b.disabled=false}
    };
   }
  });
 }
 Object.assign(api,{sourcePin,current,trials,saved,render});

 if(typeof module==='object'&&module.exports)module.exports=api;else root.MeasurementReview=api;
})(globalThis);
