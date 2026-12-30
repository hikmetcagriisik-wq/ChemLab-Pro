'use strict';
((root)=>{
 const actions={
  locked:['Excel kilidi','Açık dosyaları kapatın. Geçici kilit dosyalarını içe aktarmayın.'],
  invalid:['Okunamayan çalışma kitabı','Özgün dosyayı koruyun. Güvenilir bir kopyada dosya biçimi ve erişimi denetleyin. XML veya ZIP yapısı hatalı olabilir.'],
  skippedWorkbooks:['Kapsam taraması dışında kalan kitap','Çalışma sayfası bağlantılarını kontrol edin. Yapısal taramayla çakışabileceği için hata sayılarını toplamayın.'],
  hiddenSheets:['Gizli sayfa, satır veya sütun','Yetkili kişiden görünür bir reçete kopyası isteyin. Gizli içerikler taranmadı.'],
  unresolvedSheets:['Sayfa bağlantısı çözülemedi','Kitaptaki iç bağlantıları doğrulayın. Dış dosyalara bağlantı açılmaz.'],
  badFormulaOrCell:['Hücre hatası veya eksik formül sonucu','Kaynak sahibi güvenilir bir kopyada formül sonuçlarını kontrol etmeli. Hatalı hücreyi sıfır kabul etmeyin.'],
  outsideLimits:['Boyut sınırı','Her reçeteyi ayrı bir tabloda en çok 120 dolu satır ve 128 sütunla hazırlayın.'],
  otherRejected:['Okunamayan diğer sayfalar','Hücre adresi ve metin referanslarını kontrol edin.'],
  parseErrors:['Analiz hatası','Biçimlendirmeyi ve ondalık ayraçlarını ayrı bir kopyada denetleyin.'],
  shape:['Tablo düzeni','Malzeme, birim ve oran için ayrı sütunlar kullanın.'],
  missingHeader:['Başlık eksik','Hammadde ve yüzde veya kütle sütunlarını açıkça adlandırın.'],
  missingTotal:['Toplam eksik','Aynı bazda açık toplam satırı ekleyin.'],
  unsupportedBase:['Baz belirsiz','Parti kütlesi veya yüzde temelini açıkça belirtin. Yoğunluk olmadan hacmi kütleye çevirmeyin.'],
  invalidCell:['Hücre değeri geçersiz','Negatif, boş ve sayısal olmayan miktarları gözden geçirin.'],
  fewRows:['Bileşen sayısı yetersiz','Satırların tamamının tek reçeteye ait olduğunu doğrulayın.'],
  unbalanced:['Toplam tutarsız','Tartımları, birimleri ve toplamı karşılaştırın. Oranları otomatik normalleştirmeyin.'],
  roleCoverage:['İşlev eşleşmesi yetersiz','Ticari form ve malzemenin teknik işlevini kayıtla doğrulayın.'],
  singleRole:['Tek işlev bulundu','Birden çok bileşenin aynı işlevde olup olmadığını kontrol edin.'],
  ambiguous:['Birden çok olası tablo','Her formülü başlığı ve toplamı olan ayrı sayfaya taşıyın.'],
  formulaInputs:['Formüle bağlı miktarlar','Önbellekteki sonuç güncel olmayabilir. Girdileri ve hesap temelini ayrıca doğrulayın.']
 };
 const fields='files uniqueWorkbooks sheets eligible eligibleWithPackaging eligibleWithRoundedTotal patterns parseErrors skippedWorkbooks hiddenSheets unresolvedSheets rejectedSheets badFormulaOrCell outsideLimits eligibleUsingCachedValues patternsWithoutFormulas formulaInputs formulaTotalOnly directCells patternsWithDirectInputs'.split(' ');
 const reasons=Object.keys(actions).slice(Object.keys(actions).indexOf('shape'),-1);
 const comparisonFields=[
  'local','remote','imported','issues','matchedBooks','matchedIssues',
  'remoteTabs','unreadableTabs','ambiguousTabs','contentEqualBooks','fullyMatchedBooks','sameTabList',
  'differentTabList','unreadableIndex','sharedTabs','localExtraTabs','remoteExtraTabs','localUnmatched',
  'remoteUnmatched','ambiguousLocal','ambiguousRemote','possibleMoved','valuesNumericOnly','candidateNumericOnly',
  'invalidResults','outsideBounds','unreadableParts','ambiguousNameCandidates','fullVisible','hiddenMatched',
  'outsideSearch','unknownExtent','valuesUnclassified','valuesStructure','valuesTextAndNumber','valuesWhitespaceOnly',
  'valuesTextOnly','valuesEqual','valuesDifferent','valuesUnavailable','candidateEqual','candidateDifferent',
  'candidateUnavailable','candidateSameTabs','candidateSharedTabs','candidateDifferentTabs','candidateUnreadable','remoteUnmatchedTabs'
 ];
 function comparison(raw){
  const need=value=>{if(!value)throw Error('Karşılaştırma sayımları doğrulanamadı.')};
  const c=raw.counts;
  need(Object.keys(raw).length===3&&typeof raw.checkedAt==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3,7}Z$/.test(raw.checkedAt));
  need(Number.isFinite(Date.parse(raw.checkedAt))&&c&&typeof c==='object'&&!Array.isArray(c));
  need(Object.keys(c).length===comparisonFields.length&&comparisonFields.every(k=>Object.hasOwn(c,k)&&Number.isSafeInteger(c[k])&&c[k]>=0&&c[k]<=1e7));
  const sum=(total,...terms)=>need(c[total]===terms.reduce((n,k)=>n+c[k],0));
  need(c.local>0&&c.remote>0&&c.matchedBooks<=c.imported&&c.matchedIssues<=c.issues&&c.imported<=c.remoteTabs);
  sum('remote','imported','issues');
  sum('local','matchedBooks','matchedIssues','localUnmatched','ambiguousLocal');
  sum('remote','matchedBooks','matchedIssues','remoteUnmatched','ambiguousRemote');
  sum('matchedBooks','sameTabList','differentTabList','unreadableIndex');
  sum('remoteTabs','sharedTabs','remoteExtraTabs','remoteUnmatchedTabs','unreadableTabs','ambiguousTabs');
  sum('sharedTabs','valuesEqual','valuesDifferent','valuesUnavailable');
  sum('valuesEqual','fullVisible','hiddenMatched','outsideSearch','unknownExtent');
  sum('valuesDifferent','valuesNumericOnly','valuesStructure','valuesTextAndNumber','valuesWhitespaceOnly','valuesTextOnly','valuesUnclassified');
  sum('possibleMoved','candidateSameTabs','candidateDifferentTabs','candidateUnreadable');
  sum('candidateSharedTabs','candidateEqual','candidateDifferent','candidateUnavailable');
  need(c.possibleMoved+c.ambiguousNameCandidates<=c.localUnmatched&&c.possibleMoved<=c.remoteUnmatched);
  need(c.candidateSameTabs<=c.candidateSharedTabs&&c.candidateSharedTabs<=c.remoteUnmatchedTabs&&c.candidateNumericOnly<=c.candidateDifferent);
  need(c.fullyMatchedBooks<=c.contentEqualBooks&&c.contentEqualBooks<=c.sameTabList&&c.sameTabList<=c.sharedTabs);
  need(c.contentEqualBooks<=c.valuesEqual&&c.fullyMatchedBooks<=c.fullVisible&&c.unreadableIndex<=c.unreadableTabs);
  need(c.sameTabList-c.contentEqualBooks<=c.valuesDifferent+c.valuesUnavailable);
  need(c.contentEqualBooks-c.fullyMatchedBooks<=c.valuesEqual-c.fullVisible);
  need(c.differentTabList<=c.localExtraTabs+c.remoteExtraTabs);
  need(c.differentTabList||(!c.localExtraTabs&&!c.remoteExtraTabs&&Boolean(c.sharedTabs)===Boolean(c.sameTabList)));
  for(const [books,tabs] of [['unreadableIndex','unreadableTabs'],['ambiguousRemote','ambiguousTabs'],['remoteUnmatched','remoteUnmatchedTabs'],['candidateSameTabs','candidateSharedTabs']]){
   need(c[books]||!c[tabs]);
  }
  const issues=[];
  const add=(count,topic,action)=>{if(count)issues.push({topic,action,count})};
  add(c.issues,'İçe aktarma sorunu','Yerelde aynı konumda bulunan kayıt sayısı '+c.matchedIssues+'. Önce özgün dosyanın güvenilir bir kopyasını denetleyin.');
  add(c.ambiguousLocal,'Birden çok olası eşleşme','Aynı klasör ve dosya adına sahip kayıtları kaynağından ayırın. Uzak taraftaki belirsiz kayıt sayısı '+c.ambiguousRemote+'.');
  add(c.localUnmatched,'Eşleşmeyen yerel dosya','Klasör adını ve sürümü kontrol edin. Taşınmış olabilecek dosya sayısı '+c.possibleMoved+'. Ad benzerliğiyle kayıt birleştirilmez.');
  add(c.remoteUnmatched,'Eşleşmeyen uzak kayıt','Seçilen klasörlerin kapsamını doğrulayın. Bu kayıtlardaki sayfa sayısı '+c.remoteUnmatchedTabs+'.');
  add(c.unreadableIndex,'Sayfa listesi okunamadı','Dosya biçimini ve erişimi kontrol edin.');
  add(c.differentTabList,'Sayfa listesi farklı','Yalnız yerelde '+c.localExtraTabs+', yalnız uzakta '+c.remoteExtraTabs+' sayfa var. Sayfa adlarını karşılaştırın.');
  add(c.valuesUnavailable,'Karşılaştırılamayan ortak sayfa','Hücre hatası ve formül önbelleğini kontrol edin. Kaynakta eksik değeri sıfıra çevirmeyin.');
  add(c.valuesNumericOnly,'Yalnız sayılar farklı','Tartımları, ondalık ayraçları, birimleri ve formül sonuçlarını karşılaştırın.');
  add(c.valuesStructure,'Hücre düzeni veya türü farklı','Satırları, boş sütunları ve metin biçimindeki sayıları kontrol edin.');
  add(c.valuesTextAndNumber,'Metin ve sayı farklı','Bileşen, birim ve miktarları yetkili kopyayla karşılaştırın.');
  add(c.valuesTextOnly,'Metin farklı','Adları, birimleri ve açıklamaları kontrol edin.');
  add(c.valuesWhitespaceOnly,'Kenar boşlukları farklı','Başta ve sonda boşluk olabilir. Kaynaklar otomatik değiştirilmedi.');
  add(c.valuesUnclassified,'Fark nedeni belirsiz','Güncel sorguyla yeni bir envanter alın.');
  add(c.hiddenMatched,'Gizli sayfa','Görünür sayımına katılmadı. Yetkili kaynağı kontrol edin.');
  add(c.outsideSearch,'Arama kapsamı dışında','Yalnız tamamı okunabilen sayfalar tam eşleşmeye katılır.');
  add(c.unknownExtent,'Kapsam belirsiz','Güncel sorguyla yeniden karşılaştırın.');
  return {localFiles:c.local,title:'Arşiv karşılaştırması',date:new Date(raw.checkedAt).toLocaleString('tr-TR'),
   summary:c.imported+' içe aktarılmış kitabın '+c.fullyMatchedBooks+' tanesinde tüm sayfalar görünür, kapsam içinde ve değerleri aynı.',
   stats:[['Yerel dosya',c.local],['Uzak kayıt',c.remote],['Konumu eşleşen kitap',c.matchedBooks],['Sayfaları ve değerleri aynı kitap',c.contentEqualBooks],
    ['Uzak sayfa',c.remoteTabs],['Ortak sayfa',c.sharedTabs],['Değerleri aynı sayfa',c.valuesEqual],['Tam kapsamlı görünür eşleşme',c.fullVisible],
    ['Değerleri farklı sayfa',c.valuesDifferent],['Karşılaştırılamayan ortak sayfa',c.valuesUnavailable]],
   issues,warning:'Bu özet kayıt değiştirmez. Sayfa sayısından reçete sayısı çıkarılamaz. Formülün kendisi ve güncelliği ayrıca kontrol edilmeli. İnceleme başlıkları örtüşebilir.'};
 }
 function audit(raw){
  if(raw?.format==='chemlab.archive-comparison.1')return comparison(raw);
  const need=x=>{if(!x)throw Error('Rapor biçimi veya sayımlar doğrulanamadı. Yerel taramayı yenileyin.')};
  const count=n=>Number.isSafeInteger(n)&&n>=0&&n<=1e7;
  const object=x=>x&&typeof x==='object'&&!Array.isArray(x);
  const {structure:s,coverage:c,target}=raw||{};
  need(raw?.format==='chemlab.archive-review.1'&&count(target)&&target>0&&object(s)&&object(c));
  need(Number.isFinite(Date.parse(raw.checkedAt))&&object(c.excluded));
  need(fields.every(k=>count(c[k]))&&['files','unique','copies','invalid','readable','locked'].every(k=>count(s[k])));
  need(c.files===s.files&&s.unique+s.copies===s.files&&s.readable+s.invalid===s.unique);
  need(c.uniqueWorkbooks<=c.files&&c.eligible<=c.sheets&&c.patterns<=c.eligible&&c.patternsWithDirectInputs<=c.patterns);
  need(c.formulaInputs+c.formulaTotalOnly+c.directCells===c.eligible);
  need(c.eligibleUsingCachedValues<=c.eligible&&c.badFormulaOrCell+c.outsideLimits<=c.rejectedSheets);
  let excluded=0;
  for(const [k,n] of Object.entries(c.excluded)){need(reasons.includes(k)&&count(n));excluded+=n}
  need(c.eligible+excluded===c.sheets);
  const extra=[];
  if(Object.hasOwn(c,'inventory')){
   const v=c.inventory;
   const keys='checked balanced profiles unclassified repeated excluded compositions duplicatePages duplicateGroups reorderedGroups variantGroups onlyTechnical onlyLocal ambiguous formula'.split(' ');
   need(object(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k)&&count(v[k])));
   need(v.checked===c.sheets&&v.balanced+v.excluded===v.checked&&v.profiles+v.unclassified===v.balanced);
   need(v.compositions+v.duplicatePages+v.repeated===v.balanced&&v.duplicateGroups<=v.duplicatePages&&
     Boolean(v.duplicatePages)===Boolean(v.duplicateGroups)&&v.duplicateGroups<=v.compositions&&
     v.reorderedGroups<=v.duplicateGroups&&2*v.variantGroups<=v.compositions);
   need(v.onlyTechnical<=c.eligible&&v.onlyLocal<=v.profiles&&c.eligible-v.onlyTechnical===v.profiles-v.onlyLocal&&
    v.ambiguous+v.formula<=v.onlyTechnical&&c.eligible+v.onlyLocal<=v.checked);
   extra.push(['Dengeli yüzde tablosu',v.balanced],['Yerel otomatik işlev profili',v.profiles],['Otomatik işlev profili eksik',v.unclassified],
    ['Aynı hammaddenin tekrarlı satırları olan tablo',v.repeated],['Farklı ad ve oran bileşimi',v.compositions],
    ['Aynı bileşimde ek sayfa',v.duplicatePages],['Sırası farklı eşleşme grubu',v.reorderedGroups],
    ['Aynı adlar, farklı oranlar · grup',v.variantGroups],['Yalnız yerel profil',v.onlyLocal],['Yalnız teknik ön eleme',v.onlyTechnical],
    ['Bunlardan çoklu tablo / formül girdisi',v.ambiguous+' / '+v.formula]);
  }
  const counts={...c,...c.excluded,invalid:s.invalid,locked:s.locked,otherRejected:c.rejectedSheets-c.badFormulaOrCell-c.outsideLimits};
  const issues=Object.entries(actions).filter(([k])=>counts[k]>0).map(([k,[topic,action]])=>({topic,action,count:counts[k]}));
  const summary=extra.length?
   'Hedef '+target+' kayıt. Dengeli tablolar ve işlev profilleri ayrı sayıldı. Doğrulanmış kayıt kimlikleri olmadan eksik reçete sayısı bilinmiyor.':
   c.eligible===target?'Aday sayısı hedefle aynı. Reçete kimlikleri ayrıca karşılaştırılmalı.':
   'Aday sayısı hedefin '+Math.abs(c.eligible-target)+' '+(c.eligible<target?'altında.':'üzerinde.');
  return {localFiles:s.files,summary,date:new Date(raw.checkedAt).toLocaleDateString('tr-TR'),issues,stats:[
   ['Hedef kayıt',target],['Dosya',s.files],['Aynı içerikli kopya',s.copies],['İncelenen tablo',c.sheets],
   ...extra,['Teknik ön elemeden geçen aday',c.eligible],['Farklı teknik örüntü',c.patterns],
   ['Miktarları formüle bağlı olmayan örüntü',c.patternsWithDirectInputs],['Dışlanan tablo',excluded]
  ],warning:'Bir kitap birden fazla sayfa içerebilir. Teknik örüntü sayısı benzersiz reçete sayısını kanıtlamaz. Kimlik ve içerik eşleştirmesi, formül doğrulaması ve yetkili inceleme gerekir.'};
 }
 if(typeof module!=='undefined'&&module.exports){module.exports={audit};return}
 const file=root.document.getElementById('archiveHealthInput');
 if(!file)return;
 const area=document.getElementById('archiveHealthResult');
 const create=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;return el};
 let epoch=0;
 const clear=()=>{epoch++;area.replaceChildren();file.value=''};
 document.getElementById('archiveHealthClear').onclick=clear;
 document.getElementById('privateClose')?.addEventListener('click',clear);
 root.addEventListener('pagehide',clear);
 function render(result){
   const card=create('section','');card.className='archiveReviewCard';
   card.append(create('h3',result.title||'Yapısal ön inceleme'),create('small',result.date),create('p',result.summary));
   const list=create('dl','');list.className='archiveHealthGrid';
   for(const [label,value] of result.stats)list.append(create('dt',label),create('dd',String(value)));
   card.append(list,create('p',result.warning));
   if(result.issues.length)card.append(create('h3','İnceleme sırası'));
   for(const {topic,action,count} of result.issues){
    const item=create('details','');
    item.append(create('summary',topic+' · '+count),create('p',action));card.append(item);
   }
   return card;
 }
 document.getElementById('archiveHealth')?.addEventListener('toggle',event=>{if(!event.target.open)clear()});
 file.onchange=async()=>{
  const files=Array.from(file.files);clear();const current=epoch;
  if(!files.length)return;
  try{
   if(files.length>2||files.some(data=>data.size>32768))throw Error();
   const results=await Promise.all(files.map(async data=>audit(JSON.parse((await data.text()).replace(/^\uFEFF/,'')))));
   if(current!==epoch)return;
   if(results.length===2){
    if(Boolean(results[0].title)===Boolean(results[1].title))throw Error();
    const review=results.find(x=>!x.title),comparison=results.find(x=>x.title);
    const note=create('p',review.localFiles===comparison.localFiles?
     'Dosya sayıları aynı. Tarihleri ve kaynak klasörleri ayrıca doğrulayın. Adaylar ile eşleşmeler ayrı sayılır.':
     'Yerel dosya sayıları farklı. Aynı klasörleri seçip iki denetimi yenileyin.');
    note.className='archiveReviewNote';area.append(note);
   }
   const cards=create('div','');cards.className='archiveReviewCards';
   cards.append(...results.map(render));area.append(cards);
  }catch{if(current===epoch)area.textContent='Seçim geçerli bir tarama veya karşılaştırma özeti içermiyor. Her türden en fazla bir özet seçin. Özel envanteri açmayın.'}
 };
})(globalThis);
