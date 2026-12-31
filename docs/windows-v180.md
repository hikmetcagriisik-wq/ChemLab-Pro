# ChemLab Pro v180 · Windows çalışma seçenekleri

## Danışman

Danışman kartı, sekme doldurma, reçete denetimi ve kolon hesabı bağlantısız çalışır. Windows oturumunda hızlı AI sorusu kapalıdır. **Soruyu kopyala** yolunu veya çevrimiçi uygulamayı kullanın. MCP bağlayıcısı yalnız internetteki adreste çalışır.

## Başlatma

1. ChemLab-Pro-v180-Windows.zip paketini kişisel bir klasöre tümüyle çıkarın. Sıkıştırılmış klasör içinden çalıştırmayın. Windows x64 için Node.js 24.22.3 ve kilit dosyalarındaki bağımlılıklar pakettedir. Yönetici izni, hesap, npm veya abonelik gerekmez.
2. **Baslat.cmd** dosyasını çift tıklayın. Konsol açık kalır ve Windows varsayılan tarayıcıyı açar. Uygulama yalnızca bu bilgisayardaki 127.0.0.1 adresinde çalışır. İlk giriş adresi tek kullanımlıktır. Paylaşmayın. Port ilk çalıştırmada işletim sisteminden alınır ve yerel verilerin aynı kökende kalması için sonraki açılışlarda korunur.
3. **Fikir geliştir → Yerel fikirleri incele** ile başlayın. Berrak mor içecek, pH 3,4, 85 °C, 30 sn, 250 kg örneğinde ikinci pilotu açın. Reçete kartında Deney sonucu ve performans bölümünü açın. Gerçek ölçüm yoksa sayısal sonuç kaydetmeyin. **Sorun çöz → Yerel nedenleri incele** ile ayrı bir ölçüm serisi girebilirsiniz.
4. Uygulama aynı web arayüzünü kullanır. Baslat.cmd açıkken dış model ve yayın sorguları, kişisel giriş ve uzak eşitleme kapalıdır. Arayüzde ortak sürümün çevrimiçi seçenekleri görünebilir. Açık kaynak bağlantıları ayrı internet sayfalarıdır. Çevrimiçi adres https://chemlab-pro-zhxr.onrender.com/ ayrı bir tarayıcı kökenidir. Yerel veriler kendiliğinden taşınmaz.
5. Durdurmak için kayıtları tamamlayın, sekmeyi kapatın ve başlatıcı penceresinde Ctrl+C kullanın. Tekrar açmak için Baslat.cmd çalıştırın. Aynı anda ikinci kez açmayın. Yenilemede önceki bağlantı reddedilirse çalışan tek başlatıcıyı kapatıp tekrar başlatın.

## Windows ile OpenAI kullanımı

**Baslat.cmd** çevrimdışı çalışır. Model gerekirse mevcut konsolu kapatın. Ücretli API yetkiniz varsa **desktop/OpenAI.cmd** dosyasını açın. ChatGPT aboneliği bu oturuma taşınmaz.

Windows penceresinde model kimliğini, izin verdiğiniz çağrı sayısını ve kendi API anahtarınızı girin. Ücretli kullanım kutusunu yalnızca yetkiniz varsa işaretleyin. Anahtarı tarayıcıya, sohbete veya dosyaya yazmayın.

Önizlemeyi kontrol edin. Model isteği onaydan sonra gönderilir. Kalan sayı işin üst sınırından azsa işlem başlamaz. Sayı TL sınırı sağlamaz. Örnekteki model ve çağrı sayıları sentetiktir.

Fikir veya ürün incelemesinden sonra tüketimi kontrol edin. Konsolda **Ctrl+C** ile kapatın. Yeniden açarken anahtar tekrar gerekir. Açılmış istek ücret doğurabilir.

API erişimi ve ücret onayı yoksa OpenAI.cmd kullanmayın. Kişisel plan adımları son bölümdedir. Windows PowerShell ve Windows Forms gerekir. Kimlik girişi veya tarayıcıda ChemLab erişim kodu gerekmez. Hesap oluşturma, bakiye yükleme ve abonelik başlatma işlemleri yapılmaz.

Örnek üst sınır hesabında 18 izinle başlayan oturumda fikir incelemesi 5 çağrı kullanırsa 13 kalır. Üretim için en fazla 13 çağrı öngörülüyorsa önizleme açılabilir. Gerçek kullanım göreve bağlıdır. Hesap ücreti, token kullanımı ve önceki oturumlar bu adetle sınırlı değildir. Tek yanıt kontrolü de sayılır. Bağlantı kesilirse isteği tekrarlamadan durumunu kontrol edin.

Anahtar sadece yerel oturum sırasında kullanılır. Uygulama anahtarı dosyaya kaydetmez. Genel teknik terimlerle araştırma yapılabilir. OpenAI iletisinin kapsamını onay ekranında inceleyin. Özel kayıtları talebe yazmayın. Yerel arşiv ve oturum verileri Render'a eşitlenmez. Çalışmaları kaydedip şifreli yedek alın ve açık işleri bitirin. Sekmeyi kapatmak tek başına sunucuyu durdurmaz. Konsolu kapatın. Gerekiyorsa API erişimini kendi OpenAI proje ayarlarınızdan iptal edin.

Oturum değişince önceki işlerin devam izni geçmez. Yerel operator-jobs dizininde duruş durumu ve geçici şifreli işler tutulabilir. Önceki harcama engelini aşmak için dosyaları silmeyin. Yetkili kişi nedeni giderdikten sonra sınırlı yanıt kontrolünü ayrıca onaylayabilir.

## Renk denemesi

