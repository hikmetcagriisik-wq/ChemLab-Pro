'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {app,getProviderStatus}=require('../server');
test('authenticated model catalog retry can recover an unverified pinned model without inference',async t=>{
 const old=process.env;
 process.env={CHEMLAB_ACCESS_TOKEN:'synthetic-token',GEMINI_API_KEY:'synthetic-key-value-long-demo',GEMINI_MODEL:'gemini-test',CHEMLAB_GEMINI_FREE_MODEL:'gemini-test',CHEMLAB_GEMINI_KEY_HINT:'demo',CHEMLAB_GEMINI_RPM:'10',CHEMLAB_GEMINI_RPD:'20'};
 const server=app.listen(0,'127.0.0.1');
 await new Promise(r=>server.once('listening',r));
 t.after(()=>{process.env=old;server.close()});
 const http=global.fetch;
 t.mock.method(global,'fetch',async(url,options)=>{assert.equal(url,'https://generativelanguage.googleapis.com/v1beta/models/gemini-test');assert.equal(options.body,undefined);return Response.json({name:'models/gemini-test',supportedGenerationMethods:['generateContent'],outputTokenLimit:8192})});
 assert.equal(getProviderStatus().gemini,false);
 const r=await http('http://127.0.0.1:'+server.address().port+'/api/gemini/catalog',{method:'POST',headers:{authorization:'Bearer synthetic-token','content-type':'application/json'},body:'{}'});
 assert.equal(r.status,200);assert.equal(getProviderStatus().gemini,true);
});
