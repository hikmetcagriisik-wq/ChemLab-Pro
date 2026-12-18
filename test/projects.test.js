'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {append,summarize}=require('../public/projects');
const brief={type:'brief',title:'Deneme',data:{brief:'Pilot',ph:3.4,batchKg:null,customer:'PRIVATE',apiAccessToken:'PRIVATE',materials:['PRIVATE']}};
const sample={type:'sample',briefId:'a',test:'pilot',code:'N1',lot:'P1',owner:'QC',due:'2027-01-15',acceptance:'Stabilite karşılaştırması',
  recipe:{id:'R',version:2,mode:'liquid',rows:['PRIVATE']}};
const issue={type:'issue',sampleId:'b',kind:'separation',finding:'Ayrışma',containment:'İncelemeye alındı',owner:'KK',due:'2027-01-17'};
const plan={type:'plan',issueId:'c',cause:'Proses farkı',proof:'Karşılaştırma',corrective:'Düzeltme',preventive:'Önleme',due:'2027-01-18',owner:'Proses'};
const verify={type:'verify',issueId:'c',owner:'Kalite',evidence:'Kayıt',effective:true};
const a=append(null,brief,'a'),b=append(a,sample,'b'),c=append(b,issue,'c');
test('project history preserves sample and recipe lineage without copying raw records',()=>{
  const d=append(c,{...brief,data:{product:'Yeni talep',ph:4}},'d');
  assert.equal(a.events.length,1);
  assert.equal(d.events[0].data.ph,3.4);
  assert.equal(d.events[0].data.batchKg,null);
  assert.equal(summarize(d).latest.data.ph,4);
  assert.equal(summarize(d).samples[0].briefId,'a');
  assert.equal(summarize(d).samples[0].recipe.version,2);
  assert.doesNotMatch(JSON.stringify(d),/PRIVATE/);
});
test('invalid inputs fail before mutation',()=>{
  for(const action of [{...brief,data:{ph:15,product:'x'}},{...sample,code:'n1'},{...issue,due:'2026-02-29'},
      {...issue,sampleId:'missing'},{...issue,kind:'toString'},{...plan,proof:' '},verify])
    assert.throws(()=>append(c,action,'D'));
  assert.equal(c.version,3);
});
test('ineffective CAPA requires a new plan, effective findings remain in history',()=>{
  const d=append(c,plan,'d');
  assert.throws(()=>append(d,{...verify,evidence:''},'e'));
  const e=append(d,{...verify,effective:false},'e');
  assert.equal(summarize(e).open.length,1);
  assert.throws(()=>append(e,verify,'f'));
  const g=append(append(e,plan,'f'),verify,'g');
  assert.equal(summarize(g).open.length,0);
  assert.equal(g.events.at(-1).planId,'f');
  assert.throws(()=>append(g,plan,'h'));
});
test('measured results stay distinct from acceptance criteria',()=>{
  const d=append(c,{type:'observation',sampleId:'b',method:'Kontrol',owner:'Ar-Ge',result:'Ölçüm',date:'2026-01-01'},'d');
  assert.equal(summarize(d).samples[0].acceptance,sample.acceptance);
  assert.equal(d.events.at(-1).sampleId,'b');
  assert.equal(summarize(d).open.length,1);
});

test('encrypted project backup round trips without raw names and rejects tampering',async()=>{
  if(!globalThis.crypto)globalThis.crypto=require('node:crypto').webcrypto;
  const {encrypt,decrypt,canExtend,replay}=require('../public/projects');
  const d=append(c,plan,'d');
  const e=append(d,verify,'e');
  const pass='test-only-fake-passphrase';
  const backup=await encrypt(e,pass);
  assert.equal(Buffer.from(backup).includes(Buffer.from('Deneme')),false);
  const copy=await decrypt(backup,pass);
  assert.deepEqual(copy,e);
  assert.equal(canExtend(c,copy),true);
  assert.equal(canExtend(e,copy),false);
  assert.equal(canExtend({...c,title:'Başka'},copy),false);
  assert.throws(()=>replay({...e,events:e.events.slice(1)}));
  assert.throws(()=>replay({...e,events:[...d.events,{...e.events.at(-1),planId:'other'}]}));
  await assert.rejects(()=>decrypt(backup,'wrong-test-password'));
  backup[backup.length-2]^=1;
  await assert.rejects(()=>decrypt(backup,pass));
  await assert.rejects(()=>encrypt(e,'short'));
});

