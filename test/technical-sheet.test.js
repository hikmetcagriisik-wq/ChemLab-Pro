
'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {append,replay,technicalSheet,encrypt,decrypt}=require('../public/projects');
const {reconcile}=require('../public/project-sync');
const req={type:'brief',title:'PRIVATE TITLE',account:'PRIVATE ACCOUNT',data:{product:'A',ph:3.1,brief:'PRIVATE TEXT',allergens:'REQUEST',dosePct:0.12}};
const sample={type:'sample',briefId:'a',code:'N1',lot:'L1',test:'pilot',acceptance:'PRIVATE CRITERION',owner:'PRIVATE OWNER',due:'2027-01-01'};
const cert={type:'inspection',sampleId:'b',specId:'V1',certId:'C1',metric:'Nem',coaLot:'L1',specUnit:'%',labUnit:'%',
  specMethod:'M1',labMethod:'M1',low:'0',high:'4.5',measured:'4,1',date:'2026-10-01',owner:'PRIVATE OWNER'};
const spec={type:'specification',sampleId:'b',reference:'TDS-A',date:'2026-10-01',owner:'PRIVATE OWNER',
  properties:{appearance:'Amber',pack:'Pouch',storage:'Dry',allergen:'CHECK',unused:'PRIVATE PRICE'}};
