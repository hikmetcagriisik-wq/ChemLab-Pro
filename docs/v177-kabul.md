# ChemLab Pro v177 · Windows kişisel planı ve güvenli duruş

[Kaynak](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/tree/0fb5111f2e118c25d4cc7a303fc10a08b491e536) · [Başlangıç](v177-baslangic.md) · [Kılavuz](studyo-v177.md) · [Windows](windows-v177.md) · [Geri dönüş](release.md) · [v176 canlı doğrulaması](v176-canli.md)

## Ne değişti

Windows kişisel planı, HTTP 200 sonrasında akış içinde bildirilen kota ve izin hatalarında da durur. Yeni model isteği otomatik gönderilmez. Eksik yanıt, sağlayıcının serbest metin hata açıklaması ve teknik kimlikler arayüze taşınmaz. Görev ve kullanım bölümünde duruş nedeni ve bu oturumda gönderilen istek sayısı görünür. Oturum sayacı plan kotası değildir.

Geçici erişim sorunu sırasında bekleyen onay geçersizleşir. Plan modelini doğrula seçeneği yalnız katalog kontrolü yapar. Daha sonra yeni bir iş için tekrar onay gerekir. 320 pikseldeki ek Windows denemesinde doğrudan yeni göreve geçme denemesi zaman aşımına uğradı. Önceki iş hâlâ takip edildiği için sistem ikinci çağrıyı engellemişti. **Aynı çalışmayı getir** ile mevcut durumu kontrol edin. Takibi sonlandırmak istiyorsanız **Takibi bırak** seçin. Bu işlem sunucudaki işi iptal etmez. Denemede takip bırakıldıktan ve yeni önizleme açıkça onaylandıktan sonra beş sentetik uzman çağrısı tamamlandı.

İzin reddi ve kullanım sınırı oturumu durdurur. Yerel çalışma ve önceki kayıtlar kullanılabilir. [Resmî hata rehberi](https://developers.openai.com/siwc/token-sharing-open-source/errors-and-recovery) ve [yanıt akışı](https://developers.openai.com/siwc/token-sharing-open-source/models-and-inference) temel alındı.

## Kanıtlar

- Temiz kurulum npm ci --ignore-scripts ve başlangıçta 842 test. Son npm test çalışmasında 846 geçti, atlanan ve başarısız test yok. npm run check:release 57 dosyayı doğruladı. Sürüm kontrolü sağlayıcıya bağlanmaz.
- Plan testlerinde yedi ayrı erişim duruşu, geçici kota ve hesap kesintileri, yanlış yetki, yenileme kesintisi, iptal, eksik akış ve sahte hata metni denendi. İlk turda rapor takip kodunun test ortamında yeni ayrıştırıcıya ulaşamadığı görüldü. İşlevin kapsamı düzeltildi. Yerel fikir ekranı testi doğru bölümü denetleyecek şekilde güncellendi.
- Edge ve WebKit ile 320, 390 ve 1440 pikselde browser-plan-errors.cjs, browser-work.cjs, browser-requirements.cjs ve browser-stage-coach.cjs çalıştı. Kesinti denemelerinde her iş için tek sentetik model çağrısı yapıldı. Taslağa kısmi yanıt taşınmadı. Yerel fikir çalışması devam etti. Fiziksel telefon kullanılmadı.
- Edge denetimlerinde browser-check.cjs ile 13 panel ve çevrimdışı kabuk, browser-method.cjs ile eski sürüm koruması, browser-sync.cjs ile iki profilde şifreli eşitleme geçti. Hatalı parola, yedekten dönüş, aynı işi yeniden başlatmadan devam, geçersiz veri, ölçüm geçmişi ve paralel değerlendirme sınandı.
- 11 çevrimdışı senaryo arasında tiramisu, ketçap, mayonez ve berrak mor içecek bulunuyor. Windows paketinde pH 3,4, 85 °C, 30 saniye ve 250 kg aktarıldı. Ticari form sorusu korundu. Hunter uzaklığı 5 çıktı. 10 kg kuru madde ve %5 nemle teorik kütle 10,526 kg, ölçülen verim bilinmiyor.
- 449 kaynak dosyası Git ağacıyla ve 113 uygulama dosyası Windows paketindeki karşılıklarıyla eşleşti. Node.js 24.22.3 çalıştırılabilir dosyasının imzası doğrulandı. Üç yeniden başlatma, aynı köken, tek kullanımlık giriş, Host ve Origin kontrolleri geçti. Sentetik kimlik testinde bir imzalı örnek kabul edildi, beş geçersiz örnek reddedildi.
- ZIP’ten çıkarılan uygulamada API ve kişisel plan yolları ayrı, sentetik hesaplarla kontrol edildi. Fikir aktarımı, üretim incelemesi, yedi aşama, pH ve kurutma, kota ve bağlantı kesilmesi kapsandı. Kılavuzda 48 sayfa ve 44 görsel denetlendi.

## Sınırlar ve maliyet

[Canlı uygulama](https://chemlab-pro-zhxr.onrender.com) bu rapor hazırlanırken v176 kullanıyor. v177 geliştirme dalında ve yerel Windows paketinde. Gerçek model çağrısı yapılmadı. API erişimi, hesap uygunluğu, plan kredilerinin kapalı olması ve gerçek maliyet doğrulanmadı. Kullanıcı kimliği yalnız resmî giriş ekranında doğrulanmalıdır. Ücretli hizmet açılmadı. Ek satın alma 0 TL. Üretim veritabanı ve özel arşiv değiştirilmedi. Sonuçlar fabrika kabulü, güvenirlik belgesi veya mevzuat onayı sağlamaz.

## SHA-256

- ChemLab-Pro-v177-Kaynak.zip 601044A89B6D9A75953AB77087A9F70F973B292636184697DA5C71212F603B30
- ChemLab-Pro-v177-Windows.zip 9B5C0521F445EB4498FD2D833B7A918EB9CE373E6F4D1431175FDE6686515598
- ChemLab-Pro-v177.pdf 7E658FC4635B9714E9F6EDF5527BC3D7C3A078FC855A27FC16FABC457CE7CC91
