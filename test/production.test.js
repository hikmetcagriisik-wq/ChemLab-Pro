'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {describe,capture}=require('../public/production');

test('pilot conditions and steps come from the matching document only',()=>{
  const draft={family:'sauce',targetPh:null,processTemp:0,batchKg:999,productRecipe:{
    productFamily:'sauce',productName:'Test',batchKg:3,pilotInput:{},processSteps:['step'],qualityChecks:['check']}};
  const p=describe(draft);
  assert.equal(p.kg,3);
  assert.match(p.conditions,/Toplam giriş · 3 kg · pH belirtilmedi · 0 °C/);
  assert.deepEqual(p.steps,['step']);
  assert.deepEqual(p.checks,['check']);
  assert.equal(describe({...draft,family:'seasoning'}).food,null);
  assert.equal(describe({...draft,family:'colorant'}),null);
});
test('dry feed never becomes final batch, extracted ingredients do not inherit sauce steps',()=>{
  const x=describe({source:'extraction',family:'other',batchKg:90,extractionInputs:{
    rawKg:11,ph:5,targetExtract:'Test'},productRecipe:{batchKg:100,processSteps:['wrong']}});
  assert.equal(x.kg,11);assert.equal(x.context.batchKg,null);
  assert.equal(x.ph,5);
  assert.doesNotMatch(x.steps.join(' '),/wrong/);
});
test('frozen transfer preserves proportions and excludes prices and unrelated state',()=>{
  const rows=[{name:'Test',pct:10,fn:'A',price:990},{name:'Water',pct:90,fn:'B'}];
  const r={batchKg:4,targetPh:4.2,processTemp:85,mode:'liquid',cost:'private'};
  const snap=capture(r,rows,'demo','powder');
  rows[0].pct=9.95;r.batchKg=5;
  assert.equal(snap.rows[0].pct,10);
  assert.equal(snap.batchKg,4);
  assert.doesNotMatch(JSON.stringify(snap),/price|private|cost/);
  assert.throws(()=>capture(r,rows),/100/);
  assert.throws(()=>capture({...r,targetPh:16},snap.rows),/pH/);
});

test('server-side colour proposals reject partial totals, booleans and array coercion',()=>{
  const {reviewAlternative}=require('../server');
  for(const percent of [89.99,[90],true,'90 kg']){
    const check=reviewAlternative({primaryKey:'anthocyanin',secondaryKey:'none',dosePct:0.1,
      solubilityForm:'water_soluble',phaseSystem:'aqueous',
      formula:[{ingredient:'Pigment',percent:10},{ingredient:'Su',percent}]},{},'Sulu renklendirici');
    assert.equal(check.status,'blocked');
    assert.match(check.blockers.join(' '),/kütle dengesi|geçerli yüzde/);
  }
});

const {compatibility}=require('../public/production');
const aq={mode:'liquid',primaryKey:'anthocyanin',clearSolution:true,targetPh:3.4,
  primaryGrade:{pigment:'anthocyanin',solubility:'water_soluble',phMin:3,phMax:4}};
const balanced=[{name:'Test',pct:100,fn:'A'}];
test('clear solution distinguishes soluble from dispersed and guards pH for each phase',()=>{
  assert.match(capture(aq,balanced).checks.join(' '),/Mor ton/);
  for(const targetPh of [null,2.9,4.1])assert.throws(()=>capture({...aq,targetPh},balanced),/pH/);
  const pair={...aq,secondaryKey:'paprika',blendPct:75};
  for(const solubility of ['water_dispersible','emulsion','unspecified','oil_soluble'])
    assert.throws(()=>capture({...pair,secondaryGrade:{pigment:'paprika',solubility}},balanced),/B ·/);
  assert.throws(()=>capture({...pair,blendPct:100},balanced),/A payı/);
  assert.throws(()=>capture({...aq,aiFormulaOverride:[{}]},balanced),/Özel/);
});
test('anhydrous pilot is independent of W/O and has no water phase',()=>{
  const oil={mode:'anhydrous',carrier:'mct_oil',primaryKey:'paprika',primaryGrade:{
    pigment:'paprika',solubility:'oil_soluble',commercialForm:'oleoresin'}};
  assert.deepEqual(compatibility(oil).blocks,[]);
  for(const bad of [{carrier:'ro_water'},{primaryGrade:null},{bufferPct:2},{emulsifierPct:2},
    {primaryKey:'anthocyanin'},{preservative:'sorbate_benzoate',preservativePct:1}])
    assert.throws(()=>capture({...oil,...bad},balanced));
  assert.throws(()=>capture({...oil,mode:'liquid'},balanced),/O.W/);
  assert.match(capture({...oil,mode:'oil_emulsion'},balanced).checks.join(' '),/ayrışma/);
  assert.match(capture({...aq,mode:'oil_from_water'},balanced).checks.join(' '),/İç su/);
});

