# ChemLab Pro v164 · Windows kişisel uzman oturumu

[Kaynak sürümü](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/tree/fa0df62ad1aa45e1b701412546eb4902779e1b29) · [İlk inceleme](v164-baslangic.md) · [Kullanım](studyo-v164.md) · [Kurulum ve kaldırma](windows-v164.md) · [Geri dönüş](release.md)

## Kullanılabilen yollar

- **Baslat.cmd** ile çevrimdışı çalışma, hesaplar ve yerel pilotlar kullanılabilir.
- **desktop/ChatGPT.cmd** kişisel hesaba özel giriş, ayrı kullanım izni ve katalog kontrolü ile dört uzman panelini aynı uygulamada açar. Seçilen modele erişim sorgulanır. Oturuma ait çağrı tavanı her istekte uygulanır. Kişisel izin ve ek kredi kontrolü kullanıcı beyanı gerektirir.
- **desktop/OpenAI.cmd** ayrı API yetkisi ve bütçesi gerektirir. Plan oturumundan otomatik geçiş yapılmaz. Ekip sitesi kişisel oturuma erişemez.
- Kapatmadan önce yedek alın. Normal konsol kapanışı sunucudaki izni iptal etmez. **Plan bağlantısını kes** yerel eşlemeyi kaldırır ve iptal ister. Yeni oturum eski profili otomatik açmayabilir.

## Test kanıtları

- Başlangıçta npm ci --ignore-scripts ardından 764 test geçti. Son npm test sonucu 773 başarılı, sıfır hata, sıfır atlanan test. npm run check:release 51 dosyayı kontrol etti. Bu denetim sağlayıcıya bağlanmadı.
- Edge içinde 16 tarayıcı denetimi tamamlandı. browser-archive-comparison, browser-vault, browser-check, browser-method, browser-sync, browser-acceptance, browser-windows-api, browser-assessment, browser-parallel, browser-recovery, browser-access, browser-infinity, browser-retained, browser-continuity, browser-feasibility, browser-personal. Sonuncusu browser-windows-api.cjs ile CHEMLAB_TEST_PERSONAL=1 ayarında çalıştırıldı.
- 320, 390 ve 1440 pikselde 13 panel kontrol edildi. Bağlantı kesildikten sonra yerel işlemler kullanılabildi. İki profilde eşitleme, çakışma, şifreli geri yükleme ve eski talebin yeniden gönderilmemesi kontrol edildi. 11 ürün senaryosu içinde berrak mor içecek, tiramisu, ketçap ve mayonez de yer aldı.
- Windows denemesinde kişisel plan ve API yolları ayrı ayrı sentetik yanıtlarla çalıştı. 250 kg hedef, fikirden pilota aktarıldı. Fikir incelemesi 5, üretim incelemesi 7 çağrı kullandı. 18 çağrı sınırının kalan 6 çağrısı yeni görev için yetersizdi. Ek istek çıkmadı. İptal ve diğer sekmede oturumun kapanması sınandı.
- Katalogdan kaldırılan model, eksik izin, süre dolması, 401, 429, tutarsız veya yarım yanıt, yinelenen geri dönüş ve geç gelen sonuç sınandı. İzin, kimlik ve yanıt kontrollerinde gerçek hesap kullanılmadı.
- Paket içindeki jose ile ayrıca yerelde üretilmiş imzalı örnek kimlik doğrulandı. Yanlış nonce, kullanıcı, hedef istemci, süre ve sağlayıcı durumlarında kayıt engellendi. Bu altı kontrol npm test sayısından ayrıdır.
- Kaynak arşivinde 365 dosya, Windows paketinde Git kaynaklı 107 dosya eşleşti. Beklenmeyen uygulama dosyası yok. Paket içindeki Node.js v24.22.3 imzası geçerli. Başlatma ve yeniden açma, tek kullanımlık bilet, Host, Origin, korumalı çerez, yerel rota sınırları ve Windows form koşulları sınandı. Kılavuz 34 sayfa ve 31 görsel içeriyor.

## Açık kalan kabul

[OpenAI giriş akışı](https://developers.openai.com/siwc/token-sharing-open-source/sign-in) ile [plan kapsamı ve model erişimi](https://developers.openai.com/siwc/token-sharing-open-source/models-and-inference) ayrı koşullardır. [Kullanım şartları](https://openai.com/policies/sign-in-with-chatgpt-terms/) ve hesapta ek kredi ayarı kullanıcı tarafından doğrulanmalıdır. Bu sürümde gerçek kullanıcı izni, katalog, model yanıtı, token yenileme, uzaktan iptal ve kalan hak doğrulanmadı. Önceki API harcama engelinin kalktığı teyit edilmedi. Gemini devre dışı kaldı. Yeni satın alma 0 TL. Gerçek model çağrısı yapılmadı. Gelecek kullanım maliyeti bilinmiyor.

Kişisel başlatıcı yerel Windows içindir. Bu geliştirmede ana dala, canlı Render hizmetine veya üretim veritabanına yazılmadı. Model görüşü laboratuvar ölçümü, mevzuat veya üretim onayı sağlamaz.

## SHA-256

- ChemLab-Pro-v164-Kaynak.zip ACEE4BB1904A545456E3B0C8A815FAF66F41C3097049D9DE20926B9FAA4964AE
- ChemLab-Pro-v164-Windows.zip C7D1120C9225DA3A494A3A7B290C12EEB9D7A954CB09EE87FE498C3F2BEDC06F
- ChemLab-Pro-v164.pdf A40CBAEB9595A9F3E398D196D7AA8BA93F1738EE8C533033380E6FA46744818A
