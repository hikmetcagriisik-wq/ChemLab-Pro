
# Yayın öncesi kontrol

## Stüdyo v180

[Windows kurulumu ve kaldırma](windows-v180.md) · [Kullanım kılavuzu](studyo-v185.md) · [Mimari](mimari-v180.md) · [Kabul kaydı](v185-kabul.md)

İstemci ve sunucuyu birlikte güncelleyin. Önbellek chemlab-pro-shell-v199. v199 geri dönüşü: c37b570 (v198). Yayından sonra `node scripts/check-live.mjs <adres> <commit>` ile canlı commit’i, önbellek adını ve dosya özetlerini denetleyin. Yeni istemci dosyaları own-data.js, own-panel.js, samples.js, aroma.js, grades.js, colour-lab.js, guide.js, ingredient-catalog.js, column-line.js, evaluation.js, ingredient-notes.js, dossier.js, dossier-panel.js, designer.js, evidence.js, mentor.js, hybrid.js, factory.js, factory-panel.js, kilavuz.html, solver.js, desk.js, app.css, studio.js, mentor-panel.js. Yeni sunucu dosyaları mentor-api.js, mentor-evidence.js, claude-client.js, mcp.js. Yeni bağımlılık @anthropic-ai/sdk. Zorunlu yeni ortam değişkeni veya veri göçü yok. Claude için isteğe bağlı ANTHROPIC_API_KEY, CHEMLAB_CLAUDE_ENABLED, ANTHROPIC_MODEL, CHEMLAB_CLAUDE_RPD.

Geri dönüş için 1203769 (v179) kaydını aynı hizmete dağıtın. Danışmanın yazdığı alanlar normal sekme alanlarıdır, eski sürüm de okur.

## Stüdyo v179

[Windows kurulumu ve kaldırma](windows-v179.md) · [Kullanım kılavuzu](studyo-v179.md) · [Kabul kaydı](v179-kabul.md)

İstemci ve sunucuyu birlikte güncelleyin. Önbellek chemlab-pro-shell-v179. Yeni dosyalar material-form.js, material-panel.js, sector-brief.js ve sunucuda sector-watch.js. Yeni ortam değişkeni, anahtar veya veri göçü yok. Sunucunun api.fda.gov, data.food.gov.uk, www.federalregister.gov, www.efsa.europa.eu ve api.gdeltproject.org adreslerine çıkışı gerekir. Erişim yoksa bülten kısmi görünür, diğer işlevler etkilenmez.

Geri dönüş için önce şifreli yedek alın, ardından v178 olan b5029b2 kaydını aynı hizmete dağıtın. Eski sürüm yeni alanları okumaz ve girdi formu denetimi yapmaz. Sunucu sürümünü değiştirmek için yayın onayı gerekir.

## Stüdyo v178

[Windows kurulumu ve kaldırma](windows-v178.md) · [Kullanım kılavuzu](studyo-v178.md)

İstemci ve sunucuyu birlikte güncelleyin. Yeni yapılandırma veya veri göçü gerekmez. Kayıtlı pilotun doz koşulları değişmişse eski seçimi yeniden kontrol edin. Geri dönüşte önce şifreli yedek alın, kişisel oturumu sonlandırın ve önceki paketi ayrı klasörde açın. Eski sürümde bu ek doz denetimi yoktur. Sunucu sürümünü değiştirmek için yayın onayı gerekir.

## Stüdyo v177

[Windows kurulumu ve kaldırma](windows-v177.md) · [Kullanım kılavuzu](studyo-v177.md) · [Son canlı doğrulama](v176-canli.md)

Windows başlatıcılarını ve arayüzü birlikte güncelleyin. Yeni hesap, ortam değişkeni veya veritabanı göçü gerekmez. Önce yerel yedeği alın. Kişisel bağlantıyı sonlandırıp pencereleri kapatın. Geri dönüş için v176 paketini ayrı klasörde açın. Akış hatası sonrası eski sürümde aynı isteği yinelemeyin. Ücret, kullanım ve izin durumunu resmî hesap ekranında doğrulayın.

## Stüdyo v176

[Windows kurulumu ve kaldırma](windows-v176.md) · [Kullanım kılavuzu](studyo-v176.md)

Kısıtları içeren talepler için istemci ve sunucu aynı sürüm olmalıdır. Yeni kullanıcı hesabı, anahtar veya veritabanı göçü gerekmez. Önizleme kısıtı geri iletmezse model isteği başlamaz. Testte her ekran boyutu için yeni Windows oturumu başlatın.

Geri dönüşte şifreli yedek alın. Tüm uygulama sekmelerini kapatın. Önceki Windows paketini kendi klasöründen çalıştırın. Sunucuda onaylı dağıtımı doğrulayın. Eski sürümler yeni kısıtları uygulamayabilir. Yeni kayıtları eski istemcide düzenlemeyin, uygulama depolarını silmeyin.

## Stüdyo v175

v175, v174 ve v173.1 geliştirmelerini içerir. Yeni anahtar, veri göçü veya ek model çağrısı gerektirmez. Kurulum için [Windows belgesine](windows-v175.md) bakın. v1 incelemeleri okunabilir. v2 incelemeleri için istemci ve sunucuyu birlikte güncelleyin.

Geri dönüşten önce deneyleri ve projeleri şifreli olarak yedekleyin. Windows paketini kapatıp önceki sürümü kendi klasöründen açın. Eski istemcide yeni kayıtları düzenlemeyin. Sunucuda yalnız onaylı dağıtıma geri dönün. Uygulama sekmelerini yeniden açın ve sağlık yanıtını kontrol edin. Kullanıcı depolarını silmeyin.

## Stüdyo v174

[Windows](windows-v174.md) · [Kılavuz](studyo-v174.md). Anahtar, ücretli hizmet veya veritabanı değişikliği gerekmez. Arşiv özetinde isteğe bağlı sayısal inventory alanı var. Eski özetler desteklenir. Tarama doğrulaması için `node scripts/check-inventory.cjs`, tarayıcı kontrolü için `node scripts/browser-inventory.cjs` çalıştırın. Kabuğun önbellek adı v174. Geri dönüşte kaydedilmemiş işlev kararlarını önce şifreli kasaya kaydedip yedeği doğrulayın. Önceki paketi ayrı klasörde açın. Şifreli aktarımı ve asıl kaynakları koruyun. Yayın için ayrıca onay gerekir.

## Stüdyo v173

