# ChemLab Pro v176 · Kısıtlar ve uzman onayı

[Kaynak](https://github.com/hikmetcagriisik-wq/ChemLab-Pro/tree/795a123acad0fc12ebe22e3414f3af98eb7b1160) · [İlk bulgular](v176-baslangic.md) · [Kılavuz](studyo-v176.md) · [Windows](windows-v176.md) · [Geri dönüş](release.md)

## Talep nasıl işleniyor?

- “Siyah havuç olmasın, Spirulina sprey kurutma” örneğinde siyah havuç, istenmeyen bileşen olarak işaretlenir. Uzman incelemesinde **Hariç** olarak görünür. Fikir menüsü, yerel pilot ve modelden gelen yapılandırılmış reçete aynı kurallardan geçer.
- “W/O değil O/W” örneğinde sürekli faz sudur. “Berrak değil bulanık” ifadesi berraklık hedefi koymaz. Sprey kurutma istenmediğinde besleme şablonuna geçilmez.
- “Şekersiz tiramisu” talebinde mevcut şekerli şablonlar elenir. Oranlar otomatik değiştirilmez. Maltodekstrin olmadan Spirulina sprey kurutma örneğinde dengeli başka bir besleme kalır.
- Kısıtlar takip sorusu, revizyon ve aşama özeti boyunca korunur. Yeni çalışma yeni kısıtlarla başlayabilir. Kullanıcı onayına sunulan kapsam, tanınan bir kısıtı içermiyorsa model isteği durur.

## Sınırlar

Denetim 19 teknik başlığa ve tanımlı ifade kalıplarına dayanır. Karmaşık cümlelerde olumsuzluğun kapsamı hatalı yorumlanabilir. Kullanıcı özeti kontrol etmelidir. Denetim, satır adları ve belirli proses alanlarıyla sınırlıdır. Serbest açıklamaları, ticari karışımları, taşıyıcıları, alerjenleri veya beslenme beyanlarını bütünüyle doğrulamaz. Ürün belgesi ve laboratuvar kontrolü gerekir. Denetimden geçen aday üretim izni değildir.

## Denetim kayıtları

- Temiz kurulumda 835 test geçti. Değişikliklerden sonra üç tam koşuda 842 test geçti. Sürüm denetimi 57 dosyayı doğruladı. 76 kontrol adımı kurulum, tekrarlar, tarayıcı denemeleri ve paket kontrollerini içerir.
- 320, 390 ve 1440 pikselde Edge ve WebKit ile eksik önizleme engeli, onay iptali ve çevrimdışı şekersiz pilot duruşu sınandı. İlk denemede test kodu ikinci tarayıcı profiline kullanılmış giriş adresi verdi. Her genişlik için yeni oturum açılınca geçti. Fiziksel telefon kullanılmadı.
- Yedi aşama, seçilen konu, hariç tutulan konu, dört uzman paneli ve koordinatör, eski yanıtın reddi, ölçümden ayrı deney aktarımı, şifreli yedek ve iki profil sınandı. Gerçek hesap yerine sentetik Windows API ve kişisel plan oturumları kullanıldı. Sentetik imza kontrolünde bir geçerli ve beş geçersiz örnek beklenen sonucu verdi.
- HunterLab farkı 5, teorik toz kütlesi 10,526 kg, ölçülmemiş verim boş. Mor içecek için 250 kg, pH 3,4, 85 °C ve 30 sn korundu. Ticari form sorusu ve renk uyarısı kaldı.
- Kaynak arşivindeki 443 dosya ve Windows paketindeki 113 uygulama dosyası karşılaştırıldı. Fark bulunmadı. Node.js 24.22.3 imzası doğrulandı. Kılavuz 47 sayfa ve 43 görsel içeriyor.

## Son görsel kontrol

İlk Windows paketinde açık temadaki kısıt başlığı soluk kaldı. Stil düzeltmesinden sonra başlığın kontrast oranı açık temada 13,26 ve koyu temada 15,40 çıktı. Üç ekran boyutunda Edge ve WebKit denetimleri geçti. Önceki paket ile son sürüm arasındaki kod farkı tek stil kuralı ve okunabilirlik testidir. Kapsamlı iş akışı testlerinin bir bölümü ilk pakette çalıştı. Son pakette kaynak eşitliği, başlatma, Windows model simülasyonları, kontrast ve kısıtların görünümü yeniden kontrol edildi.

## Tekrarlanabilir çapraz denetim

Aşağıdaki kodu depo kökünde PowerShell ile çalıştırın. Kaynak ve Windows paketindeki motor 171 sentetik talepte aynı sayıları verdi. Seçilebilir 404 aday için kütle toplamı ve kısıtlar kontrol edildi. 33 talepte seçilebilir aday yoktu. Bunlar aynı motorun tutarlılık kontrolleridir. Bilimsel veya bağımsız fabrika doğrulaması sağlamaz.

```powershell
@'
const rd=require('./public/rd-engine'),{prepare}=require('./expert'),a=require('node:assert/strict');
const tests=['siyah havuç','kırmızı lahana','Spirulina','pancar','kurkumin','paprika','antosiyanin','klorofil','şeker','maltodekstrin','gam arabik','gliserin','OSA','PGPR','polisorbat 80','sprey kurutma','W/O','O/W','berrak'];
let requests=0,checked=0,held=0;
for(const q of ['Berrak mor içecek pH 3,4 85 °C 30 sn parti 250 kg','Spirulina sprey kurutma','W/O fıstık yeşili','O/W karotenoid emülsiyonu','Siyah havuç kolon ekstraksiyonu','Tiramisu çeşnisi','Mayonez','Ketçap','E kodsuz parlatıcı']){
 for(const x of tests){
  const question=x+' istemiyorum, '+q, i=rd.intent(question),b=prepare({question});
  a.equal(i.exclude?.length,1);a.deepEqual(b.intent.exclude,i.exclude);
  const d=rd.localReport(i),list=rd.rankedOptions(d).filter(x=>x.selectable);
  for(const {f} of list){
   a.ok(f.balanced);a.equal(rd.violations(f,i).length,0);a.ok(Math.abs(f.rows.reduce((s,r)=>s+r.pct,0)-100)<1e-6);
   checked++;
  }
  if(!list.length)held++;requests++;
 }
}
console.log({requests,checked,held})
'@ | node -
```

## Yayın ve maliyet

Bu kayıt hazırlanırken [mevcut hizmet](https://chemlab-pro-zhxr.onrender.com) v174'tü. v176 ayrı geliştirme dalı ve Windows paketindedir. Gerçek OpenAI hesabı, ek kredi ve bakiye kontrol edilmedi. Ücretli hizmet etkinleştirilmedi. Ek satın alma 0 TL. Gemini kapalı.

## SHA-256

- ChemLab-Pro-v176-Kaynak.zip DAFC30E379BD347F0793B6029128E1070673E79763102B2AB80D6497EC44A484
- ChemLab-Pro-v176-Windows.zip BB25D253CABE248332114E4D4CDB3448DD46E02BA383E16F1EFEBB93F14AA227
- ChemLab-Pro-v176.pdf BFF10CBC295C8BA1BA79E426F9404E993FB0E421B34B5C2371B77EF8299297DD
