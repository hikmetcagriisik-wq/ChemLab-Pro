'use strict';
// Broad sweep with an independent table: what the person names must lead, every recipe must add up, every refusal must be explained.
const test=require('node:test'),assert=require('node:assert/strict');
const M=require('../public/mentor.js'),G=require('../public/guide.js'),F=require('../public/factory.js'),C=require('../public/ingredient-catalog.js'),L=require('../public/column-line.js'),mcp=require('../mcp.js');
const sum=r=>r.rows.reduce((a,x)=>a+x.pct,0),top=q=>M.design(q).routes[0],warn=d=>d.answers.some(a=>a.tone==='warn');
const sound=(r,q)=>{assert.ok(Math.abs(sum(r)-100)<.011,q+' toplam '+sum(r));assert.ok(r.rows.every(x=>x.pct>0),q);assert.notEqual(r.evaluation.level,'stop',q);assert.ok(r.steps.length>2,q)};

test('rehberdeki her form düğmesi tam o rengi ve formu ilk sırada verir',()=>{
 let n=0;
 for(const c of G.COLOURS)for(const id of c.ids)for(const x of G.colour(id).forms){
  if(!x.ok){assert.ok(x.why.length>10,id+' '+x.kind);continue}
  const d=M.design(x.ask),r=d.routes[0];n++;sound(r,x.ask);assert.ok(r.pigments.some(p=>c.ids.includes(p)||p===id),x.ask+' → '+r.title);
  assert.ok(r.kind===x.kind||['oil','susp'].includes(x.kind)&&['oil','susp'].includes(r.kind),x.ask+' → '+r.kind);
 }
 assert.ok(n>150);
});
test('bütün hammaddeler ve formlar öğretici biçimde anlatılır',()=>{
 for(const m of C.items){const g=G.material(m.id);for(const k of ['what','low','high','watch'])assert.ok(g[k]?.length>3,m.id+' '+k)}
 for(const k of ['water','oil','susp','ow','wo','solubil','dry','spray','glaze-oil','glaze-water','glaze-emulsion','glaze-alcohol','glaze-dry','extraction'])assert.ok(G.lesson(k,k==='dry'?'colour':'').mistake);
 for(const k of ['spray','water','dry'])assert.ok(G.lesson(k,'fruit').mistake);
 assert.ok(F.LESSONS.length>=16);for(const l of F.LESSONS)assert.ok(l.choices[l.answer]&&l.why);
});
test('renk × ürün: istenen bitki ilk sırada değilse nedeni yazar',()=>{
 const P={'siyah havuç':['kırmızı','black_carrot'],'pancar':['pembe','beet'],'spirulina':['mavi','spirulina'],'zerdeçal':['sarı','curcumin|turmeric'],'paprika':['turuncu','paprika|pepper_ground'],'klorofil':['yeşil','chlorophyll'],'karmin':['kırmızı','carmine'],'bitkisel karbon':['siyah','carbon'],'kakao':['kahverengi','cocoa'],'annatto':['turuncu','annatto']};
 for(const [p,[hue,re]] of Object.entries(P))for(const a of ['gazoz','mayonez','yoğurt','dondurma','süt içeceği','çikolata','jelibon','kek','sosis','cips']){
  const q=a+' için '+p+' '+hue+' renklendirici',d=M.design(q);sound(d.routes[0],q);
  if(!d.routes[0].pigments.some(x=>new RegExp(re).test(x)))assert.ok(warn(d),q+' → '+d.routes[0].title);
 }
});
test('ürün adı doğru koşula bağlanır',()=>{
 assert.equal(M.parse('süt içeceği için pembe').app,'milk');assert.equal(M.parse('sütlü içecek için pembe').app,'milk');assert.equal(M.parse('yoğurt içeceği için pembe').app,'yogurt');assert.equal(M.parse('enerji içeceği için mavi').app,'drink');
});
test('ton adları doğru ana renge gider',()=>{
 const T={'mint':'green','krem rengi':'white','fildişi':'white','bal rengi':'yellow','kehribar':'yellow','menekşe':'purple','lavanta':'purple','vişne rengi':'red','frambuaz':'red','lacivert':'blue','turkuaz':'blue','şeftali':'orange','gül kurusu':'pink','kömür rengi':'black','tarçın rengi':'brown','antep fıstığı yeşili':'green'};
 for(const [t,c] of Object.entries(T))assert.equal(M.parse('yoğurt için '+t+' renklendirici').colour,c,t);
 assert.ok(top('içecek için bal rengi').pigments.includes('burnt_sugar'));
});
test('çikolataya sulu renk, içeceğe yağlı renk ilk öneri olmaz ve nedeni yazılır',()=>{
 for(const p of ['zerdeçal','karmin','pancar','spirulina']){const d=M.design('çikolata için '+p+' su bazlı sıvı renklendirici');assert.ok(['oil','susp','dry'].includes(d.routes[0].kind),p+' '+d.routes[0].kind);assert.ok(d.answers.some(a=>/su kabul etmez/.test(a.text)),p)}
 const d=M.design('gazoz için paprika yağ bazlı turuncu');assert.ok(['ow','solubil'].includes(d.routes[0].kind));assert.ok(d.answers.some(a=>/yüzeye çıkar/.test(a.text)));
});
test('pancar asitli üründe verilir, çabuk solacağı ve daha dayanıklı seçenek yazılır',()=>{
 const d=M.design('jelibon için pancar pembe');assert.ok(d.routes[0].pigments.some(x=>/^beet/.test(x)));assert.ok(d.answers.some(a=>a.tone==='warn'&&/çabuk solar/.test(a.text)&&/Daha dayanıklı/.test(a.text)));assert.equal(d.routes[0].evaluation.level,'warn');
 assert.ok(!top('jelibon için pembe').pigments.some(x=>/^beet/.test(x)));
});
test('E-kodsuz seçenek yoksa istenmeden de söylenir',()=>{
 for(const q of ['gazoz için mavi','çikolata için siyah'])assert.ok(M.design(q).answers.some(a=>/E-kodsuz/.test(a.ask)&&/yok/.test(a.text)),q);
});
test('her çeşni ve koşulu doğru toplam, doğru istek ve doğru sıra verir',()=>{
 for(const s of ['çiğ köfte','sucuk','sosis','balık','lahmacun','pizza','cajun','marinasyon','patlamış mısır','patates kızartması','barbekü','peynir','köri','köfte','tavuk','çorba'])for(const w of ['','vegan ','e-kodsuz ','glutensiz ','az tuzlu ']){
  const q=w+s+' çeşnisi',d=M.design(q),r=d.routes[0];assert.equal(d.brief.family,'seasoning',q);sound(r,q);
  if(w==='vegan ')assert.ok(!r.rows.some(x=>C.animal.has(x.id)),q);if(w==='e-kodsuz ')assert.ok(!r.rows.some(x=>C.get(x.id).code),q);if(w==='glutensiz ')assert.ok(!r.rows.some(x=>/gluten/i.test(C.allergens[x.id]||'')),q);
 }
});
test('parlatıcı ürüne göre seçilir',()=>{
 assert.equal(top('jelibon için parlatıcı').kind,'glaze-oil');assert.equal(top('pasta için sulu parlatıcı').kind,'glaze-water');assert.equal(top('toz parlatıcı').kind,'glaze-dry');assert.equal(top('çikolata draje için parlatıcı').id,'choco');assert.equal(top('draje için şellak parlatıcı').id,'shellac');
 const d=M.design('jelibon için sulu parlatıcı');assert.equal(d.routes[0].kind,'glaze-oil');assert.ok(d.answers.some(a=>/eritir/.test(a.text)));
});
test('bütün bitkilerin ekstraksiyon hattı kurulur ve kütlesi tutar',()=>{
 for(const p of ['siyah havuç','mor patates','kırmızı lahana','kırmızı turp','mürver','üzüm kabuğu','hibiskus','pancar','spirulina','zerdeçal','paprika','kadife çiçeği','annatto','ıspanak','ısırgan','koşnil','aspir','domates','turuncu havuç']){
  const d=M.design('100 kg '+p+' ekstraksiyonu'),r=d.routes[0];assert.equal(d.brief.family,'extraction',p);assert.ok(r.line||r.spec?.length||r.steps.length>4,p);assert.ok(d.routes.length>1,p+' alternatifsiz');
 }
 assert.throws(()=>M.design('karamel ekstraksiyonu'),/reaktör/);
 for(const k of Object.keys(L.PIGMENTS)){const o=L.design({pigment:k,rawKg:100});assert.ok(o.steps.length>4&&o.concentrate>0,k);assert.ok(Math.abs(o.feed.feedKg-o.concentrate-o.feed.carrierKg-Math.max(0,o.feed.waterKg))<1e-6,k)}
});
test('sesle yazılan ve hatalı cümleler doğru işe gider',()=>{
 for(const [q,f] of [['siyah havuç ekstra aksiyon','extraction'],['pancar sprey drive besleme','colour'],['barbekü çeşme','seasoning'],['içecek için renklebrici mor','colour'],['zerdacal emilsiyon sarı','colour'],['spurilina mavi','colour']])assert.equal(M.parse(q).family,f,q);
 assert.equal(top('pancar sprey drive besleme çözeltisi').kind,'spray');assert.ok(top('spurilina mavi').pigments[0].startsWith('spirulina'));
});
test('“nedir” ve “öğret” soruları rehberi doğru maddede açar',()=>{
 for(const [q,id] of [['karmin nedir','carmine'],['bana pancarı öğret','beet'],['gam arabik ne işe yarar','gum_arabic'],['O/W emülsiyon nedir','form:ow'],['sprey kurutma nedir','form:spray'],['PGPR nedir','pgpr'],['E150d nedir','caramel_d']])assert.deepEqual(F.guess(q),{tool:'guide',pre:{id}},q);
 assert.equal(F.guess('bana bir şeyler öğret').tool,'learn');assert.equal(F.guess('emülsiyon neden ayrışır'),null);assert.equal(F.guess('yoğurt için pembe'),null);
});
test('Claude bağlayıcısı isteğin cevabını ve rehberi verir',()=>{
 const a=mcp.TOOLS.tasarla.run({talep:'çikolata için pancar su bazlı pembe'});assert.ok(a.istediğinizinCevabı.some(x=>x.durum==='dikkat'));
 const g=mcp.TOOLS.hammadde_ara.run({sorgu:'karmin'});assert.match(g.rehber.nedir,/./);assert.ok(g.rehber.formlar.some(x=>x.olur));assert.ok(Array.isArray(g.sonuçlar));
});
// What an experienced colour house would expect among the first three answers for a named product.
test('bilinen ürünlerde sektörün alışılmış rengi ilk dört seçenekte',()=>{
 const T=[['draje kaplaması için mavi','spirulina'],['şeker kaplı draje için yeşil','spirulina|chlorophyllin'],['peynir için turuncu','annatto|beta_carotene|paprika'],['peynir için annatto turuncu','annatto_norbixin'],['cheddar peyniri için turuncu renklendirici','annatto'],['margarin için sarı','beta_carotene|annatto_bixin'],['tereyağı için sarı','beta_carotene|annatto_bixin'],['kola için kahverengi','caramel_d'],['bira için kahverengi','caramel_c|malt'],['sosis için kırmızı','carmine|beet|paprika'],['sucuk için kırmızı','carmine|paprika|beet'],['surimi için kırmızı','paprika|carmine|lycopene'],['dondurma için pembe','beet'],['çilekli yoğurt için pembe','carmine|beet|radish|black_carrot'],['jelibon için kırmızı','black_carrot|carmine|radish'],['jelibon için yeşil','spirulina|chlorophyll'],['sert şeker için sarı','curcumin|turmeric|safflower'],['sert şeker için yeşil','chlorophyll'],['sert şeker için kırmızı','carmine|black_carrot|radish'],['makarna için sarı','lutein|beta_carotene|turmeric|curcumin|annatto'],['kek için sarı','beta_carotene|annatto|curcumin|turmeric|safflower'],['toz içecek için turuncu','beta_carotene|safflower|paprika|carrot'],['ketçap için kırmızı','lycopene|paprika|tomato|carmine|black_carrot'],['turşu için sarı','curcumin|turmeric|riboflavin|safflower'],['cips için turuncu','paprika|annatto|pepper'],['hardal için sarı','curcumin|turmeric'],['mayonez için sarı','beta_carotene|paprika|curcumin|safflower|lutein'],['reçel için kırmızı','black_carrot|elderberry|radish|grape'],['sos için kahverengi','caramel|burnt'],['soya sosu için kahverengi','caramel|burnt'],['limonlu dondurma için sarı','safflower|curcumin|turmeric'],['bitter çikolata için kahverengi','cocoa'],['beyaz çikolata için kırmızı','carmine|paprika|beet|lycopene'],['beyaz çikolata için mavi','spirulina'],['portakallı gazoz için turuncu','beta_carotene|paprika|safflower'],['vişneli içecek için kırmızı','black_carrot|radish|elderberry|grape'],['ayran için pembe','beet|carmine|radish|black_carrot'],['krem şanti için pembe','beet|carmine|radish'],['lokum için pembe','beet|radish|carmine|black_carrot'],['pişmaniye için pembe','beet|radish|carmine'],['helva için kahverengi','cocoa|caramel|burnt'],['bisküvi için kahverengi','cocoa|caramel|malt|burnt'],['ekmek için kahverengi','malt|caramel|burnt'],['et marinasyonu için kırmızı','paprika|carmine|beet'],['vegan burger için kırmızı','beet'],['dondurma için siyah','carbon'],['siyah jelibon için siyah','carbon'],['kapsül için beyaz','calcium|rice'],['beyaz draje için beyaz','calcium|rice'],['maden suyu için mavi','spirulina_acid'],['alkollü içecek için kırmızı','black_carrot|radish|grape|carmine'],['şurup için yeşil','chlorophyll|spirulina'],['sakız için mavi','spirulina'],['pudra içecek tozu için mavi','spirulina'],['pasta kreması için mavi','spirulina']];
 for(const [q,re] of T){const d=M.design(q),i=d.routes.findIndex(r=>r.pigments?.some(p=>new RegExp(re).test(p)));assert.equal(d.brief.family,'colour',q);assert.ok(i>=0&&i<4,q+' sıra '+(i+1));sound(d.routes[0],q)}
 for(const [q,id] of [['kola için kahverengi','caramel_d'],['bira için kahverengi','caramel_c'],['viski için kahverengi','caramel_a'],['cheddar peyniri için turuncu','annatto_norbixin'],['margarin için sarı','beta_carotene'],['bitkisel köfte için kırmızı','beet_juice']])assert.equal(top(q).pigments[0],id,q);
});
test('ürün adındaki renk sözcüğü istek sayılmaz, son ürün geçerlidir',()=>{
 for(const [q,c,a] of [['beyaz çikolata için kırmızı','red','cream'],['mavi renklendirici beyaz çikolata için','blue','cream'],['kırmızı et için kahverengi renk','brown','meat'],['siyah zeytin turşusu için siyah','black','pickle'],['peynirli cips için turuncu','orange','snack'],['sütlü çikolata için kırmızı','red','cream'],['yoğurt meyve preparatı için pembe','pink','jam'],['çikolatalı süt için kahverengi','brown','milk'],['et marinasyonu için kırmızı renk','red',null],['draje kaplaması için mavi','blue','pan']]){const b=M.parse(q);assert.equal(b.family,'colour',q);assert.equal(b.colour,c,q);if(a)assert.equal(b.app,a,q)}
 for(const q of ['et marinasyonu çeşnisi','köfte için çeşni'])assert.equal(M.parse(q).family,'seasoning',q);
 for(const q of ['draje kaplaması için renkli parlatıcı','çikolata draje için parlatıcı'])assert.equal(M.parse(q).family,'glaze',q);
});
test('her ürünün kendi pH, sıcaklık ve ekleme anı vardır',()=>{
 assert.ok(M.APPS.length>=36);assert.equal(new Set(M.APPS.map(a=>a.id)).size,M.APPS.length);
 const seen=new Set();for(const a of M.APPS){const d=M.design({text:'kırmızı renklendirici',app:a.id});assert.equal(d.brief.app,a.id);assert.ok(d.routes[0].use.when.length>12,a.id);seen.add(d.routes[0].use.when);assert.ok(d.routes[0].use.dose?.g>0,a.id)}
 assert.ok(seen.size>25);
 assert.match(top('peynir için annatto turuncu').use.when,/mayalamadan/);
});
test('vegan ve helal istek çeşnide de yanıtlanır, seçenek tek kalmaz, umami artışı sınırlıdır',()=>{
 for(const k of ['peynir','ranch','ekşi krema soğan','ballı hardal','tuz sirke','köfte','patlamış mısır'])for(const w of ['','vegan ','vegan e-kodsuz ','helal ']){
  const d=M.design(w+k+' çeşnisi');assert.ok(d.routes.length>=3,w+k);assert.ok(!d.answers.some(a=>a.ask==='Çeşni türü'),k);for(const r of d.routes)sound(r,w+k);
  if(w.includes('vegan')){assert.ok(d.routes.every(r=>r.rows.every(x=>!C.animal.has(x.id))),w+k);assert.ok(d.answers.some(a=>a.ask==='Vegan'&&a.tone==='ok'))}
  if(w==='helal ')assert.ok(d.answers.some(a=>a.ask==='Helal'));
  const u=d.routes.find(r=>/umami/.test(r.title));if(u)assert.ok((u.rows.find(x=>x.id==='msg')?.pct||0)<=5.01,w+k);
 }
});
test('yağlı ürüne önerilen antosiyanin ton kayması notunu taşır',()=>{
 for(const q of ['beyaz çikolata için kırmızı','margarin için kırmızı','çikolata kreması için mor'])for(const r of M.design(q).routes)if(r.pigments.some(p=>/black_carrot|radish|purple_potato|red_cabbage|hibiscus|elderberry|grape_skin/.test(p)))assert.ok(r.bad.some(x=>/mora veya griye/.test(x)),q+' '+r.title);
});
test('sulu reçetede pudra şekeri yazmaz',()=>{
 for(const q of ['pasta için parlatıcı','toz parlatıcı','fırın parlatıcısı','çikolata draje için parlatıcı','yoğurt için mavi','draje kaplaması için mavi','yanık şeker sıvı','tuz sirke çeşnisi'])for(const r of M.design(q).routes)if(r.pigments?.length?r.kind!=='dry':true)for(const x of r.rows)assert.ok(!/pudra/i.test(x.name),q+' '+r.title);
});
