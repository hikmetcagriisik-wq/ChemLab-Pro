# Kabul matrisi

## Stüdyo v192 · Ortak tur

| Alan | Kanıt |
| --- | --- |
| ChatGPT itirazında Claude'a tek yanıt turu; itiraz ve denetçi reçetesi gider, kullanıcı cümlesi gitmez | test/team.test.js |
| Onayda ikinci tur yok; kayıp yanıt veya dolu günlük sınırda denetlenmiş reçete kalır, tekrar yok | test/team.test.js |
| Ortak reçete, Claude'un yanıtları ve %100 toplam ekranda | scripts/browser-desk.cjs |
| Gerçek Claude ve OpenAI yanıtı | sınanmadı |

## Stüdyo v191 · Ürün kataloğu

| Alan | Kanıt |
| --- | --- |
| Renk, çeşni, meyve tozu, aroma ve bitki hatlarında ikişer istek: ekran, biçim, boya, %100 toplam, en az üç seçenek | test/v191.test.js |
| İstenmeyen tat girmez, istenen tat artar, birbirine benzeyen iki ürün aynı reçeteyi almaz | test/v191.test.js |
| Her aileden istek, bütün alternatifler, bütün açılır bölümler ve kendi ham madde gücü gerçek ekranda | scripts/browser-katalog.cjs |
| Her bitki hattı %100 toplamlı satılacak ürünle ve dolu adımlarla biter | test/v191.test.js |
| Et çeşnisinde glutamatsız öncelik, koşullu ve yalnız ihracatlık boya, ulaşılamayan güçte en güçlü reçete | test/v191.test.js |

## Stüdyo v190 · Kendi verisi ve müşteri talepleri

| Alan | Kanıt |
| --- | --- |
| On dört ürün ailesinde ikişer müşteri talebi: biçim, %100 toplam, alternatif, adım, doz, durdurma uyarısı olmaması | test/v190.test.js |
| İstenen güç, aroma biçimi, E-kodsuz çeşni, eklenen tat, biksin, likopen, lutein ve bakırlı klorofil değerleri, küçük hesaplar | test/v190.test.js |
| Kendi ham madde gücü, son beş parti, lot izi, tam yedek, müşteri kodunun modele ve bağlayıcıya gitmemesi | test/own-data.test.js |
| Yeni ekranlar, 390 ve 1280 piksel | scripts/browser-own.cjs |

## Stüdyo v189 · Güç, aroma, renk laboratuvarı

| Alan | Kanıt |
| --- | --- |
| Güç hedefi, üç güç, kendi ham madde, taşıyıcı değişimi, şartname | test/grades.test.js |
| Ton ve güç ayrımı, lot eşitleme, teorik toz, besleme, Hunter ve CIELAB çevrimi | test/colour-lab.test.js |
| Aroma ailesi, biçim ve doz, taşıyıcı sınırı, doğal ve helal istek, bilinmeyen tat, bitki ekstraktı, modele giden kodlar | test/aroma.test.js |
| Canlı sürümün commit ve dosya özetleriyle denetimi | test/check-live.test.js, scripts/check-live.mjs |
| Renk laboratuvarının dört işi, 320, 390 ve 1280 piksel | scripts/browser-factory.cjs |

## Stüdyo v188 · Tam tarama

| Alan | Kanıt |
| --- | --- |
| Rehberdeki her form düğmesi, 212 madde açıklaması, pigment × ürün, çeşni, parlatıcı, ekstraksiyon, ton ve ürün adları, istek cevapları | test/tarama-v188.test.js |
| Rehber ekranı ve ders sayısı, 320, 390 ve 1280 piksel | scripts/browser-factory.cjs |

## Stüdyo v187 · Sekiz sistem

| Alan | Kanıt |
| --- | --- |
| Adı yazılan ve istenmeyen pigment, kolon tipi kurutucu cümlesi | test/designer.test.js |
| Toz verimi ve etiket kuru maddesi | test/designer.test.js |
| Sprey dosyasında verim, lot, maliyet | test/dossier.test.js |
| Çeşni notları, ekstraksiyonda bitki adı ve posa sıvısı | test/designer.test.js |

## Stüdyo v186 · Ürün dosyası

- node --test test/dossier.test.js ile eksik kanıtta iki kararın kapalı kalması, her aşamanın tek başına kararı kapatması, sanal laboratuvarda formülün hedef renge yaklaşması, tehlikeli sonucun hemen durdurması, 28 gün dolmadan raf ömrü verilmemesi, lot kararları, son üründe mg/kg hesabı, geçmiş denemeden doz düzeltmesi, sohbete ad ve fiyat gitmemesi ve MCP akışı sınanır.
- node scripts/browser-dossier.cjs ile 390 ve 1280 pikselde reçeteden satış kararına tam yol, formül düzeltme, yenileme, lot defteri, yazdırma, yedekleme ve bozuk kayıt sınanır. Ölçümler sentetiktir.

## Stüdyo v185 · Fabrika masası

- node --test test/factory.test.js ile E1%, pigment yüzdesi, renk gücü, indeksler, cihaz dosyası okuma, ΔE, ortak karar, standartlaştırma kütle dengesi, karamel renk yoğunluğu, eşdeğer renk bazında sınırlar, 4-MEI, reaktör enerji ve basınç hesabı, müşteri önerileri, cümleden araç seçimi ve modele giden verinin metin içermemesi sınanır.
- node scripts/browser-factory.cjs ile 320, 390 ve 1280 pikselde altı araç, CSV yükleme, sertifika ve plan yazdırma, okunabilirlik, tek model isteği ve yenilemede ikinci istek açılmaması sınanır. Sağlayıcı sentetiktir.

## Stüdyo v184 · Tek kutulu danışman

- node --test test/team.test.js ile talep yönlendirme, ürün reçetelerinin %100 toplamı, sorun nedenleri, tasarım ve denetim sırası, sağlayıcı başına tek çağrı, tek sağlayıcının açık bildirimi, iptal, Claude masası ve veri sınırı sınanır. Yanıtlar sentetiktir.
- node scripts/browser-desk.cjs ile 320, 390 ve 1280 piksel genişlikte yana kayma, 16 piksel altı alan, tek menü, ekip durumları, yenilemede aynı işin sürmesi, ortak reçete, Claude masası, erişim anahtarının kalıcı saklanmaması ve iki temada okunabilirlik sınanır.

## Stüdyo v183 · Tasarım motoru

- node --test test/designer.test.js ile pigmente özel matris, ton, ürün uyumu, doz, ürün denemesi, alternatif ürünler, sıfırdan tasarım denetimi, tek model çağrısı ve kaynak araması sınanır.
- node scripts/browser-mentor.cjs ile sıfırdan tasarım, reddedilen reçete, bilimsel dayanak ve alternatif ürünler üç genişlikte sınanır. Model yanıtları sentetiktir.

## Stüdyo v182 · Çift motor ve canlı masa

- node --test test/evaluation.test.js ile ton, pH, faz, kütle, proses sınırları, düzeltme döngüsü, elenen taslaklar, dışarıdan gelen reçetenin puanı ve kurutucu beslemesi sınanır.
- node --test test/room.test.js ile masa kodu, sıra, tur sınırı, süre, temizlenen görüş ve MCP yazma aracı sınanır.
- node scripts/browser-mentor.cjs ile tek bölüm görünürlüğü, menü bağlantıları, süzgeç, değerlendirme, öğrenme ve canlı masa üç genişlikte sınanır. Masadaki yanıtlar sentetiktir.

## Stüdyo v181 · Ortak uzman masası

- node --test test/hybrid.test.js ile anlaşma, zararlı öneri, birlikte uygulama, denge, bozuk yanıt, kaynak bağlantısı, veri sınırı ve kanıt düzeyi sınanır.
- node --test test/mentor-api.test.js ile önerilerin sunucudan geçişi, deneme kodları ve MCP oneri_dogrula girdileri sınanır.
- node scripts/browser-mentor.cjs ile iki yanıtın yapıştırılması, durdurulan öneri, yeni sürüm ve fareyle gelinen satırın okunabilirliği üç genişlikte sınanır. Model yanıtları sentetiktir.

## Stüdyo v180 · Danışman

- node --test test/mentor.test.js ile katalog bütünlüğü, %100 denge, kolon kütle dengesi, vegan seçim, asitli mor uyarısı, kristal pigment ve anonim paket sınanır.
- node --test test/mentor-api.test.js ile tek çağrı, ikili denetim, otomatik tekrar olmaması, serbest metin reddi, kapalı Claude, token hatası ve MCP araçları sınanır. Model yanıtları sentetiktir.
- node scripts/browser-mentor.cjs ile 320, 390 ve 1440 pikselde tasarım, okunabilirlik, sekme doldurma, elle yazılan alanın korunması, önizleme eşleşmesi ve cihaz içi reçete denetimi sınanır. Muadil, eksik fiyat, yazdırma föyü, deneme günlüğü, dosyadan geri yükleme ve bozuk dosya da aynı senaryodadır.

## Stüdyo v179 · Girdi formu ve sektör bülteni

- node --test test/material-form.test.js test/material-binding.test.js test/pilot-review.test.js ile rol ayrımı, eksik ve çelişkili form, yanlış model satırı, eski revizyon, stok eşleşmesi ve ölçüm serisi sınanır.
- node scripts/browser-material.cjs ile 320, 390 ve 1440 pikselde yan yana görünüm, tartım, bozulmuş önizleme, iptal, eski yanıt, yedi aşama, indirme, eski kayıt ve bağlantısız profil denetlenir.
- node --test test/sector-watch.test.js ve node scripts/browser-sector.cjs ile sabit sorgular, firma onayı, arama operatörü reddi, kota, bozuk yanıt, kısmi kaynak, günlük tekrar ve çevrimdışı okuma sınanır. Yanıtlar sentetiktir.
- node scripts/browser-stage-coach.cjs ve browser-readability.cjs, sıvı pigment pilotunun otomatik seçildiğini de doğrular.

## Stüdyo v178 · Uygulama sınırları

- node --test test/application-boundary.test.js test/decision-review.test.js test/factory-rd.test.js
- node scripts/browser-dose-review.cjs ile Edge, CHEMLAB_TEST_WEBKIT=1 ile WebKit. Sentetik sağlayıcı ve izole geçici profiller kullanılır.
- Birimler, bozuk seriler, hedef değişimi, tüm seçeneklerin elenmesi, karışık adaylar, elenen kimliğin geri gönderilmesi, onaylı transfer, üretim düzeltmesi ve aynı işin yeniden okunması sınanır.

## Stüdyo v177 · Kişisel planda kesinti

- node --test test/plan-expert.test.js ile HTTP hatalarını, akış içindeki hataları, yenileme kesintisini ve izin iptalini denetleyin.
- node scripts/browser-plan-errors.cjs ile 320, 390 ve 1440 pikselde sentetik plan kesintisini çalıştırın. WebKit için CHEMLAB_TEST_WEBKIT=1 kullanın. Tek çağrıdan sonra tekrar yok, kısmi yanıt yok, yerel çalışma açık olmalı.
- Gerçek kullanıcı girişi, model izni ve kalan plan kotası bu kontrollerin kapsamı dışındadır.

## Stüdyo v176 · Hariç tutma denetimi

