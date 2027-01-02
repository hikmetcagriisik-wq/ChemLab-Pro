# Stüdyo v198 · Açık veri ve arama kaynakları

AB gıda katkısı veri tabanı (Avrupa Komisyonu API, “food-additives/download”, CC BY 4.0), alınma 2027-01-02, son işlenen mevzuat 2026-01-29; yeniden üretim: `node scripts/build-eu-additives.mjs`. Geliştirme aramaları: Europe PMC (makale ve SRC:PAT patent), DOAJ, Crossref; DOAB, Espacenet, Google Akademik ve EFSA yalnız bağlantıdır (DOAB API bu ortamdan 403 verdi). Kütüphane fikirlerindeki sayılar genel başlangıç değeridir, kaynak özetlerinden doğrulanmış değildir.

# Kaynak dizini

## v185 · Karamel, renk ölçümü ve pazar kaynakları

Bağlantılar `public/factory.js` içindeki SRC listesindedir. Başlıcaları: [AB 231/2012](https://eur-lex.europa.eu/eli/reg/2012/231/2026-11-08/eng), [JECFA karamel monografı](https://www.fao.org/fileadmin/user_upload/jecfa_additives/docs/monograph11/additive-102-m11.pdf), [OEHHA 4-MEI](https://oehha.ca.gov/proposition-65/4-methylimidazole-4-mei-fact-sheet), [US 11,058,127](https://patents.justia.com/patent/11058127), [US 4,784,696](https://patents.justia.com/patent/4784696). Bu metinler arama özetleri düzeyinde okundu, tam metin erişimi bu ortamda kapalıydı.

## v183 · Renk kararlılığı ve emülsiyon bulguları

Bağlantı, yıl ve kısa bulgu listesi `public/evidence.js` içindedir. Kaynaklar makale özeti düzeyinde okundu. Canlı arama Europe PMC, DOAJ ve Crossref üzerinden, yalnız sabit İngilizce terimlerle yapılır.

## v180 · Kolon hattı, renk ve emülsiyon kaynakları

- Antosiyanin reçinesi: [AB-8 ile ahududu, 3,5 BV yükleme ve etanol–su elüsyonu](https://pmc.ncbi.nlm.nih.gov/articles/PMC10563728/). Siyah havuç sprey kurutma: Ersus ve Yurdagel, J. Food Eng. 80(3), 805–812, 2007.
- Fikosiyanin: [fosfat tampon ekstraksiyonu](https://pubmed.ncbi.nlm.nih.gov/31999367/), [pH 5–7 ve 40–45 °C altı kararlılık](https://pmc.ncbi.nlm.nih.gov/articles/PMC8022431/).
- Kurkumin: [etanol ekstraksiyonu ve kristalizasyon](https://pmc.ncbi.nlm.nih.gov/articles/PMC10535260/). Lutein sabunlaştırma: US5648564. Karotenoid emülsiyonları: US8722129, US10004670.
- Çözücüler: [2009/32/EC](https://legislation.gov.uk/eudr/2009/32/annexes). Katkı saflığı: [231/2012](https://eur-lex.europa.eu/eli/reg/2012/231/2026-08-18/eng). E163 ve E160c sınırları bu çalışmada doğrulanmadı.
- Türkiye: [13.10.2023 katkı yönetmeliği](https://www.resmigazete.gov.tr/eskiler/2023/10/20231013M1-1.htm). Yeni taslak görüşe açılmıştı, yayımlanmış son metin bulunamadı.
- [Jagua mavisi EFSA görüşü](https://pubmed.ncbi.nlm.nih.gov/41334145/). Yetki düzenlemesi bulunamadı.
- [Duman aromaları](https://food.ec.europa.eu/food-safety/food-improvement-agents/flavourings/smoke-flavouring-renewals-existing_en): yenilenmeyen ürünler için geçiş süresi var.
- [OpenAI hız sınırları](https://developers.openai.com/api/docs/guides/rate-limits), [Claude özel bağlayıcıları](https://claude.com/docs/connectors/custom/remote-mcp).

Danışmandaki diğer oran, kolon boyu, süre ve sprey sıcaklıkları pilot varsayımıdır.

## v179 · Sektör bülteni kaynakları

[openFDA gıda geri çağırmaları](https://open.fda.gov/apis/food/enforcement/), [FSA gıda uyarıları](https://data.food.gov.uk/food-alerts/ui/reference), [Federal Register](https://www.federalregister.gov/developers/documentation/api/v1), [EFSA akışları](https://www.efsa.europa.eu/en/rss) ve [GDELT DOC 2.0](https://blog.gdeltproject.org/gdelt-doc-2-0-api-debuts/). 31.12.2026 tarihinde openFDA, FSA, Federal Register ve EFSA gerçek yanıtlarıyla okundu. GDELT geliştirme adresini kota nedeniyle reddetti, biçimi yalnız sentetik kayıtla sınandı. Başlıklar uygunluk, risk veya pazar kanıtı sayılmaz.

## v178 · Kütle bazlı doz karşılaştırması

Birim dönüşümleri kütle oranının tanımına dayanır. Testler için oluşturulan uzman sınırları gerçek ürün, klinik veri veya mevzuat referansı değildir. Girdi kaynağı olan model ve doğrulanmış laboratuvar ölçümü ayrı değerlendirilir.

## v177 · Kişisel planın hata durumları

[OpenAI hata yönetimi](https://developers.openai.com/siwc/token-sharing-open-source/errors-and-recovery) ve [model yanıt akışı](https://developers.openai.com/siwc/token-sharing-open-source/models-and-inference) kişisel kullanım reddini, geçici kesintiyi ve akışın tamamlanmasını değerlendirmek için kullanıldı. Belgeler bu hesaba izin verildiğini göstermez.

## v176 · İstenmeyen bileşenler

Hariç tutma örnekleri sentetik talep ve sentetik adaylardır. Eş anlamlı terimler teknik eşleşmeye yardım eder. Formül adı ve bileşen adı, ürünün saflığı veya mevzuata uygunluğu konusunda yeterli kanıt sağlamaz. Resmî hüküm, alerjen uygunluğu veya beslenme beyanı üretilmez.

## v175 · Araştırma konularının kaynağı

Ürün kataloğundaki genel teknik adlar, pigment ailesi, işlem türü ve belirtilen hedefler araştırmanın konusunu sınırlar. Konu eşleşmesi yayın, doğrulanmış yöntem veya ticari ürün belgesi sayılmaz. Deney önerisine dayanak olan pasajın yerel kimliği ve alıntısı ayrıca kontrol edilir.

## v174 · Özel kaynak sınırı

Yerel dosyaların sayımları yalnız kapsam incelemesine yarar. Dosya ve sayfa adları, tartımlar, bileşim grupları ve belge kodları harici arama ya da model girdisi olamaz. Aynı isim ve oranların eşleşmesi kaynak bağımsızlığı veya teknik geçerlilik kanıtı değildir.

## v173 · Kişisel oturum

[Resmî başlangıç](https://developers.openai.com/siwc/quickstart) ve [model kataloğu ve çıkarım](https://developers.openai.com/siwc/token-sharing-open-source/models-and-inference) referansları. Modelin listede görünmesi hesap bakiyesini, belirli bir isteğin başarısını veya teknik iddiayı doğrulamaz. Erişim ve ek kredi ayarlarının doğrulaması kullanıcı hesabında yapılır.

## v172 kaynakların deney geçmişinde korunması

Modelin verdiği kimlikler yalnız alınan metinlerle eşleştirilir. Yöntem ve risk ile birlikte seçilen metin bölümünün yerel kopyası, başlık, HTTPS bağlantısı, varsa yıl ve erişim türü saklanır. Tam metin araştırması varsayılmaz. Yedek açarken kaynak bölümü tekrar hesaplanır. Bağlantının güncelliği ve teknik uygulanabilirliği ayrıca incelenmelidir. Sentetik kaynaklar bilimsel kanıt değildir.

## v171 aşama incelemesi

Önerideki kaynak kimliği ve bölüm numarası yalnız alınmış, hariç tutulmamış, tekil ve metni mevcut kayıtlarda aranır. Bağlantı ve alıntı yerel kayıttan gösterilir. Kaynak bulunmazsa öneri hipotez olarak kalır. Sentetik test yayınları bilimsel dayanak olarak kullanılmaz.

## v170 kayıt izlenebilirliği

Yerel verinin karşılaştırılması ve yedeklerden yeniden oynatılması yazılım denetimidir. Fiziksel deneme, dış model değerlendirmesi veya yeni bir bilimsel yayın kanıtı oluşturmaz. Sentetik doğrulama koşulları TEST_MATRIX.md içinde listelenir.

## v169 karşı deneyleri

İki ölçümün aralık karşılaştırması yerel aritmetik kuralıdır. Deney yorumu operatör beyanı olarak tutulur. Karar sınırları hakkında aşağıdaki MET-168-01 kaydı geçerlidir. Yeni bir yayın, model doğruluğu veya gıda mevzuatı doğrulaması iddia edilmiyor.

## v168 ölçüm kararları

**MET-168-01** · [JCGM 106, The role of measurement uncertainty in conformity assessment](https://www.bipm.org/documents/20126/2071204/JCGM_106_2012_E.pdf#page=28) · 2012 · BIPM, tam metinden bölüm 8.1.1–8.1.2.

Yöntem, tolerans ve kabul aralıkları ile belirsizliğin karar kuralındaki rolünü açıklıyor. Genel metroloji rehberidir. Gıda matrisi, pH veya sıcaklık deneyi içerdiği varsayılmamalı. ChemLab’ın ölçüm karşılaştırmasından tek başına resmî uygunluk çıkarılamayacağını destekler. Uygulamanın belirli bir yöntemi veya cihazı doğruladığı anlamına gelmez.

## v164 kişisel plan

- [Resmî başlangıç](https://developers.openai.com/siwc/quickstart) ve [yerel uygulama örneği](https://developers.openai.com/cookbook/articles/sign-in-with-chatgpt) kişisel kullanımın sınırları için incelendi.
- [Kimlik ve izin](https://developers.openai.com/siwc/token-sharing-open-source/sign-in) ile [katalog ve akış](https://developers.openai.com/siwc/token-sharing-open-source/models-and-inference) ayrı denetlenir. Yetkili model kataloğu ve tamamlanmış Responses yanıtı beklenir.
- [Kullanım koşulları](https://openai.com/policies/sign-in-with-chatgpt-terms/) kullanıcı hesabına veya bu kurulumun uygunluğuna ilişkin teyit sağlamaz.

## v151 sağlayıcı erişimi

- [OpenAI hata kodları](https://developers.openai.com/api/docs/guides/error-codes) API anahtarının aylık sınırını, proje ve kuruluş sınırlarını, bakiye tükenmesini ve istek hızını ayrı sınıflandırıyor. Hesaba özel kalan kredi bu belgeden çıkarılamaz.
- [OpenAI hız sınırları](https://developers.openai.com/api/docs/guides/rate-limits) süre ve tekrar başlıklarını açıklıyor. Yerel kural, sağlanan sürelerden daha uzun olanı bekler. Zaman bilgisi olmayan geçici 429 için 15 dakika uygulama varsayımıdır. Süre sonunda istek otomatik gitmez.
- [API anahtar ayarları](https://platform.openai.com/settings/organization/api-keys) hesap erişimi gerektirir. Çalışan sunucuda kullanılan anahtarın harcama sınırını yalnız yetkili kişi kontrol etmelidir.

## v149 parti incelemesi

- [AB 2023/915, madde 2](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=celex%3A32023R0915). Ek I kapsamındaki bulaşan üst sınırını aşan gıda ile uygun gıdanın karıştırılması yasağı, analitik düzeltme ile bulaşan sorununun ayrılmasına örnektir.
- [AB 178/2002, madde 14 ve 18](https://eur-lex.europa.eu/eli/reg/2002/178/oj?eliuri=eli%3Areg%3A2002%3A178%3Aoj). Güvenlik ve izlenebilirlik çerçevesi. Bu örnekler Türkiye veya başka bir ülke için kategoriye özel izin sağlamaz. Pazar, kategori, geçerli tarih ve güncel resmî metin ayrıca incelenmelidir.
- [IUPAC Gold Book, pH](https://goldbook.iupac.org/terms/view/P04524/plain). Tanım hidrojen iyonu aktivitesine dayanır. Hesapta ölçülen titrasyon noktaları arasında ara değer kullanılır. pH değerleri kütlece ortalanmaz.
- [ISO 2173, kapsam ve tanım](https://www.iso.org/obp/ui?_escaped_fragment_=iso%3Astd%3Aiso%3A2173%3Aed-2%3Av1%3Aen). Meyve ve sebze ürünlerinde refraktometrik çözünebilir katı madde ölçümünün açık kapsamı incelendi. Sakkaroz eşdeğeri ile toplam kuru madde ayrılır. Bu referans tüm matrislerde doğrusal Brix karışımı doğrulamaz.


## v148 süreç tahmini

- [Hyndman ve Athanasopoulos, Forecasting, Principles and Practice, 3. baskı, bölüm 5](https://otexts.com/fpp3/toolbox.html). Tahmini yalnız eski gözlemlerle oluşturma ve ortalama mutlak hatayı değerlendirme için yöntem kaynağı. Uygulama aynı geçmiş partinin ilerideki numunesini tahmin girdisine katmaz. Bu kitap karamel kinetiğini, tesisin ölçüm sıklığını veya seçim eşiklerini doğrulamaz.
- [OIML R 108](https://www.oiml.org/en/publications/recommendations/108/) meyve sularında refraktometrik şeker ölçümü kapsamındadır. Karamel veya diğer matrislerde yöntem eşdeğerliği çıkarılmadı.


10 Aralık 2026 tarihinde incelenen genel başvuru sayfaları

- [ISO 22000](https://www.iso.org/standard/22000) ve [ISO kayıt sayfası](https://www.iso.org/standard/88410.html). Sürüm kontrolü için kullanılır.
- [BRCGS Food Safety](https://www.brcgs.com/our-standards/food-safety) ve [pozisyon belgeleri](https://www.brcgs.com/document-resources-position-statements/). Kalite panosunda güncel yayına yönlendirme sağlar.

Bu bağlantılar lisanslı standart metninin incelendiğini veya tesis uygunluğunu göstermez. Yeni yöntemlerde kaynak, tarih, geçerlilik sınırı ve test verisi ilişkilendirilmeli.

10 Aralık 2026 · [Sharma, Wu ve Dalal, 2005, CIEDE2000](https://www.hajim.rochester.edu/ece/sites/gsharma/ciede2000/). CIELAB ve birim parametrik katsayılar için 34 referans çiftinin tümü 0,00005 mutlak hata sınırında doğrulandı. Temsilî çiftler regresyon paketinde. Hunter Lab değerlerine uygulanmaz.

[Doğal renklerin stabilitesi](https://pmc.ncbi.nlm.nih.gov/articles/PMC12469493/) ve [mayonez emülsiyon yapısı](https://pmc.ncbi.nlm.nih.gov/articles/PMC9114219/) · 10 Aralık 2026. Bilimsel yayınlar, ön taramada pH, ışık, ısı ve faz yapısını değerlendirmek için genel dayanak sağlar. Belirli ürünlerde eşik, proses süresi veya izin kanıtı oluşturmaz.

Kalite kontrolü için [Codex CXC 1-1969](https://www.fao.org/fao-who-codexalimentarius/codex-texts/codes-of-practice/en/), [FSSC yayınları](https://www.fssc.com/fssc-22000/scheme-documents/) ve [FDA önleyici kontroller](https://www.fda.gov/food/food-safety-modernization-act-fsma/fsma-final-rule-preventive-controls-human-food) incelendi. Uygunsuzluk takibi ve doğrulama için genel dayanak. Ürün ve tesis özelinde uygunluk hükmü verilmez.

Yedek tasarımında [MDN AES-GCM](https://developer.mozilla.org/en-US/docs/Web/API/AesGcmParams) ve [OWASP PBKDF2](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) başvuru kaynakları kullanıldı. CLP v1 dosyasında PBKDF2-HMAC-SHA256, 600000 yineleme, rastgele 16 bayt tuz, AES-256-GCM ve rastgele 12 bayt IV kullanılır. Bu testler bağımsız güvenlik denetimi sağlamaz.

[NIST ölçüm el kitabı, doğrusal kalibrasyonun ters uygulanması](https://www.itl.nist.gov/div898/handbook/mpc/section3/mpc366.htm). Ölçüm yanıtının derişime dönüştürülmesi için temel model. En az üç ayrı düzey, pozitif eğim ve ekstrapolasyon engeli uygulamanın ön kontrolleridir. Yöntem validasyonu ayrıca gerekir.

Gıda pilotu için [mayonezde bileşenlerin emülsiyon yapısına etkisi](https://pmc.ncbi.nlm.nih.gov/articles/PMC9114219/), [domates salçasının reolojisi ve ketçap kalitesi](https://www.sciencedirect.com/science/article/pii/S0023643807002915) ve [gıda tozlarının harmanlanması](https://www.sciencedirect.com/science/article/abs/pii/B9780323988209000673) kaynaklarının açık özetleri kullanıldı. Faz, kıvam ve ayrışma kontrollerine dayanak sağlar. Ticari doz, proses süresi veya raf ömrü çıkarılmadı.

[OpenAlex erişim koşulları](https://help.openalex.org/api/authentication/) · Uygulama anahtarsız erişim dener. Başarı varsayılmaz. Kota uyarısında yeni aramalar sunucuda bekletilir. Kaynak kayıtlarında açık erişim, geri çekilme beyanı, DOI veya OpenAlex tanımlayıcısı denetlenir. Tam metin incelemesi yapılmış sayılmaz.

Özel eşitleme için [Render disk kalıcılığı](https://render.com/docs/disks), [Node dosya bağlantıları](https://nodejs.org/api/fs.html#fspromiseslinkexistingpath-newpath) ve [OWASP REST güvenliği](https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html) incelendi. Üretimde kalıcı depolama ve ayrı erişim denetimi gerekir.

PostgreSQL seçeneği için [Supabase erişim anahtarları](https://supabase.com/docs/guides/getting-started/api-keys), [erişim denetimleri](https://supabase.com/docs/guides/database/secure-data) ve [değişiklikler](https://supabase.com/changelog) incelendi. Hizmet anahtarları yalnız sunucuda tutulur. Çalışma alanı izinlerini sunucu doğrular.

[FCC paprika oleoresin](https://doi.usp.org/USPFCC/FCC_F104200_03_01.html) doğal oleoresinin su ve yağdaki davranışı için kullanıldı. Modifiye preparatlar için ayrı TDS gerekir. [İçecek sistemlerinde antosiyaninler](https://pmc.ncbi.nlm.nih.gov/articles/PMC8814286/) renk stabilitesinin kaynağa ve ortama bağlı olduğunu gösterir. Evrensel pH eşiği çıkarılmadı.

[Emülsiyonda tabaka ölçümü, bölüm 2.11](https://pmc.ncbi.nlm.nih.gov/articles/PMC9655322/) serum yüksekliği ile toplam yüksekliği oranlar. Uygulama seçilen tabakanın yüksekliğini raporlar. Ürün ve deney koşuluna özgü eşik aktarılmadı.

[Gemini sınırları](https://ai.google.dev/gemini-api/docs/rate-limits) proje kapsamında uygulanır. [Fiyat sayfası](https://ai.google.dev/gemini-api/docs/pricing) modelin genel koşullarını gösterir. Hesaba ait kullanılabilir kota bu iki kaynaktan çıkarılamaz.

### Pazar kontrolü için başlangıç kaynakları
[TGK 23.10.2026 dizini](https://www.tarimorman.gov.tr/GKGM/Belgeler/Duyurular/Kodeks_Calismalari/mevzuat-listesi-23.10.2026.pdf#page=3), [AB katkı veri tabanı](https://food.ec.europa.eu/food-safety/food-improvement-agents/additives/database_en), [FDA renk katkıları](https://www.fda.gov/food/color-additives-information-consumers/color-additives-foods), [Codex GSFA](https://www.fao.org/gsfaonline/additives/search.html). Bağlantılar araştırma başlangıcıdır. Uygulama bu sayfalardan izin, sayısal sınır veya geçerlilik tarihi çıkarmıyor. Her pazar için yürürlükteki metni ve istisnaları ayrıca inceleyin.

Araştırma defterinde OpenAlex künyesi, resmî mevzuat sayfası ve kullanıcı yorumu ayrıdır. Yayın yılı, DOI bağlantısı, kullanıcı kontrolü, uygulanabilirlik ve güvenilirlik gerekçesi yerel kayıtta tutulur. Otomatik DOI eşleşmesi yapılmaz. Şirket deneyimi, varsayım ve deneysel tahmin bilimsel kayıt yerine kullanılmaz.

Canlı denemede /api/research üzerinden “Antosiyanin pH” için sekiz açık yayın künyesi ve sekiz DOI alanı döndü. DOI hedefleri ve makale sonuçları bağımsız doğrulanmadı. İlk denemede resmî kaynakların yanıt sayısı boş EUR-Lex yanıtlarını da içeriyordu. Ayrı belge denetiminde karakter kodlaması düzeltilerek dokuz Türkçe metin tanındı. Dört AB metni okunamadı. İçerik tanıma, ilgili düzenlemenin yürürlükte olduğuna dair kanıt sağlamaz.

### Titrasyon ve reaktif kimliği
[IUPAC titrasyon eğrisi](https://goldbook.iupac.org/terms/view/T06388) ve [PubChem potasyum karbonat](https://pubchem.ncbi.nlm.nih.gov/compound/potassium_carbonate) kaynaklarına başvuruldu. [NIOSH potasyum hidroksit](https://www.cdc.gov/niosh/npg/npgd0523.html) ve [NIOSH sodyum hidroksit](https://www.cdc.gov/niosh/npg/npgd0565.html) iş güvenliği referanslarıdır. İki ölçüm arasında doğrusal yaklaşım uygulamanın mühendislik varsayımıdır. Gerçek doz ve ürün güvenliği bu kaynaklarla doğrulanmış sayılmaz.


### Pigment kataloğu ve ısıl işlem

[Microalgae-Derived Pigments for the Food Industry](https://pmc.ncbi.nlm.nih.gov/articles/pmid/36827122/) derlemesindeki proses, ışık ve matris değerlendirmeleri pilot karşılaştırma yaklaşımı için incelendi. Ticari preparatın sıcaklık sınırı, spesifik reçete, doz, proses onayı veya mevzuat izni bu kaynaktan çıkarılmadı. Katalogdaki genel ısı değerleri yalnız ön tarama içindir.



### Karamel yoğunluğu

[FAO/JECFA, Caramel Colours, s. 5](https://www.fao.org/fileadmin/user_upload/jecfa_additives/docs/Monograph1/Additive-102.pdf#page=5) metodu su referansı, 100 mg/100 mL hazırlama, 1 cm küvet, 610 nm ve %0,1 katı madde esasını tarif eder. Uygulama yalnız kullanıcı tarafından doğrulanan bu koşullarda net A610 × 100 / kuru madde yüzdesini ayrı gösterir. Genel E1% ile sınıf uygunluğu veya yasal kabul kararı verilmez.


### E1% ile pilot doz karşılaştırması
[IUPAC Gold Book, Beer–Lambert yasası](https://goldbook.iupac.org/terms/view/B00626) homojen ve izotropik ortamda uygun spektral koşullarda absorbansın derişim ve optik yolla orantısını açıklar. Bu bağıntıdan türetilen tek dalga boyundaki eş sinyal hesabı, ticari formlar için yalnız karşılaştırılabilir hazırlama ve doğrulanmış doğrusal aralıkta bir pilot varsayımıdır. Bulanık son ürün, farklı spektral profil, bozunma ve faz dağılımı için görsel eşdeğerlik sonucu vermez.

### Sabit kesitli tüpte tabaka yüksekliği
[Çift emülsiyon çalışmasının 2.6.6 bölümünde](https://pmc.ncbi.nlm.nih.gov/articles/PMC13205174/) ayrılan alt serum yüksekliğinin toplam emülsiyon yüksekliğine oranı yüzde olarak izlenir. ChemLab Pro aynı geometrik oranı kullanıcı tarafından seçilen tek tabaka için raporlar. Üst serbest yağ veya üst kremalaşma ölçümüne bu çalışmanın yöntem adını, koşullarını veya bir kabul sınırını atamaz. Karşılaştırma tek serideki ilk gerçek okumaya göredir.

### Refraktometre ve görünür Brix
[USDA teknik kılavuzu, işlenmiş meyve ürünleri](https://www.ams.usda.gov/sites/default/files/media/TechnicalProceduresManual.pdf#page=27) şeker dışındaki bileşenlerin de okumaya etkisini açıklıyor. [OIV yöntem derlemesi, refraktometri](https://www.oiv.int/sites/default/files/publication/2023-05/Compendium%20MA%20complet_EN.pdf#page=65) üzüm şırası kapsamındaki sakkaroz kütle yüzdesi okumasını ve 20 °C referansına düzeltmeyi açıklıyor. Bu kaynaklardaki ürüne özgü tablolar başka ekstraktlara aktarılmadı. Kullanıcı aynı yönteme göre düzeltilmiş okumaları girer. Sulu ekstrakt için sabit sakkaroz eşdeğeri bir pilot varsayımıdır.

### Unified R&D studio
The curated local reference catalogue in public/rd-engine.js explicitly tags references as offline. Online evidence adds bounded focused searches for phase, emulsion, extraction and related technology; retrieved abstracts, official texts and public supplier pages are distinct evidence types. The client shelf stores up to 80 unique public records and retrieval dates, not confidential recipes. A catalogued URL does not establish authorization or a tested recipe.

### Yerel ek referanslar (pilot 10.2)
- Green Solvents for Extraction of Natural Food Colorants from Plants (Foods, 2024): https://doi.org/10.3390/foods13040605 — polar/lipofilik solvent seçimi ve stabilite; her sayısal pilotu doğrulamaz.
- Betalains ve proses koşulları: https://doi.org/10.1016/j.foodres.2016.08.034 — ısı, matris ve ekstraksiyon koşulu; doz/ürün spesifikasyonu değildir.
- FAO/JECFA Monographs 11: https://www.fao.org/4/i2358e/i2358e00.pdf — karamel sınıfı ve saflık; Türkiye/AB kategori izni ayrı.

## Renk denemesi · v144

- [NIST/SEMATECH e-Handbook 5.5.4 · Karışım deneyleri](https://www.itl.nist.gov/div898/handbook/pri/section5/pri54.htm). Genel deney tasarımı için bölüm metni incelendi. Kısıtlı oranlar, sabit toplam ve modelin yeterliliğini denetleme ilkeleri için kullanıldı. Yıl, gıda matrisi, pH, sıcaklık ve cihaza özgü kabul sınırları bu bölümden çıkarılmadı.
- Uygulama varsayımı başlangıç ile ayrı tek girdili denemelerin ölçümlerini negatif olmayan ve toplamı bir olan ağırlıklarla yaklaştırmaktır. Her tartım değişikliği eşit kütlede uyumlu baz ile dengelenir. Ara değer doğrusal kabul edilir. Gerçek pigmentlerin optik karışım yasası veya yöntem validasyonu değildir. Ayrı kontrol karışımı model seçimine girmez. Hata limiti kullanıcıya aittir. Kontrol yalnız bu noktadaki sapmayı gösterir.


## v152 · Deney tasarımı

- NIST/SEMATECH [merkezi bileşik tasarımlar](https://www.itl.nist.gov/div898/handbook/pri/section3/pri3361.htm) ve [uyumsuzluk ile saf hata](https://www.itl.nist.gov/div898/handbook/pmd/section4/pmd446.htm). Genel istatistik yöntemi. Gıda matrisi, sıcaklık, pH, cihaz sınırı veya işletme kabul kanıtı sağlamaz.
- Uygulama kuralı. İki kodlanmış etken için dört köşe ve dört kenar ortası kendi grupları içinde karıştırılır. Üç merkezle birlikte 11 satırdan sabit, iki doğrusal, etkileşim ve iki kare terimi eşit ağırlıklı en küçük karelerle kestirilir. Merkez kareler toplamı 2, geri kalan artık kareler toplamı 3 serbestlik derecesine bölünür. Kareköklere sırasıyla s ve u denir.
- Tahmin payı mutlak doğrusal ağırlıklar ile girilen belirsizliklerin çarpımları toplamına s ve u ekler. Yüzdesel güven düzeyi yoktur. En yüksek girdi belirsizliği B için s > 2B veya u > 2 max(s,B) olursa araç aday vermez. Eşikler uygulamaya ait sezgisel taramadır. Üç merkez tüm bölgede sabit varyansı veya zamana bağlı sürüklenmenin yokluğunu kanıtlamaz.
- 9 × 9 taramada ΔE00 üst ve verim alt sınırlarını birlikte sağlayan, ölçülmemiş ve fiziksel tahminler karşılaştırılır. İki ölçütte de daha iyi veya eşit bir ölçüm varsa aday elenir. Kalan baskın olmayan seçeneklerde her ölçüt kendi açıklığına göre ölçeklenir. Eşit ağırlıklı toplamda eşitlik olursa daha yüksek tahmin kaldıracı seçilir. Doğrulama ölçümü hedef içinde olmalı ve her iki fark da ilgili paylar toplamını geçmemelidir.


## v153 · Arşiv işlevleri

Bu sürümde bilimsel yöntem veya yeni dış kaynak eklenmedi. Yerel kullanıcı belge kodu ve sürümü girer. Uygulama belgenin gerçekliğini veya hammadde uygunluğunu doğrulamaz. Arşiv sayfası, dengeli yüzde tablosu ve karşılaştırılabilir işlev profili farklı sayımlardır.


## v154 · Uzman çalışma sırası

Yeni bilimsel veri eklenmedi. Çalışma sırası değiştirilse de uygun kaynak kümesi ve ölçüm ile model çıktısı ayrımı korunur. Teknik dayanakların gücü çağrı sayısından çıkarılamaz.

## v155 · Tahmin ve ölçüm

Hesap tanımı public/pilot-review.js içinde compareForecasts. Fark, ilk ölçüm eksi kayıtlı öngörü. Ortalama fark ve ortalama mutlak hata aynı sürüm, reçete, süreç, kütle, yöntem, test, lot, hedef ve hata payında hesaplanır. Kıyas için kayıt anında bilinen son uygun ilk ölçüm sabitlenir. Kıyasın iki hatası yalnız bu eşleşmelere dayanır. Geçmiş ölçümde aynı hedef şarttır, geçmişte bir tahmin girmek gerekmez. Yerel hesap tanımıdır. Yeni yayın, doğrulanmış başarı oranı veya ürün kabul sınırı iddiası yok.

## v156 · Lot referansları

public/lot-reference.js karşılaştırma kuralı. Kaynak alt ucu ölçüm eksi belirsizliklerin en küçüğü, üst ucu ölçüm artı belirsizliklerin en büyüğüdür. Yeni ölçüm aralığının alt ucundan kaynak üst ucu, üst ucundan kaynak alt ucu çıkarılır. Sıfır içerilirse aralıklar örtüşür. Bu betimsel karşılaştırma güven aralığı, lot eşdeğerliği, bağımsız numune veya ürün kabul kanıtı sağlamaz. Yeni bir literatür veya mevzuat iddiası yok.

## v157 · Windows API oturumu

[OpenAI başlangıç belgesi](https://developers.openai.com/siwc/quickstart) ve [kullanım koşulları](https://openai.com/policies/sign-in-with-chatgpt-terms/) kimlik girişi, istemci uygunluğu ve plan izinlerini ayırır. Bu istemci için yetki doğrulanmadı. Masaüstü seçeneği var olan Responses API bağdaştırıcısını ayrı ücret onayıyla kullanır. Ücret veya hesap bakiyesi varsayılmaz.
