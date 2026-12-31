# v181 kabul kaydı

Tarih: 31.12.2026. Kapsam: ortak uzman masası, kanıt düzeyi, MCP öneri doğrulama aracı, tablo okunabilirliği.

| Denetim | Sonuç |
|---|---|
| node --test | 930 test: 929 geçti, 1 atlandı (Windows’a özel) |
| npm run check:release | Geçti |
| Tarayıcı senaryoları | 43 senaryo geçti |
| Ortak masa ekranı | 320, 390 ve 1440 piksel, taşma ve düşük karşıtlık yok |

## Düzeltilen hata

- Danışman tablolarında fareyle gelinen satır koyu zemine dönüyor, yazı okunmuyordu. Tarayıcı senaryosuna eklendi.

## Doğrulanmayanlar

- Gerçek Claude ve ChatGPT yanıtı. Bütün model yanıtları sentetiktir, ücretli çağrı yapılmadı.
- Hesap motorunun kural listesinin tamlığı. Uyarı çıkmayan öneri yanlış olabilir.
- Ortak sürümlerin laboratuvar sonucu.
- Windows başlatıcıları, Edge ve Safari.
- ChatGPT hesabında MCP bağlayıcısı.

Özel arşiv, ürün adı veya tedarikçi bilgisi bu kayda ve depoya eklenmedi.
