# ChemLab Pro v185 kısa kılavuz

Senaryolu kılavuz uygulamanın içinde `/kilavuz` adresindedir.

## Menü

Telefonda altta, bilgisayarda solda tek menü var. Hiçbir sekme veya hesap kaldırılmadı.

| Bölüm | Ne var? |
|---|---|
| Danış | Tek kutu, uzman ekibi, önerilen reçete, başka yollar, ayrıntılı tasarım masası |
| Fabrika | Müşteriye öneri, renk ölçümü, karamel E150 a–d, kalite planı ve sertifika, ihracat, dersler |
| Kayıtlar | Önceki talepler, deneme günlüğü, kayıtlı pilotlar |
| Sektör | Bilimsel radar, günlük bülten, rakip takibi |
| Araçlar | Dört departmanın hesapları, derin rapor, serbest soru |
| Bağlantılar | Erişim anahtarı, Claude, ChatGPT, MCP adresi, ekipmanınız |

## Danış

1. Ne istediğinizi yazın ve **Başla** deyin. Örnekler: “Gazoz için koyu mor”, “Ketçap reçetesi 20 kg”, “Protein bar”, “Emülsiyon ayrışıyor, neden?”, “pH 4,5 çıktı yorumla”, “Elimdekilerle ne yapabilirim?”.
2. **Ekip** kartı kimin gerçekten çalıştığını gösterir. Çalışmayan uzman “Çalışmadı” yazar.
3. Altında tartımlı reçete, doz, adımlar, bugünkü deneme ve riskler çıkar. **Başka yollar** diğer reçeteleri açar. Hesap sekmeleri kendiliğinden dolar.
4. “Maliyetini düşür” veya “daha dayanıklı olsun” yazarsanız son reçeteniz üzerinden devam eder.

## Claude ve ChatGPT birlikte

**Yapay zekâ ekibi de çalışsın** işaretliyse Claude tasarlar, ChatGPT itirazlarını yazar ve düzeltir, yerel kurallar sonucu denetler. Bir talepte en çok iki ücretli çağrı yapılır. Kutunun altında kaç çağrı olacağı, bitince harcanan token yazar. Çalışma sırasında telefonu kilitleyebilirsiniz.

- **Claude anahtarı sunucudaysa** her şey kendiliğinden olur. Ekleme adımları **Bağlantılar** bölümündedir.
- **Claude anahtarı yoksa** **Claude’a tasarlat** düğmesi kendi Claude uygulamanızı açar. ChemLab bağlayıcısı ekliyse Claude tasarımı doğrudan bu ekrana yazar. Ekli değilse yanıtı kopyalayıp yapıştırırsınız.
- İkisi de yoksa uygulamanın ücretsiz kural motoru reçeteyi yine verir.

Erişim anahtarı kalıcı saklanmaz. Telefonun parola yöneticisine kaydederseniz sonraki açılışta doldurur.

## Ayrıntılı tasarım masası

Danış ekranının altındaki **Ayrıntılı tasarım masası** başlığını açın.

1. Ürün türünü seçin, bir cümle yazın. İsterseniz **E-kodsuz olsun** kutusunu işaretleyin.
2. **Benim için tasarla** birkaç seçenek getirir. Üstteki düğmelerle E-kodsuz, su bazlı, O/W, W/O, yağ bazlı veya toz olanları süzün.
3. Kart seçince altında sekmeler açılır: **Reçete**, **Yapılış**, **Değerlendirme**, **Öğren**, **Uzman masası**, **Maliyet ve ikame**.
4. Kırmızı sonuç veren taslak gösterilmez. Elenenler nedeniyle birlikte ayrı listededir. Sarı sonuçta **Risk ve çözüm notu** vardır.

Puan, kural sonuçlarının özetidir. Reçetenin başarılı olma olasılığı değildir. Önce 1 kg deneyin.

## Yapay zekâya sıfırdan tasarlatma

Danışmanın reçeteleri cihazdaki kurallarla kurulur. Claude ve ChatGPT’nin kendi reçetesini görmek için sonuç ekranında **Yapay zekâya sıfırdan tasarlat** düğmesine basın.

1. **1. Claude’u aç, soruyu gönder** düğmesine basın. Soruda hedef, izinli madde listesi ve yayımlanmış bulgular bulunur. Yazdığınız cümle, parti miktarı ve fiyat bulunmaz.
2. Yanıtın tamamını kopyalayın, ChemLab’e dönün ve **2. Kopyaladığım yanıtı oku ve denetle** düğmesine basın.
3. Uygun tasarımlar seçeneklere eklenir. Kurala aykırı olanlar nedeniyle birlikte ayrı listelenir.
4. Sıra ChatGPT’ye geçer. Claude’un tasarımını görür, hatasını arar ve daha iyisini önerir.

API ile tek düğmeyle çalıştırma aynı bölümde kapalı durur. Her basış bir ücretli OpenAI çağrısıdır ve uygulama erişim anahtarı ister.

## Alternatif ürünler, doz ve bilimsel dayanak

- **Alternatif renklendiriciler:** Aynı hedef için farklı pigment ve biçimde (yağda, emülsiyon, toz, E-kodsuz) formül ve üretim prosesi verir.
- **Fabrikada üretim prosesi:** Hammadde kabulden dolum ve saklamaya kadar ayar ve kabul değerlerini yazar.
- **Müşteriye kullanım bilgisi:** Yazılan gıda müşterinin ürünüdür. Uygulama onun reçetesini vermez, yalnız doz ve ekleme anını yazar. Doz yasal sınır değildir.
- **Bilimsel dayanak:** Seçilen renkle ilgili yayımlanmış bulguları bağlantılarıyla gösterir. Bulgular makale özetlerinden alınmıştır. **Güncel makaleleri ara** düğmesi açık dizinlerde ücretsiz arama yapar.

## Canlı masa

Reçetede **Uzman masası** sekmesini açıp **Canlı masayı aç** düğmesine basın.

**Bağlayıcı olmadan, her hesapta:** Ekran sıranın kimde olduğunu yazar.

1. **1. Claude’u aç, soruyu gönder** düğmesine basın. Soru hazır gelir ve ayrıca kopyalanır. Kutu boşsa yapıştırıp gönderin.
2. Claude’un yanıtını kopyalayın, ChemLab’e dönüp **2. Kopyaladığım yanıtı masaya koy** düğmesine basın.
3. Sıra ChatGPT’ye geçer. Aynı iki adımı yapın. ChatGPT sorusu Claude’un görüşünü de içerir.

**Otomatik yol, bağlayıcı varsa:** Claude ve ChatGPT uygulamalarınıza ChemLab bağlayıcısını ekleyin (Ayarlar ve bağlantılar). Daha önce eklediyseniz yeni araçlar için kaldırıp yeniden ekleyin. **Claude’u masaya çağır** ve **ChatGPT’yi masaya çağır** ile hazır metni gönderin. İki uygulama en çok üçer tur kendisi yazışır. ChatGPT geliştirici modu ister ve her hesapta bulunmayabilir.

ChemLab her öneriyi hesapla sınar. Seçtiğiniz öneriler yeni reçete sürümü olur, ilk reçete kalır. Masa iki saat açık kalır ve sunucu yeniden başlarsa kapanır.

## Hesap ve deneme ayrıntıları

### Kolon hattı ve sprey besleme

**Ekstraksiyon** altında bitkiyi seçin. Çözücü, kolon hacmi ve ölçüsü, reçine, uçacak sıvı, konsantre ve sprey besleme çözeltisi hesaplanır. **Kendi ölçümlerimle hesapla** bölümüne pigment, kuru madde ve kazanım ölçümlerinizi girin. Hekzan, etil asetat ve alkollü adımlar lisanslı, patlamaya karşı korumalı tesis ister. Evde veya normal atölyede denemeyin.

### Kopyala ve yapıştır ile uzman masası

Bağlayıcı kullanmadan da iki uzmana sorabilirsiniz. Seçenek kartında **Uzman masası** sekmesini açın. API anahtarı olmadan:

1. **Claude sorusunu kopyala**, Claude’da yapıştırın, yanıtın tamamını ilk kutuya koyun.
2. **ChatGPT sorusunu kopyala**, ChatGPT’de yapıştırın, yanıtı ikinci kutuya koyun. Bu soru Claude’un görüşünü de içerir.
3. **Yanıtları doğrula** düğmesine basın. **DUR** yazan öneri seçilemez.
4. **Seçilenlerle yeni reçete oluştur** ile yeni sürümü açın. İlk reçete seçenekler arasında kalır.

İki API de bağlıysa **Claude + ChatGPT · 2 çağrı** aynı işi tek düğmeyle yapar ve ücretlidir. **Kanıt düzeyi** kutusu sıradaki adımı söyler. Uzman kaynak bildirdiyse bağlantıyı açıp okuyun.

### Tek uzmana sorma

Aynı bölümde konu seçin. **Gönderilecek özeti gör** ile giden bilgiyi inceleyin. Bir düğme bir çağrıdır, ikili mod iki çağrıdır. Anahtar yoksa **Soruyu kopyala** ile kendi Claude veya ChatGPT uygulamanızda sorun. **Claude ve ChatGPT uygulamasına bağla** bölümü MCP adresini ve adımları verir.

### Üretim ve deneme araçları

- **Kaç kg?** alanına parti miktarını yazın. Boş bırakırsanız deneme miktarı kullanılır.
- **Bu hammadde elimde yok**: aynı işi görebilecek maddeleri ve değişince çıkacak yeni uyarıyı gösterir. “Birebir aynı oranla değiştirmeyin” yazıyorsa dozu ayrı deneyin.
- **Hammadde maliyeti**: kendi kg fiyatınızı yazın. Eksik fiyat varken kilogram maliyeti gösterilmez. Fire, enerji, işçilik ve ambalaj dahil değildir.
- **Üretim föyü yazdır**: tartım, lot, adım, uyarı ve kontrol alanları olan kâğıt hazırlar. Yazdırma ekranında PDF olarak da kaydedilir. Onaylı üretim talimatı değildir.
- **Deneme günlüğü**: tasarımı ekleyin, sonucu seçin, **Kaydet ve sonraki adımı söyle** düğmesine basın. Bozuk koku, köpük veya küf seçilirse yeni ayar önerilmez, durmanız istenir.