- node --test test/requirements.test.js ile Türkçe ve İngilizce olumsuzluk, ters emülsiyon yönü, ticari adların korunması, aday ve ikame elemesi, şekerli adayın reddi, kısıtların revizyona aktarımı ve yedi görev sınanır.
- node scripts/browser-requirements.cjs geçersiz onay önizlemesini, kullanıcının iptalini ve yerel şekersiz örneğin duruşunu ayrı Windows oturumlarında kontrol eder. CHEMLAB_TEST_WEBKIT=1 ile mobil kişisel plan simülasyonu çalışır.
- node scripts/browser-stage-coach.cjs olumlu ve hariç tutulan konuları aynı istek içinde denetler. Gerçek model yerine yerel sentetik yanıtlar kullanır.

## Stüdyo v175 · Aşama bilgileri

- node --test test/stage-coach.test.js ile eski kayıt, hatalı sürüm, ek alan, pigment uyuşmazlığı, açık berraklık ve ticari form ayrımı kontrol edilir.
- node scripts/browser-stage-coach.cjs ile üç ekran boyunda özet, gönderilen konu, iptal, çevrimdışı pilot, değişen reçete, deney aktarımı ve simüle edilmiş beş yanıt kontrol edilir.
- CHEMLAB_TEST_PERSONAL=1 ile yalnız testte kişisel oturum yolu seçilir. Gerçek kimlik ve faturalama bu testlerin dışındadır.

## Stüdyo v174 · Cihazdaki bileşimler

`node --test test/archive-inventory.test.js` ile oran sırası, farklı ticari formlar, bölünmüş girdiler, formül bağımlılığı ve bozuk özet denetlenir. `node scripts/check-inventory.cjs` sentetik XLSX ve PowerShell 7 ile dosya bütünlüğünü ve anonim çıktıyı kontrol eder. `node scripts/browser-inventory.cjs` cihazda grupları, satır odağını, işlev kararını ve temizliği üç genişlikte denetler. Mobil WebKit için `CHEMLAB_TEST_WEBKIT=1`. Test verisi yalnız sentetiktir.

## Stüdyo v173.1 · Okunabilirlik

Yayın sonrasında açık temada işlem sırası ve seçili reçete başlığı 1,03 kontrast oranıyla görüntülendi. `node scripts/browser-readability.cjs` ile yerel, `--live` ile dağıtılmış sürümde anonim durum panelini ve iki temadaki üç metnin kontrastını 320, 390 ve 1440 pikselde kontrol edin. Mobil WebKit için `CHEMLAB_TEST_WEBKIT=1` kullanın. Kayıt veya model çağrısı gerekmez.

## Stüdyo v173

`node --test test/plan-expert.test.js test/openai-work.test.js` ile katalog, kimlik, eksik sayaç, eşzamanlı kontrol, geri çekilen erişim ve kota. `node scripts/browser-work.cjs` ile Windows API, `CHEMLAB_TEST_PERSONAL=1` ile Windows planı, `CHEMLAB_TEST_WEBKIT=1` ile mobil WebKit. `node scripts/browser-access.cjs` ile paylaşılan sunucuda duruş ve geri dönüş. 320, 390 ve 1440 piksel. Yalnız sentetik oturumlar. Modeli tekrar listelemek yanıt, sayaç artışı veya ücretli işlem oluşturmamalı.

## Stüdyo v172

- test/stage-memory.test.js ve test/stage-coach.test.js kaynak ve öneri bağlantılarını, teknik alanları, ölçüm türünü, tekrarların sayımını, ön tahminleri ve bozuk yedek reddini sınar.
- scripts/browser-stage-coach.cjs gerçek yerel sunucu ve sentetik OpenAI yanıtı ile çalışır. 320 pikselde tahmini sabitleyip aralık dışı ilk ölçümü kaydeder. 390 pikselde doğrudan ölçüm, şifreli yedek, yenileme, çevrimdışı tekrar, sınırla örtüşme ve eski pilot reddi sınanır. 1440 pikselde inceleme sırasında değiştirilen reçete yanıtı durdurur.
- Aynı betik WebKit ve Windows kişisel plan/API simülasyonlarında çalıştırılabilir. Önceki v171 senaryolarındaki çağrı tavanı korunur.

## Stüdyo v171

- test/stage-coach.test.js yedi aşamada uzman seçimini, dört ürün bağlamını, mor içeceğin sayısal hedeflerini, alan izinlerini ve metin bağlantılarını sınar.
- node scripts/browser-stage-coach.cjs yerel sunucuda sentetik OpenAI ile yedi aşamayı dolaşır. Çevrimdışı çalışma, onay iptali, panel kapsamı, gizlilik, kaynak ve deney aktarımı denetlenir. 1440 pikselde yanıt beklenirken yerel reçete değiştirilir.
- CHEMLAB_TEST_WEBKIT=1 mobil WebKit, CHEMLAB_TEST_PERSONAL=1 kişisel plan simülasyonu seçer. Paket testi için betiğe genişlik ve açılmış paket dizinini verin.

## Stüdyo v170

- test/experiment-backup.test.js kapsam, iki deney üzerinden ilk kayda ulaşma, parolanın yanlış olması, dosya değişikliği, eski kayıtlar, çakışmalar, numune ve yöntem değişiklikleri ile yeni sürümün korunmasını doğrular.
- scripts/browser-linked-backup.cjs şifreli dosyayı bir profilde indirir ve ikinci profilde çevrimdışı geri yükler. Yanlış parola, iptal, önizleme sonrasında değişen defter ve aynı dosyanın yeniden açılmasını sınar. 390 pikselde bir yazım için kota hatası üretir ve kalan işin tamamlandığını kontrol eder.
- scripts/browser-measurements.cjs bir kurutma uyarısından başlayan iki sentetik model incelemesini gerçek masaüstü uygulamasında kaydeder. 320 ve 390 pikselde son deneyden ilk kurutma olayına geçişi, 1440 pikselde eski kayıt reddini sınar. Kurutma bağlantısı paylaşılmadan kontrol başlıkları karşılaştırılır.
- CHEMLAB_TEST_WEBKIT=1 ile aynı senaryolar mobil WebKit üzerinde çalıştırılır. Windows paketinin klasörü browser-linked-backup.cjs için ilk argüman, browser-measurements.cjs için genişlikten sonraki argümandır.

## Stüdyo v169

- test/investigation.test.js ilk ölçümü, kayıt sırasını, yorumun zorunlu alanlarını, kopuk bağlantıları, yanlış ölçüm koşullarını, sınır temasını, arşiv birleştirmeyi ve sonraki model isteğinde yorum gizliliğini denetler.
- scripts/browser-measurements.cjs kurutma denemesi, pilot ölçümü ve yeni numune arasındaki bağlantıyı 320 ve 390 pikselde sınar. İlk sapmada sıralama değişse de seçilen pilot korunur. Çevrimdışı inceleme, yorum değiştiğinde karşılaştırmanın iptali, iki tema, şifreli CLPF dönüşü ve geçmiş kontrol edilir. 1440 pikselde değişmiş kayıtla eski yanıtın kullanılması engellenir.
- desktop/check-portable.cjs kılavuzun yetkisiz ve farklı kökenli isteklere kapalı olduğunu, yetkili yanıttaki baytların doğru belgeyle eşleştiğini sınar.

## Stüdyo v168

- test/measurement-review.test.js belirsizlik, yön, eksik ölçüm, kurutma, genel ürün terimleri, izinsiz veri, arşiv tercihi ve yanıt doğrulamasını sınar.
- scripts/browser-measurements.cjs ile 320, 390 ve 1440 pikselde Windows sunucusu ve sentetik sağlayıcı çalışır. Çevrimdışı kontrol, onay iptali, pH ve kurutma, pilot planı, boş ölçüm, kaynak bağlantısı, istek kapsamı ve değişen kayıt sınanır. CHEMLAB_TEST_WEBKIT=1 kişisel oturumu mobil WebKit ile sınar. CHEMLAB_TEST_PERSONAL=1 kişisel yolu Edge üzerinde çalıştırır. Test sağlayıcısı gerçek hesaba erişmez.
- scripts/browser-check.cjs çevrimdışı listede measurement-review.js dosyasını bekler. scripts/browser-spray-history.cjs kaydedilmiş denemeyi açarken alt kontrollerden bağımsız olarak ana başlığı seçer.

## Stüdyo v167

- test/spray-history.test.js aynı numunede tekrar, yeni lot, kaynağı değişmiş deneme, hatalı ölçüm, boş renk verisi, şifreli CLP ve eski kayıtlarla uyumu sınar.
- scripts/browser-spray-history.cjs ile 320, 390 ve 1440 pikselde çevrimdışı kayıt, yinelenen kod, yenileme ve proje geçmişi sınanır. İkinci profilde geri yükleme ile iki sekmede sürüm çakışması ayrıdır. Windows yerel sunucusuna oturumu olmayan ikinci profil bağlanmaz.
- scripts/browser-check.cjs içinde yeni kurutma geçmişi dosyası çevrimdışı önbellekte beklenir.

## Stüdyo v166

- test/spray-recipe.test.js farklı ölçekler, çelişen bileşenler, taşıyıcı kimliği, giriş kuru maddesi, hedef nem, bilinmeyen verim ve ölçülen renk sonuçlarını sınar.
- scripts/browser-spray.cjs yerel sunucuda 320, 390 ve 1440 pikselde çalışır. Çevrimdışı kurutma, ayrı öneriler, miktar değişikliği, proses, metin dosyası, temizleme ve geçersizleşen sürümü sınar. WebKit için CHEMLAB_TEST_WEBKIT=1 ve kurulu test tarayıcısı gerekir.

## Stüdyo v165

- test/specialist-scope.test.js altı ürün, tam rol kapsamı, eksik karşılık, teknik duruş, şema ve yeniden başlatmayı sınar. test/expert-peer.test.js ve test/expert-journal.test.js sabit altı yerine göreve atanan rol sayısını bekler.
- test/peer-trials.test.js önceden kaydedilmiş ölçümün kaynağı, sürümü, kütlesi, pilotu ve önerisi değiştiğinde ayrılmasını sınar. Özdeş öneriler tek satırda görünür. Virgüllü ve tam sayılı deneyler ayrı kalır.
- scripts/browser-decisions.cjs ile 320, 390 ve 1440 pikselde sentetik uzman işinden kalite deneyine, kayda ve yeniden açmaya gidilir. Açık ölçüm varsa deney seçimi değiştirilmez. Açık temada deney metni okunur olmalıdır.

## Stüdyo v164

- node --test test/plan-expert.test.js ile Windows formu, yerel giriş dönüşü, hesap, kapsam, katalog, tamamlanmamış yanıt, sınır ve iptal kontrol edilir.
- scripts/browser-windows-api.cjs 320, 390 ve 1440 pikselde ayrı ayrı çalıştırılır. CHEMLAB_TEST_PERSONAL=1 kişisel oturumu, değişken kaldırıldığında API oturumunu sınar. Sağlayıcı test çiftleriyle fikirden 250 kg pilota, üretim incelemesine ve duruşa geçilir.
- Kullanıcının kredi ayarı, gerçek giriş, erişilebilir modeller ve sağlayıcıdan tamamlanmış cevap ayrı kabul konularıdır. Bu kontroller ücretsiz hak kanıtı oluşturmaz.

## Stüdyo v163

- node --test test/feasibility.test.js ile aynı malzemenin tekrarı, ticari form ayrımı, eksik fiyat, stok açığı, eşit kısıtlar, şarj kapasitesi, mevzuat duruşu, eksik çıktı ve geri dönüş hesaplarını sınayın.
- node scripts/browser-feasibility.cjs üç genişlikte yerel fikir, şarj sayısı, maliyet, stok açığı, hatalı girişte sonuç temizliği, üretime geçiş, kalıcılık ve diğer sekmenin defter değişimini denetler.
- node scripts/browser-parallel.cjs yalnız sentetik yanıt kullanır. Uzmanlar çalıştıktan sonra fiyat girişi ve hesaplamanın yeni çağrı oluşturmaması, özel fiyatın pilota geçmemesi ve kaynakların korunması beklenir.

