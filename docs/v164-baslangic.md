# v164 · Kişisel uzman oturumu başlangıç raporu

PR #176 birleşmiş durumda. Eski revamp dalı dd7fec0. Ana dal 9ea26f9 ve incelenen geliştirme dalı a421637. v163 çalışmaları korundu. Temiz kurulum sonrası 764 test ve 51 dosyalık sürüm kontrolü geçti.

- desktop/plan.js tarayıcı girişi, kapsam, yenileme, model kataloğu ve Responses akışı içeriyor. Kişisel plan yalnız draft.js taslak incelemesine bağlı. Mevcut uzman rotaları Windows API oturumu bekliyor.
- Hedef, tek kullanıcının kontrolündeki yerel çalışma zamanında mevcut dört paneli ve görev önizlemesini kullanmak. Paylaşılan siteye kişisel erişim eklenmeyecek. API anahtarıyla giriş ve çevrimdışı başlatıcı bağımsız kalacak.
- [Başlangıç](https://developers.openai.com/siwc/quickstart), [yerel proje örneği](https://developers.openai.com/cookbook/articles/sign-in-with-chatgpt), [giriş](https://developers.openai.com/siwc/token-sharing-open-source/sign-in), [modeller](https://developers.openai.com/siwc/token-sharing-open-source/models-and-inference) ve [koşullar](https://openai.com/policies/sign-in-with-chatgpt-terms/) incelendi. Hesap, istemci uygunluğu ve harcama ayarları bu belgelerle doğrulanamaz. Uygunluk ve kredi onayı olmadan başlatma yapılmamalı. Oturum açma tek başına plan kullanım izni sağlamaz.
- Sentetik kabul hem fikir hem üretim işlerini, hatalı dönüşü, kataloğu, kesintiyi, kullanım sınırını, aynı işin yinelenmesini ve çıkışı kapsamalı. Gerçek kullanıcı doğrulaması ayrı tutulacak.
