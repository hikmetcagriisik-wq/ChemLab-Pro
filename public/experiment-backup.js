'use strict';
(function(root){
 const node=typeof module==='object'&&module.exports;
 const projects=()=>node?require('./projects'):root.ChemProjects;
 const review=()=>node?require('./measurement-review'):root.MeasurementReview;
 const factory=()=>node?require('./factory-lab'):root.FactoryLab;
 const need=(ok,msg)=>{if(!ok)throw Error(msg)};
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const empty=()=>({version:1,records:[]});
 const labels={
  matched:'Numune ve kurutma kaydı eşleşti.',
  legacy:'Eski bağlantı · Kimlik ve reçete eşleşti. İlk içeriğin özeti yok.',
  missing:'Kurutma kaydı bulunamadı. Bağlı proje yedeğini açın.',
  ambiguous:'Birden fazla kurutma kaydı aynı kimliği taşıyor.',
  conflict:'Numune, pilot veya kurutma verisi uyuşmuyor.'
 };
 function readBook(data){
  const keys=['version','records','trials','trialReviews','machines','lotReferences','forecasts','processRuns','batchReviews','studies','profile','equipment'];
  need(data&&Object.keys(data).every(k=>keys.includes(k)),'Tesis yedeğinde tanınmayan alan var. Asıl defteri koruyun.');
  const book=factory().mergeBackup(empty(),data);
  if(data.profile!==undefined){
   need(data.profile&&typeof data.profile==='object'&&!Array.isArray(data.profile)&&Object.entries(data.profile).every(([k,v])=>
    ['capacity','litres','resolution'].includes(k)&&(v===null||Number.isFinite(v)&&v>=0)),'Tesis profili geçersiz.');
   book.profile=data.profile;
  }
  if(data.equipment!==undefined){
   need(typeof data.equipment==='string'&&data.equipment.length<=64,'Cihaz kodu geçersiz.');
   book.equipment=data.equipment;
  }
  return book;
 }
 // A second experiment can itself be the parent of another one. Resolve each
 // chain once and retain the original spray record, not the latest pilot result.
 function sources(rows){
  const index=new Map(rows.map(x=>[x.id,x])),byId=new Map();
  for(const row of rows){
   let x=row;
   const chain=[];
   while(x?.investigation?.kind==='trial'&&!byId.has(x.id)){
    chain.push(x);
    need(chain.length<=rows.length,'Tekrarlı deney bağlantısı.');
    x=index.get(x.investigation.source);
   }
   const ref=x?.investigation?.kind==='spray'?x:byId.get(x?.id)||null;
   if(x)byId.set(x.id,ref);
   for(const child of chain)byId.set(child.id,ref);
  }
  return byId;
 }
 function scopeMatches(row,source){
  const scope=JSON.parse(row.scope),parts=scope?.[14];
  return row.project===source.project&&row.revision===source.revision&&row.candidate===source.title&&
   scope[7]==='spray_feed'&&Array.isArray(parts)&&parts.length===source.rows.length&&
   source.rows.every(([name,form,pct],i)=>parts[i]?.[0]===name&&(parts[i][1]||'')===form&&parts[i][2]===pct);
 }
 async function resolve(rows,all){
  const direct=rows.filter(x=>x.investigation?.kind==='spray');
  const wanted=new Set(direct.map(x=>x.investigation.source)),hits=new Map(),checked=new Map();
  for(const raw of all){
   if(!Array.isArray(raw?.events))continue;
   for(const e of raw.events)if(wanted.has(e?.id)){
    if(!hits.has(e.id))hits.set(e.id,[]);
    hits.get(e.id).push(raw);
   }
  }
  const used=new Map(),results=new Map();
  for(const row of direct){
   const {source,pin,code}=row.investigation,found=hits.get(source)||[];
   if(found.length!==1){results.set(row.id,{state:found.length?'ambiguous':'missing'});continue}
   try{
    const raw=found[0];
    if(!checked.has(raw))checked.set(raw,projects().replay(raw));
    const p=checked.get(raw),run=p.events.find(e=>e.id===source);
    const sample=p.events.find(e=>e.id===run.sampleId&&e.type==='sample');
    need(sample&&run.type==='drying'&&run.at<=row.at&&run.studio&&scopeMatches(row,run.studio.source));
    need(review().forSpray(run.studio)?.codes.includes(code));
    if(pin){
     const actual=await review().sourcePin(p,run);
     need(['project','sample','hash'].every(k=>actual[k]===pin[k]));
    }
    results.set(row.id,{state:pin?'matched':'legacy',project:p.id,run,sample,otherScale:run.studio.source.batch!==row.kg});
    used.set(p.id,p);
   }catch{results.set(row.id,{state:'conflict'})}
  }
  const links=new Map();
  for(const [id,ref] of sources(rows))if(ref)links.set(id,results.get(ref.id));
  return {links,projects:[...used.values()],count:direct.length,legacy:[...results.values()].filter(x=>x.state==='legacy').length};
 }
 async function pack(data,all){
  const book=readBook(data);
  const checked=await resolve(book.trials||[],all);
  need(checked.count>0,'Henüz kurutmaya bağlı karşı deney yok. Ayrı proje veya tesis yedeğini kullanın.');
  for(const item of checked.links.values())need(item.project,labels[item.state]);
  return {v:1,book,projects:checked.projects};
 }
 async function prepare(file,current,local){
  need(file?.v===1&&Object.keys(file).length===3&&Array.isArray(file.projects)&&file.projects.length>0&&file.projects.length<=5000,
   'Bağlı deney yedeği geçersiz.');
  const incoming=await pack(file.book,file.projects);
  need(incoming.projects.length===file.projects.length,'Yedek, bağlantısı olmayan veya yinelenen bir proje içeriyor.');
  readBook(current);
  const book=factory().mergeBackup(current,incoming.book);
  for(const key of ['profile','equipment'])if(book[key]===undefined&&incoming.book[key]!==undefined)book[key]=incoming.book[key];
  const available=new Map(local.map(p=>[p.id,p])),changes=[];
  for(const after of incoming.projects){
   const raw=available.get(after.id),before=raw&&projects().replay(raw);
   if(before&&(same(before,after)||projects().canExtend(after,before)))continue;
   need(projects().canExtend(before,after),'Proje geçmişleri çakışıyor. Mevcut kayıtlar korundu.');
   changes.push({before,after});
   available.set(after.id,after);
  }
  const checked=await resolve(book.trials||[],[...available.values()]);
  for(const row of incoming.book.trials||[]){
   if(row.investigation?.kind!=='spray')continue;
   const item=checked.links.get(row.id);
   need(item?.project,'Cihazdaki kurutma kayıtları bu yedekle eşleşmiyor.');
  }
  // An incoming project must never make an existing, valid attachment ambiguous.
  for(const item of checked.links.values()){
   if(item.state==='ambiguous'||item.state==='conflict')throw Error('Mevcut bir deney bağlantısı çakışıyor.');
  }
  return {book,changes,added:(book.trials?.length||0)-(current.trials?.length||0),
   ledger:!same(readBook(current),readBook(book)),legacy:checked.legacy,projects:incoming.projects.length};
 }
 const api={resolve,prepare,pack,labels};
 if(node){module.exports=api;return}
 const storage='chemlab.factory.v1';
 let repository;
 const db=()=>repository??=projects().repository(root.indexedDB);
 const getBook=raw=>raw===null?empty():JSON.parse(raw);
 function add(parent,tag,text,cls){
  const node=document.createElement(tag);
  if(text)node.textContent=text;
  if(cls)node.className=cls;
  parent.append(node);return node;
 }
 function button(parent,label,click){
  const b=add(parent,'button',label,'btn');b.type='button';b.onclick=click;return b;
 }
 function download(bytes,name){
  const a=document.createElement('a');
  a.download=name;
  a.href=URL.createObjectURL(new Blob([bytes],{type:'application/octet-stream'}));
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
 }
 const views=new WeakMap();
 function invalidate(){
  for(const el of document.querySelectorAll('.investigationLog'))views.get(el)?.();
 }
 root.addEventListener('chemlab-quality-update',invalidate);
 root.addEventListener('chemlab-trials',invalidate);
 root.addEventListener('storage',e=>{if(!e.key||e.key===storage)invalidate()});
 function inspect(box,rows,guard){
  const source=sources(rows);
  if(![...source.values()].some(Boolean))return;
  const base=localStorage.getItem(storage);
  const valid=()=>box.isConnected&&guard()&&base===localStorage.getItem(storage);
  let epoch=0;
  const refresh=async()=>{
   const id=++epoch;
   const markers=box.querySelectorAll('[data-trace]');
   for(const n of markers)n.replaceChildren();
   if(!valid()||!box.open)return;
   try{
    const result=await resolve(rows,await db().all());
    if(epoch!==id||!valid()||!box.open)return;
    for(const node of markers){
     const item=result.links.get(node.dataset.trace);
     if(!item)continue;
     add(node,'b',labels[item.state]);
     if(!item.project)continue;
     const {run,sample}=item;
     add(node,'p',[run.runCode,sample.code,sample.lot,run.date,run.method].join(' · '));
     if(item.otherScale)add(node,'p','Başlangıç ölçeği farklı. Sayısal kıyaslama yapılmadı.');
     const go=button(node,'Kurutma kaydını aç',async()=>{
      go.disabled=true;
      try{
       const found=(await resolve(rows,await db().all())).links.get(node.dataset.trace);
       if(!valid()||id!==epoch||found?.project!==item.project||!same(found.run,run))throw Error();
       root.ChemExpert.openTool('projects','projectPassword');
       root.dispatchEvent(new CustomEvent('chemlab-show-spray',{detail:{
        id:item.project,run,active:()=>valid()&&id===epoch
       }}));
      }catch{node.textContent='Kayıt değişti. Geçmişi yenileyin.'}
      finally{go.disabled=false}
     });
    }
   }catch{for(const node of markers)node.textContent='Kurutma bağlantısı doğrulanamadı.'}
  };
  views.set(box,refresh);
  box.addEventListener('toggle',refresh);
  box.querySelector('[data-next-trials]')?.addEventListener('click',refresh);
  refresh();
 }
 function mount(parent,guard,refresh){
  const panel=add(parent,'details',null,'expertMore linkedBackup');
  add(panel,'summary','Deneyleri projeleriyle yedekle');
  add(panel,'p','Tüm tesis defteri ve karşı deneylerde kullanılan kurutma projelerinin tam geçmişi tek şifreli dosyada saklanır. Fiyatlar ve lotlar dahil olabilir. Veriler bu cihazda işlenir.');
  const pass=add(add(panel,'label','Bağlı yedek parolası'),'input');
  pass.type='password';pass.autocomplete='new-password';pass.placeholder='En az 12 karakter';
  const actions=add(panel,'div',null,'plantRow');
  const save=button(actions,'Bağlı yedeği indir',()=>run());
  const pick=button(actions,'Yedeği incele',()=>file.click());
  const file=add(panel,'input');file.type='file';file.accept='.clpb';file.hidden=true;
  file.setAttribute('aria-label','Bağlı deney dosyası');
  file.onchange=()=>{const selected=file.files[0];file.value='';if(selected)void run(selected)};
  add(panel,'small','Geri yüklemek için parolayı girin ve .clpb dosyasını seçin. Önce içeriği kontrol edip onaylayın. Ayrı CLP ve CLPF yedekleri kendi ekranlarından açılır.');
  const note=add(panel,'p');note.setAttribute('role','status');
  const preview=add(panel,'div',null,'linkedPreview');
  let busy=false,pending=null;
  const lock=value=>{busy=value;pass.disabled=save.disabled=pick.disabled=value};
  const reset=()=>{pending=null;preview.replaceChildren()};
  const valid=()=>panel.open&&panel.parentElement?.open&&panel.isConnected&&guard();
  const suspend=()=>{if(!panel.open||!parent.open){pass.value='';reset();note.textContent=''}};
  panel.addEventListener('toggle',suspend);parent.addEventListener('toggle',suspend);
  pass.oninput=()=>{reset();note.textContent=''};
  async function run(selected){
   if(busy||!valid())return;
   reset();lock(true);
   const password=pass.value;pass.value='';
   note.textContent='Kayıtlar denetleniyor…';
   try{
    const raw=localStorage.getItem(storage),current=getBook(raw);
    const stable=()=>valid()&&localStorage.getItem(storage)===raw;
    if(!selected){
     const data=await pack(current,await db().all());
     const bytes=await projects().encryptLinked(data,password);
     need(stable(),'Oturum veya kayıt değişti. Yeniden deneyin.');
     download(bytes,'ChemLab-deney.clpb');
     note.textContent=data.projects.length+' kurutma projesi ve tesis defteri şifrelendi. İndirilen dosyayı kontrol edin.';
     return;
    }
    need(selected.size<=8388700,'Yedek en fazla 8 MiB olabilir.');
    const data=await projects().decryptLinked(new Uint8Array(await selected.arrayBuffer()),password);
    const local=await db().all(),plan=await prepare(data,current,local);
    need(stable(),'Kayıt değişti. Yeniden inceleyin.');
    if(!plan.ledger&&!plan.changes.length){note.textContent='Bu kayıtların tamamı zaten mevcut.';return}
    const prior=raw&&plan.ledger?await projects().encryptBook(current,password):null;
    need(stable(),'Kayıt değişti. Yeniden inceleyin.');
    const request={};pending=request;
    note.textContent='Önizleme · Henüz kayıt eklenmedi.';
    add(preview,'strong',plan.added+' yeni deney · '+plan.changes.length+' proje güncellemesi');
    add(preview,'p',plan.projects+' bağlı proje incelendi. '+(plan.ledger?'Tesis defteri birleştirilecek. ':'Tesis defteri aynı. ')+(prior?'Mevcut tesis yedeği önce indirilecek.':''));
    if(plan.legacy)add(preview,'p',plan.legacy+' eski bağlantıda ilk içerik özeti bulunmuyor. Kimliği ayrıca kontrol edin.');
    const list=add(preview,'details',null,'expertMore');
    add(list,'summary','Projeleri incele');
    for(const p of data.projects){
     const change=plan.changes.find(x=>x.after.id===p.id);
     const state=!change?'Cihazda mevcut':change.before?'Yeni kayıtlar eklenecek':'Yeni proje';
     add(list,'p',p.title+' · '+p.version+' kayıt · '+state);
    }
    const choices=add(preview,'div',null,'plantRow');
    const approve=button(choices,'Onayla ve birleştir',async()=>{
     if(pending!==request||busy)return;
     reset();lock(true);
     let saved=false,complete=false;
     try{
      need(stable()&&same(local,await db().all())&&stable(),'Kayıt veya oturum değişti. Dosyayı yeniden inceleyin.');
      if(prior)download(prior,'ChemLab-onceki.clpf');
      await db().restoreLinked(plan.changes,stable);
      saved=plan.changes.length>0;
      need(stable(),'Tesis defteri veya oturum değişti.');
      if(plan.ledger)localStorage.setItem(storage,JSON.stringify(plan.book));
      complete=true;
      root.dispatchEvent(new Event('chemlab-trials'));
      refresh();
      note.textContent='Birleştirme tamamlandı. Deney hafızasından bağlantıları kontrol edin.';
     }catch(e){
      note.textContent=complete?'Birleştirme tamamlandı. Görüntüyü yenilemek için deney hafızasını yeniden açın.':saved?'Projeler kaydedildi. Tesis defteri değişmedi. Depolamayı ve oturumu kontrol edip aynı dosyayı yeniden açın.':
       'Birleştirme yapılmadı. Kayıtları ve oturumu kontrol edip dosyayı yeniden inceleyin.';
     }finally{lock(false)}
    });
    approve.classList.add('btn-primary');
    button(choices,'Vazgeç',()=>{reset();note.textContent='İptal edildi. Kayıtlar değişmedi.'});
   }catch(e){note.textContent=(e instanceof SyntaxError?'Yedek okunamadı.':e.message||'İşlem yapılamadı.')+' Mevcut kayıtlar korundu.'}
   finally{lock(false)}
  }
 }
 root.ExperimentBackup={...api,mount,inspect};
})(globalThis);