## Stüdyo v162

- node --test test/archive-comparison.test.js test/archive-health.test.js ile eksik alan, çelişkili toplam, gizli sayfa, beklenmeyen kimlik ve boş içe aktarmayı denetleyin.
- node scripts/check-archive-inventory.cjs için ayrı bir test ortamında @electric-sql/pglite ve PowerShell 7 kullanın. Sentetik Excel verisi ve yerel SQL ile taşınma, görünürlük, kapsam, farklı hücre ve üzerine yazma denetlenir.
- node scripts/browser-archive-comparison.cjs ve node scripts/browser-vault.cjs için playwright-core ve BROWSER_PATH gerekir. İlkinde 320, 390, 1440 pikselde çevrimdışı çift dosya, farklı kapsam, yanlış envanter, kapanış ve kalıcılık kontrolü yapılır. İkincisi eski özet ve şifreli kasayı sınar.

## Stüdyo v161

- test/specialist-assessment.test.js dört panel, aynı anda çalışan ilk iki panel, rol sayımı, ayrık sınırlar, aralık dışı hedef, mükerrer duruş, geçersiz atıf, anonim kayıt ve iki seçim yolunu sınar.
- node scripts/browser-assessment.cjs gerçek Windows döngü adresiyle üç farklı yalıtılmış oturumda sentetik model kullanır. 320 pikselde eksik rol ve güvenlik duruşu, 390 pikselde hedefle çelişen pH sınırı ve her ikisinde 429 ardından yenileme. 1440 pikselde açık teknik karar üretim çağrılarını durdurmalı ve önceki pilot korunmalıdır.
- scripts/browser-retained.cjs açık duruşu olmayan yarım kayıtta yerel dönüşü de kapsar. scripts/browser-parallel.cjs geçerli uzman yanıtlarıyla fikirden pilota aktarımı korur.

## Stüdyo v160

- test/process-targets.test.js işaret, ondalık, süre, birim, açık aralık, birden çok koşul, bozuk sayı, anonim teknik bağlam, proje geçmişi, revizyon ve hem önizlemede hem doğrudan başlatmada ücret öncesi reddi sınar.
- scripts/browser-parallel.cjs 320, 390 ve 1440 pikselde −18 °C, 150 sn ve 250 kg gösterimini, hatalı talepte istek ve aktif pilot oluşmadığını ve düzeltilmiş hedeflerin sentetik uzmanlardan yerel pilota aktarımını sınar. --live seçeneğinde web dosyaları Render üzerinden yüklenir ve API istekleri yerel test sunucusuna gider.

## Stüdyo v159

- test/windows-continuation.test.js üç ek çağrıya yetecek ve yetmeyecek oturumları, yeni harcama öncesi sunucu reddini ve iptali kapsar.
- test/recovery-trace.test.js metin ve kaynak bütünlüğü, hassas bağlantı reddi, kaynak sınırı ve duruşu kontrol eder.
- scripts/browser-retained.cjs 320 pikselde iletişim kesintisi, 390 pikselde harcama engeli ve 1440 pikselde sağlayıcı yetki reddi ile teknik duruşu sınar. Uç noktalar yerel, dış yanıtlar sentetiktir. Arama, eksik token sayaçları, yenileme, kaynak, çevrimdışı geçiş ve asıl istek sayısı kontrol edilir.
- scripts/browser-recovery.cjs aynı şifreli kaydın eski bir kopyasının güncel sürümü değiştiremediğini ve silemediğini de denetler.

## Stüdyo v158

- test/claim-trace.test.js aynı kimlikli kayıtları, çekilen atfı, bağlantı ve özet ayrımını, bağlam sınırını, değişmiş metni, farklı kaynağı ve güvenlik duruşunu sınar.
- scripts/browser-parallel.cjs birinci uzman bulgusu ve fikir gerekçesi için iki ayrı metin, yerel pilotta kaynak devamlılığı ve çağrı sayısını 320, 390 ve 1440 pikselde denetler.
- scripts/browser-windows-api.cjs üretim notu ve koordinatörün seçtiği farklı metinleri sentetik sağlayıcıyla sınar. Erişim ve maliyet doğrulaması ayrıdır.


## Stüdyo v151

- Temiz kurulum 687 test. Son koşulda 700/700 Node testi. 13 yeni test, sunucu erişim ve harcama engelleri, bekleme başlıkları, kopya istek, model değişimi, süre, bozuk duruş kaydı, sabit hesap ve yeniden başlatmayı kapsar. npm run check:release 45 dosyayı ve erişim ayarını doğruladı.
- 19 Edge programı geçti. Yeni browser-access.cjs ile 320, 390 ve 1440 piksel, açık ve koyu tema, sentetik 429 anahtar sınırı, katalog, kontrol onayı, iptal ve yerel fikir akışı sınandı. İlk ekran görüntüsünde açık temada uyarı soluk kaldı. Renk düzeltilerek iki temada yeniden denendi.
- Tek onayda bir sentetik Responses isteği görüldü. Önceki uzman görevi tekrarlanmadı. Gerçek API kredi tüketimi, hesaba özel anahtar değişikliği, fiziksel telefon ve tesis kabulü bu testlerin dışındadır.

## Stüdyo v150

- Temiz kurulum ve 664 başlangıç testi geçti. Son koşuda 687 test geçti. Geçersiz alan, mükerrer rol, sahte kimlik, tek taraflı duruş ve kopya yanıtlar ayrı sınandı. Kesinti testindeki eski sağlayıcı taklidi karşı inceleme üretmediğinde sentez durdu. Test verisi yeni sözleşmeye taşındı. Yeniden başlatma sonrası altı eşleşme de doğrulandı.
- 18 Edge programı geçti. Sentetik sağlayıcıyla ürün ve fikir akışında mevcut dört panel, ayrı denetimden sonra koordinasyon, eksik yanıtta sentezin kesilmesi, pH çelişkisi, devam, kullanıcı onayı ve laboratuvar aktarımı denendi. 320, 390 ve 1440 pikselde ilk bulgu ve iki karşılık kontrol edildi.
- Yerel yayın denetiminde 45 dosya ve erişim kuralı doğrulandı. Paçal kontrolünde 250 çift hedefli çözüm ve 500 uygunsuz örnek, proses kontrolünde 96 sentetik seri sınandı. Gerçek OpenAI erişimi, fabrika sonuçları ve bağımsız insan değerlendirmesi bunlarla doğrulanmaz.

## Stüdyo v149

- Başlangıç 651/651. Kök ve desktop için ikinci temiz kurulumdan sonra 663, yerel ana talep yönlendirmesi sonrası 664/664 Node testi geçti. Atlanan, iptal edilen veya hatalı test yok. Yerel npm run check:release 45 uygulama dosyasını ve erişim denetimini doğruladı. Her iki npm audit --omit=dev taraması sertifika kontrolü açıkken bilinen açık bildirmedi.
- test/batch-review.test.js içinde 12 test. İlk çalışma, sınıra temas eden ölçümü tamamen dışarıda sayan test verisini ve ΔE00 için sıfırdaki tek yönlü sınır hatasını ortaya çıkardı. İlk örnek düzeltildi, renk farkında üst eşik kullanıldı. Negatif, bilinmeyen, yanlış yöntem, yanlış birim, aynı lot, ters yön, belirsizlik, bağımsız tekrar, eşzamanlı iki hedef, dört stok, bağlı projeler ve yedek çakışması kapsanır. test/adviser.test.js yerel parti niyeti ve güvenlik önceliğini sınar.
- test/studio-focus.test.js kalite sekmesindeki tek kutuyla miktar çıkarma yerine güvenli incelemeye geçişi sınar. Önceki 100 kg ve 25 kg sayısal örnek test/decision.test.js içinde korunur. Aynı sonuç, eksiksiz kalite değerlendirmesi sonrasında scripts/browser-batch.cjs ile gerçek arayüzde de doğrulanır.
- 18 Edge programı geçti. browser-check, batch, process, follow-up, decisions, folder, infinity, acceptance, vault, expert, method, sync, recovery, continuity, colour-fit, rd-studio, pilot, stations. Ana talep yönlendirmesi sonrası browser-check, batch, acceptance, expert ve infinity denetimleri yapıldı. Model çağrısı içeren yerel senaryolar sentetiktir.
- Yeni tarayıcı sınamasında E150A kapalı partisindeki son güç ve Brix alındı. 250 kg giriş net kütle alanına yazılmadı. 100 g başlangıç numunesinde 25 g baz, 100 kg için 25 kg kuramsal ilave doğrulandı. İki hedef, pH, ton ve su dengesi ayrı denendi. Kayıt iptali, bağımsız ölçüm, şifreli yedek çözümü, ana talebin yerelde kalması ve ikinci sekmede açık uygunsuzluk sonrası eski sonucun kalkması 320, 390 ve 1440 pikselde sınandı. Bağlantı kapatılınca da aynı lotta duruş korundu.

### Bağımsız kütle denetimi

`node scripts/batch-validation.cjs` bilinen iki stok kütlesinden iki hedef üretir. Beş kaynak kütlesi, beşer stok oranı ve iki giriş sırası ile 250 kurulumda kütleler geri bulundu. En büyük sayısal fark 1,14 × 10⁻¹³ kg altındaydı. Her kurulumda kapasite veya kullanılabilir stok ayrıca düşürüldü. 500 uygunsuz örneğin tamamı reddedildi. Sayısal fark tartım doğruluğunu göstermez. Kütle ile doğrusal yanıt, stok durumu ve güvenlik incelemesi gerçek üründe ayrıca doğrulanmalıdır.

## Stüdyo v148

- Kök ve desktop dizininde çevrimdışı npm ci --ignore-scripts. İlk 641 Node testi geçti. Son durumda 651 test, 0 hata, 0 atlama. Kök ve desktop için sertifika denetimi açık npm audit --omit=dev bilinen açık bildirmedi. npm run check:release yerel 43 dosyayı ve erişim kurallarını denetledi.
- test/process-curve.test.js içinde 10 sınama var. Kütle, birim, yöntem, hat, yön, dakika, veri eksikliği, Brix tahmin sınırı, renk artışı, nem düşüşü, geçmiş hedef aralığı, zaman sırası, gelecek veri sızıntısı, çakışan kayıtlar, eski sekme ve geri yükleme denetlendi. İlk toplu koşuda bir test fikstürü ortak dizi kullandığından tek partideki değişiklik diğerlerine de yansıyordu. Her partiye bağımsız dizi verilince test geçti.
- scripts/browser-process.cjs içinde E150A yerel pilotundan başlandı. Formül içeren hatalı CSV reddedildi. Altı sütunlu dosya onay öncesinde kaydedilmedi. İlk partideki gerçekleşen değerle ikinci partinin aynı dakikadaki öngörüsü karşılaştırıldı. Grafik, pH seçimi, kapatma iptali, yeniden yükleme, çevrimdışı devam, eski kayıt engeli ve .clpf geri yükleme doğrulandı. Veri sadece sentetiktir.
- 17 Edge programı geçti. browser-check, process, follow-up, decisions, folder, infinity, acceptance, vault, expert, method, sync, recovery, continuity, colour-fit, rd-studio, pilot ve stations. 320, 390 ve 1440 pikselde 13 panel, önbellekten çevrimdışı açılış, iki profil, 11 ürün senaryosu, Excel, ölçüm ve yedekler kapsandı. API yanıtları ilgili otomasyonlarda benzetimdir. Son hata penceresi değişikliğinden sonra Node, browser-check, browser-process ve browser-acceptance tekrar çalıştırıldı.

