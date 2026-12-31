'use strict';
const {limitReason}=require('./expert-task');
const recognized=new Set(['insufficient_quota','credit_balance_exhausted','organization_spend_limit_exceeded',
 'project_spend_limit_exceeded','api_key_spend_limit_exceeded','organization_usage_limit_exceeded',
 'billing_hard_limit_reached','rate_limit_exceeded','slow_down','model_not_found','invalid_api_key']);
function reason(status,payload){
 const code=payload?.error?.code;
 if(status===429&&limitReason(payload)==='TOKEN_LIMIT')return 'token_limit_exceeded';
 if(recognized.has(code))return code;
 if(status===429)return limitReason(payload)==='RATE_LIMIT'?'rate_limit_exceeded':'limit_unknown';
 return ({401:'unauthorized',403:'forbidden',404:'not_found',400:'bad_request'})[status]||'unavailable';
}
function createStatus({fetchImpl=globalThis.fetch,now=Date.now}={}){
 let catalog=null,last=null,pending,owner,selected;
 const record=(state,http=null,code=null)=>{last={state,http,code,at:now()}};
 async function inspect({key,model,ready,pausedUntil=0}){
  if(!ready||!key||!model||model===key||!(/^[a-z0-9][a-z0-9_.:-]{0,127}$/i.test(model)))return {state:'disabled'};
  if(key!==owner||model!==selected){owner=key;selected=model;catalog=null;pending=null}
  if(pausedUntil>now())return {state:'paused',until:pausedUntil};
  if(catalog&&catalog.model===model&&now()-catalog.at<300000)return catalog;
  if(pending)return pending;
  pending=(async()=>{
   let result;
   try{
    const r=await fetchImpl('https://api.openai.com/v1/models/'+encodeURIComponent(model),{
     method:'GET',headers:{Authorization:'Bearer '+key},redirect:'error',signal:AbortSignal.timeout(12000)});
    const payload=await r.json().catch(()=>null);
    const ok=r.ok&&payload?.id===model&&payload?.object==='model';
    result={state:ok?'visible':'unverified',http:r.status,code:ok?null:reason(r.status,payload)};
   }catch{result={state:'unreachable'}}
   if(owner!==key||model!==selected)return {state:'disabled'};
   return catalog={...result,model,at:now()};
  })();
  const current=pending;
  try{return await current}finally{if(current===pending)pending=null}
 }
 const snapshot=()=>({catalog,last});
 return {inspect,record,snapshot};
}
// Exactly one fixed calculation after approval. No account data or provider text is logged.
async function verify({inspect,request,admit}){
 const catalog=await inspect();
 const result={catalog:catalog.state,http:catalog.http??null,code:catalog.code??null,attempts:0,verified:false};
 if(catalog.state!=='visible'||!admit())return result;
 try{
  result.attempts=1;result.http=null;
  const r=await request('Return only JSON {"kg":number}. Calculate the theoretical powder mass in kg from dry mass and final moisture. Do not give other fields.',
   '{"dryKg":10,"moisturePercent":5}',{probe:true,draft:true,signal:AbortSignal.timeout(45000)});
  result.http=200;
  const count=v=>Number.isSafeInteger(v)&&v>=0?v:null;
  result.input=count(r.usage?.input);result.output=count(r.usage?.output);
  const x=JSON.parse(r.answer);
  result.verified=Object.keys(x||{}).length===1&&Number.isFinite(x?.kg)&&Math.abs(x.kg-10/.95)<0.001;
  result.code=result.verified?'checked':'unexpected_output';
 }catch(e){
  result.http=Number.isInteger(e?.status)?e.status:result.http;
  result.code=recognized.has(e?.category)?e.category:e instanceof SyntaxError?'invalid_json':reason(result.http);
 }
 return result;
}
module.exports={createStatus,verify,reason};