[Kurulum ve kaldırma](windows-v173.md) · [Kılavuz](studyo-v173.md). Yeni anahtar, veri göçü veya ücretli hizmet gerekmez. Kabuk önbelleği v173. Yerel geri dönüşte önce kayıt ve arşiv yedeklerini doğrulayın. Uygulamayı kapatıp eski klasörü koruyarak v172 paketini ayrı konumdan başlatın. Farklı kökendeki tarayıcı verileri otomatik taşınmaz. Sunucu yayını için ayrıca onay gerekir. Gerekirse Render'da son doğrulanmış dağıtımı geri yükleyin ve sürüm, oturum ve çevrimdışı araçları tekrar kontrol edin.

## Stüdyo v172

[Windows](windows-v172.md) · [Kılavuz](studyo-v172.md)

Önbellek chemlab-pro-shell-v172. Yeni stage-memory.js ve stage-coach.js betikleriyle pilot-review.js, expert-panel.js, tema ve servis çalışanını birlikte güncelleyin. Yeni aşama önerisi için metric alanı gereklidir. Önceki sürümün bekleyen görevlerini güncellemeden önce tamamlayın. Yenilenmiş ekran otomatik model tekrarı yapmaz.

**Yedek ve geri dönüş** v171 profili ve paketini koruyun. Deney planı ve kaynak verisi yeni ölçüm ve tahminlerin stagePlan alanında .clpf veya bağlı proje varsa .clpb içinde taşınır. Yedeği ayrı profilde deneyin. Eski uygulama yeni tahminleri okuyamayabilir. Geri dönerken v171 için geçiş öncesi yedeği ayrı profilde kullanın. v172 ile girilen kayıtları ayrıca saklayın. Üretim veritabanı dönüşümü gerekmez.

## Stüdyo v171

[Windows](windows-v171.md) · [Kılavuz](studyo-v171.md)

Önbellek chemlab-pro-shell-v171. Sunucu, expert-specialists.js, public/stage-coach.js, stüdyo paneli, tema ve servis çalışanı birlikte güncellenmelidir. Yerel kontrol için anahtar gerekmez. Uzman incelemesi mevcut CHEMLAB_FACTORY_RD ve CHEMLAB_SPECIALIST_AGENTS etkin olduğunda kullanılabilir. Bu yapılandırma hesap yetkisi sağlamaz.

**Geri dönüş** Etkin işleri tamamlayın veya iptal edin. Proje, tesis ve arşiv yedeklerini ayrı saklayın. Önceki Windows paketini ayrı dizinde açın veya v170 kaynaklarını temiz bir profilde çalıştırın. İşlem geçmişini koruyun. Üretim veritabanı değişikliği yoktur. Yerel kayıtlar adres ve tarayıcı profiline bağlıdır. Geri yükleme için v170 bölümündeki adımları izleyin.

## Stüdyo v170

[Windows](windows-v170.md) · [Kılavuz](studyo-v170.md)

Önbellek chemlab-pro-shell-v170. experiment-backup.js ile stüdyo, ölçüm, proje ve tesis betiklerini birlikte güncelleyin. Kaynak kurulumunda docs/studyo-v170.md, Windows dağıtımında Kilavuz.pdf gerekir.

**Yedek kapsamı** Tesis defterinin tamamı ve dayanak kurutma projelerinin tam geçmişi .clpb içindedir. Diğer projeler için ayrı .clp dosyaları alın. Kurutmaya bağlı karşı deney yoksa tesis için .clpf kullanın. 8 MiB sınırını aşan verilerde mevcut ayrı yedekleri kullanın. Dosyayı farklı bir profilde sınayın ve parolayı ayrı saklayın.

**Geri yükleme** Dosyayı inceleyip proje sayısını kontrol edin. Mevcut tesis verisi değişecekse önce şifreli .clpf koruma indirmesi başlatılır. Daha yeni uyumlu proje geri alınmaz. Ayrılan geçmişler birleştirilmez. Projeler eklenip tesis defteri yazılamazsa yer açın, aynı dosyayı yeniden açıp kalan veriyi onaylayın. İşlem sürerken başka sekmede kayıt değiştirmeyin.

**Geri dönüş** Geçiş öncesi v169 yedeklerini ayrı bir profilde koruyun. v170 ile oluşturulan yeni içerik bağlantıları eski uygulamada okunamayabilir. v169 çalıştırmak için temiz bir profil ve geçiş öncesi yedek kullanın. v170 defterini silmeyin. Eski sürümde yeni kayıt türünü geri yüklemeyin. Üretim veritabanı dönüşümü yoktur.

## Stüdyo v169

[Windows kurulumu](windows-v169.md) · [Kılavuz](studyo-v169.md)

Sunucu ve web dosyalarını birlikte dağıtın. Hizmet çalışanı chemlab-pro-shell-v169 kullanır. Masaüstünde Kilavuz.pdf veya docs/studyo-v169.md bulunmalıdır. Windows yerel bağlantısı yalnız oturum içinde GET /kilavuz adresidir. Şirket dosyasına erişim vermez.

Geri dönüş öncesi devam eden incelemeleri bitirin ve CLPF tesis yedeğini, CLP proje yedeğini ayrı kaydedip doğrulayın. Kurutma denemeleri proje yedeğindedir. Karşı deney ölçümü ve yorum tesis yedeğindedir. Referans verilen kurutma numarasını iki kayıt arasında elle doğrulayın. v168 paketini yeni klasörde başlatın. v168 bu yorumları yorumlayamadığı için v169 yedeğini koruyun ve eski sürümde yeni yorumlu kayıtları değiştirmeyin. Üretim veritabanı dönüşümü gerekmez.

## Stüdyo v168

[Windows](windows-v168.md) · [Kılavuz](studyo-v168.md)

Önbellek chemlab-pro-shell-v168. Sunucu, uygulama, hizmet çalışanı ve measurement-review.js birlikte güncellenmeli. Önizleme özeti eşleşmiyorsa inceleme açılmaz. Yeni model çağrısı otomatik başlatılmaz. Görev sürerken diğer kayıtlarda değişiklik yapılması eski incelemeyi geçersiz kılabilir.

Geri dönüşte açık uzman işlerini önce kapatın. CLP ve CLPF yedeklerini ayrı doğrulayın. v167 paketini başka klasörde açın. Denemeler aynı kayıt biçimindedir. Önceki sürüm yeni incelemeyi tanımaz ve arşivden genel kontrol cümlelerini otomatik ekleyebilir. Gerekirse çevrimdışı başlatıcıyla çalışın. Veritabanı dönüşümü yoktur.

## Stüdyo v167

[Windows](windows-v167.md) · [Kılavuz](studyo-v167.md)

