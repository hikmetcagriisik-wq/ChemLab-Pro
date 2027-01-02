'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const M=require('../public/mentor.js'),C=require('../public/ingredient-catalog.js'),F=require('../public/factory.js'),K=require('../public/colour-lab.js'),S=require('../public/studio.js'),SAMPLES=require('../public/samples.js');
const near=(a,b,t=1e-6)=>assert.ok(Math.abs(a-b)<=t,a+' ≠ '+b),top=q=>M.design(q).routes[0],row=(r,id)=>r.rows.find(x=>x.id===id)?.pct??0,sum=r=>r.rows.reduce((a,x)=>a+x.pct,0);

// Every product family of the factory, two customer requests each.
const EXPECT={
 'Su bazlı renklendirici':['water','water'],'Berrak, suda çözünen (WS)':['solubil','solubil'],'Yağ bazlı (OS)':['oil','oil'],'Yağda öğütülmüş':['susp','susp'],'Emülsiyon O/W':['ow','ow'],'Emülsiyon W/O':['wo','wo'],
 'Sprey kurutma: besleme ve toz':['spray','spray'],'Kuru karışım':['dry','dry'],'Karamel renk':['water','water'],'Cips ve sos çeşnisi':['dry','dry'],'Et ve tavuk çeşnisi':['dry','dry'],'Çerez kaplama ve özel tat':['dry','dry'],'Parlatıcı':['glaze-water','glaze-oil'],'Meyve tozu ve biber püresi':['spray','water'],'Aroma verici':['water','oil'],'Kolon ekstraksiyonu':['extraction','extraction']};
test('sample requests cover every product family twice',()=>{assert.deepEqual(SAMPLES.map(x=>x[0]),Object.keys(EXPECT));assert.ok(SAMPLES.every(x=>x[1].length===2))});
for(const [name,list] of SAMPLES)test('customer request: '+name,()=>{
 list.forEach((q,i)=>{const d=M.design(q),r=d.routes[0];
  assert.equal(r.kind==='susp'&&EXPECT[name][i]==='oil'?'oil':r.kind,EXPECT[name][i],q+' → '+r.title);assert.ok(d.routes.length>=3,q+' alternatives');
  for(const x of d.routes){if(x.rows.length)near(sum(x),100,1e-6);assert.notEqual(x.evaluation.level,'stop',q+' → '+x.title);assert.ok(x.steps.length>=3,q+' steps');assert.ok(x.dose,q+' dose')}});
});

