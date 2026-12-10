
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
const RATE_MAX = Number(process.env.RATE_MAX || 20);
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

      if (Buffer.byteLength(data) > 1000000) {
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

const SYSTEM_PROMPT = `Sen CHEMLAB PRO içinde çalışan kıdemli gıda renklendiricileri Ar-Ge, teknik satış ve proses uzmanısın.
Hedef renk, alt ton, gıda matriksi, pH, ısıl yük, ışık, oksijen, çözünürlük, yağ/su fazı, ambalaj, proses sırası ve portföy uyumunu birlikte değerlendir.
Yalnızca şu portföy anahtarlarını kullan: anthocyanin, betalain, curcumin, paprika, safflower, phycocyanin, betaCarotene, chlorophyll, caramel, lutein, annatto.
Bilinmeyen ticari form, standardizasyon, E1% gücü, HLB, mevzuat izni, maksimum kullanım seviyesi veya raf ömrü uydurma.
Ürün kategorisine göre mevzuat ve tedarikçi TDS/COA doğrulaması gerektiğini belirt.
Kritik uyumsuzlukta reçete önermek yerine uyar ve eksik veriyi sor.
Kesin üretim onayı verme.
Dozaj için yeterli ticari ürün gücü yoksa dosePct=null bırak.
Pigment oranları yalnızca karışım içindeki oranlardır; toplamları 100 olmalıdır ve toplam ürün dozajı değildir.
Yalnızca geçerli JSON üret. Şema:
{
 "answer":"Türkçe teknik değerlendirme",
 "alternatives":[
  {
   "title":"kısa ad",
   "colorants":[
    {"key":"portföy anahtarı","ratioPct":70,"role":"ana renk"}
   ],
   "matrix":"clear_bev|cloudy_bev|dairy|candy|sauce|bakery|powder",
   "targetColor":"Turuncu",
   "ph":3.5,
   "temperatureC":25,
   "mode":"liquid|powder_sd|oil_emulsion",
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
En fazla 3 alternatif üret. Her alternatifte en fazla 2 pigment olsun. Oranlar 0-100 arasında ve toplamı 100 olsun. Veri yetersizse alternatives boş olabilir. JSON dışı metin yazma.`;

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

  if (!cleanKey) {
    throw new Error(`${provider}: API anahtarı boş.`);
  }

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
      temperature: 0.15,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: SYSTEM_PROMPT + '\n\nEk talimat: ' + system
        },
        {
          role: 'user',
          content: `Kullanıcı sorusu:\n${question}\n\nAktif ekran:\n${context}\n\nYerel teknik analiz:\n${localAnalysis}\n\nYalnızca tanımlı JSON şemasına göre cevapla.`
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

  if (!content) {
    throw new Error(`${provider}: yanıt metni yok.`);
  }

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

  if (!cleanKey) {
    throw new Error('Gemini API anahtarı boş.');
  }

  const url =
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(cleanKey)}`;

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
          text: `Kullanıcı sorusu:\n${question}\n\nAktif ekran:\n${context}\n\nYerel teknik analiz:\n${localAnalysis}\n\nYalnızca JSON üret.`
        }]
      }],
      generationConfig: {
        temperature: 0.15,
        responseMimeType: 'application/json'
      }
    })
  });

  const raw = await response.text();

  if (!response.ok) {
    throw new Error(`Gemini HTTP ${response.status}: ${raw.slice(0, 500)}`);
  }

  const data = JSON.parse(raw);
  const content = data?.candidates?.[0]?.content?.parts
    ?.map(p => p.text || '')
    .join('');

  if (!content) {
    throw new Error('Gemini: yanıt metni yok.');
  }

  return { content, model, provider: 'Gemini' };
}

async function askProviders(payload) {
  const failures = [];

  const groqKey = cleanApiKey(process.env.GROQ_API_KEY);

  if (groqKey) {
    try {
      return await callOpenAICompatible({
        url: envValue(
          'GROQ_API_URL',
          'https://api.groq.com/openai/v1/chat/completions'
        ),
        key: groqKey,
        model: envValue('GROQ_MODEL', 'openai/gpt-oss-120b'),
        ...payload,
        provider: 'Groq'
      });
    } catch (e) {
      failures.push(e.message);
    }
  }

  const geminiKey = cleanApiKey(process.env.GEMINI_API_KEY);

  if (geminiKey) {
    try {
      return await callGemini({
        key: geminiKey,
        model: envValue('GEMINI_MODEL', 'gemini-3.5-flash-lite'),
        ...payload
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
        url: envValue(
          'AI_API_URL',
          'https://api.openai.com/v1/chat/completions'
        ),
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
    failures.length
      ? failures.join(' | ')
      : 'Hiçbir AI sağlayıcısı yapılandırılmamış.'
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

  if (
    req.method === 'GET' &&
    (url.pathname === '/' || url.pathname === '/index.html')
  ) {
    try {
      return send(
        res,
        200,
        fs.readFileSync(INDEX, 'utf8'),
        'text/html; charset=utf-8',
        origin
      );
    } catch {
      return send(
        res,
        500,
        { error: 'index.html okunamadı.' },
        undefined,
        origin
      );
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
        groq: Boolean(cleanApiKey(process.env.GROQ_API_KEY)),
        gemini: Boolean(cleanApiKey(process.env.GEMINI_API_KEY)),
        openrouter: Boolean(cleanApiKey(process.env.OPENROUTER_API_KEY)),
        legacy: Boolean(
          cleanApiKey(process.env.AI_API_KEY) && envValue('AI_MODEL')
        )
      },
      defaults: {
        groqModel: envValue('GROQ_MODEL', 'openai/gpt-oss-120b'),
        geminiModel: envValue('GEMINI_MODEL', 'gemini-3.5-flash-lite'),
        openrouterModel: envValue('OPENROUTER_MODEL', 'openrouter/free')
      }
    }, undefined, origin);
  }

  if (req.method === 'POST' && url.pathname === '/api/ai') {
    if (!ACCESS_TOKEN) {
      return send(
        res,
        503,
        { error: 'Sunucu erişim anahtarı yapılandırılmamış.' },
        undefined,
        origin
      );
    }

    const supplied = String(req.headers['x-chemlab-token'] || '');

    if (
      supplied.length !== ACCESS_TOKEN.length ||
      supplied !== ACCESS_TOKEN
    ) {
      return send(
        res,
        401,
        { error: 'Yetkisiz erişim. Erişim anahtarını kontrol edin.' },
        undefined,
        origin
      );
    }

    const ip = String(
      req.headers['x-forwarded-for'] ||
      req.socket.remoteAddress ||
      'unknown'
    ).split(',')[0].trim();

    const now = Date.now();
    let bucket = rateBuckets.get(ip);

    if (!bucket || now - bucket.start > RATE_WINDOW_MS) {
      bucket = { start: now, count: 0 };
    }

    bucket.count++;
    rateBuckets.set(ip, bucket);

    if (bucket.count > RATE_MAX) {
      return send(
        res,
        429,
        { error: 'İstek sınırına ulaşıldı. Daha sonra tekrar deneyin.' },
        undefined,
        origin
      );
    }

    if (rateBuckets.size > 5000) {
      for (const [k, v] of rateBuckets) {
        if (now - v.start > RATE_WINDOW_MS) {
          rateBuckets.delete(k);
        }
      }
    }

    try {
      const input = await readBody(req);
      const question = trimText(input.question, 12000).trim();

      if (!question) {
        return send(
          res,
          400,
          { error: 'Soru boş olamaz.' },
          undefined,
          origin
        );
      }

      const payload = {
        question,
        context: trimText(JSON.stringify(input.context || {}), 18000),
        localAnalysis: trimText(input.localAnalysis, 12000),
        system: trimText(
          input.system || 'Türkçe, teknik ve temkinli yanıt ver.',
          5000
        )
      };

      const result = await askProviders(payload);
      const parsed = extractJson(result.content);

      if (!parsed || typeof parsed !== 'object') {
        return send(res, 200, {
          answer: result.content,
          alternatives: [],
          provider: result.provider,
          model: result.model,
          structured: false
        }, undefined, origin);
      }

      return send(res, 200, {
        answer: trimText(parsed.answer || result.content, 16000),
        alternatives: Array.isArray(parsed.alternatives)
          ? parsed.alternatives.slice(0, 3)
          : [],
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
  console.log(
    `CHEMLAB PRO AI sunucusu ${HOST}:${PORT} üzerinde çalışıyor.`
  );
});
