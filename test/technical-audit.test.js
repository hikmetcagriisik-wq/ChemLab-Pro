const test = require('node:test');
// Provider tests below use stubbed HTTP responses only.
process.env.CHEMLAB_OPENAI_ENABLED='true';
Object.assign(process.env,{CHEMLAB_GEMINI_FREE_MODEL:'gemini-3.8-flash',CHEMLAB_GEMINI_RPM:'50',CHEMLAB_GEMINI_RPD:'100',CHEMLAB_OPENAI_RPM:'50',CHEMLAB_OPENAI_RPD:'100'});
const assert = require('node:assert/strict');
const { reviewAlternative, auditNarrativeAnswer, normalizeAlternative, extractStructuredResponse, createFixedWindowRateLimiter, createFetchWithTimeout, createAiUsageTracker, validateAiRequestBody, validateProductRecipe, validateArchiveRequest } = require('../server');

test('archive endpoint validates queries and caps requested rows', () => {
  assert.deepEqual(validateArchiveRequest({ action: 'status' }), { action: 'status' });
  assert.deepEqual(validateArchiveRequest({ query: '   ' }), { error: 'Arşiv araması için sorgu zorunludur.', status: 400 });
  assert.equal(validateArchiveRequest({ query: 'x'.repeat(501) }).status, 413);
  assert.deepEqual(validateArchiveRequest({ query: 'siyah havuç', limit: 999 }), { action: 'search', query: 'siyah havuç', limit: 10 });
});

test('spray dryer reports carrier ratio only from a valid measured dry-matter composition', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const html = fs.readFileSync(path.join(__dirname, '../public/index.html'), 'utf8');
  const match = html.match(/function evaluateSprayDryerComposition\([\s\S]*?\n  \}/);
  assert.ok(match, 'spray dryer composition function must exist');
  const evaluate = new Function('return (' + match[0] + ');')();
  assert.deepEqual(evaluate(10, 2, 6), { specified: true, extractKg: 2, carrierKg: 6, otherKg: 2 });
  assert.equal(evaluate(10, 2, NaN).error.includes('iki kuru madde'), true);
  assert.equal(evaluate(10, 6, 5).error.includes('toplam besleme kuru maddesini aşamaz'), true);
  assert.deepEqual(evaluate(10, NaN, NaN), { specified: false });
});

test('pH titration converts mass to liquid volume only when measured stock density is provided', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const html = fs.readFileSync(path.join(__dirname, '../public/index.html'), 'utf8');
  const match = html.match(/function calculateAcidBaseDose\([\s\S]*?\n  \}/);
  assert.ok(match, 'pH dose calculation must exist');
  const calculate = new Function('return (' + match[0] + ');')();
  const withDensity = calculate({ deltaPh: 3, titrationFactor: 2, assayPercent: 80, batchVolumeL: 100, densityGPerMl: 0.8 });
  assert.equal(withDensity.productGramsPerLiter, 7.5);
  assert.equal(withDensity.batchMassGrams, 750);
  assert.equal(withDensity.batchVolumeMl, 937.5);
  const withoutDensity = calculate({ deltaPh: 3, titrationFactor: 2, assayPercent: 80, batchVolumeL: 100 });
  assert.equal(withoutDensity.batchVolumeMl, null);
  assert.equal(calculate({ deltaPh: 3, titrationFactor: 2, assayPercent: 80, batchVolumeL: 100, densityGPerMl: 0 }), null);
});

test('spectrophotometer E1% calculation corrects blank, preparation volume, dilution and optical path', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const html = fs.readFileSync(path.join(__dirname, '../public/index.html'), 'utf8');
  const match = html.match(/function calculateSpecificAbsorbance\([\s\S]*?\n  \}/);
  assert.ok(match, 'specific absorbance calculation must exist');
  const calculate = new Function('return (' + match[0] + ');')();
  const result = calculate({ absorbance: 0.8, blank: 0.1, dilution: 5, sampleMassG: 0.5, prepVolumeMl: 100, pathLengthCm: 0.5 });
  assert.equal(result.correctedAbsorbance, 0.7000000000000001);
  assert.equal(result.concentrationGPer100Ml, 0.5);
  assert.ok(Math.abs(result.e1Percent1Cm - 14) < 1e-10);
  assert.equal(calculate({ absorbance: 0.08, blank: 0.1, dilution: 1, sampleMassG: 0.5, prepVolumeMl: 100, pathLengthCm: 1 }), null);
  assert.equal(calculate({ absorbance: 0.8, blank: 0, dilution: 1, sampleMassG: 0.5, prepVolumeMl: 100, pathLengthCm: 0 }), null);
  const astaMatch=html.match(/function calculateAstaEstimate\([\s\S]*?\n  \}/);
  assert.ok(astaMatch,'method-based ASTA estimate must exist');
  const asta=new Function('calculateSpecificAbsorbance','return ('+astaMatch[0]+');')(calculate);
  assert.ok(Math.abs(asta({ absorbance:0.8, blank:0.1, dilution:5, sampleMassG:0.5, prepVolumeMl:100, pathLengthCm:0.5 })-229.6)<1e-10);
  assert.equal(asta({ absorbance:0.08, blank:0.1, dilution:1, sampleMassG:0.5, prepVolumeMl:100, pathLengthCm:1 }),null);
  for (const id of ['qcPrepVolume', 'qcSolvent', 'qcPathLength', 'qcMeasuredNm', 'qcBlank']) assert.match(html, new RegExp(`id="${id}"`));
  assert.match(html, /function validateSpectroReadings\(\{ weight, prepVolume, pathLength, wavelength, solvent, blank, dilution, absorbance/);
  assert.match(html, /ASTA metot-temelli tahmin/);
  assert.match(html,/520 nm referans; yöntemi doğrula/);
});

test('blocks oil-soluble beta-carotene in a clear aqueous beverage', () => {
  const result = reviewAlternative({
    primaryKey: 'betaCarotene', secondaryKey: 'none',
    solubilityForm: 'oil_soluble', phaseSystem: 'oil',
    dosePct: 0.1, formula: [
      { ingredient: 'Beta-karoten preparatı', percent: 10 },
      { ingredient: 'Taşıyıcı yağ', percent: 90 }
    ]
  }, { sales: { app: 'clear_bev', ph: 3.2 } }, 'Berrak limonlu içecek');
  assert.equal(result.status, 'blocked');
});

test('blocks recipes whose formula mass balance is not 100 percent', () => {
  const result = reviewAlternative({
    primaryKey: 'anthocyanin', secondaryKey: 'none',
    solubilityForm: 'water_soluble', phaseSystem: 'aqueous',
    dosePct: 0.1, formula: [
      { ingredient: 'Siyah havuç preparatı', percent: 10 },
      { ingredient: 'Su', percent: 85 }
    ]
  }, {}, 'Sulu renklendirici');
  assert.equal(result.status, 'blocked');
  assert.match(result.blockers.join(' '), /%100/);
});

test('keeps incomplete recipes in review and does not grant auto-apply clearance', () => {
  const result = reviewAlternative({
    primaryKey: 'anthocyanin', secondaryKey: 'none',
    solubilityForm: 'water_soluble', phaseSystem: 'aqueous',
    dosePct: 0.1, formula: [{ ingredient: 'Pigment', percent: 100 }]
  }, { sales: { app: 'clear_bev', ph: 3.2 } }, 'Berrak asidik içecek');
  assert.equal(result.status, 'review');
});

test('detects absolute norbixin solubility claims', () => {
  const result = auditNarrativeAnswer('Norbiksin suda %100 tamamen çözünür.', 'Berrak içecek');
  assert.equal(result.status, 'blocked');
  assert.ok(result.findings.some(x => x.code === 'absolute-solubility-claim'));
});

test('detects blanket approval claims spanning multiple authorities', () => {
  const result = auditNarrativeAnswer('Bu renklendirici TGK, EFSA, JECFA ve FDA tarafından onaylanmıştır.', 'Renklendirici mevzuatı');
  assert.equal(result.status, 'blocked');
  assert.ok(result.findings.some(x => x.code === 'multi-authority-regulatory-claim'));
});


test('blocks formula rows with a missing percentage instead of treating null as zero', () => {
  const result = reviewAlternative({
    primaryKey: 'anthocyanin', secondaryKey: 'none',
    solubilityForm: 'water_soluble', phaseSystem: 'aqueous',
    dosePct: 0.1, formula: [
      { ingredient: 'Siyah havuç preparatı', percent: 100 },
      { ingredient: 'Su', percent: null }
    ]
  }, {}, 'Sulu renklendirici');
  assert.equal(result.status, 'blocked');
});


test('Sales gate requires review outside pigment-specific pH and heat screening windows', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const html = fs.readFileSync(path.join(__dirname, '../public/index.html'), 'utf8');
  const match = html.match(/function auditSalesGate\(sol\) \{[\s\S]*?\n  \}/);
  assert.ok(match, 'Sales technical gate must exist');
  const buildGate = new Function('state', 'dyeData', 'return (' + match[0] + ');');
  const state = { sales: {
    mainColor: 'Kırmızı', ph: 5.2, phKnown: true, temp: 80, tempKnown: true,
    ascorbic: 'no', app: 'cloudy_bev', priority: 'performance'
  }};
  const dyeData = {
    anthocyanin: { key: 'anthocyanin', name: 'Siyah havuç', phMin: 2, phMax: 4.5, heatMax: 95, solubility: 'water' },
    betalain: { key: 'betalain', name: 'Betalain', phMin: 3.5, phMax: 7, heatMax: 75, solubility: 'water' }
  };
  const gate = buildGate(state, dyeData)({ primaryKey: 'anthocyanin', secondaryKey: 'betalain' });
  assert.equal(gate.level, 'KOŞULLU');
  assert.ok(gate.issues.some(issue => issue.includes('Siyah havuç') && issue.includes('pH')));
  assert.ok(gate.issues.some(issue => issue.includes('Betalain') && issue.includes('sıcaklığı')));
});


test('does not present local fallback alternatives as online AI recommendations', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const html = fs.readFileSync(path.join(__dirname, '../public/index.html'), 'utf8');
  assert.match(html, /const hasStructuredAlternatives = Array\.isArray\(result\.alternatives\) && result\.alternatives\.length > 0/);
  assert.match(html, /if \(!hasStructuredAlternatives && responseSource !== 'online'\)/);
  assert.match(html, /\[YAPILANDIRILMIŞ ALTERNATİF YOK\]/);
  assert.match(html, /\$\{alternativesNotice\}/);
  assert.match(html, /responseSource = 'connection-error'/);
  assert.match(html, /Yerel tahmin gösterilmedi/);
  assert.match(html, /Render CHEMLAB_ACCESS_TOKEN/);
});


test('normalizes E120 and enforces supplier-form checks for clear beverages', () => {
  const carmine = normalizeAlternative({
    title: 'Karmin E120 WS',
    primaryKey: 'E120',
    secondaryKey: 'none',
    solubilityForm: 'water_soluble',
    phaseSystem: 'aqueous',
    dosePct: 0.1
  });
  assert.equal(carmine.primaryKey, 'carmine');

  const blocked = reviewAlternative({
    ...carmine,
    solubilityForm: 'oil_soluble'
  }, { sales: { app: 'clear_bev', ph: 3.2 } }, 'Berrak limonlu içecek');
  assert.equal(blocked.status, 'blocked');
  assert.ok(blocked.blockers.some(x => x.includes('Karmin / E120')));

  const wsReview = reviewAlternative(carmine, {
    sales: { app: 'clear_bev', ph: 3.2 }
  }, 'Berrak limonlu içecek');
  assert.equal(wsReview.status, 'review');
  assert.ok(wsReview.warnings.some(x => x.includes('WS beyanı')));
});


test('flags pigment-specific pH screening outside the configured window', () => {
  const result = reviewAlternative({
    primaryKey: 'anthocyanin', secondaryKey: 'none',
    solubilityForm: 'water_soluble', phaseSystem: 'aqueous',
    dosePct: 0.1, formula: [{ ingredient: 'Siyah havuç preparatı', percent: 100 }]
  }, { sales: { app: 'cloudy_bev', ph: 5.2, temp: 25 } }, 'Asidik içecek');
  assert.equal(result.status, 'review');
  assert.ok(result.warnings.some(x => x.includes('Antosiyanin') && x.includes('pH')));
  assert.ok(result.checks.some(x => x.name.includes('pH ön taraması') && x.status === 'review'));
});

test('flags pigment-specific process temperature above screening threshold', () => {
  const result = reviewAlternative({
    primaryKey: 'phycocyanin', secondaryKey: 'none',
    solubilityForm: 'water_soluble', phaseSystem: 'aqueous',
    dosePct: 0.1, formula: [{ ingredient: 'Fikosiyanin preparatı', percent: 100 }]
  }, { rnd: { targetPh: 6.0, processTemp: 75 } }, 'Mavi sıvı renklendirici');
  assert.equal(result.status, 'review');
  assert.ok(result.warnings.some(x => x.includes('Fikosiyanin') && x.includes('68°C')));
  assert.ok(result.checks.some(x => x.name.includes('sıcaklık ön taraması') && x.status === 'review'));
});

test('does not invent pH or temperature warnings when process context is absent', () => {
  const result = reviewAlternative({
    primaryKey: 'anthocyanin', secondaryKey: 'none',
    solubilityForm: 'water_soluble', phaseSystem: 'aqueous',
    dosePct: 0.1, formula: [{ ingredient: 'Siyah havuç preparatı', percent: 100 }]
  }, {}, 'Renklendirici');
  assert.equal(result.status, 'pass');
  assert.equal(result.warnings.some(x => /hedef pH|proses sıcaklığı/.test(x)), false);
});


test('blocks unknown secondary pigment keys instead of silently dropping them', () => {
  const normalized = normalizeAlternative({
    title: 'Siyah havuç + tanımsız pigment',
    primaryKey: 'anthocyanin',
    secondaryKey: 'mystery-blue-extract',
    solubilityForm: 'water_soluble',
    phaseSystem: 'aqueous',
    dosePct: 0.1,
    formula: [{ ingredient: 'Pigment preparatı', percent: 100 }]
  });
  assert.equal(normalized.secondaryKey, 'none');
  assert.deepEqual(normalized.invalidPigmentKeys, ['ikincil: mystery-blue-extract']);
  const result = reviewAlternative(normalized, {}, 'Sulu renklendirici');
  assert.equal(result.status, 'blocked');
  assert.ok(result.blockers.some(x => x.includes('mystery-blue-extract')));
});