### Kronolojik deneme

`node scripts/process-validation.cjs` dört sentetik seri üretir. Her seri 30 partiden oluşur. İlk 6 parti ısınma verisi, sonraki 24 parti sırayla sınamadır. Her partinin son ölçümü tahmin yapılana dek saklanır. Her seride 10. dakikaya kadarki numuneler aynıdır. Sonuçlar dakika cinsindendir.

| Geçiş dakikası | Düzeltme kullanılan parti | Doğrusal ortalama mutlak hata | Seçilen tahminin ortalama mutlak hatası | En büyük mutlak hata |
|---|---:|---:|---:|---:|
| Sabit 16 | 24 | 1 | 0 | 0 |
| Sabit 15 | 0 | 0 | 0 | 0 |
| 18 parti 16, sonraki 12 parti 12 | 14 | 2 | 1,58 | 4 |
| Sırayla 14 ve 16 | 0 | 1 | 1 | 1 |

Yalnız tüm geçmişe bakılan ilk uygulamada ani değişim serisinin ortalama mutlak hatası 2 dakikaydı. Son 3 ortak sınamayı ekleyince düzeltme değişimden iki parti sonra askıya alındı. İlk değişimi bu gözlemlerle önceden saptamak mümkün olmadı. Bu sonuçlar varsayım sınamasıdır. Fabrika performansı, proses güvenliği veya güven aralığı çıkarılamaz.

## Stüdyo v147

- Başlangıçta 634, son temiz kurulumdan sonra 641 Node testi geçti. Hata, iptal ve atlama yok. Yerel check:release 42 dosya ve erişim kontrolünü doğruladı. Kök ve desktop dizinlerinde npm audit --omit=dev bilinen açık bildirmedi. Sertifika doğrulaması açık.
- Yeni test/pilot-follow-up.test.js bağımsız olumlu ölçümü, değiştirilmiş koşul ve numuneyi, kopuk ve çatallı bağlantıları, belirsizliği, geri alınan incelemeyi, yedek birleştirmeyi ve ilk ölçüm oranının paydasını sınar.
- scripts/browser-follow-up.cjs sentetik 250 kg pilotta pH 3,8 ± 0,05 ölçümünü izledi. 3,3–3,5 dışındaki sonuçtan sonra ikinci aday seçildi. Elle prosese geçiş durdu. Yeni numunede 3,42 ± 0,05 kaydedilmesi tek başına uyarıyı kaldırmadı. İnceleme reddi ve onayı, diğer sekmenin eski kararı, ilk ölçüm oranı, yeniden açma, çevrimdışı işlem ve .clpf içerik dönüşü sınandı. Açık tema renkleri düzeltildi.
- browser-decisions içinde sentetik OpenAI fikri aktarıldı. Yeni sapmadan sonra aynı fikir tekrar gösterildiğinde aktarım düğmesi sunulmadı. Numune ve lot rumuzları model girdisinde yoktu.
- 16 Edge programı geçti. browser-acceptance, browser-check, browser-colour-fit, browser-continuity, browser-decisions, browser-expert, browser-folder, browser-follow-up, browser-infinity, browser-method, browser-pilot, browser-rd-studio, browser-recovery, browser-stations, browser-sync, browser-vault. Masaüstü ve 320/390 piksel tarayıcı görünümü sınandı. Fiziksel iOS, tesis ve canlı model kabulü ayrı.

## Stüdyo v146

- Ayrı test araçları ve Edge ile kök ve desktop temiz kurulumu yapıldı. Başlangıçta 630, son durumda 634 Node testi geçti. Hata, iptal ve atlama yok. npm run check:release yerelde erişim kısıtını ve 42 dosyayı doğruladı. npm audit --omit=dev her iki dizinde de bilinen açık bildirmedi. TLS doğrulaması açık kaldı.
- **archive-workbook.test.js** bağımsız yüzde kontrolü, 1 ve 100 bazı, formüllü girdi, kararsız/çift tablo, boyut, şifreli yedek, yanlış parola, bozuk kayıt, kopya, farklı form ve ortak taşıyıcının yetersizliğini kapsar.
- **browser-folder.cjs** sentetik sıkıştırılmış XML kitaplarıyla tekli, çoklu ve klasör seçimi, taramayı iptal, gizli hücre/sayfa, dış bağlantı, DTD, yanlış toplam, geçersiz kitap, seçim önizlemesi, kayıtlı kasanın indirilmesi, diğer profilde reddetme ve açma, İnternet kapalı pilot ve oturum kapatma yollarını doğruladı. Açık dosya ve parola tarayıcı depolarında veya giden isteklerde görülmedi. İlk mobil denemede araçtan stüdyoya dönüş düğmesi görünmüyordu. Arşivden doğrudan dönüş yolu eklenerek sınandı.
- Masaüstü denemesinde hızlı yeniden başlatma sonrası istemci, eski sunucuya ait soketi yeniden kullandığında ECONNRESET alındı. Test artık açılan sunucuya ayrı bağlantılar kuruyor. Eski bilet 403, yeni bilet ilk kullanımda 303, ikinci kullanımda 403 verdi. Beş ardışık koşu ve ayrıca tarayıcılı deneme geçti.
- İlk browser-check denemesinde yeni Excel okuyucusu çevrimdışı önbellekte bulundu, beklenen listede yoktu. Denetim listesi güncellendi. Çevrimdışı yenileme sonrasında önbellekten gerçek okuyucuyla sentetik kitap açma koşulu eklendi. API önbelleğe alınamaz.
- Toplam 15 Edge programı geçti. browser-check, browser-folder, browser-method, browser-sync, browser-acceptance, browser-colour-fit, browser-continuity, browser-decisions, browser-expert, browser-infinity, browser-pilot, browser-rd-studio, browser-recovery, browser-stations, browser-vault. 320, 390 ve 1440 pikselde önizleme ve kullanılabilirlik denendi. Gerçek iOS veya saha kabulü yapılmadı. Sağlayıcı senaryoları sentetiktir. Harcama sınırı aşılmadı, canlı çıkarım başarısı varsayılmadı.

## Stüdyo v145

- Temiz kurulum sonrası 630 test geçti. Hata ve atlama yok. İlk turda dördüncü panel için mükerrer ara kayıt saptandı. Sonuç kaydı korundu, yinelenen işlem kaldırıldı. Mevcut uzman uç noktası testi yeni rotayı da ayırt eder.
- expert-continuity.test.js ve expert-journal.test.js bellek, şifreli kayıt, kapatılan sunucu süreci, iki erişim, farklı iş, eşzamanlı çift devam, tek kullanımlık izin iptali, süre ve model değişimini kapsar. 401/403/429 sonrasında devam kapalıdır. Üretim denetimi beş sentetik tasarım üzerinden sürdürülür. Yeni bir teknik duruşta reçete üretilmez.
- browser-continuity.cjs 320, 390 ve 1440 pikselde sentetik OpenAI ile çalıştı. Onay reddi, değişen talep veya kullanıcı, yenileme, aynı kaynaklar ve teknik hedeflerle fikirden pilota geçiş ve sunucu iznini iptal etme denetlendi.
- Toplam 14 tarayıcı senaryosu geçti. Diğerleri browser-check, browser-method, browser-sync, browser-colour-fit, browser-decisions, browser-stations, browser-infinity, browser-acceptance, browser-recovery, browser-vault, browser-expert, browser-rd-studio ve browser-pilot. npm run check:release yerelde 41 dosyayı ve erişimi doğruladı. npm audit sertifika tarihi hatası nedeniyle tamamlanmadı.

## Stüdyo v144

- Kök ve desktop için npm ci --ignore-scripts ardından 620 Node testi geçti. Hata ve atlama yok. npm run check:release yerel korumayı ve 41 dosyayı doğruladı. npm audit sistem sertifikalarıyla da tarih hatası verdi. Sonuç alınmadı.
- colour-fit.test.js ile ideal olmayan basamaklar, eğik eksenler, negatif adım, çoklu yüzey, sınır, tekrar farkı, bağımsız kontrol, hatalı değer, eski pilot, tam kütle, anonim istek ve duruş sırasında sıfır çağrı denetlendi. Önceki yedi renk testi de geçti.
- browser-colour-fit.cjs ile 320, 390 ve 1440 px Edge, iki tema, reçeteden satır alma, hatalı seçim, gravimetrik kontrol, yerel föy, farklı oturum, sentetik AI ve çevrimdışı kullanım geçti. Karanlık zeminle metin çakışması ilk ekran kontrolünde görüldü, giderildi ve iki tema için sınama eklendi.
- Ayrıca browser-check, browser-method, browser-sync, browser-decisions, browser-stations, browser-infinity, browser-acceptance, browser-recovery, browser-vault, browser-expert, browser-rd-studio ve browser-pilot geçti. Fiziksel cihaz veya gerçek model testi sayılmaz.

## Stüdyo v143

- Temiz kurulumda 613 Node testi başarılı. Hata ve atlama yok. npm run check:release ile 41 dosya ve yerel erişim denetimi doğrulandı.
- decision-review.test.js ile farklı aşamalar, aynı kapsamın sınırları, deney değerleri, sahte kimlik, eksik karar, çağrı sayısı ve kota duruşu sınandı. pilot-review.test.js yalnız seçilen şablonun bileşimini, prosesini ve kalite planını aktarır. Ölçüm aralığı, aynı numuneyi tekrar ekleme ve yedek tutarlılığı denetlendi.
- browser-decisions.cjs 320, 390, 1440 px Edge üzerinde sentetik sağlayıcı ve gerçek yerel uygulamayla çalışır. 320 px için önizleme iptali ve eski talep koruması, 390 px için çelişki duruşu, tümünde fikri pilota aktarma, 250 kg hedef, belirsizlik hesabı ve yeniden açılış doğrulandı.
- browser-check 13 bölüm, çevrimdışı önbellek ve yerel araçlar. browser-infinity, browser-stations, browser-recovery, browser-vault, browser-expert, browser-rd-studio, browser-method, browser-sync, browser-pilot ve browser-acceptance geçti. Kimlik ve model testlerinde sentetik sonuçlar kullanıldı. Canlı API kullanımının kanıtı değildir.

## Stüdyo v142

- Kök ve desktop için temiz npm ci --ignore-scripts kurulumundan sonra npm test 602 geçti, hata ve atlama yok. npm run check:release 40 dosyayı yerel sunucuda doğruladı.
- plant-profile.test.js aynı türde kapasite sıralaması, sıcaklık, basınç, devir, asgari yük, eksik yoğunluk, tartım, kuru baz, maliyet, stok, COA uyuşmazlığı, açık uygunsuzluk ve tarih kontrolü yapar. Yedekte yanlış parola, değiştirilmiş veri, farklı dosya türü ve cihaz çakışması reddedilir.
- browser-stations.cjs sentetik kalite projesiyle dört kontrol, yerel tartım, açık kayıt değişimi ve ikinci profilde şifreli yedek sınamalarını Edge 320, 390 ve 1440 px üzerinde çalıştırır. --live seçeneği ana uygulamaya yalnız okuma istekleri gönderir. Gerçek ekipman, üretim veya model bağlantısı testi değildir.
- browser-check, browser-infinity, browser-recovery, browser-vault, browser-expert, browser-rd-studio, browser-method, browser-sync, browser-pilot ve browser-acceptance geçti. Çevrimdışı önbellek ve erişim sınırı dahil. npm audit komutu yerel sertifika tarih hatası verdi. TLS denetimi açık bırakıldı.

