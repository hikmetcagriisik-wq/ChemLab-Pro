/* Geliştirme kütüphanesi: yeni yöntem, cihaz, proses ve ürün fikirleri.
   Her kayıt genel teknik bilgidir: 1 kg denemesi, ne ölçüleceği ve riski ile birlikte. Laboratuvar sonucu değildir.
   q: açık makale aramasına gidecek sabit İngilizce sözcükler (kullanıcı yazısı hiçbir zaman gönderilmez). */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.ChemInnovation=factory()})(typeof self!=='undefined'?self:this,function(){
'use strict';

// id, ad, açık aramada kullanılan İngilizce pigment/ürün sözcüğü, cümlede tanıyan desen
const FAMILIES=[
 ['anthocyanin','Antosiyanin (siyah havuç, lahana, turp, mürver, üzüm)','anthocyanin',/antosiyan|siyah havuc|kirmizi lahana|lahana|turp|murver|uzum|hibisk|mor patates|tatli patates|kirmizi misir|e ?163/],
 ['betalain','Pancar kırmızısı (betanin)','betanin',/pancar|betanin|betalain|e ?162/],
 ['phycocyanin','Spirulina mavisi','phycocyanin',/spirulina|fikosiyan|mavi alg|e ?18/],
 ['carotenoid','Karotenoid (paprika, karoten, lutein, likopen, annatto)','carotenoid',/paprika|karoten|lutein|likopen|annatto|biksin|domates|turuncu biber|e ?160|e ?161/],
 ['curcumin','Zerdeçal (kurkumin)','curcumin',/zerdecal|kurkum|curcum|e ?100\b/],
 ['chlorophyll','Klorofil','chlorophyll',/klorofil|ispanak|yonca|e ?14[01]/],
 ['carmine','Karmin ve bitkisel karşılığı','carmine colorant',/karmin|kosinil|cochineal|e ?120/],
 ['caramel','Karamel (E150)','caramel colour',/karamel|caramel|e ?150/],
 ['aroma','Aroma verici','flavour',/aroma|esans|ucucu yag|vanil|nane|narenciye|limon|portakal|oleorezin/],
 ['seasoning','Çeşni','seasoning',/cesni|baharat|tuz|lezzet tozu/],
 ['glaze','Parlatıcı ve kaplama','edible coating',/parlat|kaplama|sellak|shellac|karnauba|mum|draje/]
];
const COLOUR=['anthocyanin','betalain','phycocyanin','carotenoid','curcumin','chlorophyll','carmine'];
const SHADES=[[/\bmor\b|eflatun|lila/,['anthocyanin','phycocyanin']],[/kirmizi|pembe|cilek/,['anthocyanin','betalain','carotenoid','carmine']],[/sari|turuncu/,['carotenoid','curcumin']],[/yesil/,['chlorophyll','phycocyanin','curcumin']],[/\bmavi/,['phycocyanin']]];
const EXTRACTED=[...COLOUR,'aroma'];
const ALL=[...FAMILIES.map(f=>f[0])];
const AREAS=[['yontem','Yeni üretim yöntemi'],['cihaz','Yeni cihaz ve ekipman'],['proses','Var olan prosesi iyileştirme'],['formul','Formülü geliştirme'],['urun','Yeni ürün fikri'],['kalite','Deney planı ve kalite']];
const STAGES={extraction:'Ekstraksiyon',purification:'Saflaştırma ve deriştirme',drying:'Kurutma ve toz',formulation:'Formül ve stabilite',micro:'Mikrobiyoloji ve ambalaj',analysis:'Ölçüm ve deney',product:'Yeni ürün'};
const LEVELS={yaygin:'Sanayide yaygın',pilot:'Önce pilot gerekir',arastirma:'Araştırma aşamasında'};
const COSTS=['','Mevcut ekipmanla veya küçük yatırım','Orta yatırım','Yüksek yatırım (önce fason deneyin)'];

const E=(id,area,stage,f,title,what,gain,trial,o)=>({id,area,stage,f,title,what,gain,trial,cost:o.cost,level:o.level,gear:o.gear,caution:o.caution,measure:o.measure,q:o.q,words:o.words||''});
const IDEAS=[
 // Ekstraksiyon
 E('kolon-fraksiyon','proses','extraction',EXTRACTED,'Kolonu ölçerek yönetin',
  'Kolondan çıkan sıvıyı eşit parçalar hâlinde toplayıp her parçada Brix ve renk (absorbans) ölçün. Renk düşünce toplamayı kesin; zayıf parçayı sonraki şarjda çözücü olarak kullanın.',
  'Daha yoğun ekstrakt, daha az su ve daha kısa buharlaştırma.',
  ['1 kg parçalanmış ham maddeyi kolona doldurun; akışı saatte 1–2 yatak hacmine ayarlayın.','Her yarım yatak hacminde numune alın, Brix ve absorbansı yazın.','Absorbans ilk parçanın %10’una indiğinde kesin; verimi renk birimi / kg ham madde olarak hesaplayın.'],
  {cost:1,level:'yaygin',gear:'Kolon, refraktometre, spektrofotometre',caution:'İnce toz kolonu tıkar. Uzun bekleme mikrobiyal yükü artırır; asitli çözücü ve süre sınırı kullanın.',measure:'Toplam renk birimi, Brix, harcanan çözücü',q:['column extraction'],words:'kolon perkolasyon verim su tuketimi'}),
 E('karsi-akim','cihaz','extraction',EXTRACTED,'Karşı akımlı çok kolonlu ekstraksiyon',
  'Üç veya dört kolon sırayla bağlanır. Taze çözücü en tükenmiş kolona girer, en taze ham maddeden çıkar.',
  'Ekstrakt derişimi yükselir, çözücü ve buharlaştırma yükü düşer.',
  ['Önce tek kolonda fraksiyon eğrisini çıkarın.','İki küçük kolonla sırayı elle taklit edin: ikinci kolonun zayıf çıkışını birinciye verin.','Aynı verimde kaç litre çözücü azaldığını ölçün.'],
  {cost:2,level:'yaygin',gear:'3–4 kolon, vana ve pompa hattı, sıcaklık kontrolü',caution:'Hat temizliği ve şarj takibi karmaşıklaşır; lot izlenebilirliğini baştan planlayın.',measure:'Çıkış derişimi, kg ham madde başına çözücü',q:['counter-current','extraction'],words:'karsi akim coklu kolon verim'}),
 E('ultrason','yontem','extraction',['anthocyanin','betalain','curcumin','carotenoid','chlorophyll','aroma'],'Ultrason destekli ekstraksiyon',
  'Ses dalgaları hücre duvarını açar ve çözücünün içeri girmesini hızlandırır.',
  'Aynı verim daha kısa sürede veya daha düşük sıcaklıkta alınabilir.',
  ['Aynı lottan iki numune hazırlayın: biri yalnız karıştırma, biri 20–40 kHz ultrason.','5, 10 ve 20 dakikada alın; sıcaklığı 40 °C altında tutun.','Renk birimi ve renk tonunu kontrolle karşılaştırın.'],
  {cost:2,level:'pilot',gear:'Laboratuvarda ultrasonik prob veya banyo; üretimde akış hücreli sistem',caution:'Isınma antosiyanin ve betanini bozabilir. Küçük kap sonucu büyük tanka doğrudan taşınmaz.',measure:'Renk birimi, ton (h°), süre, sıcaklık',q:['ultrasound extraction','pigment'],words:'ultrason ultrasonik hizli ekstraksiyon'}),
 E('mikrodalga','yontem','extraction',['curcumin','carotenoid','aroma','anthocyanin'],'Mikrodalga destekli ekstraksiyon',
  'Ham maddenin içindeki su hızla ısınır, hücre açılır.',
  'Çok kısa temas süresi; az çözücü.',
  ['Küçük kapalı kapta, güç ve süreyi üç düzeyde deneyin.','Her denemede sıcaklığı ölçün, 60 °C’yi geçmesin.','Renk birimini ve bozunma tonunu klasik ekstraksiyonla karşılaştırın.'],
  {cost:2,level:'arastirma',gear:'Endüstriyel veya laboratuvar mikrodalga ekstraktörü (mutfak tipi kullanmayın)',caution:'Yerel aşırı ısınma olur. Pancar ve spirulina için uygun değildir. Yanıcı çözücüyle yalnız patlamaya korumalı cihaz.',measure:'Renk birimi, sıcaklık, ton',q:['microwave extraction','pigment'],words:'mikrodalga'}),
 E('pef','cihaz','extraction',['betalain','anthocyanin','carotenoid'],'Darbeli elektrik alanı (PEF) ön işlemi',
  'Taze ve sulu dokuya çok kısa elektrik darbeleri verilir; hücre zarları açılır, ısıtma gerekmez.',
  'Pres veya kolon öncesi pigment daha kolay çıkar.',
  ['Bir cihaz üreticisinin test laboratuvarında deneyin.','0,5–3 kV/cm aralığında iki alan şiddetini kontrolsüz numuneyle karşılaştırın.','Aynı süredeki renk verimini ve berraklığı ölçün.'],
  {cost:3,level:'pilot',gear:'PEF hattı (üretici testi veya fason)',caution:'Yalnız taze/nemli dokuda anlamlıdır. İletkenlik ve parça boyutu sonucu çok etkiler.',measure:'Renk verimi, bulanıklık, enerji (kJ/kg)',q:['pulsed electric field','pigment'],words:'elektrik alan pef'}),
 E('enzim','yontem','extraction',['anthocyanin','betalain','carotenoid','chlorophyll'],'Enzimle ön işlem',
  'Pektinaz ve selülaz hücre duvarını ve pektini parçalar; pres suyu ve pigment daha kolay alınır.',
  'Verim artar, filtrasyon kolaylaşır.',
  ['1 kg mayşeyi pH 3,5–4,5 ve 45–50 °C’de tutun.','Tedarikçinin önerdiği dozun yarısı, kendisi ve iki katı ile 1–2 saat bekletin.','Enzimsiz kontrolle verim, viskozite ve renk tonunu karşılaştırın.'],
  {cost:1,level:'yaygin',gear:'Isıtmalı karıştırıcı tank',caution:'Bazı enzim karışımlarındaki yan etkinlik antosiyanini parçalar; tedarikçiden “renge güvenli” belge isteyin. Enzim proses yardımcısı olarak mevzuata uygun olmalı.',measure:'Pres verimi, renk birimi, süzme süresi',q:['enzyme assisted extraction','pectinase'],words:'enzim pektinaz selulaz verim filtrasyon'}),
 E('co2','cihaz','extraction',['carotenoid','curcumin','aroma','seasoning'],'Süperkritik CO₂ ekstraksiyonu',
  'Yüksek basınçtaki CO₂ çözücü gibi davranır; basınç düşünce tamamen uçar.',
  'Çözücü kalıntısı olmayan yağda çözünen renk ve aroma; yeni bir ürün sınıfı.',
  ['Bir fason tesiste 1–5 kg deneme yaptırın.','250–400 bar ve 40–60 °C’de iki koşul isteyin; gerekirse etanol yardımcı çözücü.','Renk gücü, aroma profili ve verimi solventli ürünle karşılaştırın.'],
  {cost:3,level:'yaygin',gear:'Yüksek basınç ekstraktörü (çoğu firma fason yaptırır)',caution:'Suda çözünen pigmentleri (antosiyanin, betanin) almaz. Basınçlı ekipman yetkili işletme ister.',measure:'Verim, renk gücü, uçucu profil, kalıntı',q:['supercritical carbon dioxide','carotenoid'],words:'superkritik co2 cozucusuz'}),
 E('dogal-cozucu','yontem','extraction',['anthocyanin','curcumin','carotenoid'],'Derin ötektik çözücüler (NADES)',
  'Şeker, organik asit gibi maddelerin karışımından oluşan yeni çözücüler.',
  'Araştırmalarda bazı pigmentlerde yüksek verim ve koruma bildiriliyor.',
  ['Yalnız laboratuvarda araştırma numunesi olarak deneyin.','Klasik asitli su veya su–etanol ile aynı koşulda karşılaştırın.','Satışa düşünmeden önce mevzuat görüşü alın.'],
  {cost:1,level:'arastirma',gear:'Isıtmalı karıştırıcı',caution:'Gıdada izinli ekstraksiyon çözücüleri sınırlıdır (AB 2009/32/AT ve Türk Gıda Kodeksi). Bu karışımların satış ürününde kullanımı belirsizdir.',measure:'Renk birimi, kararlılık, viskozite',q:['natural deep eutectic solvents extraction'],words:'otektik nades cozucu'}),
 // Saflaştırma ve deriştirme
 E('recine','proses','purification',['anthocyanin','curcumin','chlorophyll','carmine'],'Adsorpsiyon reçinesiyle saflaştırma',
  'Pigment reçineye tutunur, şeker ve tuzlar geçer; sonra pigment etanolle geri alınır.',
  'Renk gücü birkaç kat artabilir; tat ve koku azalır, toz daha az yapışkan olur.',
  ['Küçük cam kolona gıdaya uygun makro gözenekli reçine doldurun.','Ekstraktı yükleyin, suyla yıkayın, asitli etanolle geri alın.','Giriş, yıkama ve ürün kollarında renk birimini ölçüp geri kazanımı hesaplayın.'],
  {cost:2,level:'yaygin',gear:'Reçine kolonu, çözücü geri kazanımı',caution:'Seçici saflaştırma ürünü AB’de “renklendirici gıda” olmaktan çıkarıp katkı (E numaralı) sayabilir. Reçine gıda onaylı olmalı, çözücü kalıntısı ölçülmeli.',measure:'Geri kazanım %, renk gücü, çözücü kalıntısı',q:['macroporous resin','anthocyanin'],words:'recine adsorpsiyon saflastirma renk gucu arttirma'}),
 E('membran','cihaz','purification',['anthocyanin','betalain','phycocyanin','carmine'],'Membranla berraklaştırma ve ısısız deriştirme',
  'Büyük parçacıklar mikro/ultrafiltrasyonla ayrılır; küçük pigmentler nanofiltrasyon veya ters ozmozla tutulup su uzaklaştırılır.',
  'Isı görmeyen, daha parlak konsantre; buharlaştırma enerjisi azalır.',
  ['Antosiyanin ve pancarda ultrafiltrasyonu yalnız berraklaştırma için kullanın: renk süzüntüye geçer.','Deriştirmeyi nanofiltrasyonla (yaklaşık 200–300 Da) deneyin; spirulina mavisi büyük protein olduğu için 10–30 kDa ultrafiltrasyonda tutulur.','Süzüntüde renk kaybını ölçün.'],
  {cost:3,level:'yaygin',gear:'Çapraz akışlı membran pilot ünitesi',caution:'Membran tıkanır; temizlik doğrulaması gerekir. Yanlış gözenek seçimi rengi atar.',measure:'Süzüntü absorbansı, akı (L/m²·sa), Brix',q:['nanofiltration','pigment'],words:'membran nanofiltrasyon ultrafiltrasyon deristirme berraklik bulanik'}),
 E('ince-film','cihaz','purification',['anthocyanin','betalain','carotenoid','curcumin','chlorophyll','aroma','caramel'],'Düşen film vakum evaporatörü',
  'Sıvı ince film hâlinde, düşük basınçta ve kısa sürede buharlaştırılır.',
  'Açık kazana göre daha az renk kaybı ve esmerleşme.',
  ['Mevcut yönteminizle ve pilot ince film cihazıyla aynı lottan deriştirin.','40–55 °C buharlaşma sıcaklığı hedefleyin.','Brix başına renk birimini ve tonu karşılaştırın.'],
  {cost:3,level:'yaygin',gear:'Vakum evaporatörü, yoğuşturucu',caution:'Aroma suyla birlikte uçar; aromalı üründe geri kazanım düşünün. Köpüren ekstraktta taşma olur.',measure:'Renk birimi / Brix, ton, kalış süresi',q:['falling film evaporator','juice'],words:'evaporator buharlastirma vakum konsantre esmerlesme'}),
 E('dondurarak-deristirme','yontem','purification',['phycocyanin','aroma','anthocyanin'],'Dondurarak deriştirme',
  'Suyun bir kısmı buz kristali yapılır ve ayrılır.',
  'Isı yok; aroma ve hassas renk korunur.',
  ['Küçük hacmi yavaş karıştırarak kısmen dondurun.','Buzu süzün, buzda kalan rengi ölçün.','Evaporatörle aynı Brix’te renk ve aromayı karşılaştırın.'],
  {cost:3,level:'pilot',gear:'Dondurarak deriştirme ünitesi veya fason',caution:'Yüksek Brix’e çıkmak zordur; buzda pigment kaybı olur.',measure:'Buzdaki absorbans, Brix, aroma',q:['freeze concentration','juice'],words:'dondurarak deristirme aroma koruma'}),
 // Kurutma ve toz
 E('sprey-deney','proses','drying',[...COLOUR,'aroma','seasoning','caramel'],'Sprey kurutucuda planlı deneme',
  'Giriş sıcaklığı, besleme kuru maddesi ve taşıyıcı oranını birlikte, az sayıda denemede tarayın.',
  'Aynı cihazla daha yüksek verim, daha az yapışma ve daha az renk kaybı.',
  ['Giriş 150 ve 180 °C, taşıyıcı:kuru madde iki oran, besleme iki kuru madde: 8 deneme ve 2 orta nokta.','Çıkışı 80–95 °C arasında tutun; pancar ve spirulinada alt sınıra yakın kalın.','Her denemede toz verimi, nem, su aktivitesi ve renk birimini yazın.'],
  {cost:1,level:'yaygin',gear:'Mevcut sprey kurutucu, nem tayin ve su aktivitesi cihazı',caution:'Toz ortamı patlama riski taşır; cihaz topraklaması ve talimatına uyun.',measure:'Verim %, nem %, aw, renk tutunumu',q:['spray drying','optimization'],words:'sprey spray kurutma verim yapisma nem'}),
 E('vakum-bant','cihaz','drying',[...COLOUR,'seasoning'],'Vakum bant kurutma',
  'Koyu ürün vakum altında ısıtılan bant üzerinde ince tabaka kurutulur.',
  'Sprey kurutmaya girmeyen yapışkan ekstraktlar az taşıyıcıyla toz olur.',
  ['Üretici test merkezinde 40–60 °C ürün sıcaklığıyla deneyin.','Taşıyıcısız ve az taşıyıcılı iki numune alın.','Renk gücü, nem ve çözünme süresini sprey tozuyla karşılaştırın.'],
  {cost:3,level:'yaygin',gear:'Vakum bant kurutucu, öğütücü ve elek',caution:'Yatırım yüksektir; öğütme sonrası toz nem çeker.',measure:'Renk gücü, nem, çözünme süresi',q:['vacuum belt','drying'],words:'vakum bant kurutma yapiskan'}),
 E('rw','cihaz','drying',['anthocyanin','betalain','carotenoid','chlorophyll','seasoning'],'Pencere kurutma (refractance window)',
  'Ürün, altındaki sıcak suyla ısıtılan ince film üzerinde kurutulur.',
  'Dondurarak kurutmaya yakın renk, daha düşük işletme maliyeti bildiriliyor.',
  ['İnce tabakayla küçük pilot denemesi yapın.','Su sıcaklığı 90–95 °C iken ürün sıcaklığını ölçün.','Renk ve nemi sprey tozuyla karşılaştırın.'],
  {cost:2,level:'pilot',gear:'Pencere kurutucu',caution:'Kapasite sınırlıdır; yapışkan ürün bandı kirletir.',measure:'Renk tutunumu, nem, kg/sa',q:['refractance window drying'],words:'pencere kurutma'}),
 E('kopuk','yontem','drying',['betalain','anthocyanin','chlorophyll','seasoning'],'Köpük hâlinde kurutma',
  'Sıvı köpürtülüp tepside kurutulur; geniş yüzey sayesinde düşük sıcaklık yeter.',
  'Sprey kurutucu yokken veya küçük partide toz üretimi.',
  ['Bitkisel protein ile köpük yapın (ör. bezelye proteini).','3–5 mm tabakayı 50–60 °C’de kurutun.','Nem, renk ve çözünmeyi ölçün.'],
  {cost:1,level:'pilot',gear:'Çırpıcı, tepsili kurutucu',caution:'Yumurta akı alerjendir; kullanırsanız etikette belirtmek gerekir.',measure:'Nem, renk, çözünme',q:['foam mat drying'],words:'kopuk kurutma'}),
 E('dondurarak-kurutma','cihaz','drying',[...COLOUR,'aroma'],'Dondurarak kurutma (liyofilizasyon)',
  'Dondurulmuş üründen su vakum altında doğrudan buharlaşır.',
  'En az renk ve aroma kaybı; yüksek fiyatlı ürün sınıfı.',
  ['Küçük bir liyofilizatörde 100–500 g deneyin.','Sprey tozuyla aynı taşıyıcı oranını kullanın.','Renk tutunumu ve maliyet farkını hesaplayın.'],
  {cost:3,level:'yaygin',gear:'Liyofilizatör',caution:'Süre uzun, enerji yüksektir; toz çok nem çeker.',measure:'Renk tutunumu, nem, maliyet/kg',q:['freeze drying'],words:'dondurarak kurutma liyofilizasyon'}),
 E('granul','proses','drying',[...COLOUR,'seasoning','aroma','caramel'],'Akışkan yatakta granül (anında çözünen, tozmayan ürün)',
  'İnce toz havada asılıyken üzerine su veya bağlayıcı püskürtülür; küçük granüller oluşur.',
  'Toz kalkmaz, topaklanmadan çözünür; müşteri için daha kolay ürün.',
  ['Laboratuvar akışkan yatağında sprey tozunuzu deneyin.','Az bağlayıcı çözeltisiyle (ör. maltodekstrin) granül yapın.','Parçacık boyutu, akış ve çözünme süresini ölçün.'],
  {cost:2,level:'yaygin',gear:'Akışkan yataklı granülatör',caution:'Isı süresi uzarsa hassas renk kaybolur.',measure:'Parçacık boyutu, akış açısı, çözünme süresi',q:['fluidized bed agglomeration'],words:'granul aglomerasyon tozuma topaklanma cozunme'}),
 E('elektrostatik-sprey','cihaz','drying',['anthocyanin','betalain','phycocyanin','aroma'],'Elektrostatik sprey kurutma',
  'Damlalar yüklenir; su yüzeye gider ve daha düşük çıkış sıcaklığında kurur.',
  'Isıya hassas renk ve aromada daha az kayıp.',
  ['Üretici test merkezinde aynı beslemeyi deneyin.','Klasik sprey tozuyla renk tutunumu ve yüzey rengini karşılaştırın.','Kapasite ve yatırım hesabını birlikte yapın.'],
  {cost:3,level:'pilot',gear:'Elektrostatik sprey kurutucu',caution:'Yeni teknolojidir; kapasite ve temizlik koşulunu üreticiden doğrulayın.',measure:'Renk tutunumu, nem, verim',q:['electrostatic spray drying'],words:'elektrostatik sprey'}),
 // Formül ve stabilite
 E('kopigment','formul','formulation',['anthocyanin'],'Kopigmentasyon: rengi bitki polifenoliyle güçlendirme',
  'Bazı fenolik maddeler antosiyanin molekülüne eşlik eder; renk koyulaşır, maviye kayar ve daha geç solar.',
  'Aynı pigment dozuyla daha güçlü ve daha dayanıklı renk.',
  ['pH’ı sabit tutup üç düzeyde fenolik ekstrakt (ör. biberiye, yeşil çay) ekleyin.','Absorbans ve tonu hemen, sonra 7 ve 14. günde ölçün.','Tat, koku ve bulanıklığı kontrol edin.'],
  {cost:1,level:'pilot',gear:'Spektrofotometre',caution:'Eklenen ekstraktın tadı ve yasal durumu ürüne göre değişir (biberiye özütü antioksidan olarak E392’dir).',measure:'Absorbans, h°, renk tutunumu',q:['copigmentation','stability'],words:'kopigmentasyon solma isik renk koruma dayanikli'}),
 E('acil-kaynak','formul','formulation',['anthocyanin','carmine'],'Daha dayanıklı antosiyanin kaynağına geçin',
  'Siyah havuç, kırmızı turp, kırmızı lahana ve mor tatlı patatesin antosiyaninleri açil gruplu olduğu için üzüm ve mürverden daha dayanıklıdır.',
  'Proses değiştirmeden raf ömrü uzar.',
  ['Aynı renk gücünde iki kaynağı müşteri matrisinde hazırlayın.','Işıkta ve 30 °C’de 28 gün bekletin.','ΔE değişimini karşılaştırın.'],
  {cost:1,level:'yaygin',gear:'Renk ölçer',caution:'Turp ve lahana koku taşıyabilir; ton her kaynakta farklıdır.',measure:'ΔE, koku, ton',q:['acylated anthocyanins','stability'],words:'acil dayanikli kaynak karmin yerine'}),
 E('mavi-koruma','formul','formulation',['phycocyanin'],'Spirulina mavisini şeker ve proteinle koruma',
  'Yüksek şeker/sorbitol ve bazı proteinler mavi protein yapısının açılmasını geciktirir.',
  'Isıya ve depolamaya daha dayanıklı mavi.',
  ['pH 5–7 aralığında %0, %30 ve %60 sorbitol şurubu ile üç numune yapın.','45 °C’de 30 dakika tutun, ayrıca 4 ve 25 °C’de 14 gün bekletin.','620 nm absorbansla kaybı ölçün.'],
  {cost:1,level:'yaygin',gear:'Spektrofotometre, su banyosu',caution:'pH 4’ün altında sıradan spirulina çöker; asitli içecek için asitte kararlı form gerekir.',measure:'620 nm absorbans, ton',q:['thermal stability','sugar'],words:'spirulina mavi isi dayanim seker sorbitol koruma'}),
 E('antioksidan-azot','proses','formulation',['carotenoid','chlorophyll','curcumin','aroma','seasoning'],'Oksijeni uzak tutun: antioksidan, azot, ışık geçirmeyen ambalaj',
  'Yağda çözünen renk ve aromaların çoğu oksijen ve ışıkla bozulur.',
  'Ucuz bir önlemle raf ömrü belirgin uzar.',
  ['Dört numune: kontrol, tokoferol, azot başlıklı, ikisi birlikte.','Işık altında ve karanlıkta 30 °C’de bekletin.','Renk gücü ve peroksit değerini 0, 14, 28. günde ölçün.'],
  {cost:1,level:'yaygin',gear:'Azot tüpü ve dolum ağzı, koyu ambalaj',caution:'Azot kapalı alanda boğulma riski yaratır; havalandırın.',measure:'Renk gücü, peroksit, koku',q:['oxidation stability','antioxidant'],words:'oksidasyon solma acilasma raf omru isik azot'}),
 E('koaservasyon','yontem','formulation',['aroma','carotenoid','curcumin'],'Koaservasyonla kapsülleme',
  'İki zıt yüklü polimer (ör. jelatin ve arap zamkı veya bitkisel protein) damlanın çevresinde kabuk oluşturur.',
  'Yüksek yük ve kontrollü salım; ısıyla açılan aroma gibi yeni ürün.',
  ['Küçük hacimde protein–zamk çözeltisinde yağ fazını dağıtın.','pH’ı yavaşça düşürüp kabuğu oluşturun, soğutun.','Kapsülleme verimini ve salımı ölçün.'],
  {cost:2,level:'pilot',gear:'Isıtma/soğutmalı karıştırıcı, pH kontrolü',caution:'Jelatin hayvansaldır (helal/vegan); bitkisel protein seçeneğini deneyin.',measure:'Kapsülleme verimi, parçacık boyutu, salım',q:['complex coacervation encapsulation'],words:'kapsul koaservasyon kontrollu salim'}),
 E('emulsiyon','cihaz','formulation',['carotenoid','curcumin','chlorophyll','aroma'],'Yüksek basınçlı homojenizasyonla ince emülsiyon',
  'Yağda çözünen renk veya aroma çok küçük damlalar hâlinde suda dağıtılır.',
  'İçecekte halkalanma ve çökme azalır; daha parlak renk.',
  ['Gam arabik veya modifiye nişasta ile ön karışım yapın.','300–600 bar’da 1, 2 ve 3 geçiş deneyin.','Damla boyutu, 45 °C’de bekletme ve içecekte bulanıklığı ölçün.'],
  {cost:3,level:'yaygin',gear:'Yüksek basınç homojenizatörü, damla boyutu ölçümü',caution:'100 nm altı damlalar nanomalzeme sayılıp ek mevzuata girebilir. Ağırlaştırıcı maddelerin izinli sınırını kontrol edin.',measure:'D50/D90, halka testi, bulanıklık',q:['high pressure homogenization emulsion'],words:'emulsiyon homojenizasyon halka cokme ayrisma icecek yagda cozunen'}),
 E('ogutme','cihaz','formulation',['anthocyanin','betalain','curcumin','chlorophyll','carotenoid'],'Boncuklu değirmende yağ içinde ince dispersiyon',
  'Toz renk yağ veya şurup içinde çok ince öğütülür.',
  'Aynı dozda daha güçlü ve düzgün renk; çikolata ve kremada beneklenme olmaz.',
  ['Yağ içinde %20–40 toz ve lesitin ile karışım yapın.','15, 30 ve 60 dakikada numune alıp tane boyutuna bakın.','Müşteri matrisinde renk gücünü karşılaştırın.'],
  {cost:2,level:'yaygin',gear:'Boncuklu değirmen, grindometre',caution:'Öğütmede ısınma olur; soğutma ceketli cihaz kullanın.',measure:'Tane boyutu (µm), renk gücü, çökme',q:['bead milling','pigment'],words:'ogutme dispersiyon beneklenme cikolata yagda toz'}),
 // Mikrobiyoloji ve ambalaj
 E('hpp','yontem','micro',['anthocyanin','betalain','phycocyanin','aroma'],'Yüksek basınçla (HPP) soğuk pastörizasyon',
  'Ambalajlı sıvı 400–600 MPa su basıncında birkaç dakika tutulur.',
  'Isı görmeden mikroorganizma azalır; koruyucu ihtiyacı düşebilir.',
  ['Fason HPP tesisinde 400 ve 550 MPa, 3 dakika deneyin.','Spirulina mavisinde renk kaybını mutlaka ölçün.','0, 14, 28. günde mikrobiyoloji ve renk bakın.'],
  {cost:3,level:'pilot',gear:'Fason HPP; esnek ambalaj',caution:'Sporları yok etmez; soğuk zincir veya düşük pH gerekebilir. Yüksek basınç mavi proteini bozabilir.',measure:'Toplam canlı, maya-küf, renk',q:['high pressure processing pasteurization'],words:'hpp yuksek basinc koruyucusuz mikrop bozulma kuf'}),
 E('mikrofiltre','proses','micro',['phycocyanin','anthocyanin','betalain'],'Steril mikrofiltrasyon',
  'Sıvı renk 0,2–0,45 µm filtreden geçirilip aseptik doldurulur.',
  'Isıl işlem olmadan mikrobiyal güvenlik.',
  ['Önce kaba filtreyle berraklaştırın.','0,45 µm’den geçirip renk kaybını ölçün.','Aseptik dolum yapıp 25 ve 37 °C’de bekletin.'],
  {cost:2,level:'yaygin',gear:'Kartuş filtre, aseptik dolum köşesi',caution:'Aseptik dolum doğrulanmadan koruyucu veya soğuk zincirden vazgeçmeyin.',measure:'Filtre sonrası absorbans, mikrobiyoloji',q:['microfiltration','juice'],words:'steril filtre mikrofiltrasyon koruyucusuz'}),
 // Deney planı ve kalite
 E('raf-omru','kalite','analysis',ALL,'Hızlandırılmış raf ömrü deneyi',
  'Numuneler birkaç sıcaklıkta bekletilip renk veya aroma kaybının hızı hesaplanır.',
  'Aylarca beklemeden raf ömrü tahmini ve formül karşılaştırması.',
  ['4, 20, 30 ve 40 °C’de numune bekletin.','0, 7, 14, 28. günde renk gücü, L*a*b*, pH ve koku bakın.','Kayıp hızını sıcaklığa karşı çizin; gerçek zamanlı numuneyle doğrulayın.'],
  {cost:1,level:'yaygin',gear:'Etüv veya sıcaklık kontrollü dolap, renk ölçer',caution:'Yüksek sıcaklıkta farklı bozunma yolu açılabilir; sonuç tahmindir.',measure:'Renk tutunumu %, ΔE, pH',q:['accelerated shelf life','kinetics'],words:'raf omru hizlandirilmis deney'}),
 E('deney-tasarimi','kalite','analysis',ALL,'Deney tasarımı: aynı anda birkaç etkeni değiştirin',
  'İki veya üç etkeni (ör. pH, sıcaklık, oran) birlikte, sistemli bir tabloyla deneyin.',
  'Daha az denemeyle en iyi koşul ve etkenlerin birbirini etkilemesi görülür.',
  ['Üç etken için alt ve üst değer seçin: 8 deneme.','Orta noktayı üç kez tekrarlayın.','Sonucu tabloya yazıp en çok etkileyen etkeni bulun; yanında doğrulama denemesi yapın.'],
  {cost:1,level:'yaygin',gear:'Hesap tablosu',caution:'Aynı anda ölçüm hatası büyükse sonuç yanıltır; tekrar ölçün.',measure:'Seçtiğiniz kalite ölçütü',q:['response surface methodology','optimization'],words:'deney tasarimi optimizasyon doe'}),
 E('hat-olcumu','cihaz','analysis',[...COLOUR,'caramel'],'Hat üzerinde Brix ve renk ölçümü',
  'Boruya takılan refraktometre ve optik sensör ürünü akarken ölçer.',
  'Parti standardizasyonu hızlanır, yeniden işleme azalır.',
  ['Önce elle ölçümle 20 lotta ilişki kurun.','Bir sensörü geçici bağlayıp laboratuvar sonucu ile karşılaştırın.','Kabul sınırını ve kalibrasyon sıklığını yazın.'],
  {cost:2,level:'yaygin',gear:'Hat tipi refraktometre, absorbans sensörü',caution:'Köpük ve kirlenme yanlış ölçüm verir.',measure:'Brix, absorbans, laboratuvarla fark',q:['near infrared spectroscopy','food quality'],words:'hat uzerinde olcum sensor otomasyon standardizasyon'}),
 E('hplc','kalite','analysis',[...COLOUR,'caramel'],'HPLC ile kimlik ve tağşiş kontrolü',
  'Pigmentler kromatografide ayrılır; profil referansla karşılaştırılır.',
  'Sentetik boya katılmış ham maddeyi yakalar, müşteriye belge verir.',
  ['Önce akredite laboratuvardan referans profil alın.','Her yeni tedarikçide bir lot gönderin.','Profil farkını kabul ölçütüne bağlayın.'],
  {cost:2,level:'yaygin',gear:'Akredite dış laboratuvar veya HPLC-DAD',caution:'Yöntem ve referans madde olmadan sayı yorumlanamaz.',measure:'Tepe profili, sentetik boya tarama',q:['natural colorants','authentication'],words:'tagsis sahte hplc kimlik analiz sentetik boya'}),
 // Yeni ürün
 E('renklendirici-gida','urun','product',['anthocyanin','betalain','carotenoid','chlorophyll','curcumin','phycocyanin'],'E numarasız “renklendirici gıda” ürün hattı',
  'Yenilebilir ham maddeden, pigmenti seçerek ayırmadan (pres, su ile ekstraksiyon, deriştirme) üretilen konsantre.',
  'Temiz etiket isteyen müşteriye ayrı fiyatlı ürün.',
  ['Yalnız fiziksel işlem ve suyla bir konsantre üretin.','Ham maddedeki ve üründeki pigment, şeker ve besin oranlarını ölçün.','AB rehber notuna göre sınıflandırmayı hukuk/mevzuat uzmanına değerlendirtin.'],
  {cost:1,level:'yaygin',gear:'Pres, kolon, evaporatör',caution:'Seçici ekstraksiyon veya saflaştırma ürünü katkı maddesi yapar. Rehber yasal bağlayıcı değildir; her ürün ayrı değerlendirilir.',measure:'Zenginleşme oranı, renk gücü',q:['colouring foodstuffs','concentrate'],words:'temiz etiket e kodsuz renklendirici gida yeni urun'}),
 E('yan-urun','urun','product',['anthocyanin','betalain','carotenoid','chlorophyll','aroma'],'Gıda yan ürününden pigment ve aroma',
  'Üzüm cibresi, pancar ve havuç posası, domates kabuğu, narenciye kabuğu gibi artıklar yeniden işlenir.',
  'Ucuz ham madde ve sürdürülebilirlik hikâyesi olan yeni ürün.',
  ['Tedarikçiden taze posa alın, aynı gün işleyin veya dondurun.','1 kg ile pigment verimini ölçün.','Pestisit, ağır metal ve mikotoksin analizi yaptırın.'],
  {cost:2,level:'pilot',gear:'Soğuk depo, kolon, evaporatör',caution:'Artıklarda küf, mikotoksin ve kalıntı birikebilir; gıdaya uygun tedarik zinciri şart.',measure:'Verim, kirleticiler, mikrobiyoloji',q:['food by-products valorization','pigment'],words:'posa cibre kabuk artik yan urun surdurulebilir yeni urun'}),
 E('karmin-yerine','urun','product',['carmine','anthocyanin'],'Karmin yerine bitkisel kırmızı serisi',
  'Asitli üründe siyah havuç/turp/mor patates, yağlı ve ısıl üründe likopen veya paprika ile çilek kırmızısı.',
  'Vegan, helal ve koşer hassasiyeti olan müşteriye satış.',
  ['Karmin referansını L*a*b* ile ölçün.','İki bitkisel seçenekle aynı tona yaklaşın.','Isı ve ışıkta karmin ile yan yana bekletin.'],
  {cost:1,level:'yaygin',gear:'Renk ölçer',caution:'Tek bir bitkisel pigment her üründe karminin dayanımını vermez; ürün bazında ayrı formül gerekir.',measure:'ΔE, ısı/ışık tutunumu',q:['carmine alternative','natural red'],words:'karmin yerine vegan helal kosher kirmizi alternatif'}),
 E('parlatici-bitkisel','urun','product',['glaze'],'Şellak ve hayvansal mum yerine bitkisel parlatıcı',
  'Karnauba, kandelilla veya pirinç kepeği mumu ile zein ya da modifiye nişasta film tabakası.',
  'Vegan etiketli draje ve meyve kaplaması.',
  ['Aynı kuru madde ile şellak referansı ve iki bitkisel karışım hazırlayın.','Küçük drajede aynı kat sayısını uygulayın.','Parlaklık, yapışma ve nemli ortamda dayanımı karşılaştırın.'],
  {cost:1,level:'pilot',gear:'Draje kazanı, parlaklık ölçer',caution:'Zein etanol ister; yanıcı buhar için havalandırma. Mumların izinli kullanım yerini katkı listesinden kontrol edin.',measure:'Parlaklık, yapışkanlık, nem geçişi',q:['shellac','coating'],words:'parlatici sellak yerine vegan mum zein kaplama yeni'}),
 E('draje-sprey','cihaz','formulation',['glaze'],'Draje kazanında otomatik püskürtme',
  'Parlatıcı elle dökülmek yerine nozuldan ince püskürtülür; hava sıcaklığı ve kazan hızı ölçülür.',
  'Daha az parlatıcı, daha eşit parlaklık, daha az yapışma.',
  ['Aynı drajede elle dökme ile püskürtmeyi karşılaştırın.','Kg draje başına parlatıcı miktarını üç düzeyde deneyin.','Parlaklığı, yapışmayı ve 30 °C’de nemli ortamda 14 günlük dayanımı ölçün.'],
  {cost:2,level:'yaygin',gear:'Draje kazanı, peristaltik pompa ve nozul, sıcak hava',caution:'Alkollü parlatıcının buharı yanıcıdır; uygun ekipman ve havalandırma şart.',measure:'Parlaklık, yapışkanlık, kullanılan miktar',q:['pan coating','glazing agent'],words:'draje parlatici puskurtme nozul kaplama'}),
 E('mum-emulsiyon','yontem','formulation',['glaze'],'Mum emülsiyonunu ince ve kararlı yapın',
  'Karnauba veya kandelilla mumu eritilip emülgatörlü sıcak suya verilir ve karıştırılarak hızla soğutulur.',
  'Alkolsüz, suyla uygulanan parlatıcı.',
  ['Suyu ve mumu mumun erime noktasının biraz üstüne getirin (karnauba için yaklaşık 90 °C).','Yüksek devirde karıştırıp hızla 40 °C altına soğutun.','Damla boyutunu, 14 günde ayrışmayı ve drajede parlaklığı ölçün.'],
  {cost:1,level:'yaygin',gear:'Isıtmalı tank, yüksek devirli karıştırıcı veya homojenizatör',caution:'Sıcak mum yanık ve yangın riski taşır; açık alevle ısıtmayın. Emülgatörün parlatıcıda izinli olduğunu kontrol edin.',measure:'Ayrışma, parlaklık, kuruma süresi',q:['carnauba wax','emulsion'],words:'parlatici mum emulsiyon alkolsuz ayrisma'}),
 E('aroma-kapsul','urun','product',['aroma','seasoning'],'Sprey kurutulmuş toz aroma',
  'Aroma yağı modifiye nişasta veya arap zamkı emülsiyonunda dağıtılıp kurutulur.',
  'Sıvı aromaya ek toz ürün: çeşni ve hazır karışım müşterisi.',
  ['Taşıyıcı kuru maddesi %30–40; aroma yağı taşıyıcının yaklaşık %20’si.','İnce emülsiyon yapıp giriş 160–180, çıkış 80–90 °C kurutun.','Yüzey yağı, toplam yağ ve kokuyu ölçün.'],
  {cost:1,level:'yaygin',gear:'Homojenizatör, sprey kurutucu',caution:'Uçucu ve yanıcı buharlar toz patlaması riskini artırır; cihaz güvenliğini doğrulayın.',measure:'Aroma tutunumu, yüzey yağı, aw',q:['spray drying encapsulation','flavour'],words:'toz aroma kapsulleme cesni yeni urun'}),
 E('az-tuz','urun','product',['seasoning'],'Az tuzlu çeşni: ince tuz ve lezzet güçlendirici yapı',
  'İnce veya içi boş tuz dilde hızlı çözünür; maya özütü ve baharatla toplam tuz azaltılır.',
  'Tuz azaltma isteyen üreticiye yeni çeşni serisi.',
  ['Mevcut çeşnide tuzu %15, %25 azaltılmış iki numune yapın.','İnce tuz kullanın, maya özütü ile dengeleyin.','Müşteri ürününde kör tadım yapın.'],
  {cost:1,level:'yaygin',gear:'Öğütücü, elek',caution:'İnce tuz nem çeker ve topaklaşır; topaklanma önleyici ve ambalaj gerekir.',measure:'Tuz %, tadım puanı, topaklanma',q:['salt reduction','seasoning'],words:'tuz azaltma az tuzlu cesni yeni'}),
 E('aroma-geri-kazanim','cihaz','purification',['aroma'],'Dönen konili kolonla aroma geri kazanımı',
  'İnce filmden düşük sıcaklıkta aroma buharla sıyrılıp yoğunlaştırılır.',
  'Buharlaştırmada kaybolan aroma ayrı ürün olur.',
  ['Önce yoğuşma suyunuzdaki aromayı tadıp analiz ettirin.','Değerliyse üreticiden test isteyin.','Geri kazanılan fraksiyonun tekrarlanabilirliğini ölçün.'],
  {cost:3,level:'yaygin',gear:'Dönen konili kolon',caution:'Yatırım yüksektir; hacim küçükse fason düşünün.',measure:'Uçucu profil, koku şiddeti',q:['aroma recovery','juice'],words:'aroma geri kazanim kayip'}),
 E('karamel-kontrol','proses','product',['caramel'],'Karamelde 4-MEI ve renk yoğunluğunu birlikte yönetme',
  'Sıcaklık, süre ve amonyum oranı hem renk gücünü hem 4-MEI’yi belirler. Üçünü planlı denemeyle tarayın.',
  'Aynı renk gücünde daha düşük 4-MEI ve daha tutarlı lot.',
  ['Küçük basınçlı reaktörde iki sıcaklık, iki süre, iki oran: 8 deneme.','Her üründe renk yoğunluğu, pH, 4-MEI (akredite laboratuvar) ölçün.','En düşük 4-MEI’li koşulu ölçek büyütmede doğrulayın.'],
  {cost:1,level:'yaygin',gear:'Basınca dayanıklı reaktör, kapalı dozaj hattı',caution:'Amonyak ve sülfit tehlikelidir; basınçlı reaktör ve gaz yıkama için proses güvenliği uzmanı şart.',measure:'Renk yoğunluğu, 4-MEI, THI, SO₂',q:['caramel colour','4-methylimidazole'],words:'karamel 4-mei renk yogunlugu kontrol'})
];
const BY_ID=new Map(IDEAS.map(x=>[x.id,x]));

const norm=s=>String(s||'').toLocaleLowerCase('tr-TR').replace(/[çğıöşü]/g,c=>({'ç':'c','ğ':'g','ı':'i','ö':'o','ş':'s','ü':'u'}[c])).replace(/[âîû]/g,c=>({'â':'a','î':'i','û':'u'}[c]));
const family=id=>{const f=FAMILIES.find(x=>x[0]===id);return f?{id:f[0],name:f[1],term:f[2]}:null};
function familiesIn(text){const t=norm(text);const hit=FAMILIES.filter(f=>f[3].test(t)).map(f=>f[0]);
 // “toz renklendirici” tek başına aile seçtirmez; “renk” yazıp pigment yazılmazsa bütün renk aileleri
 // Renk adı yazıldıysa o rengi veren pigment aileleri
 if(!hit.length&&/renk|boya|pigment/.test(t)){const shade=SHADES.filter(([re])=>re.test(t)).flatMap(x=>x[1]);return shade.length?[...new Set(shade)]:[...COLOUR];}
 return hit;}
// Kullanıcının cümlesindeki Türkçe sözcükleri sabit İngilizce arama sözcüklerine çevirir; listede olmayan hiçbir şey dışarı gitmez.
// Önce konu (ham madde, pigment), sonra işlem ve özellik: ilk sözcük aramanın konusudur.
const SUBJECTS=[
 [/siyah havuc/,'black carrot'],[/kirmizi lahana|mor lahana/,'red cabbage'],[/turp/,'red radish'],[/mor (tatli )?patates/,'purple sweet potato'],[/uzum (kabugu|cibresi|posasi)|cibre/,'grape pomace'],[/murver/,'elderberry'],[/hibisk/,'hibiscus'],[/pancar/,'red beetroot'],[/spirulina/,'spirulina'],[/gardenya/,'gardenia blue'],[/kelebek sarmasigi/,'butterfly pea'],[/paprika|kirmizi biber/,'paprika'],[/domates|likopen/,'lycopene'],[/lutein|kadife cicegi/,'lutein'],[/havuc karoteni|beta ?karoten/,'beta-carotene'],[/zerdecal/,'turmeric'],[/aspir/,'safflower yellow'],[/ispanak/,'spinach chlorophyll'],[/annatto/,'annatto'],[/antep ?fistig|antep ?fistik/,'pistachio'],[/vanil/,'vanilla'],[/\bnane/,'mint essential oil'],[/limon|portakal|narenciye/,'citrus oil'],[/sarimsak/,'garlic'],[/sogan/,'onion'],[/peynir/,'cheese powder'],[/sellak/,'shellac'],[/karnauba/,'carnauba wax'],[/zein/,'zein'],
 [/antosiyan/,'anthocyanin'],[/betanin|betalain/,'betanin'],[/klorofil/,'chlorophyll'],[/kurkum/,'curcumin'],[/karmin|kosinil/,'carminic acid'],[/karoten/,'carotenoid'],[/karamel/,'caramel colour'],[/cesni|baharat/,'seasoning'],[/aroma|esans/,'flavour'],[/parlat/,'edible coating']
];
const TOPIC_WORDS=[
 [/ekstraksiyon|ekstrakt|ozutle|kolon/,'extraction'],[/saflastir|recine/,'purification'],[/filtr|\bsuz|berrak/,'filtration'],[/deristir|konsantre|buharlastir|evaporat/,'concentration'],[/sprey|spray/,'spray drying'],[/dondurarak|liyofil/,'freeze drying'],[/kurut/,'drying'],[/maltodekstrin/,'maltodextrin'],[/kapsul/,'encapsulation'],[/emulsiyon|emulgator/,'emulsion'],[/\bisi(ya|l|da)?\b|sicaklik|pastor/,'thermal stability'],[/isik|solma|soluyor/,'light stability'],[/\bph\b|asit/,'pH stability'],[/raf omru|depolama/,'storage stability'],[/oksid|acilas/,'oxidation'],[/antioksidan/,'antioxidant'],[/mikrob|\bkuf|\bmaya\b|bozulma|koruyucu/,'antimicrobial preservation'],[/bulanik|tortu|cokme/,'sedimentation'],[/topaklan|nem cek|yapisma/,'stickiness'],[/verim/,'yield'],[/viskozite|kivam/,'viscosity'],[/icecek|gazoz|mesrubat/,'beverage'],[/yogurt|sut urun|dondurma/,'dairy'],[/sekerleme|jelibon/,'confectionery'],[/cikolata|krema|dolgu/,'chocolate filling'],[/et urun|sucuk|sosis/,'meat product'],[/firin|biskuvi|\bkek/,'bakery'],[/\bsos\b|mayonez|ketcap/,'sauce']
];
// İngilizce teknik sözcük yazılmışsa o da tanınır.
function matches(list,t){const out=[];for(const [re,en] of list){if((re.test(t)||t.includes(en))&&!out.includes(en))out.push(en)}return out;}
function subjects(text){return matches(SUBJECTS,norm(text));}
function searchTerms(text){const t=norm(text);return [...new Set([...matches(SUBJECTS,t),...matches(TOPIC_WORDS,t)])];}
// Yalnız bu listelerdeki sözcükler arama veya yapay zekâ verisi olarak kabul edilir.
const isTerm=x=>[...SUBJECTS,...TOPIC_WORDS].some(r=>r[1]===x)||FAMILIES.some(f=>f[2]===x)||IDEAS.some(i=>i.q.includes(x));
// Bir fikir için arama sözcükleri: önce pigment/ürün ailesi, sonra yöntemin kendisi.
function termsFor(id,familyId,text){const x=BY_ID.get(id);if(!x)return [];const f=family(familyId&&x.f.includes(familyId)?familyId:x.f.length===1?x.f[0]:null);
 // Cümlede bu fikre uyan bir ham madde yazıyorsa konu odur (ör. siyah havuç), yoksa pigment ailesi.
 const own=text&&familiesIn(text).some(k=>x.f.includes(k))?subjects(text)[0]:null;
 return [...new Set([own||(f?f.term:null),...x.q].filter(Boolean))].slice(0,3);}

// İsteğe uyan fikirler: aile, alan ve cümledeki sözcüklere göre sıralanır.
function ideas({text='',families=null,area=null,limit=0}={}){
 const t=norm(text),fam=families&&families.length?families:familiesIn(text);
 // Ham madde adı sıralamayı değiştirmesin: her fikir o ham maddeyle denenir.
 const bare=SUBJECTS.reduce((s,[re])=>s.replace(re,' '),t);
 const words=[...new Set(bare.split(/[^a-z0-9]+/).filter(w=>w.length>2&&!/^(icin|veya|ile|bir|yeni|nasil|daha|olsun|urun|uretim|proses|gelistir|gelistirme|fikir|oner|istiyorum|nelerdir|neler|var|hangi|yontem|cihaz|teknik|teknoloji|makine|ekipman|makale|bilimsel|patent)$/.test(w)))];
 const wantArea=area||(/cihaz|makine|ekipman|makina/.test(t)?'cihaz':/yeni urun|urun fikri|ne uretebil|yeni ne/.test(t)?'urun':/yontem|metot|metod|teknik|teknoloji/.test(t)?'yontem':/proses|verim|iyilestir/.test(t)?'proses':/formul/.test(t)?'formul':null);
 const rows=IDEAS.filter(x=>(!fam.length||x.f.some(f=>fam.includes(f)))&&(!area||x.area===area)).map(x=>{
  const hay=norm(x.title+' '+x.words+' '+x.what+' '+x.gain),key=norm(x.words+' '+x.title);
  let n=0;for(const w of words){const stem=w.length>5?w.slice(0,5):w;if(key.includes(stem))n+=3;else if(hay.includes(stem))n+=1;}
  if(wantArea&&x.area===wantArea)n+=4;
  // Yağ içinde öğütme içecek için öncelik değildir.
  if(x.id==='ogutme'&&/gazoz|icecek|mesrubat|surup/.test(t))n-=5;
  if(fam.length&&fam.length<4)n+=x.f.length<=3?2:x.f.length<=7?1:0;
  if(x.level==='yaygin')n+=.5;if(x.level==='arastirma')n-=1.5;if(x.cost===1)n+=.5;
  return {x,n};
 }).sort((a,z)=>z.n-a.n||a.x.cost-z.x.cost);
 const out=rows.map(r=>r.x);return limit?out.slice(0,limit):out;
}
// Ekranda gösterilecek küme: her alandan dengeli, en uygunlar önde.
function plan(text,opts={}){
 const list=ideas({text,families:opts.families,area:opts.area});
 const fam=opts.families&&opts.families.length?opts.families:familiesIn(text);
 const per=opts.area?list.length:opts.per||2,picked=[],count={};
 for(const x of list){count[x.area]=(count[x.area]||0);if(count[x.area]<per){picked.push(x);count[x.area]++;}}
 return {families:fam,familyNames:fam.map(f=>family(f).name),top:list.slice(0,3),groups:AREAS.map(([id,name])=>({id,name,items:picked.filter(x=>x.area===id)})).filter(g=>g.items.length),total:list.length,terms:searchTerms(text)};
}
// Makale, kitap ve patent sayfalarına elle arama bağlantıları; sözcükler yalnız sabit listeden gelir.
function links(terms){
 const q=terms.filter(Boolean).join(' ');if(!q)return [];
 const e=encodeURIComponent(q);
 return [['Google Akademik','https://scholar.google.com/scholar?q='+e],['Europe PMC','https://europepmc.org/search?query='+e],['Açık erişimli kitaplar (DOAB)','https://directory.doabooks.org/discover?query='+e],['Patent ara (Espacenet)','https://worldwide.espacenet.com/patent/search?q='+e],['EFSA görüşleri','https://www.efsa.europa.eu/en/search?s='+e]];
}
return {FAMILIES:FAMILIES.map(f=>({id:f[0],name:f[1],term:f[2]})),AREAS,STAGES,LEVELS,COSTS,IDEAS,get:id=>BY_ID.get(id)||null,family,familiesIn,subjects,searchTerms,isTerm,termsFor,ideas,plan,links,norm};
});
