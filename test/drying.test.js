
'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {trial,lines,feedBalance}=require('../public/drying');
const {append,replay,encrypt,decrypt}=require('../public/projects');
const {reconcile}=require('../public/project-sync');
const streams={kind:'gum',extractKg:60,extractPct:50,otherKg:0,addedWater:20,carrierKg:20,carrierPct:50,targetPct:40};
const inputs={streams,moisture:5,powder:40,powderMoisture:10,powderStrength:18,feedStrength:10};
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-9, x+' ≠ '+y);
test('wet carrier contributes both water and solids while its target never changes the feed',()=>{
  const t=trial(inputs);
  assert.deepEqual(t.feed,{water:60,dry:40,extract:30,carrier:10,targetKg:40});
  const x=t.result;
  near(x.theoretical,40/0.95);near(x.evaporated,100-x.theoretical);
  assert.equal(x.estimate,null);assert.equal(x.potency,null);
  near(x.recoveredDry,36);near(x.powderWater,4);
  near(x.uncollectedDry,4);near(x.unaccountedWater,56);
  near(x.dryRecovery,90);near(x.retained,80);near(x.colourRecovery,72);
  assert.match(t.warnings.join(' '),/nem/);
  assert.deepEqual(trial({...inputs,streams:{...streams,targetPct:null}}).result,x);
  const other=feedBalance({...streams,otherKg:20,otherPct:25});
  near(other.dry,45);near(other.water,75);near(other.targetKg,35*2/3/0.5);
});
test('carrier-free high solids input keeps unknown performance blank and no automatic additions',()=>{
  const raw={streams:{kind:'none',extractKg:100,extractPct:72,addedWater:0,otherKg:0,carrierKg:0},moisture:4};
  const t=trial(raw);
  near(t.result.theoretical,75);near(t.result.evaporated,25);near(t.feed.carrier,0);
  assert.equal(t.feed.targetKg,null);
  for(const k of ['dryRecovery','retained','colourRecovery','estimate','potency','recoveredDry','unaccountedWater'])
    assert.equal(t.result[k],null);
  assert.doesNotMatch(JSON.stringify(lines(t)),/Maltodekstrin|NaN|Infinity/);
  const zero=trial({...raw,powder:0,powderMoisture:4,feedStrength:10,powderStrength:30});
  assert.equal(zero.result.dryRecovery,0);
  assert.equal(zero.result.retained,null);assert.equal(zero.result.colourRecovery,null);
  assert.match(zero.warnings[0],/sıfır/);
});
test('stream inputs reject incomplete, double counted and physically impossible records',()=>{
  for(const patch of [{kind:''},{kind:'none'},{carrierKg:-1},{carrierPct:0},{extractPct:105},{addedWater:null},
    {targetPct:100},{otherKg:1},{otherPct:20},{otherKg:-1},{otherKg:1,otherPct:NaN},{targetPct:-1}])
    assert.throws(()=>trial({...inputs,streams:{...streams,...patch}}));
  for(const extra of [{dry:42},{carrier:3},{powderMoisture:100},{powder:70},{powder:NaN},{water:20}])
    assert.throws(()=>trial({...inputs,...extra}));
  const direct={water:1,dry:0.001,moisture:0};
  assert.throws(()=>trial({...direct,extract:0.001,carrier:0.00001}));
  assert.throws(()=>trial({...direct,powder:0.0010000001,powderMoisture:0}));
  assert.throws(()=>trial({...direct,water:Number.MAX_VALUE,dry:Number.MAX_VALUE}));
  assert.throws(()=>trial({...direct,dry:0.00000000001,water:0,moisture:40}));
  assert.equal(trial({...direct,carrier:0,extract:0.001}).parts.specified,true);
  assert.equal(trial(direct).parts.specified,false);
});
test('feed, collected powder and uncollected material close across dry fractions',()=>{
  for(const extractPct of [12,47.5,80])for(const carrierPct of [35,75,99])for(const targetPct of [0,20,50]){
    const raw={...streams,kind:'maltodextrin',extractPct,carrierPct,targetPct};
    const f=feedBalance(raw);
    const powder=f.dry*0.8/0.94;
    const t=trial({streams:raw,moisture:6,powder,powderMoisture:6});
    near(t.result.feed,100);
    near(t.result.unaccountedWater+t.result.uncollectedDry+powder,100);
    near(t.result.dryRecovery,80);
    const adjusted=feedBalance({...raw,carrierKg:f.targetKg});
    near(adjusted.carrier/adjusted.dry*100,targetPct);
  }
});
test('sample-linked dryer run replays raw measurements and propagates through encrypted backup and sync',async()=>{
  const p=append(null,{type:'brief',title:'Pilot',data:{brief:'Trial'}},'a');
  const base=append(p,{type:'sample',code:'N',lot:'L',test:'pilot',owner:'QC',acceptance:'Test',briefId:'a',due:'2027-01-10'},'b');
  const data={type:'drying',sampleId:'b',confirmed:true,owner:'QC',runCode:'SD-1',method:'Test',date:'2027-01-10',
    reading:{...inputs,streams:{...streams,privateNote:'PRIVATE'},colourRecovery:999}};
  const saved=append(base,data,'run');
  assert.doesNotMatch(JSON.stringify(saved),/PRIVATE|999\}/);
  assert.equal(saved.events.at(-1).reading.colourRecovery,undefined);
  for(const patch of [{sampleId:'x'},{confirmed:false},{runCode:''},{method:''},{date:'2027-04-31'}])
    assert.throws(()=>append(base,{...data,...patch},'bad'));
  assert.throws(()=>append(saved,{...data,runCode:'sd-1'},'dupe'));
  const invalid=structuredClone(saved);
  invalid.events.at(-1).reading.powder=90;
  assert.throws(()=>replay(invalid));
  const password='synthetic-testing-passphrase';
  const restored=await decrypt(await encrypt(saved,password),password);
  assert.deepEqual(restored,saved);
  assert.deepEqual(reconcile(base,restored).pull,saved);
});

