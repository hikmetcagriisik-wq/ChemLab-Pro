# ChemLab Pro | İlk vardiya eğitimi

[Stüdyoyu aç](https://chemlab-pro-1.onrender.com/) · [Ayrıntılı hesap ve kullanım kılavuzu](chemlab-kullanim-kilavuzu.md)

**Eğitim hedefi** Bir talebi pilot reçeteye dönüştürmek, değişikliği karşılaştırmak, deneyi kaydetmek ve onaysız teknik dosyayı hazırlamak. İlk turu örnek verilerle yap. Aşağıdaki sayılar yazılım alıştırmasıdır.

## 1 · Doğru başlangıç

- Yeni çalışma aç. Uygulama alanını, istediğin tonu ve varsa zorunlu koşulu yaz. Örnek talep “Waffle kremasında Antep fıstığı yeşili, yağda çözünür renklendirici”.
- Çevrimdışı pilot yerel hesapları kullanır. AI + literatür ve Yeni AI sürümü oluştur sağlayıcı kotası kullanabilir. Anahtarları sunucuda tut. AI ayarlarına yalnız uygulama erişim anahtarını gir. Müşteri adı, gizli reçete ve firma kodu yazma.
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

1. Reçete ekranında seçilebilir bir aday aç. Tartım tablosunun altında **AI ile bu reçeteyi değiştir** bölümünü genişlet.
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
