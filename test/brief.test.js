'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {analyse}=require('../public/brief');
test('structured phase and solubility override ambiguous product words',()=>{
  const p=analyse({base:'oil',solubility:'water_soluble',brief:'Antep fıstığı yeşili'});
  assert.match(p.warnings.join(' '),/doğrudan yağda/);
  assert.match(p.checks.join(' '),/Sarı ve yeşil/);
  assert.equal(p.batchKg,null);
});
test('Turkish decimal parsing, unit conversion and conflicting data gates',()=>{
  const p=analyse({brief:'Berrak mor içecek, pH 3,4, 82,5°C 2 dk parti 0,3 ton'});
  assert.deepEqual([p.ph,p.temp,p.seconds,p.batchKg],[3.4,82.5,120,300]);
  assert.match(p.warnings.join(' '),/kırmızıya kayma/);
  assert.equal(analyse({brief:'5 kg şeker'}).batchKg,null);
  for(const brief of ['pH 2,9 ve pH 7','pH -3','parti 0 kg','300°C'])
    assert.ok(analyse({brief}).errors.length,brief);
  assert.ok(analyse({ph:4,phMax:3}).errors.length);
});
for(const [brief,route,pattern] of [
  ['Susuz yağ ve siyah havuç','design',/Yağda çözünür/],
  ['UHT sarı süt','design',/protein/],
  ['Paprika oleoresin O/W emülsiyon','design',/yağ fazında/],
  ['Yüksek kuru madde sprey kurutma','prod',/Taşıyıcısız/],
  ['Tiramisu aroması','design',/Kahve, şeker/],
  ['BBQ çeşni','food',/Duman/],
  ['Siyah havuç ekstraksiyonu','extract',/filtrat/],
  ['Karamel E150D','design',/610 nm/],
  ['Pancar stabilizasyonu','design',/oksijen/],
  ['Sos faz ayrılması','food',/viskozite/],
  ['Mikrobiyolojik uygunsuzluk','qc',/lotları/],
  ['Ürün şikâyeti','qc',/Kök neden/],
  ['Ülke mevzuatı','design',/kategori/],
  ['Maliyet optimizasyonu','design',/proses kaybı/],
  ['Ketçap','food',/Domates/],
  ['Mayonez','food',/O\/W/]
])test('local triage · '+brief,()=>{
  const plan=analyse({brief});
  assert.equal(plan.route,route);
  assert.match(plan.checks.join(' '),pattern);
  assert.equal(plan.recipe,undefined);
});

test('phase directions are separate and conflicting targets do not transfer',()=>{
  for(const [input,mode] of [[{base:'o_w'},'oil_emulsion'],[{form:'oil_from_water'},'oil_from_water'],
    [{brief:'Susuz yağ ve paprika'},'anhydrous'],[{solubility:'clear_solution'},'liquid']]){
    assert.equal(analyse(input).pilotMode,mode);
  }
  for(const input of [{base:'o_w',brief:'W/O'},{form:'anhydrous',ph:4},{base:'water',brief:'Susuz yağ'}])
    assert.ok(analyse(input).errors.length);
});
test('matrix plans distinguish foods even when they share the same carrier',()=>{
  for(const [brief,target] of [['Sütlü dondurma','Dondurma'],['UHT sarı süt','UHT süt'],
    ['Sütlü içecek','Sütlü içecek'],['Bulanık içecek','Bulanık içecek'],['Tiramisu aroması','Aroma sistemi']])
    assert.equal(analyse({brief}).matrix,target);
  assert.match(analyse({brief:'Fırıncılık'}).checks.join(' '),/kabuk/);
  assert.match(analyse({brief:'Şekerleme'}).checks.join(' '),/kuru madde/);
});


test('phase instructions, warnings and transfer share the same direction and stop on conflicts',()=>{
  for(const input of [{form:'oil_from_water'},{base:'w_o'},{brief:'W / O'}]){
    const p=analyse(input);
    assert.equal(p.pilotMode,'oil_from_water');
    assert.match(p.checks.join(' '),/W\/O için sürekli yağ/);
  }
  for(const input of [{form:'oil_emulsion'},{base:'o_w'},{brief:'O / W'}]){
    const p=analyse(input);
    assert.equal(p.pilotMode,'oil_emulsion');
    assert.match(p.checks.join(' '),/O\/W için sulu faz/);
  }
  for(const input of [{base:'w_o',form:'oil_emulsion'},{brief:'Susuz yağ emülsiyon'}]){
    const p=analyse(input);
    assert.ok(p.errors.length);
    assert.equal(p.pilotMode,null);
    assert.doesNotMatch(p.checks.join(' '),/[OW]\/[OW] için/);
  }
});


test('transparent Turkish beverage is recognized as a clear acid-sensitive pigment matrix',()=>{
 const input={brief:'Şeffaf mor içecek pH 3,2, 85 °C, 30 sn, 250 kg'};
 const p=analyse(input);
 const b=require('../public/pilot').summary(input,p,'Ekstrakt');
 assert.equal(b.matrix,'Berrak içecek');assert.equal(b.ph,3.2);assert.match(p.warnings.join(' '),/kırmızıya kayma/);
 assert.ok(require('../technical-context').topics(input.brief).includes('clear'));
 assert.equal(analyse({brief:'Şeffaf ambalaj'}).clearSolution,false);
});