Önbellek chemlab-pro-shell-v167. Uygulama, sunucu ve hizmet çalışanı birlikte güncellenmeli. Veri tabanı şeması değişmez. Mevcut tarayıcıdaki proje geçmişi ilgili profili kullananlara açıktır. Yeni CLP yedekleri kurutma reçetesinin tartım bilgilerini içerir. Tesis CLPF ve proje CLP yedeklerini ayrı koruyun. Hassas veriler için ayrı cihaz profili kullanın.

Geri dönüşten önce her projenin şifreli yedeğini alın ve ayrı profilde v167 ile okuyabildiğinizi doğrulayın. Önceki v166 paketini ayrı klasörde başlatın. Eski istemciler yeni kurutma kaynağını ve ek çalışma koşullarını korumayabilir. Yeni dosyayı eski sürümde geri yükleyip tekrar kaydetmeyin. Gerekirse önceki dağıtıma dönün ve yeni kayıtlar için v167 dosyalarını saklayın.

## Stüdyo v166

[Windows](windows-v166.md) · [Kılavuz](studyo-v166.md)

Önbellek chemlab-pro-shell-v166. Yenilemeden önce geçici ölçümleri indirin, açık işleri bitirin ve şifreli yedekleri kontrol edin. Uygulama, hizmet çalışanı ve sunucuyu birlikte güncelleyin. Veritabanı dönüşümü yoktur.

Geri dönüş için ayrı klasördeki v165 paketini açın. Eski sürüm kütle uyuşmazlıklarını yakalamaz. Kurutma çıktısını yeniden kontrol etmeden kullanmayın. Paylaşılan ortamda gerekirse önceki onaylı dağıtıma dönün.

## Stüdyo v165

[Windows](windows-v165.md) · [Kılavuz](studyo-v165.md)

Önbellek chemlab-pro-shell-v165. Uygulama, hizmet çalışanı ve sunucu aynı sürümde olmalı. Yeni işlerde beklenen denetim kapsamı değişti. Eski sürümde yarım kalan paneller otomatik devam etmez. Eski kayıtlar özgün kapsamıyla okunur. Dağıtımdan önce devam eden işleri tamamlayın ve her profilin şifreli yedeğini bağımsız doğrulayın.

Geri dönüş için v164 paketini ayrı klasörden başlatın. Yeni kayıtlardaki deney planı normal metin olarak kalır. Sürüm eşleştirme görünümü v165 gerektirir. Kullanıcı verisi dönüştürülmez. Paylaşılan sunucuda kişisel plan açılmaz.

## Stüdyo v164

[Windows](windows-v164.md) · [Kılavuz](studyo-v164.md)

Önbellek chemlab-pro-shell-v164. Windows paketine desktop bağımlılıkları dahil edilir. Derleme öncesi kök ve desktop dizinlerinde npm ci --ignore-scripts çalıştırın. Paket dışında kullanıcı verisi, kurulum kimliği ve oturum bilgisi tutulur. Kişisel hesap gerektiren başlatıcı Render üzerinde çalıştırılmaz.

Geri dönüşten önce her profilden şifreli yedek alın. Kişisel bağlantıyı kesin ve başlatıcıyı kapatın. Önceki doğrulanmış paketi ayrı klasörden açın. Geri yüklemeyi boş profilde sınayın. Plan profili eski sürüme otomatik taşınmaz. Paylaşılan sunucunun yapılandırması ve veritabanı için göç gerekmez.

## Stüdyo v163

[Windows](windows-v163.md) · [Kılavuz](studyo-v163.md)

Önbellek chemlab-pro-shell-v163. Yeni public/feasibility.js çevrimdışı pakete eklenir. Sunucu ayarı, hizmet, API izni ve veritabanı geçişi gerekmez. Açık işlerin bitmesini bekleyin. Proje, tesis defteri ve arşivi ayrı yedekleyin, boş profilde geri yüklemeyi kontrol edin. Stok karşılaştırması geçicidir ve yedeklere dahil değildir.

Yayın yetkisi varsa yalnız mevcut hizmeti kullanın. Önbellek sürümünü, 51 dosyayı ve erişim kapısını denetleyin. Geri dönüş için 9ea26f9 sürümünü veya ayrı dizinde v162 Windows paketini seçin. Açık sayfaları yenileyin ve kayıtları silmeyin.

## Stüdyo v162

[Windows](windows-v162.md) · [Kılavuz](studyo-v162.md)

Önbellek chemlab-pro-shell-v162. Şema geçişi, yeni servis veya ücretli ayar yok. Windows paketine archive-inventory.sql ve archive-reconcile.ps1 dahildir. Özel envanter, doğrulama dosyası ve özel sayım sonuçları dağıtıma eklenmez. Açık taslakları ve denetimleri kapatmadan önce proje, tesis ve arşiv yedeklerini ayrı alın. Boş profilde geri yüklemeyi sınayın.

TEST_MATRIX.md içindeki v162 denetimlerini çalıştırın. Canlı dağıtım yetkisiyle yalnız mevcut hizmette sürüm ve erişim kontrolü yapın. Geri dönüş için ef336b7 sürümünü ve farklı klasörde v161 Windows paketini kullanın. Önceki ekran yalnız tarama özetini açar. Kayıtları silmeyin.

## Stüdyo v161

[Windows](windows-v161.md) · [Kılavuz](studyo-v161.md)

Önbellek chemlab-pro-shell-v161. Yeni hizmet, ortam değişkeni veya veritabanı geçişi yok. Ara kayıt v1 içinde isteğe bağlı assessment alanı bulunur. Eski kayıtlardaki eksik duruş bilgileri geriye dönük çıkarılamaz. Geçişten önce açık uzman işlerini bitirin ve proje, tesis defteri, arşiv yedeklerini ayrı alın. Boş profilde geri yüklemeyi sınayın.

node --test test/specialist-assessment.test.js ile yerel kararları, node scripts/browser-assessment.cjs ile kesinti ve teknik incelemeyi doğrulayın. Eski sekmeleri kapatın. Yalnız mevcut Render hizmetinde yayın kimliğini ve kimliksiz erişim reddini kontrol edin.

Geri dönüş gerekirse mevcut serviste v160 dağıtımı 25f5339 seçilebilir. Windows için ayrı bir klasörde v160 paketini kullanın. Önceki sürüm karşılaştırma duruşunu ara kayıttan okuyamaz. O sürümde yarım kalmış notları pilota aktarmayın. Yedekler ve açık inceleme notları korunmalıdır.

## Stüdyo v160

[Windows](windows-v160.md) · [Kılavuz](studyo-v160.md)