**Laboratuvar, teknik hafıza ve diğer araçlar → Renk eşitle** yolunu izleyin. Hesap, kontrol ölçümü ve föyü indirme çevrimdışı çalışır. Kilavuz.pdf sayfa 14 üzerindeki değerler sentetiktir. Açık deneme formu cihaz değişiminde taşınmaz. Sekmeyi kapatmadan önce ihtiyacınız olan ölçümleri kaydedin. Şifresiz föyü yalnız korumalı alanda tutun.

## Çalışma kitaplarını denetleme

Windows üzerinde PowerShell 7 kuruluysa **Arsiv-Denetle.cmd** ile Hayır seçeneğinden Excel kitaplarının ana klasörünü seçin. Yeni bir JSON dosyasını paket klasörünün dışına kaydedin. Var olan bir dosya değiştirilmez. Baslat.cmd ile stüdyoyu açıp **Laboratuvar, teknik hafıza ve diğer araçlar → Arşivi denetle** yolunu izleyin. Bu rapor sadece yapısal özet içerir. Reçete yükleme ve arşiv kasası başka işlemlerdir. Raporu paylaşmayın.

Alternatif olarak PowerShell 7 içinde Node.js kurulu ortamda şu komutu kullanın. Girdi ve çıktı yollarını kendi cihazınızdaki klasörlere göre güncelleyin.

```powershell
./scripts/archive-review.ps1 -Folders @('D:\Kaynak') -OutputFile 'D:\Inceleme\ozet.json' -Target 413
```

## Excel arşivinden pilota

1. **Laboratuvar, teknik hafıza ve diğer araçlar → Excel arşivi aç** yolunu kullanın. Klasörü veya .xlsx dosyalarını seçin. Kılavuzdaki örnekte üç dosyadan biri tekrar, biri okunamıyor. İki tablo belleğe alınabilir.
2. Önizlemede ayrılan sayfaları inceleyin. Eksik toplamı asıl kitabın bir kopyasında denetleyin. Formül girdilerini doğrulamadan sabit sayıya çevirmeyin. **Vazgeç** açık arşivi korur.
3. **Bellekte aç** ile yalnız adları ve oranları yükleyin. **Arşivle stüdyoya dön** ile pilot oluşturun. **Teknik ayrıntılar → Cihaz arşivi** altında en çok dört benzer tabloyu karşılaştırın. Aynı adlarda pilot eksi arşiv farkı yüzde puandır. Benzer formlarda dozu aktarmayın.
4. **Şifreli cihaz kasası** içinde en az 12 karakterli ayrı bir parola ile kaydedin. Parolayı yeniden girip **Şifreli yedeği indir** ile kayıtlı kasayı alın. Orijinal kitaplar dosyaya dahil edilmez.
5. Başka profilde parolayı girin ve **Yedekten aç** ile .clav dosyasını seçin. Önce bellekte denetleyin. Kalıcı kayıt ayrıca onay ister. Paylaşılan bilgisayarda işiniz bitince arşivi kapatın.

## Sapmadan yeni deneye

1. **Deney hafızası** tüm yerel projelerdeki sapmaları gösterir. Numune veya proje koduyla arayın. İlk ölçüm aralığı tamamen hedef dışında kalmışsa aynı koşullardaki aday bekler. Uygun başka bir aday varsa öncelik ona geçebilir.
2. **Yeni numuneyle tekrar ölç** seçeneğinde kontrol ettiğiniz etkeni ve neyi değiştirdiğinizi belirtin. Ayrı bir numune kodu girin. Reçete, proses, yöntem, sınırlar veya kütle değiştiyse yeni deney serisi gerekir.
3. **Tekrarı karşılaştır → Tekrarı kaydet** ile ilk sonuç korunur. Örnekte pH 3,8 ± 0,05 hedef dışında. Tekrar 3,42 ± 0,05, hedef 3,3–3,5 içinde. Ölçüm belirsizliği eksikse veya aralık sınırı kesiyorsa sapma açık kalır.
4. Sonucu inceleyin. Rumuz ve gerekçeyle **İncelemeyi kaydet** seçeneğini onaylayın. Yalnız ilgili sapma kapanır. **İncelenenler → Sapmayı yeniden aç** yeni ölçüm gerektirir. Bu işlem üretim izni vermez.
5. **İlk ölçümlerde hedefe uyum** kesin sınıflanan ilk ölçümleri sayar. Tekrarlar ayrı görünür. Yöntem ve lot koşullarını doğrulayın. Tüm kayıtları şifreli tesis yedeğiyle koruyun.

## Üretimde kalan süre

Reçete kartında **Proses eğrisini izle** seçin. İşlemi, parti kodunu, başlangıç zamanını, hattı, giriş kütlesini, proses sürümünü, yöntem kodunu, birimi ve hedefi kontrol edin.

- Her numunede **Dakika** ve izlediğiniz özelliği girin. Diğer ölçümler bilinmiyorsa boş bırakın. **Ölçüm ekle** ile grafiği güncelleyin. CSV kullanıyorsanız önizlemeyi kontrol edin.
- **Partiyi sakla** ile ara ölçümleri koruyun. Aynı reçetede **Partiyi aç** ile sürdürün. Kapatılan partiye satır eklenmez. Tesis yedeği alın.
- **Grafikte göster** ile pH, sıcaklık, Brix, renk gücü veya nemi inceleyin. **Partiler ve tahmin hataları** altında geçmiş karşılaştırmasını açın.

Görseldeki sentetik örnekte 0, 5 ve 10. dakikada 10, 12 ve 14 CU ölçüldü. 16 CU için doğrusal tahmin 15. dakika. Önceki parti hedefi 16. dakikada gördü. Tek örnek güvenilir hata payı sağlamaz.

