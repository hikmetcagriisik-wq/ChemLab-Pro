'use strict';

(function(root){
  const guidance={
    micro:['Mikrobiyolojik uygunsuzluk','Numune bütünlüğü, hammadde veya proses sapması','Yetkili kalite ekibiyle yöntem, laboratuvar raporu, lot ve proses kayıtlarını inceleyin.','Etkilenen lotları belirleyin ve tesisin uygunsuz ürün prosedürünü başlatın.','Hijyen doğrulamasını ve tedarikçi izleme planını gözden geçirin.'],
    separation:['Faz ayrılması','Faz sırası, kesme farkı veya emülgatör uyumsuzluğu','Kontrol partisiyle damlacık boyutunu, viskoziteyi, ekleme sırasını ve sıcaklığı karşılaştırın.','Uygunsuz numuneyi ayırın. Kontrollü pilot denemede tek değişkeni karşılaştırın.','Ekipman, faz sırası ve stabilite kontrollerini proses kaydına ekleyin.'],
    clarity:['Berraklık sapması','Numune hazırlığı, gaz kabarcıkları veya faz uyumsuzluğu','Aynı yöntemle kontrol ve dozlanmış numunenin NTU değerlerini karşılaştırın.','İlgili numuneyi ayırın ve tekrar ölçümle doğrulayın.','Hazırlama sırasını, ölçüm zamanını ve cihaz kontrolünü kaydedin.'],
    colour:['Renk sapması','Ölçüm koşulu, pH, ısıl yük veya ambalaj değişimi','Aynı metot ve referans numuneyle blank, pH, spektrum ve renk farkını kontrol edin.','Cihaz ayarını ve numune hazırlığını doğrulayıp yeniden ölçün.','Referans standardı ve saklama koşulları için periyodik kontrol planlayın.'],
    complaint:['Müşteri şikâyeti','Lot, sevkiyat, depolama veya uygulama farkı','Şahit numune, sevk koşulları ve uygulama dozunu müşteri bulgusuyla karşılaştırın.','Kapsam ve risk için kalite ekibine yönlendirin, bulguyu ve geri bildirimi kaydedin.','Benzer bildirimleri lot ve uygulama düzeyinde izleyin.'],
    allergen:['Alerjen veya etiket sapması','Spesifikasyon, etiket revizyonu veya çapraz temas','Hammadde beyanı, temizlik kanıtı, hat geçişi ve baskı revizyonunu inceleyin.','Kalite ekibinin etkilenen lotları ve dağıtım kapsamını değerlendirmesini sağlayın.','Revizyon doğrulaması ve hat geçiş kontrolleri için sorumluları belirleyin.'],
    supplier:['Hammadde kabulü','Tedarikçi veya ticari form değişikliği','Onaylı spesifikasyon, COA, lot ve kabul analizini karşılaştırın.','Kabul kararını kalite ekibine iletin. Eksik kanıtı tedarikçiden talep edin.','Tedarikçi performansı ve giriş kontrol sıklığını gözden geçirin.']
  };
  const tests={colour:'Renk ve stabilite',sensory:'Duyusal değerlendirme',physical:'Fiziksel stabilite',safety:'Gıda güvenliği incelemesi',pilot:'Pilot proses'};
  function text(value,label,max=500,required=true){
    const s=typeof value==='string'?value.trim():'';
    if((required&&!s)||s.length>max)throw Error(label+' alanını kontrol edin.');
    return s;
  }
  function date(value){
    const d=new Date(value+'T00:00:00Z');
    if(!/^\d{4}-\d{2}-\d{2}$/.test(value)||!Number.isFinite(+d)||d.toISOString().slice(0,10)!==value)
      throw Error('Geçerli bir tarih girin.');
    return value;
  }
  // Only exact, explicitly comparable readings are evaluated. Keep original precision for replay.
  function decimal(value){
    const m=/^([+-]?)(\d{1,15})(?:[.,](\d{1,12}))?$/.exec(value);
    if(!m)return null;
    return BigInt(m[2]+(m[3]||'').padEnd(12,'0'))*(m[1]==='-'?-1n:1n);
  }
  function inspectCertificate(input,sample){
    if(!sample||sample.type!=='sample')throw Error('Önce kontrol edilecek numuneyi seçin.');
    const fields={};
    for(const key of ['specId','certId','coaLot','metric','specUnit','labUnit','specMethod','labMethod','low','high','measured']){
      fields[key]=text(input[key],'Belge ve analiz',100,false);
    }
    if(!fields.specId||!fields.certId||!fields.metric)throw Error('Spesifikasyon sürümü, COA rumuzu ve özellik gerekli.');
    const reasons=[];
    const {specUnit,labUnit,specMethod,labMethod,low,high,measured,coaLot}=fields;
    if(coaLot!==sample.lot)reasons.push('Parti rumuzu eşleşmedi');
    if(!specUnit||specUnit!==labUnit)reasons.push('Birim eksik veya farklı');
    if(!specMethod||specMethod!==labMethod)reasons.push('Yöntem eksik veya farklı');
    const a=decimal(low),b=decimal(high),x=decimal(measured);
    if((low&&a===null)||(high&&b===null))throw Error('Sınırları yalnız sayı olarak girin.');
    if(a!=null&&b!=null&&a>b)throw Error('Alt sınır üst sınırı aşamaz.');
    if(a==null&&b==null)reasons.push('Sayısal sınır eksik');
    if(x==null)reasons.push('Kesin sayısal sonuç gerekli');
    const status=reasons.length?'review':(a!=null&&x<a)||(b!=null&&x>b)?'outside':'inside';
    const label=status==='review'?'İnceleme gerekli · '+reasons.join(' · '):
      status==='outside'?'Spesifikasyon aralığı dışında':'Girilen sınırlar içinde';
    if(input.assayBasis!=null&&input.assayBasis!==''){
      if(!['wet','dry','solids'].includes(input.assayBasis))throw Error('COA analiz esası geçersiz.');
      fields.assayBasis=input.assayBasis;
    }
    return {...fields,status,label};
  }
  const acids=['citric','tartaric','malic','phosphoric','lactic','acetic','ascorbic','succinic','gluconic'];
  const bases=['naoh','koh','nahco3','khco3','na2co3','k2co3','trisodium_cit','caco3'];
  function curveNote(input){
    const type=acids.includes(input.reagent)?'acid':bases.includes(input.reagent)?'base':null;
    if(!type||!input.curve||input.curve.type!==type)throw Error('Reaktif ve ölçüm yönü uyuşmuyor.');
    const raw=input.curve;
    const curve={type,mode:raw.mode,unit:raw.unit,basis:raw.basis,sample:raw.sample,batch:raw.batch,
      start:raw.start,assay:raw.assay,density:raw.density??null,points:text(raw.points,'Titrasyon serisi',4000)};
    if(raw.mode==='forward')curve.addition=raw.addition;
    else curve.target=raw.target;
    const engine=typeof module!=='undefined'&&module.exports?require('./engineering'):root.ChemEngineering;
    const result=engine.titration(curve);
    const measured=input.measured??null;
    if(measured!==null&&(!Number.isFinite(measured)||measured<0||measured>14))throw Error('Doğrulama pH değeri geçersiz.');
    if(!Number.isFinite(input.temp)||input.temp< -60||input.temp>250)throw Error('Ölçüm sıcaklığını kaydedin.');
    const note={category:'titration',reagent:input.reagent,curve,temp:input.temp,measured};
    return {note,result};
  }
  function curveLines(note){
    const {result}=curveNote(note);
    const x=note.curve,fmt=n=>n.toLocaleString('tr-TR',{maximumSignificantDigits:8});
    const unit={active:'g aktif',g:'g stok',ml:'mL stok'}[x.unit];
    return ['Titrasyon · '+note.reagent+' · '+note.temp+' °C · %'+fmt(x.assay)+' k/k'+(x.density?' · '+fmt(x.density)+' g/mL':''),
      'Başlangıç numunesi '+fmt(x.sample)+(x.basis==='kg'?' g':' mL')+' · Parti '+fmt(x.batch)+' '+x.basis,
      'Ölçüm dizisi ('+unit+' / pH) · '+x.points.split(/\r?\n/).join(' | '),
      (result.exact?'Ölçüm noktasında':'Ara tahmin')+' · '+fmt(result.amount)+' '+unit+' · pH '+fmt(result.ph),
      'Parti tahmini '+fmt(result.stockG)+' g stok'+(result.volume===null?'':' / '+fmt(result.volume)+' mL'),
      note.measured===null?'Bağımsız pH doğrulaması yok':'Bağımsız ölçülen pH '+fmt(note.measured)+' · Ölçülen − hesaplanan '+fmt(note.measured-result.ph),
      'Pilot inceleme. Üretim onayı vermez.'];
  }
  function brixEngine(){
    return typeof module!=='undefined'&&module.exports?require('./engineering'):root.ChemEngineering;
  }
  function evidenceSnapshot(input){
    if(input?.category==='brix')return {category:'brix',input:brixEngine().brix(input.input).input};
    if(input?.category==='titration')return curveNote(input).note;
    if(!input||!['study','market'].includes(input.category))throw Error('Önce araştırma veya pazar kaydı seçin.');
    if(input.category==='study'){
      const note={category:'study'};
      for(const k of ['kind','topic','title','date','url','claim','reliability','scope'])
        note[k]=text(input[k],k, k==='url'?1500:2000,!['date','url'].includes(k));
      if(!['Bilimsel kaynak','Şirket tecrübesi','Mühendislik varsayımı','Deneysel tahmin'].includes(note.kind))
        throw Error('Bilgi türü geçersiz.');
      if(note.url){
        const url=new URL(note.url);
        if(url.protocol!=='https:'||url.port||url.username||url.password||/[?&](token|key|signature|access_token|api_key)=/i.test(url.search))
          throw Error('Kaynak için erişim bilgisi içermeyen bir HTTPS adresi girin.');
      }
      note.checked=input.checked===true;
      if(note.kind==='Bilimsel kaynak'&&(!note.checked||!note.url||!/\b(?:1[5-9]\d{2}|20\d{2})\b/.test(note.date)))
        throw Error('Bilimsel kayıt için tarih, bağlantı ve kaynak kontrolü gerekli.');
      return note;
    }
    if(!['TGK','AB','FDA','Diğer'].includes(input.region))throw Error('Pazar geçersiz.');
    const raw=input.review||{},r={};
    for(const k of ['country','category','identity','purpose','reference','rule'])r[k]=text(raw[k],k,500);
    if((input.region==='TGK'&&r.country!=='Türkiye')||(input.region==='FDA'&&r.country!=='ABD'))
      throw Error('Ülke ve pazar uyuşmuyor.');
    r.date=date(raw.date);
    if(r.date>new Date().toISOString().slice(0,10))throw Error('Kontrol tarihi gelecekte olamaz.');
    if(!['Yasak','GMP','Quantum satis','Üst sınır','Belirsiz'].includes(r.rule))throw Error('Koşul geçersiz.');
    for(const k of ['checked','label','allergen','purity'])r[k]=raw[k]===true;
    r.dose=text(raw.dose,'Doz',30,false);
    r.source=text(raw.source,'Girdi',300,false);
    if(r.rule==='Üst sınır'){
      for(const k of ['basis','unit','limit'])r[k]=text(raw[k],k,30);
      if(r.unit==='mg/L')r.density=text(raw.density,'Yoğunluk',30);
      if(r.basis==='Analit')r.assay=text(raw.assay,'Analit',30);
      if(!Array.isArray(raw.sources)||raw.sources.length>100)throw Error('Ek kaynak sayısı geçersiz.');
      r.sources=raw.sources.map(row=>({source:text(row?.source,'Kaynak',300),dose:text(row?.dose,'Doz',30),assay:text(row?.assay,'Analit',30)}));
      const calc=marketEngine().calculate(r);
      if(calc.error)throw Error(calc.error);
    }
    return {category:'market',region:input.region,material:text(input.material,'Çözüm',300),review:r};
  }
  function marketEngine(){
    return typeof module!=='undefined'&&module.exports?require('./market-review'):MarketReview;
  }
  function evidenceLines(note){
    if(note.category==='brix')return brixEngine().brixLines(note.input);
    if(note.category==='titration')return curveLines(note);
    if(note.category==='study')return [note.kind+' · '+note.topic,note.title,note.date,note.url,
      note.checked?'Kaynak kontrolü kullanıcı tarafından işaretlendi.':'Kaynak doğrulanmadı.',
      'Bulgu · '+note.claim,'Güvenilirlik · '+note.reliability,'Geçerlilik koşulları · '+note.scope].filter(Boolean);
    const r=note.review,lines=[note.region+' · '+r.country+' · '+r.category,note.material+' · '+r.identity+' · '+r.purpose,
      r.reference+' · '+r.date,r.rule+' · '+marketEngine().assess(r)];
    if(r.rule==='Üst sınır'){
      lines.push(r.basis+' · Sınır '+r.limit+' '+r.unit+(r.density?' · '+r.density+' kg/L':''));
      for(const row of [r,...r.sources])lines.push((row.source||'Preparat')+' · Doz %'+row.dose+(row.assay?' · Analit %'+row.assay:''));
    }else if(r.dose)lines.push('Doz %'+r.dose);
    for(const [key,label] of [['checked','Kaynak ve kapsam'],['label','Etiket'],['allergen','Alerjen'],['purity','Saflık ve belgeler']])
      lines.push(label+' · '+(r[key]?'Kullanıcı kontrolü':'Bekliyor'));
    return [...lines,'Ön inceleme. Uygunluk onayı değildir.'];
  }
  function snapshot(data){
    const out={};
    for(const k of ['brief','product','matrix','base','family','form','color','undertone','equipment','market','dietary','allergens','solubility']){
      out[k]=text(data[k],k,k==='brief'?4000:300,false);
    }
    if(!(out.product||out.matrix||out.brief))throw Error('Proje masasında bir talep, ürün veya matris girin.');
    for(const [k,min,max] of [['ph',0,14],['temp',-50,250],['batchKg',0.001,50000],['dosePct',0,100],['seconds',0.001,864000]]){
      const n=data[k];
      if(n!=null&&(!Number.isFinite(n)||n<min||n>max))throw Error('Teknik koşul aralık dışında.');
      out[k]=n??null;
    }
    return out;
  }
  // Lot aliases are scoped to one project. A lot can have several sample records.
  function lotGraph(project){
    const samples=new Map(),cancelled=new Set(),forward=new Map(),reverse=new Map();
    for(const e of project.events){
      if(e.type==='sample')samples.set(e.id,e);
      if(e.type==='unlink')cancelled.add(e.linkId);
    }
    const active=project.events.filter(e=>e.type==='consume'&&!cancelled.has(e.id));
    const add=(map,key,edge)=>{
      if(!map.has(key))map.set(key,[]);
      map.get(key).push(edge);
    };
    for(const link of active){
      const from=samples.get(link.inputId).lot,to=samples.get(link.sampleId).lot;
      add(forward,from,{lot:to,link});
      add(reverse,to,{lot:from,link});
    }
    function visit(lot,map){
      const seen=new Set([lot]);
      for(const key of seen)for(const edge of map.get(key)||[])seen.add(edge.lot);
      seen.delete(lot);
      return [...seen];
    }
    return {active,samples,forward,reverse,inputs:lot=>visit(lot,reverse),outputs:lot=>visit(lot,forward)};
  }

  const phaseBands={serum:'Alt serum',oil:'Üst serbest yağ',cream:'Üst kremalaşma tabakası'};
  function phaseResult(reading){
    const production=typeof module!=='undefined'&&module.exports?require('./production'):root.Production;
    const result=production.emulsion(reading);
    if(result.separation==null)throw Error('Tabaka ölçümü, süre ve sıcaklık gerekir.');
    return result;
  }
  function phaseRecord(events,action){
    const r=action.reading;
    if(!r||!Object.hasOwn(phaseBands,action.band)||typeof action.band!=='string')
      throw Error('Ölçülen tabakayı ve konumunu seçin.');
    const method=text(action.method,'Tüp ve yöntem kodu',100);
    const reading={type:r.type,oil:r.oil,water:r.water,total:r.total,layer:r.layer,hours:r.hours,temp:r.temp,limit:r.limit??null};
    phaseResult(reading);
    const startId=action.startId??null;
    const sampleId=action.sampleId;
    if(startId!==null){
      const ref=events.find(e=>e.id===startId&&e.type==='phase'&&!e.startId);
      if(!ref||ref.sampleId!==sampleId||ref.method!==method||ref.band!==action.band||
        ['type','oil','water','total','temp','limit'].some(k=>ref.reading[k]!==reading[k]))
        throw Error('Numune, yöntem, tabaka, fazlar, dolum, sıcaklık ve sınır ilk ölçümle aynı olmalı.');
      if(reading.hours<=ref.reading.hours||events.some(e=>e.type==='phase'&&e.startId===startId&&e.reading.hours===reading.hours))
        throw Error('İlk ölçümden sonra, kaydedilmemiş bir saat girin.');
    }else if(events.some(e=>e.type==='phase'&&!e.startId&&e.sampleId===sampleId&&e.method===method&&e.band===action.band)){
      throw Error('Bu numune, tüp ve tabaka için mevcut seriyi seçin. Farklı denemede ayrı tüp kodu kullanın.');
    }
    return {sampleId,startId,method,band:action.band,reading,owner:text(action.owner,'Sorumlu',80)};
  }
  function phasePoints(series){
    const first=phaseResult(series[0].reading).separation;
    return series.map(e=>{
      const {separation}=phaseResult(e.reading);
      const {hours,layer,total,limit}=e.reading;
      const checks=limit==null?[]:[stabilityCheck('separation','Tabaka yüksekliği oranı (%)',separation,limit)];
      return {id:e.id,hours,layer,total,separation,change:separation-first,checks};
    });
  }

  function append(project,action,id,at=new Date().toISOString()){
    if(!id||project?.events?.some(e=>e.id===id))throw Error('Kayıt kimliği geçersiz.');
    const events=project?.events||[];
    const seq=events.length+1;
    const event={id,seq,at,type:action.type};
    const find=(type,key)=>events.find(e=>e.id===key&&e.type===type);
    if(action.type==='brief'){
      event.data=snapshot(action.data);
      if(!project)project={id,title:text(action.title,'Proje adı',90),account:text(action.account,'Müşteri rumuzu',50,false)};
    }else if(!project)throw Error('Önce proje seçin.');
    else if(action.type==='reference'){
      const origin=find('brief',action.briefId);
      if(!origin)throw Error('Talep sürümü seçin.');
      event.briefId=origin.id;
      event.owner=text(action.owner,'Sorumlu',80);
      event.note=evidenceSnapshot(action.note);
      if(['titration','brix'].includes(event.note.category)){
        const sample=find('sample',action.sampleId);
        if(!sample||sample.briefId!==event.briefId)throw Error('İlgili talep sürümüne ait numuneyi seçin.');
        event.sampleId=sample.id;
      }
      if(event.note.category==='market' && origin.data.market && origin.data.market!=='Global / pazar bazlı' &&
        !marketEngine().markets(origin.data.market).includes(event.note.region))throw Error('Talep sürümü ile inceleme pazarı uyuşmuyor.');
      if(events.some(e=>e.type==='reference'&&e.briefId===origin.id&&e.sampleId===event.sampleId&&JSON.stringify(e.note)===JSON.stringify(event.note)))
        throw Error('Bu inceleme aynı talep sürümünde zaten var.');
    }
    else if(action.type==='sample'){
      const code=text(action.code,'Numune kodu',60);
      if(events.some(e=>e.type==='sample'&&e.code.toLocaleLowerCase('tr-TR')===code.toLocaleLowerCase('tr-TR')))
        throw Error('Bu proje içinde numune kodu daha önce kullanılmış.');
      if(!find('brief',action.briefId))throw Error('Talep sürümü bulunamadı.');
      if(!Object.hasOwn(tests,action.test))throw Error('Deneme türü geçersiz.');
      Object.assign(event,{code,briefId:action.briefId,test:action.test,lot:text(action.lot,'Parti rumuzu',60),
        due:date(action.due),owner:text(action.owner,'Sorumlu',80),acceptance:text(action.acceptance,'Kabul ölçütü')});
      for(const key of ['maxDelta','minRetention']){
        const value=action[key];
        if(value==null)continue;
        if(!Number.isFinite(value)||value<0||(key==='minRetention'&&value>100))
          throw Error('Renk farkı sınırı negatif olamaz. Retansiyon sınırı %0–100 olmalıdır.');
        event[key]=value;
      }
      if(action.recipe){
        const r=action.recipe;
        if(!Number.isSafeInteger(r.version)||r.version<1)throw Error('Reçete sürümü eksik.');
        event.recipe={id:text(r.id,'Reçete kimliği',100),version:r.version,mode:text(r.mode,'Proses',60)};
      }
    }else if(action.type==='consume'){
      const graph=lotGraph(project);
      const from=graph.samples.get(action.inputId)?.lot,to=graph.samples.get(action.sampleId)?.lot;
      if(!from||!to)throw Error('Kaynak ve hedef numunelerini seçin.');
      if(from===to||graph.outputs(to).includes(from))throw Error('Parti kendi girdisi olamaz. Döngüyü kontrol edin.');
      if(graph.forward.get(from)?.some(e=>e.lot===to))throw Error('Bu partiler arasında kayıt var. Toplam kullanım değiştiyse önce bağlantıyı gerekçeyle iptal edin.');
      const used=date(action.date);
      if(graph.reverse.get(from)?.some(e=>e.link.date>used)||graph.forward.get(to)?.some(e=>e.link.date<used))
        throw Error('Kullanım tarihi önceki veya sonraki partiyle çelişiyor.');
      if(!Number.isFinite(action.kg)||action.kg<=0||action.kg>50000)throw Error('Kullanılan kg miktarını kontrol edin.');
      Object.assign(event,{inputId:action.inputId,sampleId:action.sampleId,kg:action.kg,date:used,owner:text(action.owner,'Sorumlu',80)});
    }else if(action.type==='unlink'){
      if(!lotGraph(project).active.some(e=>e.id===action.linkId))throw Error('Etkin parti bağlantısı bulunamadı.');
      Object.assign(event,{linkId:action.linkId,reason:text(action.reason,'İptal gerekçesi',300),owner:text(action.owner,'Sorumlu',80)});
    }else if(action.type==='marketLink'){
      const sample=find('sample',action.sampleId);
      const source=find('reference',action.referenceId);
      if(!sample||source?.note.category!=='market'||sample.briefId!==source.briefId)
        throw Error('Aynı talep sürümünden bir numune ve pazar incelemesi seçin.');
      if(action.confirmed!==true)throw Error('Numune, ticari form, ürün kategorisi ve kullanım kapsamını doğrulayın.');
      if(marketLinks(events,sample.id).some(x=>x.reference.id===source.id))
        throw Error('Pazar incelemesi zaten bu numuneye bağlı.');
      Object.assign(event,{briefId:sample.briefId,sampleId:sample.id,referenceId:source.id,
        owner:text(action.owner,'Sorumlu',80),confirmed:true});
    }else if(action.type==='marketUnlink'){
      const link=find('marketLink',action.linkId);
      if(!link||events.some(e=>e.type==='marketUnlink'&&e.linkId===link.id))
        throw Error('Etkin pazar bağlantısı seçin.');
      Object.assign(event,{briefId:link.briefId,sampleId:link.sampleId,linkId:link.id,
        reason:text(action.reason,'Ayırma gerekçesi',300),owner:text(action.owner,'Sorumlu',80)});
    }else if(action.type==='specification'){
      const sample=find('sample',action.sampleId);
      if(!sample)throw Error('Spesifikasyona ait numuneyi seçin.');
      const versions=events.filter(e=>e.type==='specification'&&e.sampleId===sample.id);
      const prior=versions.at(-1);
      if((action.previousId??null)!==(prior?.id??null))throw Error('Spesifikasyon sürümü değişti. Son kaydı inceleyin.');
      const reference=text(action.reference,'Belge rumuzu ve sürümü',100),issued=date(action.date);
      if(/[\r\n]/.test(reference)||versions.some(e=>e.reference===reference)||prior&&prior.date>issued)
        throw Error('Yeni belge rumuzu ve sürümü ile geçerli belge tarihini girin.');
      const properties={};
      for(const [k,label] of Object.entries(specLabels)){
        const value=text(action.properties?.[k],label,240,false);
        if(/[\r\n]/.test(value))throw Error('Her özelliği tek satıra yazın.');
        if(value)properties[k]=value;
      }
      if(!Object.keys(properties).length)throw Error('Belgeden en az bir ürün özelliği girin.');
      Object.assign(event,{sampleId:sample.id,briefId:sample.briefId,previousId:prior?.id??null,
        reference,date:issued,properties,owner:text(action.owner,'Sorumlu',80)});
    }else if(action.type==='assay'){
      const engine=typeof module!=='undefined'&&module.exports?require('./assay'):root.ChemAssay;
      const p=engine.plan(events,action.assay);
      if(action.confirmed!==true)throw Error('Aynı aktif maddeyi ve dengeleme bileşenini doğrulayın.');
      Object.assign(event,{assay:p.raw,sampleId:p.alternative.sample.id,briefId:p.alternative.sample.briefId,
        owner:text(action.owner,'Sorumlu',80),confirmed:true});
    }else if(action.type==='inspection'){
      const sample=find('sample',action.sampleId);
      Object.assign(event,{sampleId:action.sampleId,date:date(action.date),owner:text(action.owner,'Sorumlu',80)},
        inspectCertificate(action,sample));
      if(action.recheckOf){
        const prior=find('inspection',action.recheckOf);
        if(!prior||prior.sampleId!==event.sampleId||prior.metric!==event.metric||prior.date>event.date||
          events.some(e=>e.recheckOf===prior.id))throw Error('Tekrar kontrolü son kayıt, aynı numune, özellik ve geçerli tarih gerektirir.');
        event.recheckOf=prior.id;
        event.reason=text(action.reason,'Tekrar kontrol gerekçesi',300);
      }
    }else if(action.type==='offerTrial'){
      const record=offerRecord(action.record);
      const links=trialLinks(events,record);
      for(const key of ['sampleId','controlId','briefId','linkedIds']){
        if(JSON.stringify(action[key])!==JSON.stringify(links[key]))throw Error('Numune bağlantısı değişti. Denemeyi kontrol edin.');
      }
      if(events.some(e=>e.type==='offerTrial'&&e.sampleId===links.sampleId&&e.record.colour.recordedAt===record.colour.recordedAt))
        throw Error('Bu pilot ölçümü proje geçmişinde zaten var.');
      Object.assign(event,links,{owner:text(action.owner,'Sorumlu',80),record});
    }else if(action.type==='drying'){
      if(!find('sample',action.sampleId))throw Error('Kurutma denemesi için numune seçin.');
      const runCode=text(action.runCode,'Kurutma deneme kodu',60);
      if(events.some(e=>e.type==='drying'&&e.sampleId===action.sampleId&&
          e.runCode.toLocaleLowerCase('tr-TR')===runCode.toLocaleLowerCase('tr-TR')))
        throw Error('Bu numunede kurutma deneme kodu zaten kullanıldı.');
      const engine=typeof module!=='undefined'&&module.exports?require('./drying'):root.ChemDrying;
      const {reading}=engine.trial(action.reading);
      if(action.studio!==undefined){
        const {reading:expected}=engine.sprayRecord(action.studio);
        if(JSON.stringify(expected)!==JSON.stringify(reading))throw Error('Pilot ölçümleri ve kurutma kaydı uyuşmuyor.');
        const source=action.studio.source,sample=find('sample',action.sampleId);
        const origin=find('brief',sample.briefId);
        if(sample.test!=='pilot'||origin?.data.batchKg!==source.batch||
           origin.data.brief!=='Sprey kurutma · '+source.project+' · '+source.revision||
           origin.data.product!==source.title.slice(0,300)||
           events.some(e=>e.studio&&JSON.stringify(e.studio.source)!==JSON.stringify(source)))
          throw Error('Stüdyo kaynağı veya pilot sürümü değişti.');
        event.studio=structuredClone(action.studio);
      }
      if(action.confirmed!==true)throw Error('Numune ve ölçüm esaslarını doğrulayın.');
      Object.assign(event,{sampleId:action.sampleId,runCode,reading,confirmed:true,
        method:text(action.method,'Kurutma ve analiz koşulları'),owner:text(action.owner,'Sorumlu',80),date:date(action.date)});
    }else if(action.type==='phase'){
      if(!find('sample',action.sampleId))throw Error('Numune seçin.');
      Object.assign(event,phaseRecord(events,action));
    }else if(action.type==='observation'){
      if(!find('sample',action.sampleId))throw Error('Numune seçin.');
      Object.assign(event,{sampleId:action.sampleId,method:text(action.method,'Yöntem'),result:text(action.result,'Ölçüm veya bulgu'),
        owner:text(action.owner,'Kaydı yapan',80),date:date(action.date)});
    }else if(action.type==='stability'){
      if(!find('sample',action.sampleId))throw Error('Numune seçin.');
      const method=text(action.method,'Ölçüm yöntemi',150);
      const storage=text(action.storage,'Saklama koşulu',150);
      const day=action.day;
      if(!Number.isSafeInteger(day)||day<0||day>36500)throw Error('Geçerli bir deneme günü girin.');
      const matches=events.filter(e=>e.type==='stability'&&e.sampleId===action.sampleId&&e.method===method&&e.storage===storage);
      if(matches.some(e=>e.day===day))throw Error('Bu gün için ölçüm mevcut. Ayrı seri için numune veya koşul tanımlayın.');
      if(day>0&&!matches.some(e=>e.day===0))throw Error('Aynı numune, yöntem ve saklama koşulunda önce 0. gün ölçümü gerekir.');
      const lab=action.lab;
      if(!Array.isArray(lab)||lab.length!==3||!lab.every(v=>Number.isFinite(v)&&Math.abs(v)<=1000)||lab[0]<0||lab[0]>100)
        throw Error('L* 0–100 arasında olmalı, a* ve b* gereklidir.');
      if(action.strength!=null&&(!Number.isFinite(action.strength)||action.strength<0))
        throw Error('E1% değeri negatif olamaz.');
      Object.assign(event,{sampleId:action.sampleId,method,storage,day,lab:lab.slice(),strength:action.strength??null,
        owner:text(action.owner,'Sorumlu',80)});
      if(action.ph!=null){
        if(!Number.isFinite(action.ph)||action.ph<0||action.ph>14)throw Error('Ölçülen pH 0–14 aralığında olmalı.');
        event.ph=action.ph;
      }
      if(action.target!=null){
        const {lab:standard,limit,code}=action.target;
        if(day!==0||!Array.isArray(standard)||standard.length!==3||
          ![...standard].every(v=>Number.isFinite(v)&&Math.abs(v)<=1000)||standard[0]<0||standard[0]>100||
          (limit!=null&&(!Number.isFinite(limit)||limit<0)))
          throw Error('Hedef renk için 0. günde geçerli CIELAB koordinatları ve negatif olmayan tolerans gerekir.');
        event.target={code:text(code,'Renk standardı',64),lab:standard.slice(),limit:limit??null};
      }
      if(action.clarity!=null){
        const c=action.clarity;
        if(day!==0||c.sample!==find('sample',action.sampleId).code||event.ph!==c.ph||
          ![c.before,c.after,c.limit].every(n=>Number.isFinite(n)&&n>=0)||
          !Number.isFinite(c.dose)||c.dose<=0||c.dose>100||!Number.isFinite(c.ph))
          throw Error('Berraklık deneyi için başlangıç numunesi, pH, doz ve NTU değerleri uyuşmalıdır.');
        event.clarity={sample:c.sample,method:text(c.method,'Berraklık yöntemi',64),before:c.before,
          after:c.after,limit:c.limit,dose:c.dose,ph:c.ph};
      }
      if(action.spectrum!=null){
        const {raw,strength}=spectrum(action.spectrum);
        if(raw.sampleCode!=null&&raw.sampleCode!==find('sample',action.sampleId).code)
          throw Error('Spektrofotometre numune kodu seçilen numuneyle uyuşmuyor.');
        if(event.strength!==null&&event.strength!==strength)throw Error('E1% ve ham ölçüm uyuşmuyor.');
        event.spectrum=raw;
        event.strength=strength;
      }
      if(day>0&&event.strength!=null&&opticalKey(matches.find(e=>e.day===0))!==opticalKey(event))
        throw Error('E1% esası, cihaz aralığı, sınıf, hazırlama yöntemi, pigment, dalga boyu, çözücü, küvet veya A700 yöntemi başlangıçla uyuşmuyor. Farklı yöntem için yeni seri açın.');
    }else if(action.type==='issue'){
      if(!find('sample',action.sampleId))throw Error('İzlenebilir bir numune seçin.');
      if(!Object.hasOwn(guidance,action.kind))throw Error('Uygunsuzluk türü geçersiz.');
      if(action.stabilityId!=null||action.criterion!=null){
        const phase=action.criterion==='separation';
        const reading=find(phase?'phase':'stability',action.stabilityId);
        if(!reading||reading.sampleId!==action.sampleId||action.trialId||action.readingAt||action.inspectionId||
            action.kind!==(phase?'separation':action.criterion==='clarity'?'clarity':'colour'))
          throw Error('Stabilite kaydı, numune ve sapma türü eşleşmeli.');
        const point=phase?phasePoints([reading])[0]:
          stability({events},reading.sampleId,reading.method,reading.storage).find(x=>x.id===reading.id);
        const check=point?.checks.find(x=>x.key===action.criterion);
        if(check?.status!=='outside')throw Error('Yalnız ölçülmüş sınır aşımı bağlanabilir.');
        if(events.some(e=>e.stabilityId===reading.id&&e.criterion===check.key))
          throw Error('Bu ölçüm ve ölçüt için uygunsuzluk zaten kayıtlı.');
        Object.assign(event,{stabilityId:reading.id,criterion:check.key});
      }
      if(action.trialId||action.readingAt){
        const match=colourExceptions(events).find(x=>x.trial.id===action.trialId&&x.sample.id===action.sampleId&&x.reading.recordedAt===action.readingAt);
        if(action.kind!=='colour'||!match||action.inspectionId)throw Error('Sınırı aşan ölçüm, numune veya bulgu türü uyuşmuyor.');
        if(match.issue)throw Error('Bu renk ölçümü için zaten bir uygunsuzluk kaydı var.');
        event.trialId=action.trialId;event.readingAt=action.readingAt;
      }
      if(action.inspectionId){
        const check=find('inspection',action.inspectionId);
        if(!check||check.sampleId!==action.sampleId||action.kind!=='supplier'||check.status==='inside')
          throw Error('İnceleme ile numune veya bulgu türü eşleşmiyor.');
        if(events.some(e=>e.inspectionId===check.id))throw Error('Bu kontrol için zaten bir uygunsuzluk kaydı var.');
        event.inspectionId=check.id;
      }
      Object.assign(event,{kind:action.kind,sampleId:action.sampleId,finding:text(action.finding,'Bulgu'),owner:text(action.owner,'Sorumlu',80),
        containment:text(action.containment,'İlk önlem'),due:date(action.due)});
    }else if(action.type==='plan'||action.type==='verify'){
      const issue=find('issue',action.issueId);
      if(!issue)throw Error('Uygunsuzluk kaydı bulunamadı.');
      const related=events.filter(e=>e.issueId===action.issueId);
      if(related.some(e=>e.type==='verify'&&e.effective))throw Error('Etkinliği doğrulanmış kayıt değiştirilmez.');
      event.issueId=action.issueId;
      event.owner=text(action.owner,'Sorumlu',80);
      if(action.type==='plan'){
        Object.assign(event,{cause:text(action.cause,'Kök neden'),proof:text(action.proof,'Neden kanıtı'),
          corrective:text(action.corrective,'Düzeltici faaliyet'),preventive:text(action.preventive,'Önleyici faaliyet'),due:date(action.due)});
      }else{
        const current=related.at(-1);
        if(current?.type!=='plan')throw Error('Önce doğrulanmış kök neden ve faaliyet planı kaydedin.');
        if(typeof action.effective!=='boolean')throw Error('Etkinlik kararı gerekli.');
        if(action.phaseTiming!=null&&(!action.followUpId||issue.criterion!=='separation'))
          throw Error('Faz ölçümü bağlantısı eksik.');
        if(action.followUpId&&issue.criterion==='separation'){
          const match=phaseFollowUps(events,issue,current).find(x=>x.event.id===action.followUpId);
          if(!match||match.event.at>at)throw Error('Plan sonrası karşılaştırılabilir faz ölçümü bulunamadı.');
          const {implementedAt,observedAt}=action.phaseTiming??{};
          const validDate=s=>typeof s==='string'&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString()===s;
          if(!validDate(implementedAt)||!validDate(observedAt)||Date.parse(implementedAt)<Date.parse(current.at)||
            Date.parse(observedAt)>Date.parse(match.event.at)||Date.parse(observedAt)-Date.parse(implementedAt)<match.event.reading.hours*3600000)
            throw Error('Uygulama plan kaydından önce olamaz. Ölçüm zamanı bekleme süresini kapsamalı ve ölçüm kaydından sonra olmamalı.');
          if(action.effective&&!match.within)throw Error('İç sınırı aşan faz ölçümüyle etkinlik doğrulanamaz.');
          event.followUpId=match.event.id;
          event.phaseTiming={implementedAt,observedAt};
        }else if(action.followUpId){
          const follow=followUpTrials(events,issue,current).find(t=>t.id===action.followUpId);
          if(!follow||follow.record.colour.recordedAt>at)throw Error('Faaliyet sonrası karşılaştırılabilir ölçüm bulunamadı.');
          if(action.effective&&!follow.record.colour.within)throw Error('Sınırı aşan ölçüm etkinlik kanıtı olarak onaylanamaz.');
          event.followUpId=follow.id;
        }
        Object.assign(event,{planId:current.id,effective:action.effective,evidence:text(action.evidence,'Etkinlik kanıtı')});
      }
    }else throw Error('Geçersiz işlem.');
    return {...project,updated:at,version:seq,events:[...events,event]};
  }
  function colourExceptions(events){
    const samples=new Map(),failures=new Map(),tracked=new Map();
    const key=(id,date)=>id+'@'+date;
    const closed=new Set(events.filter(e=>e.type==='verify'&&e.effective).map(e=>e.issueId));
    for(const e of events){
      if(e.type==='sample')samples.set(e.code,e);
      if(e.type==='issue'&&e.trialId)tracked.set(key(e.sampleId,e.readingAt),e);
      if(e.type!=='offerTrial')continue;
      for(const reading of [...e.record.previousColours,e.record.colour]){
        if(reading.within)continue;
        const sample=samples.get(reading.sampleCode);
        const k=key(sample.id,reading.recordedAt);
        if(!failures.has(k))failures.set(k,{trial:e,reading,sample});
      }
    }
    return Array.from(failures,([k,data])=>{
      const issue=tracked.get(k);
      return {...data,issue,state:!issue?'İnceleme bekliyor':closed.has(issue.id)?'Etkinlik doğrulandı':'Uygunsuzluk açık'};
    });
  }
  function phaseContext(events,issue,plan){
    if(issue?.criterion!=='separation'||plan?.type!=='plan'||plan.issueId!==issue.id)return null;
    const source=events.find(e=>e.type==='phase'&&e.id===issue.stabilityId);
    const initial=events.find(e=>e.type==='sample'&&e.id===issue.sampleId);
    if(!source||!initial||source.sampleId!==initial.id||source.at>plan.at)return null;
    const samples=events.filter(e=>e.type==='sample'&&e.id!==initial.id&&e.briefId===initial.briefId&&
      e.seq>plan.seq&&e.at>=plan.at);
    return {initial,source,samples};
  }
  function phaseFollowUps(events,issue,plan){
    const context=phaseContext(events,issue,plan);
    if(!context)return [];
    const {initial,source,samples}=context;
    const byId=new Map(samples.map(s=>[s.id,s]));
    const before=phaseResult(source.reading).separation;
    const out=[];
    for(const e of events){
      if(e.type!=='phase'||!byId.has(e.sampleId)||e.method!==source.method||e.band!==source.band)continue;
      const sample=byId.get(e.sampleId);
      if(e.seq<=sample.seq||e.at<sample.at||e.seq<=plan.seq||
        ['type','oil','water','total','hours','temp','limit'].some(k=>e.reading[k]!==source.reading[k]))continue;
      if(Date.parse(e.at)-Date.parse(plan.at)<e.reading.hours*3600000)continue;
      const after=phaseResult(e.reading);
      out.push({event:e,initial,source,sample,before,after:after.separation,change:after.separation-before,within:after.exceeds===false});
    }
    return out;
  }
  function followUpTrials(events,issue,plan){
    if(!issue?.trialId||plan?.type!=='plan'||plan.issueId!==issue.id)return [];
    const initial=events.find(e=>e.id===issue.trialId);
    const prior=[...initial.record.previousColours,initial.record.colour].find(c=>c.recordedAt===issue.readingAt&&
      events.find(e=>e.id===issue.sampleId).code===c.sampleCode);
    return events.filter(e=>{
      if(e.type!=='offerTrial'||e.briefId!==initial.briefId||e.seq<=plan.seq)return false;
      const c=e.record.colour;
      return c.recordedAt>plan.at&&c.recordedAt>prior.recordedAt&&c.referenceCode===prior.referenceCode&&
        c.method===prior.method&&c.space===prior.space&&c.limit===prior.limit&&c.standard.every((n,i)=>n===prior.standard[i]);
    });
  }
  const specLabels={appearance:'Görünüm ve fiziksel form',solubility:'Çözünürlük ve dispersiyon',
    use:'Kullanım ve hazırlama koşulları',pack:'Ambalaj',storage:'Saklama koşulları',
    shelf:'Raf ömrü ve dayanağı',allergen:'Alerjen beyanı',label:'Etiket bilgisi'};
  function marketLinks(events,sampleId){
    const inactive=new Set(events.filter(e=>e.type==='marketUnlink').map(e=>e.linkId));
    const references=new Map(events.filter(e=>e.type==='reference').map(e=>[e.id,e]));
    return events.filter(e=>e.type==='marketLink'&&(!sampleId||e.sampleId===sampleId)&&!inactive.has(e.id))
      .map(link=>({link,reference:references.get(link.referenceId)}));
  }
  function technicalSheet(project,briefId,sampleId){
    const events=project.events,graph=lotGraph(project),sample=graph.samples.get(sampleId);
    const request=events.find(e=>e.type==='brief'&&e.id===briefId);
    if(!sample||!request||sample.briefId!==briefId)throw Error('Talep sürümünü ve bağlı numuneyi seçin.');
    const {data:d}=request;
    const selected=events.filter(e=>e.sampleId===sample.id);
    const latest=selected.filter(e=>e.type==='specification').at(-1);
    const warnings=[],sections=[],actions=[];
    function task(kind,label,event){
      if(!actions.some(t=>t.kind===kind&&t.id===event?.id))
        actions.push(event?{kind,label,id:event.id}:{kind,label});
    }
    const clean=s=>String(s).replace(/[\r\n\u2028\u2029]+/g,' ');
    const section=(heading,rows)=>sections.push({heading,rows:rows.map(clean)});
    const fmt=(v,unit='')=>v==null?'belirtilmedi':v.toLocaleString('tr-TR',{maximumSignificantDigits:10})+unit;
    const identity='Talep #'+request.seq+' · Numune '+clean(sample.code)+' · Parti '+clean(sample.lot)+
      (sample.recipe?' · Reçete v'+sample.recipe.version:'')+' · Proje sürümü '+project.version;
    section('Talep hedefleri',[
      'Uygulama · '+([d.product,d.matrix,d.form].filter(Boolean).join(' / ')||'belirtilmedi'),
      'Renk ve alt ton · '+([d.color,d.undertone].filter(Boolean).join(' / ')||'belirtilmedi'),
      'pH '+fmt(d.ph)+' · Sıcaklık '+fmt(d.temp,' °C')+' · Süre '+fmt(d.seconds,' sn')+' · Doz '+fmt(d.dosePct,' %'),
      'Pazar · '+(d.market||'belirtilmedi')+' · Etiket ve alerjen talebi · '+([d.dietary,d.allergens].filter(Boolean).join(' / ')||'belirtilmedi')]);
    if(!latest)warnings.push('Ürün spesifikasyonu girilmedi.');
    else if(Object.keys(latest.properties).length<Object.keys(specLabels).length)
      warnings.push('Spesifikasyonda belgesi eksik özellikler var.');
    if(!latest||Object.keys(latest.properties).length<Object.keys(specLabels).length)
      task('specification',latest?'Spesifikasyonu güncelle':'Spesifikasyon ekle');
    section('Ürün spesifikasyonu',[
      latest?'Belge #'+latest.seq+' · '+latest.reference+' · '+latest.date:'Belge bekleniyor',
      ...Object.entries(specLabels).map(([k,label])=>label+' · '+(latest?.properties[k]||'belgelenmedi'))]);
    const superseded=new Set(events.filter(e=>e.type==='inspection'&&e.recheckOf).map(e=>e.recheckOf));
    const current=events.filter(e=>e.type==='inspection'&&!superseded.has(e.id));
    const certs=current.filter(e=>e.sampleId===sample.id);
    const metrics=new Set();
    if(!certs.length){
      warnings.push('Bu numune için COA kaydı yok.');
      task('inspection','COA kontrolü ekle');
    }
    const results=[];
    for(const c of certs){
      const key=c.metric.normalize().toLocaleLowerCase('tr-TR');
      if(metrics.has(key)){
        warnings.push(c.metric+' için birden fazla bağımsız kontrol var. Belge sürümlerini karşılaştırın.');
        task('record','COA #'+c.seq+' incele',c);
      }
      if(c.status!=='inside')task('recheck','COA #'+c.seq+' tekrar kontrolü',c);
      metrics.add(key);
      if(c.coaLot!==sample.lot){warnings.push('COA #'+c.seq+' parti rumuzu farklı. Sonuç dışarıda bırakıldı.');continue}
      if(c.status==='review'){warnings.push('COA #'+c.seq+' · '+c.label);continue}
      if(c.status==='outside')warnings.push('COA #'+c.seq+' · '+c.label);
      const basis=({wet:'tartılan üründe aktif',dry:'kuru bazda aktif',solids:'toplam kuru madde'})[c.assayBasis];
      results.push(c.metric+(basis?' ('+basis+')':'')+' · '+c.measured+' '+c.labUnit+' · '+c.label+
        ' · Sınır '+(c.low||'—')+' … '+(c.high||'—')+' '+c.specUnit+' · '+c.specId+
        ' · Yöntem '+c.labMethod+' · COA #'+c.seq+' '+c.certId+' · '+c.date);
    }
    section('Parti analiz belgesi',results.length?results:['Gösterilebilir ölçüm yok.']);
    const readings=selected.filter(e=>e.type==='stability');
    if(readings.length)section('Numune ölçümleri',readings.map(e=>'#'+e.seq+' · '+e.method+' · '+e.storage+' · Gün '+e.day+
      ' · CIELAB '+e.lab.map(x=>fmt(x)).join(' / ')+(e.ph!=null?' · pH '+fmt(e.ph):'')+
      (e.strength!=null?' · E1% '+fmt(e.strength)+(e.spectrum?' · '+e.spectrum.wavelength+' nm · '+(e.spectrum.dryBasis?'kuru baz':'tartılan numune'):' · manuel'):'')
    ));
    const links=marketLinks(events,sampleId);
    const reviews=events.filter(e=>e.type==='reference'&&e.note.category==='market'&&e.briefId===briefId);
    if(d.market||reviews.length){
      const rows=[];
      const targets=d.market&&d.market!=='Global / pazar bazlı'?marketEngine().markets(d.market):[];
      if(!targets.length)warnings.push('Hedef ülkeyi ve pazar kapsamını ayrıca doğrulayın.');
      for(const region of targets)if(!links.some(x=>x.reference.note.region===region))
        warnings.push(region+' · Numuneye bağlı inceleme yok.');
      for(const {reference} of links){
        const {region,review:r}=reference.note;
        const tag=region+' #'+reference.seq+' · ';
        rows.push(tag+r.country+' · '+r.category+' · '+r.identity+' · '+r.purpose+' · '+r.rule+' · '+r.date);
        const assessment=marketEngine().sampleAssessment(r,d.dosePct);
        rows.push(...assessment.lines);
        warnings.push(...assessment.warnings.map(w=>tag+w));
        if(assessment.warnings.length)task('record',tag+'İncelemeyi aç',reference);
      }
      if(reviews.length>links.length)task('marketLink','Pazar incelemesi bağla');
      if(links.length)task('marketUnlink','Pazar bağlantısını gözden geçir');
      section('Pazar ön incelemesi',rows.length?[...rows,'Girilen koşullar geçerlilik veya izin onayı sağlamaz. Kaynakları iç rapordaki inceleme numaralarıyla kontrol edin.']:
        ['Numuneye inceleme bağlanmadı. Satış veya formülasyondan kayıt hazırlayın.']);
    }
    // Other lots can trigger a warning, but their measurements and identifiers stay out of the sheet.
    const lots=new Set([sample.lot,...graph.inputs(sample.lot)]);
    const related=id=>lots.has(graph.samples.get(id)?.lot);
    const {open,exceptions,review}=summarize(project);
    if(open.some(e=>related(e.sampleId)))warnings.push('Partide veya bağlı girdilerde açık uygunsuzluk var.');
    if(current.some(e=>e.sampleId!==sampleId&&related(e.sampleId)&&e.status!=='inside'))
      warnings.push('İlgili diğer numunelerde COA incelemesi gerekli.');
    if(exceptions.some(e=>related(e.sample.id)&&e.state!=='Etkinlik doğrulandı'))
      warnings.push('İlgili pilot renk sapmasının incelemesi tamamlanmadı.');
    if(events.some(e=>related(e.sampleId)&&review.points.get(e.id)?.checks.some(c=>c.status!=='inside'&&!c.closed)))
      warnings.push('İlgili stabilite veya faz kontrolleri eksik ya da sınır dışında.');
    const trace=()=>task('trace','Parti izini incele');
    for(const issue of open){
      if(!related(issue.sampleId))continue;
      if(issue.sampleId!==sample.id){trace();continue}
      const verify=events.filter(e=>e.issueId===issue.id).at(-1)?.type==='plan';
      task(verify?'verify':'plan','#'+issue.seq+(verify?' etkinliğini kontrol et':' için CAPA hazırla'),issue);
    }
    if(current.some(e=>e.sampleId!==sampleId&&related(e.sampleId)&&e.status!=='inside'))trace();
    for(const item of exceptions){
      if(!related(item.sample.id)||item.state==='Etkinlik doğrulandı'||item.issue)continue;
      if(item.sample.id!==sampleId)trace();
      else task('record','Pilot #'+item.trial.seq+' incele',item.trial);
    }
    for(const e of events){
      if(!related(e.sampleId)||!review.points.get(e.id)?.checks.some(c=>c.status!=='inside'&&!c.closed&&!c.issueId))continue;
      if(e.sampleId!==sampleId)trace();
      else task('reading','Ölçüm #'+e.seq+' incele',e);
    }
    const notice='İç inceleme taslağı · Hedefler ve ölçülen sonuçlar ayrı değerlendirilir. Ürün kabulü, raf ömrü veya mevzuat uygunluğu için yetkili doğrulaması gerekir.';
    const title='Teknik veri sayfası taslağı';
    const text=[title,identity,notice,...sections.flatMap(s=>['',s.heading,...s.rows]),
      ...(warnings.length?['','İnceleme gerekenler',...warnings.map(clean)]:[])].join('\n');
    return {title,identity,sections,warnings:warnings.map(clean),notice,text,actions};
  }

  function summarize(p){
    const samples=p.events.filter(e=>e.type==='sample');
    const open=p.events.filter(e=>e.type==='issue'&&!p.events.some(v=>v.issueId===e.id&&v.type==='verify'&&v.effective));
    const briefs=p.events.filter(e=>e.type==='brief');
    const handled=new Set(p.events.flatMap(e=>[e.inspectionId,e.recheckOf]).filter(Boolean));
    const pending=p.events.filter(e=>e.type==='inspection'&&e.status!=='inside'&&!handled.has(e.id));
    const exceptions=colourExceptions(p.events);
    return {samples,open,briefs,latest:briefs.at(-1),pending,exceptions,review:stabilityReview(p.events)};
  }

  // Keep the measurement inputs, never trust a precomputed strength in a restored backup.
  function spectrum(input){
    const raw={pigment:text(input.pigment,'Pigment',60),solvent:text(input.solvent,'Çözücü',200)};
    for(const key of ['wavelength','pathLength','massG','prepVolume','df','abs','blank']){
      const value=input[key];
      if(!Number.isFinite(value)||(key==='abs'||key==='blank'?value<0:value<=0))
        throw Error('Spektrofotometre girdilerini kontrol edin.');
      raw[key]=value;
    }
    raw.a700=input.a700??null;
    if(raw.wavelength>2500||raw.df<1||(raw.a700!==null&&
        (raw.pigment!=='betalain'||raw.wavelength!==536||!Number.isFinite(raw.a700)||raw.a700<0)))
      throw Error('Dalga boyu, seyreltme veya A700 düzeltmesi geçersiz.');
    const net=raw.abs-raw.blank-(raw.a700??0);
    if(input.window!=null){
      const engine=typeof module!=='undefined'&&module.exports?require('./engineering'):root.ChemEngineering;
      raw.window=engine.checkAbsorbance(net,input.window);
    }
    const denominator=raw.massG*100/raw.prepVolume*raw.pathLength;
    const strength=net*raw.df/denominator;
    if(!Number.isFinite(denominator)||denominator<=0||!Number.isFinite(strength)||strength<0)throw Error('Net absorbans veya E1% geçersiz.');
    // Older records omit all optional fields and retain their original mass basis.
    if(input.sampleCode!=null)raw.sampleCode=text(input.sampleCode,'Spektro numune kodu',60);
    if(input.methodCode!=null)raw.methodCode=text(input.methodCode,'Hazırlama yöntemi',80);
    if(input.caramelClass!=null){
      if(raw.pigment!=='caramel'||!['E150a','E150b','E150c','E150d'].includes(input.caramelClass))
        throw Error('Karamel sınıfı geçersiz.');
      raw.caramelClass=input.caramelClass;
    }
    let dryStrength=null,colourIntensity=null;
    if(input.solids!=null){
      if(!Number.isFinite(input.solids)||input.solids<=0||input.solids>100)
        throw Error('Ölçülen kuru madde sıfırdan büyük ve en çok %100 olmalı.');
      raw.solids=input.solids;
      dryStrength=strength/(raw.solids/100);
      if(!Number.isFinite(dryStrength))throw Error('Kuru madde düzeltmesini kontrol edin.');
    }
    if(input.dryBasis!=null&&typeof input.dryBasis!=='boolean')throw Error('Ölçüm esası geçersiz.');
    if(input.dryBasis){
      if(dryStrength===null)throw Error('Kuru baz için numunenin ölçülen kuru maddesi gerekiyor.');
      raw.dryBasis=true;
    }
    if(input.jecfa!=null&&typeof input.jecfa!=='boolean')throw Error('Karamel yöntem onayı geçersiz.');
    if(input.jecfa){
      if(!raw.caramelClass||!raw.methodCode||dryStrength===null||raw.wavelength!==610||
        raw.pathLength!==1||raw.massG!==0.1||raw.prepVolume!==100||raw.df!==1||
        !/^(su|saf su|water|distilled water|distile su|deiyonize su|deionized water)$/i.test(raw.solvent))
        throw Error('Karamel için sınıf, metot, ölçülmüş kuru madde, su, 0,1 g / 100 mL, DF 1, 610 nm ve 1 cm gerekir.');
      raw.jecfa=true;
      colourIntensity=dryStrength/10;
    }
    let calibration=null;
    if(input.calibration!=null){
      const engine=typeof module!=='undefined'&&module.exports?require('./engineering'):root.ChemEngineering;
      const {points,reference,mgKg}=input.calibration;
      const model=engine.calibrate(points,raw.window);
      const calculated=engine.concentration(model,net,raw.df,raw.massG,raw.prepVolume);
      if(mgKg!==undefined&&calculated.mgKg!==mgKg)throw Error('Standart noktaları ve kayıtlı derişim uyuşmuyor.');
      raw.calibration={reference:text(reference,'Referans madde ve metot',100),
        points:points.map(([x,y])=>[x,y]),mgKg:calculated.mgKg};
      calibration={...calculated,r2:model.r2,slope:model.slope,intercept:model.intercept};
    }
    return {raw,strength:raw.dryBasis?dryStrength:strength,asIs:strength,dryStrength,colourIntensity,calibration};
  }
  // Compare only E1% recalculated on weighed commercial material, never catalogue labels.
  function offerRecord(input){
    if(input?.schema!=='chemlab.offer-trial.v2'||!input.colour||!Array.isArray(input.previousColours)||
        input.previousColours.length>500||typeof input.performanceDeclared!=='boolean')
      throw Error('pH ve son ürün ölçümü içeren geçerli bir deneme dosyası seçin.');
    const iso=value=>{
      if(typeof value!=='string'||!Number.isFinite(Date.parse(value))||new Date(value).toISOString()!==value)
        throw Error('Deneme kayıt zamanı geçersiz.');
      return value;
    };
    const read=(entry,letters)=>{
      if(!entry||!letters.includes(entry.candidate)||!['liquid_concentrate','extract','extract_powder','standard_powder','oleoresin','emulsion','other'].includes(entry.commercialForm))
        throw Error('Aday ve ticari formu kontrol edin.');
      const {spectrum,ph,asIs}=offerMeasurement({...entry,pigment:entry.spectrum?.pigment,materialId:entry.candidate});
      if(asIs!==entry.asIs)throw Error('E1% değeri ham ölçümle uyuşmuyor.');
      return {candidate:entry.candidate,commercialForm:entry.commercialForm,spectrum,ph,asIs,dosePct:entry.dosePct};
    };
    const reference=read(input.reference,['A']),trial=read(input.trial,['B','C']);
    const measured=e=>({...e,pigment:e.spectrum.pigment,materialId:e.candidate});
    const engine=typeof module!=='undefined'&&module.exports?require('./engineering'):root.ChemEngineering;
    const base=engine.applicationDose(reference.dosePct,'pct');
    if(!base||base.pct!==reference.dosePct||offerTrial(measured(reference),measured(trial),base.pct,'pct').pct!==trial.dosePct)
      throw Error('Deneme dozu ölçümlerle uyuşmuyor.');
    const parse=c=>{
      const value=trialColour(c);
      if(value.distance!==c.distance||value.within!==c.within||value.metric!==c.metric)
        throw Error('Renk farkı veya sınır kararı ölçümlerle uyuşmuyor.');
      return {...value,recordedAt:iso(c.recordedAt)};
    };
    const colour=parse(input.colour),previousColours=input.previousColours.map(parse);
    if(!colour.within&&input.performanceDeclared)throw Error('Sınır dışındaki denemede eşdeğerlik beyan edilemez.');
    const exportedAt=iso(input.exportedAt);
    let last='';
    for(const c of [...previousColours,colour]){
      if(c.recordedAt<last||c.recordedAt>exportedAt)throw Error('Deneme zaman sırası geçersiz.');
      last=c.recordedAt;
    }
    return {schema:input.schema,exportedAt,reference,trial,previousColours,colour,performanceDeclared:input.performanceDeclared};
  }
  function trialLinks(events,record){
    const codes=[...new Set([...record.previousColours,record.colour].flatMap(c=>[c.referenceCode,c.sampleCode]))];
    const samples=new Map(events.filter(e=>e.type==='sample').map(e=>[e.code,e]));
    const missing=codes.filter(code=>!samples.has(code));
    if(missing.length)throw Error('Bu projeye aynı talep altında numune ekleyin · '+missing.join(', '));
    const briefId=samples.get(codes[0]).briefId;
    if(codes.some(code=>samples.get(code).briefId!==briefId))throw Error('Deneme numuneleri aynı talep sürümünde olmalı.');
    const sample=samples.get(record.colour.sampleCode);
    const control=samples.get(record.colour.referenceCode);
    return {briefId,sampleId:sample.id,controlId:control.id,linkedIds:codes.map(code=>samples.get(code).id)};
  }
  function trialColour({space,standard,sample,referenceCode,sampleCode,method,limit}){
    const coords=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)&&p[0]>=0&&p[0]<=100;
    if(!['hunter','cie'].includes(space)||!coords(standard)||!coords(sample))
      throw Error('Renk uzayı ve altı geçerli koordinat gerekli.');
    if(!Number.isFinite(limit)||limit<0)throw Error('Seçilen renk farkı için onaylı üst sınırı girin.');
    const ref=text(referenceCode,'Kontrol kodu',60),code=text(sampleCode,'Pilot kodu',60);
    if(ref.toUpperCase()===code.toUpperCase())throw Error('Kontrol ve pilot kodları farklı olmalı.');
    const engine=typeof module!=='undefined'&&module.exports?require('./engineering'):root.ChemEngineering;
    const distance=space==='cie'?engine.deltaE00(standard,sample):Math.hypot(...sample.map((n,i)=>n-standard[i]));
    if(!Number.isFinite(distance))throw Error('Renk farkı geçersiz.');
    return {space,metric:space==='cie'?'CIELAB ΔE00':'Hunter Lab Öklid',standard:standard.slice(),sample:sample.slice(),
      referenceCode:ref,sampleCode:code,method:text(method,'Uygulama ve renk ölçüm yöntemi',120),
      limit,distance,within:distance<=limit};
  }
  function measuredSpectrum({spectrum:input,ph}={}){
    if(!input)throw Error('Spektrofotometre ölçümünü girin.');
    const {raw,asIs}=spectrum(input);
    if(!raw.window||!raw.sampleCode||!raw.methodCode||asIs<=0)
      throw Error('Pozitif E1%, numune kodu, yöntem sürümü ve doğrulanmış cihaz aralığı gerekli.');
    if(raw.pigment==='caramel'&&!raw.caramelClass)throw Error('Karamel sınıfı gerekli.');
    if(!Number.isFinite(ph)||ph<0||ph>14)throw Error('Ölçüm ortamının pH değerini girin (0–14).');
    return {spectrum:raw,ph,asIs};
  }
  function checkMeasuredPair(a,b){
    if(a.spectrum.sampleCode.normalize().toUpperCase()===b.spectrum.sampleCode.normalize().toUpperCase())
      throw Error('İki ayrı kayıt ve farklı numune kodları gerekli.');
    const key=x=>opticalKey({spectrum:{...x.spectrum,dryBasis:false}});
    if(a.ph!==b.ph||key(a)!==key(b))
      throw Error('Pigment, yöntem, çözücü, pH, dalga boyu, küvet, düzeltme ve cihaz aralığı eşleşmeli.');
  }
  function offerMeasurement({spectrum:input,ph,materialId,pigment}){
    const {spectrum:raw,asIs}=measuredSpectrum({spectrum:input,ph});
    if(!materialId||!pigment||pigment!==raw.pigment)
      throw Error('Ticari formun pigment ailesi ölçümle eşleşmiyor.');
    return {spectrum:raw,ph,materialId,pigment,asIs};
  }
  function offerTrial(reference,candidate,dose,unit){
    const a=offerMeasurement(reference),b=offerMeasurement(candidate);
    if(a.materialId===b.materialId)throw Error('İki ayrı kayıt ve farklı numune kodları gerekli.');
    checkMeasuredPair(a,b);
    const engine=typeof module!=='undefined'&&module.exports?require('./engineering'):root.ChemEngineering;
    const base=engine.applicationDose(dose,unit);
    if(!base)throw Error('A adayının dozunu girin.');
    const pct=Number(base.pct)*a.asIs/b.asIs;
    if(!Number.isFinite(pct)||pct>100||pct<1e-12)throw Error('Eş güç için deneme dozu hesap aralığı dışında.');
    const trial=engine.applicationDose(pct.toFixed(12),'pct');
    if(Math.abs(Number(trial.pct)-pct)>pct*1e-6)throw Error('Doz için daha yüksek hassasiyet gerekli.');
    return trial;
  }
  function opticalKey(e){
    const s=e.spectrum;
    return s?JSON.stringify([s.pigment,s.wavelength,s.solvent,s.pathLength,s.a700!==null,s.methodCode??null,s.caramelClass??null,!!s.dryBasis,!!s.jecfa,s.window??null]):'manual';
  }
  // Only measured points in the same request revision and measurement context.
  function compareTargets(project){
    const samples=new Map(project.events.filter(e=>e.type==='sample').map(e=>[e.id,e]));
    const groups=new Map();
    for(const ref of project.events){
      if(ref.type!=='stability'||ref.day!==0||!ref.target)continue;
      const sample=samples.get(ref.sampleId);
      const {code,lab,limit}=ref.target;
      const series=stability(project,sample.id,ref.method,ref.storage);
      for(const point of series){
        const key=JSON.stringify([sample.briefId,ref.method,ref.storage,opticalKey(ref),code,lab,limit,point.day]);
        if(!groups.has(key))groups.set(key,{briefId:sample.briefId,method:ref.method,storage:ref.storage,
          target:ref.target,day:point.day,items:[]});
        const offset=point.lab.map((v,i)=>v-lab[i]);
        groups.get(key).items.push({sample,point,offset,initial:ref.clarity??null});
      }
    }
    return [...groups.values()].filter(g=>g.items.length>=2).map(g=>{
      const sorted=g.items.sort((a,b)=>a.point.targetDelta-b.point.targetDelta||a.sample.seq-b.sample.seq);
      return {...g,count:sorted.length,items:sorted.slice(0,3)};
    });
  }
  function compareStorage(project,leftId,rightId){
    const ref=id=>project.events.find(e=>e.id===id&&e.type==='stability'&&e.day===0);
    const a=ref(leftId),b=ref(rightId);
    if(!a||!b||a.sampleId!==b.sampleId||a.method!==b.method||a.storage===b.storage||opticalKey(a)!==opticalKey(b))
      throw Error('Aynı numune ve yöntemle iki farklı saklama koşulu seçin.');
    const points=e=>stability(project,e.sampleId,e.method,e.storage);
    const left=points(a),right=new Map(points(b).map(p=>[p.day,p]));
    const engine=typeof module!=='undefined'&&module.exports?require('./engineering'):root.ChemEngineering;
    const paired=left.filter(p=>right.has(p.day)).map(p=>{
      const q=right.get(p.day);
      return {day:p.day,left:p,right:q,between:engine.deltaE00(p.lab,q.lab),
        retentionGap:p.retention===null||q.retention===null?null:p.retention-q.retention};
    });
    return {paired,unmatched:left.length+right.size-2*paired.length};
  }
  function stabilityReview(events){
    const samples=new Map(),series=new Map(),issues=new Map(),closed=new Set();
    const link=(id,key)=>id+'@'+key;
    for(const e of events){
      if(e.type==='sample')samples.set(e.id,e);
      if(e.type==='verify'&&e.effective)closed.add(e.issueId);
      if(e.type==='issue'&&e.stabilityId)issues.set(link(e.stabilityId,e.criterion),e);
      if(e.type!=='stability'&&e.type!=='phase')continue;
      const key=e.type==='phase'?'phase:'+ (e.startId??e.id):JSON.stringify([e.sampleId,e.method,e.storage]);
      if(!series.has(key))series.set(key,[]);
      series.get(key).push(e);
    }
    const points=new Map(),byStart=new Map();
    let pending=0,missing=0;
    for(const group of series.values()){
      const phase=group[0].type==='phase';
      group.sort(phase?(a,b)=>a.reading.hours-b.reading.hours:(a,b)=>a.day-b.day);
      const rows=phase?phasePoints(group):evaluateSeries(group,samples.get(group[0].sampleId));
      byStart.set(group[0].id,rows);
      for(const row of rows){
        points.set(row.id,row);
        for(const check of row.checks){
          if(check.status==='missing')missing++;
          if(check.status!=='outside')continue;
          const issue=issues.get(link(row.id,check.key));
          if(!issue)pending++;
          else{
            check.issueId=issue.id;check.issueSeq=issue.seq;
            check.closed=closed.has(issue.id);
          }
        }
      }
    }
    return {points,byStart,pending,missing};
  }
  function stabilityCheck(key,label,value,limit,lower=false){
    const epsilon=8*Number.EPSILON*Math.max(Math.abs(value??0),Math.abs(limit));
    const outside=lower?limit-value>epsilon:value-limit>epsilon;
    return {key,label,value,limit,lower,status:value==null?'missing':outside?'outside':'inside'};
  }
  function stability(project,sampleId,method,storage){
    const series=project.events.filter(e=>e.type==='stability'&&e.sampleId===sampleId&&e.method===method&&e.storage===storage)
      .sort((a,b)=>a.day-b.day);
    return evaluateSeries(series,project.events.find(e=>e.type==='sample'&&e.id===sampleId));
  }
  function evaluateSeries(series,sample){
    if(!series.length||series[0].day!==0)return [];
    const ref=series[0];
    const engine=typeof module!=='undefined'&&module.exports?require('./engineering'):root.ChemEngineering;
    return series.map(e=>{
      const delta=engine.deltaE00(ref.lab,e.lab);
      const targetDelta=ref.target?engine.deltaE00(ref.target.lab,e.lab):null;
      const ratio=e.strength!=null&&ref.strength>0?100*(e.strength/ref.strength):null;
      const retention=Number.isFinite(ratio)?ratio:null;
      const flags=[],checks=[];
      if(sample?.maxDelta!=null){
        const drift=stabilityCheck('delta','Başlangıca göre ΔE00',delta,sample.maxDelta);
        checks.push(drift);
        if(drift.status==='outside')flags.push('ΔE00 sınırı aşıldı');
      }
      if(sample?.minRetention!=null){
        const strength=stabilityCheck('retention','Retansiyon (%)',retention,sample.minRetention,true);
        checks.push(strength);
        if(strength.status==='missing')flags.push('Retansiyon değerlendirilemedi');
        else if(strength.status==='outside')flags.push('Retansiyon hedefin altında');
      }
      if(retention>100.00001)flags.push('Numune ve yöntemi doğrulayın');
      if(!flags.length&&e.day>0&&checks.length)
        flags.push('Girilen sayısal sınırlar içinde (başlangıca göre)');
      if(ref.target?.limit!=null){
        const target=stabilityCheck('target','Hedefe göre ΔE00',targetDelta,ref.target.limit);
        checks.push(target);
        flags.push(target.status==='outside'?'Hedef renk toleransı aşıldı':'Hedef renk toleransı içinde');
      }
      if(e.clarity){
        const clarity=stabilityCheck('clarity','Başlangıç bulanıklığı (NTU)',e.clarity.after,e.clarity.limit);
        checks.push(clarity);
        flags.push(clarity.status==='outside'?'Başlangıç NTU sınırı aşıldı':'Başlangıç NTU sınırı içinde');
      }
      const calibrated=e.spectrum?.calibration;
      const initial=ref.spectrum?.calibration;
      const referenceMatch=calibrated&&initial&&calibrated.reference===initial.reference;
      const mgKgChange=referenceMatch?calibrated.mgKg-initial.mgKg:null;
      if(calibrated&&initial&&!referenceMatch)flags.push('Kalibrasyon referansı değişti. Derişim farkı hesaplanmadı.');
      return {id:e.id,day:e.day,lab:e.lab,strength:e.strength,delta,targetDelta,retention,flags,checks,
        reference:calibrated?.reference??null,mgKg:calibrated?.mgKg??null,mgKgChange,
        ph:e.ph??null,phChange:e.ph!=null&&ref.ph!=null?e.ph-ref.ph:null};
    });
  }

  // Replay all events through the same domain checks. Do not hydrate arbitrary objects.
  function replay(raw){
    if(!Array.isArray(raw?.events)||!raw.events.length||raw.events.length>5000)throw Error('Geçmiş uzunluğu geçersiz.');
    let state=null;
    for(const e of raw.events){
      if(typeof e?.id!=='string'||!/^[a-zA-Z0-9-]{1,100}$/.test(e.id)||typeof e.at!=='string'||
        !Number.isFinite(Date.parse(e.at))||new Date(e.at).toISOString()!==e.at)throw Error('Kayıt kimliği veya tarih geçersiz.');
      state=append(state,{...e,title:raw.title,account:raw.account},e.id,e.at);
      if(state.version!==e.seq||state.events.at(-1).planId!==e.planId)throw Error('Kayıt zinciri geçersiz.');
    }
    if(raw.id!==state.id||raw.version!==state.version)throw Error('Sürüm bilgisi tutarsız.');
    return state;
  }
  function canExtend(previous,next){
    if(!previous)return true;
    return previous.id===next.id&&previous.title===next.title&&previous.account===next.account&&
      previous.version<next.version&&previous.events.every((e,i)=>JSON.stringify(e)===JSON.stringify(next.events[i]));
  }
  const header=new TextEncoder().encode('CLP-PROJECT-1');
  async function fileKey(password,salt){
    if(typeof password!=='string'||password.trim().length<12)throw Error('En az 12 karakterlik bir yedek parolası girin.');
    const key=await root.crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveKey']);
    return root.crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},key,
      {name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  }
  const factoryHeader=new TextEncoder().encode('CLP-FACTORY-1');
  const linkedHeader=new TextEncoder().encode('CLP-LINKED-1');
  async function encryptLinked(value,password){return seal(value,password,linkedHeader)}
  async function decryptLinked(bytes,password){return unseal(bytes,password,linkedHeader)}
  async function seal(value,password,header){
    const bytes=new TextEncoder().encode(JSON.stringify(value));
    if(bytes.length>8388608)throw Error('Yedek sınırı 8 MiB.');
    const salt=root.crypto.getRandomValues(new Uint8Array(16));
    const iv=root.crypto.getRandomValues(new Uint8Array(12));
    const key=await fileKey(password,salt);
    const ciphertext=await root.crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:header},key,bytes);
    const result=new Uint8Array(header.length+28+ciphertext.byteLength);
    result.set(header);result.set(salt,header.length);result.set(iv,header.length+16);
    result.set(new Uint8Array(ciphertext),header.length+28);
    return result;
  }
  async function unseal(bytes,password,header){
    const n=header.length;
    if(!(bytes instanceof Uint8Array)||bytes.length<n+44||bytes.length>8388608+n+44||header.some((b,i)=>bytes[i]!==b))
      throw Error(header===factoryHeader?'Geçersiz tesis yedeği.':'Geçersiz proje yedeği.');
    const key=await fileKey(password,bytes.slice(n,n+16));
    let raw;
    try{
      const plain=await root.crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(n+16,n+28),additionalData:header},key,bytes.slice(n+28));
      raw=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(plain));
    }catch{throw Error('Yedek açılamadı. Parolayı ve dosya bütünlüğünü kontrol edin.')}
    return raw;
  }
  async function encrypt(project,password){
    if(project.events.length>5000)throw Error('Yedek sınırı 8 MiB veya 5000 kayıt.');
    return seal(project,password,header);
  }
  async function decrypt(bytes,password){return replay(await unseal(bytes,password,header))}
  function checkBook(value){
    if(value?.version!==1||!Array.isArray(value.records)||value.records.length>5000)throw Error('Tesis yedeği geçersiz veya 5000 kayıt sınırı aşıldı.');
    return value;
  }
  async function encryptBook(value,password){return seal(checkBook(value),password,factoryHeader)}
  // Validate the mass balance and machine constraints in FactoryLab before importing.
  async function decryptBook(bytes,password){return checkBook(await unseal(bytes,password,factoryHeader))}

  // Each append reads and checks the previous version in the same IndexedDB transaction.
  function saved(){
    if(typeof window!=='undefined')window.dispatchEvent(new Event('chemlab-quality-update'));
  }
  function linkedSprays(project,source){
    const key=JSON.stringify(source);
    return (project?.events||[]).filter(e=>e.type==='drying'&&e.studio&&JSON.stringify(e.studio.source)===key);
  }
  function appendSpray(previous,action){
    const {studio,runCode,date:day,owner,method,confirmed}=action;
    const engine=typeof module!=='undefined'?require('./drying'):root.ChemDrying;
    const {reading}=engine.sprayRecord(studio);
    const {source}=studio;
    const matches=linkedSprays(previous,source);
    if(previous&&!matches.length)throw Error('Kayıt aynı stüdyo sürümüne ve tartım planına bağlı olmalı.');
    if(!confirmed)throw Error('Numuneyi ve ölçüm esaslarını doğrulayın.');
    const id=()=>root.crypto.randomUUID();
    const at=new Date().toISOString();
    let project=previous;
    if(!project)project=append(null,{type:'brief',title:('Kurutma · '+source.project+' · '+source.title).slice(0,90),
      data:{brief:'Sprey kurutma · '+source.project+' · '+source.revision,product:source.title.slice(0,300),batchKg:source.batch}},id(),at);
    let sampleId=action.sampleId;
    if(sampleId){
      if(!matches.some(e=>e.sampleId===sampleId))throw Error('Numune bu pilotla eşleşmiyor.');
    }else{
      sampleId=id();
      const briefId=previous?previous.events.find(e=>e.id===matches[0].sampleId)?.briefId:project.id;
      project=append(project,{type:'sample',briefId,test:'pilot',code:action.code,lot:action.lot,
        due:day,acceptance:action.acceptance,owner},sampleId,at);
    }
    if(project.events.length>=5000)throw Error('Proje kayıt sınırına ulaştı. Yeni proje gerekli.');
    return append(project,{type:'drying',sampleId,runCode,reading,confirmed,owner,method,date:day,studio},id(),at);
  }
  function repository(indexedDB){
    let connection;
    function open(){
      if(connection)return connection;
      connection=new Promise((resolve,reject)=>{
        const req=indexedDB.open('chemlab-projects',1);
        req.onupgradeneeded=()=>req.result.createObjectStore('projects',{keyPath:'id'});
        req.onerror=()=>reject(Error('Proje deposuna erişilemedi.'));
        req.onblocked=()=>reject(Error('Diğer ChemLab sekmelerini kapatıp yeniden deneyin.'));
        req.onsuccess=()=>{req.result.onversionchange=()=>{req.result.close();connection=null};resolve(req.result)};
      });
      return connection;
    }
    async function all(){
      const db=await open();
      return new Promise((resolve,reject)=>{
        const req=db.transaction('projects').objectStore('projects').getAll();
        req.onsuccess=()=>resolve(req.result.sort((a,b)=>b.updated.localeCompare(a.updated)));
        req.onerror=()=>reject(Error('Projeler okunamadı.'));
      });
    }
    async function save(previous,action){
      const db=await open();
      return new Promise((resolve,reject)=>{
        const id=crypto.randomUUID();
        const tx=db.transaction('projects','readwrite');
        const store=tx.objectStore('projects');
        const read=store.get(previous?.id||id);
        let next,failure;
        read.onsuccess=()=>{
          try{
            if(read.result?.version!==previous?.version)throw Error('Proje başka sekmede değişti. Listeyi yenileyin.');
            next=append(read.result,action,id);
            store.put(next);
          }catch(e){failure=e;tx.abort()}
        };
        tx.oncomplete=()=>{resolve(next);saved()};
        tx.onabort=()=>reject(failure||Error('Depolama başarısız. Önceki sürüm korundu.'));
      });
    }
    // A single transaction binds the first sample, brief and reading. Check again
    // after obtaining the write lock, including tabs racing to create the project.
    async function saveSpray(previous,action,current){
      const input=structuredClone(action),base=previous&&structuredClone(previous);
      const db=await open();
      return new Promise((resolve,reject)=>{
        const tx=db.transaction('projects','readwrite'),store=tx.objectStore('projects');
        const req=base?store.get(base.id):store.getAll();
        let next,failure;
        req.onsuccess=()=>{
          try{
            if(!current())throw Error('Oturum, ölçüm veya stüdyo sürümü değişti.');
            if(base?JSON.stringify(req.result)!==JSON.stringify(base):req.result.some(p=>linkedSprays(p,input.studio.source).length))
              throw Error('Proje başka sekmede değişti. Numuneleri yeniden yükleyin.');
            next=appendSpray(base?req.result:null,input);
            const put=base?store.put(next):store.add(next);
            put.onsuccess=()=>{if(!current()){failure=Error('Kayıt sırasında çalışma değişti.');tx.abort()}};
          }catch(e){failure=e;tx.abort()}
        };
        tx.oncomplete=()=>{resolve(next);saved()};
        tx.onabort=()=>reject(failure||Error('Deneme kaydedilemedi. Önceki kayıtlar korundu.'));
      });
    }
    async function restore(candidate){
      const next=replay(candidate);
      const db=await open();
      return new Promise((resolve,reject)=>{
        const tx=db.transaction('projects','readwrite');
        const store=tx.objectStore('projects');
        const read=store.get(next.id);
        let conflict=false;
        read.onsuccess=()=>{
          if(!canExtend(read.result,next)){conflict=true;tx.abort();return}
          store.put(next);
        };
        tx.oncomplete=()=>{resolve(next);saved()};
        tx.onabort=()=>reject(Error(conflict?'Aynı, eski veya çakışan sürüm. Mevcut proje korundu.':'Yedek kaydedilemedi.'));
      });
    }
    // The complete group of projects is appended in one transaction. The factory
    // ledger is committed separately only once the project transaction succeeds.
    async function restoreLinked(changes,guard){
      const pending=changes.map(x=>({before:x.before&&replay(x.before),after:replay(x.after)}));
      if(!pending.length)return;
      const db=await open();
      return new Promise((resolve,reject)=>{
        const tx=db.transaction('projects','readwrite'),store=tx.objectStore('projects');
        let error;
        const fail=()=>{error=Error('Kayıt veya oturum değişti. Dosyayı yeniden kontrol edin.');tx.abort()};
        for(const {before,after} of pending){
          const read=store.get(after.id);
          read.onsuccess=()=>{
            if(!guard()||JSON.stringify(read.result||null)!==JSON.stringify(before||null)||!canExtend(read.result,after))return fail();
            const put=store.put(after);
            put.onsuccess=()=>{if(!guard())fail()};
          };
        }
        tx.oncomplete=()=>{resolve();saved()};
        tx.onabort=()=>reject(error||Error('Bağlı projeler kaydedilemedi. Önceki sürümler korundu.'));
      });
    }
    return {all,save,restore,saveSpray,restoreLinked};
  }
  const api={encryptLinked,decryptLinked,appendSpray,linkedSprays,guidance,tests,specLabels,technicalSheet,marketLinks,phaseBands,phaseResult,phaseContext,phaseFollowUps,spectrum,measuredSpectrum,checkMeasuredPair,offerMeasurement,offerTrial,trialColour,offerRecord,trialLinks,followUpTrials,opticalKey,compareStorage,compareTargets,evidenceSnapshot,evidenceLines,lotGraph,inspectCertificate,append,summarize,stability,repository,replay,canExtend,encrypt,decrypt,encryptBook,decryptBook};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.ChemProjects=api;
})(globalThis);
