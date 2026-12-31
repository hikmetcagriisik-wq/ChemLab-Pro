'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const coach=require('../public/stage-coach'),RD=require('../public/rd-engine');
const {prepare}=require('../expert'),{selectRoles,ROLES}=require('../expert-specialists');
const product=t=>RD.localReport(RD.intent(t));
const sample=product('Berrak mor içecek pH 3,4 85 °C 30 sn 250 kg PRIVATE');
const review=coach.profile(sample,2);
const submit=()=>coach.request(structuredClone(review));
test('Aşama danışmanı yalnız doğrulanmış matris ve hedefleri taşır',()=>{
 assert.deepEqual(review.known,{ph:3.4,temp:85,seconds:30});
 assert.equal(review.matrix.color,'purple');
 assert.doesNotMatch(JSON.stringify(submit()),/PRIVATE|250|rows|price|projectId/);
 assert.match(coach.note(sample,null,2),/Mor ton/);
 assert.match(coach.note(product('Ketçap'),{complete:true,rows:[{pct:60}]},2),/Kütle dengesi açık.*profil eksik/);
 assert.match(coach.note(sample,null,5),/kategori eksik/);
});
test('Yedi aşama ve gerçek uzman rolü ile uygulama bağlamı birlikte korunur',()=>{
 for(const [idx,t] of coach.tasks.entries())for(const name of ['Mayonez','Ketçap','Tiramisu çeşni','Spirulina sprey kurutma']){
  const r=coach.profile(product(name),idx),b=prepare(coach.request(r));
  assert.equal(b.stageReview.stage,t.id);assert.ok(ROLES[t.role]);assert.ok(selectRoles(b).includes(t.role));
  for(const [k,v] of Object.entries(r.matrix))assert.equal(b.intent[k],v);
  assert.equal(b.manufacturingTarget,r.target);
 }
});
test('Aşama isteği ek alanları, dozları, serbest metni ve geçersiz türleri reddeder',()=>{
 for(const change of [x=>x.mode='gemini',x=>x.history=[],x=>x.archiveChecks=[],x=>x.question='PRIVATE',
  x=>x.stageReview.stage='private',x=>x.stageReview.matrix.form='private',x=>x.known.ph=15,
  x=>x.known.temp='0',x=>x.known.seconds=0,x=>x.known.dosePct=1,x=>x.stageReview.customer='PRIVATE',
  x=>x.known={},x=>x.stageReview.target='PRIVATE',x=>x.useCompanyChecks=true]){
  const body=submit();change(body);assert.ok(prepare(body).targetErrors);
 }
});
test('İki görevde aynı kontrollü ürün kimliği ve ilgili teknik uzmanlar korunur',()=>{
 for(const [text,term,role] of [
  ['Spirulina sprey kurutma','spray drying','drying'],
  ['E150A üretimi','caramel manufacture','transfer'],
  ['Siyah havuç kolon ekstraksiyonu','packed bed extraction','extraction'],
  ['Berrak mor içecek','clarity','sensory'],
  ['O/W karotenoid emülsiyonu','pigment carotene','emulsion'],
  ['W/O fıstık yeşili','water in oil emulsion','colloids']
 ]){
  const d=product(text),a=coach.profile(d,0),p=coach.profile(d,2);
  assert.deepEqual(a.topics,p.topics);
  for(const r of [a,p]){
   const brief=prepare(coach.request(r));
   assert.ok(brief.terms.includes(term));assert.ok(selectRoles(brief).includes(role));
   assert.deepEqual(brief.stageReview.topics,r.topics);
   assert.equal(brief.intent.raw,r.topics.raw||'unspecified');
   assert.deepEqual(brief.archiveChecks,[]);
  }
 }
});
test('Önizleme, sadece açık konuları gösterir ve hedefi ölçüme dönüştürmez',()=>{
 assert.deepEqual(coach.summary(review),['Renklendirici','İçecek','Suda çözünür','Mor','Berraklık','pH 3,4','85 °C','30 sn']);
 const show=t=>coach.summary(coach.profile(product(t),0)).join(' ');
 assert.doesNotMatch(show('Suda çözünür mor içecek'),/Berraklık/);
 assert.match(show('Berrak değil bulanık mor içecek'),/Hariç · Berraklık/);
 assert.equal(coach.profile(product('Berrak değil bulanık mor içecek'),2).topics.clearBeverage,undefined);
 assert.match(show('E kodsuz parlatıcı'),/E kodsuz/);
 assert.doesNotMatch(show('Karamel renklendirici'),/E150/);
 assert.match(show('E150D üretimi'),/E150D/);
 const d=product('Siyah havuç kolon ekstraksiyonu');
 d.brief.intent.column={mode:'bed',ratio:78.91,acid:23,lot:'PRIVATE'};
 d.brief.intent.raw='PRIVATE';d.brief.intent.pigment='PRIVATE';
 const r=coach.profile(d,2);assert.deepEqual(r.topics,{column:{mode:'bed'}});
 assert.doesNotMatch(JSON.stringify(coach.request(r)),/PRIVATE|78.91|acid/);
});
test('Eski aşama kayıtları okunur, sürüm ve konu alanları sıkı denetlenir',()=>{
 const legacy=coach.profile(sample,2,1);
 assert.equal(legacy.v,1);assert.equal(coach.validate(coach.request(legacy)).stage,'process');
 for(const extra of [{raw:'private'},{pigment:['spirulina']},{column:{mode:'bed',acid:5}},{clearBeverage:'yes'},
  {raw:'spirulina',pigment:'carotene'},{caramelCode:'150x'},{noCode:1},{price:0},{pistachio:true}]){
  const body=submit();Object.assign(body.stageReview.topics,extra);assert.ok(prepare(body).targetErrors);
 }
 for(const v of [1,3,'2',null]){
  const body=submit();body.stageReview.v=v;assert.ok(prepare(body).targetErrors);
 }
});
test('Kaynak sadece alınmış ve eşleşen metinden açılabilir',()=>{
 const answer={answer:'Öneri',reason:'Neden',risk:'Risk',method:'Yöntem',experiment:'Deney',criterion:'Sınır',
  stage:'process',metric:'ph',sourceIds:['L1'],passage:'L1:1'};
 const source={id:'L1',excerpt:'Sentetik metin olarak verilen deney koşulları.',url:'https://example.org',liveStatus:'retrieved'};
 assert.equal(coach.check(answer,review,[source]).text,source.excerpt);
 assert.equal(coach.check({...answer,sourceIds:[],passage:null},review,[]),null);
 for(const changes of [{metric:'invalid'},{passage:'L1:3'},{sourceIds:['L2']},{stage:'law'},{reason:''},{method:'https://example.org'},
  {answer:'x'.repeat(421)},{experiment:'doi:10.1111/test'},{action:'save'}])
  assert.throws(()=>coach.check({...answer,...changes},review,[source]));
 for(const sources of [[],[source,source],[{...source,liveStatus:'failed'}],[{...source,citationStatus:'excluded'}]])
  assert.throws(()=>coach.check(answer,review,sources));
});
