# ChemLab Pro v170 · Bağlı deney yedeği

[Kaynak](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/tree/a4581eb9db7dc6dc87e8b0a343c59adeca2aba26) · [Başlangıç](v170-baslangic.md) · [Kılavuz](studyo-v170.md) · [Windows](windows-v170.md) · [Yayın ve geri dönüş](release.md)

## Operatör açısından değişiklik

Deney hafızasında **Deneyleri projeleriyle yedekle** seçeneğini açın. En az 12 karakterlik bir parola girip .clpb dosyasını alın. Dosya tesis defterinin tamamını ve karşı deneylerin dayandığı kurutma projelerinin tüm geçmişini içerir. Lot ve maliyet bilgilerini içerebilir. İlgisiz projeleri ve şirket arşivini ayrıca koruyun.

Başka bir tarayıcı profilinde parolayı girin, **Yedeği incele** ile dosyayı seçin ve listelenen kapsamı kontrol edin. **Onayla ve birleştir** öncesinde kalıcı değişiklik yapılmaz. **Karşı deney sonuçları → Kurutma kaydını aç** başlangıçtaki ölçümü proje geçmişinde işaretler.

## Veri sınırları

- Yeni kayıtlarda proje ve numune kimliği, ölçüm olayı ve numune içeriğinin özetiyle karşılaştırılır. Aynı bulgu kodunun farklı bir cihaz veya numunede üretilmesi yeterli değildir. Eski kaydın ilk içeriği bilinmiyorsa bu durum gösterilir.
- Ölçüm kaynağı, laboratuvar deneyi ve operatör yorumu birbirine bağlanır. Bu işlem bir fiziksel uygunluk veya üretim onayı vermez. Model eğitimi yapmaz.
- .clpb dosyası 8 MiB sınırına tabidir. Kurutmaya bağlı deney yoksa CLP ve CLPF yollarını kullanın. Yeni tip bağlantı içeren tesis defteri eski sürümde açılamayabilir. Geçiş öncesi yedekleri koruyun.
- Proje deposu ile tesis defteri farklı tarayıcı depolarıdır. İkinci yazım başarısız olursa birinci adım korunur ve aynı dosyadan eksikler tamamlanabilir. Çoklu cihaz eşitlemesi için bu dosyanın güvenli şekilde taşınması gerekir.

## Test bulguları

- Başlangıçta npm ci --ignore-scripts ile temiz kurulum yapıldı. 809 test ve 53 dosyalık sürüm kontrolü geçti. Yeni beş birim testinde bağlı kayıtlar, yanlış parola, eski sürüm, yedek bütünlüğü, projelerin ayrılması ve çakışmalar sınandı.
- İlk 814 testlik koşu geçti. Sonraki bir paralel koşuda test/expert-journal.test.js içindeki sonlandırılmış işlem senaryosu ECONNRESET üretti. Test istemcisi her çağrıda ayrı yerel bağlantı kullanacak şekilde değiştirildi. İşlem kesintisi grubu arka arkaya dört kez ve son npm test koşusunda geçti. Son durumda 814 test geçti, atlama, iptal ve hata yok. npm run check:release 54 dosyayı doğruladı. Uygulamaya yeniden deneme eklenmedi.
- Edge ve WebKit üzerinde 320, 390 ve 1440 pikselde iki izole profil arasında şifreli dosya aktarımı sınandı. Yanlış parola, onay iptali, değişmiş defter, çevrimdışı inceleme, ilk kaydı bulma ve tekrar yüklemede mükerrerlik engeli geçti. 390 pikselde tesis yazımına yapay kota hatası verildi. Bir proje ve sıfır deney kaldığı görüldü. Aynı dosyadan tekrar yüklemede bir proje ve bir deneye ulaşıldı.
- browser-check 13 panel ve çevrimdışı önbelleği, browser-method çalışma sürümlerini ve browser-sync iki profilde şifreli eşitlemeyi doğruladı. Gerçek telefon kullanılmadı.
- API ve kişisel oturum simülasyonunda 320 ve 390 pikselde kurutma incelemesi ile başlayan iki deneyden ilk olay açıldı. 1440 pikselde değiştirilmiş kayıtla eski yanıt engellendi. İnceleme başına beş model çağrısı simüle edildi. Yedek ve bağlantı incelemesi ek model isteği üretmedi.
- Pakette Hunter Lab uzaklığı 5 bulundu. 10 kg kuru madde ve %5 hedef nem için teorik kütle 10,526 kg çıktı. Gerçek verim bilinmiyor. Berrak mor içecek örneğinde 250 kg, 3,4 pH, 85 °C ve 30 sn doğrulandı. Ticari form sorusu ve renk uyarısı alındı.
- Depodaki 33 browser-*.cjs betiği Edge üzerinde geçti. Ek WebKit denetimlerinde 11 çevrimdışı senaryo, kararlar, ölçüm aktarımı, kurutma, numune ve bağlı dosya kontrolleri geçti. Windows paketindeki dosyalarla bağlı yedek ve iki ayrı model yolu tekrar sınandı.
- Paket Node.js 24.22.3 imza kontrolü, yerel açılış, üç yeniden başlatma, Host, Origin, oturum ve kılavuz erişim kontrollerinden geçti. İmzalı sentetik kimlik örneklerinden biri kabul edildi, beşi reddedildi. 403 kaynak dosyası Git ile ve paketteki 110 uygulama dosyası kaynak arşiviyle eşleşti. PDF için 41 sayfa ve 37 görselde taşma kontrolü yapıldı.

## Yayın ve maliyet

[Mevcut Render hizmeti](https://chemlab-pro-zhxr.onrender.com/) 9ea26f9 üzerinde canlı. HTTP 200 ve chemlab-pro-shell-v162 doğrulandı. [Durum yanıtı](https://chemlab-pro-zhxr.onrender.com/api/health) OpenAI, uzmanlar, paralel değerlendirme ve arşiv yapılandırmasını bildiriyor. Gerçek model erişimi, hesap izni, kredi ayarı, şirket arşivinin içeriği ve fiziksel tesis performansı doğrulanmadı. Bu sürümde denemeler sentetik verilerle yapıldı. Yeni servis veya API satın alma gideri 0 TL. Codex çalışma kredileri bu tutara dahil değil.

v170 geliştirme dalında ve yerel Windows paketinde. Ana dal, canlı dağıtım ve üretim veritabanı değiştirilmedi. Önceki v162 yayın onayı v170 için kullanılmadı.

## SHA-256

- ChemLab-Pro-v170-Kaynak.zip 0E8B52CF17844684C6CB29FC0694019E2C1FE8AEA5B93190084A4FF20243B996
- ChemLab-Pro-v170-Windows.zip A08995F5BB02C88484BC66ACE763A862BDCC62D30A895C37494508A8C7194C6F
- ChemLab-Pro-v170.pdf 0C0741C4437196F4991B9E436B66A79ECA575D0F3C9B28F2B42765E553603B42
