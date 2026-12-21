
'use strict';
(function(root){
  const bases={wet:'Tartılan üründe aktif madde',dry:'Kuru bazda aktif madde',solids:'Toplam kuru madde'};
  const origins={manual:'Manuel tartım',primary:'Formülasyon · A',secondary:'Formülasyon · B'};
  const units=new Map([['%',100],['% k/k',100],['g/kg',1000],['mg/kg',1000000]]);
  const kg=n=>fmt(n)+' kg';
  const fmt=n=>Number(n.toPrecision(9)).toLocaleString('tr-TR',{maximumSignificantDigits:9});
  const same=(x,y)=>x.normalize().toLocaleUpperCase('tr-TR')===y.normalize().toLocaleUpperCase('tr-TR');
  function fraction(check){
    if(check.status!=='inside')throw Error('Yalnız girilen sınırlar içindeki kontrol sonuçlarını kullanın.');
    const divisor=units.get(check.labUnit);
    if(!divisor)throw Error('Birim %, % k/k, g/kg veya mg/kg olmalı. Renk gücü ve Brix bu hesapta kullanılamaz.');
    const n=Number(check.measured.replace(',','.'))/divisor;
    if(!(n>0&&n<=1))throw Error('Kütle payı sıfırdan büyük ve en çok %100 olmalı.');
    return n;
  }
  function plan(events,input){
    if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Karşılaştırma girdileri gerekli.');
    const raw={};
    for(const k of ['sourceId','alternativeId','sourceSolids','alternativeSolids','batch','amount','balance','target','origin'])
      raw[k]=input[k]??null;
    const {batch,amount,balance,target,origin}=raw;
    if(typeof origin!=='string'||!Object.hasOwn(origins,origin))throw Error('Tartım kaynağını seçin.');
    const valid=n=>Number.isFinite(n)&&n>0&&n<=50000;
    if(!valid(batch)||!valid(amount)||!Number.isFinite(balance)||balance<0||amount>batch||balance>=batch||amount+balance-batch>4*Number.EPSILON*batch||!valid(target))
      throw Error('İlk ve hedef parti 0 üzerinde ve en fazla 50.000 kg olmalı. Preparat ve dengeleme toplamı partiyi aşamaz.');
    const samples=new Map(events.filter(e=>e.type==='sample').map(s=>[s.id,s]));
    const checks=events.filter(e=>e.type==='inspection');
    const verified=new Set(events.filter(e=>e.type==='verify'&&e.effective).map(e=>e.issueId));
    const replaced=new Set(checks.map(e=>e.recheckOf).filter(Boolean));
    function read(id){
      const check=checks.find(e=>e.id===id),sample=samples.get(check?.sampleId);
      if(!check||!sample)throw Error('Kayıtlı COA kontrollerini seçin.');
      const related=e=>samples.has(e.sampleId)&&same(samples.get(e.sampleId).lot,sample.lot);
      if(replaced.has(id)||checks.some(e=>(e.seq>check.seq||e.date>check.date)&&related(e)&&same(e.metric,check.metric)))
        throw Error('Parti için daha yeni kayıt veya kontrol tarihi var. Belge sırasını doğrulayın.');
      if(events.some(e=>e.type==='issue'&&related(e)&&!verified.has(e.id))||
         checks.some(e=>related(e)&&e.status!=='inside'&&!replaced.has(e.id)))
        throw Error('Partide açık uygunsuzluk veya kontrol bekleyen COA sonucu var.');
      return {check,sample,fraction:fraction(check)};
    }
    function material(id,solidsId){
      const entry=read(id);
      const {assayBasis}=entry.check;
      if(!['wet','dry'].includes(assayBasis))throw Error('Kontrolde aktif madde analiz esasını belirtin.');
      if(assayBasis==='dry'){
        if(!solidsId)throw Error('Kuru baz için aynı numunenin toplam kuru madde kontrolünü seçin.');
        const solids=read(solidsId);
        if(solids.sample.id!==entry.sample.id||solids.check.assayBasis!=='solids'||same(solids.check.metric,entry.check.metric))
          throw Error('Toplam kuru madde aynı numunenin ayrı bir özelliği olmalı.');
        entry.solids=solids.check;
        entry.fraction*=solids.fraction;
      }else if(solidsId!==null)throw Error('Tartılan üründe aktif maddeye ikinci kuru madde düzeltmesi yapılamaz.');
      return entry;
    }
    const source=material(raw.sourceId,raw.sourceSolids);
    const alternative=material(raw.alternativeId,raw.alternativeSolids);
    if(same(source.sample.lot,alternative.sample.lot))throw Error('Farklı iki parti seçin.');
    if(source.sample.briefId!==alternative.sample.briefId)throw Error('İki parti aynı talep sürümüne ait olmalı.');
    if(source.check.metric!==alternative.check.metric||source.check.labMethod!==alternative.check.labMethod)
      throw Error('Aktif madde ve analiz yöntemi aynı olmalı.');
    const scaled=amount/batch*target,available=Math.min(1,(amount+balance)/batch)*target;
    const activeKg=scaled*source.fraction;
    const replacementKg=activeKg/alternative.fraction;
    const balanceKg=Math.max(0,available-replacementKg);
    const otherKg=target-available;
    const mgKg=activeKg/target*1e6;
    if(![activeKg,replacementKg,mgKg].every(n=>Number.isFinite(n)&&n>0))
      throw Error('Aktif miktarı hesap aralığı dışında.');
    if(replacementKg-available>Number.EPSILON*16*available)
      throw Error('Dengeleme bileşeni yetersiz. Diğer girdileri değiştirmeden kütle korunamaz.');
    return {raw,source,alternative,activeKg,replacementKg,balanceKg,otherKg,mgKg,scaled};
  }
  function lines(r){
    const {raw:x}=r;
    const row=(label,m)=>label+' · '+m.sample.code+' / '+m.sample.lot+' · COA #'+m.check.seq+' '+m.check.certId+
      ' · '+bases[m.check.assayBasis]+' '+m.check.measured+' '+m.check.labUnit+
      (m.solids?' · KM #'+m.solids.seq+' '+m.solids.certId+' '+m.solids.measured+' '+m.solids.labUnit:'')+
      ' · Tartımda %'+fmt(m.fraction*100);
    return [r.source.check.metric+' · '+r.source.check.labMethod+' · '+origins[x.origin],
      row('Referans',r.source),row('Aday',r.alternative),
      'Başlangıç '+kg(x.batch)+' · Referans '+kg(x.amount)+' · Dengeleme '+kg(x.balance),
      'Hedef '+kg(x.target)+' · Bu girdiden aktif '+kg(r.activeKg)+' · '+fmt(r.mgKg)+' mg/kg',
      'Aday tartımı '+kg(r.replacementKg)+' · Dengeleme '+kg(r.balanceKg)+' · Diğerleri '+kg(r.otherKg),
      'Ölçeklenmiş referansa göre preparat farkı '+kg(r.replacementKg-r.scaled)+'. Dengeleme aynı miktarda ters yönde değişir.',
      'Kütle eşdeğerliği taslağı. Faz, nem, renk, stabilite ve mevzuatı pilotta doğrulayın. Reçete ve stok değişmedi.'];
  }
  function history(events,event){
    const out=lines(plan(events.filter(e=>e.seq<event.seq),event.assay));
    try{plan(events,event.assay)}catch(err){out.push('Geçmiş hesap · Yeniden değerlendirin. '+err.message)}
    return out;
  }
  // Prices are transient. Recheck current evidence before computing a paired material cost.
  function cost(events,input,prices){
    const r=plan(events,input);
    const {source,candidate,balance}=prices||{};
    if(![source,candidate,balance].every(n=>Number.isFinite(n)&&n>=0))
      throw Error('Üç kg fiyatını aynı para biriminde girin. Bedelsiz girdi için 0 yazın.');
    const baselineBalance=r.raw.balance/r.raw.batch*r.raw.target;
    const reference=r.scaled*source+baselineBalance*balance;
    const alternative=r.replacementKg*candidate+r.balanceKg*balance;
    const rawDifference=alternative-reference;
    const difference=Math.abs(rawDifference)<=16*Number.EPSILON*Math.max(reference,alternative)?0:rawDifference;
    const perKg=difference/r.raw.target,perActive=difference/r.activeKg;
    const limit=(reference-r.balanceKg*balance)/r.replacementKg;
    if(![reference,alternative,perKg,perActive,limit].every(Number.isFinite))throw Error('Maliyet aralık dışında. Fiyat ve miktarları inceleyin.');
    return {reference,alternative,difference,perKg,perActive,breakEven:limit<0?null:limit};
  }
  const api={plan,lines,history,bases,cost};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ChemAssay=api;
})(globalThis);

// Optional comparison panels use the existing QC readings without changing the assay model.
if(typeof document!=='undefined'&&document.getElementById('qcHunterResult')){
  const doseTool=document.createElement('script');
  doseTool.src='/qc-dose.js';
  document.head.append(doseTool);
}
