# v169 · Karşı deneylerin izlenmesi

Başlangıçta geliştirme dalı ve GitHub 3b1fced üzerinde eşleşti. PR 176 birleştirilmiş, ilgili dal dd7fec0. Ana dal ve mevcut Render hizmeti 9ea26f9. Temiz npm ci --ignore-scripts kurulumunda 804 test ve 53 dosyalık sürüm kontrolü geçti. Gerçek OpenAI bağlantısı bu testlerin kapsamı dışında.

## İnceleme

Ölçüm incelemesinden pilota aktarım deney metnini geçici bir seçenek olarak ekliyor. Sonuç kaydedildiğinde iki hipotez, durdurma koşulu ve başlangıç ölçümü birlikte izlenemiyor. Reçetenin tasarım kaynağından deney önerisinin kaynağı çıkarılamaz. İlk ölçümlerin genel hedef uyumu tek başına bu önerileri değerlendiremez.

## Kabul hedefi

Onayla kaydedilen karşı deneyde başlangıç kaydını, iki hipotezi, durdurma koşulunu, deney metnini ve operatör yorumunu birlikte sakla. Yalnız eşleşen koşulları kıyasla. Yeni numune ölçümü bir önceki sapmayı kapatmasın. Önceki kayıtları değiştirme. Yedekte kopuk bağları reddet. Hesap ve ağ gerekmeden geçmişi oku. Yeni model çağrısı yapma.
