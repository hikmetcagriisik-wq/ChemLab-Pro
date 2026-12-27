'use strict';
(() => {
 const ttl=50*60*1000,legacy='chemlab.work.v1',prefix='chemlab.work.v2.',saltKey='chemlab.work.salt';
 const token=()=>sessionStorage.getItem('chemlab_access_token')||document.getElementById('apiAccessToken')?.value?.trim();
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
  const material=await derive(secret,unpack(salt),512);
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
  const snapshot={stage:result.stage||job.snapshot?.stage||'Başlangıç',activity:result.activity||job.snapshot?.activity,
   checkpoint:result.checkpoint||job.snapshot?.checkpoint,storage:result.storage||'memory'};
  if(JSON.stringify(snapshot)===JSON.stringify(job.snapshot))return true;
  try{return await lock(async()=>{
   const v=await vault(secret);
   if(h.slot!==v.slot)return false;
   const entry=envelope(localStorage.getItem(h.slot));
   if(!entry||entry.mark!==h.mark||entry.seq!==h.seq)return false;
   job.snapshot=snapshot;
   await write(job,v,h.mark,h.seq+1);
   return true;
  })}catch{return false}
 }
 function forget(job){
  const h=handles.get(job);
  if(!h)return;
  try{
   if(envelope(localStorage.getItem(h.slot))?.mark===h.mark)localStorage.removeItem(h.slot);
   handles.delete(job);
  }catch{}
 }
 function summary(node,job){
  const s=job?.snapshot;if(!s)return;
  const box=document.createElement('section');box.className='expertStage rdAdvice';
  const add=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;box.append(el);return el};
  add('h3','Son korunan aşama');
  add('p',s.stage+' · '+new Date(job.started).toLocaleString('tr-TR'));
  add('p','Ara notlar doğrulanmış reçete veya laboratuvar ölçümü değildir. Bekleyen çağrının sonucu ve ücreti bilinmiyor.');
  const work=s.checkpoint;
  if(work){
   for(const item of work.sources||[]){
    if(!/^https:\/\//i.test(item.url))continue;
    const a=add('a',item.title||'Kaynak');a.href=item.url;a.target='_blank';a.rel='noopener noreferrer';
    add('p',item.excerpt);
   }
   for(const x of work.reviews||[])add('p',[x.label,x.finding,x.trial].filter(Boolean).join(' · '));
   for(const title of work.ideas||[])add('p','Denetimi tamamlanmamış aday · '+title);
  }
  activity(box,s.activity);node.append(box);
 }
 function activity(parent,info){
  const calls=info?.calls||[];
  if(!calls.length)return;
  const details=document.createElement('details');details.className='expertMore';
  const label=document.createElement('summary');
  const sum=k=>calls.every(x=>Number.isSafeInteger(x[k]))?calls.reduce((a,x)=>a+x[k],0).toLocaleString('tr-TR'):'eksik';
  label.textContent='OpenAI · '+calls.length+' çağrı · Girdi '+sum('input')+' / çıktı '+sum('output')+' token';
  details.append(label);
  for(const row of calls){
   const line=document.createElement('p');
   const status=({pending:'sürüyor',completed:'yanıt alındı',failed:'başarısız',cancelled:'iptal edildi'})[row.status]||row.status;
   line.textContent=[row.stage,row.model||'Model bilinmiyor',status,'Girdi '+(row.input??'—')+' / çıktı '+(row.output??'—'),row.web?'Web '+row.web:'',row.ms!=null?Math.ceil(row.ms/1000)+' sn':''].filter(Boolean).join(' · ');
   details.append(line);
  }
  const note=document.createElement('p');note.textContent='Çağrıların doğrulanmış ücreti bilinmiyor. Eksik sayaçlar sıfır sayılmaz. Model yanıtı ölçüm veya üretim izni sağlamaz.';details.append(note);
  parent.append(details);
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
 window.StudioJobs={save,restore,forget,capture,summary,activity,cancellation,valid,token};
})();
