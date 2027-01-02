# Stüdyo v199 · Canlı denemeden iki düzeltme

Sık geçen AB koşulları Türkçe gösterilir; bağlantı durumu gelmeden Claude bağlayıcısı kartı çizilmez. Geri dönüş: ana dal c37b570 (v198).

# Stüdyo v198 · Geliştirme kütüphanesi, açık makale araması ve E numarası sözlüğü

Danış artık yeni yöntem, cihaz, proses ve ürün sorularını ayrı tanır: 42 fikirlik yerel kütüphane (public/innovation.js, her kayıt 1 kg deneme, ölçüm ve risk ile), düğmeyle açık makale ve patent araması (library-api.js, Europe PMC, DOAJ, Crossref; dışarı yalnız sabit İngilizce sözcükler gider), AB katkı listesinden E numarası kartı (public/additives.js, public/eu-additives.json, scripts/build-eu-additives.mjs), Claude+ChatGPT ekibi için “develop” görevi (makale özetleri veri olarak verilir) ve üç MCP aracı. Makaleler özet düzeyindedir; fikirler laboratuvar sonucu değildir; Türk Gıda Kodeksi ayrıca kontrol edilmelidir. Geri dönüş: ana dal 89bd6b8 (v197).

# Stüdyo v197 · İkinci ürün taraması ve fabrika rolleri

305 ürün tipi ikişer yeni cümleyle (610) ve önceki 610 cümleyle yeniden tarandı. Düzeltilenler: “müşteri, maliyet, reaktör” geçen karamel reçetesi isteği forma düşüyordu; amonyaksız veya sülfitsiz istek yasak reaktanlı sınıfı açabiliyordu; karemel, monascus, allura, ascii meyve tozu, şeftali, kremsi kahve, renkli kaplama, E161g okunmuyordu. Karamel ekranına eklenenler: toz karamel sprey aşaması (istenen toz miktarından besleme), dört sınıf karşılaştırması, sorulan sınırlar, müşteri ürününde doz, şarj maddesi karşılıkları (mol oranıyla, denenmedi), yazdırılabilir üretim föyü; tasarım ekranından reaktör reçetesine geçiş. Ücretli model çağrısı yapılmadı. Geri dönüş: b03007d.

# Stüdyo v196 · Sıfırdan karamel reçetesi ve E koduyla istek

“E150d reçetesi” gibi istekler artık değerlendirme formu değil, şarj reçetesi, proses, AB sınırları ve güvenlik getirir (public/factory.js caramelRecipe). E150a: ABD 2,784,118; E150c: ABD 4,614,662 oran ve sıcaklık, kesikli uyarlama tahmin; E150d: ABD 9,565,866; E150b yayımlanmış örnek okunamadığı için tahmin. Hiçbiri laboratuvarda denenmedi. Renk ve parlatıcı E kodları tasarıma gider, sentetik boyalarda doğal karşılık önerilir (public/solver.js). Birim testi test/caramel-recipe.test.js. Geri dönüş: ana dal 80b34a3.

# Stüdyo v195 · Fabrika rolleriyle ürün taraması

610 talep ve yedi kullanıcı rolüyle denendi. Düzeltilenler: kolon hattında “%NaN toplama”, boş aroma adı, W/O’da PGPR yerine gam arabik konması, tartımda olmayan su/MCT’nin adımlarda geçmesi, adımlarda hiç anılmayan madde, parti kilosunda yanlış deneme sütunu. Eklenenler: renk veya ürün yazılmayınca seçim düğmeleri, et ürününde satış uyarısı, şekerleme yapışması sorunu. Birim testi test/steps.test.js. Sucukta renk izni resmî metinden doğrulanamadı (mevzuat siteleri oturumdan erişilemedi). Geri dönüş: ana dal 2ad2bef.

# Stüdyo v194 · Yardımcı madde karşılıkları ve yağda toz için emülgatör

Her reçetenin altında “Elinizde yoksa” listesi: emülgatör, asit, taşıyıcı, stabilizör, koruyucu, antioksidan, çözücü ve parlatıcı karşılıkları (public/ingredient-notes.js ALT). Bire bir olanlarda değişmiş tartım gösterilir. Yağda toz süspansiyonunda emülgatör durumu açıkça yazılır, E-kodsuz halde %1 ayçiçek lesitinli ikinci formül verilir. Oran ve karşılıklar genel teknik bilgidir, laboratuvarda sınanmadı. Geri dönüş: ana dal 10e27ce.

# Stüdyo v193 · İki antosiyaninde toplam güç

Birden çok antosiyanin içeren reçetede güçler aynı dalga boyunda okunduğu için toplam CU da yazılır. Birim testi test/team.test.js. Geri dönüş: ana dal 98a7684.

# Stüdyo v192 · Claude ile ChatGPT ortak tur

Sunucuda iki anahtar da varsa reçeteyi Claude tasarlar, ChatGPT denetler. ChatGPT itiraz eder veya son hali kurallardan geçmezse Claude her itirazı kabul ya da gerekçeyle ret eder ve son reçeteyi yazar. Tek tur, döngü ve otomatik tekrar yok; tasarımda en çok üç ücretli çağrı. Son reçete yine kural motorundan geçer. Yalnız sentetik yanıtlarla sınandı, gerçek sağlayıcı çağrısı yapılmadı. Son doğrulama [kabul kaydında](docs/v192-kabul.md). Geri dönüş: ana dal 6966dcd.

# Stüdyo v191 · Ürün kataloğu denemesi

Bir hammadde fabrikasının 305 ürün tipi ikişer müşteri cümlesiyle (610 istek) tarandı. Her istek doğru bölüme gidiyor, istenen biçim ve boyayla başlıyor, toplamlar %100 ve en az üç seçenek var. Yeni: meyve tozu ve biber püresi, çekirdek kaplaması, tatlı barbekü, cheddar, yoğurtlu ve bahçe otlu çeşniler, limon ve nane aroması. Et çeşnilerinde glutamatsız reçete önce gelir. İzin verilmeyen boya yalnız ihracat notuyla görünür. Son doğrulama [kabul kaydında](docs/v191-kabul.md). Önceki ana dal fc1ba60.

# Stüdyo v190 · Kendi fabrikanıza göre hesap

İstekteki renk gücü ve ticari kısa ad okunur, ilk reçete bu gücü verir. Ham madde kataloğu sektörde satılan formlarla (kristal, oleorezin, suda dağılan, kapsüllü) genişledi. Çeşnide on iki yeni tat profili var, profilde olmayan tat ayrıca eklenir. “Ham maddelerim ve fabrikam” bölümü kendi ham madde gücünü, son beş partinin verimini, lot izini ve tam yedeği tutar, kayıtlar cihazdan çıkmaz. Her ürün ailesinden iki müşteri talebi kalıcı kabul testidir. Son doğrulama [kabul kaydında](docs/v190-kabul.md). Önceki ana dal 1ca48e5.

# Stüdyo v189 · Güç hedefli reçeteler, aroma verici ve renk laboratuvarı

Reçeteler artık sabit yüzdeyle değil, istenen renk gücüyle (E1%, CU) kuruluyor: ham maddenin gücü, ürünün gücü, taşıyıcı, koruma, doz ve spektrofotometre kontrolü birlikte hesaplanır, düşük, standart ve yüksek güç arasında geçilir. Çeşni ve parlatıcı şartnameyle, sprey kurutma toz gücüyle verilir. Yeni aroma verici ailesi suda, yağda, emülsiyon, toz, kapsül ve bitki ekstraktı biçimlerinde çalışır. Fabrika bölümündeki Renk laboratuvarı ton ile güç farkını ayırır, lotları hedefe eşitler, teorik toz rengini ve Hunter Lab farkını yorumlar. Son doğrulama [kabul kaydında](docs/v189-kabul.md). Önceki ana dal d0142c6.

# Stüdyo v188 · Tam tarama ve rehber

Bütün pigmentler bütün formlarda ve ürünlerde, çeşniler, parlatıcılar ve bitki hatları bağımsız bir tabloyla tarandı. Her isteğin karşılığı reçetenin başında yazar: verilen, verilmeyen, nedeni ve daha dayanıklı seçenek. Yeni Renk ve hammadde rehberi 212 maddeyi ve 15 form ile yöntemi anlatır, her uygun formdan doğrudan reçeteyi açar. Son doğrulama [kabul kaydında](docs/v188-kabul.md). Önceki canlı sürüm 7bfc716.

# Stüdyo v187 · Sekiz sistem denetimi

Su bazlı, yağ bazlı, O/W, W/O, toz çeşni, kuru karışım, sprey kurutma beslemesi ve ekstraksiyon ayrı ayrı denendi. Cümlede adı geçen bitki artık önce gelir, istenmeyen pigment hiç çıkmaz. Ürün dosyası sprey kurutmada verimi, maliyeti ve yasal sınırı kuru toz üzerinden hesaplar. Son doğrulama [kabul kaydında](docs/v187-kabul.md). Önceki canlı sürüm 26210ca.

# Stüdyo v186 · Ürün dosyası

Bir renklendirici reçetesi artık sekiz aşamalı ürün dosyasına dönüşüyor: belge, 1 kg parti, üründe renk, ısı ve bekleme, güvenlik analizi, üç pilot parti, izin ve etiket, fiyat. Uygulama her seferinde tek iş verir, ölçümü değerlendirir, iki pigmentli formülü hedef renge göre düzeltir, üretim ve satış kararını yalnız girilen kanıtla açar. Lot defteri her lotu serbest bırakır, bekletir, düzeltir veya reddeder. `urun_dosyasi` MCP aracı aynı akışı sohbette durumsuz yürütür. Son doğrulama [kabul kaydında](docs/v186-kabul.md). Önceki canlı sürüm 28059cf.

# Stüdyo v185 · Fabrika masası

Yeni Fabrika bölümü: müşteriye öneri, spektrofotometre ve Hunter ile tek renk kararı, E150a–d karamel renk, şartname, reaktör ve proses adımları, kalite planı ve sertifika, ihracat durumu, sekiz ders. Aynı araçlar Danış cümlesinden açılır, sonuçlar isteğe bağlı olarak Claude ve ChatGPT’ye yalnız sayılarla gider. Üç yeni MCP aracı ve `/kilavuz` adresinde senaryolu kılavuz var. Son doğrulama [kabul kaydında](docs/v185-kabul.md). Önceki canlı sürüm b038499.

# Stüdyo v184 · Tek kutulu danışman ve uzman ekibi

İlk ekran tek kutu: kullanıcı ne istediğini yazar, uygulama reçeteyi, yapılışı, riskleri ve alternatifleri verir, hesap sekmelerini doldurur. Claude tasarlar, OpenAI denetler, her sağlayıcı talep başına en çok bir kez çağrılır. Sunucuda Claude anahtarı yoksa kişinin kendi Claude uygulaması MCP masasıyla tasarlar. Üretim sorunu, hazır ürün, ölçüm, hammadde ve stok soruları yerelde yanıtlanır. Telefonda alt menü, bilgisayarda sol menü var. 20 rollü rapor Araçlar altına alındı. Son doğrulama [kabul kaydında](docs/v184-kabul.md). Önceki canlı sürüm 22edce8.

# Stüdyo v183 · Tasarım motoru ve bilimsel dayanak

Reçeteler artık pigmente özel matris, ton, ürün uygunluğu ve dozla kuruluyor. Alternatif ürünler, yayımlanmış bulgular ve Claude ile ChatGPT’nin boş sayfadan tasarımı eklendi. Model reçetesi yalnız kural kapısından geçerse gösteriliyor. Son doğrulama [kabul kaydında](docs/v183-kabul.md). Önceki canlı sürüm 5bc4411.

# Stüdyo v182 · Çift motor ve canlı masa

Her çıktı ekrana gelmeden iki görevli kural motorundan, dört puanlı değerlendirmeden ve otomatik düzeltmeden geçiyor. Danışman birden çok pigment, E-kodsuz, O/W ve W/O seçenek veriyor. Claude ve ChatGPT uygulamaları anahtarsız ortak masada yazışabiliyor. Stüdyo tek menüde altı bölüme ayrıldı, hiçbir sekme kaldırılmadı. Son doğrulama [kabul kaydında](docs/v182-kabul.md). Önceki canlı sürüm 97fcfa8.

# Stüdyo v181 · Ortak uzman masası

Claude ve ChatGPT önerileri ortak biçimde okunuyor, hesap motorunda deneniyor ve kullanıcı onayıyla yeni reçete sürümü oluyor. Anahtarsız kopyala ve yapıştır yolu, kanıt düzeyi ve MCP oneri_dogrula aracı eklendi. Son doğrulama [kabul kaydında](docs/v181-kabul.md). Önceki canlı sürüm dd8ba1a.

# Stüdyo v180 · Danışman

Yerel danışman eksik bilgiyi açık varsayımlarla tamamlıyor, reçete ve kolon hattı tasarlıyor, sekmeleri dolduruyor. Token sınırı artık bağlantı hatası sayılmıyor. Claude incelemesi anahtar ve açma ayarı ister, varsayılan kapalı. MCP uç noktası salt okunur. İkinci güncelleme muadil, maliyet, üretim föyü ve deneme günlüğünü ekledi. Son doğrulama [kabul kaydında](docs/v180-kabul.md). Önceki canlı sürüm v179 (1203769).

# Stüdyo v179 · Girdi formu ve sektör bülteni

