'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const T=require('../public/company-panel');
const row=(name,pct)=>({name,pct});
const ref={status:'table',phases:['water'],ingredients:['Example pigment','Water'],rows:[row('Example pigment',10),row('Water',90)]};
test('historical input mass scales without modifying reference or claiming output',()=>{
 assert.deepEqual(T.scale(ref.rows,2.5),[{name:'Example pigment',pct:10,kg:.25},{name:'Water',pct:90,kg:2.25}]);
 assert.equal(T.scale(ref.rows,''),null);assert.equal(T.scale([row('A',99),row('B',.1)],100),null);
 assert.equal(T.scale(ref.rows,-4),null);assert.equal(T.scale(ref.rows,50001),null);
});
test('only same technology and exact commercial labels yield percentage-point differences',()=>{
 const result=T.compare(ref,{targetPhase:'water',rows:[row('example pigment',12),row('Water',88)]});
 assert.equal(result.phaseMatch,true);assert.equal(result.exact,true);assert.deepEqual(result.rows.map(x=>x.delta),[2,-2]);
 const other=T.compare(ref,{targetPhase:'w_o',rows:ref.rows});assert.equal(other.phaseMatch,false);assert.equal(other.rows.length,0);
 const different=T.compare(ref,{targetPhase:'water',rows:[row('Example pigment grade B',12),row('Water',88)]});
 assert.equal(different.exact,false);assert.equal(different.rows.find(r=>r.name==='Example pigment').delta,null);
 assert.equal(T.compare({...ref,status:'pattern'},{targetPhase:'water',rows:ref.rows}).rows.length,0);
});
test('dispersion cannot be mistaken for true oil solution and spray is separate',()=>{
 assert.equal(T.phaseOf({targetPhase:'oil',targetForm:'dispersion'}),'dispersion');
 assert.equal(T.phaseOf({targetPhase:'water',kind:'spray_feed'}),'powder');
 assert.equal(T.compare({...ref,phases:['oil']},{targetPhase:'oil',targetForm:'dispersion',rows:ref.rows}).phaseMatch,false);
});
test('paired local screening variation balances only explicit recognized carrier',()=>{
 assert.deepEqual(T.vary(ref,0,1,10,'colorant'),[row('Example pigment',11),row('Water',89)]);
 assert.deepEqual(T.vary(ref,0,1,-20,'colorant'),[row('Example pigment',8),row('Water',92)]);
 assert.deepEqual(ref.rows,[row('Example pigment',10),row('Water',90)]);
 assert.equal(T.vary(ref,0,1,21,'colorant'),null);assert.equal(T.vary(ref,0,1,10,'extraction'),null);
 assert.equal(T.vary({...ref,rows:[row('Citric acid',10),row('Water',90)]},0,1,10,'colorant'),null);
 assert.equal(T.vary({...ref,rows:[row('Example pigment',90),row('Water',10)]},0,1,20,'colorant'),null);
 assert.equal(T.vary({...ref,rows:[row('Example pigment',10),row('Unidentified',90)]},0,1,10,'colorant'),null);
});
test('duplicate labels do not create misleading comparisons; different declared grades stay different',()=>{
 const duplicate=T.compare(ref,{targetPhase:'water',rows:[row('Water',40),row('Water',50),row('Example pigment',10)]});
 assert.equal(duplicate.rows.length,0);
 assert.notEqual(T.canonical('Pigment 80%'),T.canonical('Pigment 8%'));
});
test('automatic three-point private pilot uses one clear pigment and carrier, never mixtures or emulsions',()=>{
 const r={...ref,rows:[row('Curcumin powder',10),row('Water',90)]};
 const p=T.screening(r,'colorant');
 assert.equal(p.pigment,'Curcumin powder');assert.equal(p.carrier,'Water');
 assert.deepEqual(p.down,[row('Curcumin powder',9),row('Water',91)]);
 assert.deepEqual(p.up,[row('Curcumin powder',11),row('Water',89)]);
 assert.equal(T.screening({...r,phases:['w_o']},'colorant'),null);
 assert.equal(T.screening({...r,rows:[row('Curcumin powder',5),row('Paprika powder',5),row('Water',90)]},'colorant'),null);
 assert.equal(T.screening(r,'extraction'),null);
});
