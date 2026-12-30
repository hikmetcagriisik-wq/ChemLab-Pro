'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const Memory=require('../public/stage-memory'),Trial=require('../public/pilot-review');
const {mergeBackup}=require('../public/factory-lab');
const context={scope:'technical-formula-1',project:'DEMO',revision:'1',candidate:'Demo pilot',mode:'local',kg:250};
const review={v:1,stage:'process',target:'colorant',matrix:{color:'purple'},known:{ph:3.4}};
const source={id:'L1',liveStatus:'retrieved',title:'Test excerpt',url:'https://example.org/s',excerpt:'Synthetic source for a pH trial. Inspect the second measurement at the same temperature.',year:2020,extra:'SKIP'};
const advice={stage:'process',answer:'Deneyi tekrarla.',reason:'Sıcaklık farklı.',metric:'ph',experiment:'Önce ve sonra karşılaştır.',
 risk:'Cihaz hatası.',method:'pH metre.',criterion:'Tanımlı koşullarda karşılaştır.',sourceIds:['L1'],passage:'L1:2'};
function plan(){
 return Memory.create(context,{kind:'stage',position:0,review},{provider:'openai',stageAdvice:advice,
  evidence:{specialists:{assessment:{state:'test'}},sources:[source]}});
}
const base={version:1,records:[]},when=n=>new Date(1700000000000+1000*n).toISOString();
function trial(p=plan(),id=1){
 return {v:1,id:'D'+id,at:when(id),...context,stagePlan:p,test:Memory.describe(advice),
  metric:'ph',method:'M1',unit:'pH',sample:'S'+id,lot:'A',owner:'OP',value:3.8,uncertainty:.05,low:3.3,high:3.5,state:'outside'};
}
test('Stage memory preserves only cited material and scopes each first measurement to a single pilot',()=>{
 const p=plan(),a=trial(p),b=trial(p,2);b.value=3.49;b.state='overlap';
 const c=trial(p,3);c.uncertainty=null;c.state='unknown';
 const d=trial(p,4);d.value=3.4;d.state='inside';
 const archived=mergeBackup(base,{...base,trials:[a,b,c,d]});
 const {rows,issues}=Trial.records(mergeBackup(archived,archived));
 const found=Memory.results(rows,issues,{...context,position:0},'process');
 assert.deepEqual(found.map(i=>i.row.state),['inside','unknown','overlap','outside']);
 assert.equal(found[3].plan.passage.text,'Inspect the second measurement at the same temperature.');
 assert.doesNotMatch(JSON.stringify(found),/SKIP/);
 for(const patch of [{revision:'2'},{kg:1},{position:1},{scope:'other'},{project:'other'},{mode:'idea'}])
  assert.deepEqual(Memory.results(rows,issues,{...context,position:0,...patch}),[]);
 assert.deepEqual(Memory.results(rows,issues,null,'quality'),[]);
});
test('Retests preserve the deviation and do not count as extra successful AI trials',()=>{
 const first=trial(),second=trial(first.stagePlan,2);delete second.stagePlan;
 second.retest={priorId:first.id,factor:'device',change:'Yeni kalibrasyon'};second.value=3.4;second.state='inside';
 const {rows,issues}=Trial.records({...base,trials:[second,first]});
 const items=Memory.results(rows,issues);
 assert.equal(items.length,1);assert.equal(items[0].issue.stage,'awaiting');
 assert.equal(items[0].row.state,'outside');assert.equal(items[0].issue.chain.length,2);
 const legacy=trial();delete legacy.stagePlan;
 assert.equal(Memory.results(Trial.merge([legacy]),[]).length,0);
});
test('Inconsistent evidence or test attribution cannot be imported with a trial',()=>{
 for(const change of [
  x=>x.stagePlan.passage.text='invented',x=>x.stagePlan.sources[0].excerpt='missing',
  x=>x.stagePlan.sources[0].url='https://example.com/other',x=>x.stagePlan.sources[0].customer='PRIVATE',
  x=>x.stagePlan.sources[0].liveStatus='excluded',x=>x.stagePlan.advice.metric='delta',
  x=>x.stagePlan.sources[0].url=x.stagePlan.passage.url='https://hidden:code@example.org/s',
  x=>x.stagePlan.sources[0].url=x.stagePlan.passage.url='javascript:alert(1)',
  x=>x.stagePlan.review.stage='law',x=>x.stagePlan.review.known.batchKg=250,x=>x.stagePlan.advice.sourceIds=['UNKNOWN'],
  x=>x.test+='!',x=>x.mode='idea',x=>x.kg=1,x=>x.project='other',x=>x.revision='other',x=>x.scope='other',
  x=>x.referenceId='detached',x=>x.stagePlan.command='save'
 ]){
  const x=trial();change(x);assert.throws(()=>mergeBackup(base,{...base,trials:[x]}));
 }
 const a=trial(),b=trial(structuredClone(a.stagePlan),2);
 b.stagePlan.advice.reason='Başka neden';
 assert.throws(()=>Trial.merge([a],[b]));
});
test('A pre-registered forecast and observation carry exactly the same stage advice',()=>{
 const a=trial(),{value,uncertainty,state,...args}=a;
 const x=Trial.register([],{...args,expected:3.4,tolerance:0.1,reference:null});
 const y=Trial.observed(x,{value,uncertainty,id:'Y',at:when(2),owner:'OP'});
 const data=mergeBackup(base,{...base,trials:[y],forecasts:[x]});
 assert.deepEqual(Trial.records(data).rows[0].stagePlan,x.stagePlan);
 for(const change of [r=>delete r.stagePlan,r=>r.stagePlan.advice.reason='Farklı',r=>r.stagePlan.id=crypto.randomUUID()]){
  const changed=structuredClone(y);change(changed);assert.throws(()=>Trial.records({...data,trials:[changed]}));
 }
});
