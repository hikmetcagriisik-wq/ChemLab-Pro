'use strict';
process.env.SUPABASE_URL='https://aaaaaaaaaaaaaaaaaaaa.supabase.co';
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
  process.env={...old,CHEMLAB_ARCHIVE_TOKEN:'archive-synthetic',CHEMLAB_ACCESS_TOKEN:'test-only',GEMINI_MODEL:'gemini-lab-test',CHEMLAB_GEMINI_FREE_MODEL:'gemini-lab-test',OPENAI_MODEL:'gpt-lab-test',CHEMLAB_GEMINI_RPM:'50',CHEMLAB_GEMINI_RPD:'100',CHEMLAB_OPENAI_RPM:'50',CHEMLAB_OPENAI_RPD:'100',GEMINI_API_KEY:'mock'};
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


test('caramel codes select one class and require a matching pigment form on that row',()=>{
  const {topics}=require('../technical-context');
  const {requestedForm}=require('../archive-evidence');
  const {role}=require('../public/role-profile');
  const codes=['E150a','E150b','E150c','E150d'];
  const pages=codes.map(code=>sheet(5,code+' powder'));
  for(const [i,code] of codes.entries()){
    const variant='E 150 '+code.at(-1).toUpperCase();
    assert.equal(role(variant),'pigment');
    assert.deepEqual(topics(variant),[code]);
    assert.equal(requestedForm('Karamel '+variant,'powder'),'powder');
    assert.deepEqual(matching('Caramel '+code,pages,'powder').map(m=>m.item),[pages[i]]);
    assert.deepEqual(matching(variant,pages).map(m=>m.item),[pages[i]]);
  }
  assert.equal(requestedForm('Karamel E150b / E150d','auto'),'ambiguous');
  for(const label of ['E150blue','ABCE150B','E150b2','E150Bözel','E150e'])
    assert.ok(!topics(label).some(t=>codes.includes(t)));
  assert.deepEqual(matching('E150b powder',[sheet(11,'E150b liquid concentrate'),
    sheet(5,'E150b/E150d powder'),sheet(5,'Caramel color powder')]),[]);
  const mixed={rows:[['Ingredient','%'],['Caramel color E150b',10],['Paprika powder',5],['Water',85],['Total',100]]};
  assert.deepEqual(matching('Karamel E150b powder',[mixed]),[]);
  const store=createEvidenceStore();
  const ticket=()=>store.describe('Karamel E150b powder',[5,11,19].map(n=>sheet(n,'E 150 B powder')),'synthetic').ticket;
  assert.equal(store.resolve(ticket(),'E150D powder',{}),null);
  assert.equal(store.resolve(ticket(),'E150b E150d powder',{}),null);
  assert.ok(store.resolve(ticket(),'E150B powder',{}));
});
test('class-specific archive summaries exclude other classes, titles, mixed labels and truncated rows even without a grade',async t=>{
  const old=process.env,local=global.fetch;
  process.env={...old,CHEMLAB_ARCHIVE_TOKEN:'archive-synthetic',CHEMLAB_ACCESS_TOKEN:'test-only'};
  delete process.env.CHEMLAB_ARCHIVE_VERIFIED_FILE;
  const server=app.listen(0,'127.0.0.1');
  t.after(()=>{process.env=old;global.fetch=local;server.close()});
  await new Promise(resolve=>server.once('listening',resolve));
  const wrong=[5,11,19].map(n=>sheet(n,'Caramel color E150d'));
  const right=[5,11,19].map(n=>sheet(n,'E150b powder'));
  const header=sheet(20,'Paprika');header.rows[0][1]='Caramel E150b';
  let results=[...wrong,header,{...right[0],rows_truncated:true},sheet(9,'E150a E150b')];
  global.fetch=async()=>Response.json({results});
  const search=async(query,pigmentForm='auto')=>local('http://127.0.0.1:'+server.address().port+'/api/archive',{
    method:'POST',headers:{Authorization:'Bearer test-only','Content-Type':'application/json'},
    body:JSON.stringify({query,pigmentForm,profile:{carrier:4,pigment:3}})});
  const none=await (await search('Karamel E150b')).json();
  assert.equal(none.count,0);
  assert.equal(none.evidence,null);
  assert.equal(none.similarity,'insufficient');
  results=[...wrong,...right];
  for(const grade of ['auto','powder']){
    const only=await (await search('Karamel E 150 B',grade)).json();
    assert.equal(only.count,3);
    assert.equal(only.caramelClass,'E150b');
    assert.ok(only.evidence);
    assert.ok(only.shared.includes('E150b'));
    assert.doesNotMatch(JSON.stringify(only),/E150d|PRIVATE/i);
  }
  assert.equal((await search('Karamel E150b E150c')).status,422);
});
