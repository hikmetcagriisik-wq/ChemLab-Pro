'use strict';
(function(root){
 const names={consult:'Fikir ve proses incelemesi',product:'Yeni ürün tasarımı',revision:'Reçete revizyonu'};
 const channels={plan:'Kişisel ChatGPT planı','desktop-api':'Windows · OpenAI API','server-api':'Sunucu · OpenAI API'};
 const catalogText={visible:'Model katalogda görüldü',unverified:'Model doğrulanamadı',removed:'Model artık listede yok',
  limited:'Plan kotası durdu',denied:'Plan izni reddedildi',unreachable:'Kataloğa ulaşılamadı',closed:'Oturum kapandı'};
 const count=x=>Number.isSafeInteger(x)&&x>=0;
 const recorded=x=>Number.isSafeInteger(x)&&x>0&&x<=8640000000000000;
 const time=t=>recorded(t)?new Date(t).toLocaleString('tr-TR'):'zaman bilinmiyor';
 const number=n=>count(n)?n.toLocaleString('tr-TR'):'bilinmiyor';
 function need(v){if(!v)throw Error('Eksik veya uyumsuz kullanım bilgisi. Yeni çağrı başlatılmadı.')}
 const notices={
  limit:'Plan sınırına ulaşıldı. ChatGPT kullanım ayarlarını kontrol edin. Sıfırlanma zamanı bilinmiyor.',
  usage:'Plan kotası şu an doğrulanamıyor. Daha sonra “Plan modelini doğrula” ile yeniden kontrol edin.',
  temporary:'Kişisel plan yanıtı doğrulanamadı. Daha sonra “Plan modelini doğrula” ile yeniden kontrol edin.',
  eligibility:'Hesabın planı bu uygulama için uygun görünmüyor. Hesap izinlerini kontrol edin.',
  capability:'Bu işlem kişisel plan tarafından desteklenmiyor.',
  route:'Bu bağlantı yolu kişisel plana açık değil.',
  session:'Kişisel oturum geçersiz. Windows başlatıcısından yeniden giriş yapın.',
  permission:'Kişisel plan izni doğrulanamadı. Windows başlatıcısından kullanım iznini kontrol edin.',
  model:'Seçilen model artık listede yok. Windows başlatıcısından uygun modeli seçin.'
 };
 function planNotice(s){
  return s?.personal&&!s.ended&&typeof s.planIssue==='string'&&Object.hasOwn(notices,s.planIssue)?
   notices[s.planIssue]+' Otomatik tekrar yapılmadı. Yerel pilot açık.':'';
 }
 function summary(data,device){
  const w=data?.work,l=data?.limits?.openai,u=data?.providers?.openai;
  need(data?.ok===true&&w?.version===1&&l&&u&&Object.hasOwn(channels,w.channel)&&
   typeof w.configured==='boolean'&&typeof w.factory==='boolean'&&typeof w.multi==='boolean'&&
   Array.isArray(w.plans)&&typeof l.available==='boolean'&&typeof l.access?.blocked==='boolean');
  const s=w.session,plan=w.channel==='plan';
  if(w.channel!=='server-api'){
   need(device?.id&&s?.id===device.id&&s.model===device.model&&!!s.personal===plan&&!!device.personal===plan&&
    count(s.remaining)&&count(s.used)&&count(s.limit)&&s.used+s.remaining===s.limit);
  }else need(!device&&!s);
  need(!s||w.model===null||w.model===s.model);
  need(!w.model||typeof w.model==='string'&&/^[a-z0-9][a-z0-9_.:-]{0,127}$/i.test(w.model)&&!/sk-/i.test(w.model));
  const stopped=planNotice(s)||(w.multi?'Birden çok sunucu için ortak kota sayacı gerekli.':
   plan&&!s.connected?'Plan bağlantısı kapalı. Model ve kullanım iznini Windows başlatıcısında doğrulayın.':
   !w.configured?'OpenAI erişimi yapılandırılmadı.':
   l.access.blocked?'OpenAI istekleri beklemede. Duruş nedenini kontrol edin.':
   !l.available?'Sunucu istek sınırında.'+(recorded(l.retryAt)?' En erken '+time(l.retryAt):''):
   !w.factory?'Uzman görevleri bu kurulumda kapalı.':
   s?.remaining===0?'Windows oturumundaki çağrı hakkı bitti.':'');
  const entries=w.plans.map(p=>{
   need(Object.hasOwn(names,p.kind)&&count(p.maxCalls)&&p.maxCalls>0&&[0,4].includes(p.panels)&&typeof p.web==='boolean');
   const windows=s&&p.maxCalls>s.remaining;
   const day=count(l.dayLeft)&&p.maxCalls>l.dayLeft;
   const minute=count(l.minuteLeft)&&p.maxCalls>l.minuteLeft;
   return {kind:p.kind,name:names[p.kind],max:p.maxCalls,panels:p.panels,web:p.web,
    state:stopped?'blocked':windows?'short':day||minute?'warn':'check',
    note:stopped?'Beklemede':windows?'Oturum sınırını aşıyor':day?'Günlük sınırda kesilebilir':
     minute?'Dakika sınırında kesilebilir':s?'Oturum sınırına sığıyor':'Önizlemeyi kontrol edin'};
  });
  if(w.factory)need(entries.length===3&&new Set(entries.map(p=>p.kind)).size===3);
  const visible=w.catalog&&Object.hasOwn(catalogText,w.catalog.state);
  const listed=plan&&s.planIssue&&w.catalog?.state==='visible'?'Son katalog kontrolü · '+time(w.catalog.at):visible?catalogText[w.catalog.state]+' · '+time(w.catalog.at):'Katalog kontrolü kaydı yok';
  const answer=w.last?.state==='completed'?'Son model yanıtı tamamlandı':
   w.last?.state==='refused'?'Son model isteği reddedildi':w.last?'Son yanıt tamamlanmadı':'Henüz model yanıtı kaydedilmedi';
  const hasUsage=count(u.responsesWithUsage)&&u.responsesWithUsage>0;
  return {entries,stopped,plan,title:channels[w.channel],model:w.model||(plan&&s.planIssue?'Plan beklemede':'Model doğrulanmadı'),listed,
   answer:answer+(w.last?' · '+time(w.last.at):''),session:plan&&s.planIssue?'Bu oturumda '+number(s.used)+' istek':s?number(s.remaining)+' / '+number(s.limit)+' çağrı kaldı':'Sunucu sürecinin toplamı',
   quota:s?'':l.providerManaged?'Sağlayıcı kotası bilinmiyor.':
     'Sunucuda kalan çağrı · dakika '+number(l.minuteLeft)+' · 24 saat '+number(l.dayLeft),
   requests:number(u.requests),input:hasUsage?number(u.inputTokens):'—',output:hasUsage?number(u.outputTokens):'—',
   note:!hasUsage?'Token bilgisi yok.':u.requestsWithoutUsage?number(u.requestsWithoutUsage)+' isteğin token sayısı bilinmiyor. Gösterilen toplam kısmidir.':'Bildirilen token toplamı.',
   since:time(Date.parse(data.startedAt))};
 }
 function add(host,tag,value,cls){
  const n=document.createElement(tag);if(value)n.textContent=value;if(cls)n.className=cls;host.append(n);return n;
 }
 function draw(host,view){
  host.replaceChildren();
  const heading=add(host,'div',null,'workHeading');
  add(heading,'strong',view.title);add(heading,'span',view.session);
  add(host,'p',view.model+' · '+view.listed);
  add(host,'p',view.answer,'workEvidence');
  if(view.stopped)add(host,'p',view.stopped,'workStop');
  if(view.plan){
   const link=add(host,'a','ChatGPT kullanım ayarları');
   link.href='https://chatgpt.com/settings/usage';link.target='_blank';link.rel='noopener noreferrer';
  }
  if(view.quota)add(host,'p',view.quota);
  const list=add(host,'div',null,'workTasks');
  for(const item of view.entries){
   const row=add(list,'div');row.dataset.capacity=item.state;row.dataset.kind=item.kind;
   add(row,'b',item.name);add(row,'span','En fazla '+item.max+' çağrı');
   add(row,'small',item.note+' · '+(item.panels?item.panels+' uzman paneli':'Paneller kapalı')+(item.web?' · web dahil':''));
  }
  const stats=add(host,'div',null,'workNumbers');
  for(const [name,n] of [['İstek',view.requests],['Girdi tokenı',view.input],['Çıktı tokenı',view.output]]){
   const cell=add(stats,'div');add(cell,'small',name);add(cell,'strong',n);
  }
  add(host,'p',view.note+' Başlangıç · '+view.since);
  add(host,'small',view.plan?'Plan kotası ve varsa ek kredi tüketimi bilinmiyor. API anahtarına geçilmez.':
   'API ücretleri ve bakiye bilinmiyor. ChatGPT planı ayrıdır.');
  add(host,'small','Gösterilen haklar ayrılmaz. Listelenen model yanıt vermeyebilir. Teknik sonuçları deneyle doğrulayın.');
 }
 function mount(home,{getDevice,isOffline,isBusy,apply,settings}){
  const panel=document.createElement('details');panel.className='rdWorkAccess';panel.id='workAccess';
  const head=add(panel,'summary','OpenAI · Görev ve kullanım');
  const result=add(panel,'div'),message=add(panel,'p');message.setAttribute('role','status');
  const actions=add(panel,'div',null,'workActions');
  const button=(title,fn)=>{const n=add(actions,'button',title,'btn');n.type='button';n.onclick=fn;return n};
  const owner=()=>root.StudioJobs?.token();
  let generation=0,controller,loading=false;
  const refresh=button('Kullanımı yenile',()=>read(false));
  const check=button('Plan modelini doğrula',()=>read(true));
  const setup=button('API bağlantısını incele',settings);
  function cancel(){
   generation++;controller?.abort();loading=false;refresh.disabled=check.disabled=false;
   result.replaceChildren();message.textContent='';setup.hidden=check.hidden=refresh.hidden=true;
  }
  async function read(catalog){
   if(!panel.open||loading)return;
   const d=getDevice(),personal=d?.personal,session=owner(),id=++generation;
   const live=()=>id===generation&&panel.open&&session===owner()&&getDevice()?.id===d?.id;
   result.replaceChildren();message.textContent='';
   setup.hidden=!!personal||isOffline();check.hidden=!personal||!d.connected||!!d.ended;refresh.hidden=isOffline();
   if(isOffline()){
    message.textContent='Yerel hesaplar ve kayıtlar açık. Kişisel plan için desktop/ChatGPT.cmd veya ayrıca yetkili API için desktop/OpenAI.cmd ile başlatın. Bu oturum dış istek göndermez.';return;
   }
   if(personal&&(d.ended)){message.textContent='Kişisel plan kapalı. Yerel pilotlar kullanılabilir.';return}
   if(!navigator.onLine){message.textContent='Çevrimdışı çalışma. Son durum doğrulanmadı.';return}
   if(!session){message.textContent='Önce AI ayarlarında ChemLab erişimini doğrulayın. Kişisel ChatGPT planı yalnız Windows başlatıcısında kullanılabilir.';return}
   if(catalog&&(!personal||isBusy())){message.textContent='Çalışan görevin tamamlanmasını bekleyin.';return}
   loading=true;refresh.disabled=check.disabled=true;
   controller=new AbortController();
   const headers={Authorization:'Bearer '+session};
   try{
    const opts={headers,cache:'no-store',redirect:'error',signal:AbortSignal.any([controller.signal,AbortSignal.timeout(catalog?45000:12000)])};
    if(catalog){
     message.textContent='Seçili model katalogda kontrol ediliyor. Yanıt üretilmiyor.';
     const response=await fetch('/api/plan/catalog',{...opts,method:'POST',headers:{...headers,'Content-Type':'application/json'},body:'{}'});
     if(!live())return;
     if(!response.ok){message.textContent=response.status===429?'Katalog istek sınırına ulaşıldı. Tekrar yapılmadı.':'Kişisel oturum doğrulanamadı.';return}
     const r=await response.json();
     if(!live())return;
     need(r.ok&&r.windowsApi?.personal&&r.windowsApi.id===d.id&&r.windowsApi.model===d.model&&!getDevice()?.ended);
     apply(r.windowsApi);
    }
    if(!live())return;
    message.textContent='Oturum ve görev kapsamı okunuyor…';
    const response=await fetch('/api/ai/usage',opts);
    if(!live())return;
    if(!response.ok){
     message.textContent=response.status===401?'ChemLab erişimi reddedildi. Uygulama anahtarını kontrol edin.':
      response.status===429?'Sunucu istek sınırına ulaşıldı. Tekrar yapılmadı.':'Kullanım bilgisi alınamadı. Yerel araçlar açık.';return;
    }
    const data=await response.json();if(!live())return;
    const view=summary(data,getDevice());if(data.work.session)apply(data.work.session);
    draw(result,view);
    check.hidden=!view.plan||!getDevice()?.connected;
    message.textContent=view.plan&&!getDevice()?.connected?'Kişisel plan durdu. API geçişi yapılmadı.':view.plan?'Model kontrolü yalnız hesabın kataloğunu sorgular.':'Kullanım kontrolü model çağrısı yapmaz.';
   }catch{if(live())message.textContent='Durum doğrulanamadı. Otomatik tekrar yapılmadı.'}
   finally{if(id===generation){loading=false;refresh.disabled=check.disabled=false}}
  }
  const invalidate=()=>{cancel();if(panel.open){refresh.hidden=false;message.textContent='Oturum veya kullanım değişti. Güncel durumu kontrol edin.'}};
  panel.ontoggle=()=>{cancel();if(panel.open)void read(false)};
  document.getElementById('apiAccessToken')?.addEventListener('input',invalidate);
  document.getElementById('apiAccessToken')?.addEventListener('change',invalidate);
  root.addEventListener('offline',invalidate);
  root.addEventListener('chemlab-work-changed',invalidate);
  home.insertBefore(panel,document.getElementById('expertProjectOut'));
  return ()=>{panel.open=true;head.focus();panel.scrollIntoView({block:'start'})};
 }
 const api={summary,mount,planNotice};
 if(typeof module==='object')module.exports=api;else root.OpenAIWork=api;
})(globalThis);
