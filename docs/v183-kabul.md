# v183 kabul kaydı

Tarih: 1.1.2027. Kapsam: yeni reçete tasarım motoru, alternatif ürünler, bilimsel dayanak, yapay zekâya sıfırdan tasarlatma.

| Denetim | Sonuç |
|---|---|
| node --test | 963 test: 962 geçti, 1 atlandı (Windows’a özel) |
| npm run check:release | Geçti |
| Tarayıcı senaryoları | 43 senaryo geçti |
| Sentetik tarama | 874 talep: çökme yok, toplam %100, kırmızı sonuç gösterilmedi |

## Değişenler

- Her pigmentin kendi taşıyıcısı, pH aralığı ve işlem adımı var. Tek şablon kaldırıldı.
- Ton adları (vişne çürüğü, somon, fıstık yeşili gibi) pigment seçimini ve karışım oranını belirler.
- Seçenekler ürüne uygunluğa göre sıralanır: bulanık içecekte O/W, çikolatada kakao yağı, draje parlatmada çikolataya uygun kaplama.
- Her seçenekte doz ve %100 toplamlı ürün denemesi bulunur. Aynı hedef için üç farklı ürün önerilir.
- Claude ve ChatGPT boş sayfadan reçete kurar. Cihazdaki kurallar yalnız uygun olanı gösterir, kalanını nedeniyle reddeder.
- `tasarim_dogrula` MCP aracı eklendi.
- Isıtılamayan E-kodsuz şuruplarda steril filtre önerisi kaldırıldı: yoğun şurup ince filtreden geçmez.

## Düzeltme: makale araması

- Canlı denemede tek dizine bağlı arama yanıt vermedi. Arama artık üç açık dizine aynı anda soruluyor, biri kapalıysa diğerleri yeter.

## Kapsam sınırları

- Hazır bulgular makale özetlerinden derlendi, tam metinler okunmadı.
- Doz, tipik ticari renk gücü varsayımıdır. Lotun renk değeriyle düzeltilmelidir.
- Siyah renkte ve asitli ürünlerin mavi ve yeşilinde E-kodsuz seçenek yok.

## Doğrulanmayanlar

- Gerçek Claude ve ChatGPT tasarımlarının kalitesi ve kabul oranı. Testlerde yanıtlar sentetiktir, ücretli çağrı yapılmadı.
- Reçetelerin ve dozların laboratuvar sonucu.
- Windows başlatıcıları, Edge ve Safari.

Özel arşiv, ürün adı veya tedarikçi bilgisi bu kayda ve depoya eklenmedi.