test('stability trends isolate sample, method and storage without inventing shelf life',()=>{
  const {stability,replay}=require('../public/projects');
  const base={type:'stability',sampleId:'b',day:0,lab:[50,2.6772,-79.7751],method:'D65',storage:'Karanlık',strength:100,owner:'KK'};
  const start=append(c,base,'d');
  const next={...base,day:10,lab:[50,0,-82.7485],strength:90};
  for(const change of [{method:'D50'},{storage:'Işık'},{sampleId:'other'},{strength:-1},{lab:[-1,2,3]},{day:0}]){
    assert.throws(()=>append(start,{...next,...change},'e'));
  }
  const p=append(append(start,next,'e'),{...next,day:5,strength:null},'f');
  const trend=stability(replay(p),'b','D65','Karanlık');
  assert.deepEqual(trend.map(x=>x.day),[0,5,10]);
  assert.equal(trend[1].retention,null);
  assert.equal(trend[2].retention,90);
  assert.equal(trend[2].delta.toFixed(4),'2.0425');
  assert.equal(stability(append(c,{...base,strength:0},'d'),'b','D65','Karanlık')[0].retention,null);
});

test('sample targets survive replay and compare unrounded values without approving missing data',()=>{
  const {stability,replay}=require('../public/projects');
  for(const bad of [{maxDelta:-1},{minRetention:101},{maxDelta:'2'}])
    assert.throws(()=>append(a,{...sample,...bad},'b'));
  const p=append(a,{...sample,maxDelta:0,minRetention:90},'b');
  const ref={type:'stability',sampleId:'b',day:0,lab:[50,0,0],method:'D65',storage:'4 C',strength:100,owner:'QC'};
  const start=append(p,ref,'c');
  function flags(change){
    const latest=append(start,{...ref,day:10,...change},'d');
    return stability(replay(latest),'b','D65','4 C')[1].flags.join(' ');
  }
  assert.match(flags({strength:90}),/içinde/);
  assert.match(flags({strength:89.9999,lab:[51,0,0]}),/aşıldı.*altında/);
  assert.match(flags({strength:null}),/değerlendirilemedi/);
  assert.doesNotMatch(flags({strength:101}),/içinde/);
  assert.deepEqual(replay(b),b);
});

const inspection={type:'inspection',sampleId:'b',date:'2027-01-01',owner:'QC',specId:'R1',certId:'C1',
  metric:'Moisture',specUnit:'%',labUnit:'%',specMethod:'M',labMethod:'M',coaLot:'P1',low:'0',high:'4.0',measured:'4,00'};
test('supplier evidence compares decimal text only with matched lot, units and methods',()=>{
  const result=change=>append(b,{...inspection,...change},'z').events.at(-1).status;
  assert.equal(result({}),'inside');
  assert.equal(result({low:'',measured:'4.000000000001'}),'outside');
  assert.equal(result({high:'',measured:'-0.01'}),'outside');
  assert.equal(result({measured:'0'}),'inside');
  for(const change of [{coaLot:'P2'},{labUnit:'g/kg'},{labMethod:'m'},{labUnit:''},{measured:'<1'},
    {measured:'ND'},{measured:''},{low:'',high:''},{measured:'1e-5'}])
    assert.equal(result(change),'review');
  for(const change of [{low:'5'},{low:'<0'},{specId:''},{sampleId:'missing'}])assert.throws(()=>result(change));
});
test('nonconforming certificate is linked to a single issue on the same sample and recomputed during replay',()=>{
  const {replay}=require('../public/projects');
  const first=append(b,{...inspection,measured:'5'},'d');
  const problem={...issue,kind:'supplier',inspectionId:'d'};
  const linked=append(first,problem,'e');
  assert.equal(replay(linked).events.at(-1).inspectionId,'d');
  assert.throws(()=>append(linked,problem,'f'));
  assert.throws(()=>append(first,{...problem,kind:'complaint'},'f'));
  assert.throws(()=>append(append(b,inspection,'d'),problem,'f'));
  const other=append(first,{...sample,code:'N2'},'other');
  assert.throws(()=>append(other,{...problem,sampleId:'other'},'g'));
  first.events.at(-1).status='inside';
  assert.equal(replay(first).events.at(-1).status,'outside');
});

test('recheck preserves historical evidence without closing a separate CAPA',()=>{
  const first=append(b,{...inspection,measured:'ND'},'d');
  assert.equal(summarize(first).pending.length,1);
  const repeat={...inspection,recheckOf:'d',reason:'Reissued',certId:'C2'};
  const second=append(first,repeat,'e');
  assert.equal(summarize(second).pending.length,0);
  assert.equal(second.events[2].status,'review');
  assert.throws(()=>append(second,repeat,'f'));
  for(const edit of [{reason:''},{date:'2026-12-31'},{metric:'pH'}])assert.throws(()=>append(first,{...repeat,...edit},'e'));
  const linked=append(first,{...issue,kind:'supplier',inspectionId:'d'},'i');
  assert.equal(summarize(linked).pending.length,0);
  assert.equal(summarize(append(linked,repeat,'p')).open.length,1);
});