Ticari girdi ile hedef ürün bütün aşamalarda ortak ve denetlenen bir kimlik kullanıyor. Sektör nöbeti açık resmî kayıtlardan günlük bülten hazırlıyor. Son doğrulama [kabul kaydında](docs/v179-kabul.md). Canlı sürüm v178 (b5029b2). v179 dağıtılmadı. Sonraki somut adım, dal gönderimi ve kullanıcının açık yayın onayı.

# Stüdyo v178 · Son ürün doz serisi

Geliştirme dalında v177 kişisel oturum kontrollerine doz incelemesi eklendi. Çalışma anında canlı sürüm v176. Pilot seçimi, fikir aktarımı ve üretim incelemesi aynı kuralı kullanıyor. Gerçek hesap erişimi ayrıca doğrulanmalıdır.

# Stüdyo v177 · Kesintide güvenli çalışma

v176 mevcut Render hizmetinde. v177 Windows plan hatalarını akış içinde de tanır. Oturum izni korunabilen geçici sorunlarda sonraki deneme için elle katalog denetimi gerekir. Sağlayıcı testleri sentetiktir.

# Stüdyo v176 · İstenen ve dışlanan bileşenler

Yerel üretim ve fikir seçenekleri, uzman kapsamı ve normalize edilen adayların ortak bir kısıt denetimi var. Kısıtların sunucu önizlemesinde kaybolması onayı engeller. Haricî inceleme için mevcut hesap, onay ve kota kuralları geçerlidir. Ek model çağrısı yoktur. Bu çalışma sırasında canlı sürüm v174 olarak doğrulandı.

# Stüdyo v175 · Uzmanlara iletilen proje bilgileri

Yedi aşamada aynı kontrollü hedefler kullanılıyor. Formül ve ekipman kayıtları okunmadan ürün konusu, pigment ailesi ve belirtilen kısıtlar ayrıştırılıyor. Eski teknik inceleme ve deney kayıtları korunuyor. Ortam değişkenleri, erişim ve bütçe değişmedi. Ana dalın ve canlı hizmetin son doğrulanan sürümü v173.

# Stüdyo v174 · Özel arşiv sayımı

İşlev profili, kütle dengesi ve aynı ad/yüzde bileşimi ayrı hesaplanır. Excel açılışında ve şifreli kasada sayım yereldir. Ayrıntılı listeler oturum kapanınca temizlenir. Arşiv önerilerinde tekrarlı eklemeler, doğrulanmamış formül girdileri ve birden fazla olası tablo elenir. Teknik ön eleme bu tabloları ayrı bir amaçla sayabilir. Hedef sayının kimlik bazında doğrulaması için yetkili kayıt listesi gerekir.

# Stüdyo v173 · OpenAI kullanım denetimi

Kişisel plan, Windows API ve sunucu API oturumları ayrı gösterilir. Katalog, yanıt ve tüketim ayrı kayıtlardır. Kalan Windows oturum hakkı ve görevlerin azami çağrıları karşılaştırılır. Sunucu sayıları süreç kapsamındadır. Bağlantı, ücret, kalan plan kredisi veya üretim uygunluğu çıkarımı yapılmaz. Canlı sürüm ve bu dal ayrı doğrulanmalıdır.

# Stüdyo v172 · Kaynaklı deney hafızası

[Başlangıç](docs/v172-baslangic.md) · [Kılavuz](docs/studyo-v172.md) · [Windows](docs/windows-v172.md)

Yeni aşama deneyleri ön tahmin veya doğrudan ölçümle kayıt altına alınabiliyor. Öneri, gerekçe, risk, yöntem, önerilen ölçüt ve okunan kaynak bölümü yerel defterde ölçümle ilişkilendiriliyor. Kaynak kopyası ve eski sonuçlar yeni model isteğine eklenmiyor. Uygun geçmiş planı aynı pilotta tekrar seçmek model çağrısı yapmıyor.

Aynı projede aday, aşama, kütle, reçete veya proses değiştiğinde farklı kayıtlar birbirine karışmıyor. Yeniden yüklemede Windows oturumu alınmadan eski kartların düzenleme yetkisi oluşturulmuyor. Talep ekranı parti kütlesi açıkça ayırt edilemediğinde uyarıyor. Eski düz metin önerilerden kaynak veya gerçek ölçüm türetilmiyor.

# Stüdyo v171 · Aşama danışmanı

[Başlangıç](docs/v171-baslangic.md) · [Kılavuz](docs/studyo-v171.md) · [Windows](docs/windows-v171.md)

Aşama danışmanı stüdyoda yerel kontrol ve deney önerisini hazırlar. Onaylanan incelemede tasarım, proses, bağımsız denetim ve koordinasyon panelleri aynı model üzerinden çalışır. Son çağrı deney planını birleştirir. Web araştırması açıksa en fazla bir ek istek olabilir. Tek bir modelin farklı görevleri birbirini doğrulayan bağımsız bilimsel kanıt sayılmaz.

İş sürerken dönen öneri yalnız aynı yerel pilot bağlamında kullanılabilir. Hedefler ölçüm değildir. Reçete içeriği paylaşılmadığından modelin adaylar arasındaki gizli bileşim farklarını değerlendirdiği varsayılamaz. Aktarım kullanıcı seçimidir. Öneri yalnız deney planı alanını hazırlar.

# Stüdyo v170 · Bağlı deney yedeği

[Başlangıç](docs/v170-baslangic.md) · [Kılavuz](docs/studyo-v170.md) · [Windows](docs/windows-v170.md)

Kurutma bulgusu ile başlayan karşı deneylerde numune ve ölçümün içerik özeti artık tesis kaydına bağlanıyor. Bağlantı, sonraki bir karşı deneyden de izlenebiliyor. Kimlik ve içerik eşleşince operatör proje geçmişindeki ilgili olayı açabiliyor. Başlangıç içeriği saklanmayan eski kayıtlar ayrı etiketleniyor. Deney defterindeki gerçek veriler model isteğinin parçası değil.

Yeni .clpb akışı mevcut CLP ve CLPF dosyalarını korur. Proje geçmişleri IndexedDB içinde birlikte kaydedilir. Tesis defteri tarayıcı yerel deposunda kalır. İki depo tek işlem desteklemediğinden, ikinci yazım başarısızsa ilk adım korunur ve aynı dosyayla eksikler tamamlanabilir. Bu, sunucuyla otomatik eşitleme sağlamaz.

# Stüdyo v169 · Karşı deney kaydı

[Başlangıç](docs/v169-baslangic.md) · [Kılavuz](docs/studyo-v169.md) · [Windows](docs/windows-v169.md)

Deney planına aktarılan öneri, ölçüm kaydedilene kadar geçicidir. Kaydedildikten sonra ilk kayıt kimliği, iki hipotez, deney, durdurma koşulu ve operatör gözlemi aynı ölçümle birlikte tesis defterinde tutulur. Bu işlem yeni bir model isteği doğurmaz. Kayıtlar Deney hafızası ve ilgili pilotta görülebilir. Yeni veri, modeli eğitmez. Önceki önerilerin fiziksel sonuçlarını incelemeye yarar.

Windows başlatıcısı kılavuzu aynı kökende ve oturum denetiminden sonra sunar. Kaynak kurulumunda Markdown içeriği düz metin, taşınabilir pakette görselli PDF açılır. Ortak sunucunun bağlantısı v169 kılavuzuna gider.

# Stüdyo v168 · Anonim uzman incelemesi

[Başlangıç](docs/v168-baslangic.md) · [Kılavuz](docs/studyo-v168.md) · [Windows](docs/windows-v168.md)

Stüdyo, tesis denemelerinin belirsizlik durumunu ve kayıtlı kurutma bulgularını yerel olarak inceler. Kullanıcı isterse OpenAI incelemesini sınırlı teknik terimlerle başlatır. Sayısal ölçümler, notlar, reçete satırları, lot ve proje kimlikleri yeni inceleme isteğine eklenmez. Ölçüm defteri veya seçilen pilot değişirse eski sonuç engellenir. Yeni deney önerisi yalnız ilgili reçetenin formuna ve kullanıcı seçimiyle taşınır.

Şirket kontrol listesi sunucuda otomatik eklenmez. Taslak önizlemesinde arşiv seçildiyse yerel ve sunucu eşleşmelerinin yalnız izinli kontrol cümleleri gösterilir. Ölçüm incelemesinde arşiv seçimi kullanılmaz.

# Stüdyo v167 · Kurutma numunesi ve tekrar

[Başlangıç raporu](docs/v167-baslangic.md) · [Kılavuz](docs/studyo-v167.md) · [Windows](docs/windows-v167.md)

Stüdyo ve Projeler aynı drying olayını kullanır. İlk kayıtta talep, numune ve deneme aynı IndexedDB işlemiyle oluşur. Proje seçimi ve okuma aynı stüdyo projesi, sürüm, aday, parti kütlesi ve bileşenler üzerinden yapılır. Deneme kodu numune içinde tekildir. Ölçüm geçmişi açıldığında güncel değerlerin üzerine yazılmaz. Şifreli proje yedeği, rapor ve geri okuma da stüdyo kaynağını kullanır. Kayıt, OpenAI çağrısı başlatmaz.

# Stüdyo v166 · Besleme ve toz

[Başlangıç raporu](docs/v166-baslangic.md) · [Kılavuz](docs/studyo-v166.md) · [Windows](docs/windows-v166.md)

Doğrudan kurutma pilotlarında model, yerel tasarım, proses ve rapor aynı tartım satırlarını kullanır. Taşıyıcı, konsantre veya su miktarı reçeteyle uyuşmuyorsa pilot açılamaz. Eksik geri kazanım değerinde yalnız teori hesaplanır. Ekstraksiyondan sonraki kurutmanın besleme temeli ayrıdır. Yeni gözlemler tarayıcı belleğinde tutulur. OpenAI bağlantısı için ek istek, yeni yetki veya otomatik satın alma eklenmedi.

# Stüdyo v165 · Karşı inceleme ve ölçüm

[Başlangıç raporu](docs/v165-baslangic.md) · [Kılavuz](docs/studyo-v165.md) · [Windows](docs/windows-v165.md)

Matris, aşama ve ısı hedefleri uzman seçimine eklendi. İki teknik paneldeki her rolün ilk bulgusu ayrı denetim ve koordinasyon çağrılarında incelenir. Eksik bulgu eşleşme paydasında kalır. Kişisel ve API yolları aynı denetimi kullanır. Model çağrısı sayısı değişmedi. Daha kapsamlı çıktı token tüketimini artırabilir. Etkin modelin yanıt sınırında eksik inceleme kalırsa pilot açılmaz.

# Stüdyo v164 · Windows kişisel oturumu

[İnceleme](docs/v164-baslangic.md) · [Kılavuz](docs/studyo-v164.md) · [Windows](docs/windows-v164.md)

Dört uzman paneli aynı anonim teknik özet üzerinden kişisel planda çalışabilir. Seçilen modelin erişimi görev sırasında yeniden denetlenir. Oturum anahtarları işlem belleğinde kalır. Plan ile API birbirine geçiş yapmaz. Testte sağlayıcı ve kimlik yanıtları simüle edildi. Gerçek kullanıcı izni, hesap kotası, kredi ayarı ve canlı model yanıtı açık kalır.

# Stüdyo v163 · Yerel fizibilite

[İnceleme](docs/v163-baslangic.md) · [Kılavuz](docs/studyo-v163.md) · [Windows](docs/windows-v163.md)

Yerel fikir, denetimden geçen OpenAI fikir kartı ve ana reçete listesi aynı karşılaştırmayı kullanır. Mevcut kütle, tesis, deney geçmişi ve mevzuat ön kontrolüne bağlanır. Ek model isteği veya kalıcı satış kaydı oluşturmaz. Deney sapması ve teknik duruş kuralları geçerlidir. Harici envanter veya canlı satış entegrasyonu yoktur.

# Stüdyo v162 · Arşiv karşılaştırması

[Başlangıç](docs/v162-baslangic.md) · [Kılavuz](docs/studyo-v162.md) · [Windows](docs/windows-v162.md)

Salt okunur karşılaştırma dosya, sayfa ve tam kapsam sayılarını ayırıyor. İki yerel rapor aynı ekranda açılabilir. Özetin doğrulanması, onu üreten envanterin yetkisini veya güncelliğini kanıtlamaz. Kaynak ve reçete kimlikleri ayrıca incelenmeli. Kimlik, model bütçesi, arşiv filtresi ve üretim verisi değişmedi.

# Stüdyo v161 · Karar ve rol dökümü

[Başlangıç](docs/v161-baslangic.md) · [Kılavuz](docs/studyo-v161.md) · [Windows](docs/windows-v161.md)

Yarım kalmış incelemede teknik duruş, aralık çatışması ve görev dağılımı saklanıyor. Eksik incelemeyle üretim tasarımı ya da fikir sentezi çağrılmıyor. Kullanıcı açık kontrolün kaynağını inceleyip mevcut pilotuna dönebilir. Tek modeldeki rol yanıtları ayrı bilimsel kanıt sayılmaz. Gerçek hesap yanıtı, üretim izni ve saha doğrulaması açık.

# Stüdyo v160 · Proses hedefleri

[Başlangıç](docs/v160-baslangic.md) · [Kılavuz](docs/studyo-v160.md) · [Windows](docs/windows-v160.md)

