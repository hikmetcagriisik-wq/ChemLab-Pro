[İlk vardiya eğitimi ve AI revizyon örnekleri](oryantasyon.md)

# ChemLab Pro — Uygulamalı Ar-Ge kılavuzu

## 1. Tek çalışma, altı adım

Stüdyoda üretmek istediğiniz **preparatı** veya müşterinin aplikasyonunu yazın. Hammadde kataloğundan da seçim yapabilirsiniz. Sistem kimliği, hedef pigmenti, ürün tipini, fazı ve uygun olduğunda pilot pH, sıcaklık, süre, konsantre ve kurutma koşullarını türetir. Başlangıçta 100 kg toplam giriş reçetesi kullanılır. Etkinliği, güvenliği veya mevzuat iznini garantilemez.

- **Çevrimdışı pilot oluştur**: Yerel kurallar ve katalog, daha önce uygulama yüklenmişse internet/AI kotası olmadan çalışır. Yeni literatür araştırmaz.
- **AI ile reçete ve proses oluştur**: Yapılandırılmış sağlayıcılar, erişim anahtarı ve mevcut kota ile rapor üretir; araştırma erişilemezse kaynak durumunu gösterir. Ortak AI, OpenAI taslağı ve Gemini denetimini kullanır. Bu iki modelin kararı deney veya üretim onayı değildir.
- **Ürün önerisi → Formülasyon → Üretim prosesi → Kalite kontrol → Uygulama → Araştırma**: Reçeteyi seçince sonraki aşamalar aynı reçete ve parti üzerinden açılır. Eski laboratuvar hesap araçları ayrı menüde korunur.
- Formülasyonda her girdi için kg, %, E kodu adayı, işlev, neden, ikame ve ikamenin koşulu görünür. Üç uygun aday hedeflenir; fiziksel olarak imkânsız kombinasyonlarda sistem uydurmaz.
- Araştırma ekranından seçili reçeteyi kaydedin veya .txt olarak indirin. Kaydedilen çalışmalar bu cihazdadır; yedekleme ve şirket arşivi ayrı işlemlerdir.

## 2. Senaryo: Siyah havuçtan antosiyanin (sıvı ve toz)

1. Katalogdan **Siyah havuç · Antosiyanin**, işlemden **Ekstraksiyon + ekstrakt tozu** seçin. Talep ve pigment kendiliğinden dolar. Çevrimdışı pilot oluşturun.
2. Üç yöntem: karıştırmalı sulu ekstraksiyon, yüksek şarj + enzim adaylı pres, düşük sıcaklık/uzun temas. Her seçenek ayrı 100 kg giriş. Birinci örnekte 20 kg yaş havuç, 79 kg RO su, 1 kg %10 sitrik stok. Bu tartım ilk pilot senaryosudur, kesin asit dozu değildir. Yaş hammadde, gerçek pH ve KM ölçülür.
3. Formülasyonu seçin; proses ekranı hammadde kabul, parçalama, çözücü hazırlığı, ekstraksiyon, ayırma, konsantrasyon, standardizasyon ve ambalajı sıralar. Pilot 40 °C / 50 dk ve yaklaşık pH 3,2 seçilir; gerçek pH titrasyon ve stabilite ile kontrol edilir.
4. Evaporasyon için görünür 40–45 °Bx ve ayrı %40 KM taraması önerilir. Bunlar doğrulanmış optimum değildir. Örnek: 60 kg filtrat gerçekten %8 KM içeriyorsa yalnız su kaybı varsayımıyla %40 KM'de 12 kg konsantre ve 48 kg su uzaklaştırma hesabı çıkar. Bu **pigment verimi değildir**. Brix hesabı ayrı ölçümle çalışır.
5. Konsantreyi besleme hesabına uygula. 100 kg bağımsız besleme örneğinde konsantre/taşıyıcı/su toplamı, besleme KM, teorik toz, örnek toplama ve uzaklaşan su otomatik hesaplanır. Sıvı konsantreye maltodekstrin zorunlu eklenmez; toz üretiminde taşıyıcı gereği ayrı değerlendirilir.
6. Toz operasyonu: taşıyıcı hidrasyon, konsantre ekleme, filtrasyon, kurutma, siklon, soğutma, ambalaj. Hava giriş/çıkış sıcaklığı ürün sıcaklığı değildir. Kendi ekipmanında debi/atomizasyon ve ürün nemi, aw, renk gücü ile doğrula.

