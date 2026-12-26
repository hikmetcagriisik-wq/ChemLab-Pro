'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {topics,clean,update,due}=require('../public/radar');
const terms=require('../technical-context').topics;
const a={url:'https://doi.org/10.1234/public',title:'Public record',year:2022};
test('radar uses approved technical terms and canonical public identifiers only',()=>{
 assert.equal(topics.length,8);
 for(const [q] of topics)assert.equal(terms(q).length,2);
 for(const url of ['https://doi.org.evil/10.1234/ad','https://openalex.org/W12?token=x','http://doi.org/10.1234/x','javascript:alert(1)','https://user@openalex.org/W1','file:///tmp'])assert.equal(clean({...a,url}),null);
 assert.equal(clean({...a,url:'https://europepmc.org/articles/PMC123',provider:'Europe PMC',liveStatus:'fetched',abstract:'Test'}).scope,'Metin kesiti');
});
test('newly seen publications count once and a failed refresh never erases the prior cache',()=>{
 const b={...a,url:'https://openalex.org/W22',year:2024};
 const first=update(null,[a,{...a,url:a.url.toUpperCase()+'/',abstract:'Test'},a],100);
 assert.equal(first.first,true);assert.equal(first.rows.length,1);assert.equal(first.rows[0].excerpt,'Test');
 const next=update(first,[b,a,b],200);
 assert.equal(next.first,false);assert.deepEqual(next.newIds,[b.url.toLowerCase()]);
 assert.equal(next.rows[1].firstSeen,100);assert.equal(next.rows[0].firstSeen,200);
 assert.equal(update(next,[],300),null);assert.equal(update(next,[a],300).newIds.length,0);
 assert.equal(due(next,86400199),false);assert.equal(due(next,86400200),true);
});
test('cache growth is limited per topic and unsupported metadata is discarded',()=>{
 const rows=Array.from({length:40},(_,n)=>({...a,url:a.url+n,raw:'PRIVATE'}));
 const entry=update(update(null,rows,100),rows.map(r=>({...r,url:r.url+'v2'})),200);
 assert.equal(entry.rows.length,50);assert.doesNotMatch(JSON.stringify(entry),/PRIVATE/);
});
