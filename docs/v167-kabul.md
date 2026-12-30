# ChemLab Pro v167 · Kurutma geçmişi ve numune izlenebilirliği

[Kaynak sürümü](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/tree/daf780b94111bdef84048d2817e7128e2b520787) · [Başlangıç raporu](v167-baslangic.md) · [Kılavuz](studyo-v167.md) · [Windows](windows-v167.md) · [Geri dönüş](release.md)

## Kullanım ve değişiklikler

**Kurutma dengesi → Numuneye kaydet ve geçmişi aç** yolunda ilk onayla takip projesi, numune ve ölçüm aynı işlemde oluşturulur. Önceki ölçümler değişmez. Numuneyi seçip farklı deneme kodu vererek yeni ölçüm ekleyin. Parti değiştiğinde yeni numune kullanın. Panel yalnız eşleşen stüdyo kimliği, sürüm, aday, form, tartım satırları, nem hedefi ve ölçekteki geçmişi gösterir.

**Projede aç ve yedekle** ile şifreli CLP yedeğini indirin. Yedek, bağlı pilotun tartım satırlarını da içerir. Yerel IndexedDB kayıtları aynı tarayıcı profilini kullanan kişilere açıktır. Ortak profilde özel veri kullanmayın. Cihazlar arasında otomatik aktarım varsaymayın. CLP dosyasını Projeler bölümünde parolayla açın. Geçmişi geri yüklemek stüdyoda yeni bir reçete veya otomatik üretim emri oluşturmaz.

## Deney örneği

Sentetik 250 kg Spirulina beslemesinde %4 hedef nemle teorik toz 39,062422 kg. Girilen %15 kuru madde, 30 kg toz ve %5 toz nemiyle kuru madde geri kazanımı %76. Aynı yöntemle 10 ve 60 E1% girdilerinde kuru bazda renk retansiyonu yaklaşık %94,74 ve toplam renk geri kazanımı %72. Ölçülen nem hedefi geçtiğinden uyarı göründü.

125 kg/sa ve 120 etkin dakikadan 250 kg hesaplandı. 110 kg/sa örneğinde aynı sürede 220 kg bulundu ve tartım farkı −30 kg olarak gösterildi. Fark, gerçek tartımı değiştirmedi. 0,42 su aktivitesi 22 °C ölçüm sıcaklığıyla korundu. Bu sayılar üretim ayarı veya kabul eşiği değildir.

## Doğrulama

- Başlangıç 2904cf1. PR #176 birleşmiş, başı dd7fec0. 92f2faf alan kuralları ve kayıt işlemi, c579774 stüdyo ve raporlar, daf780b belgeler.
- npm ci --ignore-scripts temiz kurulumundan sonra başlangıçta 794 test geçti. Son npm test sonucunda 799 başarılı, 0 hatalı ve 0 atlanan test var. npm run check:release 52 dosyayı doğruladı. Bu denetim dış hizmet bağlantısı sınamaz.
- 31 Edge tarayıcı betiği. browser-check.cjs ilk denemede yeni çevrimdışı dosya beklentisini yakaladı. Kontrol listesi güncellendi. Eşzamanlı tarayıcı çalışmaları sırasında bir sayfa yüklemesi dört saniyeyi aştı. Aynı zaman sınırıyla yeniden çalıştırıldığında tüm genişlikler geçti. browser-method.cjs ile çalışmanın ayrılması ve browser-sync.cjs ile iki profilde şifreli eşitleme de sınandı.
- WebKit üzerinde ürün kabulü, uzman kararları, kurutma hesabı ve geçmiş kontrolleri. Yeni ölçüm akışı Edge ve WebKit üzerinde 320, 390 ve 1440 pikselde denendi. Fiziksel telefon kullanılmadı.
- Eksik debi ve süre çiftinde hiç kayıt oluşmadı. İlk onay üç olay oluşturdu. Yinelenen deneme numarası sürümü değiştirmedi. İkinci deneme dördüncü olay olarak eklendi. İki sekme eşzamanlı yazdığında bir işlem kabul edildi. Geçersiz çalışma denetimiyle başlatılan işlem reddedildi. İki profil arasındaki birleştirme testinde farklı denemeler korundu ve aynı kimliğe sahip çelişkili içerik reddedildi.
- Temiz tarayıcı profilinde yanlış parola hiçbir veri eklemedi. Doğru parola dört olayı ve %76 geri kazanımı geri getirdi. Model kullanımı ve dışa gönderim kapalıyken yeni deneme işlemi çalıştı. Şirket arşivi veya üretim ölçümü kullanılmadı.
- 38 sayfalık PDF içinde 34 ekran görseli. Windows ZIP açılarak imzalı Node.js 24.22.3, yerel erişim, yeniden başlatma ve pilot akışı sınandı. 384 Git dosyası kaynak paketiyle ve 108 taşınabilir uygulama dosyası açılmış kaynakla eşleşti.
- Kişisel plan ile ayrı API yolu sentetik yetki ve yanıtlarla sınandı. İmzalı deneme kimliklerinden biri kabul edildi. Hatalı nonce, hesap, hedef, süre ve sağlayıcı taşıyan beş örnek reddedildi.

## Sınırlar

Canlı sürüm 9ea26f9 korundu. Sunucu, üretim veritabanı ve ücretli hizmetler değiştirilmedi. Ek satın alma ve gerçek model çağrısı yapılmadı. Ek hizmet gideri 0 TL. Gerçek plan yetkisi, krediye geçiş ve API hesabındaki limitler doğrulanmadı. Yerel kayıt için ayrı laboratuvar imzası, cihaz kalibrasyonu veya fiziksel geçerlilik kanıtı sağlanmaz. Yalnız yetkili incelemeden sonra üretim veya kalite kararı verin.

## SHA-256

- ChemLab-Pro-v167-Kaynak.zip 7A272B88B36A5A340096D1B680F4AFDE6071F8E33496DBBD1C8A1EF7ACE32894
- ChemLab-Pro-v167-Windows.zip DDBEE22EAD3213F1D74A59720A2071A20E61486DC79D0968E22FDA8EBD1D4164
- ChemLab-Pro-v167.pdf 4965C1B6F7D6EEF1E294CF230E033436950D4D2A520D04CEFB6FD01494DF3FA0
