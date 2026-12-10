const express = require('express');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname)));

// Sağlık Kontrolü & Durum Endpoint'i
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'ChemLab Pro AR-GE Formülasyon Sunucusu',
    timestamp: new Date().toISOString()
  });
});

// Opsiyonel Sunucu Taraflı AI / AR-GE Proxy Endpoint'i (Render Ortam Değişkeni ile Güvenli Kullanım)
app.post('/api/ai-assist', async (req, res) => {
  try {
    const { prompt, currentRecipe } = req.body;
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return res.status(400).json({
        error: 'Sunucuda GEMINI_API_KEY tanımlı değil. Arayüzdeki ayarlar ikonundan anahtar girebilir veya yerel AR-GE motorunu kullanabilirsiniz.'
      });
    }

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: `Sen kıdemli bir Doğal Gıda Renklendiricileri AR-GE Mühendisisin. Karmin kullanmıyoruz; stoklarımızda yağ/su bazlı Klorofil, Beta Karoten, Biksin, Norbiksin, Siyah Havuç, Pancar, Spirulina, Aspir, Kurkumin, Paprika ve Lutein mevcut. Mevcut reçete:\n${currentRecipe}\n\nTalep: ${prompt}`
            }]
          }]
        })
      }
    );

    const data = await response.json();
    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text || 'Yanıt üretilemedi.';
    res.json({ reply });
  } catch (err) {
    res.status(500).json({ error: 'AI servisine bağlanılamadı.', details: err.message });
  }
});

// Tüm rotaları index.html'e yönlendir (SPA / Hash desteği)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`ChemLab Pro sunucusu http://localhost:${PORT} adresinde çalışıyor`);
});
