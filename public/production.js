'use strict';
(function(root){
  const families=new Set(['sauce','seasoning','beverage_powder']);
  function list(value){
    if(!Array.isArray(value))return [];
    return value.slice(0,40).map(v=>{
      if(typeof v==='string')return v.trim();
      if(!v||typeof v!=='object'||Array.isArray(v))return '';
      return Object.values(v).filter(x=>typeof x==='string').join(' · ');
    }).filter(Boolean);
  }
  const valid=(n,low,high)=>Number.isFinite(n)&&n>=low&&n<=high?n:null;
  function capture(r,rows,pigment,grade){
    if(!Array.isArray(rows)||!rows.length||rows.some(i=>!String(i?.name||'').trim()||
      !Number.isFinite(i.pct)||i.pct<0||i.pct>100)||
      Math.abs(rows.reduce((sum,row)=>sum+row.pct,0)-100)>1e-7)
      throw Error('Aktarım için geçerli bileşenler ve %100 toplam gerekir.');
    if((r.batchKg!=null&&valid(r.batchKg,1,50000)===null)||(r.targetPh!=null&&valid(r.targetPh,0,14)===null)||
        (r.processTemp!=null&&valid(r.processTemp,-60,250)===null))throw Error('Parti, pH veya sıcaklık aralığını kontrol edin.');
    return {pigment,grade,mode:r.mode,equipment:r.equipment,primaryKey:r.primaryKey,secondaryKey:r.secondaryKey,
      targetPh:r.targetPh??null,processTemp:r.processTemp??null,batchKg:r.batchKg??null,
      rows:rows.map(({name,fn,pct})=>({name,fn,pct})),at:new Date().toISOString()};
  }
  function describe(project){
    if(!project)return null;
    const family=project.family||project.productDesign?.productFamily;
    const x=project.source==='extraction'&&family!=='colorant'?project.extractionInputs:null;
    if(!x&&!families.has(family))return null;
    const food=!x&&project.productRecipe?.productFamily===family?project.productRecipe:null;
    const plan=x?project.extractionPlan:null;
    const kind=x?'Ekstraksiyon':family==='sauce'?'Sos':family==='seasoning'?'Kuru karışım':'Toz içecek';
    const title=String((x?x.targetExtract:food?.productName)||project.productDesign?.productType||kind);
    const kg=valid(x?x.rawKg:food?food.batchKg:project.batchKg,0.001,50000);
    const ph=valid(x?x.ph:project.targetPh,0,14);
    const temp=valid(x?x.temperatureC:project.processTemp,-60,250);
    const basis=x?'Kuru hammadde':food?.pilotInput?'Toplam giriş':'Parti';
    const conditions=[basis+' · '+(kg===null?'belirtilmedi':kg+' kg'),
      'pH '+(ph??'belirtilmedi'),temp===null?'Sıcaklık belirtilmedi':temp+' °C'].join(' · ');
    let steps=x?list(plan?.unitOperations):list(food?.processSteps);
    const checks=x?[...list(plan?.criticalControls),...list(plan?.qualityTests)]:[
      ...list(food?.criticalParameters),...list(food?.qualityChecks),...list(food?.allergenNotes),
      ...list(food?.regulatoryNotes),...list(food?.assumptions)];
    if(x&&!steps.length){
      steps=['Giriş lotunu ve kuru madde analizini doğrulayın. Eklenecek çözücü karışımını tartın.',
        'Pilot temas koşullarını ve kademe sayısını kaydedin. Ara akışları ayrı tanımlayın.',
        'Ekstrakt, posa ve varsa geri kazanım akışlarını ölçün. Giriş ve çıkışı aynı sınırda karşılaştırın.'];
      checks.push('Çözücü uygunluğu, belirteç analizi ve kalıntı belgesini doğrulayın. Ekipman seçimi için pilot veri gerekir.');
    }
    if(!steps.length)steps=['Bu proje için doğrulanmış proses adımı yok. Reçete ve ekipman koşullarını tamamlayın.'];
    return {kind,title,conditions,steps,checks,ph,temp,kg,food,plan,
      context:{family:x?'extraction':family,product:title,base:food?.targetBase||project.productDesign?.targetBase||'',
        ph,temp,batchKg:x?null:kg},
      question:[title,conditions,...checks].join(' · ').slice(0,2200)};
  }
  const api={describe,capture};
  if(typeof module!=='undefined')module.exports=api;
  else root.Production=api;
})(globalThis);

