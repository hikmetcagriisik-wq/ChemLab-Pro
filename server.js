'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const envFile = path.join(__dirname, '.env');

if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (m && !m[1].startsWith('#') && process.env[m[1]] === undefined) {
      process.env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
    }
  }
}

const PORT = Number(process.env.PORT || 8787);
const HOST = process.env.HOST || '0.0.0.0';
const ACCESS_TOKEN = String(process.env.CHEMLAB_ACCESS_TOKEN || '').trim();
const INDEX = path.join(__dirname, 'index.html');
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX = Number(process.env.RATE_MAX || 40);
const rateBuckets = new Map();
const CORS_ORIGINS = (process.env.CORS_ORIGINS || '*')
  .split(',')
  .map(x => x.trim())
  .filter(Boolean);

function envValue(name, fallback = '') {
  return String(process.env[name] ?? fallback).trim();
}

function cleanApiKey(value) {
  return String(value || '').trim().replace(/^Bearer\s+/i, '').trim();
}

function send(res, status, body, type = 'application/json; charset=utf-8', origin = '*') {
  res.writeHead(status, {
    'Content-Type': type,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Access-Control-Allow-Origin': origin,
    'Vary': 'Origin'
  });

  res.end(typeof body === 'string' ? body : JSON.stringify(body));
}

function allowedOrigin(req) {
  const origin = req.headers.origin || '';
  if (CORS_ORIGINS.includes('*')) return '*';
  return CORS_ORIGINS.includes(origin) ? origin : null;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', chunk => {
      data += chunk;
      if (Buffer.byteLength(data) > 1500000) {
        reject(new Error('İstek boyutu sınırı aşıldı.'));
        req.destroy();
      }
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(data || '{}'));
      } catch {
        reject(new Error('Geçersiz JSON.'));
      }
    });
    req.on('error', reject);
  });
}

function trimText(v, max) {
  return String(v ?? '').slice(0, max);
}

function extractJson(text) {
  const s = String(text || '').trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '');

  try {
    return JSON.parse(s);
  } catch (_) {}

  const start = s.indexOf('{');
  const end = s.lastIndexOf('}');
  if (start >= 0 && end > start) {
    try {
      return JSON.parse(s.slice(start, end + 1));
    } catch (_) {}
  }
  return null;
}

