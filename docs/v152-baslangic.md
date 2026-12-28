# v152 başlangıç incelemesi

PR #176 birleşmiş. Eski aday dd7fec0 üzerine dönülmedi. Başlangıçta main ve mevcut Render dd28a27, temiz geliştirme dalı codex/infinity-v138 ise v151 kabul kaydı dahil 4ec3bca. Ana uygulamada ve Windows paketinde aynı tarayıcı motoru kullanılacak.

- Ana ve masaüstü bağımlılıkları çevrimdışı temiz kuruldu. Sürüm denetimi 45 dosyayı geçti. 700 test geçti, atlama yok.
- factory-lab iki faktörün köşe etkilerini hesaplıyor. draft basit deney listesi hazırlıyor. pilot-lab tek bileşenli renk karşılaştırması yapıyor. pilot-review açık sapmaları izliyor. Bu işlevler korunacak.
- İki etkenli sonuçlar için reçeteye bağlı tekrar serisi, eğrilik, belirsizlikle birlikte iki hedefi değerlendirme ve ayrı doğrulama kaydı eksik. Yeni araç aynı tesis defteri ve şifreli CLPF yedeğine bağlanacak. Bulut sağlayıcısına ölçüm gönderilmeyecek.
- Kontroller sentetik veri, sürüm ayrımı, çakışan geçmiş, hedef dışı ve kuşkulu sonuçlar, üç ekran genişliği ve çevrimdışı kullanımı kapsayacak. Açık OpenAI harcama sınırı nedeniyle ücretli deneme planlanmadı.
