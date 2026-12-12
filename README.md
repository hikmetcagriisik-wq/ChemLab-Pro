# ChemLab PRO — AI Destekli Gıda Ar-Ge ve Proses Platformu

ChemLab PRO; doğal gıda renklendiricileri, suda/yağda çözünen ve dağılabilir preparatlar, O/W–W/O sistemleri, toz çeşni ve sos, bitkisel ekstraksiyon, üretim/proses, kalite kontrol/spektro ve teknik satış çalışma alanlarını ortak ürün bağlamında birleştiren Türkçe öncelikli bir PWA'dır.

## Çalışma alanları

- Teknik satış ve müşteri uygulama eşleştirme
- Yeni ürün tasarımı ve pH senaryoları
- Ar-Ge formülasyon: WS/OS, sıvı/toz, O/W, W/O, misel ve dispersiyon sistemleri
- Toz çeşni ve sos: tam reçete, alternatif reçeteler, proses, yeniden hazırlama ve toz performansı
- Üretim/proses: ünite operasyonları, proses parametreleri ve spray-dryer hesapları
- Kalite kontrol / spektro: analiz planı, renk gücü, CIELAB ve ürün spesifikasyonları
- Bitkisel ekstraksiyon: hammadde hazırlama, solvent, ekstraksiyon, ayırma, filtrasyon, konsantrasyon, solvent geri kazanımı, standardizasyon ve kurutma
- Pigment kataloğu, mevzuat kontrol başlıkları ve kurumsal raporlama

## Ortak ürün bağlamı ve iş akışı

Her sekmenin üzerinde bulunan **Ortak Ürün Bağlamı** alanı ürün adı, hedef matris/baz, istenen gerçek çözünürlük veya dispersiyon, preparat formu, renk/alt ton, pH aralığı, proses sıcaklığı, batch, doz, ekipman, pazar, müşteri, etiket, alerjen, helal/vegan ve maliyet kısıtlarını alır. Serbest metin ve yapılandırılmış seçimler birlikte çalışır; bu bağlam her AI isteğine otomatik eklenir.

- Her sekmeden ürün ve matris bilgisi yazılabilir; aynı proje bağlamı ilgili sekmelerde tekrar kullanılabilir.
- AI önerileri birden fazla teknik alternatif halinde hazırlanır. Toz çeşni/sos için ekonomik, yüksek performans ve temiz etiket odaklı tam reçete seçenekleri desteklenir.
- Seçilen reçete Proses/Kalite alanına; ekstraksiyon planı Proses, Kalite veya renklendirici Ar-Ge'ye tek işlemle aktarılabilir.
- Ortak bağlam revizyonları ve çalışma alanları arası aktarımlar yerel tarayıcıda sürümlenir; önceki bağlam veya proje aktarımı geri alınabilir.
- Satış brief'i, başka bir çalışma alanından gelen proje aktarımıyla sessizce silinmez.

## AI ve otomatik teknik denetim

AI yanıtları yapılandırılmış JSON olarak alınır; reçete kütle dengesi, alternatiflerin pigment/matris uyumu, ekstraksiyon planının kritik alanları ve anlatıdaki riskli iddialar otomatik kontrollerden geçirilir. Çoklu sağlayıcı modunda bir AI sağlayıcısı diğer sağlayıcının yanıtını bağımsız hakem olarak denetler; tek sağlayıcı seçildiğinde aynı sağlayıcıya ek öz-denetim çağrısı yapılır.

AI önerileri; literatür bulgusu, mühendislik çıkarımı, hesaplanmış tahmin, tedarikçi spesifikasyonuna bağlı değer ve deneysel olarak doğrulanmış sonuç olarak ayrıştırılmalıdır. Gerçek suda çözünürlük; emülsiyon, misel, dispersiyon veya enkapsülasyonla karıştırılmaz.

## Açık erişimli literatür

