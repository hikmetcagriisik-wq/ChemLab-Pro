'use strict';
(() => {
 const ttl=50*60*1000,legacy='chemlab.work.v1',prefix='chemlab.work.v2.',saltKey='chemlab.work.salt';
 // Local operator authentication stays in the HttpOnly cookie. The public
 // generation marker rejects stale tabs. It never authorizes a request alone.
 let desktop='',personal=false;
 function attachDesktop(id,plan=false){
  if(location.hostname!=='127.0.0.1'||location.protocol!=='http:'||!/^[0-9a-f-]{36}$/.test(id))return false;
  desktop='desktop-'+id;personal=plan===true;
  return true;
 }
 const token=()=>desktop||sessionStorage.getItem('chemlab_access_token')||document.getElementById('apiAccessToken')?.value?.trim();
 const valid=j=>/^[a-f0-9]{32}$/.test(j?.id)&&Number.isSafeInteger(j?.started)&&Date.now()-j.started>=0&&Date.now()-j.started<ttl;
 const encode=new TextEncoder(),handles=new WeakMap();
 const bytes=length=>crypto.getRandomValues(new Uint8Array(length));
 const hex=data=>Array.from(data,v=>v.toString(16).padStart(2,'0')).join('');
 const pack=data=>{
  let s='';
  for(let i=0;i<data.length;i+=8192)s+=String.fromCharCode(...data.subarray(i,i+8192));
  return btoa(s);
 };
 const unpack=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
 const derive=async(secret,salt,length)=>{
  const base=await crypto.subtle.importKey('raw',encode.encode(secret),'PBKDF2',false,['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},base,length));
 };
 const aes=raw=>crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt']);
 const lock=fn=>navigator.locks?navigator.locks.request('chemlab-work-v2',fn):fn();
 // A separate encrypted slot per credential. Never persist user text, credentials, headers or raw model bodies.
 let cache;
 async function vault(secret){
  if(!secret||secret!==token())throw Error('session');
  let salt=localStorage.getItem(saltKey);
  if(!salt){salt=pack(bytes(16));localStorage.setItem(saltKey,salt)}
  if(salt.length!==24||unpack(salt).length!==16)throw Error('storage');
  if(cache?.secret===secret&&cache.salt===salt)return cache;
  let pass=secret;
  if(desktop){
   const k='chemlab.localWorkSalt';
   let tab=sessionStorage.getItem(k);
   if(!tab){tab=hex(bytes(32));sessionStorage.setItem(k,tab)}
   pass=desktop+tab;
  }
  const material=await derive(pass,unpack(salt),512);
  if(token()!==secret)throw Error('session');
  const key=await aes(material.slice(0,32)),slot=prefix+hex(material.slice(32));material.fill(0);
  return cache={secret,salt,key,slot};
 }
 function envelope(raw){
  if(!raw||raw.length>350000)return null;
  const obj=JSON.parse(raw);
  if(obj.v!==2||!Number.isSafeInteger(obj.started)||!Number.isSafeInteger(obj.seq)||!(/^[a-f0-9]{24}$/).test(obj.mark))throw Error('storage');
  return obj;
 }
 const aad=(slot,item)=>encode.encode([slot,item.mark,item.started,item.seq].join('|'));
 async function write(job,v,mark,seq){
  const item={v:2,started:job.started,mark,seq},iv=bytes(12);
  const payload=encode.encode(JSON.stringify(job));
  if(payload.length>230000)throw Error('size');
  const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad(v.slot,item)},v.key,payload);
  if(v.secret!==token())throw Error('session');
  // A different tab may have consumed or replaced the slot during encryption.
  if(seq>0){
   const latest=envelope(localStorage.getItem(v.slot));
   if(latest?.mark!==mark||latest.seq!==seq-1)throw Error('stale');
  }
  item.iv=pack(iv);item.data=pack(new Uint8Array(encrypted));
  localStorage.setItem(v.slot,JSON.stringify(item));
  handles.set(job,{slot:v.slot,mark,seq});
 }
 async function save(job,secret){
  if(!valid(job)||!secret)throw Error('invalid');
  return lock(async()=>{
   const v=await vault(secret),raw=localStorage.getItem(v.slot);
   if(raw){
    const prior=envelope(raw);
    if(!prior||Date.now()-prior.started<ttl)throw Error('busy');
   }
   await write(job,v,hex(bytes(12)),0);
   return true;
  });
 }
 async function restore(){
  const secret=token();if(!secret)return;
  try{return await lock(async()=>{
   const old=localStorage.getItem(legacy);
   if(!old&&!localStorage.getItem(saltKey))return;
   const v=await vault(secret);
   const raw=localStorage.getItem(v.slot);
   if(raw){
    const entry=envelope(raw);
    if(!entry)return;
    if(Date.now()-entry.started>=ttl){localStorage.removeItem(v.slot);return}
    const clear=await crypto.subtle.decrypt({name:'AES-GCM',iv:unpack(entry.iv),additionalData:aad(v.slot,entry)},v.key,unpack(entry.data));
    const job=JSON.parse(new TextDecoder().decode(clear));
    if(!valid(job)||job.started!==entry.started||token()!==secret)return;
    handles.set(job,{slot:v.slot,mark:entry.mark,seq:entry.seq});
    return job;
   }
   // Recover tickets issued by v139/v140 only with their original secret.
   if(old&&old.length<=16000){
    const e=JSON.parse(old);
    if(e.v!==1||Date.now()-e.started>=ttl)return;
    const k=await aes(await derive(secret,Uint8Array.from(e.salt),256));
    const clear=await crypto.subtle.decrypt({name:'AES-GCM',iv:Uint8Array.from(e.iv)},k,Uint8Array.from(e.data));
    const job=JSON.parse(new TextDecoder().decode(clear));
    if(!valid(job)||token()!==secret)return;
    await write(job,v,hex(bytes(12)),0);
    if(old===localStorage.getItem(legacy))localStorage.removeItem(legacy);
    return job;
   }
  })}catch{}
 }
 async function capture(job,secret,result){
  if(!valid(job)||token()!==secret)return false;
  const h=handles.get(job);
  if(!h)return false;
  const snapshot={stage:result.stage||result.activity?.stages?.at(-1)?.name||job.snapshot?.stage||'Başlangıç',activity:result.activity||job.snapshot?.activity,
   ...(canRetain(result)?{reason:result.code}:{}),
   checkpoint:result.checkpoint||job.snapshot?.checkpoint,storage:result.storage||'memory'};
  if(JSON.stringify(snapshot)===JSON.stringify(job.snapshot))return owns(job,secret);
  try{return await lock(async()=>{
   const v=await vault(secret);
   if(h.slot!==v.slot)return false;
   const entry=envelope(localStorage.getItem(h.slot));
   if(!entry||entry.mark!==h.mark||entry.seq!==h.seq)return false;
   const next={...job,snapshot};
   await write(next,v,h.mark,h.seq+1);
   job.snapshot=snapshot;
   handles.set(job,handles.get(next));
   return true;
  })}catch{return false}
 }
 function forget(job){
  const h=handles.get(job);
  if(!h)return;
  try{
   const entry=envelope(localStorage.getItem(h.slot));
   if(entry?.mark===h.mark&&entry.seq===h.seq)localStorage.removeItem(h.slot);
   handles.delete(job);
  }catch{}
 }
 const interruptions={
  credit:'OpenAI harcama sınırı veya bakiye kontrolü gerekiyor.',
  rate:'OpenAI istek hızını sınırladı.',
  http_429:'Sağlayıcı kotası doğrulanamadı.',
  http_401:'Sağlayıcı anahtarı kabul etmedi.',
  http_403:'Sağlayıcı bu model için izin vermedi.',
  http_404:'Seçili model bulunamadı.',
  interrupted:'Sunucudaki çalışma kesildi.',
  connection:'Bağlantı kesildi.',
  timeout:'Yanıt süresi doldu.',
  http_503:'Sağlayıcı geçici olarak kullanılamıyor.'
 };
 function canRetain(result){
  const work=result?.checkpoint;
  return result?.ok===false&&Object.hasOwn(interruptions,result.code)&&
   (blocked(work)||[work?.sources,work?.reviews,work?.ideas].some(list=>Array.isArray(list)&&list.length>0));
 }
 function blocked(work){
  const a=work?.assessment;
  return !!(work?.reviews?.some(r=>r.stop)||a&&(a.v!==1||!['partial','test'].includes(a.state)||a.stopped>0||a.roles?.some(r=>r.state==='hold')));
 }
 function reviewStatus(box,a){
  if(a?.v!==1||!Array.isArray(a.roles))return;
  const el=(tag,value,cls)=>{const n=document.createElement(tag);if(value!=null)n.textContent=value;if(cls)n.className=cls;return n};
  const panel=el('section',null,'rdRoleStatus');
  panel.dataset.state=a.state;
  const title={partial:'İnceleme yarım kaldı',test:'Deney önerileri hazır',review:'Kontrol gerekiyor',hold:'Teknik duruş'};
  panel.append(el('strong',title[a.state]||'İnceleme durumu'));
  const counts=el('div',null,'rdRoleCounts');
  for(const [value,label] of [[a.received+'/'+a.requested,'Rol yanıtı'],[a.review+a.missing,'Açık kontrol'],[a.pending,'Bekleyen'],[a.stopped,'Duruş']]){
   const item=el('div');item.append(el('b',String(value)),el('span',label));counts.append(item);
  }
  panel.append(counts);
  const notes={partial:'Bu sayılar son korunan aşamaya aittir. Bekleyen rollerin sonucu bilinmiyor.',
   hold:'Duruş çözülmeden pilot aktarımı yapılamaz.',review:'Açık kontrolü ve istenen deneyi inceleyin. Pilot aktarımı kapalı.',
   test:'Rol yanıtları model görüşüdür. Fiziksel deney ve yetkili inceleme gerekir.'};
  panel.append(el('p',notes[a.state]));
  for(const conflict of a.conflicts||[]){
   panel.append(el('p',conflict.label+' · '+(conflict.kind==='outside'?'Hedef sınır dışında.':'Ortak aralık yok.')+' '+conflict.roles.join(', ')+'. Sınırları ortalamayın.','rdRoleConflict'));
  }
  const all=el('details');all.append(el('summary','Panel ve rol dökümü'));
  const status={hold:'Duruş',missing:'Yanıt eksik',review:'İncelenecek',pending:'Bekliyor',test:'Deney önerisi'};
  for(const [i,title] of ['Tasarım','Proses','Bağımsız denetim','Koordinasyon','Diğer'].entries()){
   const rows=a.roles.filter(r=>r.panel===(i===4?-1:i));
   if(!rows.length)continue;
   all.append(el('h4',title+' · '+rows.filter(r=>r.received).length+'/'+rows.length));
   for(const row of rows){
    const line=el('div',null,'rdRoleRow');
    line.append(el('span',row.label),el('b',status[row.state]));
    line.dataset.state=row.state;
    all.append(line);
   }
  }
  all.append(el('p','Bir panelde birden fazla rol çalışabilir. Rol sayısı, API çağrısı ve bilimsel doğruluk farklı göstergelerdir.'));
  panel.append(all);box.append(panel);
 }
 function reviewNotes(box,work){
  reviewStatus(box,work?.assessment);
  const rows=work?.reviews||[];
  if(!rows.length)return;
  const stop=rows.some(x=>x.stop);
  if(stop){
   const warning=document.createElement('p');warning.className='rdHold';
   warning.textContent='Teknik duruş var. Ara notlar yerel pilota aktarılamaz. İlk olarak işaretli bulguyu inceleyin.';
   box.append(warning);
  }
  const details=document.createElement('details');details.className='claimReport rdResumeReviews';
  const summary=document.createElement('summary');
  summary.textContent='Korunan uzman notları · '+rows.length;
  details.append(summary);box.append(details);
  const cards=[];
  if(rows.length>3){
   const filter=document.createElement('input'),count=document.createElement('small');
   filter.type='search';filter.autocomplete='off';filter.maxLength=90;
   filter.placeholder='Uzman veya bulgu ara';filter.setAttribute('aria-label',filter.placeholder);
   count.setAttribute('role','status');details.append(filter,count);
   const fold=value=>value.toLocaleLowerCase('tr-TR').normalize('NFD').replace(/\p{M}/gu,'').replaceAll('ı','i');
   filter.oninput=()=>{
    const terms=fold(filter.value).trim().split(/\s+/);
    let matches=0,kept=0;
    for(const {item,hold} of cards){
     const body=fold(item.textContent),hit=terms.every(t=>body.includes(t));
     item.hidden=!hit&&!hold;
     if(hit)matches++;
     else if(hold)kept++;
    }
    count.textContent=terms[0]?matches+' eşleşme'+(kept?' · '+kept+' duruş görünür tutuldu':''):'';
   };
  }
  for(const row of [...rows].sort((a,b)=>Number(!!b.stop)-Number(!!a.stop))){
   const item=document.createElement('article');item.className='digestRow';
   const add=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;item.append(el)};
   add('strong',(row.stop?'Duruş · ':'')+row.label);
   add('p',row.finding);
   if(row.trace)window.ClaimTrace?.render(item,row.trace,[row.trace.id],work.sources,1000);
   if(row.trial)add('p','Deney · '+row.trial);
   if(row.limitation)add('p','Sınır · '+row.limitation);
   cards.push({item,hold:row.stop===true});
   details.append(item);
  }
 }
 function summary(node,job){
  const s=job?.snapshot;if(!s)return;
  const box=document.createElement('section');box.className='expertStage rdAdvice';
  const add=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;box.append(el);return el};
  add('h3','Son korunan aşama');
  if(Object.hasOwn(interruptions,s.reason))add('strong',interruptions[s.reason]);
  add('p',s.stage+' · '+new Date(job.started).toLocaleString('tr-TR'));
  add('p','Ara notlar doğrulanmış reçete veya laboratuvar ölçümü değildir. '+(s.reason?'Tamamlanan adımlar korunur. Çağrı ücreti bilinmiyor.':'Bekleyen çağrının sonucu ve ücreti bilinmiyor.'));
  const work=s.checkpoint;
  if(work){
   reviewNotes(box,work);
   const holder=document.createElement('details');holder.className='claimReport';
   const label=document.createElement('summary');label.textContent='Kaynak kayıtları · '+(work.sources?.length||0);
   holder.append(label);if(work.sources?.length)box.append(holder);
   for(const item of work.sources||[]){
    if(!/^https:\/\//i.test(item.url))continue;
    const a=document.createElement('a');a.textContent=item.title||'Kaynak';holder.append(a);a.href=item.url;a.target='_blank';a.rel='noopener noreferrer';
    const text=document.createElement('p');text.textContent=item.excerpt;holder.append(text);
   }
   for(const title of work.ideas||[])add('p','Denetimi tamamlanmamış aday · '+title);
  }
  activity(box,s.activity);node.append(box);
 }
 function panelState(parent,calls){
  if(!Array.isArray(calls))return;
  const pair=calls.filter(x=>['Eşzamanlı panel · Tasarım','Eşzamanlı panel · Proses'].includes(x.stage));
  if(!pair.length)return;
  const ledger=document.createElement('section');ledger.className='rdPairLedger';
  const heading=document.createElement('strong');heading.textContent='İlk iki panel · eşzamanlı';ledger.append(heading);
  const grid=document.createElement('div');ledger.append(grid);
  for(const title of ['Tasarım','Proses']){
   const item=document.createElement('div'),name=document.createElement('span'),out=document.createElement('b');
   name.textContent=title;
   const row=pair.find(x=>x.stage==='Eşzamanlı panel · '+title);
   const statuses={completed:'Yanıt alındı',failed:'Hata',pending:'Çalışıyor',interrupted:'Kesildi',cancelled:'İptal'};
   const state=row?.status;
   out.textContent=!state?'Bekliyor':statuses[state]||(/^http_\d{3}$/.test(state)?state.replace('http_','HTTP '):'Belirsiz');
   item.dataset.state=state==='completed'?'done':!state||state==='pending'?'active':'stopped';
   item.append(name,out);grid.append(item);
  }
  parent.append(ledger);
 }
 function activity(parent,info){
  const calls=info?.calls||[];
  if(!calls.length)return;
  const details=document.createElement('details');details.className='expertMore';
  const label=document.createElement('summary');
  const sum=k=>{
   const known=calls.map(x=>x[k]).filter(n=>Number.isSafeInteger(n)&&n>=0);
   const total=known.reduce((a,b)=>a+b,0);
   if(!known.length||!Number.isSafeInteger(total))return 'bilinmiyor';
   return total.toLocaleString('tr-TR')+(known.length===calls.length?'':' ('+known.length+'/'+calls.length+' çağrı)');
  };
  label.textContent='OpenAI · '+calls.length+' çağrı · Girdi '+sum('input')+' / çıktı '+sum('output')+' token';
  details.append(label);panelState(details,calls);
  for(const row of calls){
   const line=document.createElement('p');
   const status=({pending:'sürüyor',completed:'yanıt alındı',failed:'başarısız',interrupted:'kesildi · sonucu belirsiz',cancelled:'iptal edildi'})[row.status]||row.status;
   line.textContent=[row.stage,row.model||'Model bilinmiyor',status,'Girdi '+(row.input??'—')+' / çıktı '+(row.output??'—'),row.web?'Web '+row.web:'',row.ms!=null?Math.ceil(row.ms/1000)+' sn':''].filter(Boolean).join(' · ');
   details.append(line);
  }
  const note=document.createElement('p');note.textContent='Çağrıların doğrulanmış ücreti bilinmiyor. Eksik sayaçlar sıfır sayılmaz. Model yanıtı ölçüm veya üretim izni sağlamaz.';details.append(note);
  parent.append(details);
 }
 function owns(job,secret){
  const h=handles.get(job);
  if(!h||!valid(job)||secret!==token())return false;
  try{
   const entry=envelope(localStorage.getItem(h.slot));
   return entry?.mark===h.mark&&entry.seq===h.seq;
  }catch{return false}
 }
 function progress(parent){
  const progress=document.createElement('div');progress.setAttribute('role','status');parent.append(progress);
  const holder=document.createElement('div');holder.className='rdProgressCounts';holder.hidden=true;holder.setAttribute('role','status');parent.append(holder);
  return d=>{
   progress.replaceChildren();panelState(progress,d.activity?.calls);
   const x=d.coverage;
   if(!x||![x.sources,x.reviews,x.candidates].every(v=>Number.isSafeInteger(v)&&v>=0))return;
   holder.hidden=false;holder.replaceChildren();
   for(const [name,value] of [['Kaynak özeti',x.sources],['Uzman notu',x.reviews],['Ön aday',x.candidates]]){
    const item=document.createElement('span'),n=document.createElement('b');n.textContent=value;
    item.append(n,document.createTextNode(name));holder.append(item);
   }
  };
 }
 function continueCard(parent,job,owner,plan,validContext,onStart){
  const title={idea:'Fikir geliştirme',consult:'Teknik danışma',design:'Ürün tasarımı'}[plan?.mode];
  if(!title||!Number.isSafeInteger(plan.until)||!/^[a-f0-9]{32}$/.test(plan.ticket)||
     ![plan.panels,plan.steps,plan.maxCalls,plan.sources].every(v=>Number.isSafeInteger(v)&&v>=0)||
     plan.panels>4||plan.steps>9||plan.maxCalls>13||plan.maxCalls<1||typeof plan.stage!=='string')return;
  const box=document.createElement('section');box.className='rdContinue';parent.append(box);
  const add=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;box.append(el);return el};
  const scope=title+' · '+plan.panels+'/4 panel yanıtı korundu';
  const cost=personal?'Kişisel ChatGPT planı · En fazla '+plan.maxCalls+' ek çağrı. Plan kotası ve kredi tüketimi bilinmiyor.':'OpenAI API · En fazla '+plan.maxCalls+' ek çağrı. Ücret bilinmiyor.';
  const remaining=plan.windowsRemaining;
  const bounded=remaining!==undefined;
  const fits=!bounded||Number.isSafeInteger(remaining)&&remaining>=plan.maxCalls;
  const unit={ph:'pH',temp:'°C',seconds:'sn',batchKg:'kg parti',rawKg:'kg girdi',minutes:'dk',dosePct:'% doz'};
  const targets=Object.entries(plan.targets||{}).filter(([k,v])=>unit[k]&&Number.isFinite(v))
   .map(([k,v])=>v.toLocaleString('tr-TR',{maximumSignificantDigits:8})+' '+unit[k]).join(' · ');
  const brief=Array.isArray(plan.terms)?plan.terms.join(', '):'';
  add('h3',scope);
  const kept=plan.retainedPanel==='process'?'Proses kaydı korunur. Tasarım panelinden devam edilir.':
   plan.retainedPanel==='design'?'Tasarım kaydı korunur. Proses panelinden devam edilir.':'';
  if(kept)add('p',kept);
  if(targets)add('p',targets);
  add('p','Araştırma tekrarlanmaz. '+plan.sources+' kaynak kaydı saklandı.'+(plan.steps?' Tasarım ve inceleme sürecinde '+plan.steps+' adım korundu.':'')+' Uzman yanıtlarında eksikler olabilir.');
  const details=add('details','');
  const heading=document.createElement('summary');heading.textContent='Son aşama ve kullanım';details.append(heading);
  const stage=document.createElement('p');stage.textContent=[plan.stage,brief].filter(Boolean).join(' · ');details.append(stage);
  add('p',cost+' Kesilen çağrının maliyeti de olabilir. Onay olmadan yeni istek gönderilmez.');
  if(bounded){
   const budget=add('p','Windows oturumu · '+remaining+' çağrı kaldı. '+(fits?'Devam etmeden önce sınır yeniden denetlenir.':'Bu işlem için en fazla '+plan.maxCalls+' çağrı gerekir. Yeni çağrı başlatılamaz. Ara notlarla yerel pilota geçebilirsiniz.'));
   budget.className='rdResumeBudget';budget.setAttribute('role','status');
  }
  const status=add('p','Devam için son saat · '+new Date(plan.until-60000).toLocaleTimeString('tr-TR'));status.setAttribute('role','status');
  const button=add('button','Eksik aşamadan devam et');button.type='button';button.className='btn';
  if(!fits)button.disabled=true;
  const revoke=add('button','Devam iznini kaldır');revoke.type='button';revoke.className='btn rdRevoke';
  const check=()=>box.isConnected&&owns(job,owner)&&validContext()&&Date.now()+60000<plan.until;
  revoke.onclick=async()=>{
   if(!check()||!confirm('Bu işin kalan model adımları için devam izni iptal edilsin mi? Açık ekrandaki notlar yerel pilot için kullanılabilir. Başlamış işlemlerin ücreti değişmez.'))return;
   if(!check())return;
   revoke.disabled=button.disabled=true;
   try{
    const r=await fetch('/api/expert',{method:'DELETE',headers:{Authorization:'Bearer '+owner,'X-Expert-Job':job.id},
     cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000)});
    if(!check())return;
    if(r.status!==410)throw Error();
    status.textContent='Devam izni kaldırıldı. Yeni model çağrısı yapılamaz.';
    button.remove();revoke.remove();
   }catch{status.textContent='İptal doğrulanamadı. Önce aynı raporu kontrol edin.'}
  };
  button.onclick=()=>{
   if(!fits)return;
   if(!check()){button.disabled=true;status.textContent='Oturum, talep veya kayıt değişti ya da süre doldu. Çağrı yapılmadı.';return}
   const message=[scope,brief,targets,kept||plan.stage,cost,...(bounded?['Windows oturumu · '+remaining+' çağrı kaldı.']:[]),'Kesilen çağrı sağlayıcıya ulaşmış olabilir. İstek bir kez daha ücret doğurabilir.',
    'Önceki teknik kapsam, kaynaklar ve taslaklar korunur. Yalnız eksik adımlar için bir defalık devam onayı veriyor musunuz?'];
   if(!confirm(message.join('\n\n'))){status.textContent='Devam onaylanmadı. Yeni çağrı yok.';return}
   if(!check()){status.textContent='Kayıt değişti. Çağrı yapılmadı.';return}
   button.disabled=true;onStart(plan.ticket);
  };
 }
 function cancellation(node,headers,message){
  const cancel=document.createElement('button');
  cancel.type='button';cancel.className='btn';cancel.textContent='Görevi iptal et';
  cancel.onclick=async()=>{
   cancel.disabled=true;
   try{
    if('Bearer '+token()!==headers.Authorization)throw Error();
    const r=await fetch('/api/expert',{method:'DELETE',headers,cache:'no-store',signal:AbortSignal.timeout(12000)});
    if(r.status===410)message.textContent='İptal edildi. Başlamış çağrıların maliyeti olabilir.';
    else if(r.ok)message.textContent='İşlem zaten bitmiş. Sonuç alınıyor.';
    else throw Error();
   }catch{message.textContent='İptal doğrulanamadı. İşlem devam ediyor olabilir.';cancel.disabled=false}
  };
  node.append(cancel);
 }
 window.StudioJobs={endDesktop(){desktop='';personal=false},owns,blocked,reviewStatus,canRetain,reviewNotes,attachDesktop,save,restore,forget,capture,summary,activity,cancellation,progress,continueCard,valid,token};
})();
