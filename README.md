# CHEMLAB ENTERPRISE ULTIMATE v10 (3-AI Ortak Çalışma Mimarisi)

Doğal gıda renklendiricileri için **Satış & Paçal Önerisi, Ar-Ge Formülasyon (Sıvı, Toz Spray Dryer, O/W Emülsiyon, PGPR + Basketmill ile Su Bazlıdan Yağ Çözünür Dönüşüm), Üretim (CCP), Kalite Kontrol (Spektrofotometre, HunterLab, 13 Kimyasallı pH Simülatörü, COA) ve 11 Pigment TGK/EFSA Mevzuat Kataloğu** platformu.

## 3 Yapay Zeka API'si ile Ortak Çalışma (Ensemble)

Sunucu (`server.js`), tanımlı olan **Google Gemini**, **OpenAI** ve **Anthropic Claude** API'lerini `Promise.allSettled` ile paralel çalıştırır; üçünün teknik analizini ve alternatif reçetelerini birleştirip tekilleştirerek kullanıcıya sunar.

## GitHub ve Render'da Yayınlama

1. Bu klasördeki tüm dosyaları (`server.js`, `package.json`, `render.yaml`, `.env.example`, `public/index.html`) GitHub deponuza yükleyin.
2. Render.com'da **New + → Blueprint** (veya Web Service) ile deponuzu bağlayın.
3. **Environment Variables** bölümüne anahtarlarınızı ekleyin:
   - `GEMINI_API_KEY`
   - `OPENAI_API_KEY`
   - `ANTHROPIC_API_KEY`
   - `AI_STRATEGY=ensemble`
4. Deploy tamamlandığında `/api/health` uç noktası aktif AI sayısını (`3/3 AI Aktif`) otomatik raporlar.
