# v177 başlangıç incelemesi

v176 ana dalda ve mevcut Render hizmetinde (795a123). Geliştirme dalında 09cca93 üzerinden temiz kurulum, 842 test ve 57 dosya kontrolü geçti. OpenAI hesap bağlantısı gerçek model yanıtıyla doğrulanmadı. Bu faz yalnız kişisel Windows oturumunun hataları ve kullanıcıya dönüşüyle ilgilidir.

[Resmî akış](https://developers.openai.com/siwc/token-sharing-open-source/models-and-inference) sırasında bir kullanım sınırı, HTTP 200 sonrasında response.failed içinde gelebilir. Mevcut kod eksik yanıtı reddediyor ancak sınırı genel ağ hatası olarak kaydediyor. Yeni çağrıları durdurması gereken bilgi kayboluyor. Ayrıca geçici yenileme arızası kimlik iptali sayılıyor ve durdurulmuş oturumda yerel durum sorgusu tekrar edebiliyor.

[Hata kodu rehberine](https://developers.openai.com/siwc/token-sharing-open-source/errors-and-recovery) göre izin, kısıt, kullanım sınırı ve geçici sorunu ayır. Kısmi yanıt ve sağlayıcı mesajı saklama. Modeli otomatik yeniden çağırma. Yerel pilot ve kullanım bilgisine erişimi koru. Kimlik doğrulama yollarını değiştirmeden sentetik kesinti ve izin senaryoları ekle.