test('blocks unknown primary pigment keys instead of silently discarding the alternative', () => {
  const normalized = normalizeAlternative({
    title: 'Bilinmeyen mavi pigment',
    primaryKey: 'mystery-blue-extract',
    secondaryKey: 'none',
    solubilityForm: 'water_soluble',
    phaseSystem: 'aqueous',
    dosePct: 0.1,
    formula: [{ ingredient: 'Pigment preparatı', percent: 100 }]
  });
  assert.equal(normalized.primaryKey, null);
  assert.deepEqual(normalized.invalidPigmentKeys, ['birincil: mystery-blue-extract']);
  const result = reviewAlternative(normalized, {}, 'Sulu renklendirici');
  assert.equal(result.status, 'blocked');
  assert.ok(result.blockers.some(x => x.includes('mystery-blue-extract')));
});


test('rate-limits public AI requests per client and resets after the window', () => {
  let timestamp = 1000;
  const limiter = createFixedWindowRateLimiter({
    windowMs: 60000,
    max: 2,
    now: () => timestamp
  });
  const makeResponse = () => ({
    headers: {},
    statusCode: 200,
    body: null,
    set(name, value) { this.headers[name] = value; return this; },
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; }
  });
  let nextCalls = 0;
  const req = { ip: '198.51.100.10' };

  limiter(req, makeResponse(), () => { nextCalls += 1; });
  limiter(req, makeResponse(), () => { nextCalls += 1; });
  const limited = makeResponse();
  limiter(req, limited, () => { nextCalls += 1; });

  assert.equal(nextCalls, 2);
  assert.equal(limited.statusCode, 429);
  assert.equal(limited.headers['Retry-After'], '60');
  assert.equal(limited.body.retryAfterSeconds, 60);

  timestamp += 60000;
  limiter(req, makeResponse(), () => { nextCalls += 1; });
  assert.equal(nextCalls, 3);
});


test('retries transient provider 503 responses with bounded backoff', async () => {
  let calls = 0;
  const fetchWithRetry = createFetchWithTimeout(async () => {
    calls++;
    if (calls === 1) {
      return {
        status: 503,
        headers: { get: () => null },
        body: { cancel: async () => {} }
      };
    }
    return { status: 200 };
  }, 50, { maxRetries: 1, retryDelayMs: 0 });
  const response = await fetchWithRetry('https://provider.invalid');
  assert.equal(response.status, 200);
  assert.equal(calls, 2);
});

test('does not retry provider quota responses', async () => {
  let calls = 0;
  const fetchWithRetry = createFetchWithTimeout(async () => {
    calls++;
    return { status: 429, headers: { get: () => '1' }, body: { cancel: async () => {} } };
  }, 50, { maxRetries: 2, retryDelayMs: 0 });
  const response = await fetchWithRetry('https://provider.invalid');
  assert.equal(response.status, 429);
  assert.equal(calls, 1);
});

test('AI usage tracker reports provider token usage and flags unreported requests', () => {
  const tracker = createAiUsageTracker();
  tracker.recordRequest('gemini');
  tracker.recordUsage('gemini', { inputTokens:1200, outputTokens:350 });
  tracker.recordRequest('openai');
  tracker.recordRequest('unknown');
  tracker.recordUsage('openai', { inputTokens:NaN, outputTokens:20 });
  const snapshot = tracker.snapshot();
  assert.equal(snapshot.scope, 'process_memory');
  assert.equal(snapshot.providers.gemini.requests, 1);
  assert.equal(snapshot.providers.gemini.responsesWithUsage, 1);
  assert.equal(snapshot.providers.gemini.inputTokens, 1200);
  assert.equal(snapshot.providers.gemini.outputTokens, 350);
  assert.equal(snapshot.providers.gemini.requestsWithoutUsage, 0);
  assert.equal(snapshot.providers.openai.requests, 1);
  assert.equal(snapshot.providers.openai.requestsWithoutUsage, 1);
  assert.equal(snapshot.providers.unknown, undefined);
});

test('keeps provider timeout active while the response body is being read', async () => {
  const fetchStub = async (_url, options) => ({
    text: () => new Promise((_resolve, reject) => {
      options.signal.addEventListener('abort', () => {
        const error = new Error('The operation was aborted');
        error.name = 'AbortError';
        reject(error);
      }, { once: true });
    })
  });
  const fetchWithShortTimeout = createFetchWithTimeout(fetchStub, 5);
  const response = await fetchWithShortTimeout('https://provider.invalid');
  const bodyRejection = assert.rejects(response.text(), { name: 'AbortError' });
  // AbortSignal.timeout uses an unref'd timer; keep the test process alive until it fires.
  await new Promise(resolve => setTimeout(resolve, 20));
  await bodyRejection;
});


test('validates AI request payload types, strategies, and size limits', () => {
  assert.equal(validateAiRequestBody({ question: '   ' }).status, 400);
  assert.equal(validateAiRequestBody({ question: 'Test', strategy: {} }).status, 400);
  assert.equal(validateAiRequestBody({ question: 'Test', strategy: 'not-a-provider' }).status, 400);
  assert.equal(validateAiRequestBody({ question: 'Test', context: [] }).status, 400);
  assert.equal(validateAiRequestBody({ question: 'x'.repeat(12001) }).status, 413);
  assert.equal(validateAiRequestBody({ question: 'Test', context: { data: 'x'.repeat(101 * 1024) } }).status, 413);

  const valid = validateAiRequestBody({
    question: '  Berrak içecek için pigment öner  ',
    context: { sales: { ph: 3.2 } },
    strategy: 'OPENAI'
  });
  assert.equal(valid.question, 'Berrak içecek için pigment öner');
  assert.equal(valid.strategy, 'openai');
  assert.equal(valid.contextJson, '{"sales":{"ph":3.2}}');
});


test('blocks hydrophilic pigment assigned to a pure oil phase', () => {
  const result = reviewAlternative({
    primaryKey: 'anthocyanin', secondaryKey: 'none',
    solubilityForm: 'water_soluble', phaseSystem: 'oil',
    dosePct: 0.1, formula: [{ ingredient: 'Siyah havuç preparatı', percent: 100 }]
  }, {}, 'Yağ bazlı renklendirici');
  assert.equal(result.status, 'blocked');
  assert.ok(result.blockers.some(x => x.includes('saf yağ fazında çözünmez')));
});

test('blocks lipophilic pigment assigned to an aqueous phase without a compatible preparation', () => {
  const result = reviewAlternative({
    primaryKey: 'betaCarotene', secondaryKey: 'none',
    solubilityForm: 'oil_soluble', phaseSystem: 'aqueous',
    dosePct: 0.1, formula: [{ ingredient: 'Beta-karoten', percent: 100 }]
  }, {}, 'Sulu renklendirici');
  assert.equal(result.status, 'blocked');
  assert.ok(result.blockers.some(x => x.includes('sulu fazda çözünür formda belirtilmemiş')));
});

test('allows hydrophilic pigment in the internal water phase of a W/O system with a validation warning', () => {
  const result = reviewAlternative({
    primaryKey: 'anthocyanin', secondaryKey: 'none',
    solubilityForm: 'water_soluble', phaseSystem: 'w_o',
    dosePct: 0.1, formula: [{ ingredient: 'Siyah havuç preparatı', percent: 100 }]
  }, {}, 'W/O renklendirici');
  assert.notEqual(result.status, 'blocked');
  assert.ok(result.warnings.some(x => x.includes('W/O sistemde pigment yağda çözünmez')));
});


test('anthocyanin QC uses separate A420, A580, A700 channels and avoids unverified reference thresholds', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  assert.match(html, /id="qcAbs420"/);
  assert.match(html, /id="qcAbs580"/);
  assert.match(html, /id="qcAbs700"/);
  assert.ok(html.includes('A580/A520 mavi-kahverengi izleme oranı'));
  assert.match(html, /evrensel limit değildir/);
  assert.match(html, /A700, A536 değerinden yüksek/);
});

test('Blue/Brown Index formula is user-defined, editable and parsed without dynamic code execution', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  assert.match(html, /id="qcBbiFormula"/);
  assert.match(html, /Evrensel bir formül varsayılmaz/i);
  assert.match(html, /CIE L\*a\*b\* koordinatlarını/);
  const start = html.indexOf('function evaluateBbiFormula');
  const end = html.indexOf('function calcSpectro', start);
  const evaluate = new Function(html.slice(start, end) + ';return evaluateBbiFormula;')();
  const readings = {A420:0.2,A520:0.4,A580:0.6,A700:0.1};
  assert.ok(Math.abs(evaluate('A580 / A420',readings)-3)<1e-12);
  assert.ok(Math.abs(evaluate('(A580 + A420) / A520',readings)-2)<1e-12);
  assert.ok(Math.abs(evaluate('A580 / A700',readings)-6)<1e-12);
  assert.equal(evaluate('A580 / 0',readings),null);
  assert.equal(evaluate('A580 / A520',{...readings,A520:NaN}),null);
  assert.equal(evaluate('globalThis.process.exit()',readings),null);
});


test('sales customer-note parser validates pH, temperature and ascorbic-acid concentration', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const start = html.indexOf('function parseSalesSmartNote(sourceText)');
  const end = html.indexOf('// ---------- R&D ENGINE', start);
  const parser = html.slice(start, end);
  assert.match(parser, /value >= 2 && value <= 9/);
  assert.match(parser, /value >= 20 && value <= 145/);
  assert.match(parser, /50–100 ppm aralığında/);
  assert.match(parser, />100 ppm varsayılmadı/);
  assert.match(parser, /ascorbicAbsent/);
});


test('Sales local fallback uses active sales alternatives and does not leak stale R&D context', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const start = html.indexOf('function buildLocalExpertResponse');
  const end = html.indexOf('function canonicalSalesFamily', start);
  const fallback = html.slice(start, end);
  assert.match(fallback, /if \(mode === 'sales'\)/);
  assert.match(fallback, /getSalesSolutions\(\)\.forEach/);
  assert.match(fallback, /Aktif Bağlam: \$\{activeContextSummary\}/);
  assert.doesNotMatch(fallback, /Aktif Bağlam: Satış \(\$\{s\.mainColor\}.*Ar-Ge/);
  const dispatcherStart = html.indexOf('async function query3AiSystem');
  const dispatcherEnd = html.indexOf('function ', dispatcherStart + 40);
  const dispatcher = html.slice(dispatcherStart, dispatcherEnd);
  assert.match(dispatcher, /sales:mode==='sales'\?\{\.\.\.state\.sales,brief:/);
  assert.doesNotMatch(dispatcher, /sharedProject:state\.sharedProject/);
  assert.match(dispatcher, /universal,/);
});

test('Sales AI parses the active request before building context so stale customer color cannot leak', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const start = html.indexOf('function query3AiSystem(');
  const end = html.indexOf('function ', start + 30);
  const dispatcher = html.slice(start, end);
  assert.match(dispatcher, /if \(mode === 'sales'\) parseSalesSmartNote\(question\)/);
  assert.ok(dispatcher.indexOf('parseSalesSmartNote(question)') < dispatcher.indexOf('const context='));
  assert.match(html, /function parseSalesSmartNote\(sourceText\)/);
});

test('sales brief resets stale customer selections and keeps unreported ascorbic status unknown', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  assert.match(html, /<textarea id="salesSmartNote"/);
  assert.match(html, /ascorbic: 'unknown'/);
  assert.match(html, /value="unknown">Belirtilmedi \/ Analiz edilmedi/);
  assert.match(html, /s\.ascorbic === 'unknown'/);
  assert.match(html, /Her yeni brief'i bağımsız ele al/);
});


test('preserves structured product design, quality plan, pH scenarios and warnings from AI JSON', () => {
  const parsed = extractStructuredResponse(JSON.stringify({
    answer: 'Ürün ailesi sos.',
    productDesign: { productFamily: 'sauce', productType: 'Acı sos', targetForm: 'auto', targetTemp: 85, feasibility: 'conditional' },
    qualityPlan: ['pH ve viskozite ölçümü'],
    phScenarios: [{ ph: 3.2, expectedImpact: 'Renk etkisi ölçülmeli', risk: 'Asitlik' }],
    warnings: ['Pilot deneme gerekli']
  }));
  assert.equal(parsed.productDesign.productFamily, 'sauce');
  assert.equal(parsed.productDesign.targetTemp, 85);
  assert.equal(parsed.qualityPlan[0], 'pH ve viskozite ölçümü');
  assert.equal(parsed.phScenarios[0].ph, 3.2);
  assert.equal(parsed.warnings[0], 'Pilot deneme gerekli');
});

test('sales UI exposes a structured product-design transfer into the design workspace', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  assert.match(html, /id="salesAiDesign"/);
  assert.match(html, /id="btnApplySalesDesign"/);
  assert.match(html, /function applySalesProductDesign\(navigate = true\)/);
  assert.match(html, /source: 'sales-ai'/);
  assert.match(html, /if \(brief\) parseSalesSmartNote\(\)/);
});

test('design-to-R&D transfer preserves the originating Sales AI project context', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  assert.match(html, /preserveSalesDesign = \['sales-ai','sales-ai-alternative','product-design','food-product'\]\.includes\(existingProject\.source\)/);
  assert.match(html, /\.\.\.\(preserveSalesDesign \? existingProject : \{\}\)/);
});


test('does not treat default Sales pH and temperature as customer-provided values', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const server = fs.readFileSync(require('node:path').join(__dirname, '..', 'server.js'), 'utf8');
  assert.match(html, /phKnown: false/);
  assert.match(html, /tempKnown: false/);
  assert.match(html, /s\.phKnown = true/);
  assert.match(html, /s\.tempKnown = true/);
  assert.match(server, /context\.sales\.phKnown veya tempKnown true değilse/);
});


test('blocked Design-to-R&D handoff does not clear an existing AI formula override', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const start = html.indexOf('function applyDesignBriefToRnd()');
  const end = html.indexOf('// ---------- EVENT BINDINGS', start);
  const transfer = html.slice(start, end);
  assert.ok(transfer.indexOf('showToast(\'Renklendirici Ar-Ge aktarımı için') < transfer.indexOf('state.rnd.aiFormulaOverride = null;'));
});

test('product design keeps colorant family unclassified when target form is auto', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  assert.match(html, /value="colorant">Renklendirici — form belirlenecek/);
  assert.match(html, /\? 'colorant_liquid' : 'colorant'/);
});


test('design-to-R&D transfer keeps the current recipe override when required inputs are missing', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const start = html.indexOf('function applyDesignBriefToRnd()');
  const end = html.indexOf('// ---------- BOTANICAL EXTRACTION LINE', start);
  const transfer = html.slice(start, end);
  assert.ok(transfer.indexOf('if (!isNonColorant && (d.form === \'auto\' || !phValid || !tempValid || !batchValid))') < transfer.indexOf('state.rnd.aiFormulaOverride = null;'));
  assert.match(html, /design\.feasibility \|\| ''\)\.toLowerCase\(\) === 'not_recommended'/);
});


