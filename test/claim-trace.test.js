'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const trace=require('../public/claim-trace');
const {validateReviews}=require('../expert-specialists');
const {routes,compare}=require('../expert-decisions');
const {validateReferences}=require('../expert-evidence');
const {buildResearchDigest}=require('../public/expert-panel');
const excerpt='Sentetik deney 3.4 pH ve 85 °C ile yürütüldü. İkinci ölçüm −2.3 birim farklıydı.';
const s={id:'L1',type:'literature',liveStatus:'retrieved',url:'https://example.org/public',title:'Deneme',excerpt};
const x={role:'science',findings:['Birinci görüş','İkinci görüş'],tests:['Kontrol'],limitations:'Pilot koşulları',disposition:'test',sourceIds:['L1'],passage:'L1:2'};
const review=(patch={},sources=[s])=>validateReviews(JSON.stringify({reviews:[{...x,...patch}]}),['science'],sources)[0];
const idea={id:'P1',decision:'test',why:'Kıyasla',risk:'Ton',trial:'Tekrar ölç',sourceIds:['L1'],passage:'L1:2'};
const route=(patch={},sources=[s])=>routes([{...idea,...patch}],[{id:'P1',title:'İçecek'}],{sources});
const notes=(patch={},sources=[s])=>validateReferences({sourceNotes:[{id:'L1',note:'Yorum',passage:'L1:2',...patch}]},{sources});
test('server maps the same exact excerpt to a role, an idea and a production source note',()=>{
 const shown=trace.annotate([s],1000);
 assert.equal(shown[0].excerpt,'[L1:1] Sentetik deney 3.4 pH ve 85 °C ile yürütüldü. [L1:2] İkinci ölçüm −2.3 birim farklıydı.');
 assert.equal(s.excerpt,excerpt);
 const r=review();
 assert.equal(r.unverified,false);
 for(const record of [r,route()[0],notes()[0]]){
  assert.equal(record.trace.text,'İkinci ölçüm −2.3 birim farklıydı.');
  assert.equal(trace.lookup(record.trace,['L1'],[s],800).source.url,s.url);
 }
 const digest=buildResearchDigest({report:{sourceNotes:notes()},evidence:{sources:[s],specialists:{reviews:[r]}}});
 assert.equal(digest.findings.length,1);
 assert.equal(digest.findings[0].trace.key,'L1:2');
 assert.equal(digest.notes[0].trace.key,'L1:2');
});
test('ambiguous, excluded, summary-only and non-retrieved references never supply a passage',()=>{
 for(const sources of [[s,s],[s,{...s,citationStatus:'excluded'}],[{...s,citationStatus:'excluded'}],
   ...['reference','link_only','search_summary',''].map(liveStatus=>[{...s,liveStatus}]),
   [{...s,excerpt:' '}],[{...s,url:'javascript:alert()'}]]){
  const r=review({},sources);
  assert.equal(r.trace,undefined);assert.ok(r.unverified);
  assert.equal(route({},sources).length,0);assert.equal(notes({},sources).length,0);
 }
});
test('invalid pointers and cross-source associations do not suppress a safety hold',()=>{
 for(const passage of ['L1:3','L1:0','L1:01','L1:2 ','L1:2\n','L1:-1',2,['L1:1'],{id:'L1'},'L2:1']){
  const sources=[s,{...s,id:'L2'}];
  const r=review({passage,disposition:'hold'},sources);
  assert.equal(r.passageRejected,true);
  const c=compare([r],{});assert.equal(c.state,'hold');assert.ok(c.gaps.length);
  assert.equal(route({passage},sources).length,0);
  assert.equal(notes({passage},sources).length,0);
 }
});
test('selected text is bounded by the excerpt sent and old reports keep working without inventing a match',()=>{
 const long=[{...s,excerpt:'Test '.repeat(170)+'. '+excerpt}];
 assert.equal(route({passage:'L1:1'},long).length,0);
 assert.equal(review({passage:'L1:1'},long).trace.text.split(' ')[0],'Sentetik');
 assert.equal(review({passage:null}).trace,undefined);
 assert.equal(route({passage:undefined})[0].trace,undefined);
 assert.deepEqual(notes({passage:null}),[{id:'L1',note:'Yorum'}]);
});
test('a changed reference, failed citation audit or unrelated source cannot revive a stored trace',()=>{
 const entry=review().trace;
 for(const patch of [{url:'https://example.org/new'},{excerpt:'different'},{citationStatus:'excluded'},{id:'Z7'}])
  assert.equal(trace.lookup(entry,['L1'],[{...s,...patch}],1000),null);
 assert.equal(trace.lookup({...entry,text:'new'},['L1'],[s],1000),null);
 assert.equal(trace.lookup(entry,['L2'],[s],1000),null);
});
test('a caller without numbered model context cannot invent a matching production note',()=>{
 const report={sourceNotes:[{id:'L1',note:'Varsayım',passage:'L1:1'}]};
 assert.deepEqual(validateReferences(report,{sources:[s]},0),[]);
 assert.equal(validateReferences(report,{sources:[s]},1200)[0].trace.key,'L1:1');
 const long={...s,excerpt:'Sentetik gözlem '.repeat(28)};
 assert.equal(trace.resolve('L1:1',['L1'],trace.index([long]),420),null);
});
