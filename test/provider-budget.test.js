
'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {createBudget,policy}=require('../provider-budget');
const limits={GEMINI_MODEL:'gemini-lab-test',CHEMLAB_GEMINI_FREE_MODEL:'gemini-lab-test',OPENAI_MODEL:'gpt-lab-test',CHEMLAB_GEMINI_RPM:'1',CHEMLAB_GEMINI_RPD:'2',CHEMLAB_OPENAI_ENABLED:'true'};

test('key presence, free tier confirmation and local ceilings are independent',()=>{
  for(const edit of [{GEMINI_MODEL:'changed'},{CHEMLAB_GEMINI_RPM:'0'},{CHEMLAB_GEMINI_RPD:'1.2'},
    {CHEMLAB_GEMINI_FREE_MODEL:''},{CHEMLAB_GEMINI_RPD:undefined}])
    assert.equal(policy('gemini',{...limits,...edit}).ready,false);
  assert.equal(policy('openai',{OPENAI_API_KEY:'mock'}).ready,false);
});
test('sliding windows admit both providers or neither, including at the day boundary',()=>{
  let time=0;
  const b=createBudget(()=>time,limits);
  const g=['gemini'],pair=[...g,'openai'];
  assert.equal(b.check(g,true),null);
  assert.equal(b.check(pair,true).retryAt,60000);
  assert.equal(b.status('openai').dayLeft,1);
  time=60000;
  assert.equal(b.check(pair,true),null);
  assert.equal(b.check(pair,true).retryAt,86460000);
  time=86400000;
  assert.equal(b.check(g),null);
  assert.equal(b.status('gemini').dayLeft,1);
  time+=60000;
  assert.equal(b.status('gemini').dayLeft,2);
});
test('HTTP mock prevents an unconfirmed key and concurrent probes from spending excess calls',async t=>{
  const saved=process.env,local=global.fetch;
  process.env={...limits,CHEMLAB_ACCESS_TOKEN:'test',GEMINI_API_KEY:'mock',OPENAI_API_KEY:'mock',
    CHEMLAB_GEMINI_FREE_MODEL:''};
  const {app}=require('../server');
  const server=app.listen(0,'127.0.0.1');
  t.after(()=>{server.close();global.fetch=local;process.env=saved});
  await new Promise(resolve=>server.once('listening',resolve));
  let calls=0;
  global.fetch=async()=>{
    calls++;
    return Response.json({candidates:[{content:{parts:[{text:'{"answer":"OK"}'}]}}]});
  };
  const base='http://127.0.0.1:'+server.address().port;
  const headers={Authorization:'Bearer test','Content-Type':'application/json'};
  const ask=(strategy='gemini')=>local(base+'/api/ai',{method:'POST',headers,
    body:JSON.stringify({mode:'connection_test',question:'test',strategy})});
  assert.equal((await ask()).status,409);
  assert.equal(calls,0);
  process.env.CHEMLAB_GEMINI_FREE_MODEL=limits.CHEMLAB_GEMINI_FREE_MODEL;
  const results=await Promise.all([ask(),ask()]);
  assert.deepEqual(results.map(r=>r.status).sort(),[200,429]);
  const blocked=await ask('ensemble');
  assert.equal(blocked.status,429);
  assert.ok(Number(blocked.headers.get('Retry-After'))>0);
  assert.equal(calls,1);
  const usage=await (await local(base+'/api/ai/usage',{headers})).json();
  assert.equal(usage.limits.openai.dayLeft,1);
  assert.equal(usage.limits.gemini.dayLeft,1);
  assert.equal(usage.providers.gemini.requestsWithoutUsage,1);
  assert.equal((await local(base+'/api/ai/usage')).status,401);
});

test('no implicit provider model, arbitrary endpoint paths or invalid output caps',()=>{
  for(const name of ['gemini','openai']){
    const key=name.toUpperCase()+'_MODEL';
    for(const id of [undefined,'','  ','../unsafe','secret?key=private']){
      const env={...limits,[key]:id};
      if(name==='gemini')env.CHEMLAB_GEMINI_FREE_MODEL=id;
      assert.equal(policy(name,env).ready,false);
    }
    const cap='CHEMLAB_'+name.toUpperCase()+'_MAX_OUTPUT_TOKENS';
    for(const n of ['-1','0','1.5','128','30000','1e4'])assert.equal(policy(name,{...limits,[cap]:n}).ready,false);
    assert.equal(policy(name,{...limits,[cap]:'2048'}).maxOutput,2048);
  }
});