Önbellek chemlab-pro-shell-v160. Ek bağımlılık, yeni anahtar veya üretim verisi geçişi yok. brief.js ve rd-engine.js birlikte güncellenir. Tarayıcıda açık işleri bitirdikten sonra sekmeleri kapatıp yeniden açın. Eski kayıtların hedefleri otomatik düzeltilmez. Özellikle soğuk işlem ve süreyi kontrol edin.

Kurulum öncesi proje, tesis ve arşiv yedeklerini ayrı alıp boş profilde sınayın. node --test test/process-targets.test.js ve node scripts/browser-parallel.cjs ile yerel denetim yapın. Önizleme ve doğrudan uzman isteğinde geçersiz hedef HTTP 422 döndürmelidir.

Geri dönüşte yetkili operatör mevcut serviste önceki 6073c27 dağıtımını seçebilir. Etkin altyapıyı çoğaltmayın. Windows için ayrı klasörde v159 paketini açın. Önceki sürüm negatif sıcaklığı ve bileşik süreyi doğru okuyamayabilir. v160 ile kaydedilmiş negatif sıcaklıklı projeleri eski okuyucuda içe aktarmayın. Yedekleri koruyun ve uyumlu sürümde sınayın.

## Stüdyo v159

[Windows](windows-v159.md) · [Kılavuz](studyo-v159.md)

Önbellek chemlab-pro-shell-v159. Yeni ortam değişkeni, hizmet veya veri geçişi yok. v1 ara kaydında ilk bulguya ait sınırlama, teknik duruş ve seçilen kaynağın denetlenmiş metni isteğe bağlıdır. Eski ara kayıtlarda bu alanlar bulunmayabilir.

Yerel sunucuda yalnız sentetik veriyle node scripts/browser-retained.cjs, node scripts/browser-recovery.cjs ve node scripts/browser-continuity.cjs çalıştırın. İlk program geçici operatör profillerinde Windows oturum tavanını ve sahte sağlayıcı yanıtlarını sınar. Kullanıcı konsolu veya gerçek API anahtarı gerekmez.

Geri dönüşten önce görevleri bitirin veya iptal edin. Proje, arşiv ve tesis yedeklerini ayrı alın. Windows konsolunu kapatın ve önceki klasörden çalıştırın. Render için c220ba10db7c72cab8e2aca9e89101e4759c722b sürümüne dönün. Sürüm değişiminde eski devam biletleri kullanılamayabilir. Güncel sayfayı açıp erişimi, kayıtları ve önbelleği doğrulayın. Eski sürüm ara notlardaki yeni duruş işaretini yorumlamaz. Duruşu incelemeden eski kaydı pilota aktarmayın.

## Stüdyo v158

[Windows](windows-v158.md) · [Kılavuz](studyo-v158.md)

Önbellek chemlab-pro-shell-v158. Yeni claim-trace.js sunucuda ve tarayıcıda aynı metin seçim kurallarını çalıştırır. Veritabanı geçişi, yeni anahtar veya ek model çağrısı gerekmez. Eski kayıtlar cümle bağlantısı olmadan açılır. İstem uzunluğu ve token kullanımı değişebilir.

Kök ve masaüstü bağımlılıklarını ayrı kurun. npm test, npm run check:release, node scripts/browser-parallel.cjs ve node scripts/browser-windows-api.cjs ile bağlantıları sentetik verilerde sınayın. Tarayıcı programları için ayrı test dizininde playwright-core ve BROWSER_PATH gerekir.

Geri dönüş öncesi işleri bitirin, projeleri, şifreli tesis defterini ve arşiv kasasını ayrı yedekleyin. Windows konsolunu kapatın. Paylaşılan uygulama için 223f4cde26e00d3b1eb8f9e8e9cf21aa2fde63d2 sürümünü kullanın. Windows'ta önceki paketi ayrı klasöründen başlatın. Eski sekmeleri kapatın ve sürüm, önbellek, erişim ve ölçümleri doğrulayın. Eski sürüm bağlantı ayrıntılarını göstermeyebilir.

## Stüdyo v157

[Windows](windows-v157.md) · [Kılavuz](studyo-v157.md)

Önbellek chemlab-pro-shell-v157. Paylaşılan sunucuda ek yapılandırma veya veri geçişi gerekmez. CHEMLAB_WINDOWS_API yalnız masaüstü sürecinin özel işaretidir. Render ortamına veya .env içine eklemeyin. Yeni başlatıcı kullanıcıdan o oturuma özel çağrı tavanı, model kimliği ve API anahtarı alır. Uygulama bunu ayar dosyasına yazmaz. Var olan uzak anahtar değiştirilmez. Çağrı sayısı sınırı para veya token tavanı değildir.

Windows paketini ayrı klasöre çıkarın. Baslat.cmd varsayılan çevrimdışı yolu açar. Operatör onaylı API oturumunda desktop/OpenAI.cmd kullanın. Anahtar ve ücret onayı için otomasyon kullanmayın. Doğrulama için node --test test/windows-api.test.js ve node scripts/browser-windows-api.cjs çalıştırın. Sağlayıcı ve kaynak istemcileri test sürecinde sentetik yanıt verir. Kullanıcı formu testi pencereyi göstermeden boş alanları, maskeyi ve kapalı onayı denetler.

Geri dönüşte devam eden istekleri iptal edin veya bitmesini bekleyin. Kullanıcı çalışmalarını, şifreli tesis ve arşiv kasası dosyalarını yedekleyin. Windows konsolunu kapatıp önceki yerel paketin Baslat.cmd dosyasını çalıştırın. Mevcut hizmeti 8695aa4418a142608e14dab4cbbc9aee5e166f86 sürümüne döndürün. Eski sekmeleri kapatıp sağlık yanıtını, önbelleği ve kayıtları kontrol edin. Yeniden başlatmadan önceki devam biletleri kullanılamaz.

## Stüdyo v156

[Windows](windows-v156.md) · [Kılavuz](studyo-v156.md)

Önbellek chemlab-pro-shell-v156. lot-reference.js pilot-review.js öncesinde yüklenir. Yeni ortam değişkeni veya sunucu veri geçişi yok. node scripts/browser-reference.cjs --live yalnızca herkese açık dosyaları okur, veriler geçici profildedir. node scripts/browser-parallel.cjs --live arayüzü canlıdan açar ve uzman isteklerini geçici yerel test sunucusunda karşılar.

Geri dönüş için önce devam eden işleri kontrol edin. Şifreli .clpf tesis yedeğini, çalışma dosyasını ve arşiv kasasını ayrı alın. Geri okumayı temiz profilde doğrulayın. Mevcut hizmeti f86fe1413453fba5dad28f849a310e44e1f53263 sürümüne geri alın. Sağlık yanıtını doğrulayın, sekmeleri yeniden açın. Eski sürüm referans ilişkilerini tanımaz. Geri dönüş süresince yeni defterleri düzenlemeyin ve eski sürümle tekrar yedeklemeyin. v156 açılınca kararları ve ölçüm bağlarını ayrı profilde kontrol edin. Dağıtım değişince devam biletleri geçersizleşir.

