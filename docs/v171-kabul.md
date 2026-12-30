# ChemLab Pro v171 · Yerel kabul ve teslim

[Kaynak](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/tree/e91ea7bf341f0521c30d6a85d07c035249417fe0) · [Başlangıç](v171-baslangic.md) · [Kılavuz](studyo-v171.md) · [Windows](windows-v171.md) · [Geri dönüş](release.md)

## Kullanım

Ürün geliştirme stüdyosunda bir yerel pilot oluşturun. Teknik ayrıntılar üzerinden Proses ekranını açın. Yerel kontrolün altında sonraki deney ve OpenAI incelemesi yer alır. Aşamaya özel görevler fikir, formülasyon, proses, kalite, müşteri uygulaması, mevzuat ve araştırma için hazırlanır. Bağlantısız çalışırken yerel kontrol için dış istek yapılmaz.

Örnek çalışmada Spirulina sprey kurutma talebiyle pilot oluşturuldu. Proses paneli eksik ısıl profili gösterdi. Önizleme iptalinde sıfır model çağrısı, onaylı sentetik incelemede dört panel ve bir sentez doğrulandı. Deney önerisi aynı adaya taşındı. Ölçüm ve sınırlar boş kaldı. Açık form değişiklikleri, mevzuat ekranı veya beklerken değişen reçete için aktarım engellendi. Sonuç laboratuvar veya üretim onayı değildir.

## Teknik kapsam

Sınırlı görev kodu, ürün sınıfı, izinli matris özellikleri ve varsa pH, sıcaklık, süre hedefleri gönderilir. Bu yolda özel reçete, müşteri, miktarlar ve proje kimliği gönderilmez. Model gizli formülü incelemiş sayılamaz. Doğrulama yerel çalışma sürümü ve aday içeriğine bağlıdır. Kaynak metni ve bağlantı yerel kayıttan gelir. Kaynağın gerçekten ilgili olup olmadığını uzman değerlendirmelidir. Harici ajan satın alınmadı.

## Kanıt

- npm ci --ignore-scripts sonrası 814 başlangıç testi. Son iki npm test çalışmasında 818 test geçti, atlanan olmadı. npm run check:release 55 dosya doğruladı.
- 51 denetim grubunda birim ve sürüm denetimleri, browser-check, browser-method, browser-sync, tarayıcı, WebKit ve paket kontrolleri yer aldı. Ek 390 px denemesinde açık form ve mevzuat kısıtları sınandı.
- 320, 390 ve 1440 px. Edge ve WebKit'te aşama danışmanı, çevrimdışı çalışma, iptal, kaynak metni, izinli kapsam ve eski yanıt reddi. İki profil, şifreli yedek, çakışma, yanlış parola, kota ve yeniden açma denemeleri mevcut testlerle kontrol edildi.
- Berrak mor içecek için pH 3,4, 85 °C, 30 sn ve 250 kg okundu. Ticari form sorusu korundu. HunterLab uzaklığı 5. 10 kg kuru madde ve %5 nemde teorik toz 10,526 kg. Ölçülen verim yok.
- Windows x64 paketinde Node.js 24.22.3 imzası, 410 kaynak dosyası, paket kapsamındaki 111 dosya, tek kullanımlık giriş, yeniden başlatma ve yerel pilot sınandı. Kılavuz 42 sayfa, 38 görsel. Paket Windows imzalı bir yükleyici değildir.

## Sınırlar ve geri yükleme

Kişisel plan ve API yolları sentetik hesap, anahtar ve akışlarla sınandı. Canlı model başarısı, kredi ayarı, gerçek proje arşivinin içeriği, saha kararlılığı ve mevzuat uygunluğu doğrulanmadı. [OpenAI plan izni](https://developers.openai.com/siwc/quickstart) oturumdan ayrıdır. Bu turda dış model veya servis satın alma gideri 0 TL. Codex kredi tüketimi ölçülmedi.

Üretim veritabanına işlem yapılmadı. Yayın onayından bağımsız olarak bu rapor yukarıdaki geliştirme sürümünün yerel sonuçlarını kapsar. Eski paket ve profil korunmalı. Proje için .clp, tesis için .clpf, bağlı deneyler için .clpb ve arşiv için ayrı yedek kullanın. Farklı profilde geri yükleme önizlemesini kontrol edip onaylayın.

## SHA-256

- ChemLab-Pro-v171-Kaynak.zip 85102CC8B71182EB2F697CC53E14022884B4F31D47F4D39C779AFE41D8AEA10B
- ChemLab-Pro-v171-Windows.zip 9A78E51B1DD97164A1861D1ABE2F4E5D5958DAB756BE4C0D18B1463D202892A9
- ChemLab-Pro-v171.pdf CC2F4639D8EE603A53956EF3CE7E157449EC82E72978628F02460A0FD18B123B
