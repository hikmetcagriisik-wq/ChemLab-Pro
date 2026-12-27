# ChemLab Pro v147 · deney hafızası

[Canlı uygulama](https://chemlab-pro-zhxr.onrender.com/) · [Kaynak 0914310](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/tree/0914310cd2bb926ca6ffcd7de1b3372e8c78a718) · [Başlangıç](v147-baslangic.md) · [Kılavuz](studyo-v147.md) · [Windows](windows-v147.md)

## Yeni davranış

İlk sapma, kontrol, tekrar ölçümü ve insan incelemesi birbirine bağlı kaydedilir. İlk sonuç kaybolmaz. Stüdyoda **Deney hafızası** üzerinden numune veya proje aranabilir. Açık sapmalı pilot otomatik seçimden ayrılır. Aynı teknik öncelikteki diğer uygun adaylar incelenir. Uygun aday kalmadığında koşullar gevşetilmez.

**Sentetik örnek** için berrak mor içecek, pH 3,4, 85 °C, 30 sn ve 250 kg talebi kullanıldı. Deneme sınırları yalnız bu örneğe aittir.

| İşlem | Uygulamadaki sonuç |
|---|---|
| İlk ölçüm 3,80 ± 0,05 | 3,75–3,85 aralığı 3,30–3,50 dışında kaldı. İlk tasarım incelemeye ayrıldı. |
| Aynı istek | İkinci uygun aday açıldı. İlk adayın elle prosese aktarımı durduruldu. |
| Yeni numune 3,42 ± 0,05 | 3,37–3,47 aralık içinde kaldı. Tekrar kendi başına kısıtı kaldırmadı. |
| İnceleme | Reddedilen onay kalıcı değişiklik yapmadı. Rumuz ve gerekçeyle kaydedilen karar eski sekmeden değiştirilemedi. |
| İlk ölçümlerin durumu | İlk sonuç 0/1 ve ayrı bir tekrar olarak kaldı. Yeni olumlu ölçüm ilk sapmayı örtmedi. |
| Yeniden açma | Kısıt geri geldi. Önceki ölçüm ve kararlar şifreli .clpf dosyasında korundu. |

## Doğrulama

- f99b638 kayıt bağlantıları, bd740d3 ekranlar ve aktarım denetimleri, 0914310 kurallar, testler ve yayın kılavuzu. Başlangıçta temiz kurulumda 634 test geçti. Son durumda 641 Node testi geçti. Hata veya atlama yok. 16 Edge programı geçti. [Test matrisi](../TEST_MATRIX.md) ayrıntıları içerir.
- İlk mobil görünümde ölçüm değerleri soluk kaldı. Açık tema düzeltildi, ölçüm metni ve yerleşim 320, 390, 1440 pikselde sınandı. İkinci sekmenin eski kararı, onay iptali, değişen sınır, eksik belirsizlik, çakışan yedek, tekrar ve çevrimdışı kullanım test edildi. Raporlama ve proje geçmişi korundu.
- Sentetik uzman yanıtıyla pilota geçen fikirde yeni sapma kaydedildi. Aynı model önerisi tekrar gelince yerel aktarım gösterilmedi. Numune ve lot rumuzları test sağlayıcısına gönderilmedi.
- Kök ve desktop için sertifika denetimi açıkken npm audit --omit=dev bilinen açık bildirmedi. Windows x64 paketindeki Node 24.22.3 imzası, yerel tarayıcı, üç hızlı yeniden başlatma, oturum sınırları ve 250 kg pilot doğrulandı. Kaynak ZIP 244/244 dosyada Git ile, Windows 87/87 uygulama dosyasında kaynak ZIP ile eşleşti. 17 sayfalık kılavuzda 14 görsel ve sayfa sınırları denetlendi.
- Kaynak ZIP SHA-256 değeri EF5071A9A5125FF7BAB7E2C0414E985B4B50190CC8DEB13988882AA084C357B1.
- Windows ZIP SHA-256 değeri 1DF05FE51C1583BABB69BBFB68D4F2CD445CFF4B051D43581F36DB6F362475E1.
- Mevcut Render hizmetinde dep-dcomfi0m7kps739lpbgg yayını doğrulandı. Sürüm kimliği ve 42 dosya eşleşti. 11 ürün senaryosu, deney takibi, ölçümler, cihaz ve lot, arşiv özeti, Excel, iki profil, renk ve yedek senaryoları canlı web arayüzünde sentetik verilerle çalıştı. Yeni deneyde bağlantı kapatıldıktan sonra tekrar ve karar adımları üç genişlikte de geçti. Aynı arşiv, renk ve deney kontrolleri açılmış Windows paketinde de geçti. Sağlık yanıtında OpenAI tek sağlayıcı, uzmanlar ve şirket arşivi yapılandırılmış göründü.
- [GitHub CI](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52160276753), [Node](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52160276835) ve [canlı erişim denetimi](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52160276867/job/161291334926) geçti. Günlükte kimliksiz isteğin HTTP 401 aldığı ve gerçek sağlayıcı isteklerinin atlandığı doğrulandı.

## Bilinen sınırlar

- Gerçek OpenAI üretimi bu kabulde doğrulanmadı. [Önceki gerçek yanıt](v140-kabul.md) HTTP 429 api_key_spend_limit_exceeded idi. Harcama sınırı değişikliği teyit edilmedi. Yeni bir sağlayıcı isteği, hesap açma, ödeme, abonelik veya otomatik yükleme başlatılmadı. API bakiyesi, ilerideki ücret ve geliştirme kredisi tüketimi bilinmiyor. Kişisel ChatGPT hesabı bağlı değil.
- Deney defteri bu tarayıcı profiline aittir. Rumuz elektronik imza sağlamaz. Eşzamanlı ekip işlemleri için merkezi, yetkili laboratuvar denetim izi yerine geçmez. Kişiler ayrı cihaz profilleri kullanmalıdır. Ölçümler, işlem koşulları ve sınırlar yetkili laboratuvar tarafından doğrulanmalıdır. Farklı reçete, yöntem veya ölçekte sonuç genellenmez.
- 413 özel reçetenin birebir kapsamı, gerçek fiziksel cihaz ve saha kabulü, harici sağlayıcıların gerçek çıktıları ve farklı tesis koşullarında doğrulama açıktır.
- [Geri dönüş](release.md) için önce .clpf, .clav ve proje yedeklerini ayrı saklayın. v146 yeni incelemeyi yorumlayamaz. Dönüş gerekiyorsa aynı hizmette 54533b3 sürümünü kullanın ve v147 yedeğini eski sürümde değiştirmeyin. Yeni veritabanı şeması, üretim kaydı veya ikinci canlı uygulama oluşturulmadı.
