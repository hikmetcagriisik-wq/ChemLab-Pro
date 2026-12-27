# ChemLab Pro v140 · canlı kabul ve devam kaydı

[Uygulama](https://chemlab-pro-zhxr.onrender.com/) · [Ana sürüm](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/tree/5ab9d63824df292bc4e4244782b0a95ba88dfc5b) · [Windows kaynakları](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/tree/2949bb8ca92567ea0d5eb11a3a9312582a65328f) · [Kullanım](studyo-v140.md) · [Windows](windows-v140.md)

## Karar

Web sürümü Render ana hizmetinde yayında. Yerel mühendislik ve yayın arama yolları kullanılabilir. **Gerçek OpenAI üretimi kabul edilmedi.** Tam otomatik danışmanlık, bütünleşik modelden üretime geçiş ve fiziksel tesis doğrulaması açık. Bu sürüm fabrika üretim izni vermez.

## Başlangıç ve değişiklikler

Önceki ana sürüm c9eaf0e ve geliştirme başlığı bcdee0e korunarak devam edildi. PR #176 birleşmiş durumdaydı. Önceki gerçek API çağrısında sınıflandırılamayan 429 görülmüştü. Başlangıçtaki 578 testin kapsamadığı durumlar arasında modelin listelenmesi ile yanıt verebilmesinin ayrılması, eksik Responses durumu, iki proje de revizyonsuzken eski yanıtın uygulanması ve çevrimdışı danışmanın eksikliği bulunuyordu.

- 1d802d3 ile kimlik denetimli katalog sorgusu, hata sınıfları, tamamlanmamış yanıt reddi ve bağlantı paneli eklendi.
- 72ea5e1 ile aynı formülasyon motorunda aday seçimi, belirti analizi, risk defteri, beş neden ve bireysel kontrol grafiği eklendi.
- 0fd57ae ile sekiz genel konuda yayın takibi, deneye yayın bağlama, oturum ve proje değişikliği denetimi eklendi. Günlük takip açık ve görünür sekme gerektirir. İçerik yayıncıya ait olabilir. Üretim formülüne kendiliğinden uygulanmaz.
- 5ab9d63 ile sürüm, test, kurulum ve dönüş belgeleri güncellendi. 2949bb8 ile masaüstü başlatıcısı yerel kullanıma paketlendi. Masaüstü değişikliği geliştirme dalındadır. Sunucuda ayrı bir uygulama çalıştırılmaz.

## Gerçek sağlayıcı tanısı

| Aşama | Gözlem |
| --- | --- |
| Model kataloğu | Yapılandırılan model göründü |
| Responses | 10 kg kuru madde, %5 hedef nem, 1 sentetik istek, 0 tamamlanan yanıt |
| Sonuç | HTTP 429 · api_key_spend_limit_exceeded |
| İşlem | Tek sürümlük başlangıç kontrolü kapatıldı. Aynı istek tekrarlanmadı. Model değiştirilmedi. |
| Maliyet | Yeni satın alma, limit artışı, bakiye yükleme ve abonelik yok. Gerçek API token sayısı ve bedel dönmedi. |

[OpenAI hata kodları](https://developers.openai.com/api/docs/guides/error-codes) bu kodu API anahtarının aylık harcama sınırıyla ilişkilendirir. Aylık yenilenmeyi beklemek mümkündür. Hesap yöneticisi [anahtar ayarlarını](https://platform.openai.com/settings/organization/api-keys) inceleyebilir. Sunucudaki geçici beklemenin sona ermesi veya yeniden başlama limitin açıldığını kanıtlamaz. Hesap durumu değişmeden ücretli çağrı tekrarlanmamalıdır. Sonraki kabul için yetkili hesapla tek sentetik talep, uzmanların gerçekten dönen değerlendirmeleri, denetim, yeni sürüm ve rapor yeniden sınanmalıdır. ChatGPT planı ve OpenAI API ayrı yetkilerdir. Kişisel oturum gerçek hesapla denenmedi.

## Çalıştırılan kontroller

| Denetim | Sonuç ve kapsam |
| --- | --- |
| Temiz bağımlılık kurulumu | Node 24.22.3, npm ci --ignore-scripts --no-audit --no-fund ile kök 71 ve desktop 1 paket. Bağımlılık açığı taraması bu komutta yoktur. |
| npm test | 592 geçti, 0 hata, 0 atlama. İlk koşudaki üç eski yanıt örneği Responses biçimine taşındı. Eksik durum ve boş yanıt ayrıca reddedildi. |
| npm run check:release | Yerel sürüm ve canlı SHA, erişim koruması, 38 dosya doğru. Canlı arşiv yapılandırması doğrulandı. --require-openai ile yapılan ek denetim kota beklemesinde başarısız. |
| Tarayıcı | Edge Chromium, 13 bölüm × 320, 390 ve 1440 px. Çevrimdışı açılış, API önbelleği dışlama, kasa, pilot, revizyon, iki profil, şifreli eşitleme, çakışma ve geri yükleme geçti. |
| Stüdyo | browser-infinity ile iki simüle OpenAI çağrısı, kimlik farkı, yarım kalmış görev, iptal, başka sekmede proje değişimi ve eski yanıt reddi. İlk test kapalı talep alanını bekledi. Düzeltilip üç genişlikte tekrar geçti. |
| Yayınlar | Gerçek genel arama, OpenAlex 8, Crossref 5, DOAJ 5, Europe PMC 8. 17 resmî referansın 9 metin yanıtı var. Radar önbelleği, yinelenen kayıt, aktarım ve 429 tarayıcıda sentetik. |
| Veri | PGlite ile yerel PostgreSQL izin, izolasyon, sürüm ve geri yükleme. PostgREST aktarımı simüle. Sentetik çevrimdışı envanter kontrolü geçti. Üretim veritabanı değiştirilmedi. |
| Windows | ZIP tekrar açıldı. Paket içindeki imzası geçerli Node ile Edge 390 px, 250 kg pilot, tek kullanımlık bilet, yanlış Origin ve Host, korumalı çerez, kapalı ağ işlemleri ve yeniden başlama geçti. Kişisel oturum yenileme ve iptal testleri sentetik. Çift tıklamanın işletim sistemi arayüzü ayrıca gözlenmedi. |

[GitHub CI](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52028380163), [Node](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52028380107) ve [canlı kontrol](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52028380078) başarılı. Son işin adı tek başına model çıkarımını doğrulamaz.

## Uygulama örnekleri

Hem yerel hem yayımlanmış adreste 11 sentetik ürün senaryosu tarayıcı motoruyla sınandı. Canlı URL sınamasında yazma ve yetkili ağ istekleri engellendi.

- Berrak mor içecekte 250 kg ve pH 3,4 korundu. Ticari form eksik olduğunda hedef doz boş kaldı. 85 °C ve 30 saniye fikir ekranında birlikte gösterildi. İkinci pilot seçimi ve eski talep reddi ayrıca sınandı.
- Tiramisu kuru karışımında kahve ve şeker, ketçapta su fazı ve mayonezde O/W kontrol edildi.
- E150A için besleme, fıstık yeşili W/O, karotenoid O/W, siyah havuç kolonu, spirulina sprey beslemesi, Cajun çeşnisi ve koşullu parlatıcı denetlendi.
- Mayonez ayrışmasında yerel hipotez ve deney, 8 × 3 × 4 için 96 risk puanı ve referans dışındaki ikinci gözlem doğrulandı. Bu sonuçlar tesis ölçümü değildir.

## Yedek ve kalan sınırlar

Tesis defterini, projeyi ve şifreli arşivi ayrı yedekleyin. Boş profilde geri yüklemeyi sınayın. Eski tarayıcı profilini silmeyin. [Geri dönüş yöntemi](release.md) önceki sağlıklı c9eaf0e sürümünü kullanır. Windows ZIP SHA-256 değeri 9EC24B6065A0D88E7BF9217927251429F307C5109E98A538847C939883E1AC07.

Sunucu belleğindeki uzman işi yeniden başlatmayı aşmaz. Tarayıcı yerel kayıtları aynı profili kullanan kişilerden yalıtılmaz. Sürekli kapalı sekme takibi, tüm patent ve mevzuat değişikliklerinin izlenmesi, dış ticari veri tabanları, fiziksel cihazlar, üretim hattı, şirketin gerçek 413 kayıtlı kitabı ve çok sunuculu kalıcı kota bu kabulde doğrulanmadı. Ölçüm, raf ömrü, proses güvenliği, mevzuat ve seri üretim için yetkili insan kontrolü gerekir.
