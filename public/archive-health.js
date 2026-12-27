'use strict';
((root)=>{
 const actions={
  locked:['Excel kilidi','Açık dosyaları kapatın. Geçici kilit dosyalarını içe aktarmayın.'],
  invalid:['Okunamayan çalışma kitabı','Özgün dosyayı koruyun. Güvenilir bir kopyada dosya biçimi ve erişimi denetleyin. XML veya ZIP yapısı hatalı olabilir.'],
  skippedWorkbooks:['Kapsam taraması dışında kalan kitap','Çalışma sayfası bağlantılarını kontrol edin. Yapısal taramayla çakışabileceği için hata sayılarını toplamayın.'],
  hiddenSheets:['Gizli sayfa','Yetkili kişiden görünür bir reçete kopyası isteyin. Gizli içerikler taranmadı.'],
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
 function audit(raw){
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
  const counts={...c,...c.excluded,invalid:s.invalid,locked:s.locked,otherRejected:c.rejectedSheets-c.badFormulaOrCell-c.outsideLimits};
  const issues=Object.entries(actions).filter(([k])=>counts[k]>0).map(([k,[topic,action]])=>({topic,action,count:counts[k]}));
  const summary=c.eligible===target?'Aday sayısı hedefle aynı. Reçete kimlikleri ayrıca karşılaştırılmalı.':
   'Aday sayısı hedefin '+Math.abs(c.eligible-target)+' '+(c.eligible<target?'altında.':'üzerinde.');
  return {summary,date:new Date(raw.checkedAt).toLocaleDateString('tr-TR'),issues,stats:[
   ['Hedef kayıt',target],['Dosya',s.files],['Aynı içerikli kopya',s.copies],['İncelenen tablo',c.sheets],
   ['Biçim kontrolünü geçen aday',c.eligible],['Farklı teknik örüntü',c.patterns],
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
 file.onchange=async()=>{
  const data=file.files[0];clear();const current=epoch;
  if(!data)return;
  try{
   if(data.size>32768)throw Error();
   const result=audit(JSON.parse((await data.text()).replace(/^\uFEFF/,'')));
   if(current!==epoch)return;
   area.append(create('h3','Yapısal ön inceleme · '+result.date),create('p',result.summary));
   const list=create('dl','');list.className='archiveHealthGrid';
   for(const [label,value] of result.stats)list.append(create('dt',label),create('dd',String(value)));
   area.append(list,create('p',result.warning));
   if(result.issues.length)area.append(create('h3','İnceleme sırası'));
   for(const {topic,action,count} of result.issues){
    const item=create('details','');
    item.append(create('summary',topic+' · '+count),create('p',action));area.append(item);
   }
  }catch{if(current===epoch)area.textContent='Bu dosya geçerli bir tarama özeti değil. Reçete dosyası için arşiv seçicisini kullanın.'}
 };
})(globalThis);
