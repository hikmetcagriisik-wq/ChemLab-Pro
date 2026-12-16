# ChemLab Pro — ilk mimari ve eksiklik incelemesi

İnceleme tarihi: 2026-12-09  
Kaynak: kullanıcının sağladığı `ChemLab-Pro-main` arşivi ve GitHub API.

## Kapsam ve doğrulama durumu

- GitHub API `main` başını `20c441031b6640718610d4ebe2bdb2ced4d74bad` olarak bildirdi; açık PR listesi boş.
- API depo erişimi veriyor, ancak `get_repo` yanıtı hâlâ `visibility: private` diyor. Anonim codeload isteği 404 döndü. Yerel Git istemcisiyle `ls-remote`/clone tamamlanamadı; bu nedenle geçici arşivin söz konusu commit ile tam eşleştiği kanıtlanmış değil.
- Arşivde `server.js`, `public/index.html`, statik ikon/PWA dosyaları, iki test dosyası, CI workflow'ları ve Render tanımı bulunuyor. Arşivde `package.json` içindeki `express`, `cors`, `dotenv` bağımlılıkları var.
- Var olan testler `node --test` ile denendi; iki test dosyası da `dotenv` eksikliği yüzünden yüklenemedi. `npm` komutu bu ortamda bulunmadığından bağımlılıklar henüz kurulamadı. Bu sonuç test başarısı/başarısızlığı değil, testlerin başlatılamama durumudur.

## Mevcut mimari

- **Ön yüz:** yaklaşık 409 KB tek `public/index.html`; stiller, sekmeler, form alanları ve büyük JavaScript uygulama mantığı aynı dosyada.
- **Arka uç:** yaklaşık 114 KB tek `server.js`; Express API, AI sağlayıcı çağrıları, yanıt normalizasyonu, reçete denetimi, mevzuat referansları ve statik dosya sunumu aynı modülde.
- **Kalıcı veri:** arayüzde reçete listeleri, proje bağlamı ve anahtarlar için `localStorage` kullanımı tespit edildi. Kaynak kopyasında sunucu veritabanı/kimlik doğrulama entegrasyonu görünmüyor. Bu nedenle cihazlar arası senkronizasyon ve merkezi şirket arşivi doğrulanmış değil.
- **AI sağlayıcıları:** sunucu ve arayüz `Gemini` ve `Groq`/`ensemble` stratejilerini içeriyor. Kullanıcı şartnamesindeki `Gemini`, `OpenAI` ve iki modelin ortak değerlendirmesi henüz mevcut mimaride karşılanmıyor. Groq/OpenRouter etkin sağlayıcı olmayacak şartı ile mevcut kodun davranışı ayrıca düzeltilmeli.
- **Render:** `render.yaml` Node web servisi ve `npm install`/`npm start` komutlarını tanımlıyor; AI anahtarları ortam değişkenleri olarak işaretli. Canlı servis veya üretim verisi üzerinde değişiklik yapılmadı.
- **Mevcut mühendislik korumaları:** reçete yüzde-kütle dengesi, bileşen formu/çözünürlük ve bazı pH/pigment uyum kontrolleri; yanıt iddiaları için denetimler; laboratuvar ve süreç araçları; ürün bağlamını sekmeler arasında aktarma; `technical-audit` ve `regulatory` Node testleri mevcut.

## Öncelikli eksikler ve riskler

1. **Kaynak doğruluğu ve Git iş akışı — engelleyici:** özel depoya API okuması çalışıyor fakat doğrudan Git klonlama ve push kimlik doğrulaması yok. Kullanıcının herkese açma talebi GitHub API görünürlük yanıtına henüz yansımadı. Güvenli branch ve PR için gerçek Git geçmişi gerekir; şu an yerel arşivden oluşturulmuş çalışma kopyası gerçek GitHub dalı değildir.
2. **Veri sürekliliği ve mahremiyet:** `localStorage` tek cihaz/tarayıcı kapsamındadır; güvenli şirket arşivi, rol tabanlı erişim, cihazlar arası senkronizasyon, sürümleme/yedek/geri yükleme sağlayan bir backend deposu görünmüyor. Mevcut reçeteler incelenip korunmadan veri katmanı değiştirilmeyecek.
3. **AI şartnamesi uyumsuzluğu:** OpenAI sağlayıcı arayüzü, Gemini+OpenAI ortak karar/çelişki raporu, kota kontrolü ve sağlayıcı kapalıyken yerel işlevlerin garantisi doğrulanmalı. Mevcut kodda Groq yapılandırması var; şartnameyle hizalanmalı.
4. **Bakım ve doğrulama:** tek dosyalı istemci/sunucu mimarisi değişiklik ve test kapsamını zorlaştırıyor. Mevcut testler çalıştırılamadı; mühendislik hesap modüllerinin bağımsız saf fonksiyonları ve birim test kapsamı çıkarılmalı.
5. **Şirket formül verisi:** kullanıcının verdiği klasörlerde çok sayıda Excel dosyası var. Dosyalar reçete/ürün özel verisi içeriyor olabilir; envanter, yinelenen kayıt, form/ürün tipi ve kaynak alanı çıkarılmadan uygulama içine topluca gömülmemeli. Bu aşamada dosyalara yazılmadı veya Git'e eklenmedi.
6. **Uygulama iş akışı:** arayüzde paylaşılan proje bağlamı ve satıştan Ar-Ge/proses sekmelerine aktarım var; ancak tek bir doğrulanmış ortak kayıt deposu ve güvenli onayla uygulama/sürüm geçmişi mevcut kopyada kanıtlanmadı.

## Geliştirme sırası

1. GitHub `main` ile arşiv dosyalarını doğrula; gerçek Git checkout ve güvenli feature branch elde et.
2. Bağımlılık kurulumunu ve mevcut testleri tekrarlanabilir hâle getir; tüm test ve statik analiz sonuçlarını baz çizgisi olarak kaydet.
3. Reçete, hammadde, AI sağlayıcı ve laboratuvar hesaplama yollarını mevcut kod/testlerden çıkar; hesaplamaları ayrı modüllere bölüp testlerle koru.
4. Güvenli, sürümlü reçete/arşiv veri modelini ve içe/dışa aktarma/yedek akışını tasarla; 413 reçete kaynağı ile klasör verilerini önce salt okunur envanterle.
5. Gemini ve OpenAI adaptörlerini, kullanıcı onaylı ortak çalışma akışını ve istek/kota kayıtlarını uygula; ücretli sağlayıcı varsayılan kapalı kalsın.
6. Ortak ürün bağlamını koruyarak sekmeler arası iş akışını ve mobil erişilebilir arayüzü iyileştir.
7. İstenen modüllerin otomatik testlerini, mobil kontrolü ve güvenlik kontrollerini çalıştır; yerel test ile gerçek API testini ayrı raporla.

## Bu incelemede yapılmayanlar

Depo ana dalı, üretim Render servisi, üretim veritabanı, ücretli API veya GitHub PR değiştirilmedi. Excel kaynakları içe aktarılmadı. Bu rapor ilk denetimdir; kapsamın tamamlandığını iddia etmez.

