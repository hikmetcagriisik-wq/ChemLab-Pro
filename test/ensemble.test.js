'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {app,validateProductRecipe}=require('../server');

const makeRecipe=(percent=5)=>({
  productFamily:'sauce',batchKg:900,
  ingredients:[{name:'Su',percent:95},{name:'Püre',percent}]
});

test('every alternative must balance and use numeric percentages',()=>{
  for(const pct of [4.99,5.01,[5],true,'5 kg','0x5']){
    assert.equal(validateProductRecipe(makeRecipe(pct)).validation.status,'needs_data');
  }
  assert.equal(validateProductRecipe(makeRecipe('5,0')).validation.totalPercent,100);
});

test('mock joint review has a two POST limit, identical safe inputs and no hidden repair calls',async t=>{
  const saved=process.env;
  process.env={...saved,OPENAI_API_KEY:'mock-openai',CHEMLAB_GEMINI_FREE_MODEL:'gemini-3.8-flash',CHEMLAB_GEMINI_RPM:'50',CHEMLAB_GEMINI_RPD:'100',CHEMLAB_OPENAI_RPM:'50',CHEMLAB_OPENAI_RPD:'100',GEMINI_API_KEY:'mock-google',
    CHEMLAB_ACCESS_TOKEN:'local-test',CHEMLAB_OPENAI_ENABLED:'true'};
  const local=global.fetch;
  const server=app.listen(0,'127.0.0.1');
  t.after(()=>{global.fetch=local;process.env=saved;server.close()});
  await new Promise(resolve=>server.once('listening',resolve));
  const calls=[];
  let probe=false;
  let conflict=true,pct=5,error=0;
  global.fetch=async(url,options={})=>{
    if(options.method!=='POST')return new Response('',{status:503});
    const gemini=url.includes('generativelanguage.googleapis.com');
    const body=JSON.parse(options.body);
    calls.push({url,options,input:gemini?body.contents[0].parts[0].text:body.input[1].content[0].text});
    if(probe){
      assert.equal(body.max_output_tokens??body.generationConfig.maxOutputTokens,512);
      const ok='{"answer":"OK"}';
      return Response.json(gemini?{candidates:[{content:{parts:[{text:ok}]}}]}:{output_text:ok});
    }
    if(error&&gemini)return new Response('',{status:error});
    const text=JSON.stringify({
      answer:'Pilot değerlendirmesi gerekli.',
      productDesign:{productFamily:'sauce',targetBase:gemini&&conflict?'oil':'water',targetBatchKg:900},
      productRecipe:makeRecipe(pct)
    });
    return Response.json(gemini?{candidates:[{content:{parts:[{text}]},finishReason:'STOP'}]}:{status:'completed',output_text:text});
  };
  async function ask(strategy='ensemble',extra=''){
    calls.length=0;
    const r=await local('http://127.0.0.1:'+server.address().port+'/api/ai',{
      method:'POST',headers:{Authorization:'Bearer local-test','Content-Type':'application/json'},
      body:JSON.stringify({strategy,mode:probe?'connection_test':'food',question:'Domates sosu deneme SyntheticPrivate99 '+extra,
        context:{food:{customer:'SyntheticPrivate99',price:99999}}})
    });
    return {status:r.status,...await r.json()};
  }
  const mismatch=await ask();
  assert.equal(mismatch.status,200);
  assert.equal(calls.length,2);
  assert.equal(calls[0].input,calls[1].input);
  assert.doesNotMatch(calls[0].input,/SyntheticPrivate99|99999/);
  assert.ok(calls.every(c=>c.options.redirect==='error'&&!c.url.includes('mock-google')));
  assert.ok(calls.some(c=>c.options.headers['x-goog-api-key']==='mock-google'));
  assert.equal(mismatch.technicalAudit.aiReviewer.status,'block');
  assert.match(mismatch.answer,/Faz farklı/);
  assert.equal(mismatch.productRecipe,null);
  conflict=false;
  const agreed=await ask();
  assert.equal(agreed.productRecipe.batchKg,null);
  assert.equal(agreed.productDesign.targetBatchKg,null);
  assert.equal(calls.length,2);
  pct=4;
  const invalid=await ask('ensemble','Parti 10 kg');
  assert.equal(invalid.productRecipe,null);
  assert.equal(calls.length,2);
  probe=true;
  assert.equal((await ask()).answer,'OK');
  assert.equal(calls.length,2);
  assert.ok(calls.every(c=>c.input==='{"answer":"OK"}'));
  probe=false;
  error=503;
  assert.equal((await ask('gemini')).status,502);
  assert.equal(calls.length,1);
  error=429;
  assert.equal((await ask('gemini')).status,429);
  assert.equal(calls.length,1);
  assert.equal((await ask()).status,429);
  assert.equal(calls.length,0);
});

