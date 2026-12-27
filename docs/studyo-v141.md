# ChemLab Pro v141 kullanım kılavuzu

## Bir talepten çalışma başlatma

Ana sayfada **Ürün tasarla**, **Fikir geliştir** veya **Sorun çöz** seçin. Ürünü ve bilinen teknik koşulları aynı kutuya yazın. Ticari sır, müşteri adı, fiyat ve lot yazmayın. AI ayarlarında ChemLab erişimi gerekir. OpenAI anahtarı yalnız sunucudadır. OpenAI API tüketimi ChatGPT planından ayrıdır. Yerel pilot ve laboratuvar hesapları API kullanmaz.

- **Ürün** için “Berrak mor içecek, pH 3,4, 85 °C, 30 sn, 250 kg” yazın. Hedef parti ile 100 kg karşılaştırma temeli farklıdır. Isıdan sonra renk kayması ve berraklığı kontrol edin. Ticari güç ve form olmadan kesin dozu kabul etmeyin.
- **Fikir** için “Siyah havuç ve spirulina ile yeni ürün fikirleri” yazın. Maliyet ve pazar varsayımlarını inceleyin. Önerilen ürün için aynı kutudan tasarıma geçin.
- **Sorun** için “O/W karotenoid emülsiyonunda faz ayrışması” yazın. Hipotezleri ayıracak ölçümü seçin. Bir model önerisi parti serbest bırakma belgesi değildir.

Yalnız eylem düğmesi ve onay çağrı başlatır. Kredi yoksa veya oturum reddedilirse önce hata nedenine bakın. **Görevi iptal et** başlatılmış çağrının ücretini geri almaz. Sekme kapandıysa aynı cihaz, tarayıcı profili ve erişim anahtarıyla **Yarım kalan raporu getir** düğmesini kullanın. Sunucu yeniden başlarsa kayıt bulunamayabilir. Yerel profil başka cihaza kendiliğinden taşınmaz.

## Reçeteden ölçüme

1. **Teknik ayrıntılar** ile adayı ve fazı inceleyin. Tire gösterilen miktarla üretim yapmayın. Araştırma özetinden kaynağa gidin. Bir bağlantı veya özet, tam metin ve üretim doğrulaması yerine geçmez.
2. **Tesis, maliyet ve deney defteri** içinde giriş kütlesi, kullanılabilir kapasite ve terazi bölüntüsünü girin. 250 kg giriş ve 100 kg kapasite için 3 eşit şarj önerilir. Isı transferi ve karıştırma ayrıca doğrulanır. Litre için yoğunluk gerekir.
3. **Lot, kuru madde ve fiyatlar** bölümünde yalnız belgeli değerleri kullanın. Aktif yüzdeleri aynı analite ait olmalıdır. Eksikleri sıfır girmeyin. Maliyetler TL bazındadır. Net ürün kütlesi birim maliyet hesabı için gereklidir.
4. **Hesapla** ve **Yerel sürüm kaydet** ile adayın ayrı kaydını oluşturun. Kaydedilmeyen hesaplar ekran değişince kaybolabilir. **Tartım CSV**, **Pilot dosyası JSON** ve **Yazdır / PDF** ile rapor alın. Lot ve fiyat bilgileri içeren çıktıları paylaşmayın.
5. **Proses eğrisi** için aynı yöntemle elde edilmiş dakika ve değer çiftlerini noktalı virgülle ayırın. Örneğin 0, 5, 10 dakikada 10, 12, 14 birim ölçülmüşse 16 hedefi için doğrusal tahmin 5 dakika kalandır. Geçmiş partileri boş satırla ayırın. Tahmin kontrol cihazına aktarılmaz.
6. **İki faktörlü deney** içinde önceden güvenli bulunan iki değişkenin düşük ve yüksek düzeylerini ikişer kez ölçün. Sıra etkisini azaltmak için gerçek denemeleri rastgele yürütün. A, B ve etkileşim etkileri ile tekrar sapmasını karşılaştırın.

## Veriler ve yedek

**Sürüm geçmişi ve yedek** yalnız bu cihazdaki tesis kayıtlarını içerir. **Tüm tesis kayıtlarını yedekle** ile alınan tam dosyayı **Tesis yedeğini birleştir** alanında seçin. Onayla birlikte eski kayıtlar yedeklenir. Aynı sürüm iki kez eklenmez. Eksik veya hesapla uyuşmayan dosya birleştirilmez. JSON dosyasını güvenli ortamda saklayın. **Tüm laboratuvar araçlarını aç** bağlantısından projeler ve numuneler ekranında ayrıca proje yedeği alın. Proje yedeğini geri yüklemeden önce boş bir test profilinde sürüm ve kayıtları doğrulayın. Şifreli arşivin parolası, proje eşitleme anahtarı ve ChemLab erişimi birbirinden ayrıdır. Tesis defteri ve hesap ekranları cihazlara kendiliğinden eşitlenmez. Ortak bilgisayarda ayrı tarayıcı profilleri kullanın.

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

**Laboratuvar, teknik hafıza ve diğer araçlar → Arşivi denetle** yolunu açın. Windows paketindeki Arsiv-Denetle.cmd ile hazırladığınız tarama özetini seçin. Tarama PowerShell 7 gerektirir.

Örnek görsel tamamen sentetiktir. Dosya, sayfa, aday ve teknik örüntü sayıları farklı ölçülerdir. Eşit adetler kayıtların aynı olduğunu kanıtlamaz.

Sorun başlıklarını açarak kontrol sırasını inceleyin. Kilitli defterleri kapatın. Hatalı hücre veya eksik hesap sonucu için kaynak sahibinin kontrolünü isteyin. Yalnızca kontrollü bir kopyada düzeltme yapın. Eksik miktarı sıfır kabul etmeyin.

**Özeti kapat** ile ekrandaki değerleri kaldırın. Yerel JSON dosyası cihazınızda kalır. Bu işlem şirkete ait bir reçeteyi yayımlamaz ve mevcut kasayı değiştirmez.

## Yöntemler

- [NIST bireysel ölçüm kontrol grafiği](https://www.itl.nist.gov/div898/handbook/pmc/section3/pmc322.htm)
- [OpenAI hata kodları](https://developers.openai.com/api/docs/guides/error-codes)
- [OpenAI model erişim sorgusu](https://developers.openai.com/api/reference/resources/models/methods/retrieve)
