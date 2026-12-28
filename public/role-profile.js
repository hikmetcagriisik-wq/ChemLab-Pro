'use strict';

// Shared vocabulary. These are screening hypotheses, not supplier declarations.
// Unknown and multifunctional ingredient names are deliberately not allocated.
(function(root){
  const vocabulary={
    pigment:/antosiyan|anthocyan|black carrot|siyah havu[cç]|purple carrot|mor havu[cç]|\b(?:red ?beet(?:root)?|beetroot|beet red)\b|pancar|betalain|betanin|kurkumin|curcumin|karoten|carotene|paprika|annatto|riboflavin|phycocyan|fikosiyan|spirulina|klorofil|chlorophyll|l[üu]tein|safflower|\baspir\b|\b(?:karamel rengi|karamel renklendirici|caramel colou?r)\b|likopen|lycopene/,
    carrier:/\bsu\b|\bwater\b|gliserin|glycerin|glycerol|gliserol|maltodekstrin|maltodextrin|\bmct\b|propylene glycol|propilen glikol|ayçiçe[kğ] yağı|sunflower oil|rapeseed oil|kanola yağı|mısır yağı|corn oil/,
    emulsifier:/pgpr|polisorbat|polysorbate|tween 80|span 80|lecithin|lesitin|e\s*4(76|33)\b/,
    stabilizer:/ksantan|xanthan|pektin|pectin|karragen|carrageenan|guar gum|guar gam|selüloz|cellulose|alginat|agar agar/,
    alkali:/\b(?:naoh|koh|sodium hydroxide|potassium hydroxide|sodyum hidroksit|potasyum hidroksit)\b/,
    acid:/sitrik asit|citric acid|malik asit|malic acid|lactic acid|laktik asit/,
    antioxidant:/ascorbic acid|askorbik asit|tokoferol|tocopherol/,
    preservative:/\bsorbat|benzoat|sorbic acid|sorbik asit|e\s*(202|211)\b/,
    sweetener:/şeker|\bsugar\b|glikoz şurubu|glucose syrup|sucrose|sakkaroz|fructose|fruktoz|sukroz|dekstroz|dextrose|sukraloz|sucralose/,
    flavour:/\baroma\b|flavou?r|coffee|kahve|cocoa|kakao|sar[iı]msak|garlic|kekik|thyme|vanilin|vanillin/,
    seasoning:/\btuz\b|\bsalt\b|karabiber|black pepper|kimyon|\bcumin\b/
  };
  function caramelClasses(name){
    const pattern=/(?:^|[^\p{L}\p{N}])e[\s_–-]*150[\s_–-]*([abcd])(?![\p{L}\p{N}])/giu;
    return [...new Set(Array.from(String(name??'').matchAll(pattern),m=>'E150'+m[1].toLowerCase()))].sort();
  }
  function role(name){
    const s=String(name).toLowerCase().replace(/\u0307/g,'').replace(/[\s_–-]+/g,' ').trim();
    const matches=Object.keys(vocabulary).filter(k=>vocabulary[k].test(s)||(k==='pigment'&&caramelClasses(s).length>0));
    return matches.length===1?matches[0]:null;
  }
  function profile(rows){return profileWith(rows,role)}
  function profileWith(rows,resolve){
    if(!Array.isArray(rows)||rows.length<2||rows.length>200)return null;
    const mass={};
    let total=0,known=0;
    for(const row of rows){
      if(typeof row?.name!=='string'||!row.name.trim()||!Number.isFinite(row.pct)||row.pct<0||row.pct>100)return null;
      total+=row.pct;
      // Only the local form builder marks explicitly selected A and B rows.
      const key=row.pigmentRow===true?'pigment':resolve(row.name);
      if(key&&!Object.hasOwn(vocabulary,key))return null;
      if(!key||!row.pct)continue;
      known+=row.pct;
      mass[key]=(mass[key]||0)+row.pct;
    }
    if(Math.abs(total-100)>0.000001||known<80||Object.keys(mass).length<2)return null;
    // Deliberately broad bins. No ingredient names, exact weights or arbitrary keys.
    return Object.fromEntries(Object.keys(mass).sort().map(k=>[k,mass[k]<1?1:mass[k]<10?2:mass[k]<50?3:4]));
  }
  function valid(value){
    if(!value||typeof value!=='object'||Array.isArray(value))return false;
    const keys=Object.keys(value);
    return keys.length>=2&&keys.every(k=>Object.hasOwn(vocabulary,k)&&[1,2,3,4].includes(value[k]));
  }
  const api={profile,profileWith,valid,role,caramelClasses};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.ChemRoles=api;
})(globalThis);
