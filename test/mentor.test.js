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
 const r=M.design('gazoz için mor').routes[0];assert.notEqual(r.fit,'yüksek');assert.match(r.bad.join(' '),/kırmızı-pembe/);
 assert.equal(M.design('mor, pH 4,6').routes[0].fit,'yüksek');
});
test('crystalline pigments in oil are a milled suspension, never a solution',()=>{
 for(const r of M.design('yağ bazlı sarı').routes.filter(r=>r.kind==='oil')){
  assert.match(r.title,/süspansiyon/);assert.match(r.steps.map(s=>s.how).join(' '),/değirmen/);assert.match(r.bad.join(' '),/çok az çözünür/);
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
 assert.doesNotMatch(JSON.stringify(p)+M.question(d),/GİZLİ|MÜŞTERİ|7 için/i);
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
