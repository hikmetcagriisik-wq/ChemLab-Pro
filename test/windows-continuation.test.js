'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path');
const synthetic=require('../scripts/windows-api-fixture.cjs');
test('Windows continuation checks the current maximum before spending and leaves a refused ticket revocable',async t=>{
 const a=await synthetic(path.resolve(__dirname,'..'),11);
 t.after(a.stop);
 const first=await a.request(a.link,{redirect:'manual'}),cookie=first.headers.get('set-cookie').split(';')[0];
 const health=async()=>await (await a.request(a.origin+'/api/health',{headers:{cookie}})).json();
 const h=await health();
 const headers={cookie,origin:a.origin,authorization:'Bearer desktop-'+h.windowsApi.id,'content-type':'application/json','X-Expert-Job':'a'.repeat(32)};
 const request=async(route,body,method=body?'POST':'GET')=>{
  const r=await a.request(a.origin+'/api/expert'+route,{headers,method,body:body&&JSON.stringify(body)});
  const data=await r.json();a.check(JSON.stringify(data));return {status:r.status,data};
 };
 const end=async()=>{
  for(let i=0;i<100;i++){
   const r=await request('/status');
   if(r.status!==202)return r;
   await new Promise(resolve=>setTimeout(resolve,25));
  }
  throw Error('pending');
 };
 const idea={mode:'openai',aim:'idea',consult:true,question:'PRIVATE berrak mor içecek pH 3,4'};
 const start=async()=>{
  a.interrupt(a.calls.length+3);
  assert.equal((await request('/preview',idea)).data.plan.windowsApi.fits,true);
  assert.equal((await request('',idea)).status,202);
  const r=await end();
  assert.equal(r.status,502);
  assert.equal(r.data.code,'connection');
  return r.data.continuation;
 };
 const ready=await start();
 assert.deepEqual([ready.maxCalls,ready.windowsRemaining],[3,8]);
 assert.equal((await request('/continue',{ticket:ready.ticket})).status,202);
 assert.equal((await end()).data.ideas.length,1);
 assert.equal(a.calls.length,6);
 headers['X-Expert-Job']='b'.repeat(32);
 const denied=await start();
 assert.deepEqual([denied.maxCalls,denied.windowsRemaining],[3,2]);
 const rejection=await request('/continue',{ticket:denied.ticket});
 assert.equal(rejection.status,409);
 assert.equal(rejection.data.code,'desktop_limit');
 assert.equal((await end()).data.continuation.ticket,denied.ticket);
 assert.equal((await request('',undefined,'DELETE')).status,410);
 assert.equal((await request('/continue',{ticket:denied.ticket})).status,409);
 assert.equal((await health()).windowsApi.remaining,2);
 assert.equal(a.calls.length,9);
});
