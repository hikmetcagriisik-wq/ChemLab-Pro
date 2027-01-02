'use strict';
// Synthetic numbers only.
const test=require('node:test'),assert=require('node:assert/strict');
const K=require('../public/colour-lab.js'),F=require('../public/factory.js'),mcp=require('../mcp.js');
const near=(a,b,d=1e-6)=>assert.ok(Math.abs(a-b)<=d,a+' ≠ '+b);
const s=(a,x={})=>({a,massG:.1,volMl:100,df:10,path:1,extra:x});
test('Hunter Lab and CIELAB convert into each other and give a colour name',()=>{
 const c=K.colour([45,30,10]),h=K.colour(c.hunter,'hunter');for(let i=0;i<3;i++)near(h.lab[i],c.lab[i],1e-9);
 assert.match(c.hex,/^#[0-9a-f]{6}$/i);assert.match(c.name,/kırmızı/);assert.match(K.colour([50,-40,30]).name,/yeşil/);assert.match(K.colour([85,0,85]).name,/sarı/);assert.match(K.colour([35,5,-40]).name,/mavi/);
 near(K.colour([100,0,0]).hunter[0],100,1e-9);for(const v of [[1,2],[120,0,0],['a',0,0]])assert.throws(()=>K.colour(v));assert.throws(()=>K.colour([50,0,0],'rgb'));
});
test('a scan becomes a colour: no absorbance is white, a green absorber is red',()=>{
 const scan=f=>Array.from({length:31},(_,i)=>[400+i*10,f(400+i*10)]),white=K.seen(scan(()=>0));near(white.lab[0],100,.01);near(white.chroma,0,.05);
 const red=scan(w=>1.2*Math.exp(-(((w-520)/40)**2)));assert.match(K.seen(red).name,/kırmızı|pembe/);assert.ok(K.seen(red,3).lab[0]<K.seen(red).lab[0],'twice the colour is darker');
 assert.throws(()=>K.seen(scan(()=>0).slice(5)));assert.throws(()=>K.seen([[400,1],[700,1]]));
});
test('the difference is placed in strength, in tone, or in both',()=>{
 const ref=s(.5,{420:.2,580:.2}),at=(a,x)=>K.diagnose({measured:F.measure({pigment:'anthocyanin',sample:s(a,x),reference:ref})});
 const weak=at(.4,{420:.16,580:.16});assert.equal(weak.where,'strength');near(weak.factor,1.25);assert.match(weak.todo.join(),/1,25/);
 assert.equal(at(.5,{420:.2,580:.25}).where,'tone');assert.equal(at(.4,{420:.16,580:.2}).where,'both');assert.equal(at(.5,{420:.2,580:.2}).where,'none');
 const strong=at(.6,{420:.24,580:.24});assert.equal(strong.strength,'strong');assert.match(strong.todo.join(),/20 kg taşıyıcı/);
 assert.equal(K.diagnose({measured:F.measure({pigment:'anthocyanin',sample:s(.5)})}).where,'unknown','no reference, no verdict');
 const beet=K.diagnose({measured:F.measure({pigment:'betanin',sample:s(.5,{480:.45}),reference:s(.5,{480:.35})})});assert.equal(beet.where,'tone');assert.match(beet.why.join(),/sarıya kaymış/);
});
test('Hunter values alone give an estimate and the order of work',()=>{
 const d=(x,r)=>K.diagnose({hunter:F.hunter({sample:x,reference:r})});
 const both=d([46,31,-4],[42,38,-9]);assert.equal(both.where,'both');assert.equal(both.guess,true);assert.match(both.todo[0],/Önce gücü eşitleyin/);
 assert.equal(d([46,28,-7],[42,33,-8]).where,'strength');assert.equal(d([50,20,20],[50,28,0]).where,'tone');assert.equal(d([50,20,5],[50,20,5]).where,'none');
 const same=F.measure({pigment:'anthocyanin',sample:s(.5,{420:.2}),reference:s(.5,{420:.2})});assert.equal(K.diagnose({measured:same,hunter:F.hunter({sample:[55,20,5],reference:[50,20,5]})}).where,'look','same dye, other grain');
});
test('blending reaches strength and tone together and keeps the mass balance',()=>{
 const lots=[{name:'A',e1:24,brown:.55,blue:.3},{name:'B',e1:30,brown:.32,blue:.24},{name:'C',e1:22,brown:.36,blue:.52}],r=K.equalise({lots,target:{e1:20,brown:.4,blue:.3},kg:250}),b=r.best;
 assert.ok(b.ok);near(b.rows.reduce((a,x)=>a+x.kg,0)+b.carrier.kg,250,1e-6);near(b.predicted.e1,20,1e-6);near(b.predicted.brown,.4,1e-6);near(b.predicted.blue,.3,1e-6);
 // Independent check with absorbances, the way the cuvette adds them.
 const A=k=>b.rows.reduce((a,x)=>{const l=lots.find(q=>q.name===x.name);return a+x.pct/100*l.e1*(k?l[k]:1)},0);near(A('brown')/A(),.4,1e-6);
 assert.ok(r.rescue.rows.find(x=>x.name==='A').pct>b.rows.find(x=>x.name==='A').pct);assert.ok(Math.abs(r.rescue.dev.brown)<=2.5+1e-6&&Math.abs(r.rescue.dev.blue)<=2.5+1e-6);
});
test('an impossible blend is refused with its reason',()=>{
 const weak=K.equalise({lots:[{e1:8},{e1:10}],target:{e1:20}});assert.equal(weak.best.ok,false);assert.match(weak.notes.join(),/bu güce çıkılamaz/);
 const brown=K.equalise({lots:[{e1:30,brown:.6},{e1:30,brown:.5}],target:{e1:20,brown:.3}});assert.equal(brown.best.ok,false);assert.match(brown.notes.join(),/hedefe inilemez/);
 const stock=K.equalise({lots:[{e1:10,kg:10},{e1:40,kg:5}],target:{e1:20},kg:100});assert.equal(stock.best.ok,false);assert.match(stock.notes.join(),/stokta yetmiyor/);assert.ok(stock.best.rows.every(x=>x.kg<=10+1e-9));
 for(const q of [{},{lots:[]},{lots:[{e1:0}],target:{e1:5}},{lots:[{e1:5}],target:{}},{lots:[{e1:5,kg:-1}],target:{e1:5}}])assert.throws(()=>K.equalise(q));
});
test('theoretical powder colour: only water leaves the dryer',()=>{
 const p=K.powder({feedE1:4,feedSolids:32,moisture:4,feedKg:100,powderKg:28,powderE1:11.2});near(p.expected,12);near(p.theoreticalKg,100/3);near(p.collected,84);near(p.kept,11.2/12*100);near(p.overall,28*11.2/400*100);assert.equal(p.level,'warn');
 assert.equal(K.powder({feedE1:4,feedSolids:32,moisture:4,powderE1:14}).level,'stop','more colour than went in is a measuring error');assert.equal(K.powder({feedE1:4,feedSolids:30,feedKg:100,powderKg:50}).level,'stop');
 // The feed calculator is the same balance backwards.
 const x=K.feed({target:12,parts:[{name:'K',e1:20,solids:60}],moisture:4,loss:0,feedSolids:32,kg:100});near(x.rows.reduce((a,r)=>a+r.pct,0),100,1e-6);near(K.powder({feedE1:x.feedE1,feedSolids:32,moisture:4}).expected,12,1e-6);
 for(const q of [{},{feedE1:4},{feedE1:4,feedSolids:95},{feedE1:4,feedSolids:30,moisture:50},{feedE1:4,feedSolids:30,powderKg:5}])assert.throws(()=>K.powder(q));
});
test('copper chlorophyllin percentage uses the specification value',()=>near(F.measure({pigment:'chlorophyllin',sample:s(.565)}).active,10));
test('a sentence opens the right laboratory job',()=>{
 for(const [q,job] of [['teorik toz rengi hesapla','dry'],['iki lot arasındaki farkı eşitle','even'],['hunter lab yorumla','look']])assert.deepEqual([F.guess(q).tool,F.guess(q).pre.job],['measure',job],q);
 assert.equal(F.guess('siyah havuç toz rengi için sprey reçete tasarla')?.tool==='measure',false);
});
test('the Claude connector equalises lots and checks a powder',()=>{
 const e=mcp.TOOLS.renk_esitle.run({lotlar:[{ad:'A',E1:24,kahve:.55,mavi:.3},{ad:'B',E1:30,kahve:.32,mavi:.24},{ad:'C',E1:22,kahve:.36,mavi:.52}],hedef_E1:20,hedef_kahve:.4,hedef_mavi:.3});assert.equal(e.hedefTutuyor,true);near(e.karışım.reduce((a,x)=>a+x.kg,0),100,.01);
 near(mcp.TOOLS.toz_rengi.run({besleme_E1:4,besleme_km:32,toz_nemi:4}).teorikTozE1,12);
 const m=mcp.TOOLS.renk_olcum.run({pigment:'anthocyanin',absorbans:.45,tartim_g:.1,hacim_mL:100,seyreltme:10,a420:.16,a580:.18,referans_E1:50,referans_kahve:.36,referans_mavi:.4});assert.equal(m.farkınYeri,'Fark renk gücünde');near(m.dozÇarpanı,1.1111,1e-3);
});