const {emulsion}=require('../public/production');
const trial={type:'O/W',oil:2,water:8};
test('phase mass follows declared system, blank readings never imply zero separation',()=>{
  assert.equal(emulsion(trial).dispersed,20);
  assert.equal(emulsion({...trial,type:'W/O'}).dispersed,80);
  assert.equal(emulsion(trial).separation,undefined);
  for(const change of [{oil:0},{water:-1},{type:''},{total:0},{limit:1},{water:'8'}])
    assert.throws(()=>emulsion({...trial,...change}));
});
test('separated layer is a height fraction with an optional user limit',()=>{
  const data={...trial,total:80,layer:4,hours:24,temp:0};
  assert.equal(emulsion(data).separation,5);
  assert.equal(emulsion(data).exceeds,null);
  assert.equal(emulsion({...data,limit:5}).exceeds,false);
  assert.equal(emulsion({...data,limit:4.9999}).exceeds,true);
  assert.equal(emulsion({...data,layer:0}).separation,0);
  for(const change of [{layer:81},{total:null},{layer:null},{temp:null},{hours:-1},{limit:101}])
    assert.throws(()=>emulsion({...data,...change}));
});

const {tankPlan}=require('../public/production');
const batch={kg:220,density:1.1,minL:60,maxL:90};
test('sequential equal tank charges close mass and volume with optional time',()=>{
  const p=tankPlan(batch);
  assert.equal(p.cycles,3);
  assert.equal(p.minutes,null);
  assert.ok(Math.abs(p.chargeKg*p.cycles-220)<1e-9);
  assert.ok(Math.abs(p.chargeL*p.cycles-200)<1e-9);
  const t=tankPlan({...batch,flow:20,passes:2,fixed:5});
  assert.ok(Math.abs(t.pumping-20)<1e-9);
  assert.ok(Math.abs(t.minutes-35)<1e-9);
  assert.equal(tankPlan({...batch,kg:0.1+0.2,density:1,minL:0.05,maxL:0.1}).cycles,3);
});
test('tank plan refuses infeasible loads, invalid units and partial timing',()=>{
  for(const edit of [{minL:75},{maxL:55},{kg:5},{density:0},{density:'1.1'},{kg:Infinity},
    {flow:1},{fixed:0,flow:1,passes:1.5},{flow:0,passes:2,fixed:1},{flow:1,passes:2,fixed:-1}])
    assert.throws(()=>tankPlan({...batch,...edit}));
});

test('Do not reinterpret a legacy potassium buffer as carbonate or hydroxide',()=>{
  const {compatibility}=require('../public/production');
  const x={mode:'liquid',bufferPct:1};
  assert.match(compatibility({...x,buffer:'potassium_carb'}).blocks.join(' '),/belirsiz/);
  assert.match(compatibility({...x,buffer:'koh'}).checks.join(' '),/KOH/);
  assert.doesNotMatch(compatibility({...x,buffer:'k2co3'}).checks.join(' '),/KOH/);
});

test('pH comparison separates the commercial form from generic ranges, with no change to either pigment',()=>{
  const {phReview}=require('../public/production');
  const pigments={a:{name:'A',phMin:2,phMax:6},b:{name:'B',phMin:null,phMax:null}};
  const r={primaryKey:'a',secondaryKey:'b',mode:'liquid',targetPh:3,
    primaryGrade:{pigment:'a',phMin:3,phMax:4},secondaryGrade:{pigment:'other',phMin:1,phMax:8}};
  const points=[{label:'measured',ph:3},{label:'estimate',ph:5}];
  const copy=structuredClone(r);
  const [a,b]=phReview(r,pigments,points);
  assert.equal(a.values[0].grade,'aralıkta');
  assert.equal(a.values[1].grade,'üst sınırın üzerinde');
  assert.equal(a.values[1].screen,'aralıkta');
  assert.equal(b.values[0].grade,'sınırlar eksik');
  assert.equal(b.values[0].screen,'sınırlar eksik');
  assert.deepEqual(copy,r);
  for(const patch of [{mode:'anhydrous'},{aiFormulaOverride:[{}]}])assert.throws(()=>phReview({...r,...patch},pigments,points));
  assert.throws(()=>phReview(r,pigments,[{ph:null}]));
});


