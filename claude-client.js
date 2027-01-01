'use strict';
// Claude as chief formulator. Ready as soon as the operator sets a key; CHEMLAB_CLAUDE_ENABLED=false turns it off.
// One request per call, no automatic retry, bounded daily count, no key or content in logs.
const MODEL='claude-opus-5-6';
const strings={type:'array',items:{type:'string'}};
const SCHEMA={type:'object',additionalProperties:false,required:['summary','risks','improvements','tests','objections','changes'],
 properties:{summary:{type:'string'},risks:strings,improvements:strings,tests:strings,objections:strings,
  changes:{type:'array',items:{type:'object',additionalProperties:false,required:['op','id','to','pct','why'],
   properties:{op:{type:'string',enum:['set','add','remove','swap']},id:{type:'string'},to:{type:'string'},pct:{type:'number'},why:{type:'string'}}}}}};
function createClaude({env=process.env,now=Date.now,load=()=>require('@anthropic-ai/sdk')}={}){
 let paused=0,used=[],client,owner;
 const model=()=>/^claude-[a-z0-9-]{3,60}$/.test(env.ANTHROPIC_MODEL||'')?env.ANTHROPIC_MODEL:MODEL;
 const cap=()=>/^[1-9]\d{0,3}$/.test(env.CHEMLAB_CLAUDE_RPD||'')?Number(env.CHEMLAB_CLAUDE_RPD):20;
 const ready=()=>env.CHEMLAB_CLAUDE_ENABLED!=='false'&&!!String(env.ANTHROPIC_API_KEY||'').trim();
 const recent=()=>used=used.filter(x=>x>now()-86400000);
 function refusal(){
  if(!ready())return {status:409,error:'Claude API anahtarı tanımlı değil. Kopyala ve sor seçeneğini kullanın.'};
  if(paused>now())return {status:429,error:'Claude sınırında bekleme sürüyor.',retryAt:paused};
  if(recent().length>=cap())return {status:429,error:'Günlük Claude çağrı sınırı doldu.',retryAt:used[0]+86400000};
  return null;
 }
 async function ask(system,user,{signal,schema=SCHEMA,maxTokens=6000,effort='low',timeout=90000}={}){
  const no=refusal();if(no)throw Object.assign(Error(no.error),{status:no.status,safe:no.error});
  const Anthropic=load(),key=String(env.ANTHROPIC_API_KEY).trim();
  if(owner!==key){client=new Anthropic({apiKey:key,maxRetries:0,timeout:90000});owner=key}
  used.push(now());
  let r;
  try{
   r=await client.beta.messages.create({model:model(),max_tokens:maxTokens,system,
    messages:[{role:'user',content:user}],
    output_config:{effort,format:{type:'json_schema',schema}},
    betas:['server-side-fallback-2026-07-01'],fallbacks:'default'},{signal,timeout});
  }catch(e){
   const fail=(status,safe)=>{throw Object.assign(Error(safe),{status,safe})};
   if(e instanceof Anthropic.APIUserAbortError||e instanceof Anthropic.APIConnectionTimeoutError)fail(504,'Claude yanıt süresi doldu.');
   if(e instanceof Anthropic.RateLimitError){
    const wait=Number(e.headers?.get?.('retry-after'));paused=now()+(wait>0?wait*1000:60000);fail(429,'Claude hız veya token sınırı doldu.');
   }
   if(e instanceof Anthropic.AuthenticationError)fail(401,'Claude anahtarı reddedildi.');
   if(e instanceof Anthropic.PermissionDeniedError||e instanceof Anthropic.NotFoundError)fail(403,'Claude model erişimi reddedildi.');
   if(e instanceof Anthropic.BadRequestError)fail(502,'Claude isteği kabul etmedi. Hesap bakiyesini ve model ayarını kontrol edin.');
   if(e instanceof Anthropic.APIConnectionError)fail(502,'Claude bağlantısı kurulamadı.');
   if(e instanceof Anthropic.APIError)fail(503,'Claude servisi şu anda yanıt veremiyor.');
   throw e;
  }
  const stop=r.stop_reason;
  if(stop!=='end_turn')throw Object.assign(Error('claude stop'),{status:502,safe:({refusal:'Claude bu isteği yanıtlamadı.',max_tokens:'Claude yanıtı uzunluk sınırında kesildi.',schema_enforcement_failed:'Claude yanıtı beklenen biçime uymadı.'})[stop]||'Claude yanıtı tamamlanmadı.'});
  const text=r.content.filter(b=>b.type==='text').at(-1)?.text;
  return {answer:text||'',model:r.model,usage:{input:r.usage?.input_tokens,output:r.usage?.output_tokens}};
 }
 return {ready,refusal,ask,model};
}
module.exports={createClaude,SCHEMA,MODEL};