Fiyatlar ve deneme günlüğü yalnız bu tarayıcıda durur, yapay zekâya gönderilmez. Günlüğü düzenli olarak dosyaya kaydedin. Aynı bölümden geri yükleyebilirsiniz.

### Diğer araçlar

- **Kendi reçetemi denetle**: reçeteniz cihazdan çıkmaz ve kaydedilmez.
- **Hammadde rehberi**: 210 madde, işlev, pH, ısı ve izin uyarısı.
- **Elimdeki hammaddeler**: reçetelerde elinizde olanlar işaretlenir.
- **Renk seyreltme hesabı** ve **Temel bilgiler**.

Oranlar başlangıç denemesidir. İzin verilen sınır, raf ömrü veya güvenlik onayı değildir. [Mimari](mimari-v180.md) belgesi rolleri ve veri akışını açıklar.

## Bir talepten çalışma başlatma

Menüde **AI raporu ve pilot** bölümünü açıp **Ürün tasarla**, **Fikir geliştir** veya **Sorun çöz** seçin. Ürünü ve bilinen teknik koşulları aynı kutuya yazın. Ticari sır, müşteri adı, fiyat ve lot yazmayın. Sunucuda AI ayarları ChemLab erişimi gerektirir. OpenAI anahtarı yalnız sunucudadır. OpenAI API tüketimi ChatGPT planından ayrıdır. Yerel pilot ve laboratuvar hesapları API kullanmaz.

- **Ürün** için “Berrak mor içecek, pH 3,4, 85 °C, 30 sn, 250 kg” yazın. Hedef parti ile 100 kg karşılaştırma temeli farklıdır. Isıdan sonra renk kayması ve berraklığı kontrol edin. Ticari güç ve form olmadan kesin dozu kabul etmeyin.
- **Fikir** için “Siyah havuç ve spirulina ile yeni ürün fikirleri” yazın. Maliyet ve pazar varsayımlarını inceleyin. Eşleşen fikir kartından pilota geçin.
- **Sorun** için “O/W karotenoid emülsiyonunda faz ayrışması” yazın. Hipotezleri ayıracak ölçümü seçin. Bir model önerisi parti serbest bırakma belgesi değildir.

Yalnız eylem düğmesi ve onay çağrı başlatır. Kredi yoksa veya oturum reddedilirse önce hata nedenine bakın. **Görevi iptal et** başlatılmış çağrının ücretini geri almaz. Sekme kapandıysa aynı cihaz, tarayıcı profili ve erişim anahtarıyla **Yarım kalan raporu getir** düğmesini kullanın. Sunucu yeniden başlarsa kayıt bulunamayabilir. Yerel profil başka cihaza kendiliğinden taşınmaz.

## Ticari girdi ve hedef ürün

Tartacağınız hammadde ile satacağınız ürün ayrı alanlarda gösterilir. **Ürün tasarla** veya **Fikir geliştir** seçin ve “Siyah havuç ekstrakt tozu ile sıvı renklendirici üret” yazın. **Ticari girdi** alanında Siyah havuç · Ekstrakt tozu, **Hedef ürün** alanında Sıvı görünür. Telefonda alanlar alt alta gelir.

1. Okunan değer yanlışsa listeden doğrusunu seçin. Metin ile seçim çelişirse çalışma başlamaz. Kaynak bitkiyi değiştirdiğinizde eski form taşınmaz.
2. Bilgi eksikse en çok üç soru çıkar. Soru düğmesine basınca cümle talebe eklenir. Bilmiyorsanız tedarikçinin TDS veya CoA belgesine bakın.
3. **Eleme gerekçeleri ve sonraki deney** bölümü elenen adayları ve nedenlerini gösterir. Uygun aday kalmazsa oran uydurulmaz. İlk küçük deney önerilir.
4. **Küçük numune tartımı · örnek hesap** için toplam kütleyi ve oranı girin. 200 g ve %2,5 için 5 g girdi ile 195 g taşıyıcı tartılır. Bu bir aritmetik örnektir, doz önerisi değildir. Mililitre için yoğunluk ölçümü gerekir.
5. OpenAI onay penceresinde iki alanı tekrar okuyun. Sunucunun önizlemesi ekranla aynı değilse model çağrılmaz.

Aynı çift pilot, proses, kalite, uygulama, mevzuat ve rapor aşamalarında görünür. Toz yerine konsantre kullanacaksanız renk gücü, kuru madde, lot, çözünürlük ve proses koşullarını yeniden ölçün. Form değiştiğinde ölçümler yeni bir seri olarak karşılaştırılır.

Proses veya kalite adımı için seçilmiş reçete gerekir. Koşullar doğrulanmadığında otomatik seçim yapılmaz ve ekran sizi reçete seçimine getirir.

## Sektör nöbeti ve günlük bülten

Menüde **Bilim ve sektör** altında **Sektör nöbeti** bölümünü açın. Alanı seçip **Bugünün bültenini hazırla** düğmesine basın.

- Bülten en çok üç iş ve altı kayıt öne çıkarır. Sıra bir okuma önceliğidir. Risk veya doğruluk puanı değildir.
- Kaynaklar openFDA geri çağırmaları, İngiltere FSA uyarıları, ABD Federal Register, EFSA haberleri ve GDELT açık haber dizinidir. Türkiye, RASFF ve EUR-Lex sayfaları bağlantı olarak verilir, otomatik okunmaz.
- **Rakip ve firma listesi** içine en çok altı kamuya açık firma adı ekleyin. Ad, onayınızdan sonra her taramada GDELT haber dizinine ve openFDA geri çağırma kayıtlarına gönderilir. GDELT ortak sunucu adreslerini sık sık reddeder. Bu durumda **Haberlerde ara** bağlantısını kullanın. Müşteri, tedarikçi veya proje adı eklemeyin.
- **Uygulamayı açtığımda günde bir kez hazırla** seçeneği varsayılan olarak kapalıdır. Uygulama kapalıyken tarama yapılmaz.
- Bir kaynak okunamazsa **Kaynak durumu** bunu gösterir ve önceki bülten korunur. Otomatik tekrar yapılmaz.
- Başlıklar doğrulanmış bulgu değildir. Mevzuat ve güvenlik kararından önce resmî metni açın.

Tarama model çağrısı yapmaz ve ücretsizdir. **Bu alandan ürün fikri geliştir** yalnız sabit bir ürün cümlesi yazar. OpenAI incelemesi için her zamanki önizleme ve onay gerekir. Windows başlatıcılarının yerel ve onaylı API oturumlarında dış tarama kapalıdır. Bülteni çevrimiçi uygulamada hazırlayın.

## Reçeteden ölçüme

1. **Teknik ayrıntılar** ile adayı ve fazı inceleyin. Tire gösterilen miktarla üretim yapmayın. Araştırma özetinden kaynağa gidin. Bir bağlantı veya özet, tam metin ve üretim doğrulaması yerine geçmez.
2. **Tesis, maliyet ve deney defteri** içinde giriş kütlesi, kullanılabilir kapasite ve terazi bölüntüsünü girin. 250 kg giriş ve 100 kg kapasite için 3 eşit şarj önerilir. Isı transferi ve karıştırma ayrıca doğrulanır. Litre için yoğunluk gerekir.
3. **Lot, kuru madde ve fiyatlar** bölümünde yalnız belgeli değerleri kullanın. Aktif yüzdeleri aynı analite ait olmalıdır. Eksikleri sıfır girmeyin. Maliyetler TL bazındadır. Net ürün kütlesi birim maliyet hesabı için gereklidir.
4. **Hesapla** ve **Yerel sürüm kaydet** ile adayın ayrı kaydını oluşturun. Kaydedilmeyen hesaplar ekran değişince kaybolabilir. **Tartım CSV**, **Pilot dosyası JSON** ve **Yazdır / PDF** ile rapor alın. Lot ve fiyat bilgileri içeren çıktıları paylaşmayın.
5. **Proses eğrisi** için aynı yöntemle elde edilmiş dakika ve değer çiftlerini noktalı virgülle ayırın. Örneğin 0, 5, 10 dakikada 10, 12, 14 birim ölçülmüşse 16 hedefi için doğrusal tahmin 5 dakika kalandır. Geçmiş partileri boş satırla ayırın. Tahmin kontrol cihazına aktarılmaz.
6. **İki faktörlü deney** içinde önceden güvenli bulunan iki değişkenin düşük ve yüksek düzeylerini ikişer kez ölçün. Sıra etkisini azaltmak için gerçek denemeleri rastgele yürütün. A, B ve etkileşim etkileri ile tekrar sapmasını karşılaştırın.

## Veriler ve yedek

**Sürüm geçmişi ve yedek** içinde en az 12 karakterlik bir parola girin. **Şifreli tesis yedeği al** ile cihazlar, deneyler ve kayıtlı pilotlar için .clpf dosyası indirin. Parolayı ayrı saklayın. Yedek kalitesini boş bir profilde sınayın. **Tesis yedeğini birleştir** için parolayı yazıp dosyayı seçin. Eski JSON dosyaları da okunur. Mevcut kayıtlar varsa onayla önce şifreli kopya indirilir. Aynı sürüm tekrarlanmaz. Hesap uyuşmazlığı veya aynı cihaz kodunda farklı bilgiler aktarımı durdurur.

**Tüm laboratuvar araçlarını aç** ile projeler ve numuneler ekranından kalite projesini ayrıca yedekleyin. Tesis defteri, proje ve şirket arşivi farklı yedeklerdir. Tarayıcıdaki tesis verileri ve JSON, CSV, PDF çıktıları şifresizdir. Ayrı kullanıcı profili kullanın. Kayıtlar diğer cihazlara kendiliğinden taşınmaz.

## İki pilotu yan yana düşünme

**Fikir geliştir** sekmesine “Berrak mor içecek pH 3,4, 85 °C, 30 sn, 250 kg” yazıp **Yerel fikirleri incele** düğmesine basın. İki yaklaşım karşılaştırılabilir. İlkinde iki farklı antosiyanin profili kullanılır. İkincisinde siyah havucun etkisini ayırmak için lahana kontrolü vardır.

