'use strict';
(function(root){
  const fields={
    feedKg:'Yaş hammadde (kg)',feedSolids:'Hammadde kuru maddesi (%)',
    liquidKg:'Eklenen toplam çözücü karışımı (kg)',cakeKg:'Yaş posa (kg)',
    productKg:'Taşıyıcısız ekstrakt (kg)',productSolids:'Ekstrakt kuru maddesi (%)',
    recycleKg:'Toplanan distilat (kg)',otherKg:'Diğer ölçülen çıkışlar (kg)',
    feedMarker:'Giriş belirteci (mg/kg kuru hammadde)',productMarker:'Çıkış belirteci (mg/kg yaş ekstrakt)',
    solventIn:'Şarjda izlenen çözücü (% kütle)',solventOut:'Distilatta aynı çözücü (% kütle)',
    residue:'Ölçülen kalıntı (mg/kg ürün)',limit:'Belge üst sınırı (mg/kg ürün)',
    scaleDryKg:'Hedef pilot kuru girdisi (kg)'
  };
  function evaluate(x={}){
    const v={},issues=[],notes=[],result={};
    const positive=new Set(['feedKg','feedSolids','productKg','feedMarker','scaleDryKg']);
    for(const [key,label] of Object.entries(fields)){
      const n=x[key];
      if(n==null||n==='')continue;
      const max=/Solids$|^solvent/.test(key)?100:/Kg$/.test(key)?1e8:1e6;
      if(!Number.isFinite(n)||n<0||n>max||(positive.has(key)&&!n)){
        issues.push(label+' geçersiz.');continue;
      }
      v[key]=n;
    }
    const has=(...keys)=>keys.every(k=>Object.hasOwn(v,k));
    const calculate=(key,n)=>{if(Number.isFinite(n))result[key]=n;else issues.push('Sayısal aralık aşıldı.')};
    if(has('feedKg','feedSolids')){
      calculate('dryKg',v.feedKg*v.feedSolids/100);
      if(has('scaleDryKg')){
        const factor=v.scaleDryKg/result.dryKg;
        calculate('factor',factor);
        calculate('scaledFeedKg',factor*v.feedKg);
        if(has('liquidKg'))calculate('scaledLiquidKg',factor*v.liquidKg);
        notes.push('Ölçekleme aynı besleme özellikleri ve oranla yalnız girdi gereksinimini gösterir. Karıştırma, ayırma ve geri kazanımı pilotta yeniden ölçün.');
      }
    }
    if(has('productKg','productSolids')){
      calculate('extractDryKg',v.productKg*v.productSolids/100);
      if(result.dryKg>0)calculate('yieldPct',100*result.extractDryKg/result.dryKg);
    }
    if(has('productMarker','productKg')&&result.extractDryKg!=null&&
      v.productKg*v.productMarker>result.extractDryKg*1e6+1e-7)
      issues.push('Belirteç kütlesi ekstrakt kuru maddesini aşıyor.');
    if(has('feedMarker','productMarker','productKg')&&result.dryKg>0){
      const inputMg=result.dryKg*v.feedMarker,outputMg=v.productKg*v.productMarker;
      calculate('markerPct',outputMg/inputMg*100);
    }
    if(has('liquidKg','solventIn','recycleKg','solventOut')){
      if(v.liquidKg*v.solventIn===0)issues.push('İzlenen çözücünün giriş kütlesi sıfır. Geri kazanım tanımsız.');
      else calculate('recoveryPct',100*v.recycleKg*v.solventOut/(v.liquidKg*v.solventIn));
    }
    if(has('feedKg','liquidKg')&&!has('productKg','cakeKg','recycleKg','otherKg')){
      const known=(v.productKg??0)+(v.cakeKg??0)+(v.recycleKg??0)+(v.otherKg??0);
      if(known>v.feedKg+v.liquidKg+1e-7)issues.push('Ölçülen çıkışlar giriş kütlesini aşıyor. Eksik çıkışları sıfır varsaymayın.');
    }
    if(has('feedKg','liquidKg','productKg','cakeKg','recycleKg','otherKg')){
      const input=v.feedKg+v.liquidKg,output=v.productKg+v.cakeKg+v.recycleKg+v.otherKg;
      calculate('differenceKg',input-output);
      calculate('closurePct',100*output/input);
      if(Math.abs(input-output)>1e-7)notes.push('Kapanış farkını tartım belirsizliği, numuneler, buhar ve ekipman içeriğiyle karşılaştırın. Fark doğrudan kayıp sayılamaz.');
    }
    for(const [key,label] of Object.entries({yieldPct:'Kuru madde',markerPct:'Belirteç',recoveryPct:'Çözücü',closurePct:'Toplam çıkış'})){
      if(result[key]>100+1e-7)issues.push(label+' %100 üzerinde. Birimleri, analiz bazını ve sınır akışlarını kontrol edin.');
    }
    if(has('residue','limit')){
      if(!String(x.reference||'').trim())notes.push('Kalıntı kıyası için ülke, kategori ve belge referansı gerekli.');
      else if(v.residue>v.limit)issues.push('Kalıntı girilen belge üst sınırını aşıyor. Kalite incelemesi gerekli.');
      else notes.push('Ölçüm girilen belge sınırını aşmıyor. Belge geçerliliği ve yöntem belirsizliği ayrıca doğrulanmalı.');
    }
    const labels={dryKg:'Giriş kuru maddesi',extractDryKg:'Ekstrakt kuru maddesi',yieldPct:'Kuru madde verimi',markerPct:'Belirteç geri kazanımı',recoveryPct:'Çözücü geri kazanımı',differenceKg:'Giriş eksi çıkış',closurePct:'Kütle kapanışı',factor:'Ölçek katsayısı',scaledFeedKg:'Pilot yaş girdi',scaledLiquidKg:'Pilot çözücü karışımı'};
    const lines=Object.entries(result).map(([k,n])=>labels[k]+' · '+Number(n.toPrecision(8)).toLocaleString('tr-TR',{maximumSignificantDigits:8})+(k.endsWith('Pct')?' %':k.endsWith('Kg')?' kg':' ×'));
    for(const k of ['yieldPct','markerPct','recoveryPct','closurePct'])if(result[k]==null)lines.push(labels[k]+' · veri bekliyor');
    return {result,issues,notes,summary:[...issues,...lines,...notes].join('\n')};
  }
  // Only a numeric snapshot and a local run alias may accompany a dryer record.
  function dryingSource(source){
    if(source?.solvent!=='water'||source.waterOnly!==true)
      throw Error('Aktarım için suyla ekstraksiyon ve yalnız su içeren sıvı faz doğrulaması gerekir.');
    const code=typeof source.code==='string'?source.code.trim():'';
    if(!code||code.length>60)throw Error('Ekstraksiyon deneme rumuzunu girin.');
    const measurements={};
    for(const key of Object.keys(fields)){
      if(key==='scaleDryKg')continue;
      const n=source.measurements?.[key];
      if(n!=null&&n!=='')measurements[key]=n;
    }
    const check=evaluate(measurements);
    if(check.issues.length)throw Error(check.issues.join(' '));
    const m=measurements;
    if(!(m.productKg>0&&m.productSolids>0&&m.productSolids<100))
      throw Error('Ölçülen sıvı ekstrakt kütlesi ve %0 ile %100 arasında kuru madde girin.');
    if([m.solventIn,m.solventOut].some(n=>n!=null&&n!==100)||m.residue>0)
      throw Error('Çözücü oranları veya kalıntı su varsayımıyla çelişiyor. Kalite incelemesi gerekli.');
    if(m.feedKg!=null&&m.feedSolids!=null&&m.liquidKg!=null){
      const incoming=m.feedKg*((100-m.feedSolids)/100)+m.liquidKg;
      const inExtract=m.productKg*((100-m.productSolids)/100);
      if(inExtract-incoming>16*Number.EPSILON*Math.max(inExtract,incoming))
        throw Error('Ekstraktın su kütlesi girişteki toplam suyu aşıyor. Islak kütle ve kuru maddeyi kontrol edin.');
    }
    return {code,solvent:'water',waterOnly:true,measurements};
  }
  function mount(){
    const el=id=>document.getElementById(id),area=el('exMeasurements');
    const inputs={};
    for(const [key,title] of Object.entries(fields)){
      const label=document.createElement('label'),input=document.createElement('input');
      label.className='field';label.textContent=title;
      input.className='input';input.type='number';input.step='any';input.min='0';input.id='measure_'+key;
      inputs[key]=input;label.append(input);area.append(label);
    }
    function read(){
      const data={};
      for(const [key,input] of Object.entries(inputs)){
        if(input.validity.badInput)data[key]='invalid';
        else if(input.value!=='')data[key]=input.valueAsNumber;
      }
      if(el('exReference').value.trim())data.reference=el('exReference').value.trim();
      return data;
    }
    function refresh(){
      const x=read(),a=evaluate(x),box=el('exObserved');
      box.textContent=a.summary;box.className='callout '+(a.issues.length?'callout-warning':'callout-info');
      return a;
    }
    function restore(data={}){
      for(const [key,input] of Object.entries(inputs))input.value=data?.[key]??'';
      el('exReference').value=data?.reference??'';
      refresh();
    }
    area.addEventListener('input',refresh);el('exReference').addEventListener('input',refresh);
    refresh();return {read,restore,refresh};
  }
  const api={evaluate,mount,fields,dryingSource};
  if(typeof module!=='undefined')module.exports=api;
  else root.ExtractionBalance=api;
})(globalThis);

