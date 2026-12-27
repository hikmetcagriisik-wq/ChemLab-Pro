# ChemLab Pro v143 · teslim ve kabul kaydı

[Canlı uygulama](https://chemlab-pro-zhxr.onrender.com/) · [Kaynak 0a12b4d](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/tree/0a12b4d45b0ed2a4fcd5b48d24980243953371c0) · [Kullanım](studyo-v143.md) · [Windows](windows-v143.md) · [Uzman sistemi](specialist-agents.md)

## Kullanıcı için

Fikir geliştirme, ürün tasarımı ve takip sorularında yetkili OpenAI işinin kapsamını önce inceleyin. İptal edilen önizleme model kullanmaz. Aynı model bir panelde birden çok rolü üstlenebilir. Karşılaştırma aynı ürün aşamasındaki teknik önerileri inceler. Gerekçeli duruş veya uyumsuz sınırlar varsa sonraki reçete üretimi yapılmaz. Yapılandırılmış aralıklar karşılaştırılır. Serbest metindeki tüm bilimsel hataları saptama iddiası yoktur.

Fikir kartında **Fikri yerel pilota aktar** ile seçilen adayın reçetesini, proses ve kalite planını açın. Model tartım değerlerini yazamaz. **Deney sonucu ve performans** aynı bileşim, proses, hedef ve pilot kütlesindeki ölçümleri köken, yöntem, özellik, deney ve sınır bazında gruplar. Ölçüm sayısı modelin başarı yüzdesi değildir.

## Doğrulama

- 15edbf9 ile uzman aralıkları ve fikir eşleştirme, 25bc9ae ile pilot ve deney aktarımı, 8588e39 ile kapsam önizlemesi, 0a12b4d ile kılavuz ve sürüm notları gönderildi.
- İki dizinde temiz npm ci --ignore-scripts kurulumundan sonra 613 Node testi geçti. Hata ve atlama yok. npm run check:release ile yerel kabuk, erişim ve 41 dosya doğrulandı. npm audit sertifika tarihi hatasıyla sonlandı. Sertifika denetimi kapatılmadı.
- Edge 320, 390 ve 1440 pikselde 13 bölüm, çevrimdışı mod ve yeni karar ekranı denetlendi. browser-check, browser-method, browser-sync, browser-recovery, browser-vault, browser-expert, browser-pilot, browser-rd-studio, browser-stations, browser-infinity, browser-acceptance ve browser-decisions geçti.
- **Sentetik OpenAI** sınamasında kullanıcı onay vermediğinde sıfır çağrı yapıldı. Haricî web araştırması kapalı testte dört panel ve bir sentez ile fikir üretildi. İlk pilot aktarımı ve sonuç kaydı ek çağrı yapmadı. Çelişen pH önerileriyle dört panelden sonra tasarım durduruldu. 429 senaryosunda ilk isteğin ardından başka rezervasyon yapılmadı. Model sağlayıcısı ve araştırma yanıtları simülasyondur.
- Berrak mor içecek, pH 3,4, 85 °C, 30 sn ve 250 kg hedefleri korundu. Örnek ölçümde 3,3–3,5 aralığı için 3,4 ± 0,2 sınırla örtüştü. 3,4 ± 0,05 tümüyle içeride kaldı. Belirsizlik yoksa karşılaştırma açıktır. Bu sayılar yalnız test verisidir.
- Ana Render hizmetinde açılan 0a12b4d ile arşiv yapılandırması, erişim, 41 dosya, 11 sentetik ürün, üç genişlikte deney sonucu, cihaz kapasitesi, lot değişimi, iki profilde şifreli yedek ve yerel arşiv ön incelemesi geçti. Üretim veritabanında değişiklik yapılmadı.
- [CI](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52076120678), [Node](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52076120710) ve [erişim kontrolü](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52076120832/job/161021808115) başarılı. Erişim günlüğü HTTP 401 denetimini ve gerçek model çağrısının atlandığını doğruladı.
- Windows paketi açıldı. Yerel oturum, yeniden başlatma, çevrimdışı pilot ve üç genişlikte deney kaydı doğrulandı. 85 paket dosyası kaynak ZIP ile, 220 kaynak dosyası Git nesneleriyle birebir eşleşti. Windows ZIP SHA-256 değeri 617C1F96F2530DD9432189EC0515C7240564D91FC7E4785DC744FD618279FFA8.

## Sınırlar ve geri dönüş

[Önceki gerçek istek](v140-kabul.md) HTTP 429 api_key_spend_limit_exceeded ile durdu. Limitin değiştiği doğrulanmadı. Yeni gerçek istek, satın alma ve otomatik yükleme yok. Kişisel plan kullanımı, fabrika kalibrasyonu, 413 arşiv kaydının birebir kapsamı ve fiziksel iOS denemesi açık. Şifreli tesis, proje ve şirket arşiv yedeklerini ayrı alın. Cihaz üzerinde tesis defteri tarayıcı profilinde şifresizdir. Önceki 9d3a72f sürümüne geri dönüş için [yayın adımlarını](release.md) izleyin.
