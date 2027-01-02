# ChemLab PRO 10.1 — Gıda Ar-Ge ve Teknik Ürün Tasarım Platformu

## ChemLab Pro v191 · Ürün kataloğu denemesi

305 ürün tipi ikişer müşteri cümlesiyle denendi, eksik çıkan tatlar, biçimler ve ham maddeler eklendi. Meyve tozu, biber püresi ve çekirdek kaplaması artık kendi reçetesiyle gelir. [Kabul kaydı](docs/v191-kabul.md)

## ChemLab Pro v190 · Kendi fabrikanıza göre hesap ve müşteri talebi denemeleri

Cümledeki renk gücü (“%8 kurkumin WS”, “6 CWD”, “12 CU”) ilk reçetede tutturulur. Kendi ham maddenizin gücü, kurutucunuzun toplaması ve kolonunuzun kazanımı bir kez yazılınca bütün hesaplar onlara göre yapılır. On dört ürün ailesinden ikişer müşteri talebi hazır gelir. [Kabul kaydı](docs/v190-kabul.md)

## ChemLab Pro v189 · Güç hedefli reçeteler, aroma ve renk laboratuvarı

[Stüdyo](docs/studyo-v185.md) · [Mimari](docs/mimari-v180.md) · [Kabul kaydı](docs/v189-kabul.md)

Reçeteler istenen renk gücüne göre kurulur: kendi ham maddenizin gücünü yazın, tartım, doz ve kontrol tarifi değişsin. Renk laboratuvarı farkın tonda mı güçte mi olduğunu bulur, hangi lottan kaç kilo koyacağınızı hesaplar. Aroma verici tasarımı da eklendi.

Renk ve hammadde rehberi: her pigment hangi formda ve üründe çalışır, neden çalışmaz, yerine ne konur. Reçetenin başında isteğinizin cevabı yazar.

Renklendirici reçetesini laboratuvardan satışa götüren tek akış: sıradaki iş, ölçüm değerlendirmesi, formül düzeltme, üretim ve satış kararı, lot defteri. Aynı akış Claude sohbetinde `urun_dosyasi` aracıyla yürür.

## ChemLab Pro v185 · Fabrika masası

[Stüdyo](docs/studyo-v185.md) · [Mimari](docs/mimari-v180.md) · [Kabul kaydı](docs/v185-kabul.md)

Müşteriye ürün önerme, spektrofotometre ve Hunter Lab ile tek renk kararı, E150a–d karamel hesabı, kalite planı, analiz sertifikası, ihracat kontrolü ve kısa dersler tek bölümde. Senaryolu kılavuz uygulamada `/kilavuz` adresinde.

## ChemLab Pro v184 · Tek kutulu danışman ve uzman ekibi

[Stüdyo](docs/studyo-v185.md) · [Mimari](docs/mimari-v180.md) · [Kabul kaydı](docs/v184-kabul.md)

Ne istediğinizi bir cümleyle yazın. Uygulama renk, çeşni, parlatıcı, sos, ekstraksiyon ve üretim sorunlarını ayırt eder, tartımlı reçeteyi ve yapılışı verir. Yapay zekâ açıksa Claude tasarlar, ChatGPT denetler, yerel kurallar son sözü söyler.

## ChemLab Pro v183 · Tasarım motoru ve bilimsel dayanak

[Stüdyo](docs/studyo-v185.md) · [Mimari](docs/mimari-v180.md) · [Kabul kaydı](docs/v183-kabul.md)

Her pigment kendi taşıyıcısı, pH’ı, işlem adımı ve ürün dozuyla tasarlanır. Aynı hedef için farklı ürünler önerilir, seçenekler yayımlanmış bulgulara bağlanır. Claude ve ChatGPT boş sayfadan reçete kurabilir, cihazdaki kurallar kabul veya reddeder.

## ChemLab Pro v182 · Çift motor, canlı masa, sade menü

[Mimari](docs/mimari-v180.md) · [Kabul kaydı](docs/v182-kabul.md)

Danışman her talebe birkaç seçenek verir: farklı pigmentler, mümkünse E-kodsuz, gerektiğinde O/W ve W/O emülsiyon. Her çıktı dört puanlı değerlendirmeden geçer, kırmızı taslak düzeltilir veya elenir. Her hammaddenin görevi ve oranının nedeni anlatılır. Claude ve ChatGPT uygulamaları API anahtarı olmadan ortak masada birbirini denetleyebilir.

## ChemLab Pro v180 · Danışman

[Stüdyo](docs/studyo-v180.md) · [Mimari](docs/mimari-v180.md) · [Windows](docs/windows-v180.md) · [Kabul kaydı](docs/v180-kabul.md)

Bir cümle yazın veya boş bırakın. Danışman renklendirici, çeşni, parlatıcı ve ekstraksiyon için dengeli deneme reçeteleri, adımlar, riskler ve 10 uzman kuralının denetimini verir, sekmeleri doldurur. Muadil hammadde, kendi fiyatınızla maliyet, yazdırılabilir üretim föyü ve deneme günlüğü cihazda çalışır. İsteğe bağlı tek çağrılık OpenAI sorusu, varsayılan olarak kapalı Claude incelemesi ve anahtarsız `/mcp` bağlayıcısı vardır. v181 ortak uzman masasında Claude önerir, ChatGPT denetler, hesap motoru sınar. [v181 kabul kaydı](docs/v181-kabul.md)

## ChemLab Pro v179 · Ticari girdi, hedef ürün ve sektör bülteni

[Stüdyo](docs/studyo-v179.md) · [Windows](docs/windows-v179.md) · [Kabul kaydı](docs/v179-kabul.md)

“Siyah havuç ekstrakt tozu ile sıvı renklendirici üret” yazın. Tartılan hammadde ve istenen ürün ayrı gösterilir. Belirsiz veya çelişkili form model çağrısından önce durur. **Sektör nöbeti** açık geri çağırma, uyarı, mevzuat ve haber kayıtlarından günlük bülten hazırlar ve model çağrısı yapmaz.

## ChemLab Pro v178 · Son üründe doz denetimi

[Stüdyo](docs/studyo-v178.md) · [Windows](docs/windows-v178.md) · [Başlangıç bulgusu](docs/v178-baslangic.md)

Talebe “uygulama dozu 800 mg/kg” ekleyin. Hedef, son ürün bazında %0,08 k/k olarak önizlenir. Uzmanların aynı aşama ve birim için önerdiği ortak sınırın dışına çıkan seriler nedenleriyle gösterilir. Yerel hesaplar bağlantısız çalışır.

## ChemLab Pro v177 · Windows kişisel planı

[Stüdyo](docs/studyo-v177.md) · [Windows](docs/windows-v177.md) · [v176 canlı denetimi](docs/v176-canli.md)

Kişisel plan yanıtı kesildiğinde **OpenAI · Görev ve kullanım** ekranından duruş nedenini inceleyin. Planın geçici olarak yanıt verememesi, izin iptali ve kota sınırı ayrı gösterilir. Kota yenilenme zamanı ve ücret tahmin edilmez. Yerel araçlar açık kalır.

## ChemLab Pro v176 · Talepteki kısıtlar

[Stüdyo](docs/studyo-v176.md) · [Windows](docs/windows-v176.md) · [Yayın ve geri dönüş](docs/release.md)

“Siyah havuç olmasın, Spirulina sprey kurutma” yazıp **Hariç tutulanlar** bölümünü kontrol edin. Kısıtlar, yerel pilot ve uzman incelemesinde görünür. “Maltodekstrin istemiyorum” yazdığınızda bu bileşeni içeren reçete elenir. Tüm seçenekler elenirse formül zorlanmaz. İçerik ve etiket doğrulaması için ürün belgelerini inceleyin.

## ChemLab Pro v175 · Uzman incelemesi

[Stüdyo](docs/studyo-v175.md) · [Windows](docs/windows-v175.md) · [Sürüm ve geri dönüş](docs/release.md)

Pilotun teknik ayrıntılarından **Öneri** veya **Proses** bölümüne girin. **Sonraki adım ve OpenAI incelemesi** içinde teknik kapsamı okuyun. İlk görünüm yereldir. Önizleme ile görev sayısını ve terimleri kontrol edin. Model için ayrı onay gerekir. Özel formülleri, ölçümleri ve parti büyüklüğünü bu inceleme paylaşmaz.

## ChemLab Pro v174 · Reçete sayımı

Stüdyo → Laboratuvar, teknik hafıza ve diğer araçlar → Reçete sayımı. Dosyaları seçin veya şifreli kasayı açın. Aynı ad ve yüzde bileşimlerini, satır sırasını ve oran farklarını yerel olarak inceleyin. Kaynak dosyalar değişmez. [Kılavuz](docs/studyo-v174.md) · [Kurulum](docs/windows-v174.md) · [Teknik inceleme](docs/v174-baslangic.md)

## ChemLab Pro v173 · Görevden önce OpenAI kullanımını inceleyin

Stüdyodaki **OpenAI · Görev ve kullanım** paneli fikir ve proses incelemesi, ürün tasarımı ve revizyonun çağrı tavanını gösterir. Paneli açınca yalnız uygulamanın kendi sayacı okunur. Windows kişisel planında **Plan modelini doğrula** seçeneği model kataloğunu kontrol eder. Erişim ve ücretli işlem onayı ayrıdır. [Kullanım](docs/studyo-v173.md) · [Windows kurulumu](docs/windows-v173.md) · [Başlangıç](docs/v173-baslangic.md)

## ChemLab Pro v172 · Uzman önerilerinin sonuçları

[Kılavuz](docs/studyo-v172.md) · [Windows](docs/windows-v172.md) · [Yayın ve geri dönüş](docs/release.md)

**Deney hafızası → Uzman önerilerinin sonuçları** bölümünde numuneyi arayın. Hangi önerinin denendiğini, kaynak metnini, ölçümü, sınırları ve varsa tekrarları birlikte inceleyin. Aynı pilotun deney kartında **Aynı planla yeni numune** önceki planı çevrimdışı seçer. Her yeni ölçümü ayrı girin. Açık sapma varsa önce sapma incelemesini tamamlayın.

## ChemLab Pro v171 · Aşama danışmanı

[Kılavuz](docs/studyo-v171.md) · [Windows](docs/windows-v171.md) · [Yayın ve geri dönüş](docs/release.md)

Pilotun teknik ayrıntılarında **Sonraki adım ve OpenAI incelemesi** bölümünü açın. Yedi aşamanın yerel kontrolleri bağlantısız çalışır. **Uzman kapsamını önizle** ile paylaşılacak teknik hedefleri ve model çağrısı üst sınırını inceleyin. Bu yol kişisel ChatGPT veya ayrıca yetkilendirilmiş API oturumu gerektirir. Kaynak bölümünü kontrol ettikten sonra **Deney planına al** öneriyi incelenen adaya taşır. Mevcut ölçümler değiştirilmez.

## ChemLab Pro v170 · Deneyleri projeleriyle taşıma

[Kılavuz](docs/studyo-v170.md) · [Windows](docs/windows-v170.md) · [Yayın ve geri dönüş](docs/release.md)

**Deney hafızası → Deneyleri projeleriyle yedekle** ile tüm tesis defterini ve karşı deneylere dayanak olan kurutma projelerini tek şifreli .clpb dosyasına alın. Yeni tarayıcıda aynı bölümden dosyayı inceleyip onaylayın. **Karşı deney sonuçları → Kurutma kaydını aç** seçili ölçüme gider. Bu işlem yalnız cihazınızda yapılır. Dosya fiyatlar ve lotlar içerebilir. İlgisiz projeler ve özel reçete arşivi bu dosyaya dahil değildir.

## ChemLab Pro v169 · Karşı deney sonuçları

[Kılavuz](docs/studyo-v169.md) · [Windows](docs/windows-v169.md) · [Yayın ve geri dönüş](docs/release.md)

Yeni bir karşı deney için **Deney sonucu ve performans** bölümündeki açık ölçümden ilerleyin. OpenAI incelemesini seçip öneriyi pilot planına aktardıktan sonra yeni numuneyi ve deney yorumunu girin. Önce aralıkları karşılaştırın. Kaydettiğiniz deney **Deney hafızası** içinde iki hipotez ve kendi yorumunuzla birlikte görünür. Sonuçları tekrar okumak için bağlantı gerekmez.

## ChemLab Pro v168 · Ölçümden karşı deneye

[Kılavuz](docs/studyo-v168.md) · [Windows](docs/windows-v168.md) · [Geri dönüş](docs/release.md)

**Deney sonucu ve performans** bölümünde bu sürüme ait açık ölçümü veya **Kurutma dengesi** bölümünde kaydedilmiş denemeyi açın. Yerel kontrolü okuyun. İsterseniz yalnız sabit teknik başlıklarla OpenAI incelemesini önizleyin. **Deneyi pilot planına aktar** öneriyi doğru reçetenin deney listesine ekler. Sonuç ve kabul sınırı kullanıcıya aittir.

## ChemLab Pro v167 · Kurutma numuneleri

[Kılavuz](docs/studyo-v167.md) · [Windows](docs/windows-v167.md) · [Geri dönüş](docs/release.md)

**Kurutma dengesi → Numuneye kaydet ve geçmişi aç** bölümünden deneme kodunu, numune ve yöntem bilgilerini girin. İlk ölçümde takip projesi otomatik açılır. Sonraki denemeleri aynı numuneye veya yeni bir lota bağlayabilirsiniz. Kayıt onay ister. Şifreli CLP yedeğinde operatör ölçümleri ve tartım satırları bulunur.

## ChemLab Pro v166 · Kurutma dengesi

[Kılavuz](docs/studyo-v166.md) · [Windows](docs/windows-v166.md) · [Geri dönüş](docs/release.md)

**Spirulina sprey kurutma 250 kg** yazıp **Çevrimdışı pilot oluştur** seçin. Reçete kartındaki **Kurutma dengesi** bölümünde teorik tozu ve tartım satırlarını inceleyin. Gerçek bir pilotu karşılaştırmak için besleme kütlesi, kuru maddesi, toplanan toz ve son nemi girin. **Plan ve ölçümleri indir** ile yerel karşılaştırmayı saklayın. Ölçümler geçicidir.

## ChemLab Pro v165 · Uzman önerisinden ölçüme

[Kılavuz](docs/studyo-v165.md) · [Windows](docs/windows-v165.md) · [Geri dönüş](docs/release.md)

Her seçili teknik rolün ilk bulgusu denetçi ve koordinatörün önüne gelir. Uzman kontrolü tamamlanan bir pilotta **Deney sonucu ve performans → Uzmanların deney önerileri** yolunu açın. Gerekçeyi okuyun, deneyi plana aktarın ve kendi ölçümünüzü girin. Aynı proje sürümüne ve pilot koşullarına bağlı ölçümler ilgili öneride görünür. Kaynaklar ve model görüşleri laboratuvar onayı sağlamaz.

## ChemLab Pro v164 · Kişisel uzman oturumu

[Windows kurulumu](docs/windows-v164.md) · [Kullanım](docs/studyo-v164.md) · [Geri dönüş](docs/release.md)

Windows paketinde çevrimdışı **Baslat.cmd**, kişisel kullanım izni için **desktop/ChatGPT.cmd** ve ayrıca bütçesi onaylanmış API için **desktop/OpenAI.cmd** bulunur. Kişisel başlatıcı yalnız bu bilgisayarda, ayrı bir profilde çalışır. Resmî giriş, ayrı plan izni, erişilebilir model ve çağrı sınırı gerekir. Fazladan kredi tüketimi kapalı olduğunu doğrulayamıyorsanız çevrimdışı çalışın. Paylaşılan site kişisel planı kullanmaz.

## ChemLab Pro v163 · Stok, cihaz ve maliyet

[Kılavuz](docs/studyo-v163.md) · [Windows](docs/windows-v163.md) · [Geri dönüş](docs/release.md)

**Fikir geliştir** veya **Ürün tasarla** ekranında seçilebilir pilotlar için **Stok, cihaz ve maliyeti karşılaştır** bölümünü açın. Ortak girdilere stok ve fiyatı bir kez yazın. Her aday için farklı satılabilir çıkış, talep, gider ve yatırım senaryolarını inceleyin. Bilgiler yalnız açık görünümde tutulur.

## ChemLab Pro v162 · Arşiv karşılaştırması

