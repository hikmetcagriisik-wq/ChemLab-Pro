# v182 kabul kaydı

Tarih: 1.1.2027. Kapsam: çift motor, değerlendirme kartı, otomatik düzeltme, çoklu ve E-kodsuz seçenekler, canlı masa, gruplu menü.

| Denetim | Sonuç |
|---|---|
| node --test | 947 test: 946 geçti, 1 atlandı (Windows’a özel) |
| npm run check:release | Geçti |
| Tarayıcı senaryoları | 43 senaryo geçti |
| Sentetik tarama | 3.780 talep: çökme yok, toplam %100, kırmızı sonuç gösterilmedi, her talepte en az üç seçenek |
| Pilot reçeteleri | 278 yerel pilot reçetesi puanlandı, kırmızı sonuç yok |

## Düzeltme: masaya bağlanamama

- Masa artık bağlayıcı olmadan da sıra sıra ilerliyor.
- Oturum açma keşif adresleri (`/.well-known/*`) web sayfası yerine 404 JSON döndürüyor.

## Kapsam sınırları

- Siyah renkte ve gazoz, yoğurt, mayonez gibi asitli ürünlerin mavi ve yeşil taleplerinde E-kodsuz seçenek yok. Uygulama bunu yazar.
- Ekstraksiyon şarjı pilotta puanlanmaz, puan hat hesabında verilir.
- Katalogda tanınmayan hammaddesi %10’u aşan reçeteye puan verilmez.

## Doğrulanmayanlar

- Gerçek Claude ve ChatGPT uygulamalarının aynı masada yazışması. Testlerde yanıtlar sentetiktir, ücretli çağrı yapılmadı.
- ChatGPT hesabında MCP bağlayıcısı ve yazma onayı ekranı.
- Kural listesinin tamlığı ve reçetelerin laboratuvar sonucu.
- Windows başlatıcıları, Edge ve Safari.

Özel arşiv, ürün adı veya tedarikçi bilgisi bu kayda ve depoya eklenmedi.
