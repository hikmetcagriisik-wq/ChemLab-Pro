# v180 kabul kaydı

Tarih: 31.12.2026. Kapsam: danışman, kolon hattı, hammadde kataloğu, sekme doldurma, tek çağrılık AI sorusu, isteğe bağlı Claude, MCP uç noktası, token hatası.

| Denetim | Sonuç |
|---|---|
| node --test | 916 test: 915 geçti, 1 atlandı (Windows’a özel) |
| npm run check:release | Geçti |
| Tarayıcı senaryoları | 43 senaryo geçti (yeni: browser-mentor) |
| Danışman ekranı | 320, 390 ve 1440 piksel, taşma ve düşük karşıtlık yok |

## Bu sürümde bulunan ve düzeltilen hatalar

- Bilinmeyen her sağlayıcı hatası “bağlantı kurulamadı” olarak gösteriliyordu.
- Dakikalık token sınırı 15 dakikalık genel bekleme başlatıyordu.
- Taslakta kristal pigmentler yağda çözelti olarak adlandırılmıştı.
- Taslakta asitli içecekte antosiyanin moru yüksek uyum alıyordu.
- Taslakta ters akımlı kolonun çözücüsü ekstraksiyon sekmesinde kademe sayısıyla çarpılıyordu.
- Reçete denetimi bazı benzer adları yanlış maddeyle eşliyordu.

## Yayın sonrası düzeltme

- MCP `tasarla` aracının bir girdi adında Türkçe harf vardı. Claude aracı bu yüzden yüklemiyordu. Ad `secenek` oldu, bütün araç ve girdi adları teste bağlandı. Diğer altı araç gerçek Claude bağlayıcısında yüklendi.
- Pancar kolonunda ultrafiltrasyonun pigmenti tuttuğu yazıyordu. Betanin küçük moleküldür ve geçer. Durultma ile nanofiltrasyon adımı ayrıldı, fikosiyanin adımı ayrı yazıldı.

## Doğrulanmayanlar

- Gerçek OpenAI ve Claude yanıtı. Testlerde sentetik yanıt kullanıldı, ücretli çağrı yapılmadı.
- ChatGPT hesabında MCP bağlayıcısının eklenmesi.
- Windows başlatıcıları, Edge ve Safari.
- Danışman oranlarının laboratuvar sonucu. Hepsi başlangıç denemesidir.
- Katalogdaki AB etiketlerinin her kategori ve doz için karşılığı.

Özel arşiv, ürün adı veya tedarikçi bilgisi bu kayda ve depoya eklenmedi.
