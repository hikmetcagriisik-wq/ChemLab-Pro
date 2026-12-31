# ChemLab Pro v174 · Geliştirme dalı kabulü

[Kaynak](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/tree/544063857e2cbabfafe027ff5fa549e4bcb81547) · [Başlangıç](v174-baslangic.md) · [Kullanım](studyo-v174.md) · [Windows](windows-v174.md) · [Geri dönüş](release.md)

## Stüdyodan sayım ve karşılaştırma

**Laboratuvar, teknik hafıza ve diğer araçlar → Reçete sayımı** ile Excel seçim ekranına veya açık kasanın bileşim listesine gidin. Klasör seçiminden sonra önce önizleme gelir. Kaydı bellekte açmak, şifreli kasanın üzerine yazmaz. Aynı ad ve oranların görüldüğü sayfaları inceleyin. Satır sırasının değişmesi üretim sırasını kanıtlamaz. Eşit adların farklı yüzdelerini ve yüzde puan farklarını karşılaştırın. İşlevi eksik satırdan ilgili kaynağa geçiş satırı vurgular, kendiliğinden seçmez.

## Kısıtlar

- Sayım, açık tablolardaki doğrudan girilmiş pozitif yüzdelerden yapılır. Birden çok satırdaki aynı ad, aynı bileşimli ek sayfa ve değişen oranlar ayrı incelenir. Formül girdileri, gizli satırlar ve gizli sütunlar için kontroller vardır. Kaynaktan ticari ad veya karışım oranı alınarak test örneği oluşturulmadı.
- Kapsam tanılaması ile teknik öneride kullanılabilirlik ayrıldı. Birden çok olası tablo, tekrarlı bileşen satırları veya formül girdileri öneriyi bağımsız olarak desteklemez. Bilinen eş anlamlılarla bölünmüş girdiler de elenir. Şirket kayıt numaralarının ve revizyonların tamlığı yetkili listeyle denetlenmelidir. İşlev profili, dosya adedi ve benzersiz bileşim bu listenin yerini tutmaz.
- Veritabanına, API anahtarlarına ve dış model ayarlarına yazılmadı. Gerçek hesap ya da faturalı sorgu denenmedi. Kişisel oturum izni, kalan sağlayıcı kredisi ve gerçek cevap doğrulanmadı. Yeni bir hizmet satın alınmadı.
- Önceki v173 için GitHub Actions denetimleri tamamlandı. [Canlı bağlantı iş akışının](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/actions/runs/52845408828) günlüğü erişim denetiminde 401 sonucunu doğruladı ve isteğe bağlı kimlik bilgisi olmadığı için model sorgusunu atladı. Bu sonuç v174 için bir GitHub veya Render test sonucu değildir.

## Yerel testler

- Temiz kurulum, başlangıçta 827 test. Ek testlerle 832 test geçti. Atlanan veya başarısız test yok. Sürüm ve erişim kontrolü 57 dosyada geçti.
- İlk denemede bölünmüş bir bileşenin öneri sayacına girebildiği fark edildi. Düzeltme sırasında önbellek tanılamasının da kaybolduğu regresyon testinde ortaya çıktı. Ayrı öneri filtresi ile tanılama geri geldi. Excel önizleme testine ek üç sayım dahil edildi.
- 320, 390 ve 1440 pikselde Edge ve WebKit ile sentetik arşivde sıralama, oran farkı, kaynak vurgusu ve oturum temizliği geçti. Mobil tarayıcı benzetimi fiziksel telefon kontrolü sağlamaz.
- Sentetik PowerShell ve Windows paketi denetimleri gizli sayfa, görünmeyen satır, dış bağlantı, önbellek, yüzde farkı ve hücre içeriğinin özete girmemesi koşullarını kapsar. Paket karşılaştırmasında 432 kaynak dosyası ve 113 uygulama dosyası doğrulandı.
- Yerel mühendislik kontrolünde HunterLab uzaklığı 5, kayıpsız kurutma hesabı 10,526 kg ve ölçülmeyen verim boş. Berrak mor içecek için ticari form sorusu ve renk uyarısı korundu.
- 45 sayfa ve 41 görsellik Türkçe kılavuzun kaynakları ve sayfa sınırları kontrol edildi. Uzman, Windows ve kota akışlarındaki model yanıtları yalnız sentetiktir. Onaylı üretim veya bilimsel doğrulama iddiası yoktur.

Toplam 66 yerel kontrol adımı kaydedildi. Bu sayıya temiz kurulum, başlangıç ve tekrar testleri, tarayıcı senaryoları ve paket kontrol adımları dahildir. Bağımsız ürün doğrulamalarının sayısı olarak yorumlanmamalıdır.

## SHA-256

- ChemLab-Pro-v174-Kaynak.zip A48A45D271E4C1FD8E9552F84F5C7B9719F4F539B47181787FAC64670204DC57
- ChemLab-Pro-v174-Windows.zip 72AEA52B431702E409645B3970F8BD52A95F332F4F5B377BEB38184BEDB3E559
- ChemLab-Pro-v174.pdf DFC8CFD82E361CC2428BAE6383684B7CB26ED2C38B1544B5659524E2BEC288B9
