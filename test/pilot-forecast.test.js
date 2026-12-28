'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const R=require('../public/pilot-review'),{mergeBackup}=require('../public/factory-lab');
const at=i=>new Date(Date.UTC(2024,1,1,0,i)).toISOString();
const sample=(i,extra={},rows=[])=>R.register(rows,{v:1,id:'F'+i,at:at(i),scope:'synthetic',project:'P',revision:'R',mode:'idea',kg:2,
 candidate:'A',method:'SYN',sample:'S'+i,lot:'L',owner:'T',test:'SYN',metric:'ph',unit:'pH',low:3.2,high:3.5,
 expected:3.6,tolerance:0.1,reference:null,...extra});
const read=(x,i,value,uncertainty=0.02)=>R.observed(x,{id:'M'+i,at:at(i),value,uncertainty,owner:'LAB'});
const empty={version:1,records:[]};
test('a correct prediction outside the target still opens a deviation and a miss may meet the target',()=>{
 const a=sample(1),b=sample(3),one=read(a,2,3.68),two=read(b,4,3.3);
 const data=R.records({...empty,forecasts:[a,b],trials:[one,two]});
 assert.equal(data.issues.length,1);assert.equal(data.issues[0].first.id,one.id);
 const [g]=R.compareForecasts(data.rows,data.forecasts);
 assert.equal(g.inside,1);assert.equal(g.outside,1);
 assert.ok(Math.abs(g.mae-0.19)<1e-12);assert.ok(Math.abs(g.bias+0.11)<1e-12);
 assert.equal(g.items[0].y.state,'inside');assert.equal(g.items[0].state,'outside');
 assert.equal(g.referenceMae,null);
});
test('unknown uncertainty and overlap stay unclassified, pending contributes no point error',()=>{
 const a=sample(1),b=sample(3),c=sample(5);
 const [g]=R.compareForecasts([read(a,2,3.6,null),read(b,4,3.7)],[a,b,c]);
 assert.equal(g.n,2);assert.equal(g.pending,1);assert.equal(g.unknown,1);assert.equal(g.overlap,1);
 assert.equal(g.inside+g.outside,0);assert.equal(R.compareForecasts([],[a])[0].mae,null);
 const z=sample(7,{expected:0});assert.equal(R.compareForecasts([read(z,8,0.01)],[z])[0].inside,1);
});
test('previous measurement baseline is frozen and compared only on matching pairs',()=>{
 const a=sample(1),y=read(a,2,3.3),b=sample(3,{},[y]),z=read(b,4,3.55),c=sample(5,{},[y,z]);
 assert.equal(c.reference,z.id);
 const [g]=R.compareForecasts([z,y],[a,b,c]);
 assert.equal(g.paired,1);assert.ok(Math.abs(g.referenceMae-0.25)<1e-12);assert.ok(Math.abs(g.pairedMae-0.05)<1e-12);
 for(const extra of [{mode:'ai'},{project:'P2'},{revision:'R2'},{lot:'L2'},{test:'other'},{method:'other'},{kg:4},{low:3.1},{scope:'other'}]){
  const d=sample(7,extra,[y,z]);assert.equal(d.reference,null);
  assert.equal(R.compareForecasts([z,y],[a,b,c,d]).length,2);
 }
 assert.equal(sample(6,{},[{...z,retest:{}}]).reference,null);
});
test('no retrospective registration, forged observation, missing pair, future date or altered conditions',()=>{
 const a=sample(1),y=read(a,2,3.6);
 assert.throws(()=>sample(3,{sample:' s1 '},[y]));
 for(const change of [{id:'M9',forecastId:'bad'},{forecastId:undefined},{at:a.at},{lot:'other'},{mode:'local'},{method:'syn'},{high:3.6},{retest:{}}])
  assert.throws(()=>R.mergeForecasts([{...y,...change}],[a]));
 assert.throws(()=>R.mergeForecasts([y],[]));
 assert.throws(()=>R.mergeForecasts([y,{...y,id:'M9'}],[a]));
 for(const change of [{expected:null},{expected:-1},{unknown:1},{lot:''},{unit:'kg'},{tolerance:0},{tolerance:null},{at:'2099-01-01T00:00:00.000Z'}])
  assert.throws(()=>sample(3,change));
});
test('backup preserves previous trials, merging pending with completed is idempotent and conflicts are atomic',()=>{
 const a=sample(1),y=read(a,2,3.6),pending={...empty,forecasts:[a]},full={...pending,trials:[y]};
 assert.deepEqual(mergeBackup(empty,empty),empty);
 assert.deepEqual(mergeBackup(pending,full),full);assert.deepEqual(mergeBackup(full,full),full);
 assert.throws(()=>mergeBackup(pending,{...full,forecasts:[{...a,expected:3.3}]}));
 assert.throws(()=>mergeBackup(full,{...empty,forecasts:[sample(5,{sample:'s1'})]}));
 assert.throws(()=>mergeBackup(empty,{...empty,trials:[y]}));
 assert.throws(()=>mergeBackup(full,{...empty,forecasts:[{...sample(5),reference:'bad'}]}));
 assert.equal(pending.forecasts[0].expected,3.6);assert.equal(pending.trials,undefined);
});
