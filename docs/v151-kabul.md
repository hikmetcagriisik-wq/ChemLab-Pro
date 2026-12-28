# ChemLab Pro v151 · OpenAI erişim kontrolü

[Canlı uygulama](https://chemlab-pro-zhxr.onrender.com/) · [Kaynak](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/tree/dd28a270bfc0bb25dc91eca870cf897092354cf0) · [Başlangıç](v151-baslangic.md) · [Kullanım](studyo-v151.md) · [Windows](windows-v151.md) · [Yayın ve dönüş](release.md)

## Kullanım

1. **OpenAI bağlantısı ve kullanım durumu → Model erişimini kontrol et** ile katalog ve erişim durumunu inceleyin. Katalog sonucu bir model yanıtı veya bakiye ölçümü sağlamaz.
2. [Önceki gerçek hata](v140-kabul.md) api_key_spend_limit_exceeded idi. [OpenAI hata açıklamasına](https://developers.openai.com/api/docs/guides/error-codes) göre bu hata anahtarın aylık sınırını belirtir. Yetkili hesap sahibi [anahtar ayarlarını](https://platform.openai.com/settings/organization/api-keys) incelemeli veya yenilenmeyi beklemelidir. Anahtarı uygulama talebine veya sohbete yazmayın.
3. Yalnız sorun giderildiyse ve mevcut API bütçesi için yetkiniz varsa **Tek yanıtı doğrula** işlemine ayrı onay verin. Sunucu tek bir sabit hesap isteği gönderir. Tahmini ücret bilinmiyor. Model cevabında yalnızca doğru sayısal sonuç alanı kabul edilir.
4. Eski çalışma otomatik başlatılmaz. İsterseniz **Çevrimdışı pilotu aç** ile hedefleri koruyarak yerel araçlarda devam edin. Tam uzman raporu, gerçek deney ve işletme onayı ayrı kontrollerdir.

## Doğrulama

- c0da21b sunucu erişimi ve tek kullanım, fffc015 kullanıcı akışı ve tarayıcı denetimi, dd28a27 yayın ve sınırlar. 687 başlangıç testi, 700 son test geçti. Kök ve desktop bağımlılıkları kilit dosyalarından çevrimdışı kuruldu.
- [13 yeni test](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/blob/dd28a270bfc0bb25dc91eca870cf897092354cf0/test/openai-access.test.js) harcama, 401, 403, 404, 429, bekleme, tekrar, eşzamanlılık, farklı model, bozuk dosya ve yeniden başlatma kontrollerini içerir. İki eşzamanlı onay tek sentetik çağrı oluşturdu. Başarısız veya fazladan alanlı model yanıtı duruşu kaldırmadı.
- 19 Edge sınama programı geçti. Açık ve koyu temada 320, 390 ve 1440 pikselde [erişim senaryosu](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/blob/dd28a270bfc0bb25dc91eca870cf897092354cf0/scripts/browser-access.cjs) çalıştı. İlk görüntüde soluk uyarı görüldü. Rengi düzeltildi ve doğrulandı. İptal ve değiştirilmiş oturum istek üretmedi. İki profilli eşitleme ve çevrimdışı uygulama kabuğu ayrıca sınandı.
- Yerel doğrulama sabit 10 kg kuru madde ve %5 hedef nem ile 10,526 kg kuramsal sonuca dayanır. Ürün metni bu çağrıya eklenmedi. 512 token çıktı sınırı fiyat garantisi vermez.
- Windows x64 paketi ZIP içinden açıldı. Node.js 24.22.3 imzası, geri döngü adresi, tek kullanımlık giriş, Host ve Origin, üç yeniden başlatma, 250 kg aktarımı ve çevrimdışı parti ve proses testleri geçti. 275 dosya Git ile, 92 paket dosyası kaynak ZIP ile eşleşti. 21 sayfalık kılavuzda 18 görsel ve alt bilgi sınırları doğrulandı.
- [GitHub CI](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52278879037), [Node](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52278879029) ve [erişim denetimi](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52278879045/job/161673882232) geçti. Son işin kaydında gerçek sağlayıcı çağrılarının atlandığı doğrulandı.
- Render üzerinde dep-dcp3s8rbc2fs7394absg dağıtımı dd28a27 ile açıldı. 45 uygulama dosyası eşleşti. Sağlık yanıtı OpenAI, uzman panelleri ve arşivin yapılandırıldığını gösterdi. Gemini kapalı. Gerçek sunucudaki status ve check-response yollarına erişim anahtarı verilmediğinde HTTP 401 alındı.
- Canlı arayüzde 11 yerel ürün örneği ve üç genişlikte fikir, pilot ve ölçüm akışı geçti. Ek sınamada aynı canlı arayüzün API çağrıları yalnız geçici yerel test sunucusuna yönlendirildi. Harcama sınırı duruşu, iptal, tek deneme ve otomatik tekrarın engellenmesi üç genişlikte geçti. Gerçek API hesabından yanıt alınmadı.

### Teslim dosyalarının SHA-256 değerleri

| Dosya | SHA-256 |
|---|---|
| ChemLab-Pro-v151-Kaynak.zip | `3C87AEF9A5E5860768E67A009B56E6D06FCA14C37B8FF70E58CC85F30B587C54` |
| ChemLab-Pro-v151-Windows.zip | `305F054FA438A3E9ABF5B7B77551206FD9BBFE0DF7C722562988FC28452265D7` |
| ChemLab-Pro-v151.pdf | `CCC1AC6751AAE6040D39FA6BA0F72340D379CFA0F75A349CDC6A2943F3DC7C13` |

## Açık koşullar

- Önceki gerçek API hatasında belirtilen anahtar harcama sınırının değiştiği doğrulanmadı. Geçmişteki hata yeni sunucunun durumu gibi yüklenmedi. Tek yanıt ve uzman denemeleri bu sürümde sentetik sağlayıcı kullandı. Kişisel ChatGPT bağlantısı yok. Yeni satın alma, ödeme, hesap, abonelik veya API bakiyesi yüklemesi yapılmadı. Mevcut faturalar, kalan API bakiyesi ve geliştirme kredisi tüketimi bilinmiyor.
- Özel görev dizini yapılandırılırsa duruş bilgisi aynı dizinden geri yüklenir. Kalıcı disk yoksa yeni dağıtımla kaybolabilir. Dizin tanımlanmamışsa süreç belleğiyle sınırlıdır. Canlıdaki diskin kalıcılığı doğrulanmadı. Ortak ChemLab erişimi ayrıca kişi bazında harcama yetkisi ayırmaz.
- Fiziksel telefon, fabrikada doğrulama, harici stok ve özel arşivdeki 413 reçetenin tam eşleşmesi açık. Ticari veri veya üretim veritabanı değiştirilmedi. Yerel Windows paketi dış modele bağlanmaz.
- **Sürüm geçmişi ve yedek** ile şifreli .clpf alın. Projeleri ve özel arşiv kasasını ayrıca yedekleyin. Boş kişisel profilde geri yüklemeyi doğrulayın. Yerel tarayıcı verileri şifresiz olabilir. Eski v150 sürümü yeni sunucu duruş kaydını okuyamaz.
