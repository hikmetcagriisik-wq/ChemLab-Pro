'use strict';
// Kept in the authenticated job, never in public health information or logs.
function limitReason(data){
 const code=data?.error?.code;
 if(['insufficient_quota','credit_balance_exhausted','organization_spend_limit_exceeded','project_spend_limit_exceeded','api_key_spend_limit_exceeded','organization_usage_limit_exceeded','billing_hard_limit_reached'].includes(code))return 'CREDIT_LIMIT';
 // A request bigger than the token-per-minute allowance is not a connection fault.
 if(data?.error?.type==='tokens'||/request too large|tokens per min/i.test(String(data?.error?.message||'')))return 'TOKEN_LIMIT';
 if(['rate_limit_exceeded','slow_down'].includes(code)||data?.error?.type==='rate_limit_error')return 'RATE_LIMIT';
 return 'LIMIT_UNKNOWN';
}
function createTask(invoke,model,prior,onActivity=()=>{}) {
 const controller=new AbortController();
 const calls=(prior?.calls||[]).map(x=>x.status==='pending'?{...x,status:'interrupted'}:{...x});
 const stages=(prior?.stages||[]).slice();
 let blocked,stage='Başlangıç';
 const progress=name=>{
  if(controller.signal.aborted)return;
  if(name!==stage)stages.push({name,at:Date.now()});
  stage=name;
 };
 const check=()=>{
  controller.signal.throwIfAborted();
  if(blocked)throw blocked;
 };
 async function openai(system,body,options={}) {
  check();
  options.signal?.throwIfAborted();
  const row={stage,model:model||null,status:'pending',input:null,output:null,web:null};
  const start=Date.now();
  calls.push(row);onActivity();
  try {
   const result=await invoke(system,body,{...options,signal:options.signal?
    AbortSignal.any([options.signal,controller.signal]):controller.signal});
   if(result.model)row.model=result.model;
   for(const key of ['input','output','web']){
    const value=result.usage?.[key];
    if(Number.isSafeInteger(value)&&value>=0)row[key]=value;
   }
   // Keep the actual response and usage if a sibling failed while this was in flight.
   // The shared stop still blocks any later calls.
   controller.signal.throwIfAborted();options.signal?.throwIfAborted();
   row.status='completed';
   return result;
  }catch(error){
   row.status=controller.signal.aborted?'cancelled':Number.isInteger(error.status)?'http_'+error.status:'failed';
   if(error.status||error.name==='AbortError'||error.name==='TimeoutError'||error instanceof TypeError){
    if(!blocked||error.status===429||(!(blocked.status>=400&&blocked.status<500)&&error.status))blocked=error;
   }
   throw error;
  }finally{row.ms=Date.now()-start;onActivity()}
 }
 return {openai,check,progress,signal:controller.signal,cancel:()=>controller.abort(),
  summary:()=>({stages:stages.slice(),calls:calls.map(x=>({...x})),cost:null})};
}
module.exports={createTask,limitReason};