function base(){
  const p=append(null,req,'a');
  return append(p,sample,'b');
}
const sheet=p=>technicalSheet(p,'a','b');
test('technical draft projects just one request and sample without internal notes',()=>{
  let p=append(base(),spec,'c');
  p=append(p,cert,'d');
  p=append(p,{type:'observation',sampleId:'b',date:cert.date,owner:'PRIVATE',method:'PRIVATE',result:'PRIVATE'},'e');
  p=append(p,{...req,data:{product:'OTHER'}},'f');
  p=append(p,{...sample,briefId:'f',code:'N2',lot:'L2'},'g');
  p=append(p,{...cert,sampleId:'g',coaLot:'L2',certId:'FOREIGN'},'h');
  const s=sheet(p);
  assert.match(s.text,/Talep #1.*N1.*L1/);
  for(const term of ['Amber','Pouch','C1','4,1','M1','TDS-A','0,12','3,1','REQUEST','CHECK'])assert.ok(s.text.includes(term),term);
  assert.doesNotMatch(JSON.stringify(s),/PRIVATE|OTHER|FOREIGN|L2/);
  assert.throws(()=>technicalSheet(p,'f','b'));
  assert.throws(()=>technicalSheet(p,'a','g'));
  assert.throws(()=>technicalSheet(p,'a','missing'));
});
test('specification updates are full versions, never silently carry unvalidated claims forward',async()=>{
  const initial=append(base(),spec,'c');
  const newer=append(initial,{...spec,previousId:'c',reference:'TDS-B',properties:{storage:'Cool'}},'d');
  assert.match(sheet(newer).text,/TDS-B/);
  assert.doesNotMatch(sheet(newer).text,/Amber|Pouch|TDS-A/);
  assert.ok(sheet(newer).warnings.length>0);
  assert.throws(()=>append(initial,{...spec,reference:'New'},'d'));
  assert.throws(()=>append(initial,{...spec,previousId:'c',date:'2026-09-30'},'d'));
  assert.throws(()=>append(initial,{...spec,previousId:'c'},'d'));
  assert.throws(()=>append(base(),{...spec,properties:{other:'private'}},'x'));
  assert.throws(()=>append(base(),{...spec,properties:{storage:'Test\nFake heading'}},'x'));
  const pw='synthetic-test-only';
  const restored=await decrypt(await encrypt(newer,pw),pw);
  assert.deepEqual(reconcile(initial,restored).pull,newer);
  assert.deepEqual(sheet(newer),sheet(replay(restored)));
  assert.doesNotMatch(JSON.stringify(restored),/PRIVATE PRICE/);
});
test('latest COA chain, missing evidence, contradictory records and quality flags are explicit',()=>{
  assert.match(sheet(base()).warnings.join(' '),/COA/);
  let p=append(base(),{...cert,measured:'6,8'},'c');
  assert.match(sheet(p).warnings.join(' '),/COA/);
  p=append(p,{...cert,certId:'C2',recheckOf:'c',reason:'PRIVATE'},'d');
  assert.match(sheet(p).text,/C2/);assert.doesNotMatch(sheet(p).text,/6,8|PRIVATE|C1/);
  const duplicate=append(p,{...cert,certId:'C3'},'e');
  assert.match(sheet(duplicate).warnings.join(' '),/birden fazla/);
  const mismatch=append(base(),{...cert,coaLot:'UNRELATED',measured:'3,89'},'f');
  assert.doesNotMatch(sheet(mismatch).text,/UNRELATED|3,89/);
});
test('a linked upstream issue warns without exposing its identity or disclosing internal evidence',()=>{
  let p=append(base(),{...sample,code:'OTHER',lot:'INPUT'},'s');
  p=append(p,{type:'issue',sampleId:'s',kind:'separation',finding:'PRIVATE',containment:'PRIVATE',owner:'QA',due:'2027-01-10'},'q');
  assert.doesNotMatch(sheet(p).warnings.join(' '),/uygunsuzluk/);
  p=append(p,{type:'consume',inputId:'s',sampleId:'b',kg:5,date:'2026-10-12',owner:'QA'},'link');
  assert.match(sheet(p).warnings.join(' '),/uygunsuzluk/);
  assert.doesNotMatch(sheet(p).text,/INPUT|OTHER|PRIVATE/);
  const unlinked=append(p,{type:'unlink',linkId:'link',reason:'Correction',owner:'QA'},'unlink');
  assert.doesNotMatch(sheet(unlinked).warnings.join(' '),/uygunsuzluk/);
});

test('measurements stay under the selected sample, preserve zeros and flag unresolved stability findings',()=>{
  let p=append(append(null,req,'a'),{...sample,minRetention:90},'b');
  const reading={type:'stability',sampleId:'b',day:0,lab:[50,-2,0],method:'D65',storage:'4 C',strength:100,owner:'PRIVATE',ph:3.5};
  p=append(p,reading,'s');
  p=append(p,{...reading,day:7,strength:80},'t');
  assert.match(sheet(p).text,/CIELAB 50 \/ -2 \/ 0 · pH 3,5/);
  assert.match(sheet(p).warnings.join(' '),/stabilite/);
  p=append(p,{...sample,code:'N2',lot:'L2'},'u');
  p=append(p,{...reading,sampleId:'u',method:'OTHER'},'v');
  const other=technicalSheet(p,'a','u');
  assert.doesNotMatch(sheet(p).text,/OTHER/);
  assert.doesNotMatch(other.text,/D65|PRIVATE|Gün 7|stabilite/);
});
test('specification versions cannot cross samples or be silently changed on merge',()=>{
  const p=append(base(),{...sample,code:'N2',lot:'L2'},'other');
  const left=append(p,spec,'left');
  assert.throws(()=>append(left,{...spec,sampleId:'other',previousId:'left'},'bad'));
  const right=append(p,{...spec,reference:'TDS-R'},'right');
  assert.throws(()=>reconcile(left,right),/Spesifikasyon sürümü değişti/);
  assert.throws(()=>reconcile(right,left),/Spesifikasyon sürümü değişti/);
});

test('technical draft links ready the right follow-up without disclosing a related lot',()=>{
  const kinds=p=>sheet(p).actions.map(t=>t.kind);
  let p=base();
  assert.deepEqual(kinds(p),['specification','inspection']);
  p=append(p,{...cert,measured:'8'},'out');
  assert.deepEqual(kinds(p),['specification','recheck']);
  assert.equal(sheet(p).actions[1].id,'out');
  p=append(p,{...cert,certId:'C2',recheckOf:'out',reason:'Repeat'},'again');
  assert.deepEqual(kinds(p),['specification']);
  p=append(p,{type:'issue',sampleId:'b',kind:'separation',finding:'PRIVATE',containment:'PRIVATE',owner:'QA',due:'2027-01-10'},'issue');
  assert.ok(kinds(p).includes('plan'));
  p=append(p,{...sample,code:'ANOTHER',lot:'L1'},'other');
  p=append(p,{type:'issue',sampleId:'other',kind:'separation',finding:'PRIVATE',containment:'PRIVATE',owner:'QA',due:'2027-01-10'},'SECRET');
  assert.ok(kinds(p).includes('trace'));
  assert.doesNotMatch(JSON.stringify(sheet(p)),/PRIVATE|SECRET|ANOTHER/);
});
test('a complete specification removes the document prompt without granting quality approval',()=>{
  const properties=Object.fromEntries(Object.keys(require('../public/projects').specLabels).map(k=>[k,'Documented']));
  const p=append(append(base(),{...spec,properties},'spec'),cert,'pass');
  assert.deepEqual(sheet(p).actions,[]);
  assert.match(sheet(p).text,/yetkili doğrulaması gerekir/);
});