**Pilot 2 taslağını aç** ile ikinci seçeneği aynı çalışma alanına alın. Bu işlem mevcut ölçümleri doğrulamaz. Deneyi sabit pH ve ısıl geçmişte kör matrisle karşılaştırın. Taze ve işlem sonrası rengi, bulanıklığı ve tortuyu ölçün.

Seçilebilir taslak yoksa dışlama nedenlerine bakın. Talep veya proje değiştiyse yeniden inceleyin. Önceki başarısız denemeler aynı yerel geçmişte biliniyorsa fikir listesinden çıkarılır.

## Sorun çözme ve deney defteri

**Sorun çöz** sekmesine “Mayonezde faz ayrışması” yazın. **Yerel nedenleri incele** ile ilk hipotezi açın. Damlacık görüntüsü ve ayrılan tabakayı aynı koşullarda kaydedin. Gıda güvenliği şüphesinde yetkili kalite ekibine başvurun. Belirti taraması bütün tehlikeleri algılayamaz.

**Kök neden ve risk defteri** bölümünde makine, malzeme, yöntem, ölçüm, ortam ve insan etkilerini ayırın. Her neden için dayanak girin. FMEA örneğinde 8 × 3 × 4 sonucu 96 olur. Tespit zorluğunda yüksek puan daha zor tespiti ifade eder. Notları ayrılmadan önce JSON olarak indirin. Dosya şifresizdir ve ayrı tutulur.

**Proses sapması** altında aynı yöntemle alınmış en az 20 geçmiş değeri, ardından yeni ölçümleri girin. Örnek olarak 10 ve 11 çiftini on kez tekrarlayın. Yeni seri “10,5 28” olduğunda ikinci gözlem üst sınırı aşar. Referansı ve ölçüm çözünürlüğünü kontrol edin. Kontrol grafiği serbest bırakma kararı vermez.

## Açık yayınlar ve model durumu

**Bilimsel radar** bölümünde gönderilecek genel konuyu seçin. **Şimdi tara** açık katalogları sorgular. **Deney fikrine bağla** yayın bağlantısını aday olarak korur ve yerel fikirleri açar. Pilot seçildiğinde çalışma, kaynağı ve kontrol deneyini içerir. Yayının yöntemini ve matrise uygunluğunu ayrıca inceleyin.

**Bu oturumda günlük izle** aynı konuyu 24 saatten önce kendiliğinden yenilemez. Sekme açık ve görünür olmalıdır. Yetki veya bağlantı hatasında takip durur. Yeni görülen kayıt eski bir makale olabilir. Patent, kapalı veri tabanı ve mevzuat değişikliği izleme garantisi yoktur.

**OpenAI bağlantısı ve kullanım durumu** içinden **Model erişimini kontrol et** seçeneği sadece katalog sorgular. Beş dakika önbellek kullanabilir. Son yanıt bilgisi bu sunucu sürecine aittir. HTTP 401 için ChemLab ve sağlayıcı kimliğini ayrı denetleyin. HTTP 429 durumunda sağlayıcının bildirdiği nedeni kontrol edin. Kredi durumu ChatGPT planından çıkarılamaz.

## Kesintiden sonra çalışmaya devam

Talep üzerinde çalışılırken bu cihazda bir takip bileti oluşur. Aşama, teknik hedef, sınırlı kaynak kesiti, dönen uzman notları ve varsa aday başlıkları şifrelenir. Ham talep yazılırken stüdyo alanından otomatik kaydedilmez. Bilerek kaydettiğiniz eski kayıtlar korunur.

Sekmeyi yeniden açıp aynı tarayıcı profilini ve aynı ChemLab erişimini kullanın. **Yarım kalan raporu getir** yalnızca mevcut görevin durumunu sorar. Aynı iş için yeni model çağrısı başlatmaz.

Sunucuda sonuç bulunmuyorsa **Bu cihazdaki ara sonuçları aç** ile son notları okuyun. **Ara notlarla yerel pilota geç** seçeneği aynı teknik hedefleri ve eldeki kaynakları taşır. İşlemi onayladığınızda takip bileti kaldırılır. Sunucuda başlayan bir çağrının ücret veya iptal durumunu değiştirmez.

Cihaz bileti 50 dakika içinde kullanılmalıdır. Sunucudaki süre iş türüne göre 10, 35 veya 50 dakika olabilir. Başka bir proje açılmışsa eski yanıt uygulanmaz. Sekme kapalıyken yeni gelişmeler cihaza yazılamaz. Sunucu kaydı da kaybolmuşsa yalnız son yerel ara sonuç kullanılabilir.

## Arşiv ön incelemesi

Menüde **Hesap ve denetim → Arşivi denetle** yolunu açın. Windows paketindeki Arsiv-Denetle.cmd ile hazırladığınız tarama özetini seçin. Tarama PowerShell 7 gerektirir.

Örnek görsel tamamen sentetiktir. Dosya, sayfa, aday ve teknik örüntü sayıları farklı ölçülerdir. Eşit adetler kayıtların aynı olduğunu kanıtlamaz.

Sorun başlıklarını açarak kontrol sırasını inceleyin. Kilitli defterleri kapatın. Hatalı hücre veya eksik hesap sonucu için kaynak sahibinin kontrolünü isteyin. Yalnızca kontrollü bir kopyada düzeltme yapın. Eksik miktarı sıfır kabul etmeyin.

**Özeti kapat** ile ekrandaki değerleri kaldırın. Yerel JSON dosyası cihazınızda kalır. Bu işlem şirkete ait bir reçeteyi yayımlamaz ve mevcut kasayı değiştirmez.

## Cihaz seçimi ve eşit şarjlar

Reçete kartında **Cihaz ve lot kontrolü** ile tesis defterini açın. Giriş kütlesini yazın. Varsa yoğunluğu kg/L olarak girin. **Cihazlarım ve kapasite karşılaştırması** altında türü seçin. **Yeni cihaz ekle** ile cihaz kodunu, çalışma sınırlarını ve varsa ölçülmüş debiyi kaydedin. Bir sınır değiştiğinde ayrı bir kod kullanın.

**Cihazları karşılaştır** yalnız aynı ekipman türündeki istasyonları inceler. Kütle ve kullanılabilir hacmin izin verdiği küçük sınır geçerlidir. Eşit yük ve tartım bölüntüsü denetlenir. Eksik yoğunluk, istenen işlem için bilinmeyen sınır ve yetersiz tartım hassasiyeti aktarımı engeller.

Sentetik örnekte 250 kg giriş ve 100 kg sınır için üç şarj gerekir. 500 kg/sa debi ve şarj başına 5 dakika hazırlık ile hesap 30 + 15 = 45 dakikadır. Gerçek bekleme ve temizlik sürelerini ayrıca kaydedin.

**Pilota aktar** ile yalnızca seçili cihazın sınırlarını alın. **Yerel sürüm kaydet** ile pilotu saklayın. Temas malzemesi ve işlem koşulları için yetkili incelemesi gerekir. Çıktı, cihazı çalıştırmaz.

## Analiz belgesiyle lot denemesi

**Projeler ve numuneler** içinde aynı talebin iki lotunu ve analiz kontrollerini kaydedin. **COA ile lot değişimi** içinden projeyi ve iki satırı seçin. **Referans lotu boş satıra al** ile boş lot kodunu doldurun. Kuru bazdaki analiz için aynı numunenin toplam kuru madde sonucu gerekir. Stok, tarih, belge ve iki girdinin izinli yüzde aralıklarını girin. Uygunluğu kontrol edip hesaplayın.

Ekrandaki sentetik örnekte 80 kg × %10 = 8 kg aktif bulunur. %10,2 aktif için yeni tartım 8 ÷ 0,102 ≈ 78,431 kg olur. Dengeleme girdisi yaklaşık 1,569 kg artar. Belirlenen aralıklar aşılırsa deneme durur.

**Denemeyi ayrı sürüm kaydet** kalite projesini tekrar okur. Başka bir kontrol eklenirse dosyayı yeniden inceleyin. Stok düşülmez. Örnek değerler yalnız hesap denemesidir. Tat, stabilite, renk ve yasal uygunluğu ayrıca doğrulayın.

## Uzman değerlendirmesinden pilota

**Fikir geliştir** bölümünde hammaddenizi ve hedeflerinizi yazın. **OpenAI ile fikir geliştir** seçildiğinde destekleyen sunucu, tanınan teknik terimleri, hedefleri, panel üyelerini ve model çağrılarının üst sınırını gösterir. Bu önizleme model çalıştırmaz. Onaylanan iş API kredisi kullanabilir.

İnceleme sonunda her geçerli fikir için gerekçe, risk ve önerilen deney görünür. **Fikri yerel pilota aktar** seçilen adayın tartım, proses ve kalite adımlarını birlikte açar. Bu adım ek model isteği göndermez. Özel reçeteler ve fiyatlar modele taşınmaz.

Ekran örneği **simülasyondur**. Gerçek model bağlantısı veya ticari uygunluk göstermez. Kartla eşleşmeyen bir serbest metin, geçersiz atıf ve elenmiş fikir aktarılamaz.

## Çelişki durumunda

Örnekte proses ve kalite rolleri aynı son ürün için kesişmeyen iki pH aralığı öneriyor. Koordinasyon paneli önceki bulguları ve yerel karşılaştırmayı görür. Ortak sınır yoksa üretim reçetesi çağrısı durur. Aralıklar ortalanmaz. Bileşen, besleme ve son ürün aşamaları birbirine karıştırılmaz.

**Teknik duruş** içinde etkilenen uzmanlıkları, gerekçeyi ve önerilen deneyi okuyun. Kaynağı ve yöntemi kontrol edin. Varsayımları deney sonucuyla karıştırmayın. Düzeltme gerekiyorsa hedefi netleştirin ve yalnız hazır olduğunuzda yeni bir çalışma başlatın.

