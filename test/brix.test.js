
'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {brix}=require('../public/engineering');
const {append,replay,evidenceLines,encrypt,decrypt}=require('../public/projects');
const {reconcile}=require('../public/project-sync');
const feed={basis:'sucrose',method:'REF-1',mass:75,start:40,target:20,confirmed:true};
test('Brix dilution and concentration conserve sucrose equivalent without estimating total solids',()=>{
  const plan=brix(feed);
  assert.equal(plan.change,75);assert.equal(plan.finalMass,150);assert.equal(plan.equivalent,30);
  assert.equal(plan.observed,null);assert.equal(plan.solids,undefined);
  for(const mass of [1,50,120.45])for(const start of [5.6,16,40,60])for(const target of [6.4,16,53]){
    const a=brix({...feed,mass,start,target});
    const b=brix({...feed,mass:a.finalMass,start:target,target:start});
    assert.ok(Math.abs(b.finalMass-mass)<1e-10);
    assert.ok(Math.abs(a.change+b.change)<1e-10);
    if(start===target)assert.equal(a.change,0);
  }
});
test('apparent extract Brix keeps observed endpoint separate from theory',()=>{
  const x=brix({...feed,basis:'extract',mass:10,start:15,target:30,actualMass:4,actualBrix:32});
  assert.equal(x.change,-5);assert.equal(x.finalMass,5);
  assert.equal(x.observed.offset,2);assert.equal(x.observed.massGap,-1);
  assert.ok(Math.abs(x.observed.equivalentGap+0.22)<1e-10);
  assert.equal(brix({...feed,actualMass:130,actualBrix:0}).observed.equivalentGap,-30);
});
test('require an aqueous method, common basis and complete measured pairs',()=>{
  for(const patch of [{method:''},{method:' '.repeat(90)},{confirmed:false},{basis:'oil'},{target:100},{start:0},
    {target:-1},{mass:-1},{mass:Infinity},{actualMass:1},{actualBrix:10},{actualMass:0,actualBrix:30},
    {start:2,target:Number.MIN_VALUE},{actualMass:5,actualBrix:101}])assert.throws(()=>brix({...feed,...patch}));
});
test('project Brix note is scoped to a sample, revalidated after backup and restricted to known values',async()=>{
  const p=append(null,{type:'brief',title:'Pilot',data:{brief:'Trial'}},'a');
  const base=append(p,{type:'sample',code:'N',lot:'L',test:'pilot',owner:'QC',acceptance:'Test',briefId:'a',due:'2027-01-10'},'b');
  const action={type:'reference',briefId:'a',owner:'QC',sampleId:'b',note:{category:'brix',input:{...feed,basis:'extract',private:'PRIVATE',finalMass:999}}};
  const saved=append(base,action,'c');
  assert.throws(()=>append(base,{...action,sampleId:'missing'},'d'));
  assert.throws(()=>append(saved,action,'d'));
  assert.doesNotMatch(JSON.stringify(saved.events.at(-1).note),/PRIVATE|999/);
  assert.match(evidenceLines(saved.events.at(-1).note).join(' '),/Brix.*150 kg.*75 kg.*kuru madde/);
  const password='synthetic-password';
  const restored=await decrypt(await encrypt(saved,password),password);
  assert.deepEqual(reconcile(base,restored).pull,saved);
  restored.events.at(-1).note.input.mass=-5;
  assert.throws(()=>replay(restored));
});
