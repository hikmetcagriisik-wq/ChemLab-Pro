# ChemLab Pro v166 · Reçeteden ölçülen kurutma sonucuna

[Kaynak sürümü](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/tree/e7bb1f86c8a45bd2e8cd2834f73b65ee248cc028) · [Başlangıç raporu](v166-baslangic.md) · [Kullanım](studyo-v166.md) · [Windows](windows-v166.md) · [Geri dönüş](release.md)

## Değişiklik

Önceki sürümde birbirini tutmayan iki ayrı 100 kg hesabı kabul edilebiliyordu. Yeni hesap konsantre, taşıyıcı ve ilave suyu tek tek reçeteyle eşleştiriyor. Çelişkili sağlayıcı yanıtı ve eski pilotla tartıma geçiş engelleniyor. Kuru maddesi farklı girdiler kütleleriyle ağırlıklandırılıyor. Reçete, proses ve rapor aynı yaş besleme miktarını kullanıyor. Ekstraksiyon sonrası tozlaştırma ayrı bir aşama olarak kalıyor.

## Sentetik deneme

1. **Spirulina sprey kurutma 250 kg** yazın ve **Çevrimdışı pilot oluştur** seçin. İlk karttaki **Kurutma dengesi** bölümünü açın. 75 kg konsantre, 27,6315 kg taşıyıcı ve 147,3685 kg ilave su ile yaş besleme 250 kg. Reçetedeki kuru madde 37,499925 kg. Hedef nem %4 iken kayıpsız teorik toz 39,062422 kg. Ölçüm öncesi gerçek verim bilinmiyor.
2. Ölçümlere sırasıyla 250 kg, %15, 30 kg, %5 ve aynı yöntemle ölçülmüş 10 ve 60 E1% girin. Giren kuru madde 37,5 kg ve toplanan 28,5 kg. Kuru madde geri kazanımı %76. Kuru bazda renk retansiyonu yaklaşık %94,74. Toplam renk geri kazanımı %72. Toz nemi hedefi aşıyor. 80 kg toz girdisi bu koşullarda kütle dengesini bozuyor ve rapor engelleniyor.
3. Ölçümler başka öneriye geçmedi. 125 kg için teori yaklaşık 19,53 kg oldu. Proses ekranında metin raporu indirildi. Sürüm değişince eski rapor engellendi. Geçici girişleri ölçek değiştirmeden veya sayfayı yenilemeden önce indirin.
4. Bağımsız örnekte 10 kg kuru madde ve %5 hedef nemle teorik kütle 10,526316 kg. Taşıyıcı veya geri kazanım varsayımı gerekmedi.

## Doğrulama

- Başlangıç b91c3f0. 50cbc7a hesaplar, c9b4451 stüdyo, e7bb1f8 belgeler. Temiz kurulum için npm ci --ignore-scripts çalıştı. Başlangıçta 787, son npm test çalışmasında 794 test geçti. Hata ve atlama yok. npm run check:release ile 51 dosya kontrol edildi. Sürüm betiği dış servis bağlantısı sınamaz.
- 21 katalog girdisi, üçer kurutma seçeneği ve dört kütle ile 252 denge kontrolü. Sayısal tutarlılık, malzemenin tesiste uygulanabilirliğini kanıtlamaz.
- Edge üzerinde 30 tarayıcı betiği. İki profil, şifreli eşitleme, çakışma, çevrimdışı kabuk, ölçüm koruması, arşiv, iptal, kesinti, kotalar ve yeniden açma dahil. WebKit ile 11 ürün senaryosu, uzman kararı ve kurutma karşılaştırması ayrıca sınandı. 320, 390 ve 1440 piksel tarayıcı görünümleri kullanıldı. Fiziksel telefon testi yapılmadı.
- ZIP açıldı ve imzalı Node.js 24.22.3 doğrulandı. 377 kaynak dosyası Git ile ve 107 taşınabilir uygulama dosyası kaynak paketiyle karşılaştırıldı. Fark yok. Windows başlatıcısı, aynı kökene dönüş, tek kullanımlık bağlantı, Host ve Origin reddi, üç yeniden başlatma ve 250 kg aktarım geçti. Paket içinden kurutma ve rapor üç genişlikte tekrar sınandı. 37 sayfalık kılavuzda 33 görsel yüklendi.
- Windows kişisel plan ve API yolları ayrı sentetik oturumlarla sınandı. Yerel imzalı test kimliklerinden biri kabul edildi. Hatalı nonce, hesap, hedef uygulama, süre ve sağlayıcı olmak üzere beş örnek reddedildi. Gerçek kullanıcı oturumu açılmadı. Uzman görevleri için OpenAI erişimi ve harcama ayarları ayrı doğrulanmalı.

## Sınırlar

Bu teslimde satın alma ve ücretli sağlayıcı çağrısı yapılmadı. Ek servis gideri 0 TL. Kişisel planın kalan hakkı, krediye geçişi ve gerçek API ücreti bilinmiyor. Başlatıcı kişisel hesap yetkisi sağlamaz. Kalıcı eşitleme, şirket arşivi ve üretim veritabanında değişiklik yapılmadı. Ölçüm, gıda güvenliği ve üretim kararı yetkili doğrulama gerektirir. Canlı sürüm 9ea26f9 olarak korundu. v166 yalnız geliştirme dalında ve Windows paketindedir.

## SHA-256

- ChemLab-Pro-v166-Kaynak.zip 0E002CD5618D24FFB07FD2A06D5544214D82C7A4E7A0DF98C6C85D241E1E455D
- ChemLab-Pro-v166-Windows.zip 28905AC717DCCA439BAC6048676624CC2B8D5B630A00E08D6AB022FCDF178FEB
- ChemLab-Pro-v166.pdf C7001239AD50EC9E4E14237D8CE8E3048A482420E22C5F4108F41F2F052DF7FC
