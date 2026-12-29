# Stüdyo v159 başlangıç denetimi

Ana dal ve Render c220ba1, geliştirme dalı c0e9360. Aradaki tek dosya v158 kabul raporu. Çalışma ağacı temiz. Temiz kök kurulumu ardından 741 test ve 50 dosyalık sürüm denetimi geçti.

Uzman akışı hâlihazırda bir kez izinli devam, şifreli cihaz takibi, çevrimdışı pilot ve Windows oturum tavanı sağlıyor. Üç eksik saptandı.

- Devam isteği, ilk önizlemenin Windows çağrı sınırı kontrolünü tekrar yapmıyor. İzin tüketilmeden ve sağlayıcı çağrılmadan kalan üst sınır yeniden kontrol edilmeli.
- Yetki ve kota kaynaklı son sağlayıcı hataları devam bileti üretmiyor. Arayüz geçerli bir ara kaydı da ekrandan ayrılırken kaybedebiliyor. Sunucuya erişim reddiyle sağlayıcı hatası ayrılmalı.
- Ara kayıtta bulgu ve deney saklanıyor ancak uzman bulgusunun v158 kaynak bağlantısı ile sınırlaması kayboluyor. Kimliği ve metni denetlenebilen güvenli kaynaklar korunsun.

Kişisel hesap ve bakiye doğrulanmadı. Yerel ve yalıtılmış sağlayıcı sınamaları gerçek model tüketimi sayılmayacak. Ham kullanıcı metni veya anahtar saklanmayacak.
