# ChemLab Pro v173 · Kabul raporu

[Kaynak](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/tree/021139cbb3c7f6b0801695277fc98cc2c6b96269) · [Başlangıç incelemesi](v173-baslangic.md) · [Kılavuz](studyo-v173.md) · [Windows paketi](windows-v173.md) · [Kurulum ve geri dönüş](release.md)

## Ne değişti?

Stüdyodaki **OpenAI · Görev ve kullanım** bölümünü açın. Fikir ve proses incelemesi, yeni ürün ve revizyon için mevcut uzman önizlemesiyle hesaplanan üst sınırlar görünür. Görev onayından önce son kapsamı okuyun. Paylaşılan sunucunun toplamları kişinin bütçesini göstermez.

Windows'ta kişisel plan oturumunda **Plan modelini doğrula** yalnız katalog bilgisini yeniler. Bu işlem reçete, istem veya model yanıtı göndermez. Model kontrolü, yanıtın tamamlanması ve teknik doğrulama ayrı gösterilir. Önceki bir listeleme yeni göreve yetki vermez. API erişimi kişisel planın yerini otomatik almaz. Plan kontrolü Render üzerinde kullanılamaz.

## Yerel sonuçlar

- Temiz kurulumda 822 başlangıç testi geçti. Son iki tam çalıştırmada 827 test geçti, atlanan veya başarısız test yok. Sürüm denetiminde 57 dosya doğrulandı.
- Yerel kabul listesindeki 55 denetim geçti. Proses senaryosu ilk paralel çalıştırmada sayfa yükleme zaman aşımına uğradı. Diğer tarayıcı denetimleri bittikten sonra aynı süreyle tek başına geçti.
- İki profil, çevrimdışı kayıt, mobil WebKit, Edge, 320, 390 ve 1440 piksel, Windows paketi, şifreli eşitleme, kesinti sonrası kurtarma, eski yanıtın reddi, yedek ve geri alma sınandı. Fiziksel telefon kullanılmadı.
- E150A için üç rota, berrak mor içecek, W/O ve O/W, kolon ekstraksiyonu, sprey beslemesi, çeşni, tiramisu, ketçap, mayonez ve E kodsuz parlatıcı yerel kabul senaryoları çalıştı. Bunlar fabrika validasyonu değildir.
- Pakette HunterLab uzaklığı 5, teorik toz 10,526 kg, ölçülmeyen verim boş. Mor içecekte 250 kg, pH 3,4, 85 °C ve 30 saniye korundu. Ticari form eksik ve renk riski var.
- 423 kaynak dosyası kontrol edildi. Paket kapsamındaki 113 dosya aynı. Paket içinde imzası doğrulanmış Node.js 24.22.3 kullanıldı. Türkçe PDF'nin 44 sayfası ve 40 görseli yükleme ve sayfa sınırları açısından kontrol edildi.

## Sentetik denemeler

Plan ve API oturumlarında fikir geliştirme onayı beş sentetik yanıt üretti. Toplam 105 girdi ve 25 çıktı tokenı görüldü. 17 çağrılık örnek oturumda 12 kaldı. 13 çağrılık yeni ürün ve 12 çağrılık revizyon farklı işaretlendi. Katalog sorgusu model sayacını artırmadı. Modelin kaldırılması, 401, 403, 429 ve geçici erişim sorunu, oturum sonlandırma ve ek ücretli yola geçmeme kontrol edildi. İmzalı sentetik kimlik denetiminde bir geçerli ve beş geçersiz örnek beklenen sonucu verdi.

## Canlı dağıtım

Kullanıcı onayının ardından main dalı 021139cbb3c7f6b0801695277fc98cc2c6b96269 sürümüne ilerletildi. [Mevcut Render hizmeti](https://chemlab-pro-zhxr.onrender.com) dep-dcqnk54s728c73anqlgg dağıtımını 2026-12-30T21:39:55.722593Z tarihinde canlı duruma getirdi. Yeni hizmet başlatılmadı. Sağlık yanıtında beklenen Git kimliği görüldü. Canlı dosya ve erişim kontrolü 57 dosyada geçti. Yetkisiz kullanım, katalog, uzman önizleme, devam ve yanıt kontrolleri 401 döndü. Kişisel plan bu ortamda kapalı. İlk incelemede dağıtım sonrasında hata düzeyinde günlük kaydı görülmedi.

Canlı siteden yüklenen uygulamada 11 ürün senaryosu, anonim fikir girişi, arşiv karşılaştırma örneği, proses geçmişi, 250 kg pilot ve yedi aşamanın danışmanı sınandı. Test öncelikle yalnız sağlık sorgusuna izin verdiği için mevcut kişisel mod durum okumasını engelledi. Bu yolun ortak sunucuda kapalı olduğunu doğruladıktan sonra yalnız durum okumalarına izin verilerek tekrarlandı. Harcama sınırı ve model denemelerinde canlı arayüz izole yerel yanıtlara bağlandı. Üretim kaydı yazılmadı.

## Açık doğrulamalar

- Canlı yapılandırma OpenAI ve arşiv erişimi için hazır görünüyor. Gerçek yanıt, plan izinleri, ek kredi, API bakiyesi, bütün arşivin kapsamı ve ölçüm sonuçlarının endüstriyel uygunluğu doğrulanmadı. Gemini kapalı. Bu çalışma için ek satın alma 0 TL. Sağlayıcı tüketimi veya bakiye hakkında tutar beyan edilmiyor.
- [GitHub Actions](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions) çalışmaları rapor hazırlanırken sıradaydı. Yerel testler GitHub sonucu olarak sayılmadı.
- Açık temada işlem sırası ve seçili reçete başlığının düşük kontrastı yayın sonrası görsel kontrolde bulundu. Bu rapora bağlı paket ve commit takip düzeltmesini içermez.

## SHA-256

- ChemLab-Pro-v173-Kaynak.zip 7F260DDA2BDB828DB75A7BE0A3DB9DFE7C5117BE40EE175FD005039D680F2A00
- ChemLab-Pro-v173-Windows.zip 95C1954C09073EEEE62113FB0E898B5BA257A60DDAD3900AC8C8DCDC69CF0EF8
- ChemLab-Pro-v173.pdf E906A0B294386EDB555C15AFD615D67707EF84D21217CB3FAF6EC8F15AF521B0
