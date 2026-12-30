# v170 · Kurutma kaydından karşı deneye

Başlangıçta güvenli geliştirme dalı ve GitHub e8d9f84 üzerinde eşleşti. PR 176 birleşmiş ve ilgili dal dd7fec0. Ana dal ile mevcut Render hizmeti 9ea26f9. Temiz npm ci --ignore-scripts kurulumundan sonra 809 test geçti. Sürüm denetimi 53 dosyayı doğruladı. Gerçek model veya arşiv içeriği kullanılmadı.

## Bulgular

Kurutma numunesi IndexedDB proje geçmişinde, karşı deneyler yerel tesis defterinde. v169 ölçüm incelemesi kaynağı aktarırken sürümü kontrol ediyor. Kalıcı bağda yalnız deneme kimliği bulunuyor. Aynı bulguyu veren başka bir ölçümle aynı kimliğin taşınması veya iki yedekten birinin unutulması geçmişte anlaşılmıyor. CLP proje ve CLPF tesis yedekleri ayrı geri yükleniyor.

## Kabul hedefi

Karşı deney zincirini ilk kurutma denemesine kadar izle. Yeni kayıtlarda kaynak proje, numune ve ölçüm içeriğini bağla. Eski kaydı değiştirmeden sınırlı eşleşmeyi göster. Tesis defteri ile yalnız dayanak olan kurutma projelerini tek şifreli dosyada taşı. İçe aktarımda önce kapsamı göster, kayıt çakışmalarını durdur ve mevcut geçmişi koru. Çevrimdışı kullanım, yanlış parola, karışık sürüm, iki profil, iptal ve tekrarlı geri yüklemeyi sına.
