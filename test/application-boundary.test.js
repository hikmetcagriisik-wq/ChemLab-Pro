'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const RD=require('../public/rd-engine'),Pilot=require('../public/pilot-review');
const D=require('../expert-decisions'),{prepare,normalize}=require('../expert');
const {candidateIssues}=require('../expert-factory');
const series={material:'Pilot',application:'Model içecek',lowPct:.05,startPct:.1,highPct:.2};
const f={kind:'colorant_preparation',applicationDose:series};
const limit=(low,high,extra={})=>({low,high,stage:'application',metric:'dosePct',unit:'% k/k',kind:'boundary',...extra});
const decide=(...ranges)=>D.compare(ranges.map((x,i)=>({role:i?'process':'quality',status:'completed',disposition:'test',ranges:[x],tests:[]})));
const brief=question=>prepare({mode:'openai',aim:'idea',consult:true,question});
const {targets}=require('../public/brief');
test('only explicit final product ratios become dose targets and survive preview and refresh',()=>{
 for(const x of ['800 mg/kg','0,8 g/kg','0.08 % k/k','%0,08 k/k','0.08 % w/w']){
  const q='Berrak mor içecek pH 3,4, parti 250 kg, uygulama dozu '+x;
  const t=targets(q);
  assert.deepEqual(t.known,{ph:3.4,batchKg:250,dosePct:.08});assert.deepEqual(t.errors,[]);
  const b=brief(q);assert.equal(b.known.dosePct,.08);assert.equal(b.intent.requested.dosePct,.08);
  assert.equal(RD.intent(q).requested.dosePct,.08);
 }
 assert.equal(targets('son ürün dozu 100 mg/kg, application dose 0.1 g/kg').known.dosePct,.01);
 assert.equal(targets('application dose 0.001 mg/kg').known.dosePct,1e-7);
 assert.deepEqual(targets('stok %8, pigment 12 g/kg, besleme %20').known,{});
});
test('ambiguity, volume, conflicting targets, malformed scales and stale doses block transfer',()=>{
 for(const target of ['0,8 ml/kg','10 ppm','50–100 mg/kg','0.1%','0,01 % g/kg','%1 mg/kg','-1 g/kg','1001 g/kg','1.2.3 g/kg','0,2 g/kg ± 0,1','5 mg/kg, son ürün dozu 6 mg/kg']){
  const t=targets('uygulama dozu '+target);
  assert.ok(t.errors.length,target);
 }
 assert.ok(prepare({question:'Son ürün dozu 500 mg/kg',known:{dosePct:.02}}).targetErrors);
 const b=brief('Berrak mor içecek uygulama dozu 800 mg/kg');
 const idea={...D.menu(b)[0],decision:'test'};
 assert.throws(()=>Pilot.match(RD,b.intent,idea,{dosePct:.05}),/değişti/);
 const d=RD.localReport(b.intent);assert.ok(RD.rankedOptions(d).some(x=>x.selectable));
 d.brief.known.dosePct=.4;assert.ok(!RD.rankedOptions(d).some(x=>x.selectable));
 assert.equal(RD.doseAudit(f,null,.2).state,'target');
 assert.equal(RD.doseAudit(f,null,.01).state,'blocked');
 const screen=D.screenMenu(brief('Berrak mor içecek uygulama dozu 5 g/kg'));
 assert.equal(screen.options.length,0);assert.ok(screen.excluded.length);
 assert.match(screen.excluded[0].reason,/Hedef doz 0,5/);
 assert.deepEqual(series.lowPct,.05);
});
test('each point must lie in the intersection, without clipping or treating trial series as constraints',()=>{
 const check=RD.doseAudit(f,decide(limit(.03,.2),limit(.05,.3),limit(.3,.4,{kind:'experiment'})));
 assert.equal(check.state,'inside');assert.equal(check.min,.05);assert.equal(check.max,.2);
 assert.equal(RD.doseAudit(f,decide(limit(.4,.5,{kind:'experiment'}))),null);
 assert.equal(RD.doseAudit(f,decide(limit(3,4,{metric:'ph',unit:'pH'}))),null);
 const before=JSON.stringify(f);
 const bad=RD.doseAudit(f,decide(limit(.07,.15),limit(.11,.19)));
 assert.match(bad.reason,/düşük 0,05.*başlangıç 0,1.*yüksek 0,2/);
 assert.equal(JSON.stringify(f),before);
});
test('stale decisions, mixed bases and incomplete series fail closed without a substitute from the batch',()=>{
 for(const k of [{unit:'ppm'},{stage:'feed'},{kind:'experiment'},{low:-1},{high:Infinity},{high:'0.25'}]){
  const d=decide(limit(.05,.2));Object.assign(d.comparisons[0].list[0],k);
  assert.equal(RD.doseAudit(f,d).state,'blocked');
 }
 const d=decide(limit(.01,.5));
 for(const dose of [null,{...series,startPct:'0.1'},{...series,startPct:.3},{...series,lowPct:0}]){
  assert.equal(RD.doseAudit({...f,rows:[{pct:.1}],applicationDose:dose},d).state,'blocked');
 }
 assert.equal(RD.doseAudit({kind:'sauce'},d),null);
 assert.equal(RD.doseAudit(f,decide(limit(.01,.05),limit(.06,.2))).state,'blocked');
});
test('menu preserves stable IDs and prevents a forged card from bypassing the transfer check',()=>{
 const b=brief('Yağ bazlı fıstık yeşili'),decision=decide(limit(.01,.1));
 const {options,excluded}=D.screenMenu(b,decision);
 assert.ok(options.length>0);assert.ok(excluded.some(x=>x.id==='P1'));
 assert.ok(!options.some(x=>x.id==='P1'));assert.equal(options[0].id,'P4');
 assert.doesNotMatch(JSON.stringify(options),/rows|lowPct|mgPerKg/);
 const idea={...D.menu(b)[0],decision:'test'};
 assert.throws(()=>Pilot.match(RD,b.intent,idea,b.known,undefined,{decision}),/yüksek/);
 const p=Pilot.match(RD,b.intent,{...options[0],decision:'test'},b.known,undefined,{decision});
 assert.equal(p.report.formulations[0].title,options[0].title);
 assert.equal(RD.rankedOptions(p).find(o=>o.index===0).doseCheck.state,'inside');
});
test('factory gate and reopened work both reject the series before a pilot can be selected',()=>{
 const b=brief('Berrak mor içecek pH 3,4 250 kg'),d=RD.localReport(b.intent);
 const decision=decide(limit(.01,.12));
 d.evidence.specialists={decision};
 const raw=d.report.formulations[0];
 assert.ok(candidateIssues(raw,b,decision).some(x=>x.includes('yüksek')));
 assert.equal(RD.rankedOptions(d).filter(x=>x.selectable).length,0);
 assert.equal(RD.autoDraft(d),null);
 const result=normalize({formulations:[{...raw,applicationDose:{...series,startPct:'0.1'}}]},
  {...b,factoryResearch:true},d.evidence);
 assert.equal(result.formulations.length,0);assert.ok(result.rejectedFormulations[0].issues[0].includes('doz'));
});
