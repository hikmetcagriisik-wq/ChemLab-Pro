# ChemLab Pro v148 · Üretimde kalan süre

[Canlı uygulama](https://chemlab-pro-zhxr.onrender.com/) · [Kaynak 0d8eefa](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/tree/0d8eefa8ae107e8f9d98f72e458f79a80de568eb) · [Başlangıç](v148-baslangic.md) · [Kılavuz](studyo-v148.md) · [Windows](windows-v148.md) · [Deney sonuçları](../TEST_MATRIX.md)

## Kullanım

Reçete kartında **Proses eğrisini izle** ile açın. Hat ve parti bilgilerini, proses sürümünü, yöntemi ve hedefi kontrol edin. Dakika ile izlenen özelliği girin. Diğer ölçümleri varsa ekleyin. **Ölçüm ekle** grafiği günceller. CSV için önizlemeden sonra **Satırları ekle** seçin. **Partiyi sakla** ile ara kaydı koruyun. **Partiyi kapat** sonrasında geçmiş satırlar düzenlenemez.

Ölçülen renk gücü, Brix, sıcaklık, pH ve yaş bazda nem ayrı izlenir. Aynı teknik seri içinde önce kapanan partilerle gözlenen değerler karşılaştırılır. Geçmiş aralığın dışındaki bir okuma ve ters, durağan ya da hızlanan hareket için işaretler bulunur. İlk üç numune yoksa süre tahmini yapılmaz. İki sütunlu hızlı araç da tahmin anından sonraki örneği tahmin girdisine katmaz.

## Sayısal doğrulama

- E150A için yerel, sentetik giriş kullanıldı. 0, 5 ve 10. dakikalarda 10, 12 ve 14 CU ile 16 CU hedefi için hız 0,4 CU/dk, kalan 5 dk ve tahmini hedef 15. dakikadır. 32, 33 ve 34 °Bx dizisinde hedef anı tahmini 35 °Bx oldu. Önceki partide hedef 16. dakikada gözlenmişti. Tek geçmiş partiyle hata 1 dakika, gelecekteki hata payı bilinmiyor.
- Dört farklı senaryoda 30'ar yapay parti sırayla işlendi. Her seride ilk 6 partiden sonraki 24 tahmin değerlendirildi. Ani değişimde ilk algoritma geçmiş düzeltmesini 24 kez kullandı. Son üç ortak sınamada da üstünlük koşulu eklendikten sonra bu sayı 14'e indi. Ortalama mutlak hata 2 dakikadan 1,58 dakikaya düştü. En büyük mutlak hata 4 dakikada kaldı. Ayrıntılar için `node scripts/process-validation.cjs` çalıştırın. Bu sonuç gerçek tesiste beklenen hata oranını vermez.
- [Zamana göre sınama ve hata ölçüleri](https://otexts.com/fpp3/toolbox.html) yöntem dayanağıdır. Karamel veya başka bir ürünün kinetiği ve güvenli proses parametreleri için kanıt sayılmaz.

## Doğrulama

- Geliştirme dalında 92268a5 hesap ve kayıt, 803d624 ekran ve yedek, 8e22c0e son dönem hatası, 0d8eefa yayın ve sınama kayıtları. Başlangıçta 641, sonunda 651 Node testi geçti. Temiz kurulum, kök ve desktop bağımlılık taraması, 17 Edge programı, 320, 390 ve 1440 pikselde 13 panel ve çevrimdışı açılış doğrulandı. İlk test verisindeki ortak dizi hatası giderildi. Yeni son dönem kontrolünden sonra Node, erişim, genel tarayıcı, parti ve 11 ürün senaryosu tekrar çalıştırıldı.
- Mevcut siteye karşı sekiz tarayıcı programı çalıştı. Sentetik E150A partisi, kapanış onayı ve iptali, şifreli yedek, ölçüm ve takip, cihaz, lot, stok, yerel arşiv özeti, pilot kararları, renk ve Excel kontrolleri geçti. Canlı sayfa açıldıktan sonra yerel mühendislik motoru E150A, berrak mor içecek, W/O fıstık yeşili, O/W karotenoid, siyah havuç kolon ekstraksiyonu, spirulina kurutma, Cajun, tiramisu, ketçap, mayonez ve E kodsuz parlatıcı için 11 senaryoyu tamamladı. Bunlar ürün güvenliği veya ticari üretim onayı sağlamaz.
- Windows x64 paketi açıldı. Node.js 24.22.3 imzası, oturum, geri döngü adresi, tek kullanımlık bilet, Host ve Origin, üç yeniden başlatma ve 250 kg aktarımı geçti. Ayrı yerel profillerde 320, 390 ve 1440 pikselde yeni parti akışı, yeniden açma, eski sekme engeli, şifreli geri yükleme ve deney sapması tekrarları geçti. 252 kaynak dosyası Git ile ve Windows paketindeki 88 uygulama dosyası kaynak ZIP ile eşleşti. Kılavuzun 18 sayfasında 15 görsel yüklendi ve alt bilgiye taşmadı.
- [GitHub CI](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52225640114), [Node](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52225640085) ve [erişim denetimi](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52225640070/job/161501497050) geçti. Son denetimde erişim anahtarı olmadan isteğin reddi sınandı. Günlükte gerçek model isteklerinin atlandığı doğrulandı.
- Render hizmetinde dep-dcoufigm7kps739v4700 dağıtımı açıldı. Ana dal ve çalışan uygulama aynı 0d8eefa sürümünde. Erişim koruması ve 43 uygulama dosyası eşleşti. Yapılandırma yanıtında OpenAI ve arşiv etkin, Gemini kapalı. Bu denetim üretken model yanıtı veya arşiv kapsamı testi değildir.

### Teslim edilen dosyaların SHA-256 değerleri

| Dosya | SHA-256 |
|---|---|
| ChemLab-Pro-v148-Kaynak.zip | `465F150D3ADC23BEEF3EC1F1B2A336412F5A2563987F24F50BE4F4171A6E23EE` |
| ChemLab-Pro-v148-Windows.zip | `363191FA52336452684DFBE495967AC026F997253DE29FAC8C2EDD0174CCFBD9` |
| ChemLab-Pro-v148.pdf | `F229B0B661DF1F9BE51AFD212CCA9A34968120D877B8B61CE59B8ADCB812872A` |

## Açık koşullar ve maliyet

- [Önceki gerçek OpenAI sınamasında](v140-kabul.md) HTTP 429 api_key_spend_limit_exceeded alınmıştı. Bu anahtarın harcama sınırında değişiklik teyit edilmedi. Yeni ücretli çağrı veya tekrarlı istek yapılmadı. Yapılandırma ve sentetik yanıtlar gerçek üretken model kabulü sağlamaz. Kişisel ChatGPT hesabı bağlı değildir.
- Bu turda satın alma, yeni abonelik, bakiye yükleme veya ek ücretli hizmet başlatılmadı. Uygulama tarafından başlatılan yeni model harcaması yok. Önceden var olan altyapı faturası, kalan API bütçesi ve Codex kredi tüketimi ölçülmedi.
- Özel arşivdeki 413 reçetenin birebir kapsamı, gerçek fabrika partileriyle ileriye dönük doğrulama, fiziksel cihazlar ve saha kabulü açık. Numuneler operatör girişiyle gelir. Cihaza otomatik komut gitmez. Sürekli kurutucunun kalış süresi bu hesapla belirlenmez. Pilot ve kalite kararı yetkili kişidedir.
- Tek tarayıcı profilinde saklanan tesis kayıtları kendiliğinden eşitlenmez. Tarayıcıdaki kayıtlar ve indirilen CSV şifresizdir. **Sürüm geçmişi ve yedek** üzerinden .clpf alın, projeyi ve özel kasayı ayrıca yedekleyin. [Geri dönüşte](release.md) önceki 0914310 sürümü yeni partileri göstermez. v148 yedeğini koruyun. Üretim veritabanı, ikinci canlı uygulama veya yeni bir hesap oluşturulmadı.
