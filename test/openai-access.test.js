'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{once}=require('node:events');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {createAccess}=require('../openai-access');
const {createStatus,verify}=require('../openai-status');
const response=(status=429,headers={})=>({status,headers:new Headers(headers)});
const detail=code=>({error:{code,message:'PRIVATE'}});
for(const [status,reason] of [[401,'invalid_api_key'],[403,'forbidden'],[404,'model_not_found'],[429,'api_key_spend_limit_exceeded'],[429,'insufficient_quota'],[429,'credit_balance_exhausted'],[429,'project_spend_limit_exceeded'],[429,'organization_usage_limit_exceeded']]){
 test('durable manual check · '+reason,async()=>{
  let t=1;const gate=createAccess({now:()=>t});
  gate.reject(response(status),detail(reason));
  t+=86400000;
  assert.equal(gate.state().manual,true);assert.equal(gate.state().retryAt,null);
  const expired=gate.issue();t+=120001;
  assert.equal(await gate.once(expired.ticket,()=>assert.fail()),null);
  const {ticket}=gate.issue();
  assert.equal((await gate.once(ticket,async()=>({verified:false}))).restored,false);
  assert.equal(gate.state().blocked,true);assert.equal(gate.issue(),null);
  t+=61000;const next=gate.issue();
  assert.equal(await gate.once(ticket,()=>assert.fail()),null);
  assert.equal((await gate.once(next.ticket,async()=>({verified:true}))).restored,true);
  assert.equal(gate.state().blocked,false);
 });
}
test('hard failure dominates outstanding older calls and identity changes invalidate the catalogue',async()=>{
 const gate=createAccess();const token=gate.issue().ticket;
 const first=gate.once(token,async()=>{gate.reject(response(),detail('organization_spend_limit_exceeded'));return {verified:true}});
 assert.equal(await gate.once(token,()=>assert.fail()),null);
 assert.equal((await first).restored,false);
 gate.reject(response(),detail('slow_down'));assert.equal(gate.state().code,'organization_spend_limit_exceeded');
 let count=0;
 const status=createStatus({fetchImpl:async()=>{count++;return Response.json({id:'lab',object:'model'})}});
 for(const key of ['a','a','b'])await status.inspect({key,ready:true,model:'lab'});
 assert.equal(count,2);
});
test('rate and unknown are timed, retry-after-ms, date, no-retry and cooldown are separate',()=>{
 for(const [headers,duration] of [[{},900000],[{'retry-after':'3'},3000],[{'retry-after-ms':'2200','retry-after':'1'},2200],[{'retry-after':new Date(15000).toUTCString()},14000]]){
  let t=1000;const gate=createAccess({now:()=>t});
  gate.reject(response(429,headers),detail('rate_limit_exceeded'));
  assert.equal(gate.state().retryAt,1000+duration);assert.equal(gate.issue(),null);
  t+=duration;assert.equal(gate.state().blocked,false);
  gate.reject(response(429,{'x-should-retry':'false','retry-after':'10'}),detail('slow_down'));
  assert.equal(gate.issue(),null);t+=10000;
  assert.ok(gate.issue());assert.ok(gate.state().manual);
 }
 const unknown=createAccess();unknown.reject(response(),detail('PRIVATE'));assert.equal(unknown.state().code,'limit_unknown');
});
test('restart persists allowlisted codes only, corrupted marker blocks access',async t=>{
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'chem-stop-'));
 const filename=path.join(directory,'cl-openai-pause-v1.json');
 t.after(()=>{if(fs.existsSync(filename))fs.unlinkSync(filename);fs.rmdirSync(directory)});
 const gate=createAccess({directory});gate.reject(response(),detail('api_key_spend_limit_exceeded'));
 assert.doesNotMatch(fs.readFileSync(filename,'utf8'),/PRIVATE/);
 const restored=createAccess({directory});assert.equal(restored.state().manual,true);
 await restored.once(restored.issue().ticket,async()=>({verified:true}));
 assert.equal(createAccess({directory}).state().blocked,false);
 fs.writeFileSync(filename,'broken');
 assert.equal(createAccess({directory}).state().code,'storage');
});
test('wrong, malformed or excess fields never restore access',async()=>{
 for(const answer of ['{"kg":10.526,"extra":true}','{"kg":"10.526"}','{}','','null','{"kg":9}']){
  const r=await verify({inspect:()=>({state:'visible'}),admit:()=>true,request:async()=>({answer})});
  assert.equal(r.verified,false);
 }
});
test('authenticated fixed check runs once. No customer input or automatic retry. Health cannot expose the reason',async t=>{
 const saved=process.env,real=global.fetch;
 process.env={...saved,CHEMLAB_ACCESS_TOKEN:'testonly',OPENAI_API_KEY:'not-a-real-key',OPENAI_MODEL:'lab',CHEMLAB_OPENAI_ENABLED:'true',CHEMLAB_OPENAI_USE_PROVIDER_QUOTA:'true',CHEMLAB_MULTI_INSTANCE:'false',CHEMLAB_FACTORY_RD:'true',CHEMLAB_GEMINI_ENABLED:'false',AI_STRATEGY:'openai'};
 delete process.env.CHEMLAB_JOB_DIRECTORY;
 const {app,callCompatibleProvider}=require('../server');
 const server=app.listen(0,'127.0.0.1');await once(server,'listening');
 t.after(()=>{global.fetch=real;process.env=saved;server.close();server.closeAllConnections()});
 let calls=0,reads=0;
 global.fetch=async(url,opts)=>{
  if(url==='https://api.openai.com/v1/models/lab'){reads++;return Response.json({id:'lab',object:'model'})}
  assert.equal(url,'https://api.openai.com/v1/responses');calls++;
  if(calls===1)return Response.json(detail('api_key_spend_limit_exceeded'),{status:429});
  const body=JSON.parse(opts.body);assert.equal(body.store,false);assert.equal(body.max_output_tokens,512);
  assert.equal(body.tools,undefined);assert.deepEqual(JSON.parse(body.input[1].content[0].text),{dryKg:10,moisturePercent:5});
  return Response.json({status:'completed',output_text:'{"kg":10.526}',usage:{input_tokens:11,output_tokens:5}});
 };
 const base='http://127.0.0.1:'+server.address().port+'/api/';
 const post=(url,body={},token='testonly')=>real(base+url,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body)});
 await assert.rejects(callCompatibleProvider('openai','test','test'),{status:429,code:'CREDIT_LIMIT'});
 await assert.rejects(callCompatibleProvider('openai','test','test'),{status:429});
 const health=await (await real(base+'health')).json();
 assert.ok(health.quota.paused.includes('openai'));assert.doesNotMatch(JSON.stringify(health),/api_key_spend|PRIVATE|testonly|not-a-real/);
 const input={question:'Berrak mor içecek',mode:'openai'};
 assert.equal((await (await post('expert/preview',input)).json()).available,false);
 for(const consult of [true,false])assert.equal((await post('expert',{...input,consult})).status,429);
 const data=await (await post('openai/status')).json();
 assert.equal(data.catalog.state,'visible');assert.equal(data.access.manual,true);assert.equal(reads,1);
 const check='openai/check-response',body={confirm:'one-paid-check',ticket:data.challenge.ticket};
 assert.equal((await post(check,body,'wrong')).status,401);
 assert.equal((await post(check,{...body,prompt:'PRIVATE'})).status,400);
 assert.equal((await post(check,{...body,confirm:false})).status,400);
 assert.equal((await post(check,{...body,ticket:'wrong'})).status,409);
 process.env.OPENAI_MODEL='other-lab';
 assert.equal((await post(check,body)).status,409);
 process.env.OPENAI_MODEL='lab';
 assert.equal(calls,1);
 const replies=await Promise.all([post(check,body),post(check,body)]);
 assert.deepEqual(replies.map(r=>r.status).sort(),[200,409]);
 const good=await replies.find(r=>r.ok).json();
 assert.ok(good.result.restored);assert.equal(good.result.input,11);assert.equal(good.cost,null);
 assert.equal((await post(check,body)).status,409);
 assert.equal(calls,2);assert.equal(reads,1);
 assert.equal((await (await post('expert/preview',input)).json()).available,true);
});
