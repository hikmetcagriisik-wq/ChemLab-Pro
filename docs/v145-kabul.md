# ChemLab Pro v145 · yayın ve kabul kaydı

[Canlı uygulama](https://chemlab-pro-zhxr.onrender.com/) · [Kaynak 49299cf](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/tree/49299cf356e2e5ded5ce42404bacff577bbc4128) · [Kullanım kılavuzu](studyo-v145.md) · [Windows](windows-v145.md) · [Uzman kotası ve devam şartları](specialist-agents.md)

## Ne değişti?

v144 sunucuda süren işin takibini ve cihazda korunan notlardan yerel taslağı destekliyordu. Geçici hata ile durmuş bir işte model tekrarlarının önüne geçmek için v145 tamamlanan teknik adımları aynı göreve bağlar.

1. **Yarım kalan raporu getir** düğmesi bir durum sorgusu yapar. Özetlerde tamamlanmış uzman notları, ön adaylar ve kaynaklar sayılır.
2. **Eksik aşamadan devam et** uygun bir kesintide görünür. Hedefleri ve son aşamayı okuyun. Bu bir defalık işlem ek API maliyeti doğurabilir. Ek çağrı üst sınırı onaydan önce görünür. İlk girişimin ücret durumu bilinmeyebilir.
3. **Devam iznini kaldır** sunucudaki hakkı iptal eder. **Takibi bırak** yalnız o cihazın biletini bırakır. Ara notlarla yerel pilot ayrı açılabilir.
4. Kimlik, kota, sürüm veya model sorunu varsa yeni işlem başlatmayın. Yetkili erişim ve güncel projeyle çalışın. Başka oturumun veya değiştirilmiş işin sonucu uygulanmaz.

## Deneme kanıtları

- ed0af45 sunucu kaydı ve devam mantığı, 62c68ff arayüz ve denetimler, 49299cf kullanıcı ve kurulum belgeleri. GitHub main üzerinden mevcut Render hizmeti güncellendi. Yeni servis, ödeme, abonelik veya üretim veritabanı değişikliği yok.
- Kök ve desktop dizinlerinde temiz kurulumdan sonra 630 Node testi geçti. Hata ve atlama yok. İlk turda yinelenen panel ara kaydı saptanıp düzeltildi. Son turda 14 Edge programı geçti. Ayrıntılar [test matrisinde](../TEST_MATRIX.md).
- **Sentetik OpenAI** ile üçüncü panelde HTTP 503 oluşturuldu. İki panel korundu. Bir defalık devam onayından sonra eksik iki panel ve sentez çalıştı. Tek araştırma, ilk girişimde üç çağrı ve devamda üç çağrı kaydedildi. Sonuç 250 kg, pH 3,4, 85 °C ve 30 sn hedefleriyle yerel pilota aktarıldı. Ek çağrı yapılmadan fikri açma, reddetme, oturum değişikliği, çift tıklama ve izni geri alma sınandı.
- **Üretim denetimi** için beş sentetik tasarım hazırlanıp son inceleme kesildi. Aynı kayıtlar üzerinden yalnız teknik denetim yenilendi. Tasarımlar ikinci kez üretilmedi. Teknik duruş senaryosunda tarif çıkmadı. Yetki ve kota hatalarında devam izni verilmedi.
- **İşlem kesintisi** sınamasında iki panel tamamlanınca test sunucusu sonlandırıldı. Geçici dizindeki şifreli kayıtla yeniden açıldı. Son çağrı belirsiz gösterildi. Onaydan önce yeni model çağrısı olmadı. Bunlar test sürecidir. Mevcut Render hizmetinde tek örnek görünüyor ve kalıcı disk doğrulanamadı. Bellek kaybolursa tarayıcıda son korunan ara notlar kullanılabilir. Ücretli disk eklenmedi.
- **Canlı denetim** sürüm kimliği, erişim koruması ve 41 dosya doğrulandı. Devam yoluna kimliksiz boş istek HTTP 401 aldı. 11 yerel ürün senaryosu ve arşiv, renk, fikirden pilota geçiş, deney kaydı, ekipman, lot ve yedek kontrolleri gerçek web arayüzünde sentetik verilerle çalıştı. Genişlikler 320, 390 ve 1440 piksel.
- [GitHub CI](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52123331918), [Node](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52123331963) ve [erişim kontrolü](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52123332002/job/161173028846) geçti. Erişim günlüğünde gerçek model çağrısının atlandığı doğrulandı.
- **Windows** ZIP açılarak Node imzası, yerel oturum, tek kullanımlık giriş, Host ve Origin sınırı, yeniden başlatma, pilot, arşiv denetimi ve üç genişlikte renk denemesi doğrulandı. Uygulama içindeki 86/86 dosya kaynak ZIP ile, 231/231 kaynak dosyası Git ile eşleşti. PDF 15 sayfa. 12 ekran görseli yüklendi ve sayfa sınırları denetlendi.
- Windows ZIP SHA-256 değeri 87427BC2B8339ED8EDF0A44373B9BB30F5180403F551ED35BBBE88D4F0D29ADF. Kaynak ZIP SHA-256 değeri 8BD81C5DEE42C33EB20C9B60DA5D1CB6EC66A3B1ADDA9A05AB9FD364A3A61349.

## Açık sınırlamalar ve geri dönüş

OpenAI tek etkin sağlayıcı olarak yapılandırıldı. [En son gerçek istek](v140-kabul.md) HTTP 429 api_key_spend_limit_exceeded ile durdu. Sınır değişikliği doğrulanmadı. Yeni gerçek çağrı ve satın alma yapılmadı. Kalan API bütçesi ve sonraki işlemlerin maliyeti bilinmiyor. Kişisel ChatGPT planı bağlı değil. Gerçek model üretimi, uzman doğruluğu, gerçek fabrika ve fiziksel iOS kabulü ile 413 özel reçetenin birebir kapsamı açık. npm audit sertifika tarihi sorunu nedeniyle tamamlanamadı. Sertifika denetimi kapatılmadı.

Şifreli tesis yedeğini, proje yedeğini ve özel arşiv yedeğini ayrı saklayın. Boş profilde içe aktarmayı doğrulayın. Bekleyen işleri ve ara notları koruyun. [Yetkili geri dönüş](release.md) önceki 17337cc sürümüne aynı hizmette yapılabilir. Bu sürüm yeni devam iznini kullanmaz. Site verilerini silmeyin.