Proje, stüdyo, yerel pilot ve uzman işi aynı talep okuma işlevini kullanıyor. Negatif sıcaklık, birleşik süre, belirgin parti miktarı ve yeni süreyle revizyon kapsandı. Hatalı talep yeni uzman çalışması başlatmıyor. Güncelleme öncesi oluşturulan taslakları, ölçümleri ve açık işleri geriye dönük değiştirmedik. Eski hedefleri tekrar kontrol edin. Hesap harcama izni ve fiziksel süreç doğrulaması açık.

# Stüdyo v159 · Kesinti sonrası uzman notları

[Başlangıç](docs/v159-baslangic.md) · [Kılavuz](docs/studyo-v159.md) · [Windows](docs/windows-v159.md)

Kullanılabilir bir ara kayıt varsa bağlantı, kota veya sağlayıcı yetki hatasından sonra aynı oturumda kaynak, deney ve sınırlama incelenebilir. Teknik duruş işaretli notlar yerel pilota taşınmaz. Windows oturumunda kalan çağrı sayısı devam öncesinde yeniden kontrol edilir. Gerçek harcama yetkisi açık.

# Stüdyo v158 · Bulgu ve kaynak metni

[Başlangıç](docs/v158-baslangic.md) · [Kılavuz](docs/studyo-v158.md) · [Windows](docs/windows-v158.md)

Uzmanların ilk bulgusu, seçilen fikir ve üretim kaynak notu için erişilmiş cümleler işaretlenir. Kullanıcı kaynak bağlantısını ve deney sınırını açabilir. Pilot aktarımında fikir kayıtları yerel katalogdan ayrı kalır. Model görüşünün bilimsel desteği ve tesis doğrulaması insan incelemesi gerektirir. Gerçek OpenAI harcama yetkisi açık.

# Stüdyo v157 · Windows OpenAI API oturumu

[Başlangıç](docs/v157-baslangic.md) · [Kılavuz](docs/studyo-v157.md) · [Windows](docs/windows-v157.md)

Çevrimdışı başlatıcı korunur. Açık ücret onayı, geçici model anahtarı ve kullanıcı tarafından belirlenen çağrı tavanı ile aynı stüdyonun uzman işlevleri Windows üzerinde kullanılabilir. Yerel oturum Render erişimini değiştirmez. Gerçek sağlayıcı harcama sınırı ve kişisel plan uygunluğu doğrulanmadı.

# Stüdyo v156 · Lot referansları

[Başlangıç](docs/v156-baslangic.md) · [Kılavuz](docs/studyo-v156.md) · [Windows](docs/windows-v156.md)

Yeni lotun hedefi ve kaynak ölçüm aralığı ayrı karşılaştırılır. Kaynak kararı kullanıcının belge incelemesine dayanır. Fikir ve reçete önerilerinde yerel eşleşme ek çağrı yapmaz. Gerçek OpenAI harcama sınırı ve fiziksel deneyler açık.

# Stüdyo v155 · Tahmin ve ölçüm

[Başlangıç](docs/v155-baslangic.md) · [Kılavuz](docs/studyo-v155.md) · [Windows](docs/windows-v155.md)

Mühendis öngörüsü ilk ölçümden önce tesis defterine kaydedilir. Reçete kaynağı, hedef sapması, tahmin hatası ve karşılaştırılabilir önceki ölçüm ayrı izlenir. Özellik çevrimdışı çalışır. Gerçek OpenAI harcama sınırı ve saha ölçümleri açık.

# Stüdyo v154 · Eşzamanlı uzman incelemesi

[Başlangıç](docs/v154-baslangic.md) · [Kılavuz](docs/studyo-v154.md) · [Windows](docs/windows-v154.md) · [Paneller](docs/specialist-agents.md)

Yeni talep için kullanıcı seçimiyle tasarım ve proses panelleri birlikte çalışabilir. Her panelin durumu ve tüketimi ayrı izlenir. Koordinasyon, teknik duruş, yetki ve tek kullanımlık devam kuralları korunur. Gerçek API harcama sınırının değiştiği doğrulanmadı.

# Stüdyo v153 · Arşiv işlevleri

[Başlangıç](docs/v153-baslangic.md) · [Kılavuz](docs/studyo-v153.md) · [Windows](docs/windows-v153.md)

Dengeli tabloların belirsiz işlevleri kaynak satır ve belge sürümüyle ilişkilendirilebilir. Seçilen satırların etkisi önce gösterilir. Karar geçmişi yalnız şifreli kasayla geri gelir. Eski sekmeden kayıt ve dışa aktarma engellenir. Erişim sınırı ve onaylı ana arşiv eşleştirmesi ayrıca izlenmelidir.

# Stüdyo v152 · Renk ve verim deneyleri

[Başlangıç](docs/v152-baslangic.md) · [Kılavuz](docs/studyo-v152.md) · [Windows](docs/windows-v152.md)

Reçete kartındaki deney serisi hazır hız ve süre aralıkları, cihaz, lot, yöntem ve reçete sürümüne bağlıdır. Merkez tekrarlarını, uyumsuzluğu ve ayrı doğrulama sonucunu izler. Hesap yereldir. Önceki OpenAI erişim sınırı ayrıca izlenmelidir.

# Stüdyo v151 · OpenAI erişim kontrolü

[Başlangıç](docs/v151-baslangic.md) · [Kılavuz](docs/studyo-v151.md) · [Windows](docs/windows-v151.md)

- Hız ve harcama sınırlamaları ayrıldı. Yanıt isteğinde görülen harcama veya yetki sorunu aynı süreçte kendiliğinden açılmaz. Yerel araçlar çalışır. Mevcut özel görev dizini varsa duruş bilgisi burada korunur.
- Erişim panelinde katalog ile ayrı onay gerektiren tek Responses denemesi bulunur. Süreli onay, seçilen model ve sunucu kimlik bilgileri değişince kullanılamaz. Eski görev tekrarlanmaz.
- Önceki gerçek anahtar harcama sınırının kalktığı doğrulanmadı. Model testleri sentetik. Geçmiş ret kodu yeni sunucuya kopyalanmadı. Sağlık yanıtındaki yapılandırma gerçek model yanıtını garanti etmez.

# Stüdyo v150 · uzmanlar arası denetim

[Başlangıç](docs/v150-baslangic.md) · [Kılavuz](docs/studyo-v150.md) · [Windows](docs/windows-v150.md) · [Çalışma biçimi](docs/specialist-agents.md)

- OpenAI üretim, danışma ve fikir akışında ayrı teknik panellerin ardından önce denetim sonra koordinasyon çalışır. Dört panel korunur. Roller aynı modelde yürütülen görevlerdir.
- İlk bulgular rol kimliği üzerinden iki çağrıdan gelen gerekçelere bağlanır. Teknik duruş genel olumlu görüşle kaldırılmaz. Eksik karşı inceleme ek tasarım veya sentezi önler. Kayıtlı kararlar salt okunur kalır. v149 sunucu görevleri yeni sürümde yeniden oynatılamaz.
- Gerçek sağlayıcı harcama sınırının değiştiği doğrulanmadı. Yeni ücretli çağrı yok. Windows paketi yerel çalışır. Denetim ekranının örnekleri sentetiktir.

# Stüdyo v149 · parti düzeltme ve paçal

[Başlangıç](docs/v149-baslangic.md) · [Kılavuz](docs/studyo-v149.md) · [Windows](docs/windows-v149.md)

- Kaynak, son kapalı parti ölçümü veya operatör girişidir. Başlangıç şarjı net ürün yerine geçmez. Yeni deneme kararı, yöntem ve ölçüm payları ayrı tutulur. Kalite ekranındaki tek onay kutulu seyreltme yerini ortak deftere bırakır. Önceki saf hesaplar korunur.
- BatchReview verilen stok ve kapasite sınırlarıyla nominal hedefleri çözer. Pilot terazi adımı verilirse yuvarlama ve yarım adım uçları taranır. Doğrusal varsayımı olmayan ölçütler mevcut Brix, titrasyon ve ΔE00 araçlarıyla ayrılır.
- Kaynak ve girdilerin yerel kalite projeleri taranır. Kayıtlı giriş zincirleri, açık uygunsuzluk, COA, stabilite, faz, renk ve pilot incelemeleri kontrol edilir. Proje değiştiğinde etkin sonuç geçersizleşir. Kayıtlı bir incelemenin sürümü değişmişse yeni deneme gerekir.
- Uygunluğu yalnız ilgili kişi yazılı dayanakla beyan edebilir. Sistem bir kimlik veya imza doğrulama makamı değildir. Tarayıcıdaki incelemeler ve tekrarlar .clpf içindedir. Proje yedekleri ayrıdır. Ticari veriler modele verilmez. Uzak üretim sisteminde herhangi bir işlem yapılmaz.

# Stüdyo v148 · kesikli proses takibi

[Başlangıç](docs/v148-baslangic.md) · [Kılavuz](docs/studyo-v148.md) · [Windows](docs/windows-v148.md)

- Reçete kartındaki **Proses eğrisini izle** doğrudan tesis defterine gider. Isıtma veya durdurma komutu üretmez. Karamelde renk gücü, konsantrasyonda Brix, kesikli kurutmada yaş bazda nem izlenir. Ekstraksiyon ve diğer kesikli işlemlerde özellik seçilir.
- ProcessCurve her parti için gerçek gözlem dakikaları, rota, ölçüm yöntemi, birim, hat, yük ve yerel teknik seri bilgisini korur. Tarayıcıya girilen numuneler, tahmin, gerçek hedef geçişi ve ara değerler ayrıdır. Geçmiş sınamaların hatası ve alınmayan kayıtlar görünür.
- Tesis defterinde isteğe bağlı processRuns alanı vardır. Açık kayıtlar yalnız yeni satır alır, kapananlar korunur. İki şifreli yedekte aynı kaydın eski ve uzatılmış biçimi varsa doğrulanan uzun biçim kalır. Çakışan geçmiş reddedilir. Bu özellik tek tarayıcı profiline aittir. Sunucuya veya OpenAI'ye ölçüm, kimlik ve ticari veri taşımaz.
- Test verileri sentetiktir. Gerçek tesis aralıkları ve gelecekteki tahmin hatası için ayrı saha denemesi gerekir. Model kotasının değiştiği doğrulanmadı. Özel arşivin birebir kapsamı ve fiziksel telefon kabulü açık.

# Stüdyo v147 · sapma takibi ve tekrar ölçümleri

[Başlangıç](docs/v147-baslangic.md) · [Kılavuz](docs/studyo-v147.md) · [Windows](docs/windows-v147.md)

- PilotReview eski ölçümleri korur. Tamamen sınır dışında kalan bir sonuç yeni numune ve aynı yöntemle takip edilebilir. Koşul değişikliği ayrı seri gerektirir. Aralık içi tekrarın ardından rumuz ve gerekçeyle değerlendirme kaydı alınır. Yeni sapma incelemesi başlatmak için önceki karar yeniden açılabilir.
- Birden çok sapma varsa yalnız incelenen zincirin uyarısı kalkar. İnceleme üretim veya resmî kalite kabulü sağlamaz. Başarısız eski aile notları, kesin serilerden ayrı kalır.
- Otomatik seçim bekleyen adaydan sonraki teknik olarak uygun adayı arar. OpenAI fikir aktarımı, yerel danışman, manuel proses seçimi, hesap alanlarına aktarım ve tartım çıktısı açık sapmayı yeniden denetler. Taslak hesap ve ölçümler görülebilir.
- Deney hafızası tarayıcı profiline aittir. İlk ölçümlerin kesin sınıflanan kısmı aynı teknik seri ve tasarım kaynağı içinde gösterilir. Bilinmeyen belirsizlik, sınırla örtüşen ölçüm ve tekrarlar ayrıca sayılır. Bunlar resmî veya istatistiksel bir başarı iddiası oluşturmaz.
- Mevcut tesis defterinde trials ve trialReviews alanları isteğe bağlıdır. Yeni kayıtlar .clpf dosyasıyla yedeklenir. Özel veriler yapay zekâ isteğine otomatik eklenmez. Bu sürüm yeni bir sağlayıcı hesabı ya da üretim şeması gerektirmez.

# Stüdyo v146 · Excel arşivinden pilot karşılaştırmasına

[Başlangıç incelemesi](docs/v146-baslangic.md) · [Kılavuz](docs/studyo-v146.md) · [Windows](docs/windows-v146.md)

- XLSX okuması tarayıcı içinde, formül yürütmeden ve bağlantıları izlemeden çalışır. Dosya tekrarları, sayfa sorunları ve işlev profili ayrı sayılır. %100 kütle kontrolü üretim onayı vermez. PowerShell denetimi, sunucu arşivi ve tarayıcı önizlemesi farklı kapsamları ölçer. 413 hedefinin birebir doğrulanması için bağımsız kaynak envanteri gerekir.
- Stüdyo pilotunda mevcut cihaz tabloları hammadde adı, işlev aralığı ve kütle örtüşmesine göre karşılaştırılır. Benzer ailelerde form eşitliği varsayılmaz. İsim farkı olan satırlara sayısal fark atanmaz. Aday ve ölçümler değişmez.
- Seçim ve yedekten açma belleğe yazılır. Kalıcı kasa açık onay ister. Oturum değişimi, sayfadan ayrılma ve kapatma görünür karşılaştırmayı temizler. Dışa aktarım yalnız mevcut şifreli kaydı parolayla doğruladıktan sonra mümkündür.
- Mevcut sunucu, OpenAI izinleri, maliyet sınırları, üretim veritabanı ve kimlik sistemi değişmedi. Son gerçek OpenAI yanıtı anahtar harcama sınırına takıldı. Yerel teknik hafıza dış model gerektirmez.

