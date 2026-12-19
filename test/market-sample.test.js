
'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const P=require('../public/projects');
const M=require('../public/market-review');
const review={country:'Türkiye',category:'01',purpose:'Test',identity:'TEST',rule:'Üst sınır',unit:'mg/kg',basis:'Analit',
  source:'PRIVATE PREPARATION',assay:'5',dose:'0,12',sources:[{source:'PRIVATE EXTRA',assay:'8',dose:'0,05'}],
  limit:'100',checked:true,date:'2025-02-01',reference:'PRIVATE SOURCE',purity:true,label:true,allergen:true};
const note={category:'market',region:'TGK',material:'PRIVATE MATERIAL',review};
const brief={type:'brief',title:'Test',data:{product:'P',market:'Türkiye + AB',dosePct:0.13}};
const sample={type:'sample',briefId:'a',code:'S1',lot:'L1',owner:'QC',due:'2027-01-01',test:'pilot',acceptance:'Check'};
const ref={type:'reference',briefId:'a',note,owner:'QC'};
const link={type:'marketLink',sampleId:'b',referenceId:'r',owner:'QC',confirmed:true};
const base=P.append(P.append(P.append(null,brief,'a'),sample,'b'),ref,'r');
test('target scenario isolates a new primary dose while maintaining secondary contributions and density',()=>{
  const prior=JSON.stringify(review);
  const a=M.sampleAssessment(review,0.13);
  assert.match(a.lines.join(' '),/100 mg\/kg.*105 mg\/kg/);
  assert.ok(a.blocked);assert.match(a.warnings.join(' '),/farklı.*aşıldı/);
  const b=M.sampleAssessment({...review,unit:'mg/L',density:'1,2',limit:'120'},0.12);
  assert.match(b.lines.join(' '),/Tam sınırda · 120 mg\/L/);
  assert.equal(b.blocked,false);
  assert.equal(JSON.stringify(review),prior);
  const c=M.sampleAssessment(review,null);
  assert.match(c.warnings.join(' '),/talep dozu/i);
  assert.ok(!c.lines.join(' ').includes('Talep dozunda'));
});
test('do not project a numerical approval from an incomplete, banned, ambiguous or non-numeric rule',()=>{
  assert.match(M.sampleAssessment({...review,checked:false,purity:false},0.12).warnings.join(' '),/kaynak.*saflık/i);
  assert.match(M.sampleAssessment({...review,rule:'Yasak',checked:false},0.12).warnings.join(' '),/yasak/i);
  for(const rule of ['Quantum satis','GMP','Belirsiz']){
    const result=M.sampleAssessment({...review,rule},0.13);
    assert.doesNotMatch(result.lines.join(' '),/mg\/kg/);
    assert.ok(result.warnings.length>0);
  }
  assert.match(M.sampleAssessment(review,99.99).warnings.join(' '),/%100/);
});
test('market records are opt-in by sample, scoped, revocable and preserved in encrypted history',async()=>{
  const sheet=p=>P.technicalSheet(p,'a','b');
  const old=sheet(base);
  assert.doesNotMatch(old.text,/100 mg\/kg/);
  assert.equal(old.actions.find(a=>a.kind==='marketLink').kind,'marketLink');
  const p=P.append(base,link,'c');
  const result=sheet(p);
  assert.match(result.text,/TGK.*Türkiye.*01/);
  assert.match(result.text,/105 mg\/kg/);
  assert.match(result.text,/AB.*inceleme/);
  assert.doesNotMatch(result.text,/PRIVATE/);
  assert.throws(()=>P.append(p,link,'dupe'));
  assert.throws(()=>P.append(base,{...link,confirmed:false},'bad'));
  assert.throws(()=>P.append(base,{...link,referenceId:'b'},'bad'));
  const other=P.append(p,{...sample,code:'S2',lot:'L2'},'s');
  assert.doesNotMatch(P.technicalSheet(other,'a','s').text,/105 mg\/kg/);
  const cancel={type:'marketUnlink',linkId:'c',owner:'QA',reason:'Test'};
  assert.throws(()=>P.append(p,{...cancel,reason:''},'bad'));
  const end=P.append(p,cancel,'x');
  assert.throws(()=>P.append(end,cancel,'xx'));
  assert.doesNotMatch(sheet(end).text,/105 mg\/kg/);
  assert.equal(end.events.at(-2).referenceId,'r');
  const pw='synthetic-password';
  assert.deepEqual(await P.decrypt(await P.encrypt(end,pw),pw),end);
  const second=P.append(P.append(p,brief,'v2'),{...sample,code:'N',briefId:'v2'},'n');
  assert.throws(()=>P.append(second,{...link,sampleId:'n'},'wrong'));
});
test('multiple checked regions are displayed independently and old records replay unchanged',()=>{
  const eu=P.append(base,{...ref,note:{...note,region:'AB',review:{...review,country:'TEST',rule:'Yasak'}}},'eu');
  assert.deepEqual(P.replay(eu),eu);
  const p=P.append(P.append(eu,link,'c'),{...link,referenceId:'eu'},'d');
  const sheet=P.technicalSheet(p,'a','b');
  assert.match(sheet.text,/AB.*yasak/i);
  assert.doesNotMatch(sheet.text,/AB.*bağlı inceleme yok/);
  assert.deepEqual(P.replay(p),p);
});
