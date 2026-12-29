'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {prepare}=require('../expert');
const {runSpecialists}=require('../expert-specialists');
const {reviewTrials}=require('../public/pilot-review');
const fixture=require('../scripts/peer-fixture.cjs');
const context={mode:'idea',kg:250,project:'synthetic',revision:'v1',candidate:'A',scope:'pilot'};
async function review(change=()=>{}){
 const brief=prepare({question:'Mor içecek 250 kg'});
 return runSpecialists({brief,evidence:{sources:[]},call:async(_,body)=>{
  const q=JSON.parse(body);
  const reviews=q.roles.map(({role})=>({role,disposition:'test',tests:['Standard'],limitations:'Bekleniyor',...fixture(q,role)}));
  change(reviews[0]);
  return {answer:JSON.stringify({reviews})};
 }});
}
test('experiment links use exact pilot, version, source, scale and test without interpreting experimental success',async()=>{
 const panel=await review(),list=reviewTrials(panel,context);
 assert.equal(list.length,(panel.requested-2)*2);
 const sample={...context,test:list[0].test,v:1,id:'n1',at:new Date().toISOString(),metric:'ph',unit:'pH',
  value:3.4,low:3,high:4,uncertainty:null,state:'unknown',sample:'s1',method:'m',owner:'QA'};
 const foreign=Object.keys(context).map(key=>({...sample,[key]:key==='kg'?100:'other'}));
 const paired=reviewTrials(panel,context,[...foreign,{...sample,test:list[0].trial},sample]);
 assert.equal(paired[0].samples.length,1);
 assert.equal(paired[0].samples[0].state,'unknown');
 assert.ok(paired.slice(1).every(x=>!x.samples.length));
 assert.throws(()=>reviewTrials(panel,context,[{...sample,state:'inside'}]));
});
test('shared checks are listed once with both attributions',async()=>{
 const p=await review(x=>{if(x.checks)for(const r of x.checks)r.trial='Aynı deneyi bir kez yap.'});
 const list=reviewTrials(p,context);
 assert.equal(list.length,1);assert.equal(list[0].sources.length,(p.requested-2)*2);
});
test('punctuation in a proposed measurement must not collapse different doses',async()=>{
 const p=await review(x=>{
  if(x.checks)x.checks[0].trial=x.role==='independent'?'Ölçümü 1,5 g ile tekrarla.':'Ölçümü 15 g ile tekrarla.';
 });
 const list=reviewTrials(p,context);
 assert.equal(list.filter(x=>x.trial.startsWith('Ölçümü')).length,2);
});
test('no new trial suggestions for legacy, incomplete, unbound or blocked peer reviews',async()=>{
 const panel=await review();
 for(const patch of [p=>delete p.decision.peer.scope,p=>p.decision.peer.incomplete=true,
  p=>p.decision.peer.records.pop(),p=>p.decision.peer.records[0].audit.state='hold',
  p=>p.assessment.state='review',p=>p.decision.peer.records[0].reply.trial='Different trial']){
  const p=structuredClone(panel);patch(p);assert.deepEqual(reviewTrials(p,context),[]);
 }
 assert.deepEqual(reviewTrials(panel,{...context,mode:'local'}),[]);
});
