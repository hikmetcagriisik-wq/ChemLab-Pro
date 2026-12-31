'use strict';
const crypto=require('node:crypto');
let keys;
const issuer='https://auth.openai.com',resource='https://api.openai.com/v1';

const random=()=>crypto.randomBytes(32).toString('base64url');
const scopes='openid profile email offline_access resource.invoke chatgpt.tokens.use.direct';
async function verify(token,id,nonce){
  const {createRemoteJWKSet,jwtVerify}=await import('jose');
  keys??=createRemoteJWKSet(new URL(issuer+'/.well-known/jwks.json'));
  const {payload:p}=await jwtVerify(token,keys,{issuer,audience:id,algorithms:['RS256'],requiredClaims:['exp','iat','sub']});
  if(nonce&&p.nonce!==nonce)throw Error('nonce');
  return p.sub;
}
// Keep only documented classifications. Provider messages and partial output
// must never cross the desktop boundary, including an HTTP 200 failed stream.
const planErrors=new Map([
 ['subscription_sharing_usage_limit_exceeded',[429,'limit']],
 ['subscription_sharing_usage_unavailable',[503,'usage']],
 ['subscription_sharing_user_unavailable',[503,'temporary']],
 ['subscription_sharing_user_not_eligible',[403,'eligibility']],
 ['subscription_sharing_unsupported_capability',[400,'capability']],
 ['subscription_sharing_route_not_supported',[403,'route']],
 ['subscription_sharing_invalid_user',[401,'session']],
 ['chatpass_v2_scope_not_authorized',[403,'permission']],
 ['chatpass_v2_invalid_authorization_context',[403,'permission']]
]);
function failure(code,http=502){
 const [status,planIssue]=planErrors.get(code)||[http,({401:'session',403:'permission',404:'model',429:'limit',503:'temporary'})[http]||'interrupted'];
 return Object.assign(Error('plan'),{status,planIssue});
}
async function stream(response){
  const reader=response.body.pipeThrough(new TextDecoderStream());
  let buf='',answer='',size=0,done=false,usage;
  for await(const chunk of reader){
    size+=chunk.length;if(size>2000000)throw Error('limit');
    buf+=chunk;
    const lines=buf.split(/\r?\n/);buf=lines.pop();
    for(const line of lines){
      if(!line.startsWith('data:'))continue;
      const raw=line.slice(5).trim();if(raw==='[DONE]'){if(!done)throw Error('incomplete');continue}
      const e=JSON.parse(raw);
      if(done)throw Error('stream');
      if(e.type==='error'||e.type==='response.failed'||e.response?.error)
       throw failure(e.response?.error?.code??e.error?.code??e.code);
      if(['response.incomplete','response.refusal.delta','response.refusal.done'].includes(e.type))throw Error('stream');
      if(e.type==='response.output_text.delta'){
        if(typeof e.delta!=='string')throw Error('stream');
        answer+=e.delta;
      }
      if(e.type==='response.completed'){
        if(e.response?.status!=='completed')throw Error('incomplete');
        if(e.response.output!=null){
          const parts=e.response.output.flatMap(item=>item.type==='message'?item.content:[]);
          if(parts.some(p=>p.type==='refusal'))throw Error('refusal');
          const text=parts.filter(p=>p.type==='output_text').map(p=>p.text).join('');
          if(text!==answer)throw Error('stream');
        }
        done=true;usage=e.response.usage;
      }
    }
  }
  if(buf.trim()||!done||!answer.trim())throw Error('incomplete');
  return {answer,usage};
}
function createPlan({hostId,redirect,enabled=false,request=fetch,verifyToken=verify,clock=Date.now,registration,saveRegistration=()=>{}}){
  let pending,session,epoch=0,refreshing,registered=registration;
  const reset=()=>{epoch++;pending=null;session=null;refreshing=null};
  async function call(url,options={}){
    const generation=epoch;
    const r=await request(url,{redirect:'error',signal:AbortSignal.timeout(20000),...options});
    if(!r.ok){
      let code;
      try{
        const details=await r.json();
        code=typeof details.error==='string'?details.error:details.error?.code;
      }catch{}
      const problem=failure(code,r.status);
      // An inconsistent body must not downgrade an HTTP denial to a transient error.
      if([401,403,429].includes(r.status)&&problem.status!==r.status)Object.assign(problem,failure(null,r.status));
      if(generation===epoch&&[401,403].includes(problem.status))reset();
      throw problem;
    }
    return r;
  }
  async function token(fields,id){
    return (await call(issuer+'/api/accounts/oauth/token',{method:'POST',body:new URLSearchParams({...fields,client_id:id,resource})})).json();
  }
  function grant(data){
    return ['resource.invoke','chatgpt.tokens.use.direct'].every(k=>String(data.scope||'').split(' ').includes(k));
  }
  function credentials(data){
    if(typeof data.access_token!=='string'||!data.access_token||!Number.isFinite(Number(data.expires_in))||!(Number(data.expires_in)>0))throw Error('token');
    return {access:data.access_token,refresh:data.refresh_token,until:clock()+Number(data.expires_in)*1000};
  }
  async function access(){
    const s=session;
    if(!enabled||!s?.granted)throw Error('permission');
    if(s.until>clock()+30000)return s;
    if(!refreshing)refreshing=(async()=>{
      try{
        if(!s.refresh)throw Error('expired');
        const data=await token({grant_type:'refresh_token',refresh_token:s.refresh},s.id);
        if(data.id_token&&await verifyToken(data.id_token,s.id)!==s.sub)throw Error('identity');
        if(s!==session||data.scope!=null&&!grant(data))throw Error('revoked');
        Object.assign(s,credentials(data),{refresh:data.refresh_token||s.refresh});
        return s;
      }catch(e){
        // A failed network exchange does not confirm revocation. Never replay it
        // here. A new explicit catalogue check is needed after an outage.
        if(s===session&&(e.status>=500||e.status===429||['TypeError','TimeoutError','AbortError'].includes(e.name))){
          throw e.status?e:failure(null,503);
        }
        if(s===session)reset();
        throw failure(null,401);
      }
      finally{if(s===session)refreshing=null}
    })();
    return refreshing;
  }
  async function models(){
    const s=await access(),r=await call(resource+'/models',{headers:{Authorization:'Bearer '+s.access}});
    const data=await r.json();
    if(s!==session)throw Error('session');
    s.models=[];s.names=Object.create(null);
    if(!Array.isArray(data.models))throw Error('catalog');
    for(const m of data.models){
      if(m?.visibility!=='list'||typeof m.slug!=='string'||!/^[a-z0-9][\w.:-]{0,99}$/i.test(m.slug)||/sk-/i.test(m.slug)||Object.hasOwn(s.names,m.slug))continue;
      s.names[m.slug]=String(m.display_name||m.slug).replace(/[\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/g,'').slice(0,120);
      s.models.push(m.slug);
    }
    return s.models;
  }
  return {
    info:()=>({enabled,signed:!!session,granted:!!session?.granted,models:session?.models||[],names:session?.names||{},epoch}),
    end:reset,
    async validate(model){return (await models()).includes(model)},
    start(){
      if(!enabled)throw Error('disabled');
      reset();
      const state=random(),nonce=random(),verifier=random();
      pending={state,nonce,verifier,until:clock()+300000};
      return issuer+'/api/accounts/authorize?'+new URLSearchParams({
        client_id:registered?.id||'dynamic_agent_client',...registered?{}:{agent_name_hint:'ChemLab Pro'},
        ext_agent_host_id:hostId,response_type:'code',redirect_uri:redirect,scope:scopes,resource,state,nonce,
        code_challenge_method:'S256',code_challenge:crypto.createHash('sha256').update(verifier).digest('base64url')});
    },
    async callback(q){
      const p=pending;
      if(!p||p.state!==q.state||clock()>=p.until)throw Error('state');
      pending=null;
      const id=q.client_id||registered?.id,current=epoch;
      if(q.error||!q.code||!/^oaiapp_[a-zA-Z0-9_-]+$/.test(id)||registered&&registered.id!==id)throw Error('callback');
      const data=await token({grant_type:'authorization_code',code:q.code,code_verifier:p.verifier,redirect_uri:redirect},id);
      const sub=await verifyToken(data.id_token,id,p.nonce);
      if(current!==epoch||registered&&registered.sub!==sub)throw Error('identity');
      registered={id,sub};saveRegistration(registered);
      session={id,sub,...credentials(data),granted:grant(data)};
      if(session.granted)await models();
    },
    async disconnect(){
      const s=session;reset();registered=null;saveRegistration(null);
      if(!s)return;
      if(!s.refresh)throw Error('revoke');
      const meta=await (await call(issuer+'/.well-known/openid-configuration')).json();
      if(!meta.revocation_endpoint||new URL(meta.revocation_endpoint).origin!==issuer)throw Error('revoke');
      await call(meta.revocation_endpoint,{method:'POST',body:new URLSearchParams({client_id:s.id,token:s.refresh,token_type_hint:'refresh_token'})});
    },
    async review(input,model,signal,validatedEpoch,beforeSend){
      const s=await access();
      if(validatedEpoch!==epoch||!s.models?.includes(model)||s!==session)throw Error('model');
      signal?.throwIfAborted();
      beforeSend?.();
      const r=await call(resource+'/responses',{method:'POST',signal,headers:{Authorization:'Bearer '+s.access,'Content-Type':'application/json'},
        body:JSON.stringify({model,input,store:false,stream:true})});
      const result=await stream(r);
      if(s!==session)throw Error('revoked');
      return result;
    }
  };
}
module.exports={createPlan,stream};
