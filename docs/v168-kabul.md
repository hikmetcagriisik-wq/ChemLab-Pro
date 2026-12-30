# ChemLab Pro v168 · Ölçümden karşı deneye

[Kaynak](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/tree/d18f47372935141055b30f0b8534ad2e4773624c) · [Başlangıç](v168-baslangic.md) · [Kılavuz](studyo-v168.md) · [Windows](windows-v168.md) · [Geri dönüş](release.md)

## Operatörün yapabildikleri

- Deney sonucu ve performans bölümünde ölçümün hedefin hangi tarafında kaldığını veya karar için hangi bilginin eksik olduğunu çevrimdışı inceleyebilir. Kurutma dengesi bölümünde kayıtlı deneme üzerinden ilerleyebilir.
- Yetkili OpenAI oturumunda, paylaşıma açılacak genel teknik başlıkları inceleyip onaylayabilir. Dört uzman değerlendirmesi ve bir sentez bu yolun temel çağrı sayısıdır. İsteğe bağlı web araştırması bir ek çağrı gerektirebilir. Model çıktısı hipotezdir. Kaynak kimliği için mevcut alıntıyla eşleşme aranır. Bu eşleşme tek başına deneysel doğrulama sağlamaz.
- Deneyi pilot planına aktar seçeneği ilgili pilotta yeni deney hazırlamaya yarar. Önceki ölçümün, sınırların veya resmî kabulün yerini almaz. Kayıt değişmişse eski yanıt engellenir.
- Ölçüm incelemesi sayısal ölçümleri, reçete içeriğini, kimlikleri, notları ve şirket arşivini dışarıya göndermez. Genel tasarım incelemesinde arşiv eşleşmesinden sabit teknik kontrol cümleleri yalnız seçim ve önizleme ile kullanılabilir.

## Test kaydı

- Temiz kurulum npm ci --ignore-scripts. Başlangıçta 799 test geçti. Son npm test çalışmasında 804 test geçti, hata ve atlama yok. npm run check:release 53 dosyayı doğruladı.
- Depodaki 32 browser-*.cjs betiği Edge üzerinde çalıştırıldı. browser-check 13 paneli 320, 390 ve 1440 pikselde açtı. Çevrimdışı kullanım ve API önbellek ayrımı geçti. browser-method taslak ve sürüm korumasını, browser-sync iki ayrı profille şifreli eşitleme ve çakışma çözümünü sınadı.
- WebKit üzerinde 11 yerel senaryo, pilot kararları, kurutma, numune geçmişi ve ölçüm incelemesi geçti. Tarayıcı boyutları fiziksel telefon testi sayılmaz.
- Windows paketinin imzalı Node.js 24.22.3 çalışma zamanı ile yerel sunucunun tekrar açılması, tek kullanımlık bilet, Host, Origin ve oturum kontrolleri geçti. Edge üzerinden 250 kg transferi, kurutma, geçmiş ve iki ayrı sağlayıcı yolu sınandı.
- Sentetik API ve kişisel plan ile pH ve kurutma için ayrı ayrı beşer çağrı simüle edildi. Onay iptali, yersiz veri aktarımının engellenmesi, doğru pilota geçiş, kaynak gösterimi, boş ölçüm alanları ve değişmiş kayıt reddi geçti. 391 kaynak dosyası Git ile, Windows içindeki 109 uygulama dosyası kaynak arşiviyle eşleşti. Kılavuz 39 sayfa ve 35 yüklü görsel içeriyor.
- Paket içindeki kimlik doğrulama kitaplığı bir geçerli ve beş geçersiz sentetik imzalı yanıtı doğru ayırdı. Akış ve izin iptali testleri simülasyondur.

## Sınırlar ve yayın

Gerçek OpenAI hesabı, plan izni, ek kredi ayarı ve ücretli API doğrulanmadı. Gerçek modele istek gönderilmedi. Uygulama için yeni satın alma ve API gideri 0 TL. Codex çalışma kredileri bu tutara dahil değildir. Şirket dosyaları ve gerçek laboratuvar denemeleri kullanılmadı. Üretim, uygunluk ve raf ömrü kararları yetkili tesis doğrulaması bekler.

[Mevcut Render hizmeti](https://chemlab-pro-zhxr.onrender.com/) 9ea26f9 üzerinde canlı. Hizmet çalışanı HTTP 200 ve chemlab-pro-shell-v162 döndürdü. Ana dal v162. v168 geliştirme dalında ve Windows paketinde. v162 için verilen yayın onayı bu sürüme genişletilmedi. Üretim veritabanında değişiklik yapılmadı.

## SHA-256

- ChemLab-Pro-v168-Kaynak.zip CA48DAF9FB6753F93FB01E39645D02A6F7434406DD45410BE34451247B88135A
- ChemLab-Pro-v168-Windows.zip 80B9830941E169E4BE09AF10CDC5531A880E76E743F98B6EE685E7DE2F0FD607
- ChemLab-Pro-v168.pdf 078646620A9A5F90BA94023FA887ED4D243D7BDDF1B0DD6419A40E7AA92B20D3
