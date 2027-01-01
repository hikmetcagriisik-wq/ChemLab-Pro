# Danışman mimarisi · Claude ve ChatGPT birlikte

## Kısa cevap

Uygulamanın beyni yerel danışmandır. Hesap, reçete dengesi, güvenlik kuralı ve sekme doldurma onun işidir. Yapay zekâ modelleri yalnız sorulduğunda ikinci görüş verir. Böylece model kapalıyken de uygulama çalışır, model yanılırsa hesap bozulmaz.

## Roller

| Katman | Görev | Yapmadığı |
|---|---|---|
| Yerel danışman (`public/mentor.js`) | Talebi okur, eksikleri varsayımla tamamlar, seçenekleri puanlar, kütle dengesini kurar, 10 uzman kuralıyla denetler | Literatür okumaz, ölçüm uydurmaz |
| Kolon hattı (`public/column-line.js`) | 12 pigment için çözücü, kolon, reçine, evaporasyon ve sprey besleme hesabı | Tesis güvenlik onayı vermez |
| Hammadde kataloğu (`public/ingredient-catalog.js`) | 199 genel madde: işlev, pH, ısı, deneme aralığı, izin uyarısı | Tedarikçi veya lot bilgisi içermez |
| Claude | Kimya, pigment kararlılığı ve literatür. Bileşen, oran, pH hatasını arar, ölçülü değişiklik önerir | Reçeteyi değiştiremez |
| ChatGPT (OpenAI) | Proses, ölçek ve kalite sistemi. Claude’un her önerisini sorgular, katıldığını yineler, katılmadığını gerekçesiyle yazar | Reçeteyi değiştiremez |
| Ortak masa (`public/hybrid.js`) | İki yanıtı aynı biçimde okur, her öneriyi reçetede dener, toplamı %100’e dengeler, kuralları yeniden çalıştırır | Kural ihlali olmayan öneriyi doğru saymaz |
| Siz | Kararı ve laboratuvar ölçümünü verirsiniz | |

On uzman (bilim, makale, proses, kimya, gıda, endüstri, makine, Ar-Ge, kalite, operatör) cihazda çalışan kurallardır. Ekranda da böyle yazar. Makale uzmanı bilinen genel bulguları hatırlatır, canlı tarama yapmaz. Canlı yayın taraması derin AI raporundadır.

## Veri akışı

1. Cümle cihazda okunur. Ham cümle sunucuya gitmez.
2. Yerel danışman seçenekleri üretir ve denetler.
3. Kullanıcı isterse sekmeler dolar. Elle yazılmış alan korunur.
4. Kullanıcı yapay zekâya sorarsa yalnız katalog kimlikleri, yüzdeler, pH, sıcaklık ve sabit bir konu kodu gider. Gönderilecek özet ekranda görünür.
5. Sunucu paketi katalogla yeniden doğrular. Bilinmeyen madde veya serbest metin varsa çağrı yapmadan reddeder.
6. Yanıt düz metin ve yapılandırılmış öneri listesi olarak okunur. Reçeteyi kendiliğinden değiştirmez.

## Ortak masa · v181

1. **Aynı veri.** İki model de aynı anonim paketi, aynı seçilebilir madde listesini ve varsa bu reçetenin son deneme sonucunu alır.
2. **Farklı görev.** Önce Claude önerir. ChatGPT bu metni veri olarak alır ve hatasını arar. İki modelin aynı işi yapması yerine birinin diğerini denetlemesi seçildi, çünkü aynı soruya verilen iki benzer yanıt hatayı yakalamaz.
3. **Sınırlı öneri dili.** Öneri dört işlemden biridir: oranı değiştir, ekle, çıkar, yerine koy. Katalogda olmayan madde ve geçersiz sayı alınmaz.
4. **Hesapla sınama.** Her öneri tek başına, sonra seçilenler birlikte denenir. Emülgatörsüz yağ ve su, renksiz reçete, izinli olmayan madde, asitte çözünen pigment ve aralığın üç katını aşan oran durdurulur. İki model anlaşsa bile durdurulan öneri uygulanamaz.
5. **Karar sizde.** Yalnız iki uzmanın anlaştığı ve yeni uyarı doğurmayan öneri işaretli gelir. Onaylayınca eski reçete korunur, yeni “ortak sürüm” açılır.
6. **Geri besleme.** Deneme günlüğündeki sonuç bir sonraki soruya sabit kodlarla eklenir. Not, ad ve fiyat eklenmez.

Kanıt düzeyi beş basamaktır: kural denetimi, iki uzman incelemesi, ilk başarılı deneme, üç başarılı tekrar, ısı ve ışık dayanımı. Yapay zekâ yalnız ikinci basamağı sağlar.

## Çift motor ve değerlendirme · v182

Her danışman çıktısı ekrana gelmeden önce cihazda üç adımdan geçer.

1. **Taslak · Claude Motoru.** Formülasyon, kimya, temiz etiket ve hammadde gerekçesi.
2. **Proses ve risk denetimi · ChatGPT Motoru.** Kütle dengesi, besleme, ekipman ve üretim riski.
3. **Ortak onay.** Dört puan, neden onaylandığı, risk ve çözüm notu.

Bu motorlar sabit kurallardır (`public/evaluation.js`). Adları görev dağılımını anlatır, gerçek model yanıtı değildir. Kırmızı bulgu çıkarsa taslak en çok altı kez düzeltilir ve baştan denetlenir. Düzelmeyen taslak elenir ve nedeniyle listelenir.

