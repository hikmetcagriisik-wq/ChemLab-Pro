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