## Stüdyo v155

[Windows](windows-v155.md) · [Kılavuz](studyo-v155.md)

Önbellek chemlab-pro-shell-v155. Yeni ortam değişkeni, ücretli hizmet veya sunucu veri geçişi yok. node scripts/browser-forecast.cjs --live yalnızca herkese açık dosyaları okur ve sentetik kayıtları ayrı tarayıcı profillerinde sınar. Tahminler çalışma yedeğinden ayrı .clpf dosyasındadır.

Geri dönüş için çalışan işleri kontrol edin. İşlem öncesinde şifreli tesis, çalışma ve arşiv yedeklerini alın ve temiz bir profilde doğrulayın. Mevcut hizmeti d6d643cebd0269f6a3708b2039055fa93e7e53f8 sürümüne geri alın. Sekmeleri yeniden açın, sağlık yanıtını ve önbelleği kontrol edin. Eski sürüm eşleşmeleri izleyemez. v155 defterini eski uygulamada açıp düzenlemeyin veya yeniden yedeklemeyin. Yeni sürüme dönünce korunan dosyayı önce ayrı profilde açın, numuneleri ve bağları kontrol edin. Devam biletleri dağıtımla geçersizleşir.

## Stüdyo v154

[Windows](windows-v154.md) · [Kılavuz](studyo-v154.md) · [Uzman akışı](specialist-agents.md)

Önbellek chemlab-pro-shell-v154. Yeni ortam değişkeni, abonelik veya veritabanı gerektirmez. Sağlık yanıtındaki parallelPanels alanı sunucu yeteneğini bildirir. Bakiye ölçümü sağlamaz. node scripts/browser-parallel.cjs ve node --test test/expert-continuity.test.js sentetik sınamalardır.

Geri dönüşte önce devam eden uzman işlerini kontrol edin. Çalışma, cihaz kasası ve tesis yedeklerini ayrı ayrı alın. Mevcut hizmette e8877201a6b94662c21a8deed97f9238ea8d5579 sürümüne dönün. Açık ekranları kapatıp yeniden açın. Sağlık yanıtını doğrulayın. Dağıtım değişince kesilmiş iş izni geçerli olmaz. İşin önceki aşamalarını otomatik tekrarlamayın.

## Stüdyo v153

[Windows](windows-v153.md) · [Kılavuz](studyo-v153.md)

Önbellek chemlab-pro-shell-v153. Ortam değişkeni ve veritabanı değişikliği yok. node scripts/browser-roles.cjs ile yerel akış, --live ile canlı site dosyaları ve tarayıcıdaki sentetik arşiv sınanır. Kasa sunucuya aktarılmaz. Geri dönüşte güncel .clav, .clpf ve çalışma yedeklerini ayrı alın. Aynı hizmette f36803f240ba933982631a3b819e19bda2bb3494 sürümüne dönün. Sayfaları yeniden açıp sağlık yanıtını doğrulayın. Eski sürüm kararları göstermez. Eski arşivi yeni dosyanın üzerine kaydetmeyin.

## Stüdyo v152

[Windows](windows-v152.md) · [Kılavuz](studyo-v152.md) · [Yöntem](../RESEARCH_INDEX.md)

Önbellek chemlab-pro-shell-v152. Yeni ortam değişkeni veya sunucu göçü yok. node scripts/browser-study.cjs ile üç genişlikte doğrulama ve yerel yedek sınanır. --live seçeneğinde sayfa dosyaları aynı kökenden okunur, sentetik veriler tarayıcıda kalır. Üretim onayı verilmez.

Geri dönüş gerekirse önce .clpf ve çalışma yedeklerini ayrı alın. Aynı hizmette dd28a270bfc0bb25dc91eca870cf897092354cf0 sürümünü seçin. Açık sayfaları kapatıp yeniden açın ve sağlık yanıtını denetleyin. v151 yeni deney alanını göstermez. Eski sürümde defteri birleştirmeyin. Verileri silmeden v152 ile geri yükleyin.

## Stüdyo v151

[Windows](windows-v151.md) · [Kılavuz](studyo-v151.md) · [Hata sınıfları](../RESEARCH_INDEX.md)

Önbellek chemlab-pro-shell-v151. Yeni ortam değişkeni, abonelik ve veritabanı gerekmez. CHEMLAB_OPENAI_ENABLED ayrı izinle açık, CHEMLAB_ACCESS_TOKEN tanımlı ve geçerli model ayarları olan tek sunucuda yetkili kullanıcılar doğrulama isteğini başlatabilir. Yetkiyi yalnız API harcamasına izin verilen kişilerle paylaşın. Ortak anahtar kişi bazlı rol denetimi sağlamaz. Çoklu sunucuda tek yanıt denemesi devre dışıdır.

1. Önce node --test ve npm run check:release çalıştırın. Ayrı test ortamında Playwright Core ve BROWSER_PATH ile node scripts/browser-access.cjs komutunu kullanın. --live seçeneği statik dosyaları mevcut hizmetten alır. API çağrıları yerel sınama sunucusuna yönlendirilir. Gerçek anahtarla deneme yapmaz.
2. **Model erişimini kontrol et** ile katalog kontrol edilir. Yetkili bir kullanıcı, model görünür ve kota uygunsa **Tek yanıtı doğrula** işlemine iki dakika içinde ayrı onay verebilir. Bir çağrı, azami 512 çıktı tokenı, 45 saniye yanıt süresi. Bu gerçek işlem ücret doğurabilir. Otomatik yeniden deneme yok. Yeni doğrulama için en az bir dakika beklenir. Normal kullanıcı işi kendiliğinden başlamaz.
3. Katalog, tek hesap, tam uzman görevi ve saha onayı ayrı kanıt gerektirir. Deneme yalnız tek sayılı JSON yanıtını kuramsal kurutma hesabıyla karşılaştırır. Sunucuya yeni bir model, URL veya istem gönderilemez. Kontrol tamamlanmazsa ağ kesintisinde ücretin gerçekleşip gerçekleşmediği bilinmeyebilir.
4. CHEMLAB_JOB_DIRECTORY mevcutsa özel görev dizininde cl-openai-pause-v1.json sadece izinli neden, zamanlar ve elle doğrulama gereksinimini tutar. Erişim anahtarı ve şirket bilgisi yoktur. Kalıcı disk olmadan hizmet yenilendiğinde kayıt kaybolabilir. Dizin yoksa duruş yalnız süreç belleğindedir. Bozuk kayıt erişimi durdurur. Dizin ve doğrulanmış yedekleri yetkili yönetici incelemelidir.
5. Etkin işler tamamlanınca üç yedeği ayrı alın. Geri dönüş gerekirse mevcut serviste 2fe161bce2bf4348abad74807285db4125167976 sürümünü kullanın. Önceki sürüm duruş dosyasını okumaz. Erişim engeli açıksa model kullanımını kapalı tutun. Yeni uygulama kurmayın. Sürüm, önbellek, erişim ve dosyaları tekrar kontrol edin.