İlgili AI isteklerinde Europe PMC açık erişim kayıtları aranır. Bulunan yayınların başlık, yazar, dergi, yıl ve DOI bağlantıları yanıtta gösterilir; mevcutsa özet metni AI değerlendirmesine kanıt bağlamı olarak verilir. Uygun kaynak bulunamazsa modelden kaynak uydurmaması istenir. Yayın özeti tek başına proses validasyonu veya yasal uygunluk kanıtı sayılmaz.

## AI sağlayıcıları ve API anahtarları

Desteklenen sağlayıcılar:

- Google Gemini — `GEMINI_API_KEY`
- Groq — `GROQ_API_KEY`
- OpenRouter — `OPENROUTER_API_KEY`
- OpenAI — `OPENAI_API_KEY`
- Anthropic Claude — `ANTHROPIC_API_KEY`

Anahtarlar Render ortam değişkenlerinde sunucu tarafında tanımlanabilir. Ayrıca uygulamanın **API Ayarı** bölümünden kişisel sağlayıcı anahtarları girilebilir. Tarayıcıya girilen anahtarlar yalnızca o tarayıcının localStorage alanında tutulur ve her AI isteğinde HTTPS üzerinden sunucuya iletilir; GitHub'a veya Render'a yazılmaz. Bunlar şifrelenmiş kasa değildir: ortak cihazlarda kullanmayın ve cihaz erişimini koruyun. Uygulama içinden girilen anahtar ilgili sağlayıcının sunucu anahtarını yalnızca o istek için geçersiz kılar.

AI API uç noktası `CHEMLAB_ACCESS_TOKEN` tanımlandığında Bearer erişim anahtarı ister. Bu erişim anahtarı uygulamanın **API Ayarı** bölümüne girilmelidir. Anahtar kaynak koda veya GitHub'a eklenmemelidir.

İsteğe bağlı model değişkenleri:
- `GEMINI_MODEL` (varsayılan: `gemini-3.5-flash-lite`)
- `GROQ_MODEL` (varsayılan: `openai/gpt-oss-120b`)
- `OPENROUTER_MODEL` (varsayılan: `openrouter/free`)
- `OPENAI_MODEL` (varsayılan: `gpt-4o-mini`)
- `CLAUDE_MODEL` (varsayılan: `claude-3-5-sonnet-latest`)

## Render kurulumu

1. GitHub deposunu Render Web Service veya Blueprint olarak bağlayın.
2. Build command: `npm install`
3. Start command: `npm start`
4. Kullanılacak AI sağlayıcı anahtarlarını ve `CHEMLAB_ACCESS_TOKEN` değerini Render Environment Variables bölümüne ekleyin.
5. `/api/health` servis durumunu ve sunucu ortamında tanımlı sağlayıcıların güvenli hazır olma durumunu gösterir.
6. Uygulama içindeki **AI Bağlantısını Test Et** düğmesi, erişim anahtarını ve seçili sağlayıcıları gerçek bir kısa AI isteğiyle sınar.

## Geliştirme ve test

```bash
npm install
npm test
node --check server.js
```

CI; Node sunucu sözdizimini, tarayıcı JavaScript'ini, smoke-test betiğini ve teknik regresyon testlerini doğrular.

## Sınırlar ve üretim güvenliği

AI çıktıları ürün geliştirme taslağı ve mühendislik ön değerlendirmesidir. Reçete kütle dengesi, literatür ve kural kontrolleri otomatik olsa da; gerçek hammadde COA/aktif madde, matriks titrasyon eğrisi, tedarikçi spesifikasyonu, ekipman sınırları, yasal kategori/ülke kontrolü, pilot üretim, analitik doğrulama, raf ömrü ve yetkili üretim serbest bırakma onayının yerini almaz. Yasal limit veya proses verisi doğrulanmamışsa uygulama bunu eksik veri olarak göstermelidir.

Uygulama PWA olarak kurulabilir. iPhone'da Safari > Paylaş > Ana Ekrana Ekle yolunu kullanın. Çevrimdışı kabuk arayüzü önbelleğe alır; AI ve literatür araması internet bağlantısı gerektirir.