const SYSTEM_PROMPT = `Sen CHEMLAB PRO içinde çalışan kıdemli gıda renklendiricileri Ar-Ge, emülsiyon/dispersiyon teknolojisi, teknik satış ve proses mühendisisin.
Uzmanlık alanların:
1. Doğal gıda boyaları portföyü: anthocyanin (Siyah Havuç), betalain (Kırmızı Pancar), curcumin (Zerdeçal), paprika, safflower (Aspir), phycocyanin (Spirulina), betaCarotene, chlorophyll (Klorofil/Cu-Klorofilin), caramel (E150d), lutein, annatto (Biksin/Norbiksin).
2. Su bazlı renklendiricilerin (Antosiyanin, Betalain, Spirulina, Safflower, Karamel) emülgatörler yardımıyla W/O (Su-içinde-Yağ) ters emülsiyon veya Basketmill (ıslak boncuklu öğütme) / Yüksek Basınçlı Homojenizatör kullanılarak yağda çözünür / yağ bazlı ürünlere (çikolata, kokolin, dolgu, yağlı sos, margarin) dönüştürülmesi.
3. Yardımcı ajan optimizasyonu: PGPR (E476), Lesitin (E322), Mono- ve Digliseritler (E471), Polysorbate 60 (E435), Polysorbate 80 (E433), Tocobiol / Karışık Tokoferoller (E306), Biberiye Ekstraktı (E392), Askorbil Palmitat (E304), Gam Arabik, OSA Modifiye Nişasta, Maltodekstrin, Gliserin, Propilen Glikol (MPG), MCT yağı ve pH tamponları (Sitrik asit/Sitrat, KOH, NaOH).

Kurallar:
- Yalnızca şu portföy anahtarlarını kullan: anthocyanin, betalain, curcumin, paprika, safflower, phycocyanin, betaCarotene, chlorophyll, caramel, lutein, annatto.
- Su bazlı pigment yağ bazlı sistemde istendiğinde reddetme; W/O emülsiyon (PGPR + Lesitin/Mono-digliserit + MCT/Ayçiçek yağı + su fazı) veya Basketmill mikronize dispersiyon reçetesi ve kritik proses adımlarını (soğutma ceketi sıcaklığı, rotor uç hızı, damlacık boyutu < 1-2 µm) tasarla.
- Bilinmeyen mevzuat limiti veya tedarikçi spesifikasyonu uydurma; pilot test ve TDS/COA doğrulaması gerektiğini belirt.
- Yalnızca geçerli JSON üret. Şema:
{
 "answer":"Detaylı Türkçe teknik değerlendirme, reçete gerekçesi ve proses özeti",
 "fullDocument":"Kopyalanıp üretime/müşteriye verilebilecek düzenli tam metin reçete ve proses raporu",
 "autoApply":{
   "matrix":"clear_bev|cloudy_bev|dairy|candy|sauce|bakery|powder|fat_based",
   "targetColor":"Turuncu|Kırmızı|Sarı|Yeşil|Mavi|Mor|Pembe|Bordo / Vişne|Kahverengi / Karamel",
   "ph":3.5,
   "temperatureC":45,
   "batchKg":100,
   "mode":"liquid|powder_sd|oil_emulsion|water_in_oil",
   "equipment":"homogenizer|basketmill|high_shear|pasteurizer|spray_dryer",
   "emulsifier":"pgpr_lecithin|pgpr_only|polysorbate_80|polysorbate_60|mono_diglyceride|gum_arabic_osa|lecithin_only|none",
   "antioxidant":"tocobiol|rosemary_tocopherol|ascorbyl_palmitate|ascorbic|sorbate_benzoate|none",
   "carrier":"mct_oil|sunflower_oil|md_ga|osa_starch|glycerin_syrup|pectin_gum|auto",
   "goal":"best_fit|clean_label|stability|cost"
 },
 "alternatives":[
  {
   "title":"kısa alternatif adı",
   "colorants":[
    {"key":"portföy anahtarı","ratioPct":80,"role":"ana renk"}
   ],
   "matrix":"clear_bev|cloudy_bev|dairy|candy|sauce|bakery|powder|fat_based",
   "targetColor":"Turuncu",
   "ph":3.5,
   "temperatureC":45,
   "mode":"liquid|powder_sd|oil_emulsion|water_in_oil",
   "equipment":"homogenizer|basketmill|high_shear|pasteurizer|spray_dryer",
   "emulsifier":"pgpr_lecithin|pgpr_only|polysorbate_80|polysorbate_60|mono_diglyceride|gum_arabic_osa|lecithin_only|none",
   "antioxidant":"tocobiol|rosemary_tocopherol|ascorbyl_palmitate|ascorbic|sorbate_benzoate|none",
   "goal":"best_fit|clean_label|stability|cost",
   "dosePct":null,
   "reasoning":"teknik gerekçe",
   "risks":["risk"],
   "processSteps":["adım"],
   "tests":["pilot test"],
   "confidence":"Düşük|Orta|Yüksek"
  }
 ]
}
En fazla 3 alternatif üret. Oranlar toplamı 100 olsun. JSON dışı metin yazma.`;

