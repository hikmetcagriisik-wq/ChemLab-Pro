# CHEMLAB PRO — Gıda Renklendiricileri Ar-Ge Platformu

ChemLab Pro; doğal gıda renklendiricileri için **Satış & Müşteri Eşleştirme, Yeni Ürün Tasarımı, Ar-Ge Formülasyon, Üretim/CCP, Kalite Kontrol, Pigment & Mevzuat Kataloğu ve Kurumsal Raporlama** modüllerini bir araya getirir.

## AI sağlayıcıları

Sunucu, yapılandırılmış JSON yanıtı üreten sağlayıcıları paralel çalıştırır. Desteklenen sağlayıcılar:
- Google Gemini — `GEMINI_API_KEY`
- Groq — `GROQ_API_KEY`
- OpenRouter — `OPENROUTER_API_KEY`
- OpenAI — `OPENAI_API_KEY`
- Anthropic Claude — `ANTHROPIC_API_KEY`

Yalnızca API anahtarı tanımlanmış sağlayıcılar sağlık uç noktasında listelenir. AI yanıtında gösterilen sağlayıcı içgörüleri ise o istekte gerçekten başarılı olan sağlayıcılara dayanır. Çoklu sağlayıcı modu, tanımlı anahtarların hepsini dener; başarısız olanlar konsensüs sayısına dahil edilmez.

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
4. Environment Variables bölümüne kullanacağınız sağlayıcıların API anahtarlarını ekleyin. Anahtarları GitHub'a veya istemci tarafındaki HTML dosyasına koymayın.
5. `/api/health` uç noktası servis durumunu ve API anahtarı tanımlı sağlayıcıları gösterir.

## Uygulama akışı

Satış brief'i veya Yeni Ürün Tasarımı brief'i ortak proje bağlamına aktarılır; Ar-Ge reçetesi ve hedef proses koşulları Üretim/CCP'ye, üretim koşulları da Kalite Kontrol planına aktarılabilir. AI önerileri pilot üretim, analitik doğrulama ve mevzuat kontrolünün yerine geçmez.


## OpenRouter configuration
OpenRouter credentials must use the `sk-or-v1-...` format. If the stored value is not recognized, ChemLab Pro disables that provider, shows a configuration warning, and continues using other valid providers such as Groq and Gemini. Replace `OPENROUTER_API_KEY` in Render with a valid key to enable it.