test('measured water extract supplies a partial feed, preserving source closure separately from powder yield',()=>{
  const source={code:'EX-1',waterOnly:true,solvent:'water',measurements:{
    feedKg:50,feedSolids:20,productKg:10,productSolids:40,liquidKg:60,cakeKg:35,recycleKg:65,otherKg:0}};
  const reading={source,moisture:5,streams:{kind:'none',carrierKg:0,addedWater:0,otherKg:0,extractKg:5,extractPct:40}};
  const t=trial(reading);
  near(t.feed.water,3);near(t.feed.dry,2);
  near(t.origin.extractDryKg,4);near(t.origin.remainingKg,5);near(t.origin.closurePct,100);near(t.origin.yieldPct,40);
  near(t.result.theoretical,2/0.95);
  assert.equal(t.result.dryRecovery,null);
  const unknown=trial({...reading,source:{...source,measurements:{productKg:10,productSolids:40}}});
  assert.match(JSON.stringify(lines(unknown)),/Kütle kapanışı veri eksik/);
  for(const change of [{extractPct:39},{extractKg:11},{extractKg:0},{extractKg:'5'}]){
    assert.throws(()=>trial({...reading,streams:{...reading.streams,...change}}));
  }
  assert.throws(()=>trial({source,dry:4,water:6,moisture:4}));
  const project=append(null,{type:'brief',title:'Pilot',data:{brief:'Trial'}},'a');
  const sample=append(project,{type:'sample',code:'N',lot:'P',test:'pilot',owner:'QC',acceptance:'Test',briefId:'a',due:'2027-01-10'},'b');
  const saved=append(sample,{type:'drying',sampleId:'b',confirmed:true,owner:'QC',runCode:'SD',method:'Test',date:'2027-01-10',reading},'run');
  assert.deepEqual(replay(saved),saved);
  assert.deepEqual(reconcile(sample,saved).pull,saved);
  for(const key of ['solvent','waterOnly','measurements']){
    const invalid=structuredClone(saved);
    const src=invalid.events.at(-1).reading.source;
    if(key==='measurements')src.measurements.productSolids=50;else delete src[key];
    assert.throws(()=>replay(invalid));
  }
});

test('project allocation warns about overlapping trials and suppresses totals if a run alias is inconsistent',()=>{
  const {allocations}=require('../public/drying');
  const part=(code,extractKg,productSolids=55)=>trial({moisture:5,
    source:{code,solvent:'water',waterOnly:true,measurements:{productKg:10,productSolids}},
    streams:{kind:'none',carrierKg:0,addedWater:0,otherKg:0,extractKg,extractPct:productSolids}}).reading;
  const records=[{type:'drying',reading:part('X',6)},{type:'drying',reading:part('Y',9)},{type:'drying',reading:trial(inputs).reading}];
  assert.equal(allocations(records).length,2);
  const draft=allocations(records,part('x',5));
  assert.equal(draft.length,1);
  assert.equal(draft[0].status,'over');
  assert.equal(draft[0].used,11);
  assert.equal(allocations(records,part('X',4))[0].status,'within');
  const [conflict]=allocations(records,part('X',3,50));
  assert.equal(conflict.status,'conflict');
  assert.equal(conflict.used,undefined);
  assert.equal(allocations(records)[0].used,6);
});

