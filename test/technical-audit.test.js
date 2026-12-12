const test = require('node:test');
const assert = require('node:assert/strict');
const { reviewAlternative, auditNarrativeAnswer } = require('../server');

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
    mainColor: 'Kırmızı', ph: 5.2, temp: 80,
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
});


test('flags pigment-specific pH and heat screening excursions for AI alternatives', () => {
  const phResult = reviewAlternative({
    primaryKey: 'phycocyanin', secondaryKey: 'none',
    solubilityForm: 'water_soluble', phaseSystem: 'aqueous',
    dosePct: 0.1, formula: [{ ingredient: 'Fikosiyanin preparatı', percent: 100 }]
  }, { sales: { app: 'cloudy_bev', ph: 3.2, temp: 25 } }, 'Mavi içecek');
  assert.equal(phResult.status, 'review');
  assert.ok(phResult.warnings.some(x => x.includes('Fikosiyanin') && x.includes('pH')));

  const heatResult = reviewAlternative({
    primaryKey: 'betalain', secondaryKey: 'none',
    solubilityForm: 'water_soluble', phaseSystem: 'aqueous',
    dosePct: 0.1, formula: [{ ingredient: 'Pancar preparatı', percent: 100 }]
  }, { sales: { app: 'cloudy_bev', ph: 5.0, temp: 90 } }, 'Isıl işlem gören içecek');
  assert.equal(heatResult.status, 'review');
  assert.ok(heatResult.warnings.some(x => x.includes('Betalain') && x.includes('sıcaklığı')));
});
