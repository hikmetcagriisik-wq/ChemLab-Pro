'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {audit}=require('../public/archive-health');
const {example}=require('../scripts/archive-example.cjs');
test('coverage distinguishes skipped, duplicate, invalid and formula-derived rows from usable recipe counts',()=>{
 const input=example(),result=audit(input);
 assert.match(result.summary,/410/);assert.equal(result.issues.length,10);
 assert.ok(result.issues.some(r=>r.topic==='Okunamayan diğer sayfalar'&&r.count===1));
 input.target=3;assert.match(audit(input).summary,/ayrıca karşılaştırılmalı/);
});
test('coverage rejects bad totals, unsupported reasons, arbitrary files and malicious names',()=>{
 for(const k of ['patterns','sheets','formulaInputs','uniqueWorkbooks','badFormulaOrCell']){
  const r=example();r.coverage[k]=100;assert.throws(()=>audit(r));
 }
 const x=example();x.coverage.excluded.PRIVATE=0;assert.throws(()=>audit(x));
 for(const bad of [{},null,{...example(),target:'413'},{...example(),checkedAt:null},{...example(),coverage:{}}])assert.throws(()=>audit(bad));
 const y=example();y.structure.name='PRIVATE';assert.doesNotMatch(JSON.stringify(audit(y)),/PRIVATE/);
});
