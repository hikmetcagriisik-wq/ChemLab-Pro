
'use strict';
(function(root){
  const engine=typeof module!=='undefined'&&module.exports?require('./engineering'):root.ChemEngineering;
  const carriers={none:'Taşıyıcısız',maltodextrin:'Maltodekstrin',gum:'Gam arabik',other:'Diğer taşıyıcı'};
  function composition(dry,extract,carrier){
    if(extract==null&&carrier==null)return {specified:false};
    if(!Number.isFinite(extract)||!Number.isFinite(carrier))
      throw Error('Taşıyıcı/ekstrakt oranı için iki kuru madde değerini de girin veya ikisini de boş bırakın.');
    const sum=extract+carrier;
    if(!Number.isFinite(dry)||dry<=0||!Number.isFinite(sum)||extract<0||carrier<0||sum-dry>16*Number.EPSILON*Math.max(sum,dry))
      throw Error('Ekstrakt ve taşıyıcı kuru maddeleri negatif olamaz ve toplam besleme kuru maddesini aşamaz.');
    return {specified:true,extractKg:extract,carrierKg:carrier,otherKg:Math.max(0,dry-sum)};
  }
  function feedBalance(s){
    const mass=n=>Number.isFinite(n)&&n>=0;
    const pct=n=>mass(n)&&n>0&&n<=100;
    if(!mass(s.extractKg)||s.extractKg===0||!pct(s.extractPct))throw Error('Ekstrakt kütlesi ve %0 üzerinde, en fazla %100 kuru madde gerekir.');
    if(!mass(s.addedWater)||!mass(s.otherKg)||(s.otherKg>0?!pct(s.otherPct):s.otherPct!=null))
      throw Error('İlave su ve diğer girdilerin kütlelerini girin. Diğer girdiler varsa kuru madde yüzdesini belirtin.');
    if(typeof s.kind!=='string'||!Object.hasOwn(carriers,s.kind))throw Error('Taşıyıcı türünü veya taşıyıcısız denemeyi seçin.');
    const none=s.kind==='none';
    if(none?(s.carrierKg!==0||s.carrierPct!=null||s.targetPct!=null):(!mass(s.carrierKg)||!pct(s.carrierPct)))
      throw Error('Taşıyıcısız denemede taşıyıcı kütlesi sıfır olmalı. Taşıyıcı varsa kütlesini ve kuru madde yüzdesini girin.');
    const extract=s.extractKg*(s.extractPct/100);
    const other=s.otherKg*((s.otherPct??0)/100);
    const carrier=s.carrierKg*((s.carrierPct??0)/100);
    const dry=extract+other+carrier;
    const water=s.addedWater+(s.extractKg-extract)+(s.otherKg-other)+(s.carrierKg-carrier);
    // Target on total dry basis. The measured feed and its carrier mass never change.
    let targetKg=null;
    if(s.targetPct!=null){
      if(!mass(s.targetPct)||s.targetPct>=100)throw Error('Hedef taşıyıcı payı %0 ile %100 arasında olmalı (%100 hariç).');
      targetKg=(extract+other)*(s.targetPct/(100-s.targetPct))/(s.carrierPct/100);
      if(!Number.isFinite(targetKg))throw Error('Taşıyıcı hedefi hesaplama aralığını aşıyor.');
    }
    if(!Number.isFinite(water+dry)||dry<=0)throw Error('Besleme miktarı geçersiz.');
    return {water,dry,extract,carrier,targetKg};
  }
  function bindMeasurements(reading,optics,feed){
    const projects=typeof module!=='undefined'&&module.exports?require('./projects'):root.ChemProjects;
    const a=projects.measuredSpectrum(optics.feed),b=projects.measuredSpectrum(optics.powder);
    projects.checkMeasuredPair(a,b);
    if(reading.powder===0)throw Error('Toplanan toz sıfırken toz ölçümü bağlanamaz.');
    const match=(x,y)=>Number.isFinite(x)&&Number.isFinite(y)&&Math.abs(x-y)<=32*Number.EPSILON*Math.max(1,x,y);
    if(a.spectrum.solids!=null&&!match(a.spectrum.solids,feed.dry/(feed.water+feed.dry)*100))
      throw Error('Spektro numunesinin kuru maddesi besleme dengesiyle uyuşmuyor.');
    if(b.spectrum.solids!=null){
      if(reading.powderMoisture!=null&&!match(100-b.spectrum.solids,reading.powderMoisture))
        throw Error('Toz nemi spektro numunesinin kuru maddesiyle uyuşmuyor.');
      reading.powderMoisture??=100-b.spectrum.solids;
    }
    reading.optics={};
    for(const [role,m] of [['feed',a],['powder',b]]){
      // E1% on weighed material only. spray() performs the single dry matter correction.
      const key=role+'Strength';
      if(reading[key]!=null&&!match(reading[key],m.asIs))throw Error('Renk gücü ham ölçümle uyuşmuyor.');
      reading[key]=m.asIs;
      reading.optics[role]={spectrum:m.spectrum,ph:m.ph};
    }
  }
  function trial(input){
    if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Kurutma girdileri eksik.');
    const reading={};
    for(const k of ['moisture','feedStrength','retention','collection','powder','powderMoisture','powderStrength'])
      reading[k]=input[k]??null;
    let feed,origin=null;
    if(input.source!=null){
      const extraction=typeof module!=='undefined'&&module.exports?require('./extraction-balance'):root.ExtractionBalance;
      const source=reading.source=extraction.dryingSource(input.source);
      const {productKg,productSolids}=source.measurements;
      if(!input.streams||!Number.isFinite(input.streams.extractKg)||input.streams.extractKg<=0||
        input.streams.extractKg>productKg||input.streams.extractPct!==productSolids)
        throw Error('Kurutmaya ayrılan miktar ölçülen ekstraktı aşamaz. Kuru madde kaynakla aynı olmalı.');
      origin={code:source.code,productKg,productSolids,remainingKg:productKg-input.streams.extractKg,
        ...extraction.evaluate(source.measurements).result};
    }
    if(input.streams!=null){
      if(['water','dry','extract','carrier'].some(k=>input[k]!=null))throw Error('Tek bir besleme giriş yöntemi seçin.');
      const raw=reading.streams={};
      for(const k of ['extractKg','extractPct','addedWater','otherKg','otherPct','kind','carrierKg','carrierPct','targetPct'])
        raw[k]=input.streams[k]??null;
      feed=feedBalance(raw);
    }else{
      for(const k of ['water','dry','extract','carrier'])reading[k]=input[k]??null;
      feed={water:reading.water,dry:reading.dry,extract:reading.extract,carrier:reading.carrier,targetKg:null};
    }
    if(input.optics!=null)bindMeasurements(reading,input.optics,feed);
    const result=engine.spray({...reading,water:feed.water,dry:feed.dry});
    const parts=composition(feed.dry,feed.extract,feed.carrier);
    const warnings=[];
    if(result.retained>100.00001||result.colourRecovery>100.00001)
      warnings.push('Renk hesabı %100 üzerinde. Numune bazını, homojenliği ve yöntemi doğrulayın.');
    if(reading.powder===0&&(reading.powderMoisture!=null||reading.powderStrength!=null))
      warnings.push('Toplanan toz sıfır. Toz ölçümlerinin hangi numuneye ait olduğunu doğrulayın.');
    if(reading.powderMoisture!=null&&reading.powder!==0&&reading.powderMoisture>reading.moisture)
      warnings.push('Ölçülen toz nemi hedefin üzerinde. Numuneyi ve kurutma koşullarını inceleyin.');
    return {reading,feed,result,parts,warnings,origin};
  }
  function lines(t){
    const {reading:r,feed:f,result:x,parts:p}=t;
    const fmt=(n,u)=>n==null?'veri eksik':(Math.abs(n)>0&&Math.abs(n)<0.005?n.toPrecision(4):n.toFixed(2))+' '+u;
    const kg=n=>fmt(n,'kg'),pct=n=>fmt(n,'%'),pot=n=>fmt(n,'E1%');
    const out=[];
    const s=r.streams;
    if(t.origin){
      const o=t.origin;
      out.push(['Ekstraksiyon · '+o.code,'Sulu ekstrakt '+kg(o.productKg)+' · KM '+pct(o.productSolids)+
        ' · Kuru madde '+kg(o.extractDryKg)+' · Bu denemeye ayrılmayan '+kg(o.remainingKg)]);
      out.push(['Kaynak kontrolü','Ekstraksiyon kuru madde verimi '+pct(o.yieldPct)+
        ' · Kütle kapanışı '+pct(o.closurePct)+' · Giriş eksi çıkış '+kg(o.differenceKg)]);
    }
    if(s){
      out.push(['Tartım', 'Ekstrakt '+kg(s.extractKg)+' · KM '+pct(s.extractPct)+' · İlave su '+kg(s.addedWater)+
        ' · Diğer girdiler '+kg(s.otherKg)+(s.otherKg?' · KM '+pct(s.otherPct):'')]);
      out.push(['Taşıyıcı',carriers[s.kind]+(s.kind==='none'?'':' · '+kg(s.carrierKg)+' · KM '+pct(s.carrierPct))]);
      if(f.targetKg!=null)out.push(['Hedef senaryosu',pct(s.targetPct)+' kuru baz payı için toplam taşıyıcı '+kg(f.targetKg)+
        ' · Tartıma göre fark '+kg(f.targetKg-s.carrierKg)+' · Beslemeye uygulanmadı']);
    }
    out.push(['Besleme',kg(x.feed)+' · Su '+kg(f.water)+' · Kuru madde '+kg(f.dry)+' · '+pct(x.solids)+' · Renk '+pot(r.feedStrength)]);
    if(r.optics){
      const {feed:a,powder:b}=r.optics,s=a.spectrum;
      out.push(['Ortak ölçüm',s.methodCode+' · '+(s.caramelClass||s.pigment)+' · '+s.solvent+' · pH '+a.ph+
        ' · '+s.wavelength+' nm · '+s.pathLength+' cm · '+s.window.instrument+' · Net A '+s.window.low+'–'+s.window.high]);
      for(const [label,m] of [['Besleme',a],['Toz',b]]){
        const q=m.spectrum;
        out.push([label+' · '+q.sampleCode,q.massG+' g / '+q.prepVolume+' mL · DF '+q.df+' · A '+q.abs+
          ' · Blank '+q.blank+(q.a700==null?'':' · A700 '+q.a700)+(q.solids==null?'':' · KM %'+q.solids)]);
      }
      out.push(['Ölçüm esası','Tartılan numune E1% kullanıldı. Kuru baz düzeltmesi retansiyon için bir kez uygulanır.']);
    }
    if(p.specified)out.push(['Kuru bileşenler','Ekstrakt '+kg(p.extractKg)+' · Taşıyıcı '+kg(p.carrierKg)+' · Diğer '+kg(p.otherKg)+
      ' · Taşıyıcı / toplam '+pct(p.carrierKg/f.dry*100)+' · Taşıyıcı / ekstrakt '+(p.extractKg?pct(p.carrierKg/p.extractKg*100):'tanımsız')]);
    else out.push(['Kuru bileşenler','Ekstrakt ve taşıyıcı payları belirtilmedi.']);
    out.push(['Teorik toz miktarı',kg(x.theoretical)+' · Hedef nem '+pct(r.moisture)+' · Uzaklaştırılacak su '+kg(x.evaporated)]);
    out.push(['Senaryo','Toplama '+pct(r.collection)+' · Retansiyon '+pct(r.retention)+' · Toplanacak toz '+kg(x.estimate)+' · Toz potensi '+pot(x.potency)]);
    out.push(['Ölçümler','Toplanan toz '+kg(r.powder)+' · Nem '+pct(r.powderMoisture)+' · Renk '+pot(r.powderStrength)]);
    if(x.recoveredDry!=null)out.push(['Toplanan toz dengesi','Kuru madde '+kg(x.recoveredDry)+' · Su '+kg(x.powderWater)+
      ' · Toplanmayan kuru madde '+kg(x.uncollectedDry)+' · Toz dışında kalan su '+kg(x.unaccountedWater)+' (buhar ve diğer çıkışlar)']);
    out.push(['Ölçümlerden hesaplanan','Kuru madde geri kazanımı '+pct(x.dryRecovery)+' · Kuru bazda renk retansiyonu '+pct(x.retained)+' · Toplanan toplam renk payı '+pct(x.colourRecovery)]);
    for(const w of t.warnings)out.push(['Kontrol',w]);
    return out;
  }
  // Plans and measured trials can share a source. This is an allocation check, never a stock deduction.
  function allocations(events,draft=null){
    const groups=new Map();
    const key=code=>code.normalize().toLocaleLowerCase('tr-TR');
    function add(reading){
      if(!reading?.source)return;
      const {source,streams}=reading;
      const id=key(source.code),signature=JSON.stringify(source.measurements);
      if(!groups.has(id))groups.set(id,{signature,code:source.code,count:0,used:0,sourceKg:source.measurements.productKg,conflict:false});
      const g=groups.get(id);
      if(g.signature!==signature)g.conflict=true;
      g.count++;
      g.used+=streams.extractKg;
    }
    for(const event of events)if(event.type==='drying')add(event.reading);
    if(draft)add(draft);
    const result=[];
    for(const [id,g] of groups){
      if(draft&&(!draft.source||key(draft.source.code)!==id))continue;
      const label='Ekstraksiyon '+g.code+' · '+g.count+' kurutma kaydı'+(draft?' (taslak dahil)':'');
      if(g.conflict){
        result.push({status:'conflict',message:label+' · Aynı rumuzda farklı kaynak ölçümleri var. Toplam verilmedi. Kaynakları inceleyin.'});
        continue;
      }
      const above=g.used-g.sourceKg>16*Number.EPSILON*Math.max(g.used,g.sourceKg);
      const kg=n=>Number(n.toPrecision(9)).toLocaleString('tr-TR',{maximumSignificantDigits:9})+' kg';
      result.push({status:above?'over':'within',used:g.used,sourceKg:g.sourceKg,
        message:label+' · Ayrılan toplam '+kg(g.used)+' / '+kg(g.sourceKg)+
          (above?' · Kaynak miktarı aşılıyor. Alternatif denemeleri ve mükerrer kayıtları kontrol edin.':' · Stok hareketi oluşturulmadı.')});
    }
    return result;
  }
  const api={composition,feedBalance,trial,lines,allocations};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ChemDrying=api;
})(globalThis);
