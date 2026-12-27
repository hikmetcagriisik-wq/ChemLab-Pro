# Stüdyo v146 başlangıç incelemesi

PR #176 birleşti. dd7fec0 eski aday. main ve mevcut Render hizmeti 49299cf, geliştirme dalı codex/infinity-v138 kabul kaydıyla 4be7bb2. Kök ve masaüstü temiz kurulumundan sonra 630/630 Node testi geçti. check:release yerelde 41 dosyayı ve erişim korumasını doğruladı. Bağlantı testi yapılmadı.

- Öncelik 1. Dosya ve gizlilik. Tarama özeti, JSON bellek arşivi ve şifreli cihaz kasası var. Excel klasöründen doğrudan özel önizleme ve cihazlar arasında şifreli dosya taşıma eksik. Mevcut kasayı kullanıcı onayı olmadan değiştirmemek gerekiyor.
- Öncelik 2. Karşılaştırma. Sunucunun teknik hafızası ile cihazdaki metin araması ayrı. Yerel pilotu mevcut arşivle form, işlev ve oran açısından karşılaştır. Açık yüzde dengesi, tanınan işlev ve onay ayrı gösterilmeli. Bir klasörün taranması 413 hedef kaydın birebir kanıtı olamaz.
- Öncelik 3. Kanıt. Sentetik Excel ve bozuk dosya, iki profil, ağ kapalı tarama, iptal, kasa, pilot ve ekran boyutu denemeleri gerekli. Önceki gerçek OpenAI denemesi sağlayıcı harcama sınırında durdu. Bu aşamada bağlantı teyidi veya yeni ödeme yok.
