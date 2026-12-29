# ChemLab Pro v157 · Windows oturumu ve sürüm doğrulaması

[Canlı ChemLab Pro](https://chemlab-pro-zhxr.onrender.com/) · [Kaynak kod](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/tree/223f4cde26e00d3b1eb8f9e8e9cf21aa2fde63d2) · [Başlangıç incelemesi](v157-baslangic.md) · [Kullanım](studyo-v157.md) · [Kurulum ve kaldırma](windows-v157.md) · [Geri dönüş](release.md)

## Kullanım

1. ZIP dosyasını yeni bir klasöre çıkarın. **Baslat.cmd** ile ücretsiz yerel araçları açın. Fikir geliştirme ve pilot hesapları için harici bir hesaba ihtiyacınız yok.
2. Ayrı OpenAI API yetkiniz ve harcama izniniz varsa açık ChemLab konsolunu kapatıp **desktop/OpenAI.cmd** ile yeni oturum başlatabilirsiniz. Windows penceresinde model, çağrı sayısı ve maskeli anahtar alanları bulunur. Ücret onayı başlangıçta kapalıdır. Anahtarı sohbete, tarayıcıya veya dosyaya yazmayın.
3. **Fikir geliştir** veya **Ürün tasarla** yolunda talebi yazın. Gönderilecek teknik özeti ve çağrı tavanını inceleyin. Onay tek kullanımlıktır. Değişen talep veya iki dakikayı aşan önizleme yeni onay gerektirir. Tasarım ve proses panellerini birlikte çalıştırmak birden fazla ücretli çağrı gerektirebilir. Kalan çağrı hakkı işin üst sınırına yetmezse iş başlamaz. Oturum sayacı para veya token tavanı sağlamaz.
4. Fikri pilota aktarın. Gerçek ölçümü ayrı girin. Reçeteyi ve uygunluğu yetkili kişi incelemelidir. Başarısız bir isteği tekrarlamadan önce durumunu kontrol edin.
5. Projeleri, özel arşiv kasasını ve tesis defterini ayrı yedekleyin. Geri yüklemeyi boş bir profilde sınayın. Açık işleri tamamlayıp Windows konsolunu **Ctrl+C** ile kapatın. Yalnız sekmeyi kapatmak oturumu bitirmez. Yeni oturum eski iş biletlerini sürdüremez.

## Değişiklikler ve bulgular

- 95697a9 Windows çalışma zamanı, c17a388 maskeli giriş ve arayüz, f73ff35 kurulum ve geri dönüş. Kök ve masaüstü bağımlılıkları temiz kuruldu. Başlangıçta 732 test geçti. Ara çalıştırmada tarayıcısız rapor takibi testi başarısız oldu. Tarayıcı bağımlılığı düzeltildi.
- İlk yayın sonrası [Node.js 20](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52395404006) ve [Node.js 26](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52395404111) koşularında birer hata bulundu. Windows API oturumu, yalnız kişisel giriş için gereken jose paketini de yüklüyordu. Masaüstü bağımlılıklarının kurulu olduğu bilgisayarda bu hata görülmedi. [223f4cd](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/commit/223f4cde26e00d3b1eb8f9e8e9cf21aa2fde63d2) çevrimdışı ve API yollarını kişisel girişten ayırdı. Test artık API oturumunda kişisel giriş modülünün yüklenmediğini de denetliyor.
- Düzeltmeden sonra masaüstü bağımlılıkları olan ve olmayan iki ayrı yerel kurulumda 735 test geçti. İkisinde de npm run check:release ile 49 dosya ve erişim denetlendi.
- [Windows sunucu testleri](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/blob/223f4cde26e00d3b1eb8f9e8e9cf21aa2fde63d2/test/windows-api.test.js) hatalı Origin, eksik oturum, eski pencere, genel komut reddi, önizleme, tekrar, 429 ve çağrı tavanını kapsıyor. Ek yerel sınamada iptal ve takip 410, yetkisiz model yanıtı 401, aynı kontrol biletinin ikinci kullanımı 409 döndü. Katalog okuma model çağrısı tüketmedi.
- [Stüdyo testi](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/blob/223f4cde26e00d3b1eb8f9e8e9cf21aa2fde63d2/scripts/browser-windows-api.cjs) 320, 390 ve 1440 pikselde çalıştı. Örnek oturumda 18 çağrı hakkı tanımlandı. Vazgeçme sıfır, fikir ve paralel paneller beş, E150A üretim incelemesi yedi sentetik çağrı kullandı. Fikirden 250 kg pilot açıldı ve beş üretim adayı incelendi. Altı hak kalınca yeni üretim talebi başlamadı. Çevrimdışı pilot çalıştı. Sayılar test senaryosuna aittir.
- İlk v157 denetiminde 25 tarayıcı programı geçti. Son düzeltmenin ardından pakette kişisel oturum simülasyonu, üç yeniden başlatma, yerel pilot, API geçişleri, üretim, proses, lot karşılaştırması, tahmin, roller, deney kaydı ve şifreli geri yükleme tekrar denetlendi. Windows ZIP içindeki Node.js 24.22.3 imzası geçerli. Kaynak arşivindeki 318, paketteki 99 uygulama dosyası Git ile eşleşti. PDF içinde 27 sayfa ve 24 görsel denetlendi.
- [GitHub CI · Node.js 20](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52448492254) ve [Node.js 26](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52448492180) günlüklerinde ayrı ayrı 735 test geçti. [Canlı erişim testi](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52448492285) kimlik denetimini doğruladı ve gerçek sağlayıcı çağrısını atladı.
- Render dağıtımı dep-dcpjc5e1egvs73d3nn2g ve canlı sağlık yanıtı 223f4cde26e00d3b1eb8f9e8e9cf21aa2fde63d2 ile eşleşti. Erişim zorunlu. Windows oturumu kapalı. OpenAI yapılandırılmış ve Gemini kapalı. Kimliksiz openai/status, openai/check-response, expert/preview ve expert/continue istekleri 401 döndü. Canlı sitede sürüm, erişim, 49 dosya ve 11 yerel ürün senaryosu doğrulandı. Üç ekran genişliğinde katalog, duruş, onay, iptal ve fikirden pilota geçiş için canlı arayüzün API trafiği yerel test sunucusuna yönlendirildi.

## Gerçek literatür erişimi

Temiz test kurulumunda /api/research üzerinden siyah havuç, antosiyanin ve stabilite terimleriyle tek bir anonim arama yapıldı. Yalnız dört bilimsel dizine kimliksiz okuma izni verildi. Uygulama içi görev dizini ilk başlatmada güvenlik denetimine takıldı. Testte kalıcı görev yazımı kapatıldı.

| Dizin | HTTP | Sonuç |
|---|---|---|
| OpenAlex | 429 | Kota uyarısı, yeniden denenmedi |
| Crossref | 200 | DOI kayıtları |
| DOAJ | 200 | Dergi dizini kayıtları |
| Europe PMC | 200 | Literatür kayıtları |

Yanıtta 17 DOI bağlantısı ve 15 dolu özet alanı bulundu. Örnek kayıtlar [2024](https://doi.org/10.38088/jise.1434283) ve [2003](https://doi.org/10.1111/j.1745-4557.2003.tb00252.x). Bu test erişimi ölçer. Makalelerin tam metinleri, teknik uygunlukları ve üretim koşulları değerlendirilmedi. Özel bilgi yerine kullanılan deneme etiketi yanıt içinde görülmedi. Resmî mevzuat siteleri test kapsamı dışında tutuldu. Dönen 17 mevzuat bağlantısı hüküm doğrulaması sayılmaz.

## Açık koşullar ve gider

- Windows Forms giriş penceresindeki boş alanlar, maske ve kapalı onay durumu ekran açılmadan denetlendi. Gerçek anahtar girilmedi. Gerçek sunucu ve Responses bağdaştırıcısı kullanıldı. Dış model ile araştırma yanıtları sentetikti. [Önceki harcama sınırının](v151-kabul.md) kalktığı doğrulanmadı. Yapılandırma tek başına kullanılabilir bakiye veya kesintisiz çalışma kanıtı sağlamaz.
- [OpenAI giriş kılavuzu](https://developers.openai.com/siwc/quickstart) hesap girişi ile plan kullanım iznini ayırır. Kişisel plan uygunluğu ve krediye geçişin kapalı olduğu doğrulanmadı. Bu yol açılmadı. Windows API oturumu stüdyo görevleriyle sınırlı. Paylaşılan hizmette mevcut erişim denetimi sürüyor. Harici araştırma araçlarının tamamı için erişim kanıtlanmadı.
- Yeni hesap, ödeme, abonelik, kredi yüklemesi ve üretim veritabanı değişikliği yok. Ek satın alma gideri 0 TL. Devam eden hizmetlerin faturaları, API bakiyesi ve geliştirme kredisi tüketimi bilinmiyor. 413 özel reçetenin tam eşleştirmesi, fiziksel telefon ve tesis doğrulaması açık.

## Teslim dosyaları · SHA-256

- ChemLab-Pro-v157-Kaynak.zip `B85974806A08BBFF32F54B7D17F8A2A80C95C51F23E45C17E2A0B6D38EBB035F`
- ChemLab-Pro-v157-Windows.zip `590B9EEDE235443FA93DEEB98EB714C316C821A9EF7EDAA0E26DD9EBF83998D9`
- ChemLab-Pro-v157.pdf `BA77692617AC5AF3D3A885A553D7546E04D95362CA98988426BF832E0BB93C78`
