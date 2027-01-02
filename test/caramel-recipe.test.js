'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const F=require('../public/factory'),S=require('../public/solver'),M=require('../public/mentor'),T=require('../public/studio');

test('every caramel class has a charge that adds to 100, a process and the EU limits',()=>{
 for(const k of 'abcd'){
  const r=F.caramelRecipe('E150'+k);
  assert.equal(r.code,'E150'+k);
  assert.ok(Math.abs(r.rows.reduce((a,x)=>a+x.pct,0)-100)<1e-9,r.code);
  assert.ok(r.rows.every(x=>x.pct>0&&x.name&&x.why));
  assert.ok(r.steps.length>=5&&r.steps.every(s=>s.title&&s.how));
  assert.equal(r.limits.length,F.CARAMEL[k].limits.length);
  assert.ok(r.safety.length>=3&&r.source&&r.alt.lines.length);
  assert.equal(r.estimate,k==='b');
  assert.equal(!!r.url,k!=='b');
 }
});

test('an order for a caramel class opens the recipe, a check of a lot still opens the tool',()=>{
 for(const [text,cls] of [['E150a reçetesi','a'],['E150b üret','b'],['E150c','c'],['E150d üretimi ve prosesi','d'],['sade karamel nasıl üretilir','a'],['amonyak karameli nasıl yapılır','c'],['kola için karamel renk üret','d'],['100 kg E 150d reçetesi','d']]){
  const u=S.understand(text);assert.equal(u.intent,'caramel',text);assert.equal(u.cls,cls,text);assert.equal(u.chosen,true,text);
 }
 const u=S.understand('Bir karamel türevi reçetesi istiyorum prosesi ile birlikte');assert.equal(u.intent,'caramel');assert.equal(u.chosen,false);
 for(const text of ['E150d karamel kontrolü','E150d izni var mı','E150c reaktör hesabı'])assert.equal(S.understand(text).tool,'caramel',text);
 for(const text of ['karamel aroması üret','karamel soslu dondurma için renk'])assert.equal(S.understand(text).intent,'design',text);
});

test('an E number orders the colour it names',()=>{
 for(const [text,pigment] of [['E162 reçetesi',/beet/],['E 120 reçete ve proses',/carmine/],['E160c yağda renklendirici',/paprika/],['E100 üret',/curcumin/],['E-141 reçetesi',/chlorophyll/]]){
  const u=S.understand(text);assert.equal(u.intent,'design',text);const r=M.design({text:u.design,coded:true}).routes[0];assert.match(r.pigments.join(),pigment,text);assert.equal(!!r.clean,false,text);
 }
 const yellow=S.understand('E102 reçetesi');
 assert.equal(yellow.ecode[0].synthetic,true);assert.match(yellow.design,/sarı/);
 assert.equal(S.understand('E171 reçetesi').intent,'unclear');
 assert.deepEqual(S.understand('E162 E kodsuz').ecode.map(x=>x.code),['E162']);
 assert.equal(S.understand('E330').item.id,'citric');
 assert.equal(S.understand('E120 yerine ne kullanırım').intent,'ingredient');
 assert.equal(S.understand('E120 içermeyen kırmızı').ecode,undefined);
});

test('the models get the recipe to improve, and their recipe is kept',()=>{
 const m=T.matter({kind:'caramelmake',type:'d',kg:100});
 assert.equal(m.data.partiKg,100);assert.ok(m.data.başlangıçReçetesi.length>=5&&m.data.hedefSınırlar.length===7);
 assert.match(T.matterRequest('Claude',m).system,/recipe alanında eksiksiz şarj reçetesini ver/);
 const s=T.solution({analysis:'a',points:[{title:'t',how:'h'}],recipe:[{name:'Şurup',pct:70},{name:'Su',pct:30}]},'caramelmake');
 assert.equal(s.recipe.length,2);assert.equal(s.balanced,true);
});
