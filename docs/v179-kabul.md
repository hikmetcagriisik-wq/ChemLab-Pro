# v179 kabul kaydı

Tarih 31.12.2026. Dal claude/optimistic-shannon-xm96tp, temel c69b364 (v179 taslağı) ve b5029b2 (canlı v178).

## Tamamlanan

- Kaynak bitki, ticari girdi formu ve hedef ürün formu ayrı okunur. Çelişki, iki form veya eksik kaynak çalışmayı model öncesinde durdurur.
- Aynı kimlik önizleme, uzman paneli, revizyon, aktarım, aşama incelemesi, kayıt ve metin çıktısında taşınır. Sunucu ile ekran uyuşmazsa model çağrılmaz.
- Elenen adaylar gerekçeleriyle gösterilir. Aday kalmazsa oran yerine sonraki deney veya en çok üç soru verilir.
- 200 g ve %2,5 için 5 g + 195 g gibi yerel tartım önizlemesi eklendi.
- Sektör nöbeti eklendi. Açık resmî kayıtlardan günlük bülten hazırlar, model çağrısı yapmaz.
- Devralınan taslakta sıvı ekstrakt ile sıvı konsantre farklı stok sayıldığı için v178’in seçtiği spirulina pilotu kaybolmuştu. Düzeltildi ve testle sabitlendi. 24 sentetik talepte aday sırası v178 ile aynı.

## Denetim

- node --test: 896 test, 895 geçti, 0 başarısız, 1 atlandı. Atlanan test Windows iletişim kutularıdır.
- npm run check:release: 60 arayüz dosyası. npm audit: 0 bilinen açık.
- scripts/browser-*.cjs: 42 programın tamamı Linux Chromium 159 ile geçti. Sağlayıcı yanıtları sentetiktir.
- browser-folder.cjs, yeni Chrome 400 pikselden dar pencerede klasör seçiciyi engellediği için yalnız o adımda 412 piksel kullanır. Diğer adımlar 320 ve 390 pikselde sürer.

## Gerçek bağlantı

- openFDA, FSA, Federal Register ve EFSA gerçek yanıtlarıyla okundu.
- GDELT geliştirme adresini kota nedeniyle reddetti. Haber taraması yalnız sentetik yanıtla sınandı.
- Canlı hizmetin sağlık yanıtı b5029b2 (v178) ve OpenAI yapılandırılmış durumda. v179 dağıtılmadı.

## Doğrulanmayan

- Gerçek OpenAI model yanıtı. Ücretli çağrı yapılmadı.
- Windows başlatıcıları, Edge ve WebKit. Bu ortamda çalıştırılamaz.
- Laboratuvar deneyleri, gerçek lot gücü, çözünürlük ve mevzuat uygunluğu.

## Sonraki adım

Yetkili dal gönderimi, inceleme ve açık yayın onayı. Dağıtımdan sonra /api/health gitCommit değeri doğrulanmalı, bülten bir kez elle hazırlanmalı.