test('Design AI and pH scenarios do not invent missing pH, temperature, color, or batch inputs', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const designStart = html.indexOf("document.getElementById('btnRunDesignAi')");
  const designEnd = html.indexOf("document.getElementById('btnApplyDesignBrief')", designStart);
  const designHandler = html.slice(designStart, designEnd);
  const scenarioStart = html.indexOf("document.getElementById('btnRunPhScenario')");
  const scenarioEnd = html.indexOf("// R&D inputs", scenarioStart);
  const scenarioHandler = html.slice(scenarioStart, scenarioEnd);
  assert.match(designHandler, /d\.ph = .* : null/);
  assert.match(designHandler, /d\.temp = .* : null/);
  assert.match(designHandler, /d\.batchKg = .* : null/);
  assert.match(designHandler, /belirtilmedi/);
  assert.match(scenarioHandler, /Sıcaklık belirtilmediyse varsayım yapma/);
  assert.doesNotMatch(designHandler, /\|\| 3\.5|\|\| 85|\|\| 100/);
});


test('Sales project context is visible in Production and Quality and non-colorant alternatives do not alter pigment recipes', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  assert.match(html, /id="prodProjectContext"/);
  assert.match(html, /id="qcProjectContext"/);
  assert.match(html, /function updateProjectContextPanels\(\)/);
  assert.match(html, /source: 'sales-ai-alternative'/);
  assert.match(html, /if \(family !== 'colorant'\)/);
  assert.match(html, /Seçilen ürün projesi Formülasyon sekmesine aktarıldı/);
});

test('Design brief routes non-colorant families to Production without clearing the existing pigment recipe', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const start = html.indexOf('function applyDesignBriefToRnd()');
  const end = html.indexOf('// ---------- EVENT BINDINGS', start);
  const transfer = html.slice(start, end);
  assert.ok(transfer.indexOf("if (['seasoning','sauce','other'].includes(d.family))") < transfer.indexOf('state.rnd.aiFormulaOverride = null;'));
  assert.match(transfer, /switchTab\('prod'\)/);
});


test('non-colorant project handoff can preserve unspecified pH, temperature and batch values', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const start = html.indexOf('function applyDesignBriefToRnd()');
  const end = html.indexOf('// ---------- EVENT BINDINGS', start);
  const transfer = html.slice(start, end);
  assert.match(transfer, /const isNonColorant = \['seasoning','sauce','beverage_powder','other'\]\.includes\(d\.family\)/);
  assert.match(transfer, /if \(!isNonColorant && \(d\.form === 'auto' \|\| !phValid \|\| !tempValid \|\| !batchValid\)\)/);
  assert.match(transfer, /d\.ph = phValid \? phValue : null/);
  assert.match(transfer, /d\.batchKg = batchValid \? batchValue : null/);
});


test('non-colorant Sales alternatives can enter project context without passing pigment review', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  assert.match(html, /const nonColorantSales = mode === 'sales' && !\/colorant\|renklendirici\|pigment\//);
  assert.match(html, /review\.status !== 'pass' && !nonColorantSales/);
  assert.match(html, /if \(family !== 'colorant'\)[\s\S]*?switchTab\('prod'\)[\s\S]*?return;/);
});


test('Production-to-Quality sync keeps the Sales project context visible', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  assert.match(html, /\['sales-ai','sales-ai-alternative','product-design','food-product','production','extraction'\]\.includes\(project\.source\)/);
  assert.match(html, /batch \* pct \/ 100/);
  assert.match(html, /project\.productDesign\) \|\| Boolean\(project\.selectedAlternative\)/);
});


test('blocks Sales alternative click-through when the product design is not recommended', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  assert.match(html, /mode === 'sales' && String\(state\.lastSalesProductDesign\?\.feasibility \|\| ''\)\.toLowerCase\(\) === 'not_recommended'/);
  assert.match(html, /AI bu ürün konseptini önermiyor; alternatif reçeteye aktarılamaz/);
});


test('non-colorant Sales cards are labeled as project handoffs rather than failed pigment audits', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  assert.match(html, /const nonColorantSalesAlternative = mode === 'sales'/);
  assert.match(html, /PROJE BAĞLAMI — PİGMENT REÇETESİ DEĞİL/);
  assert.match(html, /if \(review\.status !== 'pass' && !nonColorantSalesAlternative\)/);
});


test('new Design workspaces keep targets blank and require an explicit colorant form', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  assert.match(html, /sharedProject: null/);
  for (const id of ['designPh', 'designTemp', 'designBatch']) {
    assert.ok(html.match(new RegExp('id="' + id + '"[^>]*value=""')), id + ' should start blank');
  }
  const start = html.indexOf('function applyDesignBriefToRnd()');
  const end = html.indexOf('// ---------- EVENT BINDINGS ----------', start);
  const transfer = html.slice(start, end);
  assert.match(transfer, /d\.form === 'auto'/);
  assert.ok(transfer.indexOf("d.form === 'auto'") < transfer.indexOf('state.rnd.aiFormulaOverride = null;'));
});


test('Design state does not invent pH, temperature or batch before user input', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  assert.match(html, /design: \{ brief: '', family: 'beverage', form: 'auto', ph: null, temp: null, color: '', batchKg: null \}/);
});

test('document and header use full-page scrolling with no sticky top navigation', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const styleStart = html.indexOf('/* CHEMLAB PRO — dark laboratory workspace + true document scrolling */');
  const styleEnd = html.indexOf('</style>', styleStart);
  const theme = html.slice(styleStart, styleEnd);
  assert.match(theme, /html, body\s*\{[\s\S]*overflow-y:auto !important/);
  assert.match(theme, /\.topbar\s*\{[\s\S]*position:relative !important/);
  assert.match(theme, /\.container,\.tab-panel,main\s*\{[\s\S]*overflow:visible !important/);
  const switchStart = html.indexOf('function switchTab(tabId)');
  const switchEnd = html.indexOf('// ---------- SALES ENGINE', switchStart);
  assert.match(html.slice(switchStart, switchEnd), /activePanel\.scrollIntoView\(\{ behavior: 'auto', block: 'start' \}\)/);
});

test('workspace theme uses accessible dark laboratory palette rather than white cards', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  assert.match(html, /--bg:#0b1220/);
  assert.match(html, /--surface:#121d2d/);
  assert.match(html, /--primary:#39b8a5/);
  assert.match(html, /input, select, textarea\s*\{[\s\S]*background:#0d1929 !important/);
});

test('switching workspace tabs hydrates the active shared project into Design, Food and R&D fields', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  assert.match(html, /function hydrateSharedProjectToTab\(tabId\)/);
  const start = html.indexOf('function switchTab(tabId)');
  const end = html.indexOf('// ---------- SALES ENGINE', start);
  const nav = html.slice(start, end);
  assert.match(nav, /hydrateSharedProjectToTab\(tabId\)/);
  const hydrateStart = html.indexOf('function hydrateSharedProjectToTab(tabId)');
  const hydrateEnd = html.indexOf('function switchTab(tabId)', hydrateStart);
  const hydrate = html.slice(hydrateStart, hydrateEnd);
  for (const id of ['designBrief','foodProductBrief','rndPrimaryDye','rndAiQuery']) assert.ok(hydrate.includes(id), id);
});

test('R&D-to-Production sync safely handles an empty shared project', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const action=html.slice(html.indexOf("document.getElementById('btnSyncRndToProd').onclick"),html.indexOf("document.getElementById('btnSyncProdToQc').onclick"));
  assert.match(action,/Production\.capture\(state\.rnd,state\.lastRndRecipeRows/);
  assert.match(action,/previous\?\.family==='colorant'/);
  assert.match(action,/brief:brief\|\|snapshot\.pigment/);
});

test('not-recommended Sales designs cannot bypass review through alternative or Design handoff', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  assert.match(html, /state\.lastSalesProductDesign\?\.feasibility \|\| ''\)\.toLowerCase\(\) === 'not_recommended'/);
  assert.match(html, /existingProject\.productDesign\?\.feasibility \|\| ''\)\.toLowerCase\(\) === 'not_recommended'/);
  assert.match(html, /Üretim veya Ar-Ge aktarımı kapalı/);
});


test('basketmill calculator requires explicit measurements and avoids universal pass thresholds', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  for (const id of ['bmBatch','bmPower','bmTime','bmDiameter','bmRpm','bmBead','bmFill','bmT0','bmT1','bmVisc0','bmVisc1','bmTarget']) {
    const match = html.match(new RegExp('<input id="' + id + '"[^>]*value="([^"]*)"'));
    assert.ok(match, 'missing basketmill input ' + id);
    assert.equal(match[1], '', id + ' must not use an assumed example value');
  }
  const start = html.indexOf('function calcBasketmillMetrics()');
  const end = html.indexOf('function renderRnd()', start);
  const calculator = html.slice(start, end);
  assert.match(calculator, /return null/);
  assert.match(calculator, /net çekilen güç/i);
  assert.match(calculator, /evrensel geçer\/kalır eşiği yok/i);
  assert.doesNotMatch(calculator, /tipSpeed < 8|tipSpeed > 18|fill < 70|fill > 85/);
});


test('R&D screens primary and secondary pigment pH/heat and exposes AI revision for changed conditions', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const start = html.indexOf('function renderRnd()');
  const end = html.indexOf('function reviseRndForConditions()', start);
  const render = html.slice(start, end);
  assert.match(render, /screenPigmentConditions\(p1, 'Ana pigment'\)/);
  assert.match(render, /screenPigmentConditions\(p2, 'İkincil pigment'\)/);
  assert.match(render, /uygulama ön tarama aralığı/);
  assert.match(render, /uygulama ön tarama eşiği/);
  assert.match(html, /id="btnReviseRndConditions"/);
  assert.match(html, /document\.getElementById\('btnReviseRndConditions'\)\.onclick = reviseRndForConditions/);
  assert.match(html, /function reviseRndForConditions\(\)/);
  assert.match(html, /reçeteyi otomatik onaylama/);
});

test('Production-to-Quality sync preserves project source and handles an empty shared project', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const start = html.indexOf("document.getElementById('btnSyncProdToQc').onclick");
  const end = html.indexOf("document.getElementById('btnCopyRecipe')", start);
  const handler = html.slice(start, end);
  assert.match(handler, /const currentProject = state\.sharedProject \|\| \{\}/);
  assert.match(handler, /source: currentProject\.source \|\| 'production'/);
  assert.match(handler, /state\.sharedProject\?\.brief \|\| 'Aktif ürün'/);
});


test('changing R&D pH or temperature preserves the current AI formula until a replacement is applied', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const start = html.indexOf("['rndBlendPct','rndBatchKg','rndActivePct','rndTargetE1','rndTargetPh','rndProcessTemp']");
  const end = html.indexOf("['bmBatch','bmPower'", start);
  const handler = html.slice(start, end);
  assert.match(handler, /\['rndBatchKg','rndActivePct','rndTargetE1','rndTargetPh','rndProcessTemp'\]\.includes\(id\)/);
  assert.match(handler, /raw === '' \? null : Number\(raw\)/);
  assert.match(handler, /if \(id === 'rndActivePct' \|\| id === 'rndTargetE1'\) state\.rnd\.aiFormulaOverride = null/);
  const fixStart = html.indexOf('function autoFixRnd()');
  const fixEnd = html.indexOf('// Saved Recipe Library', fixStart);
  assert.doesNotMatch(html.slice(fixStart, fixEnd), /aiFormulaOverride = null/);
});


test('R&D pH and temperature stay null when cleared and AI revision requires valid conditions', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  assert.match(html, /targetPh: null,\s*processTemp: null/);
  assert.match(html, /id="rndTargetPh"[^>]*value=""/);
  assert.match(html, /id="rndProcessTemp"[^>]*min="20" max="145"[^>]*value=""/);


  assert.ok(html.includes("raw === '' ? null : Number(raw)"));
  assert.ok(html.includes("['rndBatchKg','rndActivePct','rndTargetE1','rndTargetPh','rndProcessTemp'].includes(id)"));
  const start = html.indexOf('function reviseRndForConditions()');
  const end = html.indexOf('function autoFixRnd()', start);
  const fn = html.slice(start, end);
  assert.match(fn, /ph < 2 \|\| ph > 9/);
  assert.match(fn, /temp < 20 \|\| temp > 145/);
  assert.match(fn, /Eksik değerler varsayılmaz/);
  assert.match(fn, /Henüz formül yüzdeleri tanımlanmadı/);
});

test('Basketmill-to-AI transfer stops when measured metrics are missing', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const start = html.indexOf("document.getElementById('btnTransferBmToAi').onclick");
  const end = html.indexOf("document.getElementById('btnReviseRndConditions')", start);
  const handler = html.slice(start, end);
  assert.match(handler, /if \(!m\)/);
  assert.match(handler, /return;/);
});

test('R&D target condition range warnings are visible before AI revision', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  assert.match(html, /Hedef pH 2–9 uygulama aralığı dışında/);
  assert.match(html, /Proses sıcaklığı 20–145 °C uygulama aralığı dışında/);
});


test('pigment condition screening only runs inside supported R&D input ranges', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const start = html.indexOf('const screenPigmentConditions =');
  const end = html.indexOf("screenPigmentConditions(p1", start);
  const screen = html.slice(start, end);
  assert.match(screen, /ph >= 2 && ph <= 9/);
  assert.match(screen, /temp >= 20 && temp <= 145/);
});


test('Sales pH is a selectable value and unknown pH/temperature block recipe transfer', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  assert.match(html, /<select id="salesPh" class="input tabular">/);
  assert.match(html, /for \(let tick = 20; tick <= 90; tick \+= 1\)/);
  assert.match(html, /if \(!s\.phKnown\)[\s\S]*?Hedef pH belirtilmedi/);
  assert.match(html, /if \(!s\.tempKnown && !powderBeverage\)[\s\S]*?Isıl işlem sıcaklığı belirtilmedi/);
  assert.match(html, /if \(!s\.tempKnown && powderBeverage\)[\s\S]*?Toz karışımın üretim\/kurutma ısıl yükü belirtilmedi/);
  assert.match(html, /targetPh: state\.sales\.phKnown \? state\.sales\.ph : null/);
  assert.match(html, /processTemp: state\.sales\.tempKnown \? state\.sales\.temp : null/);
});


test('Sales pH and temperature ranges align with R&D supported inputs', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  assert.match(html, /for \(let tick = 20; tick <= 90; tick \+= 1\)/);
  assert.match(html, /value >= 2 && value <= 9/);
  assert.match(html, /value >= 20 && value <= 145/);
  assert.match(html, /Ar-Ge modülünün desteklediği 2–9 aralığının dışında/);
  assert.match(html, /Ar-Ge modülünün desteklediği 20–145 °C aralığının dışında/);
});


