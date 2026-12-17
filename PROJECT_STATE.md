# Durum · 10 Aralık 2026

- Mimari tarama [denetim raporunda](docs/architecture-audit.md). Express sunucusu, tek sayfa uygulaması, cihazdaki kayıtlar ve yetki kontrollü özel arşiv ayrı katmanlar.
- PR #176 taslak. GitHub ve Render önizleme bağlantısı doğrulandı. Bu fazda canlı sürüm ve üretim verileri değiştirilmedi.
- Arşiv özetleme, model bağlamı izin listesi, 429 beklemesi, tek sağlayıcı ayrımı, yerel mod ve tarayıcıdaki seyreltme hatası ele alındı. 175 Node testi ve Edge üzerinde 12 panelin üç boyutta açılışı denetlendi.
- Açık konular arasında özel arşiv tamlığı, cihazlar arası eşitleme, gerçek sağlayıcı kotası, CI faturalandırma sorunu ve üretim ortamının ayrı arşiv erişim ayarı var. Gerçek model testi yapılmadı.
- Ölçülen dalga boyu, blank, DF ve rapor aktarımı düzeltildi. CIEDE2000 ve Hunter Lab ayrıldı. Kurutmada teorik ve ölçülen sonuçlar ayrıldı. 179 Node testi ve üç Edge görünümü geçti.
- Proje masasında yerel inceleme ve onaylı aktarım, sekme oturumuyla sınırlı erişim anahtarı ve isteğe bağlı araştırma eklendi. 197 Node testi ve üç yerel Edge görünümü geçti. Üretim doğrulaması bekliyor.
- Ana pigment ticari form kaydı, açık taşıyıcı seçimi, yerel sürüm harmanı ve yükleme öncesi yedekleme eklendi. 202 Node testi ve üç Edge boyutu geçti. Özel arşiv satırları harman aracına açılmadı.
- Özel ortamda dosya yapısı ve veritabanı özetleri salt okunur kontrol edildi. Kopyalar ve okuma hataları var. Çalışma kitabı, sayfa ve tekil reçete sayıları ayrılmalı. Otomatik veri yüklenmedi. TR/EN arama ve tekrar filtresi eklendi. 203 Node testi ve yerel Edge çevrimdışı denemesi geçti.
- Özel kaynaklar paket, çalışma kitabı ve sayfa okuma hatalarına ayrıldı. İşlev ve oran aralıkları için isteğe bağlı karşılaştırma eklendi. Kapsam özel ortamda ölçüldü. 208 Node testi ve yerel Edge kontrolleri geçti.
- Proje, numune, ölçüm, şikâyet ve CAPA geçmişi IndexedDB üzerinde sürümlendi. Kalite çerçeveleri ayrıldı. Şifreli proje aktarımı ayrı profilde sınandı. 213 Node testi, 13 bölüm ve çevrimdışı kontrol geçti.
- Kalibrasyon, numune derişimi ve başlangıç ölçümüne bağlı renk takibi eklendi. 216 Node testi ve üç Edge boyutu geçti.
- Teknik satış için üç aday, doz dönüşümü, isteğe bağlı kayıp ve fiyat içermeyen talep aktarımı eklendi. 218 Node testi ve 13 bölümün üç Edge boyutu geçti.
- Açık OpenAI etkinleştirme anahtarı, yerel iki yanıt karşılaştırması, kısa bağlantı testi ve kesin yüzde denetimi eklendi. 219 Node testi ve üç Edge görünümü geçti. Gerçek model çağrısı yapılmadı.
- Beş yerel pilot şablonu, ölçülen kütle farkı, onaylı aktarım ve düzenlenebilir geçmiş kopyası eklendi. 222 Node testi ve 13 bölümün üç Edge görünümü geçti. Ham ortak proje AI gövdesinden çıkarıldı.
- Ekstraksiyon pilot ölçümleri, akış kapanışı, kuru madde, belirteç ve çözücü geri kazanımı, girdi ölçekleme ve kalite aktarımı eklendi. 225 Node testi ve üç Edge görünümü geçti.
- 16 kabul senaryosunun yazılım ve saha durumu ayrıldı. Kaynak taraması sunucuya taşındı. 226 Node testi ve Edge üç boyutta geçti. Önceki SHA üzerinde iki GitHub Actions işi adım göstermeden başarısız oldu.
- Kalibre ölçümden numune geçmişine kullanıcı onaylı metin aktarımı ve proje raporu eklendi. 226 Node testi, Edge üç genişlik, çevrimdışı kabuk ve şifreli geri yükleme geçti.
- Sonraki adım şirket arşivi kaynak güvenilirliği ile cihazlar arası sürüm çakışmalarını denetlemek. Otomatik eşitleme, CI, gerçek API, özel arşiv tamlığı, üretim ölçeği ve saha kabulü açık.
