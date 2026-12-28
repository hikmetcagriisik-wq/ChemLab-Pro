# v157 başlangıç incelemesi

PR #176 birleşti. Önceki aday dd7fec0, ana dal ve Render 8695aa4418a142608e14dab4cbbc9aee5e166f86. codex/infinity-v138 başı e50cf48b820a0fb94edec5a0353a4dc930942d74 ve çalışma ağacı temiz. Kök ile masaüstü temiz çevrimdışı kuruldu. 732 test ve 49 dosya denetimi geçti.

Sağlık yanıtı OpenAI yapılandırmasını gösteriyor. Önceki sağlayıcı harcama sınırının kaldırıldığı doğrulanmadı. Gerçek ücretli çağrı yapılmadı. [OpenAI kılavuzu](https://developers.openai.com/siwc/quickstart) hesap girişini plan kullanımından ayırıyor. Uygulama için uygunluk, hesap yetkisi ve kredi koşulları doğrulanmadı. Kişisel bağlantı açılmayacak.

Standart Baslat.cmd çevrimdışı. Önceki masaüstü ağ yolları stüdyo uzman, iptal, devam ve erişim kontrollerini kabul etmiyor. Uzman arayüzü cihazda da web erişim kodu bekliyor. Mevcut web sunucusunda ise OpenAI Responses, kota, önizleme ve panel denetimi bulunuyor.

Aynı sunucu ve arayüzü kullanarak Windows için yalnız operatör tarafından ayrıca başlatılabilen, oturumluk API yolu eklenecek. Başlangıçta model isteği yok. Eski erişimler, veri dosyaları ve çevrimdışı yol korunacak. Denemeler geçici profillerde ve sahte sağlayıcıyla yapılacak.
