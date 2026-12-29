# ChemLab Pro v158 · Öneriden kaynak metnine

[Canlı uygulama](https://chemlab-pro-zhxr.onrender.com/) · [Kaynak kod](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/tree/c220ba10db7c72cab8e2aca9e89101e4759c722b) · [Başlangıç](v158-baslangic.md) · [Kılavuz](studyo-v158.md) · [Windows](windows-v158.md) · [Geri dönüş](release.md)

## Değişiklikler

- 9cb1e6f ile Windows üzerinde Edge komut satırı boş çıktı verdiğinde görülen test sorunu giderildi. Yalıtılmış tarayıcı profiliyle aynı senaryo ve beklentiler korundu.
- 95ffce2 ile bir uzmanın genel kaynak listesi ile birinci bulgusuna seçtiği metin ayrıldı. Fikir gerekçesi ve üretim kaynak notları da metne bağlanabiliyor. Model yalnızca sunucu tarafından oluşturulan etiketi seçiyor. Uygulama metni ve bağlantıyı kayıtlı kaynaktan çözüyor. Yeni model çağrısı eklenmedi. İstem ve yanıt boyu değişebilir.
- c220ba1 aynı DOI için özet yerine lisansı uygun deney pasajı geldiğinde pasaj sayısının korunmasını sağlıyor. İlgili test, sentezlenmiş makalede araştırma özetine aktarılan kayıt kimliğini ve metin seçimini kontrol ediyor.
- Bağlantı yalnızca ilgili çalışmanın model bağlamında etiketlenmiş kayıtlarına göre çözümlenir. Belirsiz kimlikler, değiştirilmiş metinler, okunmamış ve elenmiş kayıtlar kabul edilmez. Hatalı bir gösterge uzman bulgusunu açık incelemeye taşır. Teknik duruş korunur. Geçersiz gösterge içeren fikir veya üretim kaynak notu elenir. Eski kayıtlar cümle atfı olmadan açılır.

## Kullanım örneği

1. Windows ZIP dosyasını ayrı klasöre açın. Ücretsiz araçlar için **Baslat.cmd** kullanın. Model erişiminiz ve harcama izniniz varsa konsolu kapatıp **desktop/OpenAI.cmd** ile oturum açın. Anahtarı yalnızca Windows penceresindeki maskeli alana girin.
2. **Fikir geliştir** bölümünde “Berrak mor içecek, pH 3,4, 85 °C, 30 sn, 250 kg” örneğini yazın. Önizlemeyi kontrol edin. Ticari form ve güç bilinmiyorsa kesin doz kabul etmeyin.
3. Fikir kartında **Kayıt veya özet** satırını açın. Uzmanın ilk bulgusu için **Uzman bulguları** bölümünü genişletin. Aynı uzman panelinde birden çok rol olabilir. Bağlantı sayısı doğruluk puanı veya çalışan model sayısı değildir.
4. **Fikri yerel pilota aktar** ile seçilen gerekçe ve metin taşınır. Yerel reçete gramajları makaleye dayandırılmaz. **Ürün tasarla** yolunda araştırma özetindeki kaynak notlarını açın. Her yöntemin deney koşullarını ayrıca kontrol edin.
5. Proje, tesis defteri ve arşiv kasasını ayrı yedekleyin. Geri yüklemeyi boş profilde sınayın. Kullanım sonunda açık işleri bitirin ve Windows konsolunu Ctrl+C ile kapatın.

## Testler

- Temiz kurulumdan sonraki ilk koşuda 734 test geçti ve mobil odak testi Edge çıktısı alamadı. Düzeltmenin ardından 735 test geçti. Altı yeni testle son koşuda 741 test geçti. npm run check:release 50 dosya ve erişim denetimini tamamladı.
- Dokuz tarayıcı programı çalıştı. browser-check, browser-method, browser-sync, browser-expert, browser-acceptance, browser-recovery, browser-continuity, browser-parallel ve browser-windows-api. Kapsamda iki ayrı profil, şifreli eşitleme, ölçüm koruması, kesinti, devam, iptal, 13 panel, çevrimdışı çalışma ve 320, 390, 1440 piksel vardı.
- Sentetik paralel incelemede uzman ve fikir farklı cümleler seçti. 250 kg pilot, fikrin cümlesini korudu. Windows üzerindeki sentetik üretim raporunda koordinatör ile üretim notu da farklı cümleler seçti. Onaylı test akışında beş fikir inceleme çağrısı ve yedi üretim çağrısı simüle edildi. Bunlar gerçek görev tüketimi değildir.
- Anonim siyah havuç ve antosiyanin sorgusunda Crossref, DOAJ ve Europe PMC üzerinden toplam 17 farklı kayıt, metin içeren 15 kayıt ve 104 çözülebilen metin etiketi bulundu. Bu, entegrasyon denemesidir. 104 bilimsel iddia doğrulanmadı. Deney metnine canlı erişim sağlanamadı. Özel arşiv ve kullanıcı verisi kullanılmadı.
- [CI Node.js 20](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52450689055) ve [Node.js 26](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52450689024) koşularında ayrı ayrı 741 test geçti. [AI erişim kontrolü](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52450689044) kimliksiz çağrının reddedildiğini doğruladı. Gerçek model isteği atlandı.
- Mevcut Render hizmeti dep-dcpjk6m1egvs73d41bn0 dağıtımında c220ba10db7c72cab8e2aca9e89101e4759c722b sürümünü açtı. Sürüm ve 50 dosya eşleşti. Windows oturumu kapalı. Kimliksiz OpenAI durumu, model sınaması, uzman önizlemesi ve devam istekleri 401 ile reddedildi.
- Canlı arayüzde 11 ürün örneği yerel olarak denendi. Üç ekran genişliğinde paralel akışın API trafiği yalıtılmış sentetik sunucuya yönlendirildi. Kullanıcı oturumu kullanılmadı.
- İmzalı Node.js 24.22.3 içeren paket açıldı. Yerel oturum, tek kullanımlık bilet, yeniden başlatma, Windows API simülasyonu, 250 kg pilot ve çevrimdışı araçlar denetlendi. Git ile 324 kaynak dosyası ve paketteki 100 uygulama dosyası eşleşti. PDF için 28 sayfa, 25 görsel ve sayfa içi taşmalar kontrol edildi.

## Kalan doğrulamalar ve gider

Bu ortamda test erişimi ve model anahtarı yapılandırılmamış. Sunucuda OpenAI yapılandırması görülebiliyor. [Önceki 429 harcama engelinin](v151-kabul.md) kalktığı doğrulanamadı. Kullanılabilir bakiye ve gerçek modelin metin etiketi seçme kalitesi açık. Kişisel ChatGPT planı ve Gemini etkinleştirilmedi. Bütün harici araçların erişimi doğrulanmadı.

Ücretli hizmet, yükleme veya abonelik açılmadı. Yeni satın alma gideri 0 TL. Mevcut faturalar ve geliştirme kredisi tüketimi bilinmiyor. Üretim verisi değiştirilmedi. Fiziksel telefon, 413 reçetenin bire bir karşılaştırılması ve tesiste ölçüm ile kabul açık.

## Dosya doğrulama · SHA-256

- ChemLab-Pro-v158-Kaynak.zip 9FF1888423D4E8AC6FED7F9608A4A1342C3CF5BE65383D3EB6D8819F5D8A00D2
- ChemLab-Pro-v158-Windows.zip 1909ACCD12089E6518548F1FDDCD98A955A9BB12BD0319949F72BA8084D86059
- ChemLab-Pro-v158.pdf 7BA249EDD4D4647CC28067D7668353CE67106CB05AE6B8AB36509E2E39077C25