Birden fazla rol aynı OpenAI panelinde çalışabilir. Örnekte 21 rol görünür. Bu sayı API çağrısı sayısı değildir. Dört panel kullanılır. Doğrulama için ayrı tutulan deney aralıkları kendi başına çelişki oluşturmaz. Sayısal karşılaştırma yalnız yapılandırılmış alanlarla sınırlıdır. Görseldeki yanıt sentetiktir.

## Deney performansı

Reçete veya kalite ekranından **Deney sonucu ve performans** bölümünü açın. Yöntem ve numune için rumuz girin. Ölçümünüzün birimini ve aralık sınırlarını kontrol edin.

**Aralıkları karşılaştır** ile ölçümün tamamının hedef aralığında kalıp kalmadığını inceleyin. Örneğin pH hedefi 3,3–3,5 ise 3,4 ± 0,05 aralık içindedir. 3,4 ± 0,2 sınıra taşar. Belirsizlik yoksa sonuç açık kalır.

**Deney sonucunu kaydet** ölçümü bu tarayıcıda tutar. Tekrar ölçümleri için ayrı numune kodu girin. Kriterler aynıysa ölçümler birlikte sayılır. Bileşim, proses, hedef veya kütle değişince seri ayrılır.

Yalnız yerel pilot, model fikrinden açılan yerel pilot ve OpenAI reçetesi ayrı değerlendirilir. Bu sayılar fabrika başarısı veya model doğruluğu yüzdesi vermez. Verileri şifreli tesis yedeğiyle koruyun. Ekran örneği sentetiktir.

## Ölçümden renk denemesine

**Renk eşitle** aracını **Hesap ve denetim** bölümünde açın. Bir reçeteyle çalışıyorsanız **Teknik ayrıntılar → Seç ve renk tonu ayarla** yolunu izleyin.

**1. Referans ve numune** için tek bir sistem seçin. CIELAB ve Hunter Lab okumalarını karıştırmayın. L, a, b değerlerini girin. Cihaz, yöntem ve hazırlama aynıysa onaylayın.

**2. Pigment gramını ölçümlerden hesapla** bölümünde uygun bir reçeteden tartımları yükleyin veya başlangıç gramlarını yazın. A, B ve C için aynı bazdan ayrı numuneler hazırlayın. Her birinde tek girdiyi değiştirin. Azaltmayı eksi işaretiyle yazın. Aynı kütleyi baz ile tamamlayın.

**3. Referansa en yakın gramı hesapla** ile kontrol tartımını bulun. Kontrolü ayrıca hazırlayın. Hata sınırını ölçümden önce belirleyin. Kontrol değerlerini girip yeniden hesaplayın. Sınır aşılmışsa düzeltme yapmayın.

**4. Yeni pilotu ölçün.** Yandaki sentetik örnekte tahmini fark sıfır. Gerçek karışım farklı çıkabilir. Ayrı deneme ile karşılaştırın. Sonucu **Deneme föyünü indir** ile alın. Şifresiz dosyayı yalnız korumalı ortamda saklayın.

Hesap yalnız ölçülen bölge içinde doğrusallık varsayar. Tek kontrol tüm karışımları doğrulamaz. Terazi, ticari form, faz ve yasal kullanım sınırları ayrıca incelenir. Bu ekran reçeteyi değiştirmez. Yeni hesap açmadan önce föyü alın.

## Yarım kalan uzman incelemesi

**Yarım kalan raporu getir** düğmesiyle sunucudaki durumu sorun. Yalnız bu düğmeye basmak model kullanmaz. İş sürüyorsa bekleyin. Bildirilen kaynak, uzman notu ve ön aday sayıları teknik onay anlamına gelmez.

**Geçici hata** sonrasında sunucuda güvenilir ara kayıt varsa bir devam kartı açılır. Hedefleri ve son aşamayı kontrol edin. Yan taraftaki sentetik örnekte iki panel yanıtı kaydedilmiş. Kalan iki panel ve bir sentez için en fazla üç yeni çağrı gerekir. Araştırma tekrarlanmaz.

**Eksik aşamadan devam et** seçeneği yeni API kullanımı gerektirebilir. Önce kapsamı inceleyin. Son çağrının ücreti bilinmeyebilir. Onay vermezseniz model çağrılmaz. Her çalışma için bu hak bir kez kullanılabilir. Takip süresi uzamaz.

**Devam iznini kaldır** sunucudaki izni iptal eder. **Takibi bırak** yalnız bu cihazdaki takip kaydını kaldırır. İkisi de başlamış işlemlerin ücretini geri almaz.

**Kota veya erişim sorunu** varsa eksik aşamayı yeniden başlatma seçeneği verilmez. **Ara notlarla yerel pilota geç** yolunu kullanabilirsiniz. Erişim ve arşiv anahtarlarını sohbete yazmayın.

Sunucu yeniden başlarsa kalıcı kayıt dizini olmayan kurulumlarda yalnız cihazdaki şifreli notlar kalabilir. Baslat.cmd çevrimdışıdır. OpenAI.cmd oturumu kapandıktan sonra sunucu görevi geri gelmez.

## Excel arşivinden pilota

1. **Hesap ve denetim → Excel arşivi aç** yolunu kullanın. Klasörü veya .xlsx dosyalarını seçin. Aşağıdaki örnekte üç dosyadan biri tekrar, biri okunamıyor. İki tablo belleğe alınabilir.
2. Önizlemede ayrılan sayfaları inceleyin. Eksik toplamı asıl kitabın bir kopyasında denetleyin. Formül girdilerini doğrulamadan sabit sayıya çevirmeyin. **Vazgeç** açık arşivi korur.
3. **Bellekte aç** ile yalnız adları ve oranları yükleyin. **Arşivle stüdyoya dön** ile pilot oluşturun. **Teknik ayrıntılar → Cihaz arşivi** altında en çok dört benzer tabloyu karşılaştırın. Aynı adlarda pilot eksi arşiv farkı yüzde puandır. Benzer formlarda dozu aktarmayın.
4. **Şifreli cihaz kasası** içinde en az 12 karakterli ayrı bir parola ile kaydedin. Parolayı yeniden girip **Şifreli yedeği indir** ile kayıtlı kasayı alın. Orijinal kitaplar dosyaya dahil edilmez.
5. Başka profilde parolayı girin ve **Yedekten aç** ile .clav dosyasını seçin. Önce bellekte denetleyin. Kalıcı kayıt ayrıca onay ister. Paylaşılan bilgisayarda işiniz bitince arşivi kapatın.

## Sapmadan yeni deneye

1. **Deney hafızası** tüm yerel projelerdeki sapmaları gösterir. Numune veya proje koduyla arayın. İlk ölçüm aralığı tamamen hedef dışında kalmışsa aynı koşullardaki aday bekler. Uygun başka bir aday varsa öncelik ona geçebilir.
2. **Yeni numuneyle tekrar ölç** seçeneğinde kontrol ettiğiniz etkeni ve neyi değiştirdiğinizi belirtin. Ayrı bir numune kodu girin. Reçete, proses, yöntem, sınırlar veya kütle değiştiyse yeni deney serisi gerekir.
3. **Tekrarı karşılaştır → Tekrarı kaydet** ile ilk sonuç korunur. Örnekte pH 3,8 ± 0,05 hedef dışında. Tekrar 3,42 ± 0,05, hedef 3,3–3,5 içinde. Ölçüm belirsizliği eksikse veya aralık sınırı kesiyorsa sapma açık kalır.
4. Sonucu inceleyin. Rumuz ve gerekçeyle **İncelemeyi kaydet** seçeneğini onaylayın. Yalnız ilgili sapma kapanır. **İncelenenler → Sapmayı yeniden aç** yeni ölçüm gerektirir. Bu işlem üretim izni vermez.
5. **İlk ölçümlerde hedefe uyum** kesin sınıflanan ilk ölçümleri sayar. Tekrarlar ayrı görünür. Yöntem ve lot koşullarını doğrulayın. Tüm kayıtları şifreli tesis yedeğiyle koruyun.

## Üretimde kalan süre

Reçete kartında **Proses eğrisini izle** seçin. İşlemi, parti kodunu, başlangıç zamanını, hattı, giriş kütlesini, proses sürümünü, yöntem kodunu, birimi ve hedefi kontrol edin.

- Her numunede **Dakika** ve izlediğiniz özelliği girin. Diğer ölçümler bilinmiyorsa boş bırakın. **Ölçüm ekle** ile grafiği güncelleyin. CSV kullanıyorsanız önizlemeyi kontrol edin.
- **Partiyi sakla** ile ara ölçümleri koruyun. Aynı reçetede **Partiyi aç** ile sürdürün. Kapatılan partiye satır eklenmez. Tesis yedeği alın.
- **Grafikte göster** ile pH, sıcaklık, Brix, renk gücü veya nemi inceleyin. **Partiler ve tahmin hataları** altında geçmiş karşılaştırmasını açın.

Görseldeki sentetik örnekte 0, 5 ve 10. dakikada 10, 12 ve 14 CU ölçüldü. 16 CU için doğrusal tahmin 15. dakika. Önceki parti hedefi 16. dakikada gördü. Tek örnek güvenilir hata payı sağlamaz.

Yalnız kesikli proseslerde kullanın. Tahmin son numune anına aittir. İşlemi durdurma kararı için ölçümü ve tesis prosedürünü doğrulayın.

### Ölçüm dosyası ve doğrulama

CSV sırası `dakika;renk;brix;sicaklik;ph;nem`. Başlık isteğe bağlıdır. Dakikalar artmalı, ondalık nokta veya virgül olabilir. Sıcaklık °C, nem yaş bazda yüzde olarak girilir. Yöntem kodunda cihaz, seyreltme, numune hazırlığı ve varsa ikincil renk ölçümünün birimini ayırın. Brix ölçümünü gerçek kuru madde yüzdesi kabul etmeyin. Hat ve kütle ilk açılışta tesis formundan gelir. Her yeni partide kontrol edin.

Sentetik örnek

```csv
dakika;renk;brix;sicaklik;ph;nem
0;10;32;22;6;
5;12;33;25;5,5;
10;14;34;28;5;
```

