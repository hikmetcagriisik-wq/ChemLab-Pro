'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const {prepare,normalize}=require('../expert'),P=require('../expert-product');
test('default is our colorant manufacturing, not customer food',()=>{
 for(const q of ['Mor gazlı içecek','Mayonez için sarı','Siyah havuç ekstraktı kullan','Kırmızı sos için renk'])a.equal(prepare({question:q}).manufacturingTarget,'colorant');
 a.equal(prepare({question:'Black carrot ekstraksiyonu'}).manufacturingTarget,'extraction');
 a.equal(prepare({question:'Mor renk',manufacturingTarget:'glaze'}).manufacturingTarget,'glaze');
 a.equal(prepare({question:'Mor sos için renk',manufacturingTarget:'sauce'}).manufacturingTarget,'sauce');
});
test('identity candidates are catalog-based and distinguish coloring foods',()=>{
 a.equal(P.identity('Black carrot anthocyanin').code,'E163');
 a.equal(P.identity('Spirulina').status,'check');
 a.equal(P.identity('Karamel E150C').code,'E150c');
 a.equal(P.identity('Sitrik asit').code,'E330');
 a.equal(P.identity('RO su').status,'ingredient');
 a.equal(P.identity('Gizli kimlik').status,'unknown');
});
test('100 kg, distinct recipes, per-option manufacturing and teaching, customer recipe excluded',()=>{
 const b=prepare({question:'Mor gazlı içecek',known:{batchKg:250}});
 const row=(name,pct)=>({name,pct,role:'işlev',why:'gerekçe',effect:'etki',substitutes:[{name:'alternatif',condition:'uygunluk testi'}]});
 const step=(step)=>({step,equipment:'tank',settings:'pilot',reason:'neden',check:'ölç'});
 const qc=[{test:'pH',method:'cihaz',target:'pilot'}];
 const recipe=(name,pigment,pct)=>({kind:'colorant_preparation',title:name,rows:[row(pigment,pct),row('Su',100-pct)],manufacturingSteps:[step(name)],quality:qc,applicationDose:{material:name,application:'soda',lowPct:0.01,startPct:0.02,highPct:0.03}});
 const x=recipe('A','Black carrot',10),y=recipe('B','Anthocyanin',20);
 const r=normalize({summary:'pilot',recommendation:'öneri',parameters:[{name:'pH',value:'test'}],process:[step('A')],quality:qc,verification:['ölç'],formulations:[x,y,{...x,title:'duplicate'},{...y,kind:'finished_food',title:'soda'}]},b);
 a.equal(b.basisKg,100);a.equal(b.known.batchKg,250);
 a.equal(r.formulations.length,2);a.ok(r.formulations.every(x=>x.balanced&&x.complete));
 a.equal(r.formulations[0].rows[0].grams,10000);a.equal(r.formulations[1].rows[0].grams,20000);
 a.equal(r.formulations[1].manufacturingSteps[0].step,'B');a.equal(r.formulations[1].applicationDose.material,'B');
 a.equal(r.formulations[0].rows[0].identity.code,'E163');
});
