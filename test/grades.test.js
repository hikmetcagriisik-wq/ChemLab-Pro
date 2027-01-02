'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),G=require('../public/grades.js'),M=require('../public/mentor.js'),C=require('../public/ingredient-catalog.js'),{TOOLS}=require('../mcp.js');
const sum=rows=>rows.reduce((a,r)=>a+r.pct,0),near=(a,b,e=1e-6,m='')=>assert.ok(Math.abs(a-b)<=e,m+' '+a+' ≠ '+b),pct=(r,id)=>r.rows.find(x=>x.id===id)?.pct||0;

test('her pigment, biçim ve taşıyıcı %100 tutar ve gücü kütle denkliğinden gelir',()=>{
 let n=0;
 for(const [kind,plans] of Object.entries(G.PLAN))for(const id of Object.keys(G.RAW))for(const pure of [false,true]){
  const b={text:'',ph:null,temp:null},p=G.planFor(kind,id,b,pure);if(!p||/^spray/.test(kind))continue;assert.ok(plans);
  for(const system of p.s)for(const target of p.g){const x=G.solve({kind,id,b,pure,system,target});if(!x)continue;n++;
   near(sum(x.rows),100,.011,kind+' '+id+' '+system);assert.ok(x.rows.every(r=>r.pct>0&&C.get(r.id)),kind+' '+id);
   near(x.rows.find(r=>r.id===id).pct*G.RAW[id][1]/100/x.strength,1,.01,kind+' '+id);}
 }
 assert.ok(n>150,'denenen: '+n);
});
test('ham madde gücü değişince miktar değişir, ürün gücü aynı kalır',()=>{
 const d=M.design('İçecek için su bazlı zerdeçal sarısı'),r=d.routes[0],before=r.sheet.strength,own=M.rework(d,0,{assay:80,target:before});
 near(own.sheet.strength,before,.02);assert.ok(pct(own,'curcumin')>pct(r,'curcumin'));near(sum(own.rows),100,.011);assert.match(own.sheet.math,/%80/);
 const weak=M.rework(d,0,{assay:30,target:20});assert.ok(weak.limited,'çıkılamayan güç bildirilir');assert.ok(weak.sheet.strength<20);
 assert.throws(()=>M.rework(d,0,{assay:0}),/sıfırdan büyük/);assert.throws(()=>M.rework(d,0,{target:-1}),/sıfırdan büyük/);
});
test('güç artınca müşteri dozu aynı oranda azalır',()=>{
 for(const q of ['İçecek için su bazlı zerdeçal sarısı','Tereyağı için sarı','yoğurt için pembe']){const g=M.design(q).routes[0].sheet.grades;assert.ok(g.length>1,q);for(const x of g.slice(1))near(Number(x.dose)*x.target/(Number(g[0].dose)*g[0].target),1,.12,q)}
});
test('E-kodsuz istekte hiçbir ölçek ve taşıyıcı E kodu taşımaz',()=>{
 for(const q of ['E-kodsuz yoğurt için pembe','E-kodsuz çikolata için yeşil','E-kodsuz gazoz için kırmızı','E-kodsuz cips için sarı toz']){const r=M.design(q).routes[0];for(const set of [r,...r.sheet.grades||[],...r.sheet.systems||[]])assert.ok(set.rows.every(x=>!C.get(x.id).code),q+' '+set.rows.map(x=>x.id))}
});
test('koruyucusuz sulu reçete ya su bağlar ya pastörizasyon ve soğuk zincir ister',()=>{
 for(const q of ['yoğurt için pembe','gazoz için kırmızı','İçecek için su bazlı mor patates moru','limonata için sarı'])for(const r of M.design(q).routes.filter(r=>['water','solubil','ow'].includes(r.kind))){
  const k=r.sheet.keeping;if(!k)continue;assert.ok(k.aw>0&&k.aw<=1);if(k.aw>.86&&!r.rows.some(x=>['k_sorbate','na_benzoate'].includes(x.id))&&k.level==='warn')assert.ok(/pastöri/i.test(r.steps.map(s=>s.title+s.how).join())||r.evaluation.solutions.some(x=>/[Kk]oruyucu/.test(x.risk)),q+' '+r.title);
 }
});
test('PGPR hazırlık sınırını aşmaz ve müşteriye taşınan miktar yazılır',()=>{
 for(const q of ['çikolata kreması için pancar yağda dağılan pembe','margarin için siyah havuç yağda dağılan kırmızı'])for(const r of M.design(q).routes.filter(r=>r.kind==='wo')){assert.ok(pct(r,'pgpr')<=5,r.title);const c=r.sheet.carry.find(c=>c.id==='pgpr');assert.ok(c.mg>0,r.title);assert.equal(c.over,c.mg>500);if(c.over)assert.match(r.bad[0],/PGPR sınırı aşılır/)}
});
test('çeşnide özüt, umami sistemi, tuz hesabı ve ekonomik seçenek vardır',()=>{
 const d=M.design('barbekü çeşnisi'),by=id=>d.routes.find(r=>r.id===id),full=by('full');
 assert.equal(d.routes[0].id,'full');for(const r of d.routes)near(sum(r.rows),100,.011,r.title);
 assert.ok(pct(full,'msg')>3&&pct(full,'msg')<=10);near(pct(full,'ig')/pct(full,'msg'),.05,.005);assert.ok(pct(full,'paprika')>0&&pct(full,'paprika_sweet')>0);
 assert.ok(full.steps.some(s=>/özüt/i.test(s.title)));assert.ok(!pct(by('natural'),'msg'));assert.match(by('natural').bad.join(),/glutamat içermez/);
 const grams=r=>Number(r.dose.match(/%([\d,]+)/)[1].replace(',','.'));assert.ok(grams(by('value'))>grams(full));
 assert.match(Object.fromEntries(full.spec)['Toplam tuz'],/%2/);
 const g=M.design('glutensiz köfte çeşnisi');for(const r of g.routes)assert.ok(!r.rows.some(x=>/gluten|buğday/i.test(C.allergens[x.id]||'')),r.title);
 assert.equal(M.design('MSG’siz tavuk çeşnisi').routes[0].id,'natural');
});
test('parlatıcıda ürüne uymayan kat listelenmez, renk gam katına girer',()=>{
 const j=M.design('jelibon için parlatıcı');assert.equal(j.routes[0].id,'light');assert.ok(j.routes.every(r=>r.kind==='glaze-oil'));assert.ok(j.routes[0].spec.length>3);
 const t=M.design('draje kaplaması için mavi parlatıcı').routes[0];assert.equal(t.id,'tint');assert.ok(pct(t,'spirulina_acid')>0&&!pct(t,'carnauba'));near(sum(t.rows),100);
 for(const q of ['draje parlatıcı','çikolata draje için parlatıcı','kuruyemiş parlatıcı'])assert.ok(M.design(q).routes.length>2,q);
});
test('ekstraksiyon, çıkan konsantreden satılacak ürünü de kurar',()=>{
 for(const p of ['siyah havuç','mor patates','pancar','spirulina','zerdeçal','paprika','kadife çiçeği','annatto','ıspanak','domates']){const r=M.design('100 kg '+p+' ekstraksiyonu').routes[0],o=r.own;assert.ok(o,p);near(sum(o.rows),100,.011,p);assert.ok(o.makes>0&&o.strength&&o.note,p);
  // No colour is created: the product holds what the concentrate held.
  const dye=o.rows.find(x=>/Hattınızdan/.test(x.name));near(o.makes*dye.pct/100/r.line.concentrate,1,.02,p)}
});
test('Claude aracı renk gücünü, dereceleri ve kendi ham madde gücünü işler',()=>{
 const a=TOOLS.tasarla.run({talep:'yoğurt için pembe'}).seçenekler[0],b=TOOLS.tasarla.run({talep:'yoğurt için pembe',hammadde_gucu:.5}).seçenekler[0];
 assert.match(a.renkGücü.güç,/betanin/);assert.ok(a.renkGücü.dereceler.length>1);assert.match(b.renkGücü.hamMadde,/sizin lotunuz/);assert.ok(b.reçete[0].yüzde<a.reçete[0].yüzde);
});
test('a seasoning names only the spices it holds and no reason is said twice',()=>{
 const D=require('../public/mentor.js');
 assert.doesNotMatch(D.design('Peynir çeşnisi').routes[0].good.join(' '),/karabiber/i);assert.match(D.design('Barbekü çeşnisi').routes[0].good.join(' '),/karabiber/);
 for(const q of ['Berrak içecek için zerdeçal sarı','Peynir çeşnisi','Çilek aroması'])for(const r of D.design(q).routes)assert.equal(new Set(r.good).size,r.good.length,r.title);
});
