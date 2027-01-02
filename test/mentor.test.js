'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../public/ingredient-catalog'),L=require('../public/column-line'),M=require('../public/mentor');
const near=(a,b,e=.02)=>assert.ok(Math.abs(a-b)<=e,a+' ≠ '+b);

test('catalogue entries are complete, unique and in range',()=>{
 assert.equal(new Set(C.items.map(x=>x.id)).size,C.items.length);
 for(const x of C.items){
  assert.ok(x.name&&x.role&&x.watch&&C.GROUPS[x.group]&&C.EU[x.eu],x.id);
  if(x.ph)assert.ok(x.ph[0]>=0&&x.ph[0]<x.ph[1]&&x.ph[1]<=14,x.id);
  if(x.pilot)assert.ok(x.pilot[0]>=0&&x.pilot[0]<=x.pilot[1]&&x.pilot[1]<=100,x.id);
 }
 for(const [g,n] of [['colour',40],['carrier',15],['acid',15],['emulsifier',15]])assert.ok(C.items.filter(x=>x.group===g).length>=n,g);
 assert.equal(C.search('E476')[0].id,'pgpr');
 const banned=C.items.find(x=>x.code==='E171');assert.equal(banned.eu,'no');
});
test('every design balances to 100 percent and explains itself',()=>{
 const asks=['','mor','gazoz için koyu mor','krema için yağ bazlı yeşil','yağ bazlı sarı','turuncu emülsiyon','toz paçal kırmızı','sprey kurutma için mavi','siyah','kahverengi sos','beyaz draje','pembe yoğurt vegan',
  'peynir çeşnisi','barbekü çeşnisi','vegan peynir çeşnisi','draje parlatıcısı','fırın parlatıcısı','siyah havuç ekstraksiyonu','zerdeçal ekstraksiyonu'];
 for(const text of asks){
  const d=M.design(text);assert.ok(d.routes.length,text);
  for(const r of d.routes){
   if(r.rows.length){near(r.rows.reduce((a,x)=>a+x.pct,0),100);near(r.rows.reduce((a,x)=>a+x.kg,0),d.brief.batchKg,d.brief.batchKg*.001);assert.ok(r.rows.every(x=>x.pct>0&&C.get(x.id)),r.title)}
   assert.ok(r.steps.length>=3&&r.steps.every(s=>s.title&&s.how&&s.why&&s.watch),r.title);
   assert.ok(r.risks.length&&r.risks.every(x=>x.sign&&x.cause&&x.fix));
   assert.equal(r.review.length,10);assert.ok(r.review.every(a=>a.notes.length));
  }
 }
});
test('vegan and halal requests never contain a conflicting ingredient in the first choice',()=>{
 for(const text of ['vegan pembe yoğurt rengi','vegan kırmızı','vegan peynir çeşnisi','vegan draje parlatıcısı']){
  const d=M.design(text);assert.equal(d.brief.vegan,true);
  assert.ok(d.routes[0].rows.every(x=>!C.animal.has(x.id)),text);
 }
});
test('a purple anthocyanin in an acid drink is not presented as a full match',()=>{
 const d=M.design('gazoz için mor'),r=d.routes[0];assert.notEqual(r.fit,'yüksek');assert.ok(r.pigments.includes('spirulina_acid'),'the first option corrects the red shift');
 for(const x of d.routes.filter(x=>x.pigments.length===1))assert.match(x.bad.join(' '),/kırmızı-pembe|tam mor değil/,x.title);
 assert.equal(M.design('mor, pH 4,6').routes[0].fit,'yüksek');
});
test('crystalline pigments in oil are a milled suspension, never a solution',()=>{
 for(const r of M.design('yağ bazlı sarı').routes.filter(r=>r.kind==='oil')){
  if(r.pigments.length===1&&r.pigments[0]==='curcumin'){assert.match(r.title,/dispersiyon/);assert.match(r.steps.map(s=>s.how).join(' '),/2 mm bilye/);continue}
  assert.match(r.title,/süspansiyon/);assert.match(r.steps.map(s=>s.how+' '+s.watch).join(' '),/değirmen/);assert.match(r.bad.join(' '),/çok az çözünür/);
 }
 assert.match(M.design('krema için yağ bazlı yeşil').routes[0].title,/çözelti/);
});
test('column line conserves mass for every pigment',()=>{
 for(const id of Object.keys(L.PIGMENTS)){
  const o=L.design({pigment:id,rawKg:50});
  assert.ok(o.pigmentKg>0&&o.pigmentKg<o.concentrate,id);assert.ok(o.evaporate>0,id);
  const f=o.feed;near(f.extractDry+f.carrierKg*.95,f.feedKg*f.feedSolids/100,f.feedKg*.001);
  near(f.theoretical+f.evaporated,f.feedKg,f.feedKg*.001);
  near(L.design({pigment:id,rawKg:100}).liquidL,2*o.liquidL,.01);
 }
 assert.throws(()=>L.design({pigment:'__proto__'}));assert.throws(()=>L.design({pigment:'betanin',rawKg:-1}));
});
test('extraction tab receives dry basis and one solvent charge',()=>{
 const d=M.design({text:'100 kg siyah havuç',family:'extraction'}),x=M.fills(d).extract,o=d.routes[0].line;
 near(x.exRawKg*x.exRatio*x.exCycles,o.liquidKg,o.liquidKg*.01);near(x.exRawKg,o.raw*o.rawDM/100,.01);
 for(const p of Object.keys(L.PIGMENTS)){const y=M.fills(M.design({text:'',family:'extraction',pigment:p})).extract;assert.ok(y.exRatio>=.1&&y.exRatio<=100&&y.exRawKg<=50000&&y.exTemp>=5&&y.exTemp<=120,p)}
});
test('seasoning fill opens in the food workshop without changing its balance',()=>{
 const x=M.fills(M.design('peynir çeşnisi')).food;assert.equal(x.profile,'mentorDry');
 near(x.rows.reduce((a,r)=>a+Number(r.value),0),100,.05);
});
test('recipe checker finds planted errors and never repairs them silently',()=>{
 const bad=M.checkRecipe('Tuz 60\nMaltodekstrin 30',{kind:'dry'});
 assert.notEqual(bad.level,'ok');assert.ok(bad.findings.some(x=>/100|toplam/i.test(x.text)));
 const acid=M.checkRecipe('spirulina 5\nsitrik asit 1\nsu 94',{ph:3});assert.ok(acid.findings.some(x=>x.level!=='ok'));
 assert.equal(M.checkRecipe('').rows.length,0);
});
test('the model packet has identifiers and numbers only',()=>{
 const secret='GİZLİMÜŞTERİ-7 için mor renklendirici',d=M.design(secret),p=M.packet(d);
 assert.doesNotMatch(JSON.stringify(p)+require('../public/hybrid').relay('claude',p),/GİZLİ|MÜŞTERİ|7 için/i);
 assert.ok(p.rows.every(([id,v])=>C.get(id)&&typeof v==='number'));
});
test('names map to the right material and ambiguous names stay unknown',()=>{
 for(const [name,id] of [['Bakır klorofil','cu_chlorophyll'],['Bakır klorofilin','cu_chlorophyllin'],['Maltodekstrin DE18','md18'],['Maltodekstrin DE 10','md10'],['Amonyak','ammonia'],['Sükroz ester','sucrose_ester'],['Siyah havuç','black_carrot'],['E330','citric']])assert.equal(M.identify(name),id,name);
 for(const name of ['Annatto','Antosiyanin','Bilinmeyen toz',''])assert.equal(M.identify(name)||null,null,name);
 for(const x of C.items)if(!/[(/]/.test(x.name))assert.equal(M.identify(x.name),x.id,x.name);
});
test('membrane step keeps the right stream for a small dye and for a protein',()=>{
 const step=id=>L.design({pigment:id}).steps.find(s=>/membran|ultrafiltrasyon/i.test(s.title));
 assert.match(step('betanin').how,/geçen berrak kırmızı sıvıyı alın/);assert.match(step('betanin').why,/ultrafiltreden geçer/);
 assert.match(step('phycocyanin').how,/Üstte kalan mavi/);assert.doesNotMatch(step('phycocyanin').how,/ultrafiltrasyon °C/);
});
test('replacements are audited and never offered as equal when they are not',()=>{
 const d=M.design('gazoz için kırmızı'),x=M.substitutes(d,d.routes.findIndex(r=>r.rows.some(v=>v.id==='k_sorbate')),'k_sorbate')[0];assert.equal(x.id,'na_benzoate');assert.ok(['ok','warn'].includes(x.level));assert.match(x.note,/4,5/);
 const y=M.design({text:'yoğurt için pembe, pH 5,5'}),i=y.routes.findIndex(r=>r.rows.some(v=>v.id==='k_sorbate'));
 if(i>=0)assert.ok(M.substitutes(y,i,'k_sorbate')[0].note);
 for(const s of M.substitutes(d,0,d.routes[0].pigments[0]))assert.equal(s.direct,false);
 for(const text of ['mor','yağ bazlı sarı','peynir çeşnisi','vegan draje parlatıcısı','turuncu emülsiyon'])for(const [n,r] of M.design(text).routes.entries())for(const row of r.rows)for(const s of M.substitutes(M.design(text),n,row.id))assert.ok(C.get(s.id)&&s.id!==row.id&&s.note);
 const vegan=M.design('vegan draje parlatıcısı'),bee=M.substitutes(vegan,0,'candelilla').find(s=>s.id==='beeswax');assert.equal(bee.level,'stop');
});
test('cost needs every price and never guesses one',()=>{
 const rows=[{id:'a',name:'A',kg:2},{id:'b',name:'B',kg:8}];
 assert.deepEqual(M.cost(rows,{a:'10,5'}).missing,['B']);assert.equal(M.cost(rows,{a:'10,5'}).perKg,null);
 const c=M.cost(rows,{a:'10,5',b:1});near(c.total,29);near(c.perKg,2.9);assert.equal(c.top.name,'A');
 assert.equal(M.cost(rows,{a:'-1',b:'x'}).missing.length,2);
});
test('next trial changes one variable, keeps balance and stops on spoilage',()=>{
 const d=M.design('yoğurt için pembe'),r=d.routes.find(r=>r.rows.find(x=>x.id==='water')?.pct>20),t={family:'colour',kind:r.kind,ph:d.brief.ph,rows:r.rows};
 const weak=M.nextTrial(t,{colour:'weak'}).steps[0];near(weak.rows.reduce((a,x)=>a+x.pct,0),100);
 const id=r.pigments[0],pct=v=>v.find(x=>x.id===id).pct;near(pct(weak.rows)/pct(r.rows),1.2,.01);
 assert.equal(weak.rows.filter((x,i)=>x.pct!==r.rows[i].pct).length,2);
 assert.match(M.nextTrial(t,{colour:'weak',ph:'6'}).steps[0].change,/pH/);
 const stop=M.nextTrial(t,{smell:'bad',colour:'weak'});assert.equal(stop.stop,true);assert.equal(stop.steps.length,1);
 const full=d.routes[0];assert.equal(full.pigments[0],'beet_juice');assert.match(M.nextTrial({...t,rows:[{id:'beet_juice',name:'x',pct:95,group:'colour'},{id:'lemon_juice',name:'y',pct:1,group:'acid'},{id:'water',name:'z',pct:4,group:'liquid'}]},{colour:'weak'}).steps[0].change,/dozu %20/,'a concentrate has no room left');
 assert.match(M.nextTrial(t,{colour:'ok'}).steps[0].change,/iki kez daha/);
 for(const family of Object.keys(M.OBSERVE))for(const [key,,opts] of M.OBSERVE[family])for(const [v] of opts)assert.ok(M.nextTrial({family,kind:family==='extraction'?'extraction':'water',rows:r.rows,ph:4},{[key]:v}).steps.length);
});
test('a typed batch size scales every weight',()=>{near(M.design({text:'mor',batchKg:250}).routes[0].rows.reduce((a,x)=>a+x.kg,0),250,.3)});
test('preparation pH, preservative and acid never contradict the pigment',()=>{
 const chalk=M.design('beyaz sıvı renk, pH 7,5').routes.find(r=>r.id==='water-calcium_carbonate');
 assert.ok(chalk);assert.ok(!chalk.rows.some(r=>['citric','k_sorbate'].includes(r.id)));assert.match(chalk.steps.map(s=>s.how).join(),/Asit eklemeyin/);
 const blue=M.design('mavi dondurma').routes.find(r=>r.id==='water-spirulina');assert.match(blue.steps.map(s=>s.how).join(),/5,5–6/);assert.ok(blue.risks.some(r=>/Sorbat/.test(r.cause)));
 const carmine=M.design('gazoz için kırmızı').routes.find(r=>r.pigments[0]==='carmine');if(carmine)assert.ok(carmine.bad.some(x=>/pH/.test(x)));
 const swap=(d,id)=>M.substitutes(d,d.routes.findIndex(r=>r.id===id),'k_sorbate')[0];
 assert.equal(swap(M.design('mavi dondurma'),'water-spirulina').level,'warn');
 const beet=swap(M.design({text:'yoğurt için pembe',pigment:'betanin'}),'water-beet');assert.equal(beet.level,'stop');assert.match(beet.findings.map(x=>x.text).join(),/benzen/,'the recipe holds ascorbic acid');
 assert.equal(C.get('shellac').phase,'dispersion');
});