const {lotGraph,replay:restoreLots}=require('../public/projects');
const use=(inputId,sampleId,kg=1,date='2027-01-02')=>({type:'consume',inputId,sampleId,kg,date,owner:'Pilot'});
function lots(){
  let state=b;
  for(const [id,lot] of [['n2','P2'],['n3','P3'],['n4','P4'],['n5','P1'],['n6','P6']])
    state=append(state,{...sample,code:id,lot},id);
  return state;
}
test('lot lineage traces split, merge and shared lot aliases without counting descendants twice',()=>{
  let state=lots();
  for(const [i,pair] of [['b','n2'],['n5','n3'],['n2','n4'],['n3','n4']].entries())
    state=append(state,use(...pair),'link'+i);
  const g=lotGraph(restoreLots(state));
  assert.deepEqual(g.outputs('P1'),['P2','P3','P4']);
  assert.deepEqual(g.inputs('P4'),['P2','P3','P1']);
  assert.deepEqual(g.outputs('P6'),[]);
  assert.throws(()=>append(state,use('n4','n5'),'back'),/Döngü/);
  assert.throws(()=>append(state,use('n5','n2'),'again'),/kayıt var/);
});
test('usage links enforce source, date, mass and reasoned corrections during replay',()=>{
  const state=append(lots(),use('b','n2'),'first');
  for(const usage of [use('n5','b'),use('unknown','n4'),use('n4','b',1,'2027-01-03'),
    use('n2','n3',1,'2027-01-01'),...[-1,0,NaN,Infinity,'2'].map(kg=>use('n2','n3',kg))])
    assert.throws(()=>append(state,usage,'wrong'));
  const correction={type:'unlink',linkId:'first',owner:'QC',reason:'weighing correction'};
  assert.throws(()=>append(state,{...correction,reason:''},'empty'));
  const next=append(state,correction,'void');
  assert.throws(()=>append(next,correction,'second'));
  assert.deepEqual(lotGraph(next).outputs('P1'),[]);
  const fixed=restoreLots(append(next,use('b','n2',2),'fixed'));
  assert.equal(lotGraph(fixed).active[0].kg,2);
  assert.equal(fixed.events.find(e=>e.id==='first').kg,1);
});

const reference={type:'reference',owner:'AR',briefId:'a',note:{category:'study',kind:'Bilimsel kaynak',topic:'Pigment',title:'Sentetik kaynak',
  date:'2025',url:'https://doi.org/10.1111/mock',claim:'Bulgu',scope:'Pilot',reliability:'Kontrol',checked:true,secret:'PRIVATE'}};
const review={country:'Türkiye',identity:'A',category:'01',purpose:'TEST',reference:'TEST',date:'2025-01-01',rule:'Üst sınır',
  checked:true,basis:'Analit',unit:'mg/kg',limit:'100',dose:'0,12',source:'A',assay:'5',sources:[{source:'B',dose:'0,05',assay:'8',price:'PRIVATE'}]};
const market={type:'reference',owner:'QC',briefId:'a',note:{category:'market',region:'TGK',material:'TEST',review,status:'PRIVATE'}};
test('Project evidence is scoped to a brief and reconstructed without injected decisions',()=>{
  const P=require('../public/projects');
  const first=append(a,reference,'study');
  const second=append(first,market,'reg');
  assert.deepEqual(P.replay(second),second);
  assert.doesNotMatch(JSON.stringify(second),/PRIVATE/);
  assert.match(P.evidenceLines(second.events.at(-1).note).join(' '),/Tam sınırda · 100 mg\/kg/);
  assert.throws(()=>append(second,market,'reg2'),/zaten/);
  assert.throws(()=>append(second,{...reference,briefId:'study'},'bad'),/Talep/);
  const eu=append(null,{...brief,data:{product:'X',market:'AB / EFSA'}},'a');
  assert.throws(()=>append(eu,market,'bad'),/pazarı/);
  for(const bad of [{url:'javascript:alert(1)'},{url:'https://example.org/?token=secret'},{checked:false},{kind:'other'}])
    assert.throws(()=>append(a,{...reference,note:{...reference.note,...bad}},'bad'));
  const malformed=structuredClone(second);
  malformed.events.at(-1).note.review.sources[0].dose='101';
  assert.throws(()=>P.replay(malformed),/doz/i);
});
test('Two devices merge different evidence without reassigning brief versions',()=>{
  const {reconcile}=require('../public/project-sync');
  const local=append(a,reference,'study'),remote=append(append(a,brief,'new'),market,'market');
  const {pull,push}=reconcile(local,remote);
  for(const p of [pull,push]){
    assert.equal(p.version,4);
    assert.deepEqual(p.events.filter(e=>e.type==='reference').map(e=>e.briefId),['a','a']);
  }
  assert.throws(()=>reconcile(local,append(a,reference,'study2')),/zaten/);
});

