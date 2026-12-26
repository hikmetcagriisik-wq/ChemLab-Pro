'use strict';
(() => {
 const ttl=50*60*1000, slot='chemlab.work.v1', session='expertPending';
 const token=()=>sessionStorage.getItem('chemlab_access_token')||document.getElementById('apiAccessToken')?.value?.trim();
 const valid=j=>/^[a-f0-9]{32}$/.test(j?.id)&&Number.isSafeInteger(j?.started)&&Date.now()-j.started>=0&&Date.now()-j.started<ttl;
 const encode=new TextEncoder();
 const key=async(secret,salt)=>{
  const raw=await crypto.subtle.importKey('raw',encode.encode(secret),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},raw,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
 };
 // Only the recovery ticket is sealed. The access credential, prompt and report never go into this entry.
 async function save(job,secret){
  if(!valid(job)||!secret)return;
  const iv=crypto.getRandomValues(new Uint8Array(12)),salt=crypto.getRandomValues(new Uint8Array(16));
  const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv},await key(secret,salt),encode.encode(JSON.stringify(job)));
  if(token()!==secret)throw Error('session');
  localStorage.setItem(slot,JSON.stringify({v:1,started:job.started,salt:[...salt],iv:[...iv],data:[...new Uint8Array(encrypted)]}));
 }
 async function restore(){
  try{
   const secret=token(),raw=localStorage.getItem(slot);
   if(!secret||!raw||raw.length>16000)return;
   const entry=JSON.parse(raw);
   if(entry.v!==1||Date.now()-entry.started>=ttl)return;
   const clear=await crypto.subtle.decrypt({name:'AES-GCM',iv:Uint8Array.from(entry.iv)},await key(secret,Uint8Array.from(entry.salt)),Uint8Array.from(entry.data));
   const j=JSON.parse(new TextDecoder().decode(clear));
   if(valid(j)&&token()===secret)return j;
  }catch{}
 }
 function forget(job){
  try{
   if(JSON.parse(sessionStorage.getItem(session))?.id===job.id)sessionStorage.removeItem(session);
   if(JSON.parse(localStorage.getItem(slot))?.started===job.started)localStorage.removeItem(slot);
  }catch{}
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
 window.StudioJobs={save,restore,forget,activity,cancellation,valid,token};
})();
