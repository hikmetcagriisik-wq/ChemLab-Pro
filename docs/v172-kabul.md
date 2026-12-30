# ChemLab Pro v172 · Yerel kabul raporu

[Kaynak](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/tree/5414a4b2587c487615a8b5f5a8c2ad7b036a9f3e) · [Başlangıç incelemesi](v172-baslangic.md) · [Kullanım kılavuzu](studyo-v172.md) · [Windows](windows-v172.md) · [Geri dönüş](release.md)

## Kullanıcıya yansıyan değişiklikler

**Deney hafızası → Uzman önerilerinin sonuçları** içinden bir numune açın. Öneriyi, teknik nedeni, yöntemi, riski, kaynak bölümünü ve ölçümün kendi hedefiyle karşılaştırmasını görebilirsiniz. Tekrarlar ilgili sapmada kalır. İlk sonucun yerine geçmezler. Pilot kartında açık sapma yoksa uygun eski planı **Aynı planla yeni numune** ile çevrimdışı seçebilirsiniz. Yeni numunenin ölçülen değerleri, yöntemi ve sınırları ayrıca girilir.

Öneri ölçüm türünü belirtiyor. Başka bir özellik aynı önerinin sonucu olarak kaydedilemiyor. Parti kütlesi metinden güvenilir şekilde ayrıştırılamadığında giriş ekranı “parti 250 kg” gibi açık etiket istiyor. Windows'ta önceki pilotun düzenleme kontrolleri artık ilk cihaz oturumunu dikkate alıyor.

## Sentetik kabul örneği

Spirulina sprey kurutma için 250 kg pilotta önerilen pH deneyi açıldı. 390 pikselde 3,4 ± 0,05 ilk sonucu 3,3–3,5 test aralığı içinde kaldı. Yerel plan yenileme ve çevrimdışı açılış sonrasında ikinci numunede 3,5 ± 0,05 ile sınırla örtüştü. Toplam iki ilk ölçüm ve sıfır ek model çağrısı doğrulandı. 320 pikselde ayrı bir senaryoda tahmin ölçümden önce sabitlendi, 3,8 ± 0,05 sonucu açık sapma oldu. Bunlar örnek yazılım girdileridir. Gerçek bir ürün spesifikasyonu veya laboratuvar sonucu değildir.

## Kontroller

- Temiz npm ci --ignore-scripts ve 818 başlangıç testi. Ek dört deney hafızası testiyle 822 test. Asenkron açılış sonrasında bir testin kod ayırma sınırı bozuldu. Sınır düzeltildi, kesintide yalnız durum sorgusunun yinelendiği test ve tam npm test tekrar çalıştırıldı. Son sonuç 822 geçti, 0 hata, 0 atlanan.
- npm run check:release 56 dosya doğruladı. 51 denetim grubuna tarayıcı, paket ve sürüm kontrolleri dahil. Son değişikliklerden sonra aşama danışmanı, ölçümler, browser-check, browser-method ve browser-sync yeniden çalıştırıldı.
- 320, 390 ve 1440 pikselde Edge ve WebKit. Çevrimdışı deneme, yanlış kaynak, değişen aday, eşitleme, iki profil, şifreli geri yükleme, tahmin, aşama ayrımı ve eski kayıt reddi denetlendi.
- Paket içindeki HunterLab uzaklığı 5, 10 kg kuru madde ve %5 nem için teorik kütle 10,526 kg, ölçülen verim bilinmiyor. Berrak mor içecek örneği ticari form sorusunu koruyor.
- Taşınabilir Windows x64 paketinde Node.js 24.22.3 imzası ve 112 uygulama dosyası kontrol edildi. Kılavuz 43 sayfa ve 39 görsel. Uygulama paketi imzalı bir Windows yükleyicisi değildir.

## Güvenlik ve sınırlar

Önerinin kaynak kopyası ve ölçüm sonuçları cihazdaki tesis defterinde saklanır. Farklı tarayıcıya kendiliğinden taşınmaz. .clpf yedeği veya bağlı kurutma projelerinde .clpb kullanın. Arşivi ayrıca yedekleyin. Yeni ölçüm ve tahminler stagePlan içerir. Eski sürüme dönüşte ayrı profilde geçiş öncesi yedeği kullanın. Kaynak eşleşmesi bilimsel doğruluk veya operatör kimliği kanıtı sağlamaz.

Gerçek uygulama sunucusunda sentetik OpenAI yanıtları kullanıldı. Kişisel plan izni, API yetkisi, gerçek maliyet ve üretim uygunluğu doğrulanmadı. Bu turda yeni satın alma veya ücretli model isteği yapılmadı. Ek hizmet harcaması 0 TL. Codex kredi tüketimi bilinmiyor. Üretim veritabanı değiştirilmedi. Bu rapor geliştirme dalı ve yerel Windows sürümüne aittir.

## SHA-256

- ChemLab-Pro-v172-Kaynak.zip 526024246F167A6DE175DC4DC10472FB60BEA7F41F58BEB0AE5D08E6009F9548
- ChemLab-Pro-v172-Windows.zip F0944A793EDF3C189719851C6313D0757A6DA497345303A629DFDBB78365FF53
- ChemLab-Pro-v172.pdf E2933652FF7D8CCC24D40078E8B843A5FE9665A6AE14C3BAAF2CAD32100999BC
