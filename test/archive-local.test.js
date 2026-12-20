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
test('local context ranking prefers explicit comparable conditions; missing fields remain unknown',()=>{
 const b={matrix:'Berrak içecek',color:'mor',form:'Ekstrakt',phase:'water',ph:3.2,temp:85};
 const make=(s)=>({text:A.norm(s),rows:rows(5)});
 const correct=make('Berrak içecek mor ekstrakt sulu faz pH:3,2 85 °C');
 const mismatch=make('Berrak içecek mor ekstrakt sulu faz pH:6,0 120 °C');
 const missing=make('Berrak içecek mor ekstrakt sulu faz');
 const ranked=A.rankContext([mismatch,missing,correct],'mor içecek',b);
 assert.equal(ranked[0].p,correct);assert.ok(ranked[0].facets.includes('pH'));assert.ok(ranked[0].facets.includes('Sıcaklık'));assert.equal(ranked[1].p,missing);assert.deepEqual(ranked[1].differences,[]);assert.equal(ranked[2].p,mismatch);assert.deepEqual(ranked[2].differences,['pH farklı','Sıcaklık farklı']);
});
