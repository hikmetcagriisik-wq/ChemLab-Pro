'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const R=require('../public/pilot-review'),L=R.reference,{mergeBackup}=require('../public/factory-lab');
const at=n=>new Date(Date.UTC(2025,0,n)).toISOString();
const sample=(n,extra={})=>{
 const x={v:1,id:'T'+n,at:at(n),mode:'idea',scope:'SYN',candidate:'C',kg:10,project:'P',revision:'R',metric:'ph',unit:'pH',
  method:'M',test:'T',lot:'L1',sample:'S'+n,owner:'Lab',low:3.2,high:3.6,value:3.4,uncertainty:.05,...extra};
 return {...x,state:R.measure(x)};
};
const trials=[sample(1),sample(2,{value:3.45})],empty={version:1,records:[]};
const e={id:'D',v:1,action:'adopt',at:at(3),owner:'QC',level:'lab',reason:'SYN',document:'LAB1',trials:['T1','T2']};
const w={id:'W',v:1,action:'withdraw',at:at(7),owner:'QA',source:'D',reason:'SYN'};
const stored={...empty,trials,lotReferences:[e]};
const review=data=>R.records(data).references.reviews[0];
const ctx={...trials[0],mode:'local',project:'P2',revision:'R2'};
const input={id:'T4',at:at(4),lot:'L2',owner:'Lab2',sample:'S4',value:3.56,uncertainty:.01};
const ref=review(stored),linked=L.follow(ref,ctx,input);
test('project, revision and lot isolate first readings in both summaries and reference eligibility',()=>{
 for(const props of [{project:'P2'},{revision:'R2'},{lot:'L2'},{method:'M2'},{mode:'ai'},{candidate:'B'},{low:3.18},{test:'other'}]){
  const rows=[sample(1),sample(2,props)];
  assert.equal(R.performance(rows).length,2); assert.equal(R.stats(rows,'SYN',10).groups.length,2);
  assert.equal(L.scan(rows,[]).groups.some(g=>g.eligible),false);
  assert.throws(()=>R.records({...stored,trials:rows}));
 }
 assert.equal(L.scan(trials,[]).groups[0].eligible,true);
 assert.equal(L.scan(trials,[]).reviews.length,0);
});
test('cannot adopt a single, unidentified, ambiguous, repeated or duplicate reading',()=>{
 for(const patch of [{lot:undefined},{value:3.6},{uncertainty:null},{sample:' s1 '},{value:4}]){
  assert.throws(()=>review({...stored,trials:[sample(1),sample(2,patch)]}));
 }
 for(const change of [{level:'AI'},{trials:['T1']},{trials:['T1','T1']},{trials:['T1','X']},{extra:true},{at:at(1)},{owner:' '},{document:''}]){
  assert.throws(()=>review({...stored,lotReferences:[{...e,...change}]}));
 }
 const fail=sample(0,{value:4}),again=sample(2,{retest:{priorId:fail.id,factor:'lot',change:'SYN'}});
 assert.throws(()=>review({...stored,trials:[fail,sample(1),again]}));
});
test('new lot copies protocol, never measurement or identity, and reports uncertainty separately from compliance',()=>{
 assert.equal(linked.method,'M');assert.equal(linked.value,3.56);assert.equal(linked.state,'inside');
 assert.equal(linked.referenceId,'D');assert.equal(linked.mode,'local');assert.equal(linked.project,'P2');assert.equal(linked.revision,'R2');
 assert.equal(review({...stored,trials:[...trials,linked]}).links.length,1);
 const x=L.compare(ref,linked);assert.equal(x.position,'above');assert.ok(Math.abs(x.low-.05)<1e-10);
 assert.equal(L.compare(ref,{...linked,value:3.29}).position,'below');
 assert.equal(L.compare(ref,{...linked,value:3.51}).position,'overlap');
 assert.equal(L.compare(ref,{...linked,uncertainty:null}).position,'unknown');
 for(const patch of [{kg:20},{scope:'changed'},{candidate:'other'}])assert.throws(()=>L.follow(ref,{...ctx,...patch},input));
 for(const patch of [{lot:' l1 '},{lot:''},{value:null}])assert.throws(()=>L.follow(ref,ctx,{...input,...patch}));
});
test('any new source reading or open deviation suspends further reuse without deleting the trail',()=>{
 for(const patch of [{},{uncertainty:null},{value:4,lot:'L2'}]){
  const r=review({...stored,trials:[...trials,linked,sample(5,patch)]});
  assert.equal(r.status,patch.value?'held':'changed');assert.equal(r.links.length,1);
  assert.throws(()=>L.follow(r,ctx,input));
 }
 const r=review({...stored,trials:[...trials,linked],lotReferences:[e,w]});
 assert.equal(r.status,'withdrawn');assert.equal(r.links.length,1);assert.throws(()=>L.follow(r,ctx,input));
});
test('backup validates links, conflicts, timing, and origin with no orphan withdrawal',()=>{
 const full=mergeBackup(stored,{...empty,trials:[linked],lotReferences:[w]});
 assert.deepEqual(mergeBackup(full,full),full);assert.equal(review(full).links.length,1);
 assert.throws(()=>mergeBackup(empty,{...empty,trials:[linked]}));
 assert.throws(()=>mergeBackup(stored,{...empty,lotReferences:[{...e,document:'different'}]}));
 assert.throws(()=>mergeBackup(empty,{...empty,lotReferences:[w]}));
 assert.throws(()=>mergeBackup(stored,{...empty,lotReferences:[{...e,id:'X'}]}));
 for(const patch of [{at:at(2)},{at:at(8)},{kg:9},{mode:'fake'},{method:'bad'},{lot:'L1'},{referenceId:'bad'},{high:4},{test:'other'},{sample:'s1'}])
  assert.throws(()=>mergeBackup(empty,{...full,trials:[...trials,{...linked,...patch}]}));
 assert.equal(review(stored).status,'active');
});
