# ChemLab Pro v149 · Parti düzeltme ve paçal

[Canlı uygulama](https://chemlab-pro-zhxr.onrender.com/) · [Sürüm 39e6510](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/tree/39e65107fecd94fb188e73db02749f87e1e7f66e) · [Başlangıç incelemesi](v149-baslangic.md) · [Kılavuz](studyo-v149.md) · [Windows](windows-v149.md) · [Test matrisi](../TEST_MATRIX.md)

## Kullanım

Aktif bir çalışma varken **Sorun çöz** alanına “Spesifikasyon dışı parti için otomatik paçal” yazın. İlgili reçeteyi seçin. Alternatif girişler reçete kartındaki **Parti düzeltme** ve kapanmış proses kaydındaki **Düzeltmeye aktar** düğmesidir. Lot adlarını veya fiyatları genel talep alanına yazmayın.

1. Sapma sınıfını belirleyin. Güvenlik, bulaşma, yasal uygunluk veya stabilite belirsizliğinde ayrıştırma ve kalite incelemesi gerekir.
2. Analitik incelemeye uygun durumda yöntemi, net kütleyi, hedefi, kabul sınırlarını ve ölçüm paylarını girin. Paçal için uyumlu ve kontrol edilmiş stokları ekleyin. Yazılı kalite değerlendirmesini doğrulayın.
3. **Denemeyi hesapla** ile adayları karşılaştırın. **Deneme taslağını sakla** ile seçiminizi kaydedin. Eski reçete ve ölçümler korunur.
4. **Kayıtlı incelemeler** içinde **Yeniden denetle ve ölç** ile farklı numune kodu altında gerçek sonucu ekleyin. Aralık içinde, dışında ve sınırla örtüşen sonuçlar ayrı gösterilir. Hiçbiri partiyi serbest bırakmaz.

## Uygulama ve deneme sonuçları

- 0a0ccf3 hesap motoru ve defter, c443d66 bütünleşik ekranlar ve terazi denetimi, 39e6510 belgeler ve geri dönüş. Başlangıçta 651, son koşuda 664 Node testi geçti. Hata veya atlama yok. Temiz kurulum ve iki bağımlılık taraması tamamlandı. Kök ve desktop için npm audit --omit=dev bilinen açık bildirmedi.
- 18 yerel Edge programı çalıştı. Genel arayüz 13 panelde 320, 390 ve 1440 pikselde ve çevrimdışı sınandı. Sağlayıcıları sınayan yerel testlerde sentetik yanıtlar kullanıldı. 19 sayfalık kılavuzda 16 görsel açıldı, yazı ve resimlerin alt bilgiye taşmadığı kontrol edildi.
- E150A sentetik örneğinde kapalı kayıttan son ölçüm alındı. 250 kg şarj, net kütleye aktarılmadı. Net 100 kg, kaynak 15 ± 0,1 CU, hedef 12 CU ve 11–13 CU sınırlarıyla 100 g numunede 25 g renksiz baz hesaplandı. 0,1 g terazi adımında yarım adım ve ölçüm payı birlikte ele alındığında yaklaşık 11,914–12,086 CU bulundu. Tartım ve analiz gerçek fabrikada yapılmadı.
- 250 çift hedefli ters hesapta verilen iki stok kütlesi geri elde edildi. 500 kapasite veya stok ihlalinin tamamı reddedildi. Ayrı denemelerde Brix su dengesi, ölçüm aralığındaki pH titrasyonu, ton farkı ve kontrol tekrarları sınandı. Bu sayılar laboratuvar doğruluğu veya saha başarısı değildir.
- İkinci sekmeden aynı lota uygunsuzluk eklendiğinde aktif sonuç kaldırıldı. Bağlantı kapalıyken eski taslak da engellendi. İki farklı projeye yayılan girdi zincirinde açık kayıt veya bekleyen COA varsa miktar hesaplanmadı. Eşleşmeyen lotlar görünür bir uyarı alır. Kayıtlar yalnız bu tarayıcı profilinin verilerini kapsar.

## Örnekler ve sınırlar

| Sentetik kontrol | Gözlenen sonuç |
|---|---|
| Başlangıç partisi ve bağımsız numune | Taslak kaydı iptal edilince yeni satır oluşturulmadı. Kaydedilen taslağa 12,1 ± 0,2 CU sonucu ayrı satırla bağlandı. İlk ölçüm korundu. |
| İki stokla paçal | 15 CU ve 30 °Bx değerlerinden 12 CU ve 32 °Bx hedefleri için çözüm bulundu. Mevzuat şüphesi seçilince eski sonuç kaldırıldı. |
| Su dengesi | Aynı referansta 100 g, 30 °Bx sulu örnek için 24 °Bx hedefine 25 g su hesaplandı. Kuru madde tayini gerekir. |
| pH ölçüm serisi | Yalnız girilen ölçüm aralığında, aynı numunede ara değer hesaplandı. Fabrika partisine uygulanacak kütle verilmedi. |
| Ton | CIELAB değerlerinden ΔE00 ve bileşen farkları gösterildi. Doğrusal ton paçalı yapılmadı. |
| Ağır metal şüphesi | Ayırma uyarısı gösterildi. Hesap ve paçala yönlendirme kapandı. |

Lot ve maliyet bilgileri içeren parti işlemi bu sürümde tamamen yereldir. **OpenAI ile nedeni araştır** üzerinden paçal istendiğinde de bu özel işlem için model çağrısı yapılmadı. Diğer ürün ve fikir akışlarında sunucu bağlantısı ayrı değerlendirilir. Kaynak seçimi ve hesapların kullanılabilirliği için her cihazda ilgili kayıtlar ve kullanıcı yetkileri gerekir.

[Tarayıcı adımları](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/blob/39e65107fecd94fb188e73db02749f87e1e7f66e/scripts/browser-batch.cjs) · [Sayısal deneme](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/blob/39e65107fecd94fb188e73db02749f87e1e7f66e/scripts/batch-validation.cjs) · [Sınır durumları](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/blob/39e65107fecd94fb188e73db02749f87e1e7f66e/test/batch-review.test.js)

## Canlı sürüm ve paket

- Render hizmetinde dep-dcous4bbc2fs738u2tsg dağıtımı açıldı. Ana dal ve çalışan uygulama 39e6510 sürümünde. Erişim koruması ve 45 uygulama dosyası doğrulandı. Sunucu yapılandırmasında arşiv ve OpenAI etkin, Gemini kapalı. Bir model yanıtı veya özel arşiv kapsamı bu ayarlardan anlaşılamaz.
- Mevcut siteyi okuyan dokuz tarayıcı programı geçti. Geçici profillerde parti ve proses takibi, sapma ve tekrar ölçümü, ürünler, ekipman ve lot, yerel arşiv, pilot kararları, renk karşılaştırması ve Excel aktarımı sınandı. Yazma işlemleri yalnızca geçici tarayıcı profillerinde denendi. Paylaşılan üretim verisine dokunulmadı.
- Canlı arayüzde yerel motorla 11 ürün örneği denendi. Berrak mor içecekte pH 3,4 ve 250 kg korundu. Ticari form eksikken kesin doz verilmedi. Tiramisu kahve ve şeker içerdi. Mayonez O/W, ketçap su fazıyla açıldı. E150A, W/O fıstık yeşili, O/W karotenoid, siyah havuç kolon ekstraksiyonu, spirulina kurutma, Cajun ve E kodsuz parlatıcı da geçti. Her örnekte %100 toplam, işlem ve kalite adımları kontrol edildi.
- Ek yerel kontrolde Hunter Lab (50, −2, −4) ve (50, 1, 0) için uzaklık 5 bulundu. 10 kg kuru madde ve %5 hedef nemle kayıpsız teorik sonuç 10,526315789 kg çıktı. Ölçülen verim boş kaldı.
- Windows x64 paketini ayrı bir dizine açtım. Paketli Node.js 24.22.3 imzası, yerel oturum, 127.0.0.1 kısıtı, Host ve Origin denetimi, tek kullanımlık giriş, üç yeniden başlatma ve 250 kg bilgisinin proje aktarımı sınandı. Tarayıcı ağını kapatarak parti takibi, paçal, ölçüm, eski sekme engeli ve şifreli geri yükleme 320, 390 ve 1440 pikselde tekrarlandı. Kaynak ZIP içindeki 261 dosya Git ile ve Windows paketindeki 90 uygulama dosyası da kaynak ZIP ile aynı.
- [GitHub CI](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52228838773), [Node testleri](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52228838742) ve [erişim denetimi](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52228838846/job/161511711962) geçti. Erişim anahtarı olmadan model isteği reddedildi. Günlükte gerçek sağlayıcı çağrılarının atlandığı doğrulandı.

### Dosya bütünlüğü

| Dosya | SHA-256 |
|---|---|
| ChemLab-Pro-v149-Kaynak.zip | `81DFFF03ED9EA36BB019FBB06B5F8D7D63FC31AC93F23EBB16F76468BF4A21EE` |
| ChemLab-Pro-v149-Windows.zip | `B7EFD6180CFE0BCD005798BEBA91F10FC44157455A1E99F7CD906D93053ACF2D` |
| ChemLab-Pro-v149.pdf | `11D03DB6E059D3C9F45808208CAB9F9B77DED8E5EEFB2373939DB99F17312D97` |

## Kalan koşullar

- [Önceki gerçek OpenAI isteği](v140-kabul.md) HTTP 429 api_key_spend_limit_exceeded ile durdu. Anahtarın harcama sınırının değiştiğine dair kanıt bulunmadığından yeni ücretli deneme yapılmadı. Kişisel ChatGPT hesabı bağlı değildir. Yeni servis, bakiye yükleme, satın alma ve abonelik açılmadı. Mevcut altyapı faturası, API bakiyesi ve geliştirme kredisi tüketimi bilinmiyor.
- Doğrusal paçal ancak ilgili matris için yöntem doğrulanırsa anlamlıdır. Gerçek partilerde kimyasal etkileşimler, proses kaybı, tartım ve cihaz belirsizliği ayrıca doğrulanmalıdır. [Yöntem ve mevzuat kaynakları](../RESEARCH_INDEX.md) saha izni sağlamaz. Yazılı kontrol kodu bir kullanıcı beyanıdır. Herhangi bir sertifika veya resmî karar verilmez.
- 413 özel reçetenin birebir kapsamı, bağımsız saha deneyleri, fiziksel telefon kabulü ve harici stok sistemi bağlantısı doğrulanmadı. Yeni kayıtlar şifresiz tarayıcı defterinde kalır. .clpf ile şifreli tesis yedeği alın. Arşiv ve kalite projelerini ayrıca yedekleyin. Eski v148 uygulaması bu incelemeleri gösteremez. [Geri dönüşte](release.md) v149 yedeklerini koruyun. Yeni hizmet açılmadı. Üretim veritabanı değiştirilmedi.