# Stüdyo v145 · uzman görevlerini devam ettirme

Başlangıç 17337cc. Durum sorgusu ve cihazda saklanan ara notlar mevcuttu. Sunucuda durmuş görevlerde tamamlanmış araştırma, uzman yanıtları ve tasarım aşamaları tekrar kullanılmıyordu.

- Sunucu geçici hata ve işlem kesintisinde uygun tek sunuculu iş için ek çağrı tavanı, aşama, teknik hedefler ve tek kullanımlık onay sunar. Yalnız eksik aşamalar yürütülür. Eski işlem yeniden başlatılmaz. Girdi değişikliği, iptal, süre, erişim ve kota denetimi yapılır.
- Kayıtlar bellekte tutulur. Özel görev dizini yapılandırılırsa diske şifreli yazılır. Bellek kalıcı değildir. Mevcut Render hizmetinde kalıcı disk doğrulanmadı. Tarayıcıdaki korumalı ara notlarla yerel pilota geçiş korunur. Çevrimdışı Windows paketi sağlayıcıya bağlanmaz.
- API anahtarının 429 harcama sınırının değiştiği doğrulanmadı. Yeni ücretli istek gönderilmedi. Kullanıcı kaydı, üretim şeması ve bütçe değişmedi. Ayrıntılar TEST_MATRIX.md, docs/specialist-agents.md ve docs/release.md içindedir.

# Stüdyo v144 · renk denemesi

Başlangıç 0a12b4d. İki pigment için sabit 40 basamak kullanan arama, birbirinden ayırt edilemeyen deneyleri, bağımsız kontrol sapmasını ve pilotun tam kütle dengesini izlemiyordu.

- public/colour-advisor.js tekli, ikili ve üçlü deneme noktalarıyla sınırlanan bölgede en yakın noktayı bulur. Tekrar farkının ayıramadığı yönler durur. Aynı yöntemdeki CIELAB ve Hunter Lab akışları birbirinden ayrıdır. Net absorbans ve E1% bu hesaba girmez.
- public/expert-panel.js üzerinden uygun pilotun gramlarını yükleme, kontrol tartımı, düzeltme ve yeniden ölçüm bağlıdır. Kayıt değişmez. Özellikle kontrol sapması sınır dışındayken tartım ve model isteği durur. Renk danışmanı kontrol sınıfını paylaşabilir. Ham değer ve isim göndermez.
- Gerçek model erişimi için önceki 429 harcama sınırı açık kalır. Yeni gerçek istek yok. Fiziksel pilot ve cihaz kalibrasyonu ayrıca gerekir. TEST_MATRIX.md ve docs/release.md dosyalarına bakın.

# Stüdyo v143 · teknik karşılaştırma ve deney sonuçları

Başlangıç 9d3a72f. OpenAI fikir sonucu metinde kalıyor, talebe eklenen amaç ifadesi sondaki parti kütlesini düşürebiliyor, uzman aralıkları aynı kapsamda karşılaştırılmıyor ve deney notları model kökeni ile belirsizliğe göre ayrılmıyordu.

- Amaç ayrı alana taşındı. Kimlik doğrulamalı kapsam önizlemesi model araştırması yapmaz. Uzman panellerinin kararları, çelişkileri ve sonraki deneyleri özetlenir. Açık teknik duruşta tasarım çağrısı yapılmaz.
- Seçilebilir fikirler yerel şablonlara eşlenir. Açılan tek adaya ait reçete, proses, kalite ve deney aktarılır. Yeni çalışma, oturum, hedef ve başarısız deneme değişikliklerinde eski öneri engellenir.
- Deney sonuçları aynı bileşim, aşamalar, hedefler ve kütle için yöntem, deney, model kökeni ve kabul aralığına göre gruplanır. Tesis yedeğiyle taşınır. Kalite kararı veya bağımsız model doğrulama oranı üretilmez.
- Açık bağımlılıklar arasında gerçek OpenAI anahtar sınırı, gerçek cihaz kalibrasyonu, arşiv kapsamı ve fiziksel iOS doğrulaması sürüyor. Ücretli servis açılmadı. Deneyler ve tarayıcıdaki pilotlar bu cihazın kişisel profili içindir.

# Stüdyo v142 · cihaz kapasitesi ve belgeli lot karşılaştırması

Başlangıç sürümü 07ec1ff. Tesis defteri tek son kapasiteyi saklıyordu. Proje içindeki COA hesapları pilot reçetenin tartımına bağlanmıyordu. Tesis yedeği yalnız düz JSON idi. Mevcut proje zinciri, asitlik, renk ve kurutma hesapları korunarak bu üç açık ele alındı.

- plant-profile.js aynı tip cihazları yük, hacim, tartım ve beyan edilen proses sınırlarına göre süzer. Debi ve hazırlık yoksa süre bilinmiyor. Aşama geçişlerinde kütle kendiliğinden taşınmaz.
- factory-lab.js, ChemAssay.plan ve ChemProjects.repository üzerinden aynı talebin iki kontrollü lotunu okur. Karşılaştırma, dört kontrol, belge kodu, son kullanım tarihi, stok ve iki girdi sınırını gerektirir. Sürüm değişiminde kayıt engellenir. Net kütle, enerji, su ve ek maliyet önceki partiden taşınmaz. Lot denemesi ayrı kayıttır. Resmî kalite kararı ve otomatik stok hareketi yok.
- Tesis ve proje dosyaları farklı başlıklarla şifrelenir. Eski JSON aktarımı ve tarayıcı kaydı korunur. Tesis verileri sadece yerel tarayıcı profilinde tutulur. Tarayıcı içi şifreli kasa veya ortak stok veritabanı sağlanmaz.
- OpenAI için son canlı üretim girişiminin anahtar harcama sınırı devam eden açık bağımlılık. Tekrar deneme veya ücretli ek hizmet yok. Kişisel plan yetkisi doğrulanmadı. Arşivde 413 kayıt için birebir doğrulama ve gerçek cihaz kalibrasyonu açık. Yeni süreçlerin teknik ve kalite uygunluğu tesis doğrulamasına bağlı.

# Stüdyo v141 · görev kurtarma ve arşiv ön incelemesi

v140 canlı web sürümü ile geliştirme dalındaki Windows paketi korundu. RAM tabanlı işlerin kaybı, kimlik değiştirmede tek yuvalı bilet, ayrıştırıcının dışladığı atıfların ikincil yola sızması ve otomatik düz metin talep kaydı ele alındı. Erişim anahtarı başına şifreli cihaz kaydı ve isteğe bağlı tek sunucu günlüğü eklendi. Sunucu kaydı yoksa yalnız korunmuş bilgilerle yerel deneye geçilebilir.

[Stüdyo](docs/studyo-v141.md) · [Windows](docs/windows-v141.md) · [Önceki gerçek OpenAI tanısı](docs/v140-kabul.md). API anahtarı harcama limiti değişikliği doğrulanmadı. Gerçek yeni çıkarım yapılmadı. Otomatik ücretli tekrar, yeni altyapı ve üretim veri değişikliği yok.

# Stüdyo v140 · sürüm notları

PR #176 birleşti. Çalışma mevcut ChemLab Pro uygulamasında ve codex/infinity-v138 geliştirme dalında sürdü. v139 ana sürümü c9eaf0e ile geliştirme dalındaki iki ek kayıt korundu. Önceki sürümde fikir ve sorun sekmeleri çevrimdışıyken yalnız ürün pilotuna dönüyordu. Bir HTTP 429 yanıtının sebebi ve model görünürlüğü birbirinden ayrı izlenemiyordu. Yeni sürüm bu eksikleri, devam eden işlemlerde sekmeler arası proje değişimini ve açık yayın takibini ele alıyor.

[Stüdyo kılavuzu](docs/studyo-v140.md) · [Testler](TEST_MATRIX.md). Yerel kayıtlar aynı tarayıcı profili içinde paylaşılır. Arka plan görevleri sunucu belleğindedir. Yayın öncesinde bekleyen işleri kontrol edin. Tesis geçerlemesi ve ayrı yetki isteyen kaynaklar açık kalır.

# Tarihsel kayıt · 10 Aralık 2026

- Mimari tarama [denetim raporunda](docs/architecture-audit.md). Express sunucusu, tek sayfa uygulaması, cihazdaki kayıtlar ve yetki kontrollü özel arşiv ayrı katmanlar.
- PR #176 taslak. GitHub ve Render önizleme bağlantısı doğrulandı. Bu fazda canlı sürüm ve üretim verileri değiştirilmedi.
- Arşiv özetleme, model bağlamı izin listesi, 429 beklemesi, tek sağlayıcı ayrımı, yerel mod ve tarayıcıdaki seyreltme hatası ele alındı. 175 Node testi ve Edge üzerinde 12 panelin üç boyutta açılışı denetlendi.
- Açık konular arasında özel arşiv tamlığı, cihazlar arası eşitleme, gerçek sağlayıcı kotası, CI faturalandırma sorunu ve üretim ortamının ayrı arşiv erişim ayarı var. Gerçek model testi yapılmadı.
- Ölçülen dalga boyu, blank, DF ve rapor aktarımı düzeltildi. CIEDE2000 ve Hunter Lab ayrıldı. Kurutmada teorik ve ölçülen sonuçlar ayrıldı. 179 Node testi ve üç Edge görünümü geçti.
- Proje masasında yerel inceleme ve onaylı aktarım, sekme oturumuyla sınırlı erişim anahtarı ve isteğe bağlı araştırma eklendi. 197 Node testi ve üç yerel Edge görünümü geçti. Üretim doğrulaması bekliyor.
- Ana pigment ticari form kaydı, açık taşıyıcı seçimi, yerel sürüm harmanı ve yükleme öncesi yedekleme eklendi. 202 Node testi ve üç Edge boyutu geçti. Özel arşiv satırları harman aracına açılmadı.
- Özel ortamda dosya yapısı ve veritabanı özetleri salt okunur kontrol edildi. Kopyalar ve okuma hataları var. Çalışma kitabı, sayfa ve tekil reçete sayıları ayrılmalı. Otomatik veri yüklenmedi. TR/EN arama ve tekrar filtresi eklendi. 203 Node testi ve yerel Edge çevrimdışı denemesi geçti.
- Özel kaynaklar paket, çalışma kitabı ve sayfa okuma hatalarına ayrıldı. İşlev ve oran aralıkları için isteğe bağlı karşılaştırma eklendi. Kapsam özel ortamda ölçüldü. 208 Node testi ve yerel Edge kontrolleri geçti.
- Proje, numune, ölçüm, şikâyet ve CAPA geçmişi IndexedDB üzerinde sürümlendi. Kalite çerçeveleri ayrıldı. Şifreli proje aktarımı ayrı profilde sınandı. 213 Node testi, 13 bölüm ve çevrimdışı kontrol geçti.
- Kalibrasyon, numune derişimi ve başlangıç ölçümüne bağlı renk takibi eklendi. 216 Node testi ve üç Edge boyutu geçti.
- Teknik satış için üç aday, doz dönüşümü, isteğe bağlı kayıp ve fiyat içermeyen talep aktarımı eklendi. 218 Node testi ve 13 bölümün üç Edge boyutu geçti.
- Açık OpenAI etkinleştirme anahtarı, yerel iki yanıt karşılaştırması, kısa bağlantı testi ve kesin yüzde denetimi eklendi. 219 Node testi ve üç Edge görünümü geçti. Gerçek model çağrısı yapılmadı.
- Beş yerel pilot şablonu, ölçülen kütle farkı, onaylı aktarım ve düzenlenebilir geçmiş kopyası eklendi. 222 Node testi ve 13 bölümün üç Edge görünümü geçti. Ham ortak proje AI gövdesinden çıkarıldı.
- Ekstraksiyon pilot ölçümleri, akış kapanışı, kuru madde, belirteç ve çözücü geri kazanımı, girdi ölçekleme ve kalite aktarımı eklendi. 225 Node testi ve üç Edge görünümü geçti.
- 16 kabul senaryosunun yazılım ve saha durumu ayrıldı. Kaynak taraması sunucuya taşındı. 226 Node testi ve Edge üç boyutta geçti. Önceki SHA üzerinde iki GitHub Actions işi adım göstermeden başarısız oldu.
- Kalibre ölçümden numune geçmişine kullanıcı onaylı metin aktarımı ve proje raporu eklendi. 226 Node testi, Edge üç genişlik, çevrimdışı kabuk ve şifreli geri yükleme geçti.
- İsteğe bağlı şifreli proje eşitlemesi ve sürüm çatışma denetimi eklendi. 229 Node testi ve iki ayrı Edge profiliyle yerel eşitleme geçti. Kalıcı sunucu yapılandırılmadı.
- PostgreSQL deposu isteğe bağlı eklendi. PGlite üzerinde şema ve SQL izin denetimleri, sahte PostgREST taşıması, 230 Node testi, çevrimdışı arayüz ve iki Edge profili geçti. Supabase yerel hizmeti yok. Üretime uygulanmadı.
- Arşiv metin ve bileşen kanıtı ayrıldı. Genel pilot kontrol listesi, iç rapor seçimi ve bir defalık AI onayı eklendi. Salt okunur kapsam taraması hücre önbelleği ve çalışma kitabı ilişkilerini ayırıyor. 233 Node testi ve üç Edge görünümü geçti.
- Üretim ve kalite aktarımında parti değerleri ve proses türü sabitlendi. Üç rapor kapsamı ayrıldı. 237 Node testi, üç Edge genişliği ve iki profilli eşitleme geçti.
- A/B ticari form, aile filtreleri, berrak çözelti ve susuz yağ pilotu eklendi. 239 yerel test ve üç ekran genişliği ile iki profilli eşitleme geçti.
- İki ön karışımın kütle dengesi, tabaka ölçümü ve numune taslağı eklendi. 241 yerel test ve Edge kontrolleri geçti. GitHub işlerinde çalıştırıcı ve adım görünmüyor.
- Numune hedefleri ve sürüme bağlı stabilite raporu eklendi. 242 yerel test ve Edge kontrolleri geçti. Eski kayıtlar hedef olmadan açılıyor.
- Yerel arşiv kapsamı sabit dışlama kategorilerine ayrıldı. Kaynak içerik ve sayılar özel ortamda kaldı. 243 yerel test geçti.
- Ücretsiz Gemini modeli teyidi ve iki sağlayıcı için süreç bazlı istek sınırları eklendi. Yeni sunucu ayarları README içinde. 246 yerel test ve Edge kontrolleri geçti. Model çağrıları yalnız taklit edildi.
- Bağlantı betiği tek deneme ve gizli yanıtları günlüğe yazmama ilkesiyle güncellendi. 247 yerel test ve Edge kontrolleri geçti. Gerçek hesap kotası doğrulanmadı.
- Ortak raporda reçete ve proses farkları, tek taraflı hedefler ve kullanıcı onayı denetlendi. 249 yerel test, üç Edge ekranı, çevrimdışı erişim ve iki profil geçti. GitHub denetimlerinde çalıştırıcı ve adım görünmüyor.
- Matris ve ısıl işlem kontrolü prosese, kaliteye ve etkin rapora bağlandı. 252 Node testi ve Edge kontrolleri geçti. Gerçek model, numune ve saha doğrulaması yapılmadı.
- Sıvı parti aktarımı, tek tankta eşit yükler ve süre ön hesabı eklendi. 254 Node testi, üç genişlik, çevrimdışı çalışma ve iki profil geçti. Ekipman saha yeterliliği sınanmadı.
- Gıda pilotu ve renklendirici için ölçülen çıkış, tank süresi ve üç senaryolu yerel maliyet karşılaştırması eklendi. 258 Node testi ve Edge kontrolleri geçti.
- Numuneye bağlı COA, limit ve yöntem karşılaştırması, tedarikçi uygunsuzluğu ve gerekçeli tekrar kontrol eklendi. 261 yerel test ve Edge kontrolleri geçti.
- Proje içi ileri ve geri izlenebilirlik, bağlantı düzeltme, COA ve açık bulgu gösterimi eklendi. 264 yerel test ve Edge kontrolleri geçti.
- Sonraki adım pazar, kullanım amacı ve doz temelini satış ve formülasyon akışında denetlemek. Arşiv için yetkili ana listeyle özel ortamda mutabakat gerekli. Öncesinde eksik başlık ve tek işlevli kayıtlar otomatik reçete sayılmamalı. Gerçek arşiv tamlığı, kalıcı sunucu ayarı, sağlayıcılar, CI ve saha kabulü açık.

