'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const RD=require('../public/rd-engine'),{prepare,normalize}=require('../expert');
const options=q=>RD.localReport(RD.intent(q)).report.formulations;
test('waffle pistachio green explicit oil solubility is preserved, not clear beverage',()=>{
 const q='Waffle kremasında Antep fıstığı yeşili istiyor yağ çözünür renklendirici olacak',i=RD.intent(q);
 assert.equal(i.app,'fat_filling');assert.equal(i.phase,'oil_solution');assert.equal(i.color,'green');
 const b=prepare({question:q,known:{batchKg:250,ph:6}});assert.equal(b.intent.phase,'oil_solution');assert.equal(b.intent.app,'fat_filling');assert.equal(b.basisKg,100);
 const recipes=options(q);assert.equal(recipes.length,3);
 for(const f of recipes){assert.equal(f.targetPhase,'oil');assert.equal(f.targetForm,'anhydrous');assert.ok(f.phaseCheck.ok);assert.ok(f.rows.every(r=>RD.rowPhase(r.name,r.form,r.phase)!=='water')); assert.equal(f.rows[0].identity.code,'E141(i)');}
});
test('oil-continuous conditional W/O separate from molecularly soluble candidate',()=>{
 const recipes=options('Waffle kreması yağ bazlı yeşil');
 const em=recipes.find(f=>f.targetPhase==='w_o');assert.ok(em);
 assert.ok(em.rows.some(x=>/PGPR/.test(x.name)));assert.ok(em.rows.some(x=>/spirulina/i.test(x.name)));
 assert.ok(RD.phaseAudit(em,RD.intent('yağ bazlı yeşil')).ok);
 assert.equal(RD.phaseAudit(em,RD.intent('yağda çözünür yeşil')).ok,false);
 assert.equal(RD.phaseAudit({...em,rows:em.rows.filter(x=>x.name!=='PGPR')},RD.intent('yağ bazlı yeşil')).ok,false);
});
test('water soluble pigments cannot masquerade as oil soluble',()=>{
 const i=RD.intent('yağda çözünür yeşil'),f={kind:'colorant_preparation',targetPhase:'oil',targetForm:'anhydrous',rows:[{name:'Spirulina OS',role:'pigment',form:'oil soluble'},{name:'MCT yağı',role:'carrier'}]};
 assert.equal(RD.phaseAudit(f,i).ok,false);assert.equal(RD.rowPhase('Bakır klorofilin E141(ii) OS'),'water');
});
test('O/W system carries oil pigments in continuous water with named emulsifier and process',()=>{
 const f=options('Paprika su bazlı renklendirici');assert.equal(f.length,2);
 for(const x of f){assert.equal(x.targetPhase,'o_w');assert.ok(x.phaseCheck.ok);assert.ok(x.manufacturingSteps.some(y=>/Homojenizasyon/.test(y.step)))}
});
test('100 kg alternatives for multiple product families are balanced, scoped, teaching and QC complete',()=>{
 for(const q of ['Tavuk çeşnisi','Tiramisu çeşnisi','Barbekü çeşnisi','Sarımsak çeşnisi','Mayonez sos üret','Acı sos üret','Karnauba parlatıcı','Siyah havuç antosiyanin ekstraksiyonu','Kırmızı pancar ekstraksiyonu','Spirulina ekstraksiyonu','Siyah havuç sprey kurutma toz','Mor toz renklendirici','Mor gazlı içecek','Yağda çözünür sarı renk']){
  const f=options(q);assert.ok(f.length>=2,q);
  for(const x of f){assert.ok(x.balanced&&x.phaseCheck.ok,q);assert.equal(x.rows.reduce((v,r)=>v+r.pct,0),100,q);assert.equal(x.rows.reduce((v,r)=>v+r.grams,0),100000,q);assert.ok(x.rows.every(r=>r.role&&r.why&&r.effect&&r.substitutes[0].condition),q);assert.ok(x.manufacturingSteps.length>=4&&x.quality.length>=3&&x.advantages.length&&x.disadvantages.length&&x.useConditions.length,q);}
 }
});
test('extraction with only source gives solvent kg, ratio, pH, time, separation, Brix and no invented yield',()=>{
 for(const q of ['Siyah havuç ekstraksiyonu','Pancar ekstraksiyonu','Spirulina ekstraksiyonu'])for(const f of options(q)){assert.equal(f.kind,'extraction_charge');assert.ok(Object.values(f.extractionPlan).every(Boolean),q);assert.match(f.extractionPlan.evaporation,/Bx|Brix/);assert.match(f.basis,/giriş/);}
 assert.equal(options('Kırmızı lahana ekstraksiyonu').length,0,'No unrelated black-carrot recipe');
});
test('unsupported pigment/phase, impossible or unknown products do not invent a recipe',()=>{
 for(const q of ['yağda çözünür antosiyanin mor','suda çözünür yağda çözünür mor','bilinmeyen özel ürün','Kırmızı lahana antosiyanin ekstraksiyonu'])assert.equal(options(q).length,0,q);
});
test('server rejects a structurally valid oil-incompatible AI answer, not just warns',()=>{
 const b=prepare({question:'waffle kreması fıstık yeşili yağda çözünür renklendirici'});
 const raw={summary:'test',recommendation:'test',parameters:[{name:'pilot'}],process:[{step:'mix'}],quality:[{test:'pH'}],verification:['test'],formulations:[{title:'BAD',kind:'colorant_preparation',targetPhase:'water',targetForm:'liquid_ws',rows:[{name:'Spirulina',pct:10},{name:'Su',pct:90}]}]};
 const r=normalize(raw,b);assert.equal(r.formulations.length,0);assert.equal(r.rejectedFormulations.length,1);assert.match(r.rejectedFormulations[0].issues.join(' '),/yağ/);
});
test('follow-up keeps explicit previous generic phase and app while never forwarding untrusted strings',()=>{
 const b=prepare({question:'Alternatif?',followUp:true,priorIntent:{phase:'oil_solution',app:'fat_filling',color:'green',pigment:'PRIVATE'}});
 assert.equal(b.intent.phase,'oil_solution');assert.equal(b.intent.app,'fat_filling');assert.equal(b.intent.color,'green');assert.doesNotMatch(JSON.stringify(b),/PRIVATE/);
});
test('aqueous green and expanded seasoning profiles keep the actual requested family',()=>{
 for(const q of ['Sulu yeşil renklendirici','Peynir çeşnisi','Acı çeşni']){const f=options(q);assert.ok(f.length>=2,q);assert.ok(f.every(x=>x.balanced&&x.phaseCheck.ok),q);}
 assert.ok(options('Aspir sarısı su bazlı renklendirici').every(x=>x.targetPhase!=='o_w'));
 assert.ok(options('Kurkumin su bazlı renklendirici').every(x=>x.rows.some(r=>/Kurkumin/i.test(r.name))));
});
test('raw botanical extraction feed is not labelled as the additive it may yield',()=>{
 const raw=options('Siyah havuç ekstraksiyonu')[0].rows[0];
 assert.equal(raw.identity.code,'—');assert.equal(raw.identity.status,'ingredient');
 const Product=require('../expert-product');
 assert.equal(Product.identity('Taze siyah havuç').code,'—');
 assert.equal(Product.identity('Siyah havuç antosiyanin ekstraktı').code,'E163');
});
