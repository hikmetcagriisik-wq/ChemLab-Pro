# ChemLab Pro v173.1 · Okunabilirlik denetimi

[Canlıya alınan v173](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/tree/021139cbb3c7f6b0801695277fc98cc2c6b96269) · [Düzeltme](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/tree/5f2496e6f2d403fa626e3b10aa7ca4acea02ba44) · [v173 kabul raporu](v173-kabul.md)

## Gözlem ve değişiklik

Açık temada işlem sırası ve seçili reçete başlıkları eski koyu temanın rengini koruyordu. İki metnin kontrastı yaklaşık 1,03 düzeyindeydi. Başlıklar artık etkin temanın kendi bölümündeki rengi kullanır. Çevrimdışı kabuğun sürümü güncellendi. Ürün verileri, hesap motorları, sağlayıcı yapılandırması ve kimlik denetimi değişmedi.

## Görüntü kontrolleri

Edge ve mobil WebKit ile sentetik 250 kg pilot açıldı. Her iki temada 320, 390 ve 1440 pikselde görünürlük, yatay taşma ve hesaplanan renkler denetlendi. Aşağıdaki oranlar yalnızca sınanan metinler içindir.

| Metin | Açık | Koyu |
|---|---:|---:|
| Aşama başlığı | 13,01 | 16,62 |
| Seçili reçete | 5,96 | 6,99 |
| Proses kontrolü | 12,40 | 15,82 |

WebKit denetimi ilk sürümünde ekran dışındaki tüm animasyonları beklediği için ilerlemedi. Test yalnız ölçülen metinlerin renk geçişlerini sonlandıracak şekilde daraltıldı. Uygulama animasyonları değişmedi.

## Paket ve regresyon

Windows paketinde 113 uygulama dosyası kaynakla aynı. Kaynak arşivinin 425 dosyası Git ile karşılaştırıldı. Paket açılışı, oturum güvenliği, çevrimdışı pilot, 250 kg aktarım, üç boyutta Windows API onayı ve sınırları, HunterLab uzaklığı ve kurutma kontrolü geçti. Model yanıtları sentetiktir. Ana kılavuz v173 sürümüyle ortaktır.

Node.js 20.20.2, 24.22.3 ve 26.15.1 ile Windows ortamında 827 test geçti. Atlanan ve başarısız test yok. Sürüm ve erişim kontrolü 57 dosyada geçti. Canlı v173 kaynak arşivi ayrıca 20 ve 26 ile iki ayrı klasörde temiz kurulumdan sonra 827 testi ve sürüm kontrolünü geçti. Bunlar GitHub Actions çalışması değildir. Rapor yazılırken üç GitHub çalışması sıradaydı. [İş akışları](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions)

## SHA-256

- ChemLab-Pro-v173.1-Kaynak.zip 4AD7F3472377E7D1A166B0F5DC0F1EF7AA0E792B0BEC225430750C3F4D4E4F86
- ChemLab-Pro-v173.1-Windows.zip 58C37100C9C6EEE48B8253FE0129B122B8C83AB7281703A29BA1D5B244AE96C6
