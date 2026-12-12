const base = String(process.env.CHEMLAB_BASE_URL || '').replace(/\/+$/, '');
const expectedCommit = process.env.GITHUB_SHA;
if (!base || !expectedCommit) throw new Error('CHEMLAB_BASE_URL and GITHUB_SHA are required.');

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

async function request(path, options = {}) {
  const response = await fetch(base + path, {
    ...options,
    signal: AbortSignal.timeout(90000),
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) }
  });
  const body = await response.text();
  let data;
  try {
    data = JSON.parse(body);
  } catch {
    throw new Error(path + ' returned non-JSON HTTP ' + response.status + ': ' + body.slice(0, 180));
  }
  return { response, data };
}

let health = null;
for (let attempt = 1; attempt <= 18; attempt++) {
  try {
    const result = await request('/api/health');
    if (result.response.ok && result.data.ok && result.data.gitCommit === expectedCommit) {
      health = result.data;
      break;
    }
    console.log('Waiting for Render commit ' + expectedCommit + '; currently serving ' + String(result.data?.gitCommit || 'unknown'));
  } catch (error) {
    console.log('Live health attempt ' + attempt + ': ' + error.message);
  }
  await sleep(10000);
}
if (!health) throw new Error('Render did not serve the exact GitHub commit ' + expectedCommit + ' within 180 seconds.');

const providers = ['groq', 'gemini', 'openrouter'].filter(name => health.providers?.[name]);
if (!providers.length) throw new Error('No supported AI provider key is configured on the live service.');
console.log('Live health OK. Configured providers: ' + providers.join(', '));

const failures = [];
async function aiCall(strategy, question, mode = 'general', context = {}) {
  try {
    const { response, data } = await request('/api/ai', {
      method: 'POST',
      body: JSON.stringify({ question, mode, strategy, context })
    });
    if (!response.ok || data.ok !== true || typeof data.answer !== 'string' || !data.answer.trim()) {
      throw new Error('HTTP ' + response.status + ': ' + String(data.error || 'empty answer').slice(0, 260));
    }
    if (!Array.isArray(data.activeProviders) || !data.activeProviders.includes(strategy)) {
      throw new Error('response did not confirm the requested active provider');
    }
    console.log(strategy + ' live completion OK.');
    return data;
  } catch (error) {
    failures.push(strategy + ': ' + error.message);
    console.error(strategy + ' live completion FAILED: ' + error.message);
    return null;
  }
}

function recipeCheck(data, family, batchKg) {
  const recipe = data?.productRecipe || {};
  const ingredients = Array.isArray(recipe.ingredients) ? recipe.ingredients : [];
  const total = Number(recipe.validation?.totalPercent);
  const rowsValid = ingredients.length > 0 && ingredients.every(row =>
    String(row?.name || '').trim() &&
    row?.percent !== null && row?.percent !== undefined &&
    Number.isFinite(Number(row.percent)) &&
    Number(row.percent) >= 0 && Number(row.percent) <= 100
  );
  const valid = recipe.productFamily === family &&
    recipe.validation?.status === 'balanced_draft' &&
    Number.isFinite(total) && Math.abs(total - 100) <= 0.2 &&
    Number(recipe.batchKg) === batchKg && rowsValid;
  return {
    valid,
    summary: {
      family: recipe.productFamily || null,
      batchKg: recipe.batchKg ?? null,
      formulaStatus: recipe.formulaStatus || null,
      validation: recipe.validation || null,
      ingredientCount: ingredients.length,
      ingredients
    }
  };
}

const providerResults = {};
for (const provider of providers) {
  providerResults[provider] = await aiCall(
    provider,
    'Türkçe tek cümleyle gıda Ar-Ge desteği verdiğini doğrula. Sadece kısa yanıt ver.'
  );
}

if (!providerResults.groq) {
  failures.push('Groq is unavailable; cannot verify the structured seasoning recipe.');
}
if (!providerResults.gemini) {
  failures.push('Gemini is unavailable; cannot verify the structured sauce recipe.');
}

const context = { sales: {}, rnd: {}, design: {}, sharedProject: {} };
const seasoning = providerResults.groq ? await aiCall(
  'groq',
  'Satış AI: 500 kg sarımsaklı kekik toz çeşnisi için nihai gıda ürünü reçetesi oluştur. Ürün ailesi seasoning olmalı. Bütün bileşenleri kütlece yüzdeyle listele ve toplamı tam %100 hesapla. Batch 500 kg. Proses, kalite, alerjen ve mevzuat doğrulama notlarını ekle; doğrulanmamış raf ömrü veya katkı limitini uydurma.',
  'sales',
  context
) : null;

if (seasoning) {
  const check = recipeCheck(seasoning, 'seasoning', 500);
  if (!check.valid) failures.push('Seasoning recipe validation failed: ' + JSON.stringify(check.summary).slice(0, 1800));
  else console.log('Live seasoning recipe OK: 100% mass balance, 500 kg scaling.');
}

let sauceProvider = providerResults.gemini ? 'gemini' : null;
if (!sauceProvider && providerResults.groq) {
  await sleep(65000);
  sauceProvider = 'groq';
}
const sauce = sauceProvider ? await aiCall(
  sauceProvider,
  'Satış AI: 250 kg acı-tatlı domates sosu için nihai gıda ürünü reçetesi oluştur. Ürün ailesi sauce olmalı. Bütün bileşenleri kütlece yüzdeyle listele ve toplamı tam %100 hesapla. Batch 250 kg. Proses, kalite, alerjen ve mevzuat doğrulama notlarını ekle; hedef pH, proses sıcaklığı, raf ömrü veya yasal limit uydurma.',
  'sales',
  context
) : null;

if (sauce) {
  const check = recipeCheck(sauce, 'sauce', 250);
  if (!check.valid) failures.push('Sauce recipe validation failed: ' + JSON.stringify(check.summary).slice(0, 1800));
  else console.log('Live sauce recipe OK: 100% mass balance, 250 kg scaling.');
}

if (failures.length) throw new Error('LIVE AI SMOKE TEST FAILURES: ' + failures.join(' | '));
console.log('ALL LIVE AI SMOKE TESTS PASSED.');
