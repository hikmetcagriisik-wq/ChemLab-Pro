'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../public/projects'),D=require('../public/drying'),R=require('../public/rd-engine');
function example(){
 const d=R.localReport(R.intent('Spirulina sprey kurutma 250 kg'));
 d.projectId='TEST';d.revisionId='REV1';
 const source=D.spraySource(d,d.report.formulations[0],250);
 const measured={feedKg:250,feedKM:15,powder:30,powderMoisture:5,feedStrength:10,powderStrength:60};
 const process={machine:'Test',atomizer:'Disk',inlet:140,outlet:75,rate:125,minutes:120,aw:0.4,awTemp:20};
 return {runCode:'P1',lot:'L1',date:'2026-05-05',owner:'OP',method:'Test 1',code:'N1',acceptance:'Test ölçütü',confirmed:true,
   studio:{source,measured,process}};
}
test('studio pilot capture, observed balance, power of repeat and encrypted project replay',async()=>{
 const a=example(),p=P.appendSpray(null,a);
 assert.deepEqual(p.events.map(e=>e.type),['brief','sample','drying']);
 assert.equal(p.events[2].sampleId,p.events[1].id);
 assert.equal(p.events[1].lot,'L1');
 const {result,delivered}=D.sprayRecord(p.events[2].studio);
 assert.equal(result.dryRecovery,76);assert.equal(result.colourRecovery,72);
 assert.equal(delivered,250);assert.match(D.sprayReport(a.studio).join(' '),/hedefin üzerinde/);
 const b=P.appendSpray(p,{...a,runCode:'P2',sampleId:p.events[1].id});
 const c=P.appendSpray(b,{...a,code:'N2',lot:'L2'});
 assert.equal(p.version,3);assert.equal(b.version,4);assert.equal(c.version,6);
 assert.equal(P.linkedSprays(c,a.studio.source).length,3);
 const pass='synthetic verification only';
 const file=await P.encrypt(c,pass);
 assert.deepEqual(await P.decrypt(file,pass),c);
 file[file.length-1]^=1;await assert.rejects(P.decrypt(file,pass));
});
test('conflicts never change the project, conditions are independent of calculated targets',()=>{
 const a=example(),p=P.appendSpray(null,a),before=JSON.stringify(p);
 const append=x=>P.appendSpray(p,{...a,sampleId:p.events[1].id,runCode:'P2',...x});
 for(const x of [{sampleId:'other'},{runCode:'p1'},{confirmed:false},{method:''},{owner:''},{date:'2026-02-30'}])
   assert.throws(()=>append(x));
 for(const source of [{batch:125},{revision:'REV2'},{project:'C'},{position:2},{title:'Other'},{moisture:6}]){
   const b=example();Object.assign(b.studio.source,source);
   assert.equal(P.linkedSprays(p,b.studio.source).length,0);assert.throws(()=>append(b));
 }
 for(const proc of [{rate:-1},{inlet:null},{rate:null},{minutes:0},{aw:1.1},{awTemp:null},{machine:''},{atomizer:''},{computed:true}]){
   const b=example();Object.assign(b.studio.process,proc);assert.throws(()=>D.sprayRecord(b.studio));
 }
 a.studio.process.minutes=90;
 assert.equal(D.sprayRecord(a.studio).delivered,187.5);
 assert.match(D.sprayReport(a.studio).join(' '),/tartımla farklı/);
 assert.equal(JSON.stringify(p),before);
});
test('replay checks raw observations, row balance, project identity and old trials',()=>{
 const p=P.appendSpray(null,example());
 for(const change of [e=>e.studio.measured.powder=25,e=>e.studio.source.rows[0][2]=29,
    e=>e.studio.source.project='other',e=>e.studio.measured.feedKg=null,
    e=>e.studio.source.rows[1][4]=101,e=>e.studio.measured.fake=1,e=>e.studio.measured.feedStrength=null,
    e=>e.reading.powderMoisture=4,e=>e.studio.process.aw=-0.2]){
   const q=structuredClone(p);change(q.events.at(-1));assert.throws(()=>P.replay(q));
 }
 delete p.events.at(-1).studio;assert.deepEqual(P.replay(p),p);
});
test('all local recipes have a reproducible scale without requiring observed colours',()=>{
 for(const c of R.catalogue){
  const d=R.localReport(R.intent(c.name+' sprey kurutma toz renklendirici'));d.projectId='ABC';
  for(const f of d.report.formulations){
    const source=D.spraySource(d,f,50000);
    assert.equal(D.sprayPlan(source).theoreticalPowder,R.sprayRecipe(f,50000).theoreticalPowder);
  }
 }
 const a=example();Object.assign(a.studio.measured,{powder:0,powderMoisture:null,feedStrength:null,powderStrength:null});
 Object.assign(a.studio.process,{rate:null,minutes:null,aw:null,awTemp:null,inlet:null,outlet:null});
 assert.equal(D.sprayRecord(a.studio).result.dryRecovery,0);
 assert.equal(D.sprayRecord(a.studio).result.retained,null);
 assert.equal(P.appendSpray(null,a).version,3);
});
test('two profiles merge independent readings by ID but refuse conflicting runs and altered evidence',()=>{
 const sync=require('../public/project-sync'),a=example(),base=P.appendSpray(null,a);
 const sampleId=base.events[1].id;
 const extra=(runCode,powder)=>{
  const action=example();action.studio.measured.powder=powder;
  return P.appendSpray(base,{...action,runCode,sampleId});
 };
 const left=extra('P2',29),right=extra('P3',31);
 const {pull,push}=sync.reconcile(left,right);
 for(const result of [pull,push]){
  assert.equal(result.version,5);
  assert.deepEqual(result.events.slice(2).map(e=>e.reading.powder).sort(),[29,30,31]);
  assert.deepEqual(P.replay(result),result);
 }
 assert.equal(sync.reconcile(pull,push).added,0);
 assert.throws(()=>sync.reconcile(left,extra('p2',31)),/kullanıldı/);
 const altered=structuredClone(left);
 altered.events.at(-1).studio.process.rate=110;
 assert.throws(()=>sync.reconcile(left,altered),/farklı içerik/);
 assert.match(D.sprayReport(altered.events.at(-1).studio).join(' '),/Tartımdan fark -30 kg/);
});