## Stüdyo v150

[Windows](windows-v150.md) · [Kılavuz](studyo-v150.md) · [Kapsam](specialist-agents.md)

Önbellek chemlab-pro-shell-v150. Yeni anahtar veya şema gerekmez. v149 kurulum ve yedekleme adımları geçerlidir. Önce node --test ve npm run check:release, ardından ayrı Playwright Core ortamında node scripts/browser-decisions.cjs ile node scripts/browser-continuity.cjs çalıştırın. Simülasyonda eşleşmeler, devam, duruş ve eksik yanıtta kesilen çağrı sayısını kontrol edin. Canlı --live denemesi yalnız herkese açık sayfayı okur ve yerel pilotu sınar. Gerçek API çağrısı için harcama yetkisi ve çalışan erişim ayrıca gerekir.

Etkin işleri tamamlamadan güncellemeyin. Devam sözleşmesi değişti. Gerekirse aynı serviste önceki 39e65107fecd94fb188e73db02749f87e1e7f66e sürümüne dönün. Çalışan sürümü ve dosyaları yeniden kontrol edin. Eski sürüm yeni denetçi bağlantılarını gösteremez. Yedekleri ve yeni raporları koruyun.

## Stüdyo v149

[Windows](windows-v149.md) · [Kılavuz](studyo-v149.md) · [Kabul matrisi](../TEST_MATRIX.md)

Önbellek chemlab-pro-shell-v149. Erişim kontrolü ve 45 dosya. Yeni ortam değişkeni, sunucu şeması, sağlayıcı veya ödeme yok. Kök ve desktop dizininde npm ci --ignore-scripts sonrasında kökte npm test, npm run check:release ve node scripts/batch-validation.cjs çalıştırın. Tarayıcı için ayrı test dizininde Playwright Core ve BROWSER_PATH kullanın. node scripts/browser-batch.cjs ile deneme, yerel inceleme ve kalite duruşunu sınayın. --live seçeneği mevcut siteyi okuyarak geçici profillerde aynı sentetik kontrolleri yapar. Harici model veya üretim yazımı yok.

Etkin görevleri kontrol edin. Yayın öncesinde tesis yedeği .clpf, arşiv .clav ve proje yedeğini ayrı tutun. Geri yüklemede kapalı proses, bağlı deneme taslağı ve tekrar ölçümü aynı profilde görünmelidir. Kalite projeleri ayrıca yüklenmelidir. v148 yeni batchReviews kayıtlarını gösteremez. Gerekirse aynı hizmette önceki 0d8eefa8ae107e8f9d98f72e458f79a80de568eb sürümüne yetkili dönüş yapın. v149 yedeklerini eski sürüme aktarmayın. Sürüm, erişim ve önbelleği tekrar denetleyin.

## Stüdyo v148

[Windows](windows-v148.md) · [Kılavuz](studyo-v148.md) · [Kabul matrisi](../TEST_MATRIX.md)

Önbellek chemlab-pro-shell-v148, 43 dosya. Yeni servis, veritabanı şeması veya ortam değişkeni yok. Proses takibi için API izni gerekmez. Kök ve desktop için temiz kurulumdan sonra npm test, npm run check:release ve ayrı Playwright Core ile BROWSER_PATH ayarını kullanın. node scripts/browser-process.cjs komutu sentetik parti ve .clpf aktarımını denetler. --live seçeneği mevcut siteyi yalnız okur. Ücretli çağrı yapmaz.

Yayın öncesinde çalışan görevleri denetleyin. Tesis defterini şifreli .clpf ile alın. Arşiv ve proje yedeklerini ayrıca saklayın. Yeni sürümde açılmış bir partiye satır ekleyip ayrı, güvenli profilde geri yüklemeyi doğrulayın. Eşleşen kod, hat ve işlemde farklı satır varsa aktarımı durdurun.

Gerekirse aynı Render hizmetinde önceki 0914310cd2bb926ca6ffcd7de1b3372e8c78a718 sürümüne yetkili dönüş yapın. v147 yeni proses kayıtlarını göstermez. v148 yedeğini eski sürüme aktarmayın. Eski profili ve yedekleri koruyun. Sürüm kimliği, erişim ve önbellek denetimlerini tekrarlayın.

## Stüdyo v147

[Windows](windows-v147.md) · [Kılavuz](studyo-v147.md) · [Kabul matrisi](../TEST_MATRIX.md)

Önbellek chemlab-pro-shell-v147, 42 uygulama dosyası. Yeni ortam değişkeni yok. Yayın öncesinde çalışan görevleri kontrol edin. Sentetik arayüz doğrulaması için ayrı test dizininde Playwright Core ve BROWSER_PATH ile node scripts/browser-follow-up.cjs çalıştırın. --live yalnız genel okumalara izin verir. OpenAI kabul testi ayrıca erişim ve kota gerektirir.

Tesis defterini şifreli .clpf dosyası olarak saklayın. Özel arşivi ve projeleri ayrıca yedekleyin. Ayrı profilde açık sapma, kontrol ölçümü ve inceleme kayıtlarını doğrulayın. Eski tarayıcı verilerini silmeyin.

Gerekirse aynı Render hizmetinde önceki 54533b3f6b5782f6797b6f9eafa33cde843da586 sürümüne yetkili dönüş yapın. v146 yeni incelemeleri yorumlayamaz, geçmiş sapmayı açık sayabilir. Eski sürüme yeni yedekleri aktarmayın. Geçişte v147 kopyasını ve yedeği koruyun. Sürüm, erişim kontrolü ve çevrimdışı dosyaları tekrar karşılaştırın.

## Stüdyo v146

[Windows](windows-v146.md) · [Kılavuz](studyo-v146.md) · [Testler](../TEST_MATRIX.md)