const beet={pigment:'betalain',solvent:'test',wavelength:536,pathLength:1,massG:0.1,prepVolume:100,df:2,abs:0.625,blank:0.0625,a700:0.0625};
const optical={type:'stability',sampleId:'b',day:0,lab:[52,1,-2],method:'D65 10°',storage:'A',spectrum:beet,owner:'QC',ph:4};
test('Specific absorbance is independently rebuilt from raw data, including optional beet correction',()=>{
  const {spectrum,replay}=require('../public/projects');
  const p=append(b,optical,'ref');
  assert.equal(p.events.at(-1).strength,10);
  assert.equal(spectrum({...beet,a700:null}).strength,11.25);
  for(const x of [{a700:1},{abs:null},{df:0.1},{pathLength:0},{massG:0},{prepVolume:Infinity},{wavelength:520},{pigment:'other'}])
    assert.throws(()=>spectrum({...beet,...x}));
  for(const x of [{pathLength:2},{solvent:'Y'},{a700:null},{wavelength:520,a700:null}]){
    assert.throws(()=>append(p,{...optical,day:2,spectrum:{...beet,...x}},'d'),/uyuşmuyor/);
  }
  assert.throws(()=>append(p,{...optical,day:2,spectrum:null,strength:10},'manual'),/uyuşmuyor/);
  assert.throws(()=>append(p,{...optical,day:2,ph:15},'ph'),/pH/);
  const tampered=structuredClone(p);
  tampered.events.at(-1).spectrum.df=3;
  assert.throws(()=>replay(tampered),/uyuşmuyor/);
});
test('Pair only observed days of matching storage trials, preserving separate baselines and missing values',()=>{
  const {compareStorage,replay}=require('../public/projects');
  let p=b;
  for(const [id,changes] of [
    ['one',{}],['ten',{day:10,ph:3.5,spectrum:{...beet,abs:0.5}}],
    ['five',{day:5}],['two',{storage:'B',spectrum:{...beet,abs:0.375}}],
    ['b10',{storage:'B',day:10,ph:null,spectrum:{...beet,abs:0.25},lab:[50,0,0]}],
    ['a20',{day:20,spectrum:null}],['b20',{storage:'B',day:20}],
    ['other',{storage:'C',spectrum:{...beet,a700:null}}]
  ])p=append(p,{...optical,...changes},id);
  const {paired,unmatched}=compareStorage(replay(p),'one','two');
  assert.deepEqual(paired.map(r=>r.day),[0,10,20]);
  assert.equal(unmatched,1);
  assert.equal(paired[1].left.retention,75);
  assert.equal(paired[1].right.retention,50);
  assert.equal(paired[1].retentionGap,25);
  assert.equal(paired[1].left.phChange,-0.5);
  assert.equal(paired[1].right.phChange,null);
  assert.ok(paired[1].between>0);
  assert.equal(paired[2].retentionGap,null);
  for(const id of ['other','b10','one','invalid'])assert.throws(()=>compareStorage(p,'one',id));
});

test('Titration evidence belongs to the selected sample, keeps the verification separate and recalculates on restore',()=>{
  const p=require('../public/projects');
  const note={category:'titration',reagent:'citric',temp:20,measured:4.4,
    curve:{type:'acid',mode:'inverse',basis:'L',sample:100,batch:10,start:6,target:4.5,assay:20,unit:'g',points:'0;6\n0.1;5\n0.5;4',estimated:999}};
  const record={type:'reference',owner:'QC',sampleId:'b',briefId:'a',note};
  const saved=append(b,record,'curve');
  assert.deepEqual(p.replay(saved),saved);
  const lines=p.evidenceLines(saved.events.at(-1).note).join(' ');
  assert.match(lines,/Ara tahmin .*4,5.*Parti tahmini 30 g.*ölçülen pH 4,4.*-0,1/);
  assert.doesNotMatch(JSON.stringify(saved),/estimated/);
  assert.throws(()=>append(b,{...record,sampleId:'other'},'z'),/numune/);
  const newVersion=append(b,brief,'next');
  assert.throws(()=>append(newVersion,{...record,briefId:'next'},'z'),/numune/);
  for(const patch of [{temp:null},{measured:15},{reagent:'koh'},{curve:{...note.curve,target:1}}])
    assert.throws(()=>append(b,{...record,note:{...note,...patch}},'z'));
});


test('standard and turbidity on the initial sample stay distinct from storage drift through replay',()=>{
  const {replay,stability}=require('../public/projects');
  const target={code:'STD',lab:[50,0,-82.7485],limit:1};
  const clarity={sample:'N1',method:'NTU-A',before:0,after:1.1,limit:1,dose:0.1,ph:3.3};
  const base={type:'stability',sampleId:'b',day:0,method:'D65',storage:'Test',owner:'QC',lab:[50,2.6772,-79.7751],ph:3.3};
  const start=append(c,{...base,target,clarity},'d');
  const p=append(start,{...base,day:5,lab:target.lab},'e');
  const [first,last]=stability(replay(p),'b','D65','Test');
  assert.equal(first.delta,0);
  assert.equal(first.targetDelta.toFixed(4),'2.0425');
  assert.match(first.flags.join(' '),/Hedef renk toleransı aşıldı.*NTU sınırı aşıldı/);
  assert.equal(last.targetDelta,0);
  assert.equal(last.delta.toFixed(4),'2.0425');
  assert.doesNotMatch(last.flags.join(' '),/NTU/);
  assert.throws(()=>append(start,{...base,day:5,target},'e'));
  assert.throws(()=>append(start,{...base,day:5,clarity},'e'));
  for(const patch of [{sample:'other'},{ph:3},{limit:-1},{after:null},{method:''},{dose:0}])
    assert.throws(()=>append(c,{...base,clarity:{...clarity,...patch}},'d'));
  for(const patch of [{code:''},{lab:[100,0]},{lab:[101,2,3]},{limit:-1},{lab:[0,null,1]}])
    assert.throws(()=>append(c,{...base,target:{...target,...patch}},'d'));
  const altered=structuredClone(p);
  altered.events.find(e=>e.id==='d').clarity.sample='OTHER';
  assert.throws(()=>replay(altered));
});



