# Kişisel model erişimi · v163 denetimi

## Doğrulanabilen kapsam

- [Başlangıç rehberi](https://developers.openai.com/siwc/quickstart) ve [OpenAI uygulama örneği](https://developers.openai.com/cookbook/articles/sign-in-with-chatgpt) kimlik girişini, kişisel plan kullanımını ve uygulama türünü ayırıyor. Kişinin kendi yerel projesi ile paylaşılan kurumsal hizmetin erişim koşulları farklı. Deponun herkese açık olması bu ürünün ve seçili hesabın uygunluğunu kanıtlamıyor.
- [Kayıt ve giriş](https://developers.openai.com/siwc/token-sharing-open-source/sign-in) ile [katalog ve model kullanımı](https://developers.openai.com/siwc/token-sharing-open-source/models-and-inference) ayrı sözleşmeler. Plan izni veren kapsamlar, kullanıcıya açık modeller ve tamamlanmış akış doğrulanmalı. [Kullanım koşulları](https://openai.com/policies/sign-in-with-chatgpt-terms/) uyarınca tek kişinin planını ekip adına kullanmayın. Plan dışındaki kredi tüketimini sıfır varsaymayın.

## Uygulamanın mevcut sınırı

- Windows Baslat.cmd çevrimdışı başlatıcıdır. desktop/OpenAI.cmd ayrı, yetkili API oturumu açar. Bu programlar kişisel hesap girişini etkinleştirmez.
- desktop/plan.js yerel kimlik, kapsam ve akış işleme kodunu içeriyor. draft.js içinde ayrı taslak denetimi mevcut. Bu denetim dört panelli uzmanların çalışması anlamına gelmiyor. Kişisel başlatıcıdaki izinli komut listesinde uzman üretim ve fikir istekleri yok. Eski taslak ekranındaki başlatıcı açıklamasına dayanarak plan erişimi varsaymayın.
- Bu sürümde kullanıcı hesabıyla yeni plan kaydı, iptal, katalog, gerçek model çıkarımı ve harcama doğrulanmadı. Paylaşılan hizmete kişisel token gönderilmedi. Kişisel planla uzman akışını etkin saymak için yetkili cihaz oturumuna bağlı görevler, açık model seçimi ve çağrı bütçesi, iptal, yetki ve kimlik değişiminde geçersiz kılma ve gerçek kullanıcı kabulü ayrıca doğrulanmalı.
