require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use(express.static(path.join(__dirname, 'public')));

function getProviderStatus() {
  return {
    gemini: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim()),
    openai: Boolean(process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.trim()),
    claude: Boolean(process.env.ANTHROPIC_API_KEY && process.env.ANTHROPIC_API_KEY.trim())
  };
}

app.get('/api/health', (req, res) => {
  const providers = getProviderStatus();
  const activeCount = [providers.gemini, providers.openai, providers.claude].filter(Boolean).length;
  res.json({
    ok: true,
    service: 'CHEMLAB ENTERPRISE ULTIMATE v10',
    aiConfigured: activeCount > 0,
    activeCount,
    providers,
    defaultStrategy: process.env.AI_STRATEGY || 'ensemble',
    timestamp: new Date().toISOString()
  });
});

function extractStructuredResponse(rawText) {
  if (!rawText) return { answer: '', alternatives: [], productDesign: null, qualityPlan: [], phScenarios: [], warnings: [] };
  const cleaned = String(rawText).trim();
  try {
    const parsed = JSON.parse(cleaned);
    if (parsed && typeof parsed === 'object') {
      return {
        answer: parsed.answer || parsed.summary || cleaned,
        alternatives: Array.isArray(parsed.alternatives) ? parsed.alternatives : [],
        productDesign: parsed.productDesign && typeof parsed.productDesign === 'object' ? parsed.productDesign : null,
        qualityPlan: Array.isArray(parsed.qualityPlan) ? parsed.qualityPlan : [],
        phScenarios: Array.isArray(parsed.phScenarios) ? parsed.phScenarios : [],
        warnings: Array.isArray(parsed.warnings) ? parsed.warnings : []
      };
    }
  } catch (_) {}

  const jsonBlock = cleaned.match(/```json\s*([\s\S]*?)```/i) || cleaned.match(/```\s*([\s\S]*?)```/);
  if (jsonBlock) {
    try {
      const parsed = JSON.parse(jsonBlock[1].trim());
      if (parsed && typeof parsed === 'object') {
        return {
          answer: parsed.answer || cleaned.replace(jsonBlock[0], '').trim(),
          alternatives: Array.isArray(parsed.alternatives) ? parsed.alternatives : [],
          productDesign: parsed.productDesign && typeof parsed.productDesign === 'object' ? parsed.productDesign : null,
          qualityPlan: Array.isArray(parsed.qualityPlan) ? parsed.qualityPlan : [],
          phScenarios: Array.isArray(parsed.phScenarios) ? parsed.phScenarios : [],
          warnings: Array.isArray(parsed.warnings) ? parsed.warnings : []
        };
      }
    } catch (_) {}
  }
  return { answer: cleaned, alternatives: [], productDesign: null, qualityPlan: [], phScenarios: [], warnings: [] };
}

async function callGemini(systemPrompt, userPrompt) {
  const apiKey = process.env.GEMINI_API_KEY.trim();
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const resp = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      generationConfig: { temperature: 0.3, responseMimeType: 'application/json' }
    })
  });
  if (!resp.ok) throw new Error(`Gemini ${resp.status}: ${(await resp.text()).slice(0, 180)}`);
  const data = await resp.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  return { provider: 'gemini', ...extractStructuredResponse(text) };
}

async function callOpenAI(systemPrompt, userPrompt) {
  const apiKey = process.env.OPENAI_API_KEY.trim();
  const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
  const resp = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model,
      temperature: 0.3,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ]
    })
  });
  if (!resp.ok) throw new Error(`OpenAI ${resp.status}: ${(await resp.text()).slice(0, 180)}`);
  const data = await resp.json();
  const text = data?.choices?.[0]?.message?.content || '';
  return { provider: 'openai', ...extractStructuredResponse(text) };
}

async function callClaude(systemPrompt, userPrompt) {
  const apiKey = process.env.ANTHROPIC_API_KEY.trim();
  const model = process.env.CLAUDE_MODEL || 'claude-3-5-sonnet-latest';
  const resp = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model,
      max_tokens: 1800,
      temperature: 0.3,
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }]
    })
  });
  if (!resp.ok) throw new Error(`Claude ${resp.status}: ${(await resp.text()).slice(0, 180)}`);
  const data = await resp.json();
  const text = data?.content?.[0]?.text || '';
  return { provider: 'claude', ...extractStructuredResponse(text) };
}