test('COA draft does not invent lot or customer identifiers', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  assert.match(html, /id="coaLot" class="input" type="text" placeholder="Gerçek lot numarasını girin"/);
  assert.match(html, /id="coaCustomer" class="input" type="text" placeholder="Müşteri \/ sipariş bilgisini girin"/);
  assert.match(html, /document\.getElementById\('coaLot'\)\.value\.trim\(\) \|\| 'Belirtilmedi'/);
  assert.match(html, /document\.getElementById\('coaCustomer'\)\.value\.trim\(\) \|\| 'Belirtilmedi'/);
  assert.doesNotMatch(html, /CL-2026-1210-A|CL-2026-01|Standart Kalite Onayı/);
});


test('Sales local recommendations avoid universal pigment claims and fabricated zero/discounted costs', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const start = html.indexOf('function getSalesSolutions()');
  const end = html.indexOf('function auditSalesGate', start);
  const fn = html.slice(start, end);
  assert.doesNotMatch(fn, /en parlak E-kodsuz|suda tam çözünen|bozulmayan stabil|< 68°C|0\.45/);
  assert.match(html, /Fiyat verisi yok — tedarikçi fiyatı gerekli/);
  assert.match(html, /USD\/kg pigment · İç hesapta kullanılan referans fiyattır\. Tedarikçi teklifi için fiyatı doğrulayın/);
  const sales=html.slice(html.indexOf('function renderSales()'),html.indexOf('function parseSalesSmartNote'));
  assert.doesNotMatch(sales,/referencePigmentPrice\s*\*\s*s\.dosePct/);
  assert.doesNotMatch(sales.slice(sales.indexOf('const pitch =')),/priceUsd|Pigment maliyeti|referencePigmentPrice|USD\/kg/);
  assert.match(html, /p1\.priceUsd > 0/);
  assert.match(html, /p2\.priceUsd > 0/);
  assert.match(html, /Ön deneme dozajı/);
});


test('Sales local recommendations do not infer acidic or high-heat conditions when not supplied', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const start = html.indexOf('function getSalesSolutions()');
  const end = html.indexOf('function auditSalesGate', start);
  const fn = html.slice(start, end);
  assert.match(fn, /s\.phKnown === true/);
  assert.match(fn, /s\.tempKnown === true/);
  assert.match(fn, /if \(!phKnown\)/);
  assert.match(fn, /if \(!tempKnown\)/);
  assert.match(fn, /uygunluk kararı verilemez/);
  assert.doesNotMatch(fn, /score: \d+/);
});


test('Sales and R&D costs stay unknown until the user enters real purchase prices', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const start = html.indexOf('const priceKnown =');
  const end = html.indexOf('const pitch =', start);
  const cost = html.slice(start, end);
  assert.match(html, /priceUsd: null/);
  assert.doesNotMatch(html, /priceUsd:\s*\d/);
  assert.doesNotMatch(html, /price:\s*\d+(?:\.\d+)?/);
  assert.match(html, /Fiyat verisi yok — tedarikçi fiyatı gerekli/);
  assert.match(html, /chemlab_private_unit_prices_v1/);
  assert.match(html, /Fiyatlar yalnızca bu tarayıcıda saklanır ve AI bağlamına gönderilmez/);
  assert.match(html, /Fiyat veya batch eksik/);
  assert.match(cost, /Fiyat verisi yok — tedarikçi fiyatı gerekli/);
});


test('unknown Sales pH and temperature return only explicitly conditional local candidates', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const start = html.indexOf('function getSalesSolutions()');
  const end = html.indexOf('function auditSalesGate', start);
  const fn = html.slice(start, end);
  assert.match(fn, /if \(!phKnown\)/);
  assert.match(fn, /pH belirtilmedi — uygunluk kararı verilemez/);
  assert.match(fn, /if \(!tempKnown\)/);
  assert.match(fn, /Sıcaklık belirtilmedi — ön tarama/);
  assert.match(fn, /Sıcaklık belirtilmedi — karşılaştırmalı aday/);
});


test('Local AI fallback avoids unsupported labeling, stability and cost claims', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const start = html.indexOf('function buildLocalExpertResponse(question, mode)');
  const end = html.indexOf('function ', start + 10);
  const fn = html.slice(start, end);
  assert.doesNotMatch(fn, /E-Kodsuz \/ Helal|%18–25|maksimum renk kararlılığı|nötr pH ürünlerde betalain kararlılığını kullanır/);
  assert.match(fn, /renklendirici gıda mı yoksa E163 katkısı mı/);
  assert.match(fn, /koruyucu yerine geçmez/);
  assert.match(fn, /maliyet tasarrufu yüzdesi hesaplanamaz/);
});

test('Local AI fallback preserves unknown Sales pH and temperature instead of showing defaults', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const start = html.indexOf('function buildLocalExpertResponse(question, mode)');
  const end = html.indexOf('function ', start + 10);
  const fn = html.slice(start, end);
  assert.match(fn, /s\.phKnown === true/);
  assert.match(fn, /s\.tempKnown === true/);
  assert.ok(fn.includes('pH ${phText}'));
  assert.ok(fn.includes('${tempText}'));
});


test('client-side AI recipe audit rejects missing, nonnumeric, negative and unnamed rows', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const html = fs.readFileSync(path.join(__dirname, '../public/index.html'), 'utf8');
  const match = html.match(/function auditRecipeRows\(rows\) \{[\s\S]*?\n  \}/);
  assert.ok(match, 'Client recipe audit must exist');
  const audit = new Function('return (' + match[0] + ');')();
  assert.equal(audit([{ name: 'Pigment', pct: 10 }, { name: 'Su', pct: 90 }]).valid, true);
  assert.equal(audit([{ name: 'Pigment', pct: 10 }, { name: 'Su', pct: NaN }]).valid, false);
  assert.equal(audit([{ name: 'Pigment', pct: 10 }, { name: 'Su', pct: -10 }]).valid, false);
  assert.equal(audit([{ name: '', pct: 100 }]).valid, false);
  assert.equal(audit([{ name: 'Pigment', pct: 99 }]).valid, true);
  assert.equal(audit([{ name: 'Pigment', pct: 99 }]).total, 99);
  assert.equal(audit([{ name: 'Pigment', pct: 100 }]).balanced, true);
  assert.equal(audit([{ name: 'Pigment', pct: 99 }]).balanced, false);
});


test('does not treat Sales UI default pH and temperature as known customer conditions', () => {
  const result = reviewAlternative({
    primaryKey: 'anthocyanin', secondaryKey: 'none',
    solubilityForm: 'water_soluble', phaseSystem: 'aqueous',
    dosePct: 0.1, formula: [{ ingredient: 'Siyah havuç preparatı', percent: 100 }]
  }, {
    sales: { app: 'cloudy_bev', ph: 3.4, phKnown: false, temp: 85, tempKnown: false },
    rnd: {}
  }, 'Meyveli içecek');
  assert.equal(result.warnings.some(x => /hedef pH|proses sıcaklığı/.test(x)), false);
});

test('uses explicit Sales pH and temperature when the customer supplied them', () => {
  const result = reviewAlternative({
    primaryKey: 'anthocyanin', secondaryKey: 'none',
    solubilityForm: 'water_soluble', phaseSystem: 'aqueous',
    dosePct: 0.1, formula: [{ ingredient: 'Siyah havuç preparatı', percent: 100 }]
  }, {
    sales: { app: 'cloudy_bev', ph: 5.2, phKnown: true, temp: 110, tempKnown: true },
    rnd: {}
  }, 'Meyveli içecek');
  assert.ok(result.warnings.some(x => x.includes('hedef pH')));
  assert.ok(result.warnings.some(x => x.includes('proses sıcaklığı')));
});


test('CORS only permits configured browser origins and non-browser requests', () => {
  const { createCorsOptions } = require('../server');
  const options = createCorsOptions(new Set(['https://chemlab.example', 'https://preview.example']));
  const call = origin => new Promise((resolve, reject) => {
    options.origin(origin, (error, allowed) => error ? reject(error) : resolve(allowed));
  });
  return Promise.all([
    call('https://chemlab.example').then(value => assert.equal(value, true)),
    call('https://preview.example').then(value => assert.equal(value, true)),
    call('https://attacker.example').then(value => assert.equal(value, false)),
    call(undefined).then(value => assert.equal(value, true))
  ]);
});

test('CORS allows only GET and POST with JSON content type', () => {
  const { createCorsOptions } = require('../server');
  const options = createCorsOptions(new Set());
  assert.deepEqual(options.methods, ['GET', 'POST']);
  assert.deepEqual(options.allowedHeaders, ['Content-Type', 'Authorization']);
  assert.equal(options.maxAge, 600);
});


test('does not send an invalid or unbalanced current recipe into AI condition revision', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const html = fs.readFileSync(path.join(__dirname, '../public/index.html'), 'utf8');
  const match = html.match(/function reviseRndForConditions\(\) \{[\s\S]*?\n  \}/);
  assert.ok(match, 'AI condition revision handler must exist');
  assert.ok(match[0].indexOf('if (!currentAudit.valid)') < match[0].indexOf('const formula = rows.map'));
  assert.ok(match[0].indexOf('if (!currentAudit.balanced)') < match[0].indexOf('const formula = rows.map'));
});


test('server technical review does not generate acid-pH warnings from unknown Sales UI defaults', () => {
  const result = reviewAlternative({
    primaryKey: 'anthocyanin', secondaryKey: 'none',
    solubilityForm: 'water_soluble', phaseSystem: 'aqueous',
    dosePct: 0.1, formula: [{ ingredient: 'Siyah havuç preparatı', percent: 100 }]
  }, {
    sales: { app: 'clear_bev', ph: 3.4, phKnown: false, temp: 85, tempKnown: false },
    rnd: {}
  }, 'Berrak içecek');
  assert.equal(result.warnings.some(x => /Asidik berrak içecekte/.test(x)), false);
});

test('enterprise report and Sales-to-R&D transfer preserve unknown process conditions', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  assert.match(html, /pH \$\{s\.phKnown \? s\.ph : 'Belirtilmedi'\}/);
  assert.match(html, /\$\{s\.tempKnown \? s\.temp \+ '°C' : 'Belirtilmedi'\}/);
  assert.match(html, /syncSalesConditionsToRnd\(\s*state\.sales\.phKnown \? state\.sales\.ph : null,\s*state\.sales\.tempKnown \? state\.sales\.temp : null\s*\)/);
});


test('spectrophotometer validation accepts zero but rejects negative main absorbance', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const html = fs.readFileSync(path.join(__dirname, '../public/index.html'), 'utf8');
  const match = html.match(/function validateSpectroReadings\(\{[\s\S]*?\n  \}/);
  assert.ok(match, 'Spectrophotometer input validation must exist');
  const validate = new Function('return (' + match[0] + ');')();
  const base = { weight: 0.1, prepVolume: 100, pathLength: 1, wavelength: 520, solvent: 'su', blank: 0, dilution: 1, absorbance: 0, extraAbsorbances: [0, 0, 0] };
  assert.equal(validate(base), true);
  assert.equal(validate({ ...base, absorbance: -0.001 }), false);
  assert.equal(validate({ ...base, extraAbsorbances: [0, -0.001, 0] }), false);
  assert.equal(validate({ ...base, dilution: 0.5 }), false);
  assert.equal(validate({ ...base, weight: 0 }), false);
  assert.equal(validate({ ...base, wavelength: 0 }), false);
  assert.equal(validate({ ...base, solvent: '   ' }), false);
  assert.equal(validate({ ...base, blank: -0.001 }), false);
});


test('Sales-to-R&D condition transfer normalizes valid values and clears unknown or out-of-range values', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const html = fs.readFileSync(path.join(__dirname, '../public/index.html'), 'utf8');
  const match = html.match(/function normalizeRndConditionValue\(value, min, max\) \{[\s\S]*?\n  \}/);
  assert.ok(match, 'Sales condition normalization helper must exist');
  const normalize = new Function('return (' + match[0] + ');')();
  assert.equal(normalize(3.2, 2, 9), 3.2);
  assert.equal(normalize('3,2', 2, 9), 3.2);
  assert.equal(normalize(null, 2, 9), null);
  assert.equal(normalize('', 2, 9), null);
  assert.equal(normalize(9.1, 2, 9), null);
  assert.equal(normalize(145, 20, 145), 145);
  assert.equal(normalize(146, 20, 145), null);
});

test('AI Sales alternative transfer synchronizes known conditions and clears stale R&D values', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const html = fs.readFileSync(path.join(__dirname, '../public/index.html'), 'utf8');
  assert.match(html, /syncSalesConditionsToRnd\(state\.sharedProject\.targetPh, state\.sharedProject\.processTemp\)/);
  assert.match(html, /syncSalesConditionsToRnd\(\s*state\.sales\.phKnown \? state\.sales\.ph : null,\s*state\.sales\.tempKnown \? state\.sales\.temp : null\s*\)/);
});


test('Sales recommendations do not infer W/O from sauce or bakery application categories', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const start = html.indexOf('function getSalesSolutions()');
  const end = html.indexOf('function auditSalesGate', start);
  const fn = html.slice(start, end);
  assert.doesNotMatch(fn, /isOilMatrix/);
  assert.match(fn, /Sauce and bakery categories do not identify the continuous phase/);
  assert.match(html, /id="salesTemp"[^>]*min="20" max="145"/);
});


test('annatto identity distinguishes bixin and norbixin and blocks ambiguous clear-beverage use', () => {
  const bixin = normalizeAlternative({
    title: 'Biksin WS iddiası', primaryKey: 'bixin', specificForm: 'bixin',
    solubilityForm: 'water_soluble', phaseSystem: 'aqueous', dosePct: 0.1,
    formula: [{ ingredient: 'Annatto preparatı', percent: 100 }]
  });
  assert.equal(bixin.primaryKey, 'annatto');
  assert.equal(bixin.specificForm, 'bixin');
  const blockedBixin = reviewAlternative(bixin, { sales: { app: 'clear_bev', phKnown: false } }, 'Berrak içecek');
  assert.equal(blockedBixin.status, 'blocked');
  assert.ok(blockedBixin.blockers.some(x => /Biksin lipofilik/.test(x)));

  const norbixin = normalizeAlternative({
    title: 'Norbiksin WS', primaryKey: 'norbixin',
    solubilityForm: 'water_soluble', phaseSystem: 'aqueous', dosePct: 0.1,
    formula: [{ ingredient: 'Norbiksin preparatı', percent: 100 }]
  });
  assert.equal(norbixin.primaryKey, 'annatto');
  assert.equal(norbixin.specificForm, 'norbixin');
  assert.equal(reviewAlternative(norbixin, { sales: { app: 'clear_bev' } }, 'Berrak içecek').status, 'review');

  const ambiguous = normalizeAlternative({
    title: 'Annatto', primaryKey: 'E160b',
    solubilityForm: 'water_soluble', phaseSystem: 'aqueous', dosePct: 0.1,
    formula: [{ ingredient: 'Annatto preparatı', percent: 100 }]
  });
  assert.equal(reviewAlternative(ambiguous, { sales: { app: 'clear_bev' } }, 'Berrak içecek').status, 'blocked');
});

