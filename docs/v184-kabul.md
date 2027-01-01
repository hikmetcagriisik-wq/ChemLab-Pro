# v184 kabul kaydı

Tarih: 1.1.2027. Kapsam: tek kutulu danışma ekranı, Claude tasarımı ve ChatGPT denetimi, telefon görünümü, sorun çözme ve hazır ürün reçeteleri, Bağlantılar bölümü.

| Denetim | Sonuç |
|---|---|
| node --test | 972 test: 971 geçti, 1 atlandı (Windows’a özel) |
| npm run check:release | Geçti |
| Tarayıcı senaryoları | 44 senaryo geçti |
| Genişlikler | 320, 390 ve 1280 pikselde yana kayma yok, telefonda bütün alanlar en az 16 piksel |

## Değişenler

- İlk ekran tek kutu. Talep yerelde anlaşılır: renk, çeşni, parlatıcı, ekstraksiyon, hazır ürün, üretim sorunu, ölçüm, hammadde, stok, referans renk veya sektör.
- Claude tasarlar, OpenAI itirazlarını yazar ve düzeltir, kural motoru son sözü söyler. Sağlayıcı başına en çok bir çağrı, otomatik tekrar yok. Kullanılan token ekranda yazar.
- Sunucuda Claude anahtarı yoksa kişinin kendi Claude uygulaması `tasarim_oku` ve `tasarim_yaz` araçlarıyla tasarlar.
- Telefon kilitlense veya sayfa yenilense de iş sunucuda sürer.
- 23 hazır ürün için %100 toplamlı başlangıç reçetesi, 20 üretim sorunu için neden, ayırt edici kontrol ve çözüm eklendi.
- Telefonda alt menü, bilgisayarda sol menü. İki farklı görünümlü menü tek görünüme indi. 20 rollü rapor Araçlar altında, hiçbir sekme kaldırılmadı.
- Claude, anahtar tanımlanınca açılır. `CHEMLAB_CLAUDE_ENABLED=false` kapatır.

## Kapsam sınırları

- Modele kullanıcının cümlesi gitmez, yalnız izinli kodlar gider. Bu yüzden listede olmayan bir ürün için yapay zekâ reçetesi istenemez.
- Süren iş bellekte durur. Sunucu yeniden başlarsa kaybolur ve ekran bunu yazar.
- Hazır ürün reçeteleri ve sorun nedenleri genel teknik bilgidir, laboratuvarda sınanmadı.

## Doğrulanmayanlar

- Gerçek Claude ve OpenAI yanıtlarıyla ortak tasarım. Testlerde yanıtlar sentetiktir, ücretli çağrı yapılmadı.
- Gerçek iPhone ve Safari, Windows başlatıcıları, Edge.

Özel arşiv, ürün adı veya tedarikçi bilgisi bu kayda ve depoya eklenmedi.
