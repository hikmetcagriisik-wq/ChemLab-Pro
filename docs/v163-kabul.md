# ChemLab Pro v163 · Pilotların ticari ve teknik karşılaştırması

[Kaynak](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/tree/3b5559984a6d6a0bc20a2ad4fafed2bfa2dd0731) · [İnceleme](v163-baslangic.md) · [Kılavuz](studyo-v163.md) · [Windows](windows-v163.md) · [Plan kapsamı](v163-plan-uygunluk.md) · [Geri dönüş](release.md)

## Kullanıcı için değişiklikler

**Stok, cihaz ve maliyeti karşılaştır** bölümü yerel fikirler, OpenAI danışmasından eşleşen teknik adaylar ve ana reçete listesinden açılır. Stoklar aynı tanımlı kalemler için tek sefer girilir. Ticari formu farklı ürünler ayrıdır. Pilotlar birbirinden bağımsızdır. Senaryo değerleri panele özeldir. Teknik proje, pilot, yazdırma ve yedek dosyalarına aktarılmaz.

Stok sınırı, kısıtlayan girdiler, eksik alım, kütle dengesi, cihaz üst ve alt yükü, terazi çözünürlüğü ve mevcut pazar ön kontrolü birlikte gösterilir. Koşullar sağlandığında verilen varsayımlarla gider, katkı ve basit geri dönüş hesaplanır. Pozitif katkı yatırım kararı vermez. Ölçüm, satış veya üretim izni oluşturulmaz.

## Kabul çalışması

- 5a9bf08 hesap ve birim testleri, 3ec7833 stüdyo ve tarayıcı denetimleri, 5ce4aa1 kılavuz, 3b55599 çevrimdışı tarayıcı testi ile kişisel erişim değerlendirmesi.
- Temiz kurulumda 759, geliştirme sonrası 764 test geçti. Sürüm denetimi 51 dosyayı kontrol etti.
- İlk browser-check koşusunda yeni modül önbellekte vardı, testin beklediği dosya listesinde yoktu. Liste güncellendi. Ağ kesildikten sonra sayfa yenilenip 10 kg ihtiyaç, 8 kg stok ve 2 TL/kg için 4 TL eksik alım da denetlendi.
- 15 tarayıcı denetimi çalıştı. browser-check, browser-method, browser-sync, browser-archive-comparison, browser-vault, browser-acceptance, browser-windows-api, browser-assessment, browser-parallel, browser-recovery, browser-access, browser-infinity, browser-retained, browser-continuity ve browser-feasibility.
- 320, 390 ve 1440 pikselde çevrimdışı stok karşılaştırması, girdi değişiminde eski sonuçların temizlenmesi, aynı adaydan pilota geçiş ve başka sekmede tesis güncellemesi sınandı. İki ayrı Edge profilinde şifreli eşitleme ve çakışma denetlendi. Sentetik OpenAI uzman akışında karşılaştırma yeni çağrı yapmadı. Senaryo fiyatı teknik kayda eklenmedi.
- Örnek iki alternatiften yalnız birinin özel hammaddesi yetersizdi. Hesap girilen stoğu her pilot için ayrı değerlendirdi. Tüm stoklar yeterliyken 250 kg girişte 400 TL malzeme ve 100 TL ek giderle 200 kg satılabilir ürün varsayımı 2,50 TL/kg birim gider, 4 TL/kg satış ve 500 kg/ay talep 750 TL/ay katkı verdi. 2.250 TL ek yatırım için basit geri dönüş 3 ay oldu. Bu veriler sentetiktir.

## Teslim durumu

Yerel önizleme ve geliştirme dalı kontrol edildi. Ana dal ve mevcut Render hizmeti bu rapor hazırlanırken v162 (9ea26f9) üzerinde. v163 yayın onayı bekliyor. Bu nedenle v163 için canlı sonuç veya GitHub Actions başarısı bildirilmedi.

## Windows paketi ve sınırlamalar

- Node.js 24.22.3 imzası, üç yeniden başlatma, 250 kg pilot, Windows oturum yalıtımı ve API sınırı kontrol edildi. Çıkarılmış Windows paketiyle üç genişlikte fizibilite ve sekmeler arası temizlik yeniden denendi. Kaynakta 356 dosya ve taşınabilir pakette 103 uygulama dosyası Git ile karşılaştırıldı. Türkçe kılavuzda 33 sayfa ve 30 görsel doğrulandı.
- Tesis profili yalnız seçilen giriş cihazı grubunu denetler. Gerçek kullanılabilir stok, ticari form, kapasite, talep, mevzuat ve pilot ölçümleri yetkili doğrulama gerektirir. Tüm reçete kimlikleri, fiziksel telefon ve fabrika kabulü açık.
- Gerçek OpenAI model yanıtı doğrulanmadı. Önceki harcama sınırının kalktığı veya krediye geçişin kapalı olduğu teyit edilemedi. Gerçek kişisel giriş yapılmadı. Kişisel taslak denetimi uzman paneli entegrasyonu sayılmadı. Sunucu hesabı, üretim verisi ve ücretli hizmetler değiştirilmedi. Yeni satın alma 0 TL. Geliştirme kredileri ve önceki fatura bilinmiyor.

## Dosya doğrulama · SHA-256

- ChemLab-Pro-v163-Kaynak.zip 217E938D9540BA5683E47D1D3A8FA87E694C71730189E22564DF187A7C7F7F5B
- ChemLab-Pro-v163-Windows.zip BAF35847EF5576F0810AC6F8D682FCE88C736CDAEC8F0DF51C69B9E417354A08
- ChemLab-Pro-v163.pdf 96B1504AB14917AC2A2C51CEE0FCEE39705B160DE037D9B89E909F108A6C5508
