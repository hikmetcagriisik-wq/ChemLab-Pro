'use strict';
const {createHmac,randomBytes}=require('node:crypto');
const {commercialForm,evidenceSheet}=require('./archive-profile');
const {topics,gradeTerms}=require('./technical-context');

// Only this public, static checklist can enter a provider prompt. An archive match
// prioritizes checks, not an ingredient, recipe, process setting or dose.
const rules=[
  ['pigment','emulsifier','Faz yönü, pigmentin ticari formu, damlacık dağılımı ve ayrışmayı pilotta doğrulayın.'],
  ['pigment','acid','pH değişiminde renk tonunu ve bekleme sonrası renk kaybını ölçün.'],
  ['pigment','antioxidant','Işık ve oksijen etkisini kontrol numunesiyle karşılaştırın.'],
  ['pigment','carrier','Taşıyıcı ile pigmentin çözünürlük veya dispersiyon davranışını hedef matriste karşılaştırın.'],
  ['stabilizer','carrier','Hidrasyon sırası, topaklanma ve bekleme sonrası viskoziteyi izleyin.'],
  ['flavour','sweetener','Tatlılık ve aroma dengesini son üründe kör karşılaştırmayla inceleyin.'],
  ['seasoning','flavour','Aroma dağılımı ve karışım homojenliğini farklı numune noktalarında kontrol edin.'],
  ['acid','preservative','pH, yasal kullanım koşulları ve etkinlik için ayrı doğrulama planlayın.']
];
const pigments=new Set(['black carrot','anthocyanin','red beet','paprika','beta carotene','curcumin',
  'spirulina','chlorophyll','annatto','safflower','lutein','caramel','E150a','E150b','E150c','E150d','riboflavin',
  'lycopene']);
const anchors=new Set([...pigments,'maltodextrin','PGPR','polysorbate 80','MCT','ascorbic acid','citric acid','sugar','coffee',
  'cocoa','garlic','thyme','flavour']);
const isClass=t=>/^E150[abcd]$/.test(t);
function targetsFor(query){
  const terms=topics(query);
  // A named class already identifies the caramel. Do not require the generic name twice.
  return terms.some(isClass)?terms.filter(t=>t!=='caramel'):terms;
}
function caramelClassFor(query){return topics(query).find(isClass)}
function requestedForm(query,selection){
  const targets=targetsFor(query).filter(t=>pigments.has(t));
  if(targets.filter(isClass).length>1)return 'ambiguous';
  if(selection!==undefined&&selection!=='auto'){
    return targets.length===1&&gradeTerms.has(selection)?selection:'ambiguous';
  }
  return targets.length?commercialForm(query):'';
}
function matching(query,results,form=requestedForm(query)){
  const wanted=targetsFor(query).filter(t=>anchors.has(t));
  const code=wanted.find(isClass);
  if(!wanted.length||form==='ambiguous')return [];
  const found=[];
  for(const item of results){
    const parsed=evidenceSheet(item);
    if(!parsed||!wanted.every(t=>parsed.ingredients.includes(t)))continue;
    if(code&&(!parsed.grades.some(g=>g.terms.includes(code))||
      parsed.ingredients.some(t=>isClass(t)&&t!==code)))continue;
    if(form&&!wanted.filter(t=>pigments.has(t)).every(t=>
      parsed.grades.some(g=>g.terms.includes(t)&&g.form===form)))continue;
    found.push({item,parsed});
  }
  return found;
}
function createEvidenceStore(now=Date.now){
  const records=new Map();
  function describe(query,results,secret,form=requestedForm(query)){
    const matches=matching(query,results,form);
    const checks=[];
    for(const [a,b,text] of rules){
      const patterns=new Set(matches.filter(({parsed:p})=>p.bins[a]&&p.bins[b]).map(({parsed:p})=>p.key));
      if(patterns.size>=3)checks.push(text);
    }
    if(!checks.length)return null;
    const required=targetsFor(query).filter(t=>anchors.has(t));
    const keys=[...new Set(matches.map(({parsed})=>parsed.key))].sort();
    const digest=createHmac('sha256',secret).update(JSON.stringify([required,form,keys,checks])).digest('hex');
    const ref='AG-'+[...digest.slice(0,20)].map(c=>'ABCDEFGHIJKLMNOP'[parseInt(c,16)]).join('');
    const expires=now()+900000;
    if(records.size>=128)records.delete(records.keys().next().value);
    const ticket=[...randomBytes(16).toString('hex')].map(c=>'ABCDEFGHIJKLMNOP'[parseInt(c,16)]).join('');
    records.set(ticket,{required,form,checks,expires});
    return {ref,checks,ticket};
  }
  function resolve(ticket,question,context){
    const record=records.get(ticket);
    records.delete(ticket);
    if(!record||record.expires<=now())return null;
    if(record.required.some(t=>pigments.has(t))&&record.form!==commercialForm(question))return null;
    const selected=targetsFor(question).filter(t=>anchors.has(t));
    const available=new Set(selected.length?selected:Object.values(context).flatMap(s=>s?.terms||[]));
    const code=record.required.find(isClass);
    if(code&&[...available].some(t=>isClass(t)&&t!==code))return null;
    return record.required.every(t=>available.has(t))?record.checks.slice():null;
  }
  return {describe,resolve};
}
module.exports={requestedForm,matching,createEvidenceStore,caramelClassFor};

