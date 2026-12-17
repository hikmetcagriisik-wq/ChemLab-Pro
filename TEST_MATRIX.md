# Kabul matrisi

| Kapsam | Doğrulama | Durum |
|---|---|---|
| Gizlilik ve kota | sentetik veri sızıntısı, arşiv eşiği, 429, eksik ortak sağlayıcı | yerel HTTP ve mock geçti |
| Arayüz | 1440, 390 ve 320 px, panel geçişi, sayfa taşması ve JS hataları | Edge geçti |
| Fıstık yeşili, susuz yağ, berrak mor, UHT sarı | ticari form, faz ve stabilite gerekçesi | uçtan uca bekliyor |
| Paprika emülsiyonu, yüksek kuru madde, siyah havuç ekstraksiyonu | proses sırası ve kütle dengesi | bekliyor |
| Tiramisu ve BBQ | karakteristik bileşenler ve yüzde toplamı | bekliyor |
| E150 ve pancar | metot ve stabilite | bekliyor |
| Sos ayrışması, mikrobiyolojik uygunsuzluk, şikâyet | kök neden, kanıt, aksiyon | bekliyor |
| Ülke ve maliyet | kategori, kaynak, birim ve karşılaştırma | bekliyor |
| Gerçek Gemini, OpenAI ve ortak çalışma | erişim ve kota ayrı doğrulanmalı | çalıştırılmadı |

Node paketi statik denetimler de içerir. Tüm senaryoların saha doğrulaması ayrıca gerekir.

Renk ve kurutma fazında 179/179 Node testi geçti. Edge üç boyutta CIEDE2000 ve Hunter ayrımını, negatif koordinatları, COA aktarımını, blank düzeltmesini, eksik DF ve yanlış dalga boyu durumunu, kurutma teorisi ve gerçek ölçüm ayrımını doğruladı.

Yerel talep incelemesi için 18 yeni kural testiyle 197/197 Node testi geçti. Örnek vakalarda yönlendirme ve teknik kontrol metni sınandı. Reçete veya üretim validasyonu bekliyor. Üç Edge görünümünde sekmeye özel erişim anahtarı, pH engeli ve yeni ürün formuna pH, sıcaklık, parti aktarımı geçti.

Formülasyon fazı · 202/202 Node testi. Edge 1440, 390 ve 320 pikselde taşıyıcı seçmeden kaydetme engeli, ticari form filtresi, iki sürümden harman, hatalı yedek reddi, tekrar yükleme, onaylı değiştirme, önceki kayıtları geri getirme ve harmanı yükleme geçti. Yalnız sentetik yerel veriler kullanıldı.

Arşiv ve PWA · 203/203 Node testi. Özel arşiv sorguları için sentetik TR/EN, eşik ve tekrar kontrolü yapıldı. Edge 390 px çevrimdışı yeniden yüklemede yerel talep incelemesi çalıştı. API erişilemedi ve yalnız altı statik yol önbellekteydi. Yerel dosya taraması gerçek klasörlerde salt okunur çalıştırıldı. İçerik ve sayımlar kamusal depoya alınmadı.

İşlev taraması · 208 Node testi geçti. Edge üç boyutta profil hazırlama ve sentetik arşiv yanıtını, ayrıca çevrimdışı kabuğu doğruladı. Özel dosyalarda salt okunur kapsam ölçüldü. Eşleşmelerin uzman onayı ve gerçek sunucu üzerinden uçtan uca deneme bekliyor.

Proje takibi · 213 Node testi. Edge 13 bölümde 1440/390/320 pikselde talep, numune, bulgu, uygunsuzluk, plan, etkinlik, sayfa yenileme ve kalite çerçevesi ayrımını geçti. 1440 pikselde eski sekme yazma engeli, şifreli dışa aktarma, ayrı profil geri yükleme ve yinelenen sürüm engeli geçti. Yanlış parola ve kurcalama Node ortamında sınandı.

Kalibrasyon ve stabilite · 216 Node testi. Edge üç boyutta standart girişi, grafik, rapora derişim aktarımı, ekstrapolasyon engeli, ölçüm koşulu değişimi ve 0–10. gün renk takibi geçti. Gerçek cihaz bağlantısı denenmedi.

Satış karşılaştırması · 218 Node testi. Üç Edge boyutunda proje miktarı, iki aday, para birimi değişikliği, fiyat içermeyen onaylı aktarım ve çevrimdışı kabuk doğrulandı. Doz birim dönüşümleri ve hazırlama kaybı sentetik verilerle sınandı.

Ortak AI incelemesi · `test/ensemble.test.js` yerel HTTP sunucusu ve sahte sağlayıcılarla aynı girdiyi, iki POST sınırını, pH/faz alanı karşılaştırma yolunu, kütle dengesini, belirsiz partiyi, kısa bağlantı testini ve 503/429 durumlarını kapsar. `test/openai-provider.test.js` anahtar bulunsa bile etkinleştirme ayarı olmadan çağrı çıkmadığını sınar. Gerçek API erişimi ve kalan kota doğrulanmadı.

Yerel gıda pilotları · Beş profil üzerinde eksik ve hatalı miktar, %/kg/g dönüşümü, yinelenen hammadde, faz farkı, ölçülen çıkış ve bilinmeyen verim denetlendi. Edge üzerinde gram girişi, hatalı toplam, onay, proses ve kalite görünümü, sürüm kopyalama ile kayıt değişmezliği sınandı. Tam ortak projenin AI istek gövdesinde bulunmasını isteyen eski kaynak kontrolü, gizlilik için bu alanın gönderilmemesini denetleyecek şekilde güncellendi. Gıda üretimi veya duyusal sonuçlar doğrulanmadı.

Ekstraksiyon · Sentetik kuru madde, yaş ürün, belirteç, çözücü saflığı, eksik çıkış, ölçek katsayısı, çelişkili ölçüm ve belge karşılaştırması sınandı. Tarayıcıda siyah havuç için kayıt, çelişkili sonuçta proses engeli, kalite aktarımı, sürüm yükleme ve düzeltilmiş ölçümün aktarımı test edildi. Gerçek tesis verimi doğrulanmadı.
