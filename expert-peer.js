'use strict';
// Two separate Responses calls see the same fixed first findings. Neither is a human approval.
const Decisions=require('./expert-decisions');
const special=['independent','coordinator'];
const clean=x=>typeof x==='string'&&x.length<=300&&!/[\u0000-\u001f]/.test(x)?x.trim():'';
const fold=s=>s.toLocaleLowerCase('tr-TR').replace(/[^\p{L}\p{N}]+/gu,'');
// Both reviewers see exactly the same set. Never allow a reviewer to
// nominate itself or suppress a role that raised an objection.
const baseline=['safety','formulation','process','quality','regulatory'];
function technical(rows){
 return rows.filter(x=>!special.includes(x.role));
}
function assignments(rows){
 const all=technical(rows);
 const ids=new Set([...baseline,...all.map(x=>x.role)]);
 return [...ids].flatMap(role=>{
  const row=all.find(x=>x.role===role&&x.status==='completed');
  if(!row)return [];
  return [{role,finding:row.findings[0],sourceIds:row.sourceIds}];
 });
}
function prompt(id){
 if(!special.includes(id))return '';
 const task=id==='independent'?
 'Her bir bulguyu bağımsız olarak yanlışlamaya çalış. Geçerli olduğu en dar koşulu veya itirazını belirt.':
 'Önceki bağımsız denetimin her itirazını değerlendir. Kabul veya değişiklik gerekçesini ve ayırt edici deneyi yaz. Duruşu kaldıramazsın.';
 return ' '+task+' Tek review içine checks dizisi ekle. focus içindeki HER role için tam bir kayıt ver. Şema {"role":"hedef rol","state":"test","reason":"özgül gerekçe","trial":"ölçülecek özellik ve karşılaştırma"}. state yalnız test, review veya hold. Her iki metin 8–300 karakter. Her birini mümkünse 100 karakterin altında tut. Her rol için ilk bulguyu ve yöntemi dikkate al. Kopya gerekçe kullanma. Bulguya özgü sınırları belirt. Ölçülmeyen değeri kesinleştirme.';
}
function extract(raw,targets){
 const list=Array.isArray(raw?.checks)?raw.checks:[];
 const ids=targets.map(t=>t.role);
 const bad=list.length!==ids.length||list.some(x=>!ids.includes(x?.role));
 const stop=list.some(x=>x?.state==='hold');
 const entries=[];
 for(const role of ids){
  const matches=list.filter(x=>x?.role===role);
  if(matches.length!==1)continue;
  const x=matches[0],reason=clean(x.reason),trial=clean(x.trial);
  if(!['test','review','hold'].includes(x.state)||Object.keys(x).some(k=>!['role','state','reason','trial'].includes(k))||
    fold(reason).length<8||fold(trial).length<8||fold(reason)===fold(trial))continue;
  entries.push({role,state:x.state,reason,trial});
 }
 const valid=entries.filter(x=>entries.filter(y=>fold(x.reason)===fold(y.reason)).length===1);
 return {checks:valid,invalid:bad||valid.length!==ids.length,stop};
}
function compare(rows,known){
 const decision=Decisions.compare(rows,known);
 const targets=assignments(rows),records=[];
 const selected=new Set([...baseline,...technical(rows).map(x=>x.role)]);
 const missing=[...selected].filter(id=>!targets.some(t=>t.role===id));
 for(const row of rows.filter(x=>x.unresolvedStop))
  decision.holds.push({roles:[row.role],reason:'Eksik veya mükerrer yanıtta duruş bildirildi.',next:'İlgili paneli ve duruş nedenini inceleyin.'});
 const gap=(role,reason)=>decision.gaps.push({role,reason});
 for(const role of missing)if(!decision.gaps.some(g=>g.role===role))gap(role,'İlk panelde incelemeye uygun bulgu eksik.');
 const seen=new Map();
 for(const row of rows.filter(x=>x.status==='completed')){
  const key=fold([...row.findings,...row.tests,row.limitations].join(' '));
  if(seen.has(key))gap(row.role,'Aynı bulgu, deney ve sınırlama birden fazla rolde tekrarlandı.');
  seen.set(key,row.role);
 }
 const peers=special.map(role=>rows.find(x=>x.role===role));
 for(const row of peers){
  if(row?.peer?.invalid)gap(row.role,'Eksik, kopya veya tanınmayan karşı inceleme çıkarıldı.');
  if(row?.peer?.stop&&!row.peer.checks.some(x=>x.state==='hold'))
   decision.holds.push({roles:[row.role],reason:'Eşleşmeyen bir duruş bildirildi.',next:'Duruşun kapsamını kontrol edin.'});
 }
 for(const target of targets){
  const steps=peers.map(x=>x?.peer?.checks.find(y=>y.role===target.role)||null);
  const [audit,reply]=steps;
  const echoed=audit&&reply&&fold(audit.reason)===fold(reply.reason);
  let state='test';
  if(!audit||!reply||echoed||steps.some(x=>x?.state==='review')){
   state='review';
   gap(target.role,echoed?'Denetim gerekçesi aynen tekrarlandı.':!audit||!reply?'Karşı inceleme tamamlanmadı.':'Ek inceleme istendi.');
  }
  steps.forEach((step,i)=>{
   if(!step)return;
   const roles=[target.role,special[i]];
   if(step.state==='hold'){
    state='hold';
    decision.holds.push({roles,reason:step.reason,next:step.trial});
   }
   // Keep punctuation in experiment parameters (e.g. 1,5 and 15).
   const same=decision.tests.find(x=>x.text===step.trial);
   if(same)same.roles=[...new Set([...same.roles,...roles])];
   else decision.tests.push({text:step.trial,roles});
  });
  records.push({...target,audit,reply,state});
 }
 const paired=records.filter(x=>x.audit&&x.reply).length;
 const incomplete=missing.length>0||paired!==records.length||peers.some(x=>!x?.peer||x.peer.invalid)||
  records.some(x=>x.audit&&x.reply&&fold(x.audit.reason)===fold(x.reply.reason));
 decision.peer={version:1,scope:'technical',requested:selected.size,missing,records,paired,incomplete};
 decision.state=decision.holds.length?'hold':decision.gaps.length||incomplete||!records.length?'review':'test';
 return decision;
}
module.exports={assignments,prompt,extract,compare};
