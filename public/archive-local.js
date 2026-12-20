'use strict';
// Private archive is processed in the browser. Only fixed public check identifiers
// may be shared with a provider; raw cells, names and weights never leave this module.
(function(root){
 const Roles=typeof module==='object'&&module.exports?require('./role-profile'):root.ChemRoles;
 const rules=Object.freeze({
  phase:['pigment','emulsifier','Faz yönü, ticari form ve ayrışmayı pilotta doğrula.'],
  acidity:['pigment','acid','pH değişimi ve renk retansiyonunu kontrol et.'],
  oxidation:['pigment','antioxidant','Işık ve oksijen etkisini kontrol numunesiyle karşılaştır.'],
  carrier:['pigment','carrier','Taşıyıcı ve pigmentin çözünürlük/dispersiyon davranışını karşılaştır.'],
  hydration:['stabilizer','carrier','Hidrasyon sırası, topaklanma ve viskoziteyi kontrol et.'],
  flavour:['flavour','sweetener','Duyusal aroma/tatlılık dengesini kör karşılaştır.'],
  mixing:['seasoning','flavour','Karışım homojenliğini farklı numune noktalarında incele.'],
  preservation:['acid','preservative','Kategori, pH ve koruyucu etkinliğini ayrı doğrula.']
 });
 const norm=v=>String(v??'').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').trim()
  .replace(/black carrot/g,'siyah havuc').replace(/red beet|beetroot/g,'pancar').replace(/phycocyanin|fikosiyanin/g,'spirulina').replace(/safflower/g,'aspir').replace(/curcumin/g,'kurkumin');
 const terms=value=>[...new Set(norm(value).split(/[^a-z0-9]+/).filter(t=>t.length>=3&&!['icin','bir','parti','olan','renk','hedef','kg','yuzde'].includes(t)))].slice(0,24);
 const num=v=>typeof v==='number'&&Number.isFinite(v)?v:/^\d+(?:[.,]\d+)?(?:e[+-]?\d{1,3})?$/i.test(String(v??'').trim())?Number(String(v).replace(',','.')):NaN;
 const total=v=>/^(toplam|total)(\s|:|$)/.test(norm(v));
 const head=v=>norm(v).length<=32&&norm(v).includes('%')&&!/[\d]|price|cost|fiyat|maliyet|kdv|loss|kayip|purity|saflik|nem|moisture|kuru|dry|brix|ash|kul|active|aktif/.test(norm(v));
 function parse(rows,truncated=false){
  if(truncated||!Array.isArray(rows)||rows.length>120||rows.some(r=>!Array.isArray(r)||r.length>128))return null;
  let headers=[],result=null;
  for(let i=0;i<rows.length;i++){
   const r=rows[i],label=r.findIndex(total);
   if(label<0){r.forEach((v,c)=>{if(head(v))headers.push([i,c])});if(headers.length>16)return null;continue}
   for(const [start,col] of headers){
    if(col<=label)continue;
    const base=[1,100].find(v=>Math.abs(num(r[col])-v)<=64*Number.EPSILON*v);
    if(!base)continue;
    const values=[];let valid=true,packaging=false;
    for(let j=start+1;j<i;j++){
      const name=String(rows[j][label]??'').trim(),cell=rows[j][col],n=num(cell);
      if(!name&&!String(cell??'').trim())continue;
      if(packaging){valid=false;break}
      if(/^(ambalaj( gideri| maliyeti| bedeli)?|packaging( cost)?|packing( cost)?)\s*:?$/i.test(norm(name))&&values.length&&(!String(cell??'').trim()||n===0)){packaging=true;continue}
      if(!name&&n===0)continue;
      if(!name||total(name)||!Number.isFinite(n)||n<0||n>base){valid=false;break}
      if(n>0)values.push({name,pct:n*100/base});
    }
    if(!valid||values.length<2||Math.abs(values.reduce((a,b)=>a+b.pct,0)-100)>1e-6)continue;
    if(result)return null; // multiple plausible tables need human review
    result=values;
   }
   headers=[];
  }
  return result;
 }
 function rank(pages,query){
  const wanted=terms(query);
  if(!wanted.length)return [];
  return pages.map(p=>({p,n:wanted.filter(t=>p.text.includes(t)).length})).filter(x=>x.n).sort((a,b)=>b.n-a.n);
 }
 // Weighted matching of explicit technical clues, never an experimental
 // equivalence claim. A missing field is unknown, not a zero or a mismatch.
 function rankContext(pages,query,b){
  if(!b)return rank(pages,query);
  const wanted=terms(query);
  const phase={water:/\b(su bazli|sulu faz|water based|aqueous)\b/,oil:/\b(yag bazli|yag fazi|oil based|oil phase)\b/,o_w:/\b(o\/w|suda yag|su icinde yag|oil in water)\b/,w_o:/\b(w\/o|water in oil|yagda su|yag icinde su)\b/,dry_blend:/\b(kuru karisim|dry blend)\b/,powder:/\b(toz|powder)\b/,dairy:/\b(sut|milk|dairy)\b/}[b.phase];
  function explicitNumbers(text,pattern){
   return [...text.matchAll(pattern)].map(m=>Number(m[1].replace(',','.'))).filter(Number.isFinite);
  }
  return pages.map(p=>{
   const t=p.text||'',n=wanted.filter(w=>t.includes(w)).length,facets=[],differences=[];
   let score=n*2;
   const hit=(label,weight,match)=>{if(match){score+=weight;facets.push(label)}};
   hit('Matris',5,b.matrix&&b.matrix!=='Diğer'&&t.includes(norm(b.matrix)));
   hit('Hedef renk',3,b.color&&terms(b.color).length>0&&terms(b.color).every(w=>t.includes(w)));
   hit('Ticari form',3,b.form&&b.form!=='Belirsiz'&&t.includes(norm(b.form)));
   hit('Faz',4,phase?.test(t));
   const number=(label,target,values,tolerance)=>{
    if(!Number.isFinite(target)||!values.length)return;
    if(values.some(v=>Math.abs(v-target)<=tolerance)){hit(label,4,true);}
    else if(values.length===1){score-=3;differences.push(label+' farklı');}
   };
   number('pH',b.ph,explicitNumbers(t,/\bph\s*[:=]?\s*(\d{1,2}(?:[.,]\d+)?)/g).filter(x=>x>=0&&x<=14),.25);
   number('Sıcaklık',b.temp,explicitNumbers(t,/(-?\d{1,3}(?:[.,]\d+)?)\s*°\s*c\b/g),5);
   if(parse(p.rows,p.truncated||p.unverifiedCache))score+=1;
   return {p,n,score,facets,differences};
  }).filter(x=>x.n>0||x.facets.length>=2).sort((a,b)=>b.score-a.score||b.n-a.n);
 }
 function signals(pages,query,b){
  const wanted=terms(query);
  if(!wanted.length)return [];
  const profiles=new Map();
  for(const {p,n} of rankContext(pages,query,b).slice(0,50)){
   if(n<Math.min(wanted.length,2)||p.unverifiedCache)continue;
   const rows=parse(p.rows,p.truncated),bins=rows&&Roles.profile(rows);
   if(!bins)continue;
   const key=JSON.stringify(rows.map(r=>[Roles.role(r.name),r.pct.toFixed(4)]).sort());
   profiles.set(key,bins);
  }
  return Object.entries(rules).filter(([, [a,b]])=>[...profiles.values()].filter(p=>p[a]&&p[b]).length>=3).map(([id])=>id);
 }
 function checkTexts(ids){
  if(!Array.isArray(ids)||ids.length>Object.keys(rules).length||new Set(ids).size!==ids.length||ids.some(id=>typeof id!=='string'||!Object.hasOwn(rules,id)))throw Error('archive checks');
  return ids.map(id=>rules[id][2]);
 }
 const api={norm,terms,parse,rank,rankContext,signals,checkTexts};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.ChemArchiveLocal=api;
})(globalThis);
