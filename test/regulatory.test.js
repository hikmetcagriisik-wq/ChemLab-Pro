const test = require('node:test');
const assert = require('node:assert/strict');
const {
  regulatoryHtmlToText,
  extractRegulatoryExcerpts,
  REGULATORY_REFERENCE_PACK,
  REGULATORY_HTML_SOURCES,
  extractStructuredResponse,
  auditNarrativeAnswer
} = require('../server');

test('official HTML is converted to readable text without scripts', () => {
  const text = regulatoryHtmlToText('<h1>Gıda Katkı</h1><script>secret()</script><p>E 163 &amp; antosiyanin</p>');
  assert.match(text, /Gıda Katkı/);
  assert.match(text, /E 163 & antosiyanin/);
  assert.doesNotMatch(text, /secret/);
});

test('black carrot query retrieves the E163 section excerpt', () => {
  const source = 'Ek II renklendiriciler. E 163 Antosiyaninler için ilgili gıda kategorisi ve kullanım koşulları. Bu katkının kullanım şartları ilgili gıda kategorisinde maksimum seviye ve ürün bileşimi dikkate alınarak değerlendirilmelidir. Tedarikçi preparatı ve spesifikasyonları ayrıca incelenmelidir.';
  const excerpts = extractRegulatoryExcerpts(source, 'berrak içecek siyah havuç black carrot', 'TR-TGK-ADDITIVES-2023');
  assert.ok(excerpts.length > 0);
  assert.match(excerpts.join(' '), /E 163/);
});

test('official reference pack separates Türkiye, EU and extraction-solvent law', () => {
  const ids = new Set(REGULATORY_REFERENCE_PACK.map(item => item.id));
  assert.ok(ids.has('TR-TGK-FLAVOURS-2026'));
  assert.ok(ids.has('TR-TGK-EXTRACTION-2013-45-BASE'));
  assert.ok(ids.has('TR-TGK-EXTRACTION-2013-45-2018-11'));
  assert.ok(ids.has('EU-1333-2008-2026-08'));
  assert.ok(ids.has('EU-2009-32-EC'));
  assert.ok(ids.has('EU-231-2012-SPECS-2026-08'));
  assert.ok(ids.has('EU-1334-2008-FLAVOURS-2026-02'));
  assert.ok(ids.has('TR-TGK-MICROBIOLOGICAL-2025'));
  assert.ok(ids.has('TR-TGK-CONTAMINANTS-2023'));
  assert.ok(ids.has('TR-TGK-LABEL-2017'));
  assert.ok(ids.has('TR-TGK-PESTICIDES-2025-11'));
  assert.equal(REGULATORY_HTML_SOURCES.length, 13);
  assert.ok(REGULATORY_HTML_SOURCES.some(item => item.id === 'TR-TGK-MICROBIOLOGICAL-2025'));
  const flavour = REGULATORY_REFERENCE_PACK.find(item => item.id === 'TR-TGK-FLAVOURS-2026');
  assert.match(flavour.scope, /2026-12-31/);
  assert.ok(flavour.staticExcerpts.some(line => line.includes('FL 04.029') && line.includes('FL 15.131')));
  assert.ok(flavour.staticExcerpts.some(line => line.includes('FL 05.062') && line.includes('FL 05.099')));
  assert.ok(flavour.staticExcerpts.some(line => line.includes('FL 04.029') && line.includes('FL 15.131')));
  assert.ok(flavour.staticExcerpts.some(line => line.includes('FL 05.062') && line.includes('FL 05.099')));
});

test('structured response parser preserves source citations', () => {
  const parsed = extractStructuredResponse(JSON.stringify({
    answer: 'E163 için kategori eki kontrol edilmelidir.',
    sourceCitations: [{ sourceId: 'TR-TGK-ADDITIVES-2023', claim: 'Katkı kullanım koşulları' }]
  }));
  assert.equal(parsed.sourceCitations.length, 1);
  assert.equal(parsed.sourceCitations[0].sourceId, 'TR-TGK-ADDITIVES-2023');
});

test('narrative audit flags unsupported blanket regulatory approval', () => {
  const audit = auditNarrativeAnswer('TGK ve EFSA onaylıdır, tüm kategorilerde kullanımı serbesttir.', 'Siyah havuç E163 kullanımı');
  assert.equal(audit.status, 'blocked');
});

test('A successful HTTP response is not enough to mark a regulation as retrieved',()=>{
  const {matchesRegulatoryDocument:match}=require('../server');
  const tr={id:'TR-TGK-ADDITIVES-2023',publicationDate:'2023-10-13'},eu={id:'EU-1333-2008-2026-08'};
  const body='Sentetik metin. '.repeat(50);
  const a='TÜRK GIDA KODEKSİ GIDA KATKI MADDELERİ 2023 MADDE 1 '+body;
  const b='Regulation 1333 / 2008 Article 1 '+body;
  assert.ok(match(tr,a));
  assert.ok(match(eu,b));
  for(const bad of ['','ACCESS DENIED '+a,a.replace('2023','2012'),b,body])assert.equal(match(tr,bad),false);
  for(const bad of [a,b.replace('1333','1334'),'captcha '+b])assert.equal(match(eu,bad),false);
});

test('Turkish legacy official HTML retains dotted letters and accents',()=>{
  const {decodeRegulatoryPage:decode}=require('../server');
  const bytes=Uint8Array.from([71,253,100,97,32,222,73,221]);
  assert.equal(decode(bytes,'text/html'),'Gıda ŞIİ');
  assert.equal(decode(bytes,'text/html; charset=iso-8859-9'),'Gıda ŞIİ');
  assert.equal(decode(Buffer.from('Gıda ŞIİ')),'Gıda ŞIİ');
});