test('clarity uses measured endpoint, dose and grade pH, never substitutes a missing reading',()=>{
  const {clarityReview}=require('../public/production');
  const record={method:'M1',sample:'T2',before:2,after:0.7,limit:0.7,dose:0.08,ph:3.4};
  const save=t=>capture(aq,balanced,'A','B',t).clarity;
  assert.equal(save().status,'pending');
  const result=save(record);
  assert.equal(result.status,'screened');
  assert.equal(result.delta,-1.3);
  assert.equal(save({...record,after:0,limit:0}).after,0);
  assert.equal(clarityReview({...aq,clearSolution:false},record),null);
  for(const bad of [{before:null},{before:-1},{limit:''},{limit:NaN},{after:Infinity},{dose:0},{ph:null},{method:' '},{sample:''}])
    assert.throws(()=>save({...record,...bad}));
  assert.throws(()=>save({...record,after:0.701}),/sınırı aşıldı/);
  assert.throws(()=>save({...record,ph:4.1}),/Ölçülen pH/);
  const pair={...aq,secondaryKey:'B',secondaryGrade:{pigment:'B',phMin:3.4}};
  assert.equal(clarityReview(pair,{...record,ph:3.3}).status,'failed');
  record.sample='changed';
  assert.equal(result.sample,'T2');
});



test('UHT milk carries the duration and both grades through pilot review without assuming heat stability',()=>{
  const {matrixReview}=require('../public/production');
  const {analyse}=require('../public/brief');
  const milk=analyse({brief:'Yellow UHT milk 138°C 3 seconds pH 6.6'});
  assert.equal(milk.family,'colorant');
  assert.equal(milk.seconds,3);
  const g={pigment:'betaCarotene',commercialForm:'emulsion',solubility:'water_dispersible'};
  const r={mode:'liquid',primaryKey:g.pigment,primaryGrade:g,targetPh:6.6,processTemp:138};
  assert.deepEqual(matrixReview(r,milk).blocks,[]);
  assert.match(matrixReview(r,milk).checks.join(' '),/protein çökelmesi/);
  assert.match(matrixReview(r,analyse({brief:'UHT süt sarı'})).blocks.join(' '),/süresini/);
  for(const patch of [{targetPh:null},{processTemp:null},{primaryGrade:null},{primaryGrade:{...g,solubility:'oil_soluble'}},
    {secondaryKey:'caramel'},{aiFormulaOverride:[{}]},{primaryKey:'caramel',primaryGrade:{...g,pigment:'caramel'}}])
    assert.ok(matrixReview({...r,...patch},milk).blocks.length);
});
test('pistachio colour trials distinguish hue, food flavour and matrix information',()=>{
  const {matrixReview}=require('../public/production');
  const {analyse}=require('../public/brief');
  const r={mode:'liquid',primaryKey:'safflower',primaryGrade:{pigment:'safflower',commercialForm:'extract',solubility:'water_soluble'}};
  const plan=analyse({brief:'Antep fıstığı yeşili',base:'water'});
  assert.match(matrixReview(r,plan).blocks.join(' '),/Yeşil hedef/);
  const pair={...r,secondaryKey:'phycocyanin',secondaryGrade:{...r.primaryGrade,pigment:'phycocyanin'}};
  assert.deepEqual(matrixReview(pair,plan).blocks,[]);
  assert.match(matrixReview(pair,analyse({brief:'Pistachio green'})).blocks.join(' '),/fazını/);
  assert.deepEqual(matrixReview(r,analyse({brief:'Antep fıstığı aroması'})).checks,[]);
});



test('documented heat limits are per-grade simultaneous maxima, never an interpolated schedule',()=>{
  const {heatLimits,matrixReview}=require('../public/production');
  const heat=heatLimits({maxC:138,maxSeconds:3,reference:' TDS-A '});
  assert.equal(heat.reference,'TDS-A');
  for(const patch of [{maxC:null},{maxSeconds:0},{maxC:Infinity},{reference:' '},{maxSeconds:'3'}])
    assert.throws(()=>heatLimits({...heat,...patch}));
  const base={processTemp:138,primaryKey:'x',primaryGrade:{pigment:'x',heat},holdSeconds:3};
  const check=patch=>matrixReview({...base,...patch},null);
  assert.equal(check({}).blocks.length,0);
  assert.match(check({processTemp:139,holdSeconds:1}).blocks.join(' '),/sıcaklık üst/);
  assert.match(check({processTemp:80,holdSeconds:4}).blocks.join(' '),/süre üst/);
  assert.match(check({secondaryKey:'y',secondaryGrade:{pigment:'y',heat:{...heat,maxC:120}}}).blocks.join(' '),/B ·/);
  assert.ok(check({holdSeconds:null}).blocks.length);
  assert.ok(matrixReview({...base,holdSeconds:null},{seconds:3}).blocks.length);
  assert.doesNotMatch(check({}).checks.join(' '),/TDS-A/);
});

