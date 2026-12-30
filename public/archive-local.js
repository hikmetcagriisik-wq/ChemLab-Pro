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
 const head=v=>norm(v).length<=32&&norm(v).includes('%')&&!/[\d]|price|cost|fiyat|maliyet|kdv|vat|loss|kayip|purity|saflik|nem|moisture|kuru|dry|brix|ash|kul|active|aktif/.test(norm(v));
 function inspect(rows,truncated=false,computed=new Set()){
  if(truncated||!Array.isArray(rows)||rows.length>120||rows.some(r=>!Array.isArray(r)||r.length>128))return {reason:'size'};
  let headers=[],result=null,reason='header';
  const formula=(r,c)=>computed.has(r+':'+c);
  for(let i=0;i<rows.length;i++){
   const r=rows[i],label=r.findIndex(total);
   if(label<0){
    r.forEach((v,c)=>{if(head(v)){headers.push([i,c]);if(reason==='header')reason='total'}});
    if(headers.length>16)return {reason:'ambiguous'};
    continue;
   }
   for(const [start,col] of headers){
    if(col<=label)continue;
    const base=[1,100].find(v=>Math.abs(num(r[col])-v)<=64*Number.EPSILON*v);
    if(!base){reason='base';continue}
    if(formula(start,col)||formula(i,label)){reason='formula';continue}
    const values=[];let invalid='',packaging=false;
    for(let j=start+1;j<i;j++){
      const name=String(rows[j][label]??'').trim(),cell=rows[j][col],n=num(cell);
      if(formula(j,label)||formula(j,col)){invalid='formula';break}
      if(!name&&!String(cell??'').trim())continue;
      if(packaging){invalid='cell';break}
      if(/^(ambalaj( gideri| maliyeti| bedeli)?|packaging( cost)?|packing( cost)?)\s*:?$/i.test(norm(name))&&values.length&&(!String(cell??'').trim()||n===0)){packaging=true;continue}
      if(!name&&n===0)continue;
      if(!name||name.length>240||total(name)||!Number.isFinite(n)||n<0||n>base){invalid='cell';break}
      if(n>0)values.push({name,pct:n*100/base});
    }
    if(invalid){reason=invalid;continue}
    if(values.length<2){reason='short';continue}
    if(Math.abs(values.reduce((a,b)=>a+b.pct,0)-100)>1e-6){reason='balance';continue}
    if(result)return {reason:'ambiguous'};
    result={values,profile:Roles.profile(values),cachedTotal:formula(i,col)};
   }
   headers=[];
  }
  return result||{reason};
 }
 function parse(rows,truncated=false){return inspect(rows,truncated).values||null}
 function rank(pages,query){
  const wanted=terms(query);
  if(!wanted.length)return [];
  return pages.map(p=>({p,n:wanted.filter(t=>p.text.includes(t)).length})).filter(x=>x.n).sort((a,b)=>b.n-a.n);
 }
 function distinctInputs(rows){
  return Array.isArray(rows)&&rows.length>0&&new Set(rows.map(r=>identity(r.name))).size===rows.length;
 }
 function signals(pages,query){
  const wanted=terms(query);
  if(!wanted.length)return [];
  const profiles=new Map();
  for(const {p,n} of rank(pages,query).slice(0,50)){
   if(n<Math.min(wanted.length,2)||p.unverifiedCache)continue;
   const rows=parse(p.rows,p.truncated),bins=rows&&Roles.profile(rows);
   if(!bins||!distinctInputs(rows))continue;
   const key=JSON.stringify(rows.map(r=>[Roles.role(r.name),r.pct.toFixed(4)]).sort());
   profiles.set(key,bins);
  }
  return Object.entries(rules).filter(([, [a,b]])=>[...profiles.values()].filter(p=>p[a]&&p[b]).length>=3).map(([id])=>id);
 }
 function checkTexts(ids){
  if(!Array.isArray(ids)||ids.length>Object.keys(rules).length||new Set(ids).size!==ids.length||ids.some(id=>typeof id!=='string'||!Object.hasOwn(rules,id)))throw Error('archive checks');
  return ids.map(id=>rules[id][2]);
 }
 // Search terms may be broad. A numeric difference, however, requires the
 // same full label after a small translation dictionary, never just a role.
 function identity(value){
  return String(value).normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i')
   .replace(/\s+/g,' ').trim().replace(/\bblack carrot\b/g,'siyah havuc').replace(/\bred cabbage\b/g,'kirmizi lahana')
   .replace(/\bgarlic powder\b/g,'sarimsak tozu').replace(/\bpowder\b/g,'tozu').replace(/\bwater\b/g,'su')
   .replace(/\bmaltodextrin\b/g,'maltodekstrin').replace(/\bsalt\b/g,'tuz').replace(/\bsugar\b/g,'seker')
   .replace(/\bcitric acid\b/g,'sitrik asit').replace(/\bcoffee\b/g,'kahve');
 }
 const families=[/siyah havuc/,/kirmizi lahana/,/pancar|beetroot/,/spirulina|phycocyanin|fikosiyanin/,/paprika/,/kurkumin|curcumin/,/karoten|carotene/,/sarimsak|garlic/,/kahve/,/kakao|cocoa/,/domates|tomato/,/karabiber|black pepper/];
 const family=name=>families.findIndex(r=>r.test(identity(name)));
 function comparePages(pages,pilot,profiles){
  if(!Array.isArray(pilot)||!pilot.length||pilot.some(r=>typeof r?.name!=='string'||!r.name.trim()))return [];
  const unique=rows=>new Set(rows.map(r=>identity(r.name))).size===rows.length;
  const valid=pilot.every(r=>Number.isFinite(r.pct)&&r.pct>0&&r.pct<=100)&&Math.abs(pilot.reduce((s,r)=>s+r.pct,0)-100)<1e-6&&unique(pilot);
  const target=valid&&Roles.profile(pilot),matches=[],seen=new Set();
  for(const p of pages){
   const rows=parse(p.rows,p.truncated||p.unverifiedCache);
   if(!rows||!unique(rows))continue;
   const key=JSON.stringify(rows.map(r=>[identity(r.name),r.pct]).sort());
   if(seen.has(key))continue;
   seen.add(key);
   const a=new Map(rows.map(r=>[identity(r.name),r])),b=new Map(pilot.map(r=>[identity(r.name),r]));
   const reviewed=profiles?.get(p);
   const common=[...a.keys()].filter(k=>b.has(k));
   const anchors=common.filter(k=>!['carrier','sweetener','acid','antioxidant','preservative','alkali','emulsifier','stabilizer'].includes(reviewed?.manual.get(a.get(k).name)||Roles.role(a.get(k).name))&&k!=='tuz');
   const similar=rows.filter(r=>!b.has(identity(r.name))&&family(r.name)>=0&&pilot.some(t=>family(t.name)===family(r.name)));
   if(!anchors.length&&!similar.length)continue;
   const bins=reviewed?reviewed.bins:Roles.profile(rows),roles=target&&bins?Object.keys(bins).filter(k=>bins[k]===target[k]).length:0;
   const lines=[...new Set([...a.keys(),...b.keys()])].map(k=>{
    const x=a.get(k),y=b.get(k);
    return {name:(x||y).name,...(x&&reviewed?.manual.has(x.name)?{localRole:reviewed.manual.get(x.name)}:{}),archive:x?.pct??null,pilot:valid&&y?y.pct:null,shared:!!(x&&y),delta:valid&&x&&y?y.pct-x.pct:null};
   });
   const overlap=valid?lines.reduce((s,r)=>s+Math.min(r.archive||0,r.pilot||0),0):0;
   matches.push({p,lines,valid,anchors:anchors.length,roles,similar:similar.length,overlap,common:common.length,full:valid&&common.length===lines.length});
  }
  return matches.sort((x,y)=>Number(y.full)-Number(x.full)||y.anchors-x.anchors||y.roles-x.roles||y.overlap-x.overlap||y.common-x.common).slice(0,4);
 }
 function checkIds(texts){
  if(!Array.isArray(texts))throw Error('archive checks');
  return Object.keys(rules).filter(id=>texts.includes(rules[id][2]));
 }
 // Groups are private to the current view. Never persist their keys, merge
 // sheets or use these counts to assert a recipe identity or process order.
 function createInventory(){
  const sets=new Map(),names=new Map(),unclassified=[],repeated=[],excluded=[];
  let checked=0,balanced=0,profiles=0;
  function add(page,computed=new Set()){
   const index=checked++;
   const result=inspect(page?.rows,page?.truncated||page?.unverifiedCache,computed);
   if(!result.values){excluded.push(index);return result.reason}
   const rows=result.values;
   balanced++;
   if(result.profile)profiles++;else unclassified.push(index);
   // Repeated inputs may describe separate process additions. Preserve them.
   if(new Set(rows.map(r=>r.name)).size!==rows.length){repeated.push(index);return result.profile?'profile':'missing'}
   const ordered=rows.map(r=>[r.name,r.pct]);
   const sorted=ordered.slice().sort(([a],[b])=>a<b?-1:a>b?1:0);
   const key=JSON.stringify(sorted),label=JSON.stringify(sorted.map(r=>r[0]));
   if(!sets.has(key)){
    if(!names.has(label))names.set(label,[]);
    const group={pages:[],orders:new Set()};
    sets.set(key,group);names.get(label).push(group);
   }
   const group=sets.get(key);
   group.pages.push(index);group.orders.add(JSON.stringify(ordered));
   return result.profile?'profile':'missing';
  }
  function result(){
   const same=[],variants=[];
   for(const g of sets.values())if(g.pages.length>1)same.push({indices:g.pages.slice(),differentOrder:g.orders.size>1});
   for(const groups of names.values())if(groups.length>1)variants.push(groups.map(g=>g.pages[0]));
   const counts={checked,balanced,profiles,unclassified:unclassified.length,repeated:repeated.length,
    excluded:excluded.length,compositions:sets.size,duplicatePages:balanced-repeated.length-sets.size,
    duplicateGroups:same.length,reorderedGroups:same.filter(g=>g.differentOrder).length,variantGroups:variants.length};
   return {counts,same,variants,unclassified:unclassified.slice(),repeated:repeated.slice(),excluded:excluded.slice()};
  }
  return {add,result};
 }
 function inventory(pages){
  const counter=createInventory();
  for(const page of pages)counter.add(page);
  return counter.result();
 }
 const api={norm,terms,parse,inspect,inventory,createInventory,distinctInputs,rank,signals,checkTexts,checkIds,comparePages};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.ChemArchiveLocal=api;
})(globalThis);
