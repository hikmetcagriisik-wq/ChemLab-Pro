'use strict';
// The source is a frozen, reviewed series of first readings. It never
// substitutes for a new measurement, lot identity or production decision.
(function(root){
 function create({need,text,stamp,exact,seriesKey,measure}){
  const clean=s=>s.trim().normalize().toLocaleUpperCase('tr-TR');
  const scopeKey=x=>JSON.stringify([x.scope,x.kg]);
  const protocol=['scope','kg','candidate','method','test','metric','unit','low','high'];
  const title=x=>text(x.candidate,360)&&text(x.lot,60);
  const name=['v','id','at','owner','reason','action'];
  function merge(a=[],b=[]){
   need([a,b].every(v=>Array.isArray(v)&&v.length<=5000),'Referans defteri sınırı aşıldı.');
   const map=new Map();
   for(const x of [...a,...b]){
    need(x?.v===1&&text(x.id,64)&&stamp(x.at)&&Date.parse(x.at)<=Date.now()&&text(x.owner,48)&&text(x.reason,300),'Referans tarihi, inceleyen rumuzu ve gerekçe gerekli.');
    if(x.action==='adopt'){
     need(exact(x,[...name,'document','level','trials'])&&['lab','plant'].includes(x.level)&&text(x.document,80)&&
      Array.isArray(x.trials)&&x.trials.length>=2&&x.trials.length<=500&&x.trials.every(id=>text(id,64))&&new Set(x.trials).size===x.trials.length,
      'Ayrı numuneler, belge rumuzu ve kaynak türü gerekli.');
    }else need(x.action==='withdraw'&&exact(x,[...name,'source'])&&text(x.source,64),'Geri çekme kaydı geçersiz.');
    if(map.has(x.id))need(JSON.stringify(x)===JSON.stringify(map.get(x.id)),'Referans kimliği çakıştı.');
    map.set(x.id,x);
   }
   need(map.size<=5000,'Referans defteri sınırı aşıldı.');
   return [...map.values()].sort((a,b)=>b.at.localeCompare(a.at)||a.id.localeCompare(b.id));
  }
  function scan(rows,issues,events=[]){
   const journal=merge(events),byId=new Map(rows.map(y=>[y.id,y]));
   const groups=new Map(),links=new Map(),withdrawn=new Map(),blocked=new Set();
   for(const i of issues)if(i.stage!=='reviewed')blocked.add(scopeKey(i.first));
   for(const x of rows){
    if(x.retest||!title(x))continue;
    const key=seriesKey(x);
    if(!groups.has(key))groups.set(key,{first:x,rows:[],reviews:[]});
    groups.get(key).rows.push(x);
   }
   for(const g of groups.values()){
    g.hold=blocked.has(scopeKey(g.first));
    g.eligible=!g.hold&&g.rows.length>=2&&g.rows.length<=500&&g.rows.every(x=>x.state==='inside'&&x.uncertainty>0)&&
     new Set(g.rows.map(x=>clean(x.sample))).size===g.rows.length;
   }
   for(const e of journal){
    need(!byId.has(e.id),'Referans ve ölçüm kimliği çakıştı.');
    if(e.action==='withdraw'){
     need(!withdrawn.has(e.source),'Referans daha önce geri çekilmiş.');
     withdrawn.set(e.source,e);continue;
    }
    const values=e.trials.map(id=>byId.get(id)),first=values[0];
    need(first&&title(first),'Kaynak seri bulunamadı.');
    const key=seriesKey(first),g=groups.get(key);
    need(g&&values.every(y=>y&&!y.retest&&y.at<e.at&&y.state==='inside'&&y.uncertainty>0&&seriesKey(y)===key)&&
     new Set(values.map(y=>clean(y.sample))).size===values.length,'Referansın sürüm, lot, tarih veya ölçümleri uyuşmuyor.');
    const record={event:e,first,values,links:[],low:Math.min(...values.map(y=>y.value-y.uncertainty)),high:Math.max(...values.map(y=>y.value+y.uncertainty))};
    links.set(e.id,record);g.reviews.push(record);
   }
   for(const [id,w] of withdrawn){
    const ref=links.get(id);
    need(ref&&w.at>ref.event.at,'Geri çekilen referans bulunamadı veya tarih hatalı.');
    ref.withdrawal=w;
   }
   for(const g of groups.values()){
    let next;
    for(const r of g.reviews){
     need(!next||r.withdrawal&&r.withdrawal.at<next.event.at,'Çakışan referans kararı var. Önce eskisini geri çekin.');
     r.status=r.withdrawal?'withdrawn':g.hold?'held':g.eligible&&g.rows.length===r.values.length?'active':'changed';
     next=r;
    }
   }
   for(const y of rows){
    if(y.referenceId===undefined)continue;
    const r=links.get(y.referenceId);
    need(r&&y.at>r.event.at&&Date.parse(y.at)<=Date.now()&&(!r.withdrawal||y.at<r.withdrawal.at)&&
     !y.retest&&y.forecastId===undefined&&title(y)&&clean(y.lot)!==clean(r.first.lot)&&
     protocol.every(k=>y[k]===r.first[k])&&r.values.every(x=>clean(x.sample)!==clean(y.sample)),
     'Yeni lot, protokol veya referans zamanı uyuşmuyor.');
    r.links.push(y);
   }
   return {journal,groups:[...groups.values()],reviews:[...links.values()]};
  }
  function compare(ref,y){
   const state=measure(y),u=y.uncertainty;
   if(u===null)return {state,position:'unknown'};
   const low=y.value-u-ref.high,high=y.value+u-ref.low;
   const tol=8*Number.EPSILON*Math.max(1,Math.abs(ref.high),Math.abs(ref.low),Math.abs(y.value),u);
   return {state,low,high,position:low>tol?'above':high< -tol?'below':'overlap'};
  }
  function matches(x,context){
   return !context||x.scope===context.scope&&x.kg===context.kg&&x.candidate===context.candidate;
  }
  function follow(ref,context,input){
   need(ref?.status==='active'&&matches(ref.first,context),'Referans etkin değil veya çalışma değişti.');
   const {scope,kg,candidate,method,test,metric,unit,low,high}=ref.first;
   const {project,revision,mode}=context;
   const {id,at,owner,sample,lot,value,uncertainty}=input;
   need(text(lot,60)&&clean(lot)!==clean(ref.first.lot)&&text(sample,60)&&text(owner,48),'Farklı lot, yeni numune ve ölçen rumuzu gerekli.');
   const x={v:1,id,at,scope,kg,candidate,method,test,metric,unit,low,high,project,revision,mode,owner,sample,lot,value,uncertainty,referenceId:ref.event.id};
   return {...x,state:measure(x)};
  }
  return {merge,scan,compare,matches,follow,panel};
 }
 function panel(parent,context,guard,refresh,kit){
  const {add,details,field,button,decimal,fmt,reading,records,book,storage,notify,states,metrics,modes,reference}=kit;
  const current=book(),matches=x=>reference.matches(x,context);
  const reviews=current.references.reviews.filter(r=>matches(r.first));
  const groups=current.references.groups.filter(g=>matches(g.first)&&g.eligible&&g.reviews.every(r=>r.withdrawal));
  if(!reviews.length&&!groups.length&&(!context||!current.rows.some(x=>matches(x))))return;
  const active=reviews.filter(r=>r.status==='active').length;
  const outer=details(parent,'Lot referansları · '+active+' etkin · '+groups.length+' incelenebilir');
  outer.classList.add('lotBook');
  const status={active:'Etkin',changed:'Kaynak seri değişti',held:'Açık sapma',withdrawn:'Geri çekildi'};
  const levels={lab:'Laboratuvar',plant:'Fabrika'};
  const point=x=>[x.sample,reading(x),x.owner,new Date(x.at).toLocaleDateString('tr-TR')].join(' · ');
  const trace=(p,x)=>add(p,'p',[modes[x.mode],x.project,x.revision].join(' · '));
  const label=x=>[metrics[x.metric][0],x.method,'Lot '+x.lot].join(' · ');
  const range=(a,b,unit)=>fmt(a)+' – '+fmt(b)+' '+unit;
  const compare=(p,r,x)=>{
   const c=reference.compare(r,x),names={above:'Referansın üstünde',below:'Referansın altında',overlap:'Aralıklar örtüşüyor',unknown:'Belirsizlik eksik'};
   add(p,'strong',names[c.position]);
   if(c.position!=='unknown')add(p,'span','Fark aralığı '+range(c.low,c.high,x.unit));
   add(p,'span','Deney hedefi · '+states[c.state]);
  };
  function save(form,message,prompt,change){
   try{
    if(!guard()||!form.isConnected)throw Error('Çalışma veya oturum değişti. Yeniden açın.');
    const raw=localStorage.getItem(storage);
    if(!raw||book()!==current)throw Error('Deney defteri değişti. Kayıtları yenileyin.');
    const data=JSON.parse(raw);
    change(data,{id:crypto.randomUUID(),at:new Date().toISOString()});
    records(data);
    if(!confirm(prompt))return;
    if(!guard()||!form.isConnected||raw!==localStorage.getItem(storage))throw Error('Kayıt değişti. Yenileyin.');
    localStorage.setItem(storage,JSON.stringify(data));notify();refresh();
   }catch(e){message.textContent=e.message}
  }
  const message=p=>{const node=add(p,'p');node.setAttribute('role','status');return node};
  function decision(card,g,r){
   const box=details(card,r?'Referansı geri çek':'Seriyi incele');
   const row=add(box,'div',null,'plantRow');
   let source,doc;
   if(!r){
    source=field(row,'Belge kaynağı',0,'select');
    source.add(new Option('Seçin',''));
    for(const [id,name] of Object.entries(levels))source.add(new Option(name,id));
    doc=field(row,'Belge ve sürüm rumuzu',80);
   }
   const actor=field(row,'Karar veren rumuzu'),reason=field(box,'Karar gerekçesi',300);
   const info=message(box);
   button(box,r?'Geri çekmeyi kaydet':'Karşılaştırmaya aç',()=>save(box,info,r?
    'Referans yeni kullanıma kapatılsın mı? Eski ölçümler ve kararlar korunur.':
    'Kaynak belgeyi, yöntemi, lotu ve ayrı numuneleri kontrol ettiniz mi? Bu işlem üretim onayı vermez.',(data,stamp)=>{
     const base={v:1,...stamp,owner:actor.value.trim(),reason:reason.value.trim()};
     const event=r?{...base,action:'withdraw',source:r.event.id}:
      {...base,action:'adopt',level:source.value,document:doc.value.trim(),trials:g.rows.map(x=>x.id)};
     data.lotReferences=reference.merge(data.lotReferences,[event]);
    }));
  }
  function nextLot(card,r){
   const form=details(card,'Yeni lotu karşılaştır');
   add(form,'p','Aynı cihaz, yöntem ve numune hazırlığını doğrulayın. Yalnız lotu değiştirin. Yeni ölçüm ilk deney olarak bu sürüme yazılır.');
   const row=add(form,'div',null,'plantRow');
   const lot=field(row,'Karşılaştırma lotu',60),sample=field(row,'Karşılaştırma numunesi',60),owner=field(row,'Karşılaştırmayı yapan');
   const value=field(row,'Yeni ölçüm ('+r.first.unit+')'),u=field(row,'Yeni belirsizlik ±');
   value.inputMode=u.inputMode='decimal';
   const output=add(form,'div',null,'lotResult'),info=message(form);
   const draft=stamp=>reference.follow(r,context,{...stamp,owner:owner.value.trim(),lot:lot.value.trim(),sample:sample.value.trim(),value:decimal(value),uncertainty:decimal(u)});
   let checked;
   button(form,'Farkı hesapla',()=>{
    clear();
    try{
     if(book()!==current||!guard())throw Error('Deney defteri veya oturum değişti. Yenileyin.');
     const x=draft({id:crypto.randomUUID(),at:new Date().toISOString()});
     const preview={...JSON.parse(localStorage.getItem(storage)),trials:[...current.rows,x]};
     records(preview);
     compare(output,r,x);
     checked=JSON.stringify(draft({}));apply.disabled=false;
    }catch(e){info.textContent=e.message}
   });
   const apply=button(form,'Lot ölçümünü kaydet',()=>save(form,info,'Yeni lotun ilk ölçümü bu referansla birlikte kaydedilsin mi?',(data,stamp)=>{
    if(!checked||checked!==JSON.stringify(draft({})))throw Error('Veriler değişti. Farkı tekrar hesaplayın.');
    data.trials.unshift(draft(stamp));
   }));
   function clear(){apply.disabled=true;checked='';output.replaceChildren();info.textContent=''}
   clear();form.addEventListener('input',clear);
  }
  function draw(card,g,r){
   const x=r?.first||g.first;
   add(card,'strong',label(x));
   add(card,'span',x.candidate+' · '+fmt(x.kg)+' kg');
   add(card,'span','Hedef '+range(x.low,x.high,x.unit));
   add(card,'p',x.test);
   if(r){
    add(card,'strong','Referans aralığı '+range(r.low,r.high,x.unit));
    add(card,'span',levels[r.event.level]+' · '+r.event.document+' · '+status[r.status]);
   }
   const list=details(card,'Kaynak ve numuneler · '+(r?r.values:g.rows).length);
   trace(list,x);
   for(const y of r?r.values:g.rows)add(list,'p',point(y));
   if(!r){decision(card,g);return}
   for(const ev of [r.event,r.withdrawal].filter(Boolean))add(list,'p',[ev===r.event?'İnceleme':'Geri çekme',new Date(ev.at).toLocaleString('tr-TR'),ev.owner,ev.reason].join(' · '));
   for(const y of r.links){
    const box=add(card,'div',null,'lotResult');
    add(box,'small','Yeni lot · '+y.lot+' · '+point(y));compare(box,r,y);
    const origin=details(box,'Ölçümün proje sürümü');trace(origin,y);
   }
   if(r.status==='active'){
    if(context)nextLot(card,r);
    else add(card,'p','Aynı reçetede Deney sonucu ve performans bölümünü açarak yeni lotu karşılaştırın.');
   }
   if(!r.withdrawal)decision(card,null,r);
  }
  outer.addEventListener('toggle',()=>{
   if(!outer.open||outer.dataset.ready)return;
   outer.dataset.ready='true';
   add(outer,'p','Aynı lot ve sürümde en az iki ayrı ilk numune, hedef içinde belirsizlik aralıkları ve belge incelemesi gerekir. Kaynağı kullanıcı beyan eder. Üretim onayı verilmez.');
   if(!reviews.length&&!groups.length){add(outer,'p','İncelenebilir seri yok. Lot, yöntem, proje sürümü ve sapmaları kontrol edin.');return}
   const entries=[...reviews.map(r=>({r,first:r.first})),...groups.map(g=>({g,first:g.first}))];
   const search=field(outer,'Lot veya referans ara',80);
   const list=add(outer,'div');
   let n=5;
   const more=button(outer,'5 seri daha',()=>{n+=5;show()});
   function show(){
    const q=search.value.trim().toLocaleLowerCase('tr-TR');
    const found=entries.filter(({r,first:x})=>[x.lot,x.project,x.candidate,x.method,r?.event.document,...(r?.links||[]).map(y=>y.lot)].join(' ').toLocaleLowerCase('tr-TR').includes(q));
    list.replaceChildren();more.hidden=found.length<=n;
    for(const {g,r} of found.slice(0,n))draw(add(list,'div',null,'lotRecord'),g,r);
    if(!found.length)add(list,'p','Eşleşen kayıt yok.');
   }
   search.oninput=()=>{n=5;show()};show();
   const note=details(outer,'Aralıkları nasıl okumalıyım?');
   add(note,'p','Kaynak aralığı tüm ilk ölçümlerin alt ve üst uçlarını kapsar. Farkın alt ucu yeni alt sınırdan kaynak üst sınırını, üst ucu yeni üst sınırdan kaynak alt sınırını çıkarır. Örtüşme eşdeğerlik kanıtı değildir. Hedef sapması ayrı incelenir.');
  });
 }
 if(typeof module==='object'&&module.exports)module.exports=create;
 else root.LotReference=create;
})(globalThis);
