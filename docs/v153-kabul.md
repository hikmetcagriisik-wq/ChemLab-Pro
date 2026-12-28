# ChemLab Pro v153 · Arşiv işlev kararları

[Canlı uygulama](https://chemlab-pro-zhxr.onrender.com/) · [Kaynak](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/tree/e8877201a6b94662c21a8deed97f9238ea8d5579) · [Başlangıç](v153-baslangic.md) · [Kullanım](studyo-v153.md) · [Windows](windows-v153.md) · [Geri dönüş](release.md)

## Kullanım

1. **Excel arşivi aç** üzerinden çalışma kitaplarını seçip önizlemeyi inceleyin. Açılan tablolardan **Hammadde işlevlerini incele** bölümüne geçin. Eksik profillerde ağırlığı yüksek malzemeler önce sıralanır.
2. Kaynak sayfaları seçin. Hammaddenin bu üründeki belgelenmiş işleviyle belge kodunu ve sürümünü yazın. **Farkları gör** ile satır ve kapsam etkisini inceleyin. Yalnız istediğiniz satırları onaylayın. Aynı satır için kararı geri almak mümkündür.
3. Şifreli cihaz kasasında kaydedin ve .clav yedeği alın. Önceki kasayı değiştirmeden önce yedekleyin. Oturum kapanınca kaydedilmemiş kararlar silinir. Kaynak Excel dosyaları ve sunucudaki arşiv değişmez. Karar geçmişi yeniden yüklenen aynı şifreli kopyaya aittir.

## Doğrulama

- 06c3d42 işlev hesabı ve eşleştirme, 7b5d1fb ekran ve kasa, e887720 belge ve dönüş planı. Temiz kök ve desktop kurulumu yapıldı. Başlangıçta 707, son çalışmada 713 test geçti. Atlanan test yok.
- [Altı yeni test](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/blob/e8877201a6b94662c21a8deed97f9238ea8d5579/test/archive-roles.test.js) satır kimliği, karar, iptal, kapsam sınırları, geçersiz kayıt, şifreli dönüş, değişmiş kasa ve dış kontrollere yalıtımı kapsar.
- [Arşiv akışı](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/blob/e8877201a6b94662c21a8deed97f9238ea8d5579/scripts/browser-roles.cjs) 320, 390 ve 1440 pikselde ağ kapalıyken sentetik kaynakla sınandı. İki satırda sırasıyla 0 → 1 → 0 → 2 profil gözlendi. Kasa yedeği geri açıldı. Başka sekmenin yenilediği kasa eski sekmeden değiştirilemedi. Pilot karşılaştırması yerel kararı gösterdi. Oturum kapanınca içerik temizlendi. Düşük metin kontrastı giderildi ve görüntü tekrar incelendi.
- 21 ayrı tarayıcı programı geçti. Paralel yük altında browser-expert ilk denemede 5 saniyeyi aştı. Tek başına aynı sınırla geçti. Kasa ve klasör denetimleri değişikliklerden sonra yeniden geçti. Bu kontroller model sağlayıcıları için sentetik yanıtlar kullanır.
- [CI](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52327540942), [Node testleri](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52327540968) ve [AI erişim kontrolü](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52327540885/job/161837833503) geçti. İş kaydına göre gerçek sağlayıcı çağrıları atlandı.
- Render dep-dcp83pom7kps73acok7g dağıtımı e887720 ile açıldı. 48 uygulama dosyası eşleşti. OpenAI, uzman panelleri ve arşiv yapılandırılmış. Gemini kapalı. Yetkisiz status ve check-response istekleri HTTP 401 döndürdü. Canlı arayüzde 11 örnek, üç genişlikte yerel pilot ve cihaz arşivi akışları geçti.
- Windows ZIP açıldı. Node.js 24.22.3 imzası, yerel oturum, Host ve Origin sınırları, üç yeniden başlatma, 250 kg aktarımı, proses, parti düzeltme, deney ve arşiv senaryoları geçti. Kaynakta 290 dosya Git ile ve pakette 95 uygulama dosyası kaynak ZIP ile eşleşti. 23 sayfalık kılavuzdaki 20 ekran görüntüsünün yüklendiği ve alt bilgiyi örtmediği doğrulandı.

## Açık konular

- Gerçek yerel arşivde salt okunur sayım, Supabase üzerinde yalnız toplu sayım yapıldı. Özel sayımlar, dosya yolları, içerikler ve ticari adlar GitHub’a alınmadı. Uygulama testleri sentetik veriyle gerçekleşti. Özel belgeler üzerinden toplu karar atanmadı.
- Şirket ana listesiyle birebir 413 onaylı reçete eşleşmesi açık. Kapsam ölçümleri ürün kimliği sağlamaz. Tarayıcı ve masaüstü dosya okuma kuralları farklı olabilir. Belge kodu ve sürümünü kullanıcı beyan eder. Kasa geçmişi elektronik imza yerine geçmez.
- [Önceki gerçek API hatası](v151-kabul.md) için sınırın kalktığı doğrulanmadı. Gerçek model üretimi yapılmadı. Kişisel ChatGPT hesabının uygulamaya bağlanması açık. Windows paketi dış model çağırmaz. Fiziksel telefon ve fabrika doğrulaması ayrıca gerekir.
- Yeni satın alma, abonelik ve ücretli API isteği yapılmadı. Ek satın alma gideri 0 TL. Mevcut faturalar ve geliştirme kredisi tüketimi bilinmiyor.

## SHA-256

- Kaynak ZIP E7DDCC7471294217C5B35C781DF517458C6D6ECFC6469A21F17DD0AB6AA910C1
- Windows ZIP D1D66A5E951AC8E457FFAAB399BFDF2C2E567412D03B3E0586B5A8B9ABA1DC30
- PDF FBE6BB482B9956CCAEED2D914F8CCEC2DC24D53218E0A9837D219DA754D465D4
