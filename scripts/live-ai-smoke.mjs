const base = (process.env.CHEMLAB_BASE_URL || 'https://chemlab-pro-zhxr.onrender.com').replace(/\/+$/, '');
const expectedCommit = process.env.GITHUB_SHA;
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

async function request(path, options = {}) {
  const response = await fetch(base + path, {
    ...options,
    signal: AbortSignal.timeout(90000),
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) }
  });
  const text = await response.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(path + ' returned non-JSON HTTP ' + response.status + ': ' + text.slice(0, 180));
  }
  return { response, data };
}

async function main() {
  let health;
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

  const configuredProviders = Object.entries(health.providers || {})
    .filter(([, configured]) => configured)
    .map(([name]) => name);
  console.log('Configured AI providers: ' + (configuredProviders.join(', ') || 'none'));
  if (health.providerDiagnostics?.openrouter === 'key_format_unrecognized') {
    console.warn('OpenRouter skipped: replace OPENROUTER_API_KEY in Render with a valid sk-or-v1 key.');
  }

  // When the Actions secret is absent, verify the production access-token gate
  // without attempting any paid/provider calls. The secret is optional for CI.
  if (!process.env.CHEMLAB_ACCESS_TOKEN) {
    const authProbe = await request('/api/ai', {
      method: 'POST',
      body: JSON.stringify({ question: 'auth probe', mode: 'general', strategy: 'groq', context: {} })
    });
    if (authProbe.response.status !== 401) {
      throw new Error('Expected unauthenticated AI request to return HTTP 401; received HTTP ' + authProbe.response.status + '. Configure CHEMLAB_ACCESS_TOKEN on Render before enabling live provider calls.');
    }
    console.log('AI access-token gate OK (HTTP 401). Live provider calls skipped because the optional GitHub Actions secret is not configured.');
    return;
  }

  const providers = ['groq', 'gemini', 'openrouter'].filter(name =>
    health.providers?.[name] &&
    !(name === 'openrouter' && health.providerDiagnostics?.openrouter === 'key_format_unrecognized')
  );
  if (!providers.length) throw new Error('No supported AI provider key is configured on the live service.');
  console.log('Live health OK. Configured providers: ' + providers.join(', '));

  const failures = [];
  async function aiCall(strategy, question, mode = 'general', context = {}, recordFailure = true) {
  let lastError = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const { response, data } = await request('/api/ai', {
        method: 'POST',
        body: JSON.stringify({ question, mode, strategy, context }),
        headers: process.env.CHEMLAB_ACCESS_TOKEN ? { Authorization: 'Bearer ' + process.env.CHEMLAB_ACCESS_TOKEN } : {}
      });
      if (!response.ok || data.ok !== true || typeof data.answer !== 'string' || !data.answer.trim()) {
        throw new Error('HTTP ' + response.status + ': ' + String(data.error || 'empty answer').slice(0, 260));
      }
      const active = Array.isArray(data.activeProviders) ? data.activeProviders : [];
      if (strategy === 'ensemble' ? active.length === 0 : !active.includes(strategy)) {
        throw new Error('response did not confirm the requested active provider');
      }
      console.log(strategy + ' live completion OK.');
      return data;
    } catch (error) {
      lastError = error;
      const retryable = /HTTP (?:429|500|502|503|504)/.test(String(error.message || ''));
      if (!retryable || attempt === 3) break;
      const delayMs = attempt * 6000;
      console.warn(strategy + ' transient provider error; retry ' + (attempt + 1) + '/3 after ' + delayMs + ' ms: ' + error.message);
      await sleep(delayMs);
    }
  }
  if (recordFailure) failures.push(strategy + ': ' + String(lastError?.message || 'unknown error'));
  console.error(strategy + ' live completion FAILED: ' + String(lastError?.message || 'unknown error'));
  return null;
}

