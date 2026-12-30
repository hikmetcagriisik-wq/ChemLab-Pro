'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const R=require('../public/measurement-review'),D=require('../public/drying'),RD=require('../public/rd-engine');
const {prepare,mount}=require('../expert'),{selectRoles}=require('../expert-specialists');
const value={v:1,family:'spray',codes:['wet_powder','flow_gap']};
const open=()=>R.request(value);
const result=()=>({answer:'Olasılıklar',investigations:value.codes.map(id=>({id,hypothesis:'Yöntem farkı',
 alternative:'Ürün farkı',experiment:'Eşleştirilmiş ölçüm',stop:'Yöntem doğrulanmadı',sourceIds:['L1']}))});
test('observed trial state and uncertainty determine the local advice, no operator, lot, quantity or method travels',()=>{
 const sample={owner:'PRIVATE',method:'PRIVATE QUAL',lot:'PRIVATE',metric:'ph',unit:'pH',low:3,high:4};
 for(const [number,uncertainty,state,topic] of [[4.3,0.1,'outside','ph_high'],[2.5,0.1,'outside','ph_low'],
 [4,0.2,'overlap','ph_overlap'],[3.578,null,'unknown','ph_unknown'],[3.5,0.2,'inside',null]]){
  const t=R.forTrial({},{kind:'sauce'},{...sample,value:number,uncertainty,state});
  if(topic){
   assert.deepEqual(t,{v:1,family:'sauce',codes:[topic]});
   const b=R.request(t);assert.doesNotMatch(JSON.stringify(b),/PRIVATE|3\.578/);
   assert.equal(prepare(b).manufacturingTarget,'sauce');
  }else assert.equal(t,null);
 }
 assert.throws(()=>R.forTrial({},{},{...sample,value:1,uncertainty:0.1,state:'inside'}));
});
test('spray notes use numeric data and distinguish missing measurements from a proven deviation',()=>{
 const d=RD.localReport(RD.intent('Spirulina sprey kurutma 250 kg'));d.projectId='PRIVATE';
 const s={source:D.spraySource(d,d.report.formulations[0],250),
  measured:{feedKg:250,feedKM:15,powder:30,powderMoisture:5,feedStrength:10,powderStrength:60},
  process:{machine:'PRIVATE',atomizer:'PRIVATE',inlet:null,outlet:null,rate:110,minutes:120,aw:0.42,awTemp:22}};
 assert.deepEqual(R.forSpray(s),value);
 const brief=prepare(R.request(R.forSpray(s)));
 assert.deepEqual(brief.known,{});assert.equal(brief.intent.color,'unknown');
 assert.doesNotMatch(JSON.stringify(brief.measurementReview),/PRIVATE|Spirulina|110|0\.42/);
 for(const role of ['drying','analytical','transfer','experiment','independent','coordinator'])assert.ok(selectRoles(brief).includes(role));
 s.process.rate=125;s.measured.powderMoisture=4;assert.equal(R.forSpray(s),null);
 s.measured.powderStrength=90;assert.deepEqual(R.forSpray(s).codes,['colour_basis']);
 s.measured.powderStrength=null;s.measured.feedStrength=null;s.process.aw=null;s.process.awTemp=null;
 assert.deepEqual(R.forSpray(s).codes,['missing_colour','aw_missing']);
 s.measured.powder=0;s.measured.powderMoisture=null;assert.deepEqual(R.forSpray(s).codes,['no_powder']);
});
test('review transport and server refuse unlisted text or context, provider switches and duplicate topics',()=>{
 for(const change of [{question:'extra'},{mode:'gemini'},{known:{}},{archiveChecks:[]},{scope:'local'},{consult:false},
  {aim:'idea'},{history:[]},{parallelPanels:true},{measurementReview:null},{useCompanyChecks:true},
  ...[{codes:[]},{codes:['unknown']},{codes:['toString']},{codes:['wet_powder','wet_powder']},
    {family:'food'},{v:2},{owner:'PRIVATE'}].map(x=>({measurementReview:{...value,...x}}))]){
   const body={...open(),...change};assert.throws(()=>R.validate(body));assert.ok(prepare(body).targetErrors);
 }
 for(const family of ['spray','sauce','emulsion','dairy','colour','seasoning','food','beverage','glaze','extraction']){
   const b=prepare(R.request({v:1,family,codes:['moisture_unknown']}));
   assert.equal(b.intent.color,'unknown');assert.deepEqual(b.known,{});assert.equal(b.archiveChecks.length,0);
 }
});
test('review requires one pair of distinct hypotheses per signal and retrieved, excerpted evidence',()=>{
 const review=R.summary(value),sources=[{id:'L1',liveStatus:'retrieved',excerpt:'Sentetik metin'}];
 assert.equal(R.checkAnswers(result(),review,sources).length,2);
 for(const extra of [{liveStatus:'link_only'},{excerpt:''},{id:'FAKE'}])
  assert.throws(()=>R.checkAnswers(result(),review,[{...sources[0],...extra}]));
 for(const mutate of [v=>v.investigations.pop(),v=>v.investigations[0].alternative='Yöntem farkı',
  v=>v.investigations[0].id='flow_gap',v=>v.investigations[0].sourceIds=['X'],v=>v.investigations[1].script='do',
  v=>v.answer='',v=>v.investigations[1].experiment='x'.repeat(601)]){
  const x=result();mutate(x);assert.throws(()=>R.checkAnswers(x,review,sources));
 }
});
test('private engineering checklist requires separate choice and is frozen into the exact Windows preview',()=>{
 const old=process.env.CHEMLAB_FACTORY_RD;process.env.CHEMLAB_FACTORY_RD='true';
 try{
  let preview,calls=0,approved;
  mount({locals:{windowsApi:{view:()=>({}),preview:x=>{approved=x;return true}}},
   post(path,...fns){if(path==='/api/expert/preview')preview=fns.at(-1)}},
   {status:()=>({openai:true}),companyChecks:()=>{calls++;return ['PRIVATE','pH değişimi ve renk retansiyonunu kontrol et.']}});
  const invoke=body=>preview({body},{json:v=>v,set(){},status(){return this}});
  const shared={mode:'openai',question:'Kırmızı içecek'};
  assert.equal(invoke(shared).plan.checks,0);assert.equal(calls,0);
  assert.deepEqual(invoke(open()).plan.measurementReview,R.summary(value));assert.equal(calls,0);
  const opt=invoke({...shared,useCompanyChecks:true,archiveChecks:['phase']});
  assert.equal(calls,1);assert.deepEqual(opt.plan.archiveChecks,['phase','acidity']);
  assert.deepEqual(approved.archiveChecks,opt.plan.archiveChecks);assert.doesNotMatch(JSON.stringify(opt),/PRIVATE/);
 }finally{if(old===undefined)delete process.env.CHEMLAB_FACTORY_RD;else process.env.CHEMLAB_FACTORY_RD=old}
});
