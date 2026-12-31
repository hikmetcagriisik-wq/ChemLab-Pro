'use strict';

(function(root){
  // Shared by the workstation, the local pilot and the server. Only return fixed
  // labels and numbers. Never forward a matched text fragment or an identifier.
  const limits={ph:['pH',0,14],temp:['Sıcaklık (°C)',-50,250],
    seconds:['Süre (sn)',0.001,864000],batchKg:['Parti (kg)',0.001,50000],dosePct:['Uygulama dozu (% k/k)',0,100]};
  function targets(text,fields={}){
    const src=String(text??'').toLowerCase().replace(/\u0307/g,'').replace(/[−﹣－]/g,'-').replace(/℃/g,'°c')
      .replace(/(\d)\s*-\s*(?=\d)/g,'$1–')
      .replace(/([\p{L}]),(?=[+\-\d])/gu,'$1, ');
    const readings={ph:[],temp:[],seconds:[],batchKg:[],dosePct:[]},errors=[],warnings=[],known={};
    const numeric=s=>Number(s.replace(/\s/g,'').replace(',','.'));
    const scaled=(value,factor)=>Number((value*factor).toPrecision(15));
    // A range, tolerance or limit is never a single setpoint. Match the entire
    // number so that the suffix of 1234 °C cannot be interpreted as 234 °C.
    const before=/(?:\d\s*(?:[-–—…]|\.{2,}|±|ile|to|veya|ya da)|[<>≤≥±]|en az|en çok|en fazla)\s*$/u;
    const after=/^\s*(?:[-–—…±]|\.\.|\/|ile\b|to\b|veya\b|ya da\b|ve\b)\s*[+\-]?\s*\d/u;
    for(const m of src.matchAll(/\bp\s*h\s*[:=]?\s*([<>≤≥]?\s*[+-]?\s*\d+(?:[.,]\d+)*)/g)){
      const end=m.index+m[0].length,tail=src.slice(end);
      readings.ph.push((after.test(tail)&&!/^\s*(?:ve|\/|ile)\s*[+-]?\d+(?:[.,]\d+)?\s*(?:°|kg|sn|dk|saniye|dakika|saat)/.test(tail))||before.test(src.slice(0,m.index))||/^[a-z]/.test(tail)?NaN:numeric(m[1]));
    }
    // Only explicitly labelled final-food mass ratios are targets. A recipe
    // percentage, a liquid volume, ppm or an isolated number has no known basis.
    for(const m of src.matchAll(/(?:^|[^\p{L}\d])(?:uygulama dozu|son ürün dozu|application dose|final dose)\s*[:=]?\s*(?=[%+\-<>=≤≥±\d])/gu)){
      const tail=src.slice(m.index+m[0].length);
      const point=/^(%)?\s*([+-]?\s*\d+(?:[.,]\d+)?)\s*(%?\s*(?:k\s*\/\s*k|w\s*\/\s*w)|mg\s*\/\s*kg|g\s*\/\s*kg)(?![\p{L}\d/])/u.exec(tail);
      if(!point||before.test(src.slice(0,m.index+1))||before.test(src.slice(0,m.index))||after.test(tail.slice(point[0].length))||
         /^\s*(?:[±–—]|[-/]\s*%|\.\.|(?:ile|veya|to|or)\s*%)/.test(tail.slice(point[0].length))){
        errors.push('Uygulama dozu için tek değer ve açık kütle birimi yazın (mg/kg, g/kg veya % k/k).');continue;
      }
      const unit=point[3].replace(/\s/g,'');
      const percent=unit.endsWith('/k')||unit.endsWith('/w');
      if(Number(!!point[1])+Number(unit.startsWith('%'))!==Number(percent)){
        errors.push('Uygulama dozu için yüzde ve birim aynı baza ait olmalı.');continue;
      }
      const v=numeric(point[2]);
      readings.dosePct.push(percent?v:scaled(v,unit==='mg/kg' ? 0.0001 : 0.1));
    }
    const times=[],weights=[];
    for(const m of src.matchAll(/(?<![\p{L}\d.,+\-])((?:[+-]\s*)?\d+(?:[.,]\d+)*)\s*(°\s*c|derece|c|sn|saniye|dk|dakika|min|saat|seconds?|sec|s|kg|kilogram|g|gram|ton)\b(?!\s*\/\s*[\p{L}])/gu)){
      const left=src.slice(0,m.index).trimEnd(),end=m.index+m[0].length;
      const unit=m[2],v=before.test(left)||(/\d$/u.test(left)&&!/(?:p\s*h\s*[:=]?\s*\d+(?:[.,]\d+)?)$/u.test(left))?NaN:numeric(m[1]);
      if(/^(?:°|derece|c)/.test(unit))readings.temp.push(v);
      else if(/^(?:kg|kilogram|g|gram|ton)$/.test(unit)){
        const labelled=/(?:^|[^\p{L}])(?:parti|batch|toplam|üretim)\s*[:=]?$/u.test(left.replace(/\d+(?:[.,]\d+)?\s*[–—…±]$/u,'').trimEnd())||
          /^\s*(?:parti|üretim)\b/.test(src.slice(end));
        weights.push({labelled,end,unit,kg:scaled(v,unit==='ton'?1000:unit.startsWith('g')?0.001:1)});
      }else{
        const factor=unit==='saat'?3600:['dk','dakika','min'].includes(unit)?60:1;
        const prev=times.at(-1);
        // Only an adjacent descending sequence is a single duration.
        if(prev&&prev.last>factor&&/^\s*$/.test(src.slice(prev.end,m.index))){
          prev.seconds=v>=0&&v<60&&Number.isInteger(prev.seconds/prev.last)
            ?Number((prev.seconds+scaled(v,factor)).toPrecision(15)):NaN;
          prev.end=end;prev.last=factor;
        }else times.push({seconds:v<0?NaN:scaled(v,factor),end,last:factor});
      }
    }
    readings.seconds=times.map(t=>t.seconds);
    for(const w of weights){
      const standalone=['kg','kilogram'].includes(w.unit)&&weights.length===1&&/^\s*[.!]?\s*(?:·.*)?$/.test(src.slice(w.end))&&
        !/(?:doz|dose|girdi|hammadde|solvent|tartım|ekle|stok|numune|çözücü|ingredient|şeker|şurup|tuz|pigment dozu|\/\s*kg\b)/.test(src);
      if(w.labelled||standalone)readings.batchKg.push(w.kg);
    }
    for(const [key,[label,min,max]] of Object.entries(limits)){
      const values=[...new Set(readings[key])];
      const supplied=fields[key]!=null&&fields[key]!=='';
      if(!supplied&&!values.length)continue;
      const n=supplied?Number(fields[key]):values[0];
      if(!supplied&&(values.length>1||!Number.isFinite(n))){
        errors.push(label+' için tek bir sayısal hedef yazın. Farklı aşamaları ayrı inceleyin.');
      }else if(!Number.isFinite(n)||n<min||n>max){
        errors.push(label+' izin verilen aralığın dışında ('+min+'–'+max+').');
      }else{
        known[key]=n;
        if(supplied&&values.some(v=>v!==n))warnings.push(label+' için form değeri kullanıldı. Metindeki farkı doğrulayın.');
      }
    }
    return {known,errors,warnings};
  }
  // Rule-based triage. It never returns a production formula, dose or release decision.
  function analyse(input={}) {
    const source=[input.brief,input.product,input.matrix,input.color,input.baseNotes,input.solubilityNotes]
      .filter(Boolean).join(' ').toLowerCase().replace(/\u0307/g,'');
    const {known,errors,warnings}=targets(source,input);
    const {ph=null,temp=null,batchKg=null,seconds=null,dosePct=null}=known;
    const checks=[],missing=[];
    const has=re=>re.test(source);
    const clear=input.solubility==='clear_solution'||has(/berrak|clear beverage/);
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
    const family=input.family&&input.family!=='auto'?input.family:extract?'extraction':sauce?'sauce':
      has(/çeşni|seasoning|bbq|barbekü/)?'seasoning':has(/toz içecek/)?'beverage_powder':
      dryOil||pistachioGreen||uhtMilk&&yellow||has(/renk|pigment|paprika|antosiyan|siyah havuç|pancar|karoten|e150|yeşil|sarı|mor\b|kırmızı/)?'colorant':'other';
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
    return {matrix,family,uhtMilk,pistachioGreen,yellow,ph,temp,batchKg,seconds,dosePct,checks,warnings,missing,errors,pilotMode,clearSolution:clear&&pilotMode==='liquid',
      route:safety?'qc':extract?'extract':spray?'prod':['sauce','seasoning','beverage_powder'].includes(family)?'food':'design'};
  }
  if(typeof module!=='undefined'&&module.exports)module.exports={analyse,targets};
  else root.ChemBrief={analyse,targets};
})(globalThis);
