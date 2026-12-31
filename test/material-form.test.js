'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const RD=require('../public/rd-engine'),Material=require('../public/material-form');
// Synthetic sentences only. No company record, product name or measured value.
const pair=q=>{const i=RD.intent(q,'colorant');return [i.raw,i.inputForm||'',RD.targetOf(i)]};
const cases=[
 ['Siyah havuç ekstrakt tozu ile sıvı renklendirici üret','black_carrot','extract_powder','liquid'],
 ['Kara havuç ekstrakt tozundan sıvı renk preparatı hazırla','black_carrot','extract_powder','liquid'],
 ['Black carrot extract powder, make a liquid colour','black_carrot','extract_powder','liquid'],
 ['Use beetroot powder to make a liquid colorant','beet','powder','liquid'],
 ['Kırmızı pancar tozu ile kuru karışım renklendirici','beet','powder','dry_blend'],
 ['Siyah havuç ekstrakt tozu ile toz renklendirici üret','black_carrot','extract_powder','dry_blend'],
 ['Siyah havuç sıvı konsantresinden sprey kurutma toz renklendirici','black_carrot','liquid_concentrate','powder_sd'],
 ['Kırmızı pancar suyu konsantresi ile sıvı renklendirici','beet','liquid_concentrate','liquid'],
 ['Paprika oleoresin ile yağda çözünür renklendirici','paprika','oleoresin','anhydrous'],
 ['Siyah havuç konsantresi ile sıvı renklendirici','black_carrot','concentrate','liquid'],
 ['Siyah havuç ekstraktı ile sıvı renklendirici','black_carrot','extract','liquid']
];
for(const [q,...expected] of cases)test('input and product keep separate roles · '+q,()=>assert.deepEqual(pair(q),expected));

