# ChemLab Pro · Uzman incelemesi v154

## Çalışma kapsamı

CHEMLAB_FACTORY_RD=true ve CHEMLAB_SPECIALIST_AGENTS=true ile yetkili OpenAI üretim ve teknik danışma akışında dört panel çalışır. Aynı panelde birden fazla rol yer alır. Rol sayısı ayrı model ya da ayrı çağrı sayısı değildir. İlk iki grup, tasarım ve proses uygunluğunu ayrı değerlendirir. Üçüncü çağrıda denetçi her iki sonucu görür. Dördüncü çağrıda koordinatör ayrıca denetçinin tamamlanmış yanıtını alır. Aynı OpenAI modeli kullanılır. Varsayılan çalışma sıralıdır. Her panelden sonra, sunucuda izlenen iş için tamamlanmış notlar korunur.

Karşı inceleme ilk bulguyu rol kimliğiyle sabitler. Gıda güvenliği, formülasyon, proses, kalite ve mevzuatın yanında seçili rollerden ilk uygun alan eklenir. Öncelik sırası ekstraksiyon, kurutma, emülsiyon, renk, stabilite ve kimyadır. Diğer bulgular da iki çağrıda incelenebilir. Sayısal sınır denetimi tüm roller için devam eder. Bağlantılı kimlikler rolün kaynak kayıtlarıdır. İddianın yayın tarafından desteklendiğini tek başına göstermez.

Her aşama bu altı rol için durum, gerekçe ve deney bildirir. Aynı gerekçenin kopyalanması, yanlış rol veya geçersiz kayıt açık inceleme gerektirir. Eksik karşı inceleme ve teknik duruş sentezi durdurur. Tek bir duruş bile diğer görüşlerle kaldırılamaz. Uygulama metinlerin anlamca bağımsız olduğunu veya modelin gizli muhakemesini doğrulayamaz. Rol düzeyindeki tamamlanmış yanıt sayısı ve eşleşme sayısı ayrı değerlendirilir.

POST /api/expert/preview erişim denetimiyle hazırlanan işin teknik terimlerini, hedeflerini, rol adlarını ve olası en yüksek çağrı sayısını gösterir. Özel şirket kayıtlarını okumaz, iş başlatmaz ve model kredisi ayırmaz. Bu istek de hizmetin HTTP hız sınırına tabidir. Web araştırması etkin olduğunda tam kapsamlı fikir danışması en fazla 6 çağrı, yeni tasarım 14, revizyon 13 çağrıdır. Ücret modele ve kullanım miktarına bağlıdır. Önizleme model erişimini garanti etmez.

## Birlikte çalışabilen paneller

Tek sunucuda uzman panelleri etkinse, ana talep alanındaki **Uzman çalışma sırası** seçeneği yeni bir üretim veya fikir talebinin ilk iki çağrısını birlikte başlatabilir. Kullanıcı her iş için yeniden seçer. Bu iki grup birbirinin bulgularını görmez. Aynı teknik kapsam ve uygun kaynaklar iki gruba iletilir. Denetçi ikisini de bekler. Koordinatör ayrıca denetçinin kaydını alır. İşlem süresi sağlayıcıya ve göreve bağlıdır.

- İstemci, önizleme ve yeni istek gövdelerinde parallelPanels alanını true olarak yollar. Takip kimliği ve normal erişim izni gerekir. Önizleme çağrı tüketmez. Kapalı, çok sunuculu veya yerel sınırı yetersiz kurulumda eşzamanlı çalışma başlatılmaz.
- Yerel RPM ve RPD kullanıldığında önce iki panelin ve varsa daha önceki web çağrısının yeterli yeri olup olmadığı denetlenir. Araştırma sonrası iki panel için aynı süreçte tek rezervasyon yapılır. Kalan çağrıların bütçesi her adımda yeniden kontrol edilir. Sağlayıcı yönetiminde uzaktaki bakiye ve iki yerin gerçekten müsait olduğu doğrulanamaz.
- Toplam çağrı üst sınırı değişmez. İlk istek hata verse bile ikincisi karşı sisteme ulaşmış olabilir. Görev iptali iki isteği de durdurmaya çalışır. Başlamış isteklerin maliyeti geri alınamaz. 401 veya 429 sonrasında yeni çağrı ve devam izni verilmez.
- Tamamlanan panel, diğerinin durumundan bağımsız olarak kendi konumunda saklanır. Geçerli bir devam onayı verilirse sonuç yeniden kullanılır ve eksik aşamalar sıralı yürütülür. Yanıt alındığı bilgisi, içerik ve kaynak doğrulamasından ayrıdır.
- node scripts/browser-parallel.cjs sentetik model ve geçici yerel sunucu kullanır. --live sadece arayüz dosyalarını canlı hizmetten alır. Tüm API trafiği yerel test sunucusuna yönlendirilir.

## Kesilme ve tek kullanımlık onay

