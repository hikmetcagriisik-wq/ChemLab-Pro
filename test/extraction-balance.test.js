'use strict';
const {evaluate}=require('../public/extraction-balance');
const test=require('node:test');
const assert=require('node:assert/strict');
const measured={feedKg:50,feedSolids:20,feedMarker:500,liquidKg:60,cakeKg:35,
  productKg:10,productSolids:40,productMarker:400,recycleKg:60,otherKg:5,
  solventIn:20,solventOut:18,scaleDryKg:25};
test('wet charge and dry assay bases are separated, blend recovery is on analyte mass',()=>{
  const a=evaluate(measured);
  assert.deepEqual(a.issues,[]);
  assert.deepEqual(a.result,{dryKg:10,extractDryKg:4,markerPct:80,yieldPct:40,
    recoveryPct:90,differenceKg:0,closurePct:100,factor:2.5,scaledFeedKg:125,scaledLiquidKg:150});
});
test('missing solvent, output or markers never imply zero, actual zero is meaningful',()=>{
  assert.deepEqual(evaluate({rawKg:15,ratio:5,cycles:2,recoveryTargetPct:90}).result,{});
  const a=evaluate({...measured,otherKg:null,solventOut:undefined,productMarker:0});
  assert.equal(a.result.closurePct,undefined);
  assert.equal(a.result.recoveryPct,undefined);
  assert.equal(a.result.markerPct,0);
  assert.equal(evaluate({...measured,otherKg:0}).result.differenceKg,5);
});
test('invalid, contradictory and over-limit measurements are flagged without clipping',()=>{
  for(const change of [{feedKg:0},{feedSolids:101},{productMarker:600},{productSolids:-1},
    {feedMarker:0},{solventIn:0},{solventOut:23},{otherKg:7},{feedKg:true},{cakeKg:'invalid'}]){
    assert.ok(evaluate({...measured,...change}).issues.length);
  }
  assert.equal(evaluate({...measured,productMarker:600}).result.markerPct,120);
  assert.match(evaluate({limit:3,residue:4}).summary,/referansı gerekli/);
  assert.match(evaluate({limit:3,residue:4,reference:'sentetik'}).issues[0],/aşıyor/);
});


test('partial measurements cannot hide an excessive marker or impossible total output',()=>{
  assert.match(evaluate({productKg:8,productSolids:10,productMarker:200000}).issues.join(' '),/Belirteç kütlesi/);
  const partial=evaluate({feedKg:5,liquidKg:3,productKg:7,cakeKg:2});
  assert.match(partial.issues.join(' '),/giriş kütlesini/);
  assert.equal(partial.result.closurePct,undefined);
});
test('only explicitly confirmed water extracts with a measured wet mass and dry fraction can transfer',()=>{
  const {dryingSource}=require('../public/extraction-balance');
  const m={productKg:10,productSolids:40};
  const source={solvent:'water',waterOnly:true,code:'EX-1',measurements:m};
  assert.deepEqual(dryingSource({...source,rawMaterial:'PRIVATE',measurements:{...m,reference:'PRIVATE',scaleDryKg:20}}),source);
  for(const change of [{solvent:'ethanol_water'},{solvent:'oil'},{solvent:'other'},{waterOnly:1},{waterOnly:false},{code:''},
      {measurements:{rawKg:5,ratio:10,cycles:2}},{measurements:{...m,productKg:0}},{measurements:{...m,productSolids:100}},
      {measurements:{...m,productSolids:0}},{measurements:{...m,solventIn:95}},{measurements:{...m,solventOut:50}},
      {measurements:{...m,residue:1}},{measurements:{...m,feedKg:5,feedSolids:20}},
      {measurements:{...m,productMarker:500000}}])assert.throws(()=>dryingSource({...source,...change}));
});

test('wet extraction cannot supply more water than the measured input even if other outputs are unknown',()=>{
  const {dryingSource}=require('../public/extraction-balance');
  const source={code:'X',solvent:'water',waterOnly:true};
  const m={feedKg:50,feedSolids:98,liquidKg:0,productKg:10,productSolids:40};
  assert.throws(()=>dryingSource({...source,measurements:m}),/su kütlesi/);
  assert.ok(dryingSource({...source,measurements:{...m,liquidKg:5}}));
});
