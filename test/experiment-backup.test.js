'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../public/projects'),D=require('../public/drying'),R=require('../public/rd-engine');
const T=require('../public/pilot-review'),M=require('../public/measurement-review'),B=require('../public/experiment-backup');
const blank=()=>({version:1,records:[]});
const pw='test fixtures only';
async function example(){
 const d=R.localReport(R.intent('Spirulina sprey kurutma 250 kg'));
 d.projectId='TEST';d.revisionId='REV1';
 const f=d.report.formulations[0],source=D.spraySource(d,f,250);
 const measured={feedKg:250,feedKM:15,powder:30,powderMoisture:5,feedStrength:10,powderStrength:60};
 const process={machine:'Test',atomizer:'Disk',inlet:140,outlet:75,rate:125,minutes:120,aw:0.4,awTemp:20};
 const a={runCode:'P1',lot:'L1',date:'2026-05-05',owner:'OP',method:'Test 1',code:'N1',acceptance:'Test ölçütü',confirmed:true,
   studio:{source,measured,process}};
 const p=P.appendSpray(null,a),run=p.events[2];
 const pin=await M.sourcePin(p,run),review=M.forSpray(a.studio);
 const trace=M.proposal({kind:'spray',id:run.id,pin,review},
  {id:'wet_powder',hypothesis:'H1',alternative:'H2',experiment:'X',stop:'Stop'});
 const row={v:1,id:'a',at:new Date().toISOString(),scope:T.identity(d,f),project:d.projectId,revision:d.revisionId,mode:'local',
  kg:250,candidate:f.title,lot:'L1',sample:'S1',owner:'A',method:'M',metric:'ph',unit:'pH',test:'OpenAI önerisi · '+M.summary(review).topics[0].observation+' · X',
  low:3,high:4,value:4.4,uncertainty:.1,state:'outside',investigation:{...trace,verdict:'undecided',reason:'Synthetic'}};
 const book={...blank(),trials:[row],profile:{capacity:250,litres:null,resolution:0.5},equipment:'TEST'};
 return {p,book,row,a};
}
test('linked file includes only relevant projects, survives authenticated recovery and preserves settings',async()=>{
 const {book,p}=await example(),other=await example();
 const file=await B.pack(book,[p,other.p]);
 assert.deepEqual(file.projects,[p]);
 const bytes=await P.encryptLinked(file,pw);
 assert.equal(Buffer.from(bytes).includes(Buffer.from('Synthetic')),false);
 await assert.rejects(P.decryptBook(bytes,pw));await assert.rejects(P.decryptLinked(bytes,pw+'wrong'));
 const result=await B.prepare(await P.decryptLinked(bytes,pw),blank(),[]);
 assert.deepEqual(result.book,book);assert.equal(result.changes.length,1);assert.equal(result.ledger,true);
 assert.equal(result.added,1);assert.equal(result.legacy,0);
 assert.equal((await B.prepare(file,{...book,equipment:'mine'},[p])).book.equipment,'mine');
 const twice=await B.prepare(file,book,[p]);assert.equal(twice.changes.length,0);assert.equal(twice.ledger,false);
 bytes[bytes.length-1]^=1;await assert.rejects(P.decryptLinked(bytes,pw));
});
test('an appended reading keeps the pin valid and a shorter backup never rolls a project back',async()=>{
 const {p,book,a}=await example(),next=P.appendSpray(p,{...a,sampleId:p.events[1].id,runCode:'P2'});
 const file=await B.pack(book,[p]);
 const r=await B.prepare(file,book,[next]);assert.equal(r.changes.length,0);
 assert.deepEqual((await B.prepare(await B.pack(book,[next]),book,[p])).changes,[{before:p,after:next}]);
 const clash=P.appendSpray(p,{...a,sampleId:p.events[1].id,runCode:'P3'});
 await assert.rejects(B.prepare(await B.pack(book,[next]),book,[clash]),/çakışıyor/);
});
test('changing a valid machine, sample or measurement with unchanged issue code breaks the pin',async()=>{
 const {p,book}=await example();
 for(const mutate of [x=>x.events[2].studio.process.inlet=145,x=>x.events[1].lot='L2',x=>x.events[2].method='New']){
  const q=structuredClone(p);mutate(q);P.replay(q);
  const r=await B.resolve(book.trials,[q]);assert.equal(r.links.get('a').state,'conflict');
  await assert.rejects(B.pack(book,[q]));
 }
 assert.equal((await B.resolve(book.trials,[])).links.get('a').state,'missing');
 await assert.rejects(B.pack(book,[p,p]));
 await assert.rejects(B.prepare({v:1,book,projects:[p,(await example()).p]},blank(),[]));
 await assert.rejects(B.pack({...book,extra:{}},[p]));
});
test('legacy stays distinguishable and reopening a v1 observation cannot prove an unrecorded hash',async()=>{
 const {p,book,row}=await example(),trace=row.investigation;
 delete trace.pin;assert.throws(()=>T.records(book));
 trace.v=1;assert.equal((await B.resolve(book.trials,[p])).links.get('a').state,'legacy');
 const file=await B.pack(book,[p]);assert.equal((await B.prepare(file,blank(),[])).legacy,1);
 for(const patch of [{revision:'R2'},{candidate:'Other'},{scope:'[]'},{project:'Other'}])
  await assert.rejects(B.pack({...book,trials:[{...row,...patch}]},[p]));
});
test('a second trial links to the root sample, while the provider receives only the issue code',async()=>{
 const {p,row}=await example();
 const review=M.forTrial({},{kind:'spray_feed'},row);
 assert.doesNotMatch(JSON.stringify(M.request(review)),/pin|L1|sample|Synthetic/);
 const trial={...row,id:'b',sample:'S2',at:new Date(Date.parse(row.at)+1000).toISOString(),
  investigation:{...M.proposal({kind:'trial',id:'a',review},{id:'ph_high',hypothesis:'H1',alternative:'H2',experiment:'X',stop:'Stop'}),
   verdict:'undecided',reason:'Example'},test:'OpenAI önerisi · '+M.summary(review).topics[0].observation+' · X'};
 const found=await B.resolve(T.records({...blank(),trials:[row,trial]}).rows,[p]);
 assert.equal(found.links.get('b').sample.id,p.events[1].id);
 assert.equal(found.count,1);
});
