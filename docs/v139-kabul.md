# ChemLab Pro v139 · teslim ve kabul kaydı

[Canlı uygulama](https://chemlab-pro-zhxr.onrender.com/) · [Yayımlanan kaynak](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/tree/c9eaf0eeeae74497ef5cc7fde1f091502c4be7c1) · [Kılavuz](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/blob/main/docs/studyo-v138.md)

## Doğrulanan kapsam

- Render ana hizmetinde c9eaf0eeeae74497ef5cc7fde1f091502c4be7c1 yayında. check:release sürüm, 36 dosya, sağlık yanıtı ve korunan sayaçtan beklenen HTTP 401 durumunu doğruladı. OpenAI yapılandırması etkin, Gemini kapalı. Arşiv bağlantısı yapılandırılmış. Özel kayıtların içeriği okunmadı.
- Node 24.22.3 ile temiz kurulum sonrası son regresyonda 578 test geçti. Başlangıçta 565/566 idi. [GitHub CI](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/51997407791), [Node](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/51997407748) ve [yayın kontrolü](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/51997407750) başarılı. Son işin varsayılan ayarı model kullanma izni vermez.
- Edge Chromium ile 1440, 390 ve 320 pikselde 13 bölüm, çevrimdışı açılış, iki profille şifreli eşitleme ve çakışma, kasa, talep yöntemleri, kayıt ve geri alma geçti. Uzman ve ikili sağlayıcı senaryoları sentetik yanıt kullandı. Canlıda tek sağlayıcı var.
- browser-infinity ile sentetik OpenAI, oturum değişimi, sekme kapatma, tekrar çağırmadan devam, iptal, adayın tesis hesabı ve JSON raporu geçti. Yerel PGlite sınamalarında proje erişim kuralları, izolasyon, sürüm ekleme ve geri yükleme geçti. PostgREST taşıması simüle edildi. Arşiv envanteri testi sentetik verilerle geçti.
- browser-acceptance hem yerel hem canlı URL’de 11 senaryoyu tarayıcı motoruyla doğruladı. Canlı senaryolar sadece genel dosyaları okuyup arayüzde çalıştı. Kayıt yazma ve ücretli çağrı engellendi.
- Açık literatür denemesinde 8 OpenAlex, 5 Crossref, 5 DOAJ ve 8 Europe PMC kaydı geldi. 17 resmî referanstan 9 metin yanıtı alındı. Kaynakların erişim türleri, bağlantı biçimleri ve tekrarsızlığı sınandı. Bu sayılar tam metin incelemesi veya mevzuat onayı anlamına gelmez. Önceki test toplamı sekizle sınırlıyordu. Geliştirme dalındaki test her kataloğu kendi sınırıyla doğruluyor.

## Sentetik uygulama örnekleri

| Talep | Denetlenen sonuç |
| --- | --- |
| E150A | Karbonhidrat beslemesi ve net çıktı ayrımı, kontrol, sitrik asit ve alkali başlıkları |
| Berrak mor içecek | pH 3,4 ve 250 kg aktarımı, renk belirsizliği, eksik doz |
| Fıstık yeşili ve karotenoid | Sırasıyla W/O ve O/W |
| Siyah havuç | Kolon süreci ve etanollü akış uyarısı |
| Spirulina | Sprey kurutma besleme şarjı |
| Cajun ve tiramisu | Kuru form, tiramisu için kahve ve şeker |
| Ketçap ve mayonez | Sulu sos ve O/W ayrımı |
| E kodsuz parlatıcı | Mumsuz kontrol örneği, belge olmadan tartım engeli |

Her örnekte ilk adayın giriş oranı, proses ve kalite planı kontrol edildi. Fiziksel deney yapılmadı. Matematik örneğinde 10 kg kuru madde ve yüzde 5 hedef nem için 10,526 kg teorik toz hesaplandı. Ölçülmüş verim boş kaldı. 250 kg giriş, 100 kg şarj sınırı için üç şarj gerektirdi.

## Açık engeller

- v138 gerçek E150A görevinde 1 OpenAI çağrısı ve 0 tamamlanan yanıt görüldü. HTTP 429 sonrası tekrar gönderilmedi. Kullanım, ücret, kredi bakiyesi ve hata alt türü doğrulanamadı. Aynı talep v139 ile ücretli olarak tekrarlanmadı. Otomatik yükleme, abonelik, ödeme veya yeni hizmet açılmadı. [Resmî hata türleri](https://developers.openai.com/api/docs/guides/error-codes).
- npm audit isteklerinde TLS sertifikası geçerlilik sorunu vardı. Tam bağımlılık denetimi doğrulanmadı. TLS doğrulaması kapatılmadı.
- 31 uzmanlık aynı sağlayıcıya yönlendirilir. Model grupları, bağımsız üçüncü taraf hizmeti veya fiziksel ölçüm değildir. Kalıcı çoklu sunucu kuyruğu, arka planda kesintisiz radar, gerçek tesis kalibrasyonu, güvenlik ve mevzuat doğrulaması, cihaz bağlantısı, yerel iOS Safari, bütün dosya türleri için OCR, ileri optimizasyon ve harici ücretli araştırma yetkileri tam olarak doğrulanmadı. Evrensel ürün veya üretim garantisi verilmez.
- Tarayıcı profili ve sunucu süreci ayrı tutulur. Şifreli bilet aynı tarayıcı ve erişim anahtarıyla işe dönüş sağlar. İş sunucu yeniden başlatmasını aşamaz. Tesis defteri cihazda yerel depolanır ve cihazlar arası otomatik taşınmaz. Ortak hesap kullanımı kişi başına erişim ayrımı sağlamaz.

## Yedek ve geri dönüş

Tesis, maliyet ve deney defterinden tüm kayıtları JSON olarak yedekleyin. Dosyaları özel yerde saklayın. Tesis yedeğini birleştir seçeneği tutarlı hesapları ekler, önceki sürümleri korur. Proje kaydı ve özel arşiv yedekleri ayrıca yönetilir. Üretim veritabanına müdahale edilmedi. Sunucuda gerekirse önceki doğrulanmış v138 sürümüne (69d2c5b2018498bb5ef61307f8fa6b1e6b3178bb) geri dönülür. CHEMLAB_VERIFY_COMMIT kapalı kalmalı. Tarayıcı verisi veya şirket arşivi silinmemelidir.
