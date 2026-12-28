# ChemLab Pro v150 · Uzmanların karşı incelemesi

[Canlı uygulama](https://chemlab-pro-zhxr.onrender.com/) · [Kaynak](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/tree/2fe161bce2bf4348abad74807285db4125167976) · [Başlangıç](v150-baslangic.md) · [Uzmanlar](specialist-agents.md) · [Kılavuz](studyo-v150.md) · [Windows](windows-v150.md)

## Kullanım

1. **Fikir geliştir** veya **Ürün tasarla** seçin. Yalnız teknik hedefleri girin. Örneğin “Berrak mor içecek, pH 3,4, 85 °C, 30 sn, 250 kg” ile yerel pilot veya yetkili OpenAI çalışması açabilirsiniz. Gerçek OpenAI çalışması API tüketebilir.
2. Uzman kapsamını ve çağrı üst sınırını inceleyin. İki teknik panelin ardından bağımsız inceleme ve koordinasyon için ayrı çağrılar kullanılır. Ek web taraması ve reçete denetimlerinin ayrıca çağrıları olabilir. Dört panel aynı OpenAI modeli altında çalışır.
3. **Karşı inceleme** içinde bir bulguyu seçin. İlk görüş, denetçinin gerekçesi, koordinatörün yanıtı ve deney önerileri birlikte görünür. Bir kaynak kimliği yalnız kayıtla ilişkiyi gösterir. Yayının matrisi ve yöntemini kontrol edin.
4. Duruş varsa gerekçeyi ve çıkış deneyini inceleyin. Eksik yanıt ek tasarım veya sentezi durdurur. Karşılıklı yanıt alınması bilimsel kanıt veya üretim onayı vermez. Laboratuvar ölçümleri ayrıca kaydedilir.

## Değişiklikler ve kanıtlar

- cc63008 uzman sırasını ve yerel denetimi, 0073d45 kullanıcı ekranlarını ve testleri, 2fe161b yayın ve kabul belgelerini güncelledi. Yeni model, harici ajan, veritabanı veya ödeme altyapısı eklenmedi.
- [Denetim kuralları](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/blob/2fe161bce2bf4348abad74807285db4125167976/expert-peer.js) en fazla altı rolün ilk bulgusunu eşleştirir. Diğer bulgular ve aralıklar genel denetimde kalır. Metin tekrarları biçimsel karşılaştırılır. Anlamsal bağımsızlık ispatlanmaz.
- 664 başlangıç testi ve son koşuda 687 test geçti. Kök ve masaüstü paketleri kilit dosyalarından kuruldu. Eski kesinti simülasyonu geçerli denetim üretmediği için ilk regresyonda sentez kesildi. Simülasyon güncellendi. Yeniden başlatılan sunucuda eski paneller tekrarlanmadan altı denetim eşleşti.
- 18 Edge programı çalıştırıldı. 320, 390 ve 1440 pikselde karar ekranı, pH çelişkisi, onay, vazgeçme, kesinti ve ölçüm aktarımı sınandı. İki profilli veri eşitleme ve çevrimdışı kullanım geçti. 250 çift hedefli paçal ve 500 uygun olmayan örnek kontrol edildi. Proses testi 96 sentetik seri içerdi.
- [Sentetik sağlayıcı](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/blob/2fe161bce2bf4348abad74807285db4125167976/scripts/browser-decisions.cjs) ile tam fikir çalışmasında dört uzman paneli ve bir sentez çalıştı. Eksik koordinasyon veya pH çatışmasında dört panelden sonra ek istek gönderilmedi. Bu testler gerçek OpenAI hizmetini veya teknik doğruluğu sınamaz.
- Windows x64 paketi açıldı. Node.js 24.22.3 imzası, geri döngü adresi, tek kullanımlık giriş, Host ve Origin, üç yeniden başlatma, oturum ve 250 kg aktarımı sınandı. Çevrimdışı proses ve parti düzeltme üç ekran genişliğinde geçti. 268 kaynak dosyası Git ile ve Windows içindeki 91 uygulama dosyası kaynak ZIP ile eşleşti. 20 sayfalık kılavuzda 17 görselin yüklenmesi ve alt bilgi sınırları kontrol edildi.
- [GitHub CI](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52276320960), [Node](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52276320840) ve [erişim kontrolü](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52276320861/job/161665373193) geçti. Son işte yetkisiz istek reddedildi, günlük gerçek sağlayıcı çağrılarının atlandığını gösterdi.
- Mevcut Render hizmetinde dep-dcp3klvb9u1s73foj3k0 dağıtımı 2fe161b ile açıldı. Erişim ve 45 dosya doğrulandı. Sağlık yanıtında OpenAI, uzman panelleri ve arşiv yapılandırılmış. Yalnız OpenAI seçili. Gerçek anahtar yetkisi ve bakiyesi bu yanıttan anlaşılamaz.
- Canlı sayfada yerel motor 11 ürün senaryosunu geçti. Berrak mor içecekte hedefler korundu. Tiramisu, ketçap ve mayonez için farklı içerik ve fazlar doğrulandı. Diğer örnekler E150A, W/O fıstık yeşili, O/W karotenoid, siyah havuç kolon ekstraksiyonu, spirulina kurutma, Cajun çeşni ve E kodsuz parlatıcıydı. Yerel fikirden pilota, belirsizlik ve kayıt işlemleri 320, 390 ve 1440 pikselde geçti.
- Ek tarayıcı sınamasında yayımlanan arayüz dosyaları Render üzerinden okundu. API trafiği geçici yerel sunucuda sentetik sağlayıcıya yönlendirildi. İlk çalıştırmada yerel test aracındaki asenkron işlev tanımı düzeltildi. Sonrasında üç genişlikte eşleşme, eksik yanıt, çelişki ve deney kaydı denetimleri geçti. Üretim API hizmetine bu testten veri iletilmedi.

### Paketlerin SHA-256 değerleri

| Dosya | SHA-256 |
|---|---|
| ChemLab-Pro-v150-Kaynak.zip | `EFE5D2776BF339BF16EF35E70A14B21A6E99F7CEA831E8CF742371A6ED6EEE6E` |
| ChemLab-Pro-v150-Windows.zip | `640A37726DF91946AB5BD0412675C8B619767878A0D25EA84ED0A29DD7E7FA71` |
| ChemLab-Pro-v150.pdf | `EABF2D6AACB370C4A49A25503F8A65428B7846BF289419897558351240AABEB6` |

## Açık koşullar

- [Son doğrulanmış gerçek sağlayıcı hatası](v140-kabul.md) HTTP 429 api_key_spend_limit_exceeded. Mevcut anahtarın harcama sınırı değişikliği teyit edilemedi. Yeni ücretli istek gönderilmedi. Hesap yöneticisi erişimi ve bütçeyi doğruladığında sentetik içeriği olan gerçek uzman çalışması ayrıca sınanmalı. Kişisel ChatGPT hesabı bağlanmadı. Gemini devre dışı kaldı.
- Yeni satın alma, abonelik ve bakiye yüklemesi yok. Codex kredi kullanımı, önceki API bakiyesi ve mevcut barındırma faturası ölçülmedi.
- Fiziksel telefon, tüm özel arşivin 413 kayıtla mutabakatı, harici stok ve gerçek saha onayı açık. Sürekli çalışan bir dış ajan yok. Uzmanlar onaylanan görevde çalışır. Windows paketi yerel mühendislik içindir.
- **Sürüm geçmişi ve yedek** ile şifreli .clpf alın. Projeler ve arşiv kasasını ayrıca yedekleyin. Boş kişisel profilde geri yüklemeyi doğrulayın. Tarayıcıdaki yerel kayıtlar şifresiz olabilir. [Önceki sürüme dönüşte](release.md) yeni raporları koruyun. v149 görevini v150 üzerinde otomatik sürdürme yapılmaz. Üretim veritabanı değişmedi.
