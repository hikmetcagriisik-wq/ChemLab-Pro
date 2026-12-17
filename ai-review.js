'use strict';

// Compare independently returned structured fields. Disagreement never becomes
// a fabricated average, and evidence is not sent on to another provider.
function compareAssessments(sources,candidates,alternatives,narratives){
  const findings=[],agreements=[],unknown=[],corrections=[];
  let blocked=false;
  const joint=sources.length===2;
  if(joint){
    const [a,b]=sources;
    const fields={
      productFamily:'Ürün ailesi',targetBase:'Faz',targetSolubility:'Çözünürlük',
      targetForm:'Ticari form',targetPh:'pH',targetTemp:'Sıcaklık',targetDosePct:'Doz',
      targetBatchKg:'Parti',feasibility:'Uygulanabilirlik'
    };
    for(const [key,label] of Object.entries(fields)){
      const values=[a,b].map(item=>item.productDesign?.[key]);
      if(values.some(v=>typeof v!=='number'&&typeof v!=='string'||!String(v).trim()||/^(unknown|auto|null)$/i.test(v))){
        unknown.push(label);continue;
      }
      const normalized=values.map(v=>String(v).trim().toLowerCase());
      if(normalized[0]===normalized[1])agreements.push(label);
      else{
        findings.push(label+' farklı · '+sources.map((s,i)=>s.provider+' '+String(values[i]).slice(0,70)).join(' / '));
        blocked=true;
      }
    }
    const pair=sources.map(source=>candidates.find(c=>c.source===source)?.recipe);
    if(pair.every(Boolean)){
      const [x,y]=pair;
      if(x.productFamily!==y.productFamily){findings.push('Reçete aileleri farklı.');blocked=true}
      const totals=pair.map(r=>r.validation.totalPercent);
      if(totals.some(t=>!Number.isFinite(t)||Math.abs(t-100)>1e-7)){
        findings.push('İki reçete de %100 kütle dengesini sağlamalı.');blocked=true;
      }else agreements.push('Kütle dengesi');
      const rows=pair.map(r=>r.ingredients.map(i=>JSON.stringify([i.name.trim().toLocaleLowerCase('tr-TR'),i.percent])).sort());
      if(JSON.stringify(rows[0])!==JSON.stringify(rows[1]))findings.push('Bileşen veya oranlar farklı. Pilot denemeleri ayrı planlayın.');
    }else if(pair.some(Boolean)){
      findings.push('Yalnız bir sağlayıcı yapılandırılmış reçete sundu.');blocked=true;
    }
    if(!agreements.length)corrections.push('Ortak teknik dayanak yetersiz. Kararı uzman incelemesine bırakın.');
  }
  for(const [i,source] of sources.entries()){
    if(source.productDesign?.feasibility==='not_recommended'||narratives[i]?.status==='blocked'){
      blocked=true;findings.push(source.provider+' için teknik engel saptandı.');
    }
  }
  if(alternatives.some(a=>a.technicalReview.status==='blocked'))findings.push('Teknik engelli alternatifler uygulanamaz.');
  if(blocked)corrections.push('Aktarım durduruldu. İhtilaflı koşulları ve kaynakları doğrulayın.');
  const status=blocked?'block':'review';
  const report=joint?[
    'ORTAK TEKNİK İNCELEME · GEMINI + OPENAI',
    'Örtüşen alanlar · '+(agreements.join(', ')||'yetersiz'),
    'Karşılaştırılamayan alanlar · '+(unknown.join(', ')||'yok'),
    ...findings,...corrections,
    blocked?'Sonuç · Ortak taslak uygulanamaz.':'Sonuç · Uzman incelemesi ve pilot doğrulama gerekir.',
    ...sources.map(s=>s.provider.toUpperCase()+'\n'+String(s.answer||'').slice(0,9000))
  ].join('\n\n'):null;
  return {mode:joint?'independent_comparison':'rule_only',provider:null,status,findings,corrections,agreements,unknown,report};
}
module.exports={compareAssessments};
