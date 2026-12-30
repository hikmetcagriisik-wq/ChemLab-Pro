# v168 · Deneyden teknik değerlendirmeye

7e58ae8 geliştirme dalında temiz npm ci --ignore-scripts kurulumuyla 799 test ve 52 dosyalık sürüm kontrolü geçti. Ana dal ve canlı Render 9ea26f9. PR #176 birleşmiş, başı dd7fec0.

## Bulgular

- Stüdyo deneme sapmalarını izliyor. Kurutma ölçümleri ayrı proje geçmişinde. Teknik danışmanlıkta kullanmak için kullanıcının bulguları soruya çevirmesi gerekiyor.
- expert.js, şirket eşleşmesinden sabit teknik kontrol cümlelerini istek anında ekliyor. Açık arşiv tercihi aranmadığı için kullanıcı önizlemesiyle gerçek model girdisi ayrışabiliyor. Şirket kayıtlarının tamamının dış modele çıktığına dair bulgu yok.
- Tesis defteri ölçüm aralığını ve belirsizliği ayrı değerlendiriyor. Açık inceleme, belirsiz sonuç ve başarısız deneme birbirinin yerine kullanılamaz.

## Kabul hedefi

Sabit teknik başlıklardan oluşan, sayısal değer ve özel metin taşımayan ayrı bir özet kullan. Kayda bağlı yerel incelemeyi çevrimdışı sun. Kullanıcı isterse mevcut OpenAI plan ve API yollarından birinde uzman değerlendirmesi başlat. Tasarım, proses, bağımsız denetim ve koordinasyon yanıtlarını aynı konulara bağla. Özel arşiv kapalıyken hiçbir şirket eşleştirmesi yapma. Oturum veya dayanak değişince eski incelemeyi uygulama. Otomatik reçete değişikliği ve kabul kararı verme.
