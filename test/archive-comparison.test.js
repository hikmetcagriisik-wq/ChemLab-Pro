'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {comparisonExample}=require('../scripts/archive-example.cjs');
const {audit}=require('../public/archive-health');
test('archive comparison separates moved, hidden and changed pages from full matches',()=>{
 const report=audit(comparisonExample());
 assert.match(report.summary,/7 .*4 /);
 assert.deepEqual(report.stats.map(x=>x[1]),[8,8,6,5,12,10,9,8,1,0]);
 assert.deepEqual(report.issues.map(x=>x.count),[1,1,1,1,1]);
 assert.match(report.warning,/reçete sayısı/);
});
test('comparison rejects impossible totals, partial records, identifiers and verification files',()=>{
 const sample=comparisonExample();
 for(const key of Object.keys(sample.counts)){
  const x=comparisonExample();delete x.counts[key];assert.throws(()=>audit(x));
 }
 for(const patch of [{remote:9},{matchedIssues:0},{fullVisible:9},{contentEqualBooks:4},{fullyMatchedBooks:6},
  {remoteTabs:11},{sharedTabs:11},{candidateEqual:3},{possibleMoved:2},{valuesStructure:1},{issues:'1'},
  {ambiguousLocal:0.1},{localExtraTabs:1},{ambiguousTabs:-1},{invalidResults:Infinity},{path:'PRIVATE'}]){
  assert.throws(()=>audit({...sample,counts:{...sample.counts,...patch}}));
 }
 for(const patch of [{format:'unknown'},{checkedAt:'yesterday'},{filename:'PRIVATE'},{counts:null}]){
  assert.throws(()=>audit({...sample,...patch}));
 }
 assert.throws(()=>audit({version:2,salt:'private',matches:[]}));
});
test('empty imports cannot imply verified recipes',()=>{
 const x=comparisonExample();
 for(const k of Object.keys(x.counts))x.counts[k]=0;
 Object.assign(x.counts,{local:1,remote:1,issues:1,matchedIssues:1});
 const r=audit(x);assert.equal(r.issues.length,1);assert.equal(r.stats[7][1],0);
});