## Stüdyo v141

- 597 Node testi geçti. expert-journal.test.js ayrı Node süreçlerinde tamamlanmış, iptal edilmiş ve kesilmiş işleri, farklı erişimleri, bozuk şifreli kayıtları ve tekrar gönderimi sınar. Model sentetiktir.
- browser-recovery.cjs üç ekran genişliğinde aynı bağlantı noktasında sunucu belleği kaybı, iki erişim, şifreli hedefler, ağ kapalıyken veya HTTP 404 sonrasında ara notlarla yerel pilota geçiş ve sadece tek model çağrısını doğrular.
- browser-vault.cjs arşiv özeti, hatalı sayımlar, temizleme ve şifreli kasayı doğrular. Kullandığı veriler yalnız sentetiktir. Gerçek şirket özetleri Git ve test ortamı dışında kalır.
- browser-check.cjs üç genişlik, 13 bölüm ve çevrimdışı kabuk için çalıştırıldı. browser-method, browser-sync, browser-infinity, browser-expert, browser-rd-studio, browser-pilot ve browser-acceptance geçti.

## Stüdyo v140

- Temiz kurulumda Node 24 ile 592 test geçti. İlk turdaki üç eski OpenAI yanıt örneği düzeltildi. Tamamlanma işareti olmayan model yanıtı reddediliyor. Model katalog denetimi, hatalar, kota, tekil istek ve kesinti senaryoları sentetiktir.
- browser-infinity 320, 390 ve 1440 pikselde yerel öneri, pH/parti aktarımı, risk defteri, grafikte sapma, araştırma 429, yayın seçimi, proje değişikliği ve iki sentetik model çağrısını sınar. 390 pikselde ayrı anahtarla görev bileti açılamadı. Kayıtlı pilotla açılışta kapalı talep kutusunu bekleyen test düzeltildi.
- browser-check, browser-method, browser-sync, browser-rd-studio, browser-expert, browser-pilot, browser-vault ve browser-acceptance çalıştırıldı. Çevrimdışı önbellek 38 dosya. İki profilli eşitleme ve proje doğrulaması sentetik verilerle yürütüldü. PGlite ile PostgreSQL izin ve geri yükleme denendi. PostgREST aktarımı simülasyondu.
- check-literature --live genel bir terimle OpenAlex 8, Crossref 5, DOAJ 5 ve Europe PMC 8 kayıt, 17 resmî referans içinden 9 metin yanıtı aldı. Erişilen metinlerin uygulanabilirliği ayrıca doğrulanmalıdır. Bu test model çağırmaz. Özel arşive erişmez.

## Önceki kontroller

| Kapsam | Doğrulama | Durum |
|---|---|---|
| Gizlilik ve kota | sentetik veri sızıntısı, arşiv eşiği, 429, eksik ortak sağlayıcı | yerel HTTP ve mock geçti |
| Arayüz | 1440, 390 ve 320 px, panel geçişi, sayfa taşması ve JS hataları | Edge geçti |
| Antep fıstığı yeşili | sarı ve yeşil adaylar, faz uyuşmazlığı | kural testi geçti, numune bekliyor |
| Susuz yağ | çözünürlük ve ticari form | ön inceleme geçti, gerçek yağda çözünme bekliyor |
| Berrak mor | asidik pH riski ve koşul aktarımı | Edge geçti, bulanıklık ölçümü bekliyor |
| UHT sarı süt | protein ve ısı kontrolü | kural testi geçti, UHT doğrulaması bekliyor |
| Paprika emülsiyonu | yağ fazı ve O/W yönü | kural testi geçti, damlacık ölçümü bekliyor |
| Yüksek kuru madde | taşıyıcısız kütle dengesi ve retansiyon | hesap testi geçti, gerçek kurutucu bekliyor |
| Tiramisu | kuru tatlı karışımı ve toz aroma ön karışımı, bağımsız numune kütle dengesi | sentetik hesap, ticari form ve duyusal deneme bekliyor |
| Barbekü | işlevler ve %100 giriş toplamı | sentetik geçti, duyusal panel bekliyor |
| Siyah havuç | kuru baz, belirteç ve proses engeli | Edge geçti, gerçek assay bekliyor |
| Karamel E150D | dalga boyu ve seyreltme | ön kontrol geçti, cihaz metodu bekliyor |
| Pancar | oksijen ve stabilite | kural testi geçti, zaman serisi bekliyor |
| Sos faz ayrışması | O/W pilotu, tüpte tek tabaka, saat serisi, iç sınır, uygunsuzluk, şifreli yedek ve eşitleme | Sentetik hesap ve Edge geçti, gerçek numune ve proses tekrarı bekliyor |
| Mikrobiyolojik uygunsuzluk | kaliteye yönlendirme | kural testi geçti, tesis prosedürü bekliyor |
| Müşteri şikâyeti | kök neden ve etkinlik kaydı | sentetik CAPA akışı geçti |
| Ülke mevzuatı | Türkiye, AB, atıf ve kaynak ayrımı | sentetik geçti, yetkili inceleme bekliyor |
| Maliyet | eşdeğer doz, kayıp ve karşılaştırma | sentetik geçti, ticari doğrulama bekliyor |
| Gerçek Gemini, OpenAI ve ortak çalışma | erişim ve kota ayrı doğrulanmalı | çalıştırılmadı |

Node paketi statik denetimler de içerir. Tüm senaryoların saha doğrulaması ayrıca gerekir.

Renk ve kurutma fazında 179/179 Node testi geçti. Edge üç boyutta CIEDE2000 ve Hunter ayrımını, negatif koordinatları, COA aktarımını, blank düzeltmesini, eksik DF ve yanlış dalga boyu durumunu, kurutma teorisi ve gerçek ölçüm ayrımını doğruladı.

Yerel talep incelemesi için 18 yeni kural testiyle 197/197 Node testi geçti. Örnek vakalarda yönlendirme ve teknik kontrol metni sınandı. Reçete veya üretim validasyonu bekliyor. Üç Edge görünümünde sekmeye özel erişim anahtarı, pH engeli ve yeni ürün formuna pH, sıcaklık, parti aktarımı geçti.

Formülasyon fazı · 202/202 Node testi. Edge 1440, 390 ve 320 pikselde taşıyıcı seçmeden kaydetme engeli, ticari form filtresi, iki sürümden harman, hatalı yedek reddi, tekrar yükleme, onaylı değiştirme, önceki kayıtları geri getirme ve harmanı yükleme geçti. Yalnız sentetik yerel veriler kullanıldı.

Arşiv ve PWA · 203/203 Node testi. Özel arşiv sorguları için sentetik TR/EN, eşik ve tekrar kontrolü yapıldı. Edge 390 px çevrimdışı yeniden yüklemede yerel talep incelemesi çalıştı. API erişilemedi ve yalnız altı statik yol önbellekteydi. Yerel dosya taraması gerçek klasörlerde salt okunur çalıştırıldı. İçerik ve sayımlar kamusal depoya alınmadı.

İşlev taraması · 208 Node testi geçti. Edge üç boyutta profil hazırlama ve sentetik arşiv yanıtını, ayrıca çevrimdışı kabuğu doğruladı. Özel dosyalarda salt okunur kapsam ölçüldü. Eşleşmelerin uzman onayı ve gerçek sunucu üzerinden uçtan uca deneme bekliyor.

Proje takibi · 213 Node testi. Edge 13 bölümde 1440/390/320 pikselde talep, numune, bulgu, uygunsuzluk, plan, etkinlik, sayfa yenileme ve kalite çerçevesi ayrımını geçti. 1440 pikselde eski sekme yazma engeli, şifreli dışa aktarma, ayrı profil geri yükleme ve yinelenen sürüm engeli geçti. Yanlış parola ve kurcalama Node ortamında sınandı.

Kalibrasyon ve stabilite · 216 Node testi. Edge üç boyutta standart girişi, grafik, rapora derişim aktarımı, ekstrapolasyon engeli, ölçüm koşulu değişimi ve 0–10. gün renk takibi geçti. Gerçek cihaz bağlantısı denenmedi.

Satış karşılaştırması · 218 Node testi. Üç Edge boyutunda proje miktarı, iki aday, para birimi değişikliği, fiyat içermeyen onaylı aktarım ve çevrimdışı kabuk doğrulandı. Doz birim dönüşümleri ve hazırlama kaybı sentetik verilerle sınandı.

Ortak AI incelemesi · `test/ensemble.test.js` yerel HTTP sunucusu ve sahte sağlayıcılarla aynı girdiyi, iki POST sınırını, pH/faz alanı karşılaştırma yolunu, kütle dengesini, belirsiz partiyi, kısa bağlantı testini ve 503/429 durumlarını kapsar. `test/openai-provider.test.js` anahtar bulunsa bile etkinleştirme ayarı olmadan çağrı çıkmadığını sınar. Gerçek API erişimi ve kalan kota doğrulanmadı.

Yerel gıda pilotları · Beş profil üzerinde eksik ve hatalı miktar, %/kg/g dönüşümü, yinelenen hammadde, faz farkı, ölçülen çıkış ve bilinmeyen verim denetlendi. Edge üzerinde gram girişi, hatalı toplam, onay, proses ve kalite görünümü, sürüm kopyalama ile kayıt değişmezliği sınandı. Tam ortak projenin AI istek gövdesinde bulunmasını isteyen eski kaynak kontrolü, gizlilik için bu alanın gönderilmemesini denetleyecek şekilde güncellendi. Gıda üretimi veya duyusal sonuçlar doğrulanmadı.

Ekstraksiyon · Sentetik kuru madde, yaş ürün, belirteç, çözücü saflığı, eksik çıkış, ölçek katsayısı, çelişkili ölçüm ve belge karşılaştırması sınandı. Tarayıcıda siyah havuç için kayıt, çelişkili sonuçta proses engeli, kalite aktarımı, sürüm yükleme ve düzeltilmiş ölçümün aktarımı test edildi. Gerçek tesis verimi doğrulanmadı.

Araştırma · Yerel HTTP ve sahte OpenAlex/Gemini ile izinli sorgu, kapalı mod, önbellek, 429, sahte ve tekrarlı kaynaklar, DOI eşleştirmesi sınandı. Gerçek arama ve model erişimi bu testlere dahil değildir.

Kalite ölçümü aktarımı · Edge üç genişlikte eksik seyreltmeyi reddetti. Geçerli örnek için 520 nm, 600 mg/kg referans eşdeğeri taslağa geldi. Kayda eklenmeden geçmişte görünmedi. Kayıt sonrası teknik rapor ile ayrı tarayıcı profilindeki şifreli geri yükleme doğrulandı.

Proje eşitleme · Yerel özel dizinde iki eşzamanlı yazmadan biri 201 ve diğeri 409 döndü. Ayrı yetki alanları, salt okuma, yanlış parola, anahtar çakışması, sürüm indirme ve CAPA çatışması denetlendi. İki bağımsız Edge profilinde şifreli gönderme, alma, ayrı ölçümleri birleştirme ve otomatik kaydetme geçti. Harici sunucuya bağlanılmadı.

Supabase seçeneği · PGlite 0.6.3 ile PostgreSQL 19 üzerinde yeni şema, RLS bayrağı, rol izinleri, sürüm uyuşmazlığı, alan ayrımı ve eski şifreli kaydı geri okuma geçti. PostgREST taşıması taklit edildi. Yerel Supabase hizmeti çalışmadığından CLI danışman ve migration listesi doğrulanamadı. Kurulu bir Supabase ortamına değişiklik uygulanmadı.

