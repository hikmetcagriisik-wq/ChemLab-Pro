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
  let pages=sheets,upstream;
  global.fetch=async(url,opts={})=>{
    if(String(url).includes('chemlab-archive-search')){
      upstream=JSON.parse(opts.body);
      assert.equal(opts.redirect,'error');
      return Response.json(JSON.parse(opts.body).action==='status'?{}:{results:pages});
    }
    if(opts.method!=='POST')return new Response('',{status:503});
    inputs.push(JSON.parse(opts.body).contents[0].parts[0].text);
    return Response.json({candidates:[{content:{parts:[{text:'{"answer":"synthetic"}'}]}}]});
  };
  const send=async(path,body)=>local('http://127.0.0.1:'+server.address().port+'/api/'+path,{
    method:'POST',headers:{Authorization:'Bearer test-only','Content-Type':'application/json'},body:JSON.stringify(body)});
  assert.equal((await send('archive',{action:'status'})).status,502);
  const {evidence}=await (await send('archive',{query:'siyah havuç'})).json();
  pages=[5,11,19].map(v=>sheet(v,'Black carrot liquid concentrate'));
  const query='siyah havuç toz içecek';
  const specific=await (await send('archive',{query,pigmentForm:'liquid concentrate'})).json();
  assert.deepEqual(upstream,{action:'search',limit:8,query:'siyah havuç black carrot sıvı konsantre liquid concentrate içecek beverage'});
  assert.equal(specific.count,3);
  assert.equal(specific.pigmentForm,'liquid concentrate');
  assert.ok(specific.evidence);
  assert.equal((await (await send('archive',{query,pigmentForm:'auto'})).json()).count,0);
  for(const args of [{query,pigmentForm:'private'},{query:'şeker',pigmentForm:'powder'},
      {query:'paprika siyah havuç',pigmentForm:'powder'}])
    assert.equal((await send('archive',args)).status,422);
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



test('commercial grades must belong to the requested pigment row and follow the ticket',()=>{
  const store=createEvidenceStore();
  for(const [tr,en] of [['sıvı konsantresi','liquid concentrate'],['ekstrakt tozu','extract powder'],
    ['tozu','powder'],['ekstrakt','extract'],['oleoresin','oleoresin']]){
    const query='Siyah havuç '+tr;
    const items=[5,11,19].map(v=>sheet(v,'Black carrot '+en));
    assert.equal(matching(query,sheets).length,0);
    const ticket=()=>store.describe(query,items,'test').ticket;
    assert.ok(store.resolve(ticket(),'black carrot '+en,{}));
    assert.equal(store.resolve(ticket(),'black carrot',{}),null);
    assert.equal(store.resolve(ticket(),'black carrot '+(en==='powder'?'extract powder':'powder'),{}),null);
  }
  const mixed=sheet(20,'Black carrot liquid concentrate');
  mixed.rows.splice(3,1,['Paprika powder',10],['Water',70]);
  assert.equal(matching('siyah havuç tozu',[mixed]).length,0);
  assert.equal(matching('paprika powder',[mixed]).length,1);
  assert.equal(matching('black carrot powder',[sheet(20,'Black carrot extract powder')]).length,0);
  assert.equal(matching('black carrot liquid powder',[sheet(20,'Black carrot liquid powder')]).length,0);
});

