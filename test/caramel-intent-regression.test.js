'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const RD=require('../public/rd-engine');
const {scopeFor}=require('../expert-factory');
const examples=[
 ['E150A sınıf I sıvı sade karamel renklendiricisini şeker hammaddesinden sıfırdan üretmek istiyorum. 100 kg giriş bazında en az 4-5 teknik alternatif, gerekçeli sitrik asit veya sodyum hidroksit değerlendirmesi, proses ve QC; hazır karamel seyreltilmesi değil. Doğrulanmamış dozları açıkça belirt.',true],
 ['E150A',true],
 ['E150a preparatını şeker kullanarak sıfırdan üretmek istiyorum.',true],
 ['E150a şekerden nasıl üretilir? Standardizasyon istemiyorum.',true],
 ['E150a hazır karamel ile 100 kg sıvı preparat üret',false],
 ['E150a renklendiricisini seyrelt ve standardize et',false],
 ['E150a kullanarak gazoz renklendir',false],
 ['E150a üretmek istemiyorum, hazır karamel kullan',false],
 ['Müşteri uygulaması için E150a hazır karamel preparatı',false],
 ['E150d glikozdan sıfırdan üretmek istiyorum',true],
];
for(const [q,expected] of examples)test(q,()=>{
 const intent=RD.intent(q);
 assert.equal(intent.makeCaramel,expected);
 const scope=scopeFor({intent,manufacturingTarget:intent.target});
 assert.equal(scope.mode,expected?'caramel_manufacture':'caramel_preparation');
});