## 3. Senaryo: Spirulina fikosiyanin

Katalogdan Spirulina'yı ve sıvı/toz işlemini seçin. Soğuk dondur-çöz, soğutmalı mekanik hücre açma ve seyreltik soğuk yöntem gösterilir. Konsantrasyon için soğuk membran ve gravimetrik KM pilotu verilir; protein ekstraktında Brix uç noktası kullanılmaz. A620 ve saflık, pH, ısı kaybı, mikrobiyoloji ve gerçek verim ölçülür. Asidik/sıcak içeceklerde mavi garanti değildir. Toz beslemesi ısı hassasiyeti nedeniyle ayrı hava sıcaklığı taraması kullanır.

## 4. Senaryo: Zerdeçal, paprika, lutein, annatto, likopen

Katalogdan uygun kaynak seçin. Yerel yağ maserasyonu reçeteleri saf kurkumin/oleoresin izolasyonu değildir; susuz yağda pH ve Brix uygulanmaz. Ticari izole pigment için yetkili tesisin valide solvent/CO₂ prosesi gerekir. Hazır belgeli yağ uyumlu pigmenti toza dönüştürmek için **Hazır ekstrakttan sprey kurutma** seçin. OSA veya gam arabikli O/W beslemeler, yağ fazı, sulu faz, homojenizasyon, nozul, damlacık ve yüzey yağı kontrolü ile gösterilir. Berrak gerçek sulu çözünürlük iddia edilmez.

## 5. Senaryo: Waffle kreması, yağda çözünür fıstık yeşili

Talep: “Waffle kreması için Antep fıstığı yeşili, gerçek yağda çözünür renklendirici.”
Sistem yağ sürekli matrisi tanır. Üç yağ çözünür pilot (klorofil + beta karoten, klorofil + lutein, tek klorofil kontrolü), 100 kg preparat, kendi prosesleri; su bazlı spirulina gerçek yağ çözeltisi diye önerilmez. Yağ bazlı **dispersiyon** talebinde su toleransı varsa koşullu W/O, PGPR, iç su fazı ve ayrı QC seçenek olabilir. Müşterinin kreması bizim üretim reçetemiz değildir. Uygulama ekranında ticari preparat bazındaki başlangıç dozunun g karşılığı ve üç doz deneyi gösterilir.

## 6. Senaryo: Çeşni / sos / parlatıcı

“Tavuk çeşnisi”, “barbekü çeşnisi”, “acı sos üret”, “yağ bazlı parlatıcı” yazın. Hedefi gerekirse listeden açık seçin. Kuru karışımda mikro ön karışım, tane boyu, segregasyon ve alerjen; sosta faz/karıştırma, pH, viskozite ve güvenlik; parlatıcıda mum TDS erime aralığı, yağ fazı, film, uygulama ve kristallenme değerlendirilir. Üçüncü orta nokta, iki uygun reçete arasında pilot kıyas tasarımıdır; aynı performans veya farklı teknoloji garantisi değildir.

## 7. Senaryo: E150a, E150b, E150c, E150d

Katalogdan istenen sınıfı seçin. Sistem sınıfı koruyarak üç farklı ticari preparat standardizasyonu ve güç/akış karşılaştırması üretir. Dört sınıfın kimliği, spesifikasyonu ve saflık şartı farklıdır. Karamel üretiminde şekerden endüstriyel reaksiyon, reaktör, reaktan güvenliği ve sınıfa özgü validasyon gerektirir; yerel standartlaştırma reçetesi bu sentez işlemi değildir.

## 8. Karar, güvenlik ve kaynaklar

