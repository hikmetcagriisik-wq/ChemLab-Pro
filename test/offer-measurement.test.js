
'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {offerMeasurement,offerTrial}=require('../public/projects');
const conditions={pigment:'anthocyanin',ph:3.1};
const spectrum={pigment:conditions.pigment,sampleCode:'S1',methodCode:'V1',wavelength:520,pathLength:1,solvent:'Su',massG:0.1,prepVolume:100,df:2,abs:0.4,blank:0.1,window:{instrument:'D1',low:0.1,high:0.8}};
const a={...conditions,materialId:'L',spectrum};
const b={...conditions,materialId:'P',spectrum:{...spectrum,sampleCode:'S2',abs:0.7,dryBasis:true,solids:80}};
test('Recompute on weighed commercial material even if the displayed E1% is on solids',()=>{
  const m=offerMeasurement(b);
  assert.ok(Math.abs(m.asIs-12)<1e-10);
  for(const [n,u] of [['1000','ppm'],['0.1','pct'],['100','g100']]){
    const result=offerTrial(a,{...m,asIs:99999},n,u);
    assert.equal(result.pct,'0.05');
    assert.equal(result.ppm,'500');
  }
});
test('Incompatible or incomplete evidence cannot generate trial doses',()=>{
  for(const change of [{ph:null},{ph:3.2},{materialId:'L'},{pigment:'paprika'}])
    assert.throws(()=>offerTrial(a,{...b,...change},'1','pct'));
  for(const change of [{sampleCode:'s1'},{sampleCode:''},{window:null},{methodCode:null},{methodCode:'V2'},
    {wavelength:521},{solvent:'Etanol'},{pathLength:2},{abs:1},{solids:null},{window:{...spectrum.window,instrument:'D2'}}])
    assert.throws(()=>offerTrial(a,{...b,spectrum:{...b.spectrum,...change}},1,'pct'));
  assert.throws(()=>offerTrial(a,b,12,'CU'));
  assert.throws(()=>offerTrial(b,a,80,'pct'));
  assert.throws(()=>offerTrial(a,b,null,'pct'));
});

test('Pilot colour uses the selected space and an explicit inclusive tolerance',()=>{
  const {trialColour}=require('../public/projects');
  const data={space:'hunter',standard:[50,-1,-2],sample:[50,2,2],referenceCode:'REF',sampleCode:'TEST',method:'M1',limit:5};
  const hunter=trialColour(data);
  assert.equal(hunter.distance,5);
  assert.equal(hunter.within,true);
  assert.equal(trialColour({...data,limit:4.999999}).within,false);
  const cie=trialColour({...data,space:'cie',standard:[50,2.6772,-79.7751],sample:[50,0,-82.7485],limit:2});
  assert.ok(Math.abs(cie.distance-2.0425)<0.00005);
  assert.equal(cie.within,false);
  for(const change of [{limit:null},{limit:-1},{sample:[null,1,1]},{standard:[101,0,0]},{method:''},{sampleCode:'REF'},{space:'rgb'}])
    assert.throws(()=>trialColour({...data,...change}));
});