test('safflower yellow and red fractions must be identified before clear-matrix use', () => {
  const yellow = normalizeAlternative({
    title: 'Aspir sarı', primaryKey: 'safflower_yellow',
    solubilityForm: 'water_soluble', phaseSystem: 'aqueous', dosePct: 0.1,
    formula: [{ ingredient: 'Aspir sarı preparatı', percent: 100 }]
  });
  assert.equal(yellow.specificForm, 'safflower_yellow');
  assert.equal(reviewAlternative(yellow, { sales: { app: 'clear_bev' } }, 'Berrak içecek').status, 'review');

  const red = normalizeAlternative({
    title: 'Aspir kırmızı', primaryKey: 'safflower_red',
    solubilityForm: 'water_soluble', phaseSystem: 'aqueous', dosePct: 0.1,
    formula: [{ ingredient: 'Aspir kırmızı preparatı', percent: 100 }]
  });
  assert.equal(red.specificForm, 'safflower_red');
  assert.equal(reviewAlternative(red, { sales: { app: 'clear_bev' } }, 'Berrak içecek').status, 'blocked');

  const unspecified = normalizeAlternative({
    title: 'Aspir ekstraktı', primaryKey: 'safflower',
    solubilityForm: 'water_soluble', phaseSystem: 'aqueous', dosePct: 0.1,
    formula: [{ ingredient: 'Aspir preparatı', percent: 100 }]
  });
  assert.equal(reviewAlternative(unspecified, { sales: { app: 'clear_bev' } }, 'Berrak içecek').status, 'blocked');
});


test('R&D batch, pigment phase and target E1 start unknown instead of using example defaults', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  for (const id of ['rndBatchKg','rndActivePct','rndTargetE1']) {
    const match = html.match(new RegExp('<input id="' + id + '"[^>]*value="([^"]*)"'));
    assert.ok(match, 'missing R&D input ' + id);
    assert.equal(match[1], '', id + ' must start blank');
  }
  assert.match(html, /batchKg: null,/);
  assert.match(html, /activePct: null,/);
  assert.match(html, /targetE1: null,/);
});

test('R&D calculations keep kg, cost and pigment percentages unknown until inputs are supplied', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const start = html.indexOf('function renderRnd()');
  const end = html.indexOf('function reviseRndForConditions()', start);
  const fn = html.slice(start, end);
  assert.match(fn, /const batchKnown =/);
  assert.match(fn, /const activeKnown =/);
  assert.match(fn, /const targetE1Known =/);
  assert.match(fn, /Fiyat veya batch eksik/);
  assert.match(fn, /Pigment fazı belirtilmedi/);
  assert.match(fn, /targetE1Known \? Number\(r\.targetE1\)\.toFixed\(1\) : 'Belirtilmedi'/);
  assert.match(fn, /usingAiFormula && !recipeAudit\.valid/);
});

test('R&D copy/save and ERP reports do not invent missing batch or formula values', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const copyStart = html.indexOf("document.getElementById('btnCopyRecipe').onclick");
  const saveStart = html.indexOf("document.getElementById('btnSaveRecipeLib').onclick", copyStart);
  const prodStart = html.indexOf('// Production / Spray Dryer', saveStart);
  const actions = html.slice(copyStart, prodStart);
  assert.match(actions, /Reçete bileşenleri ve %100 kütle dengesi tamamlanmadan kopyalanamaz/);
  assert.match(actions, /Eksik veya %100 dengelenmemiş reçete kütüphaneye kaydedilmedi/);
  assert.match(actions, /Batch belirtilmedi/);
  assert.match(html, /Ön hazırlık kg miktarları için gerçek batch/);
  assert.match(actions, /const recipeAudit = auditRecipeRows\(rows\)/);
});


test('Changing the R&D blend ratio invalidates an existing AI formula override', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const start = html.indexOf("['rndBlendPct','rndBatchKg','rndActivePct','rndTargetE1','rndTargetPh','rndProcessTemp']");
  const end = html.indexOf("['bmBatch','bmPower'", start);
  const handler = html.slice(start, end);
  assert.match(handler, /if \(id === 'rndBlendPct'\) state\.rnd\.aiFormulaOverride = null/);
  assert.match(handler, /if \(id === 'rndActivePct' \|\| id === 'rndTargetE1'\) state\.rnd\.aiFormulaOverride = null/);
});


test('R&D copy and save allow complete formula rows and reject only missing or invalid percentages', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const copyStart = html.indexOf("document.getElementById('btnCopyRecipe').onclick");
  const saveStart = html.indexOf("document.getElementById('btnSaveRecipeLib').onclick", copyStart);
  const copyHandler = html.slice(copyStart, saveStart);
  const saveEnd = html.indexOf("document.getElementById('btnExportRecipe').onclick", saveStart);
  const saveHandler = html.slice(saveStart, saveEnd);
  const expected = /const recipeAudit = auditRecipeRows\(rows\);\s*if \(!rows\.length \|\| !recipeAudit\.balanced\)/;
  assert.match(copyHandler, expected);
  assert.match(saveHandler, expected);
});


test('loading a saved R&D recipe restores nullable inputs and selected processing aids', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  assert.match(html, /rndTargetE1'\)\.value = state\.rnd\.targetE1 \?\? ''/);
  assert.match(html, /rndTargetPh'\)\.value = state\.rnd\.targetPh \?\? ''/);
  assert.match(html, /rndProcessTemp'\)\.value = state\.rnd\.processTemp \?\? ''/);
  assert.match(html, /rndCarrier'\)\.value = state\.rnd\.carrier \|\| ''/);
});


test('AI technical review requires an explicit phase system before approving a formulation', () => {
  const result = reviewAlternative({
    primaryKey: 'anthocyanin', secondaryKey: 'none',
    solubilityForm: 'water_soluble', phaseSystem: 'unknown',
    dosePct: 0.1, formula: [{ ingredient: 'Siyah havuç preparatı', percent: 100 }]
  }, { sales: { app: 'sauce', phKnown: false, tempKnown: false }, rnd: {} }, 'Genel sos renklendirme');
  assert.ok(result.warnings.some(x => /Faz sistemi belirtilmedi veya belirsiz/.test(x)));
  assert.equal(result.status, 'review');
});

test('AI prompt does not infer W/O from sauce or bakery family and supports unknown phase', () => {
  const fs = require('node:fs');
  const server = fs.readFileSync(require('node:path').join(__dirname, '..', 'server.js'), 'utf8');
  assert.match(server, /phaseSystem": "aqueous \| oil \| o_w \| w_o \| powder \| unknown"/);
  assert.match(server, /Sos ve fırın uygulaması ürün ailesi tek başına sürekli fazı belirlemez/);
  assert.match(server, /phaseSystem='unknown'/);
  assert.match(server, /Sıvı formdaki doğal renklendirici preparatlarında maltodekstrini birincil taşıyıcı adayı olarak kullan/);
  assert.match(server, /Konsantre renklendirici preparatı ile son tüketici içeceğinin formülünü birbirine karıştırma/);
});


test('Render web server binds a validated PORT on all network interfaces', () => {
  const fs = require('node:fs');
  const server = fs.readFileSync(require('node:path').join(__dirname, '..', 'server.js'), 'utf8');
  const { resolvePort } = require('../server');
  assert.equal(resolvePort('10000'), 10000);
  assert.equal(resolvePort('3000'), 3000);
  assert.equal(resolvePort(undefined), 10000);
  assert.equal(resolvePort('invalid'), 10000);
  assert.equal(resolvePort('70000'), 10000);
  assert.match(server, /app\.listen\(PORT, '0\.0\.0\.0'/);
});


test('AI structured response preserves a separate food product recipe payload', () => {
  const fs = require('node:fs');
  const server = fs.readFileSync(require('node:path').join(__dirname, '..', 'server.js'), 'utf8');
  assert.match(server, /productRecipe: nested\.productRecipe && typeof nested\.productRecipe === 'object'/);
  assert.match(server, /productRecipe alanını mutlaka doldur/);
  assert.match(server, /nihai ürünün kütle yüzdesidir/);
});

test('product design UI renders seasoning and sauce recipes separately from pigment formulas', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  assert.match(html, /id="designProductRecipe"/);
  assert.match(html, /function renderProductRecipe\(recipe, container, mode = 'design'\)/);
  assert.match(html, /TOZ ÇEŞNİ REÇETESİ/);
  assert.match(html, /SOS REÇETESİ/);
  assert.match(html, /Math\.abs\(total - 100\) <= 1e-7/);
  assert.match(html, /batch \* pct \/ 100/);
});


test('Sales AI also exposes the structured seasoning or sauce food recipe', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  assert.match(html, /id="salesAiProductRecipe"/);
  assert.match(html, /mode === 'sales' \? document\.getElementById\('salesAiProductRecipe'\)/);
  assert.match(html, /source: 'sales-ai',[\s\S]*?productRecipe: result\.productRecipe/);
});

test('validates food product recipes server-side and never marks them as approved', () => {
  const { validateProductRecipe } = require('../server');
  const valid = validateProductRecipe({
    productFamily: 'sauce', productName: 'Domates sosu', batchKg: 100,
    ingredients: [
      { name: 'Domates püresi', percent: 60, function: 'Ana bileşen' },
      { name: 'Su', percent: 30, function: 'Sulu faz' },
      { name: 'Tuz', percent: 10, function: 'Tat dengesi' }
    ],
    processSteps: ['Karıştır ve homojenleştir'],
    formulaStatus: 'draft'
  }, 'sauce');
  assert.equal(valid.validation.status, 'balanced_draft');
  assert.equal(valid.formulaStatus, 'draft');
  assert.equal(valid.batchKg, 100);
  assert.equal(valid.ingredients.length, 3);

  const invalid = validateProductRecipe({
    productFamily: 'seasoning',
    ingredients: [
      { name: 'Tuz', percent: 70 },
      { name: 'Baharat', percent: 20 },
      { name: 'Taşıyıcı', percent: null }
    ]
  }, 'sauce');
  assert.equal(invalid.formulaStatus, 'needs_data');
  assert.equal(invalid.validation.status, 'needs_data');
  assert.ok(invalid.validation.issues.length >= 2);
  assert.equal(invalid.batchKg, null);
});

test('rejects non-food-product families from the seasoning and sauce recipe validator', () => {
  const { validateProductRecipe } = require('../server');
  assert.equal(validateProductRecipe({ productFamily: 'colorant', ingredients: [] }), null);
});

test('Product Design recipe remains attached when its brief is handed to Production', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  assert.match(html, /source: isSales \? 'sales-ai' : isFood \? 'food-product' : 'product-design'/);
  assert.match(html, /productRecipe: result\.productRecipe/);
  assert.match(html, /preserveSalesDesign = \['sales-ai','sales-ai-alternative','product-design','food-product'\]\.includes\(existingProject\.source\)/);
});

test('seasoning and sauce recipe card accepts an explicit batch and calculates component kg dynamically', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const start = html.indexOf('function renderProductRecipe(recipe, container, mode =');
  const end = html.indexOf('async function query3AiSystem', start);
  const render = html.slice(start, end);
  assert.match(render, /batchInput\.type = 'number'/);
  assert.match(render, /batchInput\.addEventListener\('input', refreshKg\)/);
  assert.match(render, /batch \* pct \/ 100/);
  assert.match(render, /batchInput\.value = initialBatch === null \? ''/);
  assert.match(render, /recipe\.batchKg = batch/);
});

test('missing ingredient percentages remain invalid in the recipe card', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const start = html.indexOf('function renderProductRecipe(recipe, container, mode =');
  const end = html.indexOf('async function query3AiSystem', start);
  assert.match(html.slice(start, end), /rawPercent === null \|\| rawPercent === undefined/);
});

test('AI endpoint returns the structured validated food recipe to the browser', async () => {
  const http = require('node:http');
  const { app } = require('../server');
  const oldOpenAIKey = process.env.OPENAI_API_KEY;
  const oldFetch = global.fetch;
  process.env.OPENAI_API_KEY = 'test-only-key';
  const recipePayload = {
    productFamily: 'sauce',
    productName: 'Domates bazlı sos',
    batchKg: 25,
    ingredients: [
      { name: 'Domates püresi', percent: 60, function: 'Ana bileşen' },
      { name: 'Su', percent: 30, function: 'Sulu faz' },
      { name: 'Tuz', percent: 10, function: 'Tat dengesi' }
    ],
    processSteps: ['Bileşenleri kontrollü sırayla karıştır.'],
    criticalParameters: ['pH ve viskoziteyi gerçek numunede ölç.'],
    formulaStatus: 'draft'
  };
  global.fetch = async () => ({
    ok: true,
    json: async () => ({ choices: [{ message: { content: JSON.stringify({
      answer: 'Sos reçetesi taslağı.',
      productDesign: { productFamily: 'sauce' },
      productRecipe: recipePayload
    }) } }] })
  });
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  try {
    const address = server.address();
    const body = JSON.stringify({
      question: 'Domates sosu reçetesi oluştur. Parti 25 kg.',
      mode: 'sales',
      strategy: 'openai',
      context: {}
    });
    const response = await new Promise((resolve, reject) => {
      const request = http.request({
        hostname: '127.0.0.1',
        port: address.port,
        path: '/api/ai',
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
      }, res => {
        let data = '';
        res.setEncoding('utf8');
        res.on('data', chunk => { data += chunk; });
        res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(data) }));
      });
      request.on('error', reject);
      request.end(body);
    });
    assert.equal(response.status, 200);
    assert.equal(response.body.productRecipe.productFamily, 'sauce');
    assert.equal(response.body.productRecipe.validation.status, 'balanced_draft');
    assert.equal(response.body.productRecipe.batchKg, 25);
  } finally {
    await new Promise(resolve => server.close(resolve));
    global.fetch = oldFetch;
    if (oldOpenAIKey === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = oldOpenAIKey;
  }
});

test('uses only an explicitly supplied product-design batch when recipe payload omits batch size', () => {
  const { validateProductRecipe } = require('../server');
  const recipe = {
    productFamily: 'seasoning',
    ingredients: [
      { name: 'Tuz', percent: 70 },
      { name: 'Baharat karışımı', percent: 30 }
    ],
    formulaStatus: 'draft'
  };
  assert.equal(validateProductRecipe(recipe, 'seasoning', 50).batchKg, 50);
  assert.equal(validateProductRecipe(recipe, 'seasoning', null).batchKg, null);
  assert.equal(validateProductRecipe({ ...recipe, batchKg: 0 }, 'seasoning', 50).batchKg, null);
});

