'use strict';
// Design knowledge behind the adviser: one matrix per pigment instead of one template for all,
// shade blends, fit to the real product, strength-based dose, finished-product trial recipes
// and different product ideas. General technical starting points, never supplier data or limits.
(function(root){
 const node=typeof module!=='undefined'&&module.exports;
 const C=node?require('./ingredient-catalog'):root.CLCatalog,E=node?require('./evaluation'):root.CLEval,G=node?require('./grades'):root.CLGrades;
 const NEED=E.NEED,get=C.get,f=(v,d=2)=>Number(v).toLocaleString('tr-TR',{maximumFractionDigits:d}),round=(v,n=4)=>Number(v.toFixed(n));
 const RED_BLUE=new Set(['black_carrot','red_radish','purple_potato','red_cabbage','grape_skin','hibiscus','elderberry']);
 const BLUE=id=>/^spirulina/.test(id);

 /* ---------- shade: what the person really pictures ---------- */
 // [name, colour, pattern, note, water, clean, oil, susp]. A blend is ids with shares: a:90+b:10.
 const SHADES=[
  ['vişne çürüğü','red',/visne curug|visne rengi|\bvisne\b(?! sos)|\bbordo|koyu kirmizi/,'Koyu, mavi alt tonlu kırmızı. Parlaklığı düşürmek için antosiyaninin yanına az kahverengi konur, turuncu veren domates ve paprika elenir.','black_carrot:86+caramel_d:14|beet:86+caramel_d:14|black_carrot','black_carrot_juice:90+burnt_sugar:10|beet_juice:90+burnt_sugar:10|black_carrot_juice','','beet_powder:90+cocoa:10'],
  ['bal rengi','yellow',/\bbal reng|kehribar/,'Kahveye dönük sıcak sarı.','safflower:78+caramel_a:22','safflower:78+burnt_sugar:22|turmeric_root:80+burnt_sugar:20','curcumin:65+paprika:35|lutein','turmeric_root:70+pepper_ground:30'],
  ['krem','white',/krem reng|fildisi|\bekru\b|kemik reng/,'Hafif sarımsı beyaz. Önce beyazı verin. Müşterinin ürünü kendiliğinden sarımsı değilse yanına çok az aspir veya lutein ekleyip üç numuneyle bakın.','','','',''],
  ['gül kurusu','pink',/gul kurusu/,'Grileşmiş, tozlu pembe. Pembeye çok az kahverengi eklenir.','beet:88+caramel_d:12|red_radish:88+caramel_d:12','beet_juice:88+burnt_sugar:12|radish_juice:88+burnt_sugar:12','','beet_powder:90+cocoa:10'],
  ['somon','pink',/somon/,'Turuncuya dönük açık pembe. Pembe pigmente sarı veya turuncu eşlik eder.','red_radish:90+safflower:10|beet:70+safflower:30','radish_juice:90+safflower:10|beet_juice:60+carrot_juice:40','paprika','beet_powder:60+pepper_ground:40'],
  ['mercan','orange',/mercan|kiremit/,'Kırmızıya dönük turuncu.','red_radish:60+safflower:40','radish_juice:60+safflower:40','paprika','pepper_ground'],
  ['şeftali','orange',/seftali|kayisi/,'Açık, sarıya yakın turuncu.','safflower:55+red_radish:45','carrot_juice|safflower:55+radish_juice:45','beta_carotene|annatto_bixin','safflower:60+pepper_ground:40'],
  ['altın sarısı','yellow',/altin (sari|reng)|hardal/,'Sıcak, turuncuya dönük sarı.','safflower:80+red_radish:20','safflower:50+carrot_juice:50|turmeric_root:70+pepper_ground:30','curcumin:65+paprika:35|lutein','turmeric_root:70+pepper_ground:30'],
  ['domates kırmızısı','red',/domates|ketcap/,'Turuncu alt tonlu kırmızı.','red_radish:85+safflower:15|carmine','tomato_col|radish_juice:85+safflower:15','paprika|lycopene','pepper_ground'],
  ['fıstık yeşili','green',/fistik/,'Sarısı baskın açık yeşil. Mavi payı az tutulur.','safflower:72+spirulina:28|safflower:50+cu_chlorophyllin:50','safflower:72+spirulina:28|safflower:30+spinach:70','lutein:45+cu_chlorophyll:55|curcumin:50+cu_chlorophyll:50|lutein:15+chlorophyll:85','safflower:72+spirulina:28|spinach:70+safflower:30'],
  ['sarımsı yeşil','green',/sarimsi yesil|sari ?-? ?yesil|kivi/,'Sarısı belirgin, canlı yeşil. Mavi payı yavaş artırılır.','safflower:66+spirulina:34|safflower:45+cu_chlorophyllin:55','safflower:66+spirulina:34|safflower:25+spinach:75','curcumin:40+cu_chlorophyll:60|lutein:35+cu_chlorophyll:65','safflower:66+spirulina:34'],
  ['yeşilimsi sarı','yellow',/yesilimsi sari/,'Sarıya çok az yeşil eklenir. Fazlası limon tonunu yeşile çevirir.','safflower:90+spirulina:10','safflower:90+spirulina:10','curcumin:85+cu_chlorophyll:15','safflower:90+spirulina:10'],
  ['ten rengi','brown',/\bten reng/,'Açık bej-pembe. Sade karamele az kırmızı eklenir ve doz düşük tutulur.','caramel_a:85+carmine:15|caramel_a:75+red_radish:25|caramel_a:80+beet:20','burnt_sugar:80+radish_juice:20|burnt_sugar:80+beet_juice:20','','cocoa:80+beet_powder:20'],
  ['koyu kahve','brown',/koyu kahve/,'Siyaha yakın kahverengi. Koyu karamele çok az bitkisel karbon eklenir.','caramel_d:92+vegetable_carbon:8|caramel_d|caramel_c','burnt_sugar|malt_extract','','cocoa'],
  ['nane yeşili','green',/\bnane|\bmint\b/,'Mavisi baskın serin yeşil.','safflower:45+spirulina:55','safflower:45+spirulina:55','cu_chlorophyll','safflower:45+spirulina:55'],
  ['zeytin yeşili','green',/zeytin/,'Sarı-kahve alt tonlu donuk yeşil.','safflower:45+cu_chlorophyllin:35+caramel_d:20|safflower:85+spirulina:15','spinach:85+burnt_sugar:15|safflower:85+spirulina:15','chlorophyll|cu_chlorophyll','spinach:85+cocoa:15'],
  ['turkuaz','blue',/turkuaz|mavi ?-? ?yesil/,'Yeşile dönük mavi. Maviye çok az sarı eklenir.','spirulina:82+safflower:18','spirulina:82+safflower:18','','spirulina:82+safflower:18'],
  ['mürdüm','purple',/murdum|patlican/,'Çok koyu, kahveye dönük mor.','purple_potato:88+caramel_d:12|black_carrot:88+caramel_d:12','black_carrot_juice:90+burnt_sugar:10|purple_potato_juice:90+burnt_sugar:10','','']
 ];
 const blends=text=>text?text.split('|').map(x=>{const p=x.split('+').map(y=>y.split(':'));return {ids:p.map(y=>y[0]),shares:p.length>1?p.map(y=>Number(y[1])):null}}):[];
 function shade(text,colour){const x=SHADES.find(s=>s[1]===colour&&s[2].test(text||''));return x?{name:x[0],colour:x[1],note:x[3],water:blends(x[4]),clean:blends(x[5]),oil:blends(x[6]),susp:blends(x[7])}:null}
 // Shade blends come first; single pigments that pull the wrong way for that shade are left out.
 function palette(b,set){
  const s=b.shade;if(!s)return {...set,cleanOil:set.cleanOil||[]};
  const shares={},take=(mine,base,swap)=>{const own=mine.map(x=>swap&&b.ph!==null&&b.ph<4.2&&x.ids.includes('spirulina')?{...x,ids:x.ids.map(id=>id==='spirulina'?'spirulina_acid':id)}:x).map(x=>{if(x.shares)shares[x.ids.join('+')]=x.shares;return x.ids}),keep=(base||[]).filter(ids=>!own.some(o=>o.join()===ids.join())&&near(ids,b));return [...own,...keep]};
  const out={water:take(s.water,set.water,true),oil:take(s.oil,set.oil),clean:take(s.clean,set.clean),susp:take(s.susp,set.susp),cleanOil:(set.cleanOil||[]).filter(ids=>near(ids,b))};
  b.shares=shares;return out;
 }
 const near=(ids,b)=>!E.hue(ids.map(id=>({id,pct:100/ids.length})),b).some(x=>x.level==='stop'||x.code==='tone'&&b.ph>=4.5);
 // Shares are shares of visible colour. Mass follows from each pigment's strength, so a strong green needs far less weight.
 const DEFAULT={'safflower+spirulina':[65,35],'safflower+spirulina_acid':[65,35],'safflower+red_radish':[45,55],'safflower+radish_juice':[45,55],'beet+spirulina':[60,40],'beet_juice+spirulina':[60,40],'beet_powder+spirulina':[60,40],'purple_potato+spirulina_acid':[51,49],'red_cabbage+spirulina_acid':[57,43],'black_carrot+spirulina_acid':[46,54]};
 const TONE={'fıstık yeşili':[72,28],'zeytin yeşili':[85,15],'çimen yeşili':[70,30],'nane yeşili':[45,55]};
 const seen=(ids,b)=>ids.length===1?[100]:b?.shares?.[ids.join('+')]||ids[0]==='safflower'&&BLUE(ids[1])&&TONE[b?.tone?.name]||DEFAULT[ids.join('+')]||ids.map(()=>100/ids.length);
 const shares=(ids,b)=>{const m=seen(ids,b).map((v,i)=>v*(NEED[ids[i]]||1)),t=m.reduce((a,x)=>a+x,0);return m.map(x=>x*100/t)};

 /* ---------- one matrix per pigment ---------- */
 const parse=text=>Object.fromEntries(text.split(' ').map(x=>{const [id,v]=x.split(':');return [id,Number(v)]}));
 // kind → pigment → load and helpers in % w/w; water or oil fills to 100.
 const PURE={ // colouring foods, no E code: the juice itself is the syrup, it only needs a finish
  black_carrot_juice:'load:78 glucose_syrup:14 lemon_juice:4',purple_potato_juice:'load:76 glucose_syrup:15 lemon_juice:4.5',red_cabbage_juice:'load:76 glucose_syrup:15 lemon_juice:4.5',radish_juice:'load:74 glucose_syrup:18 lemon_juice:5',beet_juice:'load:78 glucose_syrup:15 lemon_juice:1',carrot_juice:'load:80 glucose_syrup:13 lemon_juice:2',
  safflower:'load:10 invert_syrup:68 lemon_juice:2',spirulina:'load:12 sucrose:48',spinach:'load:38 invert_syrup:46',burnt_sugar:'load:78 glucose_syrup:12',malt_extract:'load:82 glucose_syrup:8',cocoa:'load:22 invert_syrup:48',tomato_col:'load:68 invert_syrup:20 lemon_juice:2',
  turmeric_root:'load:14 invert_syrup:56 lemon_juice:2',black_carrot_powder:'load:30 invert_syrup:46 lemon_juice:2',pepper_ground:'load:16 invert_syrup:54 lemon_juice:2',rice_starch:'load:32 invert_syrup:28',beet_powder:'load:25 invert_syrup:50 lemon_juice:1'};
 const ACIDIC='glycerin:40 citric:1.2 na_citrate:0.2';
 // Liquid blue: sorbitol syrup holds more water than sugar, does not crystallise and protects the protein. Sugar stays for E-free labels.
 const WATER={black_carrot:'load:20 '+ACIDIC,red_radish:'load:20 '+ACIDIC,purple_potato:'load:30 '+ACIDIC,red_cabbage:'load:25 '+ACIDIC,grape_skin:'load:40 '+ACIDIC,hibiscus:'load:40 '+ACIDIC,elderberry:'load:25 '+ACIDIC,
  beet:'load:50 glycerin:30 ascorbic:0.3 citric:0.15 na_citrate:0.3 k_sorbate:0.1',carmine:'load:6 glycerin:40 koh:0.8',spirulina:'load:12 sorbitol:60 na_citrate:0.5 citric:0.05 k_sorbate:0.1',spirulina_acid:'load:12 sorbitol:60 na_citrate:0.3 citric:0.05 k_sorbate:0.1',
  safflower:'load:10 glycerin:62 citric:0.3 na_citrate:0.1',cu_chlorophyllin:'load:6 glycerin:18 koh:0.6',chlorophyllin:'load:6 glycerin:18 koh:1',monascus:'load:18 glycerin:58 ascorbic:0.2',titanium_dioxide:'load:35 glucose_syrup:52 k_sorbate:0.1 citric:0.1',allura_red:'load:10 glycerin:45',annatto_norbixin:'load:12 glycerin:12 koh:1.2',beta_carotene_cwd:'load:20 citric:0.25 k_sorbate:0.1',lycopene_cwd:'load:20 citric:0.25 k_sorbate:0.1',lutein_cwd:'load:20 citric:0.25 k_sorbate:0.1',caramel_a:'load:76',caramel_c:'load:70',caramel_d:'load:70',burnt_sugar:'load:78',
  vegetable_carbon:'load:18 glycerin:35 xanthan:0.3 na_citrate:0.2 citric:0.05 k_sorbate:0.1',calcium_carbonate:'load:35 glycerin:15 xanthan:0.3'};
 const WO={carmine:5,spirulina:12,spirulina_acid:12,cu_chlorophyllin:7,chlorophyllin:6,monascus:18,annatto_norbixin:6,safflower:10,beet:26,caramel_a:30,caramel_c:28,caramel_d:28};
 const OIL={curcumin:['ho_sunflower',6],lutein:['ho_sunflower',10],beta_carotene:['ho_sunflower',10],lycopene:['ho_sunflower',6],annatto_bixin:['ho_sunflower',5],paprika:['ho_sunflower',30],cu_chlorophyll:['ho_sunflower',20],chlorophyll:['ho_sunflower',20]};
 const OW={curcumin:1.5,lutein:4,beta_carotene:3,lycopene:3,annatto_bixin:3,paprika:8,cu_chlorophyll:5,chlorophyll:6};
 // Parts of polysorbate 80 that keep one part of the raw material clear in water. Crystalline carotenoids are not listed: they need the cold-water-dispersible form.
 const SOLUBIL={curcumin:11,paprika:1.8,cu_chlorophyll:3.5,chlorophyll:3.5};
 const SUSP={beet_powder:30,black_carrot_powder:30,pepper_ground:30,spirulina:12,safflower:25,turmeric_root:20,spinach:26,cocoa:36,vegetable_carbon:15,rice_starch:40,carmine:10,burnt_sugar:30,allura_lake:25,titanium_dioxide:40};
 const DRY={allura_lake:20,carmine:8,cu_chlorophyllin:12,chlorophyllin:12,allura_red:10,titanium_dioxide:50,monascus:25,annatto_norbixin:10,vegetable_carbon:20,spirulina:30,spirulina_acid:30,caramel_a:70,caramel_c:60,caramel_d:60,burnt_sugar:60,cocoa:70,malt_extract:60,pepper_ground:60,tomato_col:50,calcium_carbonate:50,rice_starch:60};
 // Carmine and norbixin stay dissolved only in alkaline water; chlorophyll keeps its green only without acid.
 const ALKALI={annatto_norbixin:'koh',carmine:'koh',cu_chlorophyllin:'koh',chlorophyllin:'koh'};
 const CWD=id=>/_cwd$/.test(id),gentle=ids=>ids.includes('chlorophyll');
 // Too weak for a water-in-oil emulsion: the dose would carry more PGPR than the 500 mg/kg allowed in the food.
 const WEAK_WO=new Set(['carrot_juice','caramel_a','burnt_sugar','malt_extract']);
 // Forms one pigment can really take, in the order a beginner should think of them.
 const forms=id=>{const m=get(id);if(!m||m.group!=='colour')return [];const solid=m.phase==='dispersion',oil=m.phase==='oil';return [PURE[id]&&'clean',!oil&&WATER[id]&&'water',oil&&(OIL[id]||id==='red_palm')&&'oil',SUSP[id]&&'susp',oil&&(OW[id]||id==='red_palm')&&'ow',oil&&SOLUBIL[id]&&'solubil',!oil&&!solid&&!CWD(id)&&!WEAK_WO.has(id)&&'wo',!solid&&(!CWD(id)||G.PLAN.spray[id])&&(oil?OW[id]:true)&&'spray',(!oil&&!CWD(id)||G.PLAN.dry[id])&&'dry'].filter(Boolean)};
 // Named products share the look, taste and dosing rules of their nearest general kind; pH, heat and phase stay their own.
 const LIKE={cola:'drink',beer:'drink',spirit:'drink',mineral:'drink',butter:'cream',halva:'cream',whip:'icecream',pudding:'milk',jam:'gummy',jelly:'gummy',marsh:'gummy',pickle:'sauce',mustard:'sauce',soy:'sauce',vinegar:'sauce',soup:'sauce',pasta:'bakery',cereal:'bakery',fish:'meat',vmeat:'meat',pan:'candy',gum:'candy',floss:'candy',sorbet:'icecream',mix:'snack'},like=b=>LIKE[b.app]||b.app;
 const sugary=b=>['gummy','candy','bakery','icecream','yogurt','milk','drink','cream'].includes(like(b));
 const mixed=(ids,share,table,fallback)=>{const w=ids.map((id,i)=>{const v=table[id]??fallback;return share[i]/100/(Array.isArray(v)?v[1]:v)});return 1/w.reduce((a,x)=>a+x,0)};
 function fill(rows,id){const gap=round(100-rows.reduce((a,r)=>a+r.pct,0));const same=rows.find(r=>r.id===id);if(same)same.pct=round(same.pct+gap);else rows.push({id,pct:gap});return rows.filter(r=>r.pct>0)}
 // Returns rows that close at 100 or null when the older general matrix should be used (spray).
 function matrix(kind,ids,b,pure){
  const s=shares(ids,b),colour=total=>{const t=ids.map((id,i)=>({id,pct:round(Math.min(total*s[i]/100,(get(id).pilot?.[1]??100)*1.2),2)}));return t},boss=ids.find(BLUE)||ids.find(id=>/^beet/.test(id))||ids[0];
  if(kind==='water'){
   const any='load:30 '+(pure?'invert_syrup:40':'glycerin:20 na_citrate:0.2 k_sorbate:0.1'),table=pure?{...WATER,...PURE}:{...PURE,...WATER};
   const load=mixed(ids,s,Object.fromEntries(ids.map(id=>[id,parse(table[id]||any).load])),30),help=parse(table[boss]||any);delete help.load;
   // Acid only when every pigment in the blend tolerates it.
   if(ids.some(id=>get(id).ph?.[0]>=5)){delete help.citric;delete help.lemon_juice;delete help.k_sorbate}else if(ids.some(BLUE))delete help.lemon_juice;
   const rows=[...colour(round(load,1)),...Object.entries(help).map(([id,pct])=>({id,pct}))];
   // Sugar needs water to dissolve in: at 20 °C about two parts of sugar to one part of water is the ceiling.
   const sugar=rows.find(r=>r.id==='sucrose');if(sugar){const rest=rows.filter(r=>r!==sugar).reduce((a,r)=>a+r.pct,0);sugar.pct=Math.min(sugar.pct,round(.6*(100-rest),0))}
   while(rows.reduce((a,r)=>a+r.pct,0)>99){const big=rows.filter(r=>!ids.includes(r.id)).sort((a,z)=>z.pct-a.pct)[0];big.pct=round(big.pct-2)}
   return fill(rows,'water');
  }
  if(kind==='susp')return fill([...colour(round(mixed(ids,s,SUSP,25),1)),...pure?[]:[{id:'mdg',pct:.5},{id:'toco_mix',pct:1}]],b.choco&&!b.spread?'cocoa_butter':like(b)==='cream'&&!b.spread?'palm_olein':'ho_sunflower');
  if(kind==='oil'){const base=b.spread?'ho_sunflower':b.choco?'cocoa_butter':OIL[ids[0]]?.[0]||'mct';return fill([...colour(round(mixed(ids,s,OIL,10),1)),{id:'toco_mix',pct:.2},...ids.includes('paprika')?[{id:'rosemary',pct:.2}]:[],...ids.some(id=>['curcumin','lutein','beta_carotene','lycopene','annatto_bixin'].includes(id))?[{id:'mdg',pct:.5}]:[]],base)}
  if(kind==='wo'){
   const c=round(mixed(ids,s,WO,24),1),blue=ids.some(BLUE),rows=[...colour(c),...ids.some(id=>ALKALI[id])?[{id:'koh',pct:round(ids.reduce((a,id,i)=>a+(ALKALI[id]?c*s[i]/1000:0),0),2)}]:[],blue?{id:'sucrose',pct:round(Math.min(8,.6*(35-c)),1)}:{id:'glycerin',pct:Math.min(5,round(35-c,1))}].filter(r=>r.pct>0),water=round(35-rows.reduce((a,r)=>a+r.pct,0));
   if(water>0)rows.push({id:'water',pct:water});
   return fill([...rows,{id:'pgpr',pct:5},{id:'toco_mix',pct:.2}],'ho_sunflower');
  }
  if(kind==='solubil'){const ratio=ids.reduce((a,id,i)=>a+(SOLUBIL[id]||5)*s[i]/100,0),c=round(60/ratio,2);return fill([...colour(c),{id:'ps80',pct:60},{id:'toco_mix',pct:.1}],'glycerin')}
  if(kind==='ow'&&!pure){
   const c=round(mixed(ids,s,OW,5),1);
   if(b.cloud)return fill([...colour(c),{id:'coconut',pct:7},...like(b)==='drink'?[{id:'ester_gum',pct:3}]:[],{id:'gum_arabic',pct:20},{id:'toco_mix',pct:.1},{id:'citric',pct:.3},{id:'k_sorbate',pct:.1}],'water');
   if(gentle(ids))return fill([...colour(c),{id:'mct',pct:10},{id:'osa_starch',pct:14},{id:'glucose_syrup',pct:10},{id:'toco_mix',pct:.1},{id:'na_citrate',pct:.2}],'water');
   if(b.ph!==null&&b.ph>=5.5)return fill([...colour(c),{id:'mct',pct:10},{id:'osa_starch',pct:14},{id:'glucose_syrup',pct:10},{id:'toco_mix',pct:.1},{id:'citric',pct:.1},{id:'k_sorbate',pct:.1}],'water');
   return fill([...colour(c),{id:'mct',pct:9},{id:'gum_arabic',pct:20},{id:'toco_mix',pct:.1},{id:'citric',pct:.3},{id:'k_sorbate',pct:.1}],'water');
  }
  if(kind==='dry'){
   const c=round(mixed(ids,s,DRY,45),0),carrier=sugary(b)?'sucrose':'md10';
   return fill([...colour(c),{id:pure?'rice_flour':'silica',pct:pure?5:1}],carrier);
  }
  return null;
 }
 // Estimated dissolved solids of a liquid: shows a beginner whether sugar alone protects it.
 const SOLID={glucose_syrup:.8,sorbitol:.7,invert_syrup:.75,sucrose:1,glycerin:.99,lemon_juice:.5,gum_arabic:.9,osa_starch:.95,burnt_sugar:.72,malt_extract:.78,caramel_a:.7,caramel_c:.65,caramel_d:.62,tomato_col:.3,water:0};
 const solids=rows=>round(rows.reduce((a,r)=>a+r.pct*(SOLID[r.id]??(/_juice$/.test(r.id)?.65:get(r.id).phase==='oil'?1:.93)),0),0);

 /* ---------- the same colour in another syrup ---------- */
 const SYRUP={sorbitol:['Sorbitol şurubu %70 (E420)',60,'Kristalleşmez, suyu iyi bağlar, maviyi korur. Şekersiz ürüne uyar.','E kodu taşır. Çok tüketilirse laksatif etki yapar, son üründeki miktarı hesaplayın.'],
  glucose_syrup:['Glukoz şurubu %80',52,'E kodu yoktur, kristalleşmez, fiyatı genelde düşüktür.','Kıvamlıdır, 30–35 °C’de karıştırıp 25 °C’ye soğutun. Suyu sorbitol kadar bağlamaz.'],
  sucrose:['Kristal toz şeker (sakkaroz)',42,'E kodu yoktur, berrak çözünür, maviyi korur.','Soğukta kristalleşebilir, suyu en az bağlayandır. Pudra şekeri kullanmayın, içindeki nişasta çözeltiyi bulandırır.']};
 function carriers(r){
  const now=r.kind==='water'&&(r.pigments||[]).some(BLUE)&&r.rows.find(x=>SYRUP[x.id]);if(!now)return null;
  const fixed=r.rows.filter(x=>x.id!==now.id&&x.id!=='water'),used=fixed.reduce((a,x)=>a+x.pct,0);
  return Object.entries(SYRUP).map(([id,[name,load,good,watch]])=>{const pct=round(Math.min(id===now.id?now.pct:load,100-used),2);return {id,name,pct,water:round(100-used-pct,2),good,watch,now:id===now.id}});
 }

 /* ---------- does it fit the real product? ---------- */
 const GRIT=new Set(['pepper_ground','turmeric_root','beet_powder','black_carrot_powder','cocoa','spinach','rice_starch','calcium_carbonate','tomato_col','vegetable_carbon']);
 const TASTE={pepper_ground:[35,'biber tadı'],tomato_col:[35,'domates tadı'],turmeric_root:[22,'topraksı zerdeçal tadı'],spinach:[14,'ıspanak tadı'],radish_juice:[7,'turp kokusu'],red_radish:[3,'hafif turp kokusu'],beet_powder:[8,'pancar tadı']};
 const SWEET=new Set(['drink','yogurt','icecream','candy','gummy','cream','bakery','milk']);
 const SAVOURY=new Set(['meat','snack','mayo','cheese']);
 function fit(r,b){
  let delta=0;const good=[],bad=[],hit=(n,text)=>{delta-=n;bad.push(text)},plus=(n,text)=>{delta+=n;good.push(text)};
  const wet=['water','ow','solubil','wo','dry','spray'].includes(r.kind),grit=r.pigments.filter(id=>GRIT.has(id));
  if(like(b)==='drink'&&grit.length&&!b.cloud)hit(45,grit.map(id=>get(id).name).join(', ')+' içecekte çözünmez. Dipte tortu ve kumlu his yapar.');
  else if(like(b)==='drink'&&grit.length)hit(grit.some(id=>['pepper_ground','turmeric_root','tomato_col'].includes(id))?45:20,'Tanecik dibe çöker, bulanıklık kalıcı olmaz.');
  else if(['gummy','candy'].includes(like(b))&&grit.some(id=>id!=='vegetable_carbon')&&wet)hit(15,'Tanecik berrak şekerde benek yapar.');
  if(SWEET.has(like(b))||b.sweet)for(const id of r.pigments)if(TASTE[id])hit(TASTE[id][0],'Tatlı üründe '+TASTE[id][1]+' belli olur.');
  if(SAVOURY.has(like(b))&&r.pigments.some(id=>['cocoa','burnt_sugar','malt_extract'].includes(id)))hit(8,'Kavruk tat tuzlu üründe öne çıkabilir.');
  if(b.app==='cheese'&&r.kind==='water'&&r.pigments[0]==='annatto_norbixin')plus(14,'Turuncu peynirin alışılmış rengi budur, süt proteinine bağlandığı için dilimde akmaz.');
  if(b.app==='butter'&&['beta_carotene','annatto_bixin'].includes(r.pigments[0]))plus(r.kind==='oil'?14:6,'Tereyağının kendi rengi de karotendir, bu yüzden ton doğal görünür.');
  if(b.app==='vmeat'&&/^beet/.test(r.pigments[0]))plus(14,'Çiğken et kırmızısıdır, pişince kahverengiye döner. Bitkisel köftede istenen budur.');
  if(b.app==='halva'&&r.pigments[0]==='cocoa')plus(14,'Helvada rengi ve tadı birlikte verir.');
  if((b.choco||like(b)==='cream')&&r.pigments.some(id=>/black_carrot|radish|purple_potato|red_cabbage|grape_skin|elderberry|hibiscus/.test(id)))hit(10,'Bu bitkinin tonu asitliğe bağlıdır. Süt tozu veya kakao içeren yağlı kütle nötre yakındır, renk mora veya griye kayabilir. Sitrik asitli toz isteyin, numuneyi 7 gün izleyin.');
  if(b.cloud){if(r.kind==='ow')plus(45,'Yağ damlacıkları ışığı dağıtır, istenen kalıcı bulanıklığı verir.');else if(r.pigments.includes('carrot_juice'))plus(14,'Havuç suyundaki doğal karoten parçacıkları hafif bulanıklık verir.');else if(['water','solubil'].includes(r.kind)&&!grit.length)hit(10,'Yalnız rengi verir. Bulanıklığı ürüne renksiz bir O/W emülsiyon veya meyve suyuyla ayrıca ekleyin.')}
  if(b.clear){if(r.kind==='ow'||r.pigments.includes('carrot_juice'))hit(40,'Ürünü bulandırır, berrak istediniz.');if(grit.length)hit(50,'Berrak üründe görünür tanecik bırakır.');if(r.kind==='solubil')plus(b.cloud?20:30,'Yağda çözünen rengi halka ve tortu bırakmadan berrak dağıtır.')}
  if(b.system&&b.system===r.kind)plus(40,'İstediğiniz emülsiyon tipi budur.');
  if(b.choco){
   const oils=r.rows.filter(x=>['mct','ho_sunflower','sunflower','rapeseed','palm_olein','coconut'].includes(x.id)).reduce((a,x)=>a+x.pct,0);
   if(b.spread){if(r.kind==='wo')hit(45,'İçindeki su, yağlı kremayı koyulaştırır ve raf ömrünü kısaltır.');else if(['oil','susp'].includes(r.kind))plus(12,'Taşıyıcı sıvı yağdır, kremanın sürülebilir dokusunu sertleştirmez.')}
   else if(oils>20)hit(45,'Sıvı yağ kakao yağını yumuşatır. Çikolatada matlaşma ve yağ beyazlaması yapar.');
   if(['water','ow','solubil'].includes(r.kind))hit(35,'Su, erimiş çikolatayı anında kalınlaştırır.');
   if(['dry','spray'].includes(r.kind))hit(8,'Toz yağda çözünmez. Kremayla birlikte 25 µm altına öğütülmezse dilde kum gibi hissedilir.');
   if(r.rows.some(x=>x.id==='cocoa_butter'))plus(12,'Taşıyıcı kakao yağıdır, çikolatanın kristal yapısına uyar.');
  }
  const look=glass(r,b),gone=look?.off;
  if(look){if(gone>4){delta-=Math.min(45,Math.round(gone*1.6));bad.push('Bardakta tahmini ton '+look.name+', istenen '+look.goal+' değil. 1 g ile üründe bakmadan seçmeyin.')}else plus(10,'Işık soğurma hesabında bardaktaki ton '+look.name+' çıktı.')}
  const off=look?0:E.offset(r.rows,b);if(off>12){delta-=Math.round((off-12)*.7);if(off>22)bad.push('Tek başına istenen tona tam oturmaz, renk çemberinde yaklaşık '+Math.round(off)+'° uzaktadır.')}
  if(r.pigments.includes('lycopene_cwd')&&!(b.named||[]).includes('lycopene_cwd'))hit(['meat','sauce','fish'].includes(like(b))||b.app==='fish'?6:14,'Likopen tonu turuncuya çalar ve pahalıdır. Kırmızı istenen ton tutmuyorsa antosiyanin veya karmin seçin.');
  if(r.kind==='solubil'){
   const see=['drink','gummy','candy'].includes(like(b))||['pickle','vinegar'].includes(b.app);
   if(!see&&!b.clear&&!b.ws)hit(b.asked&&b.form==='water'?6:18,'Polisorbatlı berrak form opak üründe gereksiz emülgatör ekler.');
   else if(!b.cloud&&!b.clear)plus(10,'Yağda çözünen rengi halka ve tortu bırakmadan berrak dağıtır.');
  }
  if(r.clean&&r.kind==='ow'&&r.rows.some(x=>x.id==='pea_protein')&&b.ph!==null&&b.ph<6)hit(50,'Bezelye proteini asitli üründe çöker.');
  if(like(b)==='meat'&&r.rows.some(x=>get(x.id).code&&get(x.id).group==='colour'))hit(4,'Et ürünlerinde renklendirici izni ürün türüne göre değişir. Önce kategoriyi doğrulayın.');
  const d=dose(r,b);if(d&&d.pct>4)hit(d.pct>8?15:7,'Yeterli renk için üründe yaklaşık %'+f(d.pct,1)+' gerekir. Tadı ve kuru maddeyi değiştirir.');
  return {delta,good,bad};
 }

 /* ---------- dose from colour strength ---------- */
 const LOOK={drink:[1,'berrak sıvı'],gummy:[1.3,'yarı saydam jel'],candy:[1.5,'şeker katı'],yogurt:[2,'beyaz ve opak ürün'],milk:[1.6,'beyaz ve opak ürün'],icecream:[2.2,'havalı ve opak ürün'],cheese:[2,'opak ürün'],mayo:[2.2,'opak ürün'],sauce:[2.5,'koyu kıvamlı ürün'],cream:[3,'opak yağlı krema'],bakery:[3,'pişince rengi azalan hamur'],meat:[3,'koyu zeminli ürün'],snack:[4,'kuru yüzey kaplaması']};
 function dose(r,b){
  const colours=r.rows.filter(x=>NEED[x.id]);if(!colours.length||r.line)return null;
  // A spray feed is dosed as the finished powder, not as the wet feed.
  const k=r.kind==='spray'&&r.feed?.theoretical>0?100/r.feed.theoretical:1,strength=colours.reduce((a,x)=>a+x.pct*k/100/NEED[x.id]*G.relative(x.id,b.assay?.[x.id]),0),[factor,look]=LOOK[like(b)]||[1.5,'genel ürün'];
  const g=factor*(b.strong?2:b.pale?.4:1)/strength,nice=v=>Number(v.toPrecision(2));
  const safe=Math.min(g,150);
  return {g:nice(safe),low:nice(safe/2),high:nice(Math.min(safe*2,200)),pct:nice(safe/10),look,...g>150?{capped:true}:{}};
 }
 const doseText=(r,b)=>{const d=dose(r,b);if(!d)return null;return '1 kg üründe '+f(d.low)+' – '+f(d.g)+' – '+f(d.high)+' g ile üç numune yapın (ortadaki ≈ %'+f(d.pct,3)+'). '+(r.kind==='spray'?'Miktar kurutulmuş toz içindir. ':'')+'Tipik ticari renk gücü ve '+d.look+' varsayıldı. Tedarikçinin renk değeri farklıysa dozu oranla düzeltin. Bu, izin verilen sınır değildir.'+(d.capped?' İstenen ton için gereken miktar üründe gerçekçi değil, doz %15’te kesildi. Başka pigment seçin.':'')};

 /* ---------- virtual glass: what a clear drink should look like ---------- */
 // Beer–Lambert with a smooth band per pigment, CIE 1931 observer (Wyman fit) and D65.
 // Bands are typical for pH about 3: [peak nm, left width, right width, blue-violet background]. An estimate, not a measurement.
 const BAND={black_carrot:[526,42,34,.36],purple_potato:[530,42,35,.28],red_cabbage:[532,42,38,.1],red_radish:[512,40,32,.3],grape_skin:[522,45,40,.45],elderberry:[522,43,36,.4],hibiscus:[520,42,34,.4],beet:[535,48,28,.15],spirulina:[620,40,20,.04],safflower:[405,45,38,0]};
 const SAME={black_carrot_juice:'black_carrot',purple_potato_juice:'purple_potato',red_cabbage_juice:'red_cabbage',radish_juice:'red_radish',beet_juice:'beet',spirulina_acid:'spirulina'};
 const D65=[49.98,54.65,82.75,91.49,93.43,86.68,104.86,117.01,117.81,114.86,115.92,108.81,109.35,107.8,104.79,107.69,104.41,104.05,100,96.33,95.79,88.69,90.01,89.6,87.7,83.29,83.7,80.03,80.21,82.28,78.28,69.72,71.61];
 const bell=(x,m,l,r)=>Math.exp(-.5*((x-m)*(x<m?l:r))**2);
 const OBSERVER=D65.map((s,i)=>{const w=380+10*i;return [w,s*(.362*bell(w,442,.0624,.0374)+1.056*bell(w,599.8,.0264,.0323)-.065*bell(w,501.1,.049,.0382)),s*(.821*bell(w,568.8,.0213,.0247)+.286*bell(w,530.9,.0613,.0322)),s*(1.217*bell(w,437,.0845,.0278)+.681*bell(w,459,.0385,.0725))]});
 const band=(id,w)=>{const [m,l,r,b]=BAND[SAME[id]||id];return Math.exp(-.5*((w-m)/(w<m?l:r))**2)+b*Math.exp(-(w-420)/120)*(w<m?1:Math.exp(-(w-m)/25))};
 // mix: [[pigment, absorbance at its peak for the chosen path]]
 function seenLab(mix){
  const sum=[0,0,0],white=[0,0,0];for(const [w,...c] of OBSERVER){const T=10**-mix.reduce((a,[id,A])=>a+A*band(id,w),0);c.forEach((v,i)=>{sum[i]+=v*T;white[i]+=v})}
  const t=sum.map((v,i)=>v/white[i]),[x,y,z]=t.map(v=>v>.008856?Math.cbrt(v):7.787*v+16/116),lab=[116*y-16,500*(x-y),200*(y-z)];
  const [X,Y,Z]=[t[0]*.95047,t[1],t[2]*1.08883],rgb=[3.2406*X-1.5372*Y-.4986*Z,-.9689*X+1.8758*Y+.0415*Z,.0557*X-.204*Y+1.057*Z].map(v=>{const c=Math.min(1,Math.max(0,v));return Math.round(255*(c<=.0031308?12.92*c:1.055*c**(1/2.4)-.055))});
  return {lab:lab.map(v=>round(v,1)),hex:'#'+rgb.map(v=>v.toString(16).padStart(2,'0')).join(''),hue:(Math.atan2(lab[2],lab[1])*180/Math.PI+360)%360,chroma:Math.hypot(lab[1],lab[2])};
 }
 // CIELAB hue arcs of thin clear solutions, and plain words for them.
 const SEEN={purple:[285,328],red:[345,45],pink:[325,30],blue:[205,284],green:[110,204],yellow:[78,112],orange:[45,80]};
 const WORD=[[20,'pembemsi kırmızı'],[45,'kırmızı'],[78,'turuncu'],[112,'sarı'],[204,'yeşil'],[262,'mavi'],[284,'morumsu mavi'],[317,'mor'],[328,'kırmızımsı mor'],[345,'morumsu pembe (eflatun)'],[361,'pembe']];
 const word=h=>WORD.find(x=>h<x[0])[1];
 function glass(r,b){
  const acid=b.ph!==null&&b.ph<=3.9,ids=r.pigments||[];
  if(like(b)!=='drink'||!acid||b.cloud||!['water','spray','dry'].includes(r.kind)||!SEEN[b.colour]||!ids.length||!ids.every(id=>BAND[SAME[id]||id]))return null;
  const d=dose(r,b);if(!d)return null;
  const k=r.kind==='spray'&&r.feed?.theoretical>0?100/r.feed.theoretical:1,mix=(g,keep=1)=>ids.map(id=>[id,g*(r.rows.find(x=>x.id===id)?.pct||0)*k/100*G.e1(id)/10*G.relative(id,b.assay?.[id])*(BLUE(id)?keep:1)]);
  const at=g=>({g,...seenLab(mix(g))}),mid=at(d.g),[from,to]=SEEN[b.colour],inside=from<=to?mid.hue>=from&&mid.hue<=to:mid.hue>=from||mid.hue<=to,gap=x=>{const q=Math.abs(mid.hue-x)%360;return q>180?360-q:q};
  const out={doses:[at(d.low),mid,at(d.high)],bottle:seenLab(mix(d.g*5)),name:inside&&b.colour==='pink'?'pembe':word(mid.hue),goal:{purple:'mor',red:'kırmızı',pink:'pembe',blue:'mavi',green:'yeşil',yellow:'sarı',orange:'turuncu'}[b.colour],hue:round(mid.hue,0),off:inside?0:Math.round(Math.min(gap(from),gap(to)))};
  // The blue is the weak partner: how far does the shade move when 30 % of it is gone?
  if(ids.length>1&&ids.some(BLUE)){const x=seenLab(mix(d.g,.7));out.fade={...x,name:word(x.hue),dE:round(Math.hypot(...x.lab.map((v,i)=>v-mid.lab[i])),1)}}
  return out;
 }

 /* ---------- the customer's product is only the place of use ---------- */
 // This house sells colour. The food recipe belongs to the customer, so only the point of addition is given.
 const WHEN={drink:'Şurup soğuduktan sonra, son sulandırmadan önce.',yogurt:'Fermantasyon bitip yoğurt 20 °C altına soğuyunca.',icecream:'Olgunlaştırma sonunda, dondurucudan hemen önce.',milk:'Isıya dayanıklı renk pastörizasyondan önce, hassas renk aseptik olarak sonra.',cheese:'Peynir 40 °C altına inince, yoğurma sırasında.',mayo:'Suda çözünen renk sirkeli suya, yağ eklenmeden önce.',sauce:'Pişirme bitince, 60 °C altında.',
  cream:'İnceltme bitip kütle 40 °C altına inince.',choco:'Temperlemeden önce, 40–45 °C eriyikte. Su girmesin.',spread:'Krema 40 °C altına inince, son karıştırmada. Su girmesin.',gummy:'Pişirme sonrası 80 °C altında, asitten hemen önce.',candy:'Pişen kütle 120 °C altına inince, yoğururken.',bakery:'Sıvılarla birlikte. Isıya hassas renk hamura değil, pişmeyen kısma verilir.',meat:'Baharatla birlikte, karışım 4 °C altındayken.',snack:'Tamburda çeşni veya yağ ile birlikte.'};
 const useKey=b=>b.spread?'spread':b.choco?'choco':like(b);
 const WHEN_ITEM={cola:'Kola şurubuna, son sulandırmadan önce.',beer:'Kaynatma sonunda veya son filtreden önce.',spirit:'Alkol derecesi ayarlandıktan sonra, filtreden önce. Alkol gam arabik ve nişastayı çöktürebilir, 7 gün deneyin.',mineral:'Aroma şurubuna, gaz verilmeden önce.',butter:'Erimiş yağa, su fazı eklenmeden önce, 65 °C altında.',halva:'Kütle yoğrulurken, 60 °C altına inince.',whip:'Çırpmadan önce soğuk karışıma.',pudding:'Pişirme bitip 80 °C altına inince.',jam:'Pişirme sonunda, asitle birlikte.',jelly:'Jelatin çözeltisi 60 °C altına inince.',marsh:'Çırpma başlamadan, 70 °C altındaki şuruba.',pickle:'Salamura suyuna, doldurmadan önce.',mustard:'Öğütme bitince, sirkeli faza.',soy:'Pastörizasyondan önce, sosun kendisine.',vinegar:'Son filtreden önce, oda sıcaklığında.',pasta:'Hamur suyunda çözüp irmik veya unla birlikte.',cereal:'Ekstrüder suyuna. Isıya hassas renk çıkıştaki kaplama şurubuna.',fish:'İç renk kuterde, yüzey rengi pişirmeden önce şeritlere.',vmeat:'Bitkisel protein su çekerken, nem suyuyla birlikte.',pan:'Kaplama şurubuna, 45 °C altında. Kat kat verip her katı kurutun.',gum:'Sakız mayasına şekerle birlikte, 55 °C altında.',floss:'Kristal şekere kuru karıştırılarak.',sorbet:'Dondurucudan hemen önce.',mix:'Kuru karıştırmanın ikinci yarısında.',cheese:'Süte, mayalamadan hemen önce. Eritme peynirinde eritme sonunda.'};
 const USE_OIL={mayo:'Yağda çözünen renk, emülsiyon kurulmadan önce mayonezin yağına.',cheese:'Yağda çözünen renk, sütün yağına veya eritme sırasında yağ fazına.',bakery:'Hamurun yağı ile birlikte.',meat:'Yağ ve baharatla birlikte, karışım 4 °C altındayken.',snack:'Kaplama yağına karıştırıp tamburda püskürtün.',sauce:'Sosun yağ fazına, emülsiyon kurulmadan önce.'};
 const use=(r,b)=>{const weak=like(b)==='drink'&&(r.pigments||[]).map(get).filter(m=>m.maxC<=60);return {app:b.choco?b.spread?'Çikolata kreması':'Çikolata':b.appName||'Genel gıda',when:(['oil','susp','wo'].includes(r.kind)&&!['butter','halva'].includes(b.app)&&USE_OIL[like(b)]||!b.choco&&WHEN_ITEM[b.app]||WHEN[useKey(b)]||'Isıl işlemden sonra, son karıştırmada.')+(weak&&weak.length?' Müşteriniz şişeyi dolumdan sonra ısıtıyorsa (sıcak dolum veya tünel pastörizasyonu) '+weak.map(m=>m.name.toLocaleLowerCase('tr')).join(', ')+' zarar görebilir. Numuneyi müşterinin sıcaklık ve süresiyle sınayın.':''),
  ...like(b)==='drink'&&(r.pigments||[]).includes('spirulina_acid')?{market:'Isıya daha dayanıklı mavi gerekiyorsa pazara bakın: gardenya mavisi ve kelebek sarmaşığı ABD’de içecekler için onaylıdır, AB listesinde bulunamadı. Jagua mavisi için EFSA görüşü olumludur, AB izin kararı bulunamadı.',marketSource:['FDA gardenya mavisi duyurusu (2025)','https://www.fda.gov/news-events/press-announcements/fda-approves-gardenia-genipin-blue-color-additive-while-encouraging-faster-phase-out-fdc-red-no-3']}:{},dose:dose(r,b)}};

 /* ---------- production line of the colour itself ---------- */
 // [stage, setting, release check]. House starting values, each is confirmed on the first three batches.
 const PLANT={
  oil:['Azot örtülü ceketli tank, 45–50 °C, 20–30 dakika|Damla testinde tane yok, nem %0,5 altı','100 µm süzgeç|Süzgeçte pigment kalıntısı yok','25–30 °C’ye soğutun, azotla, ışık geçirmez kaba doldurun|Üst boşluk azotlu, kap dolu'],
  plated:['Renkli yağı 45–50 °C’de tek faz yapın|Kristal ve topak yok','Şerit karıştırıcıda taşıyıcıya 5–10 dakikada püskürtün, 15 dakika daha karıştırın|Avuçta topak kalmıyor','Silikayı verin, 1 mm elekten geçirin, metal arayın|Üst-orta-alt renk farkı ΔE 1 altı','Işık ve oksijen geçirmez torba|Nem %1 altı, yağ sızması yok'],
  milled:['Emülgatörü yağda 55–60 °C’de çözüp 30 °C’ye soğutun, tozu 15 dakikada yedirin|Kuru topak yok, toz nemi %5 altı','Sepetli bilyalı değirmen, 2 mm bilye, ürün 20–25 °C, 2–4 saat|D90 5 µm altı','100 µm süzgeç, yavaş karıştırma|Bilye ve kırık parça yok','Azotla doldurun, kullanmadan önce karıştırma notu yazın|7 günde sert tortu yok'],
  susp:['Emülgatörü yağda 55–60 °C’de çözüp 30 °C’ye soğutun, tozu 15 dakikada yedirin|Kuru topak yok, toz nemi %5 altı','Sepetli bilyalı değirmen, 2 mm bilye, ürün 20–25 °C, 2–4 saat|D90 10 µm altı, hedef 5 µm','Vakumda 15 dakika hava alma, 100 µm süzgeç|Kabarcık ve iri tane yok','Işık geçirmez kaba doldurun|7 günde sert tortu yok'],
  water:['Karıştırmalı tank, sıra: su, şurup veya gliserin, tuz-asit, renk|Tortu yok, pH hedefin ±0,2’si','Çözünen renk 5–10 µm, tanecikli renk 100 µm süzgeç|Filtre basıncı ani yükselmiyor','Pigment dayanıyorsa 85 °C 30 saniye, dayanmıyorsa temiz soğuk dolum|Maya-küf ve toplam canlı şartname altında','Tam dolu koyu kap, 4 °C|Sızdırmaz kapak, lot etiketi'],
  wo:['Yağ ve PGPR 45–50 °C’de berrak, sulu renk ayrı tankta 30 °C altında|İki fazda da topak yok','Sulu fazı yağa 15 dakikada verin, rotor-stator 20 dakika, sonra 100–200 bar iki geçiş|Damlacık 1–3 µm, suya damlatınca dağılmıyor','25 °C’ye soğutup 100 µm süzgeç|Altta renkli su yok','Kapalı kap, serin depo|3000 g 10 dakika ayrılma yok'],
  ow:['Gamı veya nişastayı ıslatın, yağ fazını 50–55 °C’de hazırlayın|Topak ve kristal yok','Rotor-stator, sonra 200–300 bar iki geçiş|D50 0,8 µm altı, 2 µm üstü yok','Asit ve koruyucuyu en son verin|pH 3,5–4,2 (ürün tipine göre)','25 °C altında süzüp doldurun|3000 g 10 dakika halka yok'],
  solubil:['Rengi polisorbat 80’de azot altında çözün. Kristal renk 75–80 °C, yağlı ekstrakt 40–60 °C, 25–30 dakika|Işığa karşı damlada tane yok','50 °C’ye soğutun, propilen glikol veya gliserinle seyreltin, 15 dakika|Tek faz, parlak','Soğutup süzün ve doldurun|%0,1 suda berrak'],
  dry:['Bütün tozları 500 µm elekten geçirin|Elek üstü topak yok','Basamaklı ön karışım, sonra 10–15 dakika ana karışım, doluluk %50–70|Üst-orta-alt renk farkı ΔE 1 altı','Mıknatıs ve metal dedektörü|Yabancı madde yok','Nem bariyerli torba, oda nemi %50 altı|Nem %5 altı, su aktivitesi 0,35 altı'],
  spray:['Taşıyıcıyı ve rengi çözün, 120 µm süzün|Kuru madde ve viskozite her partide aynı','Kolon tipi kurutucu, çıkış sıcaklığını besleme hızıyla sabit tutun|Çıkış hedefin ±3 °C’si','Siklon altından kuru havada alın, 250 µm elek|Nem %3–5, yanık tane yok','Mıknatıs, nem bariyerli torba|Su aktivitesi 0,30 altı, suda tam çözünme']};
 const STAGE={oil:['Çöz ve karıştır','Süz','Doldur'],milled:['Ön dağıt','Öğüt','Süz','Doldur'],susp:['Ön dağıt','Öğüt','Hava al ve süz','Doldur'],water:['Karıştır','Süz','Koru','Doldur'],wo:['İki fazı hazırla','Emülsiyon yap','Soğut ve süz','Doldur'],ow:['Fazları hazırla','Homojenize et','Ayarla','Doldur'],solubil:['Rengi çöz','Seyrelt','Doldur'],plated:['Yağı hazırla','Püskürt','Akıcılığı ayarla','Doldur'],dry:['Ele','Karıştır','Metal ara','Doldur'],spray:['Beslemeyi hazırla','Kurut','Topla ve ele','Doldur']};
 const caustic=r=>r.kind==='water'&&(r.rows||[]).some(x=>x.id==='koh');
 function plant(r){
  const key=r.kind==='oil'&&r.pigments.includes('curcumin')?'milled':r.kind==='dry'&&r.pigments.every(id=>get(id).phase==='oil')?'plated':r.kind;if(!PLANT[key])return null;
  const cut=x=>x.split('|'),rows=PLANT[key].map((x,i)=>[STAGE[key][i],...cut(x)]);
  if(key==='water'){
   const parts=r.rows||[],coarse=parts.some(x=>get(x.id).phase==='dispersion'),thick=solids(parts)>58,cold=r.pigments.some(id=>get(id).maxC<=70);
   rows[1][1]=coarse?'100 µm süzgeç, pigment taneciği süzgeçte kalmamalı':thick?'100 µm süzgeç, yoğun şurup ince filtreden geçmez':'5–10 µm filtre';
   const caustic=parts.some(x=>x.id==='koh');
   rows[2][1]=caustic?'Isıtmayın. pH 10 üstünde maya ve küf çoğalamaz. Kapalı hatta doldurun, alüminyum parça kullanmayın':cold?'Isıtmayın. Temiz hammadde kullanın, hattı 85 °C suyla sıhhileştirin, 25 °C altında kapalı dolum yapın':'85 °C 30 saniye, hemen 25 °C altına soğutun';
  }
  if(caustic(r)){rows[0][1]='Karıştırmalı paslanmaz tank, sıra: su, gliserin, alkali çözeltisi, renk. Gözlük ve eldiven kullanın';rows[2][2]='pH 10 altına düşmedi, toplam canlı şartname altında';rows[3]=['Doldur','Tam dolu, ışık geçirmez plastik (HDPE) kap, serin depo','Sızdırmaz kapak, aşındırıcı uyarısı ve lot etiketi']}
  if(key==='ow'&&gentle(r.pigments))rows[2]=['Ayarla','Asit eklemeyin. 72–75 °C’de 15 saniye tutup hemen 4 °C’ye soğutun','pH 6–7, renk yeşil, mikrobiyoloji şartname altında'];
  const std=['Standartlaştır','Aynı seyreltmede absorbans ve L*a*b* ölçün. Güçlü lotu '+(['dry','spray'].includes(key)?'taşıyıcıyla':['oil','milled','susp','wo'].includes(key)?'yağla':'kendi taşıyıcısıyla')+' seyreltin','Renk gücü hedefin ±%5’i, referansa göre ΔE 2 altı'];
  if(key==='spray')rows.splice(3,0,std);else rows.splice(rows.length-1,0,std);
  const cu=r.pigments.some(id=>/^cu_/.test(id));
  rows.unshift(['Hammadde kabul','Her pigment lotunda renk gücü, nem'+(cu?', toplam ve serbest bakır':'')+', ağır metal, pestisit ve mikrobiyoloji belgesi isteyin','Kendi ölçtüğünüz renk gücü belgeyle ±%5 uyumlu']);
  const out=key==='spray'&&r.feed?.theoretical?r.feed.theoretical*.85:97;
  return {rows,out:round(out,1),loss:key==='spray'?'100 kg besleme çözeltisinden, %85 toplama varsayımıyla':'100 kg partiden, %3 tank ve filtre kaybı varsayımıyla'};
 }
 // Which pigments this plant could extract itself, as a sentence the adviser understands.
 const SOURCE=[[/chlorophyll|spinach/,'Klorofil'],[/^safflower/,'Aspir'],[/^spirulina/,'Spirulina'],[/^lutein/,'Lutein'],[/curcumin|turmeric/,'Zerdeçal'],[/paprika|pepper_ground/,'Paprika'],[/^annatto/,'Annatto'],[/lycopene|tomato_col/,'Likopen'],[/^beet/,'Pancar'],[/^black_carrot/,'Siyah havuç'],[/radish/,'Turp'],[/purple_potato/,'Mor patates'],[/red_cabbage/,'Kırmızı lahana'],[/grape_skin/,'Üzüm kabuğu'],[/hibiscus/,'Hibiskus'],[/elderberry/,'Mürver'],[/beta_carotene|carrot_juice/,'Turuncu havuç'],[/carmine/,'Koşnil']];
 const sources=ids=>[...new Set(ids.map(id=>SOURCE.find(x=>x[0].test(id))?.[1]).filter(Boolean))].map(x=>x+' ekstraksiyonu');

 // First row takes the balance. [name, %, why]
 const line=text=>text.split('|').map(x=>{const [name,pct,why]=x.split(':');return {name,pct:pct==='*'?null:Number(pct),why}});
 /* ---------- different products, not another copy of the same one ---------- */
 // title | what it is | recipe with * as balance | colour strength against a drink | form kinds | when better | watch | sentence that designs it
 const IDEAS={
  seasoning:[['Yağlı marinat','Çeşni yağda askıda kalır, ete sürülür.','Ayçiçek yağı:*|Çeşni karışımı:38|Su:0|Lesitin:0.3',0,'','Yapışma daha iyidir, renk parlar.','Su girerse küflenir, kuru kap kullanın.','yağ bazlı turuncu marinat rengi'],
   ['Püskürtülen kaplama bulamacı','Cips hattında tek adımda verilir.','Ayçiçek yağı:*|Çeşni karışımı:45|Lesitin:0.5',0,'','Toz kaybı ve hava kirliliği azalır.','Nozul tıkanmasın diye 150 µm elekten geçirin.','cips çeşnisi paprika'],
   ['Sıvı sos bazı','Aynı tat, şişede.','Su:*|Çeşni karışımı:14|Şeker:12|Sirke (%5 asit):12|Modifiye nişasta:3',0,'','Yeni raf ve daha yüksek birim fiyat.','pH 4 altı ve sıcak dolum doğrulanmalı.','barbekü sosu için kırmızı']],
  glaze:[['Toz parlatıcı karışımı','Kullanıcı suyla açar.','Tapyoka dekstrini:*|Glukoz tozu:30|Şeker:15',0,'','Nakliye ucuz, koruyucu gerekmez.','Topaklanmaması için önce kuru karıştırın.','pasta ve meyve parlatıcısı'],
   ['Püskürtmeye hazır jel','Fırın ve pastane için ılık püskürtülür.','Su:*|Glukoz şurubu:38|Şeker:20|Pektin:1|Sitrik asit:0.4|Sodyum sitrat:0.3',0,'','Fırçaya göre hızlı ve eşit kat verir.','Nozul sıcaklığı 60–80 °C tutulmalı.','meyve parlatıcısı'],
   ['Renkli parlatıcı','Renk ve parlaklık tek katta.','Su:*|Gam arabik:30|Glukoz şurubu:12|Şeker:8',0,'','Bir işlem adımı azalır.','Renk suda çözünür olmalı, ayrı ton denemesi yapın.','draje kaplaması için kırmızı']],
  extraction:[['Sprey kurutulmuş renk tozu','Konsantre taşıyıcıyla kurutulur.','Renk konsantresi (40 °Bx):*|Maltodekstrin:28|Su:12',0,'','Soğuk zincir gerekmez, stok kolaylaşır.','Çıkış sıcaklığı rengi belirler.','sprey kurutma için kırmızı'],
   ['Renklendirici gıda şurubu','Reçinesiz, yalnız süzme ve koyulaştırma.','Meyve-sebze konsantresi:*|Glukoz şurubu:14|Limon suyu:4',0,'','E-kodsuz etiket adayıdır, hat daha basittir.','Renk gücü düşüktür, doz artar.','E-kodsuz kırmızı sıvı'],
   ['Posadan lif tozu','Ekstraksiyondan kalan posa kurutulup öğütülür.','Kurutulmuş posa:*|Maltodekstrin:10',0,'','Atık maliyeti gelire döner, fırın ürününe lif olur.','Çözücü kullanıldıysa kalıntı ve mikrobiyoloji ölçülmeden gıda olmaz.','fırın ürünü için kahverengi']]};
 // For a colour request the alternatives are the other colour routes, never a food recipe.
 function ideas(b){
  return (IDEAS[b.family]||[]).map(([title,what,text,,,better,watch,ask])=>{
   const rows=line(text),m=rows.find(x=>x.pct===null);m.pct=round(100-rows.reduce((a,x)=>a+(x.pct||0),0),3);
   return {title,what,rows:rows.filter(x=>x.pct>0),route:null,better,watch,ask:{text:ask.replace('{renk}','kırmızı'),family:/çeşni/.test(ask)?'seasoning':/parlatıcı/.test(ask)?'glaze':'colour'}};
  });
 }

 const api={WEAK_WO,OBSERVER,like,forms,ALKALI,gentle,GRIT_IDS:GRIT,TASTE,OILS:OIL,SHADES,shade,palette,shares,matrix,solids,carriers,fit,dose,doseText,use,plant,sources,ideas,glass,seenLab,NEED,IDEAS,GRIT,RED_BLUE};
 if(node)module.exports=api;else root.CLDesigner=api;
})(globalThis);
