# ChemLab Pro v156 · Lot referansları

[Canlı uygulama](https://chemlab-pro-zhxr.onrender.com/) · [Kaynak](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/tree/8695aa4418a142608e14dab4cbbc9aee5e166f86) · [Başlangıç](v156-baslangic.md) · [Kılavuz](studyo-v156.md) · [Windows](windows-v156.md) · [Geri dönüş](release.md)

## Kullanım ve ölçüm

Reçete kartında **Deney sonucu ve performans → Lot referansları** yolunu açın. Aynı yöntemle iki ayrı ilk numune ölçün. Belge kaynağı ve sürüm rumuzuyla seriyi inceleyin. Onayınızdan sonra yeni lot için deney protokolü hazır gelir. Yöntem ve ekipmanın aynı olduğunu doğrulayın. Yeni ölçümü ayrıca girin. **Deney hafızası** içinde referansı geri çekebilirsiniz. Geçmiş kayıtlar korunur.

Sentetik 250 kg berrak mor içecek pilotunda hedef pH 3,3–3,5 seçildi. Kaynak lot için 3,35 ve 3,38 değerleri ve ±0,01 belirsizlik kaydedildi. Kaynak aralığı 3,34–3,39 oldu. İkinci lotun 3,47 ±0,01 ölçümü hedef içinde ve referansın üzerinde kaldı. Fark aralığı +0,07 ile +0,14 arasındaydı. Ayrı 390 piksel senaryosunda yeni lot için 3,81 ölçümü girildiğinde sapma açıldı, referans durdu ve aynı talepte ilk pilotun otomatik seçimi engellendi.

## Doğrulama

- 28ba2be hesap ve yedek, 2391463 arayüz ve kullanım, 8695aa4 yöntem ve geri dönüş. Kök ve masaüstü bağımlılıkları temiz çevrimdışı kuruldu. Başlangıçta 727, uygulama sonrasında 732 test geçti. Atlanan test yok.
- [Birim testleri](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/blob/8695aa4418a142608e14dab4cbbc9aee5e166f86/test/lot-reference.test.js) farklı proje, sürüm ve lotlar, eksik belirsizlik, tekrarlı numuneler, değişen kaynak, geri çekme ve yedek uyuşmazlıklarını kapsıyor.
- [Tarayıcı sınaması](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/blob/8695aa4418a142608e14dab4cbbc9aee5e166f86/scripts/browser-reference.cjs) 320, 390, 1440 pikselde iptal, yeniden açılan pilot, karşılaştırma, eski sekme, geri çekme ve çevrimdışı çalışmayı doğruladı. Ek 390 piksel sınamasında temiz profilde yanlış parola reddedildi. Doğru parolayla üç ölçüm ve iki karar eksiksiz geri okundu.
- [Uzman sınaması](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/blob/8695aa4418a142608e14dab4cbbc9aee5e166f86/scripts/browser-parallel.cjs) sentetik OpenAI fikriyle eşleşen yerel kaydı buldu. Fikir kartında yalnız adet gösterildi. Deneme lot ve belge rumuzları model girdisine ve API isteklerine girmedi. Ek model çağrısı yapılmadı.
- 24 tarayıcı programı geçti. Windows ZIP içindeki Node.js 24.22.3 imzası, oturum ve yeniden başlatma, yerel çalışma, lot karşılaştırması, tahmin, deney, arşiv ve parti denetimi doğrulandı. Kaynak arşivinde 308, Windows paketinde 96 uygulama dosyası Git ile eşleşti. PDF içinde 26 sayfa ve 23 görsel denetlendi.
- Render dep-dcpdh86q1p3s73ec9s30 canlı sürümü 8695aa4418a142608e14dab4cbbc9aee5e166f86. Sürüm, erişim ve 49 dosya doğrulandı. Kimliksiz openai/status, openai/check-response, expert/preview ve expert/continue istekleri 401 döndü. Canlı arayüzde 11 yerel ürün örneği ve üç genişlikte yeni lot işlemleri geçti. Uzman denemesinde canlı arayüzün API trafiği geçici yerel sunucuya yönlendirildi.
- [CI](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52392306864), [Node](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52392306756) ve [AI erişim testi](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52392306811) başarılı. Son iş erişim sınırını denetledi ve gerçek sağlayıcı çağrılarını atladı.

## Sınırlar ve yedek

- İki ayrı ilk numune şartı bu uygulamanın karşılaştırma ön kontrolüdür. Kimlik, zaman, bağımsız numune, yöntem ve belge gerçekliği dışarıdan doğrulanmadı. Kullanıcının laboratuvar veya fabrika beyanı resmî kalite kabulü değildir. Aralık örtüşmesi eşdeğerlik kanıtlamaz. Fiziksel fabrika ve gerçek telefon denemeleri açık.
- **Sürüm geçmişi ve yedek** içinde şifreli .clpf dosyasını indirin. Çalışma ve kasa dosyalarını ayrı tutun. Geri okumayı temiz profilde doğrulayın. Kayıtlar kendiliğinden başka tarayıcıya geçmez. Eski sürümde yeni kayıtları düzenlemeyin.
- [Önceki API harcama sınırının](v151-kabul.md) kalktığı doğrulanmadı. Gerçek OpenAI çağrısı yapılmadı. ChatGPT hesabı bağlanmadı. Windows paketi çevrimdışı çalışır. Gemini kapalı. 413 reçetenin onaylı ana listeyle birebir eşleşmesi açık.
- Ek satın alma gideri 0 TL. Ödeme, abonelik, otomatik bakiye yükleme veya üretim veritabanı değişikliği yok. Mevcut hizmet maliyeti ve geliştirme kredisi tüketimi bilinmiyor.

## SHA-256

- Kaynak ZIP 544DAF6601F9B4A4D6DB70BFB4E35FF32098C9D445B7C4517721F9AC910BC808
- Windows ZIP 3CA32B32667799EF147F81364AC8735EFCA246576620C86924CEECADBF0358A4
- PDF 3F13B2F8E44A92071A8237AEDBA4892CDC3BB4BB362E7EDE69A2260D20325069