const providerResults = {};
  for (const provider of providers) {
    providerResults[provider] = await aiCall(
      provider,
      'Türkçe tek cümleyle gıda Ar-Ge desteği verdiğini doğrula. Sadece kısa yanıt ver.'
    );
  }

  if (!providers.includes('groq')) {
    failures.push('Groq is not configured; structured food-recipe integration cannot be tested.');
  }

  const moduleSmokeCases = [
    ['design', 'Yeni Ürün Tasarımı: verilen brief için ürün tipini, hedef uygulamayı ve geliştirme aşamasını kısa teknik yanıtla değerlendir.'],
    ['rnd', 'Ar-Ge ve Formülasyon: pH 3,2 berrak içecekte suda çözünür pigment preparatı için faz, çözünürlük ve pilot doğrulama gerekliliklerini açıkla.'],
    ['prod', 'Üretim ve Proses: spray dryer beslemesinde kuru madde, viskozite, taşıyıcı ve renk retansiyonu için proses kontrol planını özetle.'],
    ['qc', 'Kalite Kontrol: 0,1 g numune ve 0,450 absorbans örneği üzerinden spektrofotometre, renk ölçümü ve doğrulama kontrollerini açıkla.'],
    ['catalog', 'Pigment Kataloğu: antosiyanin, betalain ve fikosiyaninin kimyasal form ve pH duyarlılığı farklarını kısaca karşılaştır.'],
    ['report', 'Kurumsal Rapor: doğrulanmamış hedefleri ve eksik verileri açıkça ayıran teknik rapor özeti oluştur.'],
    ['extraction', 'Bitkisel ekstraksiyon hattı: siyah havuç kökü antosiyanin ekstraktı için gıda sınıfı su/etanol sisteminde ünite operasyonları, solvent geri kazanımı, QC ve güvenlik planını oluştur. Verim uydurma.'],
    ['design-ph-scenarios', 'pH senaryoları: 2,5 / 3,5 / 4,5 / 5,5 / 6,5 koşullarında antosiyanin için beklenen riskleri karşılaştır.']
  ];
  for (const [mode, question] of moduleSmokeCases) {
    await aiCall('groq', question, mode);
  }

  const seasoning = providerResults.groq ? await aiCall(
    'groq',
    'Satış AI: 500 kg sarımsaklı kekik toz çeşnisi için nihai gıda ürünü reçetesi oluştur. Ürün ailesi seasoning olmalı. Tüm nihai ürün bileşenlerini kütlece yüzdeyle ver; toplam tam %100 olsun. Batch 500 kg. Üretim adımları, kalite kontrolleri, alerjen ve mevzuat doğrulama notlarını ekle. Eksik teknik hedefleri uydurma.',
    'sales',
    { sales: {}, rnd: {}, design: {}, sharedProject: {} }
  ) : null;

  if (seasoning && (
    seasoning.productRecipe?.productFamily !== 'seasoning' ||
    seasoning.productRecipe?.validation?.status !== 'balanced_draft' ||
    Math.abs(Number(seasoning.productRecipe?.validation?.totalPercent) - 100) > 0.2 ||
    Number(seasoning.productRecipe?.batchKg) !== 500 ||
    !seasoning.productRecipe?.ingredients?.length ||
    !seasoning.productRecipe.ingredients.every(row => row.name && Number.isFinite(Number(row.percent)))
  )) {
    failures.push('Seasoning recipe validation failed: ' + JSON.stringify({
      family: seasoning.productRecipe?.productFamily,
      batchKg: seasoning.productRecipe?.batchKg,
      formulaStatus: seasoning.productRecipe?.formulaStatus,
      validation: seasoning.productRecipe?.validation,
      ingredients: seasoning.productRecipe?.ingredients
    }).slice(0, 1800));
  } else if (seasoning) {
    console.log('Live seasoning recipe OK: 100% mass balance, 500 kg scaling.');
  }

  const foodTabQuestion = 'Gıda Ürünleri sekmesi: 100 kg baharatlı patates çeşnisi için nihai gıda ürünü reçetesi oluştur. Ürün ailesi seasoning olmalı. Tüm bileşenleri nihai ürün kütlesine göre yüzdeyle ver; toplam %100 olsun. Üretim adımları, kalite kontrolleri, alerjen ve mevzuat notları ekle. Eksik hedefleri uydurma.';
  const foodTab = await aiCall(
    'groq',
    foodTabQuestion,
    'food',
    { sales: {}, rnd: {}, design: { family: 'seasoning', batchKg: 100 }, sharedProject: {} }
  );
  if (foodTab && (
    foodTab.productRecipe?.productFamily !== 'seasoning' ||
    foodTab.productRecipe?.validation?.status !== 'balanced_draft' ||
    Math.abs(Number(foodTab.productRecipe?.validation?.totalPercent) - 100) > 0.2 ||
    Number(foodTab.productRecipe?.batchKg) !== 100 ||
    !foodTab.productRecipe?.ingredients?.length
  )) {
    failures.push('Dedicated Food Products tab recipe validation failed: ' + JSON.stringify({
      family: foodTab.productRecipe?.productFamily,
      batchKg: foodTab.productRecipe?.batchKg,
      validation: foodTab.productRecipe?.validation
    }).slice(0, 1200));
  } else if (foodTab) {
    console.log('Dedicated Food Products tab live recipe OK: 100% mass balance, 100 kg scaling.');
  }

  const extraction = await aiCall(
    'groq',
    'Bitkisel ekstraksiyon hattı tasarla: 100 kg kuru siyah havuç kökü, gıda sınıfı etanol-su sistemi, 1:8 kg/kg oran, 2 çevrim. Hedef marker antosiyanin. Ünite operasyonları, solvent geri kazanımı, QC, güvenlik ve eksik verileri belirt. Ekstraksiyon verimi veya marker geri kazanımı uydurma.',
    'extraction',
    { sales: {}, rnd: {}, design: {}, sharedProject: {} }
  );
  if (extraction && (
    !extraction.extractionPlan ||
    !Array.isArray(extraction.extractionPlan.unitOperations) ||
    !extraction.extractionPlan.unitOperations.length ||
    !Array.isArray(extraction.extractionPlan.criticalControls) ||
    !Array.isArray(extraction.extractionPlan.qualityTests)
  )) {
    failures.push('Extraction line structured plan validation failed: ' + JSON.stringify(extraction.extractionPlan || {}).slice(0, 1200));
  } else if (extraction) {
    console.log('Botanical extraction structured plan OK.');
  }

  const sauceQuestion = 'Satış AI: 250 kg acı-tatlı domates sosu için nihai gıda ürünü reçetesi oluştur. Ürün ailesi sauce olmalı. Tüm nihai ürün bileşenlerini kütlece yüzdeyle ver; toplam tam %100 olsun. Batch 250 kg. Üretim adımları, kalite kontrolleri, alerjen ve mevzuat doğrulama notlarını ekle. Hedef pH, proses sıcaklığı, raf ömrü veya yasal limit uydurma.';
