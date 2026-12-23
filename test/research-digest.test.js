'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {buildResearchDigest}=require('../public/expert-panel');
const src=(id,liveStatus,extra={})=>({id,title:id,url:'https://example.org/'+id,liveStatus,...extra});
test('research digest separates retrieved passages, link-only, excluded and reference records',()=>{
 const evidence={query:'caramel sucrose',sources:[
  src('L1','fetched',{excerpt:'Experimental conditions',passages:2,provider:'Europe PMC'}),
  src('L2','retrieved',{excerpt:'Abstract'}),
  src('L3','link_only',{excerpt:'not evidence'}),
  src('L4','fetched',{excerpt:'Excluded',citationStatus:'excluded'}),
  src('F1','reference',{excerpt:'Local summary'}),
  src('W1','search_summary',{excerpt:'Web summary'})
 ],specialists:{requested:2,reviews:[
  {status:'completed',role:'science',label:'Bilim',findings:['Finding'],sourceIds:['L1','L3','L4'],tests:['Pilot test']},
  {status:'incomplete',findings:['Must not display']}
 ]}};
 const r=buildResearchDigest({evidence,report:{sourceNotes:[
  {id:'L1',note:'Interpretation'},{id:'L3',note:'Unfounded'},{id:'L4',note:'Excluded'},{id:'F1',note:'Reference only'}
 ],recommendation:'Model decision'}});
 assert.equal(r.query,'caramel sucrose');
 assert.deepEqual(r.read.map(s=>s.id),['L1','L2']);
 assert.deepEqual(r.methods.map(s=>s.id),['L1']);
 assert.deepEqual(r.notes.map(n=>n.source.id),['L1']);
 assert.deepEqual(r.findings.map(x=>x.sourceIds),[['L1']]);
 assert.deepEqual(r.decisions,['Model decision']);
 assert.deepEqual(r.validations,['Pilot test']);
 assert.equal(r.reviews,1);
 assert.equal(r.requested,2);
 assert.equal(r.sources.some(s=>s.id==='L4'),false);
});
test('recipe and process summaries come from the selected candidate, not an unrelated report',()=>{
 const formulation={reason:'Candidate explanation',rows:[{name:'A',why:'Purpose'}],manufacturingSteps:[{step:'Mix',reason:'Uniformity'}],quality:[{test:'Brix',target:'Measure'}]};
 const data={report:{recommendation:'Different candidate'}};
 assert.deepEqual(buildResearchDigest(data,{formulation}).decisions,['Candidate explanation','A · Purpose']);
 assert.deepEqual(buildResearchDigest(data,{formulation,stage:'process'}).decisions,['Mix · Uniformity']);
 assert.deepEqual(buildResearchDigest(data,{formulation,stage:'process'}).validations,['Brix · Measure']);
});
test('offline, consultation and missing data do not invent research or recommendations',()=>{
 const off=buildResearchDigest({status:'offline-pilot',evidence:{offlineReferences:10},report:{summary:'Local pilot'}});
 assert.equal(off.offline,true);
 assert.equal(off.read.length,0);
 assert.equal(off.reviews,0);
 assert.deepEqual(buildResearchDigest({report:{recommendation:'Unrelated'}},{stage:'consult'}).decisions,[]);
 assert.deepEqual(buildResearchDigest().sources,[]);
});
