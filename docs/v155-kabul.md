# ChemLab Pro v155 · Tahmin ve ilk ölçüm

[Canlı uygulama](https://chemlab-pro-zhxr.onrender.com/) · [Kaynak](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/tree/f86fe1413453fba5dad28f849a310e44e1f53263) · [Başlangıç](v155-baslangic.md) · [Kılavuz](studyo-v155.md) · [Windows](windows-v155.md) · [Geri dönüş](release.md)

## Kullanım

Reçetede **Deney sonucu ve performans → Ölçüm öncesi tahmin** yolunu açın. Ölçümden önce beklenen değeri ve hata payını kaydedin. Aynı numuneyi **Deney hafızası → Tahmin ve ölçüm** içinde bularak ilk ölçümü girin. Hedefe uygunluk ile tahmin başarısını ayrı inceleyin. Numune ve lot için rumuz kullanın.

Sentetik berrak mor içecek örneğinde 250 kg, 85 °C ve 30 saniyelik çalışma açıldı. Yerel örnekte pH tahmini 3,4 ± 0,1 ve hedef 3,3–3,5 iken ilk ölçüm 3,8 ± 0,05 girildi. Fark +0,4 oldu ve hedef sapması açıldı. İkinci senaryoda simüle edilmiş OpenAI fikri yerel pilota aktarıldı. Mühendisin 3,4 ± 0,1 tahmini ve 3,35 ± 0,02 ölçümü aynı sürüme bağlandı. İki aralık kontrolü geçti. Bu değerler test verileridir.

## Doğrulama

- c46aad5 deney kaydı, 0272dfb arayüz ve kılavuz, f86fe14 yayın ve yöntem belgeleri. Kök ve masaüstü için temiz çevrimdışı kurulum yapıldı. İlk 722, son 727 test geçti. Atlanan yok.
- [Birim testleri](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/blob/f86fe1413453fba5dad28f849a310e44e1f53263/test/pilot-forecast.test.js) belirsizlik, örtüşme, fiziksel sınır, eksik bağ, tekrarlı numune, farklı kayıt koşulları, eşleşen önceki ölçümler ve yedek çakışmasını kapsıyor. Ortalama mutlak hata büyüklüğü, ortalama fark yönü gösterir. Karşılaştırma anında geçmişteki son uygun ilk ölçüm sabitlenir.
- 23 tarayıcı programı geçti. [Yeni senaryo](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/blob/f86fe1413453fba5dad28f849a310e44e1f53263/scripts/browser-forecast.cjs) 320, 390 ve 1440 pikselde onay iptali, sayfayı yeniden açma, çevrimdışı ölçüm, eski sekmeyi durdurma, hedef sapması ve şifreli yedeği kapsıyor. Ayrı 390 piksel profilinde yanlış parola reddedildi, doğru parolayla iki bağlı kayıt eksiksiz geri geldi.
- Windows paketinden çıkarılan Node.js 24.22.3 imzası, yerel oturum, geri döngü korumaları, yeniden başlatma ve 250 kg aktarımı doğrulandı. Üç genişlikte tahmin, proses, deney, arşiv ve parti kontrolleri geçti. Kaynak arşivinde 301 ve Windows paketinde 95 uygulama dosyası Git ile eşleşti. PDF'de 25 sayfa ve 22 görsel doğrulandı.
- Render dep-dcpda0k9v7es73envms0 canlı sürümü f86fe1413453fba5dad28f849a310e44e1f53263. 48 dosya doğrulandı. Kimliksiz openai/status, openai/check-response, expert/preview ve expert/continue istekleri 401 döndü. Canlı arayüzde 11 yerel ürün örneği ve üç genişlikte yeni ölçüm akışı geçti. Eşzamanlı uzman denemesinde aynı arayüzün API çağrıları yalnız geçici yerel sunucuya yönlendirildi. Tahmin ve ölçüm ek model isteği başlatmadı.
- [CI](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52389718213), [Node](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52389718082) ve [AI erişim kontrolü](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52389718101) başarılı. Son iş erişim sınırını denetledi ve gerçek sağlayıcı çağrılarını atladı.

## Sınırlar ve yedek

- Reçete kaynağını sistem belirtir. Tahmini mühendis girer. Hata dağılımı tek başına model doğruluğu, ürün uygunluğu veya üretim izni sağlamaz. Kayıt sırası cihaz saatine bağlıdır. Tarayıcı dışındaki ölçümler veya yerel kayıtlara dışarıdan müdahale uygulama tarafından kanıtlanamaz. Fiziksel tesis ve gerçek telefon testleri açık.
- **Sürüm geçmişi ve yedek** içinde şifreli .clpf tesis yedeği alın. Çalışma sürümünü ve arşiv kasasını ayrıca yedekleyin. Kayıtlar tarayıcı profiline özeldir. Geri yüklemeden önce parolayı ayrı saklayın ve temiz profilde kayıtları karşılaştırın. Eski sürümde yeni defteri düzenlemeyin.
- [Önceki API harcama sınırının](v151-kabul.md) değiştiği doğrulanmadı. Gerçek OpenAI yanıtı alınmış sayılmadı. ChatGPT planı bağlanmadı. Windows paketi çevrimdışı çalışır. Gemini etkinleştirilmedi. 413 reçetenin onaylı listeyle birebir doğrulaması açık.
- Bu sürüm için yeni ödeme, üyelik, API kredisi alımı ve üretim veritabanı değişikliği yok. Ek satın alma gideri 0 TL. Mevcut hizmet faturaları ve geliştirme kredisi tüketimi bilinmiyor.

## SHA-256

- Kaynak ZIP E32361A356F456B0E7E24B0D9DB5711BF3A1A19D5AF295F369F767AB618071D0
- Windows ZIP 25A24DA6DBDA5D0144DB848987E2AD77F2D44114A323523CC6379E73C428200B
- PDF C74215DF19A4E57EE842D8AE65A55810AF4DABA081870EF38ED3D7602EB1192F
