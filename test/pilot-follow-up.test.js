'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const R=require('../public/pilot-review'),rd=require('../public/rd-engine'),{mergeBackup}=require('../public/factory-lab');
const d=rd.localReport(rd.intent('Berrak mor içecek pH 3,4, 85 °C, 30 sn, 250 kg')),f=d.report.formulations[0];
const at=i=>new Date(Date.UTC(2025,0,i)).toISOString();
const first={v:1,id:'A',at:at(1),sample:'S',scope:R.identity(d,f),kg:250,method:'M',owner:'QC',metric:'ph',unit:'pH',low:3.3,high:3.5,
 value:3.7,uncertainty:.05,state:'outside',mode:'local',test:'Pilot karşılaştırma',project:'P',revision:'R'};
const next={...first,id:'B',sample:'S2',at:at(2),value:3.4,state:'inside',lot:'L',retest:{priorId:'A',factor:'device',change:'Cihaz kontrolü kayda alındı'}};
const decision={v:1,id:'D',at:at(3),trialId:'B',action:'review',owner:'Q',reason:'Kontrol sonucu incelendi.'};
const reopen={...decision,id:'E',at:at(4),action:'reopen',reason:'Saha gözlemi tekrarlanacak.'};
const rows=[first,next],empty={version:1,records:[]};
test('a later unrelated pass cannot dispose a deviation and repeat data cannot approve itself',()=>{
 const independent={...next};delete independent.retest;
 const summary=(trials,decisions)=>R.stats(trials,first.scope,250,decisions);
 assert.equal(summary([first,independent]).failed,1);
 assert.equal(summary(rows).issues[0].stage,'awaiting');
 assert.equal(summary(rows).failed,1);
 assert.equal(summary(rows,[decision]).failed,0);
 assert.equal(summary(rows,[decision]).groups[0].outside,1);
 assert.equal(summary(rows,[decision,reopen]).failed,1);
 assert.equal(R.stats(rows,first.scope,100,[decision]).issues.length,0);
 const more={...next,id:'C',sample:'S3',at:at(5),retest:{...next.retest,priorId:'B'}};
 assert.throws(()=>summary([...rows,more],[decision]),/açın/);
 assert.equal(summary([...rows,more],[decision,reopen]).issues[0].chain.length,3);
});
test('retakes must keep the exact series, method, test and limits and use a new sample',()=>{
 for(const change of [{scope:'x'},{project:'other'},{revision:'other'},{mode:'ai'},{kg:100},{method:'Z'},{test:'Z'},{low:3.2},{high:3.6},{sample:'s'},{at:at(0)},
  {retest:{...next.retest,priorId:'other'}},{retest:{...next.retest,factor:'__proto__'}},{retest:{...next.retest,other:true}},
  {retest:{...next.retest,factor:'lot'},lot:undefined}]){
  assert.throws(()=>R.merge([first],[{...next,...change}]));
 }
 assert.throws(()=>R.merge(rows,[{...next,id:'C',sample:'S3'}]));
 assert.throws(()=>R.merge([{...first,at:next.at,retest:{...next.retest,priorId:'B'}},next]));
});
test('missing uncertainty, overlap and a second failure stay open, corrupt disposition records are rejected',()=>{
 for(const [u,state] of [[null,'unknown'],[.2,'overlap'],[.5,'outside']]){
  const trials=[first,{...next,value:state==='outside'?5:3.4,uncertainty:u,state}];
  assert.equal(R.cases(trials)[0].stage,'open');
  assert.throws(()=>R.mergeDecisions(trials,[decision]));
 }
 for(const patch of [{trialId:'A'},{at:at(1)},{reason:''},{action:'approve'},{untrusted:true},{id:'B'}])assert.throws(()=>R.mergeDecisions(rows,[{...decision,...patch}]));
 assert.throws(()=>R.mergeDecisions(rows,[reopen]));
 assert.throws(()=>R.mergeDecisions(rows,[decision],[{...decision,id:'F'}]));
});
test('facility restore is additive, preserves history and rejects branching retests and contradictory reviews',()=>{
 const a=mergeBackup(empty,{...empty,trials:rows,trialReviews:[decision]});
 const b=mergeBackup(a,{...empty,trials:rows,trialReviews:[decision,reopen]});
 assert.deepEqual(mergeBackup(b,b),b);assert.equal(b.trials.length,2);assert.equal(b.trialReviews.length,2);
 assert.equal(R.records(b).issues[0].stage,'reopened');
 assert.throws(()=>mergeBackup(b,{...empty,trialReviews:[{...decision,owner:'different'}]}));
 assert.throws(()=>mergeBackup(b,{...empty,trials:[{...next,id:'Z',sample:'Z'}]}));
 assert.deepEqual(mergeBackup(empty,empty),empty);
 assert.equal(a.trialReviews.length,1);
});
test('an unavailable or changed journal is rechecked before further pilot use',()=>{
 const prior=global.localStorage;let raw='invalid';global.localStorage={getItem:()=>raw};
 try{
  assert.match(R.hold(d,f),/okunamadı/);raw=JSON.stringify({...empty,trials:rows});
  assert.match(R.hold(d,f),/250 kg/);
  assert.equal(R.hold(d,d.report.formulations[1]),'');
  raw=JSON.stringify({...empty,trials:rows,trialReviews:[decision]});assert.equal(R.hold(d,f),'');
  raw=JSON.stringify({...empty,trials:rows,trialReviews:[decision,reopen]});assert.match(R.hold(d,f),/açık/);
 }finally{global.localStorage=prior}
});
test('descriptive first-observation rates exclude repeats and unclassified results and isolate different sources',()=>{
 const sample=(id,patch)=>({...first,sample:id,id,...patch});
 const a=R.performance([...rows,sample('Q',{mode:'ai'}),sample('P',{value:3.4,state:'inside'}),
  sample('T',{method:'other'}),sample('U',{uncertainty:null,state:'unknown'}),
  sample('V',{value:3.5,state:'overlap'}),sample('K',{kg:50,state:'unknown',uncertainty:null})]);
 assert.equal(a.length,4);assert.equal(a.find(g=>g.first.kg===50).share,null);
 const g=a.find(g=>g.repeats);assert.equal(g.share,.5);assert.equal(g.unresolved,2);assert.equal(g.definite,2);
 assert.equal(g.outside,1);assert.equal(g.repeats,1);
});
test('alternative automatic selection still requires every technical and market gate',()=>{
 assert.equal(rd.autoDraft(d,x=>x!==f),1);
 assert.equal(rd.autoDraft(d,()=>false),null);
 assert.equal(rd.autoDraft({...d,audit:{verdict:'reject'}},()=>true),null);
});
