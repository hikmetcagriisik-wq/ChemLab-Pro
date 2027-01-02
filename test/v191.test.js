'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const M=require('../public/mentor.js'),C=require('../public/ingredient-catalog.js'),A=require('../public/aroma.js'),Z=require('../public/solver.js'),N=require('../public/ingredient-notes.js');
const top=q=>M.design(q).routes[0],row=(r,id)=>r.rows.find(x=>x.id===id)?.pct??0,sum=r=>r.rows.reduce((a,x)=>a+x.pct,0);

// Generic product types of an ingredient house. Each is asked twice, as two customers would.
const WATER=['water','solubil','ow'],OIL=['oil','susp','wo'],POWDER=['dry','spray'];
const COLOUR=[
 ['annatto',OIL,['annatto_bixin'],['Margarin için annatto OS renklendirici','Müşterim gofret kreması için yağda annatto rengi istiyor']],
 ['beta-karoten',WATER,['beta_carotene','beta_carotene_cwd'],['Gazoz için %1 beta-karoten WS','Portakallı içecek için suda dağılan beta karoten']],
 ['pancar',WATER,['beet','beet_juice'],['Dondurma için pancar kırmızısı WS','Müşterim dondurma için sıvı pancar rengi istiyor']],
 ['siyah havuç',POWDER,['black_carrot','black_carrot_juice','black_carrot_powder'],['Toz içecek için siyah havuç tozu','Jöle tozu için siyah havuç toz renklendirici']],
 ['kurkumin',WATER,['curcumin'],['Hardallı sos için %8 kurkumin WS','Limonata için berrak kurkumin sarısı']],
 ['paprika',OIL,['paprika'],['Cips için paprika OS renklendirici','Sucuk için yağda çözünen paprika rengi']],
 ['karmin',WATER,['carmine'],['Meyveli yoğurt için %5 karmin sıvı','Sosis için sıvı karmin rengi']],
 ['karamel E150d',WATER,['caramel_d'],['Kola için E150d karamel rengi','Hazır sos için E150d sıvı karamel']],
 ['bitkisel karbon',WATER,['vegetable_carbon'],['Jelibon için bitkisel karbon siyah WS','Dondurma için sıvı bitkisel karbon']]
];
for(const [name,kinds,ids,list] of COLOUR)test('colour asked twice: '+name,()=>{for(const q of list){
 const r=top(q);assert.ok(kinds.includes(r.kind),q+' → '+r.title);assert.ok(r.rows.some(x=>ids.includes(x.id)),q+' → '+r.title);whole(q)}});
function whole(q){const d=M.design(q);assert.equal(Z.understand(q).intent,'design',q);assert.ok(d.routes.length>=3,q+' alternatives');
 for(const r of d.routes){if(r.rows.length)assert.ok(Math.abs(sum(r)-100)<1e-6,q+' → '+r.title+' '+sum(r));assert.notEqual(r.evaluation.level,'stop',q+' → '+r.title);assert.ok(r.rows.every(x=>x.pct>0&&C.get(x.id)),q);assert.equal(new Set(r.rows.map(x=>x.id)).size,r.rows.length,q+' double row → '+r.title)}
 return d}

