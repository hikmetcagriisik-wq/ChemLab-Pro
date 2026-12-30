'use strict';
(function(root){
 const plant=()=>typeof module==='object'?require('./plant-profile'):root.PlantProfile;
 const num=x=>typeof x==='number'&&Number.isFinite(x);
 const need=(ok,msg)=>{if(!ok)throw Error(msg)};
 const positive=(x,name)=>{need(num(x)&&x>0,name+' sıfırdan büyük olmalı.');return x};
 const check=(x,max,name)=>{if(x!=null)need(num(x)&&x>=0&&x<=max,name+' aralık dışında.');return x};
 const fmt=n=>num(n)?n.toLocaleString('tr-TR',{maximumFractionDigits:6}):'bilinmiyor';
 function massPlan(rows,config={},inputs=[]){
  const {kg,capacity,litres,density,resolution,net,energy,tariff,water,extra,moisture}=config;
  positive(kg,'Parti');
  for(const [k,v] of Object.entries({capacity,litres,density,resolution,net}))if(v!=null)positive(v,k);
  for(const [k,v] of Object.entries({energy,tariff,water,extra}))check(v,1e10,k);
  check(moisture,99.99,'Nem');
  need(!net||net<=kg,'Net çıkış girişi aşıyor. Tüm girdileri kayda alın.');
  need(Array.isArray(rows)&&rows.length&&rows.every(r=>typeof r.name==='string'&&r.name.trim()&&num(r.pct)&&r.pct>0&&r.pct<=100)&&Math.abs(rows.reduce((s,r)=>s+r.pct,0)-100)<1e-6,'Geçerli %100 reçete gerekli. Oranlar değiştirilmedi.');
  const problems=[];
  if(litres&&!density)problems.push('Yoğunluk yok. Hacim sınırı doğrulanmadı.');
  if(!capacity&&!litres)problems.push('Ekipman sınırı eksik.');
  const max=Math.min(capacity??Infinity,litres&&density?litres*density:Infinity);
  const charges=num(max)?Math.ceil(kg/max):null;
  need(charges===null||Number.isSafeInteger(charges)&&charges>0,'Şarj sayısı aralık dışında.');
  if(charges>1)problems.push('Tek şarj kapasiteyi aşıyor. Bölünmüş şarj için proses doğrulaması gerekir.');
  const weights=rows.map((r,n)=>{
   const x=inputs[n]||{},mass=kg*r.pct/100;
   check(x.solids,100,'Kuru madde');check(x.active,100,'Aktif');check(x.price,1e10,'Birim fiyat');
   const g=mass*1000/(charges||1);
   if(resolution&&g<resolution)problems.push(r.name+' · Şarj başına tartım terazi bölüntüsünün altında.');
   return {name:r.name,form:r.form||null,pct:r.pct,kg:mass,g:mass*1000,chargeG:charges?g:null,
    solidsKg:x.solids==null?null:mass*x.solids/100,activeKg:x.active==null?null:mass*x.active/100,
    materialCost:x.price==null?null:mass*x.price};
  });
  const sum=k=>weights.every(r=>num(r[k]))?weights.reduce((s,r)=>s+r[k],0):null;
  const solidsKg=sum('solidsKg'),activeKg=sum('activeKg'),material=sum('materialCost');
  const cost=[material,energy,tariff,extra].every(num)?material+energy*tariff+extra:null;
  const powderKg=num(solidsKg)&&num(moisture)?solidsKg/(1-moisture/100):null;
  if(num(powderKg))need(powderKg<=kg+1e-8,'Hedef nem besleme neminden yüksek. Kurutma hesabı geçersiz.');
  return {kg,weights,charges,problems,solidsKg,activeKg,material,cost,unitCost:net&&num(cost)?cost/net:null,
   waterLKg:net&&num(water)?water/net:null,energyKwhKg:net&&num(energy)?energy/net:null,
   powderKg,evaporated:num(powderKg)?Math.max(0,kg-powderKg):null,
   recovery:net&&powderKg?100*net/powderKg:null};
 }
 // Piecewise interpolation only inside each measured range. Predict from the
 // current rate and back-test the same rule on earlier runs in the same series.
 function estimate(series,target,history=[]){
  positive(target,'Hedef');
  const read=points=>{
   need(Array.isArray(points)&&points.length>=3,'En az üç ölçüm gerekiyor.');
   points.forEach(([t,y],i)=>{
    check(t,1e6,'Dakika');check(y,1e9,'Ölçüm');
    need(num(t)&&num(y)&&(!i||t>points[i-1][0]&&y>points[i-1][1]),'Zaman ve değerler artmalı. Durağan veya ters eğride tahmin yok.');
   });
   return points;
  };
  const points=read(series),[end,y]=points.at(-1);
  need(target>y,'Hedef son ölçümün üzerinde olmalı.');
  const rate=p=>(p.at(-1)[1]-p[0][1])/(p.at(-1)[0]-p[0][0]);
  const crossing=(p,x)=>{
   const j=p.findIndex(([t,v])=>v>=x);
   if(j<=0)return null;
   const [a,b]=p[j-1],[c,d]=p[j];return a+(x-b)*(c-a)/(d-b);
  };
  const errors=[];
  for(const old of history){
   read(old);
   const prefix=old.filter(([t])=>t<=end);
   if(prefix.length<3||prefix.at(-1)[0]!==end||prefix.at(-1)[1]>=target)continue;
   const forecast=(target-prefix.at(-1)[1])/rate(prefix);
   if(forecast>end-prefix[0][0])continue;
   const actual=crossing(old,target);
   if(actual!==null&&actual>end)errors.push(forecast-(actual-end));
  }
  const remaining=(target-y)/rate(points);
  need(remaining<=end-points[0][0],'Tahmin ufku ölçülen süreyi aşar. Yeni bir ölçüm alın.');
  return {rate:rate(points),remaining,estimatedEnd:end+remaining,count:errors.length,
    mae:errors.length?errors.reduce((s,e)=>s+Math.abs(e),0)/errors.length:null};
 }
 function experiment(values){
  // Paired duplicates in each corner. The input sequence is fixed for auditability.
  need(Array.isArray(values)&&values.length===8&&values.every(num),'Dört koşul için ikişer ölçüm gerekli.');
  const means=[0,2,4,6].map(i=>(values[i]+values[i+1])/2);
  const effects={A:(means[1]+means[3]-means[0]-means[2])/2,B:(means[2]+means[3]-means[0]-means[1])/2,AB:(means[3]+means[0]-means[1]-means[2])/2};
  const repeat=Math.sqrt(values.reduce((sum,x,i)=>sum+(x-means[Math.floor(i/2)])**2,0)/4);
  const max=Object.keys(effects).sort((a,b)=>Math.abs(effects[b])-Math.abs(effects[a]))[0];
  return {means,effects,repeat,next:Math.abs(effects[max])<=repeat?'Kontrolü ve ölçüm tekrarlanabilirliğini yeniden inceleyin.':max==='AB'?'Etkileşimi ara düzeylerde kontrol edin.':max+' faktörünü ara düzeyde ve kontrolle yeniden sınayın.'};
 }
 function parseSeries(raw){
  const rows=String(raw).trim().split(/\r?\n/).map(l=>l.split(';').map(s=>s.trim()));
  if(/^(dakika|min|time)$/i.test(rows[0][0]))rows.shift();
  return rows.map(row=>{
   need(row.length===2&&row.every(s=>/^\d+(?:[.,]\d+)?$/.test(s)),'Her satır dakika ve değer içermeli. Ayırıcı noktalı virgül olmalı.');
   return row.map(s=>Number(s.replace(',','.')));
  });
 }
 const csvCell=s=>{const v=String(s??'');return '"'+(/^[\s]*[=+@-]/.test(v)?"'":'')+v.replace(/"/g,'""')+'"'};
 const csv=(plan,inputs)=>[['Hammadde','Ticari form','%','kg','g','Şarj g','KM kg','Aktif kg','TL',...(inputs?['Lot']:[])],...plan.weights.map((x,i)=>[x.name,x.form,x.pct,x.kg,x.g,x.chargeG,x.solidsKg,x.activeKg,x.materialCost,...(inputs?[inputs[i]?.lot]:[])])].map(r=>r.map(x=>csvCell(num(x)?String(x).replace('.',','):x)).join(';')).join('\r\n');
 function mergeBackup(existing,incoming){
  need([existing,incoming].every(x=>x?.version===1&&Array.isArray(x.records)),'Geçersiz tesis yedeği.');
  const records=existing.records.slice(),seen=new Map(records.map(r=>[JSON.stringify([r.at,r.scope]),r]));
  for(const record of incoming.records){
   need(record?.version===1&&record.status==='pilot'&&typeof record.scope==='string'&&typeof record.candidate==='string'&&typeof record.at==='string'&&Number.isFinite(Date.parse(record.at)),'Pilot kaydı doğrulanamadı.');
   const rows=record.plan?.weights;
   need(Array.isArray(rows)&&rows.length<=60&&Array.isArray(record.inputs)&&record.inputs.length===rows.length&&record.inputs.every(x=>x&&typeof x==='object'),'Tartım veya lot satırları eksik.');
   const plan=massPlan(rows,record.config,record.inputs);
   need(JSON.stringify(plan)===JSON.stringify(record.plan),'Hesap yedekle uyuşmuyor. İçe aktarım durdu.');
   if(record.variant!==undefined)plant().validateVariant(record);
   if(record.station!==undefined)plant().stationInfo(record);
   const key=JSON.stringify([record.at,record.scope]);
   if(seen.has(key)){
    need(JSON.stringify(seen.get(key))===JSON.stringify(record),'Aynı sürümde farklı kayıt bulundu.');
   }else{records.push(record);seen.set(key,record)}
  }
  const machines=existing.machines||incoming.machines?{machines:plant().mergeMachines(existing.machines,incoming.machines)}:{};
  const reviews=typeof module==='object'?require('./pilot-review'):root.PilotReview;
  const trials=existing.trials!==undefined||incoming.trials!==undefined?{trials:reviews.merge(existing.trials,incoming.trials)}:{};
  const forecasts=existing.forecasts!==undefined||incoming.forecasts!==undefined||trials.trials?.some(t=>t.forecastId!==undefined)?
   {forecasts:reviews.mergeForecasts(trials.trials||[],existing.forecasts,incoming.forecasts)}:{};
  const decisions=existing.trialReviews!==undefined||incoming.trialReviews!==undefined?
   {trialReviews:reviews.mergeDecisions(trials.trials||[],existing.trialReviews,incoming.trialReviews)}:{};
  const references=existing.lotReferences!==undefined||incoming.lotReferences!==undefined||trials.trials?.some(t=>t.referenceId!==undefined)?
   {lotReferences:reviews.reference.merge(existing.lotReferences,incoming.lotReferences)}:{};
  if(references.lotReferences)reviews.reference.scan(trials.trials||[],reviews.cases(trials.trials||[],decisions.trialReviews),references.lotReferences);
  const curves=typeof module==='object'?require('./process-curve'):root.ProcessCurve;
  const runs=existing.processRuns!==undefined||incoming.processRuns!==undefined?
   {processRuns:curves.merge(existing.processRuns,incoming.processRuns)}:{};
  const batch=typeof module==='object'?require('./batch-review'):root.BatchReview;
  const checks=existing.batchReviews!==undefined||incoming.batchReviews!==undefined?
   {batchReviews:batch.merge(runs.processRuns||[],existing.batchReviews,incoming.batchReviews)}:{};
  const study=typeof module==='object'?require('./response-study'):root.ResponseStudy;
  const series=existing.studies!==undefined||incoming.studies!==undefined?
   {studies:study.merge(existing.studies,incoming.studies)}:{};
  return {...existing,...references,...forecasts,...series,...machines,...trials,...decisions,...runs,...checks,records:records.sort((a,b)=>b.at.localeCompare(a.at))};
 }
 if(typeof module==='object'&&module.exports){module.exports={massPlan,estimate,experiment,parseSeries,csv,mergeBackup};return}
 const add=(p,tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;p.append(n);return n};
 const section=(p,label)=>{const d=add(p,'details',null,'expertMore');add(d,'summary',label);return d};
 const btn=(p,label,fn)=>{const b=add(p,'button',label,'btn');b.type='button';b.onclick=()=>{try{p.querySelector('[role=alert]')?.remove();fn()}catch(e){const error=p.querySelector('[role=alert]')||add(p,'p');error.setAttribute('role','alert');error.textContent=e.message}};return b};
 const field=(p,label,v)=>{
  const node=add(add(p,'label',label),'input');node.inputMode='decimal';node.value=v??'';
  const get=()=>{const s=node.value.trim();if(!s)return null;need(/^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(s),label+' sayısal olmalı.');return Number(s.replace(',','.'))};
  get.input=node;return get;
 };
 const grid=p=>add(p,'div',null,'plantRow');
 function download(data,name,mime){
  const url=URL.createObjectURL(new Blob([data],{type:mime})),a=document.createElement('a');
  a.href=url;a.download='ChemLab-pilot.'+name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
 }

 function mount(parent,d,f,index,isCurrent=()=>false){
  const box=section(parent,'Tesis, maliyet ve deney defteri');
  box.dataset.pilotSheet='1';
  box.addEventListener('toggle',()=>{
   if(!box.open||box.dataset.built)return;
   box.dataset.built='1';
   const scope=[d.projectId||'local',d.revisionId||'',index,f.title,JSON.stringify(f.rows.map(r=>[r.name,r.pct]))].join('|');
   const storage='chemlab.factory.v1';
   const read=()=>JSON.parse(localStorage.getItem(storage)||'{"version":1,"records":[]}');
   let book={};try{book=read()}catch{}
   const prior=book.records?.find(r=>r.scope===scope&&!r.variant);
   const write=data=>{
    need(data.version===1&&Array.isArray(data.records),'Kayıt sürümü tanınmadı. Yazılmadı.');
    localStorage.setItem(storage,JSON.stringify(data));
   };
   let station=prior?.station||null;
   add(box,'p',f.title+' · Yerel çalışma. Tesis ve fiyat bilgileri modele gönderilmez. Birimler TL ve kg. Eksik değerleri boş bırakın.');
   const fields={},setup=grid(box);
   const equipment=add(add(setup,'label','Hat veya cihaz kodu'),'input');equipment.maxLength=64;equipment.value=prior?.equipment||book.equipment||'';
   for(const [key,title] of Object.entries({kg:'Giriş kg',capacity:'Şarj sınırı kg',litres:'Kullanılabilir hacim L',density:'Yoğunluk kg/L',resolution:'Terazi bölüntüsü g',net:'Ölçülen net ürün kg',energy:'Enerji kWh',tariff:'TL/kWh',water:'Su tüketimi L',extra:'Diğer gider TL',...(f.kind==='spray_feed'?{moisture:'Hedef nem %'}:{})})){
    fields[key]=field(setup,title,prior?.config?.[key]??book.profile?.[key]??(key==='kg'?d.brief.known?.batchKg??d.brief.basisKg??100:null));
   }
   const review=root.PilotReview&&root.BatchPanel?.mount(box,d,f,{add,section,field,read,write,capacity:fields.capacity,resolution:fields.resolution,isCurrent});
   if(root.ProcessCurve&&root.PilotReview)root.ProcessCurve.mount(box,d,f,{add,section,btn,field,equipment,kg:fields.kg,read,write,download,review});
   if(root.StudyPanel&&root.PilotReview)root.StudyPanel.mount(box,d,f,{add,section,field,equipment,read,write,isCurrent});
   const lot=section(box,'Lot, kuru madde ve fiyatlar');
   add(lot,'p','Aynı aktif bileşeni ve aynı ölçüm bazını kullanın. Girdi yüzdeleri yaş bazdadır. Brix kuru madde yerine geçmez.');
   const refs=[];
   const rows=f.rows.map((r,n)=>{
    add(lot,'strong',r.name+' · '+fmt(r.pct)+' %');
    const g=grid(lot),x=prior?.inputs?.[n],ref=add(add(g,'label','Lot kodu'),'input');
    refs.push(ref);ref.maxLength=60;ref.value=x?.lot||'';
    const solids=field(g,'Kuru madde %',x?.solids),active=field(g,'Aktif %',x?.active),price=field(g,'TL/kg',x?.price);
    return ()=>({solids:solids(),active:active(),price:price(),lot:ref.value.trim()});
   });
   const out=add(box,'p','Kapasite, tartım ve maliyet için hesaplayın.','plantSummary');out.setAttribute('aria-live','polite');
   box.addEventListener('input',event=>{
    if([equipment,fields.capacity.input,fields.litres.input,fields.resolution.input].includes(event.target))station=null;
    if(setup.contains(event.target)||lot.contains(event.target))out.textContent='Girdiler değişti. Tartımı ve cihaz sınırlarını yeniden kontrol edin.';
   });
   const calculate=()=>{
    out.textContent='';const error=box.querySelector('[role=alert]');if(error)error.textContent='';
    const config=Object.fromEntries(Object.entries(fields).map(([k,get])=>[k,get()])),inputs=rows.map(fn=>fn());
    const p=massPlan(f.rows,config,inputs);
    const warning=root.PilotReview?.hold(d,f,p.kg);
    const text=[...(warning?['Yalnız inceleme · '+warning]:[]),'Pilot · '+fmt(p.kg)+' kg giriş · '+fmt(p.charges)+' şarj',...p.problems,
     ...p.weights.map(w=>w.name+' · '+fmt(w.kg)+' kg / '+fmt(w.g)+' g'+(p.charges>1?' · şarj başına '+fmt(w.chargeG)+' g':'')),
     'Kuru madde kg · '+fmt(p.solidsKg)+'   Aktif kg · '+fmt(p.activeKg),
     'Hammadde TL · '+fmt(p.material)+'   Toplam TL · '+fmt(p.cost)+'   Net TL/kg · '+fmt(p.unitCost),
     'Su L/kg · '+fmt(p.waterLKg)+'   Enerji kWh/kg · '+fmt(p.energyKwhKg)];
    if(config.moisture!=null)text.push('Kayıpsız toz kg · '+fmt(p.powderKg)+'   Uzaklaşan su kg · '+fmt(p.evaporated)+'   Net / teorik % · '+fmt(p.recovery));
    if(p.recovery>100)text.push('Net kütle teorik miktarı aşıyor. Gerçek nemi ve kütle kaydını doğrulayın.');
    const record={...(station?{station}:{}),version:1,scope,project:d.projectId,revision:d.revisionId||null,candidate:f.title,equipment:equipment.value.trim(),at:new Date().toISOString(),config,inputs,plan:p,status:'pilot',sop:f.manufacturingSteps,qc:f.quality,risks:f.risks,sourceIds:d.report.sourceNotes?.map(x=>x.id)||[]};
    if(warning)record.risks=[warning,...(record.risks||[])];
    if(station)text.push(plant().stationInfo(record));
    out.textContent=text.join('\n');
    return record;
   };
   const actions=grid(box);
   btn(actions,'Hesapla',calculate);
   btn(actions,'Yerel sürüm kaydet',()=>{
    const record=calculate(),data=read();
    need(data.version===1&&Array.isArray(data.records),'Kayıt sürümü tanınmadı. Yazılmadı.');
    const {capacity,litres,resolution}=record.config;
    data.profile={capacity,litres,resolution};data.equipment=record.equipment;
    data.records.unshift(record);
    localStorage.setItem(storage,JSON.stringify(data));
    out.textContent+='\nBu cihazda kaydedildi. Eski sürümler korundu.';
    history();
   });
   btn(actions,'Tartım CSV',()=>{
    const plan=calculate().plan,warning=root.PilotReview?.hold(d,f,plan.kg);
    need(!warning,warning);download('\uFEFF'+csv(plan),'csv','text/csv;charset=utf-8');
   });
   btn(actions,'Pilot dosyası JSON',()=>download(JSON.stringify(calculate(),null,2),'json','application/json'));
   btn(actions,'Yazdır / PDF',()=>{
    const r=calculate(),w=window.open('','_blank');need(w,'Yazdırma penceresine izin verin.');
    w.opener=null;const body=w.document.body;w.document.title='ChemLab · Pilot';
    add(body,'h1',f.title);add(body,'p','Laboratuvar taslağı · Üretim veya serbest bırakma onayı değildir.');
    add(body,'p',r.at+' · '+(r.project||'Yerel')+' · '+r.equipment);
    const weights=add(body,'p',out.textContent);weights.style.whiteSpace='pre-line';
    for(const [label,seq] of [['Proses',r.sop],['Kalite planı',r.qc],['Riskler',r.risks]]){
     add(body,'h2',label);for(const item of seq||[])add(body,'p',typeof item==='string'?item:Object.values(item).filter(s=>typeof s==='string').join(' · '));
    }
    add(body,'h2','Analiz kayıt formu');add(body,'p','Lot ______   Numune ______   Yöntem ______   Sonuç ______   Yetkili ______');
    for(const source of d.evidence?.sources||[])if(r.sourceIds.includes(source.id))add(body,'p',[source.id,source.title,source.url].join(' · '));
    w.print();
   });
   const log=section(box,'Sürüm geçmişi ve yedek');
   const history=()=>{
    const items=read().records.filter(x=>x.scope===scope);
    log.replaceChildren();add(log,'summary','Sürüm geçmişi ve yedek · '+items.length);
    for(const r of items)btn(log,(r.variant?'Lot '+r.variant.lot+' · ':'')+new Date(r.at).toLocaleString('tr-TR')+' · '+fmt(r.plan.kg)+' kg · JSON',()=>download(JSON.stringify(r,null,2),'json','application/json'));
    add(log,'p','Cihazlar, tahminler, deneyler, parti incelemeleri, proses ölçümleri, lotlar ve fiyatlar bu tarayıcı profilinde saklanır. Paylaşılan bir profilde gizli veri girmeyin. Şifreli tesis yedeği ve ayrı kalite projesi yedeği alın.');
    const vault=grid(log),secret=add(add(vault,'label','Tesis yedek parolası'),'input');
    secret.type='password';secret.autocomplete='new-password';secret.placeholder='En az 12 karakter';
    const encrypted=bytes=>download(bytes,'clpf','application/octet-stream');
    const backup=btn(vault,'Şifreli tesis yedeği al',async()=>{
     const password=secret.value;secret.value='';backup.disabled=true;
     try{
      const data=read();mergeBackup({version:1,records:[]},data);
      const bytes=await root.ChemProjects.encryptBook(data,password);
      if(box.isConnected){encrypted(bytes);out.textContent='Şifreli yedek indirildi. Parolayı ayrı saklayın.'}
     }catch(e){out.textContent=e.message}
     finally{backup.disabled=false}
    });
    btn(log,'Şifresiz JSON yedeği al',()=>{
     if(confirm('Ölçümler, lot ve fiyatlar şifresiz dosyaya yazılacak. Devam edilsin mi?'))download(JSON.stringify(read()),'json','application/json');
    });
    add(log,'p','Geri yükleme için parolayı girin ve .clpf dosyasını seçin. Eski JSON dosyasında parola, işlemden önceki yedeği korur. Eski sürümler korunur.');
    const input=add(add(log,'label','Tesis yedeğini birleştir'),'input');input.type='file';input.accept='.clpf,.json,application/json';
    input.onchange=async()=>{
     const selected=input.files[0];if(!selected)return;
     const password=secret.value;secret.value='';input.disabled=true;
     try{
      need(selected.size<=8388700,'Yedek 8 MiB sınırını aşıyor.');
      const json=/\.json$/i.test(selected.name);
      const parsed=json?JSON.parse(await selected.text()):await root.ChemProjects.decryptBook(new Uint8Array(await selected.arrayBuffer()),password);
      const current=read(),merged=mergeBackup(current,parsed);
      const n=merged.records.length-current.records.length+(merged.machines?.length||0)-(current.machines?.length||0)+(merged.trials?.length||0)-(current.trials?.length||0)+(merged.lotReferences?.length||0)-(current.lotReferences?.length||0)+(merged.forecasts?.length||0)-(current.forecasts?.length||0)+(merged.trialReviews?.length||0)-(current.trialReviews?.length||0)+(merged.processRuns||[]).filter(row=>{
       const old=current.processRuns?.find(x=>root.ProcessCurve.id(x)===root.ProcessCurve.id(row));
       return !old||old.closed!==row.closed||old.points.length!==row.points.length;
      }).length+(merged.batchReviews?.length||0)-(current.batchReviews?.length||0)+
       (merged.studies||[]).filter(row=>!current.studies?.some(old=>old.id===row.id&&old.samples.length===row.samples.length)).length;
      if(!n){out.textContent='Kayıtlar zaten mevcut.';return}
      const existing=current.records.length||current.lotReferences?.length||current.forecasts?.length||current.machines?.length||current.trials?.length||current.processRuns?.length||current.batchReviews?.length||current.studies?.length;
      const before=existing?await root.ChemProjects.encryptBook(current,password):null;
      if(!box.isConnected)return;
      need(JSON.stringify(read())===JSON.stringify(current),'Tesis kaydı değişti. Dosyayı yeniden açın.');
      if(!confirm(n+' yeni kayıt eklenecek.'+(before?' Önce mevcut şifreli yedeği indireceğiz.':'')+' Devam edilsin mi?'))return;
      if(before)encrypted(before);
      write(merged);box.dispatchEvent(new Event('process-restored'));root.dispatchEvent(new Event('chemlab-trials'));
      history();out.textContent=n+' kayıt eklendi. Güncel alanları yenilemek için adayı yeniden açın.';
     }catch(e){out.textContent=(e instanceof SyntaxError?'JSON okunamadı.':e.message)+' Mevcut kayıtlar korundu.'}
     finally{input.value='';input.disabled=false}
    };
   };
   if(plant())plant().mount(box,{add,section,field,grid,btn,read,write,history,calculate,fields,equipment,download,massPlan,csv,
    setStation:s=>{station=s;if(!s)out.textContent='İşlem koşulları değişti. Cihazları yeniden karşılaştırın.'},
    fillLot:(i,value)=>{
     const ref=refs[i];need(ref&&!ref.value.trim(),'Mevcut lot kodu korundu. Referans lotu kontrol edin.');
     ref.value=value;ref.dispatchEvent(new Event('input',{bubbles:true}));
    }
   });
   else add(box,'p','Cihaz ve lot araçları yüklenemedi. Bağlantı geri geldiğinde sayfayı yenileyin.');
   try{history()}catch{add(log,'p','Kayıt okunamadı. Mevcut veriler değiştirilmedi.')}
   const time=section(box,'İki sütunlu hızlı süre hesabı');
   add(time,'p','Aynı hat, yöntem, ürün ve birim için artan değerleri girin. Her satırda dakika ve değer arasına noktalı virgül koyun. Geçmiş partileri boş satırla ayırın. Hata hesabı için son dakika geçmiş partide de ölçülmüş olmalıdır.');
   const now=add(add(time,'label','Güncel parti'),'textarea');now.placeholder='0;10\n5;12\n10;14';
   const file=add(add(time,'label','Ölçüm CSV yükle'),'input');file.type='file';file.accept='.csv,text/csv';
   const old=add(add(time,'label','Geçmiş partiler'),'textarea');
   const target=field(time,'Hedef değer'),line=add(time,'p');
   let edit=0;
   time.addEventListener('input',()=>{edit++;line.textContent=''});
   file.onchange=async()=>{try{const request=++edit,f=file.files[0];need(f&&f.size<100000,'Dosya 100 KB altında olmalı.');const raw=await f.text();if(request!==edit)return;parseSeries(raw);now.value=raw;line.textContent='CSV alındı. Birimi ve değerleri kontrol edin.'}catch(e){line.textContent=e.message}};
   btn(time,'Eğriyi karşılaştır',()=>{
    line.textContent='';const v=estimate(parseSeries(now.value),target(),old.value.trim()?old.value.trim().split(/\r?\n\s*\r?\n/).map(parseSeries):[]);
    line.textContent='Doğrusal varsayım · '+fmt(v.rate)+' birim/dk · kalan '+fmt(v.remaining)+' dk · '+v.count+' geçmiş partide ortalama mutlak hata (dk) '+fmt(v.mae)+'. Otomatik durdurma ayarı değildir.';
   });
   const doe=section(box,'İki faktörlü deney tasarımı');
   add(doe,'p','A ve B için önceden güvenli bulunan iki düzey belirleyin. Düşük/düşük kontrol olsun. Rastgele sırada bağımsız tekrar yapın. Aynı birimdeki yanıtı girin.');
   const conditions=['A− B−','A+ B−','A− B+','A+ B+'],collect=conditions.flatMap(c=>{const g=grid(doe);return [1,2].map(n=>field(g,c+' · tekrar '+n))});
   const result=add(doe,'p');
   btn(doe,'Etkileri karşılaştır',()=>{
    result.textContent='';const v=experiment(collect.map(get=>get()));
    result.textContent=Object.entries(v.effects).map(([k,x])=>k+' '+fmt(x)).join(' · ')+' · Birleşik tekrar sapması '+fmt(v.repeat)+'. '+v.next+' Bu tarama istatistiksel anlamlılık veya optimum kanıtı değildir.';
   });
  },{once:false});
 }
 root.FactoryLab={mount,massPlan,mergeBackup};
})(typeof window==='object'?window:globalThis);
