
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
  const conditionKeys=['viscosity','feedC','shear','limit','tg','productC','tgMoisture','initialG','finalG','humidity','hours','ambientC','sticking','encapsulation'];
  function assess(raw,reading,warnings){
    if(raw==null)return null;
    if(typeof raw!=='object'||Array.isArray(raw))throw Error('Pilot koşullarını kontrol edin.');
    const c={};
    for(const k of conditionKeys)if(raw[k]!=null)c[k]=raw[k];
    if(!Object.keys(c).length)return null;
    const positive=n=>Number.isFinite(n)&&n>0;
    const temp=n=>Number.isFinite(n)&&n> -273.15;
    const any=(...keys)=>keys.some(k=>c[k]!=null);
    const a={gap:null,massChange:null};
    for(const k of ['sticking','encapsulation'])if(c[k]!=null&&!['yes','no'].includes(c[k]))
      throw Error('Birikim ve kapsülleme seçimlerini doğrulayın.');
    if(any('viscosity','feedC','shear','limit')){
      if(!positive(c.viscosity)||!temp(c.feedC)||!positive(c.shear)||(c.limit!=null&&!positive(c.limit)))
        throw Error('Görünür viskozite, ölçüm sıcaklığı ve pozitif kesme hızı gerekir. Ekipman sınırı isteğe bağlıdır.');
      if(c.limit!=null&&c.viscosity>c.limit)
        warnings.push('Viskozite girilen ekipman sınırını aşıyor. Taşıyıcı ilavesinden önce besleme ve atomizasyon koşullarını pilotta doğrulayın.');
    }
    if(any('tg','productC','tgMoisture')){
      if(!temp(c.tg)||!temp(c.productC)||!Number.isFinite(c.tgMoisture)||c.tgMoisture<0||c.tgMoisture>=100)
        throw Error('Tg, Tg numunesinin nemi ve ölçülen ürün sıcaklığını birlikte girin.');
      if(reading.powderMoisture==null||Math.abs(c.tgMoisture-reading.powderMoisture)>1e-10)
        warnings.push('Tg numunesinin nemi ile toz nemi eşleşmedi. Sıcaklık farkı hesaplanmadı.');
      else{
        a.gap=c.productC-c.tg;
        if(!Number.isFinite(a.gap))throw Error('Sıcaklık farkı aralık dışında.');
        if(a.gap>=0)warnings.push('Ürün sıcaklığı Tg düzeyinde veya üzerinde. Yapışmayı inceleyin. Bu fark tek başına bir kabul sınırı değildir.');
      }
    }
    if(any('initialG','finalG','hours','humidity','ambientC')){
      if(!positive(c.initialG)||!positive(c.finalG)||!positive(c.hours)||!temp(c.ambientC)||
         !Number.isFinite(c.humidity)||c.humidity<0||c.humidity>100)
        throw Error('Nem deneyi için başlangıç ve son tartımı, süreyi, %0–100 bağıl nemi ve ortam sıcaklığını girin.');
      a.massChange=(c.finalG-c.initialG)/c.initialG*100;
      if(!Number.isFinite(a.massChange))throw Error('Kütle değişimi aralık dışında.');
    }
    if(c.sticking==='yes')warnings.push('Duvar birikimi gözlendi. Taşıyıcı kontrolünü, sıcaklıkları, atomizasyonu ve kayıp kütleyi birlikte inceleyin.');
    reading.conditions=c;
    return a;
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
    const assessment=assess(input.conditions,reading,warnings);
    return {reading,feed,result,parts,warnings,origin,assessment};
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
    if(t.assessment){
      const c=r.conditions,a=t.assessment;
      const answer=key=>c[key]==null?'bilinmiyor':c[key]==='yes'?'evet':'hayır';
      if(c.viscosity!=null)out.push(['Görünür viskozite',c.viscosity+' mPa·s · '+c.feedC+' °C · '+c.shear+' s⁻¹ · Ekipman üst sınırı '+(c.limit==null?'girilmedi':c.limit+' mPa·s')]);
      if(c.tg!=null)out.push(['Cam geçişi','Tg '+c.tg+' °C · Nem %'+c.tgMoisture+' · Ürün '+c.productC+' °C · Ürün − Tg '+fmt(a.gap,'°C')]);
      if(a.massChange!=null)out.push(['Nem deneyi',c.initialG+' → '+c.finalG+' g · '+c.hours+' saat · %'+c.humidity+' bağıl nem · '+c.ambientC+' °C · Kütle değişimi '+pct(a.massChange)+
        ' · Nem alımı yorumu için diğer kütle değişimlerini dışlayın.']);
      out.push(['Taşıyıcı incelemesi','Duvar birikimi '+answer('sticking')+' · Kapsülleme hedefi '+answer('encapsulation')]);
      if(c.encapsulation==='yes')out.push(['Kapsülleme','Gam arabik ve mevcut taşıyıcı sistemini eşit kuru madde ve aktif yükünde karşılaştırın. Yüzeydeki ve toplam aktif maddeyi ayrı ölçün.']);
      if(c.sticking==='yes'||a.massChange>0||a.gap!=null&&a.gap>=0)
        out.push(['Kontrol denemesi','Taşıyıcısız kontrol ile maltodekstrin ve gam arabik adaylarını aynı koşullarda sınayın. Viskozite, toz nemi, yapışma ve renk kaybını kaydedin. Otomatik ilave yapılmadı.']);
    }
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
  function compareTrials(events,left,right){
    if(left===right)throw Error('İki ayrı kurutma denemesi seçin.');
    const get=id=>{
      const run=events.find(e=>e.id===id&&e.type==='drying');
      const sample=run&&events.find(e=>e.id===run.sampleId&&e.type==='sample');
      if(!sample)throw Error('Kurutma denemesini ve numuneyi kontrol edin.');
      return {run,sample,...trial(run.reading)};
    };
    const a=get(left),b=get(right);
    if(!a.sample.briefId||a.sample.briefId!==b.sample.briefId)throw Error('Aynı talep sürümündeki denemeleri seçin.');
    const notices=[];
    if(a.sample.id!==b.sample.id)notices.push('Farklı numuneler seçildi. Reçete ve parti farklarını inceleyin.');
    if(a.run.method!==b.run.method)notices.push('Proses veya analiz notları farklı. Koşulları doğrulayın.');
    const fa=a.reading.optics?.feed,fb=b.reading.optics?.feed;
    let reason=null;
    if(!fa||!fb)reason='Manuel veya eksik renk verisi. İki denemeye de spektrofotometre ölçümlerini bağlayın.';
    else{
      const projects=typeof module!=='undefined'&&module.exports?require('./projects'):root.ChemProjects;
      const key=x=>projects.opticalKey({spectrum:{...x.spectrum,dryBasis:false}});
      if(fa.ph!==fb.ph||key(fa)!==key(fb)){
        const mismatch=[];
        if(fa.ph!==fb.ph)mismatch.push('pH');
        const x=fa.spectrum,y=fb.spectrum;
        for(const [k,label] of Object.entries({pigment:'pigment',caramelClass:'karamel sınıfı',wavelength:'dalga boyu',pathLength:'küvet',
          methodCode:'yöntem',solvent:'çözücü',window:'cihaz veya aralık'}))
          if(JSON.stringify(x[k])!==JSON.stringify(y[k]))mismatch.push(label);
        if((x.a700==null)!==(y.a700==null)||!!x.jecfa!==!!y.jecfa)mismatch.push('düzeltme');
        reason='Ölçüm koşulları farklı · '+mismatch.join(', ');
      }else if([a,b].some(t=>t.result.retained>100.00001||t.result.colourRecovery>100.00001))
        reason='Renk sonucu %100 üzerinde. Ölçümleri doğrulayın.';
    }
    const diff=k=>a.result[k]==null||b.result[k]==null?null:b.result[k]-a.result[k];
    const delta={dryRecovery:diff('dryRecovery'),retained:reason?null:diff('retained'),colourRecovery:reason?null:diff('colourRecovery'),massChange:null};
    const ca=a.reading.conditions,cb=b.reading.conditions;
    if(a.assessment?.massChange!=null&&b.assessment?.massChange!=null){
      if(['hours','humidity','ambientC'].every(k=>ca[k]===cb[k]))
        delta.massChange=b.assessment.massChange-a.assessment.massChange;
      else notices.push('Nem deneyi sıcaklığı, süresi veya bağıl nemi farklı. Kütle değişimleri karşılaştırılmadı.');
    }
    return {a,b,delta,reason,notices};
  }
  // Compare the wet charge and collected batch only from operator readings.
  // A recipe, planned dry mass or target moisture cannot stand in for a reading.
  function observeSpray(plan,measured){
    if(!plan?.ok||!Number.isFinite(plan.batch)||plan.batch<=0||!Number.isFinite(plan.feedKM))
      throw Error('Önce besleme reçetesini doğrulayın.');
    const {feedKg,feedKM,powder,powderMoisture,feedStrength,powderStrength}=measured||{};
    if(!(Number.isFinite(feedKg)&&feedKg>0&&feedKg<=50000&&Number.isFinite(feedKM)&&feedKM>0&&feedKM<=100))
      throw Error('Tartılan yaş besleme ve ölçülen kuru madde yüzdesi gerekli.');
    if(!(Number.isFinite(powder)&&powder>=0))throw Error('Toplanan toz kütlesini girin.');
    if(powder!==0&&!Number.isFinite(powderMoisture))throw Error('Toplanan tozun ölçülen nemi eksik.');
    if(powder===0&&(powderMoisture!=null||powderStrength!=null))throw Error('Toz toplanmadıysa toz nemi ve renk ölçümünü boş bırakın.');
    if(powder>0&&(feedStrength!=null||powderStrength!=null)&&
      !(Number.isFinite(feedStrength)&&feedStrength>0&&Number.isFinite(powderStrength)&&powderStrength>=0))
      throw Error('Renk hesabı için aynı yöntemle ölçülen iki renk gücünü de girin.');
    const dry=feedKg*(feedKM/100);
    const t=trial({water:feedKg-dry,dry,moisture:plan.moisture,powder,powderMoisture,feedStrength,powderStrength});
    // No target is inferred from experimental inputs. Only the measured outputs are used.
    const {dryRecovery,colourRecovery,retained,recoveredDry,uncollectedDry}=t.result;
    const warnings=t.warnings;
    return {feedKg,feedKM,dry,powder,powderMoisture:powderMoisture??null,
      massDelta:feedKg-plan.batch,solidsDelta:feedKM-plan.feedKM,
      recoveredDry:powder===0?0:recoveredDry,uncollectedDry:powder===0?dry:uncollectedDry,
      dryRecovery:powder===0?0:dryRecovery,colourRecovery:powder===0&&feedStrength>0?0:colourRecovery,
      retained,warnings};
  }
  // Persist only a reproducible recipe snapshot and the operator's raw readings.
  // Calculated values are never imported as experimental evidence.
  const ensure=(ok,msg)=>{if(!ok)throw Error(msg)};
  const exact=(obj,keys)=>ensure(obj&&typeof obj==='object'&&!Array.isArray(obj)&&
    Object.keys(obj).length===keys.length&&keys.every(k=>Object.hasOwn(obj,k)),'Kurutma kayıt alanları geçersiz.');
  const label=(s,n)=>typeof s==='string'&&s.trim()&&s.length<=n&&!/[\u0000-\u001f]/.test(s);
  const rd=()=>typeof module!=='undefined'&&module.exports?require('./rd-engine'):root.ChemRD;
  function spraySource(d,f,batch){
    const p=rd().sprayRecipe(f,batch);
    ensure(p.ok,p.reason);
    const source={v:1,project:d.projectId,revision:d.revisionId||'local',
      position:d.report.formulations.indexOf(f)+1,title:f.title,batch,moisture:p.moisture,
      rows:p.parts.map((r,i)=>[r.name,f.rows[i].form||'',f.rows[i].pct,r.group,r.km])};
    sprayPlan(source);
    return source;
  }
  function sprayPlan(source){
    exact(source,['v','project','revision','position','title','batch','moisture','rows']);
    const {v,project,revision,position,title,batch,moisture,rows}=source;
    ensure(v===1&&label(project,128)&&label(revision,128)&&label(title,320)&&Number.isInteger(position)&&
      position>0&&position<=60&&Array.isArray(rows)&&rows.length>0&&rows.length<=60,'Stüdyo kimliği veya sürümü eksik.');
    const p={extractKg:0,carrierKg:0,addedWater:0,moisture,components:[]};
    const names=[];
    let main=0,carrier=0;
    const recipe=rows.map(row=>{
      ensure(Array.isArray(row)&&row.length===5,'Tartım satırı eksik.');
      const [name,form,pct,group,km]=row;
      ensure(label(name,300)&&(form===''||label(form,300))&&Number.isFinite(pct)&&pct>0&&pct<=100&&
        ['extract','carrier','water'].includes(group)&&Number.isFinite(km)&&km>=0&&km<=100,'Tartım satırı geçersiz.');
      if(group==='water')p.addedWater+=pct;
      if(group==='extract'){p.extractKg+=pct;main+=pct*km}
      if(group==='carrier'){names.push(name.trim());p.carrierKg+=pct;carrier+=pct*km}
      p.components.push([group,km]);
      return {name,form,pct};
    });
    p.extractKM=Math.min(100,main/p.extractKg);
    p.carrierKM=p.carrierKg?Math.min(100,carrier/p.carrierKg):null;
    p.carrier=names.length?names.join(' + '):'yok';
    const plan=rd().sprayRecipe({kind:'spray_feed',targetPhase:'powder',targetForm:'powder_sd',rows:recipe,powderPlan:p},batch);
    ensure(plan.ok,plan.reason);
    return plan;
  }
  function sprayRecord(record){
    exact(record,['source','measured','process']);
    const {source,measured,process}=record,plan=sprayPlan(source);
    exact(measured,['feedKg','feedKM','powder','powderMoisture','feedStrength','powderStrength']);
    ensure(Object.values(measured).every(x=>x===null||Number.isFinite(x))&&
      (measured.feedStrength==null||measured.feedStrength>0),'Ölçüm alanı sayı olmalı.');
    const result=observeSpray(plan,measured);
    exact(process,['machine','atomizer','inlet','outlet','rate','minutes','aw','awTemp']);
    const {machine,atomizer,inlet,outlet,rate,minutes,aw,awTemp}=process;
    ensure(label(machine,64)&&label(atomizer,90),'Kurutucu kodu ve atomizasyon yöntemini girin.');
    const finite=Number.isFinite,temp=x=>finite(x)&&x> -273.15;
    ensure((inlet===null&&outlet===null)||(temp(inlet)&&temp(outlet)),'Giriş ve çıkış hava sıcaklıklarını birlikte girin.');
    ensure((rate===null&&minutes===null)||(finite(rate)&&rate>0&&finite(minutes)&&minutes>0&&finite(rate*minutes)),
      'Ortalama besleme hızını (kg/sa) ve etkin besleme süresini (dk) birlikte girin.');
    ensure((aw===null&&awTemp===null)||(measured.powder>0&&finite(aw)&&aw>=0&&aw<=1&&temp(awTemp)),
      'Toz için su aktivitesi 0–1 arasında olmalı ve ölçüm sıcaklığıyla birlikte girilmeli.');
    const {feedKg,feedKM,powder,powderMoisture,feedStrength,powderStrength}=measured;
    const dry=feedKg*(feedKM/100);
    const {reading}=trial({water:feedKg-dry,dry,moisture:plan.moisture,powder,powderMoisture,feedStrength,powderStrength});
    const delivered=rate===null?null:rate*minutes/60;
    if(delivered!==null&&Math.abs(delivered-feedKg)>1e-8*Math.max(delivered,feedKg))
      result.warnings.push('Debi ve süreden hesaplanan miktar tartımla farklı. Ölçüm belirsizliği ve etkin süreyi kontrol edin.');
    return {plan,reading,result,delivered};
  }
  function sprayReport(record){
    const {source:s,process:c,measured:m}=record;
    const {plan:p,delivered,result:r}=sprayRecord(record);
    const fmt=n=>n.toLocaleString('tr-TR',{maximumSignificantDigits:8});
    return ['Stüdyo '+s.project+' · '+(s.revision==='local'?'Yerel sürüm':'Sürüm '+s.revision)+' · Pilot '+s.position+' · '+s.title,
      'Plan '+fmt(s.batch)+' kg yaş besleme · Hedef nem %'+fmt(s.moisture)+' · Teorik toz '+fmt(p.theoreticalPowder)+' kg',
      ...s.rows.map(([name,form,pct,group,km])=>[name,form,'%'+fmt(pct),'KM %'+fmt(km)].filter(Boolean).join(' · ')),
      'Tartım '+fmt(m.feedKg)+' kg · Ölçülen besleme KM %'+fmt(m.feedKM)+' · Toplanan toz '+fmt(m.powder)+' kg',
      ...(m.powderMoisture==null?[]:['Ölçülen toz nemi %'+fmt(m.powderMoisture)]),
      'KM geri kazanımı %'+fmt(r.dryRecovery)+' · Toplanan '+fmt(r.recoveredDry)+' kg · Toplanmayan '+fmt(r.uncollectedDry)+' kg',
      ...(m.feedStrength==null?[]:['Besleme '+fmt(m.feedStrength)+' E1%'+(m.powderStrength==null?'':' · Toz '+fmt(m.powderStrength)+' E1%')]),
      r.retained==null?'Kuru bazda renk retansiyonu bilinmiyor.':'Kuru bazda renk retansiyonu %'+fmt(r.retained),
      r.colourRecovery==null?'Toplam renk geri kazanımı bilinmiyor.':'Toplam renk geri kazanımı %'+fmt(r.colourRecovery),
      'Kurutucu '+c.machine+' · '+c.atomizer,
      ...(c.inlet===null?[]:['Hava giriş / çıkış '+fmt(c.inlet)+' / '+fmt(c.outlet)+' °C']),
      ...(delivered===null?[]:['Besleme '+fmt(c.rate)+' kg/sa × '+fmt(c.minutes)+' dk ÷ 60 = '+fmt(delivered)+' kg · Tartımdan fark '+fmt(delivered-m.feedKg)+' kg']),
      ...(c.aw===null?[]:['Ölçülen su aktivitesi '+fmt(c.aw)+' · '+fmt(c.awTemp)+' °C']),
      ...r.warnings,'Operatör ölçümü · Üretim veya kalite kabulü verilmedi.'];
  }
  const api={observeSpray,spraySource,sprayPlan,sprayRecord,sprayReport,composition,feedBalance,trial,lines,allocations,compareTrials,conditionKeys};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ChemDrying=api;
})(globalThis);
