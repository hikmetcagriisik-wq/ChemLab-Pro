'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {limitReason}=require('./expert-task');
const {reason}=require('./openai-status');
const labels={
 api_key_spend_limit_exceeded:'OpenAI anahtarının aylık harcama sınırı doldu. Anahtar ayarlarını veya aylık yenilenmeyi kontrol edin.',
 project_spend_limit_exceeded:'OpenAI proje harcama sınırı doldu. Proje ayarlarını kontrol edin.',
 organization_spend_limit_exceeded:'OpenAI kuruluş harcama sınırı doldu. Kuruluş yöneticisine danışın.',
 organization_usage_limit_exceeded:'Kuruluşun kullanım sınırını kontrol edin.',
 insufficient_quota:'API kotası yetersiz. Faturalandırma ve kullanım sınırlarını kontrol edin.',
 credit_balance_exhausted:'İstek için kullanılan API bakiyesi tükendi. Faturalandırma hesabını kontrol edin.',
 billing_hard_limit_reached:'API faturalandırma sınırı doldu.',
 invalid_api_key:'OpenAI anahtarı geçersiz. Sunucu ayarlarını kontrol edin.',
 unauthorized:'OpenAI kimliği reddedildi. Sunucudaki anahtarı kontrol edin.',
 forbidden:'OpenAI yetkisi reddedildi. Proje ve model izinlerini kontrol edin.',
 model_not_found:'Model erişimi yok. Sunucudaki model ve izinleri kontrol edin.',
 not_found:'İstenen OpenAI kaynağı bulunamadı.',
 rate_limit_exceeded:'OpenAI hız sınırı doldu.',slow_down:'OpenAI istekleri yavaşlatılmalı.',
 token_limit_exceeded:'İstek, hesabın dakikalık token sınırını aştı. Bir dakika sonra danışman kartındaki tek çağrılık soruyu kullanın.',
 limit_unknown:'OpenAI kota türünü doğrulamadı.',
 storage:'Yerel erişim kaydı okunamadı. Sunucu ayarlarını kontrol edin.'
};
function delay(headers,at){
 const ms=headers?.get?.('retry-after-ms'),raw=headers?.get?.('retry-after');
 const seconds=Number(raw);
 const values=[Number(ms),Number.isFinite(seconds)?seconds*1000:Date.parse(raw)-at];
 return Math.max(0,...values.filter(x=>Number.isFinite(x)&&x>0&&x<8e15-at).map(Math.ceil));
}
// The only persisted fields are an enumerated reason and timestamps. No key, user or model content.
function createAccess({now=Date.now,directory}={}){
 let hold=null,pending=false,challenge=null,storage='process',file,lastCheck=0;
 if(directory){
  try{
   // Apply exactly the same private directory constraints as the job journal.
   require('./expert-journal').createJournal(directory);
   file=path.join(fs.realpathSync(directory),'cl-openai-pause-v1.json');
   if(fs.existsSync(file)){
    const info=fs.lstatSync(file);
    if(!info.isFile()||info.size>500)throw Error();
    const {code,at,after,manual}=JSON.parse(fs.readFileSync(file,'utf8'));
    if(!Object.hasOwn(labels,code)||![at,after].every(x=>Number.isSafeInteger(x)&&x>=0&&x<8.64e15)||typeof manual!=='boolean')throw Error();
    hold={code,at,after,manual};
   }
   storage='directory';
  }catch{file=null;storage='unavailable';hold={code:'storage',manual:true,at:now(),after:0}}
 }
 function write(next){
  challenge=null;
  if(file)try{
   if(!next)fs.rmSync(file,{force:true});
   else{
    const temp=file+'.'+crypto.randomUUID()+'.tmp';
    fs.writeFileSync(temp,JSON.stringify(next),{flag:'wx',mode:0o600});fs.renameSync(temp,file);
   }
  }catch{storage='unavailable';hold={code:'storage',manual:true,at:now(),after:0};return false}
  hold=next;return true;
 }
 function active(){
  if(hold&&!hold.manual&&now()>=hold.after)write(null);
  return hold;
 }
 function reject(response,detail){
  const {status,headers}=response,at=now();
  const explicit=headers?.get?.('x-should-retry')?.toLowerCase()==='false';
  const denied=[401,403,404].includes(status);
  if(!denied&&status!==429)return;
  const hard=denied||explicit||limitReason(detail)==='CREDIT_LIMIT';
  const code=reason(status,detail);
  const wait=delay(headers,at)||(hard?0:limitReason(detail)==='TOKEN_LIMIT'?60000:900000);
  const old=active();
  if(old?.code==='storage')return;
  // A concurrent transient failure must not clear an earlier spending stop.
  const next={at,code:Object.hasOwn(labels,code)?code:'no_retry',manual:hard,after:at+wait};
  if(old?.manual&&!hard){next.code=old.code;next.manual=true;next.at=old.at}
  next.after=Math.max(next.after,old?.after||0);
  write(next);
 }
 function state(){
  const h=active();
  return {storage,pending,blocked:!!h||pending,manual:!!h?.manual,code:h?.code||null,at:h?.at??null,
   message:pending?'Tek yanıt kontrolü sürüyor.':h?labels[h.code]:null,
   retryAt:h&&!h.manual?h.after:null,checkAfter:Math.max(h?.after||0,lastCheck)};
 }
 function allowed(){return !pending&&state().checkAfter<=now()&&storage!=='unavailable'}
 function issue(scope=null){
  if(!allowed())return null;
  if(!challenge||challenge.until<=now()||scope!==challenge.scope)challenge={ticket:crypto.randomUUID(),until:now()+120000,scope};
  return {ticket:challenge.ticket,until:challenge.until};
 }
 async function once(ticket,run,scope=null){
  if(!allowed()||!challenge||scope!==challenge.scope||challenge.ticket!==ticket||now()>=challenge.until)return null;
  challenge=null;pending=true;lastCheck=now()+60000;
  const initial=hold;
  try{
   const result=await run();
   if(initial===hold&&result.verified&&initial)write(null);
   return {...result,restored:result.verified&&!active()};
  }finally{pending=false}
 }
 return {state,reject,issue,once};
}
module.exports={createAccess,delay};
