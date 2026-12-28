# ChemLab Pro v156 · Windows çevrimdışı çalışma

## Başlatma

1. ChemLab-Pro-v156-Windows.zip paketini kişisel bir klasöre tümüyle çıkarın. Sıkıştırılmış klasör içinden çalıştırmayın. Windows x64 için Node.js 24.22.3 ve kilit dosyalarındaki bağımlılıklar pakettedir. Yönetici izni, hesap, npm veya abonelik gerekmez.
2. **Baslat.cmd** dosyasını çift tıklayın. Konsol açık kalır ve Windows varsayılan tarayıcıyı açar. Uygulama yalnızca bu bilgisayardaki 127.0.0.1 adresinde çalışır. İlk giriş adresi tek kullanımlıktır. Paylaşmayın. Port ilk çalıştırmada işletim sisteminden alınır ve yerel verilerin aynı kökende kalması için sonraki açılışlarda korunur.
3. **Fikir geliştir → Yerel fikirleri incele** ile başlayın. Berrak mor içecek, pH 3,4, 85 °C, 30 sn, 250 kg örneğinde ikinci pilotu açın. Reçete kartında Deney sonucu ve performans bölümünü açın. Gerçek ölçüm yoksa sayısal sonuç kaydetmeyin. **Sorun çöz → Yerel nedenleri incele** ile ayrı bir ölçüm serisi girebilirsiniz.
4. Uygulama aynı web arayüzünü kullanır. Baslat.cmd açıkken dış model ve yayın sorguları, kişisel giriş ve uzak eşitleme kapalıdır. Arayüzde ortak sürümün çevrimiçi seçenekleri görünebilir. Açık kaynak bağlantıları ayrı internet sayfalarıdır. Çevrimiçi adres https://chemlab-pro-zhxr.onrender.com/ ayrı bir tarayıcı kökenidir. Yerel veriler kendiliğinden taşınmaz.
5. Durdurmak için kayıtları tamamlayın, sekmeyi kapatın ve başlatıcı penceresinde Ctrl+C kullanın. Tekrar açmak için Baslat.cmd çalıştırın. Aynı anda ikinci kez açmayın. Yenilemede önceki bağlantı reddedilirse çalışan tek başlatıcıyı kapatıp tekrar başlatın.

Uzman görevi devam kartı çevrimiçi sürüme aittir. Yerel başlatıcı OpenAI erişimi sağlamaz ve bu paket kişisel plan kullanımını etkinleştirmez.

## Renk denemesi

**Laboratuvar, teknik hafıza ve diğer araçlar → Renk eşitle** yolunu izleyin. Hesap, kontrol ölçümü ve föyü indirme çevrimdışı çalışır. Kilavuz.pdf sayfa 14 üzerindeki değerler sentetiktir. Açık deneme formu cihaz değişiminde taşınmaz. Sekmeyi kapatmadan önce ihtiyacınız olan ölçümleri kaydedin. Şifresiz föyü yalnız korumalı alanda tutun.

## Çalışma kitaplarını denetleme

Windows üzerinde PowerShell 7 kuruluysa **Arsiv-Denetle.cmd** ile Excel kitaplarının ana klasörünü seçin. Yeni bir JSON dosyasını paket klasörünün dışına kaydedin. Var olan bir dosya değiştirilmez. Baslat.cmd ile stüdyoyu açıp **Laboratuvar, teknik hafıza ve diğer araçlar → Arşivi denetle** yolunu izleyin. Bu rapor sadece yapısal özet içerir. Reçete yükleme ve arşiv kasası başka işlemlerdir. Raporu paylaşmayın.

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

Windows çevrimdışı paketi OpenAI model sunucusu içermez. İki uzman panelini birlikte çalıştırma seçeneği yetkili sunucu sürümünde bulunur. Kişisel ChatGPT hesabı kullanılmaz. Özel arşivi, anahtarı veya tarayıcı oturumunu diğer sürüme kopyalamayın. Ücretli işlem öncesinde kapsam ve çağrı üst sınırını kontrol edin.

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
