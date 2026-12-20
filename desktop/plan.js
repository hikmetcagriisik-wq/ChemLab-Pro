'use strict';
const crypto=require('node:crypto');
const {createRemoteJWKSet,jwtVerify}=require('jose');
const issuer='https://auth.openai.com',resource='https://api.openai.com/v1';
const keys=createRemoteJWKSet(new URL(issuer+'/.well-known/jwks.json'));
const random=()=>crypto.randomBytes(32).toString('base64url');
const scopes='openid profile email offline_access resource.invoke chatgpt.tokens.use.direct';
async function verify(token,id,nonce){
  const {payload:p}=await jwtVerify(token,keys,{issuer,audience:id,algorithms:['RS256'],requiredClaims:['exp','iat','sub']});
  if(nonce&&p.nonce!==nonce)throw Error('nonce');
  return p.sub;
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
      const raw=line.slice(5).trim();if(raw==='[DONE]')continue;
      const e=JSON.parse(raw);
      if(done||['error','response.failed','response.incomplete','response.refusal.delta'].includes(e.type))throw Error('stream');
      if(e.type==='response.output_text.delta')answer+=e.delta;
      if(e.type==='response.completed'){
        if(e.response?.status!=='completed')throw Error('incomplete');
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
    const r=await request(url,{redirect:'error',signal:AbortSignal.timeout(20000),...options});
    if(!r.ok){
      if([401,403].includes(r.status))reset();
      throw Object.assign(Error('plan'),{status:r.status});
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
    if(!data.access_token||!(Number(data.expires_in)>0))throw Error('token');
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
      }catch{if(s===session)reset();throw Error('expired')}
      finally{if(s===session)refreshing=null}
    })();
    return refreshing;
  }
  async function models(){
    const s=await access(),r=await call(resource+'/models',{headers:{Authorization:'Bearer '+s.access}});
    const data=await r.json();
    if(s!==session)throw Error('session');
    s.names={};s.models=data.models.filter(m=>m.visibility==='list'&&/^[\w.:-]{1,100}$/.test(m.slug)).map(m=>{s.names[m.slug]=String(m.display_name||m.slug).slice(0,120);return m.slug});
    return s.models;
  }
  return {
    info:()=>({enabled,signed:!!session,granted:!!session?.granted,models:session?.models||[],names:session?.names||{},epoch}),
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
      if(!s?.refresh)return;
      const meta=await (await call(issuer+'/.well-known/openid-configuration')).json();
      if(!meta.revocation_endpoint||new URL(meta.revocation_endpoint).origin!==issuer)throw Error('revoke');
      await call(meta.revocation_endpoint,{method:'POST',body:new URLSearchParams({client_id:s.id,token:s.refresh,token_type_hint:'refresh_token'})});
    },
    async review(input,model,signal,validatedEpoch){
      const s=await access();
      if(validatedEpoch!==epoch||!s.models?.includes(model)||s!==session)throw Error('model');
      const r=await call(resource+'/responses',{method:'POST',signal,headers:{Authorization:'Bearer '+s.access,'Content-Type':'application/json'},
        body:JSON.stringify({model,input,store:false,stream:true})});
      const result=await stream(r);
      if(s!==session)throw Error('revoked');
      return result;
    }
  };
}
module.exports={createPlan,stream};
