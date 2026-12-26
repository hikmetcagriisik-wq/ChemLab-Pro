'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {createStatus,verify,reason}=require('../openai-status');
const {limitReason}=require('../expert-task');
const options={ready:true,key:'synthetic-secret',model:'test-model'};
test('model catalogue is separate from Responses and deduplicates checks',async()=>{
 let calls=0;
 const status=createStatus({fetchImpl:async(url,opt)=>{
  calls++;assert.equal(url,'https://api.openai.com/v1/models/test-model');assert.equal(opt.method,'GET');
  assert.equal(opt.body,undefined);assert.equal(opt.redirect,'error');
  return Response.json({id:'test-model',object:'model',extra:options.key});
 }});
 assert.equal((await status.inspect({...options,ready:false})).state,'disabled');
 assert.equal((await status.inspect({...options,pausedUntil:Date.now()+10000})).state,'paused');
 assert.equal((await status.inspect({...options,model:'../private'})).state,'disabled');
 const result=await Promise.all([status.inspect(options),status.inspect(options)]);
 assert.equal(result[0].state,'visible');await status.inspect(options);assert.equal(calls,1);
 assert.ok(!JSON.stringify(status.snapshot()).includes(options.key));assert.equal(status.snapshot().last,null);
});
test('no inference after failed catalogue, missing operator approval or quota',async()=>{
 for(const http of [401,403,404,429,503]){
  const status=createStatus({fetchImpl:async()=>Response.json({error:{message:'PRIVATE'}},{status:http})});
  const report=await verify({inspect:()=>status.inspect(options),admit:()=>true,request:()=>assert.fail()});
  assert.equal(report.attempts,0);assert.equal(report.verified,false);assert.equal(report.http,http);assert.doesNotMatch(JSON.stringify(report),/PRIVATE/);
 }
 assert.equal((await verify({inspect:async()=>({state:'visible'}),admit:()=>false})).attempts,0);
});
test('single bounded inference catches wrong values, no API content in diagnostic',async()=>{
 for(const answer of ['{"kg":10.526}','{"kg":25}','PRIVATE']){
  const result=await verify({inspect:async()=>({state:'visible'}),admit:()=>true,request:async(s,b,opts)=>{
   assert.equal(opts.probe,true);assert.equal(opts.webResearch,undefined);assert.equal(JSON.parse(b).dryKg,10);return {answer,usage:{input:16,output:2}}}});
  assert.equal(result.attempts,1);assert.equal(result.verified,answer.includes('10.526'));assert.equal(result.input,16);assert.doesNotMatch(JSON.stringify(result),/PRIVATE/);
 }
});
test('quota attribution depends only on standard codes',()=>{
 for(const code of ['project_spend_limit_exceeded','api_key_spend_limit_exceeded','organization_usage_limit_exceeded']){
  const payload={error:{code}};assert.equal(reason(429,payload),code);assert.equal(limitReason(payload),'CREDIT_LIMIT');
 }
 assert.equal(reason(429,{error:{code:'private'}}),'limit_unknown');
});
test('ChemLab rejects unauthorized catalogue lookups and never accepts custom paths',async()=>{
 const {app}=require('../server'),{once}=require('node:events');
 const old=process.env.CHEMLAB_ACCESS_TOKEN;process.env.CHEMLAB_ACCESS_TOKEN='synthetic-only';
 const srv=app.listen(0,'127.0.0.1');await once(srv,'listening');
 try{
  const target='http://127.0.0.1:'+srv.address().port+'/api/openai/status';
  const send=(token,body)=>fetch(target,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body)});
  assert.equal((await send('wrong',{})).status,401);
  assert.equal((await send('synthetic-only',{url:'https://example.com'})).status,400);
 }finally{srv.close();srv.closeAllConnections();if(old==null)delete process.env.CHEMLAB_ACCESS_TOKEN;else process.env.CHEMLAB_ACCESS_TOKEN=old}
});