test('measured colour alternatives require identical target, request, day and storage and show at most three',()=>{
  const {compareTargets}=require('../public/projects');
  const baseline={type:'stability',sampleId:'b',day:0,method:'D65',storage:'4 C',owner:'QC',lab:[45,0,0],
    target:{code:'T1',lab:[50,0,0],limit:1}};
  const start=append(append(c,baseline,'init'),{...sample,code:'N2'},'n2');
  for(const patch of [{method:'D50'},{storage:'25 C'},{target:null},
    ...[{code:'T2'},{limit:0},{lab:[50,-1,0]}].map(x=>({target:{...baseline.target,...x}}))]){
    assert.deepEqual(compareTargets(append(start,{...baseline,sampleId:'n2',...patch},'alt')),[]);
  }
  const other=append(append(start,brief,'revision'),{...sample,briefId:'revision',code:'N3'},'n3');
  assert.deepEqual(compareTargets(append(other,{...baseline,sampleId:'n3'},'alt')),[]);
  let p=append(start,{...baseline,sampleId:'n2',lab:[50,0,0]},'alt');
  for(const index of [3,4]){
    p=append(p,{...sample,code:'N'+index},'n'+index);
    p=append(p,{...baseline,sampleId:'n'+index,lab:[50+index,0,0]},'alt'+index);
  }
  const next={...baseline,target:null,day:7};
  p=append(p,next,'only');
  const [g]=compareTargets(p);
  assert.equal(compareTargets(p).length,1);
  assert.equal(g.count,4);
  assert.deepEqual(g.items.map(i=>i.sample.code),['N2','N3','N4']);
  assert.deepEqual(g.items[1].offset,[3,0,0]);
  assert.equal(compareTargets(append(p,{...next,sampleId:'n2'},'paired')).length,2);
});



test('caramel reference intensity differs from as-is and dry specific absorbance',()=>{
  const {spectrum}=require('../public/projects');
  const raw={...beet,pigment:'caramel',caramelClass:'E150d',wavelength:610,solvent:'Su',df:1,
    abs:0.25,blank:0.05,a700:null,solids:50,methodCode:'C1',jecfa:true};
  const result=spectrum(raw);
  assert.equal(result.strength,2);
  assert.equal(result.dryStrength,4);
  assert.equal(result.colourIntensity,0.4);
  assert.equal(spectrum({...raw,dryBasis:true}).strength,4);
  assert.equal(spectrum({...raw,jecfa:false}).colourIntensity,null);
  for(const bad of [{massG:1},{prepVolume:10},{pathLength:2},{wavelength:520},{df:2},{solvent:'other'},
    {methodCode:null},{caramelClass:null},{caramelClass:'E150x'},{solids:0},{solids:101},{solids:null},{jecfa:'yes'}])
    assert.throws(()=>spectrum({...raw,...bad}));
  for(const caramelClass of ['E150a','E150b','E150c','E150d']){
    const spec={...raw,caramelClass};
    const initial=append(c,{...optical,spectrum:spec},'start');
    const other=caramelClass==='E150a'?'E150d':'E150a';
    assert.throws(()=>append(initial,{...optical,day:7,spectrum:{...spec,caramelClass:other}},'next'),/uyuşmuyor/);
  }
});
test('beet storage retention uses measured solids per day and rejects changes of basis and method',()=>{
  const {stability,replay}=require('../public/projects');
  const spec={...beet,methodCode:'B-1',dryBasis:true,solids:50};
  const start=append(c,{...optical,spectrum:spec},'start');
  const follow={...optical,day:5,spectrum:{...spec,abs:0.375,solids:25}};
  const project=append(start,follow,'end');
  const series=stability(replay(project),'b',optical.method,optical.storage);
  assert.equal(series[0].strength,20);
  assert.equal(series[1].retention,100);
  for(const bad of [{dryBasis:false},{solids:null},{methodCode:'B-2'},{a700:null}])
    assert.throws(()=>append(start,{...follow,spectrum:{...follow.spectrum,...bad}},'bad'));
});



