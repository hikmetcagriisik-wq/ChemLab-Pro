'use strict';
// Fixed control examples. The arithmetic is checked by hand, not against a recorded result.
const test=require('node:test'),assert=require('node:assert/strict');
const RD=require('../public/rd-engine'),Colour=require('../public/colour-advisor');
test('a clear purple drink keeps its conditions and gets no firm dose without a commercial form',()=>{
 const i=RD.intent('Berrak mor içecek, pH 3,4, 85 °C, 30 sn, 250 kg');
 assert.deepEqual([i.requested.ph,i.requested.temp,i.requested.seconds,i.requested.batchKg],[3.4,85,30,250]);
 const d=RD.localReport(i);
 for(const f of d.report.formulations)assert.ok(!f.applicationDose?.verified,f.title);
 assert.equal(i.inputForm,undefined);
 assert.equal(RD.materialContext(i)?.inputForm??null,null);
});
test('800 mg/kg equals 0.08 percent by mass',()=>{
 assert.equal(RD.intent('Berrak mor içecek uygulama dozu 800 mg/kg').requested.dosePct,.08);
});
test('Hunter distance between (50,-2,-4) and (50,1,0) is 5',()=>{
 assert.equal(Colour.delta('hunter',[50,-2,-4],[50,1,0]).de,5);
});
test('10 kg dry matter gives 10.526 kg powder at 5 percent moisture',()=>{
 const r=RD.powderBalance(50,20,0,null,0,5,100);
 assert.equal(r.dryKg,10);assert.ok(Math.abs(r.theoreticalPowder-10/.95)<.001);
});
test('200 g at 2.5 percent is 5 g plus 195 g',()=>{
 assert.deepEqual(RD.pilotMass(200,2.5),{inputG:5,balanceG:195});
});
