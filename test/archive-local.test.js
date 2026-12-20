'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const A=require('../public/archive-local');
const rows=p=>[['Hammadde','%'],['Siyah havuç ekstrakt',p],['Su',100-p],['Toplam',100]];
test('private archive has explicit balance and refuses ambiguous, incomplete or unverified tables',()=>{
 assert.deepEqual(A.parse(rows(5)).map(r=>r.pct),[5,95]);
 assert.deepEqual(A.parse([['Ingredient','%'],['Su',0.8],['Pigment',0.2],['Total',1]]).map(r=>r.pct),[80,20]);
 assert.equal(A.parse(rows(5),true),null);
 assert.equal(A.parse([...rows(5),...rows(9)]),null);
 const invalid=rows(5);invalid[2][1]=90;assert.equal(A.parse(invalid),null);
 assert.equal(A.parse([['Ingredient','cost %'],...rows(5).slice(1)]),null);
});
test('only distinct balanced matching pages yield generic public checks',()=>{
 const make=p=>({text:A.norm('Siyah havuç ekstrakt'),rows:rows(p)});
 const pages=[make(5),make(10),make(20)];
 assert.deepEqual(A.signals(pages,'black carrot'),['carrier']);
 assert.deepEqual(A.signals([make(5),make(5),make(5)],'black carrot'),[]);
 assert.deepEqual(A.signals(pages.map(p=>({...p,unverifiedCache:true})),'black carrot'),[]);
 assert.deepEqual(A.signals(pages,'spirulina'),[]);
 assert.equal(A.checkTexts(['carrier']).length,1);
 assert.throws(()=>A.checkTexts(['PRIVATE RECIPE']));
 assert.throws(()=>A.checkTexts(['carrier','carrier']));
});