[Kılavuz](docs/studyo-v162.md) · [Windows](docs/windows-v162.md) · [Geri dönüş](docs/release.md)

**Laboratuvar, teknik hafıza ve diğer araçlar → Arşivi denetle** ekranında yerel tarama ile karşılaştırma özetlerini birlikte açabilirsiniz. Sayfa farklarını ve inceleme sırasını kontrol edin. Windows aracında özel envanter yalnız yerel işlem için kullanılır. Tarayıcıya sadece sayım özetini verin.

## ChemLab Pro v161 · Uzman incelemesi

[Kullanım](docs/studyo-v161.md) · [Windows](docs/windows-v161.md) · [Geri dönüş](docs/release.md)

**Panel ve rol dökümü** tasarım, proses, denetim ve koordinasyon aşamalarını ayrı gösterir. Duruş veya sonuçlanmamış teknik karar varsa yeni pilot oluşturulmaz. Kayıtlı pilotu incelemek için **Önceki çalışmaya dön** seçeneğini kullanın. Kesilmiş çalışma notları için aynı oturumda **Bu cihazdaki ara sonuçları aç** seçeneğini kullanın.

## ChemLab Pro v160 · Proses hedefleri

[Kullanım](docs/studyo-v160.md) · [Windows](docs/windows-v160.md) · [Geri dönüş](docs/release.md)

Ana ekranda talebin altındaki hedefleri kontrol edin. Örneğin “Dondurma −18 °C, 2 dk 30 sn, parti 0,25 ton” için −18 °C, 150 sn ve 250 kg görünür. Aralık veya birbiriyle çelişen hedef varsa her aşamayı ayrı inceleyin. Yazarken model çağrılmaz.

## ChemLab Pro v159 · Bağlantı kesilince

[Kullanım](docs/studyo-v159.md) · [Windows](docs/windows-v159.md) · [Geri dönüş](docs/release.md)

Sayfayı aynı oturumda yenileyin. **Bu cihazdaki ara sonuçları aç** ile kaydedilebilen uzman notlarını arayın. **Yarım kalan raporu getir** sunucudaki durumunu sorgular. Yeni ücretli işlem için ayrıca onay gerekir. Teknik duruşu yetkili kişi incelemelidir.

## ChemLab Pro v158 · Kaynak inceleme

[Kullanım](docs/studyo-v158.md) · [Windows kurulumu](docs/windows-v158.md) · [Sürüm ve geri dönüş](docs/release.md)

Fikir kartındaki kaynak satırını açın. Uzman bulgusu ve üretim notu için gösterilen metni, yöntem ve deney koşullarını ayrı inceleyin. Bir metnin seçilmesi teknik onay sağlamaz. Ücretli API kurulumu isteğe bağlıdır.


**Stüdyo v157** · [Windows paketi](docs/windows-v157.md) · [Kullanım kılavuzu](docs/studyo-v157.md) · [Uzman panelleri](docs/specialist-agents.md) · [Kurulum ve yayın kontrolü](docs/release.md) · [Önceki kabul kaydı](docs/v156-kabul.md)

Windows için **Baslat.cmd** çevrimdışı açılır. İsteğe bağlı **desktop/OpenAI.cmd** mevcut ücretli API erişimi ve açık onay gerektirir. Windows penceresinde model, çağrı sınırı ve maskelenen geçici anahtar girilir. Model çağrıları ayrıca önizlenir. ChatGPT aboneliği bağlanmaz. Anahtarınızı tarayıcıya, sohbete, projeye veya yapılandırma dosyasına yazmayın.

**Deney sonucu ve performans → Lot referansları** ile aynı lot ve sürümde iki ayrı ilk ölçümü belgeyle inceleyin. Eşleşen bir pilotta farklı lotu karşılaştırın. Hedef içinde kalsa bile referanstan ayrılan sonuçlar gösterilir. Kararı **Deney hafızası** içinde geri çekebilirsiniz.

**Deney sonucu ve performans → Ölçüm öncesi tahmin** ile beklediğiniz değeri kaydedin. **Deney hafızası → Tahmin ve ölçüm** içinde numuneyi bulun. Ölçümün hedefe uyumu ile tahminin hatası ayrı gösterilir. İlk sonuç ve karşılaştırma kaydı şifreli tesis yedeğinde korunur.

**Uzman çalışma sırası** ile yetkili OpenAI işinde tasarım ve proses incelemesini birlikte başlatabilirsiniz. İlk iki çağrı da ücret doğurabilir. Denetçi iki yanıtı bekler. Varsayılan sıralı çalışma korunur.

**Excel arşivi aç → Hammadde işlevlerini incele** ile seçilen satırlardaki işlevleri belgeye göre işaretleyin. Kararları cihaz kasasına şifreli kaydedin. Kaynak, oranlar ve dış sağlayıcı kontrolleri korunur.

**Deney tasarla** ile reçeteye bağlı hız ve süre denemelerini planlayın. Renk farkı ve net verimi birlikte izleyin. On bir ölçümden sonra tahmin haritasını ve varsa bağımsız doğrulama adayını inceleyin. Yerel hesaplama için API gerekmez.

