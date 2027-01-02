'use strict';
// Generic food ingredient guide. Technical names only: no trade names, suppliers, prices or
// company recipes. Pilot ranges are trial starting points for the preparation itself, not
// permitted levels in food. The legal column is a reminder of what to verify, never an approval.
(function(root){
 const GROUPS={colour:'Renklendirici',carrier:'Taşıyıcı / dolgu',liquid:'Sıvı taşıyıcı / çözücü',acid:'Asitlik düzenleyici',
  emulsifier:'Emülgatör',thickener:'Kıvam / stabilizör',antioxidant:'Antioksidan',preservative:'Koruyucu',
  glaze:'Parlatıcı / kaplama',seasoning:'Çeşni bileşeni',aroma:'Aroma maddesi',aid:'Akış ve proses yardımcısı'};
 // eu: ok = AB listesinde katkı; food = gıda bileşeni; aroma = aroma verici preparat; substance = tek aroma maddesi veya bileşim; no = AB'de gıda katkısı olarak izinli değil; check = kimlik/kategori teyidi
 // id|name|code|phase|pH|max °C|pilot % (min-max)|eu|what it does|what to watch
 const RAW={
 colour:`
black_carrot|Siyah havuç antosiyanini|E163|water|2-5|95|5-60|ok|pH 3 civarında kırmızı, 4–5 arasında mor-pembe|pH 5 üzerinde solar ve maviye döner. Asitli üründe kullanın.
red_radish|Kırmızı turp antosiyanini|E163|water|2-4.5|90|5-60|ok|Parlak kırmızı-turuncu, asitli içecek ve şekerleme|Kükürtlü koku kalıntısını duyusal olarak denetleyin.
purple_potato|Mor tatlı patates antosiyanini|E163|water|2-5|95|5-60|ok|Pembe-kırmızı, ısıya görece dayanıklı|pH'a göre ton değişir.
red_cabbage|Kırmızı lahana antosiyanini|E163|water|2-8|85|5-60|ok|Asitte pembe, nötrde mavi-mor|Koku ve pH tamponu önemli.
grape_skin|Üzüm kabuğu ekstraktı|E163|water|2-4.5|85|5-60|ok|Bordo-mor ton|Sülfit alerjen beyanını ve proteinle çökelmeyi denetleyin.
hibiscus|Hibiskus ekstraktı|E163|water|2-4|80|5-60|ok|Canlı kırmızı ve ekşi tat|Tat etkisi ve ısı kaybı yüksektir.
elderberry|Mürver antosiyanini|E163|water|2-4.5|80|5-60|ok|Koyu kırmızı-mor|Isı ve askorbik asitle solma.
beet|Kırmızı pancar / betanin|E162|water|3-7|70|5-70|ok|Pembe-kırmızı, en dayanıklı olduğu yer pH 5 çevresi|Isı, ışık ve metal iyonu hızla soldurur. Isıl işlemden sonra ekleyin.
carmine|Karmin / karminik asit|E120|water|4-8|120|1-20|ok|Pembe-kırmızı, ısı ve ışığa çok dayanıklı|Karmin pH 4 altında çökebilir, karminik asit asitte turuncuya döner. Asitli ürün için aside dayanıklı form isteyin. Hayvansaldır, alerji beyanını doğrulayın.
spirulina|Spirulina / fikosiyanin|—|water|4.5-7.5|45|2-40|food|Doğal mavi|45 °C üstünde ve pH 4,5 altında çöker veya solar. En son ve soğuk ekleyin.
jagua|Jagua mavisi (genipin-glisin)|—|water|3-8|100|1-10|no|Isıya dayanıklı mavi|EFSA 2025 görüşü olumlu, ancak AB yetki kararı bulunamadı. Karar yayımlanmadan kullanmayın.
gardenia_blue|Gardenya mavisi|—|water|3-8|100|1-10|no|Isıya dayanıklı mavi, bazı Asya pazarlarında ve ABD'de|AB'de izinli katkı değildir. Türkiye için de resmî listeyi denetleyin.
gardenia_yellow|Gardenya sarısı (krosin)|—|water|3-8|90|1-10|no|Parlak sarı|AB'de izinli katkı değildir.
butterfly_pea|Kelebek sarmaşığı ekstraktı|—|water|3-8|80|1-20|no|pH'a göre mavi-mor|AB'de yeni gıda ve katkı durumunu doğrulamadan kullanmayın.
safflower|Aspir ekstraktı|—|water|3-8|95|2-40|food|Limon sarısı, suda berrak|Gıda bileşeni mi seçici ekstrakt mı olduğunu tedarikçiden isteyin.
curcumin|Kurkumin / zerdeçal|E100|oil|2.5-7|120|1-10|ok|Floresan parlak sarı|Işıkta hızla solar, alkalide kızarır. Suda çözünmez, taşıyıcı sistem ister.
lutein|Lutein|E161b|oil|2-8|90|1-40|ok|Sıcak altın sarısı|Oksijen ve ışık. Antioksidan ve kapalı ambalaj kullanın.
beta_carotene|Beta-karoten|E160a|oil|2-9|100|1-40|ok|Sarıdan turuncuya|Oksidasyon ve kristallenme. Emülsiyonda damlacık boyutu tonu değiştirir.
beta_carotene_cwd|Beta-karoten, suda dağılan form (CWD)|E160a|water|2.5-8|90|5-40|ok|Suya hafif bulutlu sarı-turuncu verir|Tozun taşıyıcısını (nişasta, gam, şeker) ve alerjenini belgeden okuyun. Klorlu su soldurur.
lutein_cwd|Lutein, suda dağılan form (CWS)|E161b|water|2.5-8|90|5-40|ok|Suya hafif bulutlu sıcak sarı verir|Serbest lutein mi ester mi olduğunu ve taşıyıcısını belgeden okuyun.
lycopene_cwd|Likopen, suda dağılan form (CWD)|E160d|water|2.5-8|90|5-40|ok|Suya bulutlu kırmızı verir|Yüksek basınç ve ısı tonu turuncuya kaydırır. Emülgatörünü belgeden okuyun.
paprika|Paprika ekstraktı (kapsantin)|E160c|oil|2-9|110|1-85|ok|Turuncu-kırmızı|Işık ve oksijen. Baharat notasını denetleyin.
annatto_bixin|Annatto biksin|E160b(i)|oil|2-9|110|1-60|ok|Yağda turuncu-sarı|Biksin ve norbiksin ayrı katkılardır, sınırları ayrıdır.
annatto_norbixin|Annatto norbiksin|E160b(ii)|water|6-10|110|1-20|ok|Peynir ve kaplamada turuncu|Asitte çöker. pH 5 altında özel form gerekir.
lycopene|Likopen|E160d|oil|2-8|100|1-30|ok|Domates kırmızısı|Kristal yapısı tonu belirler.
astax_none|Kantaksantin|E161g|oil|2-8|100|0-1|check|Kırmızı-turuncu|AB'de gıdada çok dar kapsamda izinlidir. Yeni üründe seçmeyin.
chlorophyll|Klorofil|E140|oil|5-8|70|1-60|ok|Zeytin yeşili|Asit ve ısıda kahverengileşir.
cu_chlorophyll|Bakır klorofil|E141(i)|oil|3-9|110|1-60|ok|Dayanıklı yeşil, yağ fazı|Bakır kompleksini ve serbest bakırı CoA ile doğrulayın.
chlorophyllin|Klorofilin (magnezyumlu, bakırsız)|E140(ii)|water|6-9|80|1-20|ok|Zeytine yakın yeşil, su fazı|pH 6 altında çöker ve kahverengileşir. Alkali çözeltide taşınır.
cu_chlorophyllin|Bakır klorofilin|E141(ii)|water|5-9|110|1-20|ok|Parlak mavimsi yeşil, su fazı|pH 5 altında çöker. Asitte dayanıklı özel form gerekir.
caramel_a|Sade karamel|E150a|water|2-9|150|10-100|ok|Açık kahverengi|Renk gücü düşüktür, doz yükselir.
caramel_c|Amonyak karamel|E150c|water|2-8|150|10-100|ok|Kırmızımsı kahve, bira ve sos|4-MEI ve THI şartnamesini denetleyin. Yük tipini ürünle eşleştirin.
caramel_d|Amonyum sülfit karamel|E150d|water|2-8|150|10-100|ok|Koyu kahve, kola|Sülfit ve 4-MEI denetimi.
burnt_sugar|Yanık şeker şurubu|—|water|2-8|150|10-100|food|Kahverengi ve karamel tadı|Renk amacıyla kullanıldığında sınıfını doğrulayın.
malt_extract|Kavrulmuş malt ekstraktı|—|water|3-8|140|10-100|food|Kahverengi, temiz etiket|Gluten beyanı.
vegetable_carbon|Bitkisel karbon|E153|dispersion|2-12|200|1-30|ok|Siyah-gri|ABD'de izinli değildir. Dispersiyon ve bulaşma kontrolü.
calcium_carbonate|Kalsiyum karbonat|E170|dispersion|7-12|200|5-60|ok|Beyazlatma ve opaklık|Asitte çözünür ve gaz çıkarır.
rice_starch|Pirinç nişastası|—|dispersion|3-9|95|5-60|food|Titanyumsuz beyazlatma|Kıvam artışı ve doz.
titanium_dioxide|Titanyum dioksit|E171|dispersion|2-12|200|0-60|no|Güçlü beyaz opaklık|AB'de 2022'den beri, Türkiye'de 2023 yönetmeliğiyle gıdada yasak. Yeni reçeteye koymayın.
iron_oxide|Demir oksitler|E172|dispersion|2-12|200|1-50|ok|Kırmızı, sarı, siyah|Ağır metal şartnamesi ve kategori.
riboflavin|Riboflavin|E101|dispersion|3-7|100|0.5-10|ok|Yeşilimsi sarı|Işıkta bozunur.
monascus|Kırmızı pirinç / Monascus|—|water|3-9|110|1-20|no|Kırmızı-mor|AB'de izinli renklendirici değildir. Sitrinin analizi ister.
tartrazine|Tartrazin|E102|water|2-9|150|1-100|ok|Sentetik limon sarısı|AB'de çocuklarda dikkat uyarısı gerektiren gruptadır.
sunset_yellow|Gün batımı sarısı|E110|water|2-9|150|1-100|ok|Sentetik turuncu|Uyarı ifadesi ve kategori sınırı.
allura_lake|Allura kırmızısı alüminyum lakı|E129|dispersion|3.5-9|150|1-40|ok|Yağda dağılan sentetik kırmızı|Uyarı ifadesi, kategori sınırı ve alüminyum sınırı.
allura_red|Allura kırmızısı|E129|water|2-9|150|1-100|ok|Sentetik kırmızı|Uyarı ifadesi ve kategori sınırı.
ponceau|Ponceau 4R|E124|water|2-9|150|1-100|ok|Sentetik kırmızı|Uyarı ifadesi. ABD'de izinli değildir.
carmoisine|Karmoisin|E122|water|2-9|150|1-100|ok|Sentetik bordo|Uyarı ifadesi. ABD'de izinli değildir.
brilliant_blue|Parlak mavi|E133|water|2-9|150|1-100|ok|Sentetik mavi|Kategori sınırı.
indigotine|İndigotin|E132|water|3-7|100|1-100|ok|Sentetik lacivert|Işık ve oksidana duyarlı.
lake|Alüminyum lak pigment|—|dispersion|4-9|150|5-40|check|Yağda ve kuru üründe renk|Alüminyum alımı ve ana boyanın sınırı birlikte denetlenir.
spinach|Ispanak ekstraktı|—|dispersion|5-8|70|5-50|food|Yeşil, renklendirici gıda|Nitrat ve ton kaybı.
black_carrot_powder|Siyah havuç tozu|—|water|2-5|95|5-100|food|Renklendirici gıda, asitte kırmızı, nötrde mor|Maltodekstrin taşıyıcıyı ve renk gücünü belgeden okuyun. Nem çeker.
beet_powder|Pancar tozu|—|water|3-7|70|5-100|food|Pembe, renklendirici gıda|Nem çeker, topaklanır.
tomato_col|Domates konsantresi|—|dispersion|3-5|100|5-100|food|Kırmızı-turuncu|Tat ve partikül etkisi.
black_carrot_juice|Konsantre siyah havuç suyu|—|water|2-5|90|5-80|food|Renklendirici gıda, pH 3 civarında kırmızı, 4–5 arasında mor-pembe|Seçici saflaştırılmışsa katkı sayılır. Üretim yöntemini yazılı isteyin.
red_cabbage_juice|Konsantre kırmızı lahana suyu|—|water|2-5|85|5-80|food|Renklendirici gıda, asitte morumsu pembe|Lahana kokusunu ve sülfür notasını duyusal denetleyin. Seçici saflaştırılmışsa katkı sayılır.
purple_potato_juice|Konsantre mor patates suyu|—|water|2-5|90|5-80|food|Renklendirici gıda, pembe-mor|Nişasta bulanıklığı ve sınıf beyanı.
radish_juice|Konsantre kırmızı turp suyu|—|water|2-4.5|85|5-80|food|Renklendirici gıda, parlak kırmızı|Kükürtlü koku ve sınıf beyanı.
beet_juice|Konsantre kırmızı pancar suyu|—|water|3-7|70|5-80|food|Renklendirici gıda, pembe-kırmızı|Isı ve ışıkta solar. Toprak tadını denetleyin.
carrot_juice|Konsantre turuncu havuç suyu|—|water|3-7.5|95|5-80|food|Renklendirici gıda, sarı-turuncu ve hafif bulanık|Karoten parçacıkları çökebilir, tadı hissedilir.
turmeric_root|Öğütülmüş zerdeçal kökü|—|dispersion|2.5-7|110|5-60|food|Renklendirici gıda, sıcak sarı|Işıkta solar. Kurşun ve tağşiş analizi isteyin.
pepper_ground|Öğütülmüş kırmızı biber|—|dispersion|2-9|100|5-60|food|Renklendirici gıda, turuncu-kırmızı|Aflatoksin/okratoksin ve mikrobiyal yük.
red_palm|Kırmızı palm yağı|—|oil|2-9|120|5-95|food|Doğal karotenli turuncu yağ|Oda sıcaklığında yarı katıdır. Palm beyanı ve tat etkisi.
cocoa|Alkalize kakao tozu|—|dispersion|5-8|150|5-60|food|Kahverengi ve kakao tadı|Çökme ve kadmiyum analizi.
spirulina_acid|Aside dayanıklı spirulina formu|—|water|2.8-7.5|60|2-40|check|Asitli üründe doğal mavi|Yalnız tedarikçinin belgelediği korumalı form (çoğunlukla karragenan kompleksi). Düz spirulina pH 4,6 civarında çöker. İçindeki katkıyı beyan edin. Karragenanlı asitli kullanım patentlidir, lisanslı ticari form alın.`,
 carrier:`
md10|Maltodekstrin DE 10–12|—|dry|3-8|180|5-98|food|Sprey kurutmada ana duvar maddesi, yapışmayı azaltır|Emülgatör değildir. Yağı tek başına tutmaz.
md18|Maltodekstrin DE 17–19|—|dry|3-8|170|5-80|food|Hızlı çözünür, düşük viskoziteli besleme|DE yükseldikçe nem çekme ve yapışma artar.
glucose_powder|Glukoz şurubu tozu DE 28–40|—|dry|3-8|160|5-60|food|Çözünürlük ve ağız hissi|Kurutucuda yapışkandır.
gum_arabic|Gam arabik|E414|water|3-8|120|5-35|ok|Hem taşıyıcı hem doğal emülgatör, renk ve aromayı korur|Yavaş hidrate olur, köpük yapar.
osa_starch|OSA nişastası|E1450|water|3-7|120|5-35|ok|Yağ yüklü beslemede güçlü duvar ve emülgatör|Etikette modifiye nişasta.
inulin|İnülin|—|dry|4-8|140|2-40|food|Lif ve taşıyıcı|Asit ve ısıda parçalanır.
resistant_dextrin|Dirençli dekstrin|—|dry|3-8|160|5-60|food|Lif kaynaklı, şekersiz taşıyıcı|Sindirim toleransı.
trehalose|Trehaloz|—|dry|3-8|140|5-40|food|Protein yapılı maviyi kurutmada korur|Kullanım ve etiket koşulları.
lactose|Laktoz|—|dry|3-8|150|5-60|food|Dolgu ve tatlılık|Süt alerjeni ve yapışma.
skim_milk|Yağsız süt tozu|—|dry|6-7.5|120|2-40|food|Süt gövdesi, emülsiyon desteği|Süt alerjeni.
whey_protein|Peynir altı suyu proteini|—|water|2-8|70|1-15|food|Yağ kapsülleme|Süt alerjeni, 70 °C üstünde jelleşir.
caseinate|Sodyum kazeinat|—|water|6-9|130|1-15|food|Çok iyi yağ tutar|Süt alerjeni, pH 5 altında çöker.
pea_protein|Bezelye proteini|—|water|6.5-9|90|1-15|food|Vegan kapsülleme ve parlatma|Tat ve düşük pH çözünürlüğü.
soy_protein|Soya proteini izolatı|—|water|6.5-9|90|1-15|food|Emülsiyon ve gövde|Soya alerjeni.
beta_cd|Beta-siklodekstrin|E459|dry|3-9|180|1-20|ok|Aroma ve acılık tutma|Kategori sınırı düşüktür.
dextrose|Dekstroz|—|dry|3-8|140|5-80|food|Tatlılık ve dolgu|Esmerleşme ve topaklanma.
sucrose|Şeker / pudra şekeri|—|dry|3-9|160|5-96|food|Dolgu ve tat|Nem ve şeker beyanı.
isomalt|İzomalt|E953|dry|3-9|160|10-90|ok|Şekersiz, az nem çeker|Laksatif uyarı.
tapioca_dextrin|Tapyoka dekstrini|—|water|3-8|150|5-40|food|Film ve parlaklık|Viskoziteyi tedarikçi tablosuyla kurun.
rice_flour|Pirinç unu|—|dry|3-9|180|1-60|food|Çeşnide dolgu, glutensiz|Ağızda kumluluk.
corn_starch|Mısır nişastası|—|dry|3-9|95|1-60|food|Dolgu ve akış|Nem ve kıvam.
polydextrose|Polidekstroz|E1200|dry|2.5-7|160|5-60|ok|Az kalorili gövde|Laksatif etki ve beyan.`,
 liquid:`
water|Arıtılmış su|—|water|—|100|0-95|food|Ana çözücü|Mikrobiyoloji ve sertlik.
glycerin|Gliserin|E422|water|3-9|180|5-85|ok|Suyu bağlar, akışkanlık ve donma direnci|Tatlılık ve etiket.
mpg|Propilen glikol|E1520|water|3-9|150|2-98|ok|Zor çözünen aroma ve renk için çözücü|Nihai gıdada düşük üst sınır. Taşınan miktarı hesaplayın.
sorbitol|Sorbitol şurubu %70|E420|water|3-9|150|5-70|ok|Nem tutucu, kristallenmeyi azaltır|Laksatif uyarı.
glucose_syrup|Glukoz şurubu|—|water|3-7|140|5-80|food|Kuru madde ve gövde|Viskozite.
invert_syrup|İnvert şurup|—|water|3-7|110|5-70|food|Su aktivitesini düşürür|Esmerleşme.
ethanol|Gıda sınıfı etanol|—|water|—|78|0-90|food|Çözücü ve hızlı kuruma|Yanıcıdır. Uygun alan, havalandırma ve helal beklentisi.
ipa|İzopropil alkol|—|water|—|82|0-90|check|Parlatıcıda hızlı kuruma, bazı ekstraksiyonlar|Yanıcıdır. Kullanım ve kalıntı koşulunu mevzuattan doğrulayın.
sunflower|Ayçiçek yağı|—|oil|—|180|5-98|food|Yağ fazı taşıyıcısı|Oksidasyona yatkın.
ho_sunflower|Yüksek oleik ayçiçek yağı|—|oil|—|190|5-98|food|Oksidasyona daha dayanıklı yağ|Maliyet.
mct|MCT yağı|—|oil|—|180|3-98|food|Nötr, akışkan, okside olmaz|Kaynak ve etiket.
rapeseed|Kanola yağı|—|oil|—|180|5-98|food|Düşük bulanma noktalı taşıyıcı|Koku kararlılığı.
palm_olein|Palm olein|—|oil|—|190|5-98|food|Isıya dayanıklı yağ|Soğukta bulanır, sürdürülebilirlik belgesi.
cocoa_butter|Kakao yağı|—|oil|—|120|5-95|food|Çikolata ve kaplamada taşıyıcı yağ|28–32 °C’de temperlenmezse beyazlar.
coconut|Hindistan cevizi yağı|—|oil|—|180|5-95|food|Parlatma ve hızlı donma|25 °C civarında katılaşır.
triacetin|Triasetin|E1518|oil|—|150|1-98|ok|Aroma çözücüsü, film plastikleştirici|Kategori sınırı.`,
 acid:`
citric|Sitrik asit|E330|water|2-6|150|0.1-10|ok|pH düşürür, metal bağlar|Fazlası ekşi tat ve pigment tonunu değiştirir.
na_citrate|Trisodyum sitrat|E331|water|3-8|150|0.1-5|ok|pH'ı sabit tutan tampon|Sodyum katkısı.
lactic|Laktik asit|E270|water|2-6|120|0.1-10|ok|Yumuşak ekşilik, süt ve sos|Sıvı formun derişimini doğrulayın.
malic|Malik asit|E296|water|2-6|130|0.1-10|ok|Meyvemsi uzun ekşilik|Kısa sürede nem çeker.
tartaric|Tartarik asit|E334|water|2-6|150|0.1-5|ok|Üzüm tipi keskin ekşilik|Potasyumla kristal çöker.
acetic|Asetik asit / sirke|E260|water|2-6|100|0.1-10|ok|Sos ve çeşnide ekşilik, koruma desteği|Uçucudur, koku.
na_diacetate|Sodyum diasetat|E262|dry|4-6|150|0.1-10|ok|Toz sirke notası, küf direnci|Keskin koku.
phosphoric|Fosforik asit|E338|water|1.5-6|150|0.05-3|ok|Kolada güçlü asit|Kategori sınırı ve fosfat.
fumaric|Fumarik asit|E297|dry|2-6|150|0.1-3|ok|Nem çekmeyen toz asit|Soğuk suda zor çözünür.
adipic|Adipik asit|E355|dry|2-6|150|0.1-3|ok|Uzun süren hafif ekşilik|Dar kategori izni.
gdl|Glukono-delta-lakton|E575|dry|3-7|120|0.1-3|ok|Yavaş asit salar|Süre ve sıcaklığa bağlı.
koh|Potasyum hidroksit|E525|water|7-13|100|0.05-5|ok|Norbiksin ve klorofilin çözme, pH yükseltme|Aşındırıcı. Koruyucu donanım ve yavaş ilave.
naoh|Sodyum hidroksit|E524|water|7-13|100|0.05-5|ok|Güçlü pH yükseltici|Aşındırıcı ve ısı açığa çıkarır.
k_carbonate|Potasyum karbonat|E501|water|7-11|120|0.1-5|ok|Ilımlı alkali tampon|Asitle gaz çıkarır.
na_bicarbonate|Sodyum bikarbonat|E500|dry|7-9|60|0.1-5|ok|Hafif alkali|Gaz çıkışı ve sodyum.
ca_hydroxide|Kalsiyum hidroksit|E526|dispersion|9-12.5|100|0.05-2|ok|Alkali ve kalsiyum kaynağı|Karbonat çökeltisi.
ammonia|Amonyum hidroksit|E527|water|8-12|40|0.05-3|ok|Karmin çözme ve E150c/d prosesi|Zehirli buhar. Yalnız kapalı ve havalandırmalı tesis.
na_phosphate|Sodyum fosfatlar|E339|water|4-9|150|0.05-2|ok|Mavi ve protein için tampon|Fosfat sınırı.
k_citrate|Potasyum sitrat|E332|water|4-8|150|0.1-5|ok|Sodyumsuz tampon|Acı tat.
ca_lactate|Kalsiyum laktat|E327|dry|5-8|150|0.1-5|ok|Toz laktik nota ve doku|Protein çökmesi.
lemon_juice|Konsantre limon suyu|—|water|2-5|100|0.2-10|food|E kodu olmadan pH düşürür|Asit oranı lota göre değişir, pH ile dozlayın.`,
 emulsifier:`
lecithin_sf|Ayçiçek lesitini (HLB ≈4–8)|E322|oil|3-9|120|0.2-3|ok|Temiz etiketli yardımcı emülgatör, toz ıslatma|Tek başına su-yağ tutmaya çoğu kez yetmez.
lecithin_soy|Soya lesitini (HLB ≈4–8)|E322|oil|3-9|120|0.2-3|ok|Çikolata ve yağda akış|Soya alerjeni.
ps80|Polisorbat 80 (HLB ≈15)|E433|water|3-9|110|0.5-95|ok|Yağda çözünen rengi suda berrak dağıtır|Kategori sınırı. Taşınan miktarı hesaplayın.
ps60|Polisorbat 60 (HLB ≈15)|E435|water|3-9|110|0.5-20|ok|Krema ve unlu mamul emülsiyonu|Kategori sınırı.
ps20|Polisorbat 20 (HLB ≈17)|E432|water|3-9|110|0.5-20|ok|Aroma çözündürme|Kategori sınırı ve tat.
sucrose_ester|Sukroz yağ asidi esterleri (HLB 1–16)|E473|water|4-9|120|0.5-10|ok|Polisorbatsız O/W emülsiyon, ince kristal|HLB sınıfını seçin. pH 4 altında zayıflar.
quillaja|Quillaja saponini|E999|water|3-8|100|0.2-5|ok|Doğal kaynaklı berrak emülsiyon|AB'de çok dar kategori, içecek ağırlıklı.
pgpr|PGPR (HLB ≈1,5–3)|E476|oil|3-9|120|1-10|ok|Suyu yağ içinde küçük damla halinde tutar|Dar kategori ve üst sınır. Taşınan miktarı hesaplayın.
mdg|Mono ve digliseritler (HLB ≈3–5)|E471|oil|3-9|120|0.3-5|ok|Yağ fazında yapı ve çökme önleme|60–70 °C'de eritilir. Kaynağı helal/vegan açısından sorun.
citrem|CITREM|E472c|oil|3-7|120|0.3-5|ok|Asitli emülsiyon, lesitin alternatifi|Nötralizasyon derecesi.
datem|DATEM|E472e|water|4-7|110|0.2-3|ok|Unlu mamul ve kremalı ürün|Hafif asidik tat.
lactem|LACTEM|E472b|oil|3-7|100|0.3-5|ok|Çırpılabilen kremalar|Isıda parçalanır.
pge|Poligliserol esterleri|E475|oil|3-9|120|0.3-5|ok|Polisorbatsız emülsiyon ve kristal kontrolü|HLB geniş aralıktadır.
sorbitan60|Sorbitan monostearat (HLB ≈4,7)|E491|oil|3-9|120|0.3-5|ok|Polisorbatla eşli kullanım|Grup sınırı.
ssl|Sodyum stearoil laktilat|E481|water|4-8|110|0.2-3|ok|Protein-nişasta etkileşimi|Kategori sınırı.
ap442|Amonyum fosfatidler|E442|oil|3-9|120|0.2-2|ok|Çikolatada soya içermeyen akış|Dar kategori.
saib|SAIB|E444|oil|2-8|120|0.5-10|ok|İçecek emülsiyonunda yoğunluk dengeleyici|Dar kategori.
ester_gum|Gliserol ağaç reçine esteri|E445|oil|2-8|120|0.5-10|ok|İçecek emülsiyonunda ağırlaştırıcı|Dar kategori.`,
 thickener:`
xanthan|Ksantan gam|E415|water|2-10|120|0.05-0.8|ok|Çökmeyi önleyen askı gücü|Topaklanmaması için kuru ön karışım.
guar|Guar gam|E412|water|4-10|90|0.05-1|ok|Ekonomik kıvam|Asit ve ısıda incelir.
lbg|Keçiboynuzu gamı|E410|water|4-10|120|0.05-1|ok|Ksantanla jel|80 °C hidrasyon.
cmc|Karboksimetil selüloz|E466|water|4-9|120|0.05-1|ok|Berrak kıvam|Asitte incelir.
pectin|Pektin|E440|water|2.5-4.5|110|0.1-3|ok|Asitli ürün jel ve stabilite|Tip ve kalsiyum seçimi.
gellan|Gellan gam|E418|water|3-8|120|0.01-0.5|ok|Çok düşük dozda askıda tutma|İyon ve soğuma hızı.
carrageenan|Karragenan|E407|water|4.5-9|110|0.05-1|ok|Süt sistemlerinde stabilite|Asit ve ısı birlikte parçalar.
alginate|Sodyum aljinat|E401|water|4.5-9|90|0.1-3|ok|Kalsiyumla ısısız jel|Sert suda topaklanır.
hpmc|HPMC|E464|water|3-11|120|0.2-10|ok|Vegan film ve kaplama|Isınınca jelleşir, soğukta çözünür.
hpc|Hidroksipropil selüloz|E463|water|3-9|100|0.5-10|ok|Alkolde ve suda çözünen parlak film|Kategori.
mod_starch|Modifiye nişasta (çapraz bağlı)|E1442|water|3-8|120|0.5-8|ok|Sos kıvamı, ısı ve asit direnci|Pişirme derecesi.
gelatin|Jelatin|—|water|4-9|60|0.5-10|food|Jel ve kapsül|Hayvansal kaynak, helal.
mcc|Mikrokristalin selüloz|E460|dispersion|3-10|140|0.3-5|ok|Askıda tutma ve dolgu|Yüksek kesme ister.`,
 antioxidant:`
toco_mix|Karışık tokoferoller|E306|oil|—|150|0.05-2|ok|Yağ fazında renk ve kokuyu korur|Aktif oranını taşıyıcıdan ayırın.
ascorbic|Askorbik asit|E300|water|2-6|80|0.05-3|ok|Oksijen tutar, pancar ve karotende yararlı|Antosiyaninin solmasını hızlandırabilir.
na_ascorbate|Sodyum askorbat|E301|water|5-8|80|0.05-3|ok|Nötr pH'ta oksijen tutucu|Sodyum.
asc_palmitate|Askorbil palmitat|E304|oil|—|100|0.01-0.5|ok|Tokoferolle birlikte güçlü etki|Yağda ısıtarak çözün.
rosemary|Biberiye ekstraktı|E392|oil|—|170|0.05-2|ok|Doğal algılı antioksidan|Koku ve kategori sınırı.
edta|Kalsiyum disodyum EDTA|E385|water|3-8|120|0.001-0.05|ok|Metal kaynaklı solmayı durdurur|Çok dar kategori.`,
 preservative:`
k_sorbate|Potasyum sorbat|E202|water|2.5-6|100|0.05-0.2|ok|Küf ve mayaya karşı|pH 6 üstünde etkisizdir. Kategori sınırı.
na_benzoate|Sodyum benzoat|E211|water|2.5-4.5|100|0.05-0.2|ok|Asitli üründe etkili|Askorbik asitle birlikte benzen riski.
nisin|Nisin|E234|water|3-6.5|110|0.001-0.05|ok|Gram pozitif bakterilere karşı|Dar kategori.`,
 glaze:`
carnauba|Karnauba mumu (82–86 °C erir)|E903|oil|—|120|1-12|ok|Sert ve yüksek parlaklık|Fazlası beyaz leke ve mumsu his.
beeswax|Balmumu (62–65 °C erir)|E901|oil|—|100|1-12|ok|Esnek film, yapışmayı azaltır|Vegan değildir.
candelilla|Kandelila mumu (68–73 °C erir)|E902|oil|—|110|1-12|ok|Balmumuna vegan seçenek|Kırılgan film.
shellac|Şellak|E904|dispersion|—|60|5-35|ok|Çok parlak, nem bariyeri|Suda çözünmez, alkolde veya alkali suda çözünür. Böcek kaynaklıdır, vegan değildir. Alkol çözeltisi yanıcıdır.
mc_wax|Mikrokristalin mum|E905|oil|—|110|0.5-10|ok|Esnek film|Dar kategori.
pullulan|Pullulan|E1204|water|3-8|120|1-15|check|Suda berrak vegan film|AB kategori izni dardır.
acetylated_mg|Asetillenmiş monogliserit|E472a|oil|—|120|5-90|ok|Şeffaf esnek kaplama|Tat ve oksidasyon.
hard_fat|Tam hidrojene bitkisel yağ|—|oil|—|120|0.5-10|food|Kristal yapıyı sıkılaştırır|Bulutlanma ve etiket.
gum_solution|Gam arabik çözeltisi %40–50|E414|water|3-7|80|50-100|ok|Drajede ilk astar, yağ geçişini keser|Mikrobiyolojik koruma.`,
 seasoning:`
salt|Tuz|—|dry|—|200|1-98|food|Tat taşıyıcısı|Son üründe tuz beyanı.
kcl|Potasyum klorür|E508|dry|—|200|1-20|ok|Sodyum azaltma|Metalik acılık, maskeleme.
msg|Monosodyum glutamat|E621|dry|4-8|150|1-25|ok|Umami|Toplam glutamat sınırı ve müşteri talebi.
ig|Disodyum 5'-ribonükleotit (I+G)|E635|dry|4-8|120|0.05-1.5|ok|MSG ile güçlü sinerji|Düşük doz, iyi dağıtım.
yeast_extract|Maya ekstraktı|—|dry|4-7|140|1-30|food|Temiz etiketli umami|Gluten ve tuz içeriği.
hvp|Hidrolize bitkisel protein|—|dry|4-7|140|1-20|food|Et suyu gövdesi|Soya/buğday alerjeni, 3-MCPD.
garlic|Sarımsak tozu|—|dry|—|120|1-20|food|Temel aroma|Sülfit ve mikrobiyal yük.
onion|Soğan tozu|—|dry|—|120|1-25|food|Tatlı-kavruk gövde|Topaklanma.
tomato|Domates tozu|—|dry|—|110|2-35|food|Umami, asit ve renk|Çok nem çeker.
paprika_sweet|Tatlı toz biber|—|dry|—|110|1-40|food|Renk ve gövde|Aflatoksin/okratoksin analizi.
chili|Acı toz biber|—|dry|—|110|0.2-15|food|Acılık|Acılık birimini standartlayın.
black_pepper|Karabiber|—|dry|—|120|0.5-15|food|Keskin baharat|Salmonella ve sterilizasyon.
cumin|Kimyon|—|dry|—|120|0.5-20|food|Köfte ve etnik nota|Baskınlık.
coriander|Kişniş|—|dry|—|120|0.5-20|food|Narenciye-baharat dengesi|Lot farkı.
turmeric_sp|Zerdeçal tozu|—|dry|—|120|0.2-10|food|Sarı renk ve gövde|Leke ve kurşun analizi.
oregano|Kekik (toz/kırık)|—|dry|—|120|0.5-20|food|Akdeniz notası|Tağşiş analizi.
parsley|Maydanoz (kuru)|—|dry|—|100|0.2-5|food|Görsel yeşil|Işıkta sararır.
mustard|Hardal tozu|—|dry|—|100|0.5-10|food|Keskinlik, sosta emülsiyon|Hardal alerjeni.
celery|Kereviz tohumu|—|dry|—|120|0.1-3|food|Et suyu notası|Kereviz alerjeni.
ginger|Zencefil|—|dry|—|120|0.2-8|food|Sıcak keskinlik|Lot farkı.
cinnamon|Tarçın|—|dry|—|120|0.1-5|food|Tatlı baharat|Kumarin sınırı.
clove|Karanfil|—|dry|—|120|0.05-1|food|Et ve sucukta derinlik|Çok baskındır.
allspice|Yenibahar|—|dry|—|120|0.1-5|food|Köfte ve sucuk|Baskınlık.
fenugreek|Çemen|—|dry|—|120|0.5-20|food|Pastırma ve köri notası|Yer fıstığı ailesiyle çapraz tepki.
sumac|Sumak|—|dry|—|100|1-20|food|Ekşi-kırmızı|Tuz ve boya tağşişi.
cheese|Peynir tozu|—|dry|—|110|5-50|food|Peynir gövdesi|Süt alerjeni, yağ oksidasyonu.
whey|Peynir altı suyu tozu|—|dry|—|110|2-35|food|Süt gövdesi, dolgu|Süt alerjeni.
sour_cream|Ekşi krema tozu|—|dry|—|110|2-35|food|Kremsi ekşilik|Süt alerjeni.
vinegar_powder|Sirke tozu|—|dry|—|110|1-15|food|Kuru ekşilik|Taşıyıcısı ve nem.
lemon_powder|Limon tozu|—|dry|—|100|0.5-15|food|Narenciye ekşiliği|Taşıyıcı oranı.
soy_powder|Soya sosu tozu|—|dry|—|120|1-20|food|Fermente umami|Soya ve buğday alerjeni.
mushroom|Mantar tozu|—|dry|—|120|0.5-10|food|Doğal umami|Mikrobiyal yük.
peanut|Yağı azaltılmış yer fıstığı unu|—|dry|—|150|2-40|food|Kavrulmuş fıstık gövdesi|Yer fıstığı alerjeni ve aflatoksin analizi.
honey_powder|Bal tozu|—|dry|—|100|1-15|food|Tatlı yuvarlaklık|Taşıyıcı ve nem.
smoke|Duman aroması|—|dry|—|120|0.05-3|check|Izgara notası|AB'de birçok birincil duman ürünü yetkisini yitirdi. Kaynağın güncel iznini isteyin.
flavour|Aroma verici (belgeli)|—|dry|—|120|0.1-5|check|Hedef profili tamamlar|Aroma bildirimi, alerjen ve taşıyıcı.
capsicum_or|Kapsikum oleoresini|—|oil|—|120|0.02-2|food|Standart acılık|Tahriş edici. Taşıyıcıyla ön karışım.
pepper_or|Karabiber oleoresini|—|oil|—|120|0.02-2|food|Mikrobiyal yükü düşük baharat|Taşıyıcıya yedirin.
paprika_smoked|Füme toz biber|—|dry|—|110|1-60|food|Tütsü tadı ve kırmızı renk|Polisiklik aromatik hidrokarbon (PAH) ve okratoksin analizi.
salt_smoked|Füme tuz|—|dry|—|200|1-60|food|Tütsü tadı ve tuz|Gerçek dumanla tütsülendiğini ve PAH analizini belgeyle isteyin.`,
 aroma:`
vanillin|Vanilin|—|dry|3-8|120|0.1-15|substance|Vanilyanın ana koku maddesi|Demirle morarır. Sentetik olanı “doğal” yazılamaz.
ethyl_vanillin|Etil vanilin|—|dry|3-8|120|0.1-12|substance|Vanilinden daha güçlü vanilya notası|Doğada bulunmaz, “doğal” yazılamaz.
ethyl_maltol|Etil maltol|—|dry|3-8|120|0.1-5|substance|Pamuk şekeri ve karamel tatlılığı|Demirle kırmızıya döner.
furaneol|Furaneol (DMHF)|—|dry|3-7|60|0.05-4|substance|Pişmiş çilek ve karamel notası|Oksijen ve demirle kararır. Soğukta, azot altında saklayın.
raspberry_ketone|Ahududu ketonu|—|dry|3-8|100|0.1-4|substance|Ahududunun ana koku maddesi|Soğukta kristalleşebilir.
methyl_cinnamate|Metil sinamat|—|dry|3-8|100|0.02-1|substance|Olgun çilek ve hafif tarçın notası|Az miktarı yeter, fazlası parfüm gibi kokar.
acetoin|Asetoin|—|dry|3-8|60|0.1-6|substance|Tereyağı ve krema notası|Beklerken katılaşır, 40 °C’de erir. Buharını solumayın.
ethyl_butyrate|Etil bütirat|—|oil|3-7|40|0.05-4|substance|Sulu, olgun meyve notası|Çok uçucu ve yanıcıdır. Kabı hemen kapatın.
ethyl_hexanoate|Etil hekzanoat|—|oil|3-7|45|0.05-3|substance|Çilek, ananas ve elma notası|Uçucudur, sıcakta kaybolur.
isoamyl_acetate|İzoamil asetat|—|oil|3-7|40|0.1-10|substance|Muzun ana koku maddesi|Yanıcıdır. Kabı hemen kapatın.
ethyl_2mb|Etil 2-metilbütirat|—|oil|3-7|40|0.05-3|substance|Taze yeşil elma notası|Uçucudur, sıcakta kaybolur.
hexyl_acetate|Hekzil asetat|—|oil|3-7|45|0.05-4|substance|Elma ve armut kabuğu notası|Uçucudur, sıcakta kaybolur.
allyl_hexanoate|Allil hekzanoat|—|oil|3-7|45|0.05-3|substance|Ananasın ana koku maddesi|Serbest allil alkol sınırı için analiz isteyin.
cis3_hexenol|cis-3-Hekzenol|—|oil|3-8|50|0.02-2|substance|Yeni kesilmiş çim, tazelik|Fazlası yeşil ve ham tat verir.
g_decalactone|gama-Dekalakton|—|oil|3-7|90|0.02-3|substance|Şeftali ve krema notası|Ağızda uzun kalır, fazlası sabunsudur.
g_undecalactone|gama-Undekalakton|—|oil|3-7|90|0.02-2|substance|Şeftali kabuğu notası|Ağızda uzun kalır, fazlası sabunsudur.
g_nonalactone|gama-Nonalakton|—|oil|3-7|90|0.02-4|substance|Hindistan cevizi notası|Ağızda uzun kalır, fazlası sabunsudur.
d_decalactone|delta-Dekalakton|—|oil|3-7|90|0.02-2|substance|Süt kreması ve tereyağı notası|Ağızda uzun kalır.
linalool|Linalol|—|oil|4-8|60|0.02-2|substance|Çiçeksi, bergamot notası|Havayla bozulur, peroksit analizi isteyin.
eugenol|Öjenol|—|oil|3-8|90|0.01-1|substance|Karanfil ve baharat sıcaklığı|Çok güçlüdür, ağzı uyuşturur.
benzaldehyde|Benzaldehit|—|oil|3-8|60|0.02-8|substance|Acı badem ve vişne notası|Havayla benzoik aside döner. Cildi ve gözü tahriş eder.
b_ionone|beta-İyonon|—|oil|3-8|70|0.005-0.5|substance|Ahududu ve menekşe notası|Çok güçlüdür, fazlası sabun gibi kokar.
methyl_anthranilate|Metil antranilat|—|oil|3-8|70|0.05-3|substance|Mor üzüm notası|Vanilin ve aldehitlerle birleşip renk verir.
orange_oil|Portakal uçucu yağı (soğuk sıkım)|—|oil|3-7|40|0.1-75|aroma|Taze portakal kabuğu kokusu|Havayla çabuk acır, yanıcıdır. Azotla saklayın.
orange_tf|Terpensiz portakal yağı|—|oil|3-7|60|0.05-5|aroma|Berrak içecek için yoğun portakal kokusu|Kat sayısı lota göre değişir, dozu analize göre verin.
mandarin_oil|Mandalina uçucu yağı (soğuk sıkım)|—|oil|3-7|40|0.1-75|aroma|Tatlı, taze mandalina kabuğu kokusu|Havayla çabuk acır, yanıcıdır. Azotla saklayın.
mandarin_tf|Terpensiz mandalina yağı|—|oil|3-7|60|0.05-5|aroma|Berrak içecek için yoğun mandalina kokusu|Kat sayısı lota göre değişir, dozu analize göre verin.
lemon_oil|Limon uçucu yağı (soğuk sıkım)|—|oil|3-7|40|0.1-75|aroma|Taze limon kabuğu kokusu|Sitral asitte bozulur. Azotla saklayın.
lemon_tf|Terpensiz limon yağı|—|oil|3-7|60|0.05-5|aroma|Berrak içecek için yoğun limon kokusu|Kat sayısı lota göre değişir, dozu analize göre verin.
bergamot_oil|Bergamot uçucu yağı|—|oil|3-7|40|0.1-75|aroma|Çay ve tatlıda çiçeksi narenciye|Furokumarinsiz (bergaptensiz) tip isteyin.
mint_oil|Nane uçucu yağı|—|oil|3-8|50|0.1-75|aroma|Serin nane kokusu|Pulegon ve mentofuran analizi isteyin.
cinnamon_oil|Tarçın kabuğu uçucu yağı|—|oil|3-8|60|0.05-75|aroma|Sıcak, tatlı tarçın kokusu|Cildi yakar. Kumarin analizi isteyin.
clove_oil|Karanfil uçucu yağı|—|oil|3-8|70|0.02-75|aroma|Yoğun karanfil sıcaklığı|Çok güçlüdür, ağzı uyuşturur.
oregano_oil|Kekik uçucu yağı|—|oil|3-8|60|0.05-75|aroma|Keskin Akdeniz kekiği kokusu|Cildi tahriş eder, lotlar çok değişir.
garlic_oil|Sarımsak uçucu yağı|—|oil|3-8|60|0.02-75|aroma|Pişmiş sarımsak kokusu|Kokusu hatta kalır. Ayrı hat planlayın.
onion_oil|Soğan uçucu yağı|—|oil|3-8|60|0.02-75|aroma|Kavrulmuş soğan kokusu|Kokusu hatta kalır. Ayrı hat planlayın.
anise_oil|Anason uçucu yağı|—|oil|3-8|60|0.05-75|aroma|Tatlı anason kokusu|20 °C altında katılaşabilir. Estragol analizi isteyin.
aroma_ws|Aroma konsantresi (suda çözünen, belgeli)|—|water|3-8|50|1-60|substance|İstenen tadın hazır, yoğun bileşimi|Taşıyıcısını, alerjenini ve önerilen dozunu belgeyle alın.
aroma_os|Aroma konsantresi (yağda çözünen, belgeli)|—|oil|3-8|60|0.5-60|substance|İstenen tadın hazır, yoğun bileşimi|Taşıyıcısını, alerjenini ve önerilen dozunu belgeyle alın.
aroma_nat|Doğal aroma preparatı (aynı kaynaktan, yağda)|—|oil|3-8|60|0.5-60|aroma|Adı geçen bitkiden elde edilmiş doğal koku|Kaynak ve %95 kuralı için belge isteyin.
fruit_essence|Meyve suyu aroması (buhardan kazanılmış)|—|water|2.5-5|30|1-70|aroma|Meyvenin kendi uçucu kokusu|Donmadan 0–4 °C’de saklayın, çok çabuk kaybolur.
fruit_puree|Meyve püresi konsantresi (aynı meyve, ≈30 °Bx)|—|water|2.5-5|95|5-80|food|Lifli meyvenin tadı ve gövdesi|Çekirdek parçası, küf ve mikrobiyoloji.
pepper_conc|Kırmızı biber konsantresi (salça kıvamında)|—|water|3.8-5.5|95|5-80|food|Biber tadı, kırmızı renk ve gövde|Küf sayımı, aflatoksin ve pestisit.
pepper_pulp|Kırmızı biber posası (öğütülmüş)|—|water|3.8-6|95|5-80|food|Lif, hacim ve kıvam|Oleoresin alınmış posada çözücü kalıntısı analizi isteyin.
fruit_conc|Meyve suyu konsantresi (aynı meyve, ≈65 °Bx)|—|water|2.5-5|90|5-80|food|Meyvenin tadı, ekşiliği ve gövdesi|Şeker beyanı ve mikrobiyoloji.
vanilla_bean|Vanilya çubuğu (kesilmiş veya öğütülmüş)|—|dispersion|—|60|1-20|food|Gerçek vanilya kokusu ve benek|Vanilin oranı hasada göre değişir. Nem ve küf analizi.
herb_dry|Kurutulmuş aromatik bitki (kesilmiş)|—|dispersion|—|60|5-30|food|Kokunun ve tadın doğal kaynağı|Pestisit, ağır metal ve küf analizi. Türünü botanik adıyla isteyin.
process_flavour|Isıl işlem aroması (et, tavuk, kavrulmuş)|—|dry|4-8|140|2-50|aroma|Pişmiş et ve kavrulma karakteri|Ham madde kaynağı helal, vegan ve alerjen beyanını belirler.`,
 aid:`
silica|Silisyum dioksit|E551|dry|3-9|200|0.2-3|ok|Topaklanmayı önler, sıvıyı emer|Kategori sınırı ve tozuma.
tcp|Trikalsiyum fosfat|E341|dry|5-9|200|0.2-3|ok|Akış yardımcısı|Kategori sınırı.
mg_stearate|Yağ asidi magnezyum tuzu|E470b|dry|—|150|0.1-1|ok|Kaydırıcı ve yüzey kaplama|Fazlası ıslanmayı bozar.
pectinase|Pektinaz enzimi|—|water|3.5-5|50|0.01-0.2|check|Bitki hücresini açar, filtrasyonu hızlandırır|TDS koşulu ve inaktivasyon.
antifoam|Gıda sınıfı köpük kesici|E900|dispersion|3-9|120|0.001-0.01|ok|Evaporatörde köpüğü keser|Kategori sınırı ve kalıntı.
diatomite|Filtre yardımcısı (diatomit/perlit)|—|dispersion|2-10|100|0.2-3|check|Berrak filtrasyon|Toz soluma riski ve yatak kontrolü.
activated_carbon|Aktif karbon|—|dispersion|2-10|100|0.1-2|check|Koku ve istenmeyen renk alma|Pigmenti de tutar. Önce küçük deneme.`
 };
 const range=s=>{const m=/^(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)$/.exec(s);return m?[Number(m[1]),Number(m[2])]:null};
 const items=[],byId=new Map();
 for(const [group,text] of Object.entries(RAW))for(const line of text.trim().split('\n')){
  const p=line.split('|');
  if(p.length!==10)throw Error('Katalog satırı bozuk: '+line);
  const [id,name,code,phase,ph,heat,pilot,eu,role,watch]=p;
  if(byId.has(id))throw Error('Yinelenen madde: '+id);
  const row=Object.freeze({id,name,code:code==='—'?null:code,group,phase,ph:range(ph),maxC:Number(heat),pilot:range(pilot),eu,role,watch});
  items.push(row);byId.set(id,row);
 }
 Object.freeze(items);
 const EU={ok:'AB katkı listesinde · kategori ve sınırı doğrulayın',food:'Gıda bileşeni · beyan ve alerjeni doğrulayın',
  no:'AB’de izinli gıda katkısı değil · Türkiye için resmî eki doğrulayın',check:'Kimlik ve izin durumu ayrıca doğrulanmalı',
  aroma:'Aroma verici preparat · AB 1334/2008 ve ürün sınırlarını doğrulayın',substance:'Aroma maddesi · AB birlik listesindeki (872/2012) saflık ve kullanım koşulunu doğrulayın'};
 const fold=s=>String(s||'').toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('ı','i');
 // Turkish softens a final consonant before a suffix: fıstık → fıstığı, yoğurt → yoğurdu. Word patterns look for the stem.
 const SOFT=[[/fistig/g,'fistik'],[/yogurd/g,'yogurt'],[/sucug/g,'sucuk'],[/tavug/g,'tavuk'],[/ekmeg/g,'ekmek'],[/cileg/g,'cilek'],[/ketcab/g,'ketcap'],[/bulanig/g,'bulanik'],[/\bsut(?:u|un|um|ume|umu|umun|e)\b/g,'sut'],
  // What phone dictation and quick typing make of trade words.
  [/ekstra ?(?:aksiyon|ksiyon|siyon)|ekstrasyon|ekstraksyon|extraction|ekstrakson/g,'ekstraksiyon'],[/\b(?:sprey|spray|spre) ?(?:drive|draye?r|dray|dry|drayir|dryer)\b/g,'sprey dryer'],[/\bcesme(?=si\b|ler|leri|lik|$| )/g,'cesni'],[/renkle(?:n)?(?:brici|drici|dirci|dirici)/g,'renklendirici'],[/emilsiyon|emulsyon|emulsiyan|emulgasyon/g,'emulsiyon'],[/parlatici?ci/g,'parlatici'],[/\bantep ?fistik/g,'antepfistik'],[/spurilina|spirilina|spiralina/g,'spirulina'],[/zerdacal|zerdecel/g,'zerdecal']];
 const stem=s=>SOFT.reduce((t,[re,to])=>t.replace(re,to),fold(s));
 function search(query='',{group='',phase='',limit=200}={}){
  const words=fold(query).split(/\s+/).filter(Boolean).slice(0,8);
  return items.filter(x=>(!group||x.group===group)&&(!phase||x.phase===phase)&&
   words.every(w=>fold([x.id,x.name,x.code||'',GROUPS[x.group],x.role].join(' ')).includes(w))).slice(0,limit);
 }
 const get=id=>byId.get(id)||null;
 const allergens={skim_milk:'süt',lactose:'süt',whey_protein:'süt',caseinate:'süt',cheese:'süt',whey:'süt',sour_cream:'süt',
  soy_protein:'soya',lecithin_soy:'soya',hvp:'soya / buğday (kaynağa bağlı)',soy_powder:'soya ve buğday',mustard:'hardal',peanut:'yer fıstığı',celery:'kereviz',malt_extract:'gluten',grape_skin:'sülfit (kaynağa bağlı)',garlic:'sülfit (lota bağlı)',yeast_extract:'gluten (kaynağa bağlı)'};
 const animal=new Set(['carmine','beeswax','shellac','gelatin','skim_milk','lactose','whey_protein','caseinate','cheese','whey','sour_cream','honey_powder']);
 const flammable=new Set(['ethanol','ipa']);
 const api={GROUPS,EU,items,get,search,allergens,animal,flammable,fold,stem};
 if(typeof module!=='undefined')module.exports=api;else root.CLCatalog=api;
})(globalThis);
