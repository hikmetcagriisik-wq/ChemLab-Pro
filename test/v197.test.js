'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const M=require('../public/mentor.js'),Z=require('../public/solver.js'),mcp=require('../mcp.js');
const u=q=>Z.understand(q),total=rows=>rows.reduce((a,x)=>a+x.pct,0);

test('a caramel recipe order is not lost to the words around it',()=>{
 for(const [q,cls] of [['Müşteri kola için E150d istiyor, reçetesini ve prosesini ver','d'],['Müşterim için E150c reçetesi','c'],['E150d reçetesi ve maliyeti','d'],['reaktörde E150c nasıl üretirim','c'],['ısıtmalı soğutmalı reaktörde E150d üretimi','d'],['karemel reçetesi','a'],['E 150 d','d']]){
  assert.equal(u(q).intent,'caramel',q);assert.equal(u(q).cls,cls,q)}
 assert.equal(u('1 ton E150d').batchKg,1000);assert.equal(u('E150d kontrolü').tool,'caramel');assert.equal(u('E150d maliyeti').tool,'caramel');assert.equal(u('karamel renk yoğunluğu hesabı').tool,'caramel');
 assert.equal(u('Kola için karamel rengi').tool,'customer');assert.equal(u('Kola için E150d karamel rengi').intent,'design');assert.equal(u('Çikolata draje için karamel renkli kaplama parlatıcısı').intent,'design');
});
test('a refused reactant never opens a class that uses it',()=>{
 for(const q of ['amonyaksız karamel reçetesi','sülfitsiz karamel reçetesi','amonyak ve sülfit içermeyen karamel üret','alerjensiz karamel üretimi'])assert.equal(u(q).cls,'a',q);
 const x=u('amonyaksız karamel reçetesi');assert.match(Z.caramelExtras(x).notes[0],/E150a/);
});
test('the caramel screen gets the drying stage, the comparison, the limits and the dose',()=>{
 const p=u('1 ton toz karamel E150c'),x=Z.caramelExtras(p,p.batchKg);
 assert.ok(x.powder);assert.ok(Math.abs(total(x.powder.rows)-100)<.05);assert.match(x.powder.rows[0].name,/E150c/);assert.match(x.powder.note,/1\.000 kg toz/);
 assert.ok(x.powder.rows.reduce((a,r)=>a+r.kg,0)>2000,'feed for one tonne of powder');assert.ok(x.powder.steps.length>=4);
 assert.equal(Z.caramelExtras(u('E150a ve E150d farkı nedir')).compare.length,4);
 assert.match(Z.caramelExtras(u('E150d 4-MEI sınırı nedir')).notes[0],/4-MEI en çok 250/);
 assert.match(Z.caramelExtras(u('Müşteri kola için E150d istiyor, reçetesini ver')).use.lines[0],/g ile/);
 assert.equal(Z.caramelExtras(u('karamel reçetesi')).powder,null);
});
test('the connector returns the same extra parts',async()=>{
 const call=async talep=>JSON.parse((await mcp.handle({jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'tasarla',arguments:{talep}}})).result.content[0].text);
 assert.ok((await call('E150d toz karamel reçetesi 100 kg')).tozKaramel);assert.equal((await call('E150a ve E150d farkı nedir')).dörtSınıf.length,4);
});
test('names the second sweep could not read are read now',()=>{
 for(const q of ['Bize monascus OS hazırla','allura red OS üretmem lazım, 250 kg','Yanık şeker, yağda nasıl yapılır','Şeftali WS nasıl yapılır','cilek tozu nasil yapilir','ahududu tozu nasil yapilir','seftali tozu nasil yapilir'])assert.equal(u(q).intent,'design',q);
 for(const q of ['Kremsi kahve OS için formül ve proses adımları','kremsi kahve os renklendirici recetesi','kahve yağ bazlı renk'])assert.equal(M.parse(q).colour,'brown',q);
 assert.equal(M.parse('100 kg Renkli kaplama').family,'glaze');assert.equal(M.parse('Müşterimiz için Renkli kaplama reçetesi').family,'glaze');
 for(const q of ['E161g reçetesi','Müşteri E172 istiyor, reçetesini ver','250 kg E 161g üretimi'])assert.equal(u(q).intent,'ingredient',q);
});