test('raw readings with a sample code cannot move to another sample during save or restore',()=>{
  const {replay}=require('../public/projects');
  const linked={...optical,spectrum:{...beet,sampleCode:'N1'}};
  const p=append(c,linked,'read');
  assert.equal(replay(p).events.at(-1).spectrum.sampleCode,'N1');
  p.events.at(-1).spectrum.sampleCode='OTHER';
  assert.throws(()=>replay(p),/numune kodu/);
  assert.throws(()=>append(c,{...optical,spectrum:{...beet,sampleCode:'N2'}},'bad'),/numune kodu/);
});



test('the declared device interval applies to corrected sample and standards and survives project replay',()=>{
  const {spectrum,replay}=require('../public/projects');
  const {calibrate,checkAbsorbance}=require('../public/engineering');
  const window={instrument:'LAB-01',low:0.1,high:0.5};
  const spec={...beet,window};
  assert.equal(spectrum(spec).strength,10);
  assert.equal(checkAbsorbance(0.3-0.2,window).low,0.1);
  assert.equal(checkAbsorbance(0,{...window,low:0}).low,0);
  assert.throws(()=>spectrum({...spec,a700:null}),/aralığın dışında/);
  assert.throws(()=>spectrum({...spec,abs:0.2}),/aralığın dışında/);
  for(const patch of [{low:0.5},{high:Infinity},{instrument:' '},{low:null},{low:-1}]){
    assert.throws(()=>spectrum({...spec,window:{...window,...patch}}));
  }
  const pairs=[[0,0.1],[1,0.3],[2,0.5]];
  assert.ok(calibrate(pairs,window).slope>0);
  assert.throws(()=>calibrate(pairs,{...window,high:0.49}),/Standart 3/);
  const p=append(c,{...optical,spectrum:spec},'initial');
  assert.deepEqual(replay(p).events.at(-1).spectrum.window,window);
  for(const other of [null,{...window,instrument:'B'},{...window,high:0.6}])
    assert.throws(()=>append(p,{...optical,day:7,spectrum:{...spec,window:other}},'next'),/cihaz aralığı/);
  p.events.at(-1).spectrum.window.high=0.4;
  assert.throws(()=>replay(p),/aralığın dışında/);
});



test('calibrated storage replays the original raw points and compares only matching reference equivalents',()=>{
  const {replay,stability}=require('../public/projects');
  const calibration={reference:'R1',points:[[0,0],[2,0.25],[4,0.5]]};
  const spec={...beet,calibration,solids:50,dryBasis:true};
  const initial=append(c,{...optical,spectrum:spec},'start');
  const next={...optical,day:5,spectrum:{...spec,abs:0.375}};
  const day5=append(initial,next,'follow');
  const series=append(day5,{...next,day:10,spectrum:{...next.spectrum,calibration:{...calibration,reference:'R2'}}},'other');
  calibration.points[0][1]=0.2;
  const stored=replay(series);
  const trend=stability(stored,'b',optical.method,optical.storage);
  assert.equal(trend[0].mgKg,8000);
  assert.equal(trend[1].mgKgChange,-4000);
  assert.equal(trend[2].mgKgChange,null);
  assert.match(trend[2].flags.join(' '),/referansı değişti/);
  assert.equal(trend[2].retention,50);
  const edited=structuredClone(stored);
  edited.events.at(-1).spectrum.calibration.points[2][0]=5;
  assert.throws(()=>replay(edited),/derişim uyuşmuyor/);
  const invalid=structuredClone(stored);
  invalid.events.at(-1).spectrum.calibration.points=[[1,0],[2,0.01],[3,0.02]];
  assert.throws(()=>replay(invalid),/aralığı dışında/);
});


