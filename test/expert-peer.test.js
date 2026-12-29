'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {runSpecialists}=require('../expert-specialists');
const fixture=require('../scripts/peer-fixture.cjs');
const brief={known:{ph:3.4},terms:['anthocyanin','beverage'],intent:{target:'colorant'},question:'PRIVATE'};
async function exercise(change=()=>{},panels=[]){
 const calls=[];
 const panel=await runSpecialists({brief,panels,evidence:{sources:[]},call:async(system,body)=>{
  const input=JSON.parse(body);
  calls.push(input);
  assert.doesNotMatch(body,/PRIVATE/);
  const reviews=input.roles.map(({role})=>({role,...fixture(input,role),tests:['Kontrol'],limitations:'Belirsiz',disposition:'test'}));
  change(reviews,input);
  return {answer:JSON.stringify({reviews})};
 }});
 return {calls,decision:panel.decision,panels};
}
test('individual audit finishes before coordination, with the same focus and both technical panels',async()=>{
 const {calls,decision,panels}=await exercise();
 assert.equal(calls.length,4);
 assert.deepEqual(calls[0].previous,[]);assert.deepEqual(calls[1].previous,[]);
 assert.equal(calls[2].previous.length,calls[0].roles.length+calls[1].roles.length);
 assert.deepEqual(calls[2].roles.map(r=>r.role),['independent']);
 assert.deepEqual(calls[3].roles.map(r=>r.role),['coordinator']);
 assert.deepEqual(calls[2].focus,calls[3].focus);
 const requested=calls[0].roles.concat(calls[1].roles).map(x=>x.role).sort();
 assert.ok(requested.length>6);
 assert.deepEqual(calls[3].previous.at(-1).peer.checks.map(x=>x.role).sort(),requested);
 assert.equal(decision.state,'test');assert.equal(decision.peer.paired,requested.length);
 assert.ok(decision.tests.some(t=>t.roles.includes('independent')));
 const resumed=await exercise(undefined,panels.slice(0,3));
 assert.deepEqual(resumed.calls,calls.slice(3));assert.deepEqual(resumed.decision,decision);
});
for(const side of ['coordinator','independent']){
 for(const kind of ['hold','missing','duplicate','wrong','copy','schema','oversized','inherit','extra']){
  test(side+' · '+kind,async()=>{
   const {decision}=await exercise((items,input)=>{
    const row=items.find(x=>x.role===side);
    if(!row)return;
    const c=row.checks[0];
    if(kind==='hold')c.state='hold';
    if(kind==='missing')delete row.checks;
    if(kind==='duplicate')row.checks.push(c);
    if(kind==='wrong')c.role='PRIVATE';
    if(kind==='copy')c.reason=row.checks[1].reason;
    if(kind==='schema')c.edits={dose:42};
    if(kind==='oversized')c.trial='x'.repeat(301);
    if(kind==='inherit')c.role='__proto__';
    if(kind==='extra')row.checks.push({...c,role:'fake',state:'hold'});
   });
   assert.equal(decision.state,['hold','extra'].includes(kind)?'hold':'review');
   assert.doesNotMatch(JSON.stringify(decision),/PRIVATE|__proto__|edits/);
  });
 }
}
test('discarding a duplicate review never silently removes its explicit stop',async()=>{
 const {decision}=await exercise(items=>{
  const row=items.find(x=>x.role==='process');
  if(row)items.push({...row,disposition:'hold'});
 });
 assert.equal(decision.state,'hold');
});
test('echoed approvals and same boilerplate do not pass as independent findings',async()=>{
 const {decision}=await exercise((items,q)=>{
  const x=items.find(x=>x.role==='coordinator');
  if(x)x.checks=q.previous.at(-1).peer.checks;
  if(items.length>1)items.forEach(x=>x.findings=['Tek tip tekrar']);
 });
 assert.equal(decision.state,'review');
 assert.ok(decision.gaps.some(x=>x.reason.includes('aynen')));
 assert.ok(decision.gaps.some(x=>x.reason.includes('birden fazla')));
});