Yalnız kesikli proseslerde kullanın. Tahmin son numune anına aittir. İşlemi durdurma kararı için ölçümü ve tesis prosedürünü doğrulayın.

## Parti düzeltme ve paçal

Reçete kartında **Parti düzeltme** seçin. Kapalı bir renk gücü veya Brix partisini **Düzeltmeye aktar** ile açabilirsiniz. Son ölçüm alınır. Kalan ürünü ayrıca tartın.

- Güvenlik, mevzuat veya bulaşma şüphesinde partiyi ayırın. Yalnız analitik sapma için yazılı kalite değerlendirmesini kontrol edin.
- Yöntemi, net kütleyi, pilot numunesini, ölçüm paylarını ve hedef aralığını girin. Renk gücü için en fazla dört uygun stok ekleyin.
- **Denemeyi hesapla** ile hesap dayanaklarını ve tartımları karşılaştırın. **Deneme taslağını sakla** ile yerel deftere ekleyin.
- **Kayıtlı incelemeler** altında **Yeniden denetle ve ölç** ile bağımsız numune sonucunu kaydedin.

Sentetik örnekte 15 CU gücündeki 100 g numuneye 25 g uygun renksiz baz eklenirse doğrusal varsayımla 12 CU beklenir. Ölçümle doğrulayın. Bu sonuç üretim, stok tüketimi veya kalite onayı vermez.

## Gizlilik ve kaldırma

- Kullanıcılar ayrı Windows hesapları ve ayrı tarayıcı profilleri kullanmalıdır. Cihazdaki tüm çalışma alanları şifreli değildir. Model anahtarlarını projeye, ayarlara veya komut dosyasına yazmayın.
- Tesis defterinde **Sürüm geçmişi ve yedek** bölümünü açın. En az 12 karakterlik parola girin. Projeler ve numunelerden proje yedeğini, varsa özel kasadan şifreli arşiv yedeğini ayrıca alın. Geri yükleme denemesini boş bir profilde yapın. **Şifreli tesis yedeği al** seçeneği cihaz, deney sonucu, proses ölçümleri, parti incelemeleri ve deneme sürümlerini .clpf dosyasına yazar. Parolayı ayrı saklayın. JSON ve CSV dosyaları ile tarayıcıdaki tesis defteri şifresizdir. Paylaşılan bilgisayarda kişisel bir işletim sistemi ve tarayıcı profili kullanın.
- Bu paket kimlik veya plan yetkisi başlatmaz. Önceden kullandığınız bağımsız bağlantılar varsa önce ilgili hesap yönetiminden iptal edin. Bu işlem aboneliği değiştirmez.
- Paket kurulumsuzdur. Kapatıp çıkarılan klasörü silerek kaldırabilirsiniz. Tarayıcıda 127.0.0.1 için yalnız kullanılan bağlantı noktasının site verileri ve %LOCALAPPDATA% altında ChemLabPersonal cihaz kaydı ayrı kalır. Bunları kaldırmak önceki yerel çalışmalara erişimi kaybettirebilir. Yedekleri doğrulamadan silmeyin.
- Kaynak ZIP yalnız kaynak dosyaları içerir. Geliştirici için kökte ve desktop klasöründe ayrı ayrı npm ci --ignore-scripts ardından node desktop/start.js --offline komutunu kullanın. Masaüstü sınamaları node desktop/check-portable.cjs ve node desktop/check-session.cjs ile çalışır.


## Deney serileri

Reçete kartındaki **Deney tasarla** çevrimdışı çalışır. Seri bir tarayıcı profiline, çalışma ve reçete sürümüne bağlıdır. Yerel site verisi şifresizdir. Paylaşılan bilgisayarda ayrı Windows hesabı kullanın. Tarayıcı verilerini temizlemeden önce .clpf tesis yedeğini ve çalışma yedeğini ayrı alın. Yeni cihazda aynı çalışma sürümünü geri yükleyin. Önceki paketlerde yeni serileri açıp yeniden yedeklemeyin.

## Yerel arşiv kararları

Arşivdeki satır işlevlerini yalnız açık kaynak sayfalarında değerlendirin. Kararları şifreli cihaz kasasına kaydedin. Önceden kaydedilmiş kasanın üzerine yazmadan önce eski .clav yedeğini alın. Farklı sekmede değişen kasa reddedilirse güncel kasayı açın. Tarayıcı site verilerini silmeden önce yedekleri ayrı profilde doğrulayın. v152 işlev geçmişini göstermez.

## Bağlı uzman incelemesi

Baslat.cmd dış model bağlantısı kurmaz. Uzman panellerini yetkili sunucuda veya Windows üzerinde izinli OpenAI.cmd ya da ChatGPT.cmd oturumunda kullanın.

## Tahmin ile ölçümü karşılaştırma

**Reçete → Deney sonucu ve performans** altında özelliği, yöntemi, lotu, numuneyi, rumuzunuzu ve hedef aralığını girin. Ölçüm alanlarını boş bırakın.

**Ölçüm öncesi tahmin** içinde beklenen değeri ve aynı birimdeki hata payını girin. **Tahmini sabitle** ile onaylayın. Reçetenin kaynağı OpenAI olsa bile bu tahmin size aittir. Kayıt cihaz saatini kullanır.

**Deney hafızası → Tahmin ve ölçüm** içinde numuneyi arayın. **Bekleyen tahmine ölçüm gir** ile ilk sonucu ve varsa belgeli belirsizliği kaydedin. Sonuç, reçete ve deney sürümüne bağlanır.

