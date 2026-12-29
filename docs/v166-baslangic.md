# v166 · Reçete ve sprey kurutma denetimi

Başlangıç b91c3f0. Ana dal ve Render 9ea26f9, PR #176 başı dd7fec0. Temiz kurulum sonrası 787 test ve 51 dosyalık sürüm kontrolü geçti.

## Gözlemler

- “Spirulina sprey kurutma 250 kg” talebindeki ilk yerel seçenek 100 kg referansta 30 kg konsantre, 11,0526 kg taşıyıcı ve 58,9474 kg su içeriyor. Aynı satırlarla 1, 1 ve 98 kg bildiren bir sağlayıcı çıktısı normalize edildiğinde iki ayrı toplam da 100 kg olduğu için hesap çelişkisi yakalanmadı.
- Proses ekranı ekstraksiyon miktarını seçili partiye ölçeklerken doğrudan sprey beslemesinde referans kütleyi kullanıyor. Kayıt çıktısı da 100 kg örneğini veriyor. Pilot kütlesinin, 100 kg referansın ve çıkış kütlesinin ayrılması gerekli.
- Mevcut ChemDrying.trial ve ChemEngineering.spray gerçek toz kütlesi, nem ve renk ölçümlerini teoriden ayırabiliyor. Stüdyo hesabı geri kazanımı zorunlu tutuyor. Bilinmeyen değerde teori çalışmaya devam etmeli.

## Kabul

Konsantre, taşıyıcı ve suyu reçete satırlarıyla karşılaştır. Farklı kuru madde içeren girdileri tartım ağırlığıyla hesapla. Geçersiz model yanıtlarını ve eski kayıtlardaki çelişkileri tartımdan ayır. Pilot kütlesiyle bağlantılı hesabı ve ölçüm karşılaştırmasını gerçek şirket verisi olmadan sına.
