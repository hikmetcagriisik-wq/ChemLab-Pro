'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {prepare}=require('../expert'),{runSpecialists,ROLES}=require('../expert-specialists');
const {assessment}=require('../expert-decisions'),{checkpoint}=require('../expert-journal');
const rd=require('../public/rd-engine'),fixture=require('../scripts/peer-fixture.cjs');
const brief=prepare({question:'Berrak mor içecek pH 3,4, 85 °C, 30 sn, 250 kg'});
async function exercise(adjust=()=>{},parallel=false){
 const snapshots=[],calls=[];
 const result=await runSpecialists({brief,evidence:{sources:[]},checkpoint:s=>snapshots.push(checkpoint({specialists:s})),
  ...(parallel?{reservePair:()=>{}}:{}),
  call:async(_,json)=>{
   const data=JSON.parse(json);calls.push(data);
   const rows=data.roles.map(({role})=>({role,...fixture(data,role),disposition:'test',tests:['Sınama'],limitations:'Ölçülmedi'}));
   adjust(rows);
   return {answer:JSON.stringify({reviews:rows})};
  }});
 assert.equal(calls.length,4);
 return {result,snapshots,final:checkpoint({specialists:result})};
}
test('every selected role has one outcome, independent of the number of calls',async()=>{
 const {result,snapshots,final}=await exercise(undefined,true);
 const a=result.assessment;
 assert.equal(a.state,'test');assert.equal(a.test,result.requested);
 assert.equal(new Set(a.roles.map(x=>x.label)).size,result.requested);
 assert.equal(a.received,a.requested);assert.equal(a.stopped+a.review+a.pending+a.missing,0);
 assert.deepEqual(final.assessment,a);
 assert.equal(snapshots[1].assessment.pending,2);assert.equal(snapshots[1].assessment.state,'partial');
 assert.deepEqual([...new Set(a.roles.map(r=>r.panel))],[0,1,2,3]);
});
test('conflicting boundaries and an out-of-bounds target survive a partial record without doses',async()=>{
 for(const conflict of [true,false]){
  const {snapshots,final}=await exercise(rows=>{
   for(const row of rows){
    if(row.role==='process'||conflict&&row.role==='chemistry'){
     const low=row.role==='process'?5.123456:3;
     row.ranges=[{metric:'ph',stage:'application',unit:'pH',kind:'boundary',low,high:low+1}];
    }
   }
  });
  for(const snap of [snapshots[1],snapshots[2],final]){
   const a=snap.assessment;assert.equal(a.state,'hold');
   assert.equal(a.conflicts[0].kind,conflict?'conflict':'outside');assert.equal(a.stopped,conflict?2:1);
   assert.equal(snap.reviews.filter(r=>r.stop).length,a.stopped);
   assert.doesNotMatch(JSON.stringify(snap),/5\.123456|6\.123456|"rows"|"ranges"/);
  }
 }
});
test('a duplicate stop is retained under the correct role even with no valid note',async()=>{
 const {snapshots,final}=await exercise(rows=>{
  if(rows.some(x=>x.role==='safety'))rows.push({role:'safety',disposition:'hold',reason:'PRIVATE'});
 });
 for(const snap of [snapshots[1],final]){
  const a=snap.assessment;
  assert.equal(a.state,'hold');assert.equal(a.stopped,1);
  assert.deepEqual(a.roles.filter(r=>r.state==='hold'),[{label:ROLES.safety[0],panel:1,received:false,state:'hold'}]);
  assert.doesNotMatch(JSON.stringify(snap),/PRIVATE/);
 }
});
test('unverified citations are a review gap even when every specialist answered',async()=>{
 const {result}=await exercise(rows=>{for(const r of rows)if(r.role==='archive')r.sourceIds=['FAKE']});
 const a=result.assessment;
 assert.equal(a.received,a.requested);assert.equal(a.state,'review');assert.equal(a.review,1);
 assert.equal(a.roles.find(r=>r.state==='review').label,ROLES.archive[0]);
});
test('untrusted labels or conflict text cannot be copied into role status',()=>{
 const x=assessment({plan:[['science','constructor','PRIVATE']],reviews:[{role:'science',label:'PRIVATE',status:'completed',disposition:'test'}],
  decision:{state:'hold',holds:[{roles:['science'],reason:'PRIVATE'}],comparisons:[
   {label:'PRIVATE',metric:'ph',stage:'application',state:'outside',roles:['science','PRIVATE']},
   {metric:'constructor',stage:'application',state:'outside'}]}},ROLES);
 assert.doesNotMatch(JSON.stringify(x),/PRIVATE|constructor/);
 assert.equal(x.roles.length,1);assert.equal(x.conflicts.length,1);assert.equal(x.state,'hold');
});
test('manual and automatic pilot selection obey old and new specialist decisions',()=>{
 const d=rd.localReport(brief.intent);
 assert.ok(rd.rankedOptions(d).some(r=>r.selectable));
 for(const panel of [{decision:{state:'review',peer:{incomplete:false}}},{decision:{state:'hold'}},
  {decision:{state:'test',peer:{incomplete:true}}},{assessment:{state:'hold'}}]){
  d.evidence.specialists=panel;
  assert.equal(rd.autoDraft(d),null);
  assert.ok(rd.rankedOptions(d).every(r=>!r.selectable&&r.why.includes(rd.reviewBarrier(d))));
 }
});
