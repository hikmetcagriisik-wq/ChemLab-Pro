'use strict';
((root)=>{
 const node=typeof module==='object'&&module.exports;
 const plant=node?require('./plant-profile'):root.PlantProfile;
 const lab=node?require('./factory-lab'):root.FactoryLab;
 const rd=()=>node?require('./rd-engine'):root.ChemRD;
 const need=(ok,msg)=>{if(!ok)throw Error(msg)};
 const num=Number.isFinite;
 const fmt=n=>num(n)?n.toLocaleString('tr-TR',{maximumSignificantDigits:8}):'Eksik';
 const amount=(x,positive=false)=>{
  if(x==null||x==='')return null;
  const n=typeof x==='number'?x:typeof x==='string'&&/^\d{1,10}(?:[.,]\d{1,8})?$/.test(x.trim())?Number(x.replace(',','.')):NaN;
  need(num(n)&&n<=1e9&&(positive?n>0:n>=0),'Sayıları birimsiz yazın. Negatif değer veya binlik ayırıcı kullanmayın. Giriş ve net çıkış pozitif olmalı.');
  return n;
 };
 // Only pool identical commercial descriptions. Never substitute an unknown form.
 function materials(routes){
  const inputs=new Map();
  for(const [i,f] of routes.entries()){
   need(f?.balanced&&f.complete&&!f.feedOnly&&Array.isArray(f.rows)&&f.rows.length,'Yalnız tam ve dengeli pilotlar karşılaştırılabilir.');
   for(const [j,r] of f.rows.entries()){
    need(typeof r?.name==='string'&&r.name.trim()&&typeof r.form!=='object','Hammadde kimliği eksik.');
    const form=typeof r.form==='string'?r.form.trim():'';
    const separate=!form||/^(?:unknown|belirsiz|tanımsız|diğer|—|-)$/iu.test(form);
    const id=JSON.stringify([r.name.trim(),form,separate?[i,j]:null]);
    if(!inputs.has(id))inputs.set(id,{name:r.name.trim(),form:form||'Form eksik',separate,uses:[]});
    inputs.get(id).uses.push([i,j]);
   }
  }
  return [...inputs.values()];
 }
 function compare(routes,params){
  need(Array.isArray(routes)&&routes.length>=1&&routes.length<=4,'Bir ila dört pilot seçin.');
  const kg=amount(params.kg,true);
  need(kg!==null,'Giriş kütlesi gerekli.');
  const {market,category,kind}=params;
  const engine=rd();
  need(Object.hasOwn(engine.markets,market)&&Object.hasOwn(engine.marketCategories,category),'Pazar veya kategori geçersiz.');
  const machines=plant.machineList(params.machines||[]);
  need(!kind||machines.some(m=>m.kind===kind),'Seçilen cihaz grubu bulunamadı.');
  const catalog=materials(routes);
  need(catalog.length===params.inputs?.length&&params.scenarios?.length===routes.length,'Adaylar veya girdiler değişti.');
  const inputs=catalog.map((item,k)=>({...item,price:amount(params.inputs[k].price),stock:amount(params.inputs[k].stock)}));
  return routes.map((f,i)=>{
   const s=params.scenarios[i];
   const [net,other,sale,demand,investment]=['net','other','sale','demand','investment'].map(k=>amount(s[k],k==='net'));
   need(net===null||net<=kg,'Öngörülen net çıkış giriş kütlesini aşamaz. Tüm girdileri kontrol edin.');
   const rows=[],parts=[];
   for(const item of inputs){
    const indexes=item.uses.filter(([route])=>route===i).map(([,idx])=>idx);
    if(!indexes.length)continue;
    for(const j of indexes)rows[j]={price:item.price};
    parts.push({item,indexes});
   }
   const p=lab.massPlan(f.rows,{kg},rows);
   const gaps=[],missing=[],forms=[],limits=[];
   for(const {item,indexes} of parts){
    const required=indexes.reduce((sum,j)=>sum+p.weights[j].kg,0);
    const label=item.name+' · '+item.form;
    if(item.separate)forms.push(label);
    if(item.stock===null)missing.push(label);
    else{
     need(num(required)&&required>0,'Malzeme miktarı aralık dışında.');
     const ceiling=item.stock/(required/kg);
     limits.push({label,ceiling});
     if(required-item.stock>Number.EPSILON*Math.max(required,item.stock)*16){
      const deficit=required-item.stock;
      gaps.push({label,kg:deficit,purchase:item.price==null?null:deficit*item.price});
     }
    }
   }
   const bound=limits.sort((a,b)=>a.ceiling-b.ceiling)[0];
   const stockLimit=missing.length||forms.length||!bound||!num(bound.ceiling)||bound.ceiling>Number.MAX_SAFE_INTEGER?null:bound.ceiling;
   const purchase=missing.length||forms.length||gaps.some(g=>g.purchase===null)?null:gaps.reduce((n,g)=>n+g.purchase,0);
   const stations=kind?plant.compare(machines,kind,p,{}):[];
   const best=stations[0];
   const marketResult=engine.marketReview(f,market,category);
   const material=p.material;
   const total=material!=null&&other!=null?material+other:null;
   const unit=net&&total!=null?total/net:null;
   const contribution=unit!=null&&sale!=null?sale-unit:null;
   const monthly=contribution!=null&&demand!=null?contribution*demand:null;
   const payback=investment>0&&monthly>0?investment/monthly:null;
   for(const value of [material,purchase,total,unit,contribution,monthly,payback])need(value===null||num(value)&&Math.abs(value)<=Number.MAX_SAFE_INTEGER,'Hesap aralığı aşıldı. Birimleri doğrulayın.');
   const stops=[],checks=[];
   if(marketResult.status==='blocked')stops.push('Hedef pazar veya kategori için kısıt var.');
   else checks.push('Resmî madde, kategori, kullanım amacı ve nihai doz doğrulanmalı.');
   if(gaps.length)stops.push('Girilen stok yetersiz.');
   if(missing.length)checks.push(missing.length+' kalemin stoğu bilinmiyor.');
   if(forms.length)checks.push('Ticari formu doğrulayın.');
   if(!best)checks.push('Giriş aşaması için bir cihaz grubu seçin.');
   else if(best.state==='blocked')stops.push('Seçilen grupta sınırları karşılayan cihaz bulunamadı.');
   else{
    if(best.state==='missing')checks.push('Cihaz verileri eksik.');
    if(best.count>1)checks.push('Bölünmüş şarjı doğrulayın.');
   }
   if(total==null||!net)checks.push('Birim maliyet için tüm fiyatlar, diğer gider ve net çıkış gerekli.');
   if(contribution!==null&&contribution<=0)checks.push('Öngörülen satış fiyatı pozitif katkı sağlamıyor.');
   return {title:f.title,kg,material,total,unit,demand,investment,net,gaps,missing,forms,stockLimit,purchase,
    bottlenecks:stockLimit===null?[]:limits.filter(x=>Math.abs(x.ceiling-stockLimit)<=Number.EPSILON*16*stockLimit).map(x=>x.label),
    contribution:stops.length?null:contribution,monthly:stops.length?null:monthly,payback:stops.length?null:payback,
    station:best?{state:best.state,count:best.count,minutes:best.minutes,unknown:best.unknown,blocks:best.blocks}:null,
    market:marketResult.status,stops,checks};
  });
 }
 const api={materials,compare,amount};
 if(node){module.exports=api;return}
 const storage='chemlab.factory.v1';
 const add=(parent,tag,text,style)=>{
  const n=document.createElement(tag);
  if(text!=null)n.textContent=text;
  if(style)n.className=style;
  parent.append(n);return n;
 };
 function field(parent,label,key,value){
  const n=add(add(parent,'label',label),'input');
  n.type='text';n.inputMode='decimal';n.autocomplete='off';n.maxLength=20;
  n.dataset.metric=key;n.placeholder='Bilinmiyor';n.value=value??'';
  return n;
 }
 function choice(parent,label,options,value){
  const n=add(add(parent,'label',label),'select');
  for(const [key,title] of options)n.add(new Option(title,key));
  if(options.some(([k])=>k===value))n.value=value;
  return n;
 }
 function show(out,results){
  const cards=add(out,'div',null,'feasibilityCards');
  for(const [i,r] of results.entries()){
   const card=add(cards,'article',null,'feasibilityCard');
   add(card,'small',r.stops.length?'DURDUR · '+r.stops.length+' engel':'ÖN İNCELEME · ONAY BEKLİYOR',r.stops.length?'feasibilityStop':'');
   add(card,'h4',(i+1)+'. '+r.title);
   for(const stop of r.stops)add(card,'p',stop,'feasibilityStop');
   for(const x of r.gaps)add(card,'p',x.label+' · '+fmt(x.kg)+' kg eksik');
   const stat=add(card,'dl');
   const row=(label,value)=>{add(stat,'dt',label);add(stat,'dd',value)};
   row('Stok',r.gaps.length?'Açık var':r.missing.length||r.forms.length?'Belirsiz':'Bildirime göre yeterli');
   row('Stok sınırı · kg giriş',fmt(r.stockLimit));
   if(r.gaps.length)row('Eksik alım · TL',fmt(r.purchase));
   row('Cihaz',r.station?({candidate:'Aday var',missing:'Eksik veri',blocked:'Sınır aşıldı'})[r.station.state]:'Seçilmedi');
   if(r.station?.count)row('Eşit şarj',fmt(r.station.count));
   if(r.station?.minutes!=null)row('Giriş süresi · dk',fmt(r.station.minutes));
   row('Mevzuat',r.market==='blocked'?'Kısıt var':'Doğrulanmadı');
   row('Malzeme · TL',fmt(r.material));
   row('Parti · TL',fmt(r.total));
   row('Maliyet · TL/kg',fmt(r.unit));
   if(!r.stops.length){
    row('Katkı · TL/kg',fmt(r.contribution));
    row('Aylık katkı · TL',fmt(r.monthly));
    row('Yatırım · TL',fmt(r.investment));
    row('Basit geri dönüş · ay',r.investment===0?'Yatırım yok':r.monthly!==null&&r.monthly<=0?'Karşılanmıyor':fmt(r.payback));
   }
   const notes=add(card,'details');
   add(notes,'summary','Önce neyi doğrulamalıyım?');
   for(const note of [...(r.station?.blocks||[]),...(r.station?.unknown||[]),...r.checks])add(notes,'p',note);
   if(r.bottlenecks.length)add(notes,'p','Stok sınırını belirleyen · '+r.bottlenecks.join(', '));
   if(r.missing.length)add(notes,'p','Stok girilmedi · '+r.missing.join(', '));
  }
  add(out,'p','Hesap yalnızca girilen varsayımlara dayanır. Deney sonucu, satış emri veya üretim izni oluşturmaz.');
 }
 function mount(parent,entries,current,defaults={}){
  if(!entries.length||!lab?.massPlan||!plant)return;
  const routes=entries.map(e=>e.f);
  const box=add(parent,'details',null,'rdFeasibility');
  add(box,'summary','Stok, cihaz ve maliyeti karşılaştır · '+routes.length+' aday');
  const body=add(box,'div');
  function build(){
   need(current(),'Çalışma değişti. Adayları yeniden açın.');
   const raw=localStorage.getItem(storage);
   const book=raw===null?{version:1,records:[]}:JSON.parse(raw);
   need(book?.version===1&&Array.isArray(book.records),'Tesis defteri okunamadı.');
   const machines=plant.machineList(book.machines);
   const valid=()=>box.isConnected&&box.open&&current()&&localStorage.getItem(storage)===raw;
   add(body,'p','Yalnız bu görünümde · Kapatınca temizlenir. Fiyat ve stok modele gönderilmez. Boş alan bilinmeyen, 0 bildirilen sıfırdır.');
   const settings=add(body,'div',null,'feasibilityFields');
   const kg=field(settings,'Parti girişi · kg','kg',defaults.kg);
   const kind=choice(settings,'Giriş cihazı grubu',[['','Grup seçilmedi'],...[...new Set(machines.map(m=>m.kind))].map(k=>[k,k])]);
   const market=choice(settings,'Pazar',Object.entries(rd().markets).map(([k,m])=>[k,m.name]),defaults.market);
   const category=choice(settings,'Nihai gıda',Object.entries(rd().marketCategories),defaults.category);
   add(body,'p',machines.length?'Yalnız aynı giriş kütlesini işleyen grubu seçin. Kapasite ve tartım incelenir. Diğer hat aşamaları, sıcaklık ve basınç ayrıca doğrulanmalı.':'Tesis defterinde cihaz yok. Kapasite için reçetedeki Cihaz ve lot kontrolü bölümüne cihaz ekleyin.');
   add(body,'h4','Ortak hammadde listesi');
   add(body,'p','Aynı ad ve ticari form birlikte sayılır. Yalnız aynı özellikte kullanılabilir stoğu girin. Her pilot stokları ayrı ayrı kullanır.');
   const inputs=materials(routes).map(item=>{
    const line=add(body,'div',null,'feasibilityLine');
    add(line,'strong',item.name+' · '+item.form);
    const stock=field(line,'Stok · kg','stock'),price=field(line,'TL/kg','price');
    return ()=>({stock:stock.value,price:price.value});
   });
   add(body,'h4','Ticari senaryolar');
   add(body,'p','Satılabilir çıkışı varsayım olarak girin. Diğer giderlere enerji, ambalaj ve işlem maliyetlerini dahil edin. Yatırım tek seferliktir.');
   const scenarios=routes.map((f,i)=>{
    const panel=add(body,'details');
    add(panel,'summary',(i+1)+'. '+f.title);
    const fields=add(panel,'div',null,'feasibilityFields');
    const getters=Object.entries({net:'Tahmini net çıkış · kg',other:'Diğer gider · TL/parti',sale:'Satış · TL/kg',demand:'Talep · kg/ay',investment:'Yatırım · TL'})
     .map(([k,label])=>[k,field(fields,label,k)]);
    return ()=>Object.fromEntries(getters.map(([k,input])=>[k,input.value]));
   });
   const math=add(body,'details');add(math,'summary','Hesaplama yöntemi');
   add(math,'p','Parti gideri = malzeme + diğer gider. Birim gider = parti gideri / satılabilir kg. Aylık katkı = (satış fiyatı − birim gider) × aylık talep. Basit geri dönüş = yatırım / pozitif aylık katkı. Stok sınırı = her girdinin kullanılabilir kg miktarı / reçetedeki kütle payı sonuçlarının en küçüğü. Bu sınır cihaz kapasitesini içermez. Eksik alım, açık miktarların birim fiyatla çarpımları toplamıdır. Malzeme giderine tekrar eklemeyin. Sabit gider, finansman, vergi, talep ve hat sürekliliği ayrıca incelenmeli.');
   const run=add(body,'button','Senaryoları hesapla','btn');run.type='button';
   const out=add(body,'div');out.setAttribute('role','status');
   body.oninput=body.onchange=()=>out.replaceChildren();
   run.onclick=()=>{
    out.replaceChildren();
    try{
     need(valid(),'Talep, oturum veya tesis kaydı değişti. Adayları yeniden açın.');
     const mass=amount(kg.value,true);
     if(mass!=null)for(const {d,f} of entries){
      need(!root.PilotReview?.hold?.(d,f,mass),'Seçilen giriş kütlesinde açık sapma var. Deney defterini kontrol edin.');
     }
     const result=compare(routes,{kg:mass,machines,kind:kind.value,market:market.value,category:category.value,
      inputs:inputs.map(fn=>fn()),scenarios:scenarios.map(fn=>fn())});
     show(out,result);out.scrollIntoView({block:'nearest'});
    }catch(e){out.textContent=e.message}
   };
  }
  let controller;
  function clear(){
   controller?.abort();controller=null;
   body.oninput=body.onchange=null;body.replaceChildren();
  }
  box.ontoggle=()=>{
   clear();if(!box.open)return;
   controller=new AbortController();
   const opt={signal:controller.signal};
   const close=()=>{box.open=false;clear()};
   window.addEventListener('pagehide',close,opt);
   window.addEventListener('storage',e=>{if(!e.key||[storage,'chemlab_active_rd_v2'].includes(e.key))close()},opt);
   document.getElementById('universalBrief')?.addEventListener('input',close,opt);
   document.getElementById('apiAccessToken')?.addEventListener('input',close,opt);
   document.getElementById('expertTarget')?.addEventListener('change',close,opt);
   document.querySelector('.rdAim')?.addEventListener('click',close,opt);
   const observer=new MutationObserver(()=>{if(!box.isConnected)clear()});
   observer.observe(document.body,{childList:true,subtree:true});
   controller.signal.addEventListener('abort',()=>observer.disconnect(),{once:true});
   try{build()}catch{body.textContent='Tesis verileri veya adaylar doğrulanamadı. Çalışmayı ve kayıtları kontrol edin.'}
  };
 }
 root.ChemFeasibility={...api,mount};
})(globalThis);
