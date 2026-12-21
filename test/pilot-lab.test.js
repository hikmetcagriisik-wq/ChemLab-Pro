const test=require('node:test'),assert=require('node:assert/strict');
const L=require('../public/pilot-lab'),rd=require('../public/rd-engine');
test('lot correction respects locked rows and balance',()=>{
 const a=[10,5,85],x=L.adjust(a,[false,true],2,0,L.lot(10,12,14.5));
 assert.ok(Math.abs(x[0]-8.275862)<1e-6&&L.balanced(x));assert.equal(x[1],5);
 assert.throws(()=>L.adjust(a,[false,true],1,0,3));assert.throws(()=>L.adjust(a,[],2,0,98));assert.throws(()=>L.adjust(a,[],0,0,0));
});
test('power endpoints meet target and caps',()=>{
 const v=L.blend(100,12,90,20,100,30,1,12);
 for(const r of v){assert.ok(Math.abs(12*r.a+90*r.b-2000)<1e-7&&r.b<=30&&L.balanced([r.a,r.b,r.base]))}
 assert.equal(v.length,2);assert.throws(()=>L.blend(100,12,90,20,10,10,1,12));
});
test('net mass, impossible solids and yield',()=>{
 const x=L.mass(100,40,10,40,30,90,2);
 assert.equal(x.net,52);assert.equal(x.finalKM,60);
 assert.throws(()=>L.mass(100,40,10,40,60,100,0));assert.throws(()=>L.mass(100,10,10,50,0,101,0));
});
test('application economics and mixer scaling',()=>{
 assert.equal(L.economics(10,.2),20);assert.ok(Math.abs(L.economics(18,.08)-14.4)<1e-10);
 assert.throws(()=>L.economics(NaN,1));assert.deepEqual(L.mixer(100,500,200,2,500).slice(1),[250,4]);
});
test('factorial designs preserve balance',()=>{
 const a=L.design([3,4,93],[],2,0,1,.5,1);assert.equal(a.length,6);assert.ok(a.every(L.balanced));assert.deepEqual(a[0],a[5]);
 assert.throws(()=>L.design([3,4,93],[],2,0,1,4,1));
});
test('audit detects removed yellow in pistachio oil',()=>{
 const i=rd.intent('Waffle dolgusu için yağ bazlı Antep fıstığı yeşili'),f=rd.rankedOptions(rd.localReport(i))[0].f;
 const run=r=>L.audit(rd,f,i,r,'TR',rd.marketCategory(i));
 assert.equal(run(f.rows).issues.length,0);
 assert.ok(run(f.rows.map((r,j)=>({...r,pct:[3,0,97][j]}))).issues.length);
});
test('choose a measured neighbourhood and never step across a failed point',()=>{
 const row=(p,de,outcome='Başarılı',series='T')=>({series,de,outcome,batch:100,items:[{name:'A',pct:p},{name:'B',pct:100-p}]});
 const log=[row(1,4),row(2,2),row(2,1),row(4,6),row(3,0,'Başarılı','other')];
 const run=()=>L.nextTrial(log,row(2,3),0,1,'T',[]);
 assert.equal(run().best.de,1.5);assert.deepEqual(run().proposal,[1.5,98.5]);
 log.push(row(1.5,2,'Başarısız'));assert.equal(run().mid,3);
 log.push(row(3,2,'İncelemede'));assert.throws(run);
});
test('W/O advisor identifies missing PGPR and keeps separate control',()=>{
 assert.match(L.guidance({targetPhase:'w_o'},[{name:'Lesitin',pct:1}]).join(' '),/Düzeltme önerisi/);
});