100 KB dosya ve parti başına 500 satır sınırı vardır. İlk kayıttan önce son satırı çıkarabilirsiniz. Kayıtlı satırlar korunur. **Ölçümleri indir** yalnız sayısal sütunları şifresiz CSV olarak indirir. Dosyayı güvenli yerde tutun. Bu dosya parti ayarlarını ve yöntem bilgisini taşımaz. Tam defter için şifreli tesis yedeği kullanın. Aynı profilde 1000 parti üst sınırı vardır. Tarayıcı kotası daha erken dolabilir. Bu durumda yedeğinizi kontrol edin. Saklama başarılı olmadan sayfayı kapatmayın.

Karamel için artan renk gücü, konsantrasyon için artan Brix, kesikli kurutma için azalan nem izlenir. Diğer kesikli işlemlerde izlenen özelliği seçin. Hedef ile son değer arasındaki fark ortalama değişim hızına bölünür. Sabit veya ters yöndeki hareket, üçten az ölçüm ya da gözlem süresini aşan ufuk süre tahminini durdurur. Uç nokta doğrusal varsayımı kinetik model değildir.

Geçmişte önce tamamlanmış, aynı teknik seri ve aynı dakikada numunesi olan partiler değerlendirilir. Gerçek geçişin iki ölçüm arasında kaldığı durumlarda aralık ile doğrusal ara değer birlikte gösterilir. En az üç hata varsa ortanca hatanın çıkarıldığı aday da sınanır. Tüm ortak sınamalarda ve ayrıca son üç ortak sınamada ortalama mutlak hatası daha düşükse, değerler geçmiş aralığında kalıyorsa ve ufuk uygunsa ana tahminde kullanılır. Bu seçim eşiği uygulama tercihidir. Aynı veriden seçilen yöntemin yeni bir tesiste de iyi çalışacağını kanıtlamaz. Ölçüm sıklığındaki farklılıklar ve hedefe ulaşmayan partiler sonuçları etkileyebilir. Saha doğrulamasında yeni bağımsız partiler ayırın.

## Parti düzeltme ve paçal

Reçete kartında **Parti düzeltme** seçin. Kapalı bir renk gücü veya Brix partisini **Düzeltmeye aktar** ile açabilirsiniz. Son ölçüm alınır. Kalan ürünü ayrıca tartın.

- Güvenlik, mevzuat veya bulaşma şüphesinde partiyi ayırın. Yalnız analitik sapma için yazılı kalite değerlendirmesini kontrol edin.
- Yöntemi, net kütleyi, pilot numunesini, ölçüm paylarını ve hedef aralığını girin. Renk gücü için en fazla dört uygun stok ekleyin.
- **Denemeyi hesapla** ile hesap dayanaklarını ve tartımları karşılaştırın. **Deneme taslağını sakla** ile yerel deftere ekleyin.
- **Kayıtlı incelemeler** altında **Yeniden denetle ve ölç** ile bağımsız numune sonucunu kaydedin.

Sentetik örnekte 15 CU gücündeki 100 g numuneye 25 g uygun renksiz baz eklenirse doğrusal varsayımla 12 CU beklenir. Ölçümle doğrulayın. Bu sonuç üretim, stok tüketimi veya kalite onayı vermez.

### Hangi yolu seçmeliyim?

- **Renk gücü ve paçal** için aynı analiz yönteminde homojen ve doğrusal yanıt veren, kullanımına izin verilmiş stoklar gerekir. Hedef faz ve bileşenler uyumlu olmalıdır. Stokların kullanılabilir miktarını ve varsa birim fiyatını girin. Sıfır ölçüm payını yalnız doğrulanmış sıfır katkısı olan bir stok için kullanın. Bilinmeyen belirsizliği sıfır yazmayın.
- **Renk gücü + Brix** yalnız iki yanıt için de kütleyle doğrusal karışım davranışını bu matriste ayrıca doğruladıysanız uygundur. Güç ile °Bx aynı anda hedeflenir. Kullanılan ölçüm yöntemi kodu cihazı, hazırlığı, seyreltmeyi, sıcaklığı, birimleri ve bazları ayırt etmelidir.
- **Brix ve su dengesi** aynı sıcaklık referansında sabit sakkaroz eşdeğeri varsayar. Sulu ekstraktta elde edilen yaklaşık değer gerçek kuru madde değildir. Su ilavesi varsa onaylı su lotunu da girin. Uzaklaştırma hesabı ekipman ayarı veya ısıl proses talimatı sağlamaz.
- **pH ve titrasyon** için yalnız güvenlik açısından kritik olmayan ürün özelliğini inceleyin. Aynı stok ve aynı numunedeki kümülatif gram ve pH çiftlerini noktalı virgülle ayırın. İlk satır sıfır ilavedeki pH olmalı. En az üç nokta girin. Ölçülen aralığın dışına çıkılmaz. Sonuç yalnız başlangıç numunesi için geçerlidir.
- **Ton karşılaştırması** aynı koşullarda ölçülen iki CIELAB üçlüsünden ΔE00 ve referans eksi numune farklarını verir. Renk danışmanı ile karşılaştırmalı pilot çalışması hazırlayıp yeni sonucu ölçün. CIELAB bileşenlerinden doğrusal paçal oranı çıkarılmaz. ΔE00 için yalnız üst kabul sınırı kullanılır.
- **Stabilite veya faz sorunu** miktar önerisini durdurur. Sorun çöz bölümünde belirtiyi girin. Örneğin faz ayrışmasında aynı yöntem ve bekleme süresinde referansla tabaka ölçümlerini karşılaştırın. Etkilenen üründe yeniden işleme kararı kalite sorumlusuna aittir.

### Hesabı ve kayıtları okuma

Kaynak ve stokların nominal değerleri kütlece ağırlıklandırılır. Her hedef için alt ve üst ölçüm payları da birlikte sınanır. Başlangıç kütlesi sabittir. Her stok için verilen miktar ve toplam ekipman kapasitesi aşılmaz. Uygun köşe çözümleri arasından en az ilave, fiyatlar tam ise en düşük ek girdi bedeli, en az stok çeşidi ve sınıra göre en yüksek oransal pay karşılaştırılır. Aynı çözüm bir kez gösterilir. Tüm olası sürekli karışımlar taranmış sayılmaz. Bedel yalnız eklenecek girdiler içindir.

Pilot terazisinin gram adımını verdiğinizde paçal tartımları yuvarlanır. Başlangıç numunesi ve pozitif ilaveler için yarım adımlık sapmalar ile ölçüm payları birlikte sınanır. Hedef aralığı aşılıyorsa ilgili aday gösterilmez. Pilot tartımının yuvarlanması kuramsal parti hesabını değiştirmez. Gram adımı cihazın kalibrasyon belirsizliğini karşılamaz. Terazi adımı, kimyasal etkileşimler ve kayıplar için saha denetimi gerekir.

Yalnız **bu profilde** bulunan projelerin lotları ve bağlı girdileri taranır. Aynı rumuz iki ayrı projede kullanılmışsa korumacı biçimde birlikte incelenir. Bağlantı bulunmaması uygunluk anlamına gelmez. Eksik kayıtları tesisin izlenebilirlik sistemiyle kontrol edin. Açık uygunsuzluk, sonuçlanmamış COA veya bağlı kontrol sapmaları giderilmeden miktar gösterilmez. İlgili kalite sürümü değiştiyse yeni inceleme hazırlayın.

Parti incelemeleri, stok rumuzları, fiyatlar, kalite referansları ve tekrarlar yerel tesis defterindedir. Tesis yedeğini .clpf olarak alın. Kalite projelerinizi ayrıca yedekleyin. Yerel defter ve açık JSON dosyaları şifresizdir. Kişisel profiller kullanın. Taslak saklamak reçeteyi, projeyi veya fiili stok miktarlarını değiştirmez. Bir denemenin aralık içinde ölçülmesi serbest bırakma kararı oluşturmaz.

## Uzmanların karşı incelemesi

**Fikir geliştir** veya **Ürün tasarla** ile başlayın. OpenAI kapsamını ve azami çağrı sayısını inceleyin. API açık ve yetkiliyse onayınızdan sonra uzman panelleri çalışır.

**Karşı inceleme** içinde bir başlık açın. İlk bulguya, denetçinin itirazına ve koordinatörün yanıtına bakın. Aynı model farklı çağrılarda çalışır. Denetçi başka bir laboratuvar veya ikinci bir model değildir.

Önceki sürümden sentetik örnekte **6/6 eşleşme** var. Güncel kapsam tüm teknik rollerin ilk bulgusudur. Kaynak numarası varsa bulguya verilen desteği yayının yönteminden kontrol edin.

**Duruş** kararında pilot hazırlanmaz. Karşı inceleme eksikse yeni tasarım çağrıları durur. Açık kontrolleri gözden geçirin. Bir öneriyi ölçüm olarak kaydetmeyin.

**Deney sonucu ve performans** içinde gerçek bir numunede ölçtüğünüz değeri girin. Yöntemi ve belirsizliği ekleyip önce aralıkları kontrol edin. Baslat.cmd model çağrısı yapmaz.

## OpenAI duruşunu inceleme

**OpenAI bağlantısı ve kullanım durumu** bölümünü açın. **Model erişimini kontrol et** katalog durumunu gösterir. Katalogda görünen modelin yanıt üretebildiği ayrıca doğrulanmalıdır.

Hız sınırında gösterilen zamanı bekleyin. Harcama sınırında ilgili anahtarı, projeyi veya kuruluşu yetkili kişi kontrol etmelidir. Görseldeki uyarı sentetiktir.

**Tek yanıtı doğrula** yalnız API harcama yetkiniz varsa ve sorun giderilmişse kullanılmalıdır. Bir gerçek istek ücret doğurabilir. İptal ederseniz istek gönderilmez.

Örnek sabittir. 10 kg kuru madde ve %5 hedef nem için kuramsal kütle yaklaşık 10,526 kg olmalıdır. Bu işlem özel reçetenizi kullanmaz. Doğru yanıt bütün uzmanların çalışacağını garanti etmez.

Başarılı kontrolden sonra önceki çalışma otomatik açılmaz. Talebi yeniden inceleyin. Yerel hesaplar ve arşiv açık kalır. Baslat.cmd bu denetimi sunmaz.

## Renk ve verim için deney tasarımı

