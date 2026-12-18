
'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {offerMeasurement,offerTrial}=require('../public/projects');
const conditions={pigment:'anthocyanin',ph:3.1};
const spectrum={pigment:conditions.pigment,sampleCode:'S1',methodCode:'V1',wavelength:520,pathLength:1,solvent:'Su',massG:0.1,prepVolume:100,df:2,abs:0.4,blank:0.1,window:{instrument:'D1',low:0.1,high:0.8}};
const a={...conditions,materialId:'L',spectrum};
const b={...conditions,materialId:'P',spectrum:{...spectrum,sampleCode:'S2',abs:0.7,dryBasis:true,solids:80}};
test('Recompute on weighed commercial material even if the displayed E1% is on solids',()=>{
  const m=offerMeasurement(b);
  assert.ok(Math.abs(m.asIs-12)<1e-10);
  for(const [n,u] of [['1000','ppm'],['0.1','pct'],['100','g100']]){
    const result=offerTrial(a,{...m,asIs:99999},n,u);
    assert.equal(result.pct,'0.05');
    assert.equal(result.ppm,'500');
  }
});
test('Incompatible or incomplete evidence cannot generate trial doses',()=>{
  for(const change of [{ph:null},{ph:3.2},{materialId:'L'},{pigment:'paprika'}])
    assert.throws(()=>offerTrial(a,{...b,...change},'1','pct'));
  for(const change of [{sampleCode:'s1'},{sampleCode:''},{window:null},{methodCode:null},{methodCode:'V2'},
    {wavelength:521},{solvent:'Etanol'},{pathLength:2},{abs:1},{solids:null},{window:{...spectrum.window,instrument:'D2'}}])
    assert.throws(()=>offerTrial(a,{...b,spectrum:{...b.spectrum,...change}},1,'pct'));
  assert.throws(()=>offerTrial(a,b,12,'CU'));
  assert.throws(()=>offerTrial(b,a,80,'pct'));
  assert.throws(()=>offerTrial(a,b,null,'pct'));
});

test('Pilot colour uses the selected space and an explicit inclusive tolerance',()=>{
  const {trialColour}=require('../public/projects');
  const data={space:'hunter',standard:[50,-1,-2],sample:[50,2,2],referenceCode:'REF',sampleCode:'TEST',method:'M1',limit:5};
  const hunter=trialColour(data);
  assert.equal(hunter.distance,5);
  assert.equal(hunter.within,true);
  assert.equal(trialColour({...data,limit:4.999999}).within,false);
  const cie=trialColour({...data,space:'cie',standard:[50,2.6772,-79.7751],sample:[50,0,-82.7485],limit:2});
  assert.ok(Math.abs(cie.distance-2.0425)<0.00005);
  assert.equal(cie.within,false);
  for(const change of [{limit:null},{limit:-1},{sample:[null,1,1]},{standard:[101,0,0]},{method:''},{sampleCode:'REF'},{space:'rgb'}])
    assert.throws(()=>trialColour({...data,...change}));
});

