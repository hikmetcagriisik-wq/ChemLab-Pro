'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {config}=require('../desktop/settings');
test('device gates and local secret boundary',()=>{
 const gemini={model:'gemini-test',rpm:'3',rpd:'5',cipher:'ab'.repeat(100)};
 assert.equal(config({plan:true}).CHEMLAB_PERSONAL_AUTHORIZED,'no');
 assert.equal(config({plan:true,creditsOff:true}).CHEMLAB_PERSONAL_AUTHORIZED,'yes');
 assert.throws(()=>config({gemini:{...gemini,rpm:'0'}},()=>assert.fail()));
 assert.throws(()=>config({gemini},()=>{throw Error('other Windows account')}));
 const e=config({gemini},()=> 'synthetic'.repeat(3));
 assert.equal(e.CHEMLAB_GEMINI_FREE_MODEL,gemini.model);assert.equal(e.CHEMLAB_OPENAI_ENABLED,'false');
});
test('pinned deployment stays off until masked project hint and catalog match',async t=>{
 const {checkPinnedCatalog,getProviderStatus}=require('../server');
 Object.assign(process.env,{CHEMLAB_GEMINI_KEY_HINT:'demo',GEMINI_API_KEY:'synthetic-local-value-wrong',GEMINI_MODEL:'gemini-test',CHEMLAB_GEMINI_FREE_MODEL:'gemini-test',CHEMLAB_GEMINI_RPM:'10',CHEMLAB_GEMINI_RPD:'20'});
 let calls=0;
 t.mock.method(global,'fetch',async(url,opts)=>{
   calls++;assert.equal(opts.body,undefined);
   return Response.json({name:'models/gemini-test',supportedGenerationMethods:['generateContent'],outputTokenLimit:8192});
 });
 assert.equal(getProviderStatus().gemini,false);
 await checkPinnedCatalog();assert.equal(calls,0);
 process.env.GEMINI_API_KEY='synthetic-local-value-demo';
 await checkPinnedCatalog();assert.equal(calls,1);assert.equal(getProviderStatus().gemini,true);
 process.env.GEMINI_API_KEY='synthetic-local-value-changed';
 assert.equal(getProviderStatus().gemini,false);
});
test('authenticated Google catalog without prompts or inference, mismatches and 429',async t=>{
 Object.assign(process.env,{CHEMLAB_ACCESS_TOKEN:'synthetic',GEMINI_API_KEY:'test',GEMINI_MODEL:'gemini-test',CHEMLAB_GEMINI_FREE_MODEL:'gemini-test',CHEMLAB_GEMINI_RPM:'10',CHEMLAB_GEMINI_RPD:'20'});
 delete process.env.CHEMLAB_GEMINI_KEY_HINT;
 const {app}=require('../server'),srv=app.listen(0,'127.0.0.1');
 await new Promise(r=>srv.once('listening',r));t.after(()=>srv.close());
 const http=global.fetch;let calls=0,status=200,limit=8192;
 t.mock.method(global,'fetch',async(url,o)=>{
   calls++;assert.equal(url,'https://generativelanguage.googleapis.com/v1beta/models/gemini-test');
   assert.equal(o.body,undefined);assert.equal(o.redirect,'error');
   return Response.json({name:'models/gemini-test',supportedGenerationMethods:['generateContent'],outputTokenLimit:limit},{status});
 });
 const send=(auth='synthetic',body={})=>http('http://127.0.0.1:'+srv.address().port+'/api/gemini/catalog',{method:'POST',headers:{authorization:'Bearer '+auth,'content-type':'application/json'},body:JSON.stringify(body)});
 assert.equal((await send('no')).status,401);assert.equal((await send(undefined,{input:'example'})).status,409);assert.equal(calls,0);
 assert.deepEqual(await (await send()).json(),{model:'gemini-test',maxOutput:8192});
 limit=10;assert.equal((await send()).status,422);status=429;
 assert.equal((await send()).status,429);assert.equal((await send()).status,429);assert.equal(calls,3);
});
test('catalog startup respects previous 429 even when the project matches',async t=>{
 const {checkPinnedCatalog,getProviderStatus}=require('../server');
 process.env.CHEMLAB_GEMINI_KEY_HINT='demo';
 process.env.GEMINI_API_KEY='synthetic-local-value-demo';
 const requests=t.mock.method(global,'fetch',async()=>{throw Error('unexpected')});
 await checkPinnedCatalog();assert.equal(requests.mock.callCount(),0);assert.equal(getProviderStatus().gemini,false);
});
test('authenticated pinned catalog retry refuses mismatched key and preserves cooldown',async t=>{
 const {app,getProviderStatus}=require('../server');
 const old=process.env;
 process.env={CHEMLAB_ACCESS_TOKEN:'test-token',GEMINI_API_KEY:'synthetic-long-key-value-demo',GEMINI_MODEL:'gemini-safe',CHEMLAB_GEMINI_FREE_MODEL:'gemini-safe',CHEMLAB_GEMINI_KEY_HINT:'demo',CHEMLAB_GEMINI_RPM:'100',CHEMLAB_GEMINI_RPD:'100'};
 const srv=app.listen(0,'127.0.0.1');await new Promise(r=>srv.once('listening',r));
 t.after(()=>{process.env=old;srv.close()});
 const http=global.fetch,calls=t.mock.method(global,'fetch',async(url,o)=>{
  assert.match(url,/\/models\/gemini-safe$/);assert.equal(o.body,undefined);
  return Response.json({name:'models/gemini-safe',supportedGenerationMethods:['generateContent'],outputTokenLimit:8192});
 });
 const url='http://127.0.0.1:'+srv.address().port;
 const send=()=>http(url+'/api/gemini/catalog',{method:'POST',headers:{authorization:'Bearer test-token','content-type':'application/json'},body:'{}'});
 process.env.CHEMLAB_GEMINI_KEY_HINT='wrong';
 assert.equal((await send()).status,409);assert.equal(calls.mock.callCount(),0);
 const info=await (await http(url+'/api/health')).json();assert.equal(info.geminiDiagnostic,'key_hint_mismatch');assert.equal(info.geminiCatalogRetryAllowed,false);
 process.env.CHEMLAB_GEMINI_KEY_HINT='demo';
 // The prior test simulated a 429 in this process, so cooldown is respected.
 const r=await send();assert.equal(r.status,429);assert.equal(calls.mock.callCount(),0);
});