Örnekte pH 3,4 beklenirken 3,8 ölçüldü. Fark +0,4. Hem tahmin payı hem hedef aralığı aşıldı. Hedef dışı sonuç için açık sapmayı inceleyin.

Ortalama mutlak hata farkın büyüklüğünü, ortalama fark yönünü gösterir. Önceki ölçümle karşılaştırma yalnız aynı koşulda eşleşen çiftlere dayanır. Tekrarlar ilk sonucu değiştirmez.

Şifreli **.clpf** tesis yedeği alın. Farklı tarayıcı profilleri kendiliğinden birleşmez.

## Yeni lotu eski ölçümlerle karşılaştırma

**Reçete → Deney sonucu ve performans** bölümünde aynı proje, sürüm, reçete, proses, miktar, yöntem, hedef ve lot için en az iki ayrı ilk numune kaydedin. İkisinin de belgeli belirsizlik aralığı hedef içinde olmalı.

**Lot referansları → Seriyi incele** ile kaynak belge ve sürüm rumuzunu, gerekçeyi ve inceleyeni yazın. **Karşılaştırmaya aç** seçimi üretim onayı vermez. Belgenin geçerliliği ve numunelerin bağımsızlığı sizin kontrolünüzdedir.

Aynı teknik koşullarda yeni pilot açın. **Yeni lotu karşılaştır** ile farklı lot ve numuneyi girin. Yöntemi ve cihazı kontrol edin. **Farkı hesapla** ile inceleyin. Ölçüm onayınızla kaydedilir.

Örnekte yeni lot hedef içinde, önceki aralığın üstünde. Aralıkların örtüşmesi iki lotun eşdeğerliğini kanıtlamaz.

**Deney hafızası → Lot referansları** bölümünden kararınızı geri çekebilirsiniz. Yeni kaynak ölçümü veya açık sapma kullanımı durdurur. Geçmişi korumak için şifreli tesis yedeği alın.


## Önerinin kaynağını inceleme

**Fikir geliştir** bölümüne ürünü ve bilinen koşulları girin. Özel reçete, tedarikçi, fiyat ve lot adlarını paylaşmayın. Yetkili OpenAI oturumunda önizlemeyi kontrol edip incelemeyi başlatın.

**Kayıt veya özet · L1:2** satırını açın. L1 bu çalışmanın birinci literatür kaydıdır. İkinci sayı modele sunulan etiketli parçayı gösterir. Metni ve yılını kontrol edin. Bağlantıdan yayına gidin.

**Uzman bulguları** içinde ilk bulguyu, sınırı ve önerilen deneyi karşılaştırın. Sayı, metin seçimi olan uzmanların tamamlanan uzmanlara oranını gösterir. Aynı çağrıda birden çok uzman rolü çalışabilir.

**Fikri yerel pilota aktar** ile gerekçe, deney ve seçilen metin aynı pilotta açılır. Yerel reçetenin gramajları bu yayından alınmış sayılmaz.

**Ürün tasarla** yolunda kaynak notlarını araştırma özetinden açın. Yapay zekâ yorumunu ve alınan metni ayrı okuyun. Eksik veya değişen kaynağı karar dayanağı yapmayın. Yöntem, pH, ısı, matris, doz ve ölçüm belirsizliğini kontrol edin.

Ekrandaki kaynak sentetiktir. Bir metin eşleşmesi teknik iddiayı doğrulamaz.


## Bağlantı kesilince uzman notları

**Bu cihazdaki ara sonuçları aç** ile korunan aşamayı inceleyin. Sağlayıcı anahtarı, harcama sınırı ve iletişim hataları ayrı gösterilir. Notların görünmesi modelin hâlâ çalıştığını göstermez.

**Korunan uzman notları** içinde “bilimsel kanıt” arayın. Arama bu cihazda yapılır. Bir teknik duruş varsa arama dışına düşse bile görünür ve ara notlardan pilot açılmaz.

Metin bağlantısı varsa açın. İlk bulgu, deney ve sınırlamayı karşılaştırın. Notlar kısaltılmış olabilir. İlk yirmi uygun kaynak arasında bağlantılı kayıtlara öncelik verilir.

**Windows API** oturumunda devam için gereken üst sınır kalan haktan büyükse düğme kapalıdır. Sunucu da isteği reddeder. Yetki veya kota engelinde otomatik tekrar yapılmaz.

**Ara notlarla yerel pilota geç** aynı hedefleri yeni taslağa taşır. Onay verdiğinizde notlar tarayıcıda şifresiz saklanabilir. **Takibi bırak** yalnızca cihazdaki takip kaydını kaldırır.

Aynı Windows oturumunda sekmeyi yenileyin. Yeni sekmede, yeni konsol oturumunda veya başka cihazda bu kaydı açabileceğinizi varsaymayın. Takip süresi sınırlıdır. Örnekte gerçek model kullanılmadı.

## Proses hedeflerini kontrol edin

**Ürün tasarla** veya **Fikir geliştir** içinde talebinizi yazın. Alanın altındaki sayılar talebinizden okunur. Henüz ölçüm yapılmadı. Bu aşama model çağırmaz.

Örnekte pH 3,4 ve 85 °C korunur. 2 dk 30 sn toplam 150 sn, parti 0,25 ton ise 250 kg olur. Reçetenin 100 kg referansını ve üretim miktarını ayrı kontrol edin. Ticari form yoksa kesin doz kullanmayın.

**Dondurma −18 °C** örneğinde eksi işaretini kontrol edin. Soğuk işlem hedefi ısıl güvenlik doğrulaması sağlamaz.

