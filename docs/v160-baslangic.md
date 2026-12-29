# v160 başlangıç denetimi

PR 176 birleşmiş. Eski geliştirme başlığı dd7fec0, ana dal ve Render 6073c27. Etkin geliştirme dalı 10d0327 ile yalnız v159 kabul belgesini ekliyor. Çalışma ağacı temizdi. Temiz kurulum sonrası 745 test ve 50 dosyalık sürüm kontrolü geçti.

## Yeniden üretilen bulgular

- Kritik. Dondurma için −18 °C hem yerel motor hem uzman önizlemesinde +18 °C oldu. 1234 °C son üç rakamıyla 234 °C kabul edildi. 80–85 °C aralığı 85 °C, pH 3,4–4,2 ise 3,4 oldu.
- Yüksek. 2 dk 30 sn yerel pilotta 30 sn, sunucuda iki ayrı alandı. Dondurma örneğinde son boşlukla ayrılmış 250 kg yalnızca sunucuda algılandı. Bu fark fikirden yerel pilota geçişi engelleyebilir.
- Yüksek. Eski süre saniye iken dakika cinsinden revizyonda iki değer kalabiliyor. Ayrı ürün talep aracı dakika ve ton dönüşümlerini zaten destekliyor.
- Doğrulama sınırı. Canlı sistemde OpenAI yapılandırması var. Yerel test sürecinde yetkili anahtar yok. Son GitHub denetimi kimliksiz isteği sınadı, sağlayıcıyı çağırmadı. Hesap harcama yetkisi doğrulanmadı.

Tek sayısal ayrıştırıcıyı yerel araçlara, uzman önizlemesine ve sunucuya bağla. Çelişkili veya aralık olarak yazılan hedefleri ücretli isteğe dönüştürme. Doğrulanmış reçete, ölçüm veya eski projeyi değiştirme. Yalnız sentetik örnekleri test et.
