# v155 başlangıç incelemesi

PR #176 birleşti. Eski codex/chemlab-pro-revamp dalı dd7fec0, güncel main ve tek Render yayını d6d643cebd0269f6a3708b2039055fa93e7e53f8. Çalışma dalı codex/infinity-v138 üzerindeki d25553143c9a5b10f40ad2d61b4b306e02580bae son kabul raporunu da içeriyor. Yeni çalışma bu kaydı korur.

Kök ve Windows bağımlılıklarının temiz çevrimdışı kurulumu geçti. Başlangıçta 722 test geçti, 48 dosya ve erişim denetimi başarılı. Bu kontroller sağlayıcı bağlantısını sınamadı.

PilotReview ilk deneyleri, sapmaları, tekrarları ve incelemeleri izliyor. Süreç eğrisi ve deney tasarımı kendi doğrulamalarını yapıyor. Genel reçete önerilerinde ölçüm öncesi belirlenen beklenen değer ve izin verilen tahmin hatası ayrı bir kayıt olarak izlenmiyor. Sonradan seçilen hedefleri model tahmini saymak yanlılık yaratır.

Öncelik, önerinin kaynağını koruyarak mühendis tahminini ilk deneyden önce sabitlemek, gerçek değer farklarını aynı koşulda hesaplamak ve tesis yedeğine katmak. Mevcut numuneleri geriye dönük tahmine çevirmeyeceğiz. Kabul ölçütü, sapma engeli ve yetkili karar korunacak. Denemeler sentetik, yeni ücretli istek yok.