Aynı kart Ar-Ge, Tasarım, Çeşni, Ekstraksiyon ve Üretim sekmelerinde, çevrimdışı pilotta, AI raporundaki reçetelerde ve kendi reçetenizin denetiminde çalışır. Dışarıdan gelen reçetenin en az %90’ı katalogda tanınmazsa puan verilmez. Dışarıdan gelen reçete kendiliğinden değiştirilmez, kırmızıysa “uygulamayın” uyarısı açılır.

## Uzman ekibi · v184

`public/solver.js` talebi yerelde sınıflar ve sorun, ürün, ölçüm bilgisini tutar. `public/desk.js` tek kutulu ekrandır. `team.js` işi sunucuda yürütür: araştırmacı açık dizinleri okur, tasarımcı (Claude, yoksa OpenAI) bir kez çağrılır, hesap denetçisi reçeteyi yerelde sınar, proses denetçisi (OpenAI) bir kez çağrılır, koordinatör sonucu kurallardan geçirir. İş bellekte bir saat durur, telefon kilitlense de sürer, sunucu yeniden başlarsa kaybolur.

Sunucuda Claude anahtarı yoksa `POST /api/mentor/desk` tek kullanımlık kod verir. Claude uygulaması `tasarim_oku` ve `tasarim_yaz` araçlarıyla görevi okur, tasarımını yazar. Kod yalnız izinli anonim alanlara bağlanır.

## Tasarım motoru ve sıfırdan tasarım · v183

`public/designer.js` ton, pigment matrisi, uygunluk, doz ve ürün denemesini; `public/evidence.js` bulguları; `public/studio.js` modele giden soruyu ve dönen reçetenin denetimini yürütür. `GET /api/mentor/evidence` iki sabit kod alır, 24 saat önbellekler. `POST /api/mentor/design` önce ücretsiz kaynak araması, sonra tek OpenAI çağrısı yapar, otomatik tekrar yoktur. Anahtarsız yolda aynı soru Claude ve ChatGPT uygulamalarına elle taşınır.

## Canlı masa · v182

`POST /api/room` tek kullanımlık, rastgele kodlu bir masa açar. Claude ve ChatGPT `masa_oku` ve `masa_yaz` araçlarıyla aynı masaya yazar. Masa yalnız doğrulanmış anonim paketi, temizlenmiş görüşleri ve kural sonuçlarını bellekte tutar, iki saatte silinir. En çok üçer tur vardır. Sunucu hiçbir model çağırmaz. Okuma ve yazma istek sınırına tabidir.

Seçim sırası maliyete göredir: cihazdaki motorlar (ücretsiz), canlı masa (mevcut abonelikler), API (çağrı başına ücret).

## Bağlantı yolları

| Yol | API anahtarı | Durum |
|---|---|---|
| Canlı masa: iki uygulama aynı kodla birbirini okur | Gerekmez, bağlayıcı gerekir | Hazır. Gerçek hesaplarla deneme kullanıcıda |
| Anahtarsız ortak masa: iki soruyu kopyala, iki yanıtı yapıştır, doğrula | Gerekmez | Hazır |
| MCP bağlayıcısı: `https://…/mcp` | Gerekmez, uygulama hesabı gerekir | Sunucu hazır. Claude ve ChatGPT hesabında ekleme adımını kullanıcı yapar |
| OpenAI API | `OPENAI_API_KEY` sunucuda | Mevcut ayar kullanılır |
| Claude API | `ANTHROPIC_API_KEY` sunucuda. `CHEMLAB_CLAUDE_ENABLED=false` kapatır | Kod hazır, anahtar kullanıcıda |

Kişisel Claude veya ChatGPT aboneliği bir web sunucusuna giriş yapılarak kullanılamaz. Çerez veya oturum taşımak hesabı riske atar, bu yüzden eklenmedi. API kullanmadan bütünleşmenin doğru yolu MCP bağlayıcısıdır: uygulama Claude’un içine girer.

MCP uç noktası oturumsuz ve salt okunurdur. Model çağırmaz, girdiyi saklamaz, arşive erişmez. Sohbete yazılan metin ilgili sağlayıcıya gider. Gizli reçete için uygulamadaki **Kendi reçetemi denetle** kullanılmalıdır.

## Token hatası

Derin rapor bir talepte 13–14 çağrı yapabilir ve her çağrı yüksek yanıt payı ayırır. Hesabın dakikalık token sınırı dolunca eski sürüm bunu “bağlantı kurulamadı” diye gösterebiliyordu. v180:

- Token sınırını kendi adıyla bildirir ve 15 dakika yerine 1 dakika bekletir.
- Danışman sorusunu tek çağrıya ve 3000 token yanıt sınırına indirir.
- Otomatik tekrar yapmaz.

Derin raporun çağrı sayısı değişmedi. Düşük kotalı hesapta danışman sorusu tercih edilmelidir.

## Claude ayarları

`ANTHROPIC_MODEL` ile model, `CHEMLAB_CLAUDE_RPD` ile günlük çağrı sınırı değişir (varsayılan 20). Varsayılan model kuruluşta 30 günlük veri saklama ister. Reddedilen istekler için sunucu tarafı yedek model açıktır. Kullanım ücretlidir ve Claude aboneliğinden ayrıdır.
