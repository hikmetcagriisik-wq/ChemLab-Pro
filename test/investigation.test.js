'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const M=require('../public/measurement-review'),P=require('../public/pilot-review');
const {mergeBackup}=require('../public/factory-lab');
const first={v:1,id:'a',at:'2026-01-01T00:00:00.000Z',scope:'base',project:'P',revision:'r',mode:'local',kg:25,
 candidate:'A',lot:'L',sample:'S1',owner:'U',method:'M',metric:'ph',unit:'pH',test:'First',low:3,high:4,value:4.4,uncertainty:0.1,state:'outside'};
const advice={id:'ph_high',hypothesis:'Device',alternative:'Sample',experiment:'Control',stop:'Calibration'};
const investigation={...M.proposal({kind:'trial',id:'a',review:M.forTrial({},{kind:'sauce'},first)},advice),verdict:'first',reason:'PRIVATE'};
const next={...first,sample:'S2',id:'b',at:'2026-01-02T00:00:00.000Z',test:'OpenAI önerisi · pH · aralığın üstünde · Control',
 value:3.4,state:'inside',investigation};
const book=(...trials)=>({version:1,records:[],trials});
function result(patch={},base=first){
 const x={...next,...patch};x.state=P.measure(x);
 const restored=mergeBackup(book(base),book(x));
 return M.outcomes(P.records(restored).rows)[0];
}
test('a paired investigation retains both hypotheses, the original deviation and the design origin after a backup merge',()=>{
 const x=result();assert.equal(x.status,'lower');assert.ok(Math.abs(x.delta+1)<1e-10);
 assert.equal(x.row.mode,'local');assert.equal(x.row.investigation.alternative,'Sample');
 assert.equal(P.records(book(first,next)).issues[0].stage,'open');
 assert.deepEqual(mergeBackup(book(first,next),book(next,first)).trials,[next,first]);
 assert.equal(M.outcomes([first]).length,0);
});
test('touching uncertainty bounds, missing uncertainty and missing or inconsistent conditions prevent a directional judgment',()=>{
 assert.equal(result({value:4.6}).status,'overlap');
 assert.equal(result({value:4.61}).status,'higher');
 assert.equal(result({uncertainty:null}).status,'unknown');
 for(const patch of [{method:'N'},{lot:'Other'},{lot:undefined},{low:2},{high:5},{metric:'delta',unit:'ΔE'}]){
  const x=result(patch);assert.equal(x.status,'different');assert.equal(x.delta,undefined);
 }
 assert.equal(result({lot:undefined},{...first,lot:undefined}).status,'different');
});
test('linked observations require a prior sample, same pilot, chronological data and explicit reason',()=>{
 for(const patch of [{project:'Other'},{revision:'other'},{scope:'mismatch'},{kg:50},{mode:'ai'},{candidate:'X'},
  {sample:' s1 '},{at:first.at},{test:'changed'},{forecastId:'bad'},{referenceId:'bad'}])
  assert.throws(()=>result(patch));
 for(const patch of [{source:'b'},{source:'d'},{verdict:'approved'},{reason:' '},{code:'ph_low'},{alternative:'Device'},{extra:1}])
  assert.throws(()=>result({investigation:{...investigation,...patch}}));
 assert.throws(()=>mergeBackup(book(),book(next)));
});
test('an investigation with a different outcome cannot disclose previous local commentary to a model',()=>{
 const row=result({value:5}).row;
 const review=M.forTrial({},{kind:'sauce'},row);
 assert.deepEqual(review,{v:1,family:'sauce',codes:['ph_high']});
 assert.doesNotMatch(JSON.stringify(M.request(review)),/PRIVATE|Control|Calibration/);
});
test('a spray investigation has separate provenance and never implies a numeric baseline',()=>{
 const trace={...investigation,kind:'spray',source:'run',family:'spray',code:'wet_powder'};
 const test='OpenAI önerisi · '+M.summary({v:1,family:'spray',codes:['wet_powder']}).topics[0].observation+' · Control';
 const [r]=M.outcomes(P.records(book({...next,test,investigation:trace})).rows);
 assert.equal(r.status,'spray');assert.equal(r.delta,undefined);
 assert.throws(()=>result({investigation:{...investigation,kind:'spray'}}));
});
