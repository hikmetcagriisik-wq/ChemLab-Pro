# ChemLab Pro v144 · yayın ve kabul kaydı

[Canlı stüdyo](https://chemlab-pro-zhxr.onrender.com/) · [Kaynak 17337cc](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/tree/17337cc383f98f6bc16769e802ee27b88320e1b3) · [Kullanım](studyo-v144.md) · [Windows](windows-v144.md) · [Önceki sürüm](v143-kabul.md)

## Kullanıcı için

Ana sayfadaki **Laboratuvar, teknik hafıza ve diğer araçlar → Renk eşitle** yolunu açın. Reçete kullanıyorsanız **Teknik ayrıntılar → Seç ve renk tonu ayarla** üzerinden ilerleyin. CIELAB veya Hunter Lab için aynı cihaz ve yöntemle referans ile mevcut numuneyi girin. Bir ila üç ayrı denemede tek girdinin değişimini kaydedin. Uyumlu bazla son kütleyi sabit tutun. Deneme değerleri ve şirket isimleri modele gönderilmez.

En yakın pilot yalnız ölçümler arasında yapılan bir tahmindir. Ayrı bir kontrol karışımında, önceden belirlediğiniz sınırla tahmin hatasını karşılaştırın. Sınır aşılırsa yeni gram önerisi durur. Kontrol uygunsa yeni pilotu da ölçün ve ayrı föyü indirin. Kontrol sonucu üretim veya mevzuat onayı sağlamaz. Reçete ve eski ölçümler değişmez.

**Sentetik örnek** 100 g numunede A, B, C ve bazın başlangıç kütleleri 1, 2, 3 ve 14 gramdır. Kalan 80 g sabittir. Ayrı denemeler sırasıyla +1, −1 ve +0,5 g değişimle yapıldı. Test verisinde tahmini yeni kütleler 1,213 + 1,673 + 3,0555 + 14,0585 + 80 = 100 g bulundu. Kontrol sapması sıfır olan ve 0,25 sınırını aşan iki farklı durum denendi. Değerler gerçek doz önerisi değildir. [Yöntem ve sınırlamalar](../RESEARCH_INDEX.md).

## Doğrulama

- Geliştirme dalına bbfbd22, 46bf215 ve 17337cc gönderildi. Önceki ana sürüm 0a12b4d korunarak yayın güncellendi. Render mevcut ana hizmette 17337cc sürümünü canlı bildirdi. Sürüm kimliği, erişim koruması, 41 web dosyası, arşiv yapılandırması ve uzman inceleme ayarları doğrulandı.
- Kök ve masaüstü için temiz kurulumdan sonra **620 test geçti, hata ve atlama yok**. npm run check:release hem yerel hem canlı sürüm için geçti. 13 Edge senaryosu [test matrisinde](../TEST_MATRIX.md) listelendi. İki yalıtılmış profil, şifreli eşitleme, farklı parola, yarım kalmış işin kurtarılması, oturum değişikliği, iptal ve çevrimdışı kullanım sınandı.
- Canlı sitede yalnız GET ile açılan testlerde 11 ürün, arşiv ön incelemesi, deney kaydı, renk, ekipman, stok, lot ve yedek kontrol edildi. 320, 390 ve 1440 pikselde renk denemesi ve yerel pilot akışı geçti. İlk testte kapalı menüdeki düğme bulunamadı. Test yolu gerçek menü ve aday seçim adımlarıyla düzeltildi. Açık temadaki düşük kontrast giderildi ve iki tema için renk kontrolü eklendi.
- Windows ZIP açılarak paket içindeki Node imzası, tek kullanımlık giriş, yerel oturum, köken ve ana bilgisayar sınırı, yeniden açılış, pilot, arşiv denetimi ve üç genişlikte renk testi geçti. 85/85 uygulama dosyası kaynak ZIP ile ve 225/225 kaynak dosyası Git ile aynı. Türkçe PDF 14 sayfa. 11 ekran görseli yüklendi, sayfa altına taşma denetlenerek üretildi.
- [CI](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52120948059), [Node](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52120948041) ve [erişim denetimi](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52120948111/job/161165436742) başarılı. Erişim denetiminde yetkisiz istek 401 aldı. Günlükte gerçek model denemesinin atlandığı doğrulandı.
- Windows ZIP SHA-256 değeri BDCB705BF56A1D4CCD1C998F63A39CCF3357953FDAC34539FB1517FCC1968B33. Kaynak ZIP SHA-256 değeri F12F2FD172016C49F07281324B33B7D4EBC325BBFC0F04DA9CC0D83948ECB4C8.

## Yapay zekâ, maliyet ve açık işler

- OpenAI tek etkin sağlayıcı ayarıdır. v143 ile gelen dört uzman paneli, karşılaştırma, karar duruşu ve fikirden pilota aktarım korunuyor. Renk hesabı yereldir. İsteğe bağlı model yorumu bir çağrıyla sınırlı. Test sunucusunda sentetik yanıtla denendi. Hatalı kontrolde çağrı yapılmadı. Başka oturuma ait geç yanıt ekrana uygulanmadı.
- [Önceki gerçek deneme](v140-kabul.md) HTTP 429 api_key_spend_limit_exceeded ile durdu. Anahtar sınırının değiştiği teyit edilmedi. Yeni ücretli istek, hesap, abonelik veya otomatik yükleme yok. Kullanılabilir kredi ve ilerideki maliyet bilinmiyor. Kişisel ChatGPT planı bağlanmadı. Gerçek model üretimi, gerçek kaynaklardan sentez ve kesintisiz AI çalışması doğrulanmadı.
- npm audit her iki dizinde sertifika tarih hatası verdi. TLS denetimi kapatılmadı. Fiziksel iOS, üretim hattı, cihaz kalibrasyonu ve 413 özel arşiv kaydının birebir kapsamı açık. Üretim veritabanında değişiklik yapılmadı.

## Yedek ve dönüş

**Sürüm geçmişi ve yedek → Şifreli tesis yedeği al** ile .clpf dosyasını ve parolayı ayrı saklayın. Boş bir profilde **Tesis yedeğini birleştir** ile doğrulayın. Proje ve şirket kasası için ayrıca yedek alın. Renk deneme föyü ve tarayıcıdaki yerel tesis verileri şifresizdir. Korunan cihazda tutun. [Geri dönüş](release.md) gerekirse aynı hizmetin önceki sürümünü kullanın ve site verilerini koruyun.
