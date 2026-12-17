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

## İsteğe bağlı Supabase PostgreSQL deposu

Bu seçenek, dosya deposunun yerine kullanılabilir. Varsayılan olarak kurulmaz. Mevcut arşiv bağlantısını ve ortam anahtarlarını kullanmaz. Uygulamanın bağlı bulunduğu bir veritabanına otomatik şema değişikliği yapmaz.

1. Yetkili, yedeği alınmış ve tercihen ayrı bir deneme projesi seçin. Depolama, trafik, kesinti ve maliyet koşullarını teyit edin. Üretimde uygulama için ayrıca onay gerekir.
2. `supabase/migrations/20261210105300_encrypted_project_snapshots.sql` şemasını inceleyin. Yeni bir özel şema ve şifreli sürüm tablosu, herkese açık şemada yalnız hizmet rolünün çalıştırabildiği iki SECURITY INVOKER işlevi ekler. Aynı adlı nesne varsa işlem geri alınmalıdır. Yetki kontrolleri tamamlanmadan dağıtmayın.
3. Sunucuda `CHEMLAB_SYNC_DIRECTORY` değerini tanımlamayın. `CHEMLAB_SYNC_SUPABASE_URL` yalnız standart HTTPS proje adresidir. `CHEMLAB_SYNC_SUPABASE_SECRET` yalnız sunucuda tutulan ayrı bir Supabase gizli anahtarıdır. `CHEMLAB_SYNC_ACCOUNTS` aynı biçimde gerekir. İki depoyu birlikte tanımlamak eşitlemeyi kapatır. Anahtar veya çalışma alanı bilgilerini tarayıcıya eklemeyin.
4. Ayrı test hesaplarıyla yetki, RLS, sayısal sürüm, eşzamanlı yazma ve yedek geri alma kontrollerini yeniden çalıştırın. Hizmet rolü RLS'yi aşabildiğinden çalışma alanı ve kullanıcı yetkisini sunucu uygular. Sadece şifreli içeriğe ayrılmış bir proje kullanmak olası anahtar sızıntısının etkisini sınırlar.
5. Eşitlemeyi durdurmak için yapılandırmayı kaldırın. Şemayı veya eski sürümleri silmeyin. Depo değişimi eski sürümleri kendiliğinden taşımaz.

Yerel doğrulama için `@electric-sql/pglite@0.6.3` içeren ayrı test ortamında `node scripts/check-project-db.cjs` çalıştırılabilir. Şema bellek içi PostgreSQL üzerinde sınanır. PostgREST istekleri yerel test aracılığıyla SQL işlevlerine bağlanır. Gerçek Supabase bağlantısı ve Supabase danışman kontrolleri ayrı kabul adımlarıdır.
