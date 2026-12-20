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
    let batchKg=read('batchKg','Parti (kg)',/(?:parti|batch|toplam|üretim)\s*[:=]?\s*(-?\d+(?:[.,]\d+)?)\s*(kg|kilogram|g|gram|ton)\b(?!\s*\/)/g,
      0.001,50000,u=>u==='ton'?1000:/^g/.test(u)?0.001:1);
    if(batchKg===null&&!input.batchKg&&!errors.length){
      const weights=[...source.matchAll(/(?:^|[,;·]\s*)(\d+(?:[.,]\d+)?)\s*kg\s*[.!]?$/g)];
      if(weights.length===1&&!/(doz|girdi|hammadde|kg.*kg|tartım|ekle|stok|numune)/.test(source)){
        const n=Number(weights[0][1].replace(',','.'));
        if(n>=0.001&&n<=50000)batchKg=n;
      }
    }
    const seconds=read('seconds','Süre',/(-?\d+(?:[.,]\d+)?)\s*(sn|saniye|dk|dakika|saat|seconds?|sec|s)\b/g,
      0.001,864000,u=>u==='saat'?3600:u.startsWith('d')?60:1);
    const clear=input.solubility==='clear_solution'||has(/berrak|şeffaf(?!\s+ambalaj)|(?:clear|transparent) (?:beverage|drink)/)||has(/gazlı içecek|soda|karbonatlı içecek/)&&!has(/bulanık|nektar|püre/);
    const dryOil=input.form==='anhydrous'||has(/susuz yağ|anhydrous/);
    const dairy=input.base==='dairy'||has(/süt|dairy|milk|yoğurt/);
    const sauce=input.family==='sauce'||has(/sos|ketçap|ketchup|mayonez|sauce/);
    const mayo=has(/mayonez|mayonnaise/);
    const ow=input.base==='o_w'||input.form==='oil_emulsion'||has(/\bo\s*\/\s*w\b/);
    const wo=input.base==='w_o'||input.form==='oil_from_water'||has(/\bw\s*\/\s*o\b/);
    const emulsion=ow||wo||mayo||has(/emüls|emuls/);
    if(ow&&wo)errors.push('İç faz ve sürekli faz çelişiyor. O/W veya W/O yönünü netleştirin.');
    if(dryOil&&(emulsion||input.base==='water'||input.form==='liquid'||input.form==='liquid_ws'))
      errors.push('Susuz yağ hedefi sulu fazla çelişiyor. Tek fazlı yağ veya emülsiyon seçin.');
    if(dryOil&&ph!==null)errors.push('Susuz yağ için sulu pH hedefini kaldırın veya ölçüm matrisini ayrı bir çalışmada tanımlayın.');
    const powder=['powder','dry_blend'].includes(input.base)||has(/toz karış|çeşni|seasoning/);
    const oil=input.base==='oil'||dryOil||has(/yağ baz|oil based/);
    const uhtMilk=dairy&&has(/\buht\b/);
    const pistachioGreen=has(/fıstı[kğ]|pistachio/)&&has(/yeşil|green/);
    const yellow=has(/sarı|yellow/);
    const purple=has(/\bmor\b|purple/);
    const safety=has(/mikrobiyolojik|şik[aâ]yet|uygunsuz|complaint/);
    const extract=input.family==='extraction'||has(/ekstraksiyon|extraction/);
    const spray=has(/spray|sprey kurut/);
    const family=input.family&&input.family!=='auto'?input.family:extract?'extraction':has(/renklendirici|colorant|pigment/)?'colorant':sauce?'sauce':
      has(/çeşni|seasoning|bbq|barbekü/)?'seasoning':has(/toz içecek/)?'beverage_powder':
      dryOil||pistachioGreen||uhtMilk&&yellow||has(/renk|pigment|paprika|antosiyan|siyah havuç|pancar|karoten|e150|yeşil|sarı|mor\b|lila|mavi|pembe|turkuaz|bordo|turuncu|kırmızı/)?'colorant':'other';
    const matrix=input.matrix||(dryOil?'Susuz yağ':mayo?'Mayonez':has(/ketçap|ketchup/)?'Ketçap':
      has(/dondurma|ice cream/)?'Dondurma':dairy&&has(/uht/)?'UHT süt':dairy&&has(/içecek|drink/)?'Sütlü içecek':
      dairy?'Süt matrisi':clear?'Berrak sistem':sauce?'Sos':emulsion?'Emülsiyon':
      has(/bulanık içecek|cloudy (?:drink|beverage)/)?'Bulanık içecek':has(/aroma|flavou?r/)?'Aroma sistemi':
      powder?'Kuru karışım':oil?'Yağ fazı':has(/dondurma/)?'Dondurma':has(/şekerleme/)?'Şekerleme':
      has(/fırın|kek\b|bisküvi/)?'Fırıncılık':has(/içecek|drink/)?'İçecek':input.base==='water'?'Sulu faz':'');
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
    if(pistachioGreen)checks.push('Sarı ve yeşil bileşenleri ayrı tarayın. Yağda çözünürlük, ışık etkisi ve hedef alt tonu ikili karışımda karşılaştırın.');
    if(pistachioGreen){
      checks.push('Yağ fazında yağ uyumlu sarı ve yeşil formları, sulu fazda ise belgeli çözünür veya dağılabilir adayları karşılaştırın. Doğallık beyanını ürün dosyasıyla doğrulayın.');
      if(!oil&&!dairy&&!emulsion&&!powder&&input.base!=='water'&&!has(/su baz|sulu faz/))missing.push('Yeşil hedef için uygulama fazı');
    }
    if(uhtMilk&&yellow)checks.push('Sarı adaylarda ticari dispersiyon ve çözünür formu ayrı test edin. Isı öncesi ve sonrası renk ile protein çökelmesini ölçün.');
    if(uhtMilk){
      checks.push('UHT süt için aynı bazda pigmentsiz kontrol hazırlayın. Rengi ısıl işlem öncesi ve sonrasında aynı sıcaklıkta, ardından hedef ambalajda karşılaştırın.');
      if(yellow)checks.push('Sarı ton için suda dağılabilir beta karoten ve kurkumin preparatlarını ayrı pilotlarda karşılaştırın. Dozu eşit renk gücü varsayarak taşımayın.');
    }
    if(has(/pancar|betanin|beet/))checks.push('Pancar için ısı süresi, pH, ışık ve oksijen etkisini eşlenmiş kontrol numunesiyle izleyin.');
    if(has(/e\s*150|karamel/))checks.push('E150a/b/c/d sınıfını, iyonik uyumu ve analiz metodunu belgeleyin. 610 nm referansını tedarikçi metoduyla karşılaştırın.');
    if(emulsion&&!(ow&&wo)&&!dryOil){
      if(mayo&&wo)warnings.push('Mayonez için belirtilen W/O yönünü sürekli faz testiyle kontrol edin.');
      checks.push(wo?'W/O için sürekli yağ fazını, su dağılımını ve emülgatör uygunluğunu kontrol edin.':
        mayo||ow?'O/W için sulu fazı hazırlayın, yağ fazını kontrollü dağıtın. Kesme ve damlacık boyutunu kaydedin.':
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
    if(has(/bulanık içecek|cloudy (?:drink|beverage)/))checks.push('Kontrol numunesiyle aynı sıcaklıkta bulanıklık, halka ve çökeltiyi zaman içinde karşılaştırın.');
    if(has(/dondurma|ice cream/))checks.push('Donma öncesi karışımı ve servisteki ürünü ayrı ölçün. Hava oranı, renk ve erime kaybını kaydedin.');
    if(has(/fırın|bisküvi|kek\b/))checks.push('Pişirme öncesi ve sonrası kütleyi, kabuk ve iç renk farkını ayrı kaydedin.');
    if(has(/şekerleme/))checks.push('Pişirme ve renk ilavesi sıcaklıklarını ayrı kaydedin. Nihai kuru madde ve renk dağılımını kontrol edin.');
    if(has(/aroma|flavou?r/))checks.push('Taşıyıcıyı, uygulama dozunu ve aroma ilavesi sırasını kaydedin. Kör duyusal karşılaştırma yapın.');
    if(!checks.length)checks.push('Hedef özellikleri ve kabul toleransını belirleyin. Kontrol numunesiyle pilot karşılaştırma planlayın.');
    const pilotMode=errors.length?null:dryOil?'anhydrous':ow?'oil_emulsion':wo?'oil_from_water':
      clear&&!oil&&!emulsion?'liquid':null;
    return {matrix,family,uhtMilk,pistachioGreen,yellow,ph,temp,batchKg,seconds,checks,warnings,missing,errors,pilotMode,clearSolution:clear&&pilotMode==='liquid',
      route:safety?'qc':extract?'extract':spray?'prod':['sauce','seasoning','beverage_powder'].includes(family)?'food':'design'};
  }
  if(typeof module!=='undefined'&&module.exports)module.exports={analyse};
  else root.ChemBrief={analyse};
})(globalThis);
