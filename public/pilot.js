'use strict';
(function(root){
 const colors=['mor','kırmızı','sarı','yeşil','mavi','turuncu','pembe','bordo','kahverengi','siyah','beyaz','lila','turkuaz'];
 const matrices=['Berrak içecek','Tiramisu','Mayonez','Ketçap','Toz karışım','Emülsiyon','Diğer','Susuz yağ','Dondurma','UHT süt','Sütlü içecek','Süt matrisi','Sos','Bulanık içecek','Aroma sistemi','Kuru karışım','Yağ fazı','Şekerleme','Fırıncılık','İçecek','Sulu faz'];
 const targetForms=['auto','dry_blend','liquid','liquid_ws','liquid_os','anhydrous','water_dispersible','powder_sd','oil_emulsion','oil_from_water','micellar','encapsulated'];
 const phases=['','water','oil','o_w','w_o','powder','dairy','protein','dry_blend','other'];
 const families=['colorant','seasoning','sauce','beverage_powder','flavour','other','extraction'];
 function summary(input,a,form){
   const s=[input.brief,input.matrix].join(' ').toLocaleLowerCase('tr').normalize('NFC');
   const words=(input.color||s).toLocaleLowerCase('tr').split(/[^a-zçğıöşü]+/);
   const hits=words.filter((v,i)=>colors.includes(v)&&words.indexOf(v)===i&&
    !(v==='siyah'&&words[i+1]==='havuç')&&!(v==='kırmızı'&&['pancar','turp'].includes(words[i+1])));
   const matrix=a.clearSolution?'Berrak içecek':s.includes('tiramisu')?'Tiramisu':matrices.includes(a.matrix)?a.matrix:/toz/.test(s)?'Toz karışım':'Diğer';
   const family=input.family&&input.family!=='auto'?input.family:matrix==='Tiramisu'?(/kuru karış|tatlı/.test(s)?'seasoning':'flavour'):a.family;
   const phase=input.base||({Mayonez:'o_w','Ketçap':'water',Tiramisu:'dry_blend'}[matrix])||({oil_emulsion:'o_w',oil_from_water:'w_o',anhydrous:'oil',liquid:'water'}[a.pilotMode]||'');
   const targetForm=input.form&&input.form!=='auto'?input.form:({Mayonez:'oil_emulsion','Ketçap':'liquid',Tiramisu:'dry_blend','Berrak içecek':'liquid'}[matrix]||'auto');
   return {targetForm,matrix,ph:a.ph??null,temp:a.temp??null,seconds:a.seconds??null,batchKg:a.batchKg??null,form,color:hits.join(' '),phase,family};
 }
 function valid(b){
   return targetForms.includes(b.targetForm)&&matrices.includes(b.matrix)&&phases.includes(b.phase)&&families.includes(b.family)&&typeof b.color==='string'&&b.color.length<150&&(!b.color||b.color.split(' ').every(x=>colors.includes(x)));
 }
 function project(b,o,brief,id){
   if(gaps(b).length||!valid(b)||!Number.isFinite(b.batchKg)||b.batchKg<=0||b.form==='Belirsiz'||b.matrix==='Diğer'||!o?.rows?.length||
     o.rows.some(r=>!r.name?.trim()||!r.role?.trim()||!Number.isFinite(r.pct)||r.pct<=0)||
     Math.abs(o.rows.reduce((s,r)=>s+r.pct,0)-100)>1e-7)throw Error('Kütle dengesi veya teknik veri eksik.');
   const food=['flavour','seasoning','sauce','beverage_powder'].includes(b.family);
   if(!food&&b.family!=='colorant')throw Error('Önce ürün ailesini seçin. Ekstraksiyon için kendi çalışma alanını kullanın.');
   const formula=o.rows.map(r=>({ingredient:r.name+' · '+r.form,function:r.role,percent:r.pct}));
   const steps=[o.equipment,o.process],checks=[o.test,o.criterion];
   return {source:food?'food-product':'technical-pilot',seconds:b.seconds,requestId:id,family:b.family,brief,batchKg:b.batchKg,targetPh:b.ph,processTemp:b.temp,
    productDesign:{productFamily:b.family,productType:o.title,targetApplication:b.matrix,targetBase:b.phase,targetColor:b.color,targetForm:b.targetForm,commercialForm:b.form,targetBatchKg:b.batchKg,feasibility:'Pilot doğrulaması gerekli'},
    selectedAlternative:{title:o.title,formula,processSteps:steps,processParameters:b.seconds==null?[]:[b.seconds+' sn'],criticalParameters:[o.risk],qualityChecks:checks},
    warnings:['Pilot taslağı · '+o.provider+' · '+o.reason],
    productRecipe:food?{productName:o.title,productFamily:b.family,batchKg:b.batchKg,ingredients:formula.map(r=>({...r,name:r.ingredient})),processSteps:steps,criticalParameters:[o.risk],qualityChecks:checks,formulaStatus:'draft'}:null};
 }
 function design(bounds){
   if(bounds.length!==3||bounds.some(([lo,hi])=>!Number.isFinite(lo)||!Number.isFinite(hi)||lo>=hi))throw Error('Her faktör için iki farklı sınır girin.');
   const rows=Array.from({length:8},(_,i)=>bounds.map((b,j)=>b[(i>>j)&1]));
   for(let i=0;i<3;i++)rows.push(bounds.map(([a,b])=>Number(((a+b)/2).toPrecision(10))));
   for(let i=rows.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));[rows[i],rows[j]]=[rows[j],rows[i]];
   }
   return rows;
 }
 function gaps(b){
   const items=[];
   if(b.form==='Belirsiz')items.push('Ticari form nedir?');
   if(!b.batchKg)items.push('Parti kaç kg?');
   if(b.matrix==='Diğer'||b.family==='other')items.push('Ürün ailesi ve matris nedir?');
   if(b.family==='colorant'&&!b.color)items.push('Hedef renk nedir?');
   if(b.matrix==='Berrak içecek'&&[b.ph,b.temp,b.seconds].includes(null))items.push('pH, sıcaklık ve süre nedir?');
   if(b.matrix==='Berrak içecek'&&(b.form==='Oleoresin'||['oil','w_o'].includes(b.phase)))items.push('Berraklık ve faz uyumunu doğrulayın.');
   if(b.targetForm==='anhydrous'&&(b.ph!==null||b.phase==='water')||b.targetForm==='oil_emulsion'&&b.phase==='w_o'||b.targetForm==='oil_from_water'&&b.phase==='o_w')items.push('Hedef form ve sürekli faz çelişiyor.');
   if(b.matrix==='Mayonez'&&b.phase!=='o_w'||b.matrix==='Ketçap'&&b.phase!=='water')items.push('Sürekli fazı doğrulayın.');
   return items.slice(0,3);
 }
 // Compare only matched process conditions. No shelf-life extrapolation.
 function sameStudy(a,b){
   return ['matrix','family','targetForm','color','phase','form','ph','temp','seconds'].every(k=>a[k]===b[k]);
 }
 function scale(rows,kg){
   if(!Number.isFinite(kg)||kg<0.001||kg>50000||!Array.isArray(rows)||!rows.length||
      rows.some(r=>!Number.isFinite(r.pct)||r.pct<=0||r.pct>100)||
      Math.abs(rows.reduce((n,r)=>n+r.pct,0)-100)>1e-7)throw Error('Geçersiz parti veya yüzde dengesi.');
   return rows.map(r=>({...r,grams:Number((kg*10*r.pct).toFixed(6))}));
 }
 function estimate(values,x){
   if(!Number.isFinite(x)||x<0||x>100||values.length<2)return null;
   const points=[...values].sort((a,b)=>a.dose-b.dose);
   if(points.some((v,i)=>!Number.isFinite(v.dose)||v.dose<0||v.dose>100||
    !Number.isFinite(v.delta)||v.delta<0||(i&&v.dose===points[i-1].dose)))return null;
   const pos=points.findIndex(v=>v.dose>=x);
   if(pos<0||points[pos].dose===x||!pos)return null;
   const a=points[pos-1],b=points[pos];
   return a.delta+(x-a.dose)*(b.delta-a.delta)/(b.dose-a.dose);
 }
 const api={sameStudy,scale,estimate,gaps,summary,valid,project,design};
 if(typeof module!=='undefined')module.exports=api;else root.Pilot=api;
})(globalThis);
