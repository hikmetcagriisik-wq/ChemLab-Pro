# ChemLab PRO 10.1 — Gıda Ar-Ge ve Teknik Ürün Tasarım Platformu

ChemLab PRO; gıda renklendiricileri, doğal pigment preparatları, çeşni/sos reçeteleri, bitkisel ekstraksiyon, proses/CCP, kalite kontrol/spektro ve teknik satış alanlarını tek bir AI destekli çalışma alanında birleştirir.

## Entegre çalışma alanları

- Satış ve müşteri uygulama eşleştirme
- Yeni ürün tasarımı ve pH senaryoları
- Ar-Ge formülasyon: gerçek WS/OS, suda dağılabilir, misel, O/W, W/O, sıvı ve toz preparatlar
- Toz çeşni ve sos: tam reçete, alternatifler, proses, yeniden hazırlama ve toz performansı
- Üretim/proses, spray-dryer kütle dengesi, CCP ve kalite kontrol
- Bitkisel ekstraksiyon: hammadde hazırlama, solvent, ekstraksiyon, ayırma, filtrasyon, konsantrasyon, solvent geri kazanımı, standardizasyon ve kurutma
- Pigment/yardımcı madde kataloğu, mevzuat kontrol başlıkları ve kurumsal raporlama

## Evrensel ürün brief'i

Her sekmede erişilen **Ortak Ürün Bağlamı** ürün adı, matris, baz/faz, çözünürlük, preparat formu, hedef renk/alt ton, pH aralığı, sıcaklık, batch, kullanım dozu, ekipman, müşteri, pazar, diyet/etiket, alerjen, maliyet ve serbest teknik brief'i taşır.

AI yapılandırılmış ürün taslağıyla boş alanları otomatik doldurur; kullanıcının girdiği değerleri ezmez. Tüm alanlar düzenlenebilir. Bağlam tarayıcıda saklanır; kullanıcı bağlam revizyonu oluşturabilir ve önceki revizyona dönebilir. Sekmeler arası proje aktarımı da sürümlenir ve geri alınabilir.

## AI, literatür ve teknik denetim

- AI, aktif sekme ve evrensel brief'i birlikte kullanır; pH senaryosu, çeşni/sos, ekstraksiyon ve proses gibi ek aksiyonlar doğru çalışma moduna yönlendirilir.
- Açık erişim literatür araması OpenAlex üzerinden yapılır; yayın bilgileri ve DOI/URL bağlantıları uygulamada gösterilir.
- Reçetelerde yüzde kütle dengesi, pigment/matris uyumu ve yapılandırılmış alanlar kontrol edilir.
- Çoklu sağlayıcı modunda ikinci AI sağlayıcısı teknik hakemlik yapar; tek sağlayıcı modunda aynı sağlayıcı ek öz-denetim çağrısı yapar.
- Çeşni/sos için ekonomik, yüksek performans ve temiz etiket odaklı üç tam reçete alternatifi; hammadde fonksiyonu, ikame seçenekleri, proses parametreleri, stabilite ve ambalaj önerileri üretilir.
- Ekstraksiyon planında proses alternatifleri, kütle dengesi, ekipman seçim temeli ve pilot doğrulama planı bulunur.

## AI sağlayıcıları ve API anahtarları

Desteklenen sağlayıcılar:
- Google Gemini — `GEMINI_API_KEY`
- Groq — `GROQ_API_KEY`
- OpenRouter — `OPENROUTER_API_KEY`
- OpenAI — `OPENAI_API_KEY`
- Anthropic Claude — `ANTHROPIC_API_KEY`

Anahtarlar Render Environment Variables bölümünde sunucu tarafında tanımlanabilir. Ayrıca uygulamanın **API Ayarı** bölümünden kişisel anahtar girilebilir. Tarayıcıya girilen anahtarlar yalnızca o tarayıcının localStorage alanında tutulur ve AI isteğinde HTTPS üzerinden iletilir; GitHub'a veya Render'a yazılmaz. Şifrelenmiş kasa değildir; ortak cihazlarda kullanmayın. Uygulama içinden girilen anahtar ilgili sağlayıcının sunucu anahtarını o istek için geçersiz kılar.

AI API erişimi için `CHEMLAB_ACCESS_TOKEN` Bearer anahtarı gerekir. Bu anahtar uygulamanın API Ayarı alanına girilmelidir; kaynak koda veya GitHub'a eklenmemelidir.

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
4. Kullanılacak sağlayıcı anahtarlarını ve `CHEMLAB_ACCESS_TOKEN` değerini Render Environment Variables bölümüne ekleyin.
5. `/api/health` servis ve sunucu tarafında yapılandırılmış sağlayıcı durumunu gösterir.
6. Uygulamadaki **AI Bağlantısını Test Et** düğmesi, erişim anahtarı ve seçili sağlayıcılarla gerçek bir kısa istek yapar.

## Geliştirme ve test

```bash
npm install
npm test
node --check server.js
```

## Üretim güvenliği

AI çıktıları mühendislik taslağıdır. Gerçek hammadde COA/assay, tedarikçi spesifikasyonu, hedef pazar ve gıda kategorisi mevzuatı, ekipman sınırları, pilot üretim, analitik doğrulama, raf ömrü ve yetkili ürün serbest bırakma kontrolünün yerini almaz. Assay/pilot verisi olmadan ekstraksiyon verimi, kapasite veya ticari doz garanti edilmez.

Uygulama PWA olarak kurulabilir. iPhone'da Safari > Paylaş > Ana Ekrana Ekle yolunu kullanın. Çevrimdışı kabuk yalnızca arayüzü önbelleğe alır; AI ve literatür araması internet gerektirir.
