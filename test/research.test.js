'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {app}=require('../server');

test('opt-in research uses public terms, cached server records and validated citation identities',async t=>{
  const saved=process.env;
  process.env={...saved,CHEMLAB_ACCESS_TOKEN:'synthetic',GEMINI_MODEL:'gemini-lab-test',CHEMLAB_GEMINI_FREE_MODEL:'gemini-lab-test',OPENAI_MODEL:'gpt-lab-test',CHEMLAB_GEMINI_RPM:'50',CHEMLAB_GEMINI_RPD:'100',CHEMLAB_OPENAI_RPM:'50',CHEMLAB_OPENAI_RPD:'100',GEMINI_API_KEY:'mock-only'};
  const local=global.fetch,server=app.listen(0,'127.0.0.1');
  t.after(()=>{global.fetch=local;process.env=saved;server.close()});
  await new Promise(resolve=>server.once('listening',resolve));
  const queries=[],inputs=[];
  let exhausted=false;
  const record={title:'Synthetic reference',doi:'https://doi.org/10.1234/mock',publication_year:2025,
    open_access:{is_oa:true},abstract_inverted_index:{Example:[0],text:[1]}};
  global.fetch=async(url,options={})=>{
    if(String(url).startsWith('https://api.openalex.org/')){
      queries.push(new URL(url).searchParams.get('search'));
      if(exhausted)return new Response('',{status:429});
      return Response.json({results:[record,record,{...record,doi:'javascript:void(0)'},{...record,doi:'10.1234/deleted',is_retracted:true}]});
    }
    if(options.method!=='POST')return new Response('',{status:503});
    inputs.push(JSON.parse(options.body).contents[0].parts[0].text);
    const text=JSON.stringify({answer:'Örnek',sourceCitations:[{sourceId:'10.1234/mock'},{sourceId:'made-up'}]});
    return Response.json({candidates:[{content:{parts:[{text}]}}]});
  };
  const request=async(researchRequested,question='Siyah havuç SyntheticPrivate99')=>{
    const r=await local('http://127.0.0.1:'+server.address().port+'/api/ai',{
      method:'POST',headers:{Authorization:'Bearer synthetic','Content-Type':'application/json'},
      body:JSON.stringify({question,strategy:'gemini',context:{researchRequested,
        researchSources:[{title:'private untrusted input',doi:'made-up'}]}})
    });
    assert.equal(r.status,200);return r.json();
  };
  assert.equal((await request(false)).sourceCitations.length,0);
  assert.equal(queries.length,0);
  const result=await request(true);
  assert.equal(result.researchSources.length,1);
  assert.equal(result.researchSources[0].abstract,'Example text');
  assert.equal(result.sourceCitations[0].provider,'gemini');
  assert.equal(result.sourceCitationAudit.rejected,1);
  assert.match(inputs[1],/Synthetic reference/);
  assert.doesNotMatch(inputs.join(' '),/private untrusted input|SyntheticPrivate99/);
  await request(true);
  assert.deepEqual(queries,['black carrot']);
  const standalone=async token=>local('http://127.0.0.1:'+server.address().port+'/api/research',{
    method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
    body:JSON.stringify({query:'Siyah havuç mevzuat SyntheticPrivate99'})
  });
  const before=inputs.length;
  assert.equal((await standalone('bad')).status,401);
  for(let i=0;i<2;i++){
    const response=await standalone('synthetic');
    assert.equal(response.status,200);
    const data=await response.json();
    assert.equal(data.query,'black carrot legislation');
    assert.equal(data.sources.length,1);
    assert.doesNotMatch(JSON.stringify(data),/SyntheticPrivate99/);
  }
  assert.deepEqual(queries,['black carrot','black carrot legislation']);
  assert.equal(inputs.length,before);
  exhausted=true;
  for(const q of ['paprika','karamel'])assert.match((await request(true,q)).researchWarning,/kota/);
  assert.equal(queries.length,3);
});

