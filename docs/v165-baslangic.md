# v165 · Uzman seçimi ve karşı inceleme

Başlangıç dalı codex/infinity-v138, başı 8e134e3. Ana dal 9ea26f9. PR #176 başı ve revamp dalı dd7fec0. Temiz kurulumda 773 test ve 51 dosyalık sürüm kontrolü geçti.

## Yeniden üretilen eksikler

- prepare ve selectRoles ile yalnız “Mayonez” yazıldığında uygulama matrisi tanındı, emülsiyon ve reoloji uzmanları seçilmedi. “Ketçap” için reoloji ve “Tiramisu aromalı kuru karışım” için duyusal inceleme atlandı. 85 °C ve 30 sn birlikte tanınsa da yalnız bu sayılar ısı ve kütle transferi rolünü açmadı.
- expert-peer.js beş ortak role yalnız bir teknik rol ekliyor. Sprey kurutmada taşıyıcı ve ısı transferinin ilk bulguları ayrı ayrı karşı inceleme almıyor. Diğer rollerin duruşları sayısal karşılaştırmada korunuyor.
- pilot-review.js içinde deneyler uzun bir listede bulunuyor. Önerinin denetçi veya koordinatör ile ilişkisi ve hangi deney için aynı proje sürümünde ölçüm bulunduğu seçim sırasında görünmüyor.

## Kabul hedefi

Aynı dört çağrıda ilgili bütün teknik rollerin ilk bulgularını karşılaştırmak, eksik yanıtı ve eski kapsamı ayırmak, deneyi seçilen pilota bağlamak. Ölçüm ve onayları kullanıcı yönetir. Gerçek hesap, laboratuvar sonuçları ve harcama doğrulaması ayrı kalır.
