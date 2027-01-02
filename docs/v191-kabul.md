# v191 kabul kaydı · Ürün kataloğu denemesi

Kök neden: önceki kabul testi her ürün ailesinden iki istek deniyordu. Aynı ailenin içindeki ürün tipleri tek tek sorulunca bazıları yanlış bölüme gidiyor, bazıları başka bir ürünün reçetesini alıyordu.

Yöntem: hammadde üreten bir fabrikada bulunan genel ürün tipleri (305) ikişer müşteri cümlesine çevrildi. Her istekte bölüm, aile, biçim, boya veya temel madde, renk, toplam, seçenek sayısı ve durdurma uyarısı denetlendi. Ardından her tipin ilk reçetesi okunarak elle değerlendirildi. Liste ticari ad, kod veya reçete içermez.

İlk tur 247 istekte uyarı verdi. Bunların bir bölümü denetçinin yanlış beklentisiydi, denetçi düzeltildi. Son tur: 610 isteğin 610’u geçti. On yedi istekte boya müşterinin pH’ına veya ülkesine bağlıdır, reçete bunu başlığında yazar.

Eklenenler: meyve tozu (25 meyve, beş yöntem), tuzlu biber püresi, çekirdek kaplama tozu, yirmiden fazla çeşni profili, limon ve nane birlikte aroma, yeni aroma adları, kelebek sarmaşığı ve gardenya hattı.

Düzeltilenler: tatlı ve sade barbekü aynı reçeteydi. Acı biber çeşnisine istenmeden limon giriyordu. Acılı taco sade tacoyla aynıydı. Çekirdek kaplaması tavuk çeşnisi olarak çıkıyordu. Yağda yanık şeker şurupla kuruluyordu, artık kurutulmuş toz yazıyor. Ulaşılamayan güçte en güçlü reçete öne gelmiyordu. “Draje kaplama için titanyum dioksit” parlatıcıya gidiyor ve AB yasağı görünmüyordu.

Ekran denemesinin yakaladığı, canlı v190’da da bulunan iki hata: “Kendi ham maddemin gücüyle hesapla” bölümü açılınca sayfa hatası veriyor ve düğmeleri çıkmıyordu. Ekstraksiyonda “Standart ürünün yapılışı” adımları boş yazılıyordu. Birim testleri bu bölümleri açmadığı için görmemişti. Gardenya, havuç ve kelebek sarmaşığı hatlarına eksik olan satılacak ürün reçetesi eklendi. E-kodsuz aday hatların satılacak ürünü artık E kodu taşımıyor.

- Birim testleri: 1113 test, 1112 geçti, 1 Windows testi atlandı.
- Tarayıcı senaryoları: 48 senaryonun tamamı geçti. Yeni browser-katalog.cjs her aileden isteği, bütün alternatifleri ve açılır bölümleri açar. Danış senaryosunda bir zamanlama yarışı giderildi, örnek aile sayısı 16 oldu.
- Ekran denemesi: 610 istek telefon boyutundaki Danış ekranına tek tek yazıldı, bütün açılır bölümler açıldı. Ardından 610 isteğin bütün alternatifleri ayrı ayrı açıldı (3991 reçete ekranı). Öneri başlığı motorun reçetesiyle aynı, toplamlar %100, boş metin, taşma ve sayfa hatası yok.
- Öğretme metni: meyve tozu ve biber püresinde maddelerin görevi artık o ürüne göre yazıyor
- Sınanmadı: laboratuvar sonucu, duyusal panel, gerçek OpenAI yanıtı, gerçek iPhone, resmî mevzuatın tam metni.
- Et karışımlarında glutamat izni resmî metinden doğrulanamadı. Uygulama glutamatsız reçeteyi öne alır ve listeyi kontrol ettirir.

Geri dönüş: fc1ba60.
