# ChemLab Pro v139 kullanım kılavuzu

## Bir talepten çalışma başlatma

Ana sayfada **Ürün tasarla**, **Fikir geliştir** veya **Sorun çöz** seçin. Ürünü ve bilinen teknik koşulları aynı kutuya yazın. Ticari sır, müşteri adı, fiyat ve lot yazmayın. AI ayarlarında ChemLab erişimi gerekir. OpenAI anahtarı yalnız sunucudadır. OpenAI API tüketimi ChatGPT planından ayrıdır. Yerel pilot ve laboratuvar hesapları API kullanmaz.

- **Ürün** için “Berrak mor içecek, pH 3,4, 85 °C, 30 sn, 250 kg” yazın. Hedef parti ile 100 kg karşılaştırma temeli farklıdır. Isıdan sonra renk kayması ve berraklığı kontrol edin. Ticari güç ve form olmadan kesin dozu kabul etmeyin.
- **Fikir** için “Siyah havuç ve spirulina ile yeni ürün fikirleri” yazın. Maliyet ve pazar varsayımlarını inceleyin. Önerilen ürün için aynı kutudan tasarıma geçin.
- **Sorun** için “O/W karotenoid emülsiyonunda faz ayrışması” yazın. Hipotezleri ayıracak ölçümü seçin. Bir model önerisi parti serbest bırakma belgesi değildir.

Yalnız eylem düğmesi ve onay çağrı başlatır. Kredi yoksa veya oturum reddedilirse önce hata nedenine bakın. **Görevi iptal et** başlatılmış çağrının ücretini geri almaz. Sekme kapandıysa aynı cihaz, tarayıcı profili ve erişim anahtarıyla **Yarım kalan raporu getir** düğmesini kullanın. Sunucu yeniden başlarsa kayıt bulunamayabilir. Yerel profil başka cihaza kendiliğinden taşınmaz.

## Reçeteden ölçüme

1. **Teknik ayrıntılar** ile adayı ve fazı inceleyin. Tire gösterilen miktarla üretim yapmayın. Araştırma özetinden kaynağa gidin. Bir bağlantı veya özet, tam metin ve üretim doğrulaması yerine geçmez.
2. **Tesis, maliyet ve deney defteri** içinde giriş kütlesi, kullanılabilir kapasite ve terazi bölüntüsünü girin. 250 kg giriş ve 100 kg kapasite için 3 eşit şarj önerilir. Isı transferi ve karıştırma ayrıca doğrulanır. Litre için yoğunluk gerekir.
3. **Lot, kuru madde ve fiyatlar** bölümünde yalnız belgeli değerleri kullanın. Aktif yüzdeleri aynı analite ait olmalıdır. Eksikleri sıfır girmeyin. Maliyetler TL bazındadır. Net ürün kütlesi birim maliyet hesabı için gereklidir.
4. **Hesapla** ve **Yerel sürüm kaydet** ile adayın ayrı kaydını oluşturun. Kaydedilmeyen hesaplar ekran değişince kaybolabilir. **Tartım CSV**, **Pilot dosyası JSON** ve **Yazdır / PDF** ile rapor alın. Lot ve fiyat bilgileri içeren çıktıları paylaşmayın.
5. **Proses eğrisi** için aynı yöntemle elde edilmiş dakika ve değer çiftlerini noktalı virgülle ayırın. Örneğin 0, 5, 10 dakikada 10, 12, 14 birim ölçülmüşse 16 hedefi için doğrusal tahmin 5 dakika kalandır. Geçmiş partileri boş satırla ayırın. Tahmin kontrol cihazına aktarılmaz.
6. **İki faktörlü deney** içinde önceden güvenli bulunan iki değişkenin düşük ve yüksek düzeylerini ikişer kez ölçün. Sıra etkisini azaltmak için gerçek denemeleri rastgele yürütün. A, B ve etkileşim etkileri ile tekrar sapmasını karşılaştırın.

## Veriler ve yedek

**Sürüm geçmişi ve yedek** yalnız bu cihazdaki tesis kayıtlarını içerir. **Tüm tesis kayıtlarını yedekle** ile alınan tam dosyayı **Tesis yedeğini birleştir** alanında seçin. Onayla birlikte eski kayıtlar yedeklenir. Aynı sürüm iki kez eklenmez. Eksik veya hesapla uyuşmayan dosya birleştirilmez. JSON dosyasını güvenli ortamda saklayın. **Tüm laboratuvar araçlarını aç** bağlantısından projeler ve numuneler ekranında ayrıca proje yedeği alın. Proje yedeğini geri yüklemeden önce boş bir test profilinde sürüm ve kayıtları doğrulayın. Şifreli arşivin parolası, proje eşitleme anahtarı ve ChemLab erişimi birbirinden ayrıdır. Tesis defteri ve hesap ekranları cihazlara kendiliğinden eşitlenmez. Ortak bilgisayarda ayrı tarayıcı profilleri kullanın.