Arşiv kanıtı · Sentetik dengeli tablolar, sadece üst bilgideki eşleşme, eksik satırlar, aynı örüntünün dil kopyaları, yanlış kapsam, süre aşımı ve tek kullanım denetlendi. Sahte Gemini çağrısında kontrol metni dışında özel veri veya kaynak kimliği bulunmadı. Edge üç genişlikte eksik sayaç, onay kutusu varsayılanı, rapora ekleme ve sorgu değiştiğinde temizleme geçti. Gerçek arşiv kapsamı yerel ve salt okunur tarandı. Özel sayılar bu depoda saklanmadı.

Aktarım · 237 Node testi, iki profilli eşitleme ve üç ekran boyutu geçti. Gıda, ekstraksiyon ve renklendirici projeleri birbirinin parti koşullarını taşımadan kontrol edildi. 40 kg aktarım sonrası Ar-Ge girdisi 100 kg yapılınca kalite planı aktarılan partiyi korudu. İki eski kaynak denetimi yeni sürüm kopyasını ve daha sıkı yüzde kontrolünü doğrulayacak şekilde güncellendi. Sunucu ve istemci %99,99 toplamı engelliyor. Fiziksel üretim ve yazıcı doğrulaması yapılmadı.

Ticari form · 239 yerel test, Edge 1440/390/320 px, çevrimdışı kabuk ve iki profil geçti. Sentetik yağ formu, B oleoresin uyuşmazlığı, eksik çözünürlük ve pH sınırları denendi. Gerçek preparat ve raf ömrü doğrulanmadı.

Emülsiyon · 241 Node testi, üç Edge ekranı, çevrimdışı erişim ve iki profilli eşitleme geçti. O/W ve W/O iç fazları, eksik ve sıfır gözlem ayrımı, iç sınır ve numuneye taslak aktarımı kontrol edildi.

Numune hedefleri · 242 Node testi, üç ekran, çevrimdışı erişim ve ayrı Edge profilleri geçti. Eski kayıtların yeniden okunması, sıfır ve eşit sınır, yuvarlama öncesi karşılaştırma, eksik güç, %100 üzeri ölçüm ve takip raporu doğrulandı.

Arşiv kapsamı · Dışlama nedenleri sentetik çalışma sayfalarıyla doğrulandı. Geçerli sonuç, normal eşleştirme ile aynı kaldı. 243 yerel test ve Edge kontrolleri geçti. Salt okunur araç kabul ve dışlama toplamını denetler.

Sağlayıcı sınırları · 246 yerel test, üç Edge genişliği, çevrimdışı kabuk ve iki profilli eşitleme geçti. Sahte HTTP ile eşzamanlı bağlantı denemesi, eksik ücretsiz model teyidi, iki sağlayıcının birlikte engellenmesi, yetkisiz erişim ve eksik kullanım bilgisi sınandı. Gerçek API veya müşteri hesabı kullanılmadı.

Bağlantı aracı · 247 test ve Edge kontrolleri geçti. Yerel HTTP sunucusunda gerçek alt süreç çalıştırıldı. Yetkisiz kullanım, seçim yapılmaması, kısa yanıt, 429, 503, yönlendirme, bozuk içerik ve sağlayıcı uyuşmazlığı kontrol edildi. Dış sağlayıcıya bağlanılmadı.

Ortak inceleme · 249 yerel test. Sahte HTTP ile aynı toplamda farklı reçeteler, ters proses, eksik paçal oranı, tek taraflı pH, ticari form, proses planı ve uzman onayı kontrol edildi. Sağlayıcılar canlı denenmedi.

Matris aktarımı · 252 Node testi, üç Edge genişliği, çevrimdışı kullanım ve iki profilli eşitleme geçti. Berrak talepte çözünürlük teyidi, ısıl işlem süresi, aileye bağlı anonim ticari form ve ardından ayrı susuz yağ pilotu yerel verilerle denendi. Fiziksel numune doğrulaması açık.

Tank planı · 254 yerel test ve üç Edge ekranı, iki profil ve çevrimdışı uygulama geçti. 15 kg, 0,9 kg/L, 6–10 L çalışma aralığı, 5 L/dk, 3 geçiş, çevrim başına 2 dk ek süre için iki eşit yük ve 14 dk doğrulandı. Asgari hacim 9 L olunca plan durdu. Sayılar sentetiktir.

Parti maliyeti · 258 Node testi ve Edge 1440/390/320 px, çevrimdışı kabuk ve iki profil geçti. Gıda pilotunda %96 çıkış ve saatlik hat bedeli, yağ pilotunda tank süresi, eksik çıkış, eşdeğerlik, fiyat temizleme ve örnek tutarın istek ile yerel depolamada bulunmadığı kontrol edildi.

COA · 261 Node testi, üç Edge genişliği, çevrimdışı açılış ve iki profilli eşitleme geçti. Sentetik belgede birim farkı, üst sınır, tekrar kontrol ve açık CAPA bağı denetlendi. Şifreli yedeğin ayrı profilde geri yüklenmesi sınandı. Gerçek tedarikçi belgesi veya mevzuat uygunluğu değerlendirilmedi.

İzlenebilirlik · 264 Node testi, Edge 1440/390/320 px, çevrimdışı açılış ve iki profil geçti. Dallanan ve birleşen lot zinciri, ters tarih, mükerrer kullanım, gerekçeli iptal, cihazlar arası döngü, kalite bulguları ve şifreli yedekten geri yükleme kontrol edildi.

- Pazar kontrolü · test/market-review.test.js ile iki pazar ayrımı, kapsam, tarih, sayısal olmayan koşul, ondalık eşitlik, aşım, analit ve yoğunluk. scripts/browser-check.cjs ile satışta varsayılan dozun kullanılmaması ve kaynak girişi. Gerçek mevzuat uygunluğu sınanmadı.

- Çoklu kaynak · Ondalık sınır ve taşma, satır tekrarı, eksik ölçüm, nihai yoğunluk ve kütle denetimi. Edge üzerinde iki girdinin toplamı ve JSON içeriği denetlenir. Satır silindiğinde onay geri çekilir.

- Araştırma defteri · Yerel HTTP sunucusunda simüle edilmiş OpenAlex ile yetkisiz istek reddi, terim filtresi, mevzuat teriminin korunması, önbellek ve model çağrısı yapılmaması. Edge senaryosu yerel mod, tehlikeli bağlantı filtreleme, kaynak kontrolü, not indirme ve tekrarlanan sorguyu sınar.

- Gerçek literatür erişimi · scripts/check-literature.cjs --live yerel API üzerinden künye, açık erişim, bağlantı biçimi ve tekillik denetler. test/regulatory.test.js ile eksik, engellenmiş, farklı numaralı ve Türkçe eski kodlamalı sayfalar sınanır. Hukuki sonuç üretilmez.

- Proje incelemeleri · Talep sürümü, yinelenen veri, yabancı pazar, güvenli bağlantı ve ölçüm bozulması testleri. İki cihazın farklı incelemeleri birleştirilir. Edge üzerinden kullanıcı onayı, cihazda yeniden açma, şifreli yedek, başka profilde geri yükleme ve takip raporu sınanır.

- Satış taslağı · Edge 1440/390/320 ile aktarım öncesi ve sonrası değişen satış metni, önerilmeyen ürün ve dört ayrı hedef sekme kontrol edildi. Model yanıtları sentetik.

- Aktarım ön kontrolü · Satışta yasak, formülasyonda %0,1 doz ve 999 mg/kg sınır, belirsiz koşulda pilot uyarısı Edge üzerinde denetlendi. Çoklu pazarda tek yasak, kaynak gizliliği, yanlış doz, eksik yoğunluk ve karşılaştırma senaryoları Node ile test edildi.

- Stabilite · Pancar için A700 düzeltme farkı, geçersiz seyreltme, kaynak, yöntem ve ham veri uyuşmazlığı, pH eksikliği, farklı başlangıçlar, ortak günler ve ölçülmeyen retansiyon. Edge ile grafik yönü, gerçek ekranlar arası veri kopyası ve şifreli geri yükleme sentetik değerlerle denetlendi.

- Titrasyon · Sentetik çok noktalı asit ve baz serileri, kütle ve hacim, saflık, yoğunluk, ters eğim, aralık dışı hedef, kimyasal değişiminde sıfırlama, katsayı gerileme testi ve eski belirsiz potasyum kaydının engellenmesi.

- Titrasyon kaydı · Talep ile uyumsuz numune, yanlış reaktif yönü ve ölçüm sınırları reddedilir. Sentetik pH 4,5 tahmini ve ayrı 4,4 doğrulaması Edge ekranından rapora ve şifreli yedekle ikinci profile taşındı. Gerçek laboratuvar çalışması yapılmadı.

- pH ve pigment · Farklı katalog ve ticari form eşikleri, bağlı olmayan ticari form, eksik veri ve susuz faz reddi. Edge üzerinde ölçüm ile tahmin ayrımı ve hedef pH değerinin korunması doğrulandı.

- Yerel formülasyon yedeği · Önceki sürüm, kaynak payı, harman içeriği, aynı kimlikle değişen içerik ve numune bağlantıları test edildi. Edge üzerinde bozuk JSON üzerine kayıt denemesi, kaynak silme engeli, silmeyi geri alma, değiştirme ve geri birleştirme geçişleri denetlendi.

- Sürüm farkı · %20 × 50 kg ve %10 × 100 kg örneğinde değişim −10 yüzde puan ve 0 kg. Farklı ticari formlar ayrı, parti eksikse kütle farkı belirsiz. Edge üzerinde kaynak sürümler, harman payları ve aktif taslağın korunması kontrol edildi.


- Ticari form eşleştirmesi · Sentetik TR/EN konsantre, ekstrakt, ekstrakt tozu, toz ve oleoresin sorguları, farklı satırdaki pigmentin formu, eksik ve çelişkili form, tek kullanımlık iznin farklı forma taşınması sınandı.



- Arşiv ekranı · Toz içecek metni ve açık sıvı konsantre seçimi, belirsiz çift pigment ve hatalı seçimler sentetik API verisiyle denendi. Edge senaryosu istek gövdesini, tarama kapsamını, iç raporu ve seçim değişikliğinde paylaşım izninin kaldırılmasını denetler.



- İlk arşiv isteği · Arşiv hizmetine giden istek sentetik uçta yakalandı. Sıvı konsantre ve içecek terimlerinin Türkçe ve İngilizce gönderildiği, çelişen toz ipucunun, geçersiz formun ve serbest metnin çıkarıldığı doğrulandı.



- Arşiv onayları · Edge üzerinde sentetik arama sonrası iki izin de verildi. Ürün adı değiştirilip geri alınsa da rapor ve AI onaylarının kaldırıldığı ve yeniden tarama uyarısının korunduğu kontrol edildi.



- Emülsiyon yönü · O/W ve W/O için seçilmiş baz, ürün formu ve boşluklu yazım aynı pilot ve kontrol metnine bağlandı. Karşıt yön ve susuz yağ ile emülsiyon çelişkisinde pilot seçimi ve yön talimatı engellendi.



- Berraklık deneyi · Eksik, sıfır, negatif, eşik ve iki pigmentin pH aralıkları sınandı. Edge senaryosu 2,1 NTU ile 1 NTU sınırının aşılmasını, 0,4 → 0,7 NTU farkını, formül değişikliğini ve rapordaki numune bağlantısını denetler.



