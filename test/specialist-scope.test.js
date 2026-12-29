'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {prepare}=require('../expert');
const {selectRoles,runSpecialists,preview}=require('../expert-specialists');
const fixture=require('../scripts/peer-fixture.cjs');
for(const [question,expected,omitted] of [
 ['Mayonez',['emulsion','colloids','rheology','sensory','microbiology'],['drying']],
 ['Ketçap',['rheology','sensory','microbiology'],['emulsion','drying']],
 ['Tiramisu aromalı kuru karışım',['sensory'],['drying']],
 ['Spirulinayı sprey kurut',['encapsulation','drying','transfer','sustainability'],[]],
 ['Berrak mor içecek pH 3,4, 85 °C, 30 sn, 250 kg',['transfer','scale','colour','stability','analytical'],[]],
 ['Siyah havuç ekstraksiyonu',['extraction','transfer','analytical'],[]]
]){
 test('matrix and heat select technical reviews for '+question,()=>{
  const selected=selectRoles(prepare({question}));
  for(const role of expected)assert.ok(selected.includes(role),role);
  for(const role of omitted)assert.ok(!selected.includes(role),role);
 });
}
const brief=prepare({question:'Spirulinayı sprey kurut',consult:true,aim:'idea'});
async function work(change,panels=[]){
 const requests=[];
 const result=await runSpecialists({brief,panels,evidence:{sources:[]},call:async(_,body)=>{
  const input=JSON.parse(body);requests.push(input);
  const answer={reviews:input.roles.map(({role})=>({role,disposition:'test',tests:['Kontrol'],limitations:'Açık',...fixture(input,role)}))};
  change?.(answer,input);
  return {answer:JSON.stringify(answer)};
 }});
 return {result,requests,panels};
}
test('all assigned technical roles reach both reviewers without extra calls and in preview',async()=>{
 const {result,requests,panels}=await work();
 const p=preview(brief,true,{CHEMLAB_FACTORY_RD:'true',CHEMLAB_SPECIALIST_AGENTS:'true'});
 assert.equal(p.maxCalls,5);assert.equal(requests.length,4);
 const peer=result.decision.peer;
 assert.equal(p.peerTargets,peer.requested);assert.equal(peer.requested,result.requested-2);
 assert.equal(peer.paired,peer.requested);assert.deepEqual(peer.missing,[]);
 assert.equal(result.assessment.state,'test');
 assert.deepEqual(requests[2].focus,requests[3].focus);
 assert.ok(peer.records.some(x=>x.role==='transfer'&&x.reply&&x.audit));
 const next=await work(null,panels.slice(0,3));
 assert.equal(next.requests.length,1);assert.deepEqual(next.result.decision,result.decision);
});
test('previously skipped process findings stop synthesis even with a positive coordinator',async()=>{
 const {result}=await work(({reviews})=>{
  const audit=reviews.find(x=>x.role==='independent');
  if(audit)audit.checks.find(x=>x.role==='encapsulation').state='hold';
 });
 assert.equal(result.assessment.state,'hold');
 assert.ok(result.decision.holds.some(h=>h.roles.includes('encapsulation')));
});
test('missing first panel roles and dropped peer checks count against the requested scope',async()=>{
 const {result}=await work(answer=>{
  answer.reviews=answer.reviews.filter(x=>x.role!=='sustainability');
  const lead=answer.reviews.find(x=>x.role==='coordinator');
  if(lead)lead.checks=lead.checks.filter(x=>x.role!=='transfer');
 });
 const peer=result.decision.peer;
 assert.equal(peer.requested,result.requested-2);assert.equal(peer.paired,peer.requested-2);
 assert.deepEqual(peer.missing,['sustainability']);assert.ok(peer.incomplete);
 assert.equal(result.assessment.state,'review');
});
test('unexpected fields and truncated findings never pass silently to synthesis',async()=>{
 for(const change of [a=>a.patch='PRIVATE',a=>a.reviews[0].html='PRIVATE',a=>a.reviews[0].tests=Array(5).fill('t')]){
  const {result}=await work((a,q)=>{if(!q.focus)change(a)});
  assert.equal(result.assessment.state,'review');
  assert.doesNotMatch(JSON.stringify(result),/PRIVATE/);
 }
});
