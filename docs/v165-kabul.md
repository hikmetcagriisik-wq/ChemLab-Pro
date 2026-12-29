# ChemLab Pro v165 · Uzman önerisinden ölçüme

[Kaynak sürümü](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/tree/deb4ed9c8f03bda699218dcf716253b99916238b) · [İnceleme](v165-baslangic.md) · [Kılavuz](studyo-v165.md) · [Windows](windows-v165.md) · [Geri dönüş](release.md)

## İş akışındaki değişiklikler

- Mayonez talebiyle emülsiyon, kolloid ve reoloji, ketçapla reoloji ve tiramisu kuru karışımıyla duyusal inceleme görevleri açıldı. Süre ve sıcaklık hedefi birlikte girildiğinde ısı ve kütle transferi de incelenir.
- Fikir geliştirme ve üretim işinde her teknik rolün ilk bulgusu ayrı denetçi ve koordinatör yanıtıyla eşleştirilir. Kontrol dört model çağrısı içinde çalışır. Daha uzun karşı inceleme token tüketimini artırabilir. Son sentez ve tasarım çağrıları ayrıca sayılır.
- Kapsamda eksik veya beklenmeyen yanıt varsa pilot engellenir. Eksik ilk bulgu beklenen rol sayısından düşülmez. Eski kayıtlar önceki kapsamıyla görülür. Yarım kalan eski işler yeni kapsamda otomatik gönderilmez.
- **Deney sonucu ve performans → Uzmanların deney önerileri** içinde ilk bulgu, teknik gerekçe ve deney yer alır. Deney plana aktarıldıktan sonra yöntem, ölçüm, belirsizlik ve sınırlar kullanıcı tarafından girilir. Kayıtlar proje, sürüm, reçete, üretim koşulları, pilot kütlesi, öneri kaynağı ve deney metniyle eşleşir. Sayı, ölçüm bağlantısını bildirir. Uygunluk veya model doğruluğu bildirmez.

## Kanıtlar

- Ana dalın başı 9ea26f9, önceki geliştirme sürümü 8e134e3. PR #176 birleşmiş. fab7788 teknik kapsam, 55c2e37 deney bağlantıları, deb4ed9 belgeler.
- npm ci --ignore-scripts ile temiz kurulum, başlangıçta 773 ve son npm test çalışmasında 787 başarılı test. Hata ve atlama yok. npm run check:release ile 51 dosya kontrol edildi.
- Berrak mor içecek, pH 3,4, 85 °C, 30 sn ve 250 kg hedeflerinde sentetik fikir → bağımsız inceleme → pilot → kalite kontrol deneyi → kayıt → yeniden açma zinciri 320, 390 ve 1440 pikselde geçti. 22 teknik rol 44 farklı deney önerisi verdi. Bunlar sentetik örneklerdir. Manuel test girdisinde belirsizlik ±0,2 iken sonuç sınırla örtüştü, ±0,05 senaryosunda aralık içinde kaldı. İki senaryo aynı fiziksel ölçümün belirsizliğini değiştirme önerisi vermez.
- Deney önerisi başlığının açık temadaki kontrastı düzeltildi. İlk tarayıcı denemelerinde plan seçimi için erişilebilir ad ve teknik duruştan sonra zaten açık olan düzenleyiciyi yeniden kapatan test adımı düzeltildi. Üç genişlikte tekrarlandı.
- Tekrarlanan öneriler ayıklanırken virgülün düşmesi 1,5 g ile 15 g ifadelerini aynı sayabiliyordu. Ondalık gösterimi koruyan karşılaştırma ve regresyon testi eklendi.
- İki profilde şifreli eşitleme, kayıt çakışması, yeniden başlatma, bağlantı kaybında kurtarma ve çevrimdışı işlemler sınandı. Kişisel plan ile API testleri ayrı sentetik oturumlarda yapıldı. Duruşlarda yeniden çağrı yapılmadı. Yetkili gerçek model ve fiziksel tesis denemesi yapılmadı.
- Masaüstü ve mobil Edge için sentetik profiller kullanıldı. 13 panelde taşma kontrolü, 11 yerel ürün senaryosu, kalite duruşu, lot karşılaştırma, renk eşleştirme, maliyet, proses ve şifreli aktarımlar geçti. Ek olarak ayrı test dizininde Playwright WebKit 27.2 çalıştırıldı. browser-acceptance ve browser-decisions senaryolarında Chromium yerine WebKit seçildi, dokunma ve mobil görünüm etkinleştirildi. 390 pikselde 11 ürün, 320, 390 ve 1440 pikselde öneriden ölçüme geçiş doğrulandı. Fiziksel iPhone ve Safari sınanmadı.
- Taşınabilir Windows paketindeki imzalı Node.js v24.22.3 ile oturum, tek kullanımlık bilet, Host, Origin, korumalı çerez, yeniden başlatma ve tarayıcıda pilot testleri geçti. Açılmış paket üzerinden kişisel plan ve API için 320, 390 ve 1440 pikselde sentetik oturumlar çalıştı. Paket içindeki jose yerelde imzalanan bir geçerli örneği kabul etti. Hatalı nonce, hesap, hedef istemci, süre ve sağlayıcı içeren beş örnek reddedildi.
- Git kaynaklı 371 dosya, Windows uygulamasına giren 107 kaynak dosyası ve arşivler arasında sıfır uyuşmazlık. Türkçe kılavuz 35 sayfa ve 32 görsel içeriyor.

