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
  const toSolids=s=>s?Number(s.measured.replace(',','.'))*({'%':1,'% k/k':1,'g/kg':0.1,'mg/kg':0.0001})[s.labUnit]:null;
  const dry=toSolids(source.solids);
  need(dry==null||inputs[row].solids==null||Math.abs(dry-inputs[row].solids)<1e-7,'Referans kuru madde ile COA uyuşmuyor.');
  const updated=inputs.map((v,i)=>i!==row?v:{lot:alternative.sample.lot,active:alternative.fraction*100,solids:toSolids(alternative.solids),price:price??null});
  const cost=[inputs[row].price,inputs[balance].price,price].every(finite)?
   assay.cost(project.events,result.raw,{source:inputs[row].price,candidate:price,balance:inputs[balance].price}):null;
  const trace={project:project.id,version:project.version,row,balance,sourceLot:source.sample.lot,lot:alternative.sample.lot,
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
 const api={profile,machineList,evaluate,compare,rebalance,mergeMachines};
 if(typeof module==='object'&&module.exports){module.exports=api;return}
 root.PlantProfile=api;
})(globalThis);
