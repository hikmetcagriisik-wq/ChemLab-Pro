'use strict';
(function(root){
 let db;
 const el=(p,tag,text,cls)=>{
  const n=document.createElement(tag);
  if(text!=null)n.textContent=text;
  if(cls)n.className=cls;
  p.append(n);return n;
 };
 const button=(p,name,act)=>{
  const n=el(p,'button',name,'btn');n.type='button';n.onclick=act;return n;
 };
 const opt=(s,title,key)=>{const n=el(s,'option',title);n.value=key};
 const fmt=x=>x==null?'ölçüm yok':x.toLocaleString('tr-TR',{maximumSignificantDigits:7})+' %';
 function mount(parent,{d,f,batch,guard,measure,grid,openProject}){
  const panel=el(parent,'details',null,'expertMore rdSprayHistory');
  const heading=el(panel,'summary','Numuneye kaydet ve geçmişi aç');
  const valid=()=>panel.isConnected&&guard();
  panel.addEventListener('toggle',()=>{
   if(!panel.open)return;
   if(!valid()){panel.replaceChildren(heading);el(panel,'p','Çalışma veya oturum değişti. Pilotu yeniden açın.');return}
   if(panel.dataset.ready)return;
   panel.dataset.ready='1';
   try{
    const source=ChemDrying.spraySource(d,f,batch);
    db??=ChemProjects.repository(root.indexedDB);
    setup(panel,source);
   }catch(e){el(panel,'p',e.message)}
  });
  function setup(panel,source){
   const msg=el(panel,'p');msg.setAttribute('role','status');
   const history=el(panel,'div');
   const options=el(panel,'div',null,'rdCalcGrid');
   const menu=(title)=>{
    const item=el(el(options,'label',title),'select');
    item.setAttribute('aria-label',title);
    return item;
   };
   const projects=menu('Bağlı takip projesi'),sample=menu('Kurutma numunesi');
   const fields={};
   function add(node,key,title,max=60,type='text'){
    const n=fields[key]=el(el(node,'label',title),'input');
    n.type=type;n.autocomplete='off';n.maxLength=max;n.setAttribute('aria-label',title);
    if(max===19)n.inputMode='decimal';
    return n;
   }
   const fresh=el(panel,'div',null,'rdCalcGrid');
   add(fresh,'code','Numune kodu');add(fresh,'lot','Parti rumuzu');
   add(fresh,'acceptance','Kabul ölçütü',500);
   const main=el(panel,'div',null,'rdCalcGrid');
   add(main,'runCode','Deneme kodu');
   add(main,'date','Deneme tarihi',10,'date').value=new Date().toLocaleDateString('sv-SE');
   add(main,'owner','Sorumlu rumuzu',80);add(main,'method','Analiz yöntemi',500);
   add(main,'machine','Kurutucu kodu',64);add(main,'atomizer','Atomizasyon yöntemi',90);
   const extras=el(panel,'details',null,'expertMore');
   el(extras,'summary','Hava, debi ve su aktivitesi');
   el(extras,'p','Yalnız ölçülen çiftleri girin. Süre için duruşları çıkarın. Su aktivitesi nemden hesaplanmaz.');
   const extra=el(extras,'div',null,'rdCalcGrid');
   const pairs={inlet:'Giriş havası (°C)',outlet:'Çıkış havası (°C)',rate:'Ortalama besleme (kg/sa)',
    minutes:'Etkin besleme süresi (dk)',aw:'Su aktivitesi (aw)',awTemp:'aw sıcaklığı (°C)'};
   for(const [k,title] of Object.entries(pairs))add(extra,k,title,19);
   const delta=el(extras,'p');delta.setAttribute('role','status');
   el(panel,'p','Kayıt bu tarayıcı profilindeki Projeler bölümüne yazılır. Aynı profili kullananlar okuyabilir. Şifreli yedeği ayrıca indirin. Mevcut laboratuvar ölçümleri korunur.');
   const ack=el(panel,'label',null,'rdSprayAck');
   const consent=el(ack,'input');consent.type='checkbox';
   el(ack,'span','Numuneyi, ölçüm esaslarını ve yerel kaydı doğruladım.');
   const status=el(panel,'p');status.setAttribute('role','status');
   let data=[],busy=false,loaded=false,epoch=0;
   const current=()=>data.find(p=>p.id===projects.value);
   const reset=()=>{consent.checked=false;epoch++;status.textContent=''};
   const active=()=>valid()&&JSON.stringify(source)===JSON.stringify(ChemDrying.spraySource(d,f,batch));
   function number(key){
    const v=fields[key].value.trim();
    if(!v)return null;
    if(!/^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(v))throw Error(pairs[key]+' sayısal olmalı.');
    return Number(v.replace(',','.'));
   }
   function record(){
    const process={machine:fields.machine.value.trim(),atomizer:fields.atomizer.value.trim()};
    for(const k in pairs)process[k]=number(k);
    return {source,measured:measure(),process};
   }
   const info=()=>{
    delta.textContent='';
    try{
     const rate=number('rate'),time=number('minutes');
     if(rate>0&&time>0&&Number.isFinite(rate*time)){
      const kg=rate*time/60;
      delta.textContent='Debi × süre ile '+kg.toLocaleString('tr-TR')+' kg';
      const measured=measure();
      if(measured.feedKg>0)delta.textContent+=' · Tartımdan fark '+(kg-measured.feedKg).toLocaleString('tr-TR')+' kg';
     }
    }catch(e){delta.textContent=e.message}
   };
   const update=()=>{reset();fresh.hidden=!!sample.value;fresh.style.display=sample.value?'none':''};
   function paint(){
    history.replaceChildren();sample.replaceChildren();opt(sample,'Yeni numune','');
    const project=current(),runs=ChemProjects.linkedSprays(project,source).reverse();
    const samples=new Map((project?.events||[]).filter(x=>x.type==='sample').map(x=>[x.id,x]));
    for(const id of new Set(runs.map(x=>x.sampleId))){
     const x=samples.get(id);opt(sample,x.code+' · '+x.lot,x.id);
    }
    msg.textContent=runs.length?'Bu pilot ve ölçekte '+runs.length+' kayıt · Geçmiş ölçümler salt okunur.':
      'Bu pilot ve ölçekte kayıt yok. İlk kayıtta takip projesi ile numune birlikte açılır.';
    for(const e of runs){
     const {result}=ChemDrying.sprayRecord(e.studio),s=samples.get(e.sampleId);
     const row=el(history,'details',null,'expertMore rdSavedRun');
     el(row,'summary',e.runCode+' · '+s.code+' / '+s.lot+' · KM '+fmt(result.dryRecovery));
     el(row,'p',e.date+' · '+e.owner+' · '+e.method+' · '+s.acceptance);
     root.MeasurementReview?.saved(row,project,e,active);
     for(const line of ChemDrying.sprayReport(e.studio))el(row,'p',line);
    }
    if(project)button(history,'Projede aç ve yedekle',()=>{if(active())openProject(project.id,active)});
    update();
   }
   async function reload(){
    if(busy||!valid())return;
    busy=true;loaded=false;save.disabled=true;msg.textContent='Numuneler okunuyor…';
    try{
     const selected=projects.value;
     const list=await db.all();
     if(!active())throw Error('Oturum veya pilot değişti.');
     data=list.filter(p=>ChemProjects.linkedSprays(p,source).length).map(p=>ChemProjects.replay(p));
     projects.replaceChildren();
     if(!data.length)opt(projects,'Yeni takip projesi','');
     for(const p of data)opt(projects,p.title+' · '+p.id.slice(0,8),p.id);
     if(data.some(p=>p.id===selected))projects.value=selected;
     paint();loaded=true;save.disabled=false;
    }catch(e){msg.textContent=e.message}
    finally{busy=false}
   }
   projects.onchange=paint;sample.onchange=update;
   panel.addEventListener('input',e=>{if(e.target!==consent){reset();info()}});
   grid.addEventListener('input',()=>{reset();info()});
   const save=button(panel,'Ölçümü numuneye kaydet',async()=>{
    if(busy||!loaded)return;
    busy=true;save.disabled=true;
    try{
     const tx=epoch,ok=()=>active()&&tx===epoch&&consent.checked;
     if(!active())throw Error('Oturum veya pilot değişti.');
     const studio=record();
     const {result}=ChemDrying.sprayRecord(studio);
     if(!consent.checked)throw Error('Numuneyi ve ölçüm esaslarını doğrulayın.');
     const action={studio,sampleId:sample.value,confirmed:true};
     for(const k of ['runCode','owner','method','date','code','lot','acceptance'])action[k]=fields[k].value.trim();
     const next=await db.saveSpray(current(),action,ok);
     if(!valid())return;
     fields.runCode.value='';busy=false;await reload();
     if(!valid())return;
     if(loaded&&current()?.id===next.id){sample.value=next.events.at(-1).sampleId;update()}
     status.textContent='Deneme kaydedildi · '+action.runCode+' · '+result.warnings.join(' ');
    }catch(e){if(valid())status.textContent=e.message}
    finally{busy=false;save.disabled=!loaded}
   });
   button(panel,'Numuneleri yenile',reload);
   reload();
  }
 }
 root.SprayHistory={mount};
})(globalThis);
