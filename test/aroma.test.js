'use strict';
// Generic textbook materials and synthetic requests only.
const test=require('node:test'),assert=require('node:assert/strict');
const A=require('../public/aroma.js'),M=require('../public/mentor.js'),C=require('../public/ingredient-catalog.js'),Z=require('../public/solver.js'),S=require('../public/studio.js'),H=require('../public/hybrid.js'),G=require('../public/guide.js'),F=require('../public/factory.js'),mcp=require('../mcp.js');
const ids=r=>r.rows.map(x=>x.id),pct=(r,id)=>r.rows.find(x=>x.id===id)?.pct||0;
test('a flavour request gets a flavouring, a colour request for a flavoured food stays a colour',()=>{
 for(const q of ['çilek aroması tasarla','sakız için nane aroması','berrak içecek için portakal aroması','karamel aroması üret','tavuk aroması 20 kg','vanilya esansı'])assert.equal(M.design(q).brief.family,'aroma',q);
 for(const q of ['çilek aromalı süt için pembe renk','vanilya aromalı krema için sarı renklendirici','portakal aromalı gazoz için turuncu'])assert.equal(M.design(q).brief.family,'colour',q);
 assert.equal(M.design('barbekü çeşnisi').brief.family,'seasoning');assert.equal(Z.understand('karamel aroması üret').intent,'design');assert.equal(F.guess('karamel aroması üret'),null);
});
test('every profile and base balances, teaches every row and stays inside the carrier limits',()=>{
 const words=['çilek','muz','elma','şeftali','vişne','ahududu','ananas','hindistan cevizi','üzüm','karamel','tereyağı','portakal','mandalina','limon','nane','tarçın','karanfil','kekik','sarımsak','soğan','anason','duman','tavuk','vanilya','fındık','kahve','kola'];
 for(const w of words)for(const app of ['','içecek için ','çikolata için ','kek için ','sakız için ','cips için ']){
  const d=M.design(app+w+' aroması');assert.ok(d.routes.length>=3,app+w);
  for(const r of d.routes){
   assert.ok(Math.abs(r.rows.reduce((t,x)=>t+x.pct,0)-100)<.01,r.title);assert.notEqual(r.evaluation.level,'stop',r.title);
   assert.equal(r.teach.length,r.rows.length);for(const t of r.teach)assert.ok(t.what&&t.why&&t.low&&t.high,r.title+' '+t.id);
   assert.ok(pct(r,'ps80')<=1,r.title);assert.ok(r.steps.length>=3&&r.risks.length>=3&&r.advice.length>=4&&r.dose,r.title);
   const top=Math.max(...r.spec.find(x=>x[0]==='Müşteri dozu')[1].match(/\d+(?:,\d+)?/g).map(x=>Number(x.replace(',','.')))),drink=app==='içecek için ';
   assert.ok(top*pct(r,'mpg')*10<=(drink?1000:3000)*1.06,r.title+' MPG');assert.ok(top*pct(r,'triacetin')*10<=3000*1.06,r.title+' triasetin');
   assert.doesNotMatch(JSON.stringify(r),/NaN|undefined|Infinity/);
  }
 }
});
test('the base follows the food: oil for chocolate and dough, neat oil for gum, clear liquid for a clear drink',()=>{
 const first=q=>M.design(q).routes[0];
 assert.equal(first('çikolata için fındık aroması').kind,'oil');assert.equal(first('kek için tarçın aroması').kind,'oil');assert.ok(pct(first('sakız için nane aroması'),'mint_oil')>=50);
 const clear=first('berrak içecek için portakal aroması');assert.ok(ids(clear).includes('orange_tf'),'terpeneless oil');assert.equal(first('bulanık içecek için portakal aroması emülsiyon').kind,'ow');
 assert.equal(first('sarımsak aroması tuzda').kind,'dry');
});
test('natural, clean, halal and vegan wishes are answered honestly',()=>{
 const natural=M.design('doğal vanilya aroma verici üret');assert.ok(!ids(natural.routes[0]).some(id=>A.SYNTH.has(id)));assert.ok(natural.answers.some(a=>a.ask==='Doğal'&&/%95/.test(a.text)));
 const clean=M.design('E-kodsuz limon aroması').routes[0];assert.equal(clean.clean,true);assert.ok(clean.rows.every(r=>!C.get(r.id).code));
 const halal=M.design('helal vanilya aroması');assert.ok(halal.routes.every(r=>!ids(r).includes('ethanol')));
 const smoke=M.design('duman aroması');assert.ok(!ids(smoke.routes[0]).includes('smoke'));assert.ok(smoke.routes[0].advice.some(a=>/2026/.test(a.text)&&a.source));
 assert.ok(M.design('tereyağı aroması').routes[0].advice.some(a=>/Diasetil/.test(a.text)));
});
test('an unknown flavour is never replaced by another taste',()=>{
 const named=M.design('ejder meyvesi aroması');assert.match(named.routes[0].title,/Ejder meyvesi/);assert.ok(named.routes.every(r=>!ids(r).includes('vanillin')));
 const d=M.design('rambutan aroması');assert.ok(d.routes.every(r=>!ids(r).includes('vanillin')));assert.match(d.assumed.join(' '),/ayrı profilim yok/);
 assert.match(M.design('aroma verici tasarla').assumed.join(' '),/vanilya/);
});
test('a flavour plant goes to an alcohol column, a colour plant to the pigment line, a stand-in says so',()=>{
 for(const [q,id] of [['vanilya ekstraktı üret','vanilla_bean'],['nane ekstraktı üret','herb_dry'],['kahve ekstraksiyonu kolon','herb_dry']]){const d=M.design(q);assert.equal(d.brief.family,'aroma',q);assert.ok(ids(d.routes[0]).includes(id),q);assert.ok(d.answers.some(a=>/renk değil koku/.test(a.text)),q)}
 const blue=M.design('gardenya mavisi ekstraksiyon');assert.equal(blue.brief.pigment,'phycocyanin');assert.match(blue.answers[0].text,/enzimle.*AB’de izinli/s);
 assert.equal(M.design('yeşil çay ekstraksiyonu').brief.pigment,'polyphenol');assert.match(M.design('aronya ekstraksiyonu').answers[0].text,/mürver/);assert.match(M.design('siyah havuç ekstraksiyonu').routes[0].title,/Siyah havuç/);
});
test('a model sees fixed codes only and its flavour recipe meets the same rules',()=>{
 const b=M.design('içecek için çilek aroması, müşterim Ali').brief,p=S.packet(b),ctx=S.context(p);assert.equal(p.flavour,'Çilek');assert.equal(ctx.data.hedef.tat,'Çilek');assert.doesNotMatch(JSON.stringify(ctx),/Ali\b/);
 assert.equal(S.context({...p,flavour:'gizli ad'}).data.hedef.tat,'belirtilmedi');
 const run=rows=>S.judge({analysis:'',products:[],recipes:[{title:'Deneme',kind:'water',rows:rows.map(([id,pct])=>({id,pct,why:'x'})),steps:[],risks:[],tests:[],sources:[]}]},b,{by:'T'});
 const ok=run([['furaneol',2],['ethyl_butyrate',1.5],['mpg',96.5]]);assert.equal(ok.routes.length,1);assert.ok(ok.routes[0].advice.some(a=>/Propilen glikol/.test(a.text)));
 assert.match(run([['orange_tf',1.5],['ps80',4],['mpg',94.5]]).rejected[0].why.join(' '),/Polisorbat/);
 const r=M.design('çilek aroması').routes[0];assert.ok(H.context({family:'aroma',kind:r.kind,rows:r.rows.map(x=>[x.id,x.pct])}).seçilebilirMaddeler.mpg===undefined);
});
test('the sheet, the log, the lesson and the connector know flavourings',()=>{
 const d=M.design('sarımsak aroması tuzda'),r=d.routes[0];assert.ok(M.OBSERVE.aroma.length>=3);assert.match(M.nextTrial({family:'aroma',kind:'dry',rows:r.rows},{taste:'strong'}).steps[0].change,/yarıya/);
 assert.match(G.lesson(r.kind,'aroma').name,/aroma/i);assert.ok(M.fills(M.design('nane aroması sprey kurutma'),0).prod.sdExtractMass>0);
 const reply=mcp.TOOLS.tasarla.run({talep:'kek için vanilya aroması',secenek:1});assert.match(JSON.stringify(reply),/Vanilya aroması/);
});
