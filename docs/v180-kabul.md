# v180 kabul kaydı

Tarih: 31.12.2026. Kapsam: danışman, kolon hattı, hammadde kataloğu, sekme doldurma, tek çağrılık AI sorusu, isteğe bağlı Claude, MCP uç noktası, token hatası.

| Denetim | Sonuç |
|---|---|
| node --test | 915 test: 914 geçti, 1 atlandı (Windows’a özel) |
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

## Doğrulanmayanlar

- Gerçek OpenAI ve Claude yanıtı. Testlerde sentetik yanıt kullanıldı, ücretli çağrı yapılmadı.
- Claude ve ChatGPT hesabında MCP bağlayıcısının eklenmesi. Protokol yerel istemciyle sınandı.
- Windows başlatıcıları, Edge ve Safari.
- Danışman oranlarının laboratuvar sonucu. Hepsi başlangıç denemesidir.
- Katalogdaki AB etiketlerinin her kategori ve doz için karşılığı.

Özel arşiv, ürün adı veya tedarikçi bilgisi bu kayda ve depoya eklenmedi.
