# Şifreli proje eşitlemesi

Özellik varsayılan kapalıdır. Hesap tanımlanmadığında sunucu 503 döndürür. Uygulama tarayıcıdaki yerel projeyi ve parola korumalı CLP yedeğini kullanmaya devam eder.

## Kullanıcı akışı

1. İlk cihazda **Projeler ve Numuneler** bölümünde kayıtlı projeyi seçin. Eşitleme alanındaki proje kodunu alın.
2. Kurumun verdiği kişisel eşitleme kodunu ve proje için ayrı, güçlü bir parola girin. Parola en az 12 karakter olmalıdır. Güvenli parola yöneticisinde saklayın. Parola sıfırlama yoktur.
3. **Karşılaştır ve eşitle** ile ilk gönderimi kontrol edin. Diğer cihazda aynı çalışma alanına yetkili kodu ve proje parolasını kullanın. **Yeni proje** konumundayken proje kodunu girin. İndirilecek kayıt sayısını doğrulayın.
4. İsteğe bağlı otomatik eşitleme seçili proje için sekme görünürken dakikada bir, bağlantı geri geldiğinde ve yeni kayıt sonrası çalışır. Açık form düzenlenirken bekler. Durdurma, proje değiştirme, sayfadan ayrılma veya hata durumunda eşitleme oturumu kapanır. Bağlantı kesintisinden sonra durum mesajını inceleyin.
5. Ayrı olaylar geçmişlerin sonuna eklenir. Yerel sıralar farklı olabilir. Kalıcı olay kimliği cihazlar arasında aynıdır. Eşzamanlı iki talep, aynı numune kodu, aynı gün için yinelenen ölçüm veya aynı uygunsuzluk hakkında iki farklı işlem otomatik birleştirilmez. Çakışmada sunucudaki şifreli kopyayı indirin ve yerel parolalı yedeği de saklayın. Ayrı profillerde inceleyin. Daha önceki bir sunucu sürümünü numarasıyla doğrulayıp indirmek mevcut kayıtları değiştirmez.

## Sunucu kurulumu

- HTTPS kullanın. Eşitleme API'si uygulamanın kendi kaynağında çalışır. İstek başlıklarını, gövdeleri ve erişim kodlarını loglamayın. Üretimde TLS sonlandırıcıya doğrudan erişimi kısıtlayın.
- Dosya deposu için yalnız hizmet kullanıcısına açık, kalıcı, sabit bağlantı (hard link) destekleyen boş bir klasör oluşturun. `CHEMLAB_SYNC_DIRECTORY` için depo ve web kökü dışındaki mutlak yolu seçin. Geçici dosya sistemi kullanmayın. Disk doluluğunu ve yedeklerin geri okunabilirliğini izleyin. Kalıcı disk veya ek hizmet satın almadan önce maliyet onayı gerekir.
- `CHEMLAB_SYNC_ACCOUNTS` bir JSON dizisidir. Her hesapta `space` (1–64 küçük ASCII harf, rakam veya tire), `mode` (`read` veya `write`) ve `sha256` (kişisel kodun UTF-8 SHA-256 özeti, 64 küçük hex karakter) bulunur. Her kişiye farklı, güvenli rastgele 32 bayt üretip base64url kodlayın. Yalnız özeti sunucu ayarına koyun. Kodu yetkili kullanıcıya güvenli kanaldan verin. Kod iptalinde ilgili özeti kaldırıp sunucuyu yeniden başlatın. Bu kod AI ve arşiv erişim anahtarlarından ayrıdır.
- Aynı alan içindeki yazıcılar proje kodunu bildikleri bir kayda yeni bir şifreli sürüm ekleyebilir. Her yetki grubu için ayrı alan kullanın. Parola olmadan içeriği açamazlar. Okuma yetkili kullanıcılar yükleme yapamaz. Erişim kodu kullanıcı yönetimi ve SSO yerine geçmez.
- Sunucuya yalnızca seçilen takip projesinin şifreli geçmişi gider. Başlık, not, talep, ölçümler ve numune bağlantıları şifreli içerikte bulunur. Şirket arşivi, yerel reçete satırları, parola ve API anahtarları dahil edilmez. Sunucu çalışma alanını, rastgele proje kimliğini, boyut ve sürüm bilgilerini görür. Tarayıcıda yerel geçmiş şifresizdir.
- 8 MiB açık metin ve 5000 olay sınırı vardır. Her güncelleme ayrı bir tam sürümdür. Önceki sunucu sürümü eşleşmeden yazılmaz. Yarım kalan ağ isteğinden sonra tekrar karşılaştırın. Mevcut sürümün üzerine yazma veya silme uç noktası yoktur. Bu mekanizma bağımsız kurumsal yedek ve erişim denetimi gereksinimini kaldırmaz.

## Doğrulama

`node --test test/project-sync.test.js` ile eşzamanlı yazma, rol ayrımı, geçmiş ve çakışmaları denetleyin. Playwright Core ve Edge bulunan test ortamında `node scripts/browser-sync.cjs` iki yalıtılmış profil ile geçici bir yerel sunucuyu sınar. Sunucu yalnız yerel testte oluşturulan rastgele erişim kodlarını kullanır.
