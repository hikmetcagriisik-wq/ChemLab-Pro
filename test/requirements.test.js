'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const rd=require('../public/rd-engine'),coach=require('../public/stage-coach');
const {prepare,normalize}=require('../expert'),{menu}=require('../expert-decisions');
const local=t=>rd.localReport(rd.intent(t));
test('Hariç tutulan kaynak olumlu aramaya, paçala veya ikameye girmez',()=>{
 const question='Siyah havuç olmasın, Spirulina sprey kurutma parti 250 kg PRIVATE';
 const d=local(question),b=prepare({question});
 assert.equal(d.brief.intent.raw,'spirulina');assert.equal(b.intent.raw,'spirulina');
 assert.deepEqual(b.intent.exclude,['black_carrot']);assert.equal(b.known.batchKg,250);
 assert.doesNotMatch(JSON.stringify(b.terms),/black carrot|siyah havuç|PRIVATE/i);
 assert.ok(d.report.formulations.length);
 for(const f of d.report.formulations)assert.doesNotMatch(JSON.stringify(f.rows),/siyah havuç|black carrot/i);
 const restricted=rd.restrict({rows:[{name:'Su',stock:[{name:'Black carrot'}],substitutes:[{name:'Siyah havuç sıvı'}]}]},b.intent);
 assert.deepEqual(restricted.rows[0],{name:'Su',stock:[],substitutes:[]});
});
test('Olumsuz faz, berraklık ve proses ifadeleri istenen hedefle karışmaz',()=>{
 for(const [q,phase] of [['W/O değil O/W emülsiyonu','water_continuous'],['O/W değil W/O','oil_continuous'],['Berrak değil bulanık mor içecek','water_continuous']]){
  assert.equal(rd.intent(q).phase,phase);assert.equal(prepare({question:q}).intent.phase,phase);
 }
 const b=prepare({question:'Sprey kurutma istemiyorum sıvı Spirulina'});
 assert.notEqual(b.intent.form,'powder_sd');assert.deepEqual(b.intent.exclude,['spray']);
 assert.doesNotMatch(b.terms.join(' '),/drying/);
 assert.ok(rd.violations({kind:'spray_feed'},b.intent).length);
 assert.ok(rd.violations({manufacturingSteps:[{equipment:'Spray dryer'}]},b.intent).length);
});
test('Şekersiz tiramisuda şekerli pilot, fikir ve model adayı elenir. Kaynak reçete değişmez',()=>{
 const question='Şekersiz tiramisu çeşnisi',b=prepare({question});
 const d=local(question),plain=local('Tiramisu çeşnisi'),copy=structuredClone(plain);
 assert.ok(plain.report.formulations.length);assert.deepEqual(d.report.formulations,[]);
 assert.match(d.report.summary,/Hariç tutulanlar.*Şeker/);assert.deepEqual(menu(b),[]);
 const after=normalize(plain.report,{...b,factoryResearch:true},{sources:[]});
 assert.deepEqual(after.formulations,[]);assert.equal(after.rejectedFormulations.length,plain.report.formulations.length);
 assert.ok(after.rejectedFormulations.every(x=>x.issues.includes('Talepte hariç tutuldu · Şeker')));
 assert.deepEqual(plain,copy);
 assert.ok(rd.rankedOptions({...plain,brief:b}).every(x=>!x.selectable));
});
test('Taşıyıcı elendiğinde yalnız dengesi tam olan farklı besleme kalır',()=>{
 const d=local('Maltodekstrin istemiyorum, Spirulina sprey kurutma');
 assert.ok(d.report.formulations.length);
 for(const f of d.report.formulations){
  assert.equal(f.kind,'spray_feed');assert.ok(f.balanced);
  assert.doesNotMatch(f.rows.map(r=>r.name).join(' '),/maltode[kx]/i);
  assert.ok(Math.abs(f.rows.reduce((n,r)=>n+r.pct,0)-100)<1e-6);
 }
});
test('Sözlük iki dilde ve birden fazla kısıtla çalışır, benzer sözcükleri korur',()=>{
 const cases=[['Spirulina ve siyah havuç kullanma',['black_carrot','spirulina']],
 ['without maltodextrin, sugar-free tiramisu',['sugar','maltodextrin']],
 ['Kurkumin kullanmadan, PGPR hariç',['turmeric','pgpr']],
 ['OSA ve gliserin istemiyorum',['glycerol','osa']],
 ['şekerleme, PGPR kullanmak istiyorum',[]],['spirulina kullanmalı mıyım',[]]];
 for(const [q,expected] of cases)assert.deepEqual(rd.requirements(q).exclude,expected);
 assert.ok(rd.violations({rows:[{name:'E 476'}]},{exclude:['pgpr']}).length);
});
test('Revizyonda eski ve yeni kısıtlar birleşir, serbest metin taşınmaz',()=>{
 const b=prepare({question:'Gliserinsiz mor içecek',followUp:true,priorIntent:{exclude:['PRIVATE','spirulina'],raw:'spirulina',pigment:'spirulina'},priorTerms:['spirulina'],revise:['Gliserin']});
 assert.deepEqual(b.intent.exclude,['spirulina','glycerol']);assert.equal(b.intent.raw,'unspecified');
 assert.equal(b.intent.pigment,'unknown');assert.ok(b.revision.goals.includes('Gliserin kullanma'));
 assert.doesNotMatch(JSON.stringify(b.terms),/spirulina|gliserin/i);assert.doesNotMatch(JSON.stringify(b),/PRIVATE/);
});
test('Uzman kapsamı aynı kısıtı yedi aşamada korur ve sahte kodu reddeder',()=>{
 const d=local('Siyah havuç olmadan Spirulina sprey kurutma parti 250 kg PRIVATE');
 for(let n=0;n<7;n++){
  const profile=coach.profile(d,n),body=coach.request(profile);
  assert.deepEqual(prepare(body).intent.exclude,['black_carrot']);
  assert.ok(coach.summary(profile).includes('Hariç · Siyah havuç'));
  assert.doesNotMatch(JSON.stringify(body),/PRIVATE|250|batchKg/);
  for(const id of ['PRIVATE','spirulina','black_carrot','spray']){
   const p=structuredClone(body);p.stageReview.topics.exclude.push(id);
   assert.ok(prepare(p).targetErrors);
  }
 }
});