- Pilot sayılar ölçülmüş gerçek, nihai ürün garantisi veya hukuki limit değildir. Gıda güvenliği ve mikrobiyolojik raf ömrü, gerçek parti ve proses validasyonu ile belirlenir.
- E kodu kimlik adayıdır; TGK/AB ve hedef pazarda güncel gıda kategorisi, preparat, kullanım miktarı, taşınma, etiket, saflık ve solvent koşulları ayrıca kontrol edilir.
- Kütle dengesi: giriş toplamı %100; filtrat, posa, kayıp, konsantre, kurutma beslemesi ve toz çıkışı ayrı. Renk gücü, aktif pigment, KM, Brix ve teorik/ölçülen verim farklı büyüklüklerdir.
- Kaynak kartlarında literatür kaydı/özet, alınan mevzuat metni, üretici beyanı ve yerel referans farklı statülerdir. Yerel kaynak kataloğu: [gıda pigmentlerinin yeşil solventlerle ekstraksiyonu](https://doi.org/10.3390/foods13040605), [betalain stabilitesi](https://doi.org/10.1016/j.foodres.2016.08.034), [siyah havuç sprey kurutma](https://doi.org/10.1016/j.jfoodeng.2006.07.009), [fikosiyanin](https://doi.org/10.1016/j.foodres.2021.110314), [JECFA karamel monografları](https://www.fao.org/4/i2358e/i2358e00.pdf), [AB katkı spesifikasyonları](https://eur-lex.europa.eu/eli/reg/2012/231/oj/eng). Bunlar her reçetedeki bütün pilot değerleri doğrulamaz.

## 9. Senaryo: pH 3,2 berrak mor aromalı içecek

Talep: “Berrak mor gazlı içecek, pH 3,2, 85°C 30 sn”. Kullanıcı koşulları ölçüm değil hedef olarak ayrı görünür. Renklendirici preparatını seç; siyah havuç ve karşılaştırmalı antosiyanin paçalı %100 reçeteleri, proses ve doz serisi ayrı kalır. Spirulina + siyah havuç veya kırmızı pancar fikri **koşullu deney** olarak gerekçelendirilir: fikosiyanin asit ve ısı hassasiyeti, pancarın kırmızı/pembe tonu, berraklık ve mor ton kaybı. Pigmentsiz kontrol, tek pigmentler, paçal, aynı pH/NTU/L*a*b* ve müşteri ısısı öncesi/sonrası kıyasla; müşteri pH güvenlik koşulu renk için değiştirilmez. Uygun mor ve raf ömrü garanti edilmez.

## 10. Ticari hammadde ve mevzuat ekranı

Stüdyodaki **Ticari hammadde envanteri** açılır listesinden verilen 20 stok etiketini incele. Örn. Black carrot 12 sıvı konsantre / 90 ekstrakt tozu, red beet 5/6, Spirulina 18 ve E90/E70, beta-karoten %20 CWD / %30 OS, lutein %40 ester, aspir 120/100 CU, paprika 100.000 CU, kurkumin %95, klorofil ve klorofilin, red radish 90, E150a/c/d. Reçete satırında **İşlev, etkisi ve alternatifleri** altında stok form adayları görünür. Birimsiz renk gücü değerleri CoA ile doğrulanır; farklı ticari hazırlıklar kg/kg eşdeğer değildir. CWD gerçek yağ çözeltisi veya berrak sulu moleküler çözelti değildir. Lutein ester oranı serbest lutein yüzdesi değildir.

Reçete seçildikten sonra **Mevzuat** adımında gerçek nihai gıda kategorisini ve ülkeyi seç. Kategori kesin değilse belirsiz bırak. Altı pazar aynı reçete üzerinden taranır; her satırın kaynak ve karar nedeni gösterilir. Örnekler:
- Türkiye: geleneksel ürünler / pastırma kaplaması seçimi kısıt uyarısı oluşturur ([Bakanlık duyurusu](https://www.tarimorman.gov.tr/GKGM/Haber/632/Turk-Gida-Kodeksi-Gida-Katki-Maddeleri-Yonetmeligi-Guncellendi)).
- AB: 12.6 domates bazlı sos için grup II genel renk izni kullanılamaz; aromalı içecekte 14.1.4 ve 74 no.lu dipnot, tam katkı kimliği ve kategori teyidi gerekir. İngiltere için GB/NI ayrımı.
- Kanada: S.5(f) spirulina ve C.3(g) karamel koşullu kapsamı, S.4 sodyum bakır klorofilin kapsamı. ABD spirulina 21 CFR 73.530; AU/NZ Schedule 15/16. Her birinin resmi bağlantısı ekranda görünür.

**Sınırlı yerel kural kataloğu** tüm katkı/kategori/market kombinasyonlarını kapsamaz. Bilinmeyenler sarı; açık genel izin dışı/kısıt kırmızı; koşullu kurallar yeşile yakın ancak üretim izni değildir. Aktif mg/kg, preparat dozu, diğer kaynaklardan taşınma, solvent, saflık, yardımcılar, gıda kategorisinin gerçek tanımı ve güncel resmi hüküm ayrıca doğrulanır. Kısıt görülen reçete, üretim hesaplarına aktarılmaz; araştırma taslağı kalabilir.

## 11. Excel/CSV arşivi ve tek tıkla araçlar

**Excel / CSV arşiv ve laboratuvar araçları** bölümünde yerel dosyayı seç. CSV (UTF-8, virgül veya noktalı virgül) ya da tek sayfalı XLSX, değer olarak saklanmış 0–100 kütle yüzdeleri kullan; Excel hücre formüllerini ve 0–1 yüzde biçimini kabul etmez. Örnek CSV:

```csv
reçete;hammadde;yüzde;durum
Örnek A;Siyah havuç sıvı konsantre;20;doğrulanmamış
Örnek A;RO su;80;doğrulanmamış
```

%100 olmayan reçete ayrı uyarılır. Filtrele, benzerlik ara, mevcut çalışmanın pigment ve bileşenlerine göre eşleştir. Dosya doğrulama etiketi kendiliğinden laboratuvar onayı değildir; gerçek kayıtlar incelendiyse kullanıcı kendi doğrulama beyanını işaretleyebilir. Bu yeni Excel/CSV okuyucu yalnız oturum belleğindedir; sayfa yenilendiğinde temizlenir, AI'ya aktarılmaz. Kalıcı özel arşiv için mevcut şifreli JSON kasa kullanılır. Çok sayfalı/karmaşık Excel kitaplarını önce şablona ayır. Tarayıcı sıkıştırma desteği yoksa CSV kullan.

Kalite aşamasındaki doğrudan araçlar: L*a*b*, ΔE76, C*, h°, ΔH*, UV-Vis E1%1cm ve renk indeksi, ölçümlü pH/titrasyon, Brix, spray dryer T.T.R. / verim (mevcut bağımsız hesaplar), hammadde rehberi, satış, proje-numune ve mevzuat hesapları. **Stüdyo** ile aynı çalışma ve seçili alternatif geri gelir; ölçülmemiş analitik değerler otomatik "ölçüldü" olarak doldurulmaz.

## 12. Referansa göre doz ayarla

**Laboratuvar araçları → HunterLab** veya **Spektrofotometre** kartında sonucun hemen altındaki **Referansa göre doz ayarla** bölümünü aç. Bu hesap cihazda çalışır. Eski ölçüm alanlarını, reçeteyi ve kayıtları değiştirmez.

- **Sabit baz** seçtiğinde renklendirici öncesindeki baz gramını yaz. 99 g baz + 1 g renk toplamda 100 g eder. Sonraki numunede yine 99 g baz kullanılır.
- **Sabit son toplam** seçtiğinde renklendirici dahil toplam gramı yaz. 100 g son üründe 0,6 g renk için baz 99,4 g olur.
- Hedefin okuması varsa referans gramı Hunter Lab ve net A için isteğe bağlıdır. Referans tartımını da yazarsan iki hazırlamanın kütle yüzdelerini görürsün. Hedefin hiç bilinmediği durumda gram farkı belirlenemez.

### Hunter Lab veya CIELAB

Önce renk uzayını seç. Std alanına hedefi, Numune alanına değiştireceğin ürünün ölçümünü gir. Cihaz markası tek başına renk uzayını belirlemez. Aynı baz, cihaz ayarı, aydınlatıcı, gözlemci, sıcaklık ve pH ile karşılaştır.

Örnek denemede Std (55, 20, −5), Numune (50, 25, −5) ve ürün tartımı 1 g olsun. Otomatik mod, artan dozun rengi koyulaştırdığını varsayar. Hedef daha açık olduğu için ilk deneme 0,900 g olur (%10 azaltma). Bu bir tarama adımıdır. Ürün dozla açılıyorsa “Açılıyor” seç. Yön belirsizse iki tarafı dene. L aynıysa ton farkı için yön verilmez. Yeni numunede toplam renk farkını kontrol et. Tek noktadan kesin eşleşme çıkarılmaz.

**İkinci doz ölçümüyle gramı hesapla** bölümünde 0,6 g denemenin (60, 15, −5) verdiğini varsay. Eşleşen koşulları teyit et. Bu sentetik örnekte iki ölçümün arasındaki en yakın nokta **0,8 g**, yani **0,2 g azaltma** olur. Hesap, üç koordinatın birlikte değişimini doğrusal kabul eder ve ölçülen aralığı aşmaz. Hunter Lab için Öklid uzaklığı, CIELAB için ΔE76 kullanılır. Kalan farkı ve gerçek denemeyi kontrol et. Ton sapması sürüyorsa pigment oranı veya matris değişikliği gerekebilir.

### Spektrofotometre

Net A, blank ve yöntem gerektiriyorsa saçılma düzeltmesi uygulanmış absorbans değeridir. Üst ölçümden kopyalama, 536 nm betalain için girilmiş A700 değerini de çıkarır. Hazırlama hacmi mL cinsindendir ve baz gramına otomatik çevrilmez. Eşleşen dalga boyu, yol, seyreltme, yoğunluk, ortam ve doğrulanmış doğrusal aralık gereklidir. Tek dalga boyundaki eş sinyal, aynı tonu garanti etmez.

1 g ürün 100 g son karışımda 0,50 net A veriyorsa 0,30 hedefinde **0,60 g ürün + 99,40 g baz** dene. Yalnız 1 g tartımı ve iki net A biliniyorsa sabit son toplam seçip toplamı boş bırakabilirsin. Aynı son kütleye tamamla. 99 g sabit bazda ise yeni tartım yaklaşık **0,5976 g** olur.

E1% 1 cm seçeneğinde iki preparatın aynı yöntemle tartılan ürün bazında ölçülmüş güçlerini ve uygulama tartımlarını gir. Referans dozu, referans gücü / ürün gücü oranıyla ölçeklenir. Kuru bazla yaş baz veya farklı dalga boyları birlikte kullanılmaz.

Yöntem dayanağı [IUPAC Beer–Lambert bağıntısı](https://goldbook.iupac.org/terms/view/B00626). ±%10 taraması ve en yakın doğru parçası hesabı yerel pilot varsayımlarıdır. Doğrulamayı taze numunede yap.

## 13. Antep fıstığı yeşili için alternatif seçimi

“Waffle yağlı dolgusu için yağda çözünür Antep fıstığı yeşili” yaz. Yeni pilot oluştur. Ürün önerisinde tek klorofil yalnız karşılaştırma kontrolüdür. Lutein, beta karoten, üçlü paçal ve bakırsız klorofil adaylarını aynı dolgu lotunda karşılaştır. [Fıstık pigmentleri araştırması](https://doi.org/10.1016/j.jfca.2006.04.002) pigment seçimine dayanak sağlar. Reçete oranları deney varsayımıdır. Ticari gücü, soğukta çözünürlüğü, filtre kalıntısını ve gerçek kremada L*, a*, b* değişimini ölç. Yerel ek seçenekler AI denetiminden geçmez.

**Koşullu tasarımlar** bölümünde müşteri şartını değiştirmeden diğer yöntemleri incele. W/O için su toleranslı yağ sürekli dolgu, O/W için su sürekli opak krema gerekir. “W/O fıstık yeşili” veya “O/W fıstık yeşili” yazarak ayrı çalışma oluştur. Emülsiyonda mikrobiyolojik güvenliği, su aktivitesini, damlacık dağılımını ve gofrete nem göçünü doğrula. E kodsuz hedefte bütün fıstık ezmesi alerjen ve partikül getirir. Ticari bileşim, işlev, üretim yöntemi ve hedef pazar kontrol edilmeden etiket beyanı yapılamaz.

## 14. Sıralı pilot karşılaştırması

Yeni çalışma açıp “Waffle dolgusu için yağ bazlı Antep fıstığı yeşili” yazın. Çevrimdışı pilotta yağlı paçalları, Spirulina + Safflower + PGPR denemelerini, lesitin destekli varyantı ve farklı uygulama seçeneklerini birlikte inceleyin. Öncelik teknik ön taramayı gösterir. Aynı gruptaki sıra ölçülmüş renk yakınlığı değildir.

- “Yağda çözünür” derseniz iç su fazlı W/O örnekleri incelemeye açık kalır. Bunları susuz bir ürüne aktaramazsınız.
- “W/O Antep fıstığı yeşili Safflower Spirulina” ile mavi ve sarı oranlarını kıyaslayın. 3/4 kontrolünü aynı pigment dozunda lesitinli denemeyle karşılaştırın. Akış, ayrışma, damlacık, su aktivitesi ve gerçek dolguda renk değişimini kaydedin.
- “E kodsuz fıstık yeşili” ile gıda bileşeni adayını ve elenen katkılı seçenekleri görün. PGPR (E476) ve lesitin (E322) yardımcıları hesaba katılır. Bileşim ve etiket beyanını belgelerle kontrol edin.
- Reçeteyi inceleyip seçin. Proses, kalite, uygulama, mevzuat ve araştırmadaki karşılaştırma menüsü seçimi bozmadan başka bir reçeteyi açar. Yeni reçeteye geçmek için formülasyonda seçimi kesinleştirin. Mevzuatta hedef ülke ve kategoriyi değiştirince sıralamayı tekrar kontrol edin.

## 15. Pilot laboratuvarı ve karar desteği

**Siyah havuçta hedef güç**  
Ürün önerisinde “Hedef güçten 100 kg tasarla” bölümünde stok çiftini seçin. Örneğin iki lotun gücü aynı yöntemle 12 ve 90 ölçüldüyse hedefe 20 yazın. Kapasite sınırlarını teknik dosya ve ön denemeden alın. Salt matematik denemesi için 100 ve 30 girildiğinde renksiz bazsız uçta yaklaşık 89,744 kg A ve 10,256 kg B çıkar. Fiyatları eklerseniz iki sınır arasında girdi maliyeti en düşük çözüm öne gelir. Farklı birimler, kalibrasyonlar ve doğrusal olmayan yanıt bu hesabı geçersiz kılar. Tozun çözünürlüğünü ayrıca ölçün.

**Satış karşılaştırması**  
“Alternatifleri karşılaştır” altında kartları açın. Aynı para biriminde kg fiyatı ve son üründeki yüzdeyi girin. 10 ve 0,2 ile 18 ve 0,08 örneklerinde ton maliyeti 20 ve 14,4 olur. Renk eşdeğerliğini doğrulayın. Stok sıralaması form eşleşmesine dayanır. Stabilite görünümü riskleri listeler, raf ömrü tahmin etmez.

**Deneme sürümü**  
Formülasyonda bir seçenek açın. “Pilot laboratuvarı” altında parti kg değerini ve gerçek dengeleyiciyi seçin. Sabit kalacak girdileri kilitleyin. İkame, çıkarma veya oran değişikliğinden sonra %100'e tamamlayın. İkame miktarını, yeni maliyeti ve KM'yi tekrar girin. Lot düzeltmesinde 10 kg, güç 12 → 14,5 için yaklaşık 8,276 kg gerekir. Ana reçeteye geçmeden önce deneme sürümünü saklayın. Son beş sürüm aynı çalışmada ve reçetede tekrar açılır. Ana reçeteyi seçmek değişen oranları üretim talimatına taşımaz. Pilot için proses ve mevzuatı yeniden inceleyin.

**Proses ve kalite**  
Net çıkışta 100 kg, %40 KM, 10 kg posa ve %40 posa KM, 30 kg su uzaklaştırma, %90 geri kazanım, 2 kg tank kaybı girin. Sonuç 52 kg net ve %60 KM olur. Brix ile KM'yi eşitlemeyin. Ekipman karşılaştırması eş uç hızı varsayar.

Renk eşlemede sabit toplamda ikinci gramajı ve üç L*a*b* setini girin. Sadece bir pigment ile dengeleyici değişir. Tahmin iki ölçüm arasında kalır. Oluşan yeni taslağı ayrı numunede ölçün. İki faktörlü taramada iki farklı girdi, üçüncü bir taşıyıcı ve yüzde puan adımları seçin. Ölçüm ve gözlemleri not edin. Son 150 gözlem bu tarayıcıda kalır. Aynı ürün ailesi, faz, renk ve başlangıç bileşenleri için geçmiş sorunlar hatırlatılır. Kayıtlara kişisel veya gizli bilgi yazmayın.

### Ölçümlerden sonraki denemeye

Pilot laboratuvarı içinde Danışman bölümünde yardımcı madde kontrollerini okuyun. Deney planında aynı koşullarda yaptığınız denemeler için ortak seri kodu kullanın. Her denemenin oranlarını, ölçülen ΔE76 değerini, gözlemi ve sonucunu kaydedin. Örneğin aynı parti büyüklüğünde %1 için 4 ve %2 için 2 ölçüldüyse, iki deneme de diğer kontrolleri geçtiyse ve arada başarısız kayıt yoksa %1,5 ara kontrolü önerilebilir. Faktör 1 ile dengeleyiciyi seçip “Ölçümlerden sonraki denemeyi tasarla” düğmesine basın. Ara kontrol aralığı daraltır, daha iyi sonuç vaat etmez. Farklı hedef, lot ve ölçüm koşullarına aynı seri kodunu vermeyin.

## 16. Kolon ekstraksiyonu ve otomatik çalışma taslağı

**En kısa yol**  
Yeni çalışmada “Siyah havuç ekstraksiyonu” yazın. Ekstraksiyon tercihinde bitkisel yatak için kolon profili varsayılan olarak gelir. Katalog seçimi aynı cihazda hatırlanır. Çevrimdışı pilotu veya AI incelemesini başlatın. İlk uygun öncelikli pilot formülasyon, proses ve kalite ekranlarına yüklenir. Koşullu veya engelli seçeneklerde otomatik seçim yapılmaz. Başka kartı incelemek, mevcut seçimi değiştirmez. Geçiş için o kartın seçim düğmesini kullanın.

**Stok bilgisi olan senaryo**  
“Siyah havuç kolon tipi ekstraksiyon 1:5 kütlece etanol stoku %95 hedef etanol %40 sitrik asit stoku %10” yazın. Bu sayılar hesap örneğidir. Stokların gerçek kütle yüzdesini analiz belgesinden doğrulayın. Hacim yüzdesi veya alkol derecesi doğrudan girilmez. Hedef yüzdeler hammadde eklenmeden önceki ilave sıvıya aittir. Sitrik asidin başlangıç senaryosu bu sıvıda kütlece %0,1 aktiftir. Gerçek pH için ölçüm ve titrasyon gerekir. 100 kg giriş kuru ekstrakt miktarı anlamına gelmez.

**Hangi deneme?**  
Tek geçişi referans alın. İki kesitte son fraksiyonun getirdiği ilave marker miktarını ölçün. Devridaimde aynı solventi iki kez girdi saymayın. Yatak hacmi/debi nominal süreyi verir. Gerçek temas ve sonlandırma için çıkış eğrisi, basınç farkı ve tesis sınırlarını izleyin. Proses ekranındaki bağımsız hesaplar reçeteyi değiştirmez. Stok değerlerini kalıcı biçimde reçeteye geçirmek için talebi düzenleyin.

**Sınırlar**  
“Alkolsüz” yazınca etanollü profil kapanır. Reçineyle adsorpsiyon, bitkisel hammadde yatağından farklı bir işlemdir. Bu profil yalnız katalogdaki antosiyanin kaynaklarına uygulanır. Yerel motor kütleleri hesaplar, model değerlendirmesi bu pilotların bağımsız doğrulaması sayılmaz. Etanol için kapalı ve uygun tesis, güvenli geri kazanım ve kalıntı kontrolü gerekir. Kurutma onayı otomatik verilmez. Etanollü ara üründe görünür Brix'i KM kabul etmeyin.

## 17. Sade görünümle çalışmak

1. Stüdyoya “Siyah havuç ekstraksiyonu” yaz ve çevrimdışı pilot oluştur. Elle seçim için talep alanının altındaki kataloğu aç. Talep, arşiv ve hesap araçları aynı sayfada kalır.
2. Ürün önerisinde tüm adayların başlıklarını ve durumlarını karşılaştır. Bir adayın artılarını ve eksilerini aç. İncelemek seçimi değiştirmez.
3. Formülasyonda ikinci adayı incele. Satır altında gerekçe ve ikame koşullarını aç. Örneğin 25 kg yaz, tartımları incele ve reçetenin altındaki prosese geç düğmesine bas. Üst menüden gezinmek tartım değişikliğini kaydetmez.
4. Proses içinde koşulları ve kontrolleri oku. Uygulama, gerekçe ve hata çözümünü aç. İnceledim kutusu okuma takibi içindir. Sıradaki ile ilk okunmamış adıma dön. Hesaplar ve senaryolar bölümündeki değişiklikler ana reçeteyi değiştirmez.
5. Kalite kontrolün inceleme sayacı ayrıdır. İşaretler aynı açık çalışmada sekme geçişlerinde korunur. Yenilemede sıfırlanır. Üretim kaydı veya onay yerine geçmez.
6. Ayrıntıları aç ile açıklamaları topluca açabilirsin. Görünüm değişimi girilen değerleri korur. Görünüm tercihi bu tarayıcıda saklanır. Senaryo ve laboratuvar araçları ayrı açılır.

## 18. Beş adımda karar desteği

Önceki bölümlerdeki yedi ekran beş başlıkta toplandı. Ürün önerisi Öneri altında, formülasyon Reçete altında, üretim adımları Proses altında. Kontrol içinde Kalite kontrol ve Mevzuat var. Sonuç içinde Uygulama ile Maliyet ve araştırma yer alır.

### Senaryo 1 · Renk gücü değişti

Yeni talebin altındaki Sorun çöz bölümünden iki lotu seç. Aynı ölçüm yöntemi ve doğrusal güç varsayımıyla A gücü 10, B gücü 15, hedef 12 ve toplam 100 kg için 60 kg A ve 40 kg B gerekir. Tonu, kuru maddeyi ve stabiliteyi ölç. Reçete içindeki Pilot laboratuvarı ile tek lot değişimini ve taşıyıcıyı dengele. Kolon senaryolarında ana reçeteyi bu yolla değiştirme.

### Senaryo 2 · Dolgu için yeşil

Öneri ekranında Alternatifleri karşılaştır bölümünde Dengeli seç. Teknik sınıf önce gelir. Aynı sınıfta form eşleşmesi %40, listelenmiş risk sayısı %30 ve maliyet %30 ağırlıktadır. Risk sayısı şiddeti ölçmez. Fiyat veya doz eksikse seçilebilir adaylar için maliyet etkisi devreden çıkar. Sıralama ana reçeteyi değiştirmez.

Reçete içinde Pilot laboratuvarı bölümünde iki fiyat, dengeleyici ve denenecek girdi sınırlarını gir. Üç senaryonun parti maliyet farkını incele. Ayrı deney planında iki faktör için dört köşe ve iki merkez rastgele sıralanır. Uygulama doz aralığı tanımlıysa Sonuç ekranından beş numunelik tarama açılır.

### Senaryo 3 · Ayrışma ve kapasite

Proses içinde Sorun çöz alanına “Emülsiyon ayrıştı” yaz. Önerilen karşılaştırma bir hipotezdir. Fabrika profilinde ekipmana göre kg veya kg/saat kaydet. Hesap tek kademe içindir. Seçilen varsayılan ekipmanı, gerçek kütleyi, doluluk ve güvenli çalışma koşullarını tesis prosedüründen kontrol et.

Kontrol veya Sonuç bölümünde ölçümü ve sonucu anonim kaydet. Benzer girdilerde başarı ve hata kayıtları hatırlatılır. Aynı denemeyi iki kez kaydetme. Kayıtlar tarayıcıya özeldir ve model eğitimi yapılmaz. Son 150 gözlem saklanır.

### Senaryo 4 · Maliyet ve kaynak

Sonuç içinde Maliyet ve araştırma bölümüne gir. 100 kg giriş, 80 kg net çıkış, 800 birim malzeme, 40 kWh, 2 birim/kWh, 20 diğer gider ve 100 geri kazanım kredisi için net maliyet 10 birim/kg olur. %0,1 dozda müşteri tonu başına 10 birimdir. Güç birimi maliyetini aynı ölçüm bazında kıyasla.

Çevrimiçi kaynak notunun kimliği alınmış kaynakla eşleşirse Kontrol ekranında deney planına bağlanabilir. Tek değişken ve dengeleme yöntemini belirle. Metni ve uygulama kapsamını doğrula. Reçete kendiliğinden değişmez.

## 19. Şirket teknik hafızasından pilot çalışma

Ürün/rengi yaz ve ilk raporu aç. **Şirket teknik hafızası** altında aynı teknolojiye ait tarihsel kayıtları ve analiz yöntemlerini incele. Tam yüzde dengesi olan kayıt için **Arşiv reçetesiyle ayrı pilot aç** seçeneği, giriş miktarını hesaplar ve seçili özel referansı Reçete → Proses → Kontrol boyunca taşır. Bir renk girdisi ve bir taşıyıcı açıkça tanınmışsa üç noktalı pilot tarama sunar. Ana AI raporu, tarihsel reçete ve üretim onayı değişmez. Ayrıntılı senaryo [oryantasyon rehberinde](oryantasyon.md#özel-teknik-hafıza--referanstan-ayrı-pilot). Erişim anahtarı gereklidir; özel çalışma tarayıcıda kalıcı kaydedilmez. 

## 20. Renk gücü, lot eşitleme, toz rengi ve aroma

Resimli ve senaryolu kılavuz uygulamanın içinde `/kilavuz` adresindedir. Senaryo 16 uymayan lotu referansa eşitlemeyi, 17 teorik toz rengini ve Hunter Lab okumayı, 18 reçeteyi kendi ham maddenizin gücüne göre kurmayı, 19 aroma verici tasarımını anlatır.

## Güncel stüdyo
[Üretim, fikir geliştirme, görev takibi, kapasite ve deney defteri](studyo-v138.md)