Yalnız tek sunucu ve etkin uzman panelleri için, açık araştırma tamamlandığında sunucu işin teknik kapsamını ve kaynaklarını saklar. Önceki kullanıcı metni, istek başlıkları, ham model cevabı ve özel arşiv satırları devam verisine eklenmez. Panel yanıtları ayrıştırılmış biçimde ve rol sırasıyla saklanır. Tasarım ve denetim adımları aynı girdi ve adım özetiyle eşleşirse önceki yapılandırılmış rapor veya denetim sonucu kullanılır. Adaylara aynı kütle, uygunluk, çeşitlilik ve bağımsız inceleme kontrolleri uygulanır. Eksik uzman görüşü veya kaynak kaydı onay sayılmaz.

- GET /api/expert/status aynı görev bileti ve ChemLab yetkisini gerektirir. Tamamlanmamış işte kullanıcıya yalnız ara özetler verilir. Geçici bağlantı hatası, sunucu kesintisi veya zaman aşımı sonrasında sunucu uygunluk koşullarını denetler. Uygunsa yanıttaki continuation kaydı teknik hedefleri, kalan çağrı tavanını ve rastgele bir defalık izni gösterir. Açık rapor ve kilitli adım kayıtları ayrı tutulur.
- POST /api/expert/continue aynı kimlik ve X-Expert-Job ile yalnız ticket alanını kabul eder. İstemci yeni istem, taslak, karar veya aşama gönderemez. Eski ana işlem tekrar başlatılmaz. Yetkilendirme, işin süresi, kullanım sınırı, imza, başka iş, kota ve önceden kullanılmış izin kontrol edilir. Günlük varsa devam hakkının tüketildiği kaydedilmeden model çağrısı başlamaz. İkinci başarısızlık sonrasında bir daha devam edilemez.
- DELETE /api/expert aktif işi veya bekleyen devam hakkını iptal eder. İptal edilen çağrılar maliyet doğurmuş olabilir. Durum sorgusu maliyetli bir aşamayı başlatmaz. Birden fazla sunucuda, 401/403/429 yanıtında, farklı modelde, farklı dağıtım sürümünde ve son dakikada devam sunulmaz. Render sürümü RENDER_GIT_COMMIT üzerinden ayırt edilir.
- İsteğe bağlı CHEMLAB_JOB_DIRECTORY için tek hizmetin özel ve kalıcı konumunu kullanın. Günlük yoksa iş yalnız bellekte yaşar. Tarayıcı bileti son ara notları korur. Bilet tek başına yeni bir sunucuda üretimi kaldığı yerden başlatamaz. Başlamış dış isteğin ücret durumu belirsiz olabilir. Cihazdaki izleme ve sunucudaki çalışma süresi uzatılmaz.

## Karar ve aktarım

Uygulama, preparat ve besleme için farklı kapsamlar kullanılır. Aynı metrik ve kapsamdaki teknik sınırlar karşılaştırılır. Birbirini dışlayan sınırlar veya aralık dışı açık hedef, tasarım çağrısını durdurur. Duruş nedeni ve doğrulama önerisi saklanır. Farklı deney noktaları tek bir ayara indirgenmez. Serbest metinlerdeki bütün çelişkilerin bulunduğu varsayılmaz. Kaynak kimliğinin varlığı iddiayı doğrulamaz.

Bir fikir yalnız yerel motorun seçilebilir adaylarından birinin kimliğini işaretleyebilir. Özel arşiv reçeteleri, tesis verileri ve kontrol sonuçları seçenek listesine eklenmez. Eşleşmeyen veya reddedilen fikirler pilot açamaz. Mevcut pilotla yeni deney ilişkisi yereldir. Kalıcı üretim ve resmî kabul otomatik yapılmaz.

## Read-only research connectors
- Consensus: public anonymous MCP search; optional `CHEMLAB_CONSENSUS_TOKEN` if a separately authorized account token/key and the plan permit it. Anonymous results may be limited.
- Chemical Century CC INDEX: public REST chemical identity lookup, CC BY 4.0 attribution; not a food-additive approval source.
- Scholar Sidekick: anonymous REST batch citation identity/retraction check; a matched reference does not establish support for a technical claim. Mismatches and retractions are excluded from model evidence.
- Elicit: configured read-only MCP search; requires a valid OAuth bearer access token in `CHEMLAB_ELICIT_TOKEN` and an eligible plan. No automatic upgrade, OAuth token harvesting or paid plan creation.
- Wiley: configured read-only MCP search; requires a separately authorized OAuth bearer token in `CHEMLAB_WILEY_TOKEN`. OAuth authorization/refresh must be obtained from the provider; a ChatGPT app authorization is not reusable.
- ScholarGPT: underlying OpenAlex/Europe PMC data retrieval, not the branded connector.
- Chymia: equivalent local engineering calculations, not direct remote simulator access.

Set secrets only in Render Environment, never GitHub or chat. The app does not copy ChatGPT session tokens. External queries include only public technical terminology, not customer names, private formulation rows, or archive keys. All third-party endpoints are fixed and read-only. No provider account is created, and no paid subscription/autoreload is enabled.

## Verification
Run `node --test test/specialist-agents.test.js` and full CI. Operator-only `CHEMLAB_STARTUP_PROBE=agents-diagnostic` performs connector and authenticated advisor smoke queries, using existing OpenAI credits, logging only aggregate statuses. Reset the probe flag to false after deployment. API health shows configuration, not proof of an individual provider's successful data retrieval.