- NTU çıktısı · Edge tarayıcısında JSON dosyaları indirilip okundu. Limit dışı deneme, birimler, seçili özel alanların yokluğu, koşul değişikliğinde alan kilidi, önceki parti ve pH değerlerinin korunması sınandı.



- Stabilite · Hedef farkı 2,0425 iken ilk gün değişimi sıfır, takip gününde tersidir. Kodu veya pH değeri farklı NTU ölçümü, bozuk geçmiş ve sonradan hedef ekleme reddedildi. Edge üzerinden numune bağlantısı ve iki bağımsız fark raporda kontrol edildi.



- Alternatif numuneler · Farklı hedef, yöntem, talep sürümü, gün veya koşullar ayrıştırıldı. Dört numunede üç sonuç sınırı ve farkın işareti sınandı. Edge üzerinde eşleşmeyen NTU kodu reddedildi. Standart ve koşul kopyalanırken yeni numunenin kendi verileri korundu. Şifreli yedekten geri yüklenen sıralama kontrol edildi.



- UHT sarı süt ve Antep fıstığı yeşili · Edge üzerinde ortak talep, tasarım, ticari preparatı eksik aktarımın durdurulması ve test preparatı ile proses kontrolleri sınandı. Sentetik denemeler hat parametresi, doğal statüsü, ticari uygunluk ve gerçek renk kanıtı değildir.



- Isıl sınır · Belgeli tek ve çift preparat, iki ayrı aşım, eşitlik, silinmiş süre, talep farkı, eski yedek ve geçersiz içe aktarma testleri. Edge senaryosu eksik belgeyle kaydı önler, seçilen preparatın sıcaklık ve süre aşımını gösterir, sonrasında sınırlara eşit deneme koşulunu proses kontrolüne taşır. Sentetik değerler proses önerisi değildir.



- Spektrofotometri · Pancar için net A700 ve iki farklı kuru madde oranıyla %100 retansiyon, karamel için E1% 2, kuru baz E1% 4 ve %0,1 KM yoğunluğu 0,4 doğrulandı. Yanlış metot, sınıf, baz, ışık yolu ve eksik kuru madde sonuçları reddedildi. Edge üzerinde sınıf, yöntem onayı, pigment değişikliği ve COA kontrol edildi.



- Numune kaynakları · Yanlış numune kodu ile proje ölçümü kopyalama, stabilite kaydı ve yedek geri yükleme sınandı. Edge üzerinde renklendirici çalışma alanı raporunda reçete pigmenti ile karamel ölçümünün birbirinden ayrı gösterildiği doğrulandı.



- Cihaz aralığı · Düzeltilmiş numune, iki uç nokta, eksik aralık, aralık dışı standart, seri ve yedek doğrulaması. Edge testinde cihaz aralığı ile kalibrasyon eğrisinin ayrı denetimleri ve dalga boyu değişimi sonrasında onay yenileme sınanır.



- Kalibrasyon geçmişi · Aynı referansla 8000 → 4000 mg/kg farkı, farklı referansla farkın gizlenmesi ve değişmiş noktalarda kayıtlı derişim tutarsızlığı kontrol edildi. Edge üzerinde üç noktanın ve 600 mg/kg sonucun şifreli yedek sonrası ikinci profilde korunması denetlendi.



- Satış dozu · %0,125, 1250 ppm ve 125 g/100 kg eşdeğerliği ile 200 kg nihai ürün için 250 g net preparat kontrol edildi. Edge üzerinden 10 kg preparat partisi ve 200 kg uygulama kütlesi satış, formülasyon, proses ve rapor arasında denetlendi.


- Satış notunda farklı ppm değerleri, etiketli yüzde ve g/100 kg, çift doz ve aralıklar denetlenir. Tarayıcı aynı notta 1250 ppm preparat ve 75 ppm C vitamini için 200 kg üründe 250 g net preparatı ve belirsiz risk seçimini kontrol eder.

- Not değiştiğinde önceki miktarlar temizlenir ve aktarım kapanır. %101 reddedilir. 200 kg üründe %0,125 → %0,15 değişikliğinde önceki 250 g raporu yalnız yeniden aktarımda 300 g olarak yenilenir.

- Teklif karşılaştırmasında genel parti metninden nihai kütle varsayılmaması, onaylanan teklifin yalnız uygulama miktarını taşıması ve yeniden yüklemeden sonra 10 kg renklendirici üretim partisi sabitken 250 → 500 kg nihai kütle değişikliği tarayıcıda sınanır.

- Aynı girdiyle teklif ve üretimde preparat kullanım maliyeti karşılaştırılır. Eksik veya %100 kayıp, net çıkış yetersizliği, değişen doz, son ürün giderine göre sıralama ve müşteri metninde fiyat gizliliği sınanır.

- İki ayrı ölçümden %0,1 → %0,05 pilot doz, kuru bazdan tartım bazına dönüş, hatalı birim, pH ve yöntem farkı, eksik cihaz aralığı, aynı numune kodu, yeniden seçimde hesap iptali ve yerel deneme dosyasında fiyat dışlama kontrol edilir.

- Hunter Lab mesafesi 5 olan pilot 4 sınırında engellenir. Yeni ölçüm 4 olduğunda renk sınırı karşılanır, performans kendiliğinden onaylanmaz. Dosyada her iki sonuç saklanır. CIELAB ΔE00 referans çifti ve eksik tolerans da denetlenir.

- Teknik teklif ölçümleri üç ekran genişliğinde projeye bağlanır. Eksik ve farklı talep sürümündeki numuneler, tekrarlı kayıt, değiştirilmiş E1%, doz, pH, renk kararı ve bozuk bağlantılar sınanır. Sayfa yenilemesi, şifreli yedek ve iki bağımsız tarayıcı profili arasında yerel sunucuyla pilot kayıt aktarımı denetlenir.

- İlk pilotun sınır dışı, tekrarın uygun olduğu senaryoda ilk pilot için yalnız bir bağlı uygunsuzluk açılır. Yeniden yüklemede bağlantı ve durum korunur. Farklı sınırla ölçülen veya hâlâ sınır dışı olan tekrar kayıtları olumlu etkinlik kanıtı olarak bağlanamaz.

- Aynı ölçümde iki ihlal, başlangıçtaki hedef ve NTU sapması, eksik E1%, sıfır başlangıç, yüzde sınırında yuvarlama, mükerrer kayıt, geçmiş bağlantısı ve şifreli yedekten geri yükleme denetlenir.

- Yerel arşiv ve sunucu ayrıştırıcısında toplamın iki tarafında makine hassasiyeti, 1 ve 100 tabanı, ambalaj satırının konumu ve miktarı, eksik bileşen, değişmeyen anonim desen anahtarı, çok dilli eş anlamlılar ve çakışan roller sınanır.

- Yerel PostgreSQL ve sentetik XLSX ile envanter denetimi. Aynı metnin Unicode varyantları, sayısal fark, kaymış sütun, farklı sayfa adı, geçersiz formül sonucu, mükerrer ad, eksik dışa aktarım, farklı çalıştırma kodu ve taşınan dosya adayları ayrı sınanır.

- Kaynak denetimi için sentetik SQL → XLSX → sunucu listesi zinciri, farklı klasör ve hücre türü, kısmi sayfa, geçersiz ayar, eşleşme sayısından düşme, benzerlik ve onay kodu eşiği kontrol edilir. Tarayıcıda kaynak durumu sonuçlarda ve raporda sınanır.

- Kaynak denetiminde sayı, metin, hücre türü, konum, boşluk ve karma farklar ayrı sınanır. Gizli, uzun ve eksik boyut bilgili sayfalar listeye girmez. Envanter durumu ve arama kullanılabilirliği ayrı ölçülür. Tek sorgu, aday sınırı, görüntüleme sınırı ve teknik kontrol eşiği denetlenir.

- Faz sapmasında aynı talebin plan sonrası yeni numunesi, sabit koşullar, tam bekleme süresi, tarih sırası ve etkinlik kararı sınanır. Süresi dolmayan, koşulu değişen, eski plana ait veya sınır dışındaki ölçümle onay engellenir. Şifreli yedekten geri yüklenen ayrı mobil profilde sanal saatle eksik ve tam süre, rapor ve yeniden açılış kontrol edilir.

- Dört karamel sınıfı için kod, Türkçe ve İngilizce genel ad, farklı ayırıcılar, yanlış sınıf, karışık etiket, başlık, kısmi sayfa, ticari formun başka satırdan gelmesi ve farklı sınıfa taşınan model kontrol izni sentetik testlerle denetlenir. Sonuçsuz aramada sınıf görünür kalır.

- Doğrudan ve bileşen bazlı kurutma hesapları, taşıyıcısız yüksek kuru madde, su içeren taşıyıcı, hedef senaryosu, 27 kombinasyonda kütle dengesi, sıfır ve bilinmeyen veri, geçersiz girdiler, değişmiş taslak, şifreli yedek, takip raporu ve çakışan deneme kodu sınanır.

- Ekstraksiyondan kurutmaya aktarımda sıvı faz onayı, etanol ve yağ dışlama, kısmi ölçüm çelişkileri, kaynak miktarı, yüzde kilidi, bağımsız taslak, kaynak değişikliği, aynı rumuzla aşırı kullanım, şifreli geri yükleme ve rapor sınanır.

- Kaliteden kurutmaya ölçüm aktarımında farklı seyreltmeler, kuru bazda gösterim, ölçüm pH farkı, numune kodu, cihaz aralığı, çelişen nem, eksik kütle, değişen besleme, manuel girişe dönüş, şifreli yedek ve proje geçmişinin yeniden hesaplanması sınanır.

- Taşıyıcı pilotunda viskozite ve koşulları, Tg nem uyumu, artan ve azalan kütle, eşleşmeyen nem deneyi, birikim, kayıt tekrarı, farklı talep sürümleri, elle giriş, yöntem farkı, %100 üzeri renk, yön değişimi, rapor ve geri yükleme sınanır.

- Brix hesabında su ekleme ve uzaklaştırma, 36 gidiş dönüş dengesi, eksik uç ölçümü, sıfır ve aralık kontrolleri, sulu ekstrakt kütle kopyası, kuru maddeden ayrım, numune bağı, yedek ve rapor sınanır.

- Aktif madde ve lot karşılaştırmasında kuru baz, kütle birimleri, COA geçmişi ve tarih çelişkileri, kalan dengeleme miktarı, sayısal sınırlar, açık uygunsuzluk, 36 ölçekleme kombinasyonu, şifreli yedek, değişen formülasyon, rapor ve çevrimdışı modül yükleme denetlenir.

- Aktif eşdeğerliğinde malzeme maliyeti, ölçek, başabaş noktası ve ulaşılamayan maliyet, eksik ve sıfır fiyat, COA güncelliği, rapor ayrımı, para birimi ve ekran değişiminde fiyatların silinmesi sınanır.

- Teknik veri sayfasında numune ve sürüm ayrımı, belge yenileme, eşitlemede sürüm çakışması, COA tekrar kontrolü ve parti uyuşmazlığı, eksik belge, stabilite, girdi uyarısı, iptal edilen bağ, şifreli yedek, sıfır ve negatif değerler, ayrı rapor, pano taklidi ve A4 tarayıcı baskısı sınanır.

- Teknik taslaktan spesifikasyon ve COA kontrolüne geçiş, numune ve önceki sürüm bağlantısı, eski sonuçların taşınmaması, tekrar gerekçesi, taslağa dönüş, eksiklerin yeniden hesaplanması ve ilgili başka lotlarda kimliksiz izleme sınanır.