### Pazar ve doz ön incelemesi
Satış ve formülasyonda ortak pazar seçimiyle çalışan oturumluk kontrol eklendi. Kaynak doğrulaması kullanıcıya ait. Otomatik mevzuat güncellemesi, kalıcı kanıt dosyası ve çoklu katkı toplamı açık. 266 Node testi, Edge 1440/390/320, çevrimdışı kabuk ve iki profilli yerel eşitleme geçti. Gerçek sağlayıcı çağrısı yapılmadı.

### Aynı analitin birden çok kaynaktan gelişi
Satış ve formülasyonda bileşen katkılarını birleştirme, onay yenileme ve yerel JSON çıktı tamamlandı. 268 Node testi, Edge 1440/390/320, çevrimdışı açılış ve iki profilli eşitleme geçti. Farklı analitlerin yasal grup eşdeğerleri ve kalıcı proje kanıtı açık. Sonraki adım bilimsel kaynaklarda güvenilirlik ve uygulanabilirlik kaydı. Gerçek sağlayıcı, özel arşiv, CI ve fabrika kabulü henüz doğrulanmadı.

### Araştırma defteri
Modelden bağımsız konu araması, bir saatlik oturum önbelleği, kaynak türü ve yerel not dışa aktarımı eklendi. Türkçe mevzuat teriminin ikinci süzmede kaybolması düzeltildi. 269 Node testi ve Edge üç ekran, çevrimdışı ve iki profil kontrolleri geçti. OpenAlex ve sağlayıcılar simülasyonla sınandı. Önceki GitHub iş akışları başarısız. Sonraki adım açık erişimli literatür servisinin çalıştığını yalnız genel bir konuyla sınamak ve servis kısıtlamalarını kullanıcıya anlaşılır biçimde bildirmek. Proje kanıtı, arşiv mutabakatı ve saha kabulü açık.

### Canlı araştırma bağlantısı ve resmî belge kontrolü
Yerel API üzerinden gerçek OpenAlex sorgusu sekiz künye döndürdü. Windows-1254 metinler ve boş HTTP 202 yanıtları düzeltildi. Ayrı canlı belge kontrolünde dokuz Türkçe belge ön elemeden geçti. AB metinleri yalnız bağlantı olarak kaldı. 271 Node testi, Edge üç ekran, çevrimdışı ve iki profil kontrolleri geçti. GitHub Actions çalıştırıcı bilgisi olmadan hata verdi. Sıradaki adım araştırma ve pazar kayıtlarını özel proje geçmişiyle ilişkilendirmek. DOI eşleşmesi, özel arşiv tamlığı, gerçek model erişimi ve fabrika kabulü açık.

### Talep sürümüne bağlı incelemeler
Araştırma notu ve pazar kaydı önizleme, onay, talep sürümü, geçmiş, takip raporu, şifreli yedek ve eşitleme ile bağlandı. 273 Node testi, Edge 1440/390/320, çevrimdışı ve iki profil denetimleri geçti. Sonraki adım endüstriyel senaryolarda gerçek ve sentetik kanıt ayrımını gözden geçirip karar desteğinin eksiklerini gidermek. Üretim verisi, gerçek modeller, arşiv mutabakatı ve saha doğrulaması açık.

### Satış aktarımı
Çift tıklama işleyicileri ve ilk alternatifin kendiliğinden uygulanması kaldırıldı. Yeni satış taslağı önceki reçeteyi devralmıyor. Önerilmeyen veya metni değişmiş talep aktarılmıyor. 273 Node ve üç boyutta Edge, çevrimdışı, iki profil geçti. Satış yanıtları sentetik. Sonraki adım pazar incelemesindeki olumsuz sonucu satış ve pilot aktarımında kullanmak.

### Etkin pazar incelemesinin aktarıma etkisi
Satış çözümünden Ar-Ge’ye ve renklendirici formülünden prosese aktarımda açık yasak ve üst sınır sorunları işlemi durdurur. Belirsiz durumda üretim izni verilmez, pilot inceleme uyarısı saklanır. 274 Node testi ile üç boyutta Edge, iki profil ve çevrimdışı kontroller geçti. Sıradaki adım tüm endüstriyel senaryolar için ölçülebilir kabul kanıtını ve kalan boşlukları toplamak. Geçmiş pazar kayıtları yeni formüllere otomatik uygulanmaz. Gerçek model, arşiv, saha ve CI doğrulaması açık.

### Tiramisu toz aroma pilotu
Ayrı aroma partisi ve uygulama numunesi, ek şeker, ölçülmüş çıkış sınırı, proses ve geçmişe geri dönüş eklendi. 275 Node testi, Edge üç ekran, çevrimdışı ve iki profil geçti. Model görüşü sentetik. Tedarikçi ve duyusal doğrulama, sıvı aroma emülsiyonu ve saha kabulü açık. Sonraki adım renk ve stabilite ölçümlerini karşılaştırılabilir koşullarda seri olarak değerlendirmek. CI, arşiv kapsamı ve gerçek model kotaları doğrulanmadı.

### Stabilite serileri
E1% girdileri, pH, iki saklama koşulu için ortak gün karşılaştırması ve grafik eklendi. 277 Node testi, Edge 1440/390/320, çevrimdışı ve iki profil geçti. Gerçek raf ömrü serisi yok. Sıradaki adım pH motorunda yerel katsayıya ek olarak ölçülmüş titrasyon noktalarını değerlendirmek. Arşiv mutabakatı, gerçek model, saha ve CI açık.

### Ölçümlü pH eğrisi
İleri ve ters yerel interpolasyon ile saflık ve kütle temeli eklendi. K₂CO₃ ve KOH seçimi ayrıldı. 280 Node testi, Edge 1440/390/320, çevrimdışı ve iki profil geçti. Gerçek matriste validasyon yapılmadı. Sonraki adım titrasyon sonuçlarını ölçüm ve tahmin ayrımıyla projeye aktarmak. CI, arşiv, gerçek modeller ve saha doğrulaması açık.

### Numuneye bağlanan titrasyon kayıtları
Ölçüm sıcaklığı, ham seri, parti hesabı ve bağımsız ölçüm ayrıldı. 281 Node testi, üç Edge görünümü, iki profil ve çevrimdışı test geçti. PGlite geçici PostgreSQL üzerinde yetki ve geri yükleme testi geçti, PostgREST taşıması simüle edildi. Üretim DB değişmedi. Sonraki adım pigment için pH değişimini mevcut ticari form ve renk kontrollerine kullanıcı onayıyla taşımak. Gerçek API, arşiv, CI ve saha kabulü açık.

### pH ve pigment karşılaştırması
İki pigment için kullanıcı tarafından açılan pH kontrolü katalog ve ticari formu ayırır. 282 Node testi, Edge üç görünüm, çevrimdışı ve iki profil geçti. Gerçek renk eğrileri ve fabrika doğrulaması açık. Sıradaki adım eski reçetelerdeki veri bütünlüğü ve kullanıcı kabul akışlarını incelemek. CI, arşiv kapsamı ve gerçek model kotası açık.

### Yerel reçete bütünlüğü
Yazmadan önce okunan kayıtları karşılaştırma, sürüm ve harman bağlantı kontrolü, cihazdaki numuneye bağlı sürümü koruma ve son silme için kurtarma kopyası eklendi. 283 Node testi, Edge 1440/390/320, çevrimdışı ve iki profil geçti. Diğer cihazların eşitlenmemiş bağımlılıkları doğrulanamaz. Sonraki adım görünür sürüm farklarını ve arşiv eşleştirme kalitesini geliştirmek. Özel ana liste, gerçek API, saha ve CI bekliyor.

### Sürüm farkları
Yerel kütüphanede oran, kütle, ticari form, koşullar ve harman kaynakları yüklemeden karşılaştırılabiliyor. 284 Node testi, Edge 1440/390/320, çevrimdışı ve iki profil geçti. Sonraki adım arşiv eşleme ve teknik öneri kaynaklarını doğrulamak. GitHub çalıştırıcıları, özel arşiv kapsamı, gerçek sağlayıcı erişimi ve saha kabulü açık.


### Arşivde ticari form
Bileşen satırı ile formu birlikte denetleyen arama, karşılaştırma ve tek kullanımlık kontrol izni eklendi. Node 20/24/26 üzerinde 285 test, Edge 1440/390/320, çevrimdışı ve iki yerel profil geçti. Serbest metindeki matris ve pigment biçimleri karışabilir. Sonraki adım arşiv ekranında açık pigment formu seçimi ve kaynak kapsamını göstermek. Özel ana liste, gerçek API erişimi, CI ve saha kabulü bekliyor.



### Matris ve pigment formunu ayırma
Arşiv ekranında tek pigment için açık seçim, sonuçlarda ve iç raporda kapsam, seçim değişince onay iptali eklendi. 285 Node testi, Edge 1440/390/320, çevrimdışı kabuk ve iki yerel profil geçti. Arşiv yanıtları sentetiktir. Filtre dönen adaylar üzerinde çalışır. Sonraki adım talep ve rapordaki kaynak izini koruyarak arşiv adaylarının sıralamasını geliştirmek. Özel ana liste, gerçek API, CI ve saha kabulü açık.



### İlk aday araması
Açık pigment biçimi ilk arşiv sorgusunda da Türkçe ve İngilizce olarak kullanılıyor. Ürün sınıfı korunurken çelişkili toz ipucu çıkarılıyor. Gerçek arşiv sıralamasında iyileşme ölçülmedi. Node 20/24/26 üzerinde 286 test, Edge 1440/390/320, çevrimdışı ve iki profil geçti. GitHub işlerinde çalıştırıcı ve adım görünmedi. Sonraki adım kaynak kapsamının raporda doğru ürüne bağlı kaldığını denetlemek. Ana liste, gerçek sağlayıcılar ve saha kabulü açık.



### Etkin ürün ve arşiv kapsamı
Arama başındaki ortak talep, proje, hammadde seçimi ve formül bilgileri yalnız tarayıcı belleğinde karşılaştırılıyor. Değişen kapsamda gecikmiş sonuçlar, rapor ve AI kontrol izni geçersizleşir. 286 test Node 20/24/26, Edge 1440/390/320, çevrimdışı ve iki profil geçti. Sonraki adım formülasyon motorunun eksik teknik koşullarda öneriyi durdurma ve pilot doğrulama davranışını denetlemek. Gerçek arşiv kapsamı, API erişimi, CI ve saha kabulü doğrulanmadı.



