'use strict';
(function(root){
  const families=new Set(['sauce','seasoning','beverage_powder','flavour']);
  function list(value){
    if(!Array.isArray(value))return [];
    return value.slice(0,40).map(v=>{
      if(typeof v==='string')return v.trim();
      if(!v||typeof v!=='object'||Array.isArray(v))return '';
      return Object.values(v).filter(x=>typeof x==='string').join(' · ');
    }).filter(Boolean);
  }
  const valid=(n,low,high)=>Number.isFinite(n)&&n>=low&&n<=high?n:null;
  // Only use structured grade data. A family name does not certify a commercial preparation.
  function heatLimits(input){
    if(input==null)return null;
    const {maxC,maxSeconds,reference}=input;
    if(!Number.isFinite(maxC)||maxC<=0||maxC>250||!Number.isFinite(maxSeconds)||maxSeconds<=0||maxSeconds>864000||
      typeof reference!=='string'||!reference.trim()||reference.length>64)
      throw Error('Isıl sınır için belge kodu, pozitif sıcaklık (en çok 250 °C) ve süre (en çok 864000 sn) birlikte gerekir.');
    return {maxC,maxSeconds,reference:reference.trim()};
  }
  function matrixReview(r,plan){
    const blocks=[],checks=[];
    const seconds=r.holdSeconds===undefined?plan?.seconds:r.holdSeconds;
    if(Number.isFinite(plan?.seconds)&&seconds!==plan.seconds)
      blocks.push('Bekletme süresi talepteki '+plan.seconds+' sn ile farklı. Talebi veya süreyi güncelleyin.');
    if(seconds!=null&&(!Number.isFinite(seconds)||seconds<=0||seconds>864000))
      blocks.push('Isıl işlem süresini saniye olarak kontrol edin.');
    if(!r.aiFormulaOverride?.length){
      for(const [label,key,g] of [['A',r.primaryKey,r.primaryGrade],['B',r.secondaryKey,r.secondaryGrade]]){
        if(!key||key==='none'||g?.pigment!==key)continue;
        if(g.heat==null){
          if(plan?.uhtMilk)checks.push(label+' · Preparatın belgeli sıcaklık ve süre sınırları eksik. Yalnız pilot planlama.');
          continue;
        }
        let heat;
        try{heat=heatLimits(g.heat)}catch(e){blocks.push(label+' · '+e.message);continue}
        if(!Number.isFinite(r.processTemp)||!Number.isFinite(seconds)){
          blocks.push(label+' · Preparat sınırı kontrolü için ürün sıcaklığı ve bekletme süresi girin.');continue;
        }
        if(r.processTemp>heat.maxC)blocks.push(label+' · Preparat sıcaklık üst sınırı aşıldı.');
        if(seconds>heat.maxSeconds)blocks.push(label+' · Preparat süre üst sınırı aşıldı.');
        checks.push(label+' · Ürün '+r.processTemp+' °C / '+seconds+' sn · Kayıtlı üst sınırlar '+heat.maxC+' °C / '+heat.maxSeconds+' sn. Matris ve belge kapsamını doğrulayın.');
      }
    }
    if(!plan?.uhtMilk&&!plan?.pistachioGreen)return {blocks,checks};
    const keys=[r.primaryKey,r.secondaryKey].filter(k=>k&&k!=='none');
    if(plan.uhtMilk){
      if(!Number.isFinite(r.processTemp)||r.processTemp<=0||!Number.isFinite(seconds)||seconds<=0)
        blocks.push('UHT süt için ürün sıcaklığını ve ısıl işlem süresini talepte belirtin.');
      if(!Number.isFinite(r.targetPh)||r.targetPh<0||r.targetPh>14)
        blocks.push('Süt matrisinin pH değerini doğrulayın.');
      if(r.clearSolution&&r.mode==='liquid')checks.push('Berraklık şartı yalnız preparata uygulanır. Sütte homojenlik ve çökelmeyi ayrıca inceleyin.');
      checks.push('UHT süt pilotu · Onaylı hat koşullarında renk retansiyonu, protein çökelmesi ve yüzey halkasını kontrol numunesiyle karşılaştırın. Bu plan ısıl proses onayı sağlamaz.');
    }
    if(plan.pistachioGreen){
      if(plan.missing?.includes('Yeşil hedef için uygulama fazı'))blocks.push('Antep fıstığı yeşili için uygulama fazını talepte netleştirin.');
      checks.push('Antep fıstığı yeşili · Aynı bazda tekli pigment ve karışım denemeleriyle hedef a* ve b* farklarını, ışık etkisini ve faz uyumunu kontrol edin.');
    }
    if(!keys.length||r.aiFormulaOverride?.length)blocks.push('Pilot için her pigmenti ticari formuyla seçin.');
    const yellow=keys.some(k=>['betaCarotene','curcumin','safflower','riboflavin','lutein','annatto'].includes(k));
    if(plan.uhtMilk&&plan.yellow&&!yellow)
      blocks.push('Sarı hedef için sarı bir aday seçin veya hedefi güncelleyin.');
    if(plan.pistachioGreen&&!keys.includes('chlorophyll')&&!(yellow&&keys.includes('phycocyanin')))
      blocks.push('Yeşil hedef için uygun yeşil preparatı veya sarı ve mavi adayları birlikte inceleyin.');
    for(const [label,key,g] of [['A',r.primaryKey,r.primaryGrade],['B',r.secondaryKey,r.secondaryGrade]]){
      if(!key||key==='none')continue;
      if(g?.pigment!==key||!['liquid_concentrate','extract','extract_powder','standard_powder','emulsion','oleoresin'].includes(g.commercialForm)||
        !['water_soluble','water_dispersible','oil_soluble','emulsion','insoluble'].includes(g.solubility)){
        blocks.push(label+' · Ticari formu ve faz davranışını seçin.');continue;
      }
      if(plan.uhtMilk&&r.mode==='liquid'&&['oil_soluble','insoluble'].includes(g.solubility))
        blocks.push(label+' · Sulu süt pilotunda doğrudan çözünme varsaymayın. Uyumlu dispersiyon veya O/W hazırlığını değerlendirin.');
    }
    return {blocks,checks};
  }
  function compatibility(r){
    const blocks=[],checks=[];
    if(r.buffer==='potassium_carb'&&r.bufferPct>0)blocks.push('Eski alkali kaydı belirsiz. Potasyum karbonat veya hidroksit kimliğini ve miktarını doğrulayın.');
    if(r.buffer==='koh'&&r.bufferPct>0)checks.push('KOH için stok kimliği, saflık, titrasyon, güvenlik bilgi formu ve yetkili incelemesi gerekli.');
    const oil=r.mode==='anhydrous';
    const clear=r.mode==='liquid'&&r.clearSolution===true;
    if(r.aiFormulaOverride?.length){
      if(oil||clear)blocks.push('Özel satırların fazı belirsiz. Kısıtlı pilot için bileşenleri ticari formlarıyla seçin.');
      else checks.push('Özel reçetenin her satırı için çözünürlük ve faz teyidi gerekli.');
      return {blocks,checks};
    }
    if(clear){
      if(!Number.isFinite(r.targetPh)||r.targetPh<2||r.targetPh>9)blocks.push('Berrak çözelti için geçerli hedef pH girin.');
      checks.push('Hedef dozda bulanıklık, çökelme ve renk farkını işlemden önce ve sonra, ardından raf ömrü boyunca ölçün.');
    }
    if(oil){
      if(!['mct_oil','sunflower_ho','rapeseed_oil'].includes(r.carrier))blocks.push('Susuz pilot için yağ taşıyıcısı seçin.');
      if(r.bufferPct>0||r.emulsifierPct>0||(r.preservativePct>0&&!['tocobiol_60','tocobiol_80','ascorbyl_palmitate','rosemary_e392'].includes(r.preservative)))
        blocks.push('Tek fazlı pilot için tamponu, emülgatörü ve yağ uyumu belirsiz katkıları gözden geçirin.');
      checks.push('Her lotta artık nemi ve yağda çözünmeyi doğrulayın. Oksidasyon, çökelti ve soğukta kristallenmeyi izleyin.');
    }
    if(r.secondaryKey&&r.secondaryKey!=='none'&&(!Number.isFinite(r.blendPct)||r.blendPct<50||r.blendPct>=100))
      blocks.push('İki pigment için A payı %50 ile %100 arasında olmalı. B kullanılmayacaksa seçimi kaldırın.');
    for(const [label,key,selected] of [['A',r.primaryKey,r.primaryGrade],['B',r.secondaryKey,r.secondaryGrade]]){
      if(!key||key==='none')continue;
      const grade=selected?.pigment===key?selected:null;
      const phase=grade?.solubility;
      const message=s=>label+' · '+s;
      if(!oil&&Number.isFinite(r.targetPh)&&((Number.isFinite(grade?.phMin)&&r.targetPh<grade.phMin)||
        (Number.isFinite(grade?.phMax)&&r.targetPh>grade.phMax)))
        blocks.push(message('Hedef pH kayıtlı ticari preparat aralığı dışında. Başka form seçin veya spesifikasyonu doğrulayın.'));
      if(oil&&phase!=='oil_soluble')
        blocks.push(message('Yağda çözünür ticari form seçin. Sulu iç faz gerekiyorsa W/O pilotunu ayrı çalışın.'));
      else if(clear&&phase!=='water_soluble')
        blocks.push(message('Berrak çözelti için suda çözünür form gerekli. Dispersiyonun berraklığı varsayılamaz.'));
      else if(r.mode==='liquid'&&(phase==='oil_soluble'||(key==='paprika'&&grade?.commercialForm==='oleoresin'&&phase!=='water_dispersible'&&phase!=='emulsion')))
        blocks.push(message('Sulu bazda doğrudan çözünme doğrulanmadı. O/W veya suda dağılabilir preparatı inceleyin.'));
      else if(!grade||!phase||phase==='unspecified')checks.push(message('Ticari form ve çözünürlük için TDS gerekli.'));
      if(clear&&key==='anthocyanin')checks.push(message('Mor ton garanti edilmez. Hedef pH, ışık ve ısıl yük altında referansla karşılaştırın.'));
      if(r.mode==='oil_from_water'&&phase==='water_soluble')checks.push(message('İç su fazını ve damlacık dağılımını doğrulayın.'));
      if(r.mode==='oil_emulsion'&&phase==='oil_soluble')checks.push(message('Yağ fazında ön çözündürme ve homojenizasyon sonrası ayrışma kontrolü yapın.'));
    }
    return {blocks,checks};
  }
  // Compare like-for-like readings against the user's own finished sample specification.
  function clarityReview(r,trial){
    if(r.mode!=='liquid'||!r.clearSolution)return null;
    if(!trial)return {status:'pending',message:'Bulanıklık ölçümü yok. Yalnız pilot planlama, berraklık doğrulanmadı.'};
    const {before,after,limit,dose,ph,method,sample}=trial;
    if(![before,after,limit].every(n=>Number.isFinite(n)&&n>=0)||
        !(Number.isFinite(dose)&&dose>0&&dose<=100)||valid(ph,0,14)===null)
      throw Error('Bulanıklık, son ürün sınırı, uygulama dozu ve ölçülen pH değerlerini kontrol edin.');
    if(![method,sample].every(v=>typeof v==='string'&&v.trim().length&&v.length<=64))
      throw Error('Numune ve yöntem kodlarını belirtin.');
    const delta=after-before;
    const failures=[];
    if(after>limit)failures.push('Son ürün bulanıklık sınırı aşıldı.');
    for(const [key,g] of [[r.primaryKey,r.primaryGrade],[r.secondaryKey,r.secondaryGrade]]){
      if(!key||key==='none'||g?.pigment!==key)continue;
      if((Number.isFinite(g.phMin)&&ph<g.phMin)||(Number.isFinite(g.phMax)&&ph>g.phMax))
        failures.push('Ölçülen pH preparat aralığı dışında.');
    }
    const message=[failures.length?failures.join(' '):'Son okuma girilen bulanıklık sınırında veya altında.',
      'İşlem öncesi '+before+' → sonrası '+after+' NTU', 'Δ '+Number(delta.toPrecision(10))+' NTU',
      'Üst sınır '+limit+' NTU','Uygulama %'+dose,'Ölçülen pH '+ph,'Hedef pH '+(r.targetPh??'eksik'),
      'Ton ve raf ömrü ayrıca doğrulanmalı.'].join(' · ');
    return {status:failures.length?'failed':'screened',before,after,limit,delta,dose,ph,
      method:method.trim(),sample:sample.trim(),message};
  }
  function capture(r,rows,pigment,grade,trial){
    if(!Array.isArray(rows)||!rows.length||rows.some(i=>!String(i?.name||'').trim()||
      !Number.isFinite(i.pct)||i.pct<0||i.pct>100)||
      Math.abs(rows.reduce((sum,row)=>sum+row.pct,0)-100)>1e-7)
      throw Error('Aktarım için geçerli bileşenler ve %100 toplam gerekir.');
    if((r.batchKg!=null&&valid(r.batchKg,1,50000)===null)||(r.targetPh!=null&&valid(r.targetPh,0,14)===null)||
        (r.processTemp!=null&&valid(r.processTemp,-60,250)===null))throw Error('Parti, pH veya sıcaklık aralığını kontrol edin.');
    const {blocks,checks}=compatibility(r);
    if(blocks.length)throw Error(blocks[0]);
    const clarity=clarityReview(r,trial);
    if(clarity?.status==='failed')throw Error(clarity.message);
    if(clarity)checks.push(clarity.message);
    return {pigment,grade,checks,clarity,mode:r.mode,equipment:r.equipment,primaryKey:r.primaryKey,secondaryKey:r.secondaryKey,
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
    const kind=x?'Ekstraksiyon':family==='sauce'?'Sos':family==='seasoning'?'Kuru karışım':family==='flavour'?'Toz aroma':'Toz içecek';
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
  function emulsion({type,oil,water,total,layer,hours,temp,limit}){
    if(!['O/W','W/O'].includes(type))throw Error('Önce hedef sürekli fazı seçin.');
    if(![oil,water].every(x=>Number.isFinite(x)&&x>0&&x<=50000)||oil+water>50000)
      throw Error('İki ön karışımın kütlesini girin. Toplam en fazla 50.000 kg olabilir.');
    const mass=oil+water;
    const dispersed=100*((type==='O/W'?oil:water)/mass);
    const method=type+' · Yağ ön karışımı '+oil+' kg · Su ön karışımı '+water+' kg';
    const result='Giriş '+mass.toFixed(4)+' kg · İç faz (kütle) %'+dispersed.toFixed(2);
    if([total,layer,hours,temp,limit].every(x=>x==null))return {mass,dispersed,method,result};
    if(!Number.isFinite(total)||total<=0||!Number.isFinite(layer)||layer<0||layer>total)
      throw Error('Toplam yükseklik pozitif, tabaka 0 ile toplam yükseklik arasında olmalı.');
    if(!Number.isFinite(hours)||hours<0||valid(temp,-60,250)===null)throw Error('Bekleme süresini ve sıcaklığı girin.');
    if(limit!=null&&valid(limit,0,100)===null)throw Error('İç sınır %0–100 aralığında olmalı.');
    const separation=100*(layer/total);
    const epsilon=8*Number.EPSILON*Math.max(separation,limit??0);
    const exceeds=limit==null?null:separation-limit>epsilon;
    const note=exceeds==null?'İç sınır girilmedi':('İç sınır %'+limit+(exceeds?' aşıldı':' aşılmadı'));
    return {mass,dispersed,separation,exceeds,
      method:method+' · Sabit kesitli tüp · '+hours+' saat · '+temp+' °C',
      result:result+' · Ayrılan tabaka '+layer+' / '+total+' mm · Yükseklik oranı %'+separation.toFixed(3)+' · '+note};
  }
  // One tank, sequential equal charges. Min/max refer to working volume.
  function tankPlan({kg,density,minL,maxL,flow,passes,fixed}){
    if(![kg,density,minL,maxL].every(n=>Number.isFinite(n)&&n>0)||minL>maxL)
      throw Error('Kütle, yoğunluk ve iki çalışma hacmi pozitif olmalı. Alt sınırı kontrol edin.');
    const volume=kg/density;
    const ratio=volume/maxL;
    const cycles=Math.max(1,Math.ceil(ratio-Number.EPSILON*ratio*4));
    if(!Number.isSafeInteger(cycles)||cycles<1||!Number.isFinite(volume)||volume<=0)
      throw Error('Hacim veya çevrim sayısı hesap aralığı dışında.');
    const chargeL=volume/cycles;
    if(chargeL<minL-Number.EPSILON*minL*4)
      throw Error('Eşit bölünmüş yük asgari çalışma hacminin altında. Parti veya tank seçimini değiştirin.');
    const chargeKg=kg/cycles;
    if([flow,passes,fixed].every(n=>n==null))return {volume,cycles,chargeL,chargeKg,minutes:null};
    if(!Number.isFinite(flow)||flow<=0||!Number.isSafeInteger(passes)||passes<1||
      !Number.isFinite(fixed)||fixed<0)
      throw Error('Süre için pozitif debi, tam geçiş sayısı ve çevrim başına ek süre girin.');
    const pumping=volume/flow*passes;
    const minutes=pumping+cycles*fixed;
    if(!Number.isFinite(minutes))throw Error('Süre hesap aralığı dışında.');
    return {volume,cycles,chargeL,chargeKg,pumping,minutes};
  }
  function phReview(r,catalog,points){
    if(r.mode==='anhydrous')throw Error('Susuz yağda doğrudan sulu pH karşılaştırması yapılmaz.');
    if(r.aiFormulaOverride?.length)throw Error('Özel reçetedeki ticari formları ve ölçüm matrisini önce doğrulayın.');
    if(!Array.isArray(points)||!points.length||points.some(p=>!Number.isFinite(p.ph)||p.ph<0||p.ph>14))throw Error('pH ölçümlerini doğrulayın.');
    const rows=[];
    for(const side of ['primary','secondary']){
      const key=r[side+'Key'];
      if(!key||key==='none')continue;
      if(!Object.hasOwn(catalog,key))throw Error('Pigment bilgisi bulunamadı.');
      const pigment=catalog[key];
      const selected=r[side+'Grade'];
      const grade=selected?.pigment===key?selected:null;
      const limits=(source,ph)=>{
        const min=source?.phMin,max=source?.phMax;
        if(Number.isFinite(min)&&Number.isFinite(max)&&min>max)return 'sınırlar çelişkili';
        if(Number.isFinite(min)&&ph<min)return 'alt sınırın altında';
        if(Number.isFinite(max)&&ph>max)return 'üst sınırın üzerinde';
        return Number.isFinite(min)&&Number.isFinite(max)?'aralıkta':'sınırlar eksik';
      };
      const band=s=>[s?.phMin,s?.phMax].map(v=>Number.isFinite(v)?String(v):'?').join('–');
      rows.push({side,key,name:pigment.name,grade:grade?.name||'Ticari form seçilmedi',range:band(grade),screen:band(pigment),
        note:pigment.formulationRules?.[0]||'Aynı matriste renk ve stabiliteyi ölçün.',
        values:points.map(({label,ph})=>({label,ph,grade:limits(grade,ph),screen:limits(pigment,ph)}))});
    }
    if(!rows.length)throw Error('Önce formülasyonda pigment seçin.');
    return rows;
  }
  const api={heatLimits,matrixReview,clarityReview,phReview,describe,capture,compatibility,emulsion,tankPlan};
  if(typeof module!=='undefined')module.exports=api;
  else root.Production=api;
})(globalThis);