- Pazar incelemesi ve numune eşleşmesinde iki ayrı bölge, eksik kanıt, yasak, sayısal olmayan koşullar, çoklu kaynak, doz ve yoğunluk, toplam kütle sınırı, farklı sürüm, mükerrer eşleşme, onay yenileme, gerekçeli ayırma ve şifreli geri yükleme denetlenir. Mevzuat sonucu sentetik girdilerle hesaplanır.

## Dağıtım ve erişim
test/release.test.js geçersiz proje adresi ve eş anahtarlarla dış isteği durdurur, yetkisiz ve eksik bağlantıda yerel arayüzü sınar. npm run check:release yerel üretim kipinde ve HTTPS önizlemesinde sürümü, içerik türlerini, yetki kontrolünü ve çevrimdışı dosyaları denetler.

## Laboratuvar menüsü
scripts/browser-check.cjs masaüstü ve iki dar ekranda altı aracı, etkin alanı, taslak korumasını, boş arama sonucunu, Türkçe karakter eşleşmesini ve klavye seçimini denetler. Yerel çalışma başlangıçta ve yenilemede varsayılandır. Sağlayıcı senaryolarında sahte yanıtlar kullanılır.

## Yöntem seçimi ve kayıt güvenliği
test/formulation-method.test.js seçimi, bileşim farkını, yanlış ticari formu ve eski kaynağı sınar. node scripts/browser-method.cjs iki yerel sekmede ayrı kayıt, revizyon, taslak sıfırlama ve güncellik korumasını doğrular. scripts/browser-check.cjs kaynak açmayı iptal etmeyi ve harman payı eksikliğini de denetler.

## Sağlayıcı beklemesi
test/provider-gate.test.js yinelenen uçuş hâlindeki istekleri, ağ hatası sonrası serbest bırakmayı, HTTP 429 yanıtını ve sayaç süresini sınar. test/provider-budget.test.js model adı ve yanıt üst sınırlarını doğrular. Ortak yanıt ve bağlantı kontrollerinde gerçek sağlayıcı yerine test yanıtları kullanılır.

## Teknik taslak • 20 Aralık 2026
Temiz kurulum sonrası başlangıç 385, geliştirme sonrası 394 Node testi geçti. Yerel yayın kontrolü 25 dosya. Chromium 1440, 390, 320 px ve çevrimdışı, iki profil eşitleme ve yöntem denetimleri çalıştırıldı. scripts/browser-pilot.cjs sentetik sağlayıcılarla 13 bölüme aktarım, düzeltme, vazgeçme, geri alma, eski yanıt ve raporu sınar. desktop/check-session.cjs için desktop klasöründe npm ci --ignore-scripts gerekir. Hesap yanıtları ve kimlik doğrulama test çiftleridir. Gerçek Windows çalıştırması, iPhone Safari, hesap izinleri, üretim eşitlemesi ve sağlayıcı ücretleri doğrulanmadı.

Yerel geçmiş, farklı parti, bileşim yüzdesi, ölçüm aralığı ve eksik koşul testleriyle 396/396. Sentetik tarayıcı akışı, cihaz arşivi eşleşmesi, 250 kg → 125 kg ölçekleme, uygunsuz pilotun dışlanması ve yeniden model çağrılmaması geçti. Yayın kontrolü 25 dosya.

### 20.12.2026 • Cihaz ve sağlayıcı bağlantıları
- Sentetik model kataloğu ile kimlik, kapalı istek gövdesi, uyumsuz çıktı sınırı, 429 ve bekleme denetlendi.
- Kişisel model izni yokken Gemini rezervasyonu ve iki değerlendirme de başlamıyor. İzinli çiftte bir rezervasyon ve iki değerlendirme var.
- Windows ayar koşulları ve hatalı şifre çözme sentetik test edildi. Gerçek DPAPI, sistem tarayıcısı, proje faturası, plan yetkisi ve kişisel cihaz testleri açık.

### R&D studio phase regressions
- test/rd-engine.test.js: exact waffle cream/pistachio green request, true oil vs conditional W/O, incompatible hydrophilic and wrong E-code grade, O/W emulsifier steps, independent 100 kg alternatives and teaching fields, extraction Brix/charge basis, unsupported targets, server rejection, preserved sanitized follow-up intent, expanded seasoning and aqueous green.
- scripts/browser-rd-studio.cjs: select an oil recipe online or offline without AI, keep active recipe and project through navigation/reload, start a minimal black carrot extraction request and inspect Brix stage. Local automated node: 440 passing; run browser with installed Chromium separately.

### Studio 2 UI
The browser scenario checks request composer collapsing, light/dark toggle, alternative preview without changing selected recipe, one visible recipe, process and quality navigation, reload and extraction; 390 px overflow guard. The local Node regression and asset/access coverage remain unchanged (441 tests).

### 10.2 pigment kataloğu ve sayısal plan
- test/rd-engine.test.js: 21 kaynak × 3 ekstraksiyon ve spray besleme; kimlik, kütle, faz, E150a/b/c/d; geçersiz hesap/uyumsuz faz; canonical AI terimi ve özel metin ayrımı.
- Reçete seçimi, kuru madde ve Brix ayrı hesap; yağda pH/Brix yok; örnek senaryo kütlesi gerçek marker değildir. Tarayıcıda seçili reçete ve ölçüm alanlarını koruma manuel kontrol.

## v138
575 test ve 36 dosya kontrolü. Edge browser-check (13 bölüm, 1440/390/320, çevrimdışı), method, sync, pilot, vault, expert, rd-studio, infinity geçti. Tüm tarayıcı sağlayıcı yanıtları sentetiktir. Gerçek erişim yayın sonrası ayrı değerlendirilir.

## v139
578 test. E kodsuz kaplama, 429 sınıflandırması, değiştirilmiş yedek ve çoklu içe aktarım. 11 ürün senaryosu için node scripts/browser-acceptance.cjs. Gerçek hizmette salt okunur arayüz denetimi için --live seçeneği. Sağlayıcı erişimi ayrı değerlendirilir.


## v152 · Deney tasarımı

node --test test/response-study.test.js ile merkezler, eğrilik, çapraz terim, uyum, belirsizlik, baskın ölçüm, doğrulama, sıra, sahte kayıt ve yedek çakışması. node scripts/browser-study.cjs ile 320, 390 ve 1440 pikselde 11+1 bağımsız sentetik kayıt, 81 hücre, çevrimdışı kullanım, CLPF dönüşü, eski ekranın kapanması ve dış isteğin engellenmesi.


## v153 · Arşiv işlevleri

node --test test/archive-roles.test.js ile kapsam, iptal, sıra, belge, geçersiz kayıt, dış kontrollerin yalıtımı, şifreleme ve sürüm çakışması. node scripts/browser-roles.cjs ile 320, 390 ve 1440 pikselde taslak, geri alma, toplu seçim, iki sekme, kasa yedeği, pilot karşılaştırması ve oturum temizliği. Yalnız sentetik veri.


## v154 · Uzman çalışma sırası

node --test test/expert-continuity.test.js ile iki çağrıya tek rezervasyon, dakika ve gün sınırları, sırasız tamamlanma, şifreli yeniden başlatma, 401/429, geçersiz JSON, iptal, üretim denetimi ve teknik duruş. node scripts/browser-parallel.cjs ile 320, 390 ve 1440 pikselde önizleme, ret, onay, ayrı durumlar, fikri pilota aktarma ve 320 pikselde tek panelden devam. Sağlayıcı yanıtları sentetiktir.

## v155 · Tahmin ve ölçüm

node --test test/pilot-forecast.test.js ile beş senaryo. Sabit referans, hedef ve tahmin ayrımı, eksik belirsizlik, sınır örtüşmesi, çakışan kayıtlar ve .clpf birleşim mantığı. node scripts/browser-forecast.cjs ile 320, 390, 1440 pikselde yeniden açma, iptal, eşzamanlı sekmeler, çevrimdışı kayıt ve şifreli geri okuma. node scripts/browser-parallel.cjs ile sentetik OpenAI fikrinden pilota, tahmin ve ilk ölçüm kaydına geçiş. Yeni ağ çağrısı beklenmez.

## v156 · Lot referansları

node --test test/lot-reference.test.js ile lot ve sürüm ayrımı, belirsizlik, kaynak ve geri çekme bağları, değişen seri, yeni sapma ve yedek çakışmaları. node scripts/browser-reference.cjs ile 320, 390, 1440 pikselde kaynak inceleme, ret, yeni lot, fark, değişiklikte geçersizleştirme, eski sekme, geri çekme ve şifreli geri okuma. node scripts/browser-parallel.cjs ile yerel referansın sentetik OpenAI fikrinde görünmesi ve belge veya lot rumuzlarının ağ isteklerinde yer almaması.

## v157 · Windows API oturumu

node --test test/windows-api.test.js ile yerel sunucu, yanlış Origin, eksik çerez, eski pencere, genel istek reddi, onaysız ve değişen önizleme, aynı iş, üretim denetimi, fikir aktarımı, 429 ve çağrı sınırı. Windows formu gösterilmeden maskeli alan, kapalı onay ve boş değerler kontrol edilir. node scripts/browser-windows-api.cjs ile 320, 390, 1440 pikselde yerel uygulama, aynı Responses bağdaştırıcısı ve sentetik HTTP uçları. Gerçek anahtar veya kullanıcı eylemi kullanılmaz.

## v194

- test/standins.test.js: her yardımcı maddenin uyarısı ve katalogda var olan karşılıkları, reçetedeki listeleme, bire bir olmayanda tartım gösterilmemesi, yağda toz emülgatör açıklaması.
- scripts/browser-desk.cjs: lesitinli formül ve karşılık satırı telefonda açılır, yana kayma yok.

## v196

- test/caramel-recipe.test.js: dört sınıfta şarj toplamı 100, proses ve sınırlar tam; reçete isteği reçeteye, lot kontrolü araca gider; E kodu doğru pigmenti E kodlu biçimde öne alır; yapay zekâ reçeteyi alır ve reçetesi korunur.

## v195

- test/steps.test.js: adım cümleleri tam, NaN yok; adımlar tartımda olmayan su veya MCT eklemiyor; W/O reçetesi PGPR’sini koruyor ve yağ sudan fazla; KOH, ksantan ve sorbat adımlarda anılıyor.
- scripts/browser-desk.cjs: parti kilosunda iki tartım sütunu doğru toplanıyor; renk ve ürün yazılmayınca düğmeler reçeteyi yeniden kuruyor.

## v197

- test/v197.test.js: karamel reçetesi isteği çevredeki sözcüklerle kaybolmaz; reddedilen reaktanlı sınıf açılmaz; toz aşaması, karşılaştırma, sınır ve doz gelir; bağlayıcı aynı parçaları verir; ikinci taramada okunamayan adlar okunur.
- Rol yolculukları (telefon ve masaüstü, dokuz kullanıcı): bozuk metin, yana kayma, tablo toplamı ve sayfa hatası denetlendi. Yapay zekâ çağrısı yok.

## v198

- test/development.test.js: kütüphane kayıtlarının bütünlüğü; isteğe göre sıralama; dışarı yalnız sabit sözcük gitmesi; sahte fetch ile makale ve patent araması, önbellek ve kesinti; geliştirme / katkı / reçete / sorun yönlendirmesi; AB listesi okuması; sentetik ekip akışında “develop” görevi; yeni MCP araçları.
- scripts/browser-development.cjs: telefon ve masaüstünde fikir kartı, sentetik makale yanıtı, başlığın metin olarak basılması, E202 kartı ve ürün seçimi, reçeteden geliştirmeye geçiş, yana kayma ve sayfa hatası.