### Emülsiyon yönü
Talepteki yapılandırılmış form ve boşluklu faz yönleri proses kontrolüyle eşitlendi. Çelişkide yön ve pilot seçimi engellendi. 287 test Node 20/24/26, Edge 1440/390/320, çevrimdışı ve iki yerel profil geçti. Sonraki adım berrak içecek pigment önerilerinde pH, form ve bulanıklık doğrulama koşullarının reçete aktarımına kadar izlenmesi. Özel arşiv, gerçek API, CI ve saha kabulü bekliyor.



### Berraklık ölçümleri
Önce ve sonra NTU, ölçülen pH, doz, numune, yöntem ve kullanıcı sınırı pilot aktarımına bağlandı. 288 Node testi, Edge 1440/390/320, çevrimdışı kabuk ve iki profil geçti. Ölçümler sentetik. Sonraki adım başarısız deneyi de cihazda saklayacak bağımsız çıktı sağlamak. Özel arşiv kapsamı, gerçek API, CI ve saha kabulü açık.



### Bağımsız deney çıktısı
Tamamlanan NTU ölçümleri başarısız sonuç dahil JSON olarak indirilebiliyor. Koşul değişirse eski değerler kilitlenir ve yalnız kendi koşullarıyla dışa aktarılır. Node 20/24/26 üzerinde 288 test, Edge 1440/390/320, çevrimdışı ve iki profil geçti. Sonraki adım asidik berrak içeceklerde renk hedefi için ölçüme dayalı alternatifleri ve stabilite kontrolünü bağlamak. Gerçek arşiv kapsamı, API erişimi, CI ve saha kabulü açık.



### Standart ile başlangıç ayrımı
Numune takip kaydına 0. günde CIELAB hedefi, tolerans ve kodu eşleşen NTU deneyi bağlanabiliyor. Her günün iki farkı raporda ayrı. Node 20/24/26 üzerinde 289 test, Edge 1440/390/320, çevrimdışı ve iki profil geçti. Sonraki adım aynı hedef ve koşuldaki numune alternatiflerini karşılaştırmak. Özel arşiv kapsamı, gerçek API, CI ve saha kabulü açık.



### Karşılaştırılabilir renk alternatifleri
Aynı talep sürümünde standart ve koşullar yeniden kullanılabiliyor. Ölçülen alternatifler ortak gün, hedef, koşul ve yöntemle karşılaştırılıyor. Sıralama ve rapor geri yükleme sonrasında yeniden hesaplanıyor. Node 20/24/26 üzerinde 290 test, Edge 1440/390/320, çevrimdışı ve iki profil geçti. Sonraki adım UHT süt ve Antep fıstığı senaryolarında ticari form ve pilot aktarım koşullarını uçtan uca sınamak. Gerçek numuneler, özel ana liste, gerçek API ve CI doğrulaması açık.



### UHT ve fıstık yeşili pilotu
Ticari form, faz, süre ve aday renk sınıfı denetimleri ile kataloğun koşulsuz dayanım ve ekipman iddiaları düzeltildi. Node 20/24/26 üzerinde 292 test, Edge 1440/390/320, çevrimdışı ve iki profil geçti. Sonraki adım preparat bazında belgelenmiş süre ve sıcaklık sınırlarını sürümlü pilot kontrolüne taşımak. Gerçek numuneler, özel ana liste, gerçek API ve CI doğrulaması bekliyor.



### Ticari forma bağlı süre ve sıcaklık
Kullanıcının belirttiği teknik belge kodu ve iki üst sınır reçete sürümünde saklanıyor. Bağımsız aşım ve eksik koşullar pilot aktarımını durduruyor. Eski kayıtlar için sınır varsayılmıyor. Node 20/24/26 üzerinde 294 test, Edge 1440/390/320, çevrimdışı ve iki profil geçti. Sonraki adım gerçek ölçüm serileri için pancar ve karamel örneklerinde hazırlama yöntemi ile retansiyon bağlantısını denetlemek. Gerçek arşiv, API, CI ve saha kabulü açık.



### Numune esası ve renk yoğunluğu
Pancar ve E150a–d ölçümleri, seçilen esas, yöntem, kuru madde ve sınıf bilgisiyle izleniyor. Kalibrasyon aralığı uyarısı ve yöntem onayı ayrı çalışıyor. Node 20/24/26 üzerinde 296 test, Edge 1440/390/320, çevrimdışı ve iki profil geçti. Sonraki adım raporlarda bağımsız ölçüm ve reçete pigmenti ayrımını doğrulamak. Gerçek cihaz karşılaştırması, ana liste, API, CI ve saha kabulü bekliyor.



### Spektrofotometre numune bağlantısı
Yeni numune bağlantılarında kod eşleştirilir. Spektrofotometre sonucu ile reçete etiketi bağımsız gösterilir. Eski ham okumalar korunur. Node 20/24/26 üzerinde 297 test, Edge 1440/390/320, çevrimdışı ve iki profil geçti. Sonraki adım ölçüm serisinde farklı numune hazırlıkları ve karşılaştırma için cihaz doğrusal aralığı denetimi. Gerçek saha, arşiv, API ve CI doğrulaması açık.



### Cihaz aralığı
Net absorbans aralığı, standartlar ve koşul değişikliği denetimleri ile seri ve yedek kontrolleri eklendi. Node 20/24/26 üzerinde 298 test, Edge 1440/390/320, çevrimdışı ve iki profil geçti. Sonraki adım kalibrasyon ham noktalarını stabilite kaydında saklayıp derişimi yeniden hesaplamak. Gerçek cihaz, arşiv, API, CI ve saha kontrolü bekliyor.



### Kalibrasyon geçmişi
Ham standartlar ve referans kodu stabilite kaydına eklendi. Geri yüklemede derişim yeniden hesaplanır. Farklı referanslarda derişim farkı üretilmez. Node 20/24/26 üzerinde 299 test, Edge 1440/390/320, çevrimdışı ve iki profil geçti. Sonraki adım satış ve proses ekranında kütle bazlı doz aktarımını ve ölçülmüş pigment gücünün kullanımını incelemek. Gerçek cihaz, arşiv, API, CI ve saha doğrulaması açık.


### Satıştan prosese uygulama dozu
Nihai ürün dozu ve preparat üretim partisi ayrı izleniyor. Node 20/24/26 üzerinde 300 test, Edge 1440/390/320, çevrimdışı ve iki profil geçti. Sonraki adım müşteri notunda preparat ve askorbik asit dozlarını ayırmak. Gerçek cihaz, arşiv mutabakatı, API, CI ve saha doğrulaması açık.

### Müşteri notunda farklı dozlar
Satış ekranı ve tasarım aktarımı etiketli preparat ve C vitamini miktarlarını ayrı okuyor. Node 20/24/26 üzerinde 301 test, Edge 1440/390/320, çevrimdışı ve iki profil geçti. Sonraki adım not değiştirildiğinde eski dozun yeni talebe aktarılmasını ve elle değiştirilen dozun kapsamını denetlemek. Gerçek arşiv mutabakatı, cihaz, sağlayıcılar, CI ve saha kabulü açık.

### Satış notu ve doz revizyonu
Müşteri notu değişiminde önceki doz temizlenir. Bağlı formülasyonda yeni hedef seçimi sürümlenir ve eski proses raporu yeni aktarıma kadar sabit kalır. Node 20/24/26 üzerinde 301 test, Edge 1440/390/320, çevrimdışı ve iki profil geçti. Sonraki adım doğrudan proje masasındaki nihai kütle ve doz aktarımı. Gerçek arşiv, cihaz, API, CI ve saha kontrolü bekliyor.

### Proje masası ve teknik teklif
Teklif ile proje masasında nihai ürün kütlesi ayrı tutuluyor. Doğrudan formülasyon aktarımındaki boş parti alanı düzeltildi. Node 20/24/26 üzerinde 301 test, Edge 1440/390/320 ve çevrimdışı kontrol geçti. İki profil testi ve yerel PostgreSQL kontrolü geçti. PostgREST taklit edildi. Sonraki adım teklif kaybı ve net dozun üretim maliyetinde tutarlılığını denetlemek. Gerçek arşiv, cihaz, sağlayıcılar, GitHub Actions ve saha kabulü açık.

### Son üründeki preparat gideri
Üretim net çıkışı ile kullanım kaybı ayrıldı. Dozlu senaryolar son ürüne göre sıralanır. Pigment fiyatı müşteri metninden çıkarıldı. Node 20/24/26 üzerinde 303 test, Edge 1440/390/320, çevrimdışı ve iki profil geçti. GitHub işlerinde test adımı görünmedi. Gerçek arşiv, cihaz, API ve saha kabulü açık. Sonraki adım farklı ticari formların ölçülmüş güç ve uygulama maliyetine göre kıyaslanmasında yöntem ve birim koşullarını kontrol etmek.

### Spektrofotometre ve teknik teklif
Ham E1% ölçümlerinin ticari formlara bağlanması, koşullu deneme dozu, onay ve fiyat içermeyen deneme dosyası eklendi. Node 20/24/26 üzerinde 305 test, Edge 1440/390/320, çevrimdışı, iki profil ve yerel PostgreSQL geçti. PostgREST taklit edildi. Sonraki adım deneme dozlarını son üründeki ölçülmüş renk farkına bağlamak. Gerçek arşiv, cihaz, API, CI ve saha doğrulaması açık.

### Son üründe pilot renk kontrolü
CIELAB ΔE00 ve Hunter Lab ölçümleri teknik teklife bağlandı. Tolerans, geçmiş ve kullanıcı performans beyanı ayrı tutuluyor. Node 20/24/26 üzerinde 306 test, Edge 1440/390/320, çevrimdışı ve iki profil geçti. Sonraki adım pilot ölçüm geçmişini yetkili proje ve numune kayıtlarına bağlayarak sayfa yenilemesinden sonra da doğrulanabilir kılmak. Gerçek arşiv, cihaz, API, CI ve saha kabulü açık.

### Projeye bağlı pilot geçmişi
Ölçüm, deneme dozu, renk tekrarı, numune ve talep bağlantıları kayıtta ve geri yüklemede denetleniyor. Node 20/24/26 üzerinde 308 test, Edge 1440/390/320, çevrimdışı çalışma, iki profil arasında şifreli pilot eşitlemesi ve yerel PostgreSQL geçti. PostgREST taklit edildi. Sonraki adım renk sınırı aşımını bağlı numune ve düzeltici faaliyet takibine taşımak. Gerçek arşiv, cihaz, API, CI ve saha kabulü açık.

### Pilot renk sapması ve faaliyet takibi
Önceki ölçümlerdeki sapmalar korunur. Bağlı uygunsuzluk, faaliyet sonrası karşılaştırılabilir ölçüm ve kullanıcı kararı izlenir. Node 20/24/26 üzerinde 309 test, Edge 1440/390/320, çevrimdışı ve iki profil arasında şifreli eşitleme geçti. Sonraki adım stabilite serisindeki renk farkı, retansiyon ve hedef aşımını aynı inceleme akışına bağlamak. Gerçek arşiv, cihaz, API, GitHub Actions ve saha doğrulaması açık.

### Stabilite ve kalite takibi
Saklama serilerinde her ölçüt için ayrı değerlendirme, bağlı uygunsuzluk ve eksik ölçüm sayacı eklendi. Node 20/24/26 üzerinde 311 test, Edge 1440/390/320, çevrimdışı kullanım ve iki profil geçti. Sonraki adım özel arşivde dosya ve sayfa düzeyinde kapsam farklılıklarını gizliliği koruyarak incelemek. Gerçek cihaz, arşiv mutabakatı, sağlayıcılar, CI ve saha kabulü açık.

### Arşivde tablo ve rol eşleştirme
Genel ambalaj gideri etiketleri, Excel toplamının kayan nokta farkı ve Türkçe/İngilizce rol eşleştirmeleri iyileştirildi. Yerel salt okunur kapsam denetimi çalıştırıldı. Özel sonuçlar depoya eklenmedi. Node 20/24/26 üzerinde 314 test, Edge 1440/390/320, çevrimdışı ve iki profil geçti. Önizlemede 502 görüldü. Sonraki adım son sürümün önizleme sağlığını ve özel envanter karşılaştırmasını doğrulamak. Gerçek API, CI, cihaz ve saha kabulü açık.

### Özel envanterin salt okunur denetimi
Önizlemedeki önceki 502 son dağıtım sonrası giderildi. Genel Excel okuyucusu, salt okunur SQL karşılaştırma sorgusu ve yerel özet denetimi eklendi. Özel arşiv karşılaştırıldı. Farklar bulundu, kaynaklar değiştirilmedi ve özel sonuçlar paylaşılmadı. Node 20/24/26 üzerinde 314 test, Edge 1440/390/320, çevrimdışı ve iki profil geçti. Yerel PostgreSQL ile sentetik XLSX denetimi geçti. PostgREST taşıması taklit edildi. Sonraki adım içerik farkı bulunan kayıtları özel ortamda incelemeye ayırmak. Referans envanteri, gerçek cihaz, API, CI ve saha kabulü açık.

### Kaynak dosyası denetiminin aramaya bağlanması
İsteğe bağlı özel liste tam sayfalarda dosya, sayfa ve hücre eşleşmesini özet, benzerlik ve teknik kontrol seçimi öncesinde doğrular. Liste tanımlı değilse sonuç ve raporda uyarı gösterilir. Özel liste sunucuya kurulmadı. Sentetik SQL, Excel ve sunucu denetimleri, Node 20/24/26 üzerinde 317 test, Edge 1440/390/320, çevrimdışı kullanım ve iki profilde eşitleme geçti. Sonraki adım özel ortamda farklı sayfaların nedenlerini sınıflandırmak ve sınırlı aramada kapsamı ölçmek. Referans envanteri, gerçek cihaz, sağlayıcılar, CI ve saha kabulü açık.

