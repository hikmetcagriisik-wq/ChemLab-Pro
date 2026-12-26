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

const {massPlan,experiment,estimate,parseSeries,csv}=require('../public/factory-lab');
test('Besleme, aktif, şarj, net maliyet ve kg–g dönüşümü',()=>{
 const rows=[{name:'A',pct:20},{name:'Su',pct:80}];
 const x=massPlan(rows,{kg:100,capacity:45,litres:40,density:1,moisture:5},[{solids:50,active:2},{solids:0,active:0}]);
 assert.equal(x.charges,3);assert.equal(x.solidsKg,10);assert.ok(Math.abs(x.powderKg-10.5263158)<1e-6);assert.equal(x.recovery,null);
 assert.equal(x.activeKg,.4);assert.equal(x.weights[0].g,20000);assert.equal(x.unitCost,null);
 const r=massPlan(rows,{kg:20,litres:5,net:16,tariff:2,water:32,energy:8,extra:0},[{price:4},{price:0}]);
 assert.equal(r.charges,null);assert.equal(r.unitCost,2);assert.equal(r.waterLKg,2);assert.equal(r.energyKwhKg,.5);
 assert.throws(()=>massPlan(rows,{kg:-50}));assert.throws(()=>massPlan(rows,{kg:20},[{solids:101}]));
 assert.throws(()=>massPlan([{name:'A',pct:99}],{kg:10}));
 assert.match(csv(massPlan([{name:'=BAD()',pct:100}],{kg:1})),/"'=BAD/);
});
test('Geçmiş eğride veri sızıntısı olmadan geriye dönük hata ve güvenli ufuk',()=>{
 const data=parseSeries('dakika;değer\n0;10,0\n5;12\n10;14');
 const r=estimate(data,16,[[...data,[16,16]]]);
 assert.equal(r.remaining,5);assert.equal(r.mae,1);assert.equal(r.count,1);
 assert.equal(estimate(data,16).mae,null);
 assert.throws(()=>estimate(data,20));assert.throws(()=>estimate([[0,1],[2,2],[5,2]],3));
 assert.throws(()=>parseSeries('0;1;5'));assert.throws(()=>parseSeries('0;=1+1'));
});
test('İki düzeyli faktöriyel deneyde ana etki ve etkileşim birbirinden ayrılır',()=>{
 const x=experiment([1,1,4,4,2,2,5,5]);
 assert.deepEqual(x.effects,{A:3,B:1,AB:0});assert.equal(x.repeat,0);
 assert.throws(()=>experiment([1,null]));assert.throws(()=>experiment([1,1,1,1,1,1,1,null]));
});

test('429 açıklaması yalnız doğrulanabilen sağlayıcı koduna göre ayrılır',()=>{
 const {limitReason}=require('../expert-task');
 for(const code of ['credit_balance_exhausted','insufficient_quota','organization_spend_limit_exceeded'])assert.equal(limitReason({error:{code}}),'CREDIT_LIMIT');
 for(const code of ['rate_limit_exceeded','slow_down'])assert.equal(limitReason({error:{code}}),'RATE_LIMIT');
 assert.equal(limitReason(null),'LIMIT_UNKNOWN');assert.equal(limitReason({error:{message:'API billing'}}),'LIMIT_UNKNOWN');
});
test('E kodsuz parlatıcı mumlu pilot önermez, belge olmadan tartıma açmaz',()=>{
 const rd=require('../public/rd-engine');
 const list=rd.rankedOptions(rd.localReport(rd.intent('E kodsuz parlatıcı')));
 assert.equal(list.length,1);assert.equal(list[0].selectable,false);
 assert.match(list[0].why,/belge/);assert.ok(list[0].f.rows.every(r=>!/mum|wax/i.test(r.name)));
});
test('Tesis geri yüklemesi oranları yeniden hesaplar ve değiştirilmiş yedeği reddeder',()=>{
 const {mergeBackup}=require('../public/factory-lab');
 const base={version:1,records:[]},config={kg:20},inputs=[{price:4}];
 const plan=massPlan([{name:'Yağ',pct:100,form:'sıvı'}],config,inputs);
 const incoming={version:1,records:[{version:1,config,inputs,plan,status:'pilot',candidate:'Pilot',scope:'test',at:new Date().toISOString()}]};
 const result=mergeBackup(base,incoming);
 assert.equal(mergeBackup(result,incoming).records.length,1);
 const broken=structuredClone(incoming);broken.records[0].plan.kg=12;
 assert.throws(()=>mergeBackup(result,broken));
 assert.equal(result.records[0].plan.kg,20);assert.equal(base.records.length,0);
});
