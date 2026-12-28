'use strict';
// Fixed artificial curves in arbitrary units. No operator data or provider calls.
const {analyze}=require('../public/process-curve.js');
const assert=require('node:assert/strict');
const prefix=[[0,10,null,null,null,null],[5,12,null,null,null,null],[10,14,null,null,null,null]];
const mean=list=>list.reduce((s,x)=>s+Math.abs(x),0)/list.length;
function evaluate(label,times){
 const history=[],base=[],selected=[];
 let corrected=0;
 for(const [i,time] of times.entries()){
  const run={project:'DEMO',revision:'R1',scope:'demo',batch:'demo-'+i,stage:'caramel',
   method:'test',route:'test',equipment:'test',kg:1,target:16,unit:'Yöntem birimi',metric:'strength',
   start:Date.UTC(2022,0,i+1),points:structuredClone(prefix),closed:false};
  // Predict before revealing the endpoint of this batch.
  const a=analyze(run,history);
  assert.equal(a.n,i);assert.equal(a.eta!==null,true);
  if(i<6)assert.equal(a.useHistory,false);
  if(i>=6){
   base.push(a.elapsed+a.baseline-time);
   selected.push(a.eta-time);
   if(a.useHistory)corrected++;
  }
  history.push({...run,closed:true,points:run.points.concat([[time,16,null,null,null,null]])});
 }
 const result={label,n:selected.length,corrected,linearMae:mean(base),selectedMae:mean(selected),maxAbs:Math.max(...selected.map(Math.abs))};
 console.log(JSON.stringify(result));
 return result;
}
const fixed=evaluate('fixed lag',Array(30).fill(16));
assert.equal(fixed.selectedMae,0);
assert.equal(fixed.corrected,24);
const equal=evaluate('linear',Array(30).fill(15));
assert.equal(equal.selectedMae,0);assert.equal(equal.corrected,0);
const shift=evaluate('unannounced change',[...Array(18).fill(16),...Array(12).fill(12)]);
// A change after the cutoff is indistinguishable from unchanged history at prediction time.
assert.equal(shift.maxAbs,4);
assert.equal(shift.corrected,14);
assert.ok(shift.selectedMae<shift.linearMae);
const alternating=evaluate('alternating',Array.from({length:30},(_,i)=>i%2?16:14));
assert.equal(alternating.selectedMae,1);
