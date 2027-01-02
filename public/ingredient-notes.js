'use strict';
// Plain-language teaching notes: what a material is, why this percentage, what happens when it is
// too low or too high. General technical knowledge only, no supplier data and no permitted limits.
(function(root){
 const node=typeof module!=='undefined'&&module.exports;
 const C=node?require('./ingredient-catalog'):root.CLCatalog,A=node?require('./aroma'):root.CLAroma,get=C.get,f=v=>Number(v).toLocaleString('tr-TR',{maximumFractionDigits:2});
 // id|what it is|too little|too much
 const TEXT=`
jagua|Genipap meyvesinden gelen koyu mavi sıvı|Mavi soluk kalır|Ton griye kayar
gardenia_blue|Gardenya meyvesinden enzimle yapılan, aside dayanıklı mavi|Mavi soluk kalır|Koyu lacivert ve hafif yabancı tat
gardenia_yellow|Gardenya meyvesinin krosin sarısı, suda çözünür|Sarı soluk kalır|Turuncuya kayar
butterfly_pea|Kelebek sarmaşığı çiçeğinin suda çözünen mavisi|Mavi soluk kalır|Bitkisel tat gelir
astax_none|Turuncu-kırmızı karotenoid, çoğu üretim sentezle yapılır|Turuncu soluk kalır|Sınır aşımı, izinli kullanım çok dar
titanium_dioxide|Çok örtücü beyaz mineral tozu|Örtücülük düşer|Tebeşirsi görünüm
iron_oxide|Demirin kırmızı, sarı veya siyah mineral tozu|Renk zayıf kalır|Kumlu his ve metal yükü artar
riboflavin|B2 vitamini, yeşile çalan sarı kristal|Sarı soluk kalır|Çözünmeden dipte kalır
monascus|Kırmızı mayayla fermente edilmiş pirinç rengi|Kırmızı soluk kalır|Sitrinin toksini riski artar
tartrazine|Sentetik limon sarısı boya|Sarı soluk kalır|Sınır aşımı riski
sunset_yellow|Sentetik turuncu-sarı boya|Turuncu soluk kalır|Sınır aşımı riski
allura_lake|Sentetik kırmızının yağda dağılan, suda çözünmeyen toz hâli|Kırmızı soluk kalır|Renk ve alüminyum sınırı aşımı riski
allura_red|Sentetik kırmızı boya|Kırmızı soluk kalır|Sınır aşımı riski
ponceau|Sentetik çilek kırmızısı boya|Kırmızı soluk kalır|Sınır aşımı riski
carmoisine|Sentetik mor-kırmızı boya|Kırmızı soluk kalır|Sınır aşımı riski
brilliant_blue|Sentetik parlak mavi boya|Mavi soluk kalır|Sınır aşımı riski
indigotine|Sentetik lacivert boya|Mavi soluk kalır|Sınır aşımı riski
lake|Boyanın alüminyuma bağlanmış, suda çözünmeyen tozu|Renk soluk kalır|Alüminyum yükü artar
glucose_powder|Nişastadan gelen, az tatlı kuru şurup|Hacim ve kıvam azalır|Nem çeker, yapışır
inulin|Hindiba kökünden gelen lifli toz|Dolgunluk azalır|Gaz ve şişkinlik yapabilir
resistant_dextrin|Sindirilmeyen, suda berrak çözünen lif|Lif katkısı azalır|Tatlılık ve mide rahatsızlığı artabilir
lactose|Süt şekeri, az tatlı ve az nem çeker|Dolgu ve esmerleşme azalır|Kumlu kristal yapar, laktoz beyanı ister
skim_milk|Yağı alınmış süt tozu, protein ve laktoz taşır|Sütlü dolgunluk azalır|Topaklanır, süt alerjeni yükü artar
whey_protein|Peynir suyu proteini, yağ damlasını sarar|Emülsiyon ayrılabilir|Isıda jelleşir ve çöker
caseinate|Süt proteininin suda çözünen tuzu, güçlü emülgatör|Yağ ayrılır|Asitte çöker, süt alerjeni yükü artar
soy_protein|Soya proteini, yağ ve su tutar|Su ve yağ salar|Fasulyemsi tat, koyu kıvam
beta_cd|Halka biçimli şeker, koku ve rengi içine alır|Koku ve ışık koruması azalır|Çözünmeden çöker
dextrose|Üzüm şekeri, hızlı esmerleşir|Tatlılık ve esmerleşme azalır|Nem çeker, yapışır
isomalt|Nem çekmeyen, az tatlı şeker alkolü|Tatlılık azalır|Laksatif etki, kristalleşme
corn_starch|Mısır nişastası, hacim verir ve akışı kolaylaştırır|Karışım yapışkan kalır|Tadı seyreltir, unsu his verir
polydextrose|Az kalorili, lif gibi davranan dolgu|Gövde azalır|Laksatif etki
mpg|Renk ve aromayı çözen sıvı taşıyıcı|Renk tam çözünmez|Acımsı tat ve sınır aşımı
ipa|Hızlı uçan, yanıcı çözücü|Reçine çözünmez|Kalıntı ve yangın riski
rapeseed|Kolza yağı, nötr sıvı yağ|Karışım koyu kalır|Renk seyrelir, acıma hızlanır
coconut|Hindistan cevizi yağı, 24–26 °C’de donar|Dolgunluk azalır|Soğukta sertleşir
triacetin|Filmi yumuşatan sıvı plastikleştirici|Film çatlar|Film yapışır, acımsı tat
lactic|Yoğurttaki yumuşak ekşilik asidi|pH yüksek kalır|Ekşi süt tadı
malic|Elma asidi, uzun süren ekşilik|Ekşilik kısa kalır|Buruk ve keskin ekşilik
tartaric|Üzüm asidi, keskin ekşilik|Ekşilik zayıf kalır|Kristal tortu, sert ekşilik
acetic|Sirkenin asidi|Ekşilik ve küf koruması zayıf kalır|Keskin sirke kokusu
na_diacetate|Sirke tadı veren kuru tuz|Sirke notası kaybolur|Keskin koku ve sodyum artar
phosphoric|Kolada kullanılan güçlü asit|pH yüksek kalır|pH aşırı düşer, metal aşınır
fumaric|Az çözünen, nem çekmeyen kuru asit|Ekşilik zayıf kalır|Çözünmeden kum gibi kalır
adipic|Yumuşak, uzun süren ekşilik veren kuru asit|Ekşilik zayıf kalır|Kalıcı ekşi tat
gdl|Suda yavaşça asit veren toz|pH yeterince düşmez|Zamanla fazla ekşir
naoh|Çok güçlü alkali, saf hâli yakıcıdır|pH düşük kalır|Renk bozulur, sabunsu tat
na_bicarbonate|Karbonat, zayıf alkali|pH yükselmez|Sabunsu tat, gaz çıkışı
ca_hydroxide|Sönmüş kireç, güçlü alkali|pH düşük kalır|Rengi çöktürür, bulanıklık
ammonia|Karamel üretiminde tepkimeye giren keskin gaz veya çözelti|Renk gelişmez|4-MEI artar, zehirli buhar
na_phosphate|pH’ı sabit tutan fosfat tuzu|pH oynar|Sabunsu tat ve fosfat yükü
k_citrate|Sitrik asidin potasyum tuzu, sodyumsuz tampon|pH oynar|Acımsı, tuzlu tat
ca_lactate|Süt asidinin kalsiyum tuzu, jeli sertleştirir|Jel gevşek kalır|Acımsı tat, proteini çöktürür
lecithin_soy|Soyadan gelen yağ-su bağlayıcı|Ayrışma ve topak|Soya tadı, koyu renk
ps60|Suya yatkın sentetik emülgatör|Yağ ayrılır|Acı tat ve sınır aşımı
ps20|Suya en yatkın polisorbat, berrak çözelti verir|Bulanıklık kalır|Acı tat ve köpük
quillaja|Sabun ağacı özü, doğal ve güçlü emülgatör|Yağ halkası oluşur|Köpük ve burukluk
mdg|Yağdan yapılan yaygın emülgatör|Yağ ayrılır|Mumsu his
citrem|Sitrik asitli emülgatör, asitte dayanır|Emülsiyon zayıf kalır|Ekşimsi, mumsu tat
datem|Hamuru güçlendiren emülgatör|Hamur gevşek kalır|Asitli yan tat
lactem|Köpüğü destekleyen süt asidi esteri|Köpük tez söner|Yağlı his
pge|Mum ve yağı suda dağıtan emülgatör|Film lekeli olur|Yağlı, acımsı tat
sorbitan60|Yağa yatkın emülgatör, filmi yumuşatır|Film çatlar|Mumsu his
ssl|Hamuru yumuşak tutan sodyum tuzu|Bayatlama hızlanır|Yapışkan hamur
ap442|Çikolatayı akıcı yapan emülgatör|Çikolata koyu kalır|Kaplama ince kalır
saib|Aromalı yağı ağırlaştıran ester|Yağ halkası yüzeye çıkar|Sınır aşımı ve dibe çökme
ester_gum|Çam reçinesinden, yağı ağırlaştıran madde|Yağ halkası yüzeye çıkar|Sınır aşımı ve reçinemsi tat
guar|Soğuk suda açılan kıvam verici|Parçacıklar çöker|Sümüksü kıvam
lbg|Keçiboynuzu zamkı, ısıtınca açılır|Kıvam zayıf kalır|Zamksı, ağır kıvam
cmc|Selülozdan yapılan kıvam verici|Kıvam zayıf kalır|Yapışkan ağız hissi
gellan|Çok az miktarda jel kuran zamk|Parçacıklar çöker|Sert, kırılgan jel
carrageenan|Kırmızı yosun zamkı, süt proteiniyle jel kurar|Ayrışma olur|Lastiksi jel
alginate|Kahverengi yosun zamkı, kalsiyumla jel olur|Jel kurulmaz|Sert boncuk ve topak
hpmc|Isınınca koyulaşan selüloz film maddesi|Film zayıf kalır|Kalın, mat film
hpc|Alkolde de çözünen selüloz film maddesi|Film çatlar|Yapışkan film
mod_starch|Isı ve aside dayanıklı hâle getirilmiş nişasta|Sos sulu kalır|Jölemsi, unsu his
gelatin|Hayvan kemiği ve derisinden gelen jel maddesi|Jel gevşek kalır|Lastiksi doku
mcc|Selüloz tozu, tableti bir arada tutar|Tablet dağılır|Kuru, kağıtsı his
na_ascorbate|C vitamininin tuzu, oksijeni tutar|Renk çabuk solar|Antosiyanini soldurabilir
asc_palmitate|C vitamininin yağda çözünen formu|Yağ çabuk acır|Çözünmeden nokta bırakır
edta|Demir ve bakırı bağlayan madde|Metal rengi soldurur|Sınır aşımı
na_benzoate|Asitli üründe maya ve küfü durduran koruyucu|Bozulma riski artar|Yakıcı tat, C vitaminiyle benzen riski
nisin|Sütten gelen, bazı bakterileri durduran protein|Koruma yetersiz kalır|Gereksiz maliyet ve sınır aşımı
mc_wax|Petrolden gelen çok ince kristalli mum|Kaplama çatlar|Mumsu his ve sınır aşımı
pullulan|Mikrop yapımı, çok berrak film veren zamk|Film yırtılır|Yapışkan kat
hard_fat|Oda sıcaklığında katı, sertleştirilmiş yağ|Kaplama yumuşak kalır|Mumsu ağız hissi
gum_solution|Gam arabiğin hazır sulu çözeltisi|Mum tutunmaz|Kalın, yapışan kat
ig|Umamiyi katlayan nükleotid tuzu|Et tadı zayıf kalır|Baskın, metalik umami
hvp|Parçalanmış bitki proteini, et suyu tadı verir|Et tadı zayıf kalır|Fazla tuz, 3-MCPD ve alerjen yükü
garlic|Kurutulmuş sarımsak tozu|Koku zayıf kalır|Acı ve keskin ağız kokusu
onion|Kurutulmuş soğan tozu, tatlımsı gövde verir|Tat boş kalır|Nem çeker, topaklanır
tomato|Domates tozu, renk ve umami verir|Domates tadı kaybolur|Ekşir ve topaklanır
paprika_sweet|Acısız kırmızı biber tozu|Renk ve biber tadı azalır|Topraksı tat, ışıkta solma
chili|Acı kırmızı biber tozu|Acılık hissedilmez|Yakıcı, dengesiz tat
black_pepper|Öğütülmüş karabiber|Baharat hissi zayıf kalır|Keskin, öksürten acılık
cumin|Kimyon, köfte ve sucuğun ana kokusu|Karakter kaybolur|Ter kokusunu andıran ağır koku
coriander|Kişniş tohumu, limonsu ve hafif tatlı|Koku yuvarlanmaz|Sabunsu, parfümsü tat
turmeric_sp|Zerdeçal baharatı, sarı renk ve toprak kokusu|Köri rengi soluk kalır|Acı, tozlu tat ve lekeleme
oregano|Kekik, pizza ve et kokusu|Otsu koku kaybolur|İlaçsı, acı tat
parsley|Kurutulmuş maydanoz, yeşil görünüm verir|Yeşil benek azalır|Saman tadı
mustard|Öğütülmüş hardal tohumu|Keskinlik azalır|Acı tat, hardal alerjeni yükü
celery|Kereviz tohumu veya tozu, çorba kokusu verir|Et suyu notası azalır|Baskın otsu tat, kereviz alerjeni yükü
ginger|Zencefil tozu, sıcak ve limonsu|Canlılık azalır|Yakıcı, sabunsu tat
cinnamon|Tarçın tozu|Tatlı baharat notası kaybolur|Baskın tat, kumarin yükü
clove|Karanfil, çok güçlü baharat|Derinlik azalır|Diş ilacını andıran baskın tat
allspice|Yenibahar, köfte ve sucuk baharatı|Sıcak koku azalır|Karanfilsi baskın tat
fenugreek|Çemen otu tohumu, köri ve pastırma kokusu|Köri kokusu zayıf kalır|Acı tat, vücutta kalan koku
sumac|Sumak, ekşi kırmızı baharat|Ekşilik azalır|Buruk ve tuzlu tat
cheese|Kurutulmuş peynir tozu|Peynir tadı zayıf kalır|Topaklanır, süt alerjeni ve maliyet artar
whey|Peynir altı suyu tozu, tatlımsı dolgu|Sütlü gövde azalır|Nem çeker, süt alerjeni yükü artar
sour_cream|Ekşi krema tozu|Kremamsı ekşilik azalır|Topaklanır, acıma riski artar
soy_powder|Kurutulmuş soya sosu|Umami ve renk azalır|Çok tuzlu, soya ve gluten yükü artar
mushroom|Mantar tozu, doğal umami|Umami azalır|Topraksı, koyu tat
honey_powder|Taşıyıcıyla kurutulmuş bal|Bal notası kaybolur|Nem çeker, yapışır
smoke|Duman aroması|İs kokusu duyulmaz|Acı, yanık tat ve izin sınırı
flavour|Yoğun aroma karışımı|Koku zayıf kalır|Kimyasal, baskın koku
capsicum_or|Acı biberin yoğun yağlı özü|Acılık hissedilmez|Yakıcı acılık, eşit dağılmazsa tehlikeli
pepper_or|Karabiberin yoğun yağlı özü|Acılık zayıf kalır|Keskin, dengesiz acılık
tcp|Kalsiyum fosfat, akışı kolaylaştıran mineral toz|Topaklanma artar|Kumlu his
mg_stearate|Yağlı, kaygan mineral toz|Toz makineye yapışır|Karışım su almaz, tablet gevşer
pectinase|Meyve jelini parçalayan enzim|Posa suyu tutar, verim düşer|Maliyet artar, bulutsu yapı bozulabilir
antifoam|Köpüğü söndüren silikon emülsiyonu|Köpük taşar|Yüzeyde yağ gözü ve sınır aşımı
diatomite|Süzmeyi kolaylaştıran ince fosil toprağı|Filtre tıkanır|Rengi tutar, kayıp artar
activated_carbon|Koku ve rengi tutan gözenekli kömür|Koku kalır|Pigmenti de tutar, renk kaybolur
black_carrot|Siyah havuçtan elde edilen, suda çözünen antosiyanin rengi|Renk soluk kalır|Maliyet ve hafif havuç notası artar
black_carrot_juice|Siyah havuç suyunun suyu uçurulmuş hâli, rengi yanında şekeri ve tadı da taşır|Renk soluk kalır|Tatlılık ve sebze tadı hissedilir
red_radish|Kırmızı turptan gelen parlak kırmızı antosiyanin|Renk pembe kalır|Kükürtlü koku çıkabilir
radish_juice|Kırmızı turp suyunun koyulaştırılmış hâli|Renk pembe kalır|Turp kokusu gelir
purple_potato|Mor tatlı patatesten gelen, ısıya görece dayanıklı antosiyanin|Renk açık kalır|Maliyet artar
red_cabbage_juice|Kırmızı lahana suyunun suyu uçurulmuş hâli, asitte diğer antosiyaninlerden daha mordur|Renk açık kalır|Lahana kokusu hissedilir
purple_potato_juice|Mor tatlı patates suyunun koyulaştırılmış hâli|Renk açık kalır|Nişastamsı tat ve bulanıklık
red_cabbage|Kırmızı lahanadan gelen, pH ile pembeden maviye dönen renk|Ton zayıf kalır|Lahana kokusu gelir
beet|Kırmızı pancarın suda çözünen betanin rengi|Pembe soluk kalır|Toprak tadı ve şeker gelir
beet_juice|Pancar suyunun koyulaştırılmış hâli, rengi yanında şekerini de taşır|Pembe soluk kalır|Toprak tadı ve tatlılık artar
carmine|Koşnilden gelen, ısı ve ışığa çok dayanıklı hayvansal kırmızı|Renk pembeye kayar|Maliyet ve doz sınırı sorun olur
spirulina|Spirulina alginin protein yapılı mavi rengi|Mavi görünmez|Köpük, protein tortusu ve alg notası
spirulina_acid|Tedarikçinin aside karşı koruduğu spirulina mavisi, çoğunlukla karragenanla|Mavi görünmez|Bulanıklık ve kıvam artar
safflower|Aspir çiçeğinin suda çözünen sarısı|Ton mavide veya kırmızıda kalır|Çiçeksi-acı tat gelir
turmeric_root|Öğütülmüş zerdeçal kökü, rengi kurkuminden gelir|Sarı soluk kalır|Baharat tadı ve ağızda kumluluk
curcumin|Zerdeçalın yağda çözünen parlak sarısı|Renk açık kalır|Kristal benek ve acılık
lutein|Kadife çiçeğinin altın sarısı karotenoidi|Ton soluk kalır|Turuncuya kayar
beta_carotene|Sarıdan turuncuya giden karotenoid|Sarı kalır|Turuncuya kayar, çökme olabilir
carrot_juice|Turuncu havuç suyunun koyulaştırılmış hâli|Renk açık kalır|Havuç tadı ve bulanıklık
red_palm|Karoteni alınmamış turuncu-kırmızı palm yağı|Renk açık kalır|Karakteristik yağ tadı ve donma
paprika|Kırmızı biberin yağda çözünen turuncu-kırmızısı|Turuncuya kayar|Biber kokusu ve acılık
pepper_ground|Çok ince öğütülmüş tatlı kırmızı biber|Renk soluk kalır|Biber tadı ve kumluluk
annatto_bixin|Annatto tohumunun yağda çözünen turuncusu|Sarı kalır|Kızıla kayar
annatto_norbixin|Annattonun alkalide çözünen turuncusu|Sarı kalır|Asitte çökme büyür
lycopene|Domatesin kırmızı karotenoidi|Turuncu kalır|Kristal ve çökme
beta_carotene_cwd|Nişasta veya gamla sarılmış, suda açılan beta-karoten tozu|Sarı ve soluk kalır|Ürün bulanır, boyunda halka oluşabilir
lutein_cwd|Nişasta veya gamla sarılmış, suda açılan lutein tozu|Sarı ve soluk kalır|Ürün bulanır, boyunda halka oluşabilir
lycopene_cwd|Emülgatörle sarılmış, suda açılan likopen|Pembe ve soluk kalır|Ürün bulanır, dipte kırmızı tortu oluşabilir
tomato_col|Domates konsantresi, renk ve tat birlikte gelir|Renk açık kalır|Domates tadı ve parçacık
chlorophyll|Yeşil bitkinin doğal klorofili|Yeşil zayıf kalır|Ot tadı gelir
cu_chlorophyll|Bakırla kararlı hâle getirilmiş yağda çözünen yeşil|Yeşil zayıf kalır|Doz sınırı sorun olur
chlorophyllin|Klorofilin suda çözünen bakırsız tuzu|Yeşil zayıf kalır|Ot tadı ve asitli üründe çökme
cu_chlorophyllin|Bakır klorofilin suda çözünen tuzu|Yeşil zayıf kalır|Mavimsi ton ve doz sınırı
spinach|Ispanaktan gelen yeşil gıda|Yeşil zayıf kalır|Ot tadı ve nitrat yükü
caramel_a|Yalnız şekerin ısıtılmasıyla yapılan kahverengi|Kahverengi zayıf kalır|Yanık şeker tadı
caramel_c|Amonyakla yapılmış, pozitif yüklü kahverengi|Kahverengi zayıf kalır|4-MEI yükü artar, asitli veya tanenli üründe tortu yapabilir
hibiscus|Hibiskus çiçeğinin kırmızı antosiyanin rengi|Renk soluk kalır|Ürün ekşir, buruk çay tadı gelir
caramel_d|Koyu, aside dayanıklı karamel rengi|Kahverengi zayıf kalır|Sülfit ve 4-MEI yükü artar
burnt_sugar|Şekerin kavrulmasıyla elde edilen şurup|Renk açık kalır|Acı-yanık tat
malt_extract|Kavrulmuş arpadan gelen kahverengi ekstrakt|Renk açık kalır|Malt tadı ve gluten
cocoa|Alkalize kakao tozu|Renk açık kalır|Kakao tadı ve çökme
vegetable_carbon|Bitkisel kömürden gelen siyah toz|Gri kalır|Leke ve tozuma
rice_starch|Çok ince taneli, ışığı saçan nişasta|Saydam kalır|Kıvam ve unlu his
calcium_carbonate|Çok ince öğütülmüş mineral beyaz|Saydam kalır|Tebeşir hissi ve çökme
water|Reçetenin ana çözücüsü|Katılar çözünmez|Su aktivitesi ve bozulma riski artar
glycerin|Tatlı, kıvamlı, suyu tutan berrak sıvı|Kurur, donar, akışı bozulur|Tatlılık ve yapışkanlık
invert_syrup|Glukoz ve fruktoza ayrılmış şeker şurubu|Su serbest kalır, bozulma hızlanır|Esmerleşme ve tatlılık
sorbitol|Glikozdan yapılan, şekerden az tatlı, kristalleşmeyen şurup|Su serbest kalır, mavi daha çabuk solar, ürün çabuk bozulur|Kıvam ve tatlılık artar, laksatif etki riski doğar
elderberry|Mürver meyvesinden gelen kırmızı-mor antosiyanin|Renk pembe kalır|Meyvemsi-buruk tat gelir
grape_skin|Şarap üretiminden kalan üzüm kabuğunun kırmızı-mor rengi|Renk soluk kalır|Buruk tat, tortu ve sülfit kalıntısı
black_carrot_powder|Siyah havuç konsantresinin maltodekstrinle sprey kurutulmuş hâli|Renk soluk kalır|Kumluluk, asitsiz üründe mor-gri ton
beet_powder|Kurutulup ince öğütülmüş kırmızı pancar|Renk soluk kalır|Toprak tadı ve kumluluk
rosemary|Biberiyeden alınan, yağı koruyan antioksidan ekstrakt|Yağ daha çabuk acır|Biberiye tadı gelir
ascorbic|C vitamini, oksijeni tüketen antioksidan|Renk daha çabuk solar|Ekşilik artar, antosiyanini soldurabilir
palm_olein|Palm yağının sıvı kalan kısmı|Karışım koyu kalır|Soğukta donar, renk seyrelir
glucose_syrup|Nişastadan yapılan kıvamlı şurup|Şeker kristalleşebilir|Aşırı kıvam
sucrose|Bildiğimiz şeker|Kuru madde ve parlaklık düşer|Kristalleşme ve tatlılık
mct|Hindistan cevizi veya palmdan gelen, oda sıcaklığında akışkan nötr yağ|Renk ve mum iyi çözülmez|Renk seyrelir
ho_sunflower|Acımaya dayanıklı ayçiçek yağı çeşidi|Karışım koyu kalır, akmaz|Renk seyrelir
sunflower|Bilinen ayçiçek yağı|Film kurur|Yağlı his ve acıma
ethanol|Gıda sınıfı alkol, hızlı uçan çözücü|Reçine çözünmez|Yangın riski ve kalıntı artar
citric|Limondaki asidin toz hâli|pH yüksek kalır, renk kayar|Ekşi tat, bazı renklerde çökme
na_citrate|Sitrik asidin sodyum tuzu, pH’ı sabit tutan tampon|pH oynar|Sodyum ve tuzlu tat
lemon_juice|Suyu azaltılmış limon suyu, doğal sitrik asit kaynağı|pH yüksek kalır|Limon tadı ve ekşilik
k_carbonate|Hafif alkali mineral tuzu|Pigment çözünmez|Sabunsu tat, pH fazla yükselir
koh|Kuvvetli alkali, saf hâli yakıcıdır|Renk çözünmez, dipte tortu kalır|pH 12’yi geçer, renk ve kap yıpranır
k_sorbate|Küf ve mayayı durduran tuz|Koruma yetmez|Tat bozulur, sınır aşılır
toco_mix|E vitamini karışımı, yağın antioksidanı|Yağ daha çabuk acır|Tersine oksidasyonu hızlandırabilir
gum_arabic|Akasya ağacının zamkı, hem kıvam hem emülgatör|Yağ halkası oluşur|Köpük ve kıvam artar
osa_starch|Yağ seven grup bağlanmış nişasta|Toz yüzeyinde yağ kalır|Kıvam artar
pgpr|Hint yağı ve gliserinden yapılan güçlü W/O emülgatör|Altta su toplanır|Sınır aşılır, yağlı his artar
ps80|Çok su seven sentetik emülgatör|Bulanır, renk ayrılır|Sabunsu tat, sınır aşılır
lecithin_sf|Ayçiçeğinden gelen doğal emülgatör|Mum eşit yayılmaz|Koku ve koyulaşma
pea_protein|Bezelyeden ayrılan protein|Yağ tutulmaz|Bezelye tadı ve topak
xanthan|Mikrobiyal fermantasyonla üretilen güçlü kıvam verici|Pigment çöker|Sümüksü akış
md10|Nişastadan yapılan, az tatlı ve kolay kuruyan dolgu|Toz yapışır|Renk gücü düşer
md18|Daha çok parçalanmış, hızlı çözünen dolgu|Gövde zayıf kalır|Nem çeker, yapışır
trehalose|Proteini kururken koruyan özel şeker|Mavi kurutmada kaybolur|Renk gücü düşer
silica|Nemi ve sıvıyı emen çok ince mineral|Toz topaklanır|Tozuma ve kuru his
rice_flour|İnce öğütülmüş pirinç|Akış zayıf kalır|Kumlu his
tapioca_dextrin|Film yapan nişasta ürünü|Parlaklık zayıf|Yapışkan yüzey
carnauba|Palmiye yaprağının sert mumu|Parlaklık ve sertlik düşer|Beyaz leke ve mumsu his
beeswax|Arının ürettiği yumuşak mum|Film çatlar|Yumuşak, yapışkan yüzey
candelilla|Çöl bitkisinden gelen vegan mum|Film zayıf|Kırılgan film
shellac|Lak böceğinin reçinesi|Bariyer zayıf|Kalın ve çatlayan kat
pectin|Meyve kabuğundan gelen jel yapıcı|Akar|Lastiksi jel
sucrose_ester|Şeker ve yağ asidinden yapılan emülgatör|Mum pul pul ayrılır|Köpük ve tat
acetylated_mg|Esnek, şeffaf kaplama yağı|Film kırılır|Yağlı yüzey
salt|Tadı taşıyan temel tuz|Çeşni yavan kalır|Bir ısırık çok tuzlu olur
kcl|Sodyumsuz tuz ikamesi|Sodyum düşmez|Metalik acılık
msg|Umami veren glutamat tuzu|Gövde zayıf kalır|Yapay, baskın tat
yeast_extract|Mayanın parçalanmasıyla gelen doğal umami|Gövde zayıf kalır|Maya kokusu
cocoa_butter|Kakao çekirdeğinin doğal yağı, oda sıcaklığında katıdır|Renk eşit dağılmaz|Kütle fazla akar, parlaklık düşer
vinegar_powder|Taşıyıcıya emdirilmiş kuru sirke|Ekşilik eksik|Keskin koku ve nem çekme
lemon_powder|Kurutulmuş limon suyu|Ekşilik eksik|Topaklanma
vanillin|Vanilya kokusunu veren beyaz kristal|Vanilya hissedilmez|Ağızda acılık ve kimyasal tat
ethyl_vanillin|Vanilinin daha güçlü, sentetik akrabası|Gövde zayıf kalır|Yapay, yakıcı vanilya tadı
ethyl_maltol|Pamuk şekeri kokan beyaz kristal|Tatlılık hissi azalır|Ağır, yapışkan tatlılık
furaneol|Çilek ve ananasta doğal olarak bulunan karamelsi madde|Meyve ham ve ekşi kalır|Yanık şeker tadı öne çıkar
raspberry_ketone|Ahududuya kokusunu veren katı madde|Ahududu tanınmaz|Reçelimsi, ağır tat
methyl_cinnamate|Çilekte bulunan tatlı baharatlı madde|Çilek düz kalır|Parfüm gibi kokar
acetoin|Tereyağı ve yoğurtta doğal bulunan madde|Tereyağı hissi zayıf|Ekşi, bayat süt tadı
ethyl_butyrate|Olgun meyve kokan uçucu sıvı|Meyve sulu hissedilmez|Çözücü gibi keskin koku
ethyl_hexanoate|Ananas ve çilek kokan uçucu sıvı|Meyve kokusu kısa kalır|Mayamsı, ağır koku
isoamyl_acetate|Muz kokan uçucu sıvı|Muz tanınmaz|Oje gibi keskin koku
ethyl_2mb|Yeşil elma kokan uçucu sıvı|Elma tazeliği kaybolur|Keskin, çözücü gibi koku
hexyl_acetate|Elma kabuğu kokan sıvı|Elma kabuğu hissi eksik|Sabunsu, yeşil tat
allyl_hexanoate|Ananas kokan sıvı|Ananas tanınmaz|Ağır, yağlı tat
cis3_hexenol|Kesilmiş çim kokan sıvı|Tazelik eksik kalır|Ham, otsu tat
g_decalactone|Şeftalide doğal bulunan yağımsı madde|Meyve gövdesiz kalır|Sabunsu, yağlı tat
g_undecalactone|Şeftali kabuğu kokan yağımsı madde|Şeftali düz kalır|Sabunsu tat
g_nonalactone|Hindistan cevizi kokan yağımsı madde|Hindistan cevizi tanınmaz|Güneş kremi gibi koku
d_decalactone|Süt yağında doğal bulunan madde|Kremalılık azalır|Yağlı, ağır tat
linalool|Çiçek kokan, lavanta ve kişnişte bulunan madde|Üst nota düz kalır|Çiçeksi, sabunsu tat
eugenol|Karanfilin ana maddesi|Sıcaklık eksik|Diş hekimi kokusu, uyuşma
benzaldehyde|Acı badem ve vişne çekirdeği kokan sıvı|Vişne tanınmaz|Badem ezmesi gibi acı tat
b_ionone|Menekşe ve ahududu kokan güçlü madde|Ahududu düz kalır|Sabun ve parfüm tadı
methyl_anthranilate|Mor üzüm kokan madde|Üzüm tanınmaz|İlaç gibi, yapay tat
orange_oil|Portakal kabuğundan soğuk sıkılan yağ|Portakal zayıf|Acı, kabuk tadı
orange_tf|Terpenleri alınmış, yoğun portakal yağı|Portakal zayıf|Ağır, pişmiş portakal tadı
mandarin_oil|Mandalina kabuğundan soğuk sıkılan yağ|Mandalina zayıf|Acı, kabuk tadı
mandarin_tf|Terpenleri alınmış, yoğun mandalina yağı|Mandalina zayıf|Ağır, pişmiş narenciye tadı
lemon_oil|Limon kabuğundan soğuk sıkılan yağ|Limon zayıf|Acı, temizlik ürünü kokusu
lemon_tf|Terpenleri alınmış, yoğun limon yağı|Limon zayıf|Şekerleme gibi ağır limon
bergamot_oil|Bergamot kabuğunun yağı|Çiçeksi nota eksik|Parfüm tadı
mint_oil|Nane yaprağından buharla alınan yağ|Serinlik hissedilmez|Yakıcı serinlik ve acılık
cinnamon_oil|Tarçın kabuğundan buharla alınan yağ|Tarçın zayıf|Ağzı yakar
clove_oil|Karanfil tomurcuğunun yağı|Karanfil zayıf|Ağzı uyuşturur
oregano_oil|Kekikten buharla alınan yağ|Kekik zayıf|İlaç gibi, yakıcı tat
garlic_oil|Sarımsaktan buharla alınan çok güçlü yağ|Sarımsak zayıf|Kükürtlü, kalıcı koku
onion_oil|Soğandan buharla alınan çok güçlü yağ|Soğan zayıf|Kükürtlü, yanık koku
anise_oil|Anason tohumunun yağı|Anason zayıf|Ağır, şuruplu tat
aroma_ws|Aroma üreticisinin hazırladığı, suda çözünen yoğun karışım|Tat hissedilmez|Yapay ve yakıcı tat
aroma_os|Aroma üreticisinin hazırladığı, yağda çözünen yoğun karışım|Tat hissedilmez|Yapay ve yakıcı tat
aroma_nat|Tek bitkiden alınmış doğal koku karışımı|Tat hissedilmez|Acılık ve yüksek maliyet
fruit_essence|Meyve suyu koyulaştırılırken buhardan toplanan koku|Meyve taze kokmaz|Alkolsü, pişmiş koku
peanut|Yağı alınıp öğütülmüş kavrulmuş yer fıstığı|Fıstık tadı ve gövdesi zayıf kalır|Toz yağlanır, topaklanır ve acıma hızlanır
fruit_puree|Ezilip koyulaştırılmış, lifi içinde kalan meyve|Gövde ve lif eksik kalır|Kurutucu memesini tıkar
pepper_conc|Suyu uçurulmuş kırmızı biber ezmesi|Renk ve tat zayıf kalır|Maliyet artar, ürün fazla koyulaşır
pepper_pulp|Biberden geriye kalan öğütülmüş kabuk ve lif|Püre suludur, su salar|Ağızda lifli his, renk soluklaşır
fruit_conc|Suyu uçurulmuş meyve suyu|Gövde ve ekşilik eksik|Şeker ve renk artar
herb_dry|Kurutulup kesilmiş yaprak, kabuk, tohum veya çiçek|Koku zayıf kalır|Acı, otsu tat ve koyu renk
vanilla_bean|Vanilya orkidesinin olgunlaştırılmış meyvesi|Vanilya zayıf|Odunsu tat ve maliyet
process_flavour|Amino asit ve şekerin kontrollü pişirilmesiyle elde edilen toz|Et karakteri eksik|Yanık, acı tat
paprika_smoked|Odun dumanında kurutulup öğütülmüş kırmızı biber|Tütsü zayıf|Acı, isli tat
salt_smoked|Odun dumanında tütsülenmiş tuz|Tütsü zayıf|Tuz ve is tadı baskın`;
 const NOTE=new Map(TEXT.trim().split('\n').map(x=>{const [id,what,low,high]=x.split('|');return [id,{what,low,high}]}));
 const GROUP={aroma:['Tat ve koku veren madde','Tat zayıf kalır','Yapay ve yakıcı tat'],colour:['Renk veren madde','Renk soluk kalır','Tat, maliyet ve doz sınırı sorun olur'],carrier:['Kuru dolgu ve taşıyıcı','Toz yapışır veya eşit dağılmaz','Renk gücü düşer'],liquid:['Sıvı taşıyıcı','Karışım akmaz','Aktif maddeler seyrelir'],acid:['pH ayarlayan madde','pH hedefe gelmez','Tat ve renk kayar'],emulsifier:['Su ile yağı bir arada tutan madde','Fazlar ayrılır','Tat ve yasal sınır sorun olur'],thickener:['Kıvam verici','Çökme olur','Akış zorlaşır'],antioxidant:['Oksijenin zararını geciktiren madde','Solma ve acıma hızlanır','Ters etki veya tat oluşabilir'],preservative:['Mikrobu baskılayan madde','Koruma yetmez','Tat ve sınır sorun olur'],glaze:['Yüzeyi kaplayan madde','Parlaklık zayıf kalır','Leke ve mumsu his'],seasoning:['Tat ve aroma veren madde','Profil eksik kalır','Diğer tatları bastırır'],aid:['Akış ve proses yardımcısı','Topaklanma olur','Tozuma ve sınır sorun olur']};
 const FILLER=new Set(['water','md10','md18','mct','ho_sunflower','cocoa_butter','palm_olein','sucrose','corn_starch']);
 function reason(r,route,b){
  const m=get(r.id),rows=route.rows,sum=t=>rows.filter(t).reduce((a,x)=>a+x.pct,0),p=f(r.pct),max=Math.max(...rows.map(x=>x.pct));
  const colour=sum(x=>get(x.id)?.group==='colour'),oil=sum(x=>get(x.id)?.phase==='oil'&&['liquid','colour'].includes(get(x.id).group)),inner=sum(x=>['glycerin','water'].includes(x.id)||get(x.id)?.group==='colour'&&get(x.id).phase==='water');
  if(m.group==='colour')return rows.filter(x=>get(x.id)?.group==='colour').length>1?'Toplam renk %'+f(colour)+'. Bu pay, iki rengin birlikte hedef tonu vermesi için seçildi. Ton kayarsa önce bu oranı değiştirin.':({water:'Dozlaması kolay yoğun bir sıvı için. Daha yoğunu kıvam ve tortu yapabilir.',ow:'Yağ fazında çözünecek ya da ince dağılacak kadar. Damlacık küçük kalır.',wo:'Sulu renk, yağ içinde damla olarak kalacak kadar. Fazlası emülsiyonu ters çevirir.',oil:'Yağda akışkan kalacak kadar.',susp:'Öğütülebilir ve pompalanabilir bir macun için.',dry:'Son üründe %0,1–0,3 dozda görünür renk verecek kadar.',spray:'Besleme kuru maddesi ve taşıyıcı oranı birlikte hesaplandı.',solubil:'Emülgatörün berrak taşıyabileceği kadar.'})[route.kind]||'Renk gücü ve akış dengesi için.';
  if(r.id==='gum_arabic'&&oil>0)return 'Yağ fazının '+f(r.pct/oil)+' katı. Gam arabik zayıf emülgatördür, yağa yakın veya daha fazla miktarda gerekir.';
  if(r.id==='osa_starch'&&oil>0)return 'Yağ fazının '+f(r.pct/oil)+' katı. Gam arabikten daha güçlü olduğu için daha az yeter.';
  if(r.id==='pea_protein'&&oil>0)return 'Yağ fazının '+f(r.pct/oil)+' katı. Nötr pH’ta damlayı sarmaya yeter.';
  if(r.id==='pgpr'&&inner>0)return 'İçteki sulu fazın '+f(r.pct/inner)+' katı. Az miktarda çok sayıda su damlasını kaplar.';
  if(r.id==='ps80')return 'Renk ve yağın '+f(r.pct/Math.max(.01,oil))+' katı. Berraklık için emülgatör yağdan çok fazla olmalı.';
  if(b?.family==='seasoning'&&FILLER.has(r.id))return 'Tat dengesi için başlangıç oranı. Üründe tadıp azaltın veya artırın.';
  if(r.pct===max&&FILLER.has(r.id)||r.id==='water')return 'Diğer maddeler tartıldıktan sonra toplamı %100’e tamamlar. Renk gücünü ve akışı bu oran belirler.';
  if(m.group==='acid')return 'Hedef pH’a yaklaştıran başlangıç miktarı. Kesin miktarı gram değil, pH ölçümü belirler.';
  if(m.group==='preservative')return 'Genel deneme düzeyi. Karışımdaki miktar son ürüne seyrelerek geçer, sınır son gıdaya göre hesaplanır.';
  if(m.group==='antioxidant')return 'Yağ fazına göre %'+f(oil>0?r.pct/oil*100:r.pct)+'. Çok küçük miktar yeter, fazlası ters etki yapabilir.';
  if(['invert_syrup','glucose_syrup'].includes(r.id)&&route.clean)return 'Koruyucu kullanılmadığı için suyu bağlamakla görevli. Yüksek tutuldu.';
  if(m.pilot){const s=(r.pct-m.pilot[0])/(m.pilot[1]-m.pilot[0]);return 'Bilinen deneme aralığı %'+f(m.pilot[0])+'–'+f(m.pilot[1])+'. Burada aralığın '+(s<.33?'alt':s<.67?'orta':'üst')+' bölümü seçildi.'}
  return 'Denge ve tat için %'+p+' ile başlanır.';
 }
 // What the material does for you, in short sentences: id|görev|görev|görev
 const DUTY=new Map(`
water|Suda çözünen maddeleri çözer|Renk gücünü istediğiniz düzeye seyreltir
sorbitol|Spirulina mavisini ısıya karşı korumaya yardım eder|Suyu bağlar, ürün daha zor bozulur|Soğukta kristalleşmez|Rengi istediğiniz güce seyreltir
glucose_syrup|Suyu bağlar, ürün daha zor bozulur|Sıvıya kıvam verir, tanecik daha geç çöker|Başka şekerlerin kristalleşmesini önler
invert_syrup|Suyu güçlü bağlar, E kodu olmadan korumaya yardım eder|Sıvıyı akışkan tutar, kristalleşmez
sucrose|Suyu bağlar, ürün daha zor bozulur|Spirulina mavisini korumaya yardım eder|Rengi istediğiniz güce seyreltir
glycerin|Suyu bağlar, küf ve mayayı zorlar|Sıvıyı soğukta akışkan tutar|Renk tozunun topaksız ıslanmasını sağlar
md10|Rengi istediğiniz güce seyreltir|Kurutmada tozun yapışmasını azaltır|Renk taneciklerinin çevresini sararak korur
md18|Rengi seyreltir ve suda hızlı çözünür|Tozun tartılmasını kolaylaştırır
trehalose|Spirulina proteinini kururken korur|Kuru maddeyi yükseltir, kurutma hızlanır
rice_flour|Rengi E kodu olmadan seyreltir|Tozun akmasına yardım eder
rice_starch|Işığı dağıtır, örtücü beyazlık verir|Toz karışımda nemi dengeler
silica|Nemi emer, topaklanmayı önler|Tozun dozajlama makinesinde akmasını sağlar
citric|pH’ı düşürür, antosiyanini canlı renkte tutar|Demir ve bakırı bağlar, solmayı yavaşlatır
na_citrate|pH’ın oynamasını önler, ton her partide aynı kalır|Sudaki metali bağlar
lemon_juice|pH’ı E kodu olmadan düşürür|Rengin tonunu canlı tutar
koh|pH’ı 10 üstüne çıkarır, karmin veya norbiksini suda çözünen tuza çevirir|Bu pH’ta maya ve küf çoğalamaz, koruyucu gerekmez
k_carbonate|pH’ı yükseltir, asitte çöken pigmenti suda çözülmüş tutar
k_sorbate|Küf ve mayanın çoğalmasını durdurur|En iyi pH 5,5 altında çalışır
toco_mix|Yağın acımasını geciktirir|Karotenoidlerin solmasını yavaşlatır
rosemary|Yağın acımasını geciktirir|Renkli yağda solmayı yavaşlatır
ascorbic|Oksijeni tüketir, pancar ve karotenoid rengini korumaya yardım eder
ho_sunflower|Yağda çözünen rengi taşır|Kolay acımaz, raf ömrünü uzatır
mct|Yağda çözünen rengi iyi çözer|Soğukta da akışkan kalır
cocoa_butter|Rengi çikolatanın kendi yağıyla taşır|Kütlenin akışını ve parlaklığını bozmaz
palm_olein|Yağda çözünen rengi taşır|Isıya dayanıklıdır
gum_arabic|Yağ damlasını sarar, suda dağılmasını sağlar|Yağın yüzeyde halka yapmasını önler|Kurutmada rengi sararak korur
osa_starch|Yağ damlasını sarar, emülsiyonu ayakta tutar|Kurutmada yağı tozun içinde tutar
pea_protein|Yağ damlasını E kodu olmadan sarar
pgpr|Su damlalarını yağın içinde tutar|Suda çözünen rengin yağlı üründe dağılmasını sağlar
ps80|Yağda çözünen rengi suda berrak hâle getirir|Kristal rengi sıcakken çözer, soğuyunca çözünmüş tutar|Susuz olduğu için ürün koruyucu istemez
mpg|Yoğun polisorbatı akışkan yapar, dozlamayı kolaylaştırır|Suyu bağlar, soğukta donmayı ve çökmeyi önler
sucrose_ester|Gliserin içinde çok küçük yağ damlası kurar|Gam kullanmadan akışkan ve güçlü emülsiyon verir
mdg|Renk tanesinin yüzeyini sarar, yağda topaklanmayı önler|Çökmeyi yavaşlatır, öğütmeyi kolaylaştırır
salt|Renkli yağı yüzeyinde tutar, çeşnide eşit dağıtır|Müşterinin reçetesindeki tuzun bir kısmının yerine geçer
lecithin_sf|Tozun yağda topaksız dağılmasını sağlar|Karışımın akışını kolaylaştırır
xanthan|Kıvam verir, taneciğin dibe çökmesini yavaşlatır`.trim().split('\n').map(x=>{const [id,...d]=x.split('|');return [id,d]}));
 // Mistakes an expert warns about. Group of ids, label, sentence, optional source.
 const ANTHO=['black_carrot','black_carrot_juice','red_radish','radish_juice','purple_potato','purple_potato_juice','red_cabbage','red_cabbage_juice','grape_skin','elderberry','hibiscus'];
 const TRAPS=[
  [['spirulina_acid'],'Kullanmayın','Düz spirulina kullanmayın, asitte çöker. Hazır, aside dayanıklı ticari form alın.'],
  [['spirulina_acid'],'Satın alırken','Karragenanla korunan formun asitli içecekte kullanımı için bir ABD patenti var. Lisansını ve içeriğini tedarikçiye sorun.',['ABD patenti 11,439,163','https://patents.google.com/patent/US11439163']],
  [['spirulina'],'Kullanmayın','Bu rengi pH 4,5 altındaki ürüne satmayın, çöker ve solar. Asitli ürün için aside dayanıklı form gerekir.'],
  [['spirulina','spirulina_acid'],'Satın alırken','Ağır metal ve mikrosistin (alg toksini) analizini her lotta isteyin.'],
  [ANTHO,'Kullanmayın','Karbonat, bikarbonat veya sert su kullanmayın. pH yükselince renk maviye döner ve bozulur.'],
  [ANTHO,'Ekipman','Paslanmaz çelik kullanın. Demir ve bakır rengi karartır.'],
  [ANTHO,'Müşteriye sorun','Ürününde C vitamini veya sülfit var mı? İkisi de antosiyanini saklamada soldurabilir.'],
  [['red_radish','radish_juice','red_cabbage','red_cabbage_juice'],'Koklayın','Kükürtlü sebze kokusu gelebilir. Renksiz şahitle yan yana tattırın.'],
  [['beet','beet_juice','beet_powder'],'Kullanmayın','Uzun süre ısıtmayın. Pancar rengi ısı, oksijen ve metalle solar.'],
  [['beet','beet_juice','beet_powder'],'Koklayın','Toprak kokusu gelebilir. Tedarikçiden kokusu alınmış kalite isteyin.'],
  [['carmine'],'Müşteriye sorun','Karmin böcekten gelir. Vegan ürüne uymaz, helal ve koşer kabulü belge kurumuna göre değişir.'],
  [['carmine'],'Kullanmayın','Asitli berrak içecekte düz karmin kullanmayın, çökebilir. Aside dayanıklı form isteyin.'],
  [['curcumin','turmeric_root'],'Kullanmayın','Saydam ambalajlı ürüne önermeyin. Zerdeçal rengi ışıkta hızla solar.'],
  [['curcumin','turmeric_root'],'Satın alırken','Kurşun ve boya hilesi analizi isteyin. Zerdeçal bu konuda riskli bir hammaddedir.'],
  [['paprika','pepper_ground'],'Satın alırken','Yasaklı Sudan boyaları ve pestisit analizi isteyin.'],
  [['beta_carotene','beta_carotene_cwd','lutein','lutein_cwd','lycopene','lycopene_cwd','paprika'],'Kullanmayın','Açık ve havalı tankta uzun süre karıştırmayın. Oksijen karotenoidi soldurur, azot örtüsü kullanın.'],
  [['annatto_norbixin'],'Kullanmayın','Asitli veya sert suda düz norbiksin kullanmayın, çöker. Aside dayanıklı form isteyin.'],
  [['chlorophyll','spinach'],'Bilin','Asit ve ısı yeşili zeytin tonuna çevirir. Bakırlı forma geçerseniz etiket E141 olur.'],
  [['spinach'],'Satın alırken','Nitrat ve pestisit analizini isteyin.'],
  [['cu_chlorophyllin'],'Kullanmayın','Asitli içecekte düz bakır klorofilin kullanmayın, çöker. Aside dayanıklı form isteyin.'],
  [['chlorophyllin'],'Kullanmayın','pH 6 altındaki üründe kullanmayın, çöker ve kahverengiye döner. Ayran, yoğurt ve asitli sosta aspir ile aside dayanıklı spirulina daha doğrudur.'],
  [['allura_lake','allura_red'],'Bilin','Sentetiktir, doğal renk sayılmaz. AB etiketinde çocukların dikkati ve davranışıyla ilgili uyarı cümlesi gerekir.'],
  [['monascus'],'Satın alırken','Sitrinin analizi olmayan lotu almayın. AB ve Türkiye’de gıda rengi olarak izinli değildir.'],
  [['titanium_dioxide'],'Kullanmayın','AB ve Türkiye’ye satılan gıdada kullanmayın, yasaktır.'],
  [['cu_chlorophyll','cu_chlorophyllin'],'Satın alırken','Serbest bakır miktarını gösteren analiz belgesi isteyin.'],
  [['caramel_a','caramel_c','caramel_d'],'Kullanmayın','Karamel tipini ürüne sormadan değiştirmeyin. Yanlış elektrik yükü içecekte bulanma yapar. Gazlı asitli içecekte genelde E150d, birada E150c seçilir.'],
  [['malt_extract'],'Müşteriye sorun','Malt arpadan gelir ve gluten içerebilir. Etikette alerjen olarak yazılır.'],
  [['vegetable_carbon'],'Satın alırken','PAH (yanma kalıntısı) analizini isteyin. Tozu kapalı sistemde tartın.'],
  [['calcium_carbonate'],'Kullanmayın','Asitli ürüne koymayın. Çözünür, gaz çıkarır ve beyazlık kaybolur.'],
  [['safflower'],'Deneyin','Saydam ambalajda ışık denemesi yapın. Karanlıkta bekleyen şahitle karşılaştırın.'],
  [['annatto_bixin'],'Kullanmayın','Biksin ile norbiksini karıştırmayın. Biksin yağda, norbiksin alkali suda çözünür, yanlış form çöker.'],
  [['carrot_juice'],'Bilin','Havuç karoteni taneciklidir, içeceği bulanık yapar. Tam berrak ürüne önermeyin.'],
  [['rice_starch'],'Kullanmayın','Sulu üründe yaklaşık 65 °C üstüne ısıtmayın. Nişasta jelleşir ve beyazlık kaybolur.'],
  [['red_palm'],'Satın alırken','3-MCPD ve glisidil ester analizini isteyin.']
 ];
 // One decisive test per form, with what to look for.
 const TRIAL={water:'Bulanma olabilir. %0,1 çözeltiyi 24 saat ve 7 gün izleyin. Tortu varsa pH’ı düzeltip yeniden süzün.',solubil:'%0,1 çözeltiyi 24 saat ve 7 gün, hem 4 °C’de hem 30 °C’de izleyin. Bulanırsa emülgatör azdır veya yağ fazladır.',ow:'%0,1 sulandırıp 48 saat bekletin. Üstte renkli halka oluşursa damla iridir, yeniden homojenize edin.',wo:'Bir damlayı suya, bir damlayı yağa bırakın. Yağda dağılmalı, suda dağılmamalı. 7 gün sonra altta su toplanmamalı.',oil:'4 °C’de 48 saat bekletin. Kristal görürseniz ılıtıp çözün ve daha seyreltik hazırlayın.',susp:'Saydam kapta 7 gün bekletin. Dipteki toz hafif karıştırmayla dağılmalı, sert tabaka olmamalı.',spray:'1 g tozu 99 g suya katın. 2 dakikada topaksız çözünmeli. Toz nemini her partide ölçün.',dry:'Karıştırıcının üstünden, ortasından ve altından numune alın. Aynı seyreltmede renk farkı ΔE 2’yi geçmemeli.'};
 function advice(route,b={}){
  if(b.family==='aroma')return route.notes||A.limits(route.rows);
  if(b.family!=='colour'||!TRIAL[route.kind])return [];
  const has=id=>route.rows.some(x=>x.id===id),out=[];
  for(const [ids,tag,text,source] of TRAPS)if(ids.some(has))out.push({tag,text,...source?{source}:{}});
  if(has('sucrose')&&!['dry'].includes(route.kind))out.push({tag:'Kullanmayın',text:'Pudra şekeri kullanmayın, içindeki nişasta çözeltiyi bulandırır. Kristal toz şeker alın.'});
  if(has('k_sorbate')&&b.ph!=null&&b.ph>5.5)out.push({tag:'Bilin',text:'Potasyum sorbat pH 5,5 üstünde zayıf kalır. Soğuk saklayın ve raf ömrünü mikrobiyolojiyle doğrulayın.'});
  if(route.clean)out.push({tag:'Etiket',text:'“E-kodsuz” yazmak için renklendirici gıda belgesi isteyin. Pigment seçici olarak saflaştırılmışsa ürün katkı sayılabilir.'});
  out.push({tag:'Deneyin',text:TRIAL[route.kind]});
  const order=['Kullanmayın','Bilin','Deneyin','Satın alırken','Müşteriye sorun','Ekipman','Koklayın','Etiket'];
  return out.sort((a,z)=>order.indexOf(a.tag)-order.indexOf(z.tag));
 }
 const duties=(m,id)=>DUTY.get(id)||(m.group==='colour'?[m.role,'pH '+f(m.ph[0])+'–'+f(m.ph[1])+' arasında ve yaklaşık '+f(m.maxC)+' °C’ye kadar dayanır']:[m.role]);
 function teach(route,b={}){
  const season=b?.family==='seasoning',SPICE={sucrose:['Tuzu ve ekşiyi dengeler','Karışıma hacim verir'],salt:['Diğer tatları öne çıkarır','Ağırlığıyla karışımı taşır, yağlı baharat özütlerini yüzeyinde tutar'],md18:['Güçlü tatları seyreltir, karışıma hacim verir','Suda hızlı çözünür, ağızda kum gibi kalmaz'],corn_starch:['Nemi tutar, karışıma hacim verir','Suyla açılan sos ve kaplamada kıvam kurar'],tapioca_dextrin:['Kuruyunca ince film yapar, tuzu ve tadı yüzeye yapıştırır'],sunflower:['Yağlı baharat özütlerini taşır','Tozumayı azaltır'],md10:['Karışıma hacim verir, güçlü tatları seyreltir','Tozun akmasına yardım eder'],glucose_syrup:['Tatlılık verir']};
  return route.rows.map(r=>{const m=get(r.id),own=b?.family==='aroma'&&(b.fruit?A.fruitTeach(r.id,route.kind):A.TEACH[r.id]),n=own?{what:own[0],low:own[2],high:own[3]}:NOTE.get(r.id),g=GROUP[m.group];return {id:r.id,name:r.name,pct:r.pct,code:m.code,what:n?.what||g[0],job:own&&b.fruit?own[1][0]:season&&SPICE[r.id]?.[0]||m.role,duties:own?own[1]:season&&SPICE[r.id]||duties(m,r.id),why:route.whys?.[r.id]||reason(r,route,b),low:n?.low||g[1],high:n?.high||g[2],watch:m.watch}});
 }
 const api={teach,advice,NOTE,DUTY};
 if(node)module.exports=api;else root.CLNotes=api;
})(globalThis);