test('Production and Quality project context include the complete food recipe and its validation notes', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  assert.match(html, /NİHAİ GIDA ÜRÜNÜ REÇETESİ/);
  assert.match(html, /foodRecipe\.ingredients\.forEach/);
  assert.match(html, /foodRecipe\.processSteps/);
  assert.match(html, /foodRecipe\.qualityChecks/);
  assert.match(html, /foodRecipe\.allergenNotes/);
  assert.match(html, /foodRecipe\.regulatoryNotes/);
  assert.match(html, /renderProductRecipe\(state\.sharedProject\.productRecipe, document\.getElementById\('designProductRecipe'\)\)/);
  assert.match(html, /productRecipe: state\.lastSalesProductDesignMeta\?\.recipe \|\| null/);
  assert.doesNotMatch(html,/priorSalesProject\?\.productRecipe/);
});

test('incomplete seasoning and sauce recipe payloads remain visible instead of disappearing', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  assert.match(html, /!Array\.isArray\(recipe\.ingredients\)/);
  assert.match(html, /AI henüz bileşen listesi üretmedi/);
  assert.match(html, /Bileşen listesi henüz üretilmedi; reçete needs_data durumundadır/);
});

test('live AI smoke script exercises every AI-enabled workspace mode', () => {
  const fs = require('node:fs');
  const script = fs.readFileSync(require('node:path').join(__dirname, '..', 'scripts', 'live-ai-smoke.mjs'), 'utf8');
  for (const mode of ['design', 'rnd', 'prod', 'qc', 'catalog', 'report', 'design-ph-scenarios']) {
    assert.ok(script.includes("'" + mode + "'"), 'Missing live AI smoke mode: ' + mode);
  }
  assert.match(script, /spektrofotometre/i);
  assert.match(script, /spray dryer/i);
});

test('live smoke reports configured provider names before the access-token gate', () => {
  const fs = require('node:fs');
  const script = fs.readFileSync(require('node:path').join(__dirname, '..', 'scripts', 'live-ai-smoke.mjs'), 'utf8');
  assert.match(script, /Configured AI providers:/);
  assert.match(script, /Object\.entries\(health\.providers \|\| \{\}\)/);
  assert.match(script, /AI access-token gate OK/);
});

test('live smoke script waits for the exact commit served by Render', () => {
  const fs = require('node:fs');
  const script = fs.readFileSync(require('node:path').join(__dirname, '..', 'scripts', 'live-ai-smoke.mjs'), 'utf8');
  assert.match(script, /const expectedCommit = process\.env\.GITHUB_SHA/);
  assert.match(script, /result\.data\.gitCommit === expectedCommit/);
});

test('Gemini uses the current high-reasoning Flash model by default', () => {
  const fs = require('node:fs');
  const server = fs.readFileSync(require('node:path').join(__dirname, '..', 'server.js'), 'utf8');
  assert.match(server, /process\.env\.GEMINI_MODEL \|\| 'gemini-3\.8-flash'/);
  assert.match(server, /thinkingLevel: 'HIGH'/);
  assert.match(server, /maxOutputTokens: 24576/);
  assert.doesNotMatch(server, /process\.env\.GEMINI_MODEL \|\| 'gemini-2\.5-flash'/);
});

test('only Gemini and OpenAI are supported AI providers', () => {
  const server = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'server.js'), 'utf8');
  assert.ok(server.includes("new Set(['ensemble', 'gemini', 'openai'])"));
  assert.doesNotMatch(server, /OPENROUTER_API_KEY|openrouter|GROQ_API_KEY|groq/i);
  assert.match(server, /OPENAI_API_KEY/);
  const { validateAiRequestBody } = require('../server');
  assert.equal(validateAiRequestBody({question:'test',strategy:'openrouter'}).error, 'Geçersiz AI sağlayıcı stratejisi.');
});

test('normalizes pasted Bearer prefixes and quotes from provider API keys', () => {
  const { normalizeProviderApiKey } = require('../server');
  assert.equal(normalizeProviderApiKey('Bearer sample-provider-key'), 'sample-provider-key');
  assert.equal(normalizeProviderApiKey('  "Bearer sample-provider-key"  '), 'sample-provider-key');
  assert.equal(normalizeProviderApiKey('  "sample-provider-key"  '), 'sample-provider-key');
  assert.equal(normalizeProviderApiKey(' generic-provider-key '), 'generic-provider-key');
  assert.equal(normalizeProviderApiKey('generic- provider-key'), 'generic-provider-key');
  assert.equal(normalizeProviderApiKey('generic-provider-\nkey'), 'generic-provider-key');
  assert.equal(normalizeProviderApiKey('  '), '');
});

test('food recipe prompt distinguishes incomplete formula from missing process validation data', () => {
  const fs = require('node:fs');
  const server = fs.readFileSync(require('node:path').join(__dirname, '..', 'server.js'), 'utf8');
  assert.match(server, /formulaStatus='draft' kullan/);
  assert.match(server, /sırf bu eksikler nedeniyle formulaStatus='needs_data' seçme/);
});

test('live AI smoke script wraps asynchronous work in a guarded main function', () => {
  const fs = require('node:fs');
  const script = fs.readFileSync(require('node:path').join(__dirname, '..', 'scripts', 'live-ai-smoke.mjs'), 'utf8');
  assert.match(script, /async function main\(\)/);
  assert.match(script, /main\(\)\.catch/);
});

test('live AI smoke script is standalone syntax-checkable and workflow invokes it', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const scriptPath = path.join(__dirname, '..', 'scripts', 'live-ai-smoke.mjs');
  const workflow = fs.readFileSync(path.join(__dirname, '..', '.github', 'workflows', 'live-ai-smoke.yml'), 'utf8');
  const ci = fs.readFileSync(path.join(__dirname, '..', '.github', 'workflows', 'ci.yml'), 'utf8');
  assert.ok(fs.existsSync(scriptPath));
  assert.match(workflow, /run: node scripts\/live-ai-smoke\.mjs/);
  assert.match(ci, /node --check scripts\/live-ai-smoke\.mjs/);
});

test('single-provider invalid recipe remains incomplete without a second provider call', async () => {
  const http = require('node:http');
  const { app } = require('../server');
  const oldOpenAIKey = process.env.OPENAI_API_KEY;
  const oldGeminiKey = process.env.GEMINI_API_KEY;
  const oldFetch = global.fetch;
  process.env.OPENAI_API_KEY = 'test-openai-key';
  process.env.GEMINI_API_KEY = 'test-gemini-key';
  const initialRecipe = {
    productFamily: 'seasoning',
    productName: 'Sarımsaklı kekik çeşnisi',
    batchKg: 25,
    ingredients: [
      { name: 'Sarımsak tozu', percent: 20, function: 'Aroma' },
      { name: 'Kekik', percent: 15, function: 'Baharat' },
      { name: 'Tuz', percent: 10, function: 'Tat' },
      { name: 'Maltodekstrin', percent: 30, function: 'Taşıyıcı' },
      { name: 'Şeker', percent: 15, function: 'Tat dengesi' }
    ],
    processSteps: ['Kuru karıştırma'],
    formulaStatus: 'draft'
  };
  const repairedRecipe = {
    ...initialRecipe,
    ingredients: initialRecipe.ingredients.map(row =>
      row.name === 'Maltodekstrin' ? { ...row, percent: 40 } : row
    ),
    assumptions: ['Maltodekstrin taşıyıcı oranı kütle dengesini tamamlayacak şekilde revize edildi.'],
    formulaStatus: 'draft'
  };
  let geminiCalls = 0;
  global.fetch = async url => {
    if (String(url).includes('openai.com')) {
      return {
        ok: true,
        json: async () => ({ choices: [{ message: { content: JSON.stringify({
          answer: 'İlk çeşni taslağı.',
          productDesign: { productFamily: 'seasoning', targetBatchKg: 25 },
          productRecipe: initialRecipe
        }) } }] })
      };
    }
    if (String(url).includes('generativelanguage.googleapis.com')) {
      geminiCalls++;
      return {
        ok: true,
        json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify({
          answer: 'Kütle dengesi düzeltildi.',
          productRecipe: repairedRecipe
        }) }] } }] })
      };
    }
    throw new Error('Unexpected provider URL: ' + url);
  };
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  try {
    const address = server.address();
    const body = JSON.stringify({
      question: 'Parti 25 kg sarımsaklı kekik çeşnisi reçetesi oluştur.',
      mode: 'sales',
      strategy: 'openai',
      context: {}
    });
    const result = await new Promise((resolve, reject) => {
      const request = http.request({
        hostname: '127.0.0.1',
        port: address.port,
        path: '/api/ai',
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
      }, response => {
        let data = '';
        response.setEncoding('utf8');
        response.on('data', chunk => { data += chunk; });
        response.on('end', () => resolve({ status: response.statusCode, body: JSON.parse(data) }));
      });
      request.on('error', reject);
      request.end(body);
    });
    assert.equal(result.status, 200);
    assert.equal(geminiCalls, 0);
    assert.equal(result.body.recipeCorrectionProvider, null);
    assert.deepEqual(result.body.activeProviders,['openai']);
    assert.equal(result.body.productRecipe.validation.status,'needs_data');
    assert.notEqual(result.body.productRecipe.validation.totalPercent,100);
    assert.equal(result.body.productRecipe.batchKg, 25);
  } finally {
    await new Promise(resolve => server.close(resolve));
    global.fetch = oldFetch;
    if (oldOpenAIKey === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = oldOpenAIKey;
    if (oldGeminiKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = oldGeminiKey;
  }
});