### Arşivde kaynak farkları ve arama kapsamı
Denetim hücre türü ve yerleşimi, sayı, metin, karma değişiklik ve kenar boşluklarını ayırıyor. Görünürlük ve tam sayfa şartları doğrulama listesine eklendi. Özel ortamda genel teknik sorgularla salt okunur aday karşılaştırması yapıldı. Doğrulama açıkken arama tek istekte daha fazla adayı inceliyor. Özel veriler ve sonuçlar depoya eklenmedi. Node 20/24/26 üzerinde 319 test, sentetik SQL ve XLSX, Edge 1440/390/320, çevrimdışı ve iki profil geçti. Özel liste sunucuda etkinleştirilmedi. Arşiv farklarının şirket tarafından doğrulanması, gerçek API, CI, cihaz ve saha kabulü açık. Sonraki adım soslarda faz ayrılmasını bağlı numune ve stabilite ölçümleriyle izlemek.

### Emülsiyon pilotu ve numuneye bağlı faz ölçümleri
Aynı tüp ve tabaka için gerçek saat, yükseklik oranı ve ilk gözlemden fark izleniyor. İç sınır aşımı incelemeye, isteğe bağlı uygunsuzluk kaydına ve rapora bağlandı. Node 20/24/26 üzerinde 322 test, Edge 1440/390/320, çevrimdışı kullanım, şifreli geri yükleme ve iki profil arasında faz ölçümü aktarımı geçti. Denemeler sentetik. Gerçek numune, arşiv, sağlayıcı, CI ve saha kabulü açık. Sonraki adım faz uygunsuzluğu sonrası karşılaştırılabilir tekrar denemesini etkinlik kararına bağlamak.

### Faz ölçümüne bağlı etkinlik kararı
Aynı talepteki yeni numune ve eş koşullar için plan sonrası tekrar ölçümü, uygulama ve gözlem zamanı, sınır denetimi ve rapor eklendi. Harici metin kanıtı ayrı gösterilir. Node 20/24/26 üzerinde 325 test, Edge 1440/390/320, sanal saatli tekrar denemesi, çevrimdışı kullanım ve iki profil geçti. Gerçek numune ve saha doğrulaması açık. Sonraki adım sentetik taramada görülen karamel sınıfı ve form karışmasını gidermek.

### Karamel sınıfı ve ticari form
E150b arşiv seçimine eklendi. Kodun farklı yazımları ortak sınıfa çevrilir. Genel ad ve kod tek hedef sayılır. Sınıf koşulu form seçilmediğinde de özet, karşılaştırma ve teknik kontrol izni öncesinde uygulanır. Node 20/24/26 üzerinde 327 test, Edge 1440/390/320, çevrimdışı ve iki profil geçti. Yerel kapsam taraması salt okunur çalıştı. Gerçek API, cihaz, arşiv mutabakatı, CI ve saha kabulü açık. Sonraki adım sprey kurutma pilotunda besleme bileşenlerinin kütle dengesini ve numune kaydına aktarımı doğrulamak.

### Kurutma pilotu, numune ve takip raporu
Bileşen tartımından besleme dengesi, taşıyıcı hedef senaryosu, toplanmayan kuru madde ve toz dışındaki su ayrımı eklendi. Proje kaydı deneme koduna, numuneye ve ham girdilere bağlı. Taslak değişirse tekrar onay isteniyor. Node 20/24/26 üzerinde 332 test, Edge 1440/390/320, çevrimdışı çalışma, şifreli geri yükleme, iki profil ve yerel PostgreSQL testleri geçti. PostgREST taklit edildi. Gerçek kurutucu, arşiv mutabakatı, sağlayıcı, CI ve saha kabulü açık. Sonraki adım ekstraksiyon sonucu ile kurutma beslemesi arasında ölçülen kütle ve kuru madde aktarımını doğrulamak.

### Ekstraksiyondan kurutmaya ölçüm aktarımı
Su fazı açıkça doğrulanmış sıvı ekstraktın ölçülen kütlesi ve kuru madde yüzdesi bağımsız kurutma taslağını bozmadan aktarılıyor. Kullanılan kısım, kaynak değişikliği, girdi suyu sınırı ve aynı deneme rumuzundaki toplam kullanım kontrol ediliyor. Kaynak özeti ve ölçüm verileri numune geçmişinde korunuyor. Node 20/24/26 üzerinde 337 test, Edge 1440/390/320, çevrimdışı çalışma, şifreli geri yükleme ve iki profil geçti. Sentetik denemeler kullanıldı. Gerçek cihaz, saha, arşiv, CI ve sağlayıcı testleri açık. Sonraki adım kalite ekranından besleme ve tozun karşılaştırılabilir spektrofotometre ölçümlerini kurutma denemesine bağlamak.

### Kalite ölçümlerini kurutma pilotuna bağlama
Besleme ve toz ölçümleri kullanıcı onayıyla bağlanıyor. Yöntem, pH, cihaz, numune ve kuru madde uyuşmazlıkları denetleniyor. Ham girdiler numune geçmişinde saklanıyor. Renk hesabında kuru madde düzeltmesi bir kez uygulanıyor. Node 20/24/26 üzerinde 340 test, Edge 1440/390/320, mobil ölçüm aktarımı, çevrimdışı çalışma ve iki profil geçti. Ölçümler sentetik. Gerçek cihaz, saha, arşiv mutabakatı, sağlayıcı ve CI kontrolleri açık. Sonraki adım aynı projede birden çok kurutma pilotunun ölçüm koşulları ve geri kazanımlarını karşılaştırmak.

### Kurutma pilotları ve taşıyıcı değerlendirmesi
Ölçüm koşullarıyla viskozite, cam geçişi, nem ortamında kütle değişimi, duvar birikimi ve kapsülleme hedefi deneme geçmişine eklendi. Aynı talep sürümünde karşılaştırma ve takip raporu B − A farkını gösteriyor. Uyumsuz ölçümler ilgili farkı engelliyor. Node 20/24/26 üzerinde 346 test, Edge 1440/390/320, çevrimdışı çalışma ve iki profil geçti. Gerçek cihaz, saha, arşiv, sağlayıcı ve CI doğrulamaları açık. Sonraki adım Brix seyreltme ve konsantrasyon hesabını kuru maddeden ayrı tutarak eklemek.

### Brix ve pilot su dengesi
Ekstraksiyon ekranına bağımsız Brix hesabı, ölçülen ürün kütlesi kopyası, teorik ve ölçülen son durum ayrımı, numune bağlantısı ve takip raporu eklendi. Görünür Brix kuru maddeye aktarılmaz. Node 20/24/26 üzerinde 350 test, Edge 1440/390/320, çevrimdışı çalışma ve iki profil geçti. Saha ve gerçek cihaz, arşiv mutabakatı, model erişimi ve GitHub test yürütücüsü açık. Sonraki adım farklı saflık ve analiz esasına sahip lotlarda aktif madde eşdeğerliğini ve parti kütle dengesini incelemek.

### Aktif maddeye göre parti karşılaştırması
COA kontrollerine isteğe bağlı analiz esası eklendi. Aynı talep sürümündeki iki lot, aynı aktif ve yöntem üzerinden karşılaştırılıyor. Kuru baz sonucu aynı numunenin kuru maddesiyle çevriliyor. Dengeleme girdisi ve hedef partiyle taslak hazırlanıyor. Önceki hesap saklanıyor ve COA veya kalite durumu değişirse yeniden inceleme gösteriliyor. Node 20/24/26 üzerinde 358 test, Edge 1440/390/320, çevrimdışı yükleme ve iki profil geçti. Sentetik COA kullanıldı. Gerçek lot, cihaz, saha, arşiv, sağlayıcı ve GitHub test çalıştırma doğrulamaları açık. Sonraki adım seçili lot karşılaştırmasında eşit aktif madde için maliyet farkını dengeleme girdisiyle birlikte, fiyatları dışarı aktarmadan değerlendirmek.

### Aktif madde eşdeğerliğinde çift girdi maliyeti
Aynı hedef partide preparat ve dengeleme gideri, parti ve aktif kg başına fark ile başabaş fiyatı hesaplanıyor. Güncelliği kaybolan kontrolde maliyet kapalı. Fiyatlar kayıt ve rapor dışında, ekran içinde geçici tutuluyor. Node 20/24/26 üzerinde 360 test, Edge 1440/390/320, çevrimdışı çalışma ve iki profil geçti. Sentetik fiyatlar kullanıldı. Gerçek cihaz, lot, saha, arşiv mutabakatı, API erişimi ve GitHub test çalıştırma doğrulamaları açık. Sonraki adım teknik veri sayfasını proje iç raporundan ayırıp yalnız seçili sürüm ve numunenin belgeli özellikleriyle hazırlamak.

### Numuneye özel teknik veri sayfası
Kaynak belge sürümleri, belgelenmemiş özellikler, güncel COA kontrolleri, numune ölçümleri ve anonim girdi uyarıları ayrı taslakta. Talep hedefleri ölçüm olarak aktarılmıyor. İç rapor ayrı kapsamda kaldı. Node 20/24/26 üzerinde 366 test, Edge 1440/390/320, çevrimdışı ve iki profil geçti. Pano taklit edildi. A4 baskı görünümü ve PDF üretimi sınandı. Gerçek kalite belgesi, saha, arşiv, sağlayıcı ve GitHub test çalıştırma doğrulamaları açık. Sonraki adım teknik veri sayfası için onay öncesi belge ve kontrol eksiklerini ayrıştırıp her birinden ilgili kayıt adımına bağlanmak.

### Teknik taslaktan belge ve kalite işlemlerine dönüş
Belge sürümü, COA kontrolü, inceleme, izlenebilirlik ve CAPA için ilgili adımlara yönlendirme eklendi. Mobil akışta yeni spesifikasyon, sınır dışı COA, tekrar kontrolü, taslağa dönüş ve sonuçların güncellenmesi denetlendi. Node 20/24/26 üzerinde 368 test, Edge 1440/390/320, çevrimdışı ve iki profil geçti. Sentetik belgeler kullanıldı. Gerçek kalite belgesi, saha, arşiv, model erişimi ve GitHub test yürütücüsü açık. Sonraki adım talep sürümündeki pazar incelemelerini numune ile açıkça ilişkilendirip kategori, uygulama dozu ve kanıt eksiklerini teknik taslakta ayırmak.

### Numune ve pazar incelemesi
Kullanıcı onayıyla aynı talep sürümündeki pazar kaydı numuneye bağlanabilir. Analit, farklı nihai doz, ek kaynaklar, yoğunluk, eksik ülke ve belgeler teknik taslakta kontrol edilir. Bağlantı gerekçeli ayrılabilir. Önceki kayıt korunur. Node 20/24/26 üzerinde 372 test, Edge 1440/390/320, çevrimdışı ve iki profil geçti. Gerçek mevzuat onayı, saha, arşiv mutabakatı, sağlayıcı ve GitHub çalıştırıcısı doğrulanmadı. Sırada yayına hazırlık için tekrarlanabilir kurulum ve aday sürüm kontrolleri var.

## Yayın hazırlığı ve arşiv yalıtımı
Bağımlılıklar sabitlendi. Üretimde sunucu işlemleri erişim anahtarı gerektirir. Özel arşivde örtük proje adresi kaldırıldı. Yerel ve uzak sürüm denetimi için docs/release.md eklendi. Node 20, 24 ve 26 üzerinde 375 test geçti. Gerçek sağlayıcı çağrıları ve canlı veri doğrulaması ayrı kabul adımlarıdır.

## Laboratuvar menüsü ve yerel başlangıç
13 bölüme klavye ve dokunmayla erişim, altı doğrudan araç ve proje takip özeti eklendi. Aramada özel kayıtlar taranmaz. Uygulama yenilendiğinde yerel mühendislik moduna döner. Bağlantı ayarları sağlayıcı durumunu ayrıca gösterir.

## Formülasyon yöntemleri
Otomatik seçim, yeni taslak, son sürümün iyileştirilmesi ve yerel arşiv harmanı ayrı işlenir. Aynı başlık yeni bir çalışmayı eski sürüme bağlamaz. İki sekmede değişen kaynak, proje bağlamı, proses ve pigment uyumsuzluğu denetlenir. Uzak arşiv salt okunur ve ham içerik yerel harman motoruna verilmez.

## Sağlayıcı isteği ve bekleme koruması
Sunucu açık model seçimi gerektirir. Geçersiz yanıt sınırında sağlayıcı kapalı kalır. Yerel başlangıç, ortak inceleme, bağlantı denemesi ve sunucu reddi sırasında otomatik ücretli geçiş yoktur. Kota beklemesi tarayıcıda ve sunucuda denetlenir. Bağlantı durumu ile model yanıtı ayrı gösterilir.

Kişisel bağlantı ve taslak sunucusu ayrı geliştirme dalında. Başlangıç ve sunucu değişikliği sonrası 381 test geçti. Gerçek hesap bağlantısı doğrulanmadı.

## Yerel pilot aktarımı
385 sentetik ve yerel test geçti. 25 yayın dosyası kontrol edildi. 390 px Chromium üzerinde sentetik yanıtlarla berrak içecek ve mayonez aktarımı, yerel arama, referans ekleme ve 11 koşullu faktöriyel plan denendi. Canlı sağlayıcılar ve uzak arşiv denenmedi. BASLA.md dosyasına bakın.