**80–85 °C** veya iki farklı pH görürseniz yazılım tek değer seçmez. Her proses aşamasını kendi hedefiyle ayrı inceleyin. Hedefi bilmiyorsanız kesin değer yazmayın. Tartım için “parti 250 kg” biçimini tercih edin.

**OpenAI ile fikir geliştir** seçeneğinde önizlemedeki birimleri ve çağrı sayısını denetleyin. Yeni bir süre belirtilirse eski süre taslakta değiştirilir. Kaydedilmiş ölçümler korunur. Görseldeki API oturumu sentetiktir.

## Uzmanların inceleme durumunu okuyun

**Rol yanıtı** seçilen rollerden kaçının bulgu, sınır ve deney sunduğunu gösterir. Bir panelde birden fazla rol çalışır. Aynı sağlayıcıdan ayrı yanıtlar alınması bağımsız laboratuvar doğrulaması sağlamaz.

**Panel ve rol dökümü** ile tasarım, proses, bağımsız denetim ve koordinasyonu açın. Yanıtı eksik veya ek inceleme isteyen roller açık kontrolde görünür. Bekleyen rolün kayıtlı yanıtı henüz yoktur.

**Teknik duruş** varsa pilot aktarılmaz. Örnekte iki önerinin pH sınırları kesişmiyor. Matris, ölçüm yöntemi ve ilgili uzmanların doğrulama deneyini inceleyin. Çelişen sınırları ortalamayın.

**Kesinti sonrası** aynı oturumda korunan durumu açın. Bir rolün bulgusu kaydedilememiş olsa bile duruş geçerlidir. İzinli devam yeni API tüketimine yol açabilir. Notları incelemek ek çağrı başlatmaz.

**Önceki çalışmaya dön** açık incelemeden son kayıtlı pilota döner. Bu seçenek tamamlanmamış tasarımı onaylamaz. Görselde sentetik yanıtlar kullanıldı.

## İçe aktarılan sürümü karşılaştırma

- **Arsiv-Denetle.cmd** PowerShell 7 gerektirir. Yalnızca yerel yapı taraması için **Hayır** seçin. Kaynak kitaplar salt okunur. İptal ile işlemden çıkabilirsiniz.
- **Evet** için yetkili arşiv sorumlusu scripts/archive-inventory.sql sorgusunu salt okunur ortamda çalıştırıp tüm sonuç satırlarını tek JSON dizisi olarak özel bir klasöre kaydetmelidir. Aynı çalıştırmanın tüm satırları gerekir. Bu dosyayı paylaşmayın, tarayıcıya veya modele vermeyin.
- Envanteri, kaynak klasörü ve ardından paket dışında yeni bir JSON çıktı yolu seçin. Araç özel envanteri yerelde okur ve chemlab.archive-comparison.1 biçiminde sayım özeti oluşturur. Görünür değerler karşılaştırılır. Formülün güncelliği, dosya biçimi ve özgün reçete kimlikleri için yetkili doğrulama gerekir. Doğrulama filtresi oluşturulmaz.
- **Arşivi denetle** ekranında yalnızca sayım özetini seçin. Yerel tarama sonucu da varsa iki özeti birlikte açabilirsiniz. Kayıt sayıları ticari bilgi içerebilir. Raporları özel tutun. Özetin kapanması dosyaları diskten silmez.
- Daha önceki sürüme dönüşte ayrı klasörde v162 paketini açın. Açık taslağın ve özel kayıtların yedeğini alın. Karşılaştırma özetini v179 ile okuyun.

## Fikirden üretime fizibilite

Baslat.cmd ile **Fikir geliştir → Yerel fikirleri incele** yolunu açın. Uygun aday varsa **Stok, cihaz ve maliyeti karşılaştır** bölümünü açın. Aynı araç uygun OpenAI önerileri ve reçete kartlarında bulunur.

- Giriş kütlesini, pazar ve gıda kategorisini kontrol edin. İsterseniz tesis defterinden giriş ekipmanı grubunu seçin. Sistem yalnız bu aşamanın kapasitesini, minimum yükü ve tartım bölüntüsünü inceler. Hacim sınırı için yoğunluk gerekiyorsa sonuç eksik kalır.
- Hammadde ve form için ilgili kullanılabilir stok ve fiyatı girin. Farklı özellikteki lotları birlikte değerlendirmeyin. Belirsiz değerleri boş bırakın. Stok ve maliyet dış sistemden çekilmez. Her pilot için yalnız bir alternatifin deneneceği varsayılır.
- Ticari senaryoları açın. Ayrı çıkış kütlesi, gider, fiyat, talep ve yatırım girin. Sonuç, varsayımları sınamak içindir. Otomatik stok düşümü, satın alma, satış veya üretim onayı yapılmaz.
- Kapanış, yeni talep ya da başka sekmede tesis kaydı değişimi senaryoyu temizler. Özel fiyatlar model isteğine, proje kaydına veya yedeğe eklenmez. Cihaz ve lot kontrolü ayrı bir teknik doğrulamadır.

## Kişisel ChatGPT planıyla uzmanları kullanma

