'use strict';
// Only a local interactive Windows process can start this session. No bearer
// credentials or arbitrary prompts are accepted by the browser bridge.
const {controls,validPlanModel}=require('./api-session');
const need=ok=>{if(!ok)throw Error('plan')};
function connect({plan,model,limit,personalUse,creditsOff}){
 const account=plan.info();
 need(personalUse===true&&creditsOff===true&&Number.isSafeInteger(limit)&&limit>=1&&limit<=10000);
 need(account.enabled&&account.signed&&account.granted&&validPlanModel(model)&&account.models.includes(model));
 let stopped=false,revoking,checking,reason;
 let catalog={state:'visible',at:Date.now()};
 const controller=new AbortController();
 const active=()=>{
  const x=plan.info();
  return !stopped&&x.granted&&x.signed&&account.epoch===x.epoch&&x.models.includes(model);
 };
 const gates=controls({personal:true,model,limit,active});
 const stop=status=>{stopped=true;reason??=status;controller.abort()};
 const disconnect=()=>{
  stop();
  const signed=plan.info().signed;
  if(!revoking)revoking=plan.disconnect().then(()=>{if(!signed)throw Error('revoke')});
  return revoking;
 };
 const fail=status=>Object.assign(Error('Kişisel plan yanıtı doğrulanamadı.'),{status});
 // A manual listing and concurrent panel starts may share a listing already
 // in flight. A previous success is never authorization for a new response.
 async function inspect(){
  if(!active())return {state:'closed',at:Date.now()};
  if(!checking)checking=(async()=>{
   try{
    const visible=await plan.validate(model);
    if(stopped)return {state:'closed',at:Date.now()};
    if(!visible||!active()){
     stop(403);
     return catalog={state:visible?'closed':'removed',at:Date.now()};
    }
    return catalog={state:'visible',at:Date.now()};
   }catch(e){
    const code=[401,403,404,429].includes(e?.status)?e.status:!active()?403:502;
    if(code!==502)stop(code);
    return catalog={state:code===429?'limited':code===502?'unreachable':code===404?'removed':'denied',at:Date.now(),http:code};
   }
  })().finally(()=>{checking=null});
  return checking;
 }
 async function invoke(system,prompt,signal,onSend){
  if(!active())throw fail(403);
  const combined=AbortSignal.any([controller.signal,AbortSignal.timeout(260000),...signal?[signal]:[]]);
  combined.throwIfAborted();
  try{
   // Concurrent panels can share an in-flight catalogue check. Never share
   // model responses or keep a stale catalogue after a permission change.
   const current=await inspect();
   if(current.state!=='visible'||!active())throw fail(current.http||403);
   combined.throwIfAborted();
   need(typeof system==='string'&&system.trim()&&typeof prompt==='string'&&prompt.trim());
   const input=[{role:'developer',content:[{type:'input_text',text:system}]},
    {role:'user',content:[{type:'input_text',text:prompt}]}];
   const result=await plan.review(input,model,combined,account.epoch,()=>{
    combined.throwIfAborted();gates.consume();onSend();
   });
   combined.throwIfAborted();
   if(!active())throw fail(403);
   const tokens=x=>Number.isSafeInteger(x)&&x>=0?x:null;
   return {answer:result.answer,model,usage:{input:tokens(result.usage?.input_tokens),output:tokens(result.usage?.output_tokens),web:0}};
  }catch(e){
   if([401,403,404,429].includes(e.status)||!active()){
    const code=e.status||403;
    stop(code);throw fail(code);
   }
   if(combined.aborted)combined.throwIfAborted();
   throw fail(502);
  }
 }
 return {...gates,inspect,catalog:()=>({...catalog}),view:()=>({...gates.view(),reason,ended:!!revoking}),personal:true,active,invoke,disconnect,key:()=>'',close(){stop();plan.end()}};
}
module.exports={connect};