const SEASON={barbekü:'bbq','tatlı barbekü':'tatlı','acı barbekü':'acılı',nacho:'nacho',taco:'taco','acılı taco':'acılı',salsa:'salsa',cheddar:'cheddar',peynir:'peynir','acı biber':'acı biber','acılı limonlu':'limonlu','sarımsaklı acı':'sarımsaklı','yoğurt ve yeşillikli':'yeşillik','bahçe otlu':'bahçe','süt mısırı':'süt mısırı','kavrulmuş mısır':'kavrulmuş','tatlı ekşi':'tatlı ekşi',jalapeno:'jalapeno',bacon:'füme','ızgara tavuk':'ızgara','tereyağlı':'tereyağlı','yer fıstıklı':'fıstıklı','karabiberli':'karabiber',mantarlı:'mantar'};
test('seasonings asked twice keep their own name and recipe',()=>{
 const seen=new Map();
 for(const [name,word] of Object.entries(SEASON))for(const q of ['Cips için '+name+' çeşnisi','Müşterim mısır çerezi üreticisi, '+name+' toz çeşni istiyor']){
  const d=whole(q),r=d.routes[0];assert.equal(r.kind,'dry',q);assert.ok(r.title.toLocaleLowerCase('tr').includes(word)||name==='barbekü',q+' → '+r.title);
  const key=r.rows.map(x=>x.id+x.pct).join();assert.ok(!seen.has(key)||seen.get(key)===name,name+' = '+seen.get(key));seen.set(key,name)}
});
test('a taste goes in only when it was asked',()=>{
 assert.equal(row(top('Cips için acı biber çeşnisi'),'lemon_powder'),0);assert.equal(row(top('Limonlu cips çeşnisi'),'chili'),0);
 const heat=q=>row(top(q),'chili')+row(top(q),'capsicum_or')*25;assert.ok(heat('Cips için acılı taco çeşnisi')>heat('Cips için taco çeşnisi'));
 const plain=top('Cips için barbekü çeşnisi'),sweet=top('Cips için tatlı barbekü çeşnisi');assert.ok(row(sweet,'sucrose')>row(plain,'sucrose')&&row(sweet,'salt')<row(plain,'salt'));
});
test('seed coating is a film-forming salt powder with its own use',()=>{
 for(const q of ['Ayçekirdeği kaplama sosu tozu','Kavrulmuş ayçekirdeği için tuzlu kaplama çeşnisi']){const r=whole(q).routes[0];assert.match(r.title,/kaplama/);assert.ok(row(r,'tapioca_dextrin')>=10&&row(r,'salt')>45);assert.match(r.dose,/çekirdeğe.*suda/)}
 assert.match(top('Ayçekirdeği için barbekü çeşnisi').title,/Barbekü/);
});
test('raw meat seasonings lead without glutamate and say why',()=>{
 for(const q of ['Köfte çeşnisi','Sucuk baharat karışımı','Döner çeşnisi','Sosis çeşnisi']){const d=whole(q);assert.equal(row(d.routes[0],'msg'),0,q);const m=d.routes.filter(r=>row(r,'msg')>0);assert.ok(m.length&&m.every(r=>r.bad.some(t=>/resmî katkı listesinden/.test(t))),q)}
 assert.match(top('Sucuk çeşnisi').dose,/Nitrit bu karışımda yoktur/);
});

