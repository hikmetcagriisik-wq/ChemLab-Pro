'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const RD=require('../public/rd-engine'),R=require('../public/pilot-review'),{mergeBackup}=require('../public/factory-lab');
const {menu}=require('../expert-decisions');
const target=RD.intent('Berrak mor içecek pH 3,4, 85 °C, 30 sn, 250 kg'),known=target.requested;
const idea={...menu({intent:target})[0],decision:'test',why:'Amaç',trial:'Kontrolle karşılaştır',risk:'Belirsizlik',sourceIds:[]};
test('a model annotation cannot replace recipe quantities, apply stale work, or change phases',()=>{
 const expected=RD.localReport(target),d=R.match(RD,target,idea,known);
 assert.equal(d.brief.known.batchKg,250);assert.equal(d.brief.known.ph,3.4);
 assert.equal(d.pilotQuestion,idea.trial);assert.equal(R.origin(d,d.report.formulations[d.selectedRecipe]),'idea');
 assert.deepEqual(d.report.formulations,[expected.report.formulations[0]]);
 const second=R.match(RD,target,{...idea,...menu({intent:target})[1]},known);
 assert.deepEqual(second.report.formulations,[expected.report.formulations[1]]);
 assert.deepEqual(second.report.process,expected.report.formulations[1].manufacturingSteps);
 assert.deepEqual(second.report.quality,expected.report.formulations[1].quality);
 for(const patch of [{phase:'o_w'},{id:'P55'},{kind:'sauce'},{title:'X'},{decision:'exclude'}])
  assert.throws(()=>R.match(RD,target,{...idea,...patch},known));
 assert.throws(()=>R.match(RD,target,idea,{...known,temp:50}));
 assert.throws(()=>R.match(RD,target,idea,known,()=>true));
});
const m={v:1,metric:'ph',unit:'pH',value:3.4,low:3.3,high:3.5,uncertainty:0.1};
test('entered interval includes equality, distinguishes overlaps and rejects false precision',()=>{
 assert.equal(R.measure(m),'inside');assert.equal(R.measure({...m,uncertainty:0.2}),'overlap');
 assert.equal(R.measure({...m,value:3.1}),'outside');assert.equal(R.measure({...m,uncertainty:null}),'unknown');
 for(const patch of [{metric:'__proto__'},{unit:'s'},{uncertainty:-1},{uncertainty:0},{high:15},{low:NaN},{value:'3.4'}])assert.throws(()=>R.measure({...m,...patch}));
});
test('only the same process, composition, targets and scale form a measurement series',()=>{
 const d=R.match(RD,target,idea,known),f=d.report.formulations[d.selectedRecipe];
 const scope=R.identity(d,f);
 const row={...m,scope,at:new Date().toISOString(),id:'T',revision:'R',project:'P',owner:'QC',test:'A',mode:'idea',kg:250,method:'M',sample:'S',state:'inside'};
 const bad={...row,id:'B',sample:'B',value:4,state:'outside'},local={...row,id:'C',sample:'C',mode:'local'};
 const list=R.merge([row],[bad,row,local]);assert.equal(list.length,3);
 assert.equal(R.stats(list,scope,250).groups.length,2);assert.equal(R.stats(list,scope,250).failed,1);
 assert.equal(R.stats(list,scope,200).rows.length,0);
 assert.notEqual(R.identity({...d,brief:{...d.brief,known:{...known,ph:4}}},f),scope);
 assert.notEqual(R.identity(d,{...f,manufacturingSteps:['Başka adım']}),scope);
 // A named commercial form starts its own series. A record without one keeps the old key.
 const formed=form=>R.identity({...d,brief:{...d.brief,intent:{...d.brief.intent,inputForm:form}}},f);
 assert.equal(formed(undefined),scope);
 assert.notEqual(formed('extract_powder'),scope);assert.notEqual(formed('extract_powder'),formed('liquid_concentrate'));
 const base={version:1,records:[]};
 const merged=mergeBackup(base,{...base,trials:list});assert.deepEqual(merged.trials,list);
 assert.throws(()=>mergeBackup(merged,{...base,trials:[{...row,id:'other'}]}),/numune/);
 assert.throws(()=>mergeBackup(base,{...base,trials:[{...row,value:5}]}),/uyuşmuyor/);
 assert.throws(()=>mergeBackup(merged,{...base,trials:[{...row,owner:'B'}]}),/çakıştı/);
});
