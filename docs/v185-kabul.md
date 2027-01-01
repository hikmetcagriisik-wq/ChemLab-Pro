# v185 kabul kaydı

Tarih: 1.1.2027. Kapsam: Fabrika bölümü, üç yeni MCP aracı, senaryolu kullanım kılavuzu.

| Denetim | Sonuç |
|---|---|
| node --test | 988 test: 987 geçti, 1 atlandı (Windows’a özel) |
| npm run check:release | Geçti |
| Tarayıcı senaryoları | 45 senaryo geçti. İkisi kılavuz biçimi değiştiği için ilk turda düştü, beklenti güncellenip yeniden çalıştırıldı |
| Genişlikler | Fabrika bölümünde 320, 390 ve 1280 pikselde yana kayma yok, açık ve koyu temada okunabilir |

## Değişenler

- Menüye **Fabrika** eklendi: müşteriye öneri, renk ölçümü, karamel E150 a–d, kalite planı ve sertifika, ihracat kontrolü, dersler. “Çalışmalarım” bölümünün adı **Kayıtlar** oldu, içeriği aynı.
- Spektrofotometre ve Hunter Lab sonucu tek kararda birleşir. Cihazın CSV veya TXT dosyası okunur.
- Karamelde renk yoğunluğu, ton indeksi, EBC, şartname, porsiyon başına 4-MEI, reaktör ısıtma ve soğutma süresi hesaplanır.
- Aynı araçlar Danış kutusuna yazılan cümleden dolu açılır. Kişi isterse Claude ve ChatGPT aynı sayıları değerlendirir, gidecek veri önceden görünür.
- MCP’ye `renk_olcum`, `karamel_kontrol`, `musteriye_oner` eklendi. Toplam 16 araç.
- Kılavuz `/kilavuz` adresinde. Metni çevrimdışı da açılır, resimleri bağlantı ister.

## Kapsam sınırları

- Amonyum ve sülfit dozu verilmez. Reaktör hesabı tepkime ısısını ve amonyak basıncını içermez.
- Lutein, aspir, klorofilin için saf pigment değeri doğrulanmadı. Bu pigmentlerde yüzde hesaplanmaz.
- Mavi ve kahve indeks yöntem içi karşılaştırmadır.

## Doğrulanmayanlar

- Karamel sınırları ve ihracat durumları arama özetlerinden alındı, resmî tam metin bu ortamda açılamadı.
- Gerçek Claude ve OpenAI yanıtı, gerçek iPhone ve Safari, Windows başlatıcıları, Edge, laboratuvar ve tesis denemesi.

Özel arşiv, ürün adı veya tedarikçi bilgisi bu kayda ve depoya eklenmedi.

## Ek düzeltme: doğal antepfıstığı yeşili

Canlı denemede üç kusur görüldü ve giderildi. “Fıstığı, yoğurdu, sucuğu” gibi yumuşayan sözcükler artık kök hâliyle tanınır. “Doğal” istenince bakırlı klorofil ve amonyaklı karamel geriye alınır. Sürülebilir çikolata kreması sert çikolatadan ayrılır, sıvı yağ taşıyıcı kullanır ve açık renkli taban gerektiği yazılır. pH’ı olmayan yağlı üründe “pH 0” gösterilmez.

## Yalnız renklendirici düzeltmesi

Renk talebinde son ürün reçetesi ve gıda fikirleri kaldırıldı. Her renklendirici formülüne fabrika prosesi, ara kabul değerleri, beklenen çıktı, müşteriye kullanım bilgisi ve pigment ekstraksiyonuna geçiş eklendi. Model yönergesi de gıda reçetesi istemiyor. Laboratuvar doğrulaması yapılmadı.

## İçecekte mor ve sanal renk denemesi

- Mor için kırmızı lahana, mor patates veya siyah havuç aside dayanıklı mavi ile birleşir. Lahana suyu E-kodsuz seçenektir, tonu eflatundur ve bu açıkça yazılır.
- Berrak ve asitli içecekte üç doz için L*a*b* ve renk kutusu hesaplanır. Beer–Lambert, CIE 1931 gözlemci yaklaşımı ve D65 kullanılır. Pigment eğrileri tipik değerlerdir, ölçüm değildir.
- Mavinin %30'u solduğunda ton kayması gösterilir.
- Isıya hassas renkte fabrika adımı pastörizasyon yazmaz, müşteriye sıcak dolum uyarısı verir.
- Mavi içeren E kodlu sıvıda taşıyıcı sorbitol şurubudur. Glikoz şurubu ve kristal şeker, renk maddeleri aynı kalarak seçenek verilir. Pudra şekeri yalnız kuru karışımda yazılır.

## Öğretici uzman notları

- Her renk reçetesinde “Uzman notları” açık görünür: kullanılmaması gereken biçim, satın alırken istenecek belge, müşteriye sorulacak soru, biçime özel deneme, AB ve ABD durumu.
- “Her madde ne işe yarar?” bölümü maddenin görevlerini, oranın nedenini, az veya çok olursa ne olacağını anlatır.
- Notlar sabit genel teknik bilgidir. Yazdırılan föyde ve Claude bağlayıcısında da bulunur.
