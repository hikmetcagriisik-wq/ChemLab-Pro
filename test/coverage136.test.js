'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../expert-coverage'),RD=require('../public/rd-engine');
const b={intent:{makeCaramel:true,caramel:'150a',target:'colorant'},manufacturingTarget:'colorant'};
const reason='Renk kinetiği ve uyumu kontrol numunesiyle karşılaştırılmalı.';
const verify='Gerçek lot, pH ve renk gücü ölçülerek tesis koşulu doğrulanmalı.';
const decision=(id,disposition='conditional')=>[id,disposition,reason,verify];
const all=()=>C.plan(b).map(x=>decision(x.id));
test('E150a explicit acid, alkali and control routes; not imposed on wrong class',()=>{
 const ids=C.plan(b).map(x=>x.id);
 for(const id of ['caramel_base','caramel_acid','caramel_alkali','caramel_salts','caramel_rg'])assert.ok(ids.includes(id));
 assert.ok(!C.plan({...b,intent:{...b.intent,caramel:'150d'}}).some(x=>x.id==='caramel_acid'));
 assert.match(C.instructions(b),/uydurma doz yok/);
});
test('missing acid or alkali must remain visible and cannot be marked not applicable',()=>{
 let x=C.evaluate(b,all().filter(x=>x[0]!=='caramel_acid'));
 assert.equal(x.complete,false);assert.equal(x.rows.find(x=>x.id==='caramel_acid').disposition,'missing');
 x=C.evaluate(b,[...all().filter(x=>x[0]!=='caramel_alkali'),decision('caramel_alkali','not_applicable')]);
 assert.equal(x.complete,false);
});
test('conditionally assessed alternatives do not invent ingredient amounts',()=>{
 const x=C.evaluate(b,all(),[{rows:[{name:'Sakkaroz',pct:80},{name:'Su',pct:20}]}]);
 assert.equal(x.complete,true);assert.equal(x.rows.find(x=>x.id==='caramel_alkali').disposition,'conditional');
});
test('claims of included acid must match retained positive mass row',()=>{
 const d=[...all().filter(x=>x[0]!=='caramel_acid'),decision('caramel_acid','included')];
 assert.equal(C.evaluate(b,d,[]).rows.find(x=>x.id==='caramel_acid').disposition,'missing');
 assert.equal(C.evaluate(b,d,[{rows:[{name:'Sitrik asit',pct:0}]}]).complete,false);
 assert.equal(C.evaluate(b,d,[{rows:[{name:'Sitrik asit',pct:0.1}]}]).complete,true);
});
test('other food families have tailored functional questions',()=>{
 const cases=[['seasoning','powder'],['glaze','functional'],['extraction','solvent'],['sauce','preservation'],['colorant','phase']];
 for(const [target,id] of cases){
  const ids=C.plan({manufacturingTarget:target,intent:{target}}).map(x=>x.id);
  for(const key of [id,'inputs','endpoint','safety'])assert.ok(ids.includes(key),target+' '+key);
 }
 assert.ok(C.plan({intent:{target:'colorant',form:'powder_sd'}}).some(x=>x.id==='drying'));
});
test('offline E150a exposes both unquantified routes, retains mass-balanced sugar charges',()=>{
 assert.ok(RD.intent('E150a sıvı renklendiricisi').makeCaramel);
 assert.equal(RD.intent('E150a ile kola renklendirme').makeCaramel,false);
 const d=RD.localReport(RD.intent('E150a sıvı karamel renklendirici üretimi'));
 assert.equal(d.status,'offline-pilot');assert.equal(d.brief.intent.makeCaramel,true);
 for(const id of ['caramel_acid','caramel_alkali'])assert.equal(d.report.coverageReview.rows.find(x=>x.id===id).disposition,'conditional');
 assert.equal(d.report.coverageReview.complete,false);
 assert.ok(d.report.formulations.length>=3);
 for(const f of d.report.formulations){assert.equal(f.rows.reduce((s,r)=>s+r.pct,0),100);assert.equal(f.feedOnly,true);}
});
