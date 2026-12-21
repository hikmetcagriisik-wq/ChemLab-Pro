# ChemLab Pro — Uygulamalı Ar-Ge kılavuzu

## 1. Tek çalışma, altı adım

Stüdyoda üretmek istediğiniz **preparatı** veya müşterinin aplikasyonunu yazın. Hammadde kataloğundan da seçim yapabilirsiniz. Sistem kimliği, hedef pigmenti, ürün tipini, fazı ve uygun olduğunda pilot pH, sıcaklık, süre, konsantre ve kurutma koşullarını türetir. Başlangıçta 100 kg toplam giriş reçetesi kullanılır. Etkinliği, güvenliği veya mevzuat iznini garantilemez.

- **Çevrimdışı pilot oluştur**: Yerel kurallar ve katalog, daha önce uygulama yüklenmişse internet/AI kotası olmadan çalışır. Yeni literatür araştırmaz.
- **AI + literatür ile geliştir**: Yapılandırılmış sağlayıcılar, erişim anahtarı ve mevcut kota ile rapor üretir; araştırma erişilemezse kaynak durumunu gösterir. Ortak AI, OpenAI taslağı ve Gemini denetimini kullanır. Bu iki modelin kararı deney veya üretim onayı değildir.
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
