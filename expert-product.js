'use strict';
// Product manufactured by the laboratory is distinct from the customer's food.
// Explicit scopes/choices are trusted enum values, never raw proprietary text.
const TARGETS=['colorant','extraction','seasoning','sauce','glaze','beverage_powder','finished_food'];
const KINDS={colorant:['colorant_preparation','spray_feed'],extraction:['extraction_charge'],seasoning:['dry_seasoning'],sauce:['sauce'],glaze:['glaze'],beverage_powder:['finished_food'],finished_food:['finished_food']};
const FORMS=['dry_blend','liquid','liquid_ws','liquid_os','anhydrous','water_dispersible','powder_sd','oil_emulsion','oil_from_water','micellar','encapsulated'];
const PHASES=['water','oil','o_w','w_o','powder','dry_blend'];
function targetFor(body,question){
 if(body?.scope==='extraction')return 'extraction';
 if(TARGETS.includes(body?.manufacturingTarget))return body.manufacturingTarget;
 return require('./public/rd-engine').intent(question).target;
}
const SRC='https://eur-lex.europa.eu/eli/reg/2008/1333/2026-08-18/eng';
const SPECS='https://eur-lex.europa.eu/eli/reg/2012/231/oj/eng';
// Identity *candidates*, not permission or legal status. Botanical food concentrates
// and selective extracts are deliberately distinguished. Never infer E-code solely from AI text.
const IDENTITIES=[
 [/antosiyanin|anthocyanin|siyah havuç|black carrot|mor havuç|kırmızı lahana|red cabbage|mor tatlı patates|purple sweet potato|kırmızı turp|red radish|üzüm kabuğu|grape skin/, 'E163','Antosiyanin; bitkisel konsantre/renklendirici gıda ile seçici ekstrakt ayrımı TDS ve üretim yöntemine bağlı.'],
 [/betanin|betalain|pancar|beet(root)?/, 'E162','Pancar kırmızısı; konsantre gıda/katkı statüsü doğrulanmalı.'],
 [/spirulina|fikosiyan|phycocyan|aspir|safflower/,null,'Otomatik E kodu yok; renklendirici gıda veya katkı statüsü, ekstraksiyon yöntemi ve hedef pazar doğrulanmalı.'],
 [/kurkumin|curcumin|zerdeçal|turmeric/,'E100','Kurkumin kimliği; zerdeçalın kendisi otomatik E100 değildir.'],
 [/riboflavin/,'E101','Riboflavin kimliği.'],
 [/karmin|carmine|carminic|koşnil/,'E120','Karmin; hayvansal/böcek kaynaklı, müşteri etiket şartı kontrol edilmeli.'],
 [/bakır.{0,30}klorofilin|copper.{0,30}chlorophyllin|e141\s*\(?ii/,'E141(ii)','Suda çözünür tuz formu; gerçek yağ çözeltisi değildir.'],
 [/bakır.{0,30}klorofil|copper.{0,30}chlorophyll|e141\s*\(?i/,'E141(i)','Bakır kompleksleri; ticari kimlik doğrulanmalı.'],
 [/klorofil|chlorophyll/,'E140 / E141','Bakır kompleksi olup olmadığı ve tuz formu TDS ile ayrılmalı.'],
 [/\be\s*150a\b|karamel.{0,15}e?150a|plain caramel/,'E150a','Sade karamel; sınıf doğrulanmalı.'],
 [/\be\s*150b\b|karamel.{0,15}e?150b|caustic sulphite caramel/,'E150b','Kostik sülfit karameli; sınıf doğrulanmalı.'],
 [/\be\s*150c\b|karamel.{0,15}e?150c|ammonia caramel/,'E150c','Amonyak karameli; sınıf doğrulanmalı.'],
 [/\be\s*150d\b|karamel.{0,15}e?150d|sulphite ammonia caramel/,'E150d','Amonyak sülfit karameli; sınıf doğrulanmalı.'],
 [/karamel|caramel/,'E150a–d','İşlem sınıfını TDS ile doğrula.'],
 [/beta.?karoten|beta.?carotene|karotenler|carotenes/,'E160a','Karotenler; spesifik alt kimlik ve preparat TDS ile doğrulanmalı.'],
 [/norbiksin|norbixin/,'E160b(ii)','Annatto norbiksin; tuz/çözünürlük formunu doğrula.'],
 [/biksin|bixin/,'E160b(i)','Annatto biksin; ticari form doğrulanmalı.'],
 [/annatto|anato/,'E160b(i)/(ii)','Biksin/norbiksin ayrımı gerekli.'],
 [/paprika|capsanthin|kapsantin|capsorubin/,'E160c','Paprika ekstraktı kimliği; bütün baharat otomatik E160c değil.'],
 [/likopen|lycopene/,'E160d','Likopen kimliği.'],
 [/lutein|lütein/,'E161b','Lutein kimliği; ester/aktif bazını doğrula.'],
 [/sitrik asit|citric acid/,'E330','Asitlik düzenleyici kimliği.'],
 [/askorbik asit|ascorbic acid/,'E300','Antioksidan kimliği.'],
 [/gliserin|gliserol|glycerin|glycerol/,'E422','Gliserol taşıyıcı/nem tutucu kimliği.'],
 [/propilen glikol|propylene glycol|\bmpg\b/,'E1520','Taşıyıcı; kategori ve nihai taşınma koşulları kontrol edilmeli.'],
 [/gam arabik|arap zamkı|gum arabic|acacia gum/,'E414','Akasya gamı; ticari spesifikasyon doğrulanmalı.'],
 [/polisorbat\s*80|polysorbate\s*80/,'E433','Emülgatör; nihai kategori kullanım koşulu kontrol edilmeli.'],
 [/polisorbat\s*60|polysorbate\s*60/,'E435','Emülgatör; nihai kategori kullanım koşulu kontrol edilmeli.'],
 [/\bpgpr\b|poligliserol polirisinoleat|polyglycerol polyricinoleate/,'E476','Emülgatör; W/O için aday, kullanım koşulu kontrol edilmeli.'],
 [/\bosa\b|oktenil süksinat|octenyl succinate/,'E1450','Sodyum oktenil süksinat nişastası kimliği TDS ile doğrulanmalı.'],
 [/potasyum sorbat|potassium sorbate/,'E202','Koruyucu; pH, preparat ve nihai kategoriyi kontrol et.'],
 [/sodyum benzoat|sodium benzoate/,'E211','Koruyucu; pH, preparat ve nihai kategoriyi kontrol et.'],
 [/sodyum hidroksit|sodium hydroxide|\bnaoh\b/,'E524','Asitlik düzenleyici, titrasyon ve gıda sınıfı gerekli.'],
 [/potasyum hidroksit|potassium hydroxide|\bkoh\b/,'E525','Asitlik düzenleyici, titrasyon ve gıda sınıfı gerekli.'],
 [/sodyum sitrat|sodium citrate|trisodyum sitrat/,'E331','Sitrat tuzu kimliği ve hidrat formu doğrulanmalı.'],
 [/karnauba|carnauba/,'E903','Parlatıcı kimliği, kullanım koşulu doğrulanmalı.'],
 [/balmumu|beeswax/,'E901','Parlatıcı kimliği, kaynak ve kullanım koşulu doğrulanmalı.'],
 [/şellak|shellac/,'E904','Parlatıcı kimliği, kaynak ve kullanım koşulu doğrulanmalı.']
];
function identity(name){
 const q=String(name||'').toLocaleLowerCase('tr');
 if(/^(?:taze|kuru|kurutulmuş|ham|fresh|dried|raw)\s/.test(q)&&!/ekstrakt|extract|preparat|concentrate|konsantre|pigment/.test(q))return {code:'—',status:'ingredient',note:'Ham gıda veya biyokütle; doğrudan bir renklendirici katkı kimliği değildir.'};
 const hits=IDENTITIES.filter(([re])=>re.test(q));
 if(/\+|\/|\bve\b|\band\b/.test(q)&&new Set(hits.map(x=>x[1])).size>1)return {code:'Bileşen bazında doğrula',note:'Karışımın tek E numarası yok; her bileşenin ayrı ticari kimliğini doğrula.',status:'check',source:SRC,specs:SPECS};
 const hit=hits[0];
 if(hit)return {code:hit[1]||'E kodu atanmadı',note:hit[2],status:hit[1]?'candidate':'check',source:SRC,specs:SPECS};
 if(/^(?:ro\s*)?su$|^water$|maltodekstrin|maltodextrin|glikoz|glucose|sakkaroz|sucrose|ayçiçek yağı|sunflower oil|\bmct\b/.test(q))return {code:'—',note:'Gıda bileşeni/taşıyıcı için otomatik E kodu atanmadı; ticari bileşimi kontrol et.',status:'ingredient'};
 return {code:'Kimlik doğrulanmalı',note:'E kodu üretilmedi; TDS, ürün tanımı ve pazar mevzuatı gerekli.',status:'unknown'};
}
function signature(rows){
 return rows.map(x=>String(x.name||'').trim().toLocaleLowerCase('tr')+':'+Number(x.pct)).sort().join('|');
}
module.exports={targetFor,allowedKinds:t=>KINDS[t]||KINDS.colorant,identity,signature,FORMS,PHASES,TARGETS};
