
'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {append,replay,encrypt,decrypt}=require('../public/projects');
const {reconcile}=require('../public/project-sync');
const assay=require('../public/assay');
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' ≠ '+b);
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
const input={sourceId:'a',alternativeId:'b',alternativeSolids:'c',batch:100,amount:8,balance:40,target:250,origin:'manual'};
const action={type:'assay',assay:input,owner:'QC',confirmed:true};
test('dry basis is converted exactly once, scaling preserves active concentration and batch mass',()=>{
  const p=setup(),r=assay.plan(p.events,input);
  near(r.source.fraction,0.25);near(r.alternative.fraction,0.2);
  near(r.activeKg,5);near(r.replacementKg,25);near(r.balanceKg,95);near(r.otherKg,130);near(r.mgKg,20000);
  near(r.balanceKg+r.replacementKg+r.otherKg,250);
  const reverse=assay.plan(p.events,{...input,sourceId:'b',alternativeId:'a',sourceSolids:'c',alternativeSolids:null,batch:250,amount:25,balance:95,target:100});
  near(reverse.replacementKg,8);near(reverse.balanceKg,40);
});
test('unit conversion handles g/kg and mg/kg and never guesses optical strength',()=>{
  for(const [unit,measured] of [['g/kg','250'],['mg/kg','250000'],['% k/k','25,0']]){
    const p=setup({...check,specUnit:unit,labUnit:unit,measured,high:''});
    near(assay.plan(p.events,input).activeKg,5);
  }
  for(const patch of [{labUnit:'E1%',specUnit:'E1%'},{measured:'0'},{measured:'101',high:''},{measured:'< 5'}])
    assert.throws(()=>assay.plan(setup({...check,...patch}).events,input));
});
test('invalid assay balances, unrelated lots, methods, superseded and uncertain results cannot be used',()=>{
  const p=setup();
  for(const patch of [{alternativeSolids:null},{sourceSolids:'c'},{alternativeSolids:'a'},{amount:0},{balance:1},
    {batch:45},{target:-2},{amount:Infinity},{sourceId:'b'},{origin:'unknown'}])
    assert.throws(()=>assay.plan(p.events,{...input,...patch}));
  for(const patch of [{metric:'Y'},{specMethod:'M2',labMethod:'M2'},{coaLot:'X'},{assayBasis:null},{high:'49'}])
    assert.throws(()=>assay.plan(setup(check,{...other,...patch}).events,input));
  const wrong=setup(check,other,{...solids,sampleId:'s1',coaLot:'L1'});
  assert.throws(()=>assay.plan(wrong.events,input));
  assert.throws(()=>append(p,{...action,confirmed:false},'trial'));
  const changed=append(p,{...other,recheckOf:'b',reason:'Repeat',measured:'45'},'d');
  assert.throws(()=>assay.plan(changed.events,input));
});
test('an approved comparison replays the historical evidence, signals later changes and survives backup',async()=>{
  const p=setup();
  const saved=append(p,{...action,assay:{...input,privateNote:'PRIVATE',activeKg:999}},'trial');
  const later=append(saved,{...other,recheckOf:'b',reason:'Repeat',measured:'45'},'d');
  assert.doesNotMatch(JSON.stringify(saved),/PRIVATE|"activeKg"/);
  const report=assay.history(later.events,later.events.at(-2)).join(' ');
  assert.match(report,/25 kg.*95 kg/);assert.match(report,/yeniden/i);
  assert.deepEqual(replay(later),later);
  const password='synthetic-test-only';
  const restored=await decrypt(await encrypt(later,password),password);
  assert.deepEqual(reconcile(p,restored).pull,later);
  restored.events.at(-2).assay.alternativeId='d';
  assert.throws(()=>replay(restored));
});

test('open quality issues and a second out-of-spec property stop new plans and flag saved ones',()=>{
  const p=append(setup(),action,'trial');
  const issue=append(p,{type:'issue',sampleId:'s2',kind:'separation',finding:'Test',containment:'Hold',owner:'QC',due:'2027-01-17'},'hold');
  const bad=append(p,{...other,metric:'PH',assayBasis:null,high:'8'},'bad');
  for(const project of [issue,bad]){
    assert.throws(()=>append(project,action,'repeat'),/uygunsuzluk/);
    assert.match(assay.history(project.events,p.events.at(-1)).join(' '),/Yeniden/);
    assert.deepEqual(replay(project),project);
  }
});
test('independent lot scales conserve mass and active matter across dry and wet strengths',()=>{
  const {events}=setup();
  for(const batch of [0.25,100,1500])for(const target of [0.005,1,2000,50000])for(const share of [0.001,0.05,0.7]){
    const r=assay.plan(events,{...input,batch,amount:batch*share,balance:batch*0.2,target});
    near(r.otherKg+r.balanceKg+r.replacementKg,target);
    near(r.replacementKg*r.alternative.fraction,share*target*r.source.fraction);
    near(r.mgKg,share*250000);
  }
});

test('a late entry with an older inspection date requires clarification of both records',()=>{
  const late=append(setup(),{...check,certId:'OLD',date:'2026-10-01'},'late');
  for(const id of ['a','late'])assert.throws(()=>assay.plan(late.events,{...input,sourceId:id}));
  const fixed=append(late,{...check,recheckOf:'late',date:'2026-10-11',reason:'Repeat'},'new');
  near(assay.plan(fixed.events,{...input,sourceId:'new'}).activeKg,5);
});
test('a complete two-ingredient charge can use decimal masses without a negative residual',()=>{
  const r=assay.plan(setup().events,{...input,batch:0.3,amount:0.1,balance:0.2});
  assert.equal(r.otherKg,0);
  assert.throws(()=>assay.plan(setup().events,{...input,batch:0.3,amount:0.1,balance:0.200001}));
});

test('lot cost isolates changed inputs and derives the break-even price at equal active mass',()=>{
  const {events}=setup();
  const before=JSON.stringify(events);
  const estimate=(candidate,extra={})=>assay.cost(events,input,{source:10,candidate,balance:2,...extra});
  const r=estimate(9);
  near(r.reference,400);near(r.alternative,415);near(r.difference,15);
  near(r.perKg,0.06);near(r.perActive,3);near(r.breakEven,8.4);
  near(estimate(r.breakEven).difference,0);
  near(estimate(7).difference,-35);
  assert.equal(JSON.stringify(events),before);
  for(const patch of [{candidate:-1},{candidate:null},{source:NaN},{balance:undefined},{source:Number.MAX_VALUE}])
    assert.throws(()=>estimate(5,patch));
  assert.equal(estimate(0,{source:0,balance:0}).difference,0);
});
test('negative break-even shows that even a free candidate cannot offset the balancing ingredient',()=>{
  const {events}=setup();
  const reverse={...input,sourceId:'b',alternativeId:'a',sourceSolids:'c',alternativeSolids:null};
  const r=assay.cost(events,reverse,{source:1,candidate:0,balance:20});
  assert.equal(r.breakEven,null);
  assert.ok(r.difference>0);
  const newer=append(setup(),{...other,recheckOf:'b',reason:'Repeat'},'d');
  assert.throws(()=>assay.cost(newer.events,input,{source:1,candidate:0,balance:20}));
});
