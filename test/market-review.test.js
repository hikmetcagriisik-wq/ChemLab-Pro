
const test=require('node:test');
const assert=require('node:assert/strict');
const {assess,markets}=require('../public/market-review.js');
const input={country:'TEST',identity:'A',category:'01',purpose:'test',reference:'test',date:'2025-01-01',checked:true,rule:'Üst sınır',basis:'Preparat',dose:'0,12',limit:'1200',unit:'mg/kg'};
const review=x=>assess({...input,...x});
test('Markets have independent source reviews and evidence is mandatory',()=>{
  assert.deepEqual(markets('Türkiye + AB'),['TGK','AB']);
  for(const key of ['country','identity','category','purpose','reference','date','checked'])assert.match(review({[key]:''}),/doğrulanmalı/);
  assert.match(review({date:'2025-02-30'}),/doğrulanmalı/);
  assert.match(review({rule:'Yasak'}),/Durdur/);
  assert.match(review({rule:'Quantum satis'}),/Sayısal kıyas yok/);
});
test('Exact dose and measured analyte comparisons without CU or density assumptions',()=>{
  assert.match(review({}),/Tam sınırda/);
  assert.match(review({dose:'0.120000000001'}),/aşıldı/);
  assert.match(review({basis:'Analit'}),/analit yüzdesini/);
  assert.match(review({basis:'Analit',assay:'100000 CU'}),/analit yüzdesini/);
  assert.match(review({unit:'mg/L'}),/yoğunluğu/);
  assert.match(review({basis:'Analit',assay:'5',unit:'mg/L',density:'1.2',limit:'72'}),/Tam sınırda · 72 mg\/L/);
  for(const dose of [null,'',0,-1,101,Infinity])assert.match(review({dose}),/Nihai doz/);
});

const multi={basis:'Analit',source:'A',assay:'5',sources:[{source:'B',dose:'0,05',assay:'8'}],limit:'100'};
test('Single analyte from two independent inputs is compared once in the final product',()=>{
  const {calculate}=require('../public/market-review.js');
  const c=calculate({...input,...multi});
  assert.deepEqual(c.contributions.map(row=>row.value),['60','40']);
  assert.match(review(multi),/Tam sınırda · 100 mg\/kg/);
  assert.match(review({...multi,unit:'mg/L',density:'1.2',limit:119}),/aşıldı · 120 mg\/L/);
  assert.match(review({...multi,dose:'0.120000000001'}),/aşıldı · 100,0000000005 mg/);
});
test('Reject repeated sources, inconsistent basis, missing assays and excess total mass',()=>{
  for(const source of ['a',' A ',''])assert.match(review({...multi,source:'A',sources:[{source,dose:1,assay:2}]}),/benzersiz/);
  assert.match(review({...multi,basis:'Preparat'}),/aynı analit/);
  assert.match(review({...multi,dose:'99.950000000001'}),/toplam kütlesi/);
  assert.match(review({...multi,sources:[{source:'B',dose:1}]}),/analit yüzdesini/);
  assert.match(review({...multi,checked:false}),/doğrulanmalı/);
});
