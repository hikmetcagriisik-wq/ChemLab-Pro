# ChemLab Pro v141 · kabul kaydı

[Canlı hizmet](https://chemlab-pro-zhxr.onrender.com/) · [Yayımlanan kaynak](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/tree/07ec1ffbf551db5ae254c336372d965176e10d9d) · [Stüdyo kılavuzu](studyo-v141.md) · [Windows ve kaldırma](windows-v141.md)

## Sonuç

Ana hizmet 07ec1ffbf551db5ae254c336372d965176e10d9d sürümünde. Stüdyoda yarım kalan çalışma tekrar açılabilir. Sunucu kaydı yoksa korunmuş ara notlarla yerel pilota geçilebilir. Devam etmek için belirsiz bir ücretli isteği tekrarlamak gerekmez. Yeniden başlayan sunucuda modelin kaldığı yerden kendiliğinden üretime geçmesi desteklenmiyor.

## Değişiklik ve doğrulama

- af97335 ile tek sunucuda isteğe bağlı şifreli günlük eklendi. Ayrı Node süreçleri gerçekten kapatılıp yeniden başlatıldı. Sentetik model yanıtı doğru kimlikle kurtarıldı. İkinci kimlik okuyamadı. İptal, erişim reddi, bozuk kayıt ve süresi dolan kayıt denetlendi. Yarım kalmış ve bitmiş iş tekrar gönderildiğinde ikinci çağrı yapılmadı.
- d3025af ile erişim başına şifreli bilet, kaynak özeti, teknik hedefler ve aşama bilgisi eklendi. Önceki sürüm bileti için okuma yolu korundu. Üç tarayıcı genişliğinde sunucu belleği sıfırlandı. 320 ve 1440 px ekranlarda tarayıcı bağlantısı kesildi. 390 px ekranında sunucudan 404 döndü. Tümünde aynı pH 3,4 ve 250 kg ile kaynak kaydı yerel pilota taşındı. Belirsiz model çağrısı tekrar edilmedi. Çalışma alanının stüdyo metnini kullanıcı yazarken otomatik kaydettiği ve dışlanmış bir kaynağın ikincil istem yoluna girebildiği saptandı. İki hata giderildi ve test tekrarlandı.
- b3a901e ile sayısal arşiv incelemesi, dışlama gerekçeleri ve düzeltme adımları eklendi. Gerçek dosya veya şirket sayımları depoya alınmadı. Örnek iş akışındaki sayılar sentetik. Aday adedi, dosya ve teknik örüntü sayısı farklı ölçülerdir. Hiçbiri 413 ayrı şirket reçetesinin birebir eşlendiğini kanıtlamaz.
- Node testinde 597 başarılı, 0 hata, 0 atlama. browser-check üç genişlikte 13 bölüm ve çevrimdışı önbelleği doğruladı. browser-infinity, browser-recovery, browser-method, browser-sync, browser-expert, browser-rd-studio, browser-vault, browser-pilot ve browser-acceptance geçti. Oturum, model ve bulut aktarımı senaryolarında sentetik veriler kullanıldı.
- npm run check:release ile yerel kabuk, canlı URL ile sürüm ve 39 dosya, korunan hizmetin erişim denetimi ve arşiv yapılandırması doğrulandı. Canlı adreste 11 sentetik ürün senaryosu yerel motorla geçti. Yeni arşiv ekranı canlı adreste 320, 390 ve 1440 px genişliklerinde sentetik girdilerle açıldı. Sayımlar, temizleme, ekran taşması ve ham talebin otomatik kayda girmemesi kontrol edildi. Ağ erişimi yalnız herkese açık okuma istekleriyle sınırlandı.
- [GitHub CI](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52071182941), [Node](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52071182939) ve [hizmet kontrolü](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52071182980) geçti. Son kontrol gerçek OpenAI üretimi kanıtı sağlamaz.
- Windows ZIP çıkarılıp paketin imzalı Node 24.22.3 çalıştırıcısı ile Edge pilotu, tek kullanımlık bilet, Host ve Origin sınırları, yerel başlatma, arşiv özetleme ve sentetik oturum test edildi. Windows dosya seçici penceresinde el ile seçim ve gerçek kişisel giriş gözlenmedi. ZIP SHA-256 değeri 6088A27D7BAD2C302F04104D8A7F9476599CCA948C03705DA788FEFAAB982911.

## Açık bağımlılıklar ve geri dönüş

[Son gerçek OpenAI tanısı](v140-kabul.md) API anahtarının aylık sınırını gösterdi. Limit değişimi doğrulanmadı. v141 için yeni gerçek model isteği başlatılmadı. Yeni satın alma, anahtar, disk, abonelik ve üretim veritabanı değişikliği yok. Kişisel plan, kurumun API bütçesinin yerini almaz.

CHEMLAB_JOB_DIRECTORY kalıcı dosya alanı olan tek sunucu içindir. Render üzerinde kalıcı disk açılmadı. Sunucu kaydı olmadan yalnızca cihazın en son aldığı ara sonuca dönülebilir. Bilet 50 dakika içinde ve aynı tarayıcı profiliyle kullanılmalıdır. Bu süre boyunca tüm laboratuvar verilerinin şifreli olduğu varsayılmamalı. Tesis, proje ve özel arşiv yedekleri ayrı tutulur. Geri dönülecek önceki ana sürüm 5ab9d63824df292bc4e4244782b0a95ba88dfc5b. Önce görevleri bitirin, yedek alın ve [yayın adımlarını](release.md) izleyin.