const raw={pigment:'anthocyanin',methodCode:'M1',sampleCode:'F1',solvent:'Su',wavelength:520,pathLength:1,
  massG:0.1,prepVolume:100,df:2,abs:0.55,blank:0.05,window:{instrument:'S1',low:0.1,high:0.8},solids:40,dryBasis:true};
const optics={feed:{spectrum:raw,ph:3},powder:{spectrum:{...raw,sampleCode:'P1',df:3,abs:0.65,solids:90,dryBasis:false},ph:3}};
const measured={streams,moisture:5,powder:40,optics};
test('paired readings use as-weighed E1% across different dilutions and display bases',()=>{
  const t=trial(measured);
  near(t.reading.feedStrength,10);near(t.reading.powderStrength,18);
  near(t.reading.powderMoisture,10);near(t.result.retained,80);near(t.result.colourRecovery,72);
  assert.deepEqual(trial(t.reading),t);
  const report=lines(t).flat().join(' ');
  for(const text of ['M1','F1','P1','S1','520 nm','DF 3','pH 3','Blank 0.05'])assert.ok(report.includes(text));
  const unknown=trial({...measured,powder:null,optics:{...optics,powder:{ph:3,spectrum:{...optics.powder.spectrum,solids:null}}}});
  assert.equal(unknown.result.retained,null);assert.equal(unknown.result.colourRecovery,null);
});
test('reject mixed measurement methods, incomplete identity and out-of-range absorbance',()=>{
  const check=patch=>trial({...measured,optics:{...optics,feed:{ph:3,spectrum:{...raw,...patch}}}});
  for(const patch of [{sampleCode:'p1'},{methodCode:null},{methodCode:'M2'},{window:null},{window:{...raw.window,low:0.2}},
      {abs:0.9},{abs:0.05},{pigment:'caramel'},{wavelength:521},{solvent:'Other'},{pathLength:2},{solids:39}])
    assert.throws(()=>check(patch));
  for(const ph of [null,3.1,15])assert.throws(()=>trial({...measured,optics:{...optics,feed:{spectrum:raw,ph}}}));
  for(const patch of [{optics:{}},{powder:0},{powderMoisture:9},{feedStrength:25},{powderStrength:20}])
    assert.throws(()=>trial({...measured,...patch}));
});
test('drying history stores raw optical evidence, recomputes on replay and rejects changed strength',async()=>{
  const p=append(null,{type:'brief',title:'Pilot',data:{brief:'Trial'}},'a');
  const base=append(p,{type:'sample',code:'N',lot:'L',test:'pilot',owner:'QC',acceptance:'Test',briefId:'a',due:'2027-01-10'},'b');
  const reading=structuredClone(measured);
  reading.optics.feed.spectrum.internal='PRIVATE';
  const saved=append(base,{type:'drying',sampleId:'b',confirmed:true,owner:'QC',runCode:'SD-2',method:'Test',date:'2027-01-10',reading},'run');
  assert.doesNotMatch(JSON.stringify(saved),/PRIVATE/);
  const password='synthetic-testing-passphrase';
  const restored=await decrypt(await encrypt(saved,password),password);
  assert.deepEqual(reconcile(base,restored).pull,saved);
  near(trial(restored.events.at(-1).reading).result.retained,80);
  restored.events.at(-1).reading.optics.feed.spectrum.df=3;
  assert.throws(()=>replay(restored),/ölçüm/);
});

const {compareTrials}=require('../public/drying');
const conditions={viscosity:170,feedC:25,shear:65,limit:150,tg:30,productC:34,tgMoisture:10,
  initialG:20,finalG:21,humidity:65,hours:24,ambientC:22,sticking:'yes',encapsulation:'yes'};
