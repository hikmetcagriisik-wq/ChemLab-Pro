'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {checkpoint}=require('../expert-journal');
const Trace=require('../public/claim-trace');
const first='Sentetik test kaydı yakın sıcaklıklarda iki ölçüm içeriyor.';
const paper=(id,n=0)=>({id,type:'literature',title:'Sentetik '+n,liveStatus:'retrieved',url:'https://example.org/test/'+n,excerpt:first});
const target={...paper('L27',27),excerpt:'A'.repeat(450)+'. '+first};
const selected=Trace.resolve('L27:2',['L27'],Trace.index([target]),1000);
const reviewed={label:'Teknik uzman',status:'completed',findings:['Ölçüm tekrarı'],tests:['Karşılaştır'],limitations:'Ölçek farklı',sourceIds:['L27'],trace:selected};
test('recovery keeps selected text beyond the excerpt cap ahead of unrelated results',()=>{
 const s=checkpoint({sources:[...Array.from({length:26},(_,n)=>paper('L'+n,n)),target],
  specialists:{reviews:[{...reviewed,token:'PRIVATE',trace:{...selected,secret:'PRIVATE'}}]}});
 const [role]=s.reviews;
 assert.equal(s.sources.length,20);
 assert.equal(s.sources[0].id,'L27');
 assert.equal(Trace.lookup(role.trace,['L27'],s.sources,1000).text,first);
 assert.equal(role.limitation,'Ölçek farklı');
 assert.doesNotMatch(JSON.stringify(s),/PRIVATE/);
});
test('checkpoint excludes mismatches and private source URLs even with a valid selected text',()=>{
 for(const patch of [{url:'https://example.org/p?token=PRIVATE'},{url:'https://user:PRIVATE@example.org/p'},
  {url:'https://example.org/p#PRIVATE'},{liveStatus:'link_only'},{citationStatus:'excluded'}]){
  const x={...target,...patch},review={...reviewed,trace:{...selected,url:x.url}};
  const snap=checkpoint({sources:[x],specialists:{reviews:[review]}});
  assert.equal(snap.sources.length,0);
  assert.equal(snap.reviews[0].trace,undefined);
  assert.doesNotMatch(JSON.stringify(snap),/PRIVATE/);
 }
 for(const sources of [[target,target],[target,{...target,citationStatus:'excluded'}],[{...target,excerpt:first}]]){
  assert.equal(checkpoint({sources,specialists:{reviews:[reviewed]}}).reviews[0].trace,undefined);
 }
});
test('preserve a hold in an unfinished review without transferring operational fields',()=>{
 for(const patch of [{disposition:'hold'},{unresolvedStop:true},{peer:{stop:true}}]){
  const s=checkpoint({sources:[target],specialists:{reviews:[{...reviewed,...patch,ranges:['PRIVATE']}] }},
    [{title:'Örnek',balanced:true,complete:true,rows:[{name:'PRIVATE'}]}]);
  assert.equal(s.reviews[0].stop,true);assert.deepEqual(s.ideas,['Örnek']);
  assert.doesNotMatch(JSON.stringify(s),/PRIVATE/);
 }
});
