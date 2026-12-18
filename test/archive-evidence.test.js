'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {createEvidenceStore,matching}=require('../archive-evidence');
const {app}=require('../server');
const sheet=(v,name='Black carrot')=>({rows:[
  ['PRIVATE','black carrot'],['Ingredient','%'],[name,v],['Water',100-v],['Total',100]
]});
const sheets=[sheet(5),sheet(11),sheet(19)];
test('archive controls require ingredient matches in three distinct complete balanced patterns',()=>{
  let now=0;
  const store=createEvidenceStore(()=>now);
  const describe=items=>store.describe('Siyah havuç',items,'synthetic');
  assert.equal(describe([sheet(5),sheet(5,'Siyah havuç'),sheet(11)]),null);
  assert.equal(describe([sheet(5),sheet(11),{...sheet(19),rows_truncated:true}]),null);
  assert.equal(describe([sheet(5),sheet(11),sheet(19,'Paprika')]),null);
  assert.deepEqual(matching('siyah havuç şeker',sheets),[]);
  assert.deepEqual(matching('PRIVATE',sheets),[]);
  const current=describe(sheets),again=describe(sheets.slice().reverse());
  assert.equal(current.ref,again.ref);
  assert.notEqual(current.ticket,again.ticket);
  assert.equal(store.resolve(current.ticket,'paprika',{}),null);
  assert.equal(store.resolve(current.ticket,'siyah havuç',{}),null);
  assert.deepEqual(store.resolve(again.ticket,'black carrot',{}),current.checks);
  assert.equal(store.resolve(again.ticket,'black carrot',{}),null);
  const expired=describe(sheets);now+=900000;
  assert.equal(store.resolve(expired.ticket,'black carrot',{}),null);
});
test('consented AI checks exclude archive values, identifiers and untrusted text',async t=>{
  const old=process.env,local=global.fetch;
  process.env={...old,CHEMLAB_ARCHIVE_TOKEN:'archive-synthetic',CHEMLAB_ACCESS_TOKEN:'test-only',CHEMLAB_GEMINI_FREE_MODEL:'gemini-3.8-flash',CHEMLAB_GEMINI_RPM:'50',CHEMLAB_GEMINI_RPD:'100',CHEMLAB_OPENAI_RPM:'50',CHEMLAB_OPENAI_RPD:'100',GEMINI_API_KEY:'mock'};
  const server=app.listen(0,'127.0.0.1');
  t.after(()=>{process.env=old;global.fetch=local;server.close()});
  await new Promise(resolve=>server.once('listening',resolve));
  const inputs=[];
  global.fetch=async(url,opts={})=>{
    if(String(url).includes('chemlab-archive-search')){
      assert.equal(opts.redirect,'error');
      return Response.json(JSON.parse(opts.body).action==='status'?{}:{results:sheets});
    }
    if(opts.method!=='POST')return new Response('',{status:503});
    inputs.push(JSON.parse(opts.body).contents[0].parts[0].text);
    return Response.json({candidates:[{content:{parts:[{text:'{"answer":"synthetic"}'}]}}]});
  };
  const send=async(path,body)=>local('http://127.0.0.1:'+server.address().port+'/api/'+path,{
    method:'POST',headers:{Authorization:'Bearer test-only','Content-Type':'application/json'},body:JSON.stringify(body)});
  assert.equal((await send('archive',{action:'status'})).status,502);
  const {evidence}=await (await send('archive',{query:'siyah havuç'})).json();
  const ask=approvedArchiveRef=>send('ai',{question:'Siyah havuç',strategy:'gemini',
    context:{approvedArchiveRef,publicEngineeringChecks:['PRIVATE']}});
  assert.equal((await (await ask()).json()).archiveChecksApplied,false);
  assert.equal((await ask('forged')).status,409);
  assert.equal((await (await ask(evidence.ticket)).json()).archiveChecksApplied,true);
  assert.equal((await ask(evidence.ticket)).status,409);
  assert.equal(inputs.length,2);
  assert.ok(!inputs[0].includes('publicEngineeringChecks'));
  assert.ok(inputs[1].includes(evidence.checks[0]));
  for(const value of [evidence.ref,evidence.ticket,'PRIVATE','archive-synthetic','Ingredient','Total','Black carrot'])
    assert.ok(!inputs[1].includes(value));
});

