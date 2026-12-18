'use strict';

function signature(value){
  if(Array.isArray(value))return '['+value.map(signature).join(',')+']';
  if(value&&typeof value==='object')return '{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+signature(value[k])).join(',')+'}';
  return JSON.stringify(typeof value==='string'?value.trim().toLowerCase().replace(/\u0307/g,''):value);
}
function recipeKey(recipe){
  return signature([recipe.productFamily,recipe.ingredients.map(i=>signature([i.name,i.percent])).sort(),
    recipe.processSteps,recipe.processParameters,recipe.criticalParameters,recipe.allergenNotes]);
}
function alternativeKey(alt){
  return signature([alt.primaryKey,alt.secondaryKey,alt.mode,alt.specificForm,alt.solubilityForm,
    alt.phaseSystem,alt.dosePct,alt.blendPct,alt.emulsifier,alt.preservative,alt.equipment,
    alt.formula.map(row=>signature([row?.ingredient,row?.percent])).sort()]);
}
function sameSet(a,b){
  return JSON.stringify([...new Set(a)].sort())===JSON.stringify([...new Set(b)].sort());
}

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
      const missing=values.map(v=>typeof v!=='number'&&typeof v!=='string'||!String(v).trim()||/^(unknown|auto|null)$/i.test(String(v).trim()));
      if(missing.some(Boolean)){
        unknown.push(label);
        if(!missing.every(Boolean)){
          findings.push(label+' yalnız tek sağlayıcıda belirtilmiş.');blocked=true;
        }
        continue;
      }
      const normalized=values.map(v=>String(v).trim().toLowerCase());
      if(normalized[0]===normalized[1])agreements.push(label);
      else{
        findings.push(label+' farklı · '+sources.map((s,i)=>s.provider+' '+String(values[i]).slice(0,70)).join(' / '));
        blocked=true;
      }
    }
    const groups=sources.map(source=>candidates.filter(c=>c.source===source).map(c=>c.recipe));
    const recipes=groups.flat();
    if(recipes.length){
      if(groups.some(list=>!list.length)){
        findings.push('Yalnız bir sağlayıcı yapılandırılmış reçete sundu.');blocked=true;
      }
      if(recipes.some(r=>r.validation.status!=='balanced_draft'||!Number.isFinite(r.validation.totalPercent)||
        Math.abs(r.validation.totalPercent-100)>1e-7)){
        findings.push('Tüm reçeteler geçerli ve %100 dengeli olmalı.');blocked=true;
      }else agreements.push('Kütle dengesi');
      if(!sameSet(...groups.map(list=>list.map(recipeKey)))){
        findings.push('Bileşen, oran, proses sırası, parametre veya alerjen notları bire bir eşleşmedi. Pilotları ayrı inceleyin.');
        blocked=true;
      }else agreements.push('Reçete bileşimi ve kayıtlı kontrol parametreleri');
    }
    if(!sameSet(...sources.map(s=>(s.pilotOptions||[]).map(alternativeKey)))){
      findings.push('Pigment, form, dozaj veya proses seçenekleri eşleşmiyor.');blocked=true;
    }
    if(sources.some(s=>s.extractionPlan)&&signature(a.extractionPlan)!==signature(b.extractionPlan)){
      findings.push('Ekstraksiyon planları bire bir eşleşmedi. Kademeleri ve kütle dengesini ayrı inceleyin.');blocked=true;
    }
    if(sources.some(s=>s.productDesign)&&sources.some(s=>!s.productDesign)){
      findings.push('Ürün tasarımı yalnız tek kaynaktan geldi.');blocked=true;
    }
    if(!agreements.length){
      corrections.push('Ortak teknik dayanak yetersiz. Kararı uzman incelemesine bırakın.');
      if(sources.some(s=>s.productDesign))blocked=true;
    }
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
module.exports={compareAssessments,recipeKey,alternativeKey};
