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
