'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),E=require('../company-evidence'),C=require('../public/company-panel'),P=require('../public/pilot-lab');
const rows=n=>[{name:'Test X',pct:n},{name:'Water',pct:100-n}];
const ref={status:'table',id:'x',title:'X',rows:rows(10),ingredients:['Test X','Water'],phases:['water'],notes:[]};
const f={title:'Y',rows:rows(12),targetPhase:'water',balanced:true,complete:true};
test('hybrid midpoint requires matching labels, phase and bounded difference',()=>{
 assert.deepEqual(C.hybrid(ref,f,'colorant').rows,rows(11));
 for(const o of [{rows:rows(20)},{targetPhase:'oil'},{complete:false},{kind:'spray_feed'},{phaseCheck:{ok:false}}])assert.equal(C.hybrid(ref,{...f,...o},'colorant'),null);
 assert.equal(C.hybrid(ref,f,'extraction'),null);
 assert.deepEqual(ref.rows,rows(10));
});
test('page suggestions filter by goal and do not modify provider checks',()=>{
 const x=E.pageHints({color:'blue'},JSON.stringify([['A',1,['spirulina']],['B',3,['karamel']]]));
 assert.equal(x.pages.length,1);assert.deepEqual(E.pageHints({},'invalid'),{});
});
test('pilot observations match matrix and exact ingredient list',()=>{
 const family=JSON.stringify(['colorant','water','blue',null,'water',null,['Test X','Water']]);
 assert.deepEqual(P.profile({brief:{intent:{target:'colorant',app:'water',color:'blue'}}},f,[{family,ok:false},{family,ok:true},{family:'other',ok:false}]),{failed:1,passed:1});
});
