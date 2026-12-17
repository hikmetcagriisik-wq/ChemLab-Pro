'use strict';

// Only canonical, public concepts may leave the application. Do not pass free text,
// identifiers, arbitrary object keys, original proportions or filenames through.
const concepts = [
  ['black carrot', /siyah havu[cç]|black carrot/], ['anthocyanin',/antosiyan|anthocyan|e163/],
  ['red beet',/pancar|beet|betan[iı]n|betalain/], ['paprika',/paprika/],
  ['beta carotene',/beta[-_ ]?(carotene|karoten)/],['curcumin',/turmeric|kurkumin|curcumin|zerde[cç]al/],
  ['spirulina',/spirulina|fikosiyan|phycocyan/],['chlorophyll',/klorofil|chlorophyll/],
  ['annatto',/annatto|bi[xk]s?in/],['safflower',/aspir|safflower/],['lutein',/lutein|lütein/],
  ['caramel',/karamel|caramel/],...['a','b','c','d'].map(x=>['E150'+x,new RegExp('e ?150'+x)]),
  ['riboflavin',/riboflavin/],['lycopene',/likopen|lycopene/],
  ['maltodextrin',/maltode[kx]str?in|maltodextrin/],['gum arabic',/gam arabik|gum arabic/],
  ['PGPR',/pgpr/],['polysorbate 80',/poli?sorbat|polysorbate/],['MCT',/\bmct\b/],
  ['ascorbic acid',/askorbik|ascorbic/],['citric acid',/sitrik|citric/],
  ['sugar',/[şs]eker|sugar/],['coffee',/kahve|coffee/],['cocoa',/kakao|cocoa/],
  ['garlic',/sar[iı]msak|garlic/],['thyme',/kekik|thyme/],['tomato',/domates|tomato/],
  ['powdered drink',/toz içecek|beverage_powder/],['seasoning',/çeşni|seasoning|baharat/],
  ['sauce',/sos|sauce/],['ketchup',/ketçap|ketchup/],['mayonnaise',/mayonez|mayonnaise/],
  ['beverage',/içecek|beverage|drink/],['dairy',/süt|milk|dairy/],['ice cream',/dondurma|ice cream/],
  ['pistachio',/fıstık|pistachio/],['tiramisu',/tiramisu/],['barbecue',/barbekü|bbq|barbecue/],
  ['flavour',/aroma|flavou?r/],['clear',/berrak|clear/],['cloudy',/bulanık|cloudy/],
  ['anhydrous',/susuz|anhydrous/],['oil',/yağ|oil/],['aqueous',/su baz|water|aqueous/],
  ['oleoresin',/oleoresin/],['emulsion',/emüls|emuls/],['UHT',/uht/],['pasteurization',/pastör|pasteur/],
  ['water dispersible',/cwd|water_dispersible|suda dağıl/],['oil soluble',/\bos\b|oil_soluble|yağda çöz/],
  ['water soluble',/water_soluble|suda çöz/],['powder',/toz|powder/],['extract',/ekstrakt|extract/],
  ['spray drying',/spre[yı]|spray/],['homogenization',/homojen|homogen/],['basket mill',/basket ?mill/],
  ['filtration',/filtras|filtrat/],['evaporation',/evapora/],['encapsulation',/kapsül|encapsul/],
  ['red',/kırmızı|\bred\b/],['green',/yeşil|green/],['yellow',/sarı\b|yellow/],['purple',/\bmor\b|purple/],
  ['blue',/mavi|blue/],['orange',/turuncu|orange/],['natural',/doğal|natural/],['vegan',/vegan/],
  ['clean label',/clean label|temiz etiket/],['halal',/helal|halal/],['stability',/stabil|raf ömr/],
  ['pH',/\bph\b/],['absorbance',/absorban/],['food safety',/haccp|brcgs|gıda güven/],
  ['legislation',/mevzuat|izin|yönetmelik/],['Türkiye',/türkiye|tgk/],['EU',/\bab\b|avrupa|efsa/],
  ['US',/fda|abd/],['formulation',/reçete|formül|formul/],['alternatives',/alternatif|ikame/],
  ['troubleshooting',/neden|hata|ayrış|sorun/],['connection test',/bağlantı testi|kısa test/]
];
function topics(value) {
  const source=String(value||'').toLowerCase().replace(/\u0307/g,'');
  return concepts.filter(([,pattern])=>pattern.test(source)).map(([name])=>name);
}
function publicBrief(question, context) {
  const safe = {};
  for (const section of ['universal','sales','rnd','design','food','extraction','workspace']) {
    const data=context?.[section];
    if(!data || typeof data!=='object') continue;
    const out={};
    for(const key of ['ph','targetPh','phMin','phMax','temp','processTemp','batchKg','targetTemp','targetBatchKg']) {
      const n=data[key];
      if(typeof n==='number' && Number.isFinite(n) && n>=0 && n<=(/ph/i.test(key)?14:/temp/i.test(key)?250:50000)
        && !(section==='sales' && data[key+'Known']===false)) out[key]=n;
    }
    const terms=topics(['product','form','matrix','base','family','solubility','color','equipment','market','primaryKey','secondaryKey','app','brief','targetForm','targetColor'].map(k=>typeof data[k]==='string'?data[k]:'').join(' '));
    if(terms.length)out.terms=terms;
    if(['seasoning','sauce','beverage_powder','colorant'].includes(data.family))out.family=data.family;
    if(Object.keys(out).length)safe[section]=out;
  }
  return {question:topics(question).join(', '),context:safe};
}
function archiveSummary(payload, action) {
  if(action==='status') {
    const out={ok:true};
    for(const key of ['workbookCount','sheetCount','rowCount','unreadableCount'])
      out[key]=Number.isSafeInteger(payload[key])&&payload[key]>=0?payload[key]:null;
    return out;
  }
  if(!Array.isArray(payload.results))throw Error('invalid archive response');
  const counts=new Map();
  const rows=payload.results.slice(0,10);
  for(const result of rows) {
    for(const term of topics(JSON.stringify(result?.rows||[]).slice(0,80000)))
      counts.set(term,(counts.get(term)||0)+1);
  }
  // Suppress single-record matches and break links between terms and individual sheets.
  const terms=[...counts].filter(([,n])=>n>=3).map(([name])=>name).slice(0,12);
  return {ok:true,count:rows.length,terms};
}
function memoizeSearch(search, now=Date.now) {
  const cache=new Map();
  return async query=>{
    const key=topics(query).slice(0,7).join(' ');
    if(!key)return [];
    const prior=cache.get(key);
    if(prior && prior.until>now())return prior.result;
    if(cache.size>=64)cache.delete(cache.keys().next().value);
    const result=Promise.resolve().then(()=>search(key));
    cache.set(key,{until:now()+3600000,result});
    try{return await result;}catch(e){cache.delete(key);throw e;}
  };
}
module.exports={topics,publicBrief,archiveSummary,memoizeSearch};
