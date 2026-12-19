
'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {app}=require('../server');
async function local(t){
  const previous=process.env,request=global.fetch;
  const server=app.listen(0,'127.0.0.1');
  await new Promise(resolve=>server.once('listening',resolve));
  process.env={NODE_ENV:'production',CHEMLAB_ACCESS_TOKEN:'synthetic-access',CHEMLAB_ARCHIVE_TOKEN:'synthetic-archive'};
  let calls=0;
  global.fetch=async()=>{calls++;return Response.json({connected:true,workbookCount:1,results:[]})};
  t.after(()=>{process.env=previous;global.fetch=request;server.closeAllConnections();server.close()});
  return {calls:()=>calls,get:(path,init)=>request('http://127.0.0.1:'+server.address().port+path,init)};
}
test('production archive needs a configured project, dedicated credentials and a valid upstream',async t=>{
  const {get,calls}=await local(t);
  const probe=()=>get('/api/archive',{method:'POST',headers:{Authorization:'Bearer synthetic-access','Content-Type':'application/json'},body:'{"action":"status"}'});
  for(const address of ['', 'https://example.invalid','https://aaaaaaaaaaaaaaaaaaaa.supabase.co.invalid','http://aaaaaaaaaaaaaaaaaaaa.supabase.co']){
    process.env.SUPABASE_URL=address;
    assert.equal((await (await get('/api/health')).json()).archiveConfigured,false);
    assert.equal((await probe()).status,503);
  }
  process.env.SUPABASE_URL='https://aaaaaaaaaaaaaaaaaaaa.supabase.co/';
  process.env.CHEMLAB_ARCHIVE_TOKEN=process.env.CHEMLAB_ACCESS_TOKEN;
  assert.equal((await probe()).status,503);assert.equal(calls(),0);
  process.env.CHEMLAB_ARCHIVE_TOKEN='synthetic-archive';
  assert.equal((await (await get('/api/health')).json()).archiveConfigured,true);
  assert.equal((await probe()).status,200);assert.equal(calls(),1);
});
test('production stays available locally while server operations require credentials even without providers',async t=>{
  const {get,calls}=await local(t);
  delete process.env.CHEMLAB_ACCESS_TOKEN;
  for(const path of ['/api/research','/api/ai','/api/archive']){
    const r=await get(path,{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});
    assert.equal(r.status,503,path);assert.equal(r.headers.get('cache-control'),'no-store');
  }
  assert.equal(calls(),0);
  assert.equal((await get('/')).status,200);
  for(const path of ['/api/unrecognised','/not-installed.js']){
    const r=await get(path);
    assert.equal(r.status,404);assert.doesNotMatch(await r.text(),/<html/i);
  }
});
test('production health, API and service worker never expose secrets or stale runtime state',async t=>{
  const {get}=await local(t);
  for(const path of ['/api/health','/api/ai/usage','/sw.js','/']){
    const r=await get(path);
    assert.equal(r.status,path==='/api/ai/usage'?401:200);
    assert.match(r.headers.get('cache-control'),/no-store|no-cache/);
    assert.equal(r.headers.get('x-content-type-options'),'nosniff');
    assert.equal(r.headers.get('x-powered-by'),null);
    assert.doesNotMatch(await r.text(),/synthetic-access|synthetic-archive/);
  }
});
