# v147 · Deneyden sonraki karara

Çalışan ana sürüm 54533b3, geliştirme başlığı 5c2671a. PR #176 daha önce birleşti. Kök ve masaüstü temiz kurulumları, 42 dosya ve erişim kontrolü ile 634/634 başlangıç testi geçti.

- PilotReview ölçümü yöntem, sınırlar ve belirsizlikle karşılaştırıyor. PilotLab ve öneri yolları ilk dışarıda kalan ölçümü sonsuza dek engel sayıyor. Sonraki ölçümün neyi düzelttiği ve hangi sapmayla ilgisi olduğu kaydedilemiyor.
- İlgili diğer rota uygun olsa bile otomatik seçim ilk adayda durabiliyor. Elle proses seçimi ve eski çalışmalar, yeni laboratuvar bulgusunu ayrı kontrol etmeli. Farklı bileşim veya ölçek aynı deney serisine alınmamalı.
- Düzeltme ve yeniden ölçüm ilk sonuç korunarak kaydedilmeli. Sınırla örtüşen veya belirsiz sonuç engeli kaldırmamalı. Yeni bir aralık içi ölçüm için kullanıcı incelemesi ve gerekçesi gerekir. Bu, resmî kalite kararı vermez.
- Yetkili dış model yanıtı doğrulanmadı. Kişi, lot ve ölçüm kayıtları bu geliştirmede yerel tarayıcı profilinde kalmalı. Sentetik veriyle oturum değişimi, ikinci sekme, çevrimdışı kullanım, yedek ve geri dönüş sınanmalı.
