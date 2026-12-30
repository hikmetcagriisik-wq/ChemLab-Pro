'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {inventory,createInventory}=require('../public/archive-local');
const {audit}=require('../public/archive-health');
const {example}=require('../scripts/archive-example.cjs');
const page=(rows,base=100)=>({rows:[['Ad','%'],...rows,['Toplam',base]]});
const p=page([['Su',80],['Siyah havuç',20]]);
test('order, exact ratios, grades and repeated additions have independent meanings',()=>{
 const input=[p,page([['Siyah havuç',.2],['Su',.8]],1),
  page([['Su',80.000001],['Siyah havuç',19.999999]]),
  page([['Su',80],['Siyah havuç ekstrakt tozu',20]]),
  page([['Su',80],['Black carrot',20]]),
  page([['Su',70],['Su',10],['Siyah havuç',20]]),{...p,unverifiedCache:true},
  {...p,truncated:true},page([['PRIVATE',90],['Su',10]])];
 const before=JSON.stringify(input),v=inventory(input);
 assert.deepEqual(v.counts,{checked:9,balanced:7,profiles:6,unclassified:1,repeated:1,excluded:2,
  compositions:5,duplicatePages:1,duplicateGroups:1,reorderedGroups:1,variantGroups:1});
 assert.deepEqual(v.same,[{indices:[0,1],differentOrder:true}]);assert.deepEqual(v.variants,[[0,2]]);
 assert.deepEqual(v.unclassified,[8]);assert.deepEqual(v.repeated,[5]);assert.deepEqual(v.excluded,[6,7]);
 assert.equal(JSON.stringify(input),before);
 assert.doesNotMatch(JSON.stringify(v),/PRIVATE|havuç|80\.000001/);
});
test('computed inputs, VAT, multiple tables and incorrect totals do not become inventory matches',()=>{
 const counter=createInventory();
 assert.equal(counter.add(p,new Set(['1:1'])),'formula');
 assert.equal(counter.add(p,new Set(['3:1'])),'profile');
 assert.equal(counter.add({rows:[...p.rows,...p.rows]}),'ambiguous');
 counter.add(page([['A',30],['B',60]]));
 counter.add({rows:[['Ad','VAT %'],...p.rows.slice(1)]});
 assert.equal(counter.result().counts.excluded,4);
 const snapshot=counter.result();
 counter.add(p);assert.equal(snapshot.same.length,0);
 assert.equal(counter.result().counts.duplicatePages,1);
});
test('matching the target never confirms the company register, invalid cross-counts are rejected',()=>{
 const r=example(),v={checked:5,balanced:4,profiles:2,unclassified:2,repeated:1,excluded:1,compositions:2,
  duplicatePages:1,duplicateGroups:1,reorderedGroups:1,variantGroups:1,onlyTechnical:1,onlyLocal:0,ambiguous:1,formula:0};
 r.coverage.inventory=v;r.target=2;
 assert.match(audit(r).summary,/eksik reçete sayısı bilinmiyor/);
 for(const bad of [{PRIVATE:'x'},{duplicatePages:0},{reorderedGroups:2},{checked:4},{onlyLocal:1},{formula:1},{unclassified:3},
  {excluded:2},{variantGroups:2},{repeated:-1},{compositions:1.5},{duplicateGroups:0}]){
  r.coverage.inventory={...v,...bad};assert.throws(()=>audit(r));
 }
 delete r.coverage.inventory;assert.doesNotThrow(()=>audit(r));
});
test('split additions, translated duplicates and uncertain caches cannot trigger extra evidence',()=>{
 const {signals}=require('../public/archive-local');
 const {evidenceSheet}=require('../archive-profile');
 const second=page([['Su',70],['Siyah havuç',30]]);
 const third=page([['Su',60],['Siyah havuç',40]]);
 const pages=[p,second,third].map(x=>({...x,text:'siyah havuc'}));
 assert.deepEqual(signals(pages,'black carrot'),['carrier']);
 for(const extra of ['Water','Su','su']){
  const split=page([['Su',50],['Siyah havuç',40],[extra,10]]);
  assert.deepEqual(signals([...pages.slice(0,2),{...split,text:'siyah havuc'}],'black carrot'),[]);
  assert.equal(evidenceSheet(split),null);
 }
 for(const diff of [{unverified_cache:true},{cachedFormula:true},{formulaCells:[[1,1]]}]){
  assert.equal(evidenceSheet({...p,...diff}),null);
 }
 assert.ok(evidenceSheet({...p,cachedFormula:true,formulaCells:[[3,1]]}));
});
test('large repeated archives preserve every page without claiming independent evidence',()=>{
 const v=inventory(Array(413).fill(p));
 assert.equal(v.counts.compositions,1);assert.equal(v.counts.duplicatePages,412);
 assert.equal(v.same[0].indices.length,413);assert.equal(v.same[0].differentOrder,false);
});
