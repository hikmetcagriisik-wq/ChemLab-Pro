# ChemLab Pro v146 · cihaz arşivi ve kabul kaydı

[Uygulama](https://chemlab-pro-zhxr.onrender.com/) · [Yayımlanan kaynak 54533b3](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/tree/54533b3f6b5782f6797b6f9eafa33cde843da586) · [Kullanım](studyo-v146.md) · [Windows](windows-v146.md) · [İlk inceleme](v146-baslangic.md)

## Kullanıcı için

1. **Laboratuvar, teknik hafıza ve diğer araçlar → Excel arşivi aç** ile birden çok .xlsx veya klasör seçin. Dosyalar tarayıcı içinde okunur. Taramayı iptal edebilir veya hangi sayfanın neden ayrıldığını inceleyebilirsiniz.
2. Kopya dosya, dengeli tablo, işlev profili ve formüllü toplam ayrı gösterilir. İki veya daha fazla pozitif doğrudan giriş ve %100 kontrolü gerekir. Gizli veri, hatalı hücre, girdi formülü veya belirsiz yapıda otomatik aktarım engellenir. Yalnızca okunan adlar, oranlar, dosya ve sayfa adı ile toplam türü yeni cihaz arşivine alınır. Asıl kitapları ayrıca koruyun.
3. **Bellekte aç → Arşivle stüdyoya dön** ile bir pilot oluşturun. **Teknik ayrıntılar → Cihaz arşivi** içinde en fazla dört tabloyu karşılaştırın. Örneğin sentetik bir siyah havuç tozu girdisi %30 iken aynı adla pilotta %28 ise fark −2 yüzde puandır. Sıvı konsantre farklı formdur. Sayısal ikameye dönüştürülmez.
4. **Şifreli cihaz kasası** ile kalıcı kayıt onayı verin. Kayıtlı kasayı parolayla doğrulayıp **Şifreli yedeği indir** yoluyla .clav dosyası alın. Yeni profilde parolayı girip **Yedekten aç** ile kontrol edin. Kayıtlı kasayı değiştirmek ayrıca onay ister. Tesis ve proje yedekleri ayrıdır.

## Teknik doğrulama

- Ana sürüm 49299cf ve geliştirme dalı 4be7bb2 korundu. 4565999 okuma ve kasa, a072fc8 stüdyo ve karşılaştırma, d4921ce çevrimdışı test ve dokümantasyon, 54533b3 yeniden başlatma denetimini içerir. Önceki sürümden doğrudan ileri alındı. İkinci hizmet kurulmadı. Üretim veritabanı değişmedi.
- Kök ve desktop temiz kurulumları, önce 630 sonra 634 Node testi, sıfır hata ve sıfır atlama. Önceki sertifika sorunu bu denemede tekrarlanmadı. TLS doğrulaması açıkken npm audit --omit=dev her iki dizinde bilinen açık bildirmedi. [Test matrisi](../TEST_MATRIX.md) 15 Edge programını, ilk hataları ve düzeltmeleri açıklar.
- **Windows x64** paketinin açılmış kopyasında Node.js 24.22.3 imzası doğrulandı. İlk hızlı yeniden başlatma testinde eski bağlantıda ECONNRESET alındı. Yeni test bağımsız bağlantılarla eski biletin 403, yeni biletin önce 303 sonra 403 aldığını doğruladı. Son ZIP üzerinden üç tekrar ve ayrıca Edge ile tek kullanımlık giriş, Origin, Host, oturum ve 250 kg aktarımı geçti. Bağımsız testte Express modülü yol hatası veren yardımcı sunucu kaldırıldı. Paket sunucusunda Excel, kasa ve renk işlemleri üç genişlikte geçti.
- Windows paketinde uygulama kaynakları 87/87, kaynak ZIP içeriği Git ile 238/238 eşleşti. Türkçe PDF 16 sayfa, 13 sentetik görsel yüklü. Sayfa alt sınırları denetlendi.
- Kaynak ZIP SHA-256 değeri 8B7A376210EECC07425744C2DB57DE830B03FA3218ED41FAA48686258B79F6C2.
- Windows ZIP SHA-256 değeri BAF188827479566BA2C8450637B21D65E7E4031E6919F9C74B24F6757A966A9D.
- [CI](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52158150355), [Node](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52158150373) ve [erişim kapısı](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52158150381/job/161284539284) geçti. Erişim günlüğünde HTTP 401 doğrulandı. Gerçek sağlayıcı çağrıları atlandı.
- Mevcut Render dağıtımı dep-dcom79jbc2fs738jqhag canlı. Sürüm kimliği, erişim koruması ve 42 dosya karşılaştırıldı. Arşiv, OpenAI ve uzman modülleri yapılandırılmış, diğer model sağlayıcıları kapalı. Canlı uygulamada sentetik verilerle 11 yerel ürün senaryosu ve arşiv özeti, Excel, parola, profil, pilota aktarım, ekipman, lot, renk, ölçüm ve yedek denemeleri geçti. Ekran genişlikleri 320, 390 ve 1440 piksel. Yeni arşiv akışında veri girişi sırasında ağ kapalıydı.

## Açık sınırlar ve maliyet

OpenAI gerçek üretim yanıtı doğrulanmadı. [Son kayıtlı gerçek deneme](v140-kabul.md) HTTP 429 api_key_spend_limit_exceeded verdi. Değişiklik kanıtı yok. Otomatik tekrar, ücretli hizmet, yeni model isteği, abonelik veya ödeme başlatılmadı. Gerçek API bütçesi, kalan haklar ve gelecekteki kullanım bedeli bilinmiyor. Kişisel ChatGPT planı bağlı değil. Sentetik uzman testleri model doğruluğu kanıtı sağlamaz.

Dengeli tablo sayısı, işlev profili ve benzersiz kaynak envanteri ayrı ölçülerdir. 413 hedef reçeteyi birebir doğrulamak için yetkili envanter gerekir. Klasör taraması sunucuya eşitleme yapmaz. Gizli veya yapısal olarak kararsız kayıtlar için kaynağı yerelde inceleyin. Fabrika, gıda güvenliği ve fiziksel iOS kabulü açıktır. Şirket verisi ve yerel tarama sayıları bu kayda eklenmedi.

[Geri dönüş](release.md) gerektiğinde aynı hizmette önceki 49299cf sürümüne yapılabilir. Bekleyen işleri ve farklı veri alanlarının ayrı yedeklerini önce doğrulayın. Eski sürümde .clav açma ve klasör önizlemesi yoktur. Paketi ve orijinal kitapları koruyun.
