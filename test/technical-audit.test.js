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
