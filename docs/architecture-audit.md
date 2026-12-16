# ChemLab Pro — ilk mimari ve eksiklik incelemesi

İnceleme tarihi: 2026-12-09  
Kaynak: kullanıcının sağladığı `ChemLab-Pro-main` arşivi ve GitHub API.

## Kapsam ve doğrulama durumu

- GitHub API `main` başını `20c441031b6640718610d4ebe2bdb2ced4d74bad` olarak bildirdi; açık PR listesi boş.
- API depo erişimi veriyor, ancak `get_repo` yanıtı hâlâ `visibility: private` diyor. Anonim codeload isteği 404 döndü. Yerel Git istemcisiyle `ls-remote`/clone tamamlanamadı; bu nedenle geçici arşivin söz konusu commit ile tam eşleştiği kanıtlanmış değil.
- Arşivde `server.js`, `public/index.html`, statik ikon/PWA dosyaları, iki test dosyası, CI workflow'ları ve Render tanımı bulunuyor. Arşivde `package.json` içindeki `express`, `cors`, `dotenv` bağımlılıkları var.
- Yerel testler ilk denemede eksik `dotenv` nedeniyle başlayamadı. `pnpm` ile bağımlılıklar kuruldu ve geliştirme dalı testleri çalıştırıldı; arşiv erişimi, sprey kurutma bileşimi, pH titrasyon dozu, spektrofotometre numune hazırlama hesabı, kota yanıtında tekrar denememe, reçete revizyon zinciri, korumalı AI kullanım raporu, yerel gıda güvenliği kanıt panosu ve OpenAI Responses API mock testleri dâhil son yerel sonuç 170/170.

## Mevcut mimari

- **Ön yüz:** yaklaşık 409 KB tek `public/index.html`; stiller, sekmeler, form alanları ve büyük JavaScript uygulama mantığı aynı dosyada. Dashboard hızlı akış kısayolları, yerel formül/hammadde sayısı ve yapılandırılmış AI anahtar durumunu gösterir; canlı model çağrısı veya kota kontrolü iddia etmez.
- **Arka uç:** yaklaşık 114 KB tek `server.js`; Express API, AI sağlayıcı çağrıları, yanıt normalizasyonu, reçete denetimi, mevzuat referansları ve statik dosya sunumu aynı modülde.
- **Kalıcı veri:** kayıtlı formüller ve proje bağlamı `localStorage` kullanıyor; cihazlar arası senkronizasyon yok. Kodda Supabase istemcisi/servis bağlantısı bulunmuyor.
- **Mevcut Supabase arşivi:** `chemlab-pro-production` projesinde `recipe_archive_sheets` (592 satır), `recipe_archive_metadata` ve `recipe_archive_import_issues` tabloları var. Metadata 352 çalışma kitabı, 592 sayfa, 17.823 kaynak satırı ve 12 okunamayan dosya bildiriyor. Üç tabloda RLS açık; `pg_policies` sorgusu politika döndürmedi. Ayrıca JWT doğrulaması kapalı, özel SHA-256 erişim belirteciyle korunan `chemlab-archive-search` Edge Function mevcut; bu sürüm şirket arşivinde salt okunur durum ve arama sağlıyor. Yeni arayüz bağlantısı sunucu tarafı token ve mevcut uygulama erişim token'ı gerektirir. Ham reçete verisi PR/Git'e alınmaz.
- **AI sağlayıcıları:** `main` üzerinde sunucu ve arayüz başlangıçta Gemini + Groq kullanıyordu. Geliştirme dalında Groq çıkarılıp OpenAI uyumlu adaptör eklendi; OpenAI anahtarı yapılandırılmadı ve gerçek OpenAI çağrısı yapılmadı. Ortak karar/hakem akışı ve kota kontrolleri ayrıca doğrulanmalı.
- **Canlı Render servisi:** `ChemLab-Pro` servisi `main` dalını izliyor, otomatik deploy açık ve Frankfurt’ta. Mevcut env-var adları `CHEMLAB_ACCESS_TOKEN`, `GEMINI_API_KEY`, `GROQ_API_KEY`, `OPENROUTER_API_KEY`; OpenAI/Supabase anahtarları listelenmedi. Eski Groq/OpenRouter env-var’ları koddan çıkarıldı, Render’da henüz temizlenmedi.
- **Mevcut mühendislik korumaları:** reçete yüzde-kütle dengesi, bileşen formu/çözünürlük ve bazı pH/pigment uyum kontrolleri; yanıt iddiaları için denetimler; laboratuvar ve süreç araçları; ürün bağlamını sekmeler arasında aktarma; `technical-audit` ve `regulatory` Node testleri mevcut.

