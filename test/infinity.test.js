'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {once}=require('node:events');
const {createTask}=require('../expert-task');
const {prepare,mount}=require('../expert');
const {ROLES,selectRoles,runSpecialists}=require('../expert-specialists');
test('Tek talepte hedef parti ve proses alanları ayrılır, kullanıcı metni dışarı çıkmaz',()=>{
 const b=prepare({question:'Müşteri TESTPRIVATE, Berrak mor içecek, pH 3,4, 85 °C, 30 sn, 250 kg'});
 assert.deepEqual(b.known,{ph:3.4,temp:85,seconds:30,batchKg:250});
 assert.equal(b.basisKg,100);assert.equal(b.intent.phase,'water_solution');assert.equal(b.hints.commercialForm,undefined);
 assert.ok(!JSON.stringify(b).includes('TESTPRIVATE'));
 assert.equal(prepare({question:'10 kg hammadde ve 50 kg'}).known.batchKg,undefined);
 assert.ok(prepare({question:'O/W karotenoid emülsiyonu'}).terms.includes('carotenoid'));
});
test('Dinamik görevler dört gerçek panelde ele alınır, son panel kanıt ve önceki bulguları alır',async()=>{
 assert.ok(Object.keys(ROLES).length>=30);
 const b=prepare({question:'O/W karotenoid emülsiyonu, yeni ürün fikirleri, müşteri, ölçek büyütme'});
 const roles=selectRoles(b);for(const id of ['innovation','sales','scale','colour','colloids','emulsion','experiment','independent'])assert.ok(roles.includes(id),id);
 let requests=0;
 const r=await runSpecialists({brief:b,evidence:{sources:[]},call:async(_,body)=>{
  const p=JSON.parse(body);requests++;
  if(p.roles.some(r=>r.role==='independent'))assert.ok(p.previous.length>=10);
  return {answer:JSON.stringify({reviews:p.roles.map(({role})=>({role,findings:['bulgu'],limitations:'koşullu',tests:['deney'],sourceIds:['FAKE']}))})};
 }});
 assert.equal(r.completed,r.requested);assert.equal(requests,4);assert.ok(r.reviews.every(x=>!x.sourceIds.length));
});
test('Bağlantı ve kota hatası aynı görevde ek OpenAI çağrısı oluşturmaz',async()=>{
 for(const status of [401,403,429,503]){
  let n=0;const task=createTask(async()=>{n++;throw Object.assign(Error('PRIVATE'),{status})},'test-model');
  await assert.rejects(task.openai());await assert.rejects(task.openai());assert.equal(n,1);
  assert.equal(task.summary().calls[0].status,'http_'+status);
  assert.ok(!JSON.stringify(task.summary()).includes('PRIVATE'));
 }
});
test('Kullanım çağrı bazında, bilinmeyen tüketim ve maliyet boş',async()=>{
 const task=createTask(async()=>({answer:'PRIVATE',model:'model-test',usage:{input:100,output:0}}));
 task.progress('Araştırma');await task.openai();const a=task.summary();
 assert.equal(a.calls[0].model,'model-test');assert.equal(a.calls[0].output,0);assert.equal(a.calls[0].web,null);assert.equal(a.cost,null);
 assert.ok(!JSON.stringify(a).includes('PRIVATE'));
});
test('Bağlantı kopsa bile tek iş sürer, başkası iptal edemez, iptalden sonra geç yanıt alınmaz',async()=>{
 const app=require('express')();app.use(require('express').json());
 let n=0;
 mount(app,{auth:(req,res,next)=>req.get('authorization')==='Bearer synthetic'?next():res.sendStatus(401),
  limit:(req,res,next)=>next(),status:()=>({openai:true}),admit:()=>true,reserveProvider:()=>{},
  openai:async(_,body,{signal})=>{n++;await once(signal,'abort');return {answer:'{"answer":"late"}'}}});
 const srv=app.listen(0,'127.0.0.1');await once(srv,'listening');
 const call=(method,key='synthetic',id='1'.repeat(32))=>fetch('http://127.0.0.1:'+srv.address().port+'/api/expert'+(method==='GET'?'/status':''),{
  method,headers:{'X-Expert-Job':id,'Content-Type':'application/json',Authorization:'Bearer '+key},
  body:method==='POST'?JSON.stringify({mode:'openai',consult:true,question:'Karoten neden çökeliyor?'}):undefined});
 try{
  assert.equal((await call('POST')).status,202);assert.equal((await call('POST')).status,202);
  assert.equal((await call('DELETE','other')).status,401);
  assert.equal((await call('DELETE','synthetic','2'.repeat(32))).status,404);
  assert.equal((await call('GET')).status,202);
  assert.equal((await call('DELETE')).status,410);
  const r=await call('GET');assert.equal(r.status,410);assert.equal(r.headers.get('cache-control'),'private, no-store');
  const d=await r.json();assert.equal(d.code,'cancelled');assert.ok(!d.answer);assert.equal(n,1);
 }finally{srv.close();srv.closeAllConnections()}
});
