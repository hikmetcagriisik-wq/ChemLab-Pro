'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {prepare,mount}=require('../expert');
const {candidateIssues,scopeFor,runFactory}=require('../expert-factory');
const {screenMenu}=require('../expert-decisions');
const RD=require('../public/rd-engine'),StageCoach=require('../public/stage-coach');
const connectors=require('../expert-connectors');
// Synthetic provider and sentences. No real model, key, network or company record.
const powder='PRIVATE Siyah havuç ekstrakt tozu ile sıvı renklendirici üret';
const liquid='PRIVATE Siyah havuç sıvı konsantresi ile sıvı renklendirici üret';
const source={id:'L1',title:'Sentetik kaynak',url:'https://example.org/',excerpt:'Test',liveStatus:'retrieved'};
function server(t,openai=async()=>{throw Error('unexpected model call')}){
 const keys=['CHEMLAB_OPENAI_WEB_RESEARCH','CHEMLAB_FACTORY_RD','CHEMLAB_SPECIALIST_AGENTS'];
 const old=keys.map(k=>process.env[k]);keys.forEach((k,i)=>process.env[k]=String(i!==0));
 t.after(()=>keys.forEach((k,i)=>{if(old[i]===undefined)delete process.env[k];else process.env[k]=old[i]}));
 t.mock.method(connectors,'collectConnectors',async()=>{});
 const routes={},effects=[];
 mount({get(){},post(path,...args){routes[path]=args.at(-1)}},{status:()=>({openai:true}),admit:()=>true,
  reserveProvider:()=>effects.push('reserve'),research:async()=>({sources:[source]}),openai:async(system,text)=>{effects.push('model');return openai(system,JSON.parse(text),text)}});
 const send=async(path,body)=>{
  const res={set(){},once(){},code:200,status(code){this.code=code;return this},json(data){this.data=data}};
  await routes[path]({body:{mode:'openai',...body}},res);return res;
 };
 return {effects,preview:body=>send('/api/expert/preview',body),submit:body=>send('/api/expert',body)};
}
const row=(name,form,pct)=>({name,form,pct,role:'renk pigmenti',why:'pilot oran gerekçesi',effect:'işlev',phase:'water',substitutes:[{name:'ikame',condition:'KM yeniden hesapla'}]});
const recipe=(title,rows,extra={})=>({title,kind:'colorant_preparation',targetForm:'liquid_ws',targetPhase:'water',balanced:true,complete:true,rows,
 manufacturingSteps:Array.from({length:5},(_,n)=>({step:'Adım '+n,equipment:'Tank',settings:'pilot',reason:'gerekçe',check:'ölçüm',correction:'dur',execution:'karıştır',record:'kayıt'})),
 quality:Array.from({length:4},(_,n)=>({test:'Test '+n,method:'analiz',target:'kıyas'})),risks:['risk'],advantages:['avantaj'],disadvantages:['sınır'],critical:['durdurma'],useConditions:['kullanım'],phaseCheck:{ok:true},...extra});
const right=recipe('Doğru form',[row('Siyah havuç antosiyanin','ekstrakt tozu',5),row('Su','sıvı',95)]);
const wrong=recipe('Yanlış form',[row('Siyah havuç sıvı konsantresi','sıvı',5),row('Su','sıvı',95)]);