const {trialColour,offerRecord,append,trialLinks,replay,encrypt,decrypt}=require('../public/projects');
function createTrial(){
  const at='2026-05-20T08:00:00.000Z';
  const reading=trialColour({space:'hunter',standard:[50,0,0],sample:[50,-3,-4],limit:4,
    referenceCode:'Control',sampleCode:'Pilot',method:'M1'});
  const entry=(data,candidate,dosePct,commercialForm)=>({...offerMeasurement(data),candidate,dosePct,commercialForm});
  const record={schema:'chemlab.offer-trial.v2',exportedAt:at,
    reference:entry(a,'A','0.1','liquid_concentrate'),trial:entry(b,'B','0.05','extract_powder'),
    colour:{...reading,recordedAt:at},previousColours:[],performanceDeclared:false};
  const p=append(null,{type:'brief',title:'Test',data:{brief:'Pilot'}},'a');
  const sample={type:'sample',briefId:'a',owner:'QC',acceptance:'Lab',test:'pilot',due:'2027-01-01'};
  const ref=append(p,{...sample,code:'Control',lot:'L1'},'b');
  const full=append(ref,{...sample,code:'Pilot',lot:'L2'},'c');
  return {record,ref,full,sample};
}
test('Project trial restores raw measurements and links without private offer fields',async()=>{
  const {record,full}=createTrial();
  record.trial.price=77;record.supplier='PRIVATE';
  const action={type:'offerTrial',owner:'QC',record,...trialLinks(full.events,record)};
  const linked=append(full,action,'d');
  assert.deepEqual(replay(linked),linked);
  assert.doesNotMatch(JSON.stringify(linked),/price|PRIVATE|materialId/);
  assert.throws(()=>append(linked,action,'e'),/zaten var/);
  const password='test-project-only';
  assert.deepEqual(await decrypt(await encrypt(linked,password),password),linked);
  const edited=structuredClone(linked);edited.events.at(-1).sampleId='b';
  assert.throws(()=>replay(edited),/bağlantısı/);
});
test('Reject partial, cross-revision or altered pilot records',()=>{
  const {ref,sample,record}=createTrial();
  assert.throws(()=>trialLinks(ref.events,record),/Pilot/);
  const next=append(ref,{type:'brief',data:{brief:'Second'}},'d');
  const wrong=append(next,{...sample,briefId:'d',code:'Pilot',lot:'L3'},'e');
  assert.throws(()=>trialLinks(wrong.events,record),/talep sürümü/);
  for(const mutate of [x=>x.colour.within=true,x=>x.colour.distance=3,x=>x.colour.sample[1]=1,
    x=>x.trial.spectrum.abs=0.45,x=>x.trial.dosePct='1',x=>x.reference.ph=null,x=>x.performanceDeclared=true,
    x=>x.trial.ph=4,x=>x.trial.commercialForm='unknown',x=>x.colour.recordedAt='invalid']){
    const edited=structuredClone(record);mutate(edited);assert.throws(()=>offerRecord(edited));
  }
});

test('Pilot colour failures bind a specific reading and a comparable post-plan result',()=>{
  const {summarize,followUpTrials}=require('../public/projects');
  const {record,full}=createTrial();
  const time=i=>'2026-05-20T0'+i+':00:00.000Z';
  const trial=(p,r,id)=>append(p,{type:'offerTrial',owner:'QC',record:r,...trialLinks(p.events,r)},id,r.exportedAt);
  const p=trial(full,record,'d');
  const issue={type:'issue',trialId:'d',sampleId:'c',kind:'colour',readingAt:time(8),owner:'QC',
    finding:'Test',containment:'Hold',due:'2026-05-28'};
  for(const change of [{sampleId:'b'},{readingAt:time(7)},{kind:'supplier'}])
    assert.throws(()=>append(p,{...issue,...change},'wrong'));
  const linked=append(p,issue,'e',time(8));
  assert.throws(()=>append(linked,issue,'dup'));
  const plan=append(linked,{type:'plan',owner:'QC',issueId:'e',cause:'Test',proof:'Test',corrective:'Test',preventive:'Test',due:'2026-05-30'},'f',time(8));
  const after=(limit,sample)=>({...record,exportedAt:time(9),colour:{
    ...trialColour({...record.colour,limit,sample}),recordedAt:time(9)}});
  const wrong=trial(plan,after(6,[50,-3,-4]),'g');
  assert.deepEqual(followUpTrials(wrong.events,linked.events.at(-1),plan.events.at(-1)),[]);
  const verify={type:'verify',issueId:'e',owner:'QC',effective:true,followUpId:'g',evidence:'Test'};
  assert.throws(()=>append(wrong,verify,'h',time(9)));
  const failed=trial(plan,after(4,[50,-3,-4]),'g');
  assert.throws(()=>append(failed,verify,'h',time(9)),/Sınırı aşan/);
  const passed=trial(plan,after(4,[50,-2,-2]),'g');
  const closed=append(passed,verify,'h',time(9));
  assert.equal(summarize(replay(closed)).exceptions[0].state,'Etkinlik doğrulandı');
  assert.equal(summarize(closed).open.length,0);
});