test('fruit powders and pepper purée are made, not coloured',()=>{
 for(const f of ['vişne','çilek','ananas','ahududu','muz','şeftali'])for(const q of ['Toz içecek için '+f+' tozu, sprey kurutma',f+' konsantresinden sprey kurutma ile meyve tozu']){const d=whole(q),r=d.routes[0];assert.ok(d.brief.fruit,q);assert.equal(r.kind,'spray',q);assert.ok(r.title.toLocaleLowerCase('tr').includes(f),r.title);assert.ok(r.feed.theoretical>20&&r.feed.theoretical<60,q)}
 for(const q of ['Sos için paprika posası ve biber konsantresi karışımı','Biber konsantresi ile tuzlu biber püresi']){const r=whole(q).routes[0];assert.ok(row(r,'pepper_conc')>0&&row(r,'salt')>=10,q)}
 assert.equal(A.fruit('gazoz icin visne rengi')||null,null);
});
test('fruit products teach the duty of each material in that product',()=>{
 const d=M.design('Toz içecek için vişne tozu, sprey kurutma'),role=id=>d.routes[0].rows.find(x=>x.id===id).role;assert.match(role('md10'),/yapışma/);assert.match(role('water'),/meme/);
 for(const q of ['Toz içecek için vişne tozu, sprey kurutma','Biber konsantresi ile tuzlu biber püresi'])for(const r of M.design(q).routes)for(const t of N.teach(r,M.design(q).brief))assert.doesNotMatch([t.job,...[].concat(t.duties),t.low,t.high].join(' '),/uçucu yağ|[Aa]roma(yı| zayıf)|yağ damla/,q+' '+t.name);
});
test('every plant line ends in a standard product that adds up and explains its steps',()=>{
 for(const p of ['siyah havuç','kırmızı pancar','mor patates','kırmızı lahana','kırmızı turp','aspir çiçeği','zerdeçal','kırmızı biber','annatto tohumu','ıspanak','kadife çiçeği','domates','spirulina','üzüm kabuğu','hibiskus','mürver','gardenya','havuç','kelebek sarmaşığı'])for(const r of M.design('100 kg '+p+' kolon ekstraksiyonu').routes){
  const o=r.own;assert.ok(o,p+' · '+r.title);assert.ok(Math.abs(o.rows.reduce((a,x)=>a+x.pct,0)-100)<1e-6,p);assert.ok(o.steps.length>=4,p);for(const s of o.steps)assert.doesNotMatch(s,/undefined|NaN|[Tt]ozunu/,p);assert.doesNotMatch(o.rows.map(x=>x.name).join(),/pudra/,p);
  if(/E-kodsuz/.test(r.title))assert.deepEqual(o.rows.filter(x=>/\(E\d/.test(x.name)).map(x=>x.name),[],p+' · '+r.title);
  for(const s of o.steps)for(const m of s.matchAll(/\(%([\d,]+)\)/g))assert.ok(o.rows.some(x=>Math.abs(x.pct-Number(m[1].replace(',','.')))<.011),p+' · '+r.title+' · '+s);
 }
});
test('flavours asked twice: two tastes, blossom and an unknown one',()=>{
 for(const q of ['Gazoz için limonlu nane aroması WS','Dondurma için suda çözünen nane limon aroması']){const d=whole(q);for(const r of d.routes){assert.ok(row(r,'mint_oil')>0&&row(r,'lemon_oil')+row(r,'lemon_tf')>row(r,'mint_oil'),q+' → '+r.title);assert.ok(r.steps.every(s=>!/limon uçucu yağı(?! )/i.test(s.how)||/nane/.test(s.how)),r.title)}}
 const o=whole('Gazoz için portakal çiçeği aroması WS').routes;assert.match(o[0].title,/Portakal çiçeği/);assert.ok(o.every(r=>!row(r,'orange_oil')&&!row(r,'orange_tf')));
 for(const q of ['Gazoz için elma aroması WS','Çikolata için karamel aroması OS','Kek karışımı için toz vanilya aroması'])whole(q);
});

test('a pigment that fits only part of the market stays visible with its condition',()=>{
 const d=M.design('Jelibon için %10 karmin sıvı'),own=d.routes[1];assert.ok(row(own,'carmine')>0);assert.match(own.bad.join(' '),/yalnız müşterinin ürünü pH/);assert.ok(d.answers.some(a=>/Karmin/.test(a.ask)&&/2\. sırada/.test(a.text)));
 for(const q of ['Draje kaplama için titanyum dioksit WS','Sosis için kırmızı pirinç rengi'])assert.ok(M.design(q).answers.some(a=>a.tone!=='ok'),q);
});
test('strength that no powder can reach: the strongest one leads and the reason is written',()=>{
 const d=M.design('Cips çeşnisi için 150 CU aspir toz'),all=d.routes.filter(r=>r.sheet?.unit==='CU'&&['dry','spray'].includes(r.kind)&&row(r,'safflower')).map(r=>r.sheet.strength);
 assert.equal(d.routes[0].sheet.strength,Math.max(...all));assert.ok(d.answers.some(a=>/Renk gücü 150/.test(a.ask)&&/çıkılamıyor/.test(a.text)));
});
test('burnt sugar in oil or powder is the dried form, never the syrup',()=>{
 for(const q of ['Bisküvi kreması için yanık şeker OS renklendirici','Kakaolu kek karışımı için yanık şeker tozu'])for(const r of M.design(q).routes.filter(x=>['susp','dry'].includes(x.kind)&&row(x,'burnt_sugar')))assert.match(r.rows.find(x=>x.id==='burnt_sugar').name,/Yanık şeker tozu · sprey kurutulmuş/);
});
test('every pigment plant line can be asked twice',()=>{
 for(const p of ['siyah havuç','kırmızı pancar','mor patates','kırmızı lahana','kırmızı turp','aspir çiçeği','zerdeçal','kırmızı biber','annatto tohumu','ıspanak','kadife çiçeği','domates','spirulina','üzüm kabuğu','hibiskus','mürver','gardenya','havuç','kelebek sarmaşığı'])for(const q of ['100 kg '+p+' kolon ekstraksiyonu',p+' bitkisinden pigment üretmek istiyorum, 25 kg']){
  const d=M.design(q);assert.equal(d.brief.family,'extraction',q);assert.ok(d.routes[0].steps.length>=4,q);assert.ok(d.routes.length>=2,q)}
});
test('new raw materials can be taught',()=>{for(const id of ['peanut','fruit_puree','pepper_conc','pepper_pulp'])assert.ok(N.NOTE.get(id)?.what,id)});