Uygun reçete kartında **Deney tasarla** seçin. Cihazı, lotu ve renk standardını tanımlayan yöntem kodunu girin. Karıştırma hızı ve süresinin yalnızca önceden incelenmiş pilot aralıklarını kullanın. Kritik güvenlik işlemlerini bu araçla tasarlamayın.

**Deney sırasını oluştur** ile başlayın. Merkezde üç ayrı hazırlama gerekir. Her numune için ΔE00, net verim ve iki ölçümün belirsizliklerini kaydedin. Hatalı kayıt varsa yeni seri açın. Mevcut ölçümler saklanır.

11 ölçümden sonra bir hücre seçerek hız, süre ve iki tahmini inceleyin. Soru işareti sınırla örtüşmeyi, yıldız yeni deneme adayını gösterir. Model zayıfsa veya ölçülmüş sonuçlar daha iyiyse yeni nokta önerilmeyebilir.

Öneriyi ayrı bir hazırlamayla kontrol edin. Sonuç ilk 11 ölçümü veya reçeteyi değiştirmez. Cihaz değiştirirken tesis defterinden şifreli yedek alın.

## Hammadde işlevlerini inceleme

**Excel arşivi aç** üzerinden dengeli tabloları belleğe alın. **Hammadde işlevlerini incele** bölümünde otomatik profilleri ve inceleme sonrası kapsamı karşılaştırın. Birden çok sayfa aynı reçeteyi içerebilir.

İşlevi belirsiz bir hammadde seçin. İlgili sayfaları ayrı ayrı işaretleyin. Her ticari form için belgeyi ve üründeki işlevi kontrol edin. Belge kodu ile sürümünü girin. Aynı ad her üründe aynı işlevi taşımayabilir.

**Farkları gör** ile etkiyi inceleyin. Onay yalnız seçili satırları günceller. Pilot karşılaştırmasında yerel kararlar ayrıca gösterilir. Geri almak için aynı satırı seçip **Seçili kararları geri al** ile onaylayın.

**Şifreli cihaz kasası** bölümünden kaydedin ve .clav yedeğini alın. Çalışma kapanınca kaydedilmemiş kararlar silinir. Yeni Excel taramasına kararlar kendiliğinden taşınmaz.

## Uzman çalışma sırası

Bağlı sürümde **Ürün tasarla** veya **Fikir geliştir** seçin. OpenAI yetkisi gerekir. Varsayılan sırada ilk iki panel art arda çalışır. **Uzman çalışma sırası** bölümündeki kutu yalnız sıradaki talep içindir.

**Tasarım ve prosesi birlikte başlat** seçilirse iki bağımsız çağrı aynı anda başlayabilir. İkisi de ücret yaratabilir. Bir panelde hata olursa diğerinin maliyeti geri alınamaz. Önizlemede kapsamı ve üst sınırı okuyun. Model kullanımına onay vermeden işlem başlamaz.

Panel durumlarını ayrı izleyin. “Yanıt alındı” teknik doğrulama anlamına gelmez. Denetçi iki sonucu inceler. Koordinatör bu incelemeyi de görür. Görseldeki örnek sentetiktir.

Bir panel yarıda kalırsa korunmuş sonuç ve eksik adım gösterilebilir. Devam yalnız uygun kesintilerde ayrıca onaylanır. Kota, yetki reddi ve iptal otomatik tekrar oluşturmaz. Baslat.cmd bu seçeneği sunmaz.

## Tahmin ile ölçümü karşılaştırma

**Reçete → Deney sonucu ve performans** altında özelliği, yöntemi, lotu, numuneyi, rumuzunuzu ve hedef aralığını girin. Ölçüm alanlarını boş bırakın.

**Ölçüm öncesi tahmin** içinde beklenen değeri ve aynı birimdeki hata payını girin. **Tahmini sabitle** ile onaylayın. Reçetenin kaynağı OpenAI olsa bile bu tahmin size aittir. Kayıt cihaz saatini kullanır.

**Deney hafızası → Tahmin ve ölçüm** içinde numuneyi arayın. **Bekleyen tahmine ölçüm gir** ile ilk sonucu ve varsa belgeli belirsizliği kaydedin. Sonuç, reçete ve deney sürümüne bağlanır.

Örnekte pH 3,4 beklenirken 3,8 ölçüldü. Fark +0,4. Hem tahmin payı hem hedef aralığı aşıldı. Hedef dışı sonuç için açık sapmayı inceleyin.

Ortalama mutlak hata farkın büyüklüğünü, ortalama fark yönünü gösterir. Önceki ölçümle karşılaştırma yalnız aynı koşulda eşleşen çiftlere dayanır. Tekrarlar ilk sonucu değiştirmez.

Şifreli **.clpf** tesis yedeği alın. Farklı tarayıcı profilleri kendiliğinden birleşmez.

## Yeni lotu eski ölçümlerle karşılaştırma

**Reçete → Deney sonucu ve performans** bölümünde aynı proje, sürüm, reçete, proses, miktar, yöntem, hedef ve lot için en az iki ayrı ilk numune kaydedin. İkisinin de belgeli belirsizlik aralığı hedef içinde olmalı.

**Lot referansları → Seriyi incele** ile kaynak belge ve sürüm rumuzunu, gerekçeyi ve inceleyeni yazın. **Karşılaştırmaya aç** seçimi üretim onayı vermez. Belgenin geçerliliği ve numunelerin bağımsızlığı sizin kontrolünüzdedir.

Aynı teknik koşullarda yeni pilot açın. **Yeni lotu karşılaştır** ile farklı lot ve numuneyi girin. Yöntemi ve cihazı kontrol edin. **Farkı hesapla** ile inceleyin. Ölçüm onayınızla kaydedilir.

Örnekte yeni lot hedef içinde, önceki aralığın üstünde. Aralıkların örtüşmesi iki lotun eşdeğerliğini kanıtlamaz.

**Deney hafızası → Lot referansları** bölümünden kararınızı geri çekebilirsiniz. Yeni kaynak ölçümü veya açık sapma kullanımı durdurur. Geçmişi korumak için şifreli tesis yedeği alın.

## Windows ile OpenAI kullanımı

**Baslat.cmd** çevrimdışı çalışır. Model gerekirse mevcut konsolu kapatın. Ücretli API yetkiniz varsa **desktop/OpenAI.cmd** dosyasını açın. ChatGPT aboneliği bu oturuma taşınmaz.

Windows penceresinde model kimliğini, izin verdiğiniz çağrı sayısını ve kendi API anahtarınızı girin. Ücretli kullanım kutusunu yalnızca yetkiniz varsa işaretleyin. Anahtarı tarayıcıya, sohbete veya dosyaya yazmayın.

Önizlemeyi kontrol edin. Model isteği onaydan sonra gönderilir. Kalan sayı işin üst sınırından azsa işlem başlamaz. Sayı TL sınırı sağlamaz. Örnekteki model ve çağrı sayıları sentetiktir.

Fikir veya ürün incelemesinden sonra tüketimi kontrol edin. Konsolda **Ctrl+C** ile kapatın. Yeniden açarken anahtar tekrar gerekir. Açılmış istek ücret doğurabilir.

## Önerinin kaynağını inceleme

**Fikir geliştir** bölümüne ürünü ve bilinen koşulları girin. Özel reçete, tedarikçi, fiyat ve lot adlarını paylaşmayın. Yetkili OpenAI oturumunda önizlemeyi kontrol edip incelemeyi başlatın.

**Kayıt veya özet · L1:2** satırını açın. L1 bu çalışmanın birinci literatür kaydıdır. İkinci sayı modele sunulan etiketli parçayı gösterir. Metni ve yılını kontrol edin. Bağlantıdan yayına gidin.

**Uzman bulguları** içinde ilk bulguyu, sınırı ve önerilen deneyi karşılaştırın. Sayı, metin seçimi olan uzmanların tamamlanan uzmanlara oranını gösterir. Aynı çağrıda birden çok uzman rolü çalışabilir.

**Fikri yerel pilota aktar** ile gerekçe, deney ve seçilen metin aynı pilotta açılır. Yerel reçetenin gramajları bu yayından alınmış sayılmaz.

**Ürün tasarla** yolunda kaynak notlarını araştırma özetinden açın. Yapay zekâ yorumunu ve alınan metni ayrı okuyun. Eksik veya değişen kaynağı karar dayanağı yapmayın. Yöntem, pH, ısı, matris, doz ve ölçüm belirsizliğini kontrol edin.

Ekrandaki kaynak sentetiktir. Bir metin eşleşmesi teknik iddiayı doğrulamaz.

## Bağlantı kesilince uzman notları

**Bu cihazdaki ara sonuçları aç** ile korunan aşamayı inceleyin. Sağlayıcı anahtarı, harcama sınırı ve iletişim hataları ayrı gösterilir. Notların görünmesi modelin hâlâ çalıştığını göstermez.

**Korunan uzman notları** içinde “bilimsel kanıt” arayın. Arama bu cihazda yapılır. Bir teknik duruş varsa arama dışına düşse bile görünür ve ara notlardan pilot açılmaz.

Metin bağlantısı varsa açın. İlk bulgu, deney ve sınırlamayı karşılaştırın. Notlar kısaltılmış olabilir. İlk yirmi uygun kaynak arasında bağlantılı kayıtlara öncelik verilir.

**Windows API** oturumunda devam için gereken üst sınır kalan haktan büyükse düğme kapalıdır. Sunucu da isteği reddeder. Yetki veya kota engelinde otomatik tekrar yapılmaz.

**Ara notlarla yerel pilota geç** aynı hedefleri yeni taslağa taşır. Onay verdiğinizde notlar tarayıcıda şifresiz saklanabilir. **Takibi bırak** yalnızca cihazdaki takip kaydını kaldırır.

Aynı Windows oturumunda sekmeyi yenileyin. Yeni sekmede, yeni konsol oturumunda veya başka cihazda bu kaydı açabileceğinizi varsaymayın. Takip süresi sınırlıdır. Örnekte gerçek model kullanılmadı.

## Proses hedeflerini kontrol edin

