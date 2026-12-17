'use strict';

(function(root){
  // Rule-based triage. It never returns a production formula, dose or release decision.
  function analyse(input={}) {
    const source=[input.brief,input.product,input.matrix,input.color,input.baseNotes,input.solubilityNotes]
      .filter(Boolean).join(' ').toLowerCase().replace(/\u0307/g,'');
    const warnings=[],checks=[],missing=[],errors=[];
    const has=re=>re.test(source);
    function read(key,label,pattern,min,max,factor=()=>1) {
      const matches=Array.from(source.matchAll(pattern),m=>Number(m[1].replace(',','.'))*factor(m[2]));
      const unique=[...new Set(matches)];
      const explicit=input[key]!=null&&input[key]!=='';
      if(unique.length>1&&!explicit)errors.push(label+' için birden çok değer var. Proje alanında tek bir hedef belirtin.');
      const n=explicit?Number(input[key]):unique.length===1?unique[0]:null;
      if(explicit&&unique.some(v=>v!==n))warnings.push(label+' için form değeri kullanıldı. Metindeki farkı doğrulayın.');
      if(n!==null&&(!Number.isFinite(n)||n<min||n>max)){
        errors.push(label+' izin verilen aralığın dışında ('+min+'–'+max+').');return null;
      }
      return n;
    }
    const ph=read('ph','pH',/\bp\s*h\s*[:=]?\s*(-?\d+(?:[.,]\d+)?)(?![\d.,]*\d)/g,0,14);
    const temp=read('temp','Sıcaklık',/(-?\d+(?:[.,]\d+)?)\s*(?:°\s*c|derece|c\b)/g,0,250);
    const batchKg=read('batchKg','Parti (kg)',/(?:parti|batch|toplam|üretim)\s*[:=]?\s*(-?\d+(?:[.,]\d+)?)\s*(kg|kilogram|g|gram|ton)\b(?!\s*\/)/g,
      0.001,50000,u=>u==='ton'?1000:/^g/.test(u)?0.001:1);
    const seconds=read('seconds','Süre',/(-?\d+(?:[.,]\d+)?)\s*(sn|saniye|dk|dakika|saat)\b/g,
      0.001,864000,u=>u==='saat'?3600:u.startsWith('d')?60:1);
    const clear=input.solubility==='clear_solution'||has(/berrak|clear beverage/);
    const dryOil=has(/susuz yağ|anhydrous/);
    const dairy=input.base==='dairy'||has(/süt|dairy|milk|yoğurt/);
    const sauce=input.family==='sauce'||has(/sos|ketçap|ketchup|mayonez|sauce/);
    const mayo=has(/mayonez|mayonnaise/);
    const emulsion=['o_w','w_o'].includes(input.base)||mayo||has(/emüls|emuls|o\/w|w\/o/);
    const powder=['powder','dry_blend'].includes(input.base)||has(/toz karış|çeşni|seasoning/);
    const oil=input.base==='oil'||dryOil||has(/yağ baz|oil based/);
    const purple=has(/\bmor\b|purple/);
    const safety=has(/mikrobiyolojik|şik[aâ]yet|uygunsuz|complaint/);
    const extract=input.family==='extraction'||has(/ekstraksiyon|extraction/);
    const spray=has(/spray|sprey kurut/);
    const family=input.family&&input.family!=='auto'?input.family:extract?'extraction':sauce?'sauce':
      has(/çeşni|seasoning|bbq|barbekü/)?'seasoning':has(/toz içecek/)?'beverage_powder':
      has(/renk|pigment|paprika|pancar|karoten|e150|yeşil|sarı|mor\b|kırmızı/)?'colorant':'other';
    const matrix=input.matrix||(dryOil?'Susuz yağ':mayo?'Mayonez':has(/ketçap|ketchup/)?'Ketçap':
      dairy?'Süt matrisi':clear?'Berrak sistem':sauce?'Sos':emulsion?'Emülsiyon':
      powder?'Kuru karışım':oil?'Yağ fazı':has(/dondurma/)?'Dondurma':has(/şekerleme/)?'Şekerleme':
      has(/fırın|kek\b|bisküvi/)?'Fırıncılık':has(/içecek|drink/)?'İçecek':'');
    if(has(/\d\s*(kg|gram|ton)\b/)&&batchKg===null)missing.push('Hedef miktar için “parti 100 kg” biçimini kullanın');
    if(!matrix&&!safety&&!extract&&!spray)missing.push('Ürün matrisi ve sürekli faz');
    if(!safety&&!dryOil&&!powder&&!oil&&ph===null)missing.push('Uygulama pH değeri');
    if((temp!==null||has(/uht|pastör|ısıl işlem/))&&seconds===null)missing.push('Isıl işlem süresi');
    if(has(/uht|pastör|ısıl işlem/)&&temp===null)missing.push('Ürün sıcaklığı');
    if(input.phMin!=null&&input.phMax!=null&&input.phMin>input.phMax)errors.push('pH alt sınırı üst sınırı aşıyor.');
    if(ph!==null&&((input.phMin!=null&&ph<input.phMin)||(input.phMax!=null&&ph>input.phMax)))errors.push('Hedef pH verilen aralığın dışında.');
    if(clear&&(oil||emulsion||['water_dispersible','suspension','emulsion'].includes(input.solubility)))
      warnings.push('Berraklık ve dispersiyon hedefi çakışabilir. Çözünürlük ile bulanıklığı ayrı ölçün.');
    if(clear&&purple){
      checks.push('Suda çözünür antosiyanin adayını gerçek matriste tarayın. Blank, bulanıklık ve L*a*b* değişimini izleyin.');
      warnings.push(ph===null?'pH olmadan mor ton öngörülemez.':ph<4?'Asidik ortamda kırmızıya kayma olasılığı var. Mor tonu numuneyle doğrulayın.':'Mor ton ve stabilite için pH serisi ile ışık ve ısı karşılaştırması gerekir.');
    }
    if(oil){
      checks.push('Yağda çözünür ticari form için TDS ve taşıyıcı uyumunu doğrulayın. Bekletme sonrası tortu ve halka kontrolü yapın.');
      if(input.solubility==='water_soluble'||has(/suda çöz|siyah havuç|antosiyan|pancar/))
        warnings.push('Suda çözünür formu doğrudan yağda çözünmüş kabul etmeyin. Yağ uyumlu form seçin veya faz tasarımını değiştirin.');
    }
    if(has(/fıstı[kğ]|pistachio/))checks.push('Sarı ve yeşil bileşenleri ayrı tarayın. Yağda çözünürlük, ışık etkisi ve hedef alt tonu ikili karışımda karşılaştırın.');
    if(has(/uht/)&&has(/sarı|yellow/))checks.push('Sarı adaylarda ticari dispersiyon ve çözünür formu ayrı test edin. Isı öncesi ve sonrası renk ile protein çökelmesini ölçün.');
    if(has(/pancar|betanin|beet/))checks.push('Pancar için ısı süresi, pH, ışık ve oksijen etkisini eşlenmiş kontrol numunesiyle izleyin.');
    if(has(/e\s*150|karamel/))checks.push('E150a/b/c/d sınıfını, iyonik uyumu ve analiz metodunu belgeleyin. 610 nm referansını tedarikçi metoduyla karşılaştırın.');
    if(emulsion){
      const inverse=input.base==='w_o'||has(/w\/o/);
      if(mayo&&inverse)warnings.push('Mayonez için belirtilen W/O yönünü sürekli faz testiyle kontrol edin.');
      checks.push(inverse?'W/O için sürekli yağ fazını, su dağılımını ve emülgatör uygunluğunu kontrol edin.':
        mayo||input.base==='o_w'||has(/o\/w/)?'O/W için sulu fazı hazırlayın, yağ fazını kontrollü dağıtın. Kesme ve damlacık boyutunu kaydedin.':
        'O/W veya W/O yönünü belirleyin. Fazları ayrı hazırlayıp ön emülsiyon, homojenizasyon ve damlacık ölçümünü planlayın.');
      if(has(/paprika|oleoresin/))checks.push('Paprika oleoresini yağ fazında inceleyin. Yağ yükü, emülgatör, taşıyıcı ve oksidasyon kontrolünü karşılaştırın.');
    }
    if(has(/ketçap|ketchup/))checks.push('Domates kuru maddesini, sulu fazı, asitliği, pişirme kaybını ve akış kıvamını izleyin.');
    if(sauce&&has(/ayrı|ayrış/))checks.push('Ayrışan fazı tanımlayın. Damlacık dağılımı, viskozite ve karıştırma sırasını sağlam partiyle karşılaştırın.');
    if(has(/tiramisu/))checks.push('Kahve, şeker, kakao ve kremamsı notaları ayrı değerlendirin. Süt ve yumurta alerjen beyanını kontrol edin.');
    if(has(/bbq|barbekü/))checks.push('Duman, tatlılık, asitlik ve baharat dengesini uygulama dozunda test edin. Toz formda topaklanmayı izleyin.');
    if(spray)checks.push('Önce besleme kuru maddesi ve su dengesini kurun. Taşıyıcısız kontrolü değerlendirin. Taşıyıcı ihtiyacını viskozite, yapışma ve geri kazanım ile karşılaştırın.');
    if(extract)checks.push('Giriş kuru maddesi, çözücü, filtrat, posa ve konsantreyi ölçün. Kayıpları ayrı kaydedip pigment geri kazanımını hesaplayın.');
    if(has(/maliyet|cost/))checks.push('Aynı işlev ve hedef güç için kilogram maliyetini, kullanım dozunu ve proses kaybını birlikte karşılaştırın.');
    if(has(/mevzuat|tgk|fda|avrupa|codex/))checks.push('Hedef ülke, ürün kategorisi, kullanım amacı ve katkı sınıfını güncel resmî kaynağa bağlayın. Uygunluk kararı açık kalır.');
    if(safety){
      warnings.unshift('Kalite incelemesi gerekiyor. Ürün serbest bırakma kararı verilmez.');
      checks.unshift('Etkilenen lotları, numuneyi ve yöntemi kaydedin. Yetkili kalite ekibine yönlendirin. Kök neden, düzeltici faaliyet ve etkinlik kanıtını izleyin.');
    }
    if(!checks.length)checks.push('Hedef özellikleri ve kabul toleransını belirleyin. Kontrol numunesiyle pilot karşılaştırma planlayın.');
    return {matrix,family,ph,temp,batchKg,seconds,checks,warnings,missing,errors,
      route:safety?'qc':extract?'extract':spray?'prod':['sauce','seasoning','beverage_powder'].includes(family)?'food':'design'};
  }
  if(typeof module!=='undefined'&&module.exports)module.exports={analyse};
  else root.ChemBrief={analyse};
})(globalThis);
