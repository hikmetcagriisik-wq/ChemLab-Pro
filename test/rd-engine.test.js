'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const RD=require('../public/rd-engine'),{prepare,normalize}=require('../expert');
const options=q=>RD.localReport(RD.intent(q)).report.formulations;
test('waffle pistachio green explicit oil solubility is preserved, not clear beverage',()=>{
 const q='Waffle kremasında Antep fıstığı yeşili istiyor yağ çözünür renklendirici olacak',i=RD.intent(q);
 assert.equal(i.app,'fat_filling');assert.equal(i.phase,'oil_solution');assert.equal(i.color,'green');
 const b=prepare({question:q,known:{batchKg:250,ph:6}});assert.equal(b.intent.phase,'oil_solution');assert.equal(b.intent.app,'fat_filling');assert.equal(b.basisKg,100);
 const recipes=options(q);assert.equal(recipes.length,4);
 for(const f of recipes){assert.equal(f.targetPhase,'oil');assert.equal(f.targetForm,'anhydrous');assert.ok(f.phaseCheck.ok);assert.ok(f.rows.every(r=>RD.rowPhase(r.name,r.form,r.phase)!=='water')); assert.ok(['E141(i)','E140(i)'].includes(f.rows[0].identity.code));assert.ok(f.rows.some(r=>/lutein|karoten/i.test(r.name)));}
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
 const f=options('Paprika su bazlı renklendirici');assert.equal(f.length,3);
 for(const x of f){assert.equal(x.targetPhase,'o_w');assert.ok(x.phaseCheck.ok);assert.ok(x.manufacturingSteps.some(y=>/Homojenizasyon/.test(y.step)))}
});
test('100 kg alternatives for multiple product families are balanced, scoped, teaching and QC complete',()=>{
 for(const q of ['Tavuk çeşnisi','Tiramisu çeşnisi','Barbekü çeşnisi','Sarımsak çeşnisi','Mayonez sos üret','Acı sos üret','Karnauba parlatıcı','Siyah havuç antosiyanin ekstraksiyonu','Kırmızı pancar ekstraksiyonu','Spirulina ekstraksiyonu','Siyah havuç sprey kurutma toz','Mor toz renklendirici','Mor gazlı içecek','Yağda çözünür sarı renk']){
  const f=options(q);assert.ok(f.length>=3,q);
  for(const x of f){assert.ok(x.balanced&&x.phaseCheck.ok,q);assert.equal(x.rows.reduce((v,r)=>v+r.pct,0),100,q);assert.equal(x.rows.reduce((v,r)=>v+r.grams,0),100000,q);assert.ok(x.rows.every(r=>r.role&&r.why&&r.effect&&r.substitutes[0].condition),q);assert.ok(x.manufacturingSteps.length>=4&&x.quality.length>=3&&x.advantages.length&&x.disadvantages.length&&x.useConditions.length,q);}
 }
});
test('extraction with only source gives solvent kg, ratio, pH, time, separation, Brix and no invented yield',()=>{
 for(const q of ['Siyah havuç ekstraksiyonu','Pancar ekstraksiyonu','Spirulina ekstraksiyonu'])for(const f of options(q)){assert.equal(f.kind,'extraction_charge');assert.ok(Object.values(f.extractionPlan).every(Boolean),q);assert.match(f.extractionPlan.evaporation,/Bx|Brix/);assert.match(f.basis,/giriş/);}
 assert.equal(options('Kırmızı lahana ekstraksiyonu').length,3);assert.ok(options('Kırmızı lahana ekstraksiyonu').every(f=>f.rows[0].name.includes('Kırmızı lahana')));
});
test('unsupported pigment/phase, impossible or unknown products do not invent a recipe',()=>{
 for(const q of ['yağda çözünür antosiyanin mor','suda çözünür yağda çözünür mor','bilinmeyen özel ürün','bilinmeyen bitki ekstraksiyonu'])assert.equal(options(q).length,0,q);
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
 for(const q of ['Sulu yeşil renklendirici','Peynir çeşnisi','Acı çeşni']){const f=options(q);assert.ok(f.length>=3,q);assert.ok(f.every(x=>x.balanced&&x.phaseCheck.ok),q);}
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

test('catalogue: identity and independent 100 kg extraction for each of 21 sources',()=>{
 assert.equal(RD.catalogue.length,21);
 for(const c of RD.catalogue){
  const i=RD.intent(c.name+' ekstraksiyonu'),r=RD.localReport(i).report.formulations;
  assert.equal(i.raw,c.id,c.name);assert.equal(r.length,3,c.name);
  for(const f of r){assert.ok(f.balanced&&f.phaseCheck.ok,c.name);assert.ok(f.rows[0].name.includes(c.name));assert.ok(f.manufacturingSteps.length>=8&&f.manufacturingSteps.every(s=>s.correction&&s.record));assert.ok(f.colorStrategy.includes(c.pigment));if(c.route==='oil'){assert.equal(f.extractionCalc,null);assert.equal(f.powderPlan,null)}else{assert.ok(f.extractionCalc&&f.powderPlan);assert.equal(f.powderPlan.feedKg,100);assert.ok(f.extractionCalc.concentrate<f.extractionCalc.filtrateKg);}}
 }
});
test('mass balances distinguish solids and separate measured marker; invalid inputs rejected',()=>{
 assert.deepEqual(RD.solidsBalance(60,8,40),{concentrate:12,evaporated:48});
 assert.equal(RD.solidsBalance(60,40,8),null);
 assert.equal(RD.brixBalance(60,NaN,45),null);
 const p=RD.powderBalance(30,40,10,95,60,4,80);assert.equal(p.feedKg,100);assert.equal(p.feedKM,21.5);assert.equal(p.theoreticalPowder,22.3958);assert.equal(p.collectedScenario,17.9167);assert.equal(RD.powderBalance(30,120,10,95,60,4,80),null);
});
test('all 21 selectable sources have phase-correct spray feed alternatives',()=>{
 for(const c of RD.catalogue){
  const f=options(c.name+' sprey kurutma toz renklendirici');assert.equal(f.length,3,c.name);
  for(const x of f){assert.equal(x.kind,'spray_feed');assert.ok(x.balanced&&x.powderPlan&&x.powderPlan.feedKg===100);if(c.route==='oil'){assert.ok(x.rows.some(y=>/OSA|Gam arabik/.test(y.name)));assert.ok(x.manufacturingSteps.some(y=>/Homojenizasyon/.test(y.step)));}}
 }
});
test('four caramel classes preserve exact identity in both engines',()=>{
 const Product=require('../expert-product');
 for(const suffix of ['a','b','c','d']){const f=options('Hazır E150'+suffix+' karamel renklendirici standardizasyonu');assert.equal(f.length,3);for(const r of f){assert.equal(r.rows[0].identity.code,'E150'+suffix);assert.equal(Product.identity(r.rows[0].name).code,'E150'+suffix);assert.match(r.reason,/sentezi değildir/);}}
});
test('catalogue canonical terms reach expert without requesting private text',()=>{
 const b=prepare({question:'Hibiskus ekstraksiyonu müşteri GIZLI'});assert.equal(b.intent.raw,'hibiscus');assert.ok(b.terms.includes('Hibiskus'));assert.doesNotMatch(JSON.stringify(b),/GIZLI/);
});

test('stock stays separated by commercial grade, not by inferred colour strength',()=>{
 const RD=require('../public/rd-engine');
 const a=RD.stockCandidates({name:'Siyah havuç antosiyanin sıvı konsantresi',form:'liquid'});
 assert.equal(a.find(x=>x.id==='bc12').fit,'candidate');assert.equal(a.find(x=>x.id==='bc90').fit,'different');
 const b=RD.stockCandidates({name:'Beta karoten CWD toz',form:'CWD'});
 assert.equal(b.find(x=>x.id==='bcwd20').fit,'candidate');assert.equal(b.find(x=>x.id==='bos30').fit,'different');
 assert.equal(RD.stockCandidates({name:'Taze siyah havuç',form:'ham'}).length,0);
 const i=RD.intent('berrak mor içecek pH 3,2 85°C 30 sn');assert.deepEqual(i.requested,{ph:3.2,temp:85,seconds:30});assert.ok(RD.localReport(i).report.alternatives.some(x=>x.title.includes('Spirulina')));
});
test('jurisdiction and category change regulatory outcome, not identity',()=>{
 const RD=require('../public/rd-engine'),f={rows:[{name:'Siyah havuç antosiyanin konsantresi',role:'pigment',pct:25}]};
 assert.equal(RD.marketReview(f,'EU','tomato_sauce').status,'blocked');
 assert.equal(RD.marketReview(f,'EU','unknown').status,'pending');
 assert.equal(RD.marketReview(f,'EU','flavoured_beverage').status,'conditional');
 assert.equal(RD.marketReview(f,'TR','tr_restricted').status,'blocked');
 assert.equal(RD.marketReview(f,'US','flavoured_beverage').status,'pending');
 const sp={rows:[{name:'Spirulina fikosiyanin sıvı ekstraktı',role:'pigment',pct:10}]};
 assert.equal(RD.marketReview(sp,'CA','flavoured_beverage').status,'conditional');
 assert.equal(RD.marketReview(sp,'CA','dairy').status,'pending');
 assert.equal(Object.keys(RD.markets).length,6);
});
test('local archive imports explicit decimals, never trusts source verification flag',()=>{
 const RD=require('../public/rd-engine');
 const data=RD.archiveRecipes(RD.csvRows('reçete;hammadde;yüzde;durum\n"Mor A";"Black carrot";12,5;doğrulandı\n"Mor A";"RO su";87,5;doğrulandı\nB;Tuz;50;'));
 assert.equal(data[0].balanced,true);assert.equal(data[0].declaredVerified,true);assert.equal(data[0].validated,false);
 assert.equal(data[1].balanced,false);assert.equal(RD.archiveMatches(data,'siyah havuç')[0].title,'Mor A');
 assert.throws(()=>RD.archiveRecipes(RD.csvRows('reçete;hammadde;yüzde\nA;B;=10+90')));
});
test('conditional alternatives preserve the fat filling requirement and separate food ingredients',()=>{
 const i=RD.intent('Antep fıstığı yeşili waffle yağda çözünür');
 const routes=RD.routeCards(i);
 assert.equal(routes.length,3);
 for(const {f} of routes){
  assert.ok(f.balanced&&f.phaseCheck.ok&&f.manufacturingSteps.length>=4&&f.quality.length>=3);
  assert.equal(f.rows.reduce((s,r)=>s+r.grams,0),100000);
  assert.equal(RD.phaseAudit(f,i).ok,false);
  assert.ok(RD.marketReview(f,'TR',RD.marketCategory(i)));
 }
 assert.match(routes[2].note,/alerjen/);
 assert.equal(RD.phaseAudit({kind:'colorant_preparation',targetPhase:'oil',targetForm:'anhydrous',rows:[{name:'Klorofil'},{name:'MCT'}]},i).ok,false);
 const clean=RD.intent('E kodsuz Antep fıstığı yeşili yağlı dolgu');
 assert.ok(clean.noCode);assert.equal(RD.localReport(clean).report.formulations.length,0);
 assert.equal(RD.routeCards(clean).length,1);
});
test('explicit emulsions support both spellings and preserve phase',()=>{
 for(const [word,phase,em] of [['O-W','o_w',/OSA/],['W/O','w_o',/PGPR/],['W-O','w_o',/PGPR/],['O/W','o_w',/OSA/]]){
  const list=options(word+' fıstık yeşili');assert.ok(list.length>=3);
  for(const f of list){assert.equal(f.targetPhase,phase);assert.ok(f.balanced&&f.rows.some(r=>em.test(r.name)));assert.equal(f.rows.reduce((s,r)=>s+r.grams,0),100000);}
 }
 assert.equal(options('susuz yağda çözünür W/O yeşil').length,0);
});
test('AI control is excluded and offline supplements never inherit Gemini approval',async()=>{
 const question='Waffle için Antep fıstığı yeşili yağda çözünür';
 const raw=RD.localReport(RD.intent(question)).report;
 raw.parameters=[{name:'ton',value:'pilot'}];
 const first=raw.formulations[0];
 const control={...first,title:'Tek klorofil',rows:[first.rows[0],{...first.rows[2],pct:97}]};
 raw.formulations=[first,control];
 let post;
 require('../expert').mount({post:(p,...handlers)=>post=handlers.at(-1)},{status:()=>({openai:true,gemini:true}),admit:()=>true,reserveProvider:()=>{},openai:async()=>({answer:JSON.stringify(raw)}),gemini:async()=>({answer:'{"verdict":"approve","summary":"test"}'})});
 const res={once(){},status(){return this},json(data){this.data=data}};
 await post({body:{question,mode:'ensemble'}},res);
 const r=res.data.report;assert.equal(r.formulations.length,4);assert.equal(r.rejectedFormulations.length,1);
 assert.equal(r.formulations.filter(f=>f.localSupplement).length,3);assert.equal(res.data.reviewed,false);
});

test('visible ranked oil options keep indices and distinguish additive and food candidates',()=>{
 const d=RD.localReport(RD.intent('waffle Antep fıstığı yeşili yağda çözünür'));
 const saved=JSON.stringify(d);
 const list=RD.rankedOptions(d);
 assert.equal(JSON.stringify(d),saved);
 assert.equal(list.filter(x=>x.selectable).length,4);
 assert.equal(list.filter(x=>x.f.targetPhase==='w_o').length,4);
 assert.equal(new Set(list.map(x=>x.index)).size,list.length);
 assert.ok(list.every((x,n)=>!n||list[n-1].tier<=x.tier));
 assert.ok(list.some(x=>!x.selectable&&x.codes.includes('E kodsuz aday')));
 assert.ok(list.some(x=>!x.selectable&&x.codes.includes('E476')&&x.codes.includes('E322')));
 for(const x of list.filter(x=>x.selectable))assert.equal(x.f,d.report.formulations[x.index]);
});
test('requested pair comes first, dry QC excluded and restricted market blocks all pigment pilots',()=>{
 const d=RD.localReport(RD.intent('yağ bazlı waffle fıstık yeşili safflower spirulina'));
 const list=RD.rankedOptions(d);
 assert.match(list[0].f.title,/Spirulina.*Safflower.*PGPR/);
 assert.equal(list.filter(x=>x.selectable).length,4);
 for(const {f} of list.filter(x=>x.selectable)){
  assert.ok(f.balanced&&f.phaseCheck.ok);
  assert.doesNotMatch(JSON.stringify(f.quality),/Susuz hedef/);
 }
 d.marketCategory='tr_restricted';
 assert.ok(RD.rankedOptions(d).every(x=>!x.selectable));
});
test('rank rationale reflects pH and temperature, no automatic clean label',()=>{
 const d=RD.localReport(RD.intent('W/O fıstık yeşili pH 3,2 85°C'));
 assert.match(RD.rankedOptions(d)[0].why,/ısı riski/);
 assert.match(RD.codeSummary({rows:[{name:'Spirulina E90'}]}),/belirsiz/);
 assert.match(RD.codeSummary({rows:[{name:'Polysorbate 80'}]}),/E433/);
});
test('explicit no-code brief keeps additive comparisons visible but locked',()=>{
 const ranked=RD.rankedOptions(RD.localReport(RD.intent('E kodsuz fıstık yeşili waffle')));
 assert.match(ranked[0].codes,/E kodsuz aday/);
 assert.ok(ranked.some(x=>x.codes.includes('E476')&&x.status==='Durdur'));
 assert.ok(ranked.every(x=>!x.selectable));
});
test('purple drink exposes conditional blends and protects the assumed acid case',()=>{
 for(const q of ['mor içecek','berrak mor içecek pH 3,2 85°C','mor içecek pH 5,8 20°C']){
  const i=RD.intent(q),rank=RD.rankedOptions(RD.localReport(i));
  const blue=rank.filter(x=>x.f.title.includes('Spirulina'));
  assert.equal(blue.length,2);assert.ok(blue.every(x=>x.selectable===q.includes('20°C')));
  assert.ok(rank.every(x=>x.trial.focus&&x.trial.check&&x.f.applicationDose));
 }
});
test('color-only requests determine shade, matrix and diverse mass-balanced candidates without a pigment name',()=>{
 for(const [q,color,shade,app] of [
  ['Gazoz için koyu mor','purple','Koyu mor','beverage'],
  ['Waffle kreması için fıstık yeşili','green','Antep fıstığı yeşili','fat_filling'],
  ['Mayonez için açık sarı','yellow','Açık sarı','mayonnaise'],
  ['Yoğurt için çilek pembesi','pink','Çilek pembesi','dairy'],
  ['Ketçap için canlı kırmızı','red','Canlı kırmızı','tomato_sauce'],
  ['Şekerleme için gökyüzü mavisi','blue','Gökyüzü mavisi','confectionery'],
  ['İçecek için parlak turuncu','orange','Canlı turuncu','beverage'],
  ['Turuncu','orange','Turuncu','unknown']]){
  const i=RD.intent(q),d=RD.localReport(i);assert.equal(i.color,color,q);assert.equal(i.shade,shade,q);assert.equal(i.app,app,q);assert.ok(RD.autoPigment(i),q);assert.equal(d.report.application.targetColor,shade);
  assert.ok(d.report.formulations.length>=3,q);
  for(const f of d.report.formulations){assert.ok(f.balanced&&f.phaseCheck.ok,q);assert.equal(f.rows.reduce((v,r)=>v+r.grams,0),100000,q);}
  if(app==='unknown')assert.equal(RD.autoDraft(d),null);
 }
 const orange=options('Turuncu');assert.ok(new Set(orange.map(f=>f.rows[0].name)).size>=2);
 assert.equal(options('Berrak turuncu içecek').some(f=>f.targetPhase==='o_w'),false);
 assert.ok(options('Limon sarısı toz renklendirici').some(f=>/lutein|kurkumin/i.test(f.rows[0].name)));
 assert.ok(options('Turuncu sprey kurutma').every(f=>f.kind==='spray_feed'));
 assert.ok(options('Mor ekstraksiyon').every(f=>f.kind==='extraction_charge'&&!/pancar/i.test(f.rows[0].name)));
 assert.equal(RD.autoPigment(RD.intent('Siyah havuç mor içecek')),false);
 assert.equal(RD.autoPigment(RD.intent('E150D karamel kahverengisi')),false);
});
