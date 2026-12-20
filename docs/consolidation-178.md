# Birleşik sürüm: PR 178 ve Codex ana dalı

PR 178, ana dal adedb97 üzerine iki commit içeriyordu: 30 doğrulanmamış başlangıç örneği ve sunucuya yazan CSV/JSON içe aktarma, ardından Abacus sağlayıcısı. ZIP'teki değişen dosyalar ve ön yüz örnekleri PR başındaki Git blob'larıyla eşleşti. Ayrı uygulama kurulması gerekmedi.

| Alan | Ana dal | PR 178 | Birleşik karar |
|---|---|---|---|
| Mühendislik ve 13 alan | Geniş test tabanı, pilot, QC, izlenebilirlik, pazar ve araştırma | Aynı | Korundu |
| AI | Açık izinle Gemini/OpenAI, iki değerlendirme ve kota denetimi | Abacus çağrısı eklenmiş, ancak çift kota rezervasyonuna dahil değil | İki doğrulanabilir sağlayıcı, kapalı ücretli varsayılan; eksik çift yanıt aktarımı engellendi |
| Özel arşiv | Cihaz JSON'u; yalnız özet ve onaylı genel kontrol | Sunucu diskine yazma, ham sonuç döndürme, ekran sözleşmesi uyumsuz | Cihazda işleme, açık yüzde tablosu ölçekleme, onaylı sabit genel kontroller |
| Kaynak veri | Salt okunur ve anonim | 30 doğrulanmamış örnek | Örnekler şirket reçetesi değildir; üretim arşivi veya modele veri olarak katılmaz |
| Yayın | Var olan Render hizmeti | Aynı depoda ayrı önizleme, riskli ensemble varsayılanı | Mevcut hizmet, ücretli otomatik geçiş yok |

Özel Excel dosyalarını depoya eklemeyin. Python + openpyxl ile, çıkarılmış özel XLSX klasörüne scripts/prepare-device-archive.py çalıştırıp çıkan JSON'u Arşiv > Cihazdaki reçete arşivi alanında seçin. Okunamayan, gizli, eksik ve kısmi sayfaları kontrol edin. Geçici Excel kilit dosyaları atlanır. Ham hücreler, adlar ve yüzdeler modele aktarılmaz; yalnız kullanıcı izin verirse üç farklı dengeli örüntüye dayanan genel kontrol kimlikleri gönderilir. Sayfalar üretim onayı değildir. Depoda gizli veri bulunmamalıdır; cihaz arşivi oturumluk, arşiv dosyasını kendiniz güvenli saklayın.

Testler: 403/403 Node testi (ortam HTTP proxy'si kapalı), yerel yayın kontrolü 26 dosya, sentetik 390 px Chromium pilot akışı geçti. Gerçek model yetkisi/kotası, iPhone Safari, üretim arşiv eşitlemesi ve saha kabulü ayrı doğrulamalardır.

Bağlantı teşhisi, anahtar veya maskeli kimliği göstermeden eksik model/kota ayarını, eşleşmeyen proje işaretini, katalog erişimi ve beklemeyi ayrı bildirir. Yetkili katalog kontrolü, başlangıçta doğrulanamamış fakat doğru ayarlanmış modeli tekrar sınayabilir; model üretim isteği veya ücretli geçiş yapmaz. Render'da kişisel ChatGPT planı seçenekleri devre dışıdır; Windows'taki ayrı kişisel oturum yolu için hesap yetkisi ayrıca doğrulanır. 405/405 sentetik/yerel Node testi geçti.

İzleyen sürümde arşiv isteğe bağlı AES-GCM şifreli cihaz kasasında saklanabilir. Yalnız şifreli kayıt IndexedDB'ye yazılır; arşiv parolası saklanmaz. 407/407 Node testi, 27 dosyalı yerel yayın kontrolü ve sentetik 390 px Chromium kasa testi geçti (yükle, şifrele, yeniden aç, yanlış parola, ara, sil, ağ yükü kontrolü). iPhone Safari'de doğrudan test edilmedi.
