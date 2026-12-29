# v162 başlangıç incelemesi

PR #176 birleşmiş durumda. Eski revamp adayının yerine ana dalın ef336b7 sürümü ve yalnız önceki kabul raporuyla ileride olan codex/infinity-v138 (12631f6) temel alındı. Temiz kurulumdan sonra 756 test geçti, sürüm kontrolü 50 dosyayı denetledi.

- Arşivde mevcut yerel yapı taraması dosyaları, aday tabloları ve teknik örüntüleri ayırıyor. Sunucunun ayrı doğrulama filtresi ve salt okunur envanter sorgusu var.
- Eksik olan, kaynak dosya ve uzak kayıt karşılaştırmasının kullanıcının okuyabileceği bir görünümü. Adı eşleşen kitapların tüm sayfaları aynı olmayabilir. Eksik sayfa, eksik kapsam ve taşınma olasılığı ayrı gösterilmeli.
- Öncelik, sadece sayım taşıyan ve doğrulanan yerel özet, okunabilir fark nedenleri, çevrimdışı kullanım ve Windows paketi. Özel envanter, örnek kayıtlar ve şirket sayıları yayımlanmayacak. Üretim verisi veya sağlanan hesap yetkileri değiştirilmeyecek.
