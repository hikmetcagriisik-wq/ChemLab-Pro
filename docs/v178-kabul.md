# ChemLab Pro v178 · Son üründe doz denetimi

[Uygulama](https://chemlab-pro-zhxr.onrender.com) · [Ana dala alınan kaynak](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/tree/b5029b253425a3ffb0716191e5b2fc92c0fc37cb) · [Başlangıç](v178-baslangic.md) · [Kılavuz](studyo-v178.md) · [Windows](windows-v178.md) · [Geri dönüş](release.md)

## Uygulama

Fikir geliştir veya Ürün tasarla alanına “Berrak mor içecek, pH 3,4, 85 °C, 30 sn, parti 250 kg, uygulama dozu 800 mg/kg” yazın. Hedef satırında %0,08 k/k görünür. Bu değer son ürüne eklenen preparat için kullanıcı hedefidir. Reçetenin 100 kg hazırlama bazından, aktif pigment miktarından ve ölçülen değerden ayrı tutulur.

Düşük, başlangıç ve yüksek deneme noktaları aynı son ürün için bildirilen uzman aralıklarının kesişiminde olmalıdır. Ayrıca hedef, deneme serisinin içinde kalmalıdır. Deney önerisi tek başına sınır oluşturmaz. Seri kırpılmaz ve ölçüm uydurulmaz. Tüm elenmeler doz kaynaklıysa fikir kartı sentezi atlanabilir. Üretim incelemesinde uygun olmayan aday geri çevrilir. Sınırlar ölçüm, hukuki izin veya üretim onayı sağlamaz.

Kapsam yalnız açık son ürün kütle oranlarını içerir. “Uygulama dozu” veya “son ürün dozu” ifadesini birimle birlikte kullanın. Hacim, ppm ve aralık tek bir kütle oranına dönüştürülmez. Ticari form, lot gücü, gerçek matris ve ölçüm koşullarını ayrıca karşılaştırın.

## Denetimler

- Temiz npm ci --ignore-scripts, başlangıçta 846 test ve son npm test çalışmasında 854 başarı, sıfır hata, sıfır atlama. npm run check:release 57 dosyayı denetledi.
- test/application-boundary.test.js, test/decision-review.test.js ve test/factory-rd.test.js ile 25 test. Geçersiz baz, eski hedef, değiştirilmiş seçim kimliği, kesişim sınırları, eksik seri, düzeltme turu, ara kayıt ve son doz tablosu doğrulandı.
- scripts/browser-dose-review.cjs ile 320, 390 ve 1440 pikselde Edge ve WebKit. İki seri elendiğinde dört uzman paneliyle duruldu. Geçersiz ml/kg değeriyle model çağrısı yapılmadı. Karma senaryoda beş ek sentetik çağrıdan sonra yalnız uygun pilot aktarıldı. Paket içindeki API ve kişisel plan yolları ayrı test edildi. Sağlayıcılar ve kimlikler sentetiktir.
- scripts/browser-check.cjs 13 panel ve çevrimdışı kabuğu, browser-method.cjs eski kaydı, browser-sync.cjs iki profilde şifreli aktarım ve birleştirmeyi sınadı. Yanlış parola, kesintide yerel pilot, iptal, uzman paneli sırası, ayrı pH ve kurutma incelemeleri, tema kontrastı ve 11 çevrimdışı ürün senaryosu kontrol edildi.
- Paket içindeki Hunter uzaklığı 5, %5 nem ve 10 kg kuru maddede teorik toz miktarı 10,526 kg. Ölçülen verim bilinmiyor. Mor içecek için ticari form eksikliği korundu.
- Kaynak ZIP’inde 455 dosya Git ağacıyla, Windows paketinde 113 uygulama dosyası kaynakla eşleşti. Beklenmeyen uygulama dosyası yok. Node.js 24.22.3 imzası, tek kullanımlık giriş, Host, Origin, üç yeniden başlatma, 250 kg aktarımı ve korumalı oturum denetlendi. Bir geçerli sentetik kimlik kabul edildi, beş geçersiz örnek reddedildi. 49 kılavuz sayfası ve 45 görsel denetlendi.

## Yayın

Mevcut Render hizmeti main dalının 795a123 kaydından b5029b2 kaydına ilerlemesiyle güncellendi. dep-dcr7l9rncjis73e8fa0g dağıtımı 2026-12-31T15:54:41.411645Z tarihinde canlıya geçti. v177 kişisel plan hata denetimleri de bu sürüme dahil. Kullanıcının kişisel planı Windows başlatıcısıyla sınırlı. Render kişisel hesap kullanmaz.

Canlı sağlık yanıtı, erişim koruması, sürüm kimliği ve 57 arayüz dosyası kontrol edildi. Canlı siteden yüklenen arayüzde tarayıcı çevrimdışı yapıldı. Edge ve WebKit ile 320, 390 ve 1440 pikselde üç eşdeğer doz yazımı, hacim uyarısı, sentetik uzman sınırı, hariç tutulan bileşen, uzman önizlemesi ve yatay taşma kontrol edildi. Altı senaryo geçti. Örnekler sunucuya gönderilmedi. Fiziksel telefon denenmedi. Dağıtımın ardından bakılan Render hata günlüğünde hata görülmedi. İşlemci ve gecikme için yeterli yeni ölçüm bulunmadığından performans sonucu çıkarılmadı.

[Node testleri](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52994544681), [CI](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52994544929) ve [canlı erişim testi](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52994544718) geçti. Son test HTTP 401 korumasını doğruladı. İsteğe bağlı GitHub Actions test kimliği tanımlı olmadığından gerçek model çağrısı atlandı. OpenAI ve arşiv yapılandırılmış görünüyor. Gemini kapalı. Arşiv içeriği ve model erişimi doğrulanmadı.

## Açık doğrulamalar ve maliyet

Gerçek plan izni, katalog, ek kredilerin kapalı olması, kalan kota, gerçek API çıktısı ve model ücreti bilinmiyor. Bunlar için yetkili oturum ve harcama koşulları doğrulanmalıdır. Üretim veritabanında ve ücretli hizmetlerde değişiklik yapılmadı. Ek satın alma 0 TL. Laboratuvar ve fabrika validasyonu ayrıca gereklidir.

## SHA-256

- ChemLab-Pro-v178-Kaynak.zip 9133B4426A7F02A0E57E273030F3CB9388367D7615817550D8F30B185EFE9839
- ChemLab-Pro-v178-Windows.zip 9A49D6BA99499E165A56874B70E09E7EDA212796B5EA746FDBF75DF0774D205A
- ChemLab-Pro-v178.pdf 1992350243CA8D79A361618440D73DD626A931319B9E2AB8FCFADF173A12CB37
