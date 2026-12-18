
'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {source,calculate,compare}=require('../public/batch-cost');
const trial={kg:100,output:90,rows:[{name:'A',pct:80},{name:'B',pct:20}],prices:[1,6],
  minutes:30,hourly:100,extras:20,target:3};
test('cost uses gross input once and divides by accepted mass, including time and expenses',()=>{
  assert.deepEqual(calculate(trial),{raw:200,line:50,costs:[80,120],total:270,unit:3,yieldPct:90,
    attainable:true,delta:0,required:90});
  const unknown=calculate({...trial,output:null,target:2});
  assert.equal(unknown.unit,null);
  assert.equal(unknown.delta,null);
  assert.equal(unknown.yieldPct,null);
  assert.equal(unknown.attainable,false);
  assert.equal(calculate({...trial,prices:[0,0],extras:0,hourly:0}).unit,0);
});
test('cost rejects incomplete or invalid quantities without assuming missing prices or losses',()=>{
  for(const edit of [{kg:0},{prices:[1,null]},{prices:[-1,2]},{prices:[1]},{output:101},{output:0},
    {hourly:NaN},{minutes:0},{extras:null},{target:0},{rows:[{name:'A',pct:99.99}]},{prices:[1e308,0]}])
    assert.throws(()=>calculate({...trial,...edit}));
});
test('equivalence, price units and time basis are required to rank frozen results',()=>{
  const a={currency:'EUR',timing:'plan',unit:2,equivalent:true};
  const b={...a,unit:1.5};
  assert.deepEqual(compare([a,b,b]),[{best:false,difference:0},{best:true,difference:-0.5},{best:true,difference:-0.5}]);
  for(const change of [{currency:'USD'},{timing:'observed'},{unit:null},{equivalent:false}])
    assert.equal(compare([a,{...b,...change}]),null);
});
test('recipe output is read only for an approved input pilot, never an extraction or another family',()=>{
  const food={productFamily:'sauce',pilotInput:{outputKg:'0,96'},batchKg:1,ingredients:[],validation:{status:'balanced_draft'}};
  const p={productRecipe:food,family:'sauce'};
  assert.equal(source(p).output,0.96);
  assert.equal(source({...p,source:'extraction'}),null);
  assert.equal(source({...p,family:'seasoning'}),null);
  assert.equal(source({...p,productRecipe:{...food,pilotInput:null}}),null);
  const snap={pigment:'A',mode:'powder_sd',batchKg:100,rows:[{name:'A',pct:100,price:45}]};
  const value=source({...p,source:'rnd',rndSnapshot:snap});
  assert.equal(value.liquid,false);
  assert.equal(value.output,null);
  assert.equal('price' in value.rows[0],false);
});

test('Output yield is charged once before downstream transfer loss',()=>{
  const {applicationCost}=require('../public/batch-cost');
  const {evaluateOffers}=require('../public/engineering');
  const {unit}=calculate(trial);
  const dose={pct:'0.125',finishedKg:'200'};
  assert.equal(applicationCost(unit,dose,null,90),null);
  assert.throws(()=>applicationCost(unit,dose,100,90));
  assert.throws(()=>applicationCost(unit,dose,-1,90));
  const result=applicationCost(unit,dose,20,90);
  const offer=evaluateOffers([{price:unit,unit:'ppm',dose:1250,id:'A',loss:20}],200).rows[0];
  assert.equal(result.requiredKg,0.3125);
  assert.equal(result.total,offer.batchCost);
  assert.ok(Math.abs(result.total-0.9375)<1e-12);
  assert.equal(result.shortage,0);
  assert.equal(applicationCost(unit,dose,0,0.125).shortage,0.125);
  assert.equal(applicationCost(unit,{pct:'0.125'},0,90).total,null);
});
test('Rank equivalent preparations by spend per finished kg only on a consistent basis',()=>{
  const a={currency:'EUR',timing:'plan',unit:2,equivalent:true,hasDose:true,use:{perKg:0.04}};
  const b={...a,unit:3,use:{perKg:0.03}};
  assert.equal(compare([a,b])[1].best,true);
  assert.equal(compare([a,{...b,use:null}]),null);
  assert.equal(compare([a,{...b,hasDose:false}]),null);
});
