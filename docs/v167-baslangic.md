# v167 · Stüdyo ile numune kaydını bağlama

Geliştirme dalı 2904cf1. Ana dal ve Render 9ea26f9. PR #176 birleşmiş, başı dd7fec0. Temiz npm ci --ignore-scripts kurulumunda 794 test ve 51 dosyalık sürüm denetimi geçti.

## Sorun

Stüdyoda ChemDrying.observeSpray altı değerden pilot sonucunu hesaplıyor. expert-panel.js bunları geçici WeakMap içinde saklıyor. İndirilen metin proje ve numune geçmişine bağlı değil. Tarayıcı yenilenince girdi kayboluyor. Projeler içindeki drying olayı ve şifreli CLP arşivi ayrı çalışıyor. Aynı denemeyi burada kaydetmek için girdileri tekrar yazmak gerekiyor.

## Hedef

Onaylı denemeyi mevcut Projeler veri tabanına bağla. Talep, numune ve ilk ölçümü tek işlemde yaz. Önceki numuneye tekrar eklerken kaynak, sürüm ve tartım planını kontrol et. Lot, deneme, tarih, yöntem, operatör ve ekipman koşullarını koru. Geçmişi ve yedeği yeniden hesaplarken planı gerçek ölçümden ayır. Yanlış kod, eski sekme, değişmiş oturum, geçersiz yedek veya eksik koşullarla kısmi yazma yapma. Kayıtlar yalnız yerel profilde çalışmalı ve modele gitmemeli.