**Ürün tasarla** veya **Fikir geliştir** içinde talebinizi yazın. Alanın altındaki sayılar talebinizden okunur. Henüz ölçüm yapılmadı. Bu aşama model çağırmaz.

Örnekte pH 3,4 ve 85 °C korunur. 2 dk 30 sn toplam 150 sn, parti 0,25 ton ise 250 kg olur. Reçetenin 100 kg referansını ve üretim miktarını ayrı kontrol edin. Ticari form yoksa kesin doz kullanmayın.

**Dondurma −18 °C** örneğinde eksi işaretini kontrol edin. Soğuk işlem hedefi ısıl güvenlik doğrulaması sağlamaz.

**80–85 °C** veya iki farklı pH görürseniz yazılım tek değer seçmez. Her proses aşamasını kendi hedefiyle ayrı inceleyin. Hedefi bilmiyorsanız kesin değer yazmayın. Tartım için “parti 250 kg” biçimini tercih edin.

**OpenAI ile fikir geliştir** seçeneğinde önizlemedeki birimleri ve çağrı sayısını denetleyin. Yeni bir süre belirtilirse eski süre taslakta değiştirilir. Kaydedilmiş ölçümler korunur. Görseldeki API oturumu sentetiktir.

## Uzmanların inceleme durumunu okuyun

**Rol yanıtı** seçilen rollerden kaçının bulgu, sınır ve deney sunduğunu gösterir. Bir panelde birden fazla rol çalışır. Aynı sağlayıcıdan ayrı yanıtlar alınması bağımsız laboratuvar doğrulaması sağlamaz.

**Panel ve rol dökümü** ile tasarım, proses, bağımsız denetim ve koordinasyonu açın. Yanıtı eksik veya ek inceleme isteyen roller açık kontrolde görünür. Bekleyen rolün kayıtlı yanıtı henüz yoktur.

**Teknik duruş** varsa pilot aktarılmaz. Örnekte iki önerinin pH sınırları kesişmiyor. Matris, ölçüm yöntemi ve ilgili uzmanların doğrulama deneyini inceleyin. Çelişen sınırları ortalamayın.

**Kesinti sonrası** aynı oturumda korunan durumu açın. Bir rolün bulgusu kaydedilememiş olsa bile duruş geçerlidir. İzinli devam yeni API tüketimine yol açabilir. Notları incelemek ek çağrı başlatmaz.

**Önceki çalışmaya dön** açık incelemeden son kayıtlı pilota döner. Bu seçenek tamamlanmamış tasarımı onaylamaz. Görselde sentetik yanıtlar kullanıldı.

## Arşivde hangi sayfalar eşleşti?

**Arşivi denetle** ekranında karşılaştırma özetini açın. Aynı anda bir tarama özeti de seçebilirsiniz. İki raporu birlikte okuyacaksanız önce klasörü ve denetim tarihini kontrol edin.

**Windows** paketinde Arsiv-Denetle.cmd dosyasını çalıştırın. Yerel taramada Hayır, yetkili envanterle karşılaştırmada Evet seçin. Özel envanteri tarayıcıya vermeyin. Yalnızca aracın ürettiği sayım özetini seçin.

**Örnekte** yedi kitap içe aktarılmış. Dördünde tüm sayfalar görünür, karşılaştırma kapsamı içinde ve değerler aynı. Yalnız sayılar farklı başlığı, kontrol edilecek birimleri ve formül sonuçlarını gösteriyor.

**İnceleme sırası** altındaki nedenler örtüşebilir. Taşınma olasılığı bulunan dosyalar ayrı tutulur. Karşılaştırma hiçbir reçeteyi değiştirmez. Özeti kapat düğmesi ekrandaki sonuçları temizler. Görseldeki sayılar sentetiktir.

## Hangi pilotu deneyebiliriz?

**Fikir geliştir** ekranında önerileri alın veya **Ürün tasarla** ile pilotları açın. **Stok, cihaz ve maliyeti karşılaştır** bölümünü seçin. Ek model çağrısı yapılmaz.

**Giriş kütlesi** talepteki partiden gelir. Stokları kg ve fiyatı TL/kg olarak girin. Her pilot aynı stokla ayrı ayrı değerlendirilir. En önce tükenecek hammaddeyi **Önce neyi doğrulamalıyım?** bölümünde görebilirsiniz.

**Ticari senaryolar** içinde adayı açın. Örnekte 250 kg giriş için malzeme 400 TL, diğer gider 100 TL ve öngörülen çıkış 200 kg. Birim maliyet 2,50 TL/kg olur. 4 TL/kg satış ve 500 kg aylık taleple 750 TL aylık katkı hesaplanır. Tek seferlik 2.250 TL yatırım için basit geri dönüş üç aydır.

**Sınırlar** açık stok, cihaz veya mevzuat engelinde ticari katkı gösterilmez. Tahminleri ölçüm olarak kullanmayın. Görsel sentetiktir. Bölümü kapatınca özel senaryolar silinir. Pilotun teknik kaydında yer almaz.

## Windows’ta kişisel planla çalışın

**desktop/ChatGPT.cmd** dosyasını açın. Önce hesap uygunluğunu ve ek kredi kullanımının kapalı olduğunu doğrulayın. Resmî tarayıcı girişinden sonra plan izni verin. Windows’ta listelenen modeli seçip çağrı sınırını yazın.

**Fikir geliştir** içinde teknik özeti okuyun. Uzman incelemesini onaylayın. Bir fikri pilota aktarın. Üretim için kalan çağrıları ve riskleri inceleyin. Önerileri ölçümle doğrulayın.

Şifreli yedeğinizi alın. **Plan bağlantısını kes** ile oturumu kapatın. İptal doğrulanamazsa hesap izinlerini de kontrol edin. Paylaşılan sitede kişisel plan açılamaz.

## Uzman önerisini ölçüme bağlayın

**Deney sonucu ve performans → Uzmanların deney önerileri** bölümünde bir rol seçin. İlk bulguyu ve ölçüm gerekçesini okuyun. **Deney planına aktar** ile seçimi forma taşıyın. Yöntemi, numuneyi, sınırları ve ölçümü girin. **Aralıkları karşılaştır** ile sonucu inceleyip kaydedin.

Örnekte 22 teknik rol için 44 ayrı öneri var. Sayaç aynı pilot ve sürümde ölçümle eşleşen önerileri gösterir. Bir kaydın bulunması uygunluk kararı vermez. Ekran sentetiktir.

## Kurutma dengesi ve ölçüm

**Spirulina sprey kurutma 250 kg** yazın. **Çevrimdışı pilot oluştur** ile ilk reçetenin **Kurutma dengesi** bölümünü açın. Yaş besleme 250 kg ve hedef nem %4 iken bu örnekte teorik toz yaklaşık 39,06 kg.

Deneme için sırayla 250, 15, 30, 5, 10 ve 60 girin. Son iki değer aynı yöntemle ölçülen E1% çiftidir. Sentetik örnekte kuru madde geri kazanımı %76, kuru bazda renk retansiyonu %94,74 ve toplam renk geri kazanımı %72. Ölçülen nem hedefi aşıyor.

**Plan ve ölçümleri indir** ile karşılaştırmayı saklayın. Kaydedilmeyen değerler yenileme ve ölçek değişikliğinde kaybolabilir. Bu kayıt üretim izni vermez.

## Numuneye kayıt ve tekrar denemesi

**Kurutma dengesi → Numuneye kaydet ve geçmişi aç** yolunu izleyin. İlk denemede numune kodu, parti, kabul ölçütü ve izlenebilirlik alanlarını doldurun. İsterseniz hava sıcaklıklarını, besleme hızı ile süreyi veya su aktivitesi ile ölçüm sıcaklığını çiftler halinde girin.

Bilgileri doğrulayıp **Ölçümü numuneye kaydet** seçin. İlk kayıtta takip projesi de oluşturulur. Tekrar için aynı numuneyi seçin ve yeni deneme kodu kullanın. Farklı lot için yeni numune açın. Geçmiş ölçümler yeni forma kopyalanmaz.

**Projede aç ve yedekle** ile en az 12 karakterlik bir parola girin ve **Şifreli geçmişi indir** seçin. Geri yüklemek için **Projeler → Parolalı yedek ve geri yükleme → Yedekten aç** yolunu kullanın. CLP dosyası tartım satırlarını içerir. Tarayıcı profilini başkalarıyla paylaşmayın.

## Ölçümden karşı deneye

**Deney sonucu ve performans** bölümünde hedef dışındaki veya henüz karar verilemeyen ölçümü seçin. Kurutma için kaydettiğiniz denemeyi açın. Önce yerel kontrol önerisini okuyun.

**OpenAI incelemesini önizle** ile paylaşılacak genel başlıkları ve azami çağrı sayısını kontrol edin. Yalnız yetkili oturumda, kota ve maliyet koşulları uygunsa onaylayın. Ölçüm değerleri, müşteri bilgileri, lot, reçete ve işlem notları bu incelemeye eklenmez.

Olası neden ile karşı hipotezi kıyaslayın. Varsa kaynak metnini inceleyin. **Deneyi pilot planına aktar** ile deneyi ilgili reçetenin formuna taşıyın. Yeni numuneyi, ölçüm yöntemini, sınırları ve sonucu kendiniz girin. Önceki açık sapma otomatik kapanmaz.

Görsel sentetik bir testtir. Gerçek hesap bağlantısı veya ürün kabulü göstermez.

## Karşı deney sonuçlarını izleme

**Deneyi pilot planına aktar** seçeneği iki hipotezi ve durdurma koşulunu aynı pilota getirir. Yeni bir numune kullanın. Kendi ölçümünüzü, lotu, yöntemi ve sınırları girin. **Deneyin yorumu** alanında bulgunun hangi açıklamayı desteklediğini belirtin. Kanıt yetersizse **Ayırt edilemedi** seçeneğini kullanın. Gözleminizi yazın.

**Aralıkları karşılaştır** ile farkı kontrol edin. **Deney sonucunu kaydet** ile bu cihazda saklayın. Koşullar farklıysa veya belirsizlik eksikse sayısal fark gösterilmez. Kurutma kaydı ayrı proje geçmişindedir.

