'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {runFactory,candidateIssues,keyFor}=require('../expert-factory');
const {policy,createBudget}=require('../provider-budget');
function candidate(name,extras={}){
 const row=(name,pct)=>({name,pct,role:'girdi',why:'pilot oran gerekçesi',effect:'işlev',form:'gıda tipi',phase:'water',substitutes:[{name:'ikame',condition:'KM yeniden hesapla'}]});
 return {title:name,kind:'colorant_preparation',targetForm:'liquid_ws',targetPhase:'water',balanced:true,complete:true,rows:[row(name,70),row('Su',30)],
 manufacturingSteps:Array.from({length:5},(_,n)=>({step:'Adım '+n,equipment:'Tank',settings:'20°C pilot',reason:'gerekçe',check:'ölçüm',correction:'dur ve ölç',execution:'ekle ve karıştır',record:'kayıt'})),
 quality:Array.from({length:4},(_,n)=>({test:'Test '+n,method:'analiz',target:'pilot kıyas'})),risks:['risk'],advantages:['avantaj'],disadvantages:['sınır'],critical:['durdurma'],useConditions:['kullanım'],phaseCheck:{ok:true},...extras};
}
const b={intent:{target:'colorant',makeCaramel:true,caramel:'150a'},manufacturingTarget:'colorant',allowedRecipeKinds:['colorant_preparation']};
test('rejected doses never reach the reviewer, checkpoint or final dose table even on replay',async()=>{
 const {compare}=require('../expert-decisions');
 const decision=compare([{role:'quality',status:'completed',disposition:'test',tests:[],
  ranges:[{metric:'dosePct',stage:'application',kind:'boundary',unit:'% k/k',low:.02,high:.1}]}]);
 const dose={material:'Pilot',application:'Model içecek',lowPct:.02,startPct:.05,highPct:.1};
 const saved=[],steps=[];let designs=0,audits=0;
 const run=()=>runFactory({brief:{...b,intent:{target:'colorant'},revision:{goals:[]}},evidence:{specialists:{decision}},
  context:{comparison:decision},factorySteps:steps,prompt:()=>'',normalize:x=>JSON.parse(x),
  saveCandidates:rows=>saved.push(rows.map(x=>x.title)),call:async(_,json)=>{
   const data=JSON.parse(json);
   if(data.candidates){
    audits++;assert.deepEqual(data.candidates.map(x=>x.recipe.title),['İkinci']);
    return {answer:JSON.stringify({reviews:[{id:0,verdict:'pilot',score:87,issue:'deneme',action:'ölçüm'}]})};
   }
   designs++;
   if(designs===2)assert.match(data.rejected[0].issues.join(' '),/yüksek/);
   const row=designs===1?candidate('İlk',{applicationDose:{...dose,highPct:.2}}):candidate('İkinci',{applicationDose:dose});
   return {answer:JSON.stringify({formulations:[row],dosages:[{...dose,highPct:.2}]})};
  }});
 for(let i=0;i<2;i++){
  const {report}=await run();
  assert.equal(report.rejectedFormulations[0].title,'İlk');
  assert.deepEqual(report.dosages,[dose]);assert.equal(report.formulations[0].title,'İkinci');
  assert.ok(!saved.flat().includes('İlk'));
 }
 assert.equal(designs,2);assert.equal(audits,1);
});
test('factory checks reject wrong caramel chemistry, ready caramel, and invalid mass',()=>{
 assert.equal(candidateIssues(candidate('Sakkaroz'),b).length,0);
 assert.ok(candidateIssues(candidate('E150a karamel'),b).length);
 assert.ok(candidateIssues(candidate('Amonyum hidroksit'),b).length);
 assert.ok(candidateIssues(candidate('Sakkaroz',{balanced:false}),b).length);
 assert.equal(keyFor(candidate('Sakkaroz')),keyFor(candidate('Sakkaroz',{title:'other'})));
});
test('factory develops five real separate OpenAI candidates and reviewers cannot approve missing IDs',async()=>{
 let calls=0;
 const actual=['Sakkaroz','Glikoz şurubu','Dekstroz','Fruktoz','İnvert şurup'].map(n=>candidate(n));
 const result=await runFactory({brief:b,evidence:{sources:[]},context:{sources:[]},prompt:()=>'',normalize:x=>JSON.parse(x),call:async(system,body)=>{
  calls++;const data=JSON.parse(body);
  if(data.candidates)return{answer:JSON.stringify({reviews:data.candidates.map(x=>({id:x.id,verdict:'pilot',score:85,issue:'pilot denemesi',action:'ölçüm'}))})};
  return{answer:JSON.stringify({title:'Karamel',formulations:calls===1?actual.slice(0,3):actual.slice(3)})};
 }});
 assert.equal(calls,3);assert.equal(result.report.formulations.length,5);assert.equal(result.reviewed,true);
 assert.ok(result.report.formulations.every(f=>f.feedOnly&&f.factoryReview.verdict==='pilot'));
});
test('provider-managed mode bypasses artificial request quota but requires enabled approved model',()=>{
 const env={OPENAI_MODEL:'gpt-test',CHEMLAB_OPENAI_ENABLED:'true',CHEMLAB_OPENAI_USE_PROVIDER_QUOTA:'true',CHEMLAB_OPENAI_RPM:'1',CHEMLAB_OPENAI_RPD:'1'};
 assert.equal(policy('openai',env).ready,true);
 const budget=createBudget(()=>1000,env);for(let i=0;i<10;i++)assert.equal(budget.check(['openai'],true),null);
 env.CHEMLAB_OPENAI_ENABLED='false';assert.equal(budget.check(['openai'],true).code,409);
});
test('duplicate or unsafe alternatives cannot satisfy target; review failure does not certify',async()=>{
 const actual=candidate('Sakkaroz');let calls=0;
 const result=await runFactory({brief:b,evidence:{sources:[]},context:{sources:[]},prompt:()=>'',normalize:x=>JSON.parse(x),call:async(system,body)=>{
  calls++;if(JSON.parse(body).candidates)throw Object.assign(Error('quota'),{status:429});
  return{answer:JSON.stringify({title:'Karamel',formulations:[actual,actual,candidate('E150a hazır karamel')]})};
 }});
 assert.equal(result.reviewed,false);assert.equal(result.factory.eligible,0);
 assert.equal(result.factory.reviewed,0);assert.equal(result.report.formulations.length,0);assert.ok(result.report.rejectedFormulations.some(f=>f.issues.includes('OpenAI denetimi tamamlanmadı.')));assert.deepEqual(result.report.process,[]);
 assert.ok(result.report.rejectedFormulations.length>0);assert.equal(calls,3);
});
test('review rejects chemically impossible formula instead of auto-selecting a local replacement',async()=>{
 const valid=candidate('Glikoz şurubu');
 const result=await runFactory({brief:{...b,revision:{goals:['Düzelt']}},evidence:{sources:[]},context:{sources:[]},prompt:()=>'',normalize:x=>JSON.parse(x),call:async(system,body)=>{
  if(JSON.parse(body).candidates)return{answer:JSON.stringify({reviews:[{id:0,verdict:'reject',score:20,issue:'Reaktör doğrulaması eksik',action:'Yeni yöntem ve ölçüm'}]})};
  return{answer:JSON.stringify({title:'Karamel',formulations:[valid]})};
 }});
 assert.equal(result.reviewed,false);assert.equal(result.factory.eligible,0);
 assert.match(result.report.recommendation,/kullanılmamalı/);
});
test('factory keeps repairing distinct rejected candidates until five reviewed pilots or lack of progress',async()=>{
 const one=candidate('Sakkaroz'),two=candidate('Glikoz şurubu'),three=candidate('Dekstroz'),four=candidate('Fruktoz'),five=candidate('İnvert şurup');
 let develops=0,reviews=0;
 const batches=[[one,one,one],[one,one],[two,two],[three,four],[five]];
 const result=await runFactory({brief:b,evidence:{sources:[]},context:{sources:[]},prompt:()=>'',normalize:x=>JSON.parse(x),call:async(system,body)=>{
   const data=JSON.parse(body);
   if(data.candidates){reviews++;return {answer:JSON.stringify({reviews:data.candidates.map(x=>({id:x.id,verdict:'pilot',score:90,issue:'pilot ölçümü gerekli',action:'deney'}))})};}
   return {answer:JSON.stringify({title:'Karamel',formulations:batches[develops++]||[]})};
 }});
 assert.equal(result.factory.reviewed,5);
 assert.equal(result.reviewed,true);
 assert.equal(develops,5);
 assert.equal(reviews,4);
 assert.equal(new Set(result.report.formulations.map(keyFor)).size,5);
});

test('normalized formulation batches survive a lost audit and are never proposed before review',async()=>{
 const saved=[],log=[];
 const actual=['Sakkaroz','Glikoz şurubu','Dekstroz','Fruktoz','İnvert şurup'].map(n=>candidate(n));
 const run=()=>runFactory({brief:b,evidence:{sources:[]},context:{sources:[]},factorySteps:saved,prompt:()=>'',normalize:x=>JSON.parse(x),call:async(_,json)=>{
  const data=JSON.parse(json);log.push(data.candidates?'audit':'design');
  if(log.length===3)throw Object.assign(Error('offline'),{status:503});
  if(data.candidates)return {answer:JSON.stringify({reviews:data.candidates.map(x=>({id:x.id,verdict:'pilot',score:80,issue:'pilot',action:'ölçüm'}))})};
  return {answer:JSON.stringify({title:'Deneme',formulations:log.length===1?actual.slice(0,3):actual.slice(3)})};
 }});
 assert.equal((await run()).report.formulations.length,0);assert.equal(saved.length,2);
 const r=await run();assert.equal(r.factory.reviewed,5);
 assert.deepEqual(log,['design','design','audit','audit']);assert.equal(r.factory.providerCalls,1);
});
