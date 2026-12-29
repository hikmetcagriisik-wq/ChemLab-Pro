# ChemLab Pro v160 · Proses hedeflerinin korunması

[Canlı uygulama](https://chemlab-pro-zhxr.onrender.com/) · [Sürüm](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/tree/25f533968143f82f7d6417c54b30bdb1f0fe664e) · [Başlangıç](v160-baslangic.md) · [Kılavuz](studyo-v160.md) · [Windows](windows-v160.md) · [Geri dönüş](release.md)

## Kullanıcı için değişiklikler

- Talep metninin altında pH, °C, saniye ve kg hedefleri görünür. Yazarken model çağrısı yapılmaz. Ölçümler ve kullanıcının hedefleri ayrıdır.
- Eksi işaretleri korunur. Açık parti etiketiyle gram ve ton kg cinsinden değerlendirilir. Süreler saniyeye çevrilir. Bir revizyonda yeni süre eski dakika alanıyla birlikte kalmaz.
- Tek hedefe indirgenemeyen aralık ve çelişkide metni düzeltin. Farklı aşamaları ayrı inceleyin. Yüzde, hacim veya hammadde tartımını parti ağırlığı olarak kullanmayın. Serbest metinde açıkça “parti 250 kg” yazın.
- Önceki sürümün kaydettiği hedefler otomatik değiştirilmedi. Özellikle dondurulmuş ürünlerde ve farklı zaman birimleriyle hazırlanan çalışmalarda eski değerleri doğrulayın.

## Teknik sonuçlar

3e45ab9 ortak ayrıştırıcı ve sunucu denetimini, bafd7fd arayüz ve üç ekran genişliğinde uçtan uca testi, 25f5339 kullanım belgelerini ekledi.

Kök dizinde temiz npm kurulumu, başlangıçta 745 ve değişikliklerden sonra 750 başarılı test. Sürüm denetiminde 50 dosya. Yerel tarayıcı programlarının on biri geçti. browser-check, browser-method, browser-sync, browser-acceptance, browser-infinity, browser-access, browser-parallel, browser-continuity, browser-recovery, browser-windows-api ve browser-retained.

| Sentetik çalışma | Gözlem |
|---|---|
| Dondurma −18 °C, 2 dk 30 sn, parti 0,25 ton | Negatif sıcaklık korundu. 150 sn ve 250 kg hesaplandı. |
| Berrak mor içecek pH 3,4 ve 85 °C | İki sentetik panel, ayrı inceleme ve fikirden yerel pilota geçişte 150 sn ve 250 kg korundu. 320 pikselde tek devam denendi. |
| 80–85 °C, birden çok pH, parti 0 kg | Arayüz yeni pilot veya uzman isteği oluşturmadı. Hatalı sunucu isteği önizlemede ve başlatmada HTTP 422 döndü. Araştırma veya sağlayıcı çağrısı yok. |
| Ketçap, mayonez, tiramisu | Sulu faz ve su içinde yağ ayrımı, kahve ve şeker kontrolü geçti. |
| Hunter Lab | (50, −2, −4) ve (50, 1, 0) için projedeki trialColour işlevi Öklid uzaklığı 5 döndürdü. |
| Kurutma | 10 kg kuru madde, 10 kg su, %5 hedef nem ile spray işlevi kayıpsız 10,526 kg hesapladı. Ölçülen verim boş kaldı. |
| Şifreli taşıma | İki ayrı Edge profili, eşitleme, çakışma birleştirmesi ve indirme sınandı. |

## Kurulum ve geri yükleme

Windows ZIP dosyasını ayrı bir klasöre çıkarıp Baslat.cmd ile yerel araçları açın. Yetkili ücretli API işlemi gerekiyorsa konsolu kapatıp desktop/OpenAI.cmd üzerinden aynı arayüze geçin. Anahtar yalnızca maskeli Windows alanına girilir. Proje, tesis defteri ve şirket arşivi ayrı yedeklenir. Geri yüklemeyi boş profilde sınayın. Kullanım kılavuzu ve geri dönüş adımları yukarıda bağlantılıdır.

## Yayın denetimi

- [ChemLab Pro CI](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52501927353) ve [ChemLab Node tests](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52501927317) günlüklerinde ayrı ayrı 750 test geçti. [AI erişim testi](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52501927307) kimliksiz erişimin engellendiğini doğruladı. Model isteği atlandı.
- Render dağıtımı dep-dcpoota9lscs73elutsg ve canlı sağlık yanıtı 25f533968143f82f7d6417c54b30bdb1f0fe664e ile eşleşti. Erişim zorunlu ve Windows oturumu kapalı. Dört yetkisiz istek 401 döndü. Sürüm ve 50 dosya doğrulandı.
- Canlı arayüzde 11 ürün için yerel kontroller ve üç ekran boyutunda hedef kontrolü, sentetik uzman incelemesi ve pilota aktarım sınandı. Uzman incelemesinde yalnızca arayüz dosyaları canlı uygulamadan geldi. API trafiği geçici yerel test sunucusuna yönlendirildi. Canlı veri veya kullanıcı oturumu kullanılmadı.
- Windows ZIP içinden Node.js 24.22.3 imzası, üç yeniden başlatma, 250 kg pilot, uzman akışı ve oturum sınırı denetlendi. Kaynak ZIP içindeki 336 dosya ve paketteki 100 uygulama dosyası Git ile eşleşti. PDF içinde 30 sayfa ve 27 görsel kontrol edildi.

## Sınırlar ve maliyet

Gerçek OpenAI yanıtı bu sürümde doğrulanmadı. Test süreci sağlayıcı sınırında sentetik yanıtlar kullandı. Önceki harcama engelinin kalktığı veya hesap bakiyesi doğrulanamadı. Kişisel ChatGPT planı, Gemini ve yeni ücretli hizmet açılmadı. Satın alma gideri 0 TL. Mevcut faturalar ile geliştirme kredisi tüketimi bilinmiyor.

Şifreli takip yerel tarayıcı verisine ve aynı oturuma bağlıdır. Windows API oturumunda aynı sekme gerekir. Sunucu veya cihaz kaydı her durumda kalıcı değildir. Sunucudaki takip danışmada 35 dakika, üretimde 50 dakika ile sınırlıdır. Kaynak kayıtları ve uzman notları kısaltılmış olabilir. İzinli yerel aktarım sonrasında tarayıcıdaki pilot taslağı şifresiz olabilir. Duruş işareti olmayan kayıt da üretim izni sağlamaz.

Üretim veritabanında değişiklik yapılmadı. Kullanıcının özel arşivindeki 413 reçetenin bire bir eşleşmesi, fiziksel telefon, bağımsız laboratuvar ve fabrika doğrulaması açıktır.

## Dosya doğrulama · SHA-256

- ChemLab-Pro-v160-Kaynak.zip 6061B95B72C3B259A29A09777F4FEF35ACC80DD5C96A1EB4CC67A6BC229EB2B6
- ChemLab-Pro-v160-Windows.zip 3C46DF826E6DCABC9040B5B9AFABFEFC50CE6F462DA96614C6E719B85E291508
- ChemLab-Pro-v160.pdf B69AB7186370EF4F2745730A7000427FC4EC65EA2427E573808049BEED54CD4B
