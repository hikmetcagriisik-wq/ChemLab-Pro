# ChemLab Pro v169 · Teknik kabul kaydı

[Kaynak](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/tree/26a4ebbf484a74a48b3dc2b80cbc6c708e62803c) · [Başlangıç](v169-baslangic.md) · [Kılavuz](studyo-v169.md) · [Windows](windows-v169.md) · [Geri dönüş](release.md)

## Deney ve operatör

OpenAI önerisinden aktarılan plan, ilk kayıtla ve kaydedilen yeni numuneyle ilişkilendirildi. Deneyi yapan kişi iki hipotez, deney ve durdurma koşulunu aynı yerde görüyor. Bir gözlem ve yorum olmadan karşı deney kaydedilemiyor. Ölçümün hedefe uygunluğu yorumdan bağımsız hesaplanıyor.

Sentetik örnekte ilk pH 3,80 ± 0,05, ikinci pH 3,40 ± 0,05 ve karşılaştırma aralığı 3,30–3,50. Yeni ölçüm ilkinden 0,40 pH birimi düşük. İlk sapma açık kaldı. Operatör yorumunda tek numunenin nedenleri ayırmaya yetmediği belirtildi. İki kayıt çevrimdışı Deney hafızası görünümünde ve şifreli CLPF dönüşünde izlendi. Bu bir fabrika sonucu veya model doğruluk ölçümü değildir.

## Gerçek bağlantı sınırları

[Render durum yanıtı](https://chemlab-pro-zhxr.onrender.com/api/health) ana dal 9ea26f9 ile eşleşti. Hizmet çalışanı HTTP 200 ve chemlab-pro-shell-v162 döndürdü. Sunucuda OpenAI tek etkin sağlayıcı olarak yapılandırılmış. Uzman planı, paralel değerlendirme ve arşiv yapılandırması açık görünüyor. Bu bildirim sadece ayarların göstergesidir. Erişim anahtarı isteyen durum sorgusu çalıştırılmadı. Gerçek model, kota, bakiye ve şirket arşivi içerikleri sınanmadı. Şirket verisi kullanılmadı.

[OpenAI giriş belgesi](https://developers.openai.com/siwc/quickstart) plan kullanım iznini kimlik girişinden ayrı tanımlıyor. [Kullanım koşulları](https://openai.com/policies/sign-in-with-chatgpt-terms/) ve kullanıcıya ait ek kredi ayarı doğrulanmadan kişisel plan etkin sayılmadı. Bu çalışmada yeni satın alma ve gerçek model API gideri 0 TL. Codex çalışma kredileri bu tutara dahil değildir.

## Kontroller

- npm ci --ignore-scripts sonrası başlangıçta 804 test geçti. Son npm test çalışmasında 809 test geçti. Hata, iptal ve atlama yok. npm run check:release 53 dosyayı doğruladı.
- test/investigation.test.js beş testle yön, temas, belirsizlik, lot, yöntem, yanlış sürüm, dayanak kaybı, yedek birleştirme ve özel yorumların istek dışında kalmasını sınadı.
- browser-check 320, 390 ve 1440 pikselde 13 paneli ve çevrimdışı çalışmayı doğruladı. browser-sync iki ayrı profilde şifreli veriyi ve çakışma birleştirmeyi, browser-method taslak ve sürüm korumasını sınadı.
- Edge ve mobil WebKit üzerinde 320 ve 390 pikselde sentetik kurutma incelemesi, pH takibi, değişen sıralamada doğru pilotun korunması, yorum değişikliğinden sonra yeniden kontrol, iki tema, geçmiş ve şifreli yedek geçti. 1440 pikselde eski yanıt reddedildi. Bunlar fiziksel telefon testi değildir.
- İnceleme başına dört uzman ve bir sentez simüle edildi. İki incelemeden sonra kayıt, kıyaslama ve yedek okuma ek çağrıya neden olmadı. Gerçek sağlayıcı bağlantısı hakkında sonuç çıkarılamaz.
- Windows paketindeki Node.js 24.22.3 imzası ve üç tekrar açılışı kontrol edildi. Yerel kılavuz oturum dışından ve farklı kökenden açılamadı. Kaynakta Markdown, pakette PDF dosya içeriğiyle eşleşti. 40 sayfa ve 36 görsel için taşma kontrolü yapıldı.
- Kaynak ZIP içindeki 396 dosya Git ile, Windows paketine alınan 109 uygulama dosyası kaynak ZIP ile eşleşti. Beklenmedik uygulama dosyası bulunmadı.
- Depodaki 32 browser-*.cjs betiği Edge üzerinde geçti. Ek WebKit kontrolleri 11 yerel ürün senaryosu, karar, kurutma, deneme geçmişi ve ölçüm yolunu kapsadı. Paket üzerinde kişisel plan ve API ayrı ayrı sentetik yanıtlarla sınandı. İmzalı sentetik kimlik testinde bir geçerli örnek kabul edildi ve beş geçersiz örnek reddedildi.
- Windows paketiyle Hunter Lab (50, −2, −4) ve (50, 1, 0) uzaklığı 5 oldu. 10 kg kuru madde ve %5 hedef nem için 10,526 kg teorik toz ve bilinmeyen gerçek verim doğrulandı. Berrak mor içecek girdisinde 250 kg, pH 3,4, 85 °C ve 30 sn okundu. Renk uyarısı ve eksik ticari form sorusu doğrulandı.

## Açık konular

Kurutma denemesi CLP proje yedeğinde, pilot ölçümü ve yorum CLPF tesis yedeğinde saklanır. Kurutma bağlantısı numarayla gösterilir. İki yedeğin kendiliğinden birlikte geri yüklenmesi veya denemenin iki yedek arasında otomatik doğrulanması sağlanmadı. Fiziksel ürün doğrulaması, yetkili üretim kararı ve model performansı için gerçek çalışma verisi gerekir. Ana dal, mevcut canlı dağıtım ve üretim veritabanı değişmedi. v162 yayın onayı v169 için kullanılmadı.

## SHA-256

- ChemLab-Pro-v169-Kaynak.zip AF9E1009A954E3790EF6135DBA914DE8AD26180AF444B43C6FB104A027F271C1
- ChemLab-Pro-v169-Windows.zip D9A5E3F8CC6A5C61EA5195B32AAB1C015CDEE151FBE07086E2F155381CA17C23
- ChemLab-Pro-v169.pdf 1FBD26E1C06ECC5763014F64F7B99BE0122CFE7BBE5392F9C342C98FB2155E88
