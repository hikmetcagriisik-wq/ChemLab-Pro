const test=require('node:test'),assert=require('node:assert/strict'),rd=require('../public/rd-engine'),{prepare}=require('../expert');
const plan=q=>rd.localReport(rd.intent(q));
test('column charge respects explicit stocks and ratio, makes three complete alternatives',()=>{
 const q='Siyah havuç kolon tipi ekstraksiyon 1:5 kütlece etanol stoku %95 hedef etanol %40 sitrik asit stoku %10';
 const d=plan(q);
 assert.deepEqual(prepare({question:q}).intent,d.brief.intent);
 assert.equal(rd.autoDraft(d),0);assert.equal(d.report.formulations.length,3);
 for(const f of d.report.formulations){
  assert.equal(f.column.ratio,5);assert.ok(f.balanced&&f.rows.length===4);assert.equal(f.column.target,40);
  assert.ok(f.manufacturingSteps.every(x=>x.reason&&x.correction&&x.check));assert.ok(!f.powderPlan);
 }
});
test('exclusions, unclear percentages and resin beds cannot trigger ethanol defaults',()=>{
 for(const q of ['kolon siyah havuç %96 etanol','kolon siyah havuç 60% v/v','reçine kolonu siyah havuç','kolon siyah havuç 2:5','kolon siyah havuç kütlece hedef etanol %99','spirulina kolon','kolon siyah havuç asitsiz']){
  const d=plan(q);assert.equal(rd.autoDraft(d),null,q);assert.ok(!d.report.formulations.some(f=>f.column));
 }
 assert.ok(!JSON.stringify(plan('siyah havuç kolon alkolsüz').report.formulations).includes('etanol stoku'));
});
test('solvent, EBCT and mass closure',()=>{
 const x=rd.columnMass(20,4,95,40,10,.1);assert.equal(x.total,100);assert.equal(x.citric,.8);assert.equal(x.pure,32);
 assert.equal(rd.columnMass(20,4,50,49,1,.1),null);
 assert.deepEqual(rd.columnRun(20,40,80,1),{bv:2,ebct:30,hours:2});assert.equal(rd.columnRun(0,40,80,1),null);
});
test('auto draft respects blocks and free text intent',()=>{
 assert.equal(rd.intent('Siyah havuç').target,'extraction');
 assert.equal(rd.intent('siyah havuçtan antosiyanin').target,'extraction');
 const d=plan('yağ bazlı waffle fıstık yeşili');assert.ok(Number.isInteger(rd.autoDraft(d)));d.audit={verdict:'reject'};assert.equal(rd.autoDraft(d),null);
});
