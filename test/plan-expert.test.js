'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const crypto=require('node:crypto'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {authorize,registrationStore}=require('../desktop/plan-launch');
const {createPlan,stream}=require('../desktop/plan');
const {connect}=require('../desktop/plan-session');
const consent={personalUse:true,creditsOff:true};
const rights='openid email offline_access chatgpt.tokens.use.direct resource.invoke';
const model='personal-test';
const response=()=>new Response('data: {"type":"response.output_text.delta","delta":"{}"}\n\ndata: {"type":"response.completed","response":{"status":"completed","usage":{"input_tokens":10,"output_tokens":2}}}\n\n');
function harness(){
 const state={now:0,rights,visible:true,status:200,grants:0,refresh:0,posts:0,revoke:0};
 const request=async(url,o)=>{
  assert.equal(o.redirect,'error');
  if(url.endsWith('/token')){
   state.grants++;
   if(o.body.get('grant_type')==='refresh_token'){
    state.refresh++;
    if(state.refreshFailure)return new Response('',{status:state.refreshFailure});
   }
   else{
    assert.equal(o.body.get('client_id'),'oaiapp_test');
    assert.equal(o.body.get('resource'),'https://api.openai.com/v1');
    assert.equal(crypto.createHash('sha256').update(o.body.get('code_verifier')).digest('base64url'),state.challenge);
   }
   return Response.json({scope:state.rights,id_token:'id-test',access_token:'synthetic-secret',refresh_token:'synthetic-refresh',expires_in:60});
  }
  if(url.endsWith('/models')){
   state.lookups=(state.lookups||0)+1;
   if(state.catalogError)return new Response('',{status:state.catalogError});
   return Response.json({models:[{slug:model,visibility:state.visible?'list':'hidden'},{slug:'other',visibility:'hidden'}]});
  }
  if(url.endsWith('/responses')){
   state.posts++;
   assert.ok(o.headers.Authorization==='Bearer synthetic-secret');
   const body=JSON.parse(o.body);
   assert.deepEqual(Object.keys(body).sort(),['input','model','store','stream']);
   assert.equal(body.store,false);assert.equal(body.stream,true);assert.equal(body.model,model);
   if(state.wait)return await state.wait;
   return state.status===200?response():new Response('',{status:state.status});
  }
  if(url.endsWith('openid-configuration'))return Response.json({revocation_endpoint:'https://auth.openai.com/test-revoke'});
  if(url.endsWith('test-revoke')){state.revoke++;return Response.json({})}
  throw Error('Unexpected endpoint');
 };
 state.create=cfg=>createPlan({...cfg,request,clock:()=>state.now,verifyToken:async(token,id,nonce)=>{
  assert.equal(token,'id-test');assert.equal(id,'oaiapp_test');
  if(nonce!==undefined)assert.equal(nonce,state.nonce);
  return 'opaque-user';
 }});
 state.prepare=url=>{
  const q=new URL(url).searchParams;
  assert.equal(q.get('code_challenge_method'),'S256');
  state.challenge=q.get('code_challenge');state.nonce=q.get('nonce');
  return {state:q.get('state'),client_id:'oaiapp_test',code:'fake-code'};
 };
 state.sign=async()=>{
  const plan=state.create({hostId:'urn:uuid:'+crypto.randomUUID(),enabled:true,redirect:'http://127.0.0.1:8000/auth/callback'});
  const q=state.prepare(plan.start());await plan.callback(q);
  await assert.rejects(plan.callback(q));return plan;
 };
 state.session=async(limit=4)=>connect({...consent,model,limit,plan:await state.sign()});
 return state;
}
test('real loopback callback checks state, duplicate parameters, issuer and app-specific identity with a synthetic issuer',async()=>{
 const h=harness(),hostId='urn:uuid:'+crypto.randomUUID();
 const open=async link=>{
  const params=new URL(link).searchParams,q=h.prepare(link);
  assert.equal(params.get('client_id'),'dynamic_agent_client');
  assert.equal(params.get('ext_agent_host_id'),hostId);
  assert.equal(params.get('agent_name_hint'),'ChemLab Pro');
  const base=params.get('redirect_uri')+'?'+new URLSearchParams(q);
  for(const url of [base+'&state=b',base.replace(q.state,'wrong'),base+'&iss=https://example.org']){
   const r=await fetch(url);assert.equal(r.status,403);
  }
  assert.equal(h.grants,0);
  const r=await fetch(base);assert.equal(r.status,200);
  assert.doesNotMatch(await r.text(),/fake-code|synthetic-secret/);
 };
 const plan=await authorize({hostId,...consent,open,create:h.create,timeout:5000});
 assert.equal(h.grants,1);assert.deepEqual(plan.info().models,[model]);
 assert.equal(h.posts,0);
 await plan.disconnect();assert.equal(h.revoke,1);
});
test('user confirmation precedes login, identity is insufficient and hidden models cannot be selected',async()=>{
 const h=harness(),hostId='urn:uuid:'+crypto.randomUUID();
 for(const patch of [{creditsOff:false},{personalUse:false}])await assert.rejects(authorize({...consent,...patch,hostId,open:()=>assert.fail()}));
 h.rights='openid profile';const signOnly=await h.sign();assert.equal(signOnly.info().signed,true);
 assert.throws(()=>connect({...consent,plan:signOnly,model,limit:5}));
 h.rights=rights;const plan=await h.sign();
 for(const patch of [{limit:0},{limit:1.2},{model:'other'},{personalUse:false},{creditsOff:false}]){
  assert.throws(()=>connect({...consent,plan,model,limit:2,...patch}));
 }
 assert.equal(h.posts,0);
});
test('registration saves host and binding but no tokens and separates the next connection after logout',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'chem-identity-'));
 try{
  const a=registrationStore(dir);
  a.saveRegistration({id:'oaiapp_test',sub:'test',refresh:'synthetic-refresh',token:'synthetic-secret'});
  const b=registrationStore(dir);assert.equal(a.hostId,b.hostId);assert.equal(a.workspace(),b.workspace());
  assert.doesNotMatch(fs.readFileSync(path.join(dir,'plan-installation.json'),'utf8'),/token|refresh|synthetic/);
  const old=a.workspace();b.saveRegistration(null);assert.throws(()=>b.workspace());
  const c=registrationStore(dir);c.saveRegistration({id:'oaiapp_next',sub:'other'});
  assert.notEqual(old,c.workspace());
 }finally{fs.unlinkSync(path.join(dir,'plan-installation.json'));fs.rmdirSync(dir)}
});
const send=(s,signal)=>s.invoke('Uzman','{}',signal,()=>{});
test('plan transport refreshes expiring authorization and keeps exact usage under its own limit',async()=>{
 const h=harness(),s=await h.session(1);h.now=40000;
 assert.equal(s.preview({q:1},1),true);assert.equal(s.confirm({q:1}),true);assert.equal(s.confirm({q:1}),false);
 assert.deepEqual((await send(s)).usage,{input:10,output:2,web:0});
 assert.equal(h.refresh,1);assert.equal(s.view().remaining,0);
 await assert.rejects(send(s));assert.equal(h.posts,1);assert.equal(s.key(),'');
 assert.doesNotMatch(JSON.stringify(s.view()),/opaque-user|synthetic/);
});
test('model removal and lost plan grants stop before sending a model request',async()=>{
 for(const revoke of [true,false]){
  const h=harness(),s=await h.session();
  if(revoke){h.now=40000;h.rights='openid'}else h.visible=false;
  await assert.rejects(send(s));assert.equal(h.posts,0);assert.equal(s.active(),false);assert.equal(s.view().used,0);
 }
});
test('authorization and quota errors do not retry or switch to API keys',async()=>{
 for(const status of [401,403,404,429]){
  const h=harness(),s=await h.session();h.status=status;
  await assert.rejects(send(s),{status});await assert.rejects(send(s));
  assert.equal(h.posts,1);assert.equal(s.active(),false);assert.equal(s.view().used,1);
 }
});
test('aborting and disconnecting suppress late completions and revoke once',async()=>{
 const h=harness(),s=await h.session();
 await assert.rejects(send(s,AbortSignal.abort()));assert.equal(h.posts,0);
 let finish;h.wait=new Promise(resolve=>{finish=resolve});
 const pending=send(s);await new Promise(resolve=>setImmediate(resolve));assert.equal(h.posts,1);
 await Promise.all([s.disconnect(),s.disconnect()]);finish(response());await assert.rejects(pending);
 assert.equal(h.revoke,1);assert.equal(s.active(),false);
});
test('tampered or partial streaming output cannot reach a panel',async()=>{
 const delta='data: {"type":"response.output_text.delta","delta":"ONE"}\n';
 for(const body of [delta,delta+'data: {"type":"response.incomplete"}\n',
  delta+'data: {"type":"response.completed","response":{"status":"completed","output":[{"type":"message","content":[{"type":"output_text","text":"OTHER"}]}]}}\n',
  delta+'data: {"type":"response.completed","response":{"status":"completed"}}\n'+delta,
  'data: {"type":"response.output_text.delta","delta":123}\n']){
   await assert.rejects(stream(new Response(body)));
 }
});
test('catalogue actions cannot spend budget or carry stale permission into an expert task',async()=>{
 const h=harness(),s=await h.session(),start=h.lookups;
 const listed=await Promise.all([s.inspect(),s.inspect()]);
 assert.deepEqual(listed.map(x=>x.state),['visible','visible']);
 assert.equal(h.lookups,start+1);assert.equal(s.view().used,0);
 h.visible=false;await assert.rejects(s.invoke('x','y',null,()=>{}));
 assert.equal(h.lookups,start+2);assert.equal(s.catalog().state,'removed');
 assert.equal(s.active(),false);assert.equal(h.posts,0);
 assert.equal((await s.inspect()).state,'closed');assert.equal(h.lookups,start+2);
});
test('manual catalogue failures distinguish a temporary outage from terminal limits',async()=>{
 for(const status of [401,403,404,429,503]){
  const h=harness(),s=await h.session(),start=h.lookups;h.catalogError=status;
  assert.equal((await s.inspect()).state,({401:'denied',403:'denied',404:'removed',429:'limited',503:'unreachable'})[status]);
  assert.equal(s.active(),status===503);assert.equal(h.lookups,start+1);
  assert.equal(s.view().used,0);assert.equal(h.posts,0);
  if(status===503){h.catalogError=0;assert.equal((await s.inspect()).state,'visible')}
  if([401,403].includes(status))await assert.rejects(s.disconnect(),/revoke/);
  else await s.disconnect();
  assert.equal((await s.inspect()).state,'closed');
 }
});
test('Windows plan dialogs require explicit eligibility, credit check and concrete model and limit',{skip:process.platform!=='win32'},()=>{
 const {ask}=require('../desktop/plan-dialog');
 assert.equal(ask(null,true),true);assert.equal(ask(['Görünür model'],true),true);
});
const broken=code=>new Response('data: {"type":"response.output_text.delta","delta":"SECRET_PART"}\n\ndata: '+
 JSON.stringify({type:'response.failed',response:{status:'failed',error:{code,message:'SECRET_DIAG'}}})+'\n\n');