## PR 176 sonrası inceleme • 20 Aralık 2026
Yerel pilot devralındı. Hedef form, hammadde formu, renk ve faz ayrıldı. Taslak önizlemesi ve kayıt geçmişi, cihaz arşivi, dört aday, kaynak alanları ve kişisel oturum kontrolleri eklendi. BASLA.md ile docs/baseline-176.md inceleyin. Kişisel bağlantı ve ücretli yollar kapalı. Uygulama yayımlanmadı.

## Ana dal için sürüm adayı • 20 Aralık 2026
Pilot geri bildirimi ve geçmişten ölçekleme, rapor indirme, teknik alanların korunarak doldurulması ve ölçüm arası ΔE76 tahmini eklendi. Gerçek hesap ve cihaz kabulü açık. Ücretli geçiş kapalı. Önceki ana dal 20c441031b6640718610d4ebe2bdb2ced4d74bad.

## Birleşik PR 178 sürümü
ChatLLM'nin PR 178 eklemeleri ana dalın üzerine iki commit olarak tespit edildi. Üçüncü/rezervasyonsuz model ve ham arşiv sunucu yazımı yerine iki sağlayıcılı açık izinli değerlendirme, yerel XLSX→JSON hazırlığı, yüzde tablosu ölçekleme ve izinli genel arşiv kontrolü kullanılır. Eksik çift değerlendirme uygulanamaz. Sıvı ekstraktta maltodekstrin varsayılan değildir. 403 Node testi ve 26 yayın dosyası, sentetik 390 px Chromium pilot akışı doğrulandı. Üretim AI bağlantısı ve gerçek saha kabulü açık. docs/consolidation-178.md.

Bağlantı durumu: Gemini katalog ön koşulları, maskeli anahtar eşleşmesi ve kota beklemesi tanısı ayrı alanlara ayrıldı; yetkili katalog tekrar denetimi gerçek çıkarım yapmaz. Render ortak sunucuda kişisel plan seçenekleri kapalı. 405/405 Node testi, 26 dosyalı yerel yayın denetimi geçti.


### 21 Aralık 2026 · Canlı AI entegrasyonu
- ChemLab-Pro-1 hizmetinde iki sağlayıcı konfigürasyonu etkinleştirildi; gerçek kısa sağlayıcı yanıtları ayrı doğrulanır.
- Deliberasyon penceresinde reçete ve alternatiflerin satırları, proses, QC ve riskler görünür; miktar ve faz varsayılmaz. Ana reçete ve alternatifler 100% kütle dengesi kontrolünden geçer; açık denetçi onayı olmadan ortak onay verilmez.
- Her OpenAI/Gemini deliberasyon çağrısı kota kontrolüne dahildir; isteğe bağlı başlangıç testi yalnız sentetik OK istekleri ve güvenli durum günlüğü üretir. Danışmanlık çıktısı üretim onayı değildir.
- 5 hedefli Node testi ve 3 dosya sözdizimi kontrolü geçti; tüm depo test paketi ve gerçek saha doğrulaması bekliyor.

### 2026-12-21 — Unified R&D studio / phase-safe local pilots
- Single active project, free-text request, 100 kg reference, selection and six linked stages. Existing laboratory tools remain accessible in the advanced workspace; no customer data or keys committed.
- New shared deterministic intent and phase gate (true oil solution vs oil-continuous dispersion/W/O vs aqueous solution/O/W). Unsupported or contradictory requests are not silently substituted; a structurally balanced but incompatible candidate is rejected.
- Offline pilot families: oil greens and other oil colors, water colors, O/W, conditional W/O, dry blends, selected spray feeds, carrot/beet/spirulina extraction, selected seasonings, sauces and glazes. 100 kg is extraction charge/spray feed, not guaranteed output. Every returned alternative has its own process, mass balance, teaching notes, QC and conditional identity.
- Public source shelf is local and bounded; online expert retrieval and independent review retain existing access controls. Offline references are not fresh retrieval or manufacturing/legal validation.
- Local verification: 440/440 node tests, release asset/access check 30 files. Browser and live AI are separate checks; release status must be verified after deployment.

### 2026-12-21 — Studio 2 interface
- Focused responsive workbench; default light workspace plus saved dark theme; compact mobile header, separate AI settings and tool search, preserved engineering controls.
- Collapsible request composer, stage progress and project metadata, one candidate at a time with explicit alternative preview and unchanged selection/scaling, compact process/QC/application views. Existing data structures, providers, technical rules, and access controls unchanged.
- Local verification: 441 Node tests and offline shell/access release check 30 files; live browser validation separately.

### 10.2 — Pigment kataloğu ve öğretici pilot
- 21 botanik/biyolojik kaynak, dört karamel sınıfı, kataloğa bağlı üç ekstraksiyon ve 21 kaynak için üç spray besleme seçeneği. Lipofilik kaynaklarda yağ maserasyonu ile saf endüstriyel ekstraksiyon ayrılır.
- Her pilot prosesinde ekipman, koşul, gerekçe, kontrol, düzeltme ve kayıt; kütle dengesi ve bağımsız görünür Brix, gravimetrik KM, teorik toz hesabı. Seçilen ekstraksiyonun planlanan kimlik ve koşulları eski forma taşınır; ölçümler değiştirilmez.
- Tek stüdyo, katalog seçicisi, reçete bazlı aşamalar, kılavuz. Yapılandırılmış AI sayısal senaryoları doğrulanarak gösterilir; desteklenmeyen veya uygunsuz kombinasyonlar reddedilir. Pilot varsayımları üretim onayı değildir.

### QC doz karşılaştırması
- İki bağımsız, isteğe bağlı QC paneli. Sabit baz ve sabit son kütle ayrımı, net absorbans veya tartılan ürün E1% oranı, iki dozda Hunter Lab / CIELAB aralık içi yaklaşımı ve kalan fark. Tek ölçümde deneme serisi. Mevcut ölçümler ve reçeteler korunur.
- Altı sentetik doz testi eklendi. 455 Node testi geçti. Gerçek lot performansı için yeni tartım ve cihaz ölçümü gereklidir.

- QC · Tek dozda açıklık varsayımıyla otomatik pilot tartım, gram ve yüzde değişimi, renk yönleri ve güven uyarısı. İki nokta ve spektro hesapları korundu.

- Uzman raporu · Tek ücretli başlatma, erişim denetimli durum sorgusu, geçici bağlantı kaybında aynı raporu alma. Sunucu belleğinde 10 dakika saklanır, yeniden başlatmada silinir. Eski eşzamanlı istemciler desteklenir.

- Uzman raporu · Kısa JSON yönergesi, sağlayıcıya özel hata sınıflandırması, ortak modda en fazla iki çağrıyla Gemini yedek taslağı ve denetim ayrımı. Rapor üretilemezse açık uyarılı yerel pilot.

- Fıstık tonu · Tek klorofil kontrolü ayrıldı. Dört yağ paçalı, koşullu W/O, O/W ve gıda bileşeni karşılaştırması. Yerel ek pilotlar bağımsız incelemeden geçmiş sayılmaz.

## Sıralı reçete incelemesi
Sabit kayıt indeksleriyle ortak teknik öncelik, görünür koşullu seçenekler, yardımcılar dahil E kimliği ve pazar uyarıları. W/O kalite kriteri düzeltildi. Lesitin destekli PGPR denemesi pilot varsayımıdır. Kılavuz §14.

## Yerel pilot laboratuvarı
Stüdyo içinde ayrı deney sürümleri, denge ve faz kontrolü, iki kaynaklı güç hedefi, lot, net verim, maliyet, uç hızı, renk interpolasyonu, faktöriyel tarama ve cihaz içi deney günlüğü. Ana reçete ve denetçi onayı değişmez. Kılavuz §15. Sürüm v109.

v110 · Yerel ölçüm serilerinden karşılaştırılabilir komşu oran seçimi, olumsuz veya açık kayıt üzerinden atlamayı engelleme, faza bağlı yardımcı madde kontrol önerileri.

## v111 · Bitkisel kolon denemeleri
Otomatik öncelikli taslak, antosiyanin için isteğe göre kolon profili, üç karşılaştırma, kütle bazlı çözeltinin denetimi, yatak, fraksiyon ve geri kazanım hesapları. Reçine ve hacim yüzdesi ayrıdır. Tesis parametreleri doğrulanmadı. Kılavuz §16.

## Stüdyo · sade görünüm
Talep önce, katalog ve arşiv ikinci planda. Tüm adaylar, karar gerekçeleri, bağımsız proses ve kalite okuma sayaçları. Pilot aktarımı reçete düğmesi üzerinden yapılır. Ölçüm, onay ve hesap motoru değişmedi. Senaryo kılavuz §17, tarayıcı testi test/studio-focus.test.js.

## 22 Aralık · Karar desteği
Beş ana adım ve iki alt görünüm çifti. Tarayıcıya özel ekipman ve pilot geçmişi, paçal, sorun taraması, aday sıralaması, maliyet, kaynak bağlantılı deney planı. Testler decision.test.js ve studio-focus.test.js. Rehber §18. Sağlayıcılar ve veri tabanı değişmedi.
## Pilot revizyonu · teknik dosyalar ve stabilite eğitimi docs/oryantasyon.md içinde.

## 22 Aralık · pilot kontrolleri
Lot değişimi, yardımcı kontrolleri, sulu akış dengesi, pilot seyreltme, geçiş listesi, yerel sapma başlıkları ve ana reçete föyü. Eğitim docs/oryantasyon.md bölüm 6. Ek model turu yok. Yerel Node testleri ve yayın kontrolü geçti. Chrome kontrolü CI ortamında.
Stüdyo · AI taslağında doğrudan reçete, görünür proses revizyonu, ton kısayolu ve işlem farkları. Eğitim bölüm 7.

### Uzman raporu · bağlantı ve reçete çeşitliliği
Kısa model tabloları, reçeteden türetilen özet, ayrı sağlayıcı kota kontrolü, yerel alternatiflerin kaynak işareti ve mobil reçete görünümü eklendi. test/expert.test.js sentetik yanıtlarla kısmi kesinti, denetim hatası, reçete tekrarı ve kütle kontrolünü kapsar. Gerçek sağlayıcı kullanılabilirliği ayrıca doğrulanır.

### v118 · Renk danışmanı
Ana stüdyo, seçili reçete/proses/kontrol ve HunterLab/spektro içinde faza, renk yönüne ve yerel tarihli ölçümlere göre hammadde ve proses önerisi. İki bağımsız pigment denemesinden sınırlı doğrusal gram hesabı, açık kalan renk farkı ve taşıyıcı dengesi. Yerel danışman ücretsiz; açık AI isteği tek sağlayıcı, 1200 token üst sınırı, tekrarsız ve izin listeli anonim bağlam. Tarihli kayıtlar bu cihazda kalır. Reçeteye otomatik onay veya doğrulanmış raf ömrü iddiası yok. Eğitim docs/oryantasyon.md; test/colour-advisor.test.js ve stüdyo tarayıcı senaryosu.

- Uzman raporu: Gemini denetimine özgü 503 hatasında bütçeli ve süre sınırlı tek ek deneme; başarılı OpenAI taslağı tekrar üretilmez. Örnek talepler genişletildi.

### v122 · Renk odaklı otomatik seçim
Pigment adı olmadan renk ve alt ton talebi, faz kontrollü farklı adaylar, örnek talepler ve AI bağlamı; belirsiz matrislerde otomatik seçim yerine koşullu pilot.

### Private technical evidence
Authenticated, server-owned technical library matching by target, pigment, phase and form; source-labeled historical records and separately validated mass balances. Only generic engineering checklist strings can enter model prompts. No company data belongs in this repository.

### v124 · Private reference pilot
Technology-specific candidate comparison, exact-label percentage-point differences, separate in-memory archive pilot across recipe/process/control, input scaling, bounded single-component screening with an explicitly selected carrier and automatic three-point screening only for unambiguous colorant/vehicle records. Historical and AI records are not mutated; no private values enter browser persistence or provider payload. Generic synthetic tests cover balance, phase, label identity, unexpected substitutes and bounded variations.

## Studio v125
Private bounded midpoint trials, optional private OCR topic hints, local observation prioritization, pilot diagnosis and navigation. OCR never supplies formula quantities.

## v126
Tek sağlayıcılı teknik soru, revizyona aktarım, ürün adı tanıma, üç arşiv ağırlığı ve sıra bağımsız pilot geçmişi. Kılavuz için docs/oryantasyon.md.

## v127
Şekerden üretim ile hazır ürün seyreltme ayrıldı. Besleme ve net çıkış ayrımı, ürün kodundan ekstraksiyon, Cajun, hedefli kaynak sorguları ve pilot kütle kontrolü eklendi.

## v138
Stüdyo ve tesis defteri. OpenAI görevleri, uzman seçimi, denetim ve cihazda devam için [teknik rapor](docs/v138.md) ve [kullanım](docs/studyo-v138.md). Yeni DB şeması yok.

## v139
Önceki canlı denemede tek gerçek OpenAI isteği HTTP 429 döndürdü. Otomatik tekrar, ödeme veya anahtar değişikliği yapılmadı. Ayrıntılar ve geri dönüş docs/v138.md içinde. Tesis defteri artık yedek birleştirebilir. Laboratuvar validasyonu ve ekipman bağlantıları açık.