**OpenAI bağlantısı ve kullanım durumu** bölümünden harcama, yetki ve hız sorunlarını ayırt edin. Katalog sorgusu model çalıştırmaz. Ayrı onaylı tek yanıt kontrolü mevcut API üzerinden ücret doğurabilir. Eski çalışmayı yeniden başlatmaz. [Kontrol sınırları ve kurulum](docs/release.md) ile [resmî hata açıklamalarını](https://developers.openai.com/api/docs/guides/error-codes) inceleyin.

**Karşı inceleme** ile ürün veya fikir çalışmasında bir bulguyu açın. Denetçi ve koordinatörün ayrı değerlendirmelerini, açık soruları ve önerilen deneyleri karşılaştırın. Yetkili OpenAI erişimi gerekir. Eksik karşı incelemede ek tasarım veya sentez çağrısı yapılmaz. Yerel hesaplar erişimden bağımsızdır.

**Parti düzeltme** ile kapalı partinin son ölçümünü alın veya manuel başlayın. Renk gücü, birleşik Brix ve güç, su dengesi, ölçülmüş titrasyon ve CIELAB karşılaştırması aynı incelemededir. Ana kutuda **Sorun çöz** üzerinden “Spesifikasyon dışı parti için otomatik paçal” yazdığınızda mevcut çalışma için yerel inceleme açılabilir. Güvenlik veya yasal uygunluk belirsizse partiyi ayırın. Hiçbir taslak serbest bırakma kararı vermez.

**Proses eğrisini izle** ile reçeteden kesikli parti takibine geçin. Zaman, renk gücü, Brix, sıcaklık, pH ve nemi elle veya CSV ile girin. Kalan süre, tahmin hatası ve karşılaştırılabilir geçmiş partiler aynı ekrandadır. Ara ölçümleri saklayıp aynı cihazda devam edin. Şifreli tesis yedeği alın. Bu hesap otomatik ekipman kontrolü sağlamaz.

**Deney hafızası** üzerinden sınır dışı bir pilot sonucunu bulun. Yeni numunenin yöntem ve sınırlarını ilk deneyden alın. Yapılan kontrolü, ölçümü ve belirsizliği kaydedin. Aralık içi tekrar ayrıca inceleme gerektirir. Açık sapmalı aday otomatik öneriden çıkar. Ölçüm, karar ve yeniden açılan inceleme şifreli tesis yedeğine dahildir.

**Excel arşivi aç** ile bir klasörü veya birden çok .xlsx dosyasını cihazda inceleyin. Yüzde dengesi, işlev profili ve inceleme gerektiren girdileri karşılaştırın. Belleğe aldıktan sonra stüdyoda yerel pilotu açın. Teknik ayrıntılarda en yakın tablolar görünür. **Şifreli cihaz kasası** üzerinden .clav yedeğini ayrı bir profilde doğrulayabilirsiniz. Bu yol dış modele, sunucuya veya üretim kaydına özel içerik aktarmaz.

**Kesilen uzman incelemesi** için önce raporu getirin. Sunucuda uygun kayıt varsa tamamlanmış araştırma ve panel yanıtları korunur. Eksik aşamayı başlatma ek API kullanımı getirebilir. Devam seçeneği tek onaylı girişimle sınırlıdır. Kota ve kimlik hatasında sunulmaz. Açık notlarla yerel pilota geçmek model gerektirmez.

**Renk eşitle** ile bir ila üç ayrı pigment denemesinden başlayın. Tam bir pilot reçetede **Teknik ayrıntılar → Seç ve renk tonu ayarla** yoluyla mevcut tartımları yükleyin. Haricî model gerekmiyor. Bağımsız kontrol ve ayrı pilot ölçümü, tahmini ve gerçek renk farkını karşılaştırır. Kontrol öncesinde yalnız hipotez gösterilir. Reçete otomatik değiştirilmez.

**Fikir geliştir** üzerinde eşleşen bir fikir kartından yerel reçete, proses ve kalite planını birlikte açın. Erişilebilir uzman incelemesinde model çağrısından önce beklenen kapsamı kontrol edin. Çakışan sınırlar tasarımı durdurur. **Deney sonucu ve performans** ölçüm belirsizliğini de dikkate alır. Kişisel plan bağlantısı veya ücretsiz API hakkı varsayılmaz.

Tartılabilir bir reçete kartından **Cihaz ve lot kontrolü** ile kapasiteyi, eşit şarjları ve ölçülü debiden süreyi inceleyin. İki COA kaydını karşılaştırın. Belgeli sınırlar içindeki lot değişimini ayrı bir pilot olarak saklayın. Bu yerel akış dış model çağırmaz. **Sürüm geçmişi ve yedek** ile .clpf dosyası alın. Proje ve arşiv için ayrıca yedek gerekir.

Ana hizmette model sağlayıcısı OpenAI. Diğer sağlayıcılara ait eski belgeler ve sentetik uyumluluk testleri bu dağıtımın yetkilerini göstermez. Yerel analizler ağsız kullanılabilir. Günlük yayın takibi isteğe bağlıdır.

ChemLab PRO; gıda renklendiricileri, doğal pigment preparatları, çeşni/sos reçeteleri, bitkisel ekstraksiyon, proses/CCP, kalite kontrol/spektro ve teknik satış alanlarını tek bir AI destekli çalışma alanında birleştirir.

## Entegre çalışma alanları

- Dashboard: aktif proje, yerel kayıt ve yapılandırılmış AI sağlayıcı özeti; canlı API çağrısı/ kota kanıtı olarak sunulmaz.
- Satış ve müşteri uygulama eşleştirme
- Yeni ürün tasarımı ve pH senaryoları
- Ar-Ge formülasyon: gerçek WS/OS, suda dağılabilir, misel, O/W, W/O, sıvı ve toz preparatlar
- Toz çeşni ve sos: tam reçete, alternatifler, proses, yeniden hazırlama ve toz performansı
- Üretim/proses, spray-dryer kütle dengesi, CCP ve kalite kontrol
- Bitkisel ekstraksiyon: hammadde hazırlama, solvent, ekstraksiyon, ayırma, filtrasyon, konsantrasyon, solvent geri kazanımı, standardizasyon ve kurutma
- Pigment/yardımcı madde kataloğu, mevzuat kontrol başlıkları ve kurumsal raporlama

Kayıtlı Ar-Ge formülleri mevcut aşamada tarayıcıya özeldir. Aynı reçete adı ve moduyla tekrar kayıt yeni bir sürüm oluşturur; önceki anlık görüntü silinmez ve yedekle taşınabilir. Formülasyon kütüphanesinden 100 kayda kadar JSON yedeği indirilebilir; yedekler birleştirilebilir veya açık kullanıcı onayıyla mevcut yerel kütüphanenin yerini alabilir. Düzenlenebilir hammadde kütüphanesi de ticari form, kuru madde, aktif bileşen, renk gücü ve çözünürlük bilgisini ayrı tutarak aynı tarayıcıda saklar. Seçilen hammaddelerin teknik alanları AI bağlamına girer; kullanıcı teknik nota müşteri, tedarikçi, fiyat veya şirket reçetesi bilgisi eklememelidir. Bu kütüphaneler cihazlar arasında otomatik eşitlenmez.

İlk kurulumda kullanıcı tarafından verilen siyah havuç (sıvı 12, toz 90), pancar (sıvı 5, toz 6) ve paprika oleoresin (100.000 CU) referansları listelenir. Bunlar doğrulanmış spesifikasyon değildir; metot, birim, ticari preparat ve CoA ile kontrol edilmelidir.

Katalogda varsayılan satın alma fiyatı veya E1% gücü yoktur. Ar-Ge maliyet tablosuna girilen USD/kg fiyatlar sadece bu tarayıcıda tutulur ve AI istek bağlamına eklenmez. Satış maliyeti tedarikçi fiyatı sağlanmadıkça hesaplanamaz.

## Evrensel ürün brief'i

Her sekmede erişilen **Ortak Ürün Bağlamı** ürün adı, matris, baz/faz, çözünürlük, preparat formu, hedef renk/alt ton, pH aralığı, sıcaklık, batch, kullanım dozu, ekipman, müşteri, pazar, diyet/etiket, alerjen, maliyet ve serbest teknik brief'i taşır.

Spektrofotometre alanında numune kütlesi, hazırlama hacmi, çözücü, ek seyreltme, ölçüm dalga boyu, blank absorbansı ve küvet optik yolu girilir. E1% hesabı blank-düzeltilmiş absorbansı, 1 cm yol ve %1 numune konsantrasyonuna normalize eder; cihazın doğrulanmış absorbans doğrusal aralığı ayrıca kontrol edilmelidir. Listelenen pigment dalga boyları yalnızca yöntem-bağımlı referanslardır; numune formu, hazırlığı, solvent, cihaz ve hedef analitle doğrulanmalıdır. Paprika ASTA çıktısı metoda bağlı bir tahmindir. Blue/Brown Index için evrensel bir formül varsayılmaz; kullanıcı kendi metot ifadesini girer. Hesaplayıcı yalnız desteklenen absorbans değişkenleri ve temel işlemleri uygular; gerekli okuma yoksa sonuç üretmez. Renk karşılaştırma modülü CIE L*a*b* ile ΔE*ab 1976 hesaplar; Hunter Lab değerlerini aynı sistemmiş gibi karıştırmayın.

Spray Dryer kütle dengesi, besleme suyu/kuru maddesi ve hedef toz neminden teorik toz miktarını hesaplar. Ekstrakt ve taşıyıcı kuru madde kütleleri birlikte verilirse taşıyıcı/ekstrakt oranı gösterilir; bileşim alanları boşsa oran tahmin edilmez. Renk potensi hesabındaki E1% girdisi, aynı metotla ölçülmüş besleme numunesinin olduğu haliyle değerini ifade etmelidir; aktif pigment veya kuru madde bazıyla karıştırılmamalıdır.

pH dozaj aracı yalnızca aynı ürün matriksinde ölçülen titrasyon katsayısını kullanır. Batch gramı hesaplanır; stok yoğunluğu CoA’dan girildiğinde mL tahmini gösterilir. Teorik doz laboratuvar titrasyonu ve kademeli pilot doğrulamasının yerini almaz.

Kalite Kontrol sekmesindeki gıda güvenliği hazırlık panosu; tehlike analizi, tedarikçi, izlenebilirlik, alerjen, kalibrasyon ve benzeri iç kanıt başlıklarını sorumlu/tarih/not alanlarıyla izler. Kayıtlar tarayıcıda saklanır ve JSON dışa aktarılır; AI bağlamına veya şirket arşivine gönderilmez. Bu genel pano BRCGS/ISO madde eşlemesi, mevzuat uygunluğu veya sertifika kararı değildir. Güncel resmî yayın ve pozisyon notlarını [BRCGS Food Safety](https://www.brcgs.com/our-standards/food-safety) ve [ISO 22000](https://www.iso.org/standard/22000) kaynaklarından kontrol edin.

AI yapılandırılmış ürün taslağıyla boş alanları otomatik doldurur; kullanıcının girdiği değerleri ezmez. Tüm alanlar düzenlenebilir. Bağlam tarayıcıda saklanır; kullanıcı bağlam revizyonu oluşturabilir ve önceki revizyona dönebilir. Sekmeler arası proje aktarımı da sürümlenir ve geri alınabilir.

## AI, literatür ve teknik denetim

- AI, aktif sekme ve evrensel brief'i birlikte kullanır; pH senaryosu, çeşni/sos, ekstraksiyon ve proses gibi ek aksiyonlar doğru çalışma moduna yönlendirilir.
- Açık erişim literatür araması OpenAlex üzerinden yapılır; yayın bilgileri ve DOI/URL bağlantıları uygulamada gösterilir.
- Reçetelerde yüzde kütle dengesi, pigment/matris uyumu ve yapılandırılmış alanlar kontrol edilir.
- Çoklu sağlayıcı modunda ikinci AI sağlayıcısı teknik hakemlik yapar; tek sağlayıcı modunda aynı sağlayıcı ek öz-denetim çağrısı yapar.
- Çeşni/sos için ekonomik, yüksek performans ve temiz etiket odaklı teknik gerekçeye göre en çok dört reçete alternatifi; hammadde fonksiyonu, ikame seçenekleri, proses parametreleri, stabilite ve ambalaj önerileri üretilir.
- Ekstraksiyon planında proses alternatifleri, kütle dengesi, ekipman seçim temeli ve pilot doğrulama planı bulunur.

## Yerel doğrulama ve gizlilik

Node 24 ile `npm ci --ignore-scripts`, ardından `npm test`, `npm run check:release` ve `npm start` çalıştırın. [Yayın öncesi denetim](docs/release.md) sayfasını izleyin. İsteğe bağlı tarayıcı kontrolü için playwright-core paketini npm install --no-save playwright-core ile yerel olarak kurun. Edge yüklüyken node scripts/browser-check.cjs çalıştırın. Başka bir Chromium yürütülebilir dosyası için BROWSER_PATH belirleyin. Bu kontrol dış istekleri engeller.

Arşiv yalnız sayımları ve en az üç sonuçta ortak genel terimleri gösterir. AI tarafına yalnız tanınan teknik kavramlar ve izin verilen sayısal proje alanları iletilir. Serbest metindeki özel ayrıntılar kaybolabilir. Yerel mühendislik seçeneği model çağırmaz. Varsayılan sağlayıcı Gemini'dir. Ücretsiz kullanım hesap ve kota doğrulaması gerektirir. Canlı deneme betiği için CHEMLAB_SMOKE_PROVIDER açıkça seçilmelidir. Ek senaryolar CHEMLAB_EXTENDED_SMOKE ayarına bağlıdır.

[Proje durumu](PROJECT_STATE.md) · [Kabul kontrolü](TEST_MATRIX.md)

## AI sağlayıcıları ve API anahtarları

Desteklenen sağlayıcılar:
- Gemini için sunucuda `GEMINI_API_KEY` ve `GEMINI_MODEL` ile birlikte üç doğrulama ayarı gerekir. [AI Studio](https://aistudio.google.com/rate-limit) üzerinden projenin ücretsiz olduğunu ve seçilen modelin [ücretsiz kullanım koşullarını](https://ai.google.dev/gemini-api/docs/pricing) doğrulayın. Bu doğrulamadan sonra `CHEMLAB_GEMINI_FREE_MODEL` değerini kullanılan tam model adına ayarlayın. Modele ayrılan istek tavanlarını `CHEMLAB_GEMINI_RPM` ve `CHEMLAB_GEMINI_RPD` ile pozitif tamsayı olarak girin. Eksik ayar veya model değişikliğinde çağrı kapanır. Önceki sürümde yalnız anahtarla çalışan kurulumlar da bu ayarları gerektirir.
- OpenAI Responses API — `OPENAI_API_KEY`, `OPENAI_MODEL` ve ayrıca `CHEMLAB_OPENAI_ENABLED=true` gerekir. Varsayılan kapalıdır. Ücret ve hesap yetkisi onaylanmadan açmayın. Codex aboneliği API kotası sağlamaz.

- OpenAI etkinleştirilirse `CHEMLAB_OPENAI_RPM` ve `CHEMLAB_OPENAI_RPD` varsayılanı ayrı ayrı 1’dir. İstek sayısı para veya token üst sınırı sağlamaz.

Sınırlar son 60 saniye ve 24 saat boyunca tek sunucu sürecindeki çağrıları kapsar. Bağlantı denemeleri ve başarısız çağrılar da sayılır. Yeniden başlatma, birden çok sunucu veya başka uygulama kullanımında bu sayaçlar toplam proje kullanımını vermez. Sağlayıcının hesap durumunu otomatik okuyamaz. Ücretlendirme kapalı bir Gemini projesi kullanın. Proje veya plan değiştiğinde model teyidini kaldırıp yeniden inceleyin.

Ortak inceleme seçilen iki sağlayıcıya aynı filtrelenmiş girdiyi birer kez gönderir. Sunucu alanları ve kütle dengesini yerel olarak karşılaştırır. Çelişki halinde aktarım kapatılır. Otomatik sağlayıcı değiştirme ve modelle tekrar düzeltme yoktur. Bağlantı testi sabit bir kısa JSON isteği yapar, proje içeriği göndermez. Gemini için ücretsiz kullanım hakkını ilgili projede doğrulayın. Uygulama hesap bakiyesini okuyamaz, kota beklemesi süreçle sınırlıdır.

API anahtarları yalnızca Render Environment Variables gibi sunucu ortamlarında tanımlanır. Uygulama tarayıcıya sağlayıcı anahtarı kaydetmez veya istek başlığıyla göndermez. OpenAI, Responses API üzerinden çağrılır. Ücretli OpenAI anahtarı varsayılan olarak yapılandırılmamıştır ve gerçek API isteği yapılmamıştır.

Render'da sunucu sağlayıcı anahtarlarından biri tanımlıysa AI çağrılarında `CHEMLAB_ACCESS_TOKEN` Bearer anahtarı gerekir. Anahtarlar kaynak koda veya GitHub'a eklenmemelidir. Üretimde AI anahtarı tanımlı olup erişim token'ı yoksa istekler reddedilir. Yetkili `GET /api/ai/usage` uç noktası servis sürecinde başlayan istekleri ve sağlayıcının döndürdüğü giriş/çıkış token sayılarını raporlar; bu sayaçlar yeniden başlatmada sıfırlanır ve kalan sağlayıcı kotasını göstermez. Sağlayıcı HTTP 429 kota yanıtları tekrar denenmez; AI uç noktaları ayrıca süreç içi istek hızı sınırı uygular.

Her sağlayıcı için hesabın desteklediği tam model kimliğini açıkça girin. Model adı boşsa o sağlayıcı çalışmaz. Modelin özellikleri doğrulanmadan zorunlu bir akıl yürütme düzeyi gönderilmez. **API Ayarı** panelindeki durumlar sunucu yapılandırmasını gösterir. İki modelin bağlantı testinde her ikisi de beklenen kısa yanıtı vermelidir.

Yanıt başına yerel üst sınır varsayılan 8192 tokendır. `CHEMLAB_GEMINI_MAX_OUTPUT_TOKENS` için 512–24576, `CHEMLAB_OPENAI_MAX_OUTPUT_TOKENS` için 512–16384 aralığında tam sayı girilebilir. Bunlar uygulamanın kabul ettiği aralıklardır. Modelin kendi sınırlarını ayrıca kontrol edin. Bağlantı denemesi 512 ile sınırlıdır. Bu ayarlar harcama garantisi vermez. Kota beklemesinde tarayıcı aynı sağlayıcıya ve onu içeren ortak incelemeye yeni istek başlatmaz. Bir sonraki çağrıyı kullanıcı başlatır.

## Render kurulumu

1. GitHub deposunu Render Web Service veya Blueprint olarak bağlayın.
2. Kurulum için `npm ci --ignore-scripts` kullanın.
3. Start command: `npm start`
4. Kullanılacak sağlayıcı anahtarlarını ve `CHEMLAB_ACCESS_TOKEN` değerini Render Environment Variables bölümüne ekleyin.
5. `/api/health` servis ve sunucu tarafında yapılandırılmış sağlayıcı durumunu gösterir; yetkili token kullanım sayacı `/api/ai/usage` adresindedir.
6. Uygulamadaki **AI Bağlantısını Test Et** düğmesi, erişim anahtarı ve seçili sağlayıcılarla gerçek bir kısa istek yapar.

### Şirket reçete arşivi bağlantısı

Reçete Arşivi sekmesi mevcut Supabase Edge Function'ına salt okunur arama yapar. `CHEMLAB_ARCHIVE_TOKEN` yalnız Render sunucu ortamında tutulur; tarayıcıya verilmez. Uygulama isteği ayrıca `CHEMLAB_ACCESS_TOKEN` ile doğrular. Arşiv bağlantısı yapılandırılmamışsa AI ve yerel formül araçları çalışmayı sürdürür, arşiv araması açıkça kullanılamaz olarak bildirilir. Arama sonuçları AI'a otomatik gönderilmez. `SUPABASE_URL` için yalnızca ilgili projenin HTTPS adresini kullanın. Adres eksik veya geçersizse ya da iki anahtar aynıysa dış arşiv kapalı kalır.

## Geliştirme ve test

```bash
npm ci --ignore-scripts
npm test
npm run check:release
node --check server.js
```

## Üretim güvenliği

AI çıktıları mühendislik taslağıdır. Gerçek hammadde COA/assay, tedarikçi spesifikasyonu, hedef pazar ve gıda kategorisi mevzuatı, ekipman sınırları, pilot üretim, analitik doğrulama, raf ömrü ve yetkili ürün serbest bırakma kontrolünün yerini almaz. Assay/pilot verisi olmadan ekstraksiyon verimi, kapasite veya ticari doz garanti edilmez.

Uygulama PWA olarak kurulabilir. iPhone'da Safari > Paylaş > Ana Ekrana Ekle yolunu kullanın. Çevrimdışı kabuk yalnızca arayüzü önbelleğe alır; AI ve literatür araması internet gerektirir.

## Ölçüm ve kurutma

Kalite Kontrol ekranında ölçüm uzayını önce seçin. Değiştirdiğinizde farklı koordinatların karışmaması için altı alan temizlenir. Ana absorbansı ve blank değerini ayrı girin. Yardımcı kanallarda her dalga boyunun kendi blank değeri çıkarılmış olmalıdır. Ek seyreltme yoksa DF alanına 1 yazın. COA bir taslaktır.

Proses ekranında su ve toplam kuru maddeyi kg, hedef nemi yaş bazda yüzde olarak girin. Senaryo tahminleri ile toplanan tozdan hesaplanan sonuçlar ayrıdır. Besleme ve ürün potensi aynı yöntem ve olduğu haliyle kütle bazında verilmelidir. Kuru bazda potens oranı ile toplanan toplam renk oranı farklı sonuçlardır.

## Proje masası

Örnek talep olarak “Berrak mor içecek pH 3,4 · 85 °C · 30 sn · parti 250 kg” yazın. Hammadde miktarlarının parti sanılmasını önlemek için toplamın başına parti, batch, üretim veya toplam yazın. Çakışan ölçümleri ayrıntılarda netleştirin. Yerel inceleme yapılırken model çağrısı yapılmaz. Aktarım düğmesi hedef modülü hazırlar. Otomatik inceleme bir pilot kontrol listesi sağlar. Ürün güvenliği ve nihai formül onayı kullanıcıdadır.

API Ayarı üzerinden uygulama erişim anahtarını her yeni sekme oturumunda girin. Önceki kalıcı anahtar temizlenir. Proje, geçmiş ve reçete kayıtları bu cihazdaki tarayıcı profilinde kalır. Paylaşılan profillerde ticari sır girmeyin. Açık literatür sorgusunu proje ayrıntılarından seçebilirsiniz.

## Ticari form ve sürüm karşılaştırma

Formülasyon ekranında A pigmentinin ticari formunu seçin. Başlangıç referanslarında siyah havuç ve pancar formları ayrıdır. Kullanıcının eklediği kayıtların pigment kimliğini ayrıca doğrulayın. Toz modunda taşıyıcıyı açıkça seçin. Sadece hesap yapmak için Proses bölümündeki kurutma aracını kullanabilirsiniz.

Kütüphanede iki yerel sürümü ve A kütle payını seçin. Bu sürümde kaydedilmiş satırlar gerekir. Aynı ana pigment, ticari özellik, taşıyıcı, yardımcı seçimleri ve ekipman koşullarını kontrol edin. Harman ayrı bir sürüm olarak kaydedilir. pH, sıcaklık, renk gücü ve parti büyüklüğü yeniden belirlenmelidir. Yedek yüklerken tüm dosya doğrulanır. Değiştirme işleminde onaydan sonra önceki yerel kayıtların bir kopyası saklanır. Geri getirme düğmesi bu kayıtları birleştirir. İndirilen JSON şifrelenmemiştir, erişimi kısıtlı ortamda saklayın.

## Arşiv ve bağlantısız kullanım

Arşivde “Etkin taleple eşleştir” proje masası alanlarını kullanır. Arama için yalnız sözlükteki genel kavramlar ve eş anlamlıları özel arama işlevine iletilir. Dönen sınırlı örnekler içinde aynı satır içeriği tek sayılır. Sonuçlar bütün arşivin kapsamını göstermez. Benzerlik yüzdesi veya reçete eşdeğerliği hesaplanmaz.

Yerel klasörlerin yapısını denetlemek için PowerShell'de `& .\scripts\archive-audit.ps1 -Folders @('D:\YetkiliKlasor')` çalıştırın. Araç XLSX dosyalarını salt okunur tarar, Excel kilit dosyalarını ayırır ve SHA-256 ile birebir kopyaları sayar. Yalnız yapısal toplamları yazdırır. Formülleri çalıştırmaz ve hücrelerin teknik geçerliliğini denetlemez. Okuma hatası varsa içe aktarmadan önce kaynağı özel ortamda inceleyin.

İlk çevrimiçi açılış sonrasında servis çalışanı kurulduğunda aynı adresteki kök sayfayı bağlantısız kullanabilirsiniz. Sunucu arşivi, literatür ve AI için bağlantı gerekir.

## İşlev ve oran karşılaştırması

Formülasyonda dengeli bir karışım hazırlayın. Reçete Arşivi ekranında karşılaştırmayı işaretleyin ve ürünü arayın. Tarayıcı, adlardan tahmin edilen genel işlevlerin geniş kütle payı aralıklarını uygulama sunucusuna gönderir. Bu profil özel arama işlevine veya model sağlayıcısına iletilmez. Ayrı arama metninde yalnız genel teknik terimler kullanın.

Karşılaştırma eksik veya belirsiz tablolarda sonuç vermez. En az üç bağımsız oran düzeninde işlev kümeleri en az %75 örtüşüyorsa işlev benzerliği gösterilir. Oran eşleşmesi için tüm işlev ve pay aralıkları aynı olmalıdır. Kesin oranlar ve kaynak isimleri paylaşılmaz.

PowerShell 7 ve Node ile `& .\scripts\archive-coverage.ps1 -Folders @('D:\YetkiliKlasor')` yalnız yerel kapsam sayılarını verir. Şema sınırlarını aşan, okunamayan veya uzun sayfalara sahip dosyalar ayrı sayılır. Dosyalar yüklenmez. Formüller çalıştırılmaz.

## Projeler ve Numuneler

1. Proje masasına talebi yazın. **Projeler ve Numuneler** bölümünde anonim proje adı ve isteğe bağlı müşteri rumuzuyla ilk sürümü oluşturun. Serbest metinlerde müşteri adı veya ticari sır kullanmayın.
2. Numune planında talep sürümü, isteğe bağlı yerel reçete sürümü, parti rumuzu, termin, sorumlu ve kabul ölçütünü belirleyin. Ölçümü ayrı bir kayıtla bağlayın. Eski talep sürümünü proje masasına getirmek kayıtlı formülleri değiştirmez.
3. Uygunsuzluğu ilgili numuneye bağlayın. İlk önlemi kaydedin. Kök neden ve doğrulama kanıtını, düzeltici ve önleyici faaliyeti girin. Etkinlik olumsuzsa yeni plan gerekir. Uygunsuzluk takibinin kapanması ürün serbest bırakma kararı vermez.
4. Kurumsal Rapor bölümünde seçili takip projesinin teknik veri sayfası taslağını inceleyin. Altındaki çalışma ekranı özeti ayrı bir bağlama ait olabilir.
5. Proje geçmişi yerel IndexedDB içinde saklanır. Profil erişimini kısıtlayın. **Parolalı yedek** ile en az 12 karakterlik ayrı parola kullanarak .clp dosyası indirin. Başka bir cihazda parolayı girip **Yedekten aç** ile yükleyin. Aynı projenin yalnız önceki geçmişi eksiksiz koruyan yeni sürümü kabul edilir. Eşit veya çakışan sürümler yazılmaz. Yedek sınırı 5000 olay ve 8 MiB. Bu aktarım otomatik eşitleme sağlamaz.
6. Şifreleme yalnız .clp dosyasına uygulanır. Proje özeti ve reçete sürümü kimliği taşınır. Ayrıntılı formül kütüphanesi ayrıca yedeklenir. Tarayıcıdaki yerel kayıtlar ve diğer JSON dışa aktarımları bu parolayla korunmaz.

Kalite panosundaki BRCGS, ISO, FSSC, HACCP, GMP ve GHP seçenekleri ayrı iç kanıt kayıtları tutar. Önceki ortak pano kendi son kayıtlı çerçevesinde kalır. İlgili güncel yayın ve tesis kapsamı doğrulanmalıdır.

## Ölçüm ve stabilite

Kalite Kontrol bölümünde kalibrasyon paneline her satırda bir derişim (mg/L) ve net absorbans çifti girin. Ayırıcı olarak sekme veya noktalı virgül, ondalıkta virgül veya nokta kullanabilirsiniz. Üç veya daha fazla ayrı standart düzeyi gerekir. Referans maddeyi belirtin. Ölçüm koşullarını karşılaştırıp doğruladığınızda aralık içi numune sonucu COA taslağında görünür. R² ve artık standart sapmasını inceleyin. Referans eşdeğerini saf aktif ölçümü olarak kullanmayın.

Projeler ve Numuneler → Stabilite ve renk takibi altında bir numuneye metot, saklama koşulu, 0. gün CIELAB ve isteğe bağlı E1% ölçümü ekleyin. Sonraki günleri aynı yöntem ve koşulla girin. CIELAB koordinatları kalite ekranından alınabilir. Her seri kendi başlangıcına göre ΔE00 ve varsa E1% oranını gösterir. Hızlandırılmış çalışmadan raf ömrü tahmin edilmez.

## Teknik satış maliyeti

Ürün Önerisi bölümünde teknik teklif kartını açın. En fazla üç ticari formu aynı para biriminde karşılaştırın. Doz nihai üründe hedeflenen kütle payıdır. Gerekli preparat = nihai ürün kütlesi × doz kesri / (1 − hazırlama kaybı kesri). Kayıp bilinmiyorsa alanı boş bırakın. Karşılaştırma her aday için kullanıcı aynı uygulamada eşdeğer performansı doğruladığında etkinleşir. Birim fiyatlar teklif ekranından aktarılmaz. Seçim onayıyla proje masasındaki hammadde seçimi, hedef doz ve girilmiş parti miktarı güncellenir.

## Çevrimdışı gıda pilotu

Çeşni ve Sos Reçeteleri bölümünde pilot tipini seçin. Barbekü çeşnisi, tiramisu aromalı kuru karışım, mayonez tipi sos, ketçap tipi sos ve toz içecek için örnek bileşen işlevleri gelir. Ticari formları teknik belgelerle karşılaştırın. Bunlar önerilen başlangıç listeleridir. Yazılım adından ürünün kimyasal bileşimini doğrulayamaz.

Toplam giriş kütlesini kg olarak yazın. Bileşenlerin tümünü aynı birimle girin. Yüzde modunda parti bilinmiyorsa yalnızca oranlar hesaplanır. Ölçülen çıkış isteğe bağlıdır. Toplam farkı bileşen kaybına veya su kaybına otomatik atanmaz.

Proses planını inceleyin. %100 koşulu ve giriş kontrolleri tamamlanınca onay düğmesi ile aktarın. Pilotlar bu tarayıcıdaki son 30 ortak proje hareketi içinde tutulur. Önceki pilotu yeniden düzenlemek için sürümü çalışma alanına kopyalayın. Bu yerel geçmiş proje takip dosyasından ayrıdır, kalıcı tesis kayıt sistemi veya üretim onayı sağlamaz.

## Ekstraksiyon ölçümleri

Bitkisel Ekstraksiyon bölümünde teorik şarj ve pilot ölçümleri ayrı hesaplanır. Aynı parti sınırında yaş besleme ve çözücü karışımı giriş, ekstrakt, yaş posa, distilat ve diğer çıkışlar olarak tanımlanır. İç devridaim ve ara akışları iki kez saymayın. Ölçülmemiş kalemleri boş bırakın. Aynı belirteci kuru giriş ve yaş ürün bazında, aynı çözücüyü şarj ve distilat kütle kesirleriyle karşılaştırın. Harici kuru madde veya başka bir çözücü kaynağı olan proseslerde bu sade model uygun olmayabilir.

Proje kaydı ve yeniden yükleme ölçümleri de kapsar. Geçersiz değerler ve %100 üstündeki geri kazanımlar için kalite aktarımı açık kalır. Pilot ölçek katsayısı yalnızca girdi miktarlarını ölçekler. Akışlar, verim, solvent kalıntısı ve ekipman performansı yeni ölçüm gerektirir.

## Bilimsel kaynak incelemesi

Ürün Masası içindeki literatür seçimi çevrim içi AI değerlendirmelerinde isteğe bağlıdır. Sunucu izin verilen genel kavramları OpenAlex'te arar. Başlık, yıl, DOI veya kayıt bağlantısı ile mevcut özetin sınırlı bölümü sağlayıcıya iletilir. Uygulama aynı aramayı bir saat boyunca süreç içinde yeniden kullanır. Özel arşiv bu taramanın dışındadır. Model atfı ancak sunucunun getirdiği kaynak kimliğiyle eşleştiğinde yapılandırılmış listede görünür. Kaynak kimliğinin eşleşmesi teknik iddiayı kanıtlamaz. Asıl yayını ve yürürlükteki metni inceleyin.

## Ölçümü numuneye bağlama

Kalite Kontrol bölümünde spektrofotometre ölçümünü ve varsa referans eğrisini girin. Projeler ve Numuneler içinde ilgili proje ve numuneyi seçin. Ölçüm / bulgu işleminde **Son spektrofotometre ölçümünü getir** düğmesi mevcut ekran değerlerini düzenlenebilir taslağa kopyalar. Cihazdan doğrudan veri okumaz. Numune, tarih, yöntem, birimler ve sorumluyu doğrulayarak kayda ekleyin. Bu metin kaydı seçili proje raporunda ve şifreli proje yedeğinde tutulur. Asıl cihaz çıktısını ayrıca saklayın.

## Cihazlar arası takip projesi

[Şifreli eşitleme kurulumu, yetkiler ve çakışma yönetimi](docs/project-sync.md). Otomatik eşitleme isteğe bağlıdır. Sunucu depolaması ve kullanıcı yetkileri yapılandırılmadan kapalı kalır.

## Arşiv taraması ve kontrol listesi

Ürün biçimiyle pigment formu farklıysa tek bir pigment adı girin ve **Pigmentin ticari formu** listesinden hammaddeyi seçin. Örneğin “siyah havuç toz içecek” aramasında “Sıvı konsantre” seçimi, ürünün toz olmasına rağmen aynı satırda sıvı konsantre olarak tanımlanmış siyah havucu arar. Otomatik seçim serbest metindeki biçimden etkilenebilir. Bu filtre yalnız dönen sayfalara uygulanır. Sonuç çıkmaması arşivin tamamında kayıt bulunmadığını göstermez.

Sonuçlarda ve onay verdiğiniz iç raporda tarama kapsamını kontrol edin. Form değişikliği eski sonuçları ve paylaşım izinlerini kaldırır. Çevrim içi incelemede aynı pigmenti ve ticari formu soruda da belirtin. Formu farklı bir soruya önceki kontrol listesi eklenmez.

Metin araması genel sayfa eşleşmelerini gösterir. İşlev ve oran kıyası için adı tanınan hammadde terimlerinin tamamı yüzde tablosunda bulunmalıdır. Özet pilot kontrolleri, ilgili işlevlerin aynı tabloda yer aldığı en az üç farklı dengeli örüntüye dayanır. Tarama kodu bir sonuç grubunu tanımlar. Tekil formülün kimliğini, dosya adını veya oranını göstermez. Aynı örüntülerin tekrarı eşiği yükseltmez.

Arşiv bölümünden kontrol cümlelerini iç rapora ekleyebilir veya bir sonraki ilgili çevrim içi AI değerlendirmesinde kullanabilirsiniz. İki seçim de varsayılan kapalıdır. Sunucu 15 dakika geçerli tek kullanımlık izinle yalnız sabit teknik kontrol cümlelerini ekler. Kaynak ham verileri, tarama kodu ve oranlar modele aktarılmaz. Sunucunun yeniden başlatılması veya isteğin farklı çalışan sürece gitmesi durumunda yeniden tarama gerekir.

Yerel `scripts/archive-coverage.ps1` yalnız toplu sayıları üretir. Görünür sayfalar çalışma kitabı ilişkileriyle eşleştirilir. Eksik formül önbelleği, hücre hatası, tablo sınırları ve okunamayan dosyalar ayrı sayılır. Yüzde satırlarının toplamı bağımsız hesaplanır. Analiz Excel formüllerini çalıştırmaz ve çalışma kitabını değiştirmez. Uygun sayfa ve örüntü sayıları doğrulanmış ticari reçete adedi olarak yorumlanmamalıdır.

## Üretime aktarım ve rapor kapsamı

Renklendirici formülünü prosese aktarırken bileşenler, işlevler, oranlar, ticari form ve girilen koşullar o andaki değerleriyle kaydedilir. Sonraki ekran düzenlemeleri aktarılan partiyi değiştirmez. Güncel revizyonu göndermek için yeniden aktarın. Satır fiyatları bu kopyaya girmez.

Gıda pilotu ile ekstraksiyon kendi proses ve kalite adımlarını kullanır. Kurumsal raporda **Etkin çalışma**, **Seçilen numune takip projesi** veya **Renklendirici çalışma alanı** seçilebilir. Takip projesini kayıttan seçtikten sonra rapor kapsamını belirleyin. Kopyalama ve yazdırmada seçimi kontrol edin. Açık laboratuvar ekranı verileri sadece açıkça bağlandığı numunede o numuneye ait ölçüm olarak yorumlanmalıdır.

### Ticari preparatla pilot çalışma

Hammadde bölümünde pigment ailesini ve çözünürlüğü TDS üzerinden kaydedin. Aile atanmayan eski özel kayıtlar korunur ve aile seçildikten sonra ilgili listede görünür. Formülasyonda A ve varsa B için ayrı form seçin. Sulu proseste berrak çözelti koşulunu işaretleyebilirsiniz. Tek fazlı yağ için 5. modu seçin. Bu mod sulu pH girişini temizler. Uyuşmazlık durumunda taslağı saklayabilir ve aktarım uyarılarını inceleyebilirsiniz. Aktarım yalnızca pilot planı hazırlar.

### Emülsiyon denemesi

Proses ekranında iki ön karışımı katkılarıyla birlikte ayrı girin. Toplam giriş ve iç faz kütle oranı otomatik hesaplanır. Sabit kesitli tüpte toplam ve ayrılan tabaka yüksekliklerini, bekleme süresini ve sıcaklığı ekleyin. Proje ölçümünde ilgili numuneyi seçip “Emülsiyon pilotunu getir” ile taslağı kontrol edin. Kayıt için tabakayı tanımlayın ve işlemi onaylayın.

### Numuneye özel renk hedefleri

Numune açarken istenirse ΔE00 üst sınırı ve retansiyon alt sınırı girilir. Her yöntem ve depolama koşulu kendi 0. günüyle karşılaştırılır. Sonuçlar ekranda yuvarlanır. Sınırlar tam hesaplanan değere uygulanır. Eksik başlangıç gücüyle retansiyon kararı verilmez. Numune raporundaki iç hedefler ürün serbest bırakma onayı sağlamaz.

### Yerel arşiv kapsamı

PowerShell 7 ve Node ile `./scripts/archive-coverage.ps1 -Folders $folders` komutuna yetkili klasörlerin dizisini verin. Sonucu özel ortamda tutun. Araç yalnız XLSX okur. `files` ve `uniqueWorkbooks` dosya sayısını, `sheets` ayrıştırılan sayfa sayısını, `eligible` eşleşme eşiğini geçenleri gösterir. `excluded` her dışlanan sayfa için ulaşılan en ileri kontrolü sayar. `roleCoverage` tanınan kütle payının %80 altında olduğunu, `singleRole` iki farklı işlev bulunamadığını gösterir. `unsupportedBase` toplam ve yüzde sütunu eşleşmesinin, `invalidCell` satır değerlerinin incelenmesini gerektirir. `patterns` ticari reçete sayısı olarak kullanılamaz.

### Dağıtım ve bağlantı kontrolü

`node scripts/live-ai-smoke.mjs` için `GITHUB_SHA` tam 40 haneli dağıtım kimliğidir. `CHEMLAB_BASE_URL` hedef HTTPS kök adresini belirler. Erişim anahtarı olmadan denetim yalnızca sağlık ve kullanım uç noktasında yetkilendirmeyi kontrol eder. Anahtarla birlikte `CHEMLAB_SMOKE_PROVIDER` açıkça `gemini` veya `openai` seçilmişse tek kısa deneme yapılır. Bu deneme istek kotası tüketir. `CHEMLAB_EXTENDED_SMOKE=yes` ilave talepler gönderir. Gerçek çağrıları yalnızca hesap ve maliyet onayından sonra kullanın. Yerelde `node --test test/smoke-runner.test.js` sahte sunucu kullanır.

### Ortak raporu uygulama

Yapılandırılmış öneri önce taslak olarak açılır. Proje değerleri değişirse öneriyi yenileyin. Ortak inceleme her iki modelin bileşen oranlarını, kayıtlı proses adımlarını ve teknik hedeflerini karşılaştırır. Farklı yazılmış eş anlamlı açıklamalar da aktarımı durdurabilir. Engellenen rapor uzman incelemesine açıktır. Eşleşen sonuçlar pilot ve mevzuat kontrolünden geçmelidir.

### Matristen prosese aktarım

Proje talebinde ürün matrisini, faz yönünü, ısıl işlem süresini ve varsa berraklık hedefini belirtin. Susuz yağ için tasarım aktarımında pH gerekmez. Ticari form ve yağ taşıyıcısını ayrıca seçin. Berraklık veya emülsiyon yönüyle çelişen seçimlerde proses aktarımı durur. Aktarılan kontrol listesi proses, kalite sorusu ve etkin proje raporuna yansır.

### Tank ve hat ön planı

Proses ekranında sıvı giriş kütlesini elle girin veya aktarılan formülden alın. Yeni aktarımda yoğunluk temizlenir. Gerçek çalışma sıcaklığında ölçülen yoğunluğu ve ekipman için onaylanan alt ve üst çalışma hacimlerini yazın. Toplam hacim kütlenin yoğunluğa bölümüdür. Azami hacme göre en küçük çevrim sayısı bulunur ve eşit yükler asgari hacimle karşılaştırılır. Süre için toplam hacim × geçiş sayısı / debi ile çevrim sayısı × çevrim başına ek sürenin toplamı kullanılır. Devri daim, paralel tanklar, değişken yoğunluk, buharlaşma ve hat kayıpları modellenmez.

### Parti maliyeti

Proses bölümünde onaylı gıda pilotu veya renklendirici partisini açın. Her girdi için kg fiyatını, saatlik hat bedelini ve ek gideri aynı para biriminde girin. Hat süresi ölçülmüş olabilir veya aynı sıvı partisine ait tank hesabından gelebilir. Toplam gider girdi maliyetleri, hat bedeli × dakika / 60 ve ek giderin toplamıdır. Kabul edilen net kg ile bölündüğünde birim gider bulunur. Pilotun ölçülen çıkışını kabul edilen miktara göre düzeltin. Hedef kg bedeli girerseniz gereken en düşük çıkış da gösterilir. Satış ekranındaki kayıp yüzdesi prosese otomatik taşınmaz.

Doz içeren bir renklendirici partisi için müşterideki uygulama kaybını ayrıca girin. Üretim kaybı kabul edilen net çıkışa zaten yansır. Örneğin 10 kg girişten toplam 100 TL giderle 8 kg kabul edilen preparat elde edildiyse birim maliyet 12,50 TL/kg olur. 200 kg nihai ürüne %0,125 doz ve %20 uygulama kaybında 250 g net miktar için 312,5 g preparat gerekir. Bu partide yalnız preparat gideri 3,90625 TL olur. Çıkış yetersizse eksik miktar gösterilir. Uygulama kaybını bilmiyorsanız boş bırakın. Kayıp yoksa 0 yazın.

Dozlu senaryolarda sıralama son ürünün kilogramı başına preparat giderini esas alır. Dozu eksik veya uygulama kaybı bilinmeyen bir adayı dozlu adaylarla sıralamaz. Pigment karışımının iç referans fiyatı müşteri önerisine eklenmez.

En fazla üç senaryoyu aynı para birimi, süre türü ve eşdeğer performans beyanı ile karşılaştırabilirsiniz. Fiyatlar ve deneme tutarları sekme yenilendiğinde silinir. Para birimi değişikliği fiyat girişlerini temizler. Bu alanlar model isteklerine, proje raporuna veya cihaz eşitlemesine eklenmez.

### COA ve kabul şartı takibi

Projeler ve Numuneler ekranında numune açın. Kalite ekranından COA kontrolüne gidin. Belge ve parti rumuzları, şartname revizyonu, ölçülen özellik, birim ve yöntem kodlarını girin. Her özellik ayrı kayıt oluşturur. En az bir sayısal sınır tanımlayın. Sınırlar dahildir. Ondalık ayırıcı nokta veya virgül olabilir. Binlik ayırıcı kullanmayın. Ölçüm belirsizliği ve özel karar kuralları ayrıca değerlendirilmelidir.

Yöntem, birim veya parti eşleşmediğinde sonuç incelemeye kalır. Eksik bilgiler ve eşitsizlikle raporlanan ölçümler otomatik kabul edilmez. Geçmişten yeni belgeyle tekrar kontrol veya tedarikçi uygunsuzluğu hazırlayın. Yeni kontrol gerekçeyle eklenir ve açık CAPA kaydını kapatmaz. Geçmişi eşitleyen cihazların güncel sürümü kullanması gerekir.

### Parti izlenebilirliği

Projeler ve Numuneler bölümünde her girdi ve hedef parti için numune oluşturun. Aynı projede aynı parti rumuzunu yalnız aynı lot için kullanın. Parti kullanımı işlemiyle bir hedefe giren toplam kg ve kullanım tarihini kaydedin. İzlenebilirlik bölümünde seçilen lotun kaynakları, etkilenen partiler ve bağlı kalite bulguları görünür. Toplam kg yalnız o lottan doğrudan kullanılan miktarı kapsar. Hatalı bağlantıyı gerekçeyle iptal edip doğru kaydı ekleyin. Geçmiş silinmez. Arama seçili projeyle sınırlıdır. Dağıtım listesi, stok veya geri çağırma kapsamı kendiliğinden belirlenmez.

### Pazar ve doz ön incelemesi
Ortak çalışma alanında pazarı seçin. Satışta veya formülasyonda Pazar ve doz incelemesini açın. Türkiye + AB seçiminde iki bağımsız kayıt girin. Her kayıt yalnız bir katkı ve ürün için geçerlidir. Ülke, kategori, katkı formu, amaç ve tarihli maddeyi belgeleyin. Satış sürgüsünün başlangıç değeri ve reçete içindeki pigment oranı nihai doz sayılmaz.

Nihai üründeki % k/k preparat × 10 000 = mg/kg preparat. Analit sınırında ayrıca preparatın ölçülen analit kütle kesriyle, mg/L için nihai ürünün kg/L yoğunluğuyla çarpılır. Analit esaslı sınırlar için “Aynı analit için kaynak ekle” ile her bağımsız girdinin kodunu, nihai kütle yüzdesini ve girdideki analit yüzdesini yazın. Örneğin %0,12 dozda %5 analit içeren A ile %0,05 dozda %8 içeren B, toplam 60 + 40 = 100 mg/kg verir. Bu sentetik bir hesap örneğidir. Bir karışımla alt bileşenlerini aynı anda eklemeyin. Farklı analitlerin grup sınırları ayrıca denetlenmeli. JSON düğmesi aktif pazarın girdilerini, kaynak katkılarını, sonucu ve eksik kontrolleri cihazınıza kaydeder. Alanlar yereldir, sayfa yenilenince veya seçim değişince sıfırlanabilir. Kanıtları kalite dosyasında ayrıca saklayın. Araç mevzuat onayı vermez.

### Araştırma defteri
Pigment ve Mevzuat sekmesinde konu ve inceleme alanını seçin. Dış arama isteğe bağlıdır. Uygulama erişim anahtarı yapılandırılmışsa API Ayarı üzerinden girin. Yerel mühendislik veya çevrimdışı modda yeni istek gönderilmez. Diğer modlarda arama düğmesi, model çağırmadan yalnız iki teknik terimi sunucudaki /api/research yoluna iletir. Başarılı aramalar aynı sayfada bir saat boyunca yeniden kullanılabilir. Uygulama anahtarı değiştiğinde sonuç önbelleği temizlenir.

Bir kaynağı inceleme formuna alın veya deney notunu elle girin. Bilimsel kayıt için belge tarihini, kaynak bağlantısını ve varsa DOI eşleşmesini asıl yayında kontrol edin. Metnin erişilebilir olması bilimsel doğrulama sağlamaz. Bulgu, güvenilirlik gerekçesi ve geçerli koşulları yazın. Kayıtlar bu sayfanın belleğinde kalır. Sayfayı yenilemeden önce JSON dosyasını güvenli bir konuma indirin. Dosya şifrelenmez.

### Kaynak erişiminin sınanması
İsteğe bağlı `node scripts/check-literature.cjs --live` yerel geçici sunucudan açık literatüre sabit bir genel sorgu ve resmî belge adreslerine okuma istekleri gönderir. Bu komut model kullanmaz. HTTP 200 yanıtı tek başına yeterli sayılmaz. Resmî metinlerde konu veya düzenleme numarası ile madde işaretleri aranır. Erişim engeli, boş yanıt ve eşleşmeyen belgeler yalnız bağlantı olarak kalır. Bu ön kontrol yürürlük veya izin doğrulamaz.

### Özel proje geçmişine inceleme ekleme
Projeler ve Numuneler bölümünde projeyi seçin. Araştırma defterinde kaydettiğiniz notu açın veya Satış ya da Formülasyon pazar kontrolünü doldurun. “Proje kaydını hazırla” ile inceleme kopyasını önizleyin. Talep sürümünü seçip sorumlu rumuzunu yazın ve Kayda ekle düğmesine basın. Hazırlama işlemi tek başına kayıt oluşturmaz. Kaynakta sonraki değişiklikler kayıtlı kopyayı etkilemez.

İçerik cihazdaki proje geçmişinde ve takip raporunda görünür. Şifreli proje yedeğine ve önceden etkinleştirdiğiniz eşitlemeye dahil olur. Cihazın yerel proje deposu ve normal JSON çıktıları şifrelenmez. Gizli adları veya erişim bilgilerini girmeyin. Önceki talebe ait incelemeler ayrıca işaretlenir. Kayıtlar reçete değişikliği veya kalite onayı oluşturmaz.

### Satış önerisini aktarma
Taslağı kontrol edip onaylayın. Ürün Masası, Formülasyon, Proses ve Kalite Kontrol düğmeleri ilgili sekmeyi açar. Farklı bir alternatif seçmek için öneri kartındaki işlemi kullanın. Talep metni değiştiyse değerlendirmeyi yenileyin. Önerilmeyen taslaklar aktarılamaz.

### Aktarımda pazar incelemesi
Etkin ekranda seçilen yasak veya aşılan üst sınır, Satıştaki seçili çözümün Ar-Ge’ye ve Formülasyondaki renklendiricinin prosese aktarımını durdurur. Üst sınır seçildiğinde eksik girdi, onaylanmamış kaynak ve farklı nihai doz da işlemi durdurur. Belirsiz koşulda proses ekranı pilot planlama uyarısı taşır. Pazar denetimi oturuma ve seçili ürüne aittir. Başka ürünlere ve geçmiş kayıtlara otomatik uygulanmaz. Ayrı üretim izni gereklidir.

### Tiramisu aroması denemesi
Yerel pilot reçetesinde kuru tatlı karışımını veya toz aroma ön karışımını seçin. Ön karışım için kahve, krema ve kakao aromalarının ve taşıyıcının ticari toz formunu doğrulayın. Giriş partisini ve %100'e ulaşan bileşenleri girin. Sıvı aroma ve tekil aroma kimyasalları bu pilotun kapsamı dışındadır.

Uygulama numunesi ayrı bir tartımdır. Son kütle × doz yüzdesi / 100 kadar ön karışım gerekir. Kalan kütleden yalnız ayrıca eklenen şeker düşülür. Şeker zaten bazdaysa ilave şeker alanına 0 girin. Sonuç toplam şeker içeriğini vermez. Çıkış miktarını ölçmeden aroma verimini veya kullanılabilir miktarı doğrulanmış saymayın. Pilot sürümüyle numune girdileri birlikte geri çağrılır.

### Saklama koşullarını karşılaştırma
Projeler ve Numuneler içinde Stabilite ve renk takibini seçin. Aynı numune ve CIELAB yöntemi için iki saklama koşulunun 0. günlerini ayrı kaydedin. Takip günlerinde aynı koşul adlarını kullanın. CIELAB ve pH verilerini ölçerek girin. Kaliteden E1% ve ham ölçümü al seçeneği tartım, hacim, seyreltme, çözücü, optik yol, dalga boyu, absorbans, blank ve varsa pancar düzeltmesini kopyalar. Doğru numuneyi seçtiğinizi kontrol edin.

Grafikte A ve B koşullarını ve ölçütü seçin. Çubuklar her koşulun kendi başlangıcına göre ΔE00 veya renk retansiyonunu ya da ölçülen pH değerini gösterir. Koşullar arası ΔE00 ise o günün iki CIELAB ölçümünü karşılaştırır. Eşleşmeyen günler ve eksik değerler doldurulmaz. Elle girilmiş E1% değerleri için yöntem eşleşmesini ayrıca doğrulayın.

### Titrasyon eğrisi
Kalite bölümünde eski laboratuvar katsayısı seçeneği korunur. Ölçüm serisi seçeneklerinde aynı matrisin başlangıç miktarını ve parti esasını seçin. mL numune L partiyle, g numune kg partiyle eşleşir. Her satıra toplam ilave miktarını ve pH değerini noktalı virgülle ayırarak girin. İlk satır sıfır ilave olmalı. En az iki ek ölçüm gerekir. Satırları sıralama ve farklı reaktifleri birleştirme işlemi otomatik yapılmaz.

Stok saflığı kütle yüzdesidir. Kümülatif miktar stok hacmiyse aynı stokun g/mL yoğunluğu gerekir. Hedef pH veya eklenen miktar mevcut aralıkta olmalıdır. Komşu ölçümler arasındaki sonuç bir ara tahmindir. Çıktı pH garantisi veya üretim talimatı vermez. Reaktif değişince katsayı, stok bilgileri ve seri temizlenir. Eski belirsiz potasyum girdisi için orijinal stok belgesine dönün.

### Numune bazında titrasyon geçmişi
Seri doğrulandıktan sonra ölçüm sıcaklığını ve varsa ayrı denemenin doğrulama pH değerini girin. Numune için titrasyon kaydı hazırla düğmesiyle talep sürümünü, bu sürümün numunesini ve sorumlu rumuzunu seçin. Kayda ekle düğmesiyle saklayın. Takip raporu ham ölçüm noktalarını, tahmini stok miktarını ve varsa ölçülen pH ile hesaplanan değer arasındaki farkı gösterir. Kayıtlar çevrimdışı geçmişe ve şifreli proje yedeğine dahildir.

### pH ile ticari form kontrolü
Kalitede “Formülasyonda seçili pigmentlerle karşılaştır” bölümünü açın. Formülasyondaki iki pigmentin kendi ticari formu ve genel katalog aralığı ayrı gösterilir. Başlangıç, hedef veya ara tahmin ve mevcutsa doğrulama ölçümünün aynı matrise ait olduğunu kontrol edin. Bu okuma reçete hedefini değiştirmez. Susuz yağlar ve ticari formu bilinmeyen özel satırlar için otomatik yorum yapılmaz.

### Yerel reçeteleri koruma
Kayıt silerken veya kütüphaneyi değiştirirken sürüm zinciri, harman kaynakları ve cihazdaki takip numuneleri kontrol edilir. Aynı kimliği farklı içerikle yüklemek engellenir. Son silme ve son değiştirme öncesindeki kopyalar ayrı ayrı cihazda tutulur. İlgili birleştirme düğmesiyle geri ekleyebilirsiniz. Bir sonraki aynı tür işlem önceki kurtarma kopyasının yerini alır. Tarayıcı verisi silinirse bu kopyalar da kaybolur.

Bütünlük uyarısında önce yedeği indirin. Bozuk JSON için yalnız ham kurtarma kopyası indirilebilir. Bu dosyayı ve dışa aktarılan düz metin yedeklerini güvenli yerde tutun. Başka cihazlardaki eşitlenmemiş numunelerin bağlantıları bu kontrolde görülmez. Özel şirket arşivi bu yerel kütüphaneden ayrıdır.

### İki reçete sürümü arasındaki farklar
Yerel kütüphanede “Önceki sürümle karşılaştır” başlığını açın. Yüzde puan farkı yeni oran eksi önceki orandır. kg farkı her sürümün kendi parti miktarına göre hesaplanır. Parti bilgisi yoksa kg farkı verilmez. Ticari formlar değiştiğinde satırlar ayrı tutulur. Harman kaydında kaynak sürümler ve payları ayrıca görünür. Karşılaştırma etkin formülü değiştirmez.


### Berrak çözelti deneyi

Formülasyon ekranında sıvı modu ve berrak gerçek çözeltiyi seçin. **Berraklık deneyi** alanında numune, yöntem, uygulama yüzdesi, işlem sonrası pH, işlem öncesi ve sonrası NTU ile işletmenin üst sınırını girin. Aynı yöntem ve ölçüm koşullarını kullanın. Uygulama son değerden ilkini çıkarır. Kabul sınırını son değere uygular. Eşitlik sınırın içindedir. Yarım kayıt, limit aşımı ve preparatın kayıtlı pH aralığı dışındaki ölçüm aktarımı durdurur.

Ölçüm yapılmadıysa tüm alanlar boş kalır ve yalnız pilot planlama mümkündür. Geçici deney alanları sayfa yenilemesinde korunmaz. Başarılı aktarımda ölçümler proses kaydına alınır. İç raporda numune ve yöntem kodu yer alır. Ton, raf ömrü veya üretim onayı için bu ölçüm tek başına yeterli değildir.



**Deney kaydını indir** ile limit dışı denemeler dahil tamamlanmış ölçümleri JSON olarak saklayın. Dosyada yöntem ve numune kodları bulunduğundan kurum içinde koruyun. İndirme zamanı ölçüm zamanı değildir. `failed` bir sınırın aşıldığını, `screened` yalnız girilen karşılaştırmaların aşım göstermediğini ifade eder. Reçete koşulları değişirse alanlar kilitlenir. Önceki deneyi indirebilirsiniz. `matchesActiveConditions: false` eski deney koşullarına işaret eder. Yeni numune için ölçümleri temizleyin.



### Renk standardı ve stabilite

Projeler ve Numuneler altında stabilite kaydı açın. 0. gün için başlangıç bölümünde standardın kodunu ve CIELAB değerlerini girin veya koordinatları kalite ekranından alın. Hedef toleransı isteğe bağlıdır. Numune planındaki değişim sınırı ayrı tutulur. Aynı numune, yöntem ve saklama koşulu ile takip günlerini ekleyin. Raporda başlangıca ve hedefe göre ΔE00 değerleri ayrı görünür.

Berraklık deneyi bağlantısı için aynı numune kodunu kullanın ve parti, yöntem ile ölçülen pH değerini kontrol edin. NTU karşılaştırması yalnız başlangıca aittir. Yeni koşul için ayrı seri açın. İsim benzerliği veya eşleşen kod tek başına fiziksel numune kimliğini kanıtlamaz.



### Aynı hedef için alternatif numuneler

İkinci numunenin 0. gün kaydında **Aynı talepteki standardı kullan** alanından bir seri seçin. Standart, tolerans, metot ve saklama koşulu kopyalanır. Yeni numunenin ölçümleri ayrı girilir.

Ortak ölçüm günlerinde en yakın üç sonuç hedef ΔE00 değerine göre sıralanır. Talep sürümü, yöntem, optik ölçüm temeli, saklama koşulu, hedef kodu, koordinatları ve toleransı eşleşmelidir. Liste numune kodunu, partiyi, varsa reçete sürümünü, numune eksi hedef koordinat farklarını ve mevcut ölçümleri gösterir. İlk güne ait NTU değeri takip gününün ölçümü olarak kullanılamaz. Bir numunenin hedefe yakınlığı tek başına uygunluk veya raf ömrü kanıtı değildir.



### UHT süt ve Antep fıstığı yeşili

Talepte ürün matrisini, fazı, rengi, gerçek proses sıcaklığını ve bekletme süresini belirtin. Süreyi saniye için “sn”, dakika için “dk” ile yazabilirsiniz. Ürün tasarımından formülasyona geçin. Her pigment için ticari form ve çözünürlük bilgisi içeren bir kütüphane kaydı seçin. UHT süt için uygulama pH değerini ve ısıl işlem koşullarını doğrulayın. Yeşil hedef için yeşil preparatı veya sarı ve mavi adayları aynı bazda ayrı ayrı deneyin.

Bu kontroller katalogdaki pigment aileleri ile sınırlıdır. Pilot aktarımı etikette doğallık beyanı, ticari uygunluk, gerçek renk başarısı veya ısıl işlem onayı sağlamaz.



### Preparatın ısıl sınırları

Hammadde kütüphanesinde ürün sıcaklığı üst sınırını, bekletme üst sınırını saniye olarak ve teknik belge sürüm kodunu birlikte kaydedin. Yalnız belgenin aynı kullanım için iki bağımsız üst sınır verdiği durumda kullanın. Tek bir deneme sıcaklığı ve süresinden izin aralığı türetmeyin. Koşula bağlı süre eğrileri bu karşılaştırmanın dışındadır.

Formülasyonda ticari formu seçtiğinizde özellikler o sürüme kopyalanır. Kütüphanedeki sonraki değişiklikler için formu yeniden seçin. Talepte süre belirtilmişse formülasyon süresi bununla eşleşmelidir. Kayıtlı sınır varsa sıcaklık ve süre birlikte kontrol edilir. Her iki sınırın altında kalmak ürünün güvenliğini veya ısı dayanımını kanıtlamaz. Alanlar boşsa tedarikçi doğrulaması yapılmış sayılmaz. Belge kodu reçete yedeğinde yer aldığından kurum içi, gizli bilgi içermeyen bir kod kullanın.



### Kuru baz ve karamel ölçümü

Kalite Kontrol ekranında pigmenti seçin. Pigment değişiminde önceki okuma, metot ve kalibrasyon alanları sıfırlanır. Hazırlama yöntemi ve sürümünü kaydedin. Tartılan numune veya kuru madde esasını seçin. Kuru baz için aynı numunenin ölçülmüş kuru madde yüzdesi gereklidir. Bu düzeltme E1% içindir. Kalibrasyonla hesaplanan kütle derişimi tartılan numune esasındadır.

Pancarda 536 nm ölçümünde yalnız protokol gerektiriyorsa kendi blank değeri çıkarılmış A700 değerini girin. Karamelde sınıfı seçin. [FAO/JECFA yöntemi](https://www.fao.org/fileadmin/user_upload/jecfa_additives/docs/Monograph1/Additive-102.pdf#page=5) koşullarını doğruladıysanız ilgili alanı işaretleyin. %0,1 kuru madde esaslı yoğunluk ve E1% farklı sonuçlardır.

Takip serisine bağlamak için Projeler ve Numuneler ekranında stabilite kaydını açın. Kaliteden ham ölçümü alın. Aynı seride hazırlama yöntemi, sınıf, hesap esası ve düzeltme biçimini değiştirmeyin. Her ölçüm gününün kuru madde değerini ayrı girin.



### Numune bağlantısı

Kalite Kontrol ekranında yeni spektrofotometre ölçümüne proje numunesinin kodunu girin. Proje ölçümü veya stabilite kaydına aktarırken seçilen numunenin kodu birebir eşleşmelidir. Karamelde sınıfı da seçin. Kod proje içinde benzersizdir. Başka bir projede aynı kod bulunabileceğinden fiziksel numuneyi ve lotu kontrol edin. Bağımsız hesaplama için kod gerekmez.

Renklendirici çalışma alanı raporundaki bağımsız ölçümler reçete sonucu olarak kullanılamaz. Takip projesi raporu ile numuneye bağlı sonuçları inceleyin. Kodsuz eski ölçümler geriye dönük olarak etiketlenmez.



### Doğrulanmış ölçüm aralığı

Kalite Kontrol ekranından **Cihazın doğrulanmış net absorbans aralığı** bölümünü açın. Cihaz ve doğrulama yöntemi kodu ile alt ve üst sınırları birlikte girin. Bilinmiyorsa üçünü de boş bırakın. Karşılaştırma blank ve varsa pancar A700 düzeltmesi sonrası net A içindir. Ham cihaz sınırlarını buraya girmeyin. Aralık girildiğinde dışarıda kalan numune için E1% veya kalibrasyon sonucu verilmez. Standartlardan biri aralık dışındaysa eğri kullanılmaz. Geçerli bir eğrinin kendi aralığı ayrıca uygulanır.

Dalga boyu, çözücü, metot, karamel sınıfı, küvet yolu veya A700 düzeltme tercihi değişirse aralığı kontrol edin. Karşılaştırmalı takipte aynı cihaz kodu ve aynı sınırlar gereklidir.



### Kalibrasyon geçmişi

Kalite Kontrol ekranında standartları, referans maddeyi ve yöntem sürümünü belirtin. Koşulların eşleşmesini doğrulayın. Projeler ve Numuneler bölümünden stabilite kaydında **Kaliteden E1% ve ham ölçümü al** seçeneğini kullanın. Kayıttan sonra geçmişte **Kalibrasyon noktaları** başlığını açarak ölçülen standartları ve yeniden hesaplanan doğruyu inceleyin.

Serideki mg/kg değerleri tartılan numunede referans eşdeğeridir. E1% için kuru baz seçilmesi bu derişimi değiştirmez. Başlangıçtan derişim farkı yalnız aynı referans ve yöntem koduyla verilir. Referans veya yöntemi değiştirirseniz ilgili kodu da güncelleyin. E1% retansiyonu bağımsız hesaplanır. Kalibrasyonu olmayan önceki kayıtlar için derişim türetilmez.



### Satış dozu ve üretim partisi

Satış ekranında hazırlanan renklendiricinin **nihai üründeki kütle dozunu** yüzde, mg/kg (ppm) veya g/100 kg cinsinden girin. Son ürün toplamına preparat dahildir. Örneğin 200 kg son üründe 1250 mg/kg için 250 g preparat ve 199,75 kg diğer bileşen gerekir. Hesap kayıpsız net miktardır. Hammadde gücü veya mevzuat uygunluğu bu hesaptan çıkarılmaz.

Satış önerisini Ar-Ge’ye taşıdığınızda uygulama dozunu formülasyon ekranında görebilirsiniz. Preparatın kendi üretim partisini ve içindeki pigment yüzdesini ayrıca belirleyin. Proses kaydı oluşturulduğunda bu iki kütle ayrı gösterilir. Doz verilmediyse raporda sayısal bir varsayım kullanılmaz.


Müşteri notunda “preparat dozu 1250 ppm, C vitamini 75 ppm, nihai ürün 200 kg” gibi açık etiketler kullanın. Uygulama dozunu, toplam kütleyi ve C vitamini risk seçimini aktarmadan önce kontrol edin. Etiketsiz miktarları ve aralıkları ilgili alana doğruladıktan sonra elle girin.

Satış notunu değiştirince yeni notu **Brief'i Alanlara Aktar** ile yeniden değerlendirin. Önceki doz ve son ürün kütlesi temizlenir. Formülasyona taşıdığınız doz ile proje masasındaki hedef farklıysa formülasyonda birini seçin. Yeni seçim sürüm geçmişine alınır. Mevcut proses raporu, formülasyonu prosese tekrar aktarıncaya kadar önceki değerini korur.

Proje masasında renklendirici hazırlarken **Üretilecek reçete partisi** preparat miktarıdır. **Dozun uygulanacağı nihai ürün** ise preparat dahil son ürün kütlesidir. Teknik teklif hesabı yalnız ikinci alanı kullanır. Bu alanı boş bırakınca uygulama genel parti miktarını kullanarak toplam gider tahmin etmez. Örneğin 10 kg üretim partisi, %0,1 doz ve 250 kg son ürün girildiğinde 250 g preparat kullanılır. Yalnız nihai kütleyi 500 kg yaparsanız yeni kullanım miktarı 500 g olur.

### Laboratuvardan teknik teklife
1. Satıştaki teknik teklif kartında A referansını ve bir veya iki farklı ticari formu seçin. A için uygulama dozunu ve birimini girin.
2. **Laboratuvara git** ile her ayrı numunenin spektrofotometre ölçümünü hazırlayın. Numune kodu, yöntem sürümü ve cihaz aralığı gereklidir. **Teknik teklife E1% ölçümü bağla** bölümünde doğru adayı seçip ölçüm ortamının pH değerini girin. Bu işlem her aday için ayrı yapılır.
3. **Teklife dön** ile öneriyi inceleyin. Yalnız aynı pigment, çözücü, yöntem, dalga boyu, küvet, düzeltme, cihaz aralığı ve pH koşullarında hesap yapılır. Ticari numunenin tartım bazındaki E1% değeri ham veriden hesaplanır. Katalog referansları, CU veya ASTA değerleri bu orana girmez.
4. Homojenlik, doğrusal yanıt ve numune hazırlığının uygunluğunu doğrulayabiliyorsanız deneme dozunu seçin. A dozunu değiştirirseniz önceki hesap silinir. Hedef performans için gerçek üründeki karşılaştırmayı ayrıca yapın.
5. **Deneme ve ölçüm kodlarını indir** düğmesi yerel JSON dosyası oluşturur. Dosya fiyatları içermez. Numune, yöntem, cihaz ve çözücü bilgilerini içerdiğinden yalnız yetkili ortamda saklayın. Sayfa yenilenince bağlantılar silinir.

### Denemeyi son üründe kontrol etme
Hesaplanan dozu seçtikten sonra **Son üründe renk kontrolü** ile laboratuvara geçin. A dozu uygulanan kontrolü standart, adayı numune olarak kullanın. Ölçüm uzayını, iki son ürün kodunu, karşılaştırılabilir uygulama ve cihaz protokolünü, müşteri veya ürün spesifikasyonundaki üst sınırı girin. CIELAB için ΔE00, Hunter Lab için Öklid uzaklığı değerlendirilir. Karar, yuvarlanmamış değerle verilir.

Sınır aşılırsa pilotun teklif seçimi kapanır. Renk sınırı sağlanırsa diğer performans kriterlerini ayrıca doğrulayın. Aynı denemede yeni ölçüm önceki sonucu geçmişe taşır. **Dozu veya ticari formu değiştirmeden ve sayfayı yenilemeden önce** yerel deneme dosyasını indirin. Değişiklikte geçersiz kalan ölçümler yeni adaya taşınmaz.

### Denemeyi proje geçmişinde saklama
Teknik teklifte son ürün renk kontrolünü kaydettikten sonra **Denemeyi projeye bağla** seçeneğini kullanın. Alternatif olarak takip projesinde **Teknik teklif denemesi** işlemini seçip renk ölçümü içeren v2 deneme JSON dosyasını açın. Tekil dosya sınırı 1 MiB ve 500 önceki renk ölçümüdür. Dosya kaynağını ve kodları kontrol edin. Yeniden hesaplama dosyanın kim tarafından hazırlandığını doğrulamaz.

Aynı talep sürümünde kontrol ve tüm pilot kodları için numune planı bulunmalı. Eksik kodları numune işlemiyle ekleyin, ardından **Teknik teklif denemesi** işlemine dönün. Projeyi, talebi ve parti rumuzlarını kontrol edin. Sorumlu rumuzunu yazıp **Kayda ekle** ile onaylayın. Hazırlanan taslak sayfa yenilenince kaybolur.

Kaydedilen ölçümler bu tarayıcı profilinde saklanır. Geçmişte ham ölçümleri açabilirsiniz. Proje raporu güncel talep sürümüne ait denemeleri gösterir. Şifreli proje yedeği tüm geçmişi kapsar. Eşitleme etkinleştirildiyse denemeler şifreli proje ile taşınır. İçe aktarma ve eşitlemede aynı uygulama sürümünü kullanın. Tek başına indirilen deneme JSON dosyası şifreli değildir.

### Pilot sapmasından düzeltici faaliyete
Takip projesinde sınırı aşmış bir renk ölçümünün altında **renk uygunsuzluğu hazırla** düğmesini kullanın. Daha sonraki bir ölçüm sınır içinde olsa da önceki sapma izlenebilir. Formda numune ve bulgu türü bağlı kalır. İlk önlemi, sorumlu rumuzunu ve termini girerek kaydedin. Aynı ölçüm ikinci kez uygunsuzluk olarak bağlanamaz.

Kök neden ve faaliyet planını kaydettikten sonra **Etkinlik kontrolü** bölümünden karşılaştırılabilir yeni bir pilot ölçümü seçebilirsiniz. Ölçümün plan sonrasında yapılması, kontrol kodunun, referans koordinatlarının, talep sürümünün, protokolün, renk uzayının ve üst sınırın eşleşmesi gerekir. Deneme seçilmezse ayrı kanıtı açıklama alanına yazın. Etkinliği kalite sorumlusu değerlendirir. Durum değişikliği kendiliğinden ürün serbest bırakma kararı oluşturmaz.

### Stabilite sonuçlarından kalite takibine
Proje takibinde numune planına başlangıca göre ΔE00 üst sınırı ve en düşük retansiyonu girin. Hedef renk toleransı ve varsa berraklık ölçümü 0. güne bağlanır. Ölçüm gününün altında her sınır aşımı için **Uygunsuzluk hazırla** seçeneği bulunur. Numune ve ölçüt sabit kalır. Kapsamı, ilk önlemi, sorumluyu ve termini kaydettikten sonra aynı ölçüt için ikinci kayıt açılmaz. Diğer ölçütler bağımsız izlenir.

Gösterge panelinde eksik veya sıfır başlangıç gücü nedeniyle hesaplanamayan retansiyonlar ayrıca sayılır. Ölçüm tespit edilmediğinde bu sayı bir uygunsuzluk kararı değildir. Ayrıntılı durum, kayıt numarası ve faaliyet sonucu proje raporunda gösterilir.

### Arşiv yüzdelerini doğrulama
Yerel kapsam raporunda `eligibleWithPackaging` ve `eligibleWithRoundedTotal` kabul edilen sayfaların alt kümeleridir. Aynı sayfa iki koşulu da karşılayabilir. Bir sayfanın toplamı 1 veya 100 değerine yalnız hesaplama hassasiyeti kadar uzaksa standart taban kullanılır. Bileşenler yeniden ölçeklenmez. Toplamın hemen öncesindeki tek ve açık ambalaj gideri etiketi, yüzde hücresi boş veya sıfırsa reçete dışında tutulabilir. Eksik miktarlı diğer satırlar, eksik yüzdeler veya dengesiz tablolar otomatik tamamlanmaz.

Kapsam denetimi formülleri çalıştırmaz. Excel'in son kaydettiği hesap sonuçları güncel olmayabilir. Eşleşen sayfalar ve anonim oran örüntüleri, onaylı reçete envanteri yerine kullanılamaz. Kaynakla birebir kontrol için yetkili özel ortamda bir referans envanteri gerekir.

### Özel arşivi Excel envanteriyle karşılaştırma

Bu denetim veri eklemez, düzeltmez veya silmez. Yetkili özel ortamda `scripts/archive-inventory.sql` sorgusunu bir kez çalıştırın ve tam sonucu JSON dizisi olarak dışarı alın. Çıktı dosya, sayfa ve hücrelerin açık değerlerini içermez. Her çalıştırmaya özel karşılaştırma kodları tahmin edilebilir veriler için gizlilik garantisi sağlamaz. Dosyayı korumalı bir klasörde tutun ve depoya yüklemeyin.

PowerShell 7.2 veya üstünde `./scripts/archive-reconcile.ps1 -Folders $folders -Manifest $privateJson` komutunu kullanın. Çalışma kitabının bulunduğu son klasör ve dosya adı birlikte, büyük küçük harfe duyarlı olarak karşılaştırılır. Envanter denetimi aynı içeriğe sahip dosya kopyalarını ayrı sayar. Kapsam denetimiyse birebir dosya kopyalarını ayırdıktan sonra çalışır.

- `matchedBooks` ve `matchedIssues` içe aktarılan kitaplarla içe aktarma sorunlarını ayrı gösterir. `possibleMoved` yalnız iki envanterde de adı benzersiz olup konumu farklı olan adayları sayar.
- `sharedTabs` ortak sayfa adlarını sayar. `valuesEqual`, `valuesDifferent` ve `valuesUnavailable` sırasıyla değerleri eşleşen, farklı olan ve karşılaştırılamayan ortak sayfalardır. `valuesNumericOnly` sadece sayısal değerleri farklı olanları ikinci grubun içinde sayar. `candidate` ile başlayan sonuçlar taşınmış olabilecek dosyalara aittir. Kesin eşleşmelere eklenmez.
- Değer kontrolü sütun konumlarını, dolu satır sırasını, NFC metnini ve çift duyarlıklı sayıları karşılaştırır. Tamamen boş satırlar, biçim, tarih gösterimi ve formül ifadeleri karşılaştırılmaz. Formüller için önbellekteki son değer kullanılır. Sonuçlar reçetenin teknik geçerliliğini ispatlamaz.
- Denetimin bağımsız testi için PowerShell ve geçici bir test kurulumundaki `@electric-sql/pglite` ile `node scripts/check-archive-inventory.cjs` çalıştırın. Gerçek dosya veya veritabanı bağlantısı gerekmez.

### Kaynak dosyasıyla eşleşen arşiv sayfaları

Özel ortamda karşılaştırma komutuna `-VerifiedOutput $privateList` ekleyin. Çıktı için depo dışında, yalnız yetkili hesabın okuyabildiği bir klasörde yeni bir JSON dosyasının mutlak yolunu verin. Araç var olan dosyanın üzerine yazmaz. Bu liste yalnızca son klasör ve dosya adı benzersiz biçimde eşleşen, sayfa adı ve hücre değerleri aynı olan sayfaların özetlerini içerir. Listeyi ve SQL çıktısını kaynak kodundan, günlüklerden ve istemciden uzak tutun.

Yetkili sunucuda listeyi özel dosya olarak bağlayıp `CHEMLAB_ARCHIVE_VERIFIED_FILE` değerine depo dışındaki mutlak yolunu yazın. Liste başlatma sırasında okunur. Kaynaklar değişince denetimi yenileyin ve yeni listeyle hizmeti yeniden başlatın. Dosya açılamazsa veya liste biçimi geçersizse özel arama kapanır. Boş liste hiçbir sonucu geçirmez. Değişken hiç ayarlanmazsa önceki arama çalışır ve arayüz kaynak eşleşmesinin doğrulanmadığını belirtir.

Doğrulama açıkken sunucu tek istekte en fazla 15 aday alır. Kaynak ve varsa ticari form koşullarını uyguladıktan sonra arayüze en fazla sekiz sayfanın özetini gönderir. Bağlantı ekranı, envantere erişilebildiği hâlde özel aramanın kapalı olduğu durumu ayrıca gösterir. Kesilmiş veya 120 satırı aşan sayfalar, konumu belirsiz kayıtlar ve farklı hücreler bu modda özetlere, benzerlik hesabına ve model için seçilebilen kontrol listesine girmez. Arşiv bağlantı ekranındaki envanter sayıları tüm kaynağı gösterir. Eşleşme bulunamaması arşivde başka aday olmadığı anlamına gelmez. Dosya eşleşmesi teknik uygunluk veya üretim onayı sağlamaz.

### Sayfa farklarını yorumlama

Güncel `archive-inventory.sql` ile yeni bir envanter çıktısı alın. Doğrulama listesinin 2. sürümü görünürlük ve tam sayfa sınırını da denetler. Önceki envanterle özet karşılaştırması yapılabilir ancak bu envanterden liste oluşturulamaz. Eski doğrulama listesiyle özel arama açılmaz. Sürüm numarasını elle değiştirmek yerine listeyi yeniden üretin.

- `fullVisible` eşleşen, görünür ve tam olarak getirilebilen sayfaları sayar. `hiddenMatched` gizli sayfaları, `outsideSearch` boş veya sınır dışındaki sayfaları, `unknownExtent` ise boyut bilgisi eksik kalanları ayırır. Bu koşullar teknik uygunluğu kanıtlamaz.
- `valuesStructure` dolu hücre konumu veya türünde fark olduğunu gösterir. Önce sayfa düzenini ve metin olarak kaydedilmiş sayıları denetleyin.
- Aynı yapıda `valuesNumericOnly` yalnız sayısal farkı, `valuesTextAndNumber` hem metin hem sayı farkını, `valuesTextOnly` metin farkını, `valuesWhitespaceOnly` yalnız baştaki ve sondaki boşluk, sekme, satır sonu veya bölünemez boşluk farkını gösterir. `valuesUnclassified` eski envanterde sınıflandırılamayan farkları sayar.
- Hiçbir fark türü otomatik düzeltilmez. Kaynağı sorumlu kişiyle doğrulayıp karşılaştırmayı yeniden çalıştırın.

### Emülsiyon pilotundan numune takibine

1. Projeler ve Numuneler bölümünde denemenin ait olduğu projeyi ve numune planını kaydedin.
2. Proses ekranında **Emülsiyon pilotu** bölümünü açın. Hedef sistemi, yağ ve su ön karışımlarının kütlelerini, sabit kesitli tüpte toplam yükseklik ve tek tabaka yüksekliğini, geçen saat ve saklama sıcaklığını girin. İç üst sınırı varsa deney planından alın.
3. **Numuneye ölçüm hazırla** düğmesiyle numuneyi seçin. Tüp kodunu ve yöntemi yazın. Alt serum, üst serbest yağ veya üst kremalaşma tabakasından hangisini ölçtüğünüzü belirtin. Taslağı kontrol ettikten sonra kaydedin.
4. Yeni okumada **Faz ayrılması takibi** işlemini, aynı numuneyi ve kayıtlı seriyi seçin. Toplam süre ve yeni tabaka yüksekliğini girin. Süre denemenin başlangıcından itibaren geçen saattir. Ölçülen sıfır için 0 mm girin. Ölçüm yoksa kayıt açmayın.
5. Örneğin 80 mm dolumda 48. saatte 4 mm serum %5, 72. saatte 1 mm serum %1,25 eder. İlk gözlemden fark −3,75 yüzde puandır. İlk gözlem sıfırıncı saate taşınmaz. İç üst sınır %2 ise ilk ölçümdeki sapma, sonraki sonuç daha düşük olsa bile incelemede kalır. Uygunsuzluk taslağını açıp ilk önlemi ve sorumlusunu onaylayın.

Ayrı tüp veya farklı koşul için yeni kod kullanın. Yükseklik oranı kütlece yağ oranı değildir. Tabakaları birbiriyle toplamayın. Karşılaştırmanın kapsamını yöntem, numune, tüp, süre ve saklama koşulları belirler. Eski serbest metin bulguları geçmişte kalır ve otomatik olarak ölçüme dönüştürülmez.

### Düzeltici faaliyetten sonra faz ölçümünü doğrulama

1. Sınırı aşan ölçümden uygunsuzluğu hazırlayın. İlk önlemi, kök neden kanıtını ve faaliyet planını kaydedin.
2. Aynı talep sürümünde plan sonrasında **yeni bir numune** oluşturun. İlk tüpteki geç bir gözlem, yeni denemenin yerine geçmez.
3. **Faz ayrılması takibi** ekranında yeni numuneyi ve ilgili planın tekrar seçeneğini açın. Önceki tüp ve yöntem kodu, tabaka, hedef emülsiyon, ön karışım kütleleri, dolum yüksekliği, sıcaklık, bekleme süresi ve iç sınırı kontrol edin. Gerçek koşullar aynıysa yeni tabaka yüksekliğini girip kaydedin. Koşullar değişmişse bağımsız seri açın.
4. **Etkinlik kontrolü** işleminde uygunsuzluğu ve karşılaştırılabilir ölçümü seçin. Uygulama ve gözlem saatlerini cihazın yerel saatine göre girin. Raporda bu zamanlar UTC olarak saklanır. Plan kaydından önceki uygulama, eksik bekleme süresi veya ölçümün kayda alındığı andan sonraki gözlem kabul edilmez.
5. Sistem ilk ve sonraki yüzdeleri ve yüzde puan farkını gösterir. İç sınırı aşan tekrarda etkinlik onayı engellenir. Sınır içinde bile kararı ve gerekçeyi kalite sorumlusu kaydeder. Başka bir belgeden kanıt kullanırsanız tarihini ve referansını yazın. Rapor, bağlı ölçüm bulunmadığını ayrıca belirtir.

### Arşivde karamel sınıfıyla arama

Reçete Arşivi ekranında tek bir sınıf girin. Örneğin **Karamel E150b**, **E 150 B** ve **E-150-B** aynı sınıfı arar. E150a, E150b, E150c ve E150d ayrı değerlendirilir. Sınıf belirtirseniz yalnız dengesi ve tablosu okunabilen, ilgili kodu pigment satırında bulunan adaylar kapsama girer. Form da seçtiyseniz aynı satırda doğrulanması gerekir.

Sadece başlıkta geçen bir kod veya başka hammaddenin ticari formu yeterli değildir. Birden çok karamel sınıfı içeren adayların ayrı teknik incelemesi gerekir. Karşılaştırma için her sınıfı ayrı arayın. Sonuç olmaması, hizmetin sınırlı aday kümesi dışındaki arşivde bu sınıfın bulunmadığını göstermez.

### Sprey kurutma denemesi ve kütle dengesi

**Proses → Spray Dryer** bölümünden besleme yöntemini seçin.

- **Toplam su ve kuru madde** ile bileşen kırılımını bilmiyorsanız ekstrakt ve taşıyıcı kuru madde alanlarını birlikte boş bırakın. İkisini de girerseniz toplamdan kalan miktar diğer kuru maddeler olarak gösterilir.
- **Tartım ve kuru madde yüzdeleri** ile ekstraktı, taşıyıcıyı ve diğer girdileri tartıldıkları haliyle girin. Her birinin kendi kuru madde yüzdesini kullanın. İlave suya, bu girdilerin içindeki suyu tekrar eklemeyin. Kullanmıyorsanız ilave su ve diğer girdiler için 0 girin. Taşıyıcısız deneme ayrıca seçilir.

Örneğin %50 kuru maddeli 60 kg ekstrakt ve %50 kuru maddeli 20 kg taşıyıcıya 20 kg su eklenirse besleme 100 kg olur. Ekstrakttan 30 kg, taşıyıcıdan 10 kg kuru madde gelir. İçerdiği su dahil toplam su 60 kg olur. Hedef nem %5 ise teorik toz 42,11 kg'dır. Gerçekte %10 nemli 40 kg toz toplandıysa kuru madde geri kazanımı %90 olur. Toz dışında kalan 56 kg su, ölçülmeyen çıkışları da içerir.

Hedef taşıyıcı payı toplam kuru madde bazındadır. Aynı örnekte bu payı %40 seçmek toplam 40 kg yaş taşıyıcı gerektiren ayrı bir senaryo gösterir. Girilmiş tartım değişmez. Bu değer proses için zorunlu taşıyıcı ihtiyacı anlamına gelmez.

**Numuneye kurutma kaydı hazırla** ile projede ilgili numuneyi seçin. Deneme kodu, tarih, kurutma ve analiz koşulları ile sorumlu bilgisini girin. Yöntemleri ve tartımları doğrulayıp kaydedin. Taslakta işlem yaptıktan sonra kurutma girdilerini değiştirdiyseniz **Proses ekranından yeniden al** seçeneğini kullanın. Ham girdiler kaydedilir. Geçmişte ve takip raporunda sonuçlar bu girdilerden hesaplanır. Yeni denemeye ayrı kod verin.

### Ekstraksiyon ölçümünü kurutmaya aktarma

1. **Ekstraksiyon → Pilot ölçümleri** bölümünde taşıyıcısız ekstraktın tartımını ve ölçülen kuru madde yüzdesini girin. Kuru hammadde miktarı, planlanan çözücü şarjı veya Brix bu alanların yerini tutmaz.
2. Her ekstraksiyon denemesi için aynı takip projesinde benzersiz bir rumuz kullanın. Çözücü olarak yalnız su kullanılan ve kuru madde dışındaki kısmının su olduğu doğrulanan sıvı ekstraktlarda onay kutusunu işaretleyip **Ölçülen ekstraktı kurutmaya aktar** düğmesine basın. Yağ, etanol, karışık veya bilinmeyen çözücülü sistemler bu hesaba aktarılamaz. Girdilerdeki çelişkileri kaynağında inceleyin.
3. Kurutmaya ayrılan miktar başlangıçta tüm ekstrakttır. Kısmi kullanım için daha düşük miktarı yazın. Kuru madde yüzdesi kaynağa bağlıdır. Örneğin %40 kuru maddeli 10 kg ekstraktın 5 kg kısmı, beslemeye 2 kg kuru madde ve 3 kg su getirir. Bu suyu ilave su alanına tekrar girmeyin.
4. Ekstraksiyon ekranındaki ölçümler değişirse eski taslakla kurutma kaydı oluşturulamaz. Yeni aktarımda önceki kurutma girdilerini temizlemek için onay istenir. Bağımsız hesap aynı sekmedeki oturumda ayrı tutulur. Kalıcı saklama için denemeyi numuneye bağlayıp kaydedin.
5. Deneme raporunda ekstraksiyon verimi ve kurutma geri kazanımı ayrı verilir. Aynı rumuzla kaydedilen kurutma denemelerinin toplamı kaynağı aşarsa alternatif denemeleri ve olası çift kayıtları inceleyin. Rumuz aynı fakat kaynak ölçümleri farklıysa toplam gösterilmez. Kontrol yalnız seçili projede çalışır ve stok miktarını değiştirmez.

### Kalite ölçümleri ile kurutma denemesini karşılaştırma

1. Üretimde besleme dengesini ve hedef nemi girin. **Kalitede ölçüm hazırla** ile spektrofotometreye geçin. Aynı denemenin besleme ve toz numunelerine farklı kodlar verin.
2. Besleme için yöntem sürümünü, cihazın doğrulanmış net absorbans aralığını ve ölçüm bilgilerini girin. Sulu ölçüm ortamının pH değerini yazıp **Beslemeyi hazırla** seçeneğini kullanın. Toz için tartımı, seyreltmeyi, absorbansı, numune kodunu ve varsa kuru maddeyi güncelleyin. pH değerini tekrar girip **Tozu hazırla** seçeneğini kullanın.
3. **Kurutmaya dön** ve **İki ölçümü bağla** ile kodları kontrol edip onaylayın. Yöntem, pigment, çözücü, pH, optik yol, dalga boyu, düzeltme ve cihaz aralığı eşleşmelidir. Sulu ortam ve aynı denemeye ait olma bilgisini operatör doğrular. Beslemenin kuru maddesi girilmişse tartım dengesiyle uyuşmalıdır. Toz kuru maddesi girildiyse nemi tamamlar. Çelişen ölçümleri kaynağında kontrol edin.
4. Tartılan numune üzerinden hesaplanan E1% kullanılır. Kuru bazda retansiyon için toz nemi, toplanan renk payı için toz kütlesi gerekir. İki değer farklı soruları yanıtlar. Örneğin 100 kg besleme (%40 kuru madde, E1% 10) ve 40 kg toz (%10 nem, E1% 18) için kuru bazda retansiyon %80, toplanan renk payı %72 olur.
5. Hazırlanan ölçümler sayfa yenilenince silinir. Takip projesindeki numuneye kaydedilen denemede ham ölçümler saklanır. **Manuel değerlere dön** ile hesap makinesinde önceki girdilerinizi geri getirebilirsiniz.

### Taşıyıcı ihtiyacı ve pilot karşılaştırması

**Üretim → Taşıyıcı ihtiyacı ve pilot ölçümleri** bölümünde yalnız yapabildiğiniz deneyleri kaydedin. Bir ölçüm grubuna başlarsanız o grubu tamamlayın. Deneme notuna ekipman, analiz yöntemi, malzeme lotu ve proses koşullarını yazın.

- Görünür viskoziteyi sıcaklık ve kesme hızıyla kaydedin. Aynı koşullar için tanımlanmış ekipman sınırı varsa girin. Sistem kendiliğinden bir eşik seçmez.
- Cam geçiş sıcaklığı (Tg) ile ölçülen ürün sıcaklığı arasındaki fark ancak aynı tozun nem değerleri eşleşirse gösterilir. Tesisinizdeki yapışma sınırını ayrıca doğrulayın.
- Nem deneyinde kütle değişimi (%) = 100 × (son tartım − ilk tartım) / ilk tartım. Kayıp negatif görünür. Numune kaybını, uçucu kaybını ve diğer etkileri inceleyin. Kütle farkı tek başına nem alımını kanıtlamaz.
- Duvarda birikim ve kapsülleme hedefi taşıyıcı incelemesine yön verir. Öneri ve senaryo değerleri tartılmış bileşenlere eklenmez.

Aynı talep sürümünde iki kurutma kaydı oluştuğunda **Proje geçmişi** üzerinde karşılaştırma açılır. A referanstır. Örneğin %90 ile %72 kuru madde geri kazanımında B − A farkı −18 yüzde puandır. Renk hesabı için iki kayıtta da eşleşen yöntem ve ortamda spektrofotometre ölçümleri gerekir. Nem deneyi karşılaştırması için süre, sıcaklık ve bağıl nem eşleşmelidir. Her ölçüt ayrı değerlendirilir.

Seçili çift takip raporuna eklenir. Seçim oturuma özgüdür. Kayıtlar şifreli proje yedeğinden geri yüklenince çift yeniden seçilebilir. Farklı bileşim, parti ve ekipman kullanılan denemeler tek başına bir taşıyıcının üstünlüğünü göstermez.

### Brix ile su dengesi

**Ekstraksiyon → Brix** bölümünde sakkaroz çözeltisi veya sulu ekstrakt seçin. Yöntem ve cihaz rumuzunu, başlangıç tartımını, başlangıç ve hedef °Bx değerlerini girin. Sulu sıvı ekstraktın ölçülen ürün kütlesi tek seferlik kopyalanabilir. Kaynaktaki sonraki değişiklikler için yeniden kopyalayın. Okumalar aynı yöntemle 20 °C referansına düzeltilmiş olmalıdır. Uygulama sıcaklık dönüşümü yapmaz.

Yalnız su miktarının değiştiği varsayımıyla son kütle = ilk kütle × başlangıç °Bx / hedef °Bx. Örneğin 75 kg %40 sakkaroz çözeltisini 20 °Bx düzeyine seyreltmek için teorik olarak 75 kg su eklenir. Çözünürlüğü ve prosesin uygulanabilirliğini ayrıca kontrol edin. Ekstraktlarda görünür Brix ile elde edilen tahmini refraktometrede yeniden doğrulayın. Kuru madde, aktif madde ve şeker analizlerini ayrı tutun.

Son tartım ve okuma isteğe bağlı bir çifttir. Ölçüm eksi hedef farkı ile başlangıca göre sakkaroz eşdeğeri farkı raporlanır. **Numune kaydını hazırla** ile o andaki girdilerin bir kopyasını seçili projeye taşıyın. Talep sürümünü, numuneyi ve sorumluyu seçerek onaylayın. Ham verilerden hesap tekrar üretilir. Kurutma taslağı ve reçete değişmez.

### Analiz belgesine göre aktif madde ve parti dengesi

1. Projede aynı talep sürümüne bağlı iki farklı hammadde partisi için numune açın. Her birinin **Hammadde · COA kontrolü** kaydında aynı aktif madde adını ve analiz yöntemini kullanın. Belgedeki kütle payı için %, % k/k, g/kg veya mg/kg girin. Şartname ve belgedeki birim bir kontrol içinde birebir eşleşmelidir.
2. Analiz esasını tartılan ürün veya kuru baz olarak seçin. Kuru bazda aynı numune için ayrıca **Toplam kuru madde** kontrolü kaydedin. Nem, Brix, renk gücü ve bağlı olmayan diğer ölçümler bu değeri tamamlamaz. Önceden kaydedilmiş ve analiz esası belirtilmemiş belgeler otomatik sınıflandırılmaz.
3. **Aktif madde · Parti karşılaştırması** işleminde referans ve adayı seçin. Ticari preparat miktarını ve aktif içermeyen dengeleme bileşenini elle girin veya formülasyondaki A ya da B pigmentini ve ana taşıyıcıyı alın. Girdilerin aynı aktif madde ve uyumlu ticari form için olduğunu, dengelemenin uygulanabilirliğini kontrol edin. Diğer girdiler oransal ölçeklenir.
4. Örneğin 100 kg reçetede 8 kg preparatın tartılan üründe %25 aktifi, 2 kg aktif madde sağlar. Adayın kuru bazda %50 aktif ve %40 kuru maddesi varsa tartılan üründe %20 aktiftir. Hedef 250 kg için bu girdinin aktif katkısı 5 kg, aday tartımı 25 kg olur. Referans reçetede 40 kg olan dengeleme bileşeni yeni partide 95 kg, diğer bileşenler toplamı 130 kg olur.
5. Önizlemeyi onaylayıp **Kayda ekle** ile taslağı saklayın. Rapor kütle eşdeğerliğini gösterir. Reçete, onay ve stok kayıtları değişmez. Toplam ürün aktif derişimini bulmak için başka kaynaklardan gelen aktifleri de değerlendirin. Faz uyumu, su yükü, renk, proses ve stabilite için ayrıca pilot yapın.

Açık uygunsuzluk, eksik veya sınır dışı kontrol, aynı özelliğin daha yeni kaydı ya da daha ileri kontrol tarihi yeni karşılaştırmayı durdurur. Tekrar kontrolünü gerekçesiyle kaydedin. Sonraki değişikliklerde önceki hesap proje geçmişinde korunur ve yeniden değerlendirme uyarısı verilir.

### Eşit aktif miktarında maliyet karşılaştırması

Kayıtlı **Aktif madde · Parti karşılaştırması** altında **Eşit aktif miktarında maliyeti karşılaştır** bölümünü açın. Tek para birimi seçip referans, aday ve dengeleme girdisinin kg fiyatlarını girin. Bedelsiz bir malzeme için 0 yazın. Geçmişteki COA kontrolü artık geçerli değilse önce belge ve kalite durumunu yeniden inceleyin.

Hesap yalnız değişen iki girdiyi içerir. Diğer girdilerin, prosesin ve verimin aynı kaldığını varsayar. Başabaş fiyatı, aday ve dengeleme giderleri toplamını referans ve dengeleme giderleri toplamına eşitleyen aday kg fiyatıdır. Örneğin referansta 20 kg × 10 TL ve 100 kg × 2 TL toplam 400 TL eder. Adayda 25 kg × 9 TL ve 95 kg × 2 TL toplam 415 TL eder. Bu durumda aday kg fiyatı 8,40 TL olduğunda iki tutar eşitlenir.

Fiyatlar açık karşılaştırmada kalır. Bölümü kapatmak, uygulama sekmesini değiştirmek, para birimini değiştirmek veya temizleme düğmesine basmak fiyatları sıfırlar. Fiyatlar ve maliyet sonuçları takip raporuna, şifreli proje yedeğine ve eşitleme kayıtlarına eklenmez.

### Numuneye özel teknik veri sayfası

1. **Projeler ve Numuneler** bölümünde takip projesini seçin. Talep sürümü için bir numune kaydı açın. **Ürün spesifikasyonu · Belge sürümü** işleminde numuneyi, kaynak belge rumuzunu, sürümü ve tarihini girin. En az bir belgeli özellik kaydedin. Müşteri veya tedarikçi adı, fiyat, gizli reçete ve belge metni eklemeyin.
2. Sürümü yenilerken yeni bir belge rumuzu ve sürüm bilgisi kullanın. Yeni sürümde geçerli tüm özellikleri yeniden girin. Boş alanların önceki belgelerden devralınmaması, geçerliliği kalmamış iddiaların taşınmasını önler. Önceki kayıtlar geçmişte kalır. Çakışan iki sürüm otomatik birleştirilmez.
3. Numunenin geçmişindeki **Teknik veri sayfasını aç** düğmesine basın. Alternatif olarak **Raporlama → Teknik veri sayfası · Numune** altında talep sürümünü ve numuneyi seçin. Talep hedefleri, ürün spesifikasyonu, parti analiz belgesi ve ölçümler ayrı gösterilir. Taslak her açıldığında kayıtlı bilgilerden yeniden hesaplanır.
4. Parti kimliği farklı veya incelemesi eksik COA sonuçları sayı olarak yayımlanmaz. Tekrar kontrolü yapılan sonuçların son kayıtları kullanılır. Aynı özelliğin bağımsız kontrolleri açıkça işaretlenir. Aynı partide veya kaydedilmiş girdi partilerinde açık sorun varsa inceleme uyarısı çıkar. Diğer partilerin ölçümleri bu belgeye eklenmez.
5. **Raporu Kopyala** veya **Yazdır / PDF Al** seçili taslağı kullanır. Taslak iç inceleme içindir. Kullanıcının girdiği teknik alanlar ve rumuzlar çıktıda bulunabilir. Paylaşmadan önce gizliliği, yöntemleri, belge geçerliliğini ve uygunluğu yetkili ekiple doğrulayın. Tüm sürümler ve proje içi bulgular için ayrı takip projesi raporunu kullanın.

#### Taslaktan eksik kayda dönme

Teknik veri sayfasındaki işlem düğmeleri o numuneye göre hazırlanır. Belge gerekiyorsa spesifikasyonu, eksik analiz için COA kontrolünü, sınır dışı veya belirsiz COA için tekrar kontrolünü açın. Tekrar kontrolünde önceki özelliğin ve şartnamenin bilgileri taşınır. Yeni belge sonucu ve tekrar gerekçesi kullanıcıya bırakılır. Açık uygunsuzlukta plan veya etkinlik adımı gösterilir. Diğer numunelerin sorunlarını incelemek için parti izini açın.

İşlemi kaydettikten sonra **Teknik veri sayfasına dön** düğmesi aynı numuneyi yeniden açar. Yeni kayıtlar uyarı listesini günceller. İşlem düğmelerinin kalmaması onay anlamına gelmez. İç yönlendirmeler baskı ve kopya metnine eklenmez.

### Pazar incelemesini numuneye bağlama

1. Satış veya formülasyonda hedef ülke, kategori, katkı kimliği, kullanım amacı, kaynak, kontrol tarihi ve koşulu girin. **Proje kaydını hazırla** ile incelemeyi uygun talep sürümüne kaydedin. Birden fazla hedef pazarda her pazarın kanıtı ayrı tutulur.
2. İlgili numunenin teknik veri sayfasında **Pazar incelemesi bağla** işlemini açın. Projelerde de **Pazar incelemesini numuneye bağla** işlemini seçebilirsiniz. Yalnız aynı talep sürümündeki kayıtlar sunulur. Ticari formu, numuneyi, kategoriyi ve kullanım kapsamını kontrol edin. Bağlantı yasak ve sınır aşımı dahil tüm bulguları korur.
3. Sayısal bir sınır girildiğinde ilk incelemenin preparat dozu talep dozundan farklıysa ikinci senaryo hesaplanır. Yalnız ana preparatın dozu değişir. Ek kaynaklar, analit yüzdeleri ve varsa ürün yoğunluğu sabit kalır. Hedef doz yoksa yerine varsayılan doz konmaz. Kontrol edilen form veya analit değişmişse yeni inceleme hazırlayın.
4. Taslakta belge ve ürün ayrıntıları için inceleme numarası kullanılır. Kaynak metni ve girdi adları iç raporda kalır. **Pazar bağlantısını ayır** ile hatalı eşleşmeyi gerekçeyle iptal edebilirsiniz. İlk kayıt silinmez. Bağlantıyı kaldırmak bir sorunun çözüldüğü anlamına gelmez.

Sınır, istisna, kaynak güncelliği ve ürünün hangi kategoriye girdiği kullanıcı tarafından doğrulanır. Hesap ve belge bağlantısı hukuki uygunluk ya da üretim onayı vermez.

## Çalışma alanında gezinme

Masaüstünde sol menüyü, telefonda yatay bölüm listesini kullanın. **Araç ara** düğmesi veya Ctrl K (Mac’te ⌘ K) ile bölüm adını ya da “kütle dengesi”, “BBI”, “titrasyon” gibi bir terimi yazın. Yön tuşlarıyla seçin, Enter ile açın. Escape aramayı kapatır. Arama yalnızca uygulamanın sabit menü başlıklarında yapılır.

Genel bakıştaki altı araç, ilgili ölçüm alanına gider. Proje masası talebi yerelde değerlendirir. Sayfa her açıldığında yerel mühendislik seçilir. Dış inceleme için sağlayıcıyı bilinçli olarak seçin ve **API Ayarı** bölümünde bağlantı durumunu kontrol edin. Paylaşılmaması gereken müşteri ve şirket bilgilerini girmeyin.

## Formülasyon yöntemi ve revizyon kaynağı

**Formülasyon → Formülasyon yöntemi** üzerinden seçim yapın. Otomatik yöntem yalnızca seçtiğiniz kaynakları dikkate alır.

- Kaynak yoksa yeni bir taslak açar. Kaydedilmemiş değişiklikleri değiştirmeden önce onay ister. Ekrandaki değerleri koruyarak bağımsız bir reçete açmak için **Ekrandaki taslağı ayrı kaydetmeye hazırla** ardından **Kütüphaneye Kaydet** düğmesini kullanın.
- Tek kaynakla düzenleme son sürümden başlar. Mevcut sürüm korunur. Başka bir sekmede kaynak değişirse kaydetme durur. Eski bir sürüm kütüphaneden yüklenirse yeni bir çalışma olarak açılır.
- İki yerel kaynak seçilirse uyumlu ticari form ve proses koşulları karşılaştırılır. Bileşim farkı, bileşen bazındaki mutlak yüzde puan farklarının yarım toplamıdır. Eşleşen bileşenler aynı ad, işlev ve ticari forma sahip olmalıdır. Bu gösterge renk gücü veya duyusal benzerlik ölçmez. A payı girilmeden harman kaydedilemez. Şirket arşivinin ham içeriği bu yönteme aktarılmaz.

Kaydetme hedefini yöntem kartındaki bilgi satırından kontrol edin. Proje veya pigment değiştiyse kaynağı yeniden değerlendirin. Kütüphanedeki sürüm zinciri bir üretim onayı değildir.

## v138 · OpenAI ve tesis defteri

[Stüdyo kullanım kılavuzu](docs/studyo-v138.md) · [Teknik değişiklikler ve geri dönüş](docs/v138.md)

Node 24 ile `npm ci --ignore-scripts`, `npm test`, `npm run check:release`, ardından `npm start`. Ana ekran stüdyodur. Doğrudan laboratuvar görünümü için adresin sonuna `/#laboratuvar` ekleyin. Yeni tarayıcı kontrolü `node scripts/browser-infinity.cjs` ayrı test ortamında playwright-core ve BROWSER_PATH ister. Üretim kurulumu yalnız OpenAI kullanır. Mevcut sunucu ayarlarını koruyun. Güncel akışta AI_STRATEGY=openai ve CHEMLAB_GEMINI_ENABLED=false. Yetkilendirilmiş Responses kurulumu için CHEMLAB_OPENAI_ENABLED, OPENAI_MODEL, OPENAI_API_KEY, CHEMLAB_FACTORY_RD ve CHEMLAB_SPECIALIST_AGENTS kontrol edilir. CHEMLAB_OPENAI_WEB_RESEARCH arama maliyeti doğurabilir. Model, limit ve yetki onayı olmadan dış AI açmayın.
