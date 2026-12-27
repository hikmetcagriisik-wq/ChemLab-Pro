'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {massPlan,mergeBackup}=require('../public/factory-lab');
const {append}=require('../public/projects');
const {profile,evaluate,compare,rebalance,mergeMachines}=require('../public/plant-profile');
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8);
const device={kind:'Kazan',code:'D1',minimum:70,capacity:120,litres:100,rate:500,setup:5,resolution:1,heat:80,pressure:1,speed:120};
const rows=[{name:'X',pct:8},{name:'Y',pct:40},{name:'Z',pct:52}];
const inputs=[{lot:'L1',price:4},{price:3},{price:1}];
const record={plan:massPlan(rows,{kg:250},inputs),inputs};
test('equal charges respect the stricter known limit, minimum, scale and declared operating constraints',()=>{
 const a=evaluate(device,record.plan,{density:1,heat:80});
 assert.equal(a.state,'candidate');assert.equal(a.count,3);near(a.charge,250/3);assert.equal(a.limit,'hacim');assert.equal(a.minutes,45);
 const b=evaluate(device,record.plan,{density:0.6,heat:81,speed:130,pressure:2});
 assert.equal(b.count,5);assert.equal(b.blocks.length,4);assert.equal(b.state,'blocked');
 const c=evaluate({...device,resolution:7000},record.plan,{density:1.3});
 assert.equal(c.limit,'kütle');assert.equal(c.blocks.length,1);
 assert.equal(evaluate(device,record.plan).state,'missing');
 assert.equal(evaluate({...device,rate:null},record.plan).minutes,null);
 assert.equal(evaluate({...device,capacity:null},record.plan).count,null);
 assert.equal(evaluate({...device,heat:null},record.plan,{heat:25,density:1}).state,'missing');
});
test('separate device types and rank only screened stations first',()=>{
 const list=[device,{...device,kind:'Terazi',code:'T'},{...device,code:'D2',minimum:110},{...device,code:'D3',capacity:250,litres:null}];
 assert.deepEqual(compare(list,'Kazan',record.plan,{density:1}).map(r=>r.machine.code),['D3','D1','D2']);
 assert.throws(()=>profile({...device,capacity:60}),/kapasite/);
 assert.throws(()=>profile({...device,rate:0}),/aralık/);
 assert.throws(()=>profile({...device,heat:Infinity}),/aralık/);
 assert.throws(()=>mergeMachines([device],[{...device,code:'d1',resolution:5}]),/farklı cihaz/);
 assert.equal(mergeMachines([device],list).length,4);
});
const check={type:'inspection',owner:'QA',date:'2026-10-10',metric:'X',specId:'S',certId:'C1',coaLot:'L1',
  specUnit:'%',labUnit:'%',specMethod:'M1',labMethod:'M1',low:'0',high:'100',measured:'25',sampleId:'s1',assayBasis:'wet'};
const other={...check,certId:'C2',sampleId:'s2',coaLot:'L2',assayBasis:'dry',measured:'50'};
const solids={...other,metric:'KM',specMethod:'KM1',labMethod:'KM1',assayBasis:'solids',measured:'40'};
function setup(a=check,b=other,c=solids){
  let p=append(null,{type:'brief',title:'Test',data:{brief:'Test'}},'brief');
  for(const i of [1,2])p=append(p,{type:'sample',code:'N'+i,lot:'L'+i,test:'pilot',owner:'QC',acceptance:'Test',briefId:'brief',due:'2027-01-10'},'s'+i);
  for(const [id,row] of [['a',a],['b',b],['c',c]])p=append(p,row,id);
  return p;
}

const project=setup(),day='2026-10-11';
const ctx={sourceId:'a',alternativeId:'b',alternativeSolids:'c',project:project.id,version:project.version,row:0,balance:1,
  bounds:{doseMin:5,doseMax:10,balanceMin:35,balanceMax:45},stock:26,price:2,owner:'QC',spec:'T1',expiry:'2027-01-01',production:day,approvals:[true,true,true,true]};
test('COA lot variant preserves mass, reference active and other rows without changing source inputs',()=>{
 const snapshot=JSON.stringify(record),r=rebalance(record,project,ctx,day);
 const plan=massPlan(r.next,{kg:250},r.updated);
 near(plan.weights[0].kg,25);near(plan.weights[0].activeKg,5);near(plan.weights[0].solidsKg,10);
 near(plan.weights[1].kg,95);near(plan.weights[2].kg,130);
 near(r.trace.remaining,1);near(r.trace.difference,-45);near(plan.material-record.plan.material,-45);
 assert.equal(r.updated[0].lot,'L2');assert.equal(JSON.stringify(record),snapshot);
 assert.equal(rebalance(record,project,{...ctx,price:null},day).trace.difference,null);
});
test('missing or unsafe evidence and stale COA cannot be substituted',()=>{
 for(const patch of [{alternativeSolids:null},{balance:0},{version:0},{bounds:null},{bounds:{...ctx.bounds,doseMax:9}},{bounds:{...ctx.bounds,balanceMin:39}},{project:'other'},{stock:24},{owner:''},{spec:''},
  {expiry:'2026-02-29'},{expiry:'2026-10-10'},{production:'2026-10-10'},{approvals:[true,true,false,true]}]){
  assert.throws(()=>rebalance(record,project,{...ctx,...patch},day));
 }
 for(const patch of [{lot:'L3'},{active:23}])assert.throws(()=>rebalance({...record,inputs:[{...inputs[0],...patch},...inputs.slice(1)]},project,ctx,day));
 const hold=append(project,{type:'issue',sampleId:'s2',kind:'separation',finding:'Test',containment:'Hold',owner:'QC',due:'2027-01-17'},'hold');
 assert.throws(()=>rebalance(record,hold,{...ctx,version:hold.version},day),/uygunsuzluk/);
 assert.throws(()=>rebalance(record,setup(check,{...other,specMethod:'M2',labMethod:'M2'}),ctx,day),/yöntemi/);
});

test('encrypted station backup is separated from project backups and revalidates device records',async()=>{
 const {encryptBook,decryptBook,decrypt,encrypt}=require('../public/projects');
 const pw='synthetic-backup-only',data={version:1,machines:[device],records:[]};
 await assert.rejects(encryptBook(data,'short'),/12/);
 const bytes=await encryptBook(data,pw);
 assert.deepEqual(await decryptBook(bytes,pw),data);
 const restored=mergeBackup({version:1,records:[]},await decryptBook(bytes,pw));
 assert.equal(restored.machines[0].capacity,120);
 assert.equal(mergeBackup(restored,data).machines.length,1);
 assert.throws(()=>mergeBackup(restored,{...data,machines:[{...device,capacity:160}]}),/farklı/);
 await assert.rejects(decrypt(bytes,pw),/proje/);
 await assert.rejects(decryptBook(await encrypt(project,pw),pw),/tesis/);
 await assert.rejects(decryptBook(bytes,pw+'2'),/açılamadı/);
 bytes[bytes.length-1]^=1;
 await assert.rejects(decryptBook(bytes,pw),/açılamadı/);
});
