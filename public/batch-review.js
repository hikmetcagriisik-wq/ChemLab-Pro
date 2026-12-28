(function(root){
 'use strict';
 const local=typeof module==='object'&&module.exports;
 const engine=()=>local?require('./engineering'):root.ChemEngineering;
 const projects=()=>local?require('./projects'):root.ChemProjects;
 const curves=()=>local?require('./process-curve'):root.ProcessCurve;
 const need=(ok,msg)=>{if(!ok)throw Error(msg)};
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const code=s=>typeof s==='string'&&s.trim()===s&&s.length>0&&s.length<=64&&!/[\u0000-\u001f]/.test(s);
 const key=s=>s.normalize('NFKC').trim().toUpperCase().replace(/İ/g,'I').replace(/\s+/g,' ');
 const number=(v,min=0,max=1e9)=>Number.isFinite(v)&&v>=min&&v<=max;
 const kg=v=>number(v,1e-6,50000);
 const sum=values=>values.reduce((a,b)=>a+b,0);
 const dot=(a,b)=>sum(a.map((n,i)=>n*b[i]));
 const exact=(obj,fields)=>need(obj&&typeof obj==='object'&&!Array.isArray(obj)&&same(Object.keys(obj).sort(),fields.split(' ').sort()),'Parti kaydının alanlarını kontrol edin.');
 const modes={strength:'Renk gücü ve paçal',joint:'Renk gücü + Brix',brix:'Brix ve su dengesi',ph:'pH ve titrasyon',tone:'Ton karşılaştırması'};
 const gates={safety:'Gıda güvenliği ve kontaminasyon incelemesi tamam. Kritik sapma yok.',
  legal:'Mevzuat, ürün kategorisi ve kullanım amacı için deneme uygun.',
  trace:'İzlenebilirlik, alerjen, raf ömrü ve lot durumları kontrol edildi.',
  quality:'Kalite birimi bu laboratuvar denemesini yazılı olarak uygun buldu.',
  method:'Aynı yöntem ve ölçüm bazı doğrulandı. Seçilen hesap bu matris için geçerli.'};
 const hold='DUR · Partiyi ayırın. Kalite sorumlusuna bildirin. Paçal, tadım veya yeniden işleme önerisi yok.';
 function screen(classification,checks){
  need(classification==='analytical',hold);
  exact(checks,Object.keys(gates).join(' '));
  for(const k of Object.keys(gates))need(checks[k]===true,'İnceleme eksik. '+gates[k]);
 }
 // Follow the upstream graph across local projects. A matching lot name is conservative,
 // never proof of an equivalent product or evidence of clearance.
 function trace(lots,list){
  need(Array.isArray(list),'Yerel proje kayıtları okunamadı.');
  const api=projects(),parents=new Map(),tracked=new Set(lots.map(key)),matched=new Set(),versions=[];
  const groups=list.map(p=>{
   const graph=api.lotGraph(p);
   for(const edge of graph.active){
    const from=key(graph.samples.get(edge.inputId).lot),to=key(graph.samples.get(edge.sampleId).lot);
    if(!parents.has(to))parents.set(to,new Set());
    parents.get(to).add(from);
   }
   return {p,graph};
  });
  for(const lot of tracked)for(const from of parents.get(lot)||[])tracked.add(from);
  for(const {p,graph} of groups){
   const relevant=id=>{
    const s=graph.samples.get(id);
    return !!s&&tracked.has(key(s.lot));
   };
   const hits=[...graph.samples.values()].filter(s=>relevant(s.id));
   if(!hits.length)continue;
   for(const s of hits)matched.add(key(s.lot));
   versions.push([p.id,p.version]);
   const {open,exceptions,review}=api.summarize(p);
   const replaced=new Set(p.events.filter(x=>x.type==='inspection').map(x=>x.recheckOf).filter(Boolean));
   const stop=msg=>{throw Error(hold+' '+msg+' Bağlı girdileri Projeler ve numuneler ekranından inceleyin.')};
   if(open.some(x=>relevant(x.sampleId)))stop('Açık uygunsuzluk var.');
   if(p.events.some(x=>x.type==='inspection'&&relevant(x.sampleId)&&!replaced.has(x.id)&&x.status!=='inside'))stop('COA kontrolü sonuçlanmadı veya sınır dışında.');
   if(exceptions.some(x=>relevant(x.sample.id)&&x.state!=='Etkinlik doğrulandı'))stop('Renk incelemesi açık.');
   if(p.events.some(x=>relevant(x.sampleId)&&review.points.get(x.id)?.checks.some(c=>c.status!=='inside'&&!c.closed)))stop('Faz veya stabilite incelemesi açık.');
  }
  return {versions:versions.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0),matched:lots.filter(v=>matched.has(key(v))).length,upstream:tracked.size-lots.length};
 }
 function dimensions(mode){
  if(mode==='joint')return ['strength','brix'];
  return [mode];
 }
 function validateReading(pair,dim){
  const max={strength:1e9,brix:100,ph:14,tone:1e4}[dim];
  need(Array.isArray(pair)&&pair.length===2&&number(pair[0],0,max)&&number(pair[1],0,max),'Her ölçüm ve ± payı gerekli. Bilinmeyen payı sıfır girmeyin.');
 }
 function checkReading([v,u],[low,,high],distance=false){
  const e=Number.EPSILON*16*Math.max(1,v,u,low,high);
  if(v-u>high+e||v+u<low-e)return 'outside';
  return (distance||v-u>=low-e)&&v+u<=high+e?'inside':'overlap';
 }
 function validate(x){
  exact(x,'mode classification checks permit lot kg run method unit values targets stocks pilot capacity detail');
  screen(x.classification,x.checks);
  need(code(x.permit)&&code(x.lot)&&code(x.method),'Lot, yöntem ve yazılı inceleme kodu zorunlu.');
  need(Object.hasOwn(modes,x.mode)&&typeof x.mode==='string','İnceleme türü geçersiz.');
  need(kg(x.kg)&&number(x.pilot,.001,1e6)&&x.pilot<=1000*x.kg&&kg(x.capacity)&&x.capacity>=x.kg,'Kalan net kg, başlangıç numunesi g ve cihaz kapasitesini kontrol edin.');
  const dims=dimensions(x.mode),mix=dims[0]==='strength';
  need(mix?['CU','E1%','A','Yöntem birimi'].includes(x.unit):x.unit===({ph:'pH',tone:'ΔE00',brix:'°Bx'})[x.mode],'Ölçüm birimi uygun değil.');
  need(Array.isArray(x.targets)&&x.targets.length===dims.length&&Array.isArray(x.values)&&x.values.length===dims.length,'Hedefler veya ölçümler eksik.');
  const states=dims.map((dim,j)=>{
   const t=x.targets[j],max={strength:1e9,brix:100,ph:14,tone:1e4}[dim];
   need(Array.isArray(t)&&t.length===3&&t.every(n=>number(n,0,max))&&t[0]<=t[1]&&t[1]<=t[2]&&t[0]<t[2],'Her ölçüt için alt sınır, hedef ve üst sınır sırasını kontrol edin.');
   need(dim==='tone'?t[1]===0:t[1]>0,'Hedef değeri kontrol edin.');
   validateReading(x.values[j],dim);need(x.values[j][1]>0,'Kaynak ölçümünün pozitif belirsizlik payını girin.');
   return checkReading(x.values[j],t,dim==='tone');
  });
  need(states.includes('outside'),'Kesin sınır dışı sonuç yok. Kontrol numunesi ve ölçüm belirsizliğini inceleyin.');
  need(Array.isArray(x.stocks)&&(mix?x.stocks.length>=1&&x.stocks.length<=4:x.stocks.length===0),'Paçal için 1–4 uyumlu stok gerekir.');
  const lots=new Set([key(x.lot)]);
  for(const s of x.stocks){
   exact(s,'lot kg price values run approved');
   need(code(s.lot)&&!lots.has(key(s.lot)),'Aynı lot iki kez kullanılamaz. Stok kodlarını inceleyin.');
   lots.add(key(s.lot));
   need(s.approved===true,'Uygunluğu kontrol edilmemiş stok var. İnceleyin veya çıkarın.');
   need(kg(s.kg)&&(s.price===null||number(s.price)),'Kullanılabilir stok ve birim fiyatı kontrol edin.');
   need(Array.isArray(s.values)&&s.values.length===dims.length,'Stok ölçümlerini kontrol edin.');
   s.values.forEach((v,i)=>{
    validateReading(v,dims[i]);
    need(v[1]>0||v[0]===0,'Stok için pozitif ölçüm payı gerekir. Yalnız doğrulanmış sıfır girdisi istisnadır.');
   });
  }
  for(const s of [x,...x.stocks])need(s.run===null||typeof s.run==='string'&&s.run.length>0&&s.run.length<=600,'Geçersiz proses kaydı.');
  if(mix&&x.detail!==null){
   exact(x.detail,'step');
   const step=x.detail.step;
   need(number(step,1e-6,1e4)&&x.pilot>=step&&x.pilot/step<=1e9&&Math.abs(x.pilot/step-Math.round(x.pilot/step))<1e-6,
    'Başlangıç numunesi terazinin pozitif gram bölüntüsüne uymalı.');
  }
  return dims;
 }
 // Solve a small normalized square system. Dependent or ill-conditioned faces
 // are skipped. Every solution is checked against the original mass equations.
 function solve(rows,n){
  const a=rows.map(([v,b])=>{
   const scale=Math.max(...v.map(Math.abs));
   return scale?[...v,b].map(x=>x/scale):null;
  });
  if(a.includes(null))return null;
  for(let j=0;j<n;j++){
   let pivot=j;
   for(let k=j+1;k<n;k++)if(Math.abs(a[k][j])>Math.abs(a[pivot][j]))pivot=k;
   if(Math.abs(a[pivot][j])<1e-10)return null;
   [a[j],a[pivot]]=[a[pivot],a[j]];
   const v=a[j][j];
   for(let k=j;k<=n;k++)a[j][k]/=v;
   for(let i=0;i<n;i++)if(i!==j){
    const f=a[i][j];
    for(let k=j;k<=n;k++)a[i][k]-=f*a[j][k];
   }
  }
  const out=a.map(row=>row[n]);
  return out.every(Number.isFinite)?out:null;
 }
 function vertices(rows,n,cb,chosen=[],start=0){
  if(chosen.length===n){
   const point=solve(chosen,n);if(point)cb(point);
   return;
  }
  for(let i=start;i<=rows.length-n+chosen.length;i++)vertices(rows,n,cb,chosen.concat([rows[i]]),i+1);
 }
 // Test the actual pilot, without changing the unrounded plant balance or claiming
 // that display resolution describes the full instrument uncertainty.
 function weighing(x,ideal){
  if(!x.detail)return {pilot:ideal,realized:null};
  const step=x.detail.step;
  const pilot=ideal.map(g=>Math.round(g/step)*step);
  if(pilot.some((g,i)=>(ideal[i]>0&&g===0)||g>1000*x.stocks[i].kg+1e-9||g/step>1e9))return null;
  const weights=[x.pilot,...pilot],readings=[x,...x.stocks].map(v=>v.values);
  if(sum(weights)>1000*x.capacity+1e-9)return null;
  const realized=x.targets.map((t,j)=>{
   const nominal=dot(weights,readings.map(row=>row[j][0]))/sum(weights);
   let min=Infinity,max=-Infinity;
   // With a positive denominator each extreme of a ratio over a box occurs at a corner.
   for(let mask=0;mask<2**weights.length;mask++){
    const trial=weights.map((v,i)=>v===0?0:v+(mask&(1<<i)?step/2:-step/2));
    min=Math.min(min,dot(trial,readings.map(row=>row[j][0]-row[j][1]))/sum(trial));
    max=Math.max(max,dot(trial,readings.map(row=>row[j][0]+row[j][1]))/sum(trial));
   }
   return {nominal,min,max};
  });
  if(realized.some((r,i)=>r.min<x.targets[i][0]||r.max>x.targets[i][2]))return null;
  return {pilot,realized};
 }
 function mix(x){
  const {stocks,targets,kg:m}=x,n=stocks.length;
  const eq=[],limits=[[stocks.map(()=>1),x.capacity-m]];
  stocks.forEach((s,i)=>{
   const a=stocks.map((_,j)=>i===j?1:0);
   limits.push([a,s.kg],[a.map(v=>-v),0]);
  });
  for(let i=0;i<targets.length;i++){
   const [low,goal,high]=targets[i],[v,u]=x.values[i];
   eq.push([stocks.map(s=>s.values[i][0]-goal),m*(goal-v)]);
   // Worst-case independent measurement intervals, not a statistical confidence level.
   limits.push([stocks.map(s=>low-s.values[i][0]+s.values[i][1]),m*(v-u-low)]);
   limits.push([stocks.map(s=>s.values[i][0]+s.values[i][1]-high),m*(high-v-u)]);
  }
  let rejected=0;
  const rows=[],priced=stocks.every(s=>s.price!==null);
  const close=(a,b)=>Math.abs(a-b)<=1e-10*Math.max(1e-6,Math.abs(a),Math.abs(b));
  // At most 4 candidate lots. Enumerate bounded corners even for redundant targets.
  vertices([...eq,...limits],n,raw=>{
   if(raw.some((v,i)=>v< -1e-10||v>stocks[i].kg+1e-10))return;
   const amounts=raw.map((v,i)=>v<1e-10?0:Math.min(v,stocks[i].kg));
   if(!amounts.some(Boolean)||rows.some(y=>amounts.every((v,i)=>close(v,y.amounts[i]))))return;
   const added=sum(amounts),total=m+added;
   if(total>x.capacity+1e-10||limits.some(([a,b])=>dot(a,amounts)>b&&!close(dot(a,amounts),b)))return;
   const metrics=targets.map((_,i)=>[0,1].map(k=>(m*x.values[i][k]+sum(stocks.map((s,j)=>amounts[j]*s.values[i][k])))/total));
   if(metrics.some((r,i)=>!close(r[0],targets[i][1])||checkReading(r,targets[i])!=='inside'))return;
   const ideal=amounts.map(v=>v*x.pilot/m);
   const weighed=weighing(x,ideal);
   if(!weighed){rejected++;return}
   const cost=priced?dot(amounts,stocks.map(s=>s.price)):null;
   rows.push({amounts,added,total,metrics,cost,used:amounts.filter(Boolean).length,
    margin:Math.min(...metrics.map(([v,u],j)=>(Math.min(v-targets[j][0],targets[j][2]-v)-u)/(targets[j][2]-targets[j][0]))),
    ideal,...weighed});
  });
  if(!rows.length&&rejected)return {reason:'Hedefe ulaşan kuramsal seçenekler terazi adımında doğrulanamadı. Numune kütlesini veya tartım yöntemini inceleyin.',options:[]};
  if(!rows.length)return {reason:'Bu stok, kapasite ve belirsizlik sınırlarında hedefi sağlayan paçal bulunamadı. Yöntemi ve uygun stokları yeniden kontrol edin.',options:[]};
  const options=[];
  function best(label,score){
   const item=rows.slice().sort((a,b)=>score(a)-score(b)||a.added-b.added||a.used-b.used)[0];
   if(!options.some(x=>x.amounts===item.amounts))options.push({...item,label});
  }
  best('En az ilave',r=>r.added);
  if(priced)best('En düşük ek girdi bedeli',r=>r.cost);
  best('En az stok çeşidi',r=>r.used);
  best('Sınıra en uzak oransal aralık',r=>-r.margin);
  return {options,priced,rejected};
 }
 function delta(ref,lab){
  need([ref,lab].every(xs=>Array.isArray(xs)&&xs.length===3&&xs.every(v=>number(v,-500,500))),'CIELAB değerlerini kontrol edin.');
  const result=engine().deltaE00(lab,ref);
  need(Number.isFinite(result),'Renk farkı hesaplanamadı.');
  return result;
 }
 function plan(x){
  const dims=validate(x);
  if(dims[0]==='strength')return mix(x);
  const [[start,u]]=x.values,[[,target]]=x.targets,d=x.detail;
  const stop=reason=>({reason,options:[]});
  if(x.mode==='brix'){
   exact(d,'basis water');
   need(d.water===null||code(d.water)&&key(d.water)!==key(x.lot),'Su lotunu kontrol edin.');
   const b=engine().brix({basis:d.basis,method:x.method,mass:x.kg,start,target,confirmed:true});
   if(b.change>0)need(code(d.water),'Seyreltme için onaylı su lotu gereklidir.');
   else need(d.water===null,'Konsantrasyonda su ilavesi olmaz.');
   const spread=u*x.kg/b.finalMass;
   if(checkReading([target,spread],x.targets[0])!=='inside')return stop('Ölçüm payı ile hedef aralığı sağlanamıyor.');
   if(b.finalMass>x.capacity)return stop('Su dengesi cihaz kapasitesini aşıyor.');
   return {options:[{label:b.change>0?'Seyreltme':'Konsantrasyon',total:b.finalMass,change:b.change,pilotChange:b.change*x.pilot/x.kg,metrics:[[target,spread]]}]};
  }
  if(x.mode==='ph'){
   exact(d,'stock type assay points');
   need(code(d.stock)&&key(d.stock)!==key(x.lot)&&typeof d.points==='string'&&d.points.length<=4000,'Stok lotunu ve titrasyon eğrisini kontrol edin.');
   const result=engine().titration({mode:'inverse',unit:'g',basis:'kg',type:d.type,assay:d.assay,
    start,sample:x.pilot,batch:x.pilot/1000,target,points:d.points});
   if(!(result.amount>0&&x.pilot+result.amount<=1000*x.capacity))return stop('Numune ve stok miktarı uygun değil.');
   return {options:[{label:'Ölçülen titrasyon eğrisi',pilotStock:result.amount,interval:result.interval,exact:result.exact}]};
  }
  exact(d,'reference current');
  need(Math.abs(delta(d.reference,d.current)-start)<1e-10,'Renk farkı ölçümle uyuşmuyor.');
  return {options:[{label:'Aynı yöntemle ton denemesi',distance:start,offset:d.reference.map((v,i)=>v-d.current[i])}]};
 }
 function lots(x){
  return [x.lot,...x.stocks.map(s=>s.lot),x.detail?.stock,x.detail?.water].filter(Boolean);
 }
 function source(r,mode){
  const row=r.points.at(-1);
  const dims=dimensions(mode),indices={strength:1,brix:2,ph:4};
  need(r.closed&&r.metric===dims[0]&&dims.every(k=>row[indices[k]]!=null),'Kapalı partide bu özellik için son ölçüm yok.');
  return {lot:r.batch,unit:r.unit,method:r.method,values:dims.map(k=>row[indices[k]])};
 }
 function match(x,scope,runs){
  const input=[x,...x.stocks];let route=null;
  for(const s of input){
   if(s.run===null)continue;
   const r=runs.find(row=>curves().id(row)===s.run);
   need(r&&r.scope===scope,'Kapalı parti kaydı eksik veya reçete farklı.');
   const original=source(r,x.mode);
   need(s.lot===original.lot&&original.unit===x.unit&&original.method===x.method&&
    same(s.values.map(y=>y[0]),original.values),'Proses ölçümü, birim veya yöntem farklı.');
   const path=JSON.stringify([r.stage,r.route]);
   need(route===null||route===path,'Farklı işlem veya proses sürümündeki stok karıştırılamaz.');
   route=path;
  }
 }
 function evaluate(x,scope,runs,list){
  validate(x);
  need(lots(x).every(code),'Stok ve su lotlarını kontrol edin.');
  match(x,scope,curves().merge(runs));
  const guard=trace(lots(x),list);
  return {...plan(x),trace:guard};
 }
 function testResult(review,t){
  exact(t,'id at parent sample method values lab');
  need(code(t.id)&&t.parent===review.id&&date(t.at)&&t.at>=review.at&&code(t.sample)&&
    key(t.sample)!==key(review.input.lot)&&t.method===review.input.method,'Yeni numuneyi, tarihi ve yöntemi kontrol edin.');
  const x=review.input,dims=dimensions(x.mode);
  need(Array.isArray(t.values)&&t.values.length===dims.length,'Tekrar ölçümü eksik.');
  if(x.mode==='tone')need(Math.abs(delta(x.detail.reference,t.lab)-t.values[0]?.[0])<1e-10,'Yeni ton ölçümü uyuşmuyor.');
  else need(t.lab===null,'Bu ölçüm için ton değeri girilmez.');
  const states=t.values.map((pair,i)=>{
   validateReading(pair,dims[i]);need(pair[1]>0,'Tekrarda ölçüm payı pozitif olmalı.');
   return checkReading(pair,x.targets[i],dims[i]==='tone');
  });
  return states.includes('outside')?'outside':states.includes('overlap')?'overlap':'inside';
 }
 const date=s=>typeof s==='string'&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString()===s;
 function merge(runs,previous=[],incoming=[]){
  const plans=new Map(),tests=new Map();
  const records=[previous,incoming];
  for(const list of records){
   need(Array.isArray(list)&&list.length<=600,'Geçersiz veya dolu inceleme defteri.');
   const ids=new Set();
   for(const row of list){
    need(row&&code(row.id)&&!ids.has(row.id),'Tekrarlı veya bozuk inceleme kimliği.');ids.add(row.id);
    const bucket=Object.hasOwn(row,'parent')?tests:plans;
    const old=bucket.get(row.id);
    need(!old||same(old,row),'Aynı kimlikle farklı inceleme kaydı var.');
    if(old)continue;
    if(bucket===plans){
     exact(row,'v id at scope project revision input choice versions');
     need(row.v===1&&date(row.at)&&typeof row.scope==='string'&&row.scope.length>0&&row.scope.length<=50000&&
      [row.project,row.revision].every(s=>typeof s==='string'&&s.length>0&&s.length<=200),'İnceleme kaynağı veya sürümü geçersiz.');
     need(Array.isArray(row.versions)&&row.versions.length<=1000&&row.versions.every(v=>Array.isArray(v)&&v.length===2&&code(v[0])&&Number.isSafeInteger(v[1])&&v[1]>0),'Kalite sürümü geçersiz.');
     const result=plan(row.input);
     need(Number.isInteger(row.choice)&&!!result.options[row.choice],'Kayıtlı taslak hesaplanamıyor.');
     match(row.input,row.scope,runs);
    }
    bucket.set(row.id,row);
   }
  }
  need(plans.size+tests.size<=600,'İnceleme defteri dolu.');
  const samples=new Set();
  for(const t of tests.values()){
   const review=plans.get(t.parent);
   need(review&&!plans.has(t.id),'Tekrar ölçümünün kaynağı bulunamadı.');
   testResult(review,t);
   const id=JSON.stringify([review.id,key(t.sample)]);
   need(!samples.has(id),'Aynı incelemede farklı numune kodu kullanın.');samples.add(id);
  }
  return [...plans.values(),...tests.values()];
 }
 const api={modes,gates,screen,plan,trace,lots,match,source,evaluate,dimensions,delta,testResult,merge,hold,key};
 if(local)module.exports=api;else root.BatchReview=api;
})(globalThis);