test('preview returns the same identity as the browser and never the written request',async t=>{
 const app=server(t);
 for(const body of [{question:powder},{question:liquid},{question:'Siyah havuç ekstraktı ile renklendirici',material:{input:'extract_powder',output:'liquid'}},
  {question:'Daha koyu olsun',followUp:true,manufacturingTarget:'colorant',priorIntent:RD.intent(powder,'colorant')},
  {question:'Pancar tozu ile dene',followUp:true,manufacturingTarget:'colorant',priorIntent:RD.intent(powder,'colorant')},
  {question:'Mor renklendirici'}]){
  const res=await app.preview(body);
  assert.equal(res.code,200,JSON.stringify(res.data));
  assert.deepEqual(res.data.plan.material??null,RD.materialContext(RD.previewMaterial(body)));
  assert.doesNotMatch(JSON.stringify(res.data),/PRIVATE/);
 }
 const {material}=(await app.preview({question:powder})).data.plan;
 assert.deepEqual([material.raw,material.inputForm,material.targetForm],['black_carrot','extract_powder','liquid']);
 assert.deepEqual(app.effects,[]);
});
test('browser and server read a mixed set of sentences identically',()=>{
 for(const source of ['Siyah havuç','Kırmızı pancar','Spirulina','Paprika'])for(const form of ['','ekstrakt tozu ile ','sıvı konsantresi ile ','ekstraktı ile ','tozu kullanmadan '])
  for(const target of ['sıvı renklendirici','toz renklendirici','renklendirici'])for(const followUp of [false,true]){
   const body={question:source+' '+form+target,manufacturingTarget:'colorant',...(followUp?{followUp,priorIntent:RD.intent(powder,'colorant')}:{})};
   assert.deepEqual(RD.materialContext(prepare(body).intent),RD.materialContext(RD.previewMaterial(body)),JSON.stringify(body));
  }
});
test('contradictions and open forms stop preview and submission before any reservation',async t=>{
 const app=server(t);
 for(const [body,message] of [
  [{question:'Siyah havuç ekstrakt tozu veya sıvı konsantresi ile sıvı renklendirici'},/Tek bir ticari girdi/],
  [{question:'Ekstrakt tozu ile sıvı renklendirici üret'},/pigment kaynağı/],
  [{question:'Siyah havuç ekstraktı ile sıvı renklendirici'},/sıvı mı, toz mu/],
  [{question:'Siyah havuç sıvı konsantresinden kuru karışım hazırla'},/Kurutma yöntemini/],
  [{question:powder,material:{input:'liquid_concentrate'}},/ticari girdi farklı/],
  [{question:powder,material:{output:'dry_blend'}},/hedef ürün farklı/],
  [{question:powder,material:{input:'constructor'}},/seçimi geçersiz/],
  [{question:powder,material:{input:'extract_powder',note:'PRIVATE'}},/seçimi geçersiz/],
  [{question:powder,material:[]},/seçimi geçersiz/],
  [{question:powder,known:{form:'Sıvı konsantre'}},/Proje formundaki/]]){
  for(const send of [app.preview,app.submit]){
   const res=await send(body);
   assert.equal(res.code,422,JSON.stringify(body));assert.match(res.data.error,message);assert.doesNotMatch(res.data.error,/PRIVATE/);
  }
 }
 assert.deepEqual(app.effects,[]);
});
test('an open dialogue about an existing pilot still works but a direct conflict stops',()=>{
 const body={question:'Siyah havuç ekstraktı neden çöker?',consult:true,followUp:true,manufacturingTarget:'colorant'};
 assert.equal(prepare(body).targetErrors,undefined);
 assert.ok(prepare({...body,question:powder,material:{input:'oleoresin'}}).targetErrors);
 assert.ok(prepare({...body,question:'Siyah havuç ekstraktı ile renklendirici',aim:'idea'}).targetErrors);
});
test('every specialist and the coordinator receive one identity without the raw sentence',async t=>{
 const bodies=[],peer=require('../scripts/peer-fixture.cjs');
 const review=role=>({role,findings:['Kontrol et'],tests:['Kontrol örneği'],sourceIds:['L1'],limitations:'Ölçüm gerekli.',disposition:'test',ranges:[]});
 const app=server(t,async(system,x,text)=>{
  assert.doesNotMatch(system+text,/PRIVATE/);
  assert.match(system,/Siyah havuç/);assert.match(system,/Ekstrakt tozu/);bodies.push(x);
  if(x.roles)return {answer:JSON.stringify({reviews:x.roles.map(({role})=>({...review(role),...peer(x,role)}))})};
  return {answer:JSON.stringify({answer:'Öneri',ideas:[]})};
 });
 const res=await app.submit({question:powder,consult:true,aim:'idea'});
 assert.equal(res.code,200);assert.equal(bodies.length,5);
 assert.deepEqual(bodies[4].material,RD.materialContext(RD.intent(powder,'colorant')));
 assert.deepEqual(bodies[4].optionMenu,[]);assert.deepEqual(res.data.ideas,[]);
});
test('a wrong commercial form cannot enter the menu, the factory or a replayed checkpoint',async()=>{
 const brief=prepare({question:powder}),good=prepare({question:liquid});
 assert.deepEqual(screenMenu(brief).options,[]);assert.ok(screenMenu(good).options.length>=2);
 assert.deepEqual(candidateIssues(right,brief),[]);
 assert.match(candidateIssues(wrong,brief).join(' '),/Beklenen girdi · Ekstrakt tozu/);
 assert.match(candidateIssues(recipe('Toz ürün',right.rows,{targetPhase:'dry_blend'}),brief).join(' '),/toz aday/);
 assert.deepEqual(scopeFor(brief).material,RD.materialContext(brief.intent));
 assert.equal(scopeFor(prepare({question:'Mor renklendirici'})).material,undefined);
 const steps=[],saved=[];let designs=0;
 const run=()=>runFactory({brief:{...brief,revision:{goals:[]}},evidence:{},context:{},factorySteps:steps,prompt:()=>'',normalize:x=>JSON.parse(x),
  saveCandidates:list=>saved.push(...list.map(x=>x.title)),call:async(_,json)=>{
   const x=JSON.parse(json);
   if(x.candidates)return {answer:JSON.stringify({reviews:x.candidates.map((_,id)=>({id,verdict:'pilot',score:80,issue:'deneme',action:'ölçüm'}))})};
   designs++;return {answer:JSON.stringify({formulations:[designs===1?wrong:right]})};
  }});
 for(let i=0;i<2;i++){
  const {report}=await run();
  assert.deepEqual(report.formulations.map(f=>f.title),['Doğru form']);
  assert.equal(report.rejectedFormulations[0].title,'Yanlış form');
 }
 assert.ok(!saved.includes('Yanlış form'));assert.equal(designs,2);
});
test('a wrong candidate stored in a report cannot be selected, drafted or transferred',()=>{
 const d=RD.localReport(RD.intent(powder,'colorant'));
 d.report.formulations=[wrong,right].map(f=>({...f,reason:'Sentetik',rows:f.rows.map(x=>({...x}))}));
 const options=RD.rankedOptions(d);
 assert.equal(options.find(x=>x.f.title==='Yanlış form').selectable,false);
 assert.equal(options.find(x=>x.f.title==='Doğru form').selectable,true);
 assert.equal(RD.autoDraft(d)===0,false);
});
test('a revision drops the old form when the source changes and accepts records without a form',()=>{
 const prior=RD.intent(powder,'colorant'),next=(question,extra={})=>prepare({question,followUp:true,manufacturingTarget:'colorant',priorIntent:prior,...extra});
 const kept=next('Biraz daha koyu').intent;
 assert.equal(kept.inputForm,'extract_powder');assert.equal(kept.outputLiquid,true);
 const changed=next('Kırmızı pancar ile yap',{known:{form:'Ekstrakt'}}).intent;
 assert.equal(changed.raw,'beet');assert.equal(changed.inputForm,undefined);
 const dry=next('Sprey kurutma toz olsun').intent;
 assert.equal(RD.targetOf(dry),'powder_sd');assert.equal(dry.outputLiquid,undefined);
 const old=prepare({question:'Daha koyu',followUp:true,manufacturingTarget:'colorant',priorIntent:{raw:'black_carrot',pigment:'anthocyanin',color:'purple'},known:{form:'Toz'}});
 assert.equal(old.targetErrors,undefined);assert.equal(old.intent.raw,'black_carrot');assert.equal(old.intent.inputForm,undefined);
 // An excluded source is not reintroduced by the previous record.
 const out=next('Siyah havuç kullanmadan mor renklendirici').intent;
 assert.notEqual(out.raw,'black_carrot');assert.equal(out.inputForm,undefined);
});
test('stage review carries only codes and still accepts records saved before the separation',()=>{
 const intent=RD.intent(powder,'colorant'),d={brief:{manufacturingTarget:'colorant',intent,known:{ph:3.4}}};
 const r=StageCoach.profile(d,1),body=StageCoach.request(r);
 assert.equal(r.topics.inputForm,'extract_powder');assert.equal(r.topics.outputLiquid,true);
 assert.ok(StageCoach.summary(r).includes('Ticari girdi · Ekstrakt tozu'));assert.ok(StageCoach.summary(r).includes('Hedef ürün · Sıvı'));
 const b=prepare(body);
 assert.equal(b.targetErrors,undefined);assert.deepEqual(RD.materialContext(b.intent),RD.materialContext(intent));
 const old={v:2,stage:'formula',target:'colorant',matrix:{},known:{},topics:{raw:'black_carrot',pigment:'anthocyanin'}};
 assert.equal(StageCoach.validate(StageCoach.request(old)).topics.inputForm,undefined);
 for(const topics of [{...r.topics,inputForm:'PRIVATE'},{pigment:'beet',inputForm:'powder'},{...r.topics,outputLiquid:'yes'}])
  assert.throws(()=>StageCoach.request({...r,topics}));
});