function deduplicateAlternatives(lists) {
  const seen = new Set();
  const merged = [];
  for (const alt of lists) {
    if (!alt || !alt.title) continue;
    const key = `${(alt.title || '').toLowerCase().trim()}_${(alt.primaryKey || '').toLowerCase()}_${(alt.secondaryKey || 'none').toLowerCase()}_${(alt.mode || '').toLowerCase()}`;
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(alt);
    }
    if (merged.length >= 4) break;
  }
  return merged;
}

app.post('/api/ai', async (req, res) => {
  const { question, context, mode, strategy } = req.body || {};
  if (!question || typeof question !== 'string') {
    return res.status(400).json({ ok: false, error: 'Soru metni (question) zorunludur.' });
  }

  const status = getProviderStatus();
  const reqStrategy = (strategy || process.env.AI_STRATEGY || 'ensemble').toLowerCase();

  if (!status.gemini && !status.openai && !status.claude) {
    return res.json({
      ok: true,
      strategy: 'local',
      aiConfigured: false,
      answer: null,
      providerInsights: [],
      alternatives: []
    });
  }

  const schemaInstruction = `
YANIT FORMATI ZORUNLULUĞU (YALNIZCA GEÇERLİ JSON DÖNDÜR):
{
  "answer": "Türkçe, teknik gerekçeli uzman değerlendirmesi. Müşteri ihtiyacını, uygunluk nedenlerini ve sınırlamaları açıkla.",
  "productDesign": {
    "productFamily": "colorant | seasoning | sauce | other",
    "productType": "önerilen ürün tipi",
    "targetApplication": "hedef uygulama/matris",
    "feasibility": "feasible | conditional | not_recommended",
    "feasibilityReason": "üretilebilirlik değerlendirmesi; elde olmayan ekipman veya hammaddeyi var sayma",
    "developmentStage": "concept | lab_trial | pilot",
    "targetPh": "hedef pH veya bilinmiyor",
    "notes": ["varsayım ve eksik bilgi"]
  },
  "alternatives": [
    {
      "title": "Alternatif başlığı",
      "badge": "Kısa teknik/ticari ayrım",
      "mode": "liquid | powder_sd | oil_emulsion | oil_from_water",
      "productFamily": "colorant | seasoning | sauce",
      "primaryKey": "anthocyanin | betalain | curcumin | paprika | safflower | phycocyanin | betaCarotene | chlorophyll | caramel | lutein | annatto",
      "secondaryKey": "none veya pigment anahtarı",
      "blendPct": 80,
      "emulsifier": "none | pgpr_e476 | pgpr_poly80 | span80_poly80 | span60 | poly60 | lecithin_e322 | sucrose_e473 | quillaja_e999 | osa_e1450 | gum_arabic | mdg_datem",
      "preservative": "sorbate_benzoate | ascorbic | tocobiol_60 | tocobiol_80 | rosemary_e392 | ascorbyl_palmitate | edta_e385 | none",
      "equipment": "rotor_stator | basketmill_homog | high_pressure_homog | spray_dryer",
      "formulaSummary": ["bileşen adı — önerilen yüzde veya aralık — fonksiyonu"],
      "processSteps": ["sıralı proses adımı ve kontrol parametresi"],
      "rawMaterialRationales": ["hammadde, seçilme nedeni, uyumluluk ve dikkat noktası"],
      "qualityTargets": ["ölçülebilir kalite kontrol kriteri"],
      "risks": ["teknik, mevzuat veya proses riski"],
      "reason": "Teknik avantaj ve beklenen sonuç."
    }
  ],
  "phScenarios": [
    { "ph": 3.0, "expectedImpact": "renk/stabilite/çözünürlük etkisi", "risk": "risk veya doğrulama ihtiyacı" }
  ],
  "qualityPlan": ["analiz ve doğrulama önerisi"],
  "warnings": ["mevzuat, etiket, stabilite veya pilot deneme uyarısı"]
}
KURALLAR:
- Yalnızca verilen bağlamda bulunduğu doğrulanan hammaddeleri ve ekipmanları mevcut kabul et. Bilinmeyenleri varsayım olarak işaretle.
- Alternatif başına en fazla iki renklendirici/pigment kullan. Baharat ve sos reçetelerinde bu sınır geçerli değildir.
- Formül yüzde aralıkları veriyorsan toplamın 100'e tamamlanacağını belirt; eksik bilgiyle kesin reçete uydurma.
- Asit/baz ilave miktarını titrasyon eğrisi olmadan kesin gramaj olarak verme.
- Mevzuat ve E-kodu uygunluğunu ülke, kategori ve kullanım limitleri doğrulanmadan kesin onaylama.
- Spray dryer teorik toz hesabı ile gerçek ürün verimini birbirine karıştırma.
- Uygun alternatif yoksa bunu açıkça söyle; sırf seçenek üretmek için uygun olmayan ürün önerme.
`;

  const systemPrompt = `Sen CHEMLAB ENTERPRISE ULTIMATE kıdemli gıda renklendiricileri Ar-Ge, emülsiyon, proses mühendisliği ve mevzuat (TGK/EFSA/FDA) uzmanısın.\n${schemaInstruction}`;
  const userPrompt = `Aktif Mod: ${mode || 'general'}\nSoru: ${question}\nBağlam (yalnızca burada verilen portföy ve ekipmanları mevcut kabul et):\n${JSON.stringify(context || {}, null, 2)}\n\nGörev: Müşteri brief'ine göre önce ürün ailesini ve üretilebilirliği değerlendir. Renklendirici, toz çeşni veya sos seçeneklerinden uygun olanları öner. Uygun olmayan seçenekleri ele. Satış, Ar-Ge, Formülasyon, Proses ve Kalite modüllerine aktarılabilecek yapılandırılmış taslak oluştur.`;

  const tasks = [];
  if ((reqStrategy === 'ensemble' || reqStrategy === 'gemini') && status.gemini) tasks.push(callGemini(systemPrompt, userPrompt));
  if ((reqStrategy === 'ensemble' || reqStrategy === 'openai') && status.openai) tasks.push(callOpenAI(systemPrompt, userPrompt));
  if ((reqStrategy === 'ensemble' || reqStrategy === 'claude') && status.claude) tasks.push(callClaude(systemPrompt, userPrompt));

  if (tasks.length === 0) {
    if (status.gemini) tasks.push(callGemini(systemPrompt, userPrompt));
    else if (status.openai) tasks.push(callOpenAI(systemPrompt, userPrompt));
    else if (status.claude) tasks.push(callClaude(systemPrompt, userPrompt));
  }

  try {
    const settled = await Promise.allSettled(tasks);
    const successes = settled.filter(r => r.status === 'fulfilled').map(r => r.value);
    const failures = settled.filter(r => r.status === 'rejected').map(r => r.reason?.message || 'Hata');

    if (successes.length === 0) {
      return res.status(502).json({ ok: false, error: failures.join(' | '), answer: null, alternatives: [] });
    }

    const providerInsights = successes.map(s => ({
      provider: s.provider,
      summary: (s.answer || '').slice(0, 380) + ((s.answer || '').length > 380 ? '...' : '')
    }));

    const combinedAlts = deduplicateAlternatives(successes.flatMap(s => s.alternatives || []));
    const consensusHeader = successes.length > 1
      ? `ÇOKLU AI DEĞERLENDİRMESİ (${successes.length} sağlayıcı: ${successes.map(s => s.provider.toUpperCase()).join(' + ')}; ortak konsensüs ayrıca doğrulanmadı):\n\n`
      : `${successes[0].provider.toUpperCase()} UZMAN YANITI:\n\n`;

    return res.json({
      ok: true,
      strategy: reqStrategy,
      activeProviders: successes.map(s => s.provider),
      answer: consensusHeader + successes[0].answer,
      providerInsights,
      alternatives: combinedAlts,
      productDesign: successes.find(s => s.productDesign)?.productDesign || null,
      qualityPlan: successes.find(s => s.qualityPlan?.length)?.qualityPlan || [],
      phScenarios: successes.find(s => s.phScenarios?.length)?.phScenarios || [],
      warnings: successes.flatMap(s => s.warnings || []).filter((v, i, a) => a.indexOf(v) === i).slice(0, 12)
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message, answer: null, alternatives: [] });
  }
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`CHEMLAB ENTERPRISE ULTIMATE v10 sunucusu ${PORT} portunda çalışıyor.`);
});
