'use strict';

(function(root){
  const projects=typeof module!=='undefined'?require('./projects'):root.ChemProjects;
  const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
  const same=(a,b)=>JSON.stringify({...a,seq:0})===JSON.stringify({...b,seq:0});
  function extend(base,extra){
    let next=base;
    for(const e of extra){
      next=projects.append(next,{...e,title:base.title,account:base.account},e.id,e.at);
      if(!same(next.events.at(-1),e))throw Error('Kayıt bir başka faaliyete bağlanamaz.');
    }
    if(next.version>5000)throw Error('Proje 5000 kayıt sınırını aşıyor.');
    return next;
  }
  // Stable event IDs are shared across devices. Each append-only history retains
  // its own display order and uses IDs for all references between events.
  function reconcile(local,server){
    const a=local&&projects.replay(local),b=server&&projects.replay(server);
    if(!a&&!b)throw Error('Bu kodla kayıt bulunamadı.');
    if(!a)return {pull:b,push:null,added:b.version,sent:0};
    if(!b)return {pull:null,push:a,added:0,sent:a.version};
    if(a.id!==b.id||a.title!==b.title||a.account!==b.account)throw Error('Proje kimliği veya başlık uyuşmuyor.');
    const one=new Map(a.events.map(e=>[e.id,e])),two=new Map(b.events.map(e=>[e.id,e]));
    for(const e of one.values())if(two.has(e.id)&&!same(e,two.get(e.id)))throw Error('Aynı kayıt kimliğinde farklı içerik bulundu.');
    const outgoing=a.events.filter(e=>!two.has(e.id));
    const incoming=b.events.filter(e=>!one.has(e.id));
    const changes=new Set(outgoing.filter(e=>e.issueId).map(e=>e.issueId));
    if(incoming.some(e=>e.issueId&&changes.has(e.issueId)))throw Error('Aynı uygunsuzlukta iki ayrı işlem var. Kalite incelemesi gerekli.');
    if(outgoing.some(e=>e.type==='brief')&&incoming.some(e=>e.type==='brief'))
      throw Error('İki cihazda ayrı talep sürümleri var. İki sürümü karşılaştırın.');
    return {pull:incoming.length?extend(a,incoming):null,push:outgoing.length?extend(b,outgoing):null,
      added:incoming.length,sent:outgoing.length};
  }
  const statusText={
    400:'Gönderilen proje biçimi geçersiz.',401:'Eşitleme erişim kodu geçersiz.',403:'Yazma izni veya güvenli bağlantı gerekiyor.',
    404:'Bu proje veya sürüm bulunamadı.',409:'Diğer cihaz önce kaydetti. Sürümleri tekrar karşılaştırın.',
    413:'Şifreli kayıt boyut sınırını aştı.',429:'Eşitleme istek sınırı doldu. Daha sonra deneyin.',
    503:'Özel eşitleme deposu etkin değil veya kullanılamıyor. Yerel çalışma devam eder.'
  };
  async function exchange({id,token,password,local,known,save,confirmPlan,conflict,signal,revision}){
    if(!uuid.test(id)||local&&local.id!==id)throw Error('Geçerli proje kodunu girin.');
    if(!/^[A-Za-z0-9_-]{32,192}$/.test(token))throw Error('Kişisel eşitleme erişim kodunu girin.');
    if(password.trim().length<12||password.trim()===token)throw Error('Erişim kodundan farklı, en az 12 karakterlik proje parolası girin.');
    if(revision&&!/^[1-9]\d{0,6}$/.test(revision))throw Error('Sürüm numarasını kontrol edin.');
    const url='/api/project-sync/'+id;
    const headers={Authorization:'Bearer '+token};
    const opts={cache:'no-store',redirect:'error',credentials:'omit',signal,headers};
    if(known&&known.version===local?.version&&!revision)headers['X-Known-Revision']=String(known.head);
    const get=await fetch(url+(revision?'?revision='+revision:''),opts);
    if(get.status===204&&headers['X-Known-Revision'])return {...known,added:0,sent:0};
    let server=null,head=0,bytes;
    if(get.status===200){
      head=Number(get.headers.get('X-Project-Revision'));
      if(!Number.isSafeInteger(head)||head<1||!get.headers.get('content-type')?.startsWith('application/octet-stream'))
        throw Error('Sunucu sürümü doğrulanamadı.');
      bytes=new Uint8Array(await get.arrayBuffer());
      server=await projects.decrypt(bytes,password);
      if(server.id!==id)throw Error('Şifreli proje kimliği eşleşmedi.');
    }else if(get.status!==404||!local||known||revision)throw Error(statusText[get.status]||'Özel depo okunamadı.');
    if(signal?.aborted)throw Error('Eşitleme durduruldu.');
    if(revision){
      conflict(bytes,head,server);
      return {download:true,head};
    }
    if(known&&head<known.head)throw Error('Sunucu sürümü geri alınmış. Yerel kayıt korundu.');
    let plan;
    try{plan=reconcile(local,server)}
    catch(e){if(bytes)conflict(bytes,head,server);throw e}
    if((plan.added||plan.sent)&&!confirmPlan(plan,server))return {cancelled:true};
    const output=plan.push?await projects.encrypt(plan.push,password):null;
    if(signal?.aborted)throw Error('Eşitleme durduruldu.');
    if(plan.pull)await save(plan.pull);
    if(output){
      const response=await fetch(url,{...opts,method:'POST',headers:{...headers,
        'Content-Type':'application/octet-stream','X-Base-Revision':String(head)},body:output});
      if(response.status!==201)throw Error(statusText[response.status]||'Sunucu kaydı doğrulanamadı.');
      const data=await response.json();
      if(data.revision!==head+1)throw Error('Sunucu sürümü doğrulanamadı.');
      head=data.revision;
    }
    return {head,version:(plan.pull||local).version,added:plan.added,sent:plan.sent};
  }
  function mount({selected,store,reload,form}){
    const get=id=>document.getElementById(id);
    const code=get('syncId'),token=get('syncToken'),password=get('syncPass'),status=get('syncStatus'),
      auto=get('syncAuto'),start=get('syncNow'),stop=get('syncStop'),download=get('syncDownload'),
      revision=get('syncRevision'),history=get('syncHistory');
    let session=null,timer,job,dirty=false,storedFile=null;
    function clear(){
      clearInterval(timer);session=null;job?.abort();stop.disabled=true;
      token.value='';password.value='';auto.checked=false;
    }
    function reset(){
      clear();storedFile=null;download.hidden=true;revision.value='';status.textContent='';
      code.value=selected()?.id||'';code.readOnly=!!selected();
    }
    function displayFile(bytes,head,project){
      storedFile={bytes,head,id:project.id};
      download.hidden=false;
      download.textContent='Sunucu sürümü '+head+' · '+project.version+' kayıt · Şifreli indir';
    }
    async function run(background=false,older=false){
      if(job)return;
      if(background&&(!session||dirty||document.hidden||!navigator.onLine))return;
      const controller=new AbortController();
      job=controller;
      const timed=setTimeout(()=>controller.abort(),45000);
      const button=get('projectSubmit');
      const data=background?session:{id:code.value.trim(),token:token.value.trim(),password:password.value};
      const repeat=background||auto.checked;
      const savedId=selected()?.id;
      if(!background){clearInterval(timer);session=null;password.value='';token.value=''}
      start.disabled=history.disabled=button.disabled=true;stop.disabled=false;
      storedFile=null;download.hidden=true;
      status.textContent='Proje geçmişleri karşılaştırılıyor…';
      let restored=false;
      try{
        if(!window.isSecureContext)throw Error('Eşitleme için HTTPS gerekir.');
        if(older&&!revision.value.trim())throw Error('İndirmek istediğiniz sunucu sürümünü girin.');
        if(!background&&dirty&&!older)throw Error('Önce açık proje formunu kaydedin veya listeyi yenileyin.');
        const local=(await store.all()).find(p=>p.id===data.id);
        if(savedId&&savedId!==data.id)throw Error('Seçili proje değişti.');
        if(!savedId&&local&&!older)throw Error('Bu proje cihazda var. Listeden seçin.');
        const answer=await exchange({...data,local,signal:controller.signal,revision:older?revision.value.trim():'',
          confirmPlan:(plan,server)=>{
            if(background&&!plan.sent&&!plan.added)return true;
            if(background&&!(plan.sent&&plan.added))return true;
            const name=(server||local).title;
            return confirm(name+' · Cihaza '+plan.added+' kayıt eklenecek. Sunucuya '+plan.sent+
              ' kayıt şifreli gönderilecek. '+(repeat&&!background?'Bu sekmede aynı projenin tek yönlü güncellemeleri otomatik sürecek. ':'')+'Devam edilsin mi?');
          },
          conflict:displayFile,
          save:async candidate=>{
            if(dirty||controller.signal.aborted||savedId!==selected()?.id)throw Error('Açık form veya proje değişti. İşlem durduruldu.');
            await store.restore(candidate);restored=true;
          }});
        if(controller.signal.aborted)return;
        if(answer.download){status.textContent='Sürüm doğrulandı. İndirilebilir. Cihazdaki kayıt değiştirilmedi.';return}
        if(answer.cancelled){clear();status.textContent='Aktarım iptal edildi.';return}
        if(restored&&!dirty&&selected()?.id===savedId)await reload(data.id);
        if(repeat&&selected()?.id===data.id&&!controller.signal.aborted){
          session={...data,known:answer};stop.disabled=false;
          if(!background)timer=setInterval(()=>run(true),60000);
        }
        status.textContent='Sunucu sürümü '+answer.head+' · '+answer.added+' kayıt alındı · '+answer.sent+
          ' kayıt gönderildi.'+(session?' Otomatik eşitleme açık.':'');
      }catch(e){
        const stopped=controller.signal.aborted;
        clear();
        if(restored&&!dirty&&selected()?.id===savedId)await reload(data.id).catch(()=>{});
        status.textContent=stopped?'İşlem durdu. Güncel sürümleri yeniden kontrol edin.':
          (e instanceof TypeError?'Özel sunucuya erişilemedi.':e.message)+' Yerel geçmiş korundu. Otomatik eşitleme kapalı.';
      }finally{
        clearTimeout(timed);job=null;start.disabled=history.disabled=button.disabled=false;
        stop.disabled=!session;
        if(!session)auto.checked=false;
      }
    }
    form.addEventListener('input',()=>{dirty=true});
    start.onclick=()=>run();history.onclick=()=>run(false,true);
    stop.onclick=()=>{clear();status.textContent='Otomatik eşitleme durdu.'};
    auto.onchange=()=>{if(!auto.checked&&session)stop.click()};
    download.onclick=()=>{
      if(!storedFile)return;
      const link=document.createElement('a');
      link.download='proje-'+storedFile.id+'-v'+storedFile.head+'.clp';
      link.href=URL.createObjectURL(new Blob([storedFile.bytes],{type:'application/octet-stream'}));
      link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000);
    };
    window.addEventListener('pagehide',clear);
    window.addEventListener('online',()=>run(true));
    document.addEventListener('visibilitychange',()=>run(true));
    return {changed(){
      dirty=false;
      const id=selected()?.id||'';
      if(id!==code.value&&!job)reset();
      else if(!job&&session?.id!==id)reset();
      else {code.value=id;code.readOnly=!!id}
    },saved(){dirty=false;if(session)setTimeout(()=>run(true),0)}};
  }
  const api={reconcile,exchange,mount};
  if(typeof module!=='undefined')module.exports=api;
  else root.ChemSync=api;
})(globalThis);

