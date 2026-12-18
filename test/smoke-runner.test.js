
'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const http=require('node:http');
const {execFile}=require('node:child_process');
const path=require('node:path');
const runner=path.join(__dirname,'..','scripts','live-ai-smoke.mjs');

test('smoke runner makes zero implicit calls, exactly one explicit probe and never logs response bodies',async t=>{
  const sha='a'.repeat(40);
  let requests=[],mode='ok';
  const server=http.createServer(async(req,res)=>{
    let body='';
    for await(const chunk of req)body+=chunk;
    requests.push([req.url,req.method,body&&JSON.parse(body),Boolean(req.headers.authorization)]);
    const send=(data,status=200)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(data))};
    if(req.url==='/api/health')return send({ok:true,gitCommit:sha,providers:{gemini:true,openai:true}});
    if(req.url==='/api/ai/usage')return send({error:'SENSITIVE'},401);
    if(mode==='redirect'){res.writeHead(307,{Location:'/redirected'});res.end();return}
    if(mode==='invalid'){res.end('SENSITIVE');return}
    if(typeof mode==='number')return send({error:'SENSITIVE'},mode);
    send({ok:true,answer:mode==='wrong'?'SENSITIVE':'OK',activeProviders:mode==='mixed'?['gemini','openai']:['gemini']});
  });
  server.listen(0,'127.0.0.1');
  t.after(()=>server.close());
  await new Promise(resolve=>server.once('listening',resolve));
  async function run(token='',provider=''){
    requests=[];
    const env={GITHUB_SHA:sha,CHEMLAB_BASE_URL:'http://127.0.0.1:'+server.address().port,
      CHEMLAB_ACCESS_TOKEN:token,CHEMLAB_SMOKE_PROVIDER:provider};
    if(process.env.SystemRoot)env.SystemRoot=process.env.SystemRoot;
    const result=await new Promise(resolve=>execFile(process.execPath,[runner],{env,timeout:6000,windowsHide:true},
      (error,out,err)=>resolve({error,log:out+err})));
    assert.doesNotMatch(result.log,/SENSITIVE/);
    assert.ok(!result.error?.killed);
    return result.error?.code||0;
  }
  assert.equal(await run(),0);
  assert.deepEqual(requests.map(x=>x[0]),['/api/health','/api/ai/usage']);
  assert.equal(await run('SENSITIVE'),0);
  assert.equal(requests.length,1);
  for(mode of ['ok',429,503,'wrong','mixed','invalid','redirect']){
    assert.equal(await run('SENSITIVE','gemini'),mode==='ok'?0:1);
    assert.equal(requests.length,2);
    assert.deepEqual(requests[1],['/api/ai','POST',{question:'Test',mode:'connection_test',strategy:'gemini',context:{}},true]);
  }
});