## Erişim ve işletim

Windows için Baslat.cmd çevrimdışı çalışır. desktop/ChatGPT.cmd yalnız uygun kişisel hesaba ve ayrı kullanım iznine açıktır. [Resmî giriş](https://developers.openai.com/siwc/token-sharing-open-source/sign-in) ve [kullanım şartları](https://openai.com/policies/sign-in-with-chatgpt-terms/) dikkate alınmalıdır. Ek kredilerin kapalı olduğu kullanıcı tarafından doğrulanmadan planı açmayın. Kapatmadan önce şifreli yedek alın. Eşleme silinirse eski profil otomatik açılmayabilir.

Paylaşılan hizmetin sağlık yanıtında OpenAI yapılandırması açık, Gemini kapalıydı. Gerçek kullanıcı oturumu, kullanılabilir kota, API harcama engelinin kalkması, yanıt kalitesi ve kullanım maliyeti doğrulanmadı. Satın alma 0 TL. Testte ücretli API çağrısı yapılmadı. Üretim veritabanında işlem yapılmadı.

## Tarayıcı kontrolleri

Depodaki 29 browser-*.cjs dosyasının tamamı çalıştırıldı. browser-windows-api testinin ikinci koşusunda CHEMLAB_TEST_PERSONAL=1 kullanıldı. Bu ikinci koşu listede browser-personal adıyla yer alır. Eski çift sağlayıcı testlerindeki iki yanıt da test verisidir. Gemini etkinleştirilmedi.

- browser-archive-comparison
- browser-vault
- browser-check
- browser-method
- browser-sync
- browser-acceptance
- browser-windows-api
- browser-assessment
- browser-parallel
- browser-recovery
- browser-access
- browser-infinity
- browser-retained
- browser-continuity
- browser-feasibility
- browser-personal
- browser-decisions
- browser-batch
- browser-colour-fit
- browser-reference
- browser-forecast
- browser-process
- browser-study
- browser-roles
- browser-folder
- browser-stations
- browser-follow-up
- browser-expert
- browser-pilot
- browser-rd-studio

## SHA-256

- ChemLab-Pro-v165-Kaynak.zip F67CFEB540EE7F160EE7FABB88FAFEFFCA50B60967CFF478C5ECF829AAA7A28E
- ChemLab-Pro-v165-Windows.zip F1DDCB4C46CF59F64E8F891AAE92097140970AEF7C9A10FBE959E8A604D56C6C
- ChemLab-Pro-v165.pdf C33A967CBA2F83DF78C97B6569B3E9C051C76FDB1FEEA9E198ACE7452EDA4C7D
