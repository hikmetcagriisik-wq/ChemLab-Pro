'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const RD=require('../public/rd-engine');
const {observeSpray}=require('../public/drying');
const {prepare,normalize}=require('../expert');
const {candidateIssues}=require('../expert-factory');
const question='Spirulina sprey kurutma 250 kg';
const brief={...prepare({question}),factoryResearch:true};
function example(){
 const f=RD.localReport(brief.intent).report.formulations[0];
 f.risks=['Deney gerekli'];
 return f;
}
const close=(a,b)=>assert.ok(Number.isFinite(a)&&Math.abs(a-b)<1e-8,a+' vs '+b);
const review=f=>normalize({formulations:[f]},brief,{sources:[]});
test('all catalogue options close on the selected wet batch including two oil inputs',()=>{
 for(const c of RD.catalogue){
  const options=RD.localReport(RD.intent(c.name+' sprey kurutma toz renklendirici')).report.formulations;
  assert.equal(options.length,3);
  for(const f of options){
   const saved=JSON.stringify(f);
   for(const kg of [.001,100,250,50000]){
    const p=RD.sprayRecipe(f,kg);
    assert.ok(p.ok,c.name+' '+p.reason);
    close(p.parts.reduce((a,r)=>a+r.kg,0),kg);
    close(p.parts.reduce((a,r)=>a+r.dryKg,0),p.dryKg);
    close(p.theoreticalPowder*(1-p.moisture/100),p.dryKg);
    close(p.theoreticalWaterRemoval+p.theoreticalPowder,kg);
    if(c.route==='oil')close(p.extractKg,kg*0.1);
    assert.equal(p.collectedScenario,null);
   }
   assert.equal(JSON.stringify(f),saved);
  }
 }
});
test('two independent 100 kg totals are insufficient for a provider or saved pilot',()=>{
 const f=example(),p=f.powderPlan;
 assert.equal(review(f).formulations.length,1);
 const bad={...f,powderPlan:{...p,extractKg:1,carrierKg:1,addedWater:98}};
 const rejected=review(bad);
 assert.equal(rejected.formulations.length,0);
 assert.match(rejected.rejectedFormulations[0].issues[0],/30 kg.*1 kg/);
 assert.ok(candidateIssues(bad,brief).some(x=>x.includes('kurutma planı')));
 const d=RD.localReport(brief.intent);
 d.report.formulations=[bad];assert.equal(RD.rankedOptions(d)[0].selectable,false);
 assert.equal(RD.autoDraft(d),null);
});
test('component groups and mass-weighted dry solids remain consistent through normalization',()=>{
 const f=example(),[a,b,c]=f.rows;
 f.rows=[{...a,pct:10},{...a,name:'İkinci konsantre',pct:20},b,c];
 const p=f.powderPlan;
 assert.equal(RD.sprayRecipe(f).ok,false);
 p.components=[['extract',5],['extract',20],['carrier',95],['water',0]];
 const normalized=review(f).formulations[0];
 close(RD.sprayRecipe(normalized,250).dryKg,37.499925);
 for(const patch of [{extractKM:12.5},{carrier:'başka girdi'},{components:p.components.slice(1)},
  {components:[['extract',5],['extract',20],['carrier',95],['water',5]]},
  {components:[['extract',5],['extract',20],['carrier',95],['other',0]]}]){
  assert.equal(review({...f,powderPlan:{...p,...patch}}).formulations.length,0);
 }
});
test('carrier-free and unknown recovery preserve the 10 kg solids and 5% moisture calculation',()=>{
 const f=example();f.rows=[{...f.rows[0],pct:25},{...f.rows[2],pct:75}];
 Object.assign(f.powderPlan,{carrier:'Taşıyıcısız',carrierKg:0,carrierKM:null,extractKg:25,extractKM:40,addedWater:75,moisture:5});
 delete f.powderPlan.recovery;
 const n=review(f).formulations[0];
 const p=RD.sprayRecipe(n);
 assert.ok(p.ok);close(p.theoreticalPowder,10/.95);
 assert.equal(p.carrierDryShare,0);assert.equal(p.collectedScenario,null);
 assert.equal(n.powderPlan.uncollectedDry,null);
 assert.equal(RD.powderBalance(25,40,0,null,75,5).collectedScenario,null);
 n.powderPlan.recovery=0;assert.equal(RD.sprayRecipe(n).collectedScenario,0);
});
test('invalid per-row masses and ambiguous or impossible inputs never enable the pilot',()=>{
 const f=example();
 for(const batch of [0,NaN,-1,Infinity,50001,'100'])assert.equal(RD.sprayRecipe(f,batch).ok,false);
 for(const patch of [{extractKM:0},{carrierKM:-1},{addedWater:0},{moisture:101},{moisture:90},{recovery:'80'},{recovery:-1},{carrier:'yok'}])
  assert.equal(RD.sprayRecipe({...f,powderPlan:{...f.powderPlan,...patch}}).ok,false);
 assert.equal(review({...f,rows:[...f.rows,...Array(58).fill(f.rows[0])]}).formulations.length,0);
 assert.equal(RD.sprayRecipe({...f,kind:'extraction_charge'}).ok,false);
 assert.equal(RD.sprayRecipe({...f,targetPhase:'oil'}).ok,false);
});
const plan=RD.sprayRecipe(example(),250);
const reading={feedKg:250,feedKM:15,powder:30,powderMoisture:5,feedStrength:10,powderStrength:60};
test('observations use measured wet basis, distinguish colour share and dry retention, and flag moisture',()=>{
 const x=observeSpray(plan,reading);
 close(x.dryRecovery,76);close(x.uncollectedDry,9);
 close(x.colourRecovery,72);close(x.retained,72/76*100);
 assert.match(x.warnings.join(' '),/nem/);
 const y=observeSpray(plan,{...reading,feedKg:240,feedKM:20,feedStrength:null,powderStrength:null});
 close(y.dryRecovery,28.5/48*100);assert.equal(y.retained,null);
 assert.equal(y.massDelta,-10);assert.equal(y.colourRecovery,null);
});
test('no substitution for missing readings, impossible recovery, or missing paired strength',()=>{
 for(const patch of [{feedKg:null},{feedKM:null},{powder:null},{powder:100},{powderMoisture:null},
  {powderMoisture:100},{feedStrength:0},{powderStrength:null},{powder:0}]){
  assert.throws(()=>observeSpray(plan,{...reading,...patch}));
 }
 const zero=observeSpray(plan,{feedKg:250,feedKM:15,powder:0});
 assert.equal(zero.dryRecovery,0);assert.equal(zero.retained,null);
});