test('Stability review keeps simultaneous drift, target, retention and clarity failures traceable',()=>{
  const {replay}=require('../public/projects');
  const specimen=append(a,{...sample,maxDelta:1,minRetention:95},'s');
  const start={type:'stability',sampleId:'s',day:0,method:'M',storage:'Dark',owner:'Q',lab:[50,0,0],strength:10,ph:3};
  const p=append(specimen,{...start,target:{lab:[60,0,0],code:'STD',limit:1},
    clarity:{sample:'N1',method:'T',ph:3,dose:1,before:1,after:4,limit:2}},'start');
  const q=append(p,{...start,day:10,lab:[60,0,0],strength:9},'end');
  assert.equal(summarize(q).review.pending,4);
  const finding={...issue,sampleId:'s',stabilityId:'end',criterion:'retention',kind:'colour'};
  const filed=append(q,finding,'c');
  assert.equal(summarize(filed).review.pending,3);
  for(const change of [{},{criterion:'target'},{criterion:'clarity',kind:'clarity'},{kind:'clarity'},{stabilityId:'start'},{sampleId:'b'},{trialId:'extra'}])
    assert.throws(()=>append(filed,{...finding,...change},'dup'));
  const drift=append(filed,{...finding,criterion:'delta'},'drift');
  const clarity=append(drift,{...finding,stabilityId:'start',criterion:'clarity',kind:'clarity'},'ntu');
  const resolved=append(append(clarity,plan,'plan'),verify,'result');
  const {review,open}=summarize(replay(resolved));
  assert.equal(review.pending,1);
  assert.equal(open.length,2);
  assert.equal(review.points.get('end').checks.find(c=>c.key==='retention').closed,true);
  assert.equal(review.points.get('end').checks.find(c=>c.key==='delta').closed,false);
  assert.equal(review.points.get('start').checks.find(c=>c.key==='clarity').issueId,'ntu');
  assert.throws(()=>replay({...resolved,events:resolved.events.map(e=>e.id==='end'?{...e,strength:10}:e)}));
});
test('No deviation is inferred from a missing E1%, zero baseline or decimal round-off',()=>{
  const p=append(a,{...sample,minRetention:29},'s');
  const m={type:'stability',sampleId:'s',day:0,method:'M',storage:'Room',owner:'QC',lab:[50,0,0]};
  for(const [initial,next,state] of [[1,0.29,'inside'],[0,1,'missing'],[1,null,'missing'],[1,0.2899,'outside']]){
    const q=append(append(p,{...m,strength:initial},'initial'),{...m,day:5,strength:next},'point');
    const {review}=summarize(q);
    assert.equal(review.points.get('point').checks[0].status,state);
    assert.equal(review.pending,state==='outside'?1:0);
    assert.equal(review.missing,initial===0?2:next===null?1:0);
    if(state!=='outside')assert.throws(()=>append(q,{...issue,sampleId:'s',kind:'colour',stabilityId:'point',criterion:'retention'},'z'));
  }
});

const phaseReading={type:'O/W',oil:1,water:4,layer:4,total:80,hours:48,temp:4,limit:2};
const phaseEvent={type:'phase',reading:phaseReading,method:'Tube A / SOP 1',band:'serum',sampleId:'b',owner:'QC'};
test('phase series retain the first actual hour and compare one band without requiring colour data',()=>{
  const {replay}=require('../public/projects');
  let p=append(b,phaseEvent,'start');
  const record=(hours,layer)=>({...phaseEvent,startId:'start',reading:{...phaseReading,hours,layer}});
  p=append(p,record(96,8),'late');
  p=append(p,record(72,0),'middle');
  const copy=replay(JSON.parse(JSON.stringify(p)));
  assert.deepEqual(copy,p);
  const review=summarize(copy).review;
  assert.equal(review.pending,2);
  assert.deepEqual(review.byStart.get('start').map(r=>[r.hours,r.separation,r.change]),[[48,5,0],[72,0,-5],[96,10,5]]);
  assert.equal(review.points.get('middle').checks[0].status,'inside');
  for(const change of [record(0,1),record(48,1),record(72,4),phaseEvent,{...record(120,0),startId:'late'},
    {...record(120,0),band:'oil'},{...record(120,0),method:'Tube B'}])assert.throws(()=>append(p,change,'bad'));
  for(const change of [{type:'W/O'},{water:3},{oil:2},{limit:null},{temp:6},{total:90},{hours:-1},{layer:null},{layer:81}]){
    const altered=structuredClone(copy);
    Object.assign(altered.events.at(-1).reading,change);
    assert.throws(()=>replay(altered));
  }
  const nextSample=append(p,{...sample,code:'N2'},'other');
  assert.throws(()=>append(nextSample,{...record(120,1),sampleId:'other'},'bad'));
});
test('phase limits allow zero, distinguish an absent limit and ignore computed fields on import',()=>{
  const {phaseResult,replay}=require('../public/projects');
  for(const [limit,layer,status] of [[0,0,'inside'],[0,0.01,'outside'],[7,7,'inside'],[null,7,undefined]]){
    const reading={...phaseReading,limit,layer,total:100,separation:42,exceeds:false};
    const p=append(b,{...phaseEvent,reading},'point');
    assert.equal(phaseResult(reading).exceeds,status==null?null:status==='outside');
    assert.equal(summarize(p).review.points.get('point').checks[0]?.status,status);
    assert.equal(p.events.at(-1).reading.separation,undefined);
    assert.deepEqual(replay(p),p);
  }
  for(const change of [{sampleId:'none'},{method:''},{band:'unknown'},{reading:{type:'W/O',oil:1,water:4}},
    {reading:{...phaseReading,layer:'3'}},{reading:{...phaseReading,temp:Infinity}}])
    assert.throws(()=>append(b,{...phaseEvent,...change},'bad'));
});
test('only an actual phase limit breach can open one linked separation issue and preserve its history',()=>{
  const {replay}=require('../public/projects');
  const p=append(b,phaseEvent,'point');
  const event={...issue,criterion:'separation',stabilityId:'point'};
  const flagged=append(p,event,'c');
  assert.equal(summarize(flagged).review.pending,0);
  assert.equal(summarize(flagged).review.points.get('point').checks[0].issueId,'c');
  assert.throws(()=>append(flagged,event,'dup'));
  for(const change of [{criterion:'delta'},{kind:'colour'},{sampleId:'other'},{inspectionId:'d'}])
    assert.throws(()=>append(p,{...event,...change},'bad'));
  for(const limit of [null,5,8]){
    const tampered=structuredClone(flagged);
    tampered.events[2].reading.limit=limit;
    assert.throws(()=>replay(tampered));
  }
  const verified=append(append(flagged,plan,'plan'),verify,'verified');
  assert.equal(summarize(replay(verified)).review.points.get('point').checks[0].closed,true);
});

