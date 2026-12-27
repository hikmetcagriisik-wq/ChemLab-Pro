'use strict';
(function(root){
 const assay=typeof module==='object'?require('./assay'):root.ChemAssay;
 const need=(ok,msg)=>{if(!ok)throw Error(msg)};
 const finite=Number.isFinite;
 const fmt=n=>finite(n)?n.toLocaleString('tr-TR',{maximumSignificantDigits:8}):'bilinmiyor';
 const kinds=['Kazan','Karıştırıcı','Homojenizatör','Ekstraksiyon kolonu','Filtre','Santrifüj','Evaporatör','Sprey kurutucu','Terazi','Laboratuvar cihazı','Depo','Dolum'];
 const limits={minimum:'En az yük kg',capacity:'En fazla yük kg',litres:'Çalışma hacmi L',resolution:'Bölüntü g',rate:'Ölçülen debi kg/sa',setup:'Şarj hazırlığı dk',heat:'Üst sıcaklık °C',pressure:'Üst basınç bar(g)',speed:'Üst devir rpm'};
 const key=s=>s.trim().normalize().toLocaleUpperCase('tr-TR');
 const str=(s,max)=>typeof s==='string'&&s.trim()&&s.length<=max&&!/[\x00-\x1f]/.test(s);
 const date=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&finite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
 function profile(raw){
  need(str(raw?.code,64)&&kinds.includes(raw.kind),'Cihaz kodunu ve türünü seçin.');
  const row={code:raw.code.trim(),kind:raw.kind};
  for(const k of ['material','conditions']){
   need(raw[k]==null||raw[k]===''||str(raw[k],160),'Malzeme ve koşullar tek satırda, en çok 160 karakter olmalı.');
   row[k]=(raw[k]||'').trim();
  }
  for(const k in limits){
   const v=raw[k]??null;
   const min=k==='heat'?-273.15:['minimum','setup','pressure'].includes(k)?0:Number.MIN_VALUE;
   need(v===null||finite(v)&&v>=min&&v<=1e9,limits[k]+' aralık dışında.');
   row[k]=v;
  }
  need(row.capacity===null||row.minimum<=row.capacity,'En az yük kapasiteyi aşıyor.');
  return row;
 }
 function machineList(raw=[]){
  need(Array.isArray(raw)&&raw.length<=500,'Cihaz listesi okunamadı veya 500 kayıt sınırı aşıldı.');
  const seen=new Set();
  return raw.map(r=>{
   const m=profile(r),id=key(m.code);
   need(!seen.has(id),'Aynı kodla iki cihaz var.');seen.add(id);
   return m;
  });
 }
 // Only compare alternative stations handling the same incoming batch.
 // Never assume feed mass survives extraction, concentration or drying.
 function evaluate(machine,plan,request={}){
  const m=profile(machine),unknown=[],blocks=[];
  need(finite(plan?.kg)&&plan.kg>0&&plan.weights?.length&&plan.weights.every(r=>finite(r.g)&&r.g>0),'Önce tartımı hesaplayın.');
  const {density}=request;
  need(density==null||finite(density)&&density>0,'Yoğunluğu doğrulayın.');
  const volumetric=m.litres&&density?m.litres*density:null;
  if(m.litres&&!density)unknown.push('Hacim için yoğunluk gerekli.');
  const cap=Math.min(m.capacity??Infinity,volumetric??Infinity);
  const count=finite(cap)?Math.ceil(plan.kg/cap):null;
  need(count===null||Number.isSafeInteger(count)&&count>0,'Şarj sayısı aralık dışında.');
  const charge=count?plan.kg/count:null;
  if(!count)unknown.push('Girdi kapasitesi eksik.');
  if(count&&m.minimum!=null&&charge<m.minimum)blocks.push('Eşit şarj en az yükün altında. Daha küçük bir cihaz deneyin.');
  if(!m.resolution)unknown.push('Terazi bölüntüsü eksik.');
  else if(count)for(const r of plan.weights)if(r.g/count<m.resolution)blocks.push(r.name+' için daha hassas terazi gerekli.');
  for(const k of ['heat','pressure','speed']){
   const v=request[k];if(v==null)continue;
   need(finite(v)&&v>=(k==='heat'?-273.15:0)&&v<=1e9,'İstenen proses değeri aralık dışında.');
   if(m[k]===null)unknown.push(limits[k]+' bilinmiyor.');
   else if(v>m[k])blocks.push(limits[k]+' sınırı aşılıyor.');
  }
  const minutes=m.rate&&count&&m.setup!=null?60*plan.kg/m.rate+count*m.setup:null;
  need(minutes===null||finite(minutes),'Debi aralık dışında.');
  return {machine:m,count,charge,minutes,blocks,unknown,
   limit:!count?null:cap===volumetric?'hacim':'kütle',state:blocks.length?'blocked':unknown.length?'missing':'candidate'};
 }
 function compare(machines,kind,plan,request){
  const order={candidate:0,missing:1,blocked:2};
  return machineList(machines).filter(m=>m.kind===kind).map(m=>evaluate(m,plan,request))
   .sort((a,b)=>order[a.state]-order[b.state]||(a.count??Infinity)-(b.count??Infinity)||a.machine.code.localeCompare(b.machine.code,'tr'));
 }
 const checks=['Hammadde kimliği, ticari form ve saflık uygun','Taşıyıcı, faz ve çözünürlük uygun','Spektrum, ton ve stabilite incelendi','Dengeleme girdisi ve kullanım koşulları incelendi'];
 function verifyRanges(bounds,main,other){
  for(const [k,title,value] of [['dose','Aday girdi',main],['balance','Dengeleme',other]]){
   const min=bounds?.[k+'Min'],max=bounds?.[k+'Max'];
   need(finite(min)&&finite(max)&&min>=0&&min<=max&&max<=100,title+' için belgeli alt ve üst yüzde sınırlarını girin.');
   need(value>=min-1e-9&&value<=max+1e-9,title+' %'+fmt(value)+' ile izin verilen %'+fmt(min)+'–'+fmt(max)+' aralığının dışında. Başka bir lot ya da dengeleme girdisi inceleyin.');
  }
 }
 function rebalance(record,project,x,today){
  const {row,balance,stock,expiry,price,production}=x;
  const {plan,inputs}=record;
  need(Number.isInteger(row)&&Number.isInteger(balance)&&row!==balance&&plan.weights[row]&&plan.weights[balance],'İki farklı reçete satırı seçin.');
  need(project?.id===x.project&&project.version===x.version&&Array.isArray(project.events),'Kalite projesi değişti. Yeniden okuyun.');
  need(date(today)&&date(production)&&production>=today&&date(expiry)&&expiry>=production,'Üretim günü ve aday lotun son kullanım tarihini kontrol edin.');
  need(finite(stock)&&stock>=0&&stock<=1e10,'Aday lotun kullanılabilir stok miktarını girin.');
  need(price==null||finite(price)&&price>=0&&price<=1e10,'Aday fiyatını kontrol edin.');
  need(str(x.owner,48)&&str(x.spec,96),'Kontrol eden rumuzu ve karşılaştırma belgesi gerekli.');
  need(checks.every((_,i)=>x.approvals?.[i]===true),'Teknik uygunluk kontrolleri tamamlanmalı. Uyumsuzluk varsa ikameyi durdurun.');
  const orig=plan.weights[row],buffer=plan.weights[balance];
  need(inputs[row]?.lot,'Lot, kuru madde ve fiyatlar bölümüne referans lot kodunu girin.');
  const result=assay.plan(project.events,{...x,batch:plan.kg,amount:orig.kg,balance:buffer.kg,target:plan.kg,origin:'manual'});
  const {source,alternative,activeKg,replacementKg,balanceKg}=result;
  need(key(source.sample.lot)===key(inputs[row].lot),'Seçilen COA, reçete satırının lotu ile eşleşmiyor.');
  need([source,alternative].every(({check,solids})=>[check,solids].filter(Boolean).every(c=>date(c.date)&&c.date<=today)),'İleri tarihli veya eksik COA kullanılamaz.');
  need(inputs[row].active==null||Math.abs(inputs[row].active-source.fraction*100)<1e-7,'Referans aktif oranı ile COA uyuşmuyor.');
  need(balanceKg>1e-10,'Dengeleme satırı sıfırlanıyor. Formülü ayrıca inceleyin.');
  need(replacementKg<=stock+Number.EPSILON*stock*8,'Stok yetersiz. Eksik '+fmt(replacementKg-stock)+' kg. Parti miktarını azaltın veya yeni lotu kontrol edin.');
  const next=plan.weights.map(({name,form,pct},i)=>({name,form,pct:i===row?replacementKg/plan.kg*100:i===balance?balanceKg/plan.kg*100:pct}));
  verifyRanges(x.bounds,next[row].pct,next[balance].pct);
  const toSolids=s=>s?Number(s.measured.replace(',','.'))*({'%':1,'% k/k':1,'g/kg':0.1,'mg/kg':0.0001})[s.labUnit]:null;
  const dry=toSolids(source.solids);
  need(dry==null||inputs[row].solids==null||Math.abs(dry-inputs[row].solids)<1e-7,'Referans kuru madde ile COA uyuşmuyor.');
  const updated=inputs.map((v,i)=>i!==row?v:{lot:alternative.sample.lot,active:alternative.fraction*100,solids:toSolids(alternative.solids),price:price??null});
  const cost=[inputs[row].price,inputs[balance].price,price].every(finite)?
   assay.cost(project.events,result.raw,{source:inputs[row].price,candidate:price,balance:inputs[balance].price}):null;
  const trace={bounds:{...x.bounds},project:project.id,version:project.version,row,balance,sourceLot:source.sample.lot,lot:alternative.sample.lot,
   metric:source.check.metric,method:source.check.labMethod,control:result.raw,activeKg,replacementKg,balanceKg,stock,production,expiry,
   remaining:Math.max(0,stock-replacementKg),difference:cost?.difference??null,owner:x.owner,spec:x.spec,checks};
  return {next,updated,trace};
 }
 const mergeMachines=(existing,incoming)=>{
  const result=machineList(existing);
  for(const m of machineList(incoming)){
   const old=result.find(r=>key(r.code)===key(m.code));
   if(old)need(JSON.stringify(old)===JSON.stringify(m),'Aynı kodda farklı cihaz var. Önce kodları ayırın.');
   else result.push(m);
  }
  return machineList(result);
 };
 const describe=r=>[
  r.machine.code+' · '+({candidate:'Girilen sınırlar içinde',missing:'Eksik bilgi',blocked:'Uygun değil'})[r.state],
  r.count?r.count+' eşit şarj × '+fmt(r.charge)+' kg · sınırlayan '+r.limit:'Şarj hesabı bekliyor',
  'İşlem ve hazırlık süresi dk · '+fmt(r.minutes),...r.blocks,...r.unknown
 ].join('\n');
 function stationInfo(record){
  const s=record.station;
  if(!s)return '';
  const m=profile(s.machine),c=record.config;
  need(m.code===record.equipment&&m.capacity===c.capacity&&m.litres===c.litres&&m.resolution===c.resolution,'Cihaz ile tartım ayarları uyuşmuyor.');
  const r=evaluate(m,record.plan,{...s.request,density:c.density});
  return [m.kind,m.material,m.conditions,describe(r),'Yalnız girilen sınırlar kontrol edildi. Proses ve güvenlik onayı gerekir.'].filter(Boolean).join('\n');
 }
 function validateVariant(record){
  if(record.variant===undefined)return;
  const x=record.variant,{weights,kg}=record.plan,a=weights[x?.row],b=weights[x?.balance];
  const near=(v,w)=>finite(v)&&finite(w)&&Math.abs(v-w)<=1e-9*Math.max(1,Math.abs(w));
  need(a&&b&&a!==b&&near(a.kg,x.replacementKg)&&near(b.kg,x.balanceKg)&&near(a.activeKg,x.activeKg)&&
   near(kg,x.control?.target)&&near(kg,x.control?.batch)&&near(a.kg+b.kg,x.control.amount+x.control.balance)&&
   x.control.amount>0&&x.control.balance>0&&near(x.stock-a.kg,x.remaining)&&x.remaining>=0&&
   str(x.lot,60)&&x.lot===record.inputs[x.row].lot&&str(x.sourceLot,60)&&key(x.sourceLot)!==key(x.lot)&&
   date(x.production)&&date(x.expiry)&&x.expiry>=x.production&&str(x.owner,48)&&str(x.spec,96)&&
   str(x.project,100)&&Number.isSafeInteger(x.version)&&x.version>0&&str(x.metric,200)&&str(x.method,200)&&
   (x.difference===null||finite(x.difference))&&JSON.stringify(x.checks)===JSON.stringify(checks),
   'Lot denemesi ile tartımlar uyuşmuyor.');
  verifyRanges(x.bounds,a.pct,b.pct);
 }
 function mount(box,ctx){
  const {add,section,field,grid,btn,read,write,history,calculate,fields,equipment,download,massPlan,csv,fillLot}=ctx;
  const select=(p,label)=>{const s=add(add(p,'label',label),'select');s.setAttribute('aria-label',label);return s};
  const option=(s,label,v)=>{const o=add(s,'option',label);o.value=v};
  const input=(p,label,max=64,type='text')=>{const n=add(add(p,'label',label),'input');n.maxLength=max;n.type=type;return n};
  const readFields=fields=>Object.fromEntries(Object.entries(fields).map(([k,get])=>[k,get()]));
  const stations=section(box,'Cihazlarım ve kapasite karşılaştırması');
  stations.dataset.stations='1';
  add(stations,'p','Aynı girdiyi işleyebilen cihazları karşılaştırın. Birden çok işlem adımının yükü farklıysa her birini kendi girişiyle hesaplayın.');
  const g=grid(stations),kind=select(g,'Ekipman türü');
  for(const name of kinds)option(kind,name,name);
  const request={};
  for(const [k,title] of Object.entries({heat:'İşlem sıcaklığı °C',pressure:'İşlem basıncı bar(g)',speed:'İşlem devri rpm'}))request[k]=field(g,title);
  const edit=section(stations,'Yeni cihaz ekle');
  add(edit,'p','Çalışma sınırlarını cihaz belgenizden girin. Bilinmeyen değerleri boş bırakın. Değişen cihaz için yeni bir sürüm kodu kullanın.');
  const form=grid(edit),code=input(form,'Cihaz kodu'),material=input(form,'Temas malzemesi',160),conditions=input(form,'Koşullar ve altyapı',160);
  const args=Object.fromEntries(Object.entries(limits).map(([k,title])=>[k,field(form,title)]));
  const info=add(stations,'p'),options=add(stations,'div',null,'stationOptions');
  info.setAttribute('aria-live','polite');
  const render=()=>{
   options.replaceChildren();
   for(const el of stations.querySelectorAll('[role=alert]'))el.remove();
   const list=machineList(read().machines);
   const n=list.filter(r=>r.kind===kind.value).length;
   info.textContent=n+' '+kind.value.toLocaleLowerCase('tr-TR')+' · '+list.length+' kayıtlı cihaz. Süre, debi ve hazırlık süresinden hesaplanır. Temizlik ve bekleme dahil değildir.';
   if(!n){edit.open=true;return}
   const base=calculate(),req=readFields(request);
   for(const r of compare(list,kind.value,base.plan,{...req,density:base.config.density})){
    const card=add(options,'div',null,'stationCard'),m=r.machine;
    card.dataset.screen=r.state;
    add(card,'strong',m.code+' · '+m.kind);
    add(card,'p',[m.material,m.conditions,...Object.keys(limits).filter(k=>m[k]!=null).map(k=>limits[k]+' '+fmt(m[k]))].filter(Boolean).join(' · '));
    add(card,'p',describe(r),'plantSummary');
    if(r.state==='candidate')btn(card,'Pilota aktar · '+m.code,()=>{
     const fresh=machineList(read().machines).find(x=>x.code===m.code);
     need(JSON.stringify(fresh)===JSON.stringify(m),'Cihaz kaydı değişti. Yenileyin.');
     const now=calculate();
     need(evaluate(m,now.plan,{...req,density:now.config.density}).state==='candidate','Yeniden karşılaştırın.');
     equipment.value=m.code;for(const k of ['capacity','litres','resolution'])fields[k].input.value=m[k]??'';
     ctx.setStation({machine:m,request:req});
     epoch++;calculate();invalidateLot();
     for(const c of activeChecks)c.checked=false;
     info.textContent=m.code+' pilot alanlarına aktarıldı. Malzeme, koşullar ve ölçüm toleransını doğrulayın.';
    });
   }
  };
  btn(edit,'Cihazı yerel kaydet',()=>{
   const m=profile({code:code.value,material:material.value,conditions:conditions.value,kind:kind.value,...readFields(args)});
   const current=read();current.machines=mergeMachines(current.machines,[m]);write(current);
   for(const n of form.querySelectorAll('input'))n.value='';
   edit.open=false;render();
  });
  btn(g,'Cihazları karşılaştır',render);
  kind.onchange=()=>{options.replaceChildren();info.textContent='Bu tür için karşılaştırmayı yenileyin.'};
  add(stations,'p','Önce eksiksiz adaylar, sonra daha az şarj gerektirenler gösterilir. Uyum yalnızca girilen sayısal sınırlara göredir. Malzeme, temizlik, işlem ve iş güvenliği ayrıca incelenmeli.');
  const lots=section(box,'COA ile lot değişimi');
  lots.dataset.substitute='1';
  add(lots,'p','Projeler ve numuneler içindeki iki farklı lotun kontrollerini seçin. Aynı aktif ve aynı yöntem gerekir. Yalnız bu girişten gelen aktif kütlesi korunur.');
  const notice=add(lots,'p');notice.setAttribute('role','status');
  const controls=add(lots,'div'),preview=add(lots,'div');
  function invalidateLot(){preview.replaceChildren();notice.textContent=''}
  let epoch=0,activeChecks=[];
  box.addEventListener('input',event=>{
   epoch++;invalidateLot();options.replaceChildren();
   if(!activeChecks.includes(event.target))for(const c of activeChecks)c.checked=false;
   if(!lots.contains(event.target))info.textContent='Girdiler değişti. Yeniden karşılaştırın.';
   if(g.contains(event.target))ctx.setStation(null);
  });
  async function run(action){
   const rev=++epoch;notice.textContent='Yerel kayıtlar okunuyor…';
   try{
    const projects=await root.ChemProjects.repository(indexedDB).all();
    if(rev!==epoch||!box.isConnected)return;
    notice.textContent='';action(projects);
   }catch(e){if(rev===epoch){preview.replaceChildren();notice.textContent=e.message||'Yerel COA kayıtları okunamadı.'}}
  }
  const today=()=>{const d=new Date();return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10)};
  const choose=project=>{
   const panel=add(controls,'div'),first=grid(panel),base=calculate();
   const line=select(first,'Değişecek satır'),balance=select(first,'Dengeleme satırı');
   for(const n of [line,balance]){
    option(n,'Satır seçin','');
    base.plan.weights.forEach((w,i)=>option(n,[w.name,w.form,fmt(w.kg)+' kg'].filter(Boolean).join(' · '),i));
   }
   const values={},samples=project.events.filter(e=>e.type==='sample');
   const tests=project.events.filter(e=>e.type==='inspection'&&e.assayBasis);
   for(const [k,label] of [['sourceId','Referans COA'],['alternativeId','Aday COA'],['sourceSolids','Referans KM kontrolü'],['alternativeSolids','Aday KM kontrolü']]){
    const sel=values[k]=select(first,label),dry=k.endsWith('Solids');
    option(sel,dry?'Yalnız kuru baz için':'Kontrol seçin','');
    for(const t of tests.filter(t=>dry===(t.assayBasis==='solids'))){
     const lot=samples.find(s=>s.id===t.sampleId).lot;
     option(sel,[lot,t.metric,t.measured+' '+t.labUnit,t.labMethod,t.certId,t.date].join(' · '),t.id);
    }
   }
   const summary=add(panel,'p',null,'plantSummary');
   const bind=()=>{
    const selected=[line,balance].map(n=>base.plan.weights[n.value]).filter(Boolean);
    summary.textContent=selected.map(w=>[w.name,w.form,fmt(w.pct)+' %'].filter(Boolean).join(' · ')).join('\n')||'İkame için iki satır seçin.';
    for(const [id,km] of [['sourceId','sourceSolids'],['alternativeId','alternativeSolids']]){
     const sample=tests.find(t=>t.id===values[id].value);
     const solids=values[km];solids.parentElement.hidden=sample?.assayBasis!=='dry';
     const valid=tests.filter(t=>t.assayBasis==='solids'&&sample?.assayBasis==='dry'&&t.sampleId===sample.sampleId);
     for(const o of solids.options)if(o.value)o.disabled=!valid.some(t=>t.id===o.value);
     solids.value=valid.length===1?valid[0].id:'';
    }
   };
   line.onchange=balance.onchange=values.sourceId.onchange=values.alternativeId.onchange=bind;bind();
   btn(first,'Referans lotu boş satıra al',()=>{
    const entry=tests.find(t=>t.id===values.sourceId.value);
    need(entry&&line.value!=='','Referans COA ve reçete satırını seçin.');
    fillLot(+line.value,samples.find(s=>s.id===entry.sampleId).lot);
    invalidateLot();notice.textContent='Referans lot satıra aktarıldı. Mevcut bir kodun üzerine yazılmaz.';
   });
   const stock=field(first,'Aday stok kg'),price=field(first,'Aday TL/kg');
   const production=input(first,'Planlanan gün',10,'date'),expiry=input(first,'Aday son kullanım',10,'date');
   production.value=today();
   add(panel,'p','Bu reçete için belgelenmiş kütle yüzdesi sınırlarını girin. Dengeleme satırını değiştirmek tat, doku ve güvenlik incelemesi gerektirir.');
   const intervals=grid(panel),bounds={};
   for(const [k,label] of Object.entries({doseMin:'Aday alt %',doseMax:'Aday üst %',balanceMin:'Dengeleme alt %',balanceMax:'Dengeleme üst %'}))bounds[k]=field(intervals,label);
   const owner=input(first,'Kontrol eden rumuzu',48),spec=input(first,'Karşılaştırma belge kodu',96);
   add(panel,'p','Belge ve kayıtları inceleyerek onaylayın. Renk etkisi, mevzuat ve stabilite eşdeğerliği kütleden kanıtlanamaz.');
   const approvals=checks.map(c=>{const label=add(panel,'label',null,'stationCheck'),n=add(label,'input');n.type='checkbox';add(label,'span',c);return n});
   activeChecks=approvals;
   const calculateVariant=list=>{
    const live=list.find(p=>p.id===project.id);
    need(live&&live.version===project.version&&JSON.stringify(live)===JSON.stringify(project),'Kalite kaydı değişti. Projeleri yeniden okuyun.');
    const r=calculate();
    const ctx={...Object.fromEntries(Object.entries(values).map(([k,s])=>[k,s.value||null])),
     project:project.id,version:project.version,row:parseInt(line.value,10),balance:parseInt(balance.value,10),
     bounds:readFields(bounds),stock:stock(),price:price(),expiry:expiry.value,production:production.value,owner:owner.value.trim(),spec:spec.value.trim(),approvals:approvals.map(n=>n.checked)};
    const {next,updated,trace}=rebalance(r,live,ctx,today());
    // Never copy observations of an earlier production run into a new lot scenario.
    const config={...r.config,net:null,energy:null,water:null,extra:null},plan=massPlan(next,config,updated);
    const draft={...r,inputs:updated,config,plan,variant:trace};
    validateVariant(draft);
    if(r.station)need(evaluate(r.station.machine,plan,{...r.station.request,density:config.density}).state!=='blocked','Yeni lot için tartım sınırını gözden geçirin.');
    return draft;
   };
   btn(panel,'Lot denemesini hesapla',()=>run(list=>{
    preview.replaceChildren();
    const draft=calculateVariant(list),{plan,variant:v}=draft;
    const change=(id,amount)=>plan.weights[id].name+' · '+fmt(amount)+' → '+fmt(plan.weights[id].kg)+' kg · %'+fmt(amount/plan.kg*100)+' → %'+fmt(plan.weights[id].pct);
    add(preview,'strong',v.sourceLot+' → '+v.lot+' · ayrı pilot');
    add(preview,'p',[change(v.row,v.control.amount),change(v.balance,v.control.balance),
     'Korunan aktif '+fmt(v.activeKg)+' kg · '+v.metric+' / '+v.method,
     'Kalan stok '+fmt(v.remaining)+' kg · İki girdinin maliyet farkı '+fmt(v.difference)+' TL',
     ...plan.problems,stationInfo(draft),'Net çıkış, enerji, su ve ek gider yeniden ölçülecek. Reçete ve stok değişmedi.'].filter(Boolean).join('\n'),'plantSummary');
    const rev=JSON.stringify({...draft,at:null});
    const act=(label,fn)=>btn(preview,label,()=>run(fresh=>{
     const reviewed=calculateVariant(fresh);
     need(JSON.stringify({...reviewed,at:null})===rev,'Taslak değişti. Yeniden hesaplayın.');
     fn(reviewed);
    }));
    act('Lot tartımı CSV',r=>download('\uFEFF'+csv(r.plan,r.inputs),'csv','text/csv;charset=utf-8'));
    act('Denemeyi ayrı sürüm kaydet',r=>{
     const data=read();
     data.records.unshift(r);write(data);history();
     preview.replaceChildren();notice.textContent='Lot denemesi ayrı kaydedildi. Sürüm geçmişinden JSON dosyasını açabilirsiniz.';
    });
   }));
  };
  const load=btn(lots,'Yerel COA kayıtlarını getir',()=>{
   controls.replaceChildren();preview.replaceChildren();
   run(list=>{
    const valid=list.filter(r=>r.events.some(e=>e.type==='inspection'&&e.assayBasis));
    need(valid.length,'Analiz esaslı kontrol bulunamadı. Projeler ve numuneler bölümünde iki lot ve COA kontrolünü kaydedin.');
    const top=grid(controls),project=select(top,'Kalite projesi');
    option(project,'Proje seçin','');
    for(const p of valid)option(project,p.title+' · v'+p.version,p.id);
    project.onchange=()=>{
     controls.replaceChildren(top);invalidateLot();
     if(project.value)try{choose(valid.find(p=>p.id===project.value))}catch(e){notice.textContent=e.message}
    };
   });
  });
  lots.insertBefore(load,notice);
  window.addEventListener('storage',function stale(e){
   if(!box.isConnected){window.removeEventListener('storage',stale);return}
   if(e.key===null||e.key==='chemlab.factory.v1'){
    epoch++;options.replaceChildren();invalidateLot();ctx.setStation(null);
    info.textContent='Tesis defteri başka bir sekmede değişti. Bilgileri yeniden karşılaştırın.';
   }
  });
 }
 const api={mount,stationInfo,validateVariant,profile,machineList,evaluate,compare,rebalance,mergeMachines};
 if(typeof module==='object'&&module.exports){module.exports=api;return}
 root.PlantProfile=api;
})(globalThis);
