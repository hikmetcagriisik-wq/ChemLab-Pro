# ChemLab Pro v142 · kabul ve sınırlamalar

[Canlı uygulama](https://chemlab-pro-zhxr.onrender.com/) · [Kaynak 9d3a72f](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/tree/9d3a72ff809b2ab6181a2543314bb44ae75b9dee) · [Kullanım](studyo-v142.md) · [Windows](windows-v142.md)

## Kullanıcı için

Reçeteyi açıp **Cihaz ve lot kontrolü** seçin. **Cihazlarım ve kapasite karşılaştırması** içinde kendi sınırlarınızı kaydedin. Eşit şarjları, isteğe bağlı işlem koşullarını, teraziyi ve debiye göre süreyi karşılaştırın. Eksik ve sınır dışı cihazlar ayrılır. Yalnız kullanıcı tarafından seçilmiş, girilen denetimlerden geçen cihaz taslağa aktarılır. Karşılaştırma aynı işlem için alternatif istasyonları kapsar. Ardışık işlemlerin kütlesi, ısı transferi, ekipman yüzeyi ve gerçek tesis güvenliği otomatik doğrulanmaz.

**COA ile lot değişimi** bölümünde iki analiz, iki reçete satırı, stok, tarih ve belgeli yüzdeleri seçin. Hesap yalnız belirtilen aktif maddeyi ve parti kütlesini korur. Referans parti, kalite projesi ve fiziksel stok değişmez. Ton, saflık, çözünürlük, taşıyıcı, duyusal ve mevzuat kontrolleri kullanıcı incelemesi gerektirir. **Denemeyi ayrı sürüm kaydet** öncesi son kalite projesi yeniden okunur.

## Sentetik deneyler

- 250 kg pilotta 100 kg üst sınır ile yaklaşık 83,333 kg ağırlığında üç eşit şarj hesaplandı. 500 kg/sa ve şarj başına 5 dakika hazırlık için 45 dakika bulundu. 65 °C cihaz sınırını aşan 70 °C ile aktarım engellendi.
- Birim testinde 20 kg × %25 ve 25 kg × %20 aynı 5 kg aktifi verdi. Kuru baz %50 ve toplam kuru madde %40 için yaş baz %20 yalnız bir kez hesaplandı. Dengeleme 100 kg’dan 95 kg’a indi. Örnek fiyatlarla iki girdinin maliyet farkı −45 TL bulundu.
- Tarayıcıda 250 kg Cajun taslağı, kontrol için %10 ve %10,2 sentetik analizle kıyaslandı. İki farklı profilde korumalı dosya indirildi ve açıldı. Yanlış parola, stok yetersizliği ve önizlemeden sonra açılan uygunsuzluk engellendi. Net 241 kg ölçüm yeni lota kopyalanmadı. Örnekler üretim reçetesi değildir.

## Geliştirme ve doğrulama

- 61d2320 istasyon ve aktif kütle denklemleri. 276e6a2 arayüz, proje kontrolü, yeniden doğrulama ve şifreli tesis dosyası. 9d3a72f kullanım, kurulum ve yayın belgeleri.
- Kök ve masaüstünde npm ci --ignore-scripts çevrimdışı önbellekten tamamlandı. 602 test geçti, hata ve atlama yok. npm run check:release 40 dosya. browser-check 13 bölüm ve çevrimdışı kullanım. browser-infinity, browser-recovery, browser-vault, browser-expert, browser-rd-studio, browser-method, browser-sync, browser-pilot, browser-acceptance ve browser-stations geçti. Edge 320, 390, 1440 pikselde test edildi. Fiziksel iPhone ve Safari doğrulaması yok.
- npm audit yerel sertifika geçerlilik hatasıyla tamamlanmadı. Sertifika denetimi kapatılmadı. npm toplu güvenlik bildirimi adresine ayrıca gönderilen 70 kök ve bir masaüstü üretim bağımlılığı adı ve sürümü için boş JSON nesnesi döndü. Bu kontrol tam güvenlik denetimi sayılmaz.
- Windows ZIP çıkarıldı. Dahil edilen Node 24.22.3 çalıştırıcısının imzası doğrulandı. Yerel açılış, tek kullanımlık giriş, Host, Origin, kapalı dış servisler, sentetik oturum ve boş arşiv kontrolü geçti. Paketteki uygulamada da yeni cihaz ve lot akışı iki profil ve üç genişlikte sınandı. ZIP SHA-256 değeri 9978546E55ED3746DAF0E5181744FE8522416FCF9AD9ADC43087389C5B992C79.

## Canlı doğrulama

Mevcut ana Render hizmeti ve GitHub main 9d3a72ff809b2ab6181a2543314bb44ae75b9dee üzerinde doğrulandı. Sürüm, erişim koruması, 40 dosya ve arşiv yapılandırması kontrol edildi. Canlı adreste 11 örnek yerel ürün senaryosu çalıştı. Yeni cihaz ve lot ekranı iki tarayıcı profiliyle 320, 390 ve 1440 pikselde geçti. Aynı genişliklerde arşiv ön incelemesi, ham talep metninin otomatik kayda girmemesi ve özetin kapatılması doğrulandı. Yeni lot kontrollerinde ağ yalnızca aynı kökene okuma isteklerine açıktı. Üretim veritabanı ve özel reçeteler değiştirilmedi.

[GitHub CI](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52073592401), [Node](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52073592387) ve [canlı erişim kontrolü](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52073592397/job/161013753713) geçti. Son işin günlüğü 401 korumasını ve sağlayıcı çağrısının atlandığını doğruladı. Bu sonuç modelin çalıştığını göstermez.

## Kalan işler ve geri dönüş

[Önceki gerçek OpenAI denemesi](v140-kabul.md) HTTP 429 api_key_spend_limit_exceeded ile durdu. Bu sürüm için harcama sınırının değiştiği doğrulanmadığından gerçek model çağrısı tekrarlanmadı. OpenAI yapılandırması korundu. ChatGPT kişisel plan kullanımı doğrulanmadı. Yeni satın alma, yükleme, abonelik veya ücretli servis açılmadı. Kodlama oturumunun kredi maliyeti ölçülmedi.

Gerçek tesis cihazları, şirket analiz belgeleri ve 413 arşiv kaydının birebir kapsamı için kontrollü saha doğrulaması gerekir. Tesis defteri tarayıcı profilinde şifresiz tutulur. Şifreli .clpf çıktısını, proje yedeğini ve şirket arşivini ayrı saklayın. Herkese açık depoya dosyalarınızı eklemeyin. Birleştirme öncesi boş bir profilde kayıtları kontrol edin. Tesis yedeği eski v141 uygulamasına taşınmamalı. [Geri dönüş planı](release.md) önceki ana sürüm 07ec1ffbf551db5ae254c336372d965176e10d9d ve ayrı profil gerektirir.
