# ChemLab Pro v159 · Kesintiden sonra uzman notları

[Canlı uygulama](https://chemlab-pro-zhxr.onrender.com/) · [Kaynak kod](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/tree/6073c278c5dcbacebec6491070438517e37968b8) · [Başlangıç](v159-baslangic.md) · [Kullanım](studyo-v159.md) · [Windows](windows-v159.md) · [Geri dönüş](release.md)

## Değişiklikler

- 2a35639 Windows oturumunda izin tüketilmeden önce devam için gereken ek çağrı üst sınırını yeniden denetliyor. Kalan hakkı yetersiz iş için düğme kapanıyor. Sunucu da isteği reddediyor. Bu kontrol harcama tutarını belirlemez.
- eddb60b, uygun ara kayıtta uzman bulgusu, deney, sınırlama, teknik duruş ve doğrulanabilen kaynak metni bağlantısını koruyor. Sağlayıcının yetki reddi, harcama sınırı ve bağlantı kaybı ayrı gösteriliyor. Arama cihazda çalışıyor. Duruşlar filtreyle gizlenmiyor. Kısmi token sayımında toplamın kaç çağrıyı kapsadığı görülüyor.
- 6073c27 Türkçe Windows ve kullanım belgelerini, kabul senaryolarını ve geri dönüş yönergesini güncelliyor.

## Kullanım

1. Windows paketini ayrı klasöre çıkarın. Ücretsiz ve çevrimdışı araçlar için **Baslat.cmd** dosyasını açın. Ücretli OpenAI API erişim ve harcama yetkisi varsa açık konsolu kapatıp **desktop/OpenAI.cmd** dosyasını kullanabilirsiniz. Anahtar yalnızca açılan Windows penceresindeki maskeli alana girilir.
2. Bağlantı kesilirse aynı oturumda **Yarım kalan raporu getir** ile mevcut işin durumunu denetleyin. Bu sorgu model çağrısı başlatmaz. Ödenmiş veya sonuçlanmamış çağrılar olabilir.
3. **Bu cihazdaki ara sonuçları aç** ile korunan aşamayı görün. **Korunan uzman notları** içinde uzman veya bulgu arayın. Kaynağı ve inceleme sınırını değerlendirin. Kaynak metni tek başına bilimsel doğrulama sağlamaz.
4. Devam hakkı varsa işin kapsamını ve ek çağrı tavanını kontrol edip bir kez onaylayın. Teknik duruş içeren ara kayıt yerel pilota aktarılamaz. Duruş yoksa **Ara notlarla yerel pilota geç** ile hedefleri yeni yerel taslağa taşıyabilirsiniz. Taslak ve notlar tarayıcıda şifresiz saklanabilir.
5. Windows oturumunu sonlandırmadan önce işlerinizi tamamlayın. Proje, tesis defteri ve arşiv kasası yedeklerini ayrı alın. Geri yüklemeyi boş profilde deneyin. Konsolu Ctrl+C ile kapatın.

## Sınamalar

Kök bağımlılıkları temiz kuruldu. İlk 741 test geçti. Son koşuda 745 test geçti ve 50 dosyalık dağıtım kontrolü tamamlandı. Yerelde 11 tarayıcı programı çalıştı. browser-check, browser-method, browser-sync, browser-acceptance, browser-infinity, browser-access, browser-parallel, browser-continuity, browser-recovery, browser-windows-api ve browser-retained.

| Senaryo | Gözlenen sonuç |
|---|---|
| Windows devam isteği | Üç yeni çağrıya izin verecek sınırda eksik aşamalar tamamlandı. İki hak kaldığında üç çağrılık üst sınır reddedildi. İki hak korundu ve devam izni iptal edilebildi. |
| 320 piksel bağlantı kesintisi | Üçüncü çağrı kesildi. Devam kapalıydı. Şifreli notlar yenilemeden sonra açıldı. Yeni model isteği olmadan çevrimdışı 250 kg ve pH 3,4 hedefleri aktarıldı. |
| 390 piksel harcama engeli | Sentetik 429 sonrası aynı cihazda uzman araması, kaynak cümlesi ve yerel aktarım çalıştı. Üç çağrının ikisinde 42 girdi ve 10 çıktı tokenı bildirildi. Üçüncünün tüketimi bilinmiyor. |
| 1440 piksel sağlayıcı yetki reddi | Sentetik 401 ve önceden bildirilmiş teknik duruşla notlar korundu. Arama duruşu gizlemedi. Pilot aktarımı yapılmadı. |
| Kayıt bütünlüğü | Başka erişimle ara notlar açılmadı. Eski kopya güncel kaydı değiştiremedi veya silemedi. Kapsam dışı bağlantı, yinelenen kimlik ve değiştirilmiş metin reddedildi. |

## Örnek ürün çalışmaları

[Tarayıcı kontrolü](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/blob/6073c278c5dcbacebec6491070438517e37968b8/scripts/browser-acceptance.cjs) canlı uygulamanın herkese açık dosyalarıyla ve yerel hesaplama motoruyla çalıştı. Örneklerdeki girdiler sentetiktir.

- Berrak mor içecek için pH 3,4 ve 250 kg hedefi korundu. 85 °C ve 30 sn içeren istekte su fazı ve renk davranışı uyarısı kontrol edildi. Eksik ticari form için kesin doz atanmadı.
- Tiramisu kuru karışımında kahve ve şeker satırları bulundu. Ketçap sulu sistem, mayonez su içinde yağ emülsiyonu olarak ayrıldı.
- W/O fıstık yeşili ve O/W karotenoid ayrı faz yönleriyle açıldı. Spirulina sprey beslemesine, siyah havuç kolon ekstraksiyonuna yönlendirildi.
- E150A için üç proses yaklaşımının inceleme kapsamı kontrol edildi. Kuru Cajun çeşnisi kuru karışım olarak açıldı. E kodsuz parlatıcıda kesin reçete otomatik seçilmedi.

Bu kontroller, uygulamanın doğru araçları açtığını ve belirtilen alanları işlediğini sınar. Formülün fiziksel kararlılığı ve güvenliği laboratuvarda ayrıca değerlendirilmelidir.

## Yayın denetimi

- [ChemLab Node tests](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52452998044) ve [ChemLab Pro CI](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52452997988) günlüklerinde ayrı ayrı 745 test geçti. [AI erişim testi](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52452998122) kimliksiz erişimin engellendiğini doğruladı. Model isteği atlandı.
- Render dağıtımı dep-dcpjsmlckfvc73bj4q0g ve canlı sağlık yanıtı 6073c278c5dcbacebec6491070438517e37968b8 ile eşleşti. Erişim zorunlu ve Windows oturumu kapalı. Dört yetkisiz istek 401 döndü. Sürüm ve 50 dosya doğrulandı.
- Canlı arayüzde 11 ürün için yerel kontroller ve üç ekran boyutunda kesinti sonrası kayıt aktarımı sınandı. Kurtarma için yalnızca arayüz dosyaları canlı uygulamadan geldi. API trafiği geçici yerel test sunucusuna yönlendirildi. Canlı veri veya kullanıcı oturumu kullanılmadı.
- Windows ZIP içinden Node.js 24.22.3 imzası, üç yeniden başlatma, 250 kg pilot, uzman akışı ve üç kesinti senaryosu denetlendi. Kaynak ZIP içindeki 331 dosya ve paketteki 100 uygulama dosyası Git ile eşleşti. PDF içinde 29 sayfa ve 26 görsel kontrol edildi.

## Sınırlar ve maliyet

Gerçek OpenAI yanıtı bu sürümde doğrulanmadı. Test süreci sağlayıcı sınırında sentetik yanıtlar kullandı. Önceki harcama engelinin kalktığı veya hesap bakiyesi doğrulanamadı. Kişisel ChatGPT planı, Gemini ve yeni ücretli hizmet açılmadı. Satın alma gideri 0 TL. Mevcut faturalar ile geliştirme kredisi tüketimi bilinmiyor.

Şifreli takip yerel tarayıcı verisine ve aynı oturuma bağlıdır. Windows API oturumunda aynı sekme gerekir. Sunucu veya cihaz kaydı her durumda kalıcı değildir. Sunucudaki takip danışmada 35 dakika, üretimde 50 dakika ile sınırlıdır. Kaynak kayıtları ve uzman notları kısaltılmış olabilir. İzinli yerel aktarım sonrasında tarayıcıdaki pilot taslağı şifresiz olabilir. Duruş işareti olmayan kayıt da üretim izni sağlamaz.

Üretim veritabanında değişiklik yapılmadı. Kullanıcının özel arşivindeki 413 reçetenin bire bir eşleşmesi, fiziksel telefon, bağımsız laboratuvar ve fabrika doğrulaması açıktır.

## Dosya doğrulama · SHA-256

- ChemLab-Pro-v159-Kaynak.zip 78BA5C99A48B84CDBFCA189FD77CEC95541D6E02772E49F93151E60999A0182D
- ChemLab-Pro-v159-Windows.zip 852EB4673366AF0541E3E063E3F11BF111FECBD326C16D08FB7C4D83825981D0
- ChemLab-Pro-v159.pdf DF2B2B81472944B5C1472BF0479933170530D65717CD9C5A502B12D7B10D0722