function phaseHistory(){
  const time=h=>new Date(Date.UTC(2027,0,1,h)).toISOString();
  const project=append(null,brief,'a',time(0));
  const first=append(project,sample,'b',time(1));
  const recorded=append(first,phaseEvent,'origin',time(50));
  const flagged=append(recorded,{...issue,criterion:'separation',stabilityId:'origin'},'c',time(51));
  const planned=append(flagged,plan,'plan',time(52));
  const next=append(planned,{...sample,code:'N2',lot:'P2'},'next',time(53));
  const repeat={...phaseEvent,sampleId:'next',reading:{...phaseReading,layer:1}};
  const passed=append(next,repeat,'test',time(103));
  const decision={...verify,followUpId:'test',phaseTiming:{implementedAt:time(54),observedAt:time(102)}};
  return {time,flagged,planned,next,passed,repeat,decision};
}
test('phase effectiveness uses a different post-plan sample and preserves the original measured breach',()=>{
  const {phaseFollowUps,replay}=require('../public/projects');
  const {time,flagged,planned,passed,decision}=phaseHistory();
  const [m]=phaseFollowUps(passed.events,flagged.events.at(-1),planned.events.at(-1));
  assert.deepEqual([m.before,m.after,m.change,m.within,m.sample.code],[5,1.25,-3.75,true,'N2']);
  const closed=append(passed,decision,'check',time(104));
  assert.equal(summarize(closed).open.length,0);
  assert.equal(summarize(closed).review.points.get('origin').checks[0].closed,true);
  assert.deepEqual(replay(closed),closed);
  const tampered=structuredClone(closed);
  tampered.events.at(-2).reading.layer=4;
  assert.throws(()=>replay(tampered),/sınırı aşan/);
  assert.throws(()=>append(passed,{...decision,followUpId:'origin'},'check',time(104)));
});
test('phase effectiveness refuses different protocols, limits, phase amounts, hours and superseded plans',()=>{
  const {time,next,repeat,passed,decision}=phaseHistory();
  const link=p=>append(p,decision,'check',time(104));
  for(const change of [{method:'other'},{band:'cream'}])
    assert.throws(()=>link(append(next,{...repeat,...change},'test',time(103))),/karşılaştırılabilir/);
  for(const change of [{type:'W/O'},{hours:24},{total:40},{temp:5},{limit:10},{limit:null},{oil:2},{water:3}]){
    const altered=append(next,{...repeat,reading:{...repeat.reading,...change}},'test',time(103));
    assert.throws(()=>link(altered),/karşılaştırılabilir/);
  }
  assert.throws(()=>link(append(passed,plan,'new-plan',time(104))),/karşılaştırılabilir/);
  const other=append(next,brief,'other',time(54));
  const sample2=append(other,{...sample,code:'N3',briefId:'other'},'n3',time(55));
  assert.throws(()=>link(append(sample2,{...repeat,sampleId:'n3'},'test',time(103))),/karşılaştırılabilir/);
});
test('phase effectiveness checks actual timestamps, failed repeat and external evidence separately',()=>{
  const {time,next,repeat,passed,decision}=phaseHistory();
  for(const phaseTiming of [null,{}, {...decision.phaseTiming,observedAt:time(101)},
    {...decision.phaseTiming,implementedAt:time(51)}, {...decision.phaseTiming,observedAt:time(104)},
    {...decision.phaseTiming,implementedAt:'bad'}]){
    assert.throws(()=>append(passed,{...decision,phaseTiming},'x',time(105)),/Uygulama/);
  }
  const early=append(next,repeat,'test',time(60));
  assert.throws(()=>append(early,decision,'x',time(105)),/karşılaştırılabilir/);
  assert.throws(()=>append(passed,decision,'x',time(102)),/karşılaştırılabilir/);
  assert.throws(()=>append(passed,{...decision,followUpId:''},'x',time(105)),/bağlantısı/);
  const failed=append(next,{...repeat,reading:{...repeat.reading,layer:8}},'test',time(103));
  assert.throws(()=>append(failed,decision,'x',time(105)),/sınırı aşan/);
  const stillOpen=append(failed,{...decision,effective:false},'x',time(105));
  assert.equal(summarize(stillOpen).open.length,1);
  assert.equal(summarize(stillOpen).review.pending,1);
  assert.throws(()=>append(stillOpen,decision,'z',time(106)),/faaliyet planı/);
});
