'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {deltaE00,spray}=require('../public/engineering');
const close=(a,b)=>assert.ok(Math.abs(a-b)<0.00005,a+' ≠ '+b);

test('CIEDE2000 Sharma, Wu & Dalal reference pairs including neutral and hue wrap',()=>{
  // https://www.hajim.rochester.edu/ece/sites/gsharma/ciede2000/
  for(const row of [
    [50,2.6772,-79.7751,50,0,-82.7485,2.0425],
    [50,0,0,50,-1,2,2.3669],
    [50,2.49,-0.001,50,-2.49,0.0009,7.1792],
    [50,2.49,-0.001,50,-2.49,0.001,7.1792],
    [50,2.49,-0.001,50,-2.49,0.0011,7.2195],
    [50,-0.001,2.49,50,0.0011,-2.49,4.7461],
    [50,2.5,0,73,25,-18,27.1492],
    [2.0776,0.0795,-1.135,0.9033,-0.0636,-0.5514,0.9082]
  ]){
    const a=row.slice(0,3),b=row.slice(3,6);
    close(deltaE00(a,b),row[6]);
    close(deltaE00(b,a),row[6]);
    close(deltaE00(a,a),0);
  }
  assert.throws(()=>deltaE00([100.5,0,0],[50,1,1]));
});

test('spray mass balance does not invent recovery, colour or carrier',()=>{
  const r=spray({water:30,dry:70,moisture:5});
  close(r.theoretical,70/0.95);
  close(r.theoretical+r.evaporated,100);
  for(const k of ['dryRecovery','colourRecovery','retained','estimate','potency'])assert.equal(r[k],null);
});

test('spray distinguishes collection losses from dry basis potency retention',()=>{
  const r=spray({water:60,dry:40,moisture:5,feedStrength:10,retention:80,collection:90,
    powder:40,powderMoisture:10,powderStrength:18});
  close(r.estimate,40/0.95*0.9);
  close(r.potency,19);
  close(r.dryRecovery,90);
  close(r.retained,80);
  close(r.colourRecovery,72);
});

test('spray rejects impossible mass or percentages and preserves zero',()=>{
  const base={water:10,dry:90,moisture:5};
  for(const bad of [{dry:0},{moisture:11},{powder:95,powderMoisture:2},
      {powder:60,powderMoisture:30},{retention:101},{water:NaN},{collection:-1}])
    assert.throws(()=>spray({...base,...bad}));
  assert.equal(spray({...base,powder:0,powderMoisture:4}).dryRecovery,0);
});
