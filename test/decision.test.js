const test=require('node:test');
const assert=require('node:assert/strict');
const {standardize,costsFor,diagnose,capacity,shuffled,eligibleOrder}=require('../public/pilot-lab');
test('two lot balance is independent of order',()=>{
 assert.deepEqual(standardize(100,10,15,12),[60,40]);
 assert.deepEqual(standardize(100,15,10,12),[40,60]);
 for(const t of [NaN,null,0,16])assert.throws(()=>standardize(100,10,15,t));
 assert.throws(()=>standardize(10,5,5,5));
});
test('net costs use recovered output and single credit',()=>{
 assert.deepEqual(costsFor(100,80,800,40,2,20,100,5,0.1),{total:800,unit:10,yieldPct:80,perPower:2,ton:10});
 assert.throws(()=>costsFor(100,0,800,40,2,20,0));
 assert.throws(()=>costsFor(100,90,NaN,40,2,20,0));
 assert.equal(costsFor(10,5,3,0,0,0,0).ton,null);
});
test('multiple faults, unknown symptom and capacity',()=>{
 assert.equal(diagnose('Emülsiyon ayrıştı ve renk soldu').length,2);
 assert.deepEqual(diagnose('xyz'),[]);
 assert.equal(capacity(105,50),3);assert.throws(()=>capacity(10,0));
});
test('economic preference cannot promote a blocked candidate',()=>{
 const data=[{selectable:false,tier:4,order:0},{selectable:true,tier:1,order:1},{selectable:true,tier:0,order:3}];
 assert.deepEqual(data.sort(eligibleOrder).map(x=>x.tier),[0,1,4]);
 const a=[1,2,3,4,5,6];assert.deepEqual(shuffled(a,()=>0).sort(),a);
});
test('dose screen uses a blank and duplicate center with constant total mass',()=>{
 const {dosePlan}=require('../public/pilot-lab');
 const rows=dosePlan({lowPct:0.1,startPct:0.2,highPct:0.3},50);
 assert.deepEqual(rows.map(x=>x.percent).sort(),[0,0.1,0.2,0.2,0.3]);
 assert.ok(rows.every(x=>x.base+x.pigment===50));
 assert.throws(()=>dosePlan({lowPct:1,startPct:0.5,highPct:3},50));
});
test('revision retains public families and explicit goals only',()=>{
 const r=require('../expert').prepare({followUp:true,question:'Gliserinsiz maliyeti %15 azalt',revise:['privateXYZ siyah havuç','gliserin']}).revision;
 assert.ok(r.goals.includes('Gliserin kullanma'));assert.ok(r.ingredients.includes('black carrot'));assert.ok(!JSON.stringify(r).includes('privateXYZ'));
});
test('two pigment interpolation stays inside calibration triangle',()=>{
 const {colourTrials,scaleSpeed}=require('../public/pilot-lab');
 const a=colourTrials([50,1,1],[50,0,0],[50,4,0],[50,0,4],1);
 assert.deepEqual(a[0],{a:.25,b:.25,de:0});assert.ok(a.every(x=>x.a+x.b<=1));
 assert.equal(scaleSpeed(50,1000,200),250);assert.throws(()=>scaleSpeed(0,200,5));
});
test('pilot dilution and safety stops',()=>{
 const {recovery}=require('../public/pilot-lab');
 assert.deepEqual(recovery(100,15,12,100,125),[25,125,25]);
 for(const args of [[100,15,12,100,124],[100,10,12,100,125],[1,15,12,1001,125],[1,15,0,100,125]])assert.throws(()=>recovery(...args));
});
test('water balance including powder losses',()=>{
 const {drying}=require('../public/pilot-lab');
 const [c,w,f,k,t,y,e,l]=drying(100,10,20,10,100,5,90);
 assert.deepEqual([c,w,f],[50,50,60]);
 assert.ok(Math.abs(w+e+y+l-110)<1e-8&&Math.abs(t*.95-20)<1e-8&&Math.abs(k-100/3)<1e-8);
 assert.throws(()=>drying(100,20,10,10,100,5,90));
});
test('failed pilot feedback keeps only predefined risk labels',()=>{
 const r=require('../expert').prepare({followUp:true,question:'Önceki sapmaları incele · Çökelti, Faz ayrışması, PRIVATE333',revise:['privateXYZ']}).revision;
 assert.equal(r.goals.filter(s=>s.includes('Önceki pilot')).length,2);
 assert.doesNotMatch(JSON.stringify(r),/private/i);
});
test('tone and process revision keeps base colour and avoids free text',()=>{
 const b=require('../expert').prepare({question:'PRIVATE daha sarı, ısı yükünü azalt, ekleme sırasını değiştir',followUp:true,revise:['klorofil'],priorIntent:{color:'green',pistachio:true,app:'fat_filling',phase:'oil_solution'},manufacturingTarget:'colorant'});
 assert.equal(b.intent.color,'green');
 assert.equal(b.intent.pistachio,true);
 assert.equal(b.revision.goals.length,3);
 assert.deepEqual(b.hints.design,b.revision.goals);
 assert.doesNotMatch(JSON.stringify(b),/PRIVATE/);
});