## Öncelikli eksikler ve riskler

1. **GitHub/CI:** branch/PR API üzerinden oluşturuldu. GitHub Actions test job’ları GitHub billing/spending-limit hatası nedeniyle reddedildi. CI doğrulaması hesap billing’i çözülmeden sağlanamıyor; güncel yerel testlerin sonucu 170/170.
2. **Veri sürekliliği:** kayıtlı formül kütüphanesine 100 kayda ve 5 MB yedek dosyasına sınırlı JSON yedek/geri yükleme eklendi. Bu hâlâ yerel tarayıcı kapsamındadır. Şirket arşivi için mevcut Edge Function'a erişim sunucuya taşınan ayrı bir sırla proxy edilir ve uygulama erişim token'ı ile korunur. Arama salt okunur; arşiv satırları AI bağlamına otomatik eklenmez.
3. **AI şartnamesi:** OpenAI sağlayıcı kabuğu eklendi; gerçek API anahtarı/çağrısı yok. OpenAI ücretini varsayılan etkinleştirmiyor. Server-side key + access-token gate, süreç içi istek hızı sınırı ve `GET /api/ai/usage` ile token varsa görülen sunucu-belleği istek/token sayacı var; sağlayıcı 429 kota yanıtı tekrar denenmiyor. Sayaç yeniden başlatma/çoklu instance arasında kalıcı değildir ve sağlayıcıdan kalan ücretsiz kotayı göstermez. Kalıcı kullanıcı/sağlayıcı kota politikası ve ortak karar/hakem derinleştirmesi açık iş.
4. **Bakım ve doğrulama:** tek dosyalı istemci/sunucu mimarisi değişiklik ve test kapsamını zorlaştırıyor. Mevcut yerel test paketi çalıştı; mühendislik hesap modüllerinin bağımsız saf fonksiyonları ve birim test kapsamı daha da genişletilmeli.
5. **Şirket formül verisi:** önceki envanter beş masaüstü klasöründe 377 `.xlsx` saymıştı; son yeniden taramada mevcut klasörlerde 364 `.xlsx` ve bir `.tmp` var (önceki sayımdan 13 Excel dosyası daha az). 362 benzersiz normalize edilmiş yerel adın 350 tanesi arşivdeki 351 benzersiz çalışma kitabı adıyla eşleşti; 12 yerel ad eşleşmedi ve arşivde bir ad yerelde bulunmadı. SHA-256 ile bir yerel aynı-içerik dosya çifti belirlendi; içerik okunmadı. Ad eşleşmesi kaynak dosya içeriği/revizyon eşdeğerliği kanıtlamaz. Ham dosyalar GitHub’a alınmadı; içerik karşılaştırması, doğrulama ve güvenli import hâlâ açık.
6. **Hammadde kütüphanesi:** geliştirme dalında yerel tarayıcıya kayıtlı, düzenlenebilir hammadde kataloğu eklendi. Sıvı konsantre, ekstrakt, ekstrakt tozu, standart toz, oleoresin ve emülsiyon formları ayrı tutuluyor; kuru madde, aktif oran, renk gücü, çözünürlük ve pH aralığı kaydedilebiliyor. Kullanıcının verdiği beş başlangıç referansı doğrulanmış ürün spesifikasyonu olarak sunulmuyor. Varsayılan fiyat ve E1% referansları kaldırıldı; Ar-Ge satırlarında kullanıcı fiyat girebiliyor. Girilen fiyatlar tarayıcıda kalıyor ve AI bağlamına gönderilmiyor. Yalnız kullanıcı seçtiği teknik hammadde alanları AI ortak bağlamına ekleniyor. Cihazlar arası senkronizasyon ve otomatik Excel içe aktarma hâlâ yok.
7. **Uygulama iş akışı:** arayüzde paylaşılan proje bağlamı ve satıştan Ar-Ge/proses sekmelerine aktarım var. Yerel formül kayıtları aynı başlık/mod için sürüm numarası ve önceki sürüme bağlantı ile saklanıp yedeklerde korunuyor; kalıcı/cihazlar arası ortak kayıt deposu ve kullanıcılar arası denetim izi hâlâ yok.
8. **Spektrofotometre/renk metriği:** Blue/Brown Index formülü kullanıcı tarafından düzenlenebilir, güvenli bir ifade ayrıştırıcısı kullanır ve eksik okumada sonuç vermez. CIE L*a*b* ΔE76 ekranı Hunter Lab çıktılarından ayrı etiketlendi. E1% hesabı açık numune kütlesi, hazırlama hacmi, ek seyreltme, ölçülen blank ve küvet optik yolu değerleriyle blank-düzeltilmiş absorbansı 1 cm yol ve %1 konsantrasyona normalize eder; kullanılan çözücü ve dalga boyunu ölçüm kaydı olarak ister. Pigment dalga boyları yöntem-bağımlı referanslardır, evrensel metot olarak sunulmaz. Paprika ASTA yalnız metot-temelli tahmin olarak hesaplanır. Absorbans doğrusallığı cihaz/metot doğrulamasına bağlıdır; kullanıcı doğrulanmış aralığı ve standart protokolü kontrol etmelidir.
9. **Spray Dryer:** Teorik toz miktarı su/kuru madde kütle dengesinden hesaplanır. Kullanıcı ekstrakt ve taşıyıcı kuru maddelerini ayrı verdiğinde oran gösterilir; eksik bileşim tahmin edilmez. Renk gücü hesabı için E1% numune bazının açıkça belirtilmesi eklendi. Pilot verim ve retansiyon ölçümü hâlâ gerekir.
10. **pH dozajı:** Doz yalnız aynı matrikste ölçülen laboratuvar titrasyon katsayısından çıkarılır. Batch gramı verilir, mL yalnız kullanıcı stok yoğunluğu girdiğinde hesaplanır. Gerçek titrasyon/pilot doğrulaması hâlâ gerekir.
11. **Gıda güvenliği sistemi hazırlığı:** kalite sekmesine yerel kayıtlı, JSON dışa aktarılabilir iç kanıt başlıkları panosu eklendi. BRCGS Issue 9 ve ISO 22000:2018/Amd 1:2024 referans çerçevelerini seçer; genel risk/kanıt temalarını izler, madde eşlemesi veya uygunluk kararı vermez. Resmî standart kopyası ve güncel pozisyon/yayın notları kurum tarafından doğrulanmalıdır.

