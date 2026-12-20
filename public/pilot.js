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
   const normalized=words.map(v=>({yeşili:'yeşil',kırmızısı:'kırmızı',sarısı:'sarı',morumsu:'mor',morluğu:'mor',mavisi:'mavi',turuncusu:'turuncu',pembesi:'pembe',bordosu:'bordo'}[v]||v));
   const hits=normalized.filter((v,i)=>colors.includes(v)&&normalized.indexOf(v)===i&&
    !(v==='siyah'&&words[i+1]==='havuç')&&!(v==='kırmızı'&&['pancar','turp'].includes(words[i+1])));
   const matrix=a.clearSolution?'Berrak içecek':s.includes('tiramisu')?'Tiramisu':matrices.includes(a.matrix)?a.matrix:/toz/.test(s)?'Toz karışım':'Diğer';
   const family=input.family&&input.family!=='auto'?input.family:matrix==='Tiramisu'?(/kuru karış|tatlı/.test(s)?'seasoning':'flavour'):a.family;
   const phase=input.base||({Mayonez:'o_w','Ketçap':'water',Tiramisu:'dry_blend'}[matrix])||({oil_emulsion:'o_w',oil_from_water:'w_o',anhydrous:'oil',liquid:'water'}[a.pilotMode]||'');
   const targetForm=input.form&&input.form!=='auto'?input.form:(family==='colorant'&&matrix==='Mayonez'&&/yağ baz|oil based/.test(s))?'liquid_os':({Mayonez:'oil_emulsion','Ketçap':'liquid',Tiramisu:'dry_blend','Berrak içecek':'liquid'}[matrix]||'auto');
   return {targetForm,matrix,ph:a.ph??null,temp:a.temp??null,seconds:a.seconds??null,batchKg:a.batchKg??null,form,color:hits.join(' '),phase,family};
 }

 // Missing fields are completed ONLY for a named laboratory scenario. They
 // are never inferred measurements or a validated industrial heat treatment.
 const assumptionFields=['matrix','phase','targetForm','form','batchKg','ph','temp','seconds','color'];
 function prepare(original){
   const b={...original}, assumed=[];
   const fill=(k,v,missing)=>{if(missing){b[k]=v;assumed.push(k)}};
   if(b.family==='colorant'&&b.matrix==='Diğer'&&b.color){
     fill('matrix',b.phase==='oil'?'Susuz yağ':'Sulu faz',true);
   }
   if(b.matrix==='Diğer'||b.family==='other'||b.family==='extraction')return {brief:b,assumed};
   const phase={ 'Berrak içecek':'water','İçecek':'water','Bulanık içecek':'water','Sulu faz':'water','Süt matrisi':'dairy','Sütlü içecek':'dairy','UHT süt':'dairy','Dondurma':'dairy','Susuz yağ':'oil','Yağ fazı':'oil','Kuru karışım':'dry_blend','Toz karışım':'powder','Mayonez':'o_w','Ketçap':'water','Tiramisu':'dry_blend'}[b.matrix];
   fill('phase',phase,!b.phase&&!!phase);
   if(b.family==='colorant'&&!b.color){const c={Mayonez:'sarı',Ketçap:'kırmızı'}[b.matrix];fill('color',c,!!c);}
   const target={water:'liquid',oil:'anhydrous',o_w:'oil_emulsion',w_o:'oil_from_water',dairy:'liquid',powder:'powder_sd',dry_blend:'dry_blend'}[b.phase];
   fill('targetForm',target,b.targetForm==='auto'&&!!target);
   fill('form',b.phase==='oil'||b.targetForm==='liquid_os'?'Sıvı konsantre':b.phase==='dry_blend'||b.phase==='powder'?'Toz':'Ekstrakt',b.form==='Belirsiz');
   fill('batchKg',1,b.batchKg===null);
   if(b.matrix==='Berrak içecek'){
     fill('ph',3.2,b.ph===null);
     fill('temp',20,b.temp===null);
     fill('seconds',b.temp===20?1800:30,b.seconds===null);
   }
   return {brief:b,assumed};
 }
 function assumptionNotes(b,keys=[]){
   if(!Array.isArray(keys)||keys.length>assumptionFields.length||new Set(keys).size!==keys.length||keys.some(k=>!assumptionFields.includes(k)))throw Error('Varsayım alanı geçersiz.');
   const labels={matrix:'matris',phase:'faz',targetForm:'hedef form',form:'ticari form',batchKg:'parti (kg)',ph:'pH',temp:'sıcaklık (°C)',seconds:'süre (sn)',color:'renk'};
   const notes=keys.map(k=>'Pilot varsayımı · '+labels[k]+': '+b[k]+' (müşteri verisi değil).');
   if(b.matrix==='Berrak içecek'){
     if(keys.includes('ph'))notes.push('Asidik aromalı içecek pH 3,2 başlangıç senaryosu; mineral soda için gerçek pH ve pH 4–6 karşılaştırması. pH değişimi müşteri onayı gerektirir.');
     if(keys.includes('temp')||keys.includes('seconds'))notes.push('Laboratuvar renk/berraklık taraması; soğuk uygulama ve olası ısıl yük ayrı değerlendirilir. Bu süre/sıcaklık gıda güvenliği veya pastörizasyon reçetesi değildir.');
   }
   return notes;
 }
 // Conservative screen on known mismatches; not a stability or colour guarantee.
 function candidateIssues(b,rows){
   if(b.family!=='colorant')return [];
   const norm=s=>String(s||'').toLocaleLowerCase('tr').normalize('NFD').replace(/\p{M}/gu,'').replace(/ı/g,'i');
   const names=rows.map(r=>norm(r.name)).join(' '),forms=rows.map(r=>norm(r.form)).join(' '),color=norm(b.color);
   const purple=/(^|\s)(mor|lila)(\s|$)/.test(color),clear=b.matrix==='Berrak içecek';
   const warm=/paprika|oleoresin|beta[ -]?(karoten|carotene)|kurkumin|curcumin|lutein|annatto|riboflavin|aspir|safflower|karamel|caramel/;
   const oil=/oleoresin|yagda cozu|oil[ -]?soluble|yag bazli|oil based|oil phase|mct|aycicek yagi|sunflower oil|bitkisel yag|vegetable oil/;
   const blue=/spirulina|fikosiyanin|phycocyanin/;
   const issues=[];
   if(purple&&warm.test(names))issues.push('Mor/lila hedefiyle uyumsuz sıcak tonlu pigment içeriyor.');
   if(clear&&(oil.test(names)||oil.test(forms)||/suda dagil|water[ -]dispersible|emulsion|emulsiyon|w\/o|o\/w/.test(forms)||/paprika|beta[ -]?(karoten|carotene)|kurkumin|curcumin|lutein/.test(names)))issues.push('Berrak sulu hedef için yağlı/dağılabilir pigment sistemi elendi.');
   if(clear&&b.ph!==null&&b.ph<4.2&&blue.test(names))issues.push('Asidik berrak sistemde standart fikosiyanin riskli; bu pilot adayı elendi.');
   return issues;
 }

 function valid(b){
   return targetForms.includes(b.targetForm)&&matrices.includes(b.matrix)&&phases.includes(b.phase)&&families.includes(b.family)&&typeof b.color==='string'&&b.color.length<150&&(!b.color||b.color.split(' ').every(x=>colors.includes(x)));
 }
 function project(b,o,brief,id,assumed=[]){
   if(gaps(b).length||!valid(b)||candidateIssues(b,o?.rows||[]).length||!Number.isFinite(b.batchKg)||b.batchKg<=0||b.form==='Belirsiz'||b.matrix==='Diğer'||!o?.rows?.length||
     o.rows.some(r=>!r.name?.trim()||!r.role?.trim()||!Number.isFinite(r.pct)||r.pct<=0)||
     Math.abs(o.rows.reduce((s,r)=>s+r.pct,0)-100)>1e-7)throw Error('Kütle dengesi veya teknik veri eksik.');
   const food=['flavour','seasoning','sauce','beverage_powder'].includes(b.family);
   if(!food&&b.family!=='colorant')throw Error('Önce ürün ailesini seçin. Ekstraksiyon için kendi çalışma alanını kullanın.');
   const formula=o.rows.map(r=>({ingredient:r.name+' · '+r.form,function:r.role,percent:r.pct}));
   const steps=[o.equipment,o.process],checks=[o.test,o.criterion];
   return {source:food?'food-product':'technical-pilot',seconds:b.seconds,requestId:id,family:b.family,brief,batchKg:b.batchKg,targetPh:b.ph,processTemp:b.temp,
    productDesign:{productFamily:b.family,productType:o.title,targetApplication:b.matrix,targetBase:b.phase,targetColor:b.color,targetForm:b.targetForm,commercialForm:b.form,targetBatchKg:b.batchKg,feasibility:'Pilot doğrulaması gerekli'},
    selectedAlternative:{title:o.title,formula,processSteps:steps,processParameters:b.seconds==null?[]:[b.seconds+' sn'],criticalParameters:[o.risk],qualityChecks:checks},
    warnings:['Pilot taslağı · '+o.provider+' · '+o.reason,...assumptionNotes(b,assumed)],pilotAssumptions:assumptionNotes(b,assumed),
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
 const api={sameStudy,scale,estimate,gaps,summary,valid,project,design,prepare,assumptionNotes,candidateIssues};
 if(typeof module!=='undefined')module.exports=api;else root.Pilot=api;
})(globalThis);
