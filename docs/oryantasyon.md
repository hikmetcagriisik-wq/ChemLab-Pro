# ChemLab Pro | İlk vardiya eğitimi

[Stüdyoyu aç](https://chemlab-pro-1.onrender.com/) · [Ayrıntılı hesap ve kullanım kılavuzu](chemlab-kullanim-kilavuzu.md)

**Eğitim hedefi** Bir talebi pilot reçeteye dönüştürmek, değişikliği karşılaştırmak, deneyi kaydetmek ve onaysız teknik dosyayı hazırlamak. İlk turu örnek verilerle yap. Aşağıdaki sayılar yazılım alıştırmasıdır.

## 1 · Doğru başlangıç

- Yeni çalışma aç. Uygulama alanını, istediğin tonu ve varsa zorunlu koşulu yaz. Örnek talep “Waffle kremasında Antep fıstığı yeşili, yağda çözünür renklendirici”.
- Örnek talepler listesinden sıvı/toz renk, W/O emülsiyon, sprey kurutma, kolon ekstraksiyonu, çeşni, parlatıcı ve sos senaryolarını seçebilirsin. Ürün + kullanım matrisi + hedef özellik + varsa zorunlu koşul yeterlidir. Bilmediğin pH veya sıcaklığı uydurma.
- Çevrimdışı pilot yerel hesapları kullanır. AI ile reçete ve proses oluştur ve Yeni AI sürümü oluştur sağlayıcı kotası kullanabilir. Anahtarları sunucuda tut. AI ayarlarına yalnız uygulama erişim anahtarını gir. Müşteri adı, gizli reçete ve firma kodu yazma.
- Öneri ekranında algılanan fazı kontrol et. Gerçek yağ çözeltisi, W/O ve dispersiyon farklı gereksinimlerdir. Koşullu seçeneğin sınırlamasını oku. E kodu tanımı pazar izni sağlamaz.
- Ayrıntıları aç ile nedenleri topluca incele. Sade görünüme dönerek tartıma geç.

## 2 · Beş ekranı kullan

| Ekran | İşin | Geçiş kontrolü |
|---|---|---|
| Öneri | Teknik seçenekleri, maliyeti ve karşı görüşü incele | Matris, pigment ve faz doğru mu? |
| Reçete | Bir aday seç, parti kg gir, her girdinin işlevini aç | Toplam %100 mü, ticari form ve lot gücü uygun mu? |
| Proses | Reçetenin altından prosese geç, ekipmanı ve sıralamayı kontrol et | Tesis sınırları ve gerçek kademe yükü biliniyor mu? |
| Kontrol | QC planı, stabilite ve mevzuat alt ekranlarını incele | Yöntem, kategori, pazar, limit ve kanıt var mı? |
| Sonuç | Uygulama dozunu dene, maliyet ve araştırmayı aç | Ölçümle desteklenmeyen iddialar ayrıldı mı? |

## 3 · Reçeteyi konuşarak değiştir

1. Reçete ekranında seçilebilir bir aday aç. Reçete ve Proses ekranlarının üstündeki **AI ile reçete ve prosesi değiştir** alanını kullan.
2. “Gliserinsiz, maliyeti %15 azalt, aynı renk gücünü koru” yaz. Tek seferde uyumlu hedefler kullan. W/O ve O/W için ayrı çalışmalar yap.
3. **Yeni AI sürümü oluştur** düğmesine bas. İstek mevcut sağlayıcı ayarına ve kullanım limitine tabidir. Eski pilot cihazdaki kayıtlı çalışmalara alınır.
4. Model tanınan genel bileşen ailelerinden ve hedeften yeniden tasarlar. Önceki özel oranları almaz. Hedef özetini kontrol et. İfade tanınmadıysa öneriyi kabul etme. Gliserin ve OSA elemesi satır adına dayanır. Ticari karışımın bileşimini TDS ile kontrol et.
5. Öneri ekranında farkları oku. %12’den %9’a geçiş −3 yüzde puandır. Değişen adlar ayrı satırlar olarak görünebilir. Önceki sürümü aç ile geri dön. Seçilebilir sonuç yoksa eski reçeteyi koru. Kolon şarjlarında değiştirilebilir yerel hesapları kullan.

Maliyet hedefini aynı doz ve performansta fiyatlarla doğrula. İki modelin değerlendirmesi laboratuvar onayı sağlamaz. Ağ kesilirse önce aynı raporun durumunu kontrol et.

## 4 · Laboratuvar alıştırmaları

**Muadil renk** Kontrol ekranında Muadil ve ton ayarı bölümünü aç. Referans (50,1,1), mevcut (50,0,0), A artırılmış (50,4,0), B artırılmış (50,0,4), artış 1 g gir. Her deney aynı toplam kütlede olmalı. En yakın doğrusal tahminde A ve B ayrı ayrı 0,25 g artar, baz 0,50 g azalır. Üç adayı yeni numunelerde ölç. Bu örnek rakip formülünü belirlemez. Tek pigment için laboratuvar araçlarından HunterLab veya spektrofotometreyi seç.

**Stabilite** Aynı pilotta lot ve koşul için anonim seri kodu oluştur. Gün 0, ΔE 0, güç 10 gir. Gün 7, ΔE 2, güç 9 gir. Beklenen korunum %90. Çubuklar seri içindeki göreli renk farkını gösterir. Karanlık ve ışık testleri için ayrı kod kullan. Raf ömrünü bu iki ölçümden çıkarma.

**Ölçek** Proses ekranında çapları 50 ve 200 mm, pilot devrini 1000 rpm gir. Teorik eşit uç hızı 250 rpm verir. Örnek üst sınır 200 rpm ise DUR uyarısı bekle. Bu değerleri hat ayarı olarak kullanma.

**Ekstraksiyon** “Siyah havuç ekstraksiyonu” yaz. Tek geçiş, iki fraksiyon ve devridaimi karşılaştır. Kolon varsayımı bitkisel sabit yataktır. 100 kg toplam giriştir. Stok yüzdesi ile ilave sıvı hedefini ayır. Etanollü akış için tesis onayı, geri kazanım ve kalıntı ölçümü gereklidir. Doğrudan sprey kurutma yapma.

## 5 · Denemeden rapora

- Sorun çöz bölümüne “emülsiyon ayrıştı” yaz. Önerilen kontrolü tek değişkenli pilot olarak planla. Kontrol ekranında başarılı ve başarısız sonuçları koşullarıyla sakla.
- Kayıtlı kaynak notu varsa Kaynaktan doğrulama deneyi oluştur ile kontrol ve deneme planını yaz. Yeni yayının ilgili matriste geçerli olduğunu ayrıca kontrol et. Harici günlük bülten kendiliğinden reçeteye aktarılmaz.
- Sonuç → Maliyet ve araştırma → Teknik dosya. Tartım föyü, proses talimatı, boş COA, TDS veya Ar-Ge taslağını metin olarak indir. COA alanlarını gerçek ölçümle tamamla. Yetkili onayı olmadan müşteriye verme.
- Kayıtlar tarayıcıya özeldir. Son 20 pilot saklanır. Kritik sürümleri ayrıca dışa aktar. Gizli sekmede kalıcı kayıt bekleme. İnceledim işareti sayfa yenilenince sıfırlanır.

**Eğitim kontrolü** Bir reçeteyi 25 kg’a ölçekleyebiliyor, önizleme ile seçimi ayırabiliyor, önceki sürüme dönebiliyor ve bir ΔE tahmininin neden yeniden ölçülmesi gerektiğini açıklayabiliyorsan temel akışı tamamladın.

## 6 · Yeni vardiya alıştırması · lot değişiminden föye

Bu eğitimde sentetik veriler kullanılır. Sayılar üretim talimatı değildir. Sırasıyla öneri, reçete, proses, kontrol ve sonuç ekranlarında çalış. Ayrıntılar kapalıysa ilgili başlığı aç.

1. **İki lotu karşılaştır.** Reçete → Pilot laboratuvarı → Renk gücü. 100 kg dengeli bir denemede %20 pigment, yeterli ve kilitsiz renksiz taşıyıcı seç. Aynı yöntem ve pigment için 12 yerine 15 güç gir. Yeni tartım 16 kg, taşıyıcı değişimi +4 kg olmalı. Bu bir yeni şarj hesabıdır. İki lotun KM değeri farklıysa eski KM farkı tahminini kullanma. Ticari formu, rengi ve akışı ölç. Yeni fiyatlarla maliyeti tekrar hesapla.
2. **Yardımcıyı sorgula.** Danışman bölümündeki uyarıları incele. A kontrolünü sakla. B numunesinde tek girdiyi değiştir, uygun taşıyıcıyla dengele ve aynı yöntemle izle. Faz, izin veya limit belirsizse denemeyi üretime taşıma.
3. **Prosesi izle.** Proses → Adım adım proses kontrolü. Varsa her aşamanın ekipmanını, ayarını ve ölçümünü oku. Eksik geçiş kriterini teknik sorumlu belirler. Önceki işareti kaldırınca sonrakiler sıfırlanır. Bu geçici liste resmi kayıt değildir.
4. **Kurutma hesabını doğrula.** Ekstraksiyon veya sprey besleme çalışmasında Proses → Filtrattan toza. Solvent içermeyen 100 kg sulu besleme, %10 KM, hedef %20 KM, 10 kg %100 KM taşıyıcı, %5 nem ve %90 toz geri kazanımı gir. 50 kg konsantre, 60 kg besleme, yaklaşık 18,95 kg toplanan toz bekle. Pigment retansiyonu ayrı ölçülür. Etanollü akışa uygulama.
5. **Fazla güçlü partiyi değerlendir.** Kontrol → Parti kurtarma. Örnek olarak 100 kg parti, 15 güç, 12 hedef, 100 g numune, 125 kg kapasite gir. Onaylı laboratuvar senaryosunda B numunesi için 25 g uyumlu baz çıkar. 124 kg sınır girince hesap durmalıdır. Tortu, faz ayrılması, uygunsuzluk veya ton farkında bu işlemi kullanma. Proses → Sorun çöz bölümündeki kontrollerle başla.
6. **Deneyden öğren.** Deneme sonucunu kaydet bölümünde aynı aile için gözlem türü ve sonuç seç. İki ayrı başarısız çökelti deneyi kaydedersen tekrarlayan risk görünür. Reçete → AI ile reçete ve prosesi değiştir → Önceki sapmaları incele ile sorunları isteğe ekle. Metni gözden geçir. Yeni AI sürümü oluştur kota kullanabilir. Cihaz kayıtları model eğitimi değildir. Bu kısayol notları veya tartımları göndermez. Kolon çalışmasında AI revizyonu bulunmaz.
7. **Föyü hazırla.** Kontrol → Üretim föyü. Ana reçetenin sürüm ve lotunu gir. Deney taslağının değişiklikleri ana reçeteye kendiliğinden geçmez. Tarayıcı yazdırma menüsünden PDF kaydet veya Pilot.xml dosyasını Excel ile aç. Dosya Excel XML biçimindedir. Kolon için özel hesapları kullan. Taslak kalite veya mevzuat onayı vermez.

**Eğitim kontrolü** Yeni lotun 4 kg farkı ile mevcut partinin 25 kg seyreltme karşılığını karıştırmadan açıklayabiliyor, yanlış kapasitede duruyor ve föydeki tartımları ana reçeteyle karşılaştırabiliyorsan bu alıştırmayı tamamladın.

## 7 · Tek cümleden reçeteye ve ton düzeltmeye

- Stüdyo → Yeni çalışma. “Waffle kreması için yağda çözünür Antep fıstığı yeşili” yaz. **AI ile reçete ve proses oluştur** düğmesine bas. Varsayılan 100 kg taslağı kontrol et. Öncelikli uygun aday varsa proses ve kalite de aynı adayla açılır. Koşullu adaylarda seçimi sen yaparsın.
- **Reçete** veya **Proses** ekranının üstünde “Biraz daha sarı olsun, ısı yükünü azalt ve ekleme sırasını değiştir” yaz. **Yeni AI sürümü oluştur** düğmesine bas. Genel hedef ve bileşen aileleriyle yeni pilot hazırlanır. Önceki özel tartımlar modele gönderilmez. Parti bazını, yüzde puan farklarını ve **Proses farklarını incele** bölümünü kontrol et. İstersen önceki sürümü aç.
- Ölçüme dayalı ayar için **Renk tonu ayarla** düğmesine bas. Reçete önizlemesinde bu düğme o adayı seçip parti miktarını kaydeder. Kontrol ekranında referans, mevcut ürün, yalnız A ve yalnız B artırılmış numunelerin CIELAB değerlerini gir. İki denemede de aynı gram artışını bazdan düş. Sonuçlar yerel pilot önerisidir. Tartımı kendiliğinden değiştirmez.
- Ücretli AI açıkça başlatılır. Kolonun özel hesapları ile yalnız karşılaştırma için listelenen teknolojilerde doğrudan AI revizyonu yoktur. Yeni çalışma veya Talebi düzenle yolunu kullan.

### Reçete karşılaştırma ve bağlantı sorunları

- “Berrak mor içecek pH 3,2” yazın. **Reçete** ekranında tartımı, **Öneri** ekranında seçeneklerin 100 kg girişlerini karşılaştırın. Mor renk için asitli ortamda kırmızıya kaymayı gerçek numunede ölçün. **Kırmızı içecek** talebinde yerel pilotlar arasında turp tozunun ön çözme adımını da görebilirsiniz.
- AI önce reçeteyi hazırlar. Yerel pilotlar ayrıca belirtilir. Bunlar ve onay bekleyen AI taslakları üretim onayı taşımaz. Denetim yapılamazsa uyarıyı okuyun.
- Çift modda normalde iki model çağrısı yapılır. Yalnız Gemini denetimi 503 döndürürse kota ve süre uygunsa 5–10 sn sonra bir ek deneme yapılabilir; toplam en fazla üç çağrı. OpenAI reçetesi yeniden üretilmez. İkinci deneme de başarısızsa ön taslak ve denetim uyarısı korunur. Kota beklemesinde olan sağlayıcı atlanır. Durum kontrolü yeni model isteği başlatmaz. 503 geçici hizmet sorunudur. Yerel pilot açılırsa çalışmaya bununla devam edebilir veya daha sonra yeni bir AI raporu başlatabilirsiniz.

## Renk danışmanı · ölçüm, tarih ve pigment değişikliği

Ana Ar-Ge ekranında **Renk danışmanı · ne eklemeliyim?** bölümünü aç; aynı bölüm HunterLab, spektro ve seçili reçetenin kontrol ekranında bulunur. Bir renk yönünü yazıp ücretsiz danışmana sorabilirsin; referans/numune okumaları mevcutsa cihazdan al. Ölçüm uzayı (CIELAB veya Hunter Lab), matris, gerçek faz ve mevcut pigmenti seç, ölçüm koşullarını teyit et. Ölçülen pH ve sıcaklık varsa gir. Sistem farkın yönünü, uyumlu pigment/yardımcı adayını, riskini ve sonraki denemeyi verir. Yalnız absorbans hedefi ile tonun eşleştiği söylenemez.

**Senaryo — yağlı dolgunun sarı alt tonu:** Yağ fazını seçip “Daha sarı olsun” yaz. Sistem lutein ester OS/beta-karoten OS adayını, hedef alt tonun ölçüm gereğini ve mevcut klorofil dozunu önce taramayı değerlendirir. Sulu pigmentin susuz çözeltiye doğrudan karıştırılması önerilmez. Kalibrasyonsuz kesin ilave gramı vermez. **Pigment gramını ölçümlerden hesapla** bölümünde örnek: mevcut L,a,b=(50,0,0), hedef (50,1,1), A'ya +1 g ile (50,4,0), B'ye +1 g ile (50,0,4); aynı son kütle, en az 1 g uyumlu taşıyıcı ve aynı yöntemle iki bağımsız numune. Başlangıçta bulunmayan adayın gramı 0. Hesap A ve B'ye ayrı 0,25 g ilave, toplam 0,50 g taşıyıcı azaltma önerir. Doğrusallık sadece ölçülen bölgede yaklaşık; yeni numuneyi ölç. 

**Senaryo — tarih:** Referans ve numune ölçümünü üretim ve ölçüm tarihi, ayrı lot rumuzu, yöntem/saklama kimliğiyle kaydet. Aynı seri ve üretim tarihi, faz, yöntem ve pigmentte geçmiş değişimi hesaplar; farklı yaştaki referans için uyarı verir. Yerel son 200 ölçüm, başka cihaza kendiliğinden aktarılmaz. Raf ömrü veya bozulma nedeni kanıtlanmış sayılmaz.

Yerel sohbet ve tartım hesapları API kotası kullanmaz. **AI ile ayrıntılı yorum** düğmesi yalnızca bir model çağrısı yapar, açık uçlu yanıt için anonim teknik konu/faz/renk yönleri gönderilir; ölçüm değerleri, tarihler, özel reçete ve serbest metin cihazda kalır. Otomatik tekrar yok. Üretim reçetesini kendiliğinden onaylamaz; **Önerilen yönü reçete revizyonuna taşı** düğmesi mevcut AI revizyon talebini hazırlar, ücretli düzenleme ayrıca başlatılır.

### Pigment adı olmadan renk talebi
Yeni çalışma → “Sadece renk ile örnek talepler” veya serbest metin. Örnek: “Gazoz için koyu mor”, “Waffle kreması için fıstık yeşili”, “Mayonez için açık sarı”, “Turuncu”. Sistem hedef tonu, varsa matrisi, fazı ve ticari form adaylarını ayırır; pigmenti kendisi seçer. Uygun olduğunda farklı pigment ve teknolojiyle karşılaştırmalı 100 kg pilotlar sunar. Matris bilinmiyorsa seçim koşulludur; kesin renk performansı değildir. Berraklık, etiket ve faz koşullarına aykırı reçete sayıyı artırmak için verilmez. Kullanıcının belirttiği pigment ve E150 sınıfı korunur. Çevrimdışı pilot ve mevcut AI akışı kullanılır; ek model turu yoktur. Pilot → Reçete → Proses → Kontrol → Sonuç.

## Özel teknik hafıza · referanstan ayrı pilot

1. Yeni çalışmaya ürün/rengi yaz, AI veya yerel pilot oluştur. Özel kaynaklar için mevcut uygulama erişim anahtarını kullan.
2. Öneri ekranında **Şirket teknik hafızası** açılır. **Adayları teknik hafıza ile karşılaştır** ile aynı teknoloji kayıtlarını incele. Bu sayı ölçülmüş performans değildir.
3. Tam yüzde dengesi olan uygun tarihsel kayıt varsa **Arşiv reçetesiyle ayrı pilot aç**; başka kayıtları da seçebilirsin. Giriş kg değerini değiştir. Referans yüzdeleri, orijinal kayıt ve ana AI taslağı korunur. Bir pigment ile bir açık taşıyıcı tanınırsa üç noktalı (−%10, tarihsel, +%10) taramayı gösterir; aksi halde belirsiz karışım oranı varsayılmaz.
4. **Reçete** aşamasında aynı teknolojideki ve aynı adlı girdilerin yüzde puanlarını karşılaştır. Ticari güç, form, saflık ve yöntem eşdeğerliği ayrıca doğrulanır. Kontrollü A/B denemesinde uygun girdi ile açık denge taşıyıcısı seçilerek ayrı %100 varyant hesaplanabilir. Kritik katkılar, ekstraksiyon çözücü hesabı ve doğrulanmamış oranlar bu işlemle değiştirilmez.
5. **Proses** ve **Kontrol** aşamalarında seçili özel referansın tarihsel işlem sırası ve ilgili analiz kayıtlarını incele. Tüm sonuçlar pilot niteliğindedir. Arşivden açılan ayrı çalışma, sayfa yenilenince veya erişim anahtarı değişince silinir. Kamuya açık depoya, tarayıcı kalıcı kayıtlarına veya AI sağlayıcılarına özel reçete aktarılmaz. Ek API çağrısı gerekmez.

## Öneriden denemeye
- Yeni ürün için uygulama ve hedefi yaz. Bir pilot aç. Öneri aşamasında teknik uygunluk sınıfı korunur. Aynı sınıfta ve seçilebilirlikte benzer cihaz kayıtlarında başarısızlık görülen seçenekler geriye alınır. Bu bir performans tahmini değildir.
- Teknik hafızada kaynak sayfasını kontrol et. OCR dizini sadece aramaya yardım eder. Sayfa eşleşmesi doğrulanmış değer anlamına gelmez.
- Seçilebilir rapor ile dengeli arşiv aynı fazı ve tam girdi listesini paylaşıyorsa, tek denge taşıyıcısı ve sınırlı oran farkları için Hibrit pilotu aç seçeneği iki yüzde tablosunun aritmetik ortalamasını verir. Kritik girdiler değişiyorsa, kolon veya sprey beslemesi söz konusuysa bu hesabı kullanma. Özel pilot oturum belleğinde kalır. Hammadde formu ve lot eşdeğerliğini ayrıca doğrula.
- Faz ayrıldı yazıp Bu pilotu değerlendir düğmesine dokun. Yerel önerileri incele. AI değişiklik alanında yeni sürüm iste. Yalnız bu son işlem model çağrısı yapar. Özel bilgileri yazma.
- Öneri aşamasında öncelik listesinden az girdi veya kısa proses seç. Maliyet kıyasına eşdeğer performansta gerçek fiyat ve doz gir. Lot değişiminde yöntem ve birimler aynıysa lot hesabını kullan. Yeni pilotu ve kontrolünü tekrarla, sonucu kaydet.

## v126 · Üründen revizyona

1. Yeni çalışmaya “Ranch” yaz. Çevrimdışı pilotu aç. Yağ oranı ve ksantanla kıvam denemesini karşılaştır. Alerjenleri ve denge pH ölçümünü incele.
2. Bir reçeteyi aç. “AI ile konuş” alanına “Bu emülgatör neden gerekli?” yaz. Sor düğmesi bir sağlayıcı çağrısı kullanır. Teknik terimler ve hedefler paylaşılır. Satır tartımları paylaşılmaz. Özel bilgi girme.
3. “Faz ayrışması nasıl önlenir?” ile devam et. Son dört tanınan konu aynı aday için bağlam sağlar. Tam sohbet metni modele gitmez. Yerel kayıtta son 16 yanıt korunur.
4. “Gliserinsiz, ısı yükünü azalt” yaz ve “Yazdığımı revizyona aktar” düğmesine bas. Talebi kontrol ederek yeni AI sürümü oluştur. Önceki sürüm cihazda kalır. Gliserin ve OSA hariç tutma tercihlerini sıfırlamak için “kısıtı kaldır” yaz.
5. Şirket referansında aynı faz ve eşleşen girdiler varsa uygun adayda %25, %50 veya %75 pilot ağırlığıyla arşiv karşılaştırması yap. Bu oranlar iki formülün karşılaştırma ağırlıklarıdır. Kullanım dozu değildir. Pilot deneme, mevzuat ve kalite onayları ayrı yürütülür.

## v127 · Üretim ve standardizasyon

“E150 A sıvı karamel nasıl üretirim?” veya “E150D” yaz. Üç alternatifteki yüzdeler karbonhidrat beslemesini gösterir. Sınıfa özgü yardımcılar beslemeye dahil değildir. Reçete veya proses ekranında reaktör kütle dengesi kutusuna ölçülen verileri gir. Bu geçici hesap sekme değiştiğinde sıfırlanır. Ticari ürün üretim izni, reaktör talimatı veya güvenlik validasyonu sağlamaz.

“Hazır E150A seyreltme” ayrı bir standardizasyon çalışması açar. “E163” bitkisel kaynaktan ekstraksiyon ara aşamasını gösterir. “Kajun” üç baharat profili açar. AI modunda kaynaklara erişim ve sağlayıcı kotası gereklidir. Karamel hesabı yerelde yapılır, model teknik yorum ekler.