## Geliştirme sırası

1. GitHub `main` kaynaklarını GitHub API ile doğrula; Git CLI kimlik doğrulaması olmadığı için branch commitleri GitHub API ile gönderiliyor.
2. Bağımlılık kurulumunu ve mevcut testleri tekrarlanabilir hâle getir; tüm test ve statik analiz sonuçlarını baz çizgisi olarak kaydet.
3. Reçete, hammadde, AI sağlayıcı ve laboratuvar hesaplama yollarını mevcut kod/testlerden çıkar; hesaplamaları ayrı modüllere bölüp testlerle koru.
4. Supabase schema/RLS davranışını doğrula; mevcut özel token Edge Function'ı üzerinden read-only server API ve güvenli auth tasarla. Yerel formül yedekleme eklendi; dosya adı karşılaştırması tamamlandı, içerik ve revizyon eşleştirmesini güvenli import öncesi tamamla.
5. Gemini ve OpenAI adaptörlerini, kullanıcı onaylı ortak çalışma akışını ve istek/kota kayıtlarını uygula; ücretli sağlayıcı varsayılan kapalı kalsın.
6. Ortak ürün bağlamını koruyarak sekmeler arası iş akışını ve mobil erişilebilir arayüzü iyileştir.
7. İstenen modüllerin otomatik testlerini, mobil kontrolü ve güvenlik kontrollerini çalıştır; yerel test ile gerçek API testini ayrı raporla.

## Bu incelemede yapılmayanlar

Depo ana dalı ve üretim veritabanı değiştirilmedi. Arşiv Edge Function'ı yalnızca erişim katmanı olarak kullanılır; tabloya yazma veya ham arşiv satırı importu yoktur. OpenAI anahtarı yapılandırılmadı ve ücretli çağrı yapılmadı. Excel kaynakları içe aktarılmadı. Açık draft PR var; Actions job’ları billing limit nedeniyle başlayamadı. Bu rapor kapsamın tamamlandığını iddia etmez.