test('a request without a commercial form keeps the previous reading of the product form',()=>{
 for(const [q,form] of [['Siyah havuç sıvı renklendirici','liquid'],['Toz mor renklendirici','dry_blend'],['Sprey kurutma toz renklendirici','powder_sd'],['Mor renklendirici','']]){
  const i=RD.intent(q,'colorant');
  assert.equal(i.inputForm,undefined,q);assert.equal(RD.targetOf(i),form,q);assert.equal(RD.materialContext(i),null,q);assert.deepEqual(RD.materialStops(i),[],q);
 }
});
test('negation, spare parts, measurements and the customer food never become an input',()=>{
 for(const q of ['Siyah havuç ekstrakt tozu kullanmadan sıvı renklendirici','Siyah havuç ekstrakt tozu yerine sıvı renklendirici',
  'Siyah havuç sıvı renklendirici, ikame olarak pancar tozu','Siyah havuç sıvı renklendirici, ekstrakt tozunun nemini ölç'])
  assert.notEqual(RD.intent(q,'colorant').inputForm,'extract_powder',q);
 const swapped=RD.intent('Pancar tozu yerine siyah havuç ekstrakt tozu ile sıvı renklendirici','colorant');
 assert.equal(swapped.raw,'black_carrot');assert.ok(swapped.exclude.includes('beet'));
 assert.equal(RD.targetOf(RD.intent('Toz içecek için siyah havuç sıvı renklendirici','colorant')),'liquid');
});
test('two forms, a missing source and an unstated physical state stop with one concrete question',()=>{
 const two=RD.intent('Siyah havuç ekstrakt tozu veya sıvı konsantresi ile sıvı renklendirici','colorant');
 assert.deepEqual([...two.inputChoices].sort(),['extract_powder','liquid_concentrate']);
 assert.match(RD.materialStops(two).join(' '),/Tek bir ticari girdi formu/);
 assert.equal(RD.materialContext(two),null);
 const source=RD.intent('Ekstrakt tozu ile sıvı renklendirici üret','colorant');
 assert.match(RD.materialStops(source).join(' '),/pigment kaynağı/);
 const state=RD.intent('Siyah havuç ekstraktı ile sıvı renklendirici','colorant');
 assert.match(RD.materialStops(state).join(' '),/sıvı mı, toz mu/);
 for(const i of [two,source,state]){
  assert.ok(RD.materialQuestions(i).length<=3);
  assert.deepEqual(RD.localReport(i).report.formulations,[]);
 }
 // A dialogue about an existing pilot is not blocked by an open question.
 assert.deepEqual(RD.materialStops(state,'dialogue'),[]);
});
test('a liquid input cannot become a dry blend directly but explicit drying stays open',()=>{
 const direct=RD.intent('Siyah havuç sıvı konsantresinden kuru karışım hazırla','colorant');
 assert.match(RD.materialStops(direct).join(' '),/Kurutma yöntemini/);
 assert.deepEqual(RD.localReport(direct).report.formulations,[]);
 const dried=RD.localReport(RD.intent('Siyah havuç sıvı konsantresinden sprey kurutma toz renklendirici','colorant'));
 assert.ok(dried.report.formulations.length>=3);
 assert.ok(dried.report.formulations.every(f=>f.kind==='spray_feed'));
});
test('the correct candidate survives while another commercial form is eliminated with a reason',()=>{
 const right=RD.localReport(RD.intent('Siyah havuç sıvı konsantresi ile sıvı renklendirici üret','colorant'));
 assert.ok(right.report.formulations.length>=2&&right.report.formulations.length<=4);
 assert.ok(RD.rankedOptions(right).some(x=>x.selectable));assert.deepEqual(right.report.materialExcluded,[]);
 const dry=RD.localReport(RD.intent('Siyah havuç ekstrakt tozu ile toz renklendirici üret','colorant'));
 assert.ok(dry.report.formulations.length>=2);
 const wrong=RD.localReport(RD.intent('Siyah havuç ekstrakt tozu ile sıvı renklendirici üret','colorant'));
 assert.deepEqual(wrong.report.formulations,[]);assert.deepEqual(wrong.report.dosages,[]);
 assert.ok(wrong.report.materialExcluded.length&&wrong.report.materialExcluded.length<=4);
 for(const x of wrong.report.materialExcluded)assert.match(x.reason,/Beklenen girdi · Ekstrakt tozu/);
 assert.match(wrong.report.summary,/oranı veya dozu kullanılmadı/);
 // The experiment gives a method, never an invented dose or strength.
 for(const key of ['experiment','measure','stop','note'])assert.ok(wrong.report.materialPlan[key]);
 assert.doesNotMatch(Object.values(wrong.report.materialPlan).join(' '),/\d+(?:[.,]\d+)?\s*(?:%|g\b|mg)/);
});
test('row identity requires the source and the commercial form in the same row',()=>{
 const i=RD.intent('Siyah havuç ekstrakt tozu ile sıvı renklendirici üret','colorant');
 const f=(...rows)=>({kind:'colorant_preparation',targetPhase:'water',targetForm:'liquid_ws',rows:rows.map(([name,form])=>({name,form,pct:100/rows.length}))});
 assert.deepEqual(RD.inputIssues(f(['Siyah havuç antosiyanin','ekstrakt tozu'],['Su','sıvı']),i),[]);
 assert.deepEqual(RD.inputIssues(f(['Black carrot extract powder','powder'],['Water','liquid']),i),[]);
 for(const wrong of [
  f(['Siyah havuç sıvı konsantresi','sıvı'],['Su','sıvı']),
  f(['Siyah havuç antosiyanin','standart toz'],['Su','sıvı']),
  f(['Siyah havuç','bitkisel preparat'],['Maltodekstrin','ekstrakt tozu']),
  f(['Kırmızı lahana ekstrakt tozu','toz'],['Su','sıvı']),
  f(['Siyah havuç ekstrakt tozu','toz'],['Siyah havuç sıvı konsantresi','sıvı'])])assert.ok(RD.inputIssues(wrong,i).length);
 assert.match(RD.inputIssues({...f(['Siyah havuç ekstrakt tozu','toz'],['Maltodekstrin','toz']),targetPhase:'dry_blend'},i).join(' '),/toz aday/);
 assert.equal(RD.phaseAudit(f(['Siyah havuç sıvı konsantresi','sıvı'],['Su','sıvı']),i).ok,false);
});
test('explicit choices complete the text and expose a contradiction',()=>{
 const text=q=>RD.intent(q,'colorant');
 const open=RD.applyMaterial(text('Siyah havuç ekstraktı ile renklendirici'),{input:'extract_powder',output:'liquid'});
 assert.equal(open.inputForm,'extract_powder');assert.equal(RD.targetOf(open),'liquid');assert.deepEqual(RD.materialStops(open),[]);
 const clash=RD.applyMaterial(text('Siyah havuç ekstrakt tozu ile sıvı renklendirici'),{input:'liquid_concentrate'});
 assert.match(RD.materialStops(clash).join(' '),/seçilen ticari girdi farklı/);
 assert.match(RD.materialStops(clash,'dialogue').join(' '),/farklı/);
 assert.match(RD.materialStops(RD.applyMaterial(text('Siyah havuç ekstrakt tozu ile sıvı renklendirici'),{output:'dry_blend'})).join(' '),/hedef ürün farklı/);
 // A form without a named source is not enough to bind an identity.
 assert.ok(RD.applyMaterial(text('Mor renklendirici'),{input:'extract_powder'}).inputUnclear);
});
test('a revision keeps the form for the same source only',()=>{
 const prior=RD.intent('Siyah havuç ekstrakt tozu ile sıvı renklendirici','colorant');
 const view=(question,extra)=>RD.previewMaterial({question,manufacturingTarget:'colorant',followUp:true,priorIntent:{...prior,...extra}});
 const same=view('Biraz daha koyu olsun');
 assert.equal(same.inputForm,'extract_powder');assert.equal(RD.targetOf(same),'liquid');
 const changed=view('Kırmızı pancar ile yap');
 assert.equal(changed.raw,'beet');assert.equal(changed.inputForm,undefined);
 const narrowed=view('Sıvı konsantre ile yap');
 assert.equal(narrowed.raw,'black_carrot');assert.equal(narrowed.inputForm,'liquid_concentrate');
 // Records saved before the separation carry no form. They stay usable and unclaimed.
 const old=RD.previewMaterial({question:'Daha koyu',manufacturingTarget:'colorant',followUp:true,priorIntent:{target:'colorant',raw:'black_carrot',pigment:'anthocyanin',form:'auto'}});
 assert.equal(old.inputForm,undefined);assert.equal(RD.materialContext(old),null);assert.deepEqual(RD.materialStops(old),[]);
 const forged=RD.previewMaterial({question:'Daha koyu',manufacturingTarget:'colorant',followUp:true,priorIntent:{raw:'black_carrot',inputForm:'__proto__',otherInputs:[{raw:'x',form:'y'}],refusedForms:['z']}});
 assert.equal(forged.inputForm,undefined);assert.equal(forged.otherInputs,undefined);assert.equal(forged.refusedForms,undefined);
});
test('weighing preview converts a mass share only from two valid inputs',()=>{
 assert.deepEqual(RD.pilotMass(200,2.5),{inputG:5,balanceG:195});
 for(const args of [[200,null],[null,2.5],[0,2.5],[200,0],[200,101],[NaN,2],['200','2'],[Infinity,2]])assert.equal(RD.pilotMass(...args),null);
});
test('row reader ignores Object prototype names and long unknown text',()=>{
 assert.equal(Material.has('constructor'),false);assert.equal(Material.has('__proto__'),false);
 const start=Date.now();RD.intent('siyah havuç toz ekstrakt '.repeat(160),'colorant');RD.intent('a'.repeat(4000),'colorant');
 assert.ok(Date.now()-start<3000);
});
test('stock liquids sold as extract or concentrate match, while powders stay strict',()=>{
 const fit=(name,form)=>RD.stockCandidates({name,form,role:'pigment',phase:'water'}).map(x=>x.form+':'+x.fit);
 assert.ok(fit('Spirulina konsantresi','Sıvı konsantre').includes('Sıvı ekstrakt:candidate'));
 assert.ok(fit('Spirulina konsantresi','Sıvı konsantre').includes('Ekstrakt tozu:different'));
 assert.ok(fit('Kırmızı pancar tozu','Toz').every(x=>x.endsWith(':different')));
 const d=RD.localReport(RD.intent('Spirulina sprey kurutma parti 250 kg'));
 assert.equal(RD.autoDraft(d),0);
});
