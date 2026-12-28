# v154 başlangıç incelemesi

PR #176 birleşmiş, eski başlık dd7fec0. Başlangıçta main ve mevcut Render e887720, temiz geliştirme dalı codex/infinity-v138 ise kabul kaydıyla 07da012 üzerinde. Ana dizin ve desktop bağımlılıkları kilit dosyalarından çevrimdışı kuruldu. 48 dosya ve 713 test geçti.

- Üretim ve fikir modlarında talebe bağlı uzmanlıklar iki çalışma grubu, bağımsız denetim ve koordinatör arasında paylaşılıyor. Web araştırması ve sentez ayrı. İlk iki grup bağımsız olmasına rağmen seri çalışıyor. Kalan iki aşama önceki çıktılara bağımlı.
- Mevcut kota denetimi aynı sağlayıcının iki defa istendiği durumda iki ayrı yer olup olmadığını sınamıyor. Çalışma geçmişi çağrıların başlama sırasına göre birikiyor. Sıra dışı tamamlanma ve tek panel hatası için kurtarma testi gerekli.
- Hedef, kullanıcı seçerse yalnız ilk iki paneli birlikte başlatmak, iki yeri tek işlemde ayırmak ve tamamlanmış paneli konumuyla korumak. Tek seferlik devam, iptal, erişim, şirket verisi yalıtımı ve varsayılan sıralı çalışma korunacak. Gerçek sağlayıcı sınırının kalktığı doğrulanmadı. Tüm yeni işlemler sentetik yanıtlarla sınanacak.