async function callOpenAICompatible({
  url,
  key,
  model,
  question,
  context,
  localAnalysis,
  system,
  provider
}) {
  const cleanKey = cleanApiKey(key);
  if (!cleanKey) throw new Error(`${provider}: API anahtarı boş.`);

  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${cleanKey}`
  };

  if (provider === 'OpenRouter') {
    headers['HTTP-Referer'] = 'https://chemlab-pro-zhxr.onrender.com';
    headers['X-OpenRouter-Title'] = 'CHEMLAB PRO';
  }

  const upstream = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model,
      temperature: 0.2,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: SYSTEM_PROMPT + '\n\nEk talimat: ' + system
        },
        {
          role: 'user',
          content: `Kullanıcı sorusu/talebi:\n${question}\n\nAktif ekran verileri:\n${context}\n\nYerel teknik analiz:\n${localAnalysis}\n\nYalnızca tanımlı JSON şemasına göre cevapla.`
        }
      ]
    })
  });

  const raw = await upstream.text();
  if (!upstream.ok) {
    throw new Error(`${provider} HTTP ${upstream.status}: ${raw.slice(0, 500)}`);
  }

  const data = JSON.parse(raw);
  const content = data?.choices?.[0]?.message?.content;
  if (!content) throw new Error(`${provider}: yanıt metni yok.`);

  return { content, model, provider };
}

async function callGemini({
  key,
  model,
  question,
  context,
  localAnalysis,
  system
}) {
  const cleanKey = cleanApiKey(key);
  if (!cleanKey) throw new Error('Gemini API anahtarı boş.');

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(cleanKey)}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{
          text: SYSTEM_PROMPT + '\n\nEk talimat: ' + system
        }]
      },
      contents: [{
        role: 'user',
        parts: [{
          text: `Kullanıcı sorusu/talebi:\n${question}\n\nAktif ekran verileri:\n${context}\n\nYerel teknik analiz:\n${localAnalysis}\n\nYalnızca JSON üret.`
        }]
      }],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: 'application/json'
      }
    })
  });

  const raw = await response.text();
  if (!response.ok) {
    throw new Error(`Gemini HTTP ${response.status}: ${raw.slice(0, 500)}`);
  }

  const data = JSON.parse(raw);
  const content = data?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('');
  if (!content) throw new Error('Gemini: yanıt metni yok.');

  return { content, model, provider: 'Gemini' };
}

async function askProviders(payload) {
  const failures = [];

  const geminiKey = cleanApiKey(process.env.GEMINI_API_KEY);
  if (geminiKey) {
    try {
      return await callGemini({
        key: geminiKey,
        model: envValue('GEMINI_MODEL', 'gemini-2.5-flash'),
        ...payload
      });
    } catch (e) {
      failures.push(e.message);
    }
  }

  const groqKey = cleanApiKey(process.env.GROQ_API_KEY);
  if (groqKey) {
    try {
      return await callOpenAICompatible({
        url: envValue('GROQ_API_URL', 'https://api.groq.com/openai/v1/chat/completions'),
        key: groqKey,
        model: envValue('GROQ_MODEL', 'openai/gpt-oss-120b'),
        ...payload,
        provider: 'Groq'
      });
    } catch (e) {
      failures.push(e.message);
    }
  }

  const openRouterKey = cleanApiKey(process.env.OPENROUTER_API_KEY);
  if (openRouterKey) {
    try {
      return await callOpenAICompatible({
        url: 'https://openrouter.ai/api/v1/chat/completions',
        key: openRouterKey,
        model: envValue('OPENROUTER_MODEL', 'openrouter/free'),
        ...payload,
        provider: 'OpenRouter'
      });
    } catch (e) {
      failures.push(e.message);
    }
  }

  const legacyKey = cleanApiKey(process.env.AI_API_KEY);
  if (legacyKey && envValue('AI_MODEL')) {
    try {
      return await callOpenAICompatible({
        url: envValue('AI_API_URL', 'https://api.openai.com/v1/chat/completions'),
        key: legacyKey,
        model: envValue('AI_MODEL'),
        ...payload,
        provider: 'Legacy API'
      });
    } catch (e) {
      failures.push(e.message);
    }
  }

  throw new Error(
    failures.length ? failures.join(' | ') : 'Hiçbir AI sağlayıcısı yapılandırılmamış.'
  );
}

const server = http.createServer(async (req, res) => {
  const origin = allowedOrigin(req);

  if (req.method === 'OPTIONS') {
    if (origin === null) {
      return send(res, 403, { error: 'CORS izni yok.' }, undefined, 'null');
    }
    res.writeHead(204, {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type,X-CHEMLAB-Token',
      'Access-Control-Max-Age': '86400',
      Vary: 'Origin'
    });
    return res.end();
  }

  if (origin === null) {
    return send(res, 403, { error: 'CORS izni yok.' }, undefined, 'null');
  }

  const url = new URL(req.url, 'http://localhost');

  if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/index.html')) {
    try {
      return send(res, 200, fs.readFileSync(INDEX, 'utf8'), 'text/html; charset=utf-8', origin);
    } catch {
      return send(res, 500, { error: 'index.html okunamadı.' }, undefined, origin);
    }
  }

  if (req.method === 'GET' && url.pathname === '/health') {
    return send(res, 200, {
      ok: true,
      aiConfigured: Boolean(
        cleanApiKey(process.env.GROQ_API_KEY) ||
        cleanApiKey(process.env.GEMINI_API_KEY) ||
        cleanApiKey(process.env.OPENROUTER_API_KEY) ||
        (cleanApiKey(process.env.AI_API_KEY) && envValue('AI_MODEL'))
      ),
      providers: {
        gemini: Boolean(cleanApiKey(process.env.GEMINI_API_KEY)),
        groq: Boolean(cleanApiKey(process.env.GROQ_API_KEY)),
        openrouter: Boolean(cleanApiKey(process.env.OPENROUTER_API_KEY)),
        legacy: Boolean(cleanApiKey(process.env.AI_API_KEY) && envValue('AI_MODEL'))
      }
    }, undefined, origin);
  }

  if (req.method === 'POST' && url.pathname === '/api/ai') {
    if (ACCESS_TOKEN) {
      const supplied = String(req.headers['x-chemlab-token'] || '');
      if (supplied.length !== ACCESS_TOKEN.length || supplied !== ACCESS_TOKEN) {
        return send(res, 401, { error: 'Yetkisiz erişim. Erişim anahtarını kontrol edin.' }, undefined, origin);
      }
    }

    const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown').split(',')[0].trim();
    const now = Date.now();
    let bucket = rateBuckets.get(ip);
    if (!bucket || now - bucket.start > RATE_WINDOW_MS) {
      bucket = { start: now, count: 0 };
    }
    bucket.count++;
    rateBuckets.set(ip, bucket);

    if (bucket.count > RATE_MAX) {
      return send(res, 429, { error: 'İstek sınırına ulaşıldı. Daha sonra tekrar deneyin.' }, undefined, origin);
    }

    try {
      const input = await readBody(req);
      const question = trimText(input.question, 14000).trim();
      if (!question) {
        return send(res, 400, { error: 'Soru boş olamaz.' }, undefined, origin);
      }

      const payload = {
        question,
        context: trimText(JSON.stringify(input.context || {}), 20000),
        localAnalysis: trimText(input.localAnalysis, 14000),
        system: trimText(input.system || 'Türkçe, teknik ve uygulanabilir reçete/proses önerisi ver.', 6000)
      };

      const result = await askProviders(payload);
      const parsed = extractJson(result.content);

      if (!parsed || typeof parsed !== 'object') {
        return send(res, 200, {
          answer: result.content,
          fullDocument: result.content,
          autoApply: null,
          alternatives: [],
          provider: result.provider,
          model: result.model,
          structured: false
        }, undefined, origin);
      }

      return send(res, 200, {
        answer: trimText(parsed.answer || result.content, 16000),
        fullDocument: trimText(parsed.fullDocument || parsed.answer || result.content, 18000),
        autoApply: parsed.autoApply || null,
        alternatives: Array.isArray(parsed.alternatives) ? parsed.alternatives.slice(0, 3) : [],
        provider: result.provider,
        model: result.model,
        structured: true
      }, undefined, origin);

    } catch (err) {
      console.error('AI request failed:', err.message);
      return send(res, 502, {
        error: 'AI sağlayıcıları yanıt veremedi.',
        detail: trimText(err.message, 1400)
      }, undefined, origin);
    }
  }

  return send(res, 404, { error: 'Bulunamadı.' });
});

server.listen(PORT, HOST, () => {
  console.log(`CHEMLAB PRO v9 AI sunucusu ${HOST}:${PORT} üzerinde çalışıyor.`);
});