function twoTrials(a,b){
  const p=append(null,{type:'brief',title:'Pilot',data:{brief:'Trial'}},'a');
  const base=append(p,{type:'sample',code:'N',lot:'L',test:'pilot',owner:'QC',acceptance:'Test',briefId:'a',due:'2027-01-10'},'b');
  const action={type:'drying',sampleId:'b',confirmed:true,owner:'QC',method:'Test',date:'2027-01-10'};
  const first=append(base,{...action,reading:a,runCode:'SD-1'},'r1');
  return append(first,{...action,reading:b,runCode:'SD-2'},'r2');
}
test('pilot conditions preserve measurements, mark limits and never change the recipe',()=>{
  const t=trial({...measured,conditions:{...conditions,privateNote:'PRIVATE'}});
  assert.deepEqual(t.result,trial(measured).result);
  assert.deepEqual(t.reading.conditions,conditions);
  assert.deepEqual(trial(t.reading),t);
  near(t.assessment.massChange,5);near(t.assessment.gap,4);
  assert.match(t.warnings.join(' '),/viskozite.*Tg.*birikim/i);
  assert.match(lines(t).flat().join(' '),/170 mPa.*24 saat.*kapsülleme/i);
  const q=twoTrials({...measured,conditions},inputs);
  assert.deepEqual(replay(q),q);
});
test('conditions distinguish missing, incomplete and incompatible evidence',()=>{
  assert.equal(trial(inputs).assessment,null);
  const t=trial({...inputs,conditions:{...conditions,finalG:19,tgMoisture:8}});
  assert.equal(t.assessment.gap,null);near(t.assessment.massChange,-5);
  assert.match(t.warnings.join(' '),/Tg/);
  for(const patch of [{limit:12},{initialG:5},{tg:34},{sticking:'maybe'},{...conditions,humidity:101},
    {...conditions,shear:0},{...conditions,ambientC:-280},{...conditions,hours:0},{...conditions,finalG:0}])
    assert.throws(()=>trial({...inputs,conditions:patch}));
});
test('paired pilot comparison shows measured percentage point gaps with matched optics',()=>{
  const next=structuredClone(measured);
  next.powder=35;next.optics.powder.spectrum.abs=0.55;
  next.optics.powder.spectrum.sampleCode='P2';next.optics.feed.spectrum.sampleCode='F2';
  const p=twoTrials({...measured,conditions},next);
  const result=compareTrials(p.events,'r1','r2');
  near(result.delta.dryRecovery,-11.25);near(result.delta.retained, -13.33333333333333);
  near(result.delta.colourRecovery,-19.5);assert.equal(result.reason,null);
  near(compareTrials(p.events,'r2','r1').delta.dryRecovery,11.25);
  assert.throws(()=>compareTrials(p.events,'r1','r1'));
  assert.throws(()=>compareTrials(p.events,'r1','absent'));
});
test('pilot comparison separates manual, different protocols, missing data and different revisions',()=>{
  const next=structuredClone(measured);
  for(const side of Object.values(next.optics))side.ph=4;
  const pair=b=>compareTrials(twoTrials(measured,b).events,'r1','r2');
  assert.match(pair(next).reason,/pH/);
  assert.equal(pair(next).delta.retained,null);near(pair(next).delta.dryRecovery,0);
  assert.match(pair(inputs).reason,/manuel/i);
  assert.equal(pair({...inputs,powder:null,collection:80}).delta.dryRecovery,null);
  const events=twoTrials(measured,next).events;
  events.push({...events[1],id:'other',briefId:'otherRevision'});
  events[3].sampleId='other';
  assert.throws(()=>compareTrials(events,'r1','r2'),/talep/);
});

test('humidity comparison uses signed mass change only at shared exposure conditions',()=>{
  const pair=c=>compareTrials(twoTrials({...inputs,conditions},{...inputs,conditions:c}).events,'r1','r2');
  near(pair({...conditions,finalG:19}).delta.massChange,-10);
  for(const patch of [{hours:48},{ambientC:23},{humidity:60}]){
    const q=pair({...conditions,...patch});
    assert.equal(q.delta.massChange,null);assert.match(q.notices.join(' '),/Nem deneyi/);
  }
});
test('protocol differences and outlying readings suppress only the optical comparison',()=>{
  const pair=opts=>compareTrials(twoTrials(measured,{...measured,optics:opts}).events,'r1','r2');
  const other=structuredClone(optics);
  for(const m of Object.values(other))Object.assign(m.spectrum,{methodCode:'M2',wavelength:521});
  assert.match(pair(other).reason,/dalga boyu.*yöntem/);
  const high=structuredClone(optics);high.powder.spectrum.df=6;
  assert.match(pair(high).reason,/%100/);
  assert.equal(pair(high).delta.retained,null);near(pair(high).delta.dryRecovery,0);
});
