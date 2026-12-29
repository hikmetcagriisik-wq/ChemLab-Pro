# Stüdyo v158 başlangıç denetimi

Ana dal ile Render 223f4cd, geliştirme dalı 3fca802. Aradaki tek değişiklik v157 kabul raporudur. Çalışma ağacı temizdi. Kök bağımlılıkları npm ci --ignore-scripts ile önbellekten kuruldu.

İlk koşuda 734 test geçti, bir test başarısız oldu. Edge 159.0.4402.78 basit bir sayfada da --dump-dom ile çıktı vermedi. Aynı tarayıcı Playwright ile içerik döndürdü. Sürüm kontrolü 49 dosyada geçti.

Uzman paneli, öneriler ve özetlerde kaynak kimlikleri var. Bir role ait bütün kimlikler ilk bulgunun yanında görünebiliyor. Rapor notu denetimi bağlantı ile gerçek özeti kısmen ayırıyor, ancak okuma durumu ve elenmiş kayıtları aynı kurallarla doğrulamıyor. Aynı kimliğin iki kaynağa verilmesi de yanlış eşleşme doğurabilir.

Hedef, ilk bulgu ve fikir için sunucunun sağladığı belirli bir metin parçasını kullanıcıya göstermek. Gerekçe ve alıntı ayrılacak. Metin bağlantısı teknik doğrulama veya mevzuat onayı sağlamaz. Ek model çağrısı yapılmayacak. Model ve dış kaynak denemeleri ayrı bildirilecek.
