# ChemLab Pro v161 · Uzman kararları ve yarım işler

[Canlı uygulama](https://chemlab-pro-zhxr.onrender.com/) · [Sürüm](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/tree/ef336b7e96c8ff6fcedb989c4eb3e7b489909874) · [Başlangıç](v161-baslangic.md) · [Kılavuz](studyo-v161.md) · [Windows](windows-v161.md) · [Geri dönüş](release.md)

## Kullanıcı için değişiklikler

**Panel ve rol dökümü** ile her uzmanın yanıtını, bekleyen veya eksik değerlendirmeyi ve açık teknik kararı kontrol edin. Kayıtlı bir bulgu ayrıca teknik duruş içerebilir. Rol sayısını model çağrısı, bilimsel doğruluk veya üretim onayı olarak kullanmayın.

Duruş içeren yarım işi yerel pilota aktarmayın. Çelişkide ölçüm yöntemini, matrisi ve ilgili aşamayı inceleyin. Teknik değerlendirmesi tamamlanmamış son raporda yeni üretim tasarımı ve fikir sentezi yapılmaz. Önceki pilot varsa **Önceki çalışmaya dön** ile açın. Kesintiden sonra eski şifreli kayıtta tüm bilgiler bulunmayabilir. v161 öncesi notlarda kapsam ayrıca doğrulanmalıdır.

## Teknik sonuçlar

- 7dc64ff sunucu ve ortak karar kurallarını, 91e0aba stüdyo ve kurtarma ekranını, ef336b7 kullanım belgelerini güncelledi.
- Temiz kurulum ve ilk 750 test başarılıydı. İlk değişikliklerden sonra kayıt şemasında aynı alan adının kullanılması testte yakalandı. Rol dizisi reçete satırlarından ayrıldı. Yalıtılmış rapor kontrolünde uzmanlık verisi olmayan yanıtlar için eski yol korundu. Son koşuda 756 test ve 50 dosyalık denetim geçti.
- Yerelde 12 tarayıcı programı çalıştı. browser-check, browser-method, browser-sync, browser-acceptance, browser-infinity, browser-access, browser-parallel, browser-continuity, browser-recovery, browser-windows-api, browser-retained ve browser-assessment.

| Sentetik senaryo | Gözlem |
|---|---|
| 320 piksel | Mükerrer güvenlik satırındaki duruş, geçerli bulgu olmadan da saklandı. 429 sonrasında yenileme aktarımı açmadı. |
| 390 piksel | Berrak mor içecekte 3–4 ile 5–6 pH sınırları çelişti. İki rolün duruşu korundu. Eksik denetimle bekleyen koordinasyon ayrıldı. |
| 1440 piksel | Kayıtlı mayonez pilotu varken yeni üretim talebinde stabilite incelemesi açık kaldı. Dört panel sonrasında ek tasarım çağrısı yapılmadı. Önceki pilot verileri aynı kaldı. |
| İzinli aktarım | Açık duruşsuz kesintide çevrimdışı yerel pilot çalıştı. Uygun sentetik uzman sonuçlarıyla 250 kg ve 150 saniyelik talep fikirden pilota geçti. |
| 320, 390 ve 1440 piksel | Berrak mor içecek için dört panelde 22 rolün durum satırı ayrı ayrı kontrol edildi. Kullanılan rol sayısı talebe göre değişir. |
| Yedek ve eşitleme | İki yalıtılmış Edge profilinde şifreli aktarım, çakışma birleştirmesi ve indirme sınandı. |

## Kurulum ve yedek

ZIP dosyasını ayrı bir klasöre çıkarıp Baslat.cmd ile yerel araçları açın. Yetkili OpenAI API için bu konsolu kapatıp desktop/OpenAI.cmd kullanın. Anahtarı yalnızca maskeli Windows alanına girin. Proje, tesis defteri ve şirket arşivini ayrı yedekleyip boş profilde geri yüklemeyi doğrulayın. Kesintiden kalan yerel kayıt tam yedek değildir.

## Yayın denetimi

- [ChemLab Node tests](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52504475319) ve [ChemLab Pro CI](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52504475253) günlüklerinde ayrı ayrı 756 test geçti. [AI erişim testi](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52504475216) kimliksiz erişimin engellendiğini doğruladı. Model isteği atlandı.
- Render dağıtımı dep-dcpp0bc9v7es73f7m4eg ve canlı sağlık yanıtı ef336b7e96c8ff6fcedb989c4eb3e7b489909874 ile eşleşti. Erişim zorunlu ve Windows oturumu kapalı. Dört yetkisiz istek 401 döndü. Sürüm ve 50 dosya doğrulandı.
- Canlı arayüzde 11 ürün için yerel kontroller ve üç ekran boyutunda dört panelin rol dökümü, sentetik uzman incelemesi ve pilota aktarım sınandı. Uzman incelemesinde yalnızca arayüz dosyaları canlı uygulamadan geldi. API trafiği geçici yerel test sunucusuna yönlendirildi. Canlı veri veya kullanıcı oturumu kullanılmadı.
- Windows ZIP içinden Node.js 24.22.3 imzası, üç yeniden başlatma, 250 kg pilot, uzman akışı, üç karar senaryosu ve oturum sınırı denetlendi. Kaynak ZIP içindeki 342 dosya ve paketteki 100 uygulama dosyası Git ile eşleşti. PDF içinde 31 sayfa ve 28 görsel kontrol edildi.

## Sınırlar ve maliyet

Gerçek OpenAI yanıtı bu sürümde doğrulanmadı. Test süreci sağlayıcı sınırında sentetik yanıtlar kullandı. Önceki harcama engelinin kalktığı veya hesap bakiyesi doğrulanamadı. Kişisel ChatGPT planı, Gemini ve yeni ücretli hizmet açılmadı. Satın alma gideri 0 TL. Mevcut faturalar ile geliştirme kredisi tüketimi bilinmiyor.

Şifreli takip yerel tarayıcı verisine ve aynı oturuma bağlıdır. Windows API oturumunda aynı sekme gerekir. Sunucu veya cihaz kaydı her durumda kalıcı değildir. Sunucudaki takip danışmada 35 dakika, üretimde 50 dakika ile sınırlıdır. Kaynak kayıtları ve uzman notları kısaltılmış olabilir. İzinli yerel aktarım sonrasında tarayıcıdaki pilot taslağı şifresiz olabilir. Duruş işareti olmayan kayıt da üretim izni sağlamaz.

Üretim veritabanında değişiklik yapılmadı. Kullanıcının özel arşivindeki 413 reçetenin bire bir eşleşmesi, fiziksel telefon, bağımsız laboratuvar ve fabrika doğrulaması açıktır.

## Dosya doğrulama · SHA-256

- ChemLab-Pro-v161-Kaynak.zip 23E8CD024A1CEFFFADF89650890AB72B3DDF29E935AEB641983D56D4D3BB78BD
- ChemLab-Pro-v161-Windows.zip B65910C4FD17CDD8B56B31FA8FBADCAA79D607F511C1A7147B8AD3009E3B4214
- ChemLab-Pro-v161.pdf 41236E3A3DD71D980095E60C0884765C0B899C928F548E24B8CCE6129FD2477A