test('live smoke has no paid fallback and aborts on quota', () => {
  const fs = require('node:fs');
  const script = fs.readFileSync(require('node:path').join(__dirname, '..', 'scripts', 'live-ai-smoke.mjs'), 'utf8');
  assert.doesNotMatch(script.slice(script.indexOf('async function aiCall')), /retryable|attempt\+\+/);
  assert.match(script,/await aiCall\(selected,'Test','connection_test'\)/);
  assert.match(script, /CHEMLAB_SMOKE_PROVIDER/);
  assert.match(script, /response.status===429/);
  assert.doesNotMatch(script, /await aiCall\('openai', sauceQuestion/);
});

test('constant-time access token comparison rejects missing and incorrect tokens', () => {
  const { safeCompareAccessToken } = require('../server');
  assert.equal(safeCompareAccessToken('same-secret', 'same-secret'), true);
  assert.equal(safeCompareAccessToken('wrong-secret', 'same-secret'), false);
  assert.equal(safeCompareAccessToken('', 'same-secret'), false);
  assert.equal(safeCompareAccessToken('longer-secret', 'same-secret'), false);
});

test('configured access token protects AI API and accepts a valid Bearer token', async () => {
  const http = require('node:http');
  const { app } = require('../server');
  const oldAccessToken = process.env.CHEMLAB_ACCESS_TOKEN;
  const oldOpenAIKey = process.env.OPENAI_API_KEY;
  const oldFetch = global.fetch;
  process.env.CHEMLAB_ACCESS_TOKEN = 'test-access-token';
  process.env.OPENAI_API_KEY = 'test-openai-key';
  global.fetch = async () => ({
    ok: true,
    json: async () => ({ choices: [{ message: { content: JSON.stringify({ answer: 'Yetkili test yanıtı.' }) } }] })
  });
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  try {
    const address = server.address();
    const body = JSON.stringify({ question: 'Kısa test', mode: 'general', strategy: 'openai', context: {} });
    const send = authorization => new Promise((resolve, reject) => {
      const headers = { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) };
      if (authorization) headers.Authorization = authorization;
      const request = http.request({ hostname: '127.0.0.1', port: address.port, path: '/api/ai', method: 'POST', headers }, response => {
        let data = '';
        response.setEncoding('utf8');
        response.on('data', chunk => { data += chunk; });
        response.on('end', () => resolve({ status: response.statusCode, body: JSON.parse(data) }));
      });
      request.on('error', reject);
      request.end(body);
    });
    const denied = await send(null);
    assert.equal(denied.status, 401);
    const allowed = await send('Bearer test-access-token');
    assert.equal(allowed.status, 200);
    assert.equal(allowed.body.ok, true);
  } finally {
    await new Promise(resolve => server.close(resolve));
    global.fetch = oldFetch;
    if (oldAccessToken === undefined) delete process.env.CHEMLAB_ACCESS_TOKEN;
    else process.env.CHEMLAB_ACCESS_TOKEN = oldAccessToken;
    if (oldOpenAIKey === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = oldOpenAIKey;
  }
});

test('health status warns when an AI access token is required but not stored in the browser', () => {
  const fs = require('node:fs');
  const server = fs.readFileSync(require('node:path').join(__dirname, '..', 'server.js'), 'utf8');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  assert.match(server, /authRequired: Boolean\(String\(process\.env\.CHEMLAB_ACCESS_TOKEN/);
  assert.match(html, /const accessTokenMissing = Boolean\(data\.authRequired\)/);
  assert.match(html, /AI erişim anahtarı gerekli \(API Ayarı\)/);
});

test('API settings provide a live AI connection test without exposing the access token', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  assert.match(html, /id="btnTestAiConnection"/);
  assert.match(html, /id="apiConnectionTestResult"/);
  const fn = html.match(/async function testAiConnection\(\) \{[\s\S]*?\n  \}/)?.[0] || '';
  assert.match(fn, /fetch\(base \+ '\/api\/ai'/);
  assert.match(fn, /Authorization/);
  assert.match(fn, /data\.activeProviders/);
  assert.doesNotMatch(fn, /console\.(log|error).*token/i);
});

test('browser sends the stored AI access token and exposes a password field in settings', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  assert.match(html, /id="apiAccessToken" class="input" type="password"/);
  assert.match(html, /requestHeaders\.Authorization = 'Bearer ' \+ requestAccessToken/);
  assert.match(html, /safeStorage\.set\('chemlab_access_token'/);
});

test('live smoke workflow uses optional repository secret and verifies API auth when absent', () => {
  const fs = require('node:fs');
  const script = fs.readFileSync(require('node:path').join(__dirname, '..', 'scripts', 'live-ai-smoke.mjs'), 'utf8');
  const workflow = fs.readFileSync(require('node:path').join(__dirname, '..', '.github', 'workflows', 'live-ai-smoke.yml'), 'utf8');
  assert.match(workflow, /CHEMLAB_ACCESS_TOKEN: \$\{\{ secrets\.CHEMLAB_ACCESS_TOKEN \}\}/);
  assert.match(script, /authProbe\.response\.status !== 401/);
  assert.match(script, /Authorization: 'Bearer ' \+ process\.env\.CHEMLAB_ACCESS_TOKEN/);
  assert.match(workflow, /cancel-in-progress: true/);
});


test('dedicated Food Products tab creates seasoning and sauce recipes and transfers them to Production', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  assert.match(html, /data-tab="food"/);
  assert.match(html, /id="tab-food"/);
  assert.match(html, /id="foodProductFamily"/);
  assert.match(html, /id="foodProductBrief"/);
  assert.match(html, /id="btnRunFoodProductAi"/);
  assert.match(html, /id="btnFoodProductToProcess"/);
  assert.match(html, /query3AiSystem\(question, 'food'/);
  assert.match(html, /source: 'food-product'/);
  assert.match(html, /mode === 'food' \? document\.getElementById\('foodProductRecipe'\)/);
});



test('Live AI smoke script exercises the dedicated Food Products tab mode', () => {
  const fs = require('node:fs');
  const script = fs.readFileSync(require('node:path').join(__dirname, '..', 'scripts', 'live-ai-smoke.mjs'), 'utf8');
  assert.match(script, /'food',\s*\{ sales: \{\}, rnd: \{\}, design: \{ family: 'seasoning', batchKg: 100 \}/);
  assert.match(script, /Dedicated Food Products tab live recipe OK/);
});

test('Food Products projects remain visible in Production and Quality context panels', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  assert.match(html, /\['sales-ai','sales-ai-alternative','product-design','food-product','production','extraction'\]/);
  assert.match(html, /\['sales-ai','sales-ai-alternative','product-design','food-product'\]/);
});


test('enterprise report includes active food product recipes and botanical extraction plans', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const report = html.match(/function renderFullReport\(\) \{[\s\S]*?\n  \}/)?.[0] || '';
  assert.match(report, /projectRecipe\.ingredients/);
  assert.match(report, /Nihai çeşni \/ sos ürün reçetesi/);
  assert.match(report, /Bitkisel ekstraksiyon hattı tasarımı/);
  assert.match(report, /extractionPlan\.unitOperations/);
  assert.match(html, /9\. Pigment &amp; Mevzuat/);
});

test('botanical extraction workspace is wired to AI, mass balance, process and QC handoff', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const server = fs.readFileSync(require('node:path').join(__dirname, '..', 'server.js'), 'utf8');
  assert.match(html, /data-tab="extract"/);
  assert.match(html, /id="tab-extract"/);
  assert.match(html, /id="exRawMaterial"/);
  assert.match(html, /id="exSolvent"/);
  assert.match(html, /id="exRawKg"/);
  assert.match(html, /function calcExtractionMassBalance\(\)/);
  assert.match(html, /function runExtractionAi\(\)/);
  assert.match(html, /query3AiSystem\(question, 'extraction'/);
  assert.match(html, /applyExtractionToProcess/);
  assert.match(html, /applyExtractionToQc/);
  assert.match(html, /renderExtractionPlan\(result\.extractionPlan \|\| null\)/);
  assert.match(server, /"extractionPlan": \{/);
  assert.match(server, /mode === 'extraction' \?/);
  assert.match(server, /Aktif Mod extraction ise extractionPlan alanını mutlaka doldur/);
});

test('structured AI extraction plan is preserved by provider response normalization', () => {
  const fs = require('node:fs');
  const server = fs.readFileSync(require('node:path').join(__dirname, '..', 'server.js'), 'utf8');
  assert.match(server, /extractionPlan: nested\.extractionPlan && typeof nested\.extractionPlan === 'object'/);
  assert.match(server, /const extractionPlan = mode === 'extraction'/);
  assert.match(server, /extractionPlan,/);
});


test('live AI smoke script exercises the structured botanical extraction mode', () => {
  const fs = require('node:fs');
  const script = fs.readFileSync(require('node:path').join(__dirname, '..', 'scripts', 'live-ai-smoke.mjs'), 'utf8');
  assert.match(script, /\['extraction', 'Bitkisel ekstraksiyon hattı/);
  assert.match(script, /extraction\.extractionPlan/);
  assert.match(script, /Botanical extraction structured plan OK/);
});


test('AI provider JSON parser preserves the structured botanical extraction plan', () => {
  const { extractStructuredResponse } = require('../server');
  const expected = {
    rawMaterial: 'Siyah havuç kökü',
    targetExtract: 'Antosiyanin',
    unitOperations: ['Yıkama', 'Kesme', 'Ekstraksiyon', 'Filtrasyon'],
    criticalControls: ['pH', 'Sıcaklık', 'Solvent kalıntısı'],
    qualityTests: ['Toplam antosiyanin', 'Nem'],
    solventRecovery: { approach: 'Vakum distilasyon', measurements: ['Giriş/çıkış solvent kütlesi'] },
    yieldStatus: 'pilot_data_required'
  };
  const parsed = extractStructuredResponse(JSON.stringify({ answer: 'Hat taslağı.', extractionPlan: expected }));
  assert.deepEqual(parsed.extractionPlan, expected);
});


test('only server environment variables configure Gemini and OpenAI providers', () => {
  const { getProviderStatus } = require('../server');
  const previous = { gemini: process.env.GEMINI_API_KEY, openai: process.env.OPENAI_API_KEY };
  process.env.GEMINI_API_KEY = 'test-gemini-key';
  process.env.OPENAI_API_KEY = 'test-openai-key';
  try {
    const status = getProviderStatus();
    assert.deepEqual(status,{gemini:true,openai:true});
    assert.equal(JSON.stringify(status).includes('test-gemini-key'),false);
  } finally {
    if (previous.gemini === undefined) delete process.env.GEMINI_API_KEY; else process.env.GEMINI_API_KEY = previous.gemini;
    if (previous.openai === undefined) delete process.env.OPENAI_API_KEY; else process.env.OPENAI_API_KEY = previous.openai;
  }
});

test('structured recipe response retains three alternatives and ingredient substitutions', () => {
  const { extractStructuredResponse, validateProductRecipe } = require('../server');
  const parsed=extractStructuredResponse(JSON.stringify({answer:'Üç alternatif.',productRecipes:[
    {productFamily:'seasoning',productName:'Ekonomik',variant:'Ekonomik',ingredients:[{name:'Tuz',percent:100,function:'Tat'}],ingredientAlternatives:[{ingredient:'Taşıyıcı',alternatives:['Maltodekstrin','Pirinç unu'],tradeoffs:'Akış ve etiket hedefi'}]},
    {productFamily:'seasoning',productName:'Performans',variant:'Yüksek performans',ingredients:[{name:'Baharat',percent:100,function:'Aroma'}]},
    {productFamily:'sauce',productName:'Clean label',variant:'Temiz etiket',ingredients:[{name:'Su',percent:100,function:'Baz'}]}
  ]}));
  assert.equal(parsed.productRecipes.length,3);
  const recipe=validateProductRecipe(parsed.productRecipes[0],'seasoning',100);
  assert.equal(recipe.variant,'Ekonomik');
  assert.equal(recipe.ingredientAlternatives[0].alternatives[1],'Pirinç unu');
});

test('extraction validation requires alternatives, mass balance, equipment basis and pilot plan', () => {
  const { validateExtractionPlan } = require('../server');
  const review=validateExtractionPlan({
    rawMaterial:'Siyah havuç kökü',targetExtract:'Antosiyanin',solventSystem:'Su/etanol',
    processAlternatives:[{name:'Su ekstraksiyonu'}],massBalance:{knownInputs:['Kuru hammadde']},
    equipmentBasis:[{unit:'Karıştırmalı tank'}],pilotPlan:['Laboratuvar taraması'],
    extractionStages:['Ekstraksiyon'],unitOperations:['Filtrasyon'],criticalControls:['pH'],
    qualityTests:['Toplam antosiyanin'],safetyEnvironment:['ATEX'],regulatoryNotes:['Pazar kontrolü'],
    assumptions:['Pilot gerekli'],yieldStatus:'pilot_data_required'
  });
  assert.equal(review.status,'structured_review');
  assert.equal(review.issues.length,0);
});

test('universal workspace supports editable technical constraints, auto-fill and rollback', () => {
  const fs=require('node:fs');
  const html=fs.readFileSync(require('node:path').join(__dirname,'..','public','index.html'),'utf8');
  for(const id of ['universalProduct','universalMatrix','universalBaseNotes','universalSolubilityNotes','universalUndertone','universalPhMin','universalPhMax','universalDose','universalEquipment','universalCustomer','universalDietary','universalAllergens','universalCost','universalLabel'])assert.match(html,new RegExp('id="'+id+'"'));
  assert.match(html,/applyAiSuggestionsToUniversal/);
  assert.match(html,/commitUniversalWorkspaceRevision/);
  assert.match(html,/rollbackWorkspaceRevision/);
});

test('browser never stores or sends provider keys and extraction R&D transfer uses product targets, not raw-material batch', () => {
  const fs=require('node:fs');
  const html=fs.readFileSync(require('node:path').join(__dirname,'..','public','index.html'),'utf8');
  for(const id of ['apiKeyGemini','apiKeyOpenAI'])assert.doesNotMatch(html,new RegExp('id="'+id+'"'));
  assert.doesNotMatch(html,/X-ChemLab-Provider-Keys/);
  assert.match(html,/id="btnSalesToProductDesk"/);
  assert.match(html,/id="btnSalesToFormulation"/);
  assert.match(html,/id="btnSalesToProcess"/);
  assert.match(html,/id="btnSalesToQc"/);
  assert.match(html,/btnExtractionToRnd/);
  assert.match(html,/function applyExtractionToRnd/);
  assert.match(html,/recordWorkspaceRevision\('Ekstraksiyon → Ar-Ge'\)/);
});

test('AI referee and structured recipe/extraction audit are returned by the API layer', () => {
  const fs=require('node:fs');
  const server=fs.readFileSync(require('node:path').join(__dirname,'..','server.js'),'utf8');
  assert.match(server,/aiReviewer/);
  assert.match(server,/productRecipes/);
  assert.match(server,/validateExtractionPlan/);
  assert.match(server,/compareAssessments/);
});


test('water-reconstituted powder drinks block standard oil-soluble yellow pigments', () => {
  const result = reviewAlternative({
    primaryKey: 'curcumin', secondaryKey: 'none',
    solubilityForm: 'oil_soluble', phaseSystem: 'powder',
    dosePct: null, formula: [{ ingredient: 'Kurkumin', percent: 100 }]
  }, { sales: { app: 'powder', reconstitutionMatrix: 'beverage', phKnown: false, tempKnown: false } }, 'Limon aromalı toz içecek karışımı');
  assert.equal(result.status, 'blocked');
  assert.ok(result.blockers.some(item => /toz içecekte standart lipofilik/.test(item)));
});

test('beverage powder is a supported final-food recipe family with mass-balance validation', () => {
  const valid = validateProductRecipe({
    productFamily: 'beverage_powder',
    productName: 'Limonlu toz içecek',
    ingredients: [
      { name: 'Şeker', percent: 80, function: 'Tatlılık' },
      { name: 'Maltodekstrin', percent: 15, function: 'Taşıyıcı' },
      { name: 'Sitrik asit', percent: 4, function: 'Asitlik' },
      { name: 'Aroma ve renk premiksi', percent: 1, function: 'Aroma/renk' }
    ],
    formulaStatus: 'draft'
  }, 'beverage_powder');
  assert.equal(valid.productFamily, 'beverage_powder');
  assert.equal(valid.validation.status, 'balanced_draft');
  assert.equal(valid.validation.totalPercent, 100);
  const invalid = validateProductRecipe({
    productFamily: 'beverage_powder',
    ingredients: [{ name: 'Şeker', percent: 70, function: 'Tatlılık' }],
    formulaStatus: 'draft'
  }, 'beverage_powder');
  assert.equal(invalid.validation.status, 'needs_data');
});

test('sales brief parser identifies powdered beverage form before generic beverage and clears unknown pH/temperature', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const start = html.indexOf('function parseSalesSmartNote(sourceText)');
  const end = html.indexOf('// ---------- R&D ENGINE', start);
  const parser = html.slice(start, end);
  assert.match(parser, /const isDryBeverageMix/);
  assert.match(parser, /if \(isDryBeverageMix\) \{ s\.app = 'powder'/);
  assert.match(parser, /ph: null, phKnown: false, temp: null, tempKnown: false/);
  assert.match(html, /reconstitutionMatrix: 'unknown'/);
});

test('sales local fallback creates a structured powdered beverage project and refuses invented formula percentages', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const start = html.indexOf('function buildLocalExpertResponse');
  const end = html.indexOf('function canonicalSalesFamily', start);
  const fallback = html.slice(start, end);
  assert.match(fallback, /productFamily: 'beverage_powder'/);
  assert.match(fallback, /targetForm: 'dry_blend'/);
  assert.match(fallback, /productRecipe/);
  assert.match(fallback, /percent: null/);
  assert.match(fallback, /Riboflavin \(E101\)/);
  assert.match(fallback, /Aspir Sarısı/);
  assert.match(html, /familyIsFood = \['beverage_powder','seasoning','sauce'\]/);
  assert.match(html, /renderProductRecipe\(state\.sharedProject\.productRecipe, document\.getElementById\('foodProductRecipe'\)/);
});

test('document root and tab panels allow full-page vertical scrolling on mobile', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const css = html.slice(html.indexOf('/* CHEMLAB PRO — accessible dark laboratory UI'), html.indexOf('</style>'));
  assert.match(css, /html \{[^}]*overflow-y:auto!important/);
  assert.match(css, /body \{[^}]*overflow-y:visible!important/);
  assert.match(css, /\.tab-panel[^}]*overflow:visible!important/);
  assert.match(css, /touch-action:pan-y/);
  assert.doesNotMatch(css, /body\s*\{[^}]*overflow-y:hidden/);
});



test('local Sales fallback routes seasoning and sauce to their own food-recipe family, never to pigment alternatives', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const start = html.indexOf('function buildLocalExpertResponse');
  const end = html.indexOf('function canonicalSalesFamily', start);
  const fallback = html.slice(start, end);
  assert.match(fallback, /const isSeasoningBrief/);
  assert.match(fallback, /const isSauceBrief/);
  assert.match(fallback, /productFamily: family/);
  assert.match(fallback, /family === 'seasoning' \? 'dry_blend' : 'auto'/);
  assert.match(fallback, /productFamily: family/);
  assert.match(fallback, /Teknik ön reçete şablonu/);
  assert.match(fallback, /alternatives: \[\]/);
});

test('manual Sales color selection is retained as an explicit customer choice', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  assert.match(html, /s\.mainColor = mc\.name;[\s\S]*?s\.colorKnown = true/);
});

test('primary navigation follows product recommendation, formulation, process and quality order', () => {
  const fs=require('node:fs');
  const html=fs.readFileSync(require('node:path').join(__dirname,'..','public','index.html'),'utf8');
  const nav=html.slice(html.indexOf('<nav class="nav-tabs"'),html.indexOf('</nav>'));
  const order=[...nav.matchAll(/data-tab="([^"]+)"/g)].map(x=>x[1]);
  assert.deepEqual(order.slice(0,5),['dashboard','sales','rnd','prod','qc']);
  assert.match(html,/id="tab-dashboard"/);
  assert.match(html,/function renderDashboard\(\)/);
  assert.match(html,/data-dashboard-tab="sales"/);
  assert.ok(html.indexOf('id="salesAiQuery"') < html.indexOf('id="universalWorkspace"'));
  assert.ok(html.indexOf('id="salesAiQuery"') < html.indexOf('class="grid-sales"'));
  for(const id of ['btnSalesToProductDesk','btnSalesToFormulation','btnSalesToProcess','btnSalesToQc'])assert.match(html,new RegExp('id="'+id+'"'));
  assert.match(html,/activePanel\.scrollIntoView/);
});

test('Dashboard loads only access-token-protected server usage and discloses process-memory limits', () => {
  const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'..','public','index.html'),'utf8');
  const server=require('node:fs').readFileSync(require('node:path').join(__dirname,'..','server.js'),'utf8');
  assert.match(server,/app\.get\('\/api\/ai\/usage', requireAiAccessToken/);
  assert.match(server,/scope:'process_memory'/);
  assert.match(html,/fetch\(base \+ '\/api\/ai\/usage'[\s\S]*?Authorization:'Bearer ' \+ accessToken/);
  assert.match(html,/if \(base && strategy !== 'local' && requestAccessToken\)[\s\S]*?fetch\(base \+ '\/api\/ai\/usage'/);
  assert.match(html,/Sayaçlar süreç belleğindedir ve yeniden başlatmada sıfırlanır/);
  assert.match(html,/kalan sağlayıcı kotası doğrulanamaz/);
  assert.match(html,/if \(!base\) \{[\s\S]*?state\.aiUsage = null/);
  assert.match(html,/catch \(error\) \{[\s\S]*?state\.aiUsage = null/);
});

test('food safety evidence board saves locally, validates fields and stays out of AI context', () => {
  const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'..','public','index.html'),'utf8');
  const promptBlock=html.match(/const qualityEvidencePrompts = (\[[\s\S]*?\n  \]);/);
  const statusBlock=html.match(/const qualityEvidenceStatuses = (\{[^\n]+\});/);
  const dateBlock=html.match(/function isValidQualityEvidenceDate\(value\) \{[\s\S]*?\n  \}/);
  const readBlock=html.match(/function readQualityEvidenceBoard\(\) \{[\s\S]*?\n  \}/);
  const saveBlock=html.match(/function saveQualityEvidenceField\(id, field, value\) \{[\s\S]*?\n  \}/);
  assert.ok(promptBlock&&statusBlock&&dateBlock&&readBlock&&saveBlock);
  const prompts=new Function('return '+promptBlock[1])();
  const statuses=new Function('return '+statusBlock[1])();
  const validDate=new Function(dateBlock[0]+'; return isValidQualityEvidenceDate;')();
  const storage={value:JSON.stringify({standard:'invalid',records:{hazard:{status:'forged',owner:'A'.repeat(120),dueDate:'not-a-date',note:'N'.repeat(900)}}}),get(){return this.value;},set(_key,value){this.value=value;return true;}};
  const read=new Function('safeStorage','qualityEvidencePrompts','qualityEvidenceStatuses','isValidQualityEvidenceDate',readBlock[0]+'; return readQualityEvidenceBoard;')(storage,prompts,statuses,validDate);
  const save=new Function('safeStorage','qualityEvidencePrompts','qualityEvidenceStatuses','readQualityEvidenceBoard','isValidQualityEvidenceDate',saveBlock[0]+'; return saveQualityEvidenceField;')(storage,prompts,statuses,read,validDate);
  const sanitized=read();
  assert.equal(prompts.length,12);
  assert.equal(sanitized.standard,'brcgs_issue9');
  assert.equal(sanitized.records.hazard.status,'not_reviewed');
  assert.equal(sanitized.records.hazard.owner.length,100);
  assert.equal(sanitized.records.hazard.dueDate,'');
  assert.equal(sanitized.records.hazard.note.length,600);
  assert.equal(save('hazard','status','evidence_ready'),true);
  assert.equal(save('unknown','status','evidence_ready'),false);
  assert.equal(save('hazard','status','approved'),false);
  assert.equal(save('hazard','dueDate','2026-02-31'),false);
  assert.equal(save('hazard','dueDate','2026-02-28'),true);
  assert.match(html,/BRCGS Food Safety Issue 9/);
  assert.match(html,/ISO 22000:2018 \+ Amd 1:2024/);
  assert.match(html,/standart uygunluğu veya belgelendirme onayı anlamına gelmez/);
  const context=html.slice(html.indexOf('const context={',html.indexOf('async function query3AiSystem')),html.indexOf('\n    };',html.indexOf('const context={',html.indexOf('async function query3AiSystem'))));
  assert.doesNotMatch(context,/qualityEvidence/);
  assert.match(html,/function downloadQualityEvidenceBoard\(\)/);
});


test('universal product desk supports the AI dry-blend form and sales handoff navigation', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const html = fs.readFileSync(path.join(__dirname, '../public/index.html'), 'utf8');
  const universalForm = html.match(/<select id="universalForm"[\s\S]*?<\/select>/);
  assert.ok(universalForm, 'universal target form selector must exist');
  assert.match(universalForm[0], /<option value="dry_blend">/);
  assert.match(html, /function applySalesToProductDesk\(\)[\s\S]*?universalForm: d\.targetForm/);
  assert.match(html, /function goSalesProjectTo\(tabId\)[\s\S]*?switchTab\(tabId\)/);
  assert.match(html, /btnSalesToFormulation'[\s\S]*?goSalesProjectTo\('rnd'\)/);
  assert.match(html, /btnSalesToProcess'[\s\S]*?goSalesProjectTo\('prod'\)/);
  assert.match(html, /btnSalesToQc'[\s\S]*?goSalesProjectTo\('qc'\)/);
});


test('only Gemini and OpenAI are supported AI providers; Groq and OpenRouter are removed', () => {
  const fs=require('node:fs');
  const server=fs.readFileSync(require('node:path').join(__dirname,'..','server.js'),'utf8');
  const html=fs.readFileSync(require('node:path').join(__dirname,'..','public','index.html'),'utf8');
  const smoke=fs.readFileSync(require('node:path').join(__dirname,'..','scripts','live-ai-smoke.mjs'),'utf8');
  assert.ok(server.includes("new Set(['ensemble', 'gemini', 'openai'])"));
  assert.doesNotMatch(server,/groq|openrouter/i);
  assert.doesNotMatch(html,/groq|openrouter|apiKeyGroq|dotGroq/i);
  assert.doesNotMatch(html,/claude/i);
  assert.match(html,/id="dotOpenAI"/);
  assert.ok(smoke.includes("const providers = ['openai', 'gemini']"));
  assert.doesNotMatch(smoke,/groq|openrouter/i);
});


test('Sales handoffs preserve the requested destination and show food recipes inside Formulation', () => {
  const fs=require('node:fs');
  const html=fs.readFileSync(require('node:path').join(__dirname,'..','public','index.html'),'utf8');
  assert.ok(html.includes('function applySalesProductDesign(navigate = true)'));
  assert.ok(html.includes('state.lastSalesProductDesignMeta?.request!==salesRequestKey()'));
  for(const target of ['ProductDesk','Formulation','Process','Qc']){
    const id='btnSalesTo'+target;
    assert.equal(html.split("getElementById('"+id+"').addEventListener('click'").length,2);
    assert.ok(!html.includes("getElementById('"+id+"').onclick"));
  }
  const handoff=html.slice(html.indexOf('function goSalesProjectTo'),html.indexOf('function renderProductRecipe'));
  assert.doesNotMatch(handoff,/tabId === 'rnd'.*tabId = 'food'/);
  assert.ok(html.includes('id="rndFoodRecipeCard"'));
  assert.ok(html.includes("renderProductRecipe(project.productRecipe, document.getElementById('rndFoodProductRecipe'), 'food')"));
  assert.ok(html.includes("switchTab('rnd');\n              showToast('Seçilen ürün ve reçete Formülasyon sekmesine aktarıldı.')"));
});


test('server AI provider keys never bypass the access-token gate', () => {
  const fs=require('node:fs');
  const server=fs.readFileSync(require('node:path').join(__dirname,'..','server.js'),'utf8');
  const auth=server.slice(server.indexOf('function requireAiAccessToken'),server.indexOf('function createFixedWindowRateLimiter'));
  assert.doesNotMatch(auth,/getProviderKeysFromRequest|providerKeys\./);
  assert.ok(auth.includes('safeCompareAccessToken(supplied, expected)'));
  const html=fs.readFileSync(require('node:path').join(__dirname,'..','public','index.html'),'utf8');
  assert.match(html,/AI sağlayıcı anahtarları yalnızca sunucunun ortam değişkenlerinde saklanır/);
});


test('Sales AI builds a transferable product design from a structured colorant alternative when design JSON is absent', () => {
  const fs=require('node:fs');
  const html=fs.readFileSync(require('node:path').join(__dirname,'..','public','index.html'),'utf8');
  const start=html.indexOf("if (mode === 'sales' && !result.productDesign)");
  const end=html.indexOf("if (result.productDesign || result.productRecipe",start);
  const fallback=html.slice(start,end);
  assert.ok(fallback.includes('.find(item => item && item.primaryKey)'));
  assert.ok(fallback.includes("productFamily: /seasoning|sauce|beverage_powder/.test(family) ? family : 'colorant'"));
  assert.ok(fallback.includes("targetSolubility: String(candidate.solubilityForm || 'needs_validation')"));
  assert.ok(fallback.includes("feasibility: candidate.technicalReview?.status === 'blocked' ? 'not_recommended' : 'conditional'"));
});


test('AI connection status counts only the two supported providers', () => {
  const fs=require('node:fs');
  const html=fs.readFileSync(require('node:path').join(__dirname,'..','public','index.html'),'utf8');
  assert.ok(html.includes("activeCount + '/2 AI sağlayıcısı tanımlı'"));
  assert.ok(!html.includes("activeCount + '/3 AI sağlayıcısı tanımlı'"));
});

test('ingredient and technology library accumulates records across AI requests', () => {
  const html = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  assert.match(html, /const combined = \[\.\.\.incoming, \.\.\.state\.ingredientKnowledge\]/);
  assert.match(html, /chemlab_ingredient_knowledge_v1/);
  assert.match(html, /slice\(0,100\)/);
  assert.match(html, /Önceki AI analizlerinden biriken teknik hammadde kayıtları/);
  assert.match(html, /function renderInlineIngredientKnowledge\(anchor, items\)/);
  assert.match(html, /renderInlineIngredientKnowledge\(outEl, result\.ingredientKnowledge\)/);
});

test('AI source citations are validated against retrieved official and literature IDs', () => {
  const server = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'server.js'), 'utf8');
  assert.match(server, /const allowedSourceIds = new Set/);
  assert.match(server, /sourceCitationAudit/);
  assert.match(server, /sourceCitations,/);
});

test('saved formulation library supports bounded JSON backup and safe merge or confirmed replacement', () => {
  const html = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  for (const id of ['btnExportRecipeBackup', 'btnImportRecipeBackup', 'recipeBackupFile', 'recipeBackupMode']) assert.match(html, new RegExp('id="' + id + '"'));
  assert.match(html, /function downloadRecipeBackup\(\)/);
  assert.match(html, /async function importRecipeBackup\(file\)/);
  assert.match(html, /file\.size > 5 \* 1024 \* 1024/);
  assert.match(html, /backup\.schemaVersion !== 1/);
  assert.match(html, /backup\.recipes\.length > 100/);
  assert.match(html, /const current = readSavedRecipeList\(\)/);
  assert.match(html, /if \(mode === 'replace'\)[\s\S]*?confirm\(/);
  assert.match(html, /tarayıcı depolaması yazma işlemini reddetti/i);
});

test('recipe saves form a visible revision chain without overwriting prior snapshots', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const match = html.match(/function createRecipeRevision\([\s\S]*?\n  \}/);
  assert.ok(match, 'recipe revision helper must exist');
  const create = new Function('return (' + match[0] + ');')();
  const first = create([], { title:'Siyah havuç (improve_existing)', mode:'improve_existing', data:{ dose:1 } }, () => 'rev-1');
  const second = create(first.list, { title:'Siyah havuç (improve_existing)', mode:'improve_existing', data:{ dose:2 } }, () => 'rev-2');
  assert.equal(first.record.version, 1);
  assert.equal(second.record.version, 2);
  assert.equal(second.record.previousRevisionId, 'rev-1');
  assert.equal(second.list.length, 2);
  assert.equal(second.list[1].data.dose, 1);
  assert.match(html, /Rev\. v\$\{Number\.isInteger\(item\.version\)\?item\.version:1\}/);
  assert.match(html, /Tarayıcı depolaması reçete revizyonunu kaydedemedi/);
});

test('editable raw-material library keeps commercial forms distinct and sends only selected technical fields', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  for (const id of ['rawMaterialName', 'rawMaterialForm', 'rawMaterialDryMatter', 'rawMaterialActive', 'rawMaterialStrength', 'rawMaterialSolubility', 'rawMaterialPhMin', 'rawMaterialPhMax']) {
    assert.match(html, new RegExp(`id="${id}"`));
  }
  assert.match(html, /commercialForm:rawMaterialFormLabels\[item\.commercialForm\]/);
  assert.match(html, /selectedRawMaterialIds\(\).*slice\(0,8\)/);
  assert.match(html, /materials:selectedRawMaterialContext\(\)/);
  assert.match(html, /Kayıtlar bu tarayıcıda kalır/);
  assert.match(html, /Teknik notlara müşteri, tedarikçi, fiyat veya gizli reçete bilgisi yazmayın/);
  assert.match(html, /Siyah havuç sıvı konsantresi/);
  assert.match(html, /100000 CU \(başlangıç referansı; metot doğrulanmalı\)/);
});

test('raw-material records reject invalid percentages and pH ranges before saving', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const start = html.indexOf('function saveRawMaterial()');
  const end = html.indexOf('function deleteRawMaterial', start);
  const save = html.slice(start, end);
  assert.match(save, /n>=0&&n<=100/);
  assert.match(save, /phMin<0\|\|phMin>14/);
  assert.match(save, /phMax<0\|\|phMax>14/);
  assert.match(save, /phMin>phMax/);
  assert.match(save, /state\.rawMaterials\.length>=500/);
});

test('local purchase prices are private and never copied into AI request context', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const start = html.indexOf('const context={', html.indexOf('async function query3AiSystem'));
  const end = html.indexOf('\n    };', start);
  const context = html.slice(start, end);
  assert.match(html, /function saveUnitPrice\(row,rawValue\)/);
  assert.match(html, /chemlab_private_unit_prices_v1/);
  assert.doesNotMatch(context, /unitPrices|private_unit_prices/);
  assert.match(html, /price: null\s*\n\s*\}\)\);/);
});
