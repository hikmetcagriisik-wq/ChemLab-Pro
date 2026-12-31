# v179 · Ticari girdi ve hedef ürün incelemesi

PR 176 birleşmiş. Revamp dd7fec0, canlı ve ana dal b5029b2 (v178), geliştirme bfb1f0f. Temiz kurulumda 854 test ve 57 arayüz dosyası denetimi geçti. Sağlık yanıtında OpenAI yapılandırılmış ve Gemini kapalı. Bu oturumda yetkili test kimliği veya API anahtarı bulunmuyor. Model bağlantısı doğrulanmadı.

## Yüksek öncelik

“Siyah havuç ekstrakt tozu ile sıvı renklendirici üret” sentetik örneğinde sonuç dry_blend oldu. Girdi ve hedef aynı sözcüklerle yorumlanıyor. Uzman panellerindeki intent nesnesi girdi biçimini taşımıyor. Formdan girilmiş ticari biçim daha sonra tasarım ipucu olabiliyor, ancak rol denetimleri aynı bağlamı alamıyor. Bu durum konsantre ve tozun aynı oranda kullanılmasına veya yanlış proses seçilmesine yol açabilir.

## Kabul

Kaynağı ve ticari formu sabit değerlerle ayır. Kuru karışım, sıvı ürün ve kurutma hedefini koru. Kullanıcıya model öncesinde ayrımı göster. Belirsiz, çelişkili veya uygunsuz biçimi sessizce değiştirme. Aynı kimliği uzman, aktarım, revizyon ve üretim denetiminde koru. Teknik dayanak yokken stok gücünden kesin doz çıkarma. Yeni sağlayıcı veya model çağrısı ekleme.

## Sonuç

Bu başlangıç bulgusu giderildi. Ayrıntılar [kabul kaydında](v179-kabul.md).