Önbellek chemlab-pro-shell-v146, 42 uygulama dosyası. Kurulum ve ortam değişkenleri v145 ile aynı. Üretim arşivine, veri tabanına veya dış sağlayıcı bütçesine yazma yok. Yalnız sentetik kitaplarla node scripts/browser-folder.cjs çalıştırın. --live seçeneği yalnız herkese açık okumaya izin verir. Özel belgeleri ekran görüntülerinde, günlüklerde veya otomatik testlerde kullanmayın.

Geçiş öncesi bekleyen görevleri kontrol edin. Cihaz kasasını ayrı bir profilde .clav ve parolayla doğrulayın. Projeleri ve tesis kayıtlarını ayrıca yedekleyin. Tarayıcı verilerini silmeyin. Gerektiğinde aynı hizmette 49299cf356e2e5ded5ce42404bacff577bbc4128 sürümüne yetkili dönüş yapın. v145 mevcut şifreli IndexedDB kaydını kullanabilir. .clav açma ve Excel taraması için v146 paketini saklayın. Önbellek, erişim ve sürüm kodunu yeniden karşılaştırın.

## Stüdyo v145

[Windows](windows-v145.md) · [Kullanım](studyo-v145.md) · [Uzman görevleri](specialist-agents.md)

Önbellek chemlab-pro-shell-v145 ve 41 uygulama dosyası. Yeni ortam değişkeni, hesap, disk veya veritabanı gerektirmez. Etkin işler bitmeden dağıtım yapmayın. Aynı sürümde sunucu yeniden başlatma testi için özel bir geçici dizinle node --test test/expert-journal.test.js test/expert-continuity.test.js çalıştırın. Yalnız yerel sentetik akış için node scripts/browser-continuity.cjs kullanın. BROWSER_PATH ve ayrı test ortamında Playwright Core gerekir. Canlı ortamda gerçek ücretli çağrı tetiklemeden node scripts/check-release.cjs --url <adres> --commit <tam-sürüm> --require-archive ile karşılaştırın.

Yetkili dönüş için çalışan işleri kontrol edin, tesis, kalite projesi ve özel arşivi ayrı yedekleyip farklı profilde doğrulayın. Önceki 17337cc383f98f6bc16769e802ee27b88320e1b3 sürümüne aynı hizmette geri dönüldüğünde devam izni kullanılamaz. Ara sonuçları önceden saklayın. Görevi yeniden göndermeyin. Sürüm, önbellek ve kullanıcı verilerini denetleyin.

## Stüdyo v144

[Windows](windows-v144.md) · [Kılavuz](studyo-v144.md) · [Uzmanlar](specialist-agents.md)

Yeni ortam değişkeni, veritabanı işlemi veya ücretli bağlantı yok. Önbellek chemlab-pro-shell-v144 ve 41 dosya. Temiz kurulum sonrası npm test, npm run check:release ve node scripts/browser-colour-fit.cjs çalıştırın. Playwright Core test dizininde, BROWSER_PATH Edge yolunda olmalı. --live yalnız aynı kökene GET erişimi kullanır. Yerel sürüm sentetik OpenAI ve iki oturum kimliğiyle eski yanıtı sınar. Canlı kabulde yayındaki kaynak kimliğini ve 41 dosyayı denetleyin.

Dönüş için açık işlerin bitmesini bekleyin. Renk föyü oturumda tutulur. Kontrolü geçen föyü güvenli bir yere indirin. Tesis defteri, projeler ve şirket kasasını ayrı ayrı şifreli yedekleyin. Ayrı profilde geri yükleme testi yapın. Önceki 0a12b4d45b0ed2a4fcd5b48d24980243953371c0 sürümüyle aynı servise yetkili geri dönüşte yeni renk tahminleri görünmez. Tarayıcıyı yenileyin. Önbellek kimliği ve kayıtları doğrulayın. Site verilerini silmeyin.

## Stüdyo v143

[Windows](windows-v143.md) · [Kullanım](studyo-v143.md) · [Çağrı sınırları](specialist-agents.md)

Yeni ortam değişkeni ve şema dönüşümü yok. Önbellek chemlab-pro-shell-v143 ve 41 dosya. node scripts/browser-decisions.cjs komutu yerel sunucuda sentetik panelleri sınar. --live ile paylaşılan sunucuda yalnız okumaya izin verilir. Gerçek model denemesi sayılmaz.

Geri dönüşte görevlerin bitmesini bekleyin. Tesis yedeğini .clpf olarak indirin. Kalite projesini ve özel arşivi ayrıca yedekleyin. Ayrı tarayıcı profilinde v143 ile deneme sonuçlarını doğrulayın. Önceki 9d3a72ff809b2ab6181a2543314bb44ae75b9dee sürümü yeni deney kayıtlarını göstermez. Yeni yedeği önceki istemciyle birleştirmeyin. Yetkili yayın dönüşü sonrasında sürüm kimliğini ve önbelleği denetleyin.

## Stüdyo v142

[Windows](windows-v142.md) ve [kullanıcı kılavuzu](studyo-v142.md). Yeni ortam değişkeni yok. Yerel bağımlılıklar, cihaz ve lot denemeleri için hizmet anahtarı gerekmez. Yayın öncesi node scripts/browser-stations.cjs, yayın sonrası node scripts/browser-stations.cjs --live ile iki ayrı tarayıcı profilini kontrol edin. Önbellek adı chemlab-pro-shell-v142, 40 dosya beklenir.

Geri dönüşten önce tüm aktif çalışmaları durdurun ve yedekleyin. Projeler, tesis ve özel arşiv üç ayrı dosyadır. Şifreli tesis yedeğini boş bir v142 profilinde açıp kayıtları kontrol edin. Önceki v141 sürümü .clpf okuyamaz ve lot denemesiyle temel reçeteyi ayıramaz. v141 için ayrı tarayıcı profili kullanın. Eski sürüme yeni tesis yedeğini aktarmayın. Onaylı geri dönüşte önceki ana sürüm 07ec1ffbf551db5ae254c336372d965176e10d9d esas alınır. Hizmeti, önbelleği ve erişim sınırını tekrar kontrol edin. Veri tabanı dönüşümü yok.

## Stüdyo v141

CHEMLAB_JOB_DIRECTORY isteğe bağlıdır. Tek sunuculu bir kurulumda önceden ayrılmış, uygulamanın dışındaki, yalnız hizmet hesabının erişebildiği mutlak dizini seçin. Bu ayar ortak, dağıtık bir iş kuyruğu sağlamaz. Birden fazla sunucuda etkinleştirilmez. Kalıcı disk yoksa boş bırakın. Yeni disk oluşturmak gerekmez. Dizin tanımlı değilse iş sunucu belleğindedir. Ücretli iş kendiliğinden devam etmez.

