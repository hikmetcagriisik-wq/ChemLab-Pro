# ChemLab Pro v154 · Tasarım ve proses panelleri

[Canlı uygulama](https://chemlab-pro-zhxr.onrender.com/) · [Kaynak](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/tree/d6d643cebd0269f6a3708b2039055fa93e7e53f8) · [Başlangıç](v154-baslangic.md) · [Kılavuz](studyo-v154.md) · [Windows](windows-v154.md) · [Çalışma koşulları](specialist-agents.md) · [Geri dönüş](release.md)

## Kullanım

1. Yetkili sunucuda **Ürün tasarla** veya **Fikir geliştir** seçin. **Uzman çalışma sırası** altında **Tasarım ve prosesi birlikte başlat** seçeneği yalnız bir sonraki yeni OpenAI talebine uygulanır. Varsayılan çalışma sıralıdır.
2. Kapsam ve çağrı tavanı gösterilir. İki istek de ücret doğurabilir. Birinin hata vermesi diğerinin ücretini ortadan kaldırmaz. Sağlayıcı tarafından yönetilen kotada uzaktaki bakiye ve anlık müsaitlik doğrulanamaz.
3. Yanıtlar ayrı gösterilir. İki panelden sonra bağımsız denetçi ve koordinatör çalışır. Teknik duruş engeli korunur. Bir panel yarım kalırsa uygun hatalarda kalan aşamalar için ayrıca tek kullanımlık devam onayı verilebilir. Erişim reddi, kota veya iptal ile yeni çağrı yapılmaz.

## Doğrulama

- 1b698de sunucu, ae2bfae arayüz, d6d643c kurulum ve yöntem. Kök ve desktop bağımlılıkları çevrimdışı temiz kuruldu. İlk çalışmada 713, son çalışmada 722 test geçti. Atlama yok.
- [İş takibi](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/blob/d6d643cebd0269f6a3708b2039055fa93e7e53f8/test/expert-continuity.test.js) iki yerin birlikte ayrılmasını, denetçinin iki yanıtı beklemesini, farklı sırada tamamlanmayı, şifreli kayıttan yeniden açmayı, 401/429, iptal ve bozuk JSON durumlarını kapsıyor. Sentetik üretim örneğinde beş aday değerlendirildi. Teknik duruşlu örnekte taslak üretilmedi.
- [Mobil ve masaüstü senaryosu](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/blob/d6d643cebd0269f6a3708b2039055fa93e7e53f8/scripts/browser-parallel.cjs) 320, 390, 1440 pikselde önizleme, ret, onay, panel durumu ve yerel pilota aktarımı kapsıyor. 320 pikselde tasarım kesildi. Proses sonucu korundu. Yalnız onaydan sonra eksik tasarım ve sonraki adımlar çalıştı. Başarılı fikir örneğinde beş, ek izinli kurtarma örneğinde kesilen çağrıyla birlikte altı sentetik istek görüldü.
- Ek yerel sınamada paketteki sunucu ve OpenAI Responses bağdaştırıcısı kullanıldı. Dış HTTP istemcisi sentetik yanıtlarla değiştirildi. Aynı anda en çok iki çağrı, toplam beş yanıt ve çağrı başına kullanım bilgisi doğrulandı. İkinci işte iki istek başladı, harcama sınırı gönderildi ve sonraki işte sıfır yeni model isteği görüldü.
- [CI](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52330185974), [Node](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52330186027) ve [AI erişim denetimi](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52330185955/job/161846953248) geçti. Son işin kaydında gerçek sağlayıcı çağrıları atlandı.
- Render dep-dcp8ao49v7es73eekpt0 dağıtımı d6d643c ile açıldı. 48 uygulama dosyası doğrulandı. Sağlık yanıtında yalnız OpenAI, uzman panelleri, parallelPanels ve arşiv yapılandırması göründü. Yetkisiz openai/status, openai/check-response, expert/preview ve expert/continue istekleri 401 döndü. Canlı arayüzde 11 yerel örnek ve üç genişlikte pilot aktarımı geçti. Aynı arayüzün eşzamanlı panel kontrolünde tüm API trafiği geçici yerel sunucuya yönlendirildi.
- 23 ayrı tarayıcı programı geçti. Windows ZIP çıkarılarak Node.js 24.22.3 imzası, oturum ve geri döngü korumaları, yeniden başlatma, 250 kg aktarımı, deney, arşiv, proses ve parti düzeltme sınandı. Git ile 295 kaynak dosyası ve paket içindeki 95 uygulama dosyası eşleşti. 24 kılavuz sayfasında 21 görselin yüklenmesi ve alt bilgi sınırları denetlendi.

## Açık kalanlar

- Gerçek OpenAI model çağrısı yapılmadı. [Önceki harcama sınırının](v151-kabul.md) kalktığı ve gerçek sağlayıcının iki eşzamanlı isteği karşılayabildiği doğrulanmadı. Gerçek süre kazancı, maliyet ve teknik çıktı kalitesi ölçülmedi. Kişisel ChatGPT planı bağlanmadı. Windows çevrimdışı paketi dış model çağırmaz.
- Tek sunucu ve mevcut iş kaydı şartları geçerli. Dağıtım değişikliklerinde devam bileti geçersizleşir. Kalıcı ortak sayaç bulunmadığı için çoklu sunucu seçeneği kapalı. Aynı modelin iki yanıtı bilimsel kanıt sağlamaz.
- Yeni satın alma, abonelik veya bakiye yüklemesi yok. Ek satın alma gideri 0 TL. Mevcut hizmetlerin faturası ve geliştirme kredileri bilinmiyor. Üretim veritabanı değiştirilmedi. 413 ayrı reçetenin ana listeyle birebir eşleşmesi ve fiziksel telefon ile gerçek tesis doğrulamaları açık.

## SHA-256

- Kaynak ZIP 6EB075CE670DDF6DEDBB6B9BBA7B3B4D11EED9D78624D2282B9D3A546BC10813
- Windows ZIP F294EF8E7EC63B24197E47E7CE78BF3FAB007D88E3634AB5C2C7C7592AC749F8
- PDF C27A80C0C080B3CDFD645F6736130F8E3AFB593BC5676C26BB8C1DDD8964B4A0