const sauceContext = { sales: {}, rnd: {}, design: {}, sharedProject: {} };
let sauce = providerResults.gemini
  ? await aiCall('gemini', sauceQuestion, 'sales', sauceContext, false)
  : null;
if (!sauce && providerResults.groq) {
  console.warn('Gemini sauce generation unavailable; waiting for Groq rate window before fallback.');
  await sleep(65000);
  sauce = await aiCall('groq', sauceQuestion, 'sales', sauceContext);
}

if (sauce && (
    sauce.productRecipe?.productFamily !== 'sauce' ||
    sauce.productRecipe?.validation?.status !== 'balanced_draft' ||
    Math.abs(Number(sauce.productRecipe?.validation?.totalPercent) - 100) > 0.2 ||
    Number(sauce.productRecipe?.batchKg) !== 250 ||
    !sauce.productRecipe?.ingredients?.length ||
    !sauce.productRecipe.ingredients.every(row => row.name && Number.isFinite(Number(row.percent)))
  )) {
    failures.push('Sauce recipe validation failed: ' + JSON.stringify({
      family: sauce.productRecipe?.productFamily,
      batchKg: sauce.productRecipe?.batchKg,
      formulaStatus: sauce.productRecipe?.formulaStatus,
      validation: sauce.productRecipe?.validation,
      ingredients: sauce.productRecipe?.ingredients
    }).slice(0, 1800));
  } else if (sauce) {
    console.log('Live sauce recipe OK: 100% mass balance, 250 kg scaling.');
  }

  if (failures.length) throw new Error('LIVE AI SMOKE TEST FAILURES: ' + failures.join(' | '));
  console.log('ALL LIVE AI SMOKE TESTS PASSED.');
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
