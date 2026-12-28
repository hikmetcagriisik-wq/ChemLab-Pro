# v148 başlangıç incelemesi

Mevcut ana uygulama ve Render aynı v147 kodunda (`0914310`). Geliştirme dalında ayrıca v147 kabul kaydı (`b256f29`) var. PR 176 daha önce birleşti. İlerleme bu kayıtlar korunarak sürecek.

- Kök ve Windows için çevrimdışı temiz kurulum tamamlandı. Başlangıçta 641/641 Node testi geçti. Yerel sürüm denetimi 42 dosyayı doğruladı. Bu denetim sağlayıcıya istek göndermez.
- Stüdyo, pilot seçimi, cihaz ve lot defteri ile yerel şifreli yedek çalışıyor. İki sütunlu süre aracı tek bir artan değer kullanıyor. Eski parti ara noktasını ileride ölçülen değerle oluşturabiliyor. Bu nedenle geçmiş tahmin hesabında bilgi sızıntısı riski var.
- Hedef aynı reçete, hat, yük, yöntem ve rota için çoklu ölçüm defteri, yarım partiyi sürdürme, azalan nem, sapma, hedef aşımı ve kronolojik hata sınaması. Yalnızca operatörün girdiği veriler kullanılacak. Otomatik ekipman kumandası veya üretim onayı yok.
- Gerçek tesis ölçümleri ve model harcama sınırının kalktığı doğrulanmadı. Sentetik doğrulama bu ikisinin yerini tutmaz.
