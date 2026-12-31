# Danışman mimarisi · Claude ve ChatGPT birlikte

## Kısa cevap

Uygulamanın beyni yerel danışmandır. Hesap, reçete dengesi, güvenlik kuralı ve sekme doldurma onun işidir. Yapay zekâ modelleri yalnız sorulduğunda ikinci görüş verir. Böylece model kapalıyken de uygulama çalışır, model yanılırsa hesap bozulmaz.

## Roller

| Katman | Görev | Yapmadığı |
|---|---|---|
| Yerel danışman (`public/mentor.js`) | Talebi okur, eksikleri varsayımla tamamlar, seçenekleri puanlar, kütle dengesini kurar, 10 uzman kuralıyla denetler | Literatür okumaz, ölçüm uydurmaz |
| Kolon hattı (`public/column-line.js`) | 12 pigment için çözücü, kolon, reçine, evaporasyon ve sprey besleme hesabı | Tesis güvenlik onayı vermez |
| Hammadde kataloğu (`public/ingredient-catalog.js`) | 199 genel madde: işlev, pH, ısı, deneme aralığı, izin uyarısı | Tedarikçi veya lot bilgisi içermez |
| Claude | Formülasyon ve teknik literatür açısından ilk görüş | Sayıyı kendiliğinden reçeteye yazmaz |
| ChatGPT (OpenAI) | Proses ve sistem açısından denetim. İkili modda Claude görüşünün hatasını arar ve ortak sonucu yazar | Sayıyı kendiliğinden reçeteye yazmaz |
| Siz | Kararı ve laboratuvar ölçümünü verirsiniz | |

On uzman (bilim, makale, proses, kimya, gıda, endüstri, makine, Ar-Ge, kalite, operatör) cihazda çalışan kurallardır. Ekranda da böyle yazar. Makale uzmanı bilinen genel bulguları hatırlatır, canlı tarama yapmaz. Canlı yayın taraması derin AI raporundadır.

## Veri akışı

1. Cümle cihazda okunur. Ham cümle sunucuya gitmez.
2. Yerel danışman seçenekleri üretir ve denetler.
3. Kullanıcı isterse sekmeler dolar. Elle yazılmış alan korunur.
4. Kullanıcı yapay zekâya sorarsa yalnız katalog kimlikleri, yüzdeler, pH, sıcaklık ve sabit bir konu kodu gider. Gönderilecek özet ekranda görünür.
5. Sunucu paketi katalogla yeniden doğrular. Bilinmeyen madde veya serbest metin varsa çağrı yapmadan reddeder.
6. Yanıt düz metin olarak gösterilir. Reçeteyi değiştirmez.

## Bağlantı yolları

| Yol | API anahtarı | Durum |
|---|---|---|
| Soruyu kopyala, Claude veya ChatGPT uygulamasında yapıştır | Gerekmez | Hazır |
| MCP bağlayıcısı: `https://…/mcp` | Gerekmez, uygulama hesabı gerekir | Sunucu hazır. Claude ve ChatGPT hesabında ekleme adımını kullanıcı yapar |
| OpenAI API | `OPENAI_API_KEY` sunucuda | Mevcut ayar kullanılır |
| Claude API | `ANTHROPIC_API_KEY` ve `CHEMLAB_CLAUDE_ENABLED=true` | Kod hazır, varsayılan kapalı |

Kişisel Claude veya ChatGPT aboneliği bir web sunucusuna giriş yapılarak kullanılamaz. Çerez veya oturum taşımak hesabı riske atar, bu yüzden eklenmedi. API kullanmadan bütünleşmenin doğru yolu MCP bağlayıcısıdır: uygulama Claude’un içine girer.

MCP uç noktası oturumsuz ve salt okunurdur. Model çağırmaz, girdiyi saklamaz, arşive erişmez. Sohbete yazılan metin ilgili sağlayıcıya gider. Gizli reçete için uygulamadaki **Kendi reçetemi denetle** kullanılmalıdır.

## Token hatası

Derin rapor bir talepte 13–14 çağrı yapabilir ve her çağrı yüksek yanıt payı ayırır. Hesabın dakikalık token sınırı dolunca eski sürüm bunu “bağlantı kurulamadı” diye gösterebiliyordu. v180:

- Token sınırını kendi adıyla bildirir ve 15 dakika yerine 1 dakika bekletir.
- Danışman sorusunu tek çağrıya ve 2500 token yanıt sınırına indirir.
- Otomatik tekrar yapmaz.

Derin raporun çağrı sayısı değişmedi. Düşük kotalı hesapta danışman sorusu tercih edilmelidir.

## Claude ayarları

`ANTHROPIC_MODEL` ile model, `CHEMLAB_CLAUDE_RPD` ile günlük çağrı sınırı değişir (varsayılan 20). Varsayılan model kuruluşta 30 günlük veri saklama ister. Reddedilen istekler için sunucu tarafı yedek model açıktır. Kullanım ücretlidir ve Claude aboneliğinden ayrıdır.
