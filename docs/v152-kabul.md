# ChemLab Pro v152 · Renk ve verim deneyleri

[Canlı uygulama](https://chemlab-pro-zhxr.onrender.com/) · [Kaynak](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/tree/f36803f240ba933982631a3b819e19bda2bb3494) · [Başlangıç](v152-baslangic.md) · [Kullanım](studyo-v152.md) · [Windows](windows-v152.md) · [Yöntem](../RESEARCH_INDEX.md) · [Geri dönüş](release.md)

## Nasıl denenir

1. **Ürün tasarla** ile bir pilot çalışması açın. Uygun reçetede **Deney tasarla** seçin. Yalnız karıştırma hızı ve süresi bağımsız değiştirilebilen, aralığın tümü önceden değerlendirilmiş pilotlar içindir. Kritik güvenlik işlemlerinde kullanmayın.
2. Cihaz, lot ve yöntem kodlarını, sınırları ve hedefleri kaydedin. 11 ayrı hazırlamada ölçülen ΔE00, net verim ve iki belirsizliği girin. Üç merkez tekrarı aynı numunenin art arda okunmasından oluşmamalıdır.
3. Haritada bir hücreye dokunun. Yıldız varsa bağımsız doğrulama için önerilen ayardır. Tahmin ölçüm sayılmaz. Belirsizlik, uyumsuzluk veya daha iyi bir mevcut ölçüm öneriyi engelleyebilir. Hatalı bir seri için yeni seri açın. Üretim ve kalite durumu değişmez.

## Kanıt

- 57cafba hesap, fcb6b8d uygulama ve yedek, f36803f yöntem ve kullanım belgeleri. Kök ve desktop bağımlılıkları temiz çevrimdışı kuruldu. Başlangıçta 700, son çalışmada 707 test geçti. Atlanan test yok.
- [Yedi yeni test](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/blob/f36803f240ba933982631a3b819e19bda2bb3494/test/response-study.test.js) eğrilik, etkileşim, zayıf uyum, belirsizlik, hedef dışı sonuç, sıra, yedek çakışması ve bağımsız doğrulamayı kapsar. Geliştirme sırasında yeni doğrulama satırının kendi adayını karşılaştırmadan çıkarabildiği görüldü. Öneri ilk 11 ölçümle sınırlandı ve testler yeniden geçti.
- [Deney akışı](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/blob/f36803f240ba933982631a3b819e19bda2bb3494/scripts/browser-study.cjs) 320, 390 ve 1440 pikselde 11+1 sentetik kayıt, 81 hücre, ağ kapalıyken çalışma, eski ekranın temizlenmesi ve şifreli .clpf dönüşünü denetledi. 390 pikselde yeniden yükleme ve ayrı tarayıcı profili de sınandı.
- Windows x64 paketinde Node.js 24.22.3 imzası, tek seferlik giriş, geri döngü, Host, Origin, üç yeniden başlatma ve 250 kg aktarımı geçti. Kaynak paketindeki 283 dosya Git ile, Windows paketindeki 94 uygulama dosyası kaynak paketle eşleşti. Kılavuzun 22 sayfasında 19 görsel yüklendi ve alt bilgi sınırları doğrulandı.
- Yerelde 20 tarayıcı sınama programı geçti. Windows paketi içinde proses, parti düzeltme ve yeni deney senaryoları üç genişlikte ayrıca geçti. Canlı arayüzle 11 yerel ürün örneği, üç genişlikte hedef ve pilot kaydı ile bağımsız deney senaryosu doğrulandı. Tüm ölçümler sentetikti.
- [CI](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52281220684), [Node testleri](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52281220665) ve [AI erişim kontrolü](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52281220592/job/161681728721) başarılı. Son işin kaydı gerçek sağlayıcı çağrılarının atlandığını doğruluyor.
- Render dep-dcp43ce1egvs73cav93g dağıtımı f36803f ile açıldı. 47 uygulama dosyası eşleşti. OpenAI ve uzman panelleri yapılandırılmış. Gemini kapalı. Erişim anahtarı olmayan status ve check-response istekleri HTTP 401 döndürdü.

## Açık kalanlar

- [Önceki OpenAI anahtar sınırının](v151-kabul.md) kalktığı doğrulanmadı. Sağlayıcı sınamaları sentetikti. Gerçek bir rapor üretilmedi. **OpenAI bağlantısı ve kullanım durumu** bölümünde ayrı yetkiyle kontrol edilebilir. Kişisel plan bağlantısı doğrulanmadı. Yerel Windows paketi dış model çalıştırmaz.
- Bu turda yeni satın alma, abonelik veya ücretli API çağrısı yapılmadı. Ek satın alma gideri 0 TL. Mevcut hizmet faturaları ve geliştirme kredisi tüketimi bilinmiyor. Ticari veri ya da üretim veritabanı değiştirilmedi.
- Gerçek cihaz ve lot doğrulaması, fiziksel telefon ve 413 reçetenin birebir arşiv eşleşmesi açık. İki yanıt ve iki karıştırma değişkeni destekleniyor. Maliyet, duyusal değerlendirme ve uzun dönem stabilite bu yüzeyin dışında. Bölge içindeki tahminler saha doğrulaması gerektirir.
- Tarayıcıdaki tesis verisi şifresizdir. Çalışma ve kasa yedekleri ayrıdır. .clpf dosyası ile aynı çalışma sürümünü koruyun. v151 yeni deney geçmişini göstermez.

## SHA-256

- Kaynak ZIP 55821D9C656BF21E26193A3CF25E6E43BA6557111871A21DE96B326C368E6536
- Windows ZIP 19D6731644162BB825541C8E659C1F9DE8BA0227DCE649F8F74A50786BD898BD
- PDF D0C4B4BB4FEA9DA4924DE7BFDE82C2F67B93BC2EC37CC539ADF0006C99097CDD
