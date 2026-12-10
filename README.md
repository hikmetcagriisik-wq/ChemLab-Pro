# CHEMLAB ENTERPRISE PRO v9

Doğal gıda renklendiricileri için **Satış, Ar-Ge Formülasyon (Sıvı, Toz Spray Dryer, O/W Emülsiyon ve Basketmill/Homojenizatör ile Su Bazlıdan Yağ Çözünür Ürün Tasarımı), Üretim/CCP, Kalite Kontrol (Spektrofotometre & HunterLab) ve 11 Pigment Kataloğu** platformu.

## GitHub ve Render ile Çevrimiçi Yayınlama (Adım Adım)

1. Bu klasördeki tüm dosyaları yeni bir **GitHub** deposuna (repository) yükleyin.
2. [Render.com](https://render.com) hesabınıza girip **New + → Web Service** (veya **Blueprint** ile `render.yaml`) seçin ve GitHub deponuzu bağlayın.
3. Build & Start ayarları:
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
4. **Environment Variables** sekmesinden AI anahtarınızı ekleyin:
   - `GEMINI_API_KEY` = Google AI Studio'dan aldığınız anahtar (veya `OPENAI_API_KEY`)
   - `AI_PROVIDER` = `gemini` (veya `openai`)
5. **Deploy** butonuna basın. Uygulamanız `https://uygulama-adiniz.onrender.com` adresinde canlıya çıkacaktır.