**Deney hafızası → Karşı deney sonuçları** bölümünde operatörün yorumunu inceleyin. İlk sapma kendiliğinden kapanmaz. Görsel ve veriler sentetiktir.

## Deneyleri projeleriyle yedekleme

**Deney hafızası → Deneyleri projeleriyle yedekle** bölümüne girin. En az 12 karakterlik bir parola belirleyin. **Bağlı yedeği indir** ile tesis defterinin tamamını ve karşı deneylere dayanak olan kurutma projelerini tek dosyada saklayın. Dosya fiyat ve lot kayıtları içerebilir. Parolanızı ayrı tutun.

Diğer cihazda parolayı girip **Yedeği incele** ile .clpb dosyasını seçin. Proje listesini ve kayıt sayılarını kontrol edin. **Vazgeç** hiçbir kayıt eklemez. **Onayla ve birleştir** uyumlu geçmişleri birleştirir. Önceden eklenen kayıtlar tekrarlanmaz.

**Karşı deney sonuçları → Kurutma kaydını aç** ile kaynağı inceleyin. Eski bağlantılarda ilk kayıt içeriği doğrulanamaz. Eşleşme bir kalite onayı sağlamaz.

## Aşama danışmanı

Yerel pilotu açın. Teknik ayrıntılar içinden Öneri, Reçete, Proses, Kontrol veya Sonuç seçin. Kontrol altında mevzuata, Sonuç altında araştırmaya geçebilirsiniz. Yerel kontrol, örneğin eksik ısıl profili gösterir. Bunun için model çağrısı yapılmaz.

Sonraki adım ve OpenAI incelemesi bölümünü açın. Uzman kapsamını önizle ile hedefleri, teknik rolleri ve çağrı tavanını gözden geçirin. Onay verirseniz panel incelemesi başlar. Kişisel plan veya API kotası kullanılabilir. Bu akışta adayın özel bileşimi ve ölçümler paylaşılmaz.

Kaynak bölümünü açıp yöntemi kontrol edin. Deney planına al ile öneriyi aynı adayın denemesine taşıyın. Ölçülen sonuç ve kabul sınırını kendiniz girin. Kaynak yoksa, mevzuat ekranındaysanız veya uzmanlar ilerlemeyi durdurduysa aktarım kapalıdır. Proje değişirse yeniden inceleyin. Açık alanları önce kaydedin. Deney planı üretim izni vermez.

## Uzman önerilerinin sonuçları

Deney hafızası içinde aşama seçin veya numuneyi arayın. Kaydı açtığınızda AI önerisi, gerekçesi, kaynak bölümü, gerçek ölçüm ve belirsizlik birlikte görünür. İlk sonuçlar ayrı sayılır. Tekrarlar ilgili sapmanın altındadır.

Pilot kartında aynı hedef ve ölçekteki uygun kaydı açın. Aynı planla yeni numune seçeneği ölçüm özelliğini ve öneriyi getirir. Numuneyi, sınırları, yöntemi ve ölçümü yeniden girin. Model çağrısı yapılmaz.

Parti miktarı belirsizse talepte “parti 250 kg” gibi açık bir hedef yazın. Örnekteki pH aralığı sentetiktir. Kendi spesifikasyonunuzu kullanın.

## OpenAI görev ve kullanım ekranı

Stüdyoda **OpenAI · Görev ve kullanım** satırını açın. İstek sayısı ve bildirilen token toplamı seçilen çalışma ortamına aittir. Sunucudaki sayılar ekibin ortak toplamıdır. Kısmi veri işaretlenir. Paneli açmak model çağırmaz.

Bu örnekte oturumda 12 çağrı kalmış. Yeni ürün 13 çağrı isteyebilir. Revizyonun üst sınırı 12. İşlemden önce güncel görev önizlemesini kontrol edin. Bu hesap sağlayıcı kotasını veya ücreti doğrulamaz.

**Plan modelini doğrula** yalnız kişisel Windows oturumunda seçili modeli katalogda arar. Model kaldırılırsa veya erişim durursa kayıtlarınızı yerel araçlarla inceleyin. Hesap izni ve ek kredi ayarlarını doğruladıktan sonra oturumu yeniden açın. Görseldeki veriler sentetiktir.

## Reçete sayımı ve oran karşılaştırması

Stüdyoda **Hesap ve denetim → Reçete sayımı** yolunu açın. Excel dosyalarını seçip dengeli tabloları belleğe alın veya şifreli kasanızı açın.

**Aynı bileşim** görünümünde satır sıralarını, **Aynı adlar, farklı oranlar** görünümünde yüzde puan farklarını kontrol edin. Seçili kayıtlar birleştirilmez. Aşamalı eklenen malzemeler için tekrarlı satırları inceleyin.

**İşlev profili eksik** bölümünde maddeyi seçin. Vurgulanan kaynağı, görevini ve belge sürümünü doğrulayın. İşlev kararı yalnız bu cihazda kalır. Kalıcı kayıt için kasaya kaydedin.

Aynı bileşim farklı ürün veya proseslere ait olabilir. Hedef sayı tek başına kayıt bütünlüğünü doğrulamaz. Görseldeki örnek sentetiktir.

## Uzman kapsamını doğrulayın

Bir pilot açın. Teknik ayrıntılarda Öneri veya Proses sekmesine geçin. **Sonraki adım ve OpenAI incelemesi** altında paylaşılacak proje bilgilerini okuyun. Örnekte Spirulina ve sprey kurutma var. Parti miktarı, reçete satırları ve ölçümler bu incelemeye gitmez.

Yanlış eşleşmede talebi düzeltip yeni pilot oluşturun. **Uzman kapsamını önizle** ile panel görevlerini, teknik terimleri ve çağrı sınırını görün. İptal ederseniz model çalışmaz. Bağlantı olmadan yerel kontrolü kullanabilirsiniz.

Bir renk hedefi, pigmentin ticari formunu belirlemez. Onaylanan inceleme bir deney önerisi üretir. Gerçek ölçümü ayrı kaydedin.

## Hariç tutulan bileşen ve işlemler

Talebi “Siyah havuç olmasın, Spirulina sprey kurutma” şeklinde yazın. **Hariç tutulanlar** satırını kontrol edin. Pilotun **Proses** bölümünde de aynı kısıt görünür. Yanlışsa talebi düzenleyin. Kısıtı kaldırmak için yeni çalışma açın.

“W/O değil O/W” ifadesinde yağ su içinde dağılır. “Maltodekstrin istemiyorum” ifadesinde bu taşıyıcıyı içeren besleme elenir. Uygun taslak bulunamazsa yeni bileşenin işlevini ve formunu belirtin.

Denetim belirli teknik adlar ve kalıplarla sınırlıdır. Ticari karışımın içeriğini, bulaşma riskini veya “şekersiz” beyanının uygunluğunu kanıtlamaz. Modelin açıklamasını ve ürün belgelerini ayrıca inceleyin.

## Kişisel plan hataları

Windows’ta yanıt yarım kalırsa **Görev ve kullanımı incele** seçeneğini açın. Oturumdaki istek sayısı, plan kotasını veya ücreti göstermez. Sınıra ulaştıysanız **ChatGPT kullanım ayarları** üzerinden hesabınızı kontrol edin. Ek kredilerin kapalı olduğunu doğrulamadan yeni oturum açmayın.

Geçici kesintiden sonra **Plan modelini doğrula** yalnız kataloğu sorgular. Önceki görevi tekrarlamaz. İzin geçersizse Windows başlatıcısına dönün. Kısmi metin taslağa geçmez. **Yerel çalış** ile aynı talepten bağlantısız incelemeye geçebilirsiniz. Ekran görüntüsü sentetik bir sınır örneğidir.

## Uygulama dozu ve uzman aralığı

**Fikir geliştir** bölümüne “Berrak mor içecek, pH 3,4, parti 250 kg, uygulama dozu 800 mg/kg” yazın. Hedefte %0,08 k/k görürsünüz. Aynı oranı 0,8 g/kg veya %0,08 k/k biçiminde girebilirsiniz. Ürüne eklenen preparatın oranını, preparatın kendi reçetesindeki bileşen yüzdelerinden ayrı tutun.

**Doz denetiminde elenen pilotlar** bölümünde aralık dışındaki düşük, başlangıç ve yüksek deney noktalarını inceleyin. Bir nokta bile ortak sınırı aşarsa seri değiştirilmeden elenir. Örnekteki sınırlar sentetiktir. Öneriler ölçüm veya yasal sınır sayılmaz. Ticari formu, gerçek uygulama matrisini, analiz yöntemini ve mevzuatı doğrulayın.

Uygun pilot varsa seçip yerel çalışmaya aktarın. Deney aralığının hedefi kapsaması, o değerde ölçüm yapıldığı anlamına gelmez. Hacimden kütleye tahmin yapılmaz. Farklı doz hedefleri için ayrı çalışmalar açın.

## Yöntemler

- [Forecasting, Principles and Practice, bölüm 5](https://otexts.com/fpp3/toolbox.html). Zamana göre sınama ve ortalama mutlak hata. Tesis için kabul eşiği sağlamaz.

- [NIST karışım deneyleri](https://www.itl.nist.gov/div898/handbook/pri/section5/pri54.htm). Sabit toplam ve deney bölgesi için genel yöntem. Pigmentin doğrusal yanıtını kanıtlamaz. Başlangıç ve ayrı değişimler eşit ağırlıkla birleştirilerek kontrol noktası bulunur. En yakın nokta araması Öklid uzaklığını ölçülen bölge içinde en aza indirir.

- [NIST bireysel ölçüm kontrol grafiği](https://www.itl.nist.gov/div898/handbook/pmc/section3/pmc322.htm)
- [OpenAI hata kodları](https://developers.openai.com/api/docs/guides/error-codes)
- [OpenAI model erişim sorgusu](https://developers.openai.com/api/reference/resources/models/methods/retrieve)

- [NIST merkezi bileşik tasarımlar](https://www.itl.nist.gov/div898/handbook/pri/section3/pri3361.htm)
- [NIST uyum kontrolü](https://www.itl.nist.gov/div898/handbook/pmd/section4/pmd446.htm)