test('HTTP 200 streamed denials stop plan calls and keep diagnostics private',async()=>{
 for(const [code,status,issue] of [
  ['subscription_sharing_usage_limit_exceeded',429,'limit'],
  ['subscription_sharing_user_not_eligible',403,'eligibility'],
  ['subscription_sharing_unsupported_capability',400,'capability'],
  ['subscription_sharing_route_not_supported',403,'route'],
  ['subscription_sharing_invalid_user',401,'session'],
  ['chatpass_v2_scope_not_authorized',403,'permission'],
  ['chatpass_v2_invalid_authorization_context',403,'permission']
 ]){
  const h=harness(),s=await h.session();h.wait=broken(code);
  await assert.rejects(send(s),e=>e.status===status&&!e.message.includes('SECRET'));
  assert.equal(s.view().planIssue,issue);assert.equal(s.active(),false);
  assert.doesNotMatch(JSON.stringify(s.view()),/SECRET|subscription_sharing/);
  await assert.rejects(send(s));assert.equal(h.posts,1);
 }
});
test('transient failures discard partial answers and require manual validation before a new task',async()=>{
 for(const code of ['subscription_sharing_usage_unavailable','subscription_sharing_user_unavailable','SECRET_UNKNOWN']){
  const h=harness(),s=await h.session();h.wait=broken(code);
  assert.equal(s.preview({x:1},1),true);
  await assert.rejects(send(s));const n=h.lookups;
  assert.equal(s.view().planIssue,code.endsWith('usage_unavailable')?'usage':'temporary');
  assert.equal(s.active(),true);assert.equal(s.preview({},1),false);
  await assert.rejects(send(s));assert.equal(h.lookups,n);assert.equal(h.posts,1);
  h.wait=null;assert.equal((await s.inspect()).state,'visible');assert.equal(h.posts,1);
  assert.equal(s.confirm({x:1}),false);assert.equal(s.view().planIssue,undefined);
  assert.equal((await send(s)).answer,'{}');assert.equal(h.posts,2);
 }
});
test('temporary refresh failure preserves permission but an invalid grant closes it',async()=>{
 for(const status of [503,400]){
  const h=harness(),s=await h.session();h.now=40000;h.refreshFailure=status;
  await assert.rejects(send(s));assert.equal(h.posts,0);assert.equal(h.refresh,1);
  assert.equal(s.active(),status===503);h.refreshFailure=0;
  await assert.rejects(send(s));assert.equal(h.refresh,1);
  assert.equal((await s.inspect()).state,status===503?'visible':'closed');assert.equal(h.posts,0);
 }
});
test('terminal marker before completion, refusal and HTTP denial cannot be bypassed by later payloads',async()=>{
 for(const line of ['[DONE]','{"type":"response.refusal.done"}','{"type":"error","code":"unknown"}']){
  await assert.rejects(stream(new Response('data: '+line+'\n\n'+await response().text())));
 }
 const h=harness(),s=await h.session();
 h.wait=Response.json({error:{code:'subscription_sharing_usage_unavailable'}},{status:401});
 await assert.rejects(send(s),{status:401});assert.equal(s.active(),false);
});