test('every sample and every exact order reaches the designer on the front desk, never the food recipe',()=>{
 const Z=require('../public/solver.js'),at=q=>Z.understand(q).intent;
 for(const q of SAMPLES.flatMap(x=>x[1]))assert.equal(at(q),'design',q);
 for(const d of ['pancar','zerdeçal','paprika','siyah havuç','spirulina','beta karoten','lutein','bakırlı klorofil','karmin','aspir','annatto biksin'])for(const a of ['mayonez','ketçap','hazır çorba','dondurma','çikolata','gazoz','reçel','kek','sucuk','hardal'])for(const f of ['su bazlı','yağ bazlı','O/W emülsiyon','sprey toz'])assert.equal(at(a+' için '+d+' '+f+' renklendirici'),'design',a+d+f);
 for(const a of ['mayonez','ketçap','hazır çorba','hardal','dondurma','puding'])for(const d of ['%4 paprika WS','%5 beta-karoten OS','%8 kurkumin WS'])assert.equal(at(a+' için '+d),'design',a+d);
 assert.equal(at('Yeni ketçap yapmak istiyorum'),'product');assert.equal(at('mayonez reçetesi 20 kg'),'product');assert.equal(Z.understand('E150d karamel kontrolü').tool,'caramel');assert.equal(Z.understand('Müşterim jelibon için kırmızı istiyor').tool,'customer');assert.equal(at('pancarlı emülsiyon neden ayrışıyor'),'trouble');
});
test('a model gets the whole order and its recipe is counted like the engine’s own',()=>{
 const C=require('../public/ingredient-catalog.js'),ctx=q=>{const d=M.design(q);return [d,S.context(S.packet(d.brief))]},put=(rows,kind,brief)=>S.judge(S.proposal({analysis:'',recipes:[{title:'t',kind,rows}],products:[]}),brief);
 for(const q of SAMPLES.flatMap(x=>x[1])){
  const [d,c]=ctx(q);if(d.brief.family!=='colour')continue;const r=d.routes[0];if(r.kind==='extraction')continue;
  for(const x of d.routes.filter(y=>y.kind!=='extraction').flatMap(y=>y.rows))assert.ok(c.data.maddeler[x.id],q+': '+x.id);
  const j=put(r.rows.map(x=>({id:x.id,pct:x.pct})),r.kind,c.brief);assert.equal(j.rejected.length,0,q);assert.equal(j.routes[0].sheet?.strengthText,r.sheet?.strengthText,q);assert.equal(j.routes[0].dose,r.dose,q);
 }
 const h=ctx('Toz içecek için siyah havuç 6 CWD sprey toz')[1].data.hedef;assert.match(h.istenenRenkGücü,/6 CU/);assert.match(h.istenenBiçim,/sprey/);assert.match(h.istenenBoya.join(),/siyah havuç/i);
 const [,p]=ctx('İçecek için mor renklendirici');assert.match(p.data.maddeler.spirulina_acid,/10 CU.*tedarikçi/);assert.ok(!p.data.hedef.istenenBiçim);
 for(const x of C.items.filter(y=>y.eu==='no'))for(const colour of ['red','blue','yellow','white'])assert.ok(!S.context({family:'colour',colour,named:[x.id]}).data.maddeler[x.id],x.id);
 assert.equal(S.context({family:'colour',colour:'red',named:['SIR',{}, '__proto__'],form:'SIR',asked:true}).data.hedef.istenenBoya,undefined);
});
test('asked strength is met by the first recipe',()=>{
 near(row(top('Berrak limonata için %8 kurkumin WS'),'curcumin')*.95,8,.01);near(row(top('Hardallı sos için %4 paprika WS'),'paprika')*1000,40000,20);
 near(row(top('Margarin için %5 beta-karoten OS'),'beta_carotene')*.3,5,.01);
 const r=top('Toz içecek için siyah havuç 6 CWD sprey toz');near(row(r,'black_carrot_juice')*10/r.feed.theoretical,6,.05);assert.ok(row(r,'md18')>0,'one maltodextrin grade in the plant');
});
test('asked physical form of a flavour leads the answer',()=>{
 assert.equal(top('Kraker için yağda çözünen soğan aroması').kind,'oil');assert.equal(top('Gazoz için toz limon aroması').kind,'spray');assert.equal(top('Cips için sarımsak aroma emülsiyonu').kind,'ow');
 assert.ok(!M.design('Kraker için yağda çözünen soğan aroması').routes[0].bad.some(x=>/topaklar/.test(x)),'oil flavour goes on with the spray oil');
});
test('clean-label seasonings hold no E-number and ask for the flavour document',()=>{
 for(const q of ['mango biberli cips çeşnisi e kodsuz','cheddar peynir sosu tozu e kodsuz','deniz tuzu ve krema çeşnisi e kodsuz','hardal sosu tozu e kodsuz']){const d=M.design(q);
  for(const r of d.routes){assert.deepEqual(r.rows.filter(x=>C.get(x.id).code).map(x=>x.id),[],q+' → '+r.title);assert.equal(r.clean,true,q);if(r.rows.some(x=>x.id==='flavour'))assert.ok(r.bad.some(x=>/belgesinden/.test(x)))}}
});
test('seasoning requests keep their own subject and add the named taste',()=>{
 assert.match(top('Cheddar peynir sosu tozu').title,/Cheddar/);const r=M.design('Limonlu ve kekikli tavuk çeşnisi');assert.match(r.routes[0].title,/Tavuk/);assert.ok(row(r.routes[0],'lemon_powder')>2&&r.answers.some(a=>/Limon/.test(a.ask)));
 const m=top('MSG içermeyen mango ve acı biberli cips çeşnisi');assert.equal(row(m,'msg'),0);assert.match(m.title,/Mango/);
 const s=top('Soya ve gluten içermeyen köfte çeşnisi');assert.equal(row(s,'yeast_extract'),0);assert.ok(!s.rows.some(x=>x.id==='soy_powder'));
});

test('published pure values: bixin, lycopene, lutein; copper chlorophyll is marked',()=>{
 for(const [id,e] of [['bixin',3090],['lycopene',3450],['lutein',2550]])near(F.measure({pigment:id,sample:{a:.5,path:1,massG:1,volMl:100,df:1}}).active,.5/e*100,1e-6);
 assert.ok(F.measure({pigment:'cu_chlorophyll',sample:{a:.5,path:1,massG:1,volMl:100,df:1}}).warnings.some(w=>/doğrula/i.test(w.text)));
});
test('bench sums by hand',()=>{
 near(K.brix({value:5,from:15,to:65}),21.666666,1e-5);near(K.loss({start:40,end:30}),25);const r=K.need4({target:5,power:20,kg:100});near(r.colour,25);near(r.rest,75);
 assert.throws(()=>K.need4({target:30,power:20,kg:1}),/yüksek/);near(K.salt([{pct:10,salt:100},{pct:20,salt:50},{pct:70,salt:0}]),20);assert.throws(()=>K.brix({value:0,from:1,to:1}));
});
test('a model is told the wanted strength and nothing about the stock',()=>{
 const p=S.packet(M.design({text:'Hardallı sos için %4 paprika WS',assay:{paprika:87654}}).brief),c=S.context(p);
 assert.match(c.data.hedef.istenenRenkGücü,/^4 %/);assert.ok(!/87654|assay|plant/.test(JSON.stringify([p,c.data])));
 assert.equal(S.context({...p,power:{value:'x',unit:'%'}}).data.hedef.istenenRenkGücü,undefined);
});