Bitiş yanıtı, aşama ve güvenli ara özetler AES-GCM ile şifrelenir. Başka erişim veya görev biletiyle okunamaz. Süreler iş türüne bağlıdır. Zaman aşımı sonrası dosya temizliği hizmet açıkken periyodiktir. Süre dolmadan süreç yeniden başlarsa aynı yetkili erişimle biten yanıt alınabilir. Yarım iş için yalnız inceleme ve yerel devam sunulur. Geçersiz veya bozuk kayıt yeni istek başlatmaz.

Kontrol için node --test test/expert-journal.test.js ve node scripts/browser-recovery.cjs kullanın. Üretime özel şirket dosyalarını test ortamına taşımayın. Sorun halinde önceki dağıtım 5ab9d63824df292bc4e4244782b0a95ba88dfc5b sürümüne dönün. Bekleyen işleri aktarın. Cihaz v2 biletlerini v140 okuyamaz. Veri tabanı göçü gerekmez.

## Stüdyo v140

Bağımlılıkları npm ci --ignore-scripts ile kurun. npm test ve npm run check:release çalıştırın. Tarayıcı testlerinde ayrı Playwright Core ortamında BROWSER_PATH ile Chromium uyumlu yürütülebilir dosyayı seçin. node scripts/browser-infinity.cjs ve node scripts/browser-check.cjs kullanın. [Kılavuz](studyo-v140.md).

CHEMLAB_VERIFY_COMMIT için varsayılan değer off olmalıdır. Yalnız tek sunucuda, açık model kullanım yetkisiyle, dağıtım yöneticisi inspect: öneki ve tam hedef SHA kullanarak katalog sorgusu ve katalog başarılıysa tek sentetik hesap isteği açabilir. Sunucu yeniden başlatılırsa kontrol yinelenebilir. Başlatma değişkenini hemen off konumuna getirin. CHEMLAB_STARTUP_PROBE açmayın. Başarılı katalog sorgusu, üretim yanıtı veya bakiye kanıtı sağlamaz. Operatör testi için azami yanıt 512 token. Bir HTTP 429 sonrası kendiliğinden başka sağlayıcıya geçilmez.

Geri dönüş için aktif işleri tamamlayın, tesis ve proje kayıtlarını yedekleyin. Mevcut hizmette önceki sağlıklı dağıtımı seçip sağlık ve dosya sürümünü doğrulayın. Gerekirse c9eaf0eeeae74497ef5cc7fde1f091502c4be7c1 içeriğine geri dönen ayrı bir düzeltme commit’i hazırlayın. Geçmişi zorla değiştirmeyin. Bu sürüm veritabanı göçü gerektirmez. Site verilerini temizlemek yerel kayıtları siler. Servis çalışanının değişmesi için uygulama sekmelerini kapatıp yeniden açın.

## Aday sürümü sınayın

1. İncelenen dalı temiz bir dizinde açın. Node 24 ile `npm ci --ignore-scripts`, `npm audit --omit=dev`, `npm test` ve `npm run check:release` çalıştırın. Son komut geçici bir yerel sunucu açar. Kimlik doğrulamayı, sürümü, önbelleği ve çevrimdışı dosyaları sınar. Projenin ortam ayarlarını kullanmaz.
2. Ayrı bir test ortamında tarayıcı kontrollerini ve iki profille eşitlemeyi README'ye göre tamamlayın. Test verisi kullanın. Gerçek arşiv veya müşteri içeriğini kayıt ve ekran görüntülerine almayın.
3. Önizleme dağıtımından sonra aynı kaynak dizininde `npm run check:release -- --url https://ornek.onrender.com --commit TAM_GIT_SHA` çalıştırın. URL ve 40 haneli sürüm kodunu değiştirin. Komut yalnızca herkese açık dosyaları ve durum bilgisini okur, korunan sayaçtan 401 bekler. Kod ve dosya uyuşmazlığında durur. Birleştirme yeni sürüm kodu oluşturursa hedef sürümü yeniden kontrol edin.
4. Gerekli özellikler için komuta `--require-archive`, `--require-gemini` veya `--require-openai` ekleyin. Bu seçenekler yapılandırma bildirimini ve bildirilen beklemeyi denetler. Erişim yetkisini, sağlayıcı bakiyesini veya gerçek model yanıtını kanıtlamaz. CI çalışmadıysa kayda geçirin ve başarılı saymayın.

## Hizmet ayarları

- Render hizmetinin dalını, otomatik dağıtımını, Node sürümünü, kurulum komutunu, `npm start` ve `/api/health` ayarlarını ayrıca kontrol edin. Depodaki şablon, mevcut hizmetin ayarlarını tek başına doğrulamaz.
- `NODE_ENV=production` ve bağımsız bir `CHEMLAB_ACCESS_TOKEN` kullanın. Özel arşiv için `SUPABASE_URL=https://<20 karakterlik proje kodu>.supabase.co` ve farklı bir `CHEMLAB_ARCHIVE_TOKEN` gerekir. Yetkili ortamda arşiv durumunu ve bilinen bir örneği doğrulayın. Eksik, tekrarlanan ve okunamayan kayıtları kaynak envanteriyle karşılaştırın. Arama hizmetiyle [şifreli proje eşitlemesini](project-sync.md) ayrı sınayın.
- Gemini için sağlayıcı panelinden ücretsiz erişimi ve geçerli model sınırlarını doğrulayın. `GEMINI_API_KEY`, `GEMINI_MODEL`, aynı model adıyla `CHEMLAB_GEMINI_FREE_MODEL`, pozitif `CHEMLAB_GEMINI_RPM` ve `CHEMLAB_GEMINI_RPD` gerekir. Yerel sayaç yeniden başlatmada sıfırlanır ve birden çok sunucuyu kapsamaz. Ücret sınırı kesinleşmedikçe kapalı tutun. OpenAI ve ücretli işlemler ayrı onay gerektirir. Gerçek bağlantı denemelerinde yalnızca sentetik bilgi kullanın.
- Herhangi bir ana dal değişikliği otomatik yayın başlatabilir. Birleştirme ve canlıya geçiş onaylarını önceden alın. Son çalışan sürümü, ortam ayarlarının güvenli yedeğini ve geri yüklemesi sınanmış veri yedeğini saklayın. Bu değişiklik için veritabanı göçü gerekmez.
- Canlı doğrulama başarısızsa yayını durdurun. Yetkili işletmeciyle son doğrulanmış sürüme dönün, erişim ve dosya kontrollerini yineleyin. Kullanıcı kayıtlarını silmeyin veya otomatik olarak eski yedekle değiştirmeyin.
