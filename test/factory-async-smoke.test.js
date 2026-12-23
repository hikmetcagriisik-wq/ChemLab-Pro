'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {runExpertSmoke}=require('../ai-live-smoke');
test('OpenAI live diagnostic polls the same job without replaying paid generation', async()=>{
 const requests=[];
 const r=await runExpertSmoke({port:10000,token:'test-only',mode:'openai',fetchImpl:async(url,options)=>{
  requests.push({url,method:options.method,job:options.headers['X-Expert-Job']});
  if(requests.length===1)return {status:202,ok:true,json:async()=>({ok:true,pending:true})};
  return {status:200,ok:true,json:async()=>({ok:true,report:{parameters:[{}],process:[{}],quality:[{}],verification:[{}],formulations:[]}})};
 }});
 assert.equal(r.ok,true);
 assert.equal(requests.length,2);
 assert.match(requests[0].job,/^[a-f0-9]{32}$/);
 assert.equal(requests[0].job,requests[1].job);
 assert.equal(requests[0].method,'POST');
 assert.equal(requests[1].method,'GET');
 assert.match(requests[1].url,/\/api\/expert\/status$/);
});
