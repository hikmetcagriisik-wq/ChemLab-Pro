require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// Sağlık ve AI yapılandırma kontrolü
app.get('/api/health', (req, res) => {
  const hasGemini = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim());
  const hasOpenAI = Boolean(process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.trim());
  const provider = hasGemini ? 'gemini' : (hasOpenAI ? 'openai' : 'local');
  res.json({
    ok: true,
    service: 'CHEMLAB ENTERPRISE PRO v9',
    aiConfigured: hasGemini || hasOpenAI,
    provider,
    timestamp: new Date().toISOString()
  });
});

// JSON bloklarını güvenli ayıklama yardımcısı
function extractStructuredResponse(rawText) {
  if (!rawText) return { answer: '', alternatives: [] };
  let cleaned = rawText.trim();
  // Direkt JSON mu?
  try {
    const parsed = JSON.parse(cleaned);
    if (parsed && typeof parsed === 'object') {
      return {
        answer: parsed.answer || parsed.summary || cleaned,
        alternatives: Array.isArray(parsed.alternatives) ? parsed.alternatives : []
      };
    }
  } catch (_) {}

  // ```json ... ``` bloğu var mı?
  const jsonBlock = cleaned.match(/```json\s*([\s\S]*?)```/i) || cleaned.match(/```\s*([\s\S]*?)```/);
  if (jsonBlock) {
    try {
      const parsed = JSON.parse(jsonBlock[1].trim());
      if (parsed && typeof parsed === 'object') {
        return {
          answer: parsed.answer || cleaned.replace(jsonBlock[0], '').trim(),
          alternatives: Array.isArray(parsed.alternatives) ? parsed.alternatives : []
        };
      }
    } catch (_) {}
  }
  return { answer: cleaned, alternatives: [] };
}

// Ana AI Proxy Endpoint
app.post('/api/ai', async (req, res) => {
  const { question, context, localAnalysis, system, mode } = req.body || {};
  if (!question || typeof question !== 'string') {
    return res.status(400).json({ ok: false, error: 'Soru metni (question) zorunludur.' });
  }

  const geminiKey = (process.env.GEMINI_API_KEY || '').trim();
  const openaiKey = (process.env.OPENAI_API_KEY || '').trim();
  const preferredProvider = (process.env.AI_PROVIDER || '').toLowerCase();

  if (!geminiKey && !openaiKey) {
    return res.json({
      ok: true,
      provider: 'local',
      aiConfigured: false,
      answer: null,
      alternatives: [],
      message: 'Sunucuda GEMINI_API_KEY veya OPENAI_API_KEY tanımlı değil; yerel uzman motoru kullanılıyor.'
    });
  }

  const schemaInstruction = `
YANIT FORMATI ZORUNLULUĞU:
Yanıtını YALNIZCA geçerli bir JSON nesnesi olarak döndür (Markdown kod bloğu dışına metin yazma). Şema:
{
  "answer": "Türkçe, net, teknik olarak gerekçeli uzman yanıtı. Gıda mevzuatı (TGK/EFSA), pH, sıcaklık, emülgatör/taşıyıcı/stabilizatör/koruyucu uyumu ve proses adımlarını açıkla.",
  "alternatives": [
    {
      "title": "Alternatif başlığı (örn. PGPR + Tocobiol 60 ile W/O Yağ Çözünür Siyah Havuç)",
      "badge": "Kısa rozet (örn. Yağ Çözünür W/O, E-Kodsuz, Yüksek Stabilite, Ekonomik)",
      "mode": "liquid | powder_sd | oil_emulsion | oil_from_water",
      "mainColor": "Turuncu | Kırmızı | Sarı | Yeşil | Pembe | Bordo / Vişne | Mor | Mavi | Kahverengi / Karamel",
      "subtone": "standart | seftali | cedar | limon | yakut | gul | elma | zumrut | turkuaz | koyu | tarcin",
      "app": "clear_bev | cloudy_bev | dairy | candy | sauce | bakery | powder",
      "ph": 3.5,
      "temp": 85,
      "primaryKey": "anthocyanin | betalain | curcumin | paprika | safflower | phycocyanin | betaCarotene | chlorophyll | caramel | lutein | annatto",
      "secondaryKey": "null veya yukarıdaki 11 anahtardan biri",
      "primaryPct": 80,
      "dosePct": 0.15,
      "emulsifier": "örn. PGPR (E476) + Polysorbate 80 (E433) veya OSA Modifiye Nişasta (E1450)",
      "carrier": "örn. MCT Yağı + Bitkisel Gliserin (E422)",
      "stabilizer": "örn. Gam Arabik + Ksantan Gam",
      "preservative": "sorbate_benzoate | ascorbic | tocopherol | tocobiol_60 | tocobiol_80 | rosemary | none",
      "equipment": "Basketmill + 2-Kademeli Homojenizatör | Yüksek Basınçlı Homojenizatör | Rotor-Stator Mikser | Spray Dryer",
      "reason": "Bu alternatifin teknik avantajı, HLB/faz dengesi ve beklenen renk/stabilite sonucu."
    }
  ]
}
En az 2, en fazla 4 alternatif üret. Su bazlı bir pigmenti (anthocyanin, betalain, safflower, phycocyanin, chlorophyll, caramel) yağda çözünür/dağılabilir yapmak istendiğinde mode olarak "oil_from_water", emülgatör olarak PGPR (E476), Span 80/60, Polysorbate 60/80, Lesitin ve cihaz olarak Basketmill veya Homojenizatör öner.`;

  const systemPrompt = `${system || 'Sen CHEMLAB ENTERPRISE PRO kıdemli gıda renklendiricileri Ar-Ge, emülsiyon ve teknik satış uzmanısın.'}\n${schemaInstruction}`;
  const userPrompt = `Mod: ${mode || 'general'}\nKullanıcı Sorusu: ${question}\n\nAktif Uygulama Verileri:\n${JSON.stringify(context || {}, null, 2)}\n\nYerel Ön Analiz:\n${localAnalysis || 'Yok'}`;

  try {
    let rawOutput = '';
    let usedProvider = '';

    const useGemini = geminiKey && (preferredProvider !== 'openai' || !openaiKey);

    if (useGemini) {
      usedProvider = 'gemini';
      const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(geminiKey)}`;
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          generationConfig: {
            temperature: 0.35,
            responseMimeType: 'application/json'
          }
        })
      });
      if (!resp.ok) {
        const errBody = await resp.text();
        throw new Error(`Gemini API ${resp.status}: ${errBody.slice(0, 200)}`);
      }
      const data = await resp.json();
      rawOutput = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    } else {
      usedProvider = 'openai';
      const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
      const resp = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${openaiKey}`
        },
        body: JSON.stringify({
          model,
          temperature: 0.35,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
          ]
        })
      });
      if (!resp.ok) {
        const errBody = await resp.text();
        throw new Error(`OpenAI API ${resp.status}: ${errBody.slice(0, 200)}`);
      }
      const data = await resp.json();
      rawOutput = data?.choices?.[0]?.message?.content || '';
    }

    const structured = extractStructuredResponse(rawOutput);
    return res.json({
      ok: true,
      provider: usedProvider,
      aiConfigured: true,
      answer: structured.answer,
      alternatives: structured.alternatives
    });
  } catch (err) {
    console.error('AI Proxy Hatası:', err.message);
    return res.status(502).json({
      ok: false,
      error: err.message,
      answer: null,
      alternatives: []
    });
  }
});

// SPA fallback
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`CHEMLAB ENTERPRISE PRO sunucusu ${PORT} portunda çalışıyor.`);
});
