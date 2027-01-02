'use strict';
// Understands one plain sentence: is it a recipe, a finished product, a production problem, a lab result,
// a question about an ingredient a wish such as "cheaper" or a factory job? Everything runs on the device.
// Recipes and limits are generic trial starting points; they are not validated or legal values.
(function(root){
 const node=typeof module!=='undefined'&&module.exports;
 const C=node?require('./ingredient-catalog.js'):root.CLCatalog,M=node?require('./mentor.js'):root.CLMentor,L=node?require('./column-line.js'):root.CLColumn,F=node?require('./factory.js'):root.CLFactory,A=node?require('./aroma.js'):root.CLAroma;
 const fold=C.fold,f=(v,d=2)=>Number(v).toLocaleString('tr-TR',{maximumFractionDigits:d});

 /* ---------- production problems: cause, how to tell it apart, what to do today, how to prevent it ---------- */
 const T=(id,name,re,stop,causes)=>({id,name,re,stop,causes:causes.map(x=>{const [cause,check,fix,keep]=x;return {cause,check,fix,keep}})});
 const TROUBLES=[
  T('spoil','Küf, gaz veya şişme',/\bkuf|sismis|sisti|sisme|gaz yap|gaz cik|fermante|maya urem|mayalan|eksidi|bozuldu|bozulma|kotu koku/,true,[
   ['Mikroorganizma çoğaldı','Kapakta bombe, köpük, ekşi koku veya yüzeyde leke var. pH ve toplam maya-küf sayımı yaptırın.','Partiyi ayırın, tatmayın, satmayın. Açılmamış şahit numuneyi laboratuvara gönderin.','Su aktivitesini, pH’ı, ısıl işlemi ve temiz dolumu birlikte doğrulayın.'],
   ['Isıl işlem yetersiz kaldı','Ürün merkezi sıcaklık kaydına bakın. Kayıt yoksa işlem doğrulanmamış demektir.','Aynı partiyi yeniden ısıtıp satışa vermeyin. Kalite kararı bekleyin.','Merkez sıcaklığı ve süreyi her partide kaydedin.'],
   ['Dolumdan sonra bulaştı','Yalnız bazı kaplarda görülür, kapak veya ağız kirlidir.','Dolum hattını ve kapakları ayırıp yüzey örneği alın.','Kap ve kapak dezenfeksiyonu, sıcak dolumda ters çevirme.']]),
  T('separate','Faz ayrışması',/ayris|ayril|faz ayr|yag sal|yag cik|yag kus|ust(un)?e cik|ustte yag|kremalas|su sal|serum|sineresis|sinerez|kesildi|kesiliyor|emulsiyon.*(bozul|tutmuyor|kirildi)/,false,[
   ['Damlacıklar iri kaldı','Mikroskopta 2 µm’den büyük damlalar çoksa neden budur. Ayrılma ilk 24 saatte başlar.','Ürünü 50–60 °C’de yeniden karıştırın, 200/50 bar iki kademe homojenize edin. Basınç cihazınız yoksa rotor-statorda 5 dakika daha çalışın.','Her partide damlacık boyunu ve homojenizatör basıncını kaydedin.'],
   ['Emülgatör az veya yanlış','O/W için HLB’si yüksek emülgatör (nişasta OSA, gam arabik, polisorbat), W/O için PGPR gerekir. Damla boyu küçük ama yine ayrılıyorsa bundan şüphelenin.','1 kg denemede emülgatörü dörtte bir oranında artırın, başka hiçbir şeyi değiştirmeyin.','Emülgatör / yağ oranını reçeteye yazın, yağı artırınca emülgatörü de artırın.'],
   ['Sıvının kıvamı düşük','Damlalar küçük, emülgatör yeterli ama krema tabakası yavaş yavaş yükseliyor.','Ksantan %0,05–0,15 deneyin. Ksantanı önce şekerle kuru karıştırın.','Depo sıcaklığında viskoziteyi izleyin.'],
   ['pH veya tuz proteini ve gamı bozdu','Asit veya tuz eklendiği anda kesilme görülür. Protein çökeltisi pütürlü durur.','Asidi en sonda, seyreltik ve yavaş verin. Protein yerine nişasta OSA veya gam arabik deneyin.','Ekleme sırasını ve pH’ı proses kartına yazın.']]),
  T('sediment','Çökelme veya tortu',/cokel|cokuyor|coktu|tortu|dibe|dipte/,false,[
   ['Madde çözünmeden kaldı','Tortuyu sıcak suda karıştırın. Çözülüyorsa neden çözünme süresi veya sıcaklığıdır.','Tozu önce şekerle ön karıştırın, 45–50 °C suda 20–30 dakika çözün, 100 µm süzün.','Çözünme kontrolünü dolumdan önce yapın.'],
   ['Pigment ürünün pH’ında çözünmüyor','Norbiksin ve bakır klorofilin pH 5 altında, karmin pH 4 altında çöker.','pH’ı ölçün. Asitte kararlı pigmente veya asit dayanımlı forma geçin.','Ham madde kartına pH sınırını yazın.'],
   ['Protein ve polifenol birleşti','Bulanıklık soğukta artar, ısıtınca azalır.','Aynı ürünü proteinsiz suda deneyin. Suda berraksa neden protein etkileşimidir.','Renk ve proteini ayrı fazlarda ekleyin, taşıyıcıyı değiştirin.']]),
  T('fade','Renk solması',/solma|soldu|soluyor|renk.{0,12}(ac[iı]l|kayb|kayip|ucuyor|ucuk|gitti|gidiyor)|rengi.{0,14}(gidiyor|gitti|acildi|kayboluyor)/,false,[
   ['Işık','Aynı ürünün bir şişesini folyoyla sarın. Folyolu şişe rengini koruyorsa neden ışıktır.','Opak ambalaja geçin. Kurkumin ve klorofil gibi ışığa duyarlı rengi değiştirin.','Raf testini gerçek vitrin ışığında yapın.'],
   ['Oksijen ve metal iyonu','Yarı dolu şişe dolu şişeden hızlı soluyorsa neden oksijendir.','Tepe boşluğunu azaltın, azot verin. Yağ bazlıda tokoferol, suda metal bağlayıcı (sitrat) deneyin.','Su sertliğini, demir ve bakırı izleyin.'],
   ['Askorbik asit antosiyanini yıkıyor','Ürün C vitaminliyse ve renk siyah havuç, turp veya üzümse en olası neden budur.','C vitaminini çıkararak bir şahit yapın. Karotenoid renge geçin veya dozu birlikte yeniden ayarlayın.','C vitaminli üründe antosiyanini ayrı raf testiyle onaylayın.'],
   ['Fazla ısı veya uzun bekleme','Isıl işlemden hemen önce ve sonra numune alın, farkı karşılaştırın.','Rengi soğutma adımından sonra, 40 °C altında ekleyin.','Sıcak bekleme süresine üst sınır koyun.']]),
  T('brown','Kahverengileşme veya ton kayması',/kahverengi|karar(d|m|iy)|esmer|sarar(d|m|iy)|ton.{0,10}(kay|deg)|renk.{0,10}(kay|deg|don)|maviye don|griye don|yesile don/,false,[
   ['pH değişti','Antosiyanin pH yükseldikçe kırmızıdan mora ve maviye, betanin 7 üstünde sarıya kayar.','pH’ı ölçün, sitrik asit veya sitrat ile hedefe getirin.','Tampon (sitrat) kullanın ve dolumdan sonra pH kontrolü yapın.'],
   ['Isı betanini veya fikosiyanini bozdu','Pancar rengi 70 °C üstünde kahverengiye, spirulina 50 °C üstünde griye döner.','Rengi soğuk aşamada ekleyin veya ısıya dayanıklı pigmente geçin.','En yüksek ürün sıcaklığını reçeteye yazın.'],
   ['Şeker ve amino asit tepkimesi (Maillard)','Renksiz şahit de kararıyorsa neden pigment değildir.','Isıtma süresini kısaltın, indirgen şekeri azaltın.','Renksiz şahidi her raf testine ekleyin.']]),
  T('lump','Topaklanma',/topak|keklen|tas gibi|taslas|akmiyor|akiskan(ligi)? (kotu|dusuk|yok)/,false,[
   ['Toz nem çekti','Nem %5’i, su aktivitesi 0,35’i geçmişse neden nemdir.','Kuru odada eleyin, silika %0,5–1 ekleyin. Islak topakları geri karıştırmayın.','Oda nemi %45 altında, nem geçirmeyen torba, açık bekleme süresi sınırı.'],
   ['Şekerli veya meyveli dolgu yapışıyor','Topak sıcakta artıyorsa camsı geçiş sıcaklığı düşüktür.','Meyve tozu veya düşük DE’li olmayan taşıyıcının bir kısmını maltodekstrin DE10 ile değiştirin.','Depoyu 25 °C altında tutun.'],
   ['Sıcak paketlendi','Topaklar torbanın ortasındaysa toz sıcakken paketlenmiştir.','Tozu 30 °C altına soğutup yeniden eleyin.','Paketleme sıcaklığını kontrol noktasına ekleyin.']]),
  T('tacky','Şekerleme veya drajede yapışma',/(jelibon|jel seker|sekerleme|draje|sakiz|lokum|gummy|bonbon|sert seker)\w*.{0,40}(yapis|terli|nemleni)|(yapis|terli)\w*.{0,30}(jelibon|sekerleme|draje|sakiz|lokum|gummy|bonbon)/,false,[
   ['Yüzey yeterince kurumadı','Parmakla dokunup 25 °C’de bir gece bekletin. Yalnız yeni partide yapışıyorsa kurutma yetmemiştir.','Kurutma odasında süreyi uzatın, havayı %45 bağıl nemin altında tutun. Parlatmadan önce yüzey kuru olsun.','Her partide su aktivitesini ve kurutma süresini yazın.'],
   ['Parlatıcı az veya eşit dağılmadı','Yapışan taneler yer yer mat görünür.','Ürün ağırlığının %0,05–0,15’i kadar karnaubalı parlatıcıyı iki üç seferde verin, her seferinde kazanda dağılmasını bekleyin.','Dozu kg ürün başına yazın.'],
   ['Depo nemli veya sıcak','Yapışma paketi açınca değil, beklemeden sonra başlıyor.','25 °C altında, nem geçirmeyen ambalajda saklayın. Ambalaja ürün tamamen soğuduktan sonra koyun.','Depo sıcaklığını ve nemini kaydedin.'],
   ['Renklendirici ürüne fazla su veya şurup getirdi','Renk dozu artırıldıktan sonra başladıysa nedeni budur.','Renk gücü daha yüksek bir form seçip dozu düşürün.','Sıvı renkte kuru maddeyi (°Bx) her lotta ölçün.']]),
  T('sticky','Kurutucuda yapışma veya düşük verim',/yapis|duvar|cidar|siklon|kurutucu.{0,20}(verim|toz)|toz.{0,12}(gelmiyor|alamiyor|az)|verim.{0,10}dus/,false,[
   ['Çıkış sıcaklığı veya nem uygun değil','Toz nemli ve sıcakken yumuşuyorsa çıkış sıcaklığı düşük, besleme fazladır.','Besleme hızını %20 düşürün, çıkışı 80–90 °C aralığında sabitleyin.','Çıkış sıcaklığını besleme hızıyla kontrol edin.'],
   ['Taşıyıcı az','Meyve, bal veya pancar özlerinde kuru maddenin en az yarısı taşıyıcı olmalı.','Maltodekstrin DE10’u kuru maddede %50–60’a çıkararak deneyin.','Taşıyıcı / ekstrakt kuru oranını reçeteye yazın.'],
   ['Besleme kuru maddesi düşük','%20 altındaki beslemede kurutucu suyla uğraşır, toz ince kalır ve siklondan kaçar.','Beslemeyi %30–40 kuru maddeye getirin, viskozite pompalanabilir kalsın.','Her beslemenin °Bx değerini kaydedin.']]),
  T('foam','Köpük',/kopuk|kopur/,false,[
   ['Karıştırıcı hava çekiyor','Girdap karıştırıcıya kadar iniyorsa hava oradan girer.','Devri düşürün, karıştırıcıyı daha derine alın, sıvı seviyesini yükseltin.','Dolumu tank dibinden yapın.'],
   ['Protein veya saponin köpürtüyor','Spirulina, baklagil, meyan ve kilaya köpüğü kalıcıdır.','Vakumla hava alın. Kategoride izinliyse köpük kesiciyi küçük denemede sınayın.','Protein içeren rengi karıştırma bittikten sonra ekleyin.']]),
  T('ring','Şişe boynunda halka',/halka|boyun(da)?\b.*(yag|renk|iz)|ring/,false,[
   ['Yağ damlacığı yükseliyor','Halka yağlı ve renkliyse aroma veya karotenoid emülsiyonundandır.','Damlacık boyunu 0,3 µm altına indirin. Ağırlaştırıcı (ester gum veya SAIB) iznini kategoriye göre kontrol edin.','Emülsiyonu şurupta seyreltip 24 saat şahit bekletin.'],
   ['Gam ve protein birikti','Halka beyaz ve jelimsiyse gam tam açılmamıştır.','Gamı 24 saat hidrate edip süzün.','Hidrasyon süresini proses kartına yazın.']]),
  T('crystal','Kristalleşme veya kumlanma',/kristal|kumlan|kumlu|seker.{0,8}(cok|don)|taneli/,false,[
   ['Şeker doygunluğu aşıldı','Kristal sıcakta eriyip soğukta geri geliyorsa şekerdir.','Sakkarozun %20–30’unu glikoz şurubuyla değiştirin.','°Bx değerini depo sıcaklığına göre seçin.'],
   ['Mum veya yağ yavaş soğudu','Parlatıcıda ve çikolatada yüzey beyazlar.','Karıştırarak hızlı soğutun. Çikolatayı yeniden temperleyin.','Soğutma eğrisini kaydedin.'],
   ['Toz iri','Islak elek veya ezme ölçeriyle 30 µm üstünü ölçün.','Yeniden öğütün.','Elek kontrolünü giriş kabulüne ekleyin.']]),
  T('ph','pH kayması',/ph.{0,20}(kay|dus|yuksel|oyn|deg|tut|cik|art)|asitlik.{0,10}(dus|yuksel|art)/,false,[
   ['Tampon az','Az miktar asit pH’ı hızla değiştiriyorsa tampon yoktur.','Sodyum sitrat %0,1–0,3 ekleyip pH’ı yeniden ayarlayın.','Sitrik asit ve sitratı birlikte kullanın.'],
   ['Mikrobiyal çoğalma','pH her gün düşüyorsa ve koku değişiyorsa neden mikroptur.','Partiyi ayırın, tatmayın, sayım yaptırın.','Isıl işlemi ve hijyeni doğrulayın.'],
   ['Ölçüm hatası','pH 4 ve 7 tamponunda cihazı kontrol edin, numuneyi 20–25 °C’ye getirin.','Kalibre edip yeniden ölçün.','Günlük kalibrasyon kaydı tutun.']]),
  T('grit','Pütürlü veya kumlu his',/puturlu|puruzlu|purtuk|agizda.{0,10}(kum|toz|tane)/,false,[
   ['Toz renk öğütülmemiş','Dil 25–30 µm üstündeki taneyi hisseder.','Tozu yağ içinde 20 µm altına öğütün veya çözünen renge geçin.','Ezme ölçeriyle her partiyi kontrol edin.'],
   ['Protein çöktü','Asitli süt ürününde ısıtınca pütür oluyorsa kazein çökmüştür.','Pektini asitten önce ekleyin, asidi soğukken verin.','Pektin / protein oranını sabitleyin.']]),
  T('bleed','Renk akması veya göçü',/renk.{0,14}(akiy|akti|akma|goc|bulas|geciyor|gecti)|gocu|goc ediyor|boya.{0,6}(akiy|bulas)/,false,[
   ['Suda çözünen renk nemle taşınıyor','Katman arasında su aktivitesi farkı varsa renk nemle birlikte gider.','Yağda dağılan süspansiyon veya lake yapısında renk kullanın.','İki katmanın su aktivitesini eşitleyin.'],
   ['Yağlı renk yağa geçiyor','Krema ve dolguda paprika yağı komşu katmana yayılır.','Bir bariyer katı veya su fazlı renk deneyin.','Depoda 30 °C göç testi yapın.']]),
  T('taste','Yabancı tat, acılaşma veya ransit koku',/ransit|acilas|aci(laşma|lasma| tat)|yabanci (tat|koku)|balik koku|metalik|bayat|oksida|oksit|kotu tat|tat.{0,8}(bozuk|kotu)/,false,[
   ['Yağ okside oldu','Peroksit değerini ölçtürün. Koku boyaya veya karton kutuya benzer.','Taze yağla şahit yapın. Yüksek oleik yağ ve tokoferol deneyin.','Azot altında, ışıksız ve serin depolayın.'],
   ['Renk kaynağının kendi tadı','Turp, ıspanak, zerdeçal ve biber yüksek dozda tat verir. Renksiz şahitle karşılaştırın.','Renk gücü yüksek veya kokusu alınmış lot isteyin, dozu düşürün.','Her yeni lotta üründe kör tadım yapın.'],
   ['Potasyum klorür veya tatlandırıcı','Acı ve metalik tat az tuzlu üründe görülür.','Potasyum klorürü tuzun dörtte birinin altına indirin, maya özütü ile dengeleyin.','Tuz azaltmayı basamaklı yapın.']]),
  T('weak','Renk gücü düşük',/renk.{0,14}(zayif|az|gucsuz|yetersiz|tutmuyor|cikmiyor|dusuk)|renk guc.{0,16}(artir|yuksel|az|dus)|daha koyu|soluk kal/,false,[
   ['Renk çözeltisinin gücü lotta düşük','E1% veya absorbansı ölçüp tedarikçi belgesiyle karşılaştırın.','Dozu ölçülen güce göre oranlayın: yeni doz = eski doz × eski güç ÷ yeni güç.','Her lotu aynı seyreltmede ölçün.'],
   ['Ürün beyaz ve opak','Süt, yağ damlası ve hava rengi açar. Suda güçlü, üründe solgun görünür.','Dozu üründe %0,2 – 0,5 – 1 merdiveniyle deneyin.','Renk kararını daima son üründe verin.'],
   ['Pigment yanlış fazda','Yağlı üründe suda çözünen renk benek yapar, zemini boyamaz.','Yağ bazlı veya W/O forma geçin.','Ürünün sürekli fazını talebe yazın.']]),
  T('yield','Ekstraksiyon verimi düşük',/(ekstraksiyon|kolon|ozut|ekstrakt|ekstre).{0,40}(verim|dusuk|az|zayif|rengi acik|kacir)|verim.{0,30}(ekstraksiyon|kolon|ozut)/,false,[
   ['Bitki iri veya kuru halde ıslanmamış','Posayı ezip yeniden çözücüye koyun. Renk geliyorsa parça iridir.','1–3 mm’ye öğütün, çözücüyle 30–60 dakika ön ıslatın.','Elek aralığını ham madde kabulüne ekleyin.'],
   ['Çözücü hızlı geçti','İlk kademeden sonra renk hızla düşüyorsa kanal açılmıştır.','Debiyi yarıya indirin, yatağı eşit doldurun, üstten dağıtın.','Kademe başına temas süresini kaydedin.'],
   ['pH veya sıcaklık yanlış','Antosiyanin pH 2,5–3,5, spirulina pH 6–7 ve 35 °C altını ister.','Çözücünün pH’ını ve sıcaklığını ölçüp düzeltin.','Çözücü hazırlama kaydı tutun.']]),
  T('clog','Filtre veya kolon tıkanması',/tikan|suzulmuyor|filtre.{0,14}(dol|yavas|gecmiyor)|akmiyor.*kolon|kolon.*akmiyor/,false,[
   ['Çok ince tane','Basınç farkı hızla yükseliyorsa ince toz yatağı kapatır.','100 µm altını eleyin, filtre yardımcısı ile ön kat yapın.','Öğütmeden sonra elek analizi yapın.'],
   ['Pektin veya nişasta şişti','Sıvı sümüksü ise nedeni pektin veya nişastadır.','Pektinaz 45–50 °C’de 1–2 saat deneyin, sonra ısıyla durdurun. Spirulinada ısıtmayın.','Enzim adımını reçeteye ekleyin.']]),
  T('curdle','Sütün kesilmesi',/sut.{0,20}kesil|sut.{0,12}cok|yogurt.{0,14}(pihti|kes)/,false,[
   ['Asit kazein noktasına getirdi','pH 4,6’ya yaklaşırken pütür oluşur.','Yüksek metoksilli pektini (%0,3–0,5) asitten önce ekleyin, asidi 20 °C altında yavaş verin.','Asit ekleme sıcaklığını sabitleyin.'],
   ['Renk çözeltisi çok asitli','Renk damladığı yerde kesiliyorsa neden yerel pH’tır.','Rengi on katı suyla seyreltin, sitratla pH 4,5–5’e getirip ekleyin.','Renk pH’ını giriş kabulünde ölçün.']]),
  T('thin','Kıvam az veya sulu',/sulu (kal|oldu)|kivam.{0,12}(az|dus|tutmuyor|yetersiz|inc)|cok akiskan|koyulasmiyor|jel(les)?.{0,10}(mi|ol)?(mu|mi)?yor/,false,[
   ['Gam tam açılmadı','Kıvam ertesi gün artıyorsa hidrasyon eksiktir.','Gamı şekerle ön karıştırıp yüksek devirde serpin, 30 dakika bekleyin.','Hidrasyon süresini kartta tutun.'],
   ['Nişasta pişmedi veya ezildi','Mikroskopta patlamamış tanecik varsa az pişmiştir, parçalanmışsa fazla kesme görmüştür.','90 °C’de 5 dakika tutun, sonra yavaş karıştırın.','Asitli üründe modifiye nişasta kullanın.'],
   ['Kuru madde düşük','°Bx hedefin altındaysa kıvam gelmez.','Suyu azaltın veya kaynatma süresini uzatın.','Dolumdan önce °Bx kontrolü yapın.']]),
  T('dull','Parlatıcıda matlık veya beyazlaşma',/mat(las| kal| oldu|lik)|parla(mi|ma)|parlakl.{0,10}(az|dus|yok)|beyazla|ciceklen/,false,[
   ['Yüzey tozlu veya nemli','Yüzeyi bezle silin. Parlıyorsa neden tozdur.','Ürünü eleyin, kuru havayla tozunu alın, sonra parlatın.','Kazan havasını %45–50 nemin altında tutun.'],
   ['Parlatıcı fazla verildi','Yüzey yağlı ve bulanık görünür.','Ürün ağırlığının %0,05’iyle başlayıp iki üç seferde verin.','Dozu kg ürün başına yazın.'],
   ['Mum yanlış sıcaklıkta kristallendi','Damlada beyaz pul görünür.','Parlatıcıyı 85 °C’ye ısıtıp karıştırarak soğutun.','Uygulama sıcaklığını kaydedin.']])
 ];

 /* ---------- finished products: name:percent:phase:job ---------- */
 const P=(name,re,app,ph,temp,rows,steps,risks,tests,variants,note)=>({name,re,app,ph,temp,rows:rows.split('|').map(x=>{const [n,p,phase,job]=x.split(':');return {name:n,pct:Number(p),phase,job}}),steps:steps.map(([title,how,why])=>({title,how,why})),risks:risks.map(([sign,fix])=>({sign,fix})),tests,variants,note});
 const PRODUCTS={
  ketchup:P('Ketçap',/ketcap(?! cesni| aroma)/,'sauce','3,7–3,9',90,'Su:35.3:su:çözücü|Domates salçası (28–30 °Bx):32:su:gövde, renk, tat|Şeker:20:su:tat ve kıvam|Sirke (%5 asit):8:su:asitlik ve dayanım|Tuz:2.6:su:tat|Modifiye mısır nişastası (E1422):1.6:su:kıvam, su salmayı önler|Öğütülmüş baharat karışımı:0.4:su:aroma|Ksantan gam (E415):0.1:su:akış',
   [['Kuru ön karışım','Nişasta, ksantan, tuz ve baharatı şekerin yarısıyla karıştırın.','Topaklanmayı önler.'],['Birleştir','Suya kuru karışımı serpin, salçayı ekleyin, 10 dakika karıştırın.','Gam su alır.'],['Pişir','90 °C’de 5 dakika tutun.','Nişasta açılır, mikrop yükü düşer.'],['Asidi ekle','Sirkeyi sonda ekleyin, pH 3,7–3,9 ve 28–32 °Bx ölçün.','Asit uzun ısıtmada nişastayı inceltir.'],['Sıcak doldur','85 °C üstünde doldurun, kapağı 3 dakika ters tutun, soğutun.','Kapak da ısınır.']],
   [['Üstte su birikiyor','Nişastayı %0,3 artırın, pişirme sıcaklığını doğrulayın'],['Renk koyulaştı','Pişirme ve sıcak bekleme süresini kısaltın'],['Gaz veya şişme','Partiyi ayırın, pH ve dolum sıcaklığını denetleyin']],['pH','°Bx','Bostwick kıvamı','Renk L*a*b*','Maya-küf'],
   [['E-kodsuz','Modifiye nişasta ve ksantanı çıkarın, salçayı %40’a çıkarıp daha uzun koyulaştırın.'],['Daha ekonomik','Salçayı %26’ya indirip nişastayı %2,4 yapın. Renk ve tat zayıflar, tadımla karar verin. “Ketçap” adı için ülke tebliğindeki domates kuru maddesini kontrol edin.']]),
  mayo:P('Mayonez',/mayonez(?! icin)/,'mayo','3,7–4,0',25,'Ayçiçek yağı:72:yağ:ana faz|Su:9.5:su:sürekli faz|Pastörize yumurta sarısı:7:su:emülgatör (lesitin ve protein)|Sirke (%5 asit):6:su:asitlik ve güvenlik|Şeker:2:su:tat|Hardal:2:su:tat ve emülsiyona destek|Tuz:1.3:su:tat|Modifiye mısır nişastası (soğukta çözünen):0.2:su:kıvam',
   [['Su fazı','Su, tuz, şeker, hardal ve nişastayı karıştırın. Yumurta sarısını ekleyin.','Emülgatör yağdan önce hazır olmalı.'],['Yağı yavaş ver','15–20 °C yağı ince akışla, yüksek devirde verin.','Hızlı yağ emülsiyonu ters çevirir.'],['Asidi sonda ver','Sirkeyi yağın son dörtte biriyle birlikte verin.','Erken asit sarıyı zayıflatır.'],['Ölç ve doldur','pH 4,0 altında olmalı. Havasız doldurun, 4 °C’de saklayın.','Güvenlik asitlik ve soğuktan gelir.']],
   [['Kesildi','Temiz kaba biraz su ve sarı koyup kesilmiş mayonezi yavaş yavaş yedirin'],['Kıvam ince','Yağı daha yavaş verin, damla boyunu küçültün'],['Ransit tat','Taze veya yüksek oleik yağ kullanın, havasız doldurun']],['pH','Kıvam','Mikroskopta damlacık','Salmonella','Asetik asit / su fazı'],
   [['Vegan ve yumurtasız','Yumurta sarısı yerine bezelye proteini %1,5, su %5,2 ve ksantan %0,3 koyun.'],['Yarım yağlı','Yağı %40’a indirin, suyu artırın, modifiye nişastayı %3,5 yapın. Ürün adı değişebilir, etiketi kontrol edin.']]),
  hotsauce:P('Acı sos',/aci sos|biber sos|sriracha|hot sauce/,'sauce','3,3–3,7',88,'Su:38.8:su:çözücü|Kırmızı biber püresi:30:su:tat, renk, gövde|Sirke (%5 asit):20:su:asitlik|Şeker:6:su:denge|Tuz:4:su:tat|Sarımsak püresi:1:su:aroma|Ksantan gam (E415):0.2:su:çökmeyi önler',
   [['Ön karıştır','Ksantanı şeker ve tuzla karıştırıp suya serpin.','Topak olmaz.'],['Birleştir','Püreleri ve sirkeyi ekleyin, kolloid değirmenden geçirin.','Tane küçülünce çökme azalır.'],['Isıt','88 °C’de 3 dakika tutun.','Mikrop ve enzim durur.'],['Sıcak doldur','85 °C üstünde doldurun, pH 3,7 altını doğrulayın.','Asit ve ısı birlikte çalışır.']],
   [['İki tabaka oluyor','Değirmenden yeniden geçirin, ksantanı %0,05 artırın'],['Renk turuncuya kaydı','Isıl süreyi kısaltın, ışık geçirmeyen şişe kullanın']],['pH','Ksantanlı ayrılma testi','Acılık (Scoville)','Maya-küf'],
   [['E-kodsuz','Ksantanı çıkarın, biber püresini %45’e çıkarıp iki kez öğütün.'],['Fermente tat','Püreyi %3 tuzla kontrollü laktik fermente edin. Fermentasyon ayrı güvenlik doğrulaması ister.']]),
  bbqsauce:P('Barbekü sosu',/barbeku sos|bbq sos|mangal sos/,'sauce','3,6–3,9',90,'Su:26:su:çözücü|Domates salçası (28–30 °Bx):22:su:gövde ve renk|Esmer şeker:22:su:tat|Sirke (%5 asit):16:su:asitlik|Glikoz şurubu:8:su:parlaklık ve yapışma|Tuz:2.4:su:tat|Modifiye mısır nişastası (E1422):1.8:su:kıvam|Baharat ve füme aroma karışımı:1.8:su:karakter',
   [['Kuru karışım','Nişasta, tuz ve baharatı şekerle karıştırın.','Topak olmaz.'],['Pişir','Su, salça ve şurupla 90 °C’de 5 dakika pişirin.','Nişasta açılır.'],['Asit ve aroma','Sirke ve füme aromayı 85 °C’de ekleyin.','Uçucu aroma korunur.'],['Sıcak doldur','85 °C üstünde doldurun, hızlı soğutun.','Kapak ve boyun da ısınır.']],
   [['Çok akışkan','Pişirme sıcaklığını doğrulayın, nişastayı %0,3 artırın'],['İs kokusu sert','Aromayı yarıya indirin, 24 saat dinlendirip tadın']],['pH','°Bx','Kıvam','Duyusal','Maya-küf'],
   [['E-kodsuz','Nişasta yerine salçayı %28 yapın ve koyulaştırın, füme aroma yerine füme biber kullanın.'],['Az şekerli','Esmer şekeri %12’ye indirin, inülin %6 ekleyin.']]),
  dressing:P('Salata sosu',/salata sos|sezar|ranch|vinegret/,'sauce','3,6–3,9',25,'Su:42.25:su:sürekli faz|Ayçiçek yağı:35:yağ:lezzet ve gövde|Sirke (%5 asit):14:su:asitlik|Şeker:4:su:denge|Tuz:1.8:su:tat|Hardal:1.5:su:tat ve emülsiyon|Nişasta OSA (E1450):1:su:emülgatör|Ksantan gam (E415):0.3:su:askı gücü|Potasyum sorbat (E202):0.1:su:koruyucu|Öğütülmüş baharat:0.05:su:aroma',
   [['Su fazı','Nişasta OSA ve ksantanı şekerle karıştırıp suya serpin, 20 dakika açın.','Emülgatör hazır olmalı.'],['Emülsiyon','Yağı yüksek devirde ince akışla verin.','Küçük damla ayrılmaz.'],['Asit','Sirke, tuz ve sorbatı sonda ekleyin. pH 3,9 altı.','Sorbat asitte çalışır.'],['Homojenize et','Varsa 100–150 bar tek geçiş. Soğuk doldurun.','Raf ömrü uzar.']],
   [['Yağ üstte toplandı','Damlayı küçültün veya nişasta OSA’yı %1,3 yapın'],['Sümüksü his','Ksantanı %0,2’ye indirin']],['pH','Damlacık boyu','Ayrılma testi 7 gün','Duyusal'],
   [['E-kodsuz','Nişasta OSA yerine yumurta sarısı %3, ksantan yerine daha çok hardal. Soğuk zincir gerekir.'],['Az yağlı','Yağı %15 yapın, ksantanı %0,4’e çıkarın.']]),
  fruitdrink:P('Meyveli içecek',/(meyveli|visneli|portakalli|cilekli|limonlu|seftalili|kayisili|narli) (icecek|gazoz)(?! icin)|limonata(?! icin)|meyve suyu(?! icin)|gazoz recete/,'drink','3,0–3,4',92,'Su:83.14:su:çözücü|Şeker:9:su:tat ve gövde|Meyve suyu konsantresi (65 °Bx):7.5:su:meyve payı|Sitrik asit (E330):0.25:su:ekşilik|Sodyum sitrat (E331):0.05:su:tampon|Doğal aroma:0.06:su:koku',
   [['Şurup','Şekeri suyun üçte birinde 60 °C’de çözün, süzün.','Tam çözünme berraklık verir.'],['Karıştır','Konsantre, asit ve sitratı ekleyin. 11–12 °Bx, pH 3,0–3,4 ölçün.','Tat ve güvenlik dengesi.'],['Aroma','Aromayı son 5 dakikada ekleyin.','Uçucudur.'],['Pastörize','92–95 °C’de 15–30 saniye, sonra sıcak veya aseptik dolum.','Asitli üründe maya ve küfü durdurur.']],
   [['Dipte meyve tortusu','Pektin %0,05 ekleyin veya santrifüjleyin'],['Aroma zayıfladı','Aromayı soğutmadan sonra, aseptik ekleyin']],['°Bx','pH','Titre asitlik','Maya-küf','Raf testi'],
   [['Şekersiz','Şekeri çıkarın, ürün kategorisinde izinli tatlandırıcıyı dozuna göre ekleyin, gövde için eritritol deneyin.'],['Gazlı','Şurubu 5 kat yapın, soğuk karbonatlı suyla 1’e 4 seyreltin.']]),
  powderdrink:P('Toz içecek',/toz icecek(?! icin)|icecek tozu|instant icecek/,'drink','3,0–3,5',25,'Şeker:91.3:kuru:tat ve dolgu|Sitrik asit (E330):4.5:kuru:ekşilik|Meyve tozu:2:kuru:meyve payı|Doğal toz aroma:0.9:kuru:koku|Trisodyum sitrat (E331):0.6:kuru:tampon|Silikon dioksit (E551):0.4:kuru:akış|Ksantan gam (E415):0.3:kuru:ağız dolgunluğu',
   [['Ele','Bütün tozları 1 mm elekten geçirin.','Topak kalmaz.'],['Ön karışım','%3 altındaki maddeleri şekerin onda biriyle karıştırın.','Az madde eşit dağılır.'],['Ana karışım','12 dakika karıştırın, silikayı son 2 dakikada verin.','Akış korunur.'],['Paketle','%45 altı nemde, nem geçirmeyen poşete doldurun. Kullanım: litreye 90–100 g.','Asit ve şeker nem çeker.']],
   [['Poşet taşlaştı','Oda nemini düşürün, susuz sitrik asit kullanın'],['Suda yüzüyor','Granül şeker ve lesitinlenmiş toz deneyin']],['Nem','Su aktivitesi','Çözünme süresi','Homojenlik'],
   [['E-kodsuz','Asidi limon tozuyla (%10) verin, silika yerine pirinç unu %1.'],['Az şekerli','Şekerin yarısını inülinle değiştirin.']]),
  icecream:P('Dondurma',/dondurma(?! icin)/,'icecream','6,3–6,7',85,'Süt (%3,5 yağ):62.5:su:sıvı ve protein|Krema (%35 yağ):16:yağ:yumuşaklık|Şeker:13:su:tat ve donma noktası|Yağsız süt tozu:4.5:su:gövde|Glikoz şurubu tozu:3.5:su:kristali küçültür|Stabilizör karışımı (guar, keçiboynuzu, mono-digliserit):0.5:su:erimeyi yavaşlatır',
   [['Karıştır','Tozları şekerle karıştırıp 45 °C süte serpin. Kremayı ekleyin.','Topak olmaz.'],['Pastörize','85 °C’de 30 saniye veya 72 °C’de 30 dakika.','Süt güvenliği.'],['Homojenize','65–70 °C’de 150/35 bar.','Küçük yağ damlası kremsi his verir.'],['Olgunlaştır','4 °C’de 4–12 saat bekletin. Rengi burada ekleyin.','Gam ve yağ oturur.'],['Dondur','–5 °C’ye kadar hava vererek dondurun, –35 °C’de sertleştirin.','Hızlı soğutma küçük kristal yapar.']],
   [['Buzlu doku','Olgunlaştırmayı uzatın, sertleştirmeyi hızlandırın'],['Çabuk eriyor','Stabilizörü %0,1 artırın, hava oranını düşürün']],['Kuru madde','Hacim artışı','Erime testi','Mikrobiyoloji'],
   [['Vegan','Süt yerine yulaf içeceği, krema yerine hindistan cevizi yağı %8 ve bezelye proteini %2.'],['E-kodsuz','Stabilizör yerine keçiboynuzu unu ve yumurta sarısı %3 kullanın.']]),
  gummy:P('Pektinli jelibon',/jelibon(?! icin| parlat)|jole seker(?! icin)|yumusak seker(?! icin)/,'gummy','3,3–3,5',106,'Şeker:40:su:tat ve gövde|Glikoz şurubu (DE 42):36:su:kristali önler|Su:20.3:su:çözücü, pişerken uçar|Yavaş jelleşen HM pektin (E440):1.9:su:jel|Sitrik asit (E330):1:su:jelleşme ve tat|Sodyum sitrat (E331):0.5:su:erken jelleşmeyi önler|Doğal aroma:0.3:su:koku',
   [['Pektini aç','Pektin ve sitratı şekerin onda biriyle karıştırıp 80 °C suya serpin, kaynatın.','Topak kalırsa jel zayıf olur.'],['Pişir','Kalan şekeri ve şurubu ekleyin, 106–107 °C’de 78 °Bx’e getirin.','Jel bu kuru maddede kurulur.'],['Renk ve aroma','90–95 °C’de renk ve aromayı ekleyin.','Isı kaybı azalır.'],['Asit ve döküm','%50’lik sitrik asit çözeltisini ekleyip 2–3 dakika içinde nişasta kalıba dökün.','Asit jeli hemen başlatır.'],['Kurut','24 saat oda sıcaklığında bekletin, parlatın.','Su aktivitesi 0,70 altına iner.']],
   [['Kazanda jelleşti','Asidi daha geç ve seyreltik verin'],['Yumuşak kaldı','°Bx ve pH’ı ölçün, pH 3,5 üstündeyse jel zayıf olur']],['°Bx','pH','Su aktivitesi','Jel sertliği'],
   [['Jelatinli klasik doku','Pektin yerine jelatin %7, 80 °C altında ekleyin. Helal ve vegan uygunluğu değişir.'],['E-kodsuz renk','Renk için siyah havuç veya aspir konsantresi kullanın.']]),
  cake:P('Kek',/\bkek(?! icin)|muffin|cupcake/,'bakery','6,5–7,5',98,'Buğday unu:29:kuru:yapı|Şeker:23:su:tat ve yumuşaklık|Yumurta:20:su:yapı ve kabarma|Ayçiçek yağı:14:yağ:yumuşaklık|Süt:12:su:nem|Kabartma tozu:1.1:kuru:gaz|Vanilya aroması:0.6:su:koku|Tuz:0.3:kuru:tat',
   [['Çırp','Yumurta ve şekeri 5–7 dakika çırpın.','Hava kabarmayı başlatır.'],['Sıvıları ekle','Yağ, süt ve aromayı yavaş ekleyin.','Köpük sönmez.'],['Unu kat','Elenmiş kuru karışımı düşük devirde 1 dakika karıştırın.','Fazla karıştırma keki sertleştirir.'],['Pişir','170 °C’de 30–35 dakika, iç sıcaklık 96–98 °C.','Merkez pişmeden çıkarmayın.']],
   [['Ortası çöktü','Kabartma tozunu %0,2 azaltın, pişirmeyi uzatın'],['Kuru','Yağı %2 artırın veya gliserin %2 deneyin']],['İç sıcaklık','Nem','Su aktivitesi','Hacim'],
   [['Vegan','Yumurta yerine bitkisel içecek %17 ve bezelye proteini %3.'],['Uzun raf ömürlü','Şekerin dörtte birini invert şurupla değiştirin, koruyucu iznini kategoriye göre kontrol edin.']]),
  spread:P('Kakaolu fındık kreması',/findik krema(si)?(?! icin)|kakaolu krema(?! icin)|surulebilir/,'cream',null,45,'Şeker:46:kuru:tat ve gövde|Bitkisel yağ (palm olein ve ayçiçek):22:yağ:sürülebilirlik|Fındık ezmesi:13:yağ:lezzet|Yağsız süt tozu:9:kuru:süt tadı|Yağı azaltılmış kakao:8:kuru:renk ve tat|Ayçiçek lesitini (E322):0.5:yağ:akış|Katı bitkisel yağ:1.5:yağ:yağ salmayı önler',
   [['Karıştır','Kuru maddeleri yağın yarısıyla 40–45 °C’de hamur yapın.','Öğütmeye hazırlanır.'],['Öğüt','Silindir veya bilyalı değirmende 20–25 µm’ye indirin.','Dil kum hissetmez.'],['Tamamla','Kalan yağ ve lesitini ekleyin, 45 °C’de 1–2 saat karıştırın.','Akışkanlık oturur.'],['Doldur','28–30 °C’ye soğutup doldurun.','Katı yağ kristali yağı tutar.']],
   [['Üstte yağ birikiyor','Katı yağı %0,5 artırın, dolum sıcaklığını düşürün'],['Kumlu','Öğütmeyi uzatın']],['Tane boyu','Yağ salma testi 30 °C','Nem %1 altı','Peroksit'],
   [['Palmsız','Palm olein yerine yüksek oleik ayçiçek %20 ve kakao yağı %3,5.'],['Az şekerli','Şekerin üçte birini inülin ve polidekstrozla değiştirin.']]),
  chocomilk:P('Kakaolu süt',/kakaolu sut|cikolatali sut/,'milk','6,6–6,8',137,'Süt:91.77:su:ana faz|Şeker:6.5:su:tat|Alkalize kakao:1.5:kuru:tat ve renk|Karragenan (E407):0.03:su:kakaoyu askıda tutar|Doğal vanilya aroması:0.2:su:koku',
   [['Kuru karışım','Kakao, şeker ve karragenanı karıştırın.','Karragenan topaklanmaz.'],['Ekle','45 °C süte serpip 20 dakika karıştırın.','Kakao ıslanır.'],['Homojenize ve ısıt','200/50 bar, sonra 137–140 °C’de 4 saniye veya 85 °C’de 15 saniye.','İlk yol uzun raf, ikinci yol soğuk zincir içindir.'],['Soğut','25 °C altına karıştırmadan, hızlı soğutun.','Karragenan ağı soğurken kurulur.']],
   [['Kakao dibe indi','Karragenanı %0,005 artırın, kakao inceliğini 75 µm altına getirin'],['Jel gibi oldu','Karragenanı azaltın']],['Çökme testi','Kıvam','pH','Mikrobiyoloji'],
   [['E-kodsuz','Karragenan yerine nişasta %0,6 kullanın, çökme kısmen sürer.'],['Protein zengin','Süt protein konsantresi %3 ekleyin, ısı kararlılığını deneyin.']]),
  flavouremulsion:P('Aroma emülsiyonu (içecek için)',/aroma emulsiyon|bulut(luk|lastirici)|portakal emulsiyon/,'drink','3,5–4,2',25,'Su:69.6:su:sürekli faz|Nişasta OSA (E1450):12:su:emülgatör|Portakal yağı:9:yağ:aroma|Orta zincirli yağ (MCT):8.5:yağ:damlayı kararlı tutar|Sitrik asit (E330):0.6:su:asitlik|Sodyum sitrat (E331):0.2:su:tampon|Potasyum sorbat (E202):0.1:su:koruyucu',
   [['Su fazı','Nişasta OSA’yı 60 °C suda 30 dakika açın, 25 °C’ye soğutun.','Emülgatör tam çözünmeli.'],['Yağ fazı','Aroma yağını MCT ile karıştırın.','Uçucu yağ tek başına damlayı büyütür.'],['Ön emülsiyon','Yağı rotor-statorda 5 dakikada verin.','Kaba damla kırılır.'],['Homojenize','250/50 bar iki geçiş, damla 0,3–0,5 µm.','Halka ve çökme azalır.'],['Asit ve koruyucu','pH 4,2 altına getirin, süzüp doldurun.','Koruyucu asitte çalışır.']],
   [['İçecekte halka','Damla boyunu küçültün, yağ fazı yoğunluğunu kontrol edin'],['Koku uçtu','Sıcaklığı 30 °C altında tutun']],['Damlacık boyu','pH','İçecekte 1/1000 halka testi','Mikrobiyoloji'],
   [['E-kodsuz','Nişasta OSA yerine gam arabik %18 (E414 taşır) ya da bezelye proteini %4 deneyin. Tam E-kodsuz sürümde asit limon suyudur.'],['Toz form','Yağı %20 kuru maddeye göre sabitleyip sprey kurutun.']]),
  encapsulated:P('Enkapsüle toz aroma veya yağ',/enkapsul|mikrokapsul|kapsulle|toz aroma(?! )/,'snack','4–6',180,'Su:60:su:kurutmada uçar|Nişasta OSA (E1450):14:su:duvar ve emülgatör|Maltodekstrin DE10–12:17.9:su:duvar|Aroma veya fonksiyonel yağ:8:yağ:çekirdek|Karışık tokoferol (E306):0.1:yağ:oksidasyonu yavaşlatır',
   [['Duvarı aç','Nişasta OSA ve maltodekstrini 50 °C suda 30 dakika açın.','Duvar eksiksiz kurulur.'],['Emülsiyon','Yağı tokoferolle verin, 250/50 bar homojenize edin.','Damla 1 µm altında olmalı.'],['Sprey kurut','Giriş 170–180 °C, çıkış 80–90 °C.','Kabuk hızlı kurulur, yağ içeride kalır.'],['Soğut ve paketle','30 °C altında, nem %4 altında paketleyin.','Yüzey yağı azalır.']],
   [['Toz yağlı','Yüzey yağını ölçün, yağ / duvar oranını 1:5 yapın'],['Koku kayboldu','Çıkış sıcaklığını düşürün, kuru maddeyi %40’a çıkarın']],['Yüzey yağı','Toplam yağ','Nem','Su aktivitesi','Peroksit'],
   [['E-kodsuz','Nişasta OSA yerine bezelye proteini %6, maltodekstrin %25,9.'],['Yavaş salım','Püskürtmeli soğutmada sert yağ kaplama deneyin.']]),
  mustard:P('Hardal sosu',/hardal sos|hardal(?! icin)/,'sauce','3,5–3,8',30,'Su:48.5:su:çözücü|Sirke (%5 asit):24:su:asitlik|Hardal tohumu unu:17:kuru:tat ve kıvam|Şeker:6:su:denge|Tuz:3:su:tat|Zerdeçal tozu:0.5:kuru:renk|Modifiye mısır nişastası (soğukta çözünen):1:su:kıvam',
   [['Aromayı aç','Hardal ununu soğuk suyla karıştırıp 15 dakika bekletin.','Keskinlik enzimle oluşur, sıcak su onu durdurur.'],['Asitle','Sirke, tuz ve şekeri ekleyin.','Asit keskinliği sabitler.'],['Öğüt','Kolloid değirmenden geçirin, 35 °C’yi aşmayın.','Kıvam oturur.'],['Dinlendir','24 saat bekletip doldurun.','Acılık yumuşar.']],
   [['Su salıyor','Öğütmeyi tekrarlayın, nişastayı artırın'],['Keskinlik yok','Su sıcaklığını 25 °C altında tutun']],['pH','Kıvam','Duyusal','Alerjen etiketi (hardal)'],
   [['E-kodsuz','Nişastayı çıkarın, hardal ununu %20 yapın.'],['Ballı','Şekeri çıkarıp bal %12 ekleyin, suyu azaltın.']]),
  bar:P('Protein bar',/protein bar|proteinli bar|enerji bari|meyve bari|granola bar/,'bakery','6–7',45,'Glukoz şurubu:24:su:bağlar ve yumuşak tutar|Süt proteini konsantresi:20:kuru:protein|Peynir altı suyu proteini izolatı:12:kuru:protein, yumuşaklık|Badem ezmesi:14:yağ:tat ve yumuşaklık|Yulaf ezmesi:14:kuru:gövde|Kakao:5:kuru:tat|Gliserin (E422):5:su:su aktivitesini düşürür|Kakao yağı:3:yağ:şekil tutar|Su:2.7:su:proteini ıslatır|Tuz:0.3:kuru:tat',
   [['Şurubu ısıt','Glukoz şurubu, gliserin ve suyu 45 °C’ye ısıtın.','Akışkanlaşır, protein zarar görmez.'],['Yağları kat','Badem ezmesi ve eritilmiş kakao yağını ekleyin.','Hamur yapışmaz.'],['Kuruları yoğur','Proteinleri ve kuruları 3–4 dakika yoğurun.','Uzun yoğurma barı sertleştirir.'],['Şekillendir','Presleyip 12–15 °C’de 2 saat dinlendirin, kesin ve paketleyin.','Kakao yağı donup şekli tutar.']],
   [['Haftalar içinde sertleşti','İzolat payını artırın, gliserini %1 yükseltin'],['Yapışıyor','Dinlendirme sıcaklığını düşürün, kakao yağını %1 artırın'],['Küf','Su aktivitesini 0,65 altına indirin']],['Su aktivitesi (hedef 0,55–0,65)','Sertlik, 1. ve 30. gün','Protein analizi','Alerjen etiketi (süt, badem, yulaf)'],
   [['Vegan','Süt proteinleri yerine bezelye %20 ve pirinç proteini %12. Daha kumludur.'],['Az şekerli','Glukoz şurubu yerine izomaltooligosakkarit veya inülin şurubu deneyin, gaz toleransını kontrol edin.']]),
  cookie:P('Bisküvi / kurabiye',/biskuvi|kurabiye|cookie/,'bakery','6,5–7,5',180,'Buğday unu:48:kuru:yapı|Tereyağı veya bitkisel margarin:22:yağ:gevreklik|Şeker:20:kuru:tat ve yayılma|Yumurta:7:su:bağlayıcı|Su:1.5:su:hamur kıvamı|Kabartma tozu:0.7:kuru:gaz|Tuz:0.4:kuru:tat|Vanilya aroması:0.4:su:koku',
   [['Krema yap','Yağ ve şekeri 18–20 °C’de 3 dakika çırpın.','Hava hapseder.'],['Sıvıları ekle','Yumurta, su ve aromayı yavaş verin.','Karışım kesilmez.'],['Unu kat','Kuru karışımı en çok 1 dakika karıştırın, 30 dakika soğutun.','Gluten gelişirse sertleşir.'],['Pişir','170–180 °C’de 10–13 dakika pişirin, tamamen soğutup paketleyin.','Sıcak paketlenirse nem yoğuşur.']],
   [['Çok yayıldı','Hamuru soğutun, şekeri %2 azaltın'],['Yumuşadı','Son nemi %3 altına indirin, nem geçirmez ambalaj kullanın']],['Nem','Su aktivitesi','Çap ve kalınlık','Peroksit','Alerjen etiketi (gluten, yumurta, süt)'],
   [['Vegan','Tereyağı yerine bitkisel margarin, yumurta yerine su %5 ve bezelye proteini %2.'],['Glutensiz','Un yerine pirinç unu %30, mısır nişastası %17,5 ve ksantan %0,5. Çapraz bulaşmayı önleyin.']]),
  jam:P('Reçel / marmelat',/recel|marmelat|meyve dolgu/,'gummy','3,0–3,3',105,'Çilek veya başka meyve:50:su:tat ve renk|Şeker:49.1:kuru:dayanım ve jel|Yüksek metoksilli pektin (E440):0.5:kuru:jel|Sitrik asit (E330):0.4:su:jel için pH',
   [['Pektini hazırla','Pektini on katı şekerle kuru karıştırın.','Topaklanmaz.'],['Meyveyi ısıt','Meyveyi 80 °C’ye getirip pektinli şekeri serpin, 2 dakika kaynatın.','Pektin açılır.'],['Şekeri ver ve koyulaştır','Kalan şekeri ekleyin, 65 °Bx olana kadar kaynatın. Partinin yaklaşık %16’sı su olarak uçar.','Jel ve dayanım bu kuru maddede kurulur.'],['Asitle ve doldur','Asidi en sonda verin, 85 °C üstünde doldurup kapağı ters çevirin.','Asit erken girerse jel kırılır.']],
   [['Jel tutmadı','°Bx ve pH’ı ölçün. 65 °Bx ve pH 3,0–3,3 birlikte gerekir'],['Meyve üstte toplandı','Dolumdan önce 80 °C’ye soğutup karıştırın'],['Küf','Dolum sıcaklığını ve kapak vakumunu kontrol edin']],['°Bx','pH','Jel dayanımı','Kapak vakumu','Küf ve maya'],
   [['E-kodsuz','Pektin yerine elma püresi %10 ve limon suyu. Jel daha yumuşaktır.'],['Az şekerli','Düşük metoksilli pektin ve kalsiyumla 45 °Bx. Soğukta saklama veya koruyucu gerekir.']]),
  marinade:P('Et / tavuk marinesi',/marine(?!l)|marinasyon/,'meat','4–4,5',4,'Ayçiçek yağı:40:yağ:aromayı taşır|Su:32.7:su:sürekli faz|Domates salçası (28–30 °Bx):10:su:renk ve tat|Sirke (%5 asit):6:su:yumuşatma ve tat|Tuz:5:su:tat ve su tutma|Tatlı paprika:2.5:kuru:renk|Sarımsak tozu:1.5:kuru:aroma|Şeker:1:su:denge|Kekik:0.5:kuru:aroma|Karabiber:0.5:kuru:aroma|Ksantan gam (E415):0.3:su:yağın ayrılmasını önler',
   [['Gamı aç','Ksantanı şeker ve tuzla karıştırıp suya serpin, 10 dakika karıştırın.','Topaklanmaz.'],['Karıştır','Salça, sirke ve baharatları ekleyin.','Aroma suya geçer.'],['Yağı ver','Yağı yüksek devirde yavaş ekleyin.','Kaba ama dengeli emülsiyon kurulur.'],['Uygula','Ete %8–12 oranında verin, 0–4 °C’de 4–12 saat tutun.','Soğuk zincir zorunludur. Çiğ ete değen marineyi yeniden kullanmayın.']],
   [['Yağ ayrıldı','Ksantanı %0,1 artırın, yağı daha yavaş verin'],['Et su saldı','Tuz ve asidi azaltın, bekleme süresini kısaltın']],['pH','Et sıcaklığı','Pişirme kaybı','Mikrobiyoloji'],
   [['E-kodsuz','Ksantanı çıkarın, kullanmadan önce karıştırın.'],['Kuru marine','Yağ, su ve sirkeyi çıkarıp toz çeşni olarak tasarlayın. “Tavuk çeşnisi” yazın.']]),
  soup:P('Toz çorba (domates temelli)',/corba/,'sauce','4,3–4,8',95,'Isıl işlemli buğday unu:32:kuru:kıvam|Domates tozu:22:kuru:tat ve renk|Mısır nişastası:14:kuru:kıvam|Tuz:10:kuru:tat|Şeker:9:kuru:asidi dengeler|Bitkisel yağ tozu:8:kuru:dolgunluk|Soğan tozu:2.5:kuru:aroma|Maya özütü:1.5:kuru:lezzet|Sarımsak tozu:0.5:kuru:aroma|Fesleğen:0.3:kuru:koku|Karabiber:0.2:kuru:tat',
   [['Ele','Bütün tozları 1 mm elekten geçirin.','Topak ve yabancı madde ayrılır.'],['Sırayla karıştır','Un, nişasta ve tuzu 5 dakika, sonra kalanları 10 dakika karıştırın.','Az oranlı maddeler eşit dağılır.'],['Paketle','Ortam nemi %40 altında, nem geçirmez ambalajda paketleyin.','Domates tozu hızla nem çeker.'],['Pişirme talimatı','1 litre soğuk suya 65–70 g katın, karıştırarak 8–10 dakika kaynatın.','Nişasta tam açılır.']],
   [['Pişerken topak','Soğuk suyla başlatın, unun bir kısmını granüle edin'],['Tozda topaklanma','Domates tozunun nemini %4 altına indirin']],['Nem','Su aktivitesi','Hazır çorbada tuz','Kıvam','Alerjen etiketi (gluten, süt)'],
   [['Mercimekli','Buğday ununu %16 yapın, domates tozunu çıkarın, ısıl işlemli mercimek unu %38 ekleyin.'],['Glutensiz','Buğday unu yerine pirinç unu %26 ve mısır nişastası %20.'],['Az tuzlu','Tuzu %7,5 yapın, maya özütünü %2,5’e çıkarın, farkı nişastayla tamamlayın.']]),
  pudding:P('Kakaolu toz puding',/puding|toz krema(?! icin)|muhallebi/,'milk','6,5–7',95,'Şeker:62:kuru:tat|Mısır nişastası:24:kuru:kıvam|Kakao:13:kuru:tat ve renk|Karragenan (E407):0.5:kuru:su salmayı azaltır|Vanilya aroması:0.3:kuru:koku|Tuz:0.2:kuru:tat',
   [['Ele','Kakao ve nişastayı 0,5 mm elekten geçirin.','Kakao topakları dağılır.'],['Karıştır','Karragenanı şekerle ön karıştırın, hepsini 10 dakika karıştırın.','Az maddeler eşit dağılır.'],['Paketle','Nem geçirmez ambalaja doldurun.','Nişasta nem çeker.'],['Pişirme talimatı','1 litre süte 170–190 g katın, karıştırarak kaynatıp 2 dakika pişirin.','Nişasta tam açılır.']],
   [['Su saldı','Nişastanın dörtte birini modifiye nişastayla değiştirin'],['Cıvık kaldı','Kaynama süresini ve süt oranını kontrol edin']],['Nem','Hazır üründe kıvam','Su salma, 24 saat','Alerjen etiketi'],
   [['E-kodsuz','Karragenanı çıkarın, nişastayı %24,5 yapın.'],['Vegan','Bitkisel içecekle pişirin, nişastayı %2 artırın.']]),
  coating:P('Kızartma kaplaması (pane harcı)',/pane harc|kaplama harc|kizartma harc|tempura|kaplama unu|pane/,'snack','7–8',180,'Buğday unu:45:kuru:yapışma|Mısır unu:20:kuru:çıtırlık ve renk|Mısır nişastası:18:kuru:çıtırlık|Pirinç unu:10:kuru:az yağ çeker|Tuz:4:kuru:tat|Kabartma tozu:1.5:kuru:gözenek|Sarımsak tozu:1:kuru:aroma|Beyaz biber:0.5:kuru:tat',
   [['Karıştır','Bütün tozları 10 dakika karıştırın.','Kabartma tozu eşit dağılır.'],['Sıvılaştır','1 kg toza 1,2–1,4 kg buzlu su verip kısa karıştırın.','Soğuk su gluteni ve yağ çekmeyi azaltır.'],['Kapla','Ürünü kurulayın, hafif unlayın, harca batırıp süzün.','Islak yüzeye harç tutunmaz.'],['Kızart','175–180 °C’de kızartın. Tavukta iç sıcaklık en az 74 °C olmalı.','Renk değil iç sıcaklık pişmeyi kanıtlar.']],
   [['Kaplama dökülüyor','Ön unlamayı artırın, yüzeyi kurulayın'],['Yağlı','Yağ sıcaklığını kontrol edin, pirinç ununu artırın']],['Harç kıvamı','Kaplama alma yüzdesi','Yağ oranı','İç sıcaklık','Alerjen etiketi (gluten)'],
   [['Glutensiz','Buğday unu yerine pirinç unu %35 ve nohut unu %10.'],['Daha çıtır','Mısır nişastasını %23 yapın, buğday ununu %40’a indirin.']]),
  icetea:P('Soğuk çay',/(soguk|buzlu) cay(?! icin)|ice ?tea(?! icin)/,'drink','3,2–3,8',90,'Su:91.35:su:ana faz|Şeker:7.5:su:tat|Limon suyu konsantresi:0.6:su:tat ve asitlik|Siyah çay özütü tozu:0.25:su:çay tadı|Sitrik asit (E330):0.15:su:asitlik|Doğal limon aroması:0.1:su:koku|Sodyum sitrat (E331):0.05:su:tampon',
   [['Çözün','Çay özütünü 60 °C suda 10 dakika çözün.','Soğuk suda bulanıklık kalır.'],['Birleştir','Şeker, limon, asit ve sitratı ekleyin, pH 3,2–3,8 ölçün.','Asitlik güvenliğin temelidir.'],['Süz','5 µm filtreden geçirin, aromayı 30 °C altında ekleyin.','Tortu ve koku kaybı azalır.'],['Isıt ve doldur','90 °C’de 30 saniye tutup sıcak doldurun, soğutun.','Maya ve küf öldürülür. Süreyi doğrulayın.']],
   [['Soğukta bulanıyor','Çay–polifenol çökmesidir. Soğukta çözünen özüt kullanın'],['Renk açıldı','Asit siyah çayın rengini açar. Özütü artırın']],['pH','°Bx','Bulanıklık 4 °C','Maya ve küf'],
   [['Az şekerli','Şekeri %4 yapın, suyu %94,85’e çıkarın. “Az şekerli” ifadesinin koşulunu kontrol edin.'],['E-kodsuz','Sitrik asit ve sitratı çıkarıp limon suyu konsantresini %0,8 yapın.']])
 };
 const PRODUCT_LIST=Object.entries(PRODUCTS).map(([id,p])=>({id,name:p.name}));

 /* ---------- wishes that change the ranking or the model brief; fixed codes only ---------- */
 const GOALS=[['cheap','maliyeti düşür',/maliyet|ucuz|ekonomik|fiyat.{0,10}(dus|az)/],['strong','renk gücünü artır',/renk gucunu? artir|daha koyu|daha guclu renk|renk gucu.{0,8}yuksel/],['stable','raf ömrünü uzat',/raf omru|dayanikli|stabil|kararli/],['lowsalt','tuzu azalt',/tuzu? azalt|az tuzlu|dusuk tuz|sodyum/],['lowsugar','şekeri azalt',/seker(i|siz)? azalt|az sekerli|sekersiz|dusuk kalori/],['protein','proteini artır',/protein(i|ini)? ?(artir|yukselt|zengin)|(yuksek|bol) protein|proteince/]];

 const SAYS_PROBLEM=/neden|niye|niçin|nicin|sebep|sebeb|sorun|problem|hata|cozum|nasil (duzel|onle|coz)|oluyor|yapiyor|ediyor|\bvar\b|geliyor|cikiyor|kaliyor|oldu\b|engelle|onlemek/;
 const WANTS_DESIGN=/tasarla|recete|formul|gelistir|uret|istiyorum|hazirla|yap\b|icin/;
 function trouble(t){
  const hit=TROUBLES.filter(x=>x.re.test(t)&&!(x.id==='sediment'&&/\b(kek|muffin|cupcake|ekmek|sufle)/.test(t)));if(!hit.length)return null;
  const design=WANTS_DESIGN.test(t)&&!SAYS_PROBLEM.test(t);
  // "Solmayan renk tasarla" is a design wish, not a complaint.
  if(design||/(solma|ayrisma|cokme|topaklanma|yapisma)(yan|z|yacak)/.test(t)||/(yapis|topak|kopuk|solma|ayris).{0,14}(onleyici|onleyen|olmayan|yapmayan|azaltan)/.test(t))return null;
  const order=['spoil','curdle','yield','clog','dull'];
  return hit.sort((a,b)=>(order.includes(b.id)?1:0)-(order.includes(a.id)?1:0))[0];
 }
 function product(t){
  if(/renklendir|\brenk|\brengi|cesni|baharat|parlat|boya|(icin|ye|ya|e|a) .{0,20}(kirmizi|pembe|mor|yesil|mavi|sari|turuncu|siyah|beyaz|kahverengi)|(kirmizi|pembe|mor|yesil|mavi|sari|turuncu|siyah|beyaz|kahverengi)(si|i)?\b.{0,24}icin/.test(t))return null;
  if(A?.wants(t)&&A.profile(t))return null;
  const x=Object.entries(PRODUCTS).find(([,p])=>p.re.test(t));return x?{id:x[0],...x[1]}:null;
 }
 /* ---------- lab numbers in plain words ---------- */
 const n=(t,re)=>{const m=re.exec(t);return m?Number(m[1].replace(',','.')):null},NUM='(\\d+(?:[.,]\\d+)?)';
 const LAB=[
  ['pH',new RegExp('\\bph ?[:=]? ?'+NUM),v=>v<0||v>14?['warn','pH 0 ile 14 arasında olmalı. Ölçümü tekrarlayın.']:v<=4.2?['ok','Asitli ürün. Sorbat ve benzoat bu aralıkta çalışır, çoğu hastalık yapan bakteri çoğalamaz. Maya ve küf için yine önlem gerekir.']:v<=4.6?['warn','Sınıra yakın. 4,6 asitli ürün eşiğidir, sapma payı bırakın ve hedefi 4,2 altına çekin.']:['warn','Düşük asitli ürün. Oda sıcaklığında güvenli kabul edilemez. Sterilizasyon, düşük su aktivitesi veya soğuk zincirle doğrulama gerekir.']],
  ['Su aktivitesi',new RegExp('(?:su aktivitesi|\\baw)(?: degeri)? ?[:=]? ?(0?[.,]\\d+|1(?:[.,]0+)?)'),v=>v<=.6?['ok','Mikroorganizma çoğalamaz. Nem çekme ve topaklanmaya dikkat edin.']:v<=.85?['warn','Bakteriler büyük ölçüde durur, maya ve küf çoğalabilir. Koruyucu, ısı veya havasız ambalaj gerekir.']:['warn','Mikroorganizmalar çoğalabilir. Asit, ısıl işlem ve soğuk zincirden en az biriyle güvenliği kanıtlayın.']],
  ['Nem',new RegExp('\\bnem(?:i)? ?[:=]? ?%? ?'+NUM),v=>v<=5?['ok','Toz ürün için uygun aralık. Açık bekletmeyin.']:v<=10?['warn','Toz ürün için yüksek, topaklanma beklenir. Kurutmayı uzatın veya çıkış sıcaklığını artırın.']:['warn','Toz ürün için çok yüksek. Sıvı veya macun ürünse nem yerine kuru madde ve su aktivitesine bakın.']],
  ['°Bx',new RegExp('(?:brix|bx) ?[:=]? ?'+NUM),v=>v>=65?['ok','Yüksek kuru madde. Kendi başına koruyuculuğa yaklaşır, su aktivitesiyle doğrulayın.']:['ok','Orta veya düşük kuru madde. Dayanım için pH, ısı veya koruyucu gerekir.']],
  ['ΔE',new RegExp('(?:delta ?e|δe|\\bde\\b) ?[:=]? ?'+NUM),v=>v<1?['ok','Göz farkı görmez.']:v<=2?['ok','Dikkatli bakan göz görür. Çoğu üründe kabul edilir, sınırı müşteriyle yazın.']:v<=3.5?['warn','Fark görülür. Dozu küçük adımla düzeltin.']:['warn','Belirgin fark. Ton yönünü a* ve b* farkından bulup paçalı yeniden kurun.']],
  ['Peroksit',new RegExp('peroksit(?: degeri)? ?[:=]? ?'+NUM),v=>v<=5?['ok','Yağ taze görünüyor.']:v<=10?['warn','Oksidasyon başlamış. Yağı hemen kullanın ve ışık, hava temasını kesin.']:['stop','Yüksek. Yağı üretimde kullanmayın, kalite kararı alın.']],
  ['Verim',new RegExp('verim(?:i)? ?[:=]? ?%? ?'+NUM),v=>v>100?['warn','Verim 100’ü geçemez. Yaş ve kuru baz karışmış olabilir, nemi düşüp yeniden hesaplayın.']:v>=85?['ok','İyi bir geri kazanım.']:v>=60?['warn','Kayıp var. Duvar, filtre ve kapta kalan miktarı ayrı tartın.']:['warn','Düşük. Önce kütle dengesini kapatın, sonra proses ayarına geçin.']]
 ];
 function lab(t){
  const rows=LAB.map(([name,re,say])=>{const v=n(t,re);if(v===null)return null;const [level,text]=say(v);return {name,value:v,level,text}}).filter(Boolean);
  // "Su aktivitesi 0,72" alone is a measurement to read, not a request without a subject.
  const left=LAB.reduce((a,[,re])=>a.replace(re,''),t).replace(/[^a-z]/g,'');
  return rows.length&&(left.length<6||/(sonuc|analiz|olctum|olcum|cikti|yorumla|laboratuvar|degerlendir|geldi|uygun mu|iyi mi)/.test(t))?rows:null;
 }
 /* ---------- one ingredient in plain words ---------- */
 /* ---- orders by E number, and making caramel from sugar ---- */
 // Colour E numbers become the pigment's own name so the formulator can work with them.
 const ENAME={100:'zerdeçal kurkumin',101:'sarı renk',120:'karmin',140:'klorofil',141:'bakır klorofil',153:'bitkisel karbon','160a':'beta karoten','160b':'annatto','160c':'paprika','160d':'likopen','161b':'lutein',162:'pancar',163:'siyah havuç antosiyanin',170:'kalsiyum karbonat beyaz'};
 // Synthetic dyes are bought. What the app can design is the natural colour of the same shade.
 const SYNTHETIC={102:'sarı renk',110:'turuncu renk',122:'kırmızı renk',124:'kırmızı renk',129:'kırmızı renk',132:'mavi renk',133:'mavi renk'};
 const eNote=(code,name)=>SYNTHETIC[code]?'E'+code+' sentetik bir boyadır. Bitkiden veya şekerden üretilmez, hazır satın alınır. Aşağıdaki reçeteler aynı tonun doğal karşılığıdır.':
  code==='101'?'E101 (riboflavin) hazır satın alınır; uygulamada ondan reçete yok. Aşağıda aynı sarı tonun doğal seçenekleri var.':
  'E'+code+' = '+name+'.'+(['153','170'].includes(code)?' Ham maddeyi satın alırsınız; aşağıdaki reçete ondan renklendirici hazırlar.':' Aşağıdaki reçeteler bunun için kuruldu.');
 const EWORD=/(^|[^a-z0-9])e ?-? ?((?:1\d{3}|[1-9]\d{2})(?:[a-j](?![a-z])| [a-d](?![a-z]))?)(?:\((?:i|ii|iii|iv)\))?(?![0-9a-z])/g;
 // These words always mean something that already exists is being asked about, not ordered.
 const ASKS=/neden|niye|sorun|problem|ayris|cokuyor|coktu|kontrol|analiz|olcum|olcul|sertifika|haccp|ihracat|yorumla|\bizin|yasak|mevzuat|yogunlu|indeks|\bebc\b/;
 // These stop a recipe only when nothing in the sentence says “make it”.
 const SOFT=/maliyet|musteri|reaktor|yerine|icermeyen|olmadan|kullanmadan|istemiyor/;
 const MAKE=/recete|uret|proses|formul|yap(il|im|abil|acag|acak|mak|i?sini|\b)|tasarla|nasil|hazirla|pisirece|pisirme/;
 const WANTS=/istiyor|lazim|gerek|\bver(in|ir misin)?\b/;
 const QTY=/(\d+(?:[.,]\d+)?) ?(ton|kg|kilo|litre|lt|gram|gr|g)\b/g;
 const NO_AMMONIA=/amonya\w*?s[iu]z\b|amonyu?m?s[iu]z\b|amonya\w*( ve sulfit\w*)? (icermeyen|olmayan|olmadan|kullanmadan|istemiyor|yok)|amonyum( ve sulfit\w*)? (icermeyen|olmayan|olmadan|yok)/;
 const NO_SULPHITE=/sulfit ?siz|alerjen ?siz|(sulfit|alerjen)\w* (icermeyen|olmayan|olmadan|kullanmadan|istemiyor|yok)/;
 const codesIn=t=>[...t.matchAll(EWORD)].map(m=>m[2].replace(' ',''));
 function caramelClass(t,codes,app){
  const c=codes.find(x=>/^150[a-d]$/.test(x))||/(?:^|[^0-9])150 ?([abcd])\b/.exec(t)?.[1];if(c)return {cls:c.slice(-1)};
  const noN=NO_AMMONIA.test(t),noS=NO_SULPHITE.test(t);
  if(noN||noS){
   // Only a class that can be made without the refused reactant may open.
   const ok={a:true,b:!noS,c:!noN,d:!noN&&!noS},asked=noN&&/sulfit/.test(t.replace(NO_SULPHITE,''))?['b','a']:noS&&/amonyak|amonyum/.test(t.replace(NO_AMMONIA,''))?['c','a']:null;
   const order=asked||(app==='cola'||app==='drink'?['d','c','b','a']:app==='beer'?['c','a']:['a']);
   return {cls:order.find(x=>ok[x])||'a',without:[noN&&'amonyak',noS&&'sülfit'].filter(Boolean).join(' ve ')};
  }
  if(/amonyum sulfit|amonyak sulfit|sulfit amonyu?m|sinif ?(4|iv)\b/.test(t))return {cls:'d'};
  if(/kostik sulfit|sulfit karamel|sinif ?(2|ii)\b/.test(t))return {cls:'b'};
  if(/amonyak|amonyum|sinif ?(3|iii)\b/.test(t))return {cls:'c'};
  if(/sade karamel|duz karamel|plain|kostik karamel|sinif ?(1|i)\b/.test(t))return {cls:'a'};
  if(app==='cola'||/gazoz|asitli|mesrubat/.test(t))return {cls:'d'};
  if(app==='beer'||/soya|sirke/.test(t))return {cls:'c'};
  if(app==='spirit'||/alkol/.test(t))return {cls:'a'};
  return {cls:null};
 }
 const isCaramel=(t,codes)=>codes.some(x=>/^150[a-d]?$/.test(x))||/(?:^|[^0-9])150 ?[abcd]\b/.test(t);
 // “Karamel üret” means the colour made in the reactor, unless the words say it is a flavour, a food or a fat-based preparation.
 function caramelOrder(text,t,codes){
  // “karamel renkli kaplama” only describes the shade of something else.
  const byCode=isCaramel(t,codes),app=M.parse(text).app;
  const byWord=/karamel/.test(t)&&!/arom|esans|lezzet|\btat\b|sos|dolgu|krema|toffee|jelibon|cikolata|dondurma|yanik seker|kaplama|parlat|draje|renkli/.test(t);
  if(!byCode&&!byWord||ASKS.test(t)||/\d ?cu\b|bazli|cozunen|dagilan|emulsiyon|renklendirici formul|yagda|\bos\b/.test(t))return null;
  const make=MAKE.test(t)||/(glikoz|sakaroz|seker|surub)\w*(dan|den|tan|ten)\b/.test(t)||/\btoz karamel|karamel tozu/.test(t)||byCode&&(WANTS.test(t)||/\btoz\b|sprey|spray|kurut/.test(t));
  // A code with nothing but an amount (“1 ton E150d”, “karamel”) is an order too.
  const bare=!t.replace(EWORD,' ').replace(QTY,' ').replace(/\b(karamel\w*|150 ?[abcd]?|sinif \w+|toz|sivi)\b/g,' ').replace(/[^a-z0-9]/g,'');
  if(!make&&!bare)return null;
  const use=app&&M.APPS.find(x=>x[0]===app);
  // A fat-based food needs a dispersion, which the colour designer builds.
  if(!byCode&&use&&use[4]==='oil')return null;
  const pick=caramelClass(t,codes,app),unit=/\d ?(litre|lt)\b/.test(t);
  return {intent:'caramel',cls:pick.cls||'a',chosen:!!pick.cls,...pick.without?{without:pick.without}:{},...!byCode&&pick.cls&&app?{forApp:use?.[1]}:{},...unit?{litre:true}:{},...(/\btoz|sprey|spray|kurut|puskurt/.test(t)?{powder:true}:{})};
 }
 // “E150a ile E150d farkı”, “kola için hangi karamel” and “E150d 4-MEI sınırı” are answered on the same screen.
 function caramelAsk(text,t,codes){
  if(!isCaramel(t,codes)&&!/karamel/.test(t)||/arom|esans|lezzet|toffee/.test(t)||/\blot|parti|olcum|renk fark|sorun|neden|analiz|kontrol/.test(t))return null;
  const app=M.parse(text).app,pick=caramelClass(t,codes,app);
  if(/\bfark|\bhangi|arasinda|karsilastir/.test(t))return {intent:'caramel',cls:pick.cls||'a',chosen:!!pick.cls,compare:true};
  if(isCaramel(t,codes)&&/sinir|limit|\bmei\b|sartname/.test(t)&&pick.cls)return {intent:'caramel',cls:pick.cls,chosen:true,limits:true};
  return null;
 }
 // What the caramel screen adds to the recipe for this particular sentence: why this class opened, the four classes
 // side by side, and the drying stage when powder was ordered.
 function caramelExtras(u,batchKg){
  const k=u.cls,r=F.CARAMEL[k],notes=[];
  if(u.without)notes.push('“'+(u.without[0].toLocaleUpperCase('tr')+u.without.slice(1))+' olmasın” dediğiniz için '+r.code+' açtım. E150a reaktansızdır, E150b yalnız sülfit, E150c yalnız amonyak kullanır, E150d ikisini birden kullanır.');
  if(u.forApp)notes.push(u.forApp+' için '+r.code+' açtım. Bu sınıfın kullanıldığı yer: '+r.use+'.');
  if(u.litre)notes.push('Litre yazdınız, tartımı kg olarak yaptım. Sıvı karamel sudan ağırdır; bitmiş ürünün litresini ölçtüğünüz yoğunlukla hesaplayın.');
  if(u.limits){const rec=F.caramelRecipe(k);notes.push('Sorduğunuz '+r.code+' sınırları (AB 231/2012): '+rec.limits.join('; ')+'. Satıştan önce güncel resmî metinden doğrulayın.')}
  const compare=u.compare?[...'abcd'].map(x=>{const c=F.CARAMEL[x],ci=c.limits.find(l=>l.key==='ci');return {code:c.code,name:c.name,made:c.made,charge:c.charge,use:c.use,caution:c.not,colour:ci?String(ci.min).replace('.',',')+'–'+String(ci.max).replace('.',','):''}}):null;
  let powder=null;
  if(u.powder){
   const code=F.CARAMEL[k==='b'?'a':k].code,order=code+' karamel sprey kurutma besleme çözeltisi',one=M.design({text:order,batchKg:100}).routes[0].feed,
    // An amount in a powder order means finished powder, so the feed is worked back from the theoretical yield.
    feedKg=batchKg&&one?.theoretical?Math.ceil(batchKg*100/one.theoretical):100,d=M.design({text:order,batchKg:feedKg}),route=d.routes.find(x=>/^(spray|Sprey)/.test(x.form)&&x.rows.some(y=>/^caramel_/.test(y.id)));
   if(route)powder={feedKg,title:'Toz karamel: sprey kurutma aşaması ('+M.kg(feedKg)+' besleme)',note:(batchKg?M.kg(batchKg)+' toz için teorik en az '+M.kg(feedKg)+' besleme gerekir; kurutucu kaybını ayrıca ekleyin. ':'')+'Önce yukarıdaki sıvı karameli üretin ve kuru maddesini (Brix) ölçün. Aşağıdaki oran %62 kuru maddeli sıvıya göredir; sizinki farklıysa karameli aynı kuru madde gelecek kadar değiştirip farkı sudan düşün.',
    rows:route.rows.map(x=>({name:/^caramel_/.test(x.id)?'Ürettiğiniz sıvı '+r.code+' karamel (%62 kuru madde)':x.name,pct:x.pct,kg:Math.round(x.kg*10)/10})),
    steps:route.steps.map(x=>({title:x.title,how:x.how.replace(/[^.]*karamel konsantresini/i,'Ürettiğiniz sıvı karameli'),why:x.why,watch:x.watch}))};
  }
  // The dose in the customer’s food comes from the ready preparation the designer builds for the same sentence.
  let use=null,ready=null;try{ready=u.text&&M.parse(u.text).app?M.design({text:u.text}).routes.find(x=>x.rows.some(y=>y.id==='caramel_'+k)):null}catch{}
  if(ready?.dose){const pct=ready.rows.find(y=>y.id==='caramel_'+k).pct;use={title:'Müşterinizin ürününde doz',lines:[ready.dose,'Bu doz %'+f(pct,0)+' karamel içeren hazır renklendiriciye göredir. Ürettiğiniz lotun renk yoğunluğunu ölçüp dozu orantılayın.']}}
  return {notes,compare,powder,use};
 }

 // Any other E number: colours and glazes are designed, helpers are explained, unknown numbers are said to be unknown.
 function eOrder(text,t,all){
  const codes=all.filter(c=>!/^150/.test(c));if(!codes.length)return null;
  const known=codes.map(code=>{const items=C.items.filter(x=>String(x.code||'').toLowerCase().replace(/\(.*?\)/g,'')==='e'+code);return {code,name:SYNTHETIC[code]||ENAME[code],item:items.find(x=>x.group==='colour')||items[0]||null,glaze:items.find(x=>x.group==='glaze')}});
  const colours=known.filter(x=>x.name);
  const strip=x=>new RegExp('(^|[^A-Za-z0-9])[Ee] ?-? ?'+x.code.replace(/([a-z])$/,' ?$1')+'(?:\\((?:i|ii|iii|iv)\\))?(?![0-9A-Za-z])','i');
  if(colours.length){
   if(/neden|sorun|problem|kontrol|analiz|olcum|sertifika|ihracat|mevzuat|yasak|\bizin|yerine|icermeyen|olmadan|kullanmadan|istemiyor/.test(t))return null;
   // When the sentence already names the source (“E163 kırmızı lahana”), that name decides.
   const named=M.parse(colours.reduce((s,x)=>s.replace(strip(x),'$1 '),text)).named.length>0;
   const design=colours.reduce((s,x)=>s.replace(strip(x),'$1'+(named?' ':x.name)),text);
   return {intent:'design',design,ecode:colours.map(x=>({code:'E'+x.code,name:x.item?.name||x.name,synthetic:!!SYNTHETIC[x.code],eu:x.item?C.EU[x.item.eu]:null,note:eNote(x.code,x.item?.name||x.name)}))};
  }
  const one=known[0];
  if(one.code==='171')return {intent:'unclear',say:'E171 (titanyum dioksit) AB’de gıdada yasak. Beyaz için kalsiyum karbonat (E170) veya pirinç nişastası kullanın.',choices:['Renklendirici']};
  // A helper’s code inside a longer order (“E415 ile ketçap”) is not a question about the helper.
  const rest=t.replace(EWORD,' ').replace(QTY,' ').replace(/\b(recete\w*|nedir|uret\w*|proses\w*|formul\w*|ile|ve|icin|nasil|yap\w*|hazirla\w*|katki\w*|madde\w*|kodlu|kodu?|mineral|musteri\w*|istiyor|lazim|gerek|ver|verin|satin|al\w*)\b/g,' ').replace(/[^a-z]/g,'');
  if(one.glaze&&!/nedir|ne ise yarar/.test(t)&&(one.item?.group==='glaze'||!rest||/parlat|kaplama|muhur|draje/.test(t)))return {intent:'design',design:text+' parlatıcı '+one.glaze.name,ecode:[{code:'E'+one.code,name:one.glaze.name,note:'E'+one.code+' = '+one.glaze.name+'. Aşağıdaki parlatıcı reçeteleri bunun için kuruldu.'}]};
  if(rest&&one.item?.group!=='colour')return null;
  if(one.item)return {intent:'ingredient',item:lookup(one.item)};
  // Not something this app makes or stocks: the additive dictionary still says what it is and where it is allowed.
  return {intent:'additive',codes:[one.code],app:M.parse(text).app||null};
 }

 const lookup=x=>{const near=C.items.filter(y=>y.id!==x.id&&y.group===x.group&&y.phase===x.phase&&y.eu!=='no'&&y.eu!=='check').slice(0,5);return {id:x.id,name:x.name,code:x.code,role:x.role,watch:x.watch,ph:x.ph,maxC:x.maxC,pilot:x.pilot,eu:C.EU[x.eu],near:near.map(y=>({id:y.id,name:y.name,role:y.role}))}};
 function ingredient(t){
  const m=/^(.{2,60}?)(?:[’' ]?(?:in|ın|nin|nın|un|ün))? ?(nedir|ne ise yarar|ne yapar|yerine ne|yerine hangi|alternatifi)/.exec(t);if(!m)return null;
  const q=m[1].replace(/\b(nedir|bir|bu)\b/g,'').trim(),id=M.identify(q)||C.search(q,{limit:1})[0]?.id;const x=id&&C.get(id);return x?lookup(x):null;
 }

 // A question about new methods, equipment, product ideas or the literature, not an order for a recipe.
 function development(t){
  if(/\btasarla|recete(?:si)? (?:ver|yaz|istiyor)|haber|rakip/.test(t))return false;
  if(/yenilik/.test(t)&&!/sektor|mevzuat/.test(t))return true;
  if(/\bmakale|literatur|bilimsel (?:yayin|kaynak|arastirma|calisma)|\bpatent|inovasyon|yeni (?:bir )?(?:uretim )?(?:yontem|cihaz|teknik|teknoloji|makine|makina|ekipman|metot|metod|proses|urun fikr|yol)|hangi (?:yeni )?(?:cihaz|makine|makina|ekipman)|arastirma (?:yap|bul|var mi)|bilimsel (?:kanit|veri|bulgu|dayanak)|icin kaynak (?:bul|ara|goster)|nasil daha (?:iyi|verimli)|yeni (?:urun|urunler) (?:oner|gelistir|neler|ne olabilir|cikar|fikr)|gelistirme (?:fikri|fikirleri|onerisi|onerileri)|(?:yontem|cihaz|ekipman|teknoloji|makine)(?:ler)? (?:oner|neler|nelerdir)|ar ?-?ge (?:fikri|fikirleri|onerisi|projesi)|urun gelistir|proses gelistir/.test(t))return true;
  // “Nasıl geliştiririm” about a fault is a fault question first.
  return /nasil (?:gelistir|iyilestir)|(?:gelistirmek|iyilestirmek) istiyorum|(?:gelistirebilir|iyilestirebilir) ?(?:miyim|miyiz)|daha (?:iyi|verimli) nasil (?:uretir|uretilir|yapar)/.test(t)&&!trouble(t);
 }
 // “E202 içecekte izinli mi”: a question about the number itself.
 function additiveAsk(t,codes){
  if(!codes.length||/recete|formul|tasarla|\buret|proses|istiyorum|\blazim|yapil|yerine|alternatif/.test(t))return null;
  const where=/\bizin|yasak|serbest|nerede|nerelerde|kullanilir mi|katilir mi|kullanabilir|katabilir|ekleyebilir|koyabilir|eklenir mi|hangi (?:urun|gida)|kullanim (?:yeri|alani|kosul|sinir)|mevzuat/.test(t),what=/\bnedir|ne ise yarar|ne yapar|sinir|limit|ne kadar|doz(?:u|aji)? (?:ne|kac)/.test(t);
  // Caramel limits and comparisons have their own screen with the factory specification.
  if(codes.some(c=>/^150/.test(c)))return where&&!/4 ?-?mei|\bthi\b|so2|azot|sartname|spesifikasyon/.test(t)?codes:null;
  return where||what?codes:null;
 }

 // The single entry point. Nothing is asked unless the sentence truly has no subject.
 // An order that names the dye with its strength or trade form wants a formula of that ingredient. The food in it is
 // only where the customer uses it, so neither its recipe nor the offer list may open instead.
 function order(t,text){
  if(/neden|niye|nasil|nedir|sorun|problem|ayris|cokuy|coktu|kontrol|analiz|olcum|olcul|indeks|yogunlu|\bebc\b|sertifika|kalite|haccp|satabilir|ihracat|maliyet|yorumla|esitle|reaktor|pisir|\bfark/.test(t))return false;
  // “Müşterim cips üretiyor, barbekü çeşnisi istiyor” already says what to make. “Ne önerirsin” does not.
  const ask=/hangi|oner|teklif|numune|ne sat|musteri bul/.test(t),b=M.parse(text);
  if(['seasoning','glaze','aroma'].includes(b.family))return (b.family==='glaze'||b.fruit||/musteri/.test(t))&&!ask||/sos\w* toz|toz sos/.test(t);if(b.family!=='colour')return false;
  if(b.asked&&!ask&&/musteri|\bicin\b/.test(t))return true;
  return b.named.length>0&&(b.asked&&(!!b.want||/\bicin\b|bazli|cozunen|dagilan|ogutulmus|emulsiyon|sprey|\btoz/.test(t))||!!b.want&&!!b.app&&/\bicin\b/.test(t)||/(?:^|[^0-9])150 ?[abcd]\b/.test(t)&&!!b.app&&!/uret/.test(t));
 }
 function understand(input,opts={}){
  const text=String(input||'').trim().slice(0,1000),t=C.stem(text).replace(/\s+/g,' ').replace(/\bk[ae]r[ae]?m[ae]l/g,'karamel'),goals=GOALS.filter(g=>g[2].test(t)).map(g=>g[0]),base={text,goals};
  if(!text)return {...base,intent:'empty',say:'Ne yapmak istediğinizi bir cümleyle yazın.'};
  const numbers=lab(t);if(numbers)return {...base,intent:'lab',rows:numbers};
  const codes=codesIn(t),idea=development(t);if(idea)return {...base,intent:'develop'};
  const asked=additiveAsk(t,codes);if(asked)return {...base,intent:'additive',codes:asked,app:M.parse(text).app||null};
  const about=caramelAsk(text,t,codes);if(about)return {...base,...about};
  const ing=ingredient(t);if(ing)return {...base,intent:'ingredient',item:ing};
  const cara=caramelOrder(text,t,codes);if(cara)return {...base,...cara,batchKg:opts.batchKg||batch(t)||null};
  if(/elimde|elimizde|stok(ta|um)|elimdeki/.test(t)&&/ne yap|ne uret|hangi|neler|yapabil|urete/.test(t))return {...base,intent:'stock'};
  if(/referans|lab degeri|l\* ?a\*|renk esit|renge yaklas|rengine yaklas|renk eslestir/.test(t))return {...base,intent:'match'};
  if(/rakip|pazar|trend|sektor|haber|geri cagir|mevzuat degis|musteri bul/.test(t)&&!/\brenk|recete|tasarla/.test(t))return {...base,intent:'market'};
  const byCode=eOrder(text,t,codes);if(byCode)return {...base,...byCode};
  if(order(t,text))return {...base,intent:'design'};
  const tool=F?.guess(text);if(tool)return {...base,intent:'factory',...tool};
  const bad=trouble(t);if(bad)return {...base,intent:'trouble',trouble:bad,ph:n(t,LAB[0][1]),system:/\bo ?\/? ?w\b/.test(t)?'ow':/\bw ?\/? ?o\b/.test(t)?'wo':null,app:M.parse(text).app||null};
  const p=product(t);if(p)return {...base,intent:'product',product:p,batchKg:opts.batchKg||batch(t)||1};
  if(goals.length&&/\b(bu|recete|formul|urun)|dusur|azalt|artir|uzat/.test(t)&&!/icin|tasarla|uret/.test(t))return {...base,intent:'improve'};
  const colour=/reng|renk|boya|sarisi|mavisi|yesili|kirmizisi|turkuaz|gam arabik|gomalak|sellak|kaplama|muhurleme|yapismay?a? onle|meyve (?:tozu|suyu tozu)|puresi|posasi|pigment|mor|kirmizi|pembe|yesil|mavi|sari\b|turuncu|siyah|beyaz|kahve|cesni|baharat|parlat|aroma|esans|lezzet verici|ekstrak|ekstre|ozut|kolon|sprey|spray|toz\b|emulsiyon|karmin|pancar|havuc|spirulina|zerdecal|aspir|paprika|annatto|karoten|biksin|gardenya|murver|hibiskus|ispanak|klorofil|antosiyanin|kurkumin|lutein|likopen|monas[ck]us|monaskus/;
  if(!colour.test(t)&&!opts.family&&!named(text)){
   // A known code with nothing else to go on shows what that material is.
   const known=codes.length&&C.items.find(x=>codes.includes(String(x.code||'').toLowerCase().replace(/\(.*?\)/g,'').slice(1)));if(known)return {...base,intent:'ingredient',item:lookup(known)};
  }
  if(!colour.test(t)&&!opts.family&&!named(text))return {...base,intent:'unclear',say:'Hangi ürün veya sorun olduğunu anlayamadım.',choices:['Renklendirici','Çeşni','Aroma verici','Parlatıcı','Ekstraksiyon','Hazır ürün (sos, içecek, dondurma…)','Üretim sorunu']};
  return {...base,intent:'design'};
 }
 // A pigment, a fruit or a shade the formulator knows is subject enough (“monascus OS”, “şeftali WS”).
 function named(text){const b=M.parse(text);return b.named.length>0||!!b.fruit||!!b.shade}
 function batch(t){const m=/(\d+(?:[.,]\d+)?) ?(ton|kg|kilo|litre|lt|gram|gr|g)\b/.exec(t);if(!m)return null;const v=Number(m[1].replace(',','.'));return m[2]==='ton'?v*1000:/^g/.test(m[2])?v/1000:v}
 const scale=(p,kg)=>p.rows.map(r=>({...r,kg:kg*r.pct/100}));
 const api={TROUBLES,PRODUCTS,PRODUCT_LIST,GOALS,understand,caramelExtras,trouble:x=>trouble(fold(x)),lab:x=>lab(fold(x)),scale,format:f,LINE:L.LINE};
 if(node)module.exports=api;else root.CLSolver=api;
})(globalThis);