1. Yalnız kendi yönettiğiniz Windows bilgisayarında ve kendi hesabınızda kullanın. [Resmî koşulları](https://openai.com/policies/sign-in-with-chatgpt-terms/) inceleyin. Bu uygulama ve hesap için kullanım iznini ve ek kredi tüketiminin kapalı olduğunu doğrulayamıyorsanız **Baslat.cmd** ile devam edin. ChemLab hesabın harcama ayarını okuyamaz.
2. **desktop/ChatGPT.cmd** dosyasını açın. İnternet, Windows PowerShell, Windows Forms ve varsayılan tarayıcı gerekir. Onay kutularını yalnız doğruladıysanız işaretleyin. Oturum açma işlemini yalnız resmî OpenAI sayfasında yapın. Parola veya anahtarı ChemLab'a yazmayın. Girişten ayrı olarak plan kullanım izni gerekir. Beş dakika içinde yerel geri dönüş tamamlanmazsa baştan başlayın.
3. Windows'a dönün. Katalogdaki bir modeli seçip bu oturum için 1 ile 10000 arasında bir çağrı üst sınırı yazın. Bu sayaç sağlayıcının kalan hakkını veya ücretini göstermez. Kayıtlı hesaba erişim, model veya izin yoksa oturum başlamaz. Planın yerine otomatik olarak API açılmaz.
4. Çalışmanın anonim teknik özetini ve öngörülen çağrı sayısını kontrol edin. Özel reçete, müşteri veya fiyat eklemeyin. İstediğiniz uzman incelemesini onaylayın. Görevler aynı modelin ayrı değerlendirmeleridir. Kişisel çalışma zamanında genel sohbet, uzak arama, serbest komut veya ekip paylaşımı açılmaz.
5. Çıkmadan önce proje, tesis ve varsa şifreli arşiv yedeğinizi alın. **Plan bağlantısını kes** diğer açık stüdyo sekmelerini de etkiler. Sunucudaki iptal doğrulanamazsa OpenAI hesap izinlerini ayrıca kontrol edin. Konsolu kapatmak yerel oturumu bitirir ve kalıcı cihaz kaydını korur.
6. Kurulum kimliği ve hesap eşlemesi %LOCALAPPDATA%\ChemLabPersonal\plan-installation.json dosyasındadır. Erişim ve yenileme belirteçleri ana süreç belleğinde tutulur. Plan çalışma alanı aynı klasörün plan-studio altındadır. Bağlantıyı kesince eşleme kalkar. Eski profil otomatik açılmayabilir. Yedeklerinizi koruyun.
7. Kaldırmak için bağlantıyı kesin, konsolu kapatın ve çıkardığınız paket klasörünü kaldırın. Şifreli yedekleri bağımsız doğrulamadan kullanıcı dizinini veya tarayıcı verilerini silmeyin. Paylaşılan Render sitesinden bu bilgisayara bağlantı kurulmaz. Başka cihazda kayıtlar için ayrıca güvenli aktarım gerekir.

## Uzman önerisini ölçüme bağlayın

**Deney sonucu ve performans → Uzmanların deney önerileri** bölümünde bir rol seçin. İlk bulguyu ve ölçüm gerekçesini okuyun. **Deney planına aktar** ile seçimi forma taşıyın. Yöntemi, numuneyi, sınırları ve ölçümü girin. **Aralıkları karşılaştır** ile sonucu inceleyip kaydedin.

Örnekte 22 teknik rol için 44 ayrı öneri var. Sayaç aynı pilot ve sürümde ölçümle eşleşen önerileri gösterir. Bir kaydın bulunması uygunluk kararı vermez. Ekran sentetiktir.

## Kurutma dengesi ve ölçüm

**Spirulina sprey kurutma 250 kg** yazın. **Çevrimdışı pilot oluştur** ile ilk reçetenin **Kurutma dengesi** bölümünü açın. Yaş besleme 250 kg ve hedef nem %4 iken bu örnekte teorik toz yaklaşık 39,06 kg.

Deneme için sırayla 250, 15, 30, 5, 10 ve 60 girin. Son iki değer aynı yöntemle ölçülen E1% çiftidir. Sentetik örnekte kuru madde geri kazanımı %76, kuru bazda renk retansiyonu %94,74 ve toplam renk geri kazanımı %72. Ölçülen nem hedefi aşıyor.

**Plan ve ölçümleri indir** ile karşılaştırmayı saklayın. Kaydedilmeyen değerler yenileme ve ölçek değişikliğinde kaybolabilir. Bu kayıt üretim izni vermez.

## Numuneye kayıt ve tekrar denemesi

**Kurutma dengesi → Numuneye kaydet ve geçmişi aç** yolunu izleyin. İlk denemede numune kodu, parti, kabul ölçütü ve izlenebilirlik alanlarını doldurun. İsterseniz hava sıcaklıklarını, besleme hızı ile süreyi veya su aktivitesi ile ölçüm sıcaklığını çiftler halinde girin.

Bilgileri doğrulayıp **Ölçümü numuneye kaydet** seçin. İlk kayıtta takip projesi de oluşturulur. Tekrar için aynı numuneyi seçin ve yeni deneme kodu kullanın. Farklı lot için yeni numune açın. Geçmiş ölçümler yeni forma kopyalanmaz.

**Projede aç ve yedekle** ile en az 12 karakterlik bir parola girin ve **Şifreli geçmişi indir** seçin. Geri yüklemek için **Projeler → Parolalı yedek ve geri yükleme → Yedekten aç** yolunu kullanın. CLP dosyası tartım satırlarını içerir. Tarayıcı profilini başkalarıyla paylaşmayın.

## Ölçümden karşı deneye

**Deney sonucu ve performans** bölümünde hedef dışındaki veya henüz karar verilemeyen ölçümü seçin. Kurutma için kaydettiğiniz denemeyi açın. Önce yerel kontrol önerisini okuyun.

**OpenAI incelemesini önizle** ile paylaşılacak genel başlıkları ve azami çağrı sayısını kontrol edin. Yalnız yetkili oturumda, kota ve maliyet koşulları uygunsa onaylayın. Ölçüm değerleri, müşteri bilgileri, lot, reçete ve işlem notları bu incelemeye eklenmez.

Olası neden ile karşı hipotezi kıyaslayın. Varsa kaynak metnini inceleyin. **Deneyi pilot planına aktar** ile deneyi ilgili reçetenin formuna taşıyın. Yeni numuneyi, ölçüm yöntemini, sınırları ve sonucu kendiniz girin. Önceki açık sapma otomatik kapanmaz.

Görsel sentetik bir testtir. Gerçek hesap bağlantısı veya ürün kabulü göstermez.

## Karşı deney sonuçlarını izleme

**Deneyi pilot planına aktar** seçeneği iki hipotezi ve durdurma koşulunu aynı pilota getirir. Yeni bir numune kullanın. Kendi ölçümünüzü, lotu, yöntemi ve sınırları girin. **Deneyin yorumu** alanında bulgunun hangi açıklamayı desteklediğini belirtin. Kanıt yetersizse **Ayırt edilemedi** seçeneğini kullanın. Gözleminizi yazın.

**Aralıkları karşılaştır** ile farkı kontrol edin. **Deney sonucunu kaydet** ile bu cihazda saklayın. Koşullar farklıysa veya belirsizlik eksikse sayısal fark gösterilmez. Kurutma kaydı ayrı proje geçmişindedir.

**Deney hafızası → Karşı deney sonuçları** bölümünde operatörün yorumunu inceleyin. İlk sapma kendiliğinden kapanmaz. Görsel ve veriler sentetiktir.

**Görünüm, kılavuz ve tüm laboratuvar araçları → Yerel kılavuz** paketteki PDF dosyasını internet bağlantısı olmadan açar. Yeni sürüme geçmeden önce şifreli tesis yedeğini ve proje yedeğini ayrı ayrı alın.

## Deneyleri projeleriyle yedekleme

**Deney hafızası → Deneyleri projeleriyle yedekle** bölümüne girin. En az 12 karakterlik bir parola belirleyin. **Bağlı yedeği indir** ile tesis defterinin tamamını ve karşı deneylere dayanak olan kurutma projelerini tek dosyada saklayın. Dosya fiyat ve lot kayıtları içerebilir. Parolanızı ayrı tutun.

Diğer cihazda parolayı girip **Yedeği incele** ile .clpb dosyasını seçin. Proje listesini ve kayıt sayılarını kontrol edin. **Vazgeç** hiçbir kayıt eklemez. **Onayla ve birleştir** uyumlu geçmişleri birleştirir. Önceden eklenen kayıtlar tekrarlanmaz.

**Karşı deney sonuçları → Kurutma kaydını aç** ile kaynağı inceleyin. Eski bağlantılarda ilk kayıt içeriği doğrulanamaz. Eşleşme bir kalite onayı sağlamaz.

Bu paket yalnız kurutmaya bağlı deneyler bulunduğunda oluşturulur. İlgisiz projeleri ayrı CLP dosyalarına alın. Dosya boyut sınırı 8 MiB. İki farklı depoya yazılır. Projeler kaydedilip tesis defteri kaydedilemezse uygulama durumu bildirir. Depolama sorununu giderip aynı dosyayı tekrar seçin. Mevcut kayıtlar korunur.

## Aşama danışmanı

Yerel pilotu açın. Teknik ayrıntılar içinden Öneri, Reçete, Proses, Kontrol veya Sonuç seçin. Kontrol altında mevzuata, Sonuç altında araştırmaya geçebilirsiniz. Yerel kontrol, örneğin eksik ısıl profili gösterir. Bunun için model çağrısı yapılmaz.

Sonraki adım ve OpenAI incelemesi bölümünü açın. Uzman kapsamını önizle ile hedefleri, teknik rolleri ve çağrı tavanını gözden geçirin. Onay verirseniz panel incelemesi başlar. Kişisel plan veya API kotası kullanılabilir. Bu akışta adayın özel bileşimi ve ölçümler paylaşılmaz.

Kaynak bölümünü açıp yöntemi kontrol edin. Deney planına al ile öneriyi aynı adayın denemesine taşıyın. Ölçülen sonuç ve kabul sınırını kendiniz girin. Kaynak yoksa, mevzuat ekranındaysanız veya uzmanlar ilerlemeyi durdurduysa aktarım kapalıdır. Proje değişirse yeniden inceleyin. Açık alanları önce kaydedin. Deney planı üretim izni vermez.

## Uzman önerilerinin sonuçları

Deney hafızası içinde aşama seçin veya numuneyi arayın. Kaydı açtığınızda AI önerisi, gerekçesi, kaynak bölümü, gerçek ölçüm ve belirsizlik birlikte görünür. İlk sonuçlar ayrı sayılır. Tekrarlar ilgili sapmanın altındadır.

Pilot kartında aynı hedef ve ölçekteki uygun kaydı açın. Aynı planla yeni numune seçeneği ölçüm özelliğini ve öneriyi getirir. Numuneyi, sınırları, yöntemi ve ölçümü yeniden girin. Model çağrısı yapılmaz.

Parti miktarı belirsizse talepte “parti 250 kg” gibi açık bir hedef yazın. Örnekteki pH aralığı sentetiktir. Kendi spesifikasyonunuzu kullanın.

## OpenAI görev ve kullanım ekranı

Stüdyoda **OpenAI · Görev ve kullanım** satırını açın. İstek sayısı ve bildirilen token toplamı seçilen çalışma ortamına aittir. Sunucudaki sayılar ekibin ortak toplamıdır. Kısmi veri işaretlenir. Paneli açmak model çağırmaz.

Bu örnekte oturumda 12 çağrı kalmış. Yeni ürün 13 çağrı isteyebilir. Revizyonun üst sınırı 12. İşlemden önce güncel görev önizlemesini kontrol edin. Bu hesap sağlayıcı kotasını veya ücreti doğrulamaz.

**Plan modelini doğrula** yalnız kişisel Windows oturumunda seçili modeli katalogda arar. Model kaldırılırsa veya erişim durursa kayıtlarınızı yerel araçlarla inceleyin. Hesap izni ve ek kredi ayarlarını doğruladıktan sonra oturumu yeniden açın. Görseldeki veriler sentetiktir.

## Reçete sayımı ve oran karşılaştırması

Stüdyoda **Laboratuvar, teknik hafıza ve diğer araçlar → Reçete sayımı** yolunu açın. Excel dosyalarını seçip dengeli tabloları belleğe alın veya şifreli kasanızı açın.

**Aynı bileşim** görünümünde satır sıralarını, **Aynı adlar, farklı oranlar** görünümünde yüzde puan farklarını kontrol edin. Seçili kayıtlar birleştirilmez. Aşamalı eklenen malzemeler için tekrarlı satırları inceleyin.

**İşlev profili eksik** bölümünde maddeyi seçin. Vurgulanan kaynağı, görevini ve belge sürümünü doğrulayın. İşlev kararı yalnız bu cihazda kalır. Kalıcı kayıt için kasaya kaydedin.

Aynı bileşim farklı ürün veya proseslere ait olabilir. Hedef sayı tek başına kayıt bütünlüğünü doğrulamaz. Görseldeki örnek sentetiktir.

PowerShell taramasının oluşturduğu özet dosyasını **Arşivi denetle** ekranında açın. Özet ad, oran veya sayfa listesi içermez. Teknik ön eleme ile yerel profil arasında fark varsa ilgili ayırma nedenlerini kontrol edin. Gizli satır veya sütun içeren sayfalar sayım dışıdır. Excel kaynakları ile doğrulanmış kayıt kimliklerini ayrı koruyun.

## Uzman kapsamını doğrulayın

Bir pilot açın. Teknik ayrıntılarda Öneri veya Proses sekmesine geçin. **Sonraki adım ve OpenAI incelemesi** altında paylaşılacak proje bilgilerini okuyun. Örnekte Spirulina ve sprey kurutma var. Parti miktarı, reçete satırları ve ölçümler bu incelemeye gitmez.

Yanlış eşleşmede talebi düzeltip yeni pilot oluşturun. **Uzman kapsamını önizle** ile panel görevlerini, teknik terimleri ve çağrı sınırını görün. İptal ederseniz model çalışmaz. Bağlantı olmadan yerel kontrolü kullanabilirsiniz.

Bir renk hedefi, pigmentin ticari formunu belirlemez. Onaylanan inceleme bir deney önerisi üretir. Gerçek ölçümü ayrı kaydedin.

## Hariç tutulan bileşen ve işlemler

Talebi “Siyah havuç olmasın, Spirulina sprey kurutma” şeklinde yazın. **Hariç tutulanlar** satırını kontrol edin. Pilotun **Proses** bölümünde de aynı kısıt görünür. Yanlışsa talebi düzenleyin. Kısıtı kaldırmak için yeni çalışma açın.

“W/O değil O/W” ifadesinde yağ su içinde dağılır. “Maltodekstrin istemiyorum” ifadesinde bu taşıyıcıyı içeren besleme elenir. Uygun taslak bulunamazsa yeni bileşenin işlevini ve formunu belirtin.

Denetim belirli teknik adlar ve kalıplarla sınırlıdır. Ticari karışımın içeriğini, bulaşma riskini veya “şekersiz” beyanının uygunluğunu kanıtlamaz. Modelin açıklamasını ve ürün belgelerini ayrıca inceleyin.

## Kişisel plan hataları

Windows’ta yanıt yarım kalırsa **Görev ve kullanımı incele** seçeneğini açın. Oturumdaki istek sayısı, plan kotasını veya ücreti göstermez. Sınıra ulaştıysanız **ChatGPT kullanım ayarları** üzerinden hesabınızı kontrol edin. Ek kredilerin kapalı olduğunu doğrulamadan yeni oturum açmayın.

Geçici kesintiden sonra **Plan modelini doğrula** yalnız kataloğu sorgular. Önceki görevi tekrarlamaz. İzin geçersizse Windows başlatıcısına dönün. Kısmi metin taslağa geçmez. **Yerel çalış** ile aynı talepten bağlantısız incelemeye geçebilirsiniz. Ekran görüntüsü sentetik bir sınır örneğidir.

## Uygulama dozu ve uzman aralığı

**Fikir geliştir** bölümüne “Berrak mor içecek, pH 3,4, parti 250 kg, uygulama dozu 800 mg/kg” yazın. Hedefte %0,08 k/k görürsünüz. Aynı oranı 0,8 g/kg veya %0,08 k/k biçiminde girebilirsiniz. Ürüne eklenen preparatın oranını, preparatın kendi reçetesindeki bileşen yüzdelerinden ayrı tutun.

**Doz denetiminde elenen pilotlar** bölümünde aralık dışındaki düşük, başlangıç ve yüksek deney noktalarını inceleyin. Bir nokta bile ortak sınırı aşarsa seri değiştirilmeden elenir. Örnekteki sınırlar sentetiktir. Öneriler ölçüm veya yasal sınır sayılmaz. Ticari formu, gerçek uygulama matrisini, analiz yöntemini ve mevzuatı doğrulayın.

Uygun pilot varsa seçip yerel çalışmaya aktarın. Deney aralığının hedefi kapsaması, o değerde ölçüm yapıldığı anlamına gelmez. Hacimden kütleye tahmin yapılmaz. Farklı doz hedefleri için ayrı çalışmalar açın.
