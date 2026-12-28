'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const a=require('../public/adviser'),c=require('../public/rd-engine');
test('local causes follow specific symptoms and preserve uncertainty',()=>{
 for(const [symptom,id] of [['Mayonezde faz ayrışması','phase'],['Köpüklenme','foam'],['sprey duvara yapışıyor','dry'],['Renk solması','fade'],['Tortu','sediment'],['verim düşük','yield'],['topaklanma','cake'],['pH düştü','ph'],['oksidasyon','oxidation'],['parti farkı','lot'],['85 °C','heat']]){
  const x=a.diagnose(symptom);assert.equal(x.causes[0].id,id,symptom);assert.ok(x.causes[0].action&&x.causes[0].trial);
 }
 assert.equal(a.diagnose('Belirsiz').needsDetail,true);
 assert.equal(a.diagnose('pH 3,4').needsDetail,true);
 for(const text of ['Salmonella şüphesi','Ambalaj şişti','Küf ve renk solması','metal parça','alerjen bulaşması']){
  const x=a.diagnose(text);assert.ok(x.hold);assert.deepEqual(x.causes,[]);
 }
});
test('idea choices refer to real balanced selectable formulations and exclude failed pilots',()=>{
 const d=c.localReport(c.intent('Berrak mor içecek pH 3,4, 85 °C, 30 sn, 250 kg'));
 const x=a.ideas(c,d);
 assert.equal(x.options.length,2);assert.match(x.trial,/kesin doz verme/);
 for(const o of x.options)assert.equal(d.report.formulations[o.index].title,o.title);
 const filtered=a.ideas(c,d,f=>f.title===x.options[0].title);
 assert.equal(filtered.options.length,1);assert.equal(filtered.options[0].index,x.options[1].index);
 assert.equal(a.ideas(c,d,()=>true).options.length,0);d.brief.intent.conflict=true;
 assert.equal(a.ideas(c,d).options.length,0);
});
test('experiments distinguish applications and never retain the raw input',()=>{
 for(const [text,word] of [['Mayonez','Damlacık'],['Ketçap','akış'],['Kuru tiramisu çeşnisi','Tat'],['siyah havuç kolon ekstraksiyonu','geri kazanımı'],['Spirulina sprey kurutma','retansiyonunu']]){
  const data=a.ideas(c,c.localReport(c.intent('PRIVATE '+text)));
  assert.ok(data.trial.includes(word),text);assert.doesNotMatch(JSON.stringify(data),/PRIVATE/);
 }
});
test('FMEA scores require three integers and never imply release',()=>{
 assert.equal(a.score([8,3,4]),96);
 for(const v of [[1,2],[1,0,3],[1.5,2,3],['',3,4],['1e1',3,5],['4',3,11]])assert.throws(()=>a.score(v));
});
test('individuals chart uses baseline only, moving ranges and decimal comma, catches invalid series',()=>{
 const base='10 11 '.repeat(10);
 const x=a.chart(base,'10,5 24 -1');assert.deepEqual(x.flags,[2,3]);
 assert.equal(x.mean,10.5);assert.equal(x.mr,1);assert.equal(x.high,10.5+3/1.128);
 assert.equal(a.chart('1 '.repeat(20)+'14','1').baselineWarning,true);
 for(const b of ['1 2 3','2 '.repeat(20),base+' error',base+'1e3',base+'1..1'])assert.throws(()=>a.chart(b,'1'));
 assert.throws(()=>a.chart(base,''));
});

test('Parti incelemesi yerelde kalır, tehlike ifadesi miktar hesabına yönlendirilmez',()=>{
 for(const q of ['Parti düzeltme hesabı','Spesifikasyon dışı lot','Ürün kurtarma','Otomatik paçal istiyorum']){
  assert.equal(a.diagnose(q).batch,true);
 }
 for(const q of ['Ağır metal bulundu, parti kurtar','Parti düzeltme, yasal limit aşıldı','KKP sapması, parti kurtarma','Spesifikasyon dışı lot mevzuata aykırı']){
  const v=a.diagnose(q);assert.ok(v.hold);assert.equal(v.batch,false);
 }
 assert.equal(a.diagnose('Doğal kırmızı renkli ürün tasarla').batch,false);
});
