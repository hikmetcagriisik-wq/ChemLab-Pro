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
