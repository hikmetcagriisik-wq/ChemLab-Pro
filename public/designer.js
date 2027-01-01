'use strict';
// Design knowledge behind the adviser: one matrix per pigment instead of one template for all,
// shade blends, fit to the real product, strength-based dose, finished-product trial recipes
// and different product ideas. General technical starting points, never supplier data or limits.
(function(root){
 const node=typeof module!=='undefined'&&module.exports;
 const C=node?require('./ingredient-catalog'):root.CLCatalog,E=node?require('./evaluation'):root.CLEval;
 const NEED=E.NEED,get=C.get,f=(v,d=2)=>Number(v).toLocaleString('tr-TR',{maximumFractionDigits:d}),round=(v,n=4)=>Number(v.toFixed(n));
 const RED_BLUE=new Set(['black_carrot','red_radish','purple_potato','red_cabbage','grape_skin','hibiscus','elderberry']);
 const BLUE=id=>/^spirulina/.test(id);

 /* ---------- shade: what the person really pictures ---------- */
 // [name, colour, pattern, note, water, clean, oil, susp]. A blend is ids with shares: a:90+b:10.
 const SHADES=[
  ['vişne çürüğü','red',/visne curug|visne rengi|\bvisne\b(?! sos)|\bbordo|koyu kirmizi/,'Koyu, mavi alt tonlu kırmızı. Parlaklığı düşürmek için antosiyaninin yanına az kahverengi konur, turuncu veren domates ve paprika elenir.','black_carrot:86+caramel_d:14|beet:86+caramel_d:14|black_carrot','black_carrot_juice:90+burnt_sugar:10|beet_juice:90+burnt_sugar:10|black_carrot_juice','','beet_powder:90+cocoa:10'],
  ['gül kurusu','pink',/gul kurusu/,'Grileşmiş, tozlu pembe. Pembeye çok az kahverengi eklenir.','beet:88+caramel_d:12|red_radish:88+caramel_d:12','beet_juice:88+burnt_sugar:12|radish_juice:88+burnt_sugar:12','','beet_powder:90+cocoa:10'],
  ['somon','pink',/somon/,'Turuncuya dönük açık pembe. Pembe pigmente sarı veya turuncu eşlik eder.','red_radish:90+safflower:10|beet:70+safflower:30','radish_juice:90+safflower:10|beet_juice:60+carrot_juice:40','paprika','beet_powder:60+pepper_ground:40'],
  ['mercan','orange',/mercan|kiremit/,'Kırmızıya dönük turuncu.','red_radish:60+safflower:40','radish_juice:60+safflower:40','paprika','pepper_ground'],
  ['şeftali','orange',/seftali|kayisi/,'Açık, sarıya yakın turuncu.','safflower:55+red_radish:45','carrot_juice|safflower:55+radish_juice:45','beta_carotene|annatto_bixin','safflower:60+pepper_ground:40'],
  ['altın sarısı','yellow',/altin sari|hardal/,'Sıcak, turuncuya dönük sarı.','safflower:80+red_radish:20','safflower:50+carrot_juice:50|turmeric_root:70+pepper_ground:30','curcumin:65+paprika:35|lutein','turmeric_root:70+pepper_ground:30'],
  ['domates kırmızısı','red',/domates|ketcap/,'Turuncu alt tonlu kırmızı.','red_radish:85+safflower:15|carmine','tomato_col|radish_juice:85+safflower:15','paprika|lycopene','pepper_ground'],
  ['fıstık yeşili','green',/fistik/,'Sarısı baskın açık yeşil. Mavi payı az tutulur.','safflower:72+spirulina:28|safflower:50+cu_chlorophyllin:50','safflower:72+spirulina:28|safflower:30+spinach:70','lutein:45+cu_chlorophyll:55|curcumin:50+cu_chlorophyll:50|lutein:15+chlorophyll:85','safflower:72+spirulina:28|spinach:70+safflower:30'],
  ['nane yeşili','green',/\bnane/,'Mavisi baskın serin yeşil.','safflower:45+spirulina:55','safflower:45+spirulina:55','cu_chlorophyll','safflower:45+spirulina:55'],
  ['zeytin yeşili','green',/zeytin/,'Sarı-kahve alt tonlu donuk yeşil.','safflower:45+cu_chlorophyllin:35+caramel_d:20|safflower:85+spirulina:15','spinach:85+burnt_sugar:15|safflower:85+spirulina:15','chlorophyll|cu_chlorophyll','spinach:85+cocoa:15'],
  ['turkuaz','blue',/turkuaz/,'Yeşile dönük mavi. Maviye çok az sarı eklenir.','spirulina:82+safflower:18','spirulina:82+safflower:18','','spirulina:82+safflower:18'],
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
 const DEFAULT={'safflower+spirulina':[65,35],'safflower+spirulina_acid':[65,35],'safflower+red_radish':[45,55],'safflower+radish_juice':[45,55],'beet+spirulina':[60,40],'beet_juice+spirulina':[60,40],'beet_powder+spirulina':[60,40],'purple_potato+spirulina_acid':[70,30]};
 const TONE={'fıstık yeşili':[72,28],'zeytin yeşili':[85,15],'çimen yeşili':[70,30],'nane yeşili':[45,55]};
 const seen=(ids,b)=>ids.length===1?[100]:b?.shares?.[ids.join('+')]||ids[0]==='safflower'&&BLUE(ids[1])&&TONE[b?.tone?.name]||DEFAULT[ids.join('+')]||ids.map(()=>100/ids.length);
 const shares=(ids,b)=>{const m=seen(ids,b).map((v,i)=>v*(NEED[ids[i]]||1)),t=m.reduce((a,x)=>a+x,0);return m.map(x=>x*100/t)};

 /* ---------- one matrix per pigment ---------- */
 const parse=text=>Object.fromEntries(text.split(' ').map(x=>{const [id,v]=x.split(':');return [id,Number(v)]}));
 // kind → pigment → load and helpers in % w/w; water or oil fills to 100.
 const PURE={ // colouring foods, no E code: the juice itself is the syrup, it only needs a finish
  black_carrot_juice:'load:78 glucose_syrup:14 lemon_juice:4',purple_potato_juice:'load:76 glucose_syrup:15 lemon_juice:4.5',radish_juice:'load:74 glucose_syrup:18 lemon_juice:5',beet_juice:'load:78 glucose_syrup:15 lemon_juice:1',carrot_juice:'load:80 glucose_syrup:13 lemon_juice:2',
  safflower:'load:35 invert_syrup:50 lemon_juice:2',spirulina:'load:12 sucrose:48',spinach:'load:38 invert_syrup:46',burnt_sugar:'load:78 glucose_syrup:12',malt_extract:'load:82 glucose_syrup:8',cocoa:'load:22 invert_syrup:48',tomato_col:'load:68 invert_syrup:20 lemon_juice:2',
  turmeric_root:'load:14 invert_syrup:56 lemon_juice:2',pepper_ground:'load:16 invert_syrup:54 lemon_juice:2',rice_starch:'load:32 invert_syrup:28',beet_powder:'load:25 invert_syrup:50 lemon_juice:1'};
 const ACIDIC='glycerin:18 citric:0.6 na_citrate:0.2 k_sorbate:0.1';
 const WATER={black_carrot:'load:35 '+ACIDIC,red_radish:'load:30 '+ACIDIC,purple_potato:'load:36 '+ACIDIC,red_cabbage:'load:30 '+ACIDIC,grape_skin:'load:40 '+ACIDIC,hibiscus:'load:35 '+ACIDIC,elderberry:'load:35 '+ACIDIC,
  beet:'load:45 glycerin:22 ascorbic:0.3 citric:0.15 na_citrate:0.3 k_sorbate:0.1',carmine:'load:6 glycerin:45 k_carbonate:0.4',spirulina:'load:12 sucrose:42 na_citrate:0.5 citric:0.05 k_sorbate:0.1',spirulina_acid:'load:12 sucrose:42 na_citrate:0.3 citric:0.05 k_sorbate:0.1',
  safflower:'load:35 glucose_syrup:20 glycerin:8 citric:0.4 na_citrate:0.3 k_sorbate:0.1',cu_chlorophyllin:'load:10 glycerin:15 k_carbonate:0.3',annatto_norbixin:'load:8 glycerin:10 k_carbonate:0.8',caramel_a:'load:76',caramel_c:'load:70',caramel_d:'load:70',burnt_sugar:'load:78',
  vegetable_carbon:'load:18 glycerin:35 xanthan:0.3 na_citrate:0.2 citric:0.05 k_sorbate:0.1',calcium_carbonate:'load:35 glycerin:15 xanthan:0.3'};
 const WO={carmine:5,spirulina:12,spirulina_acid:12,cu_chlorophyllin:7,annatto_norbixin:6,safflower:22,beet:26,caramel_a:30,caramel_d:28};
 const OIL={curcumin:['mct',4],lutein:['ho_sunflower',10],beta_carotene:['ho_sunflower',10],lycopene:['ho_sunflower',6],annatto_bixin:['ho_sunflower',5],paprika:['ho_sunflower',30],cu_chlorophyll:['mct',10],chlorophyll:['mct',12]};
 const OW={curcumin:1.5,lutein:4,beta_carotene:3,lycopene:3,annatto_bixin:3,paprika:8,cu_chlorophyll:5,chlorophyll:6};
 const SOLUBIL={curcumin:4,lutein:4,beta_carotene:3,paprika:6,annatto_bixin:3,cu_chlorophyll:5,chlorophyll:5};
 const SUSP={beet_powder:32,pepper_ground:30,spirulina:12,safflower:25,turmeric_root:20,spinach:26,cocoa:36,vegetable_carbon:15,rice_starch:40};
 const DRY={carmine:8,cu_chlorophyllin:12,annatto_norbixin:10,vegetable_carbon:20,spirulina:30,spirulina_acid:30,caramel_a:70,caramel_d:60,burnt_sugar:60,cocoa:70,malt_extract:60,pepper_ground:60,tomato_col:50,calcium_carbonate:50,rice_starch:60};
 const sugary=b=>['gummy','candy','bakery','icecream','yogurt','milk','drink','cream'].includes(b.app);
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
   while(rows.reduce((a,r)=>a+r.pct,0)>99){const big=rows.filter(r=>!ids.includes(r.id)).sort((a,z)=>z.pct-a.pct)[0];big.pct=round(big.pct-2)}
   return fill(rows,'water');
  }
  if(kind==='susp')return fill([...colour(round(mixed(ids,s,SUSP,25),1)),...pure?[]:[{id:'lecithin_sf',pct:.5},{id:'toco_mix',pct:.2}]],b.choco&&!b.spread?'cocoa_butter':b.app==='cream'&&!b.spread?'palm_olein':'ho_sunflower');
  if(kind==='oil'){const base=b.spread?'ho_sunflower':b.choco?'cocoa_butter':OIL[ids[0]]?.[0]||'mct';return fill([...colour(round(mixed(ids,s,OIL,10),1)),{id:'toco_mix',pct:.2},...ids.includes('paprika')?[{id:'rosemary',pct:.2}]:[],...ids.some(id=>['curcumin','lutein','beta_carotene','lycopene','annatto_bixin'].includes(id))?[{id:'lecithin_sf',pct:.5}]:[]],base)}
  if(kind==='wo'){
   const c=round(mixed(ids,s,WO,24),1),blue=ids.some(BLUE),rows=[...colour(c),{id:blue?'sucrose':'glycerin',pct:blue?8:5}],water=round(35-c-rows.at(-1).pct);
   if(water>0)rows.push({id:'water',pct:water});
   return fill([...rows,{id:'pgpr',pct:4},{id:'toco_mix',pct:.2}],'ho_sunflower');
  }
  if(kind==='solubil')return fill([...colour(round(mixed(ids,s,SOLUBIL,5),1)),{id:'ps80',pct:36},{id:'mct',pct:4},{id:'glycerin',pct:18},{id:'toco_mix',pct:.1}],'water');
  if(kind==='ow'&&!pure){
   const c=round(mixed(ids,s,OW,5),1);
   if(b.cloud)return fill([...colour(c),{id:'coconut',pct:7},...b.app==='drink'?[{id:'ester_gum',pct:3}]:[],{id:'gum_arabic',pct:20},{id:'toco_mix',pct:.1},{id:'citric',pct:.3},{id:'k_sorbate',pct:.1}],'water');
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
 const SOLID={glucose_syrup:.8,invert_syrup:.75,sucrose:1,glycerin:.99,lemon_juice:.5,gum_arabic:.9,osa_starch:.95,burnt_sugar:.72,malt_extract:.78,caramel_a:.7,caramel_c:.65,caramel_d:.62,tomato_col:.3,water:0};
 const solids=rows=>round(rows.reduce((a,r)=>a+r.pct*(SOLID[r.id]??(/_juice$/.test(r.id)?.65:get(r.id).phase==='oil'?1:.93)),0),0);

 /* ---------- does it fit the real product? ---------- */
 const GRIT=new Set(['pepper_ground','turmeric_root','beet_powder','cocoa','spinach','rice_starch','calcium_carbonate','tomato_col','vegetable_carbon']);
 const TASTE={pepper_ground:[35,'biber tadı'],tomato_col:[35,'domates tadı'],turmeric_root:[22,'topraksı zerdeçal tadı'],spinach:[14,'ıspanak tadı'],radish_juice:[7,'turp kokusu'],red_radish:[3,'hafif turp kokusu'],beet_powder:[8,'pancar tadı']};
 const SWEET=new Set(['drink','yogurt','icecream','candy','gummy','cream','bakery','milk']);
 const SAVOURY=new Set(['meat','snack','mayo','cheese']);
 function fit(r,b){
  let delta=0;const good=[],bad=[],hit=(n,text)=>{delta-=n;bad.push(text)},plus=(n,text)=>{delta+=n;good.push(text)};
  const wet=['water','ow','solubil','wo','dry','spray'].includes(r.kind),grit=r.pigments.filter(id=>GRIT.has(id));
  if(b.app==='drink'&&grit.length&&!b.cloud)hit(45,grit.map(id=>get(id).name).join(', ')+' içecekte çözünmez. Dipte tortu ve kumlu his yapar.');
  else if(b.app==='drink'&&grit.length)hit(grit.some(id=>['pepper_ground','turmeric_root','tomato_col'].includes(id))?45:20,'Tanecik dibe çöker, bulanıklık kalıcı olmaz.');
  else if(['gummy','candy'].includes(b.app)&&grit.length&&wet)hit(15,'Tanecik berrak şekerde benek yapar.');
  if(SWEET.has(b.app)||b.sweet)for(const id of r.pigments)if(TASTE[id])hit(TASTE[id][0],'Tatlı üründe '+TASTE[id][1]+' belli olur.');
  if(SAVOURY.has(b.app)&&r.pigments.some(id=>['cocoa','burnt_sugar','malt_extract'].includes(id)))hit(8,'Kavruk tat tuzlu üründe öne çıkabilir.');
  if(b.cloud){if(r.kind==='ow')plus(45,'Yağ damlacıkları ışığı dağıtır, istenen kalıcı bulanıklığı verir.');else if(r.pigments.includes('carrot_juice'))plus(14,'Havuç suyundaki doğal karoten parçacıkları hafif bulanıklık verir.');else if(['water','solubil'].includes(r.kind)&&!grit.length)hit(10,'Yalnız rengi verir. Bulanıklığı ürüne renksiz bir O/W emülsiyon veya meyve suyuyla ayrıca ekleyin.')}
  if(b.clear){if(r.kind==='ow'||r.pigments.includes('carrot_juice'))hit(40,'Ürünü bulandırır, berrak istediniz.');if(grit.length)hit(50,'Berrak üründe görünür tanecik bırakır.');if(r.kind==='solubil')plus(20,'Yağda çözünen rengi berrak dağıtır.')}
  if(b.system&&b.system===r.kind)plus(40,'İstediğiniz emülsiyon tipi budur.');
  if(b.choco){
   const oils=r.rows.filter(x=>['mct','ho_sunflower','sunflower','rapeseed','palm_olein','coconut'].includes(x.id)).reduce((a,x)=>a+x.pct,0);
   if(b.spread){if(r.kind==='wo')hit(45,'İçindeki su, yağlı kremayı koyulaştırır ve raf ömrünü kısaltır.');else if(['oil','susp'].includes(r.kind))plus(12,'Taşıyıcı sıvı yağdır, kremanın sürülebilir dokusunu sertleştirmez.')}
   else if(oils>20)hit(45,'Sıvı yağ kakao yağını yumuşatır. Çikolatada matlaşma ve yağ beyazlaması yapar.');
   if(['water','ow','solubil'].includes(r.kind))hit(35,'Su, erimiş çikolatayı anında kalınlaştırır.');
   if(['dry','spray'].includes(r.kind))hit(8,'Toz yağda çözünmez. Kremayla birlikte 25 µm altına öğütülmezse dilde kum gibi hissedilir.');
   if(r.rows.some(x=>x.id==='cocoa_butter'))plus(12,'Taşıyıcı kakao yağıdır, çikolatanın kristal yapısına uyar.');
  }
  const off=E.offset(r.rows,b);if(off>12){delta-=Math.round((off-12)*.7);if(off>22)bad.push('Tek başına istenen tona tam oturmaz, renk çemberinde yaklaşık '+Math.round(off)+'° uzaktadır.')}
  if(r.kind==='solubil'&&!b.clear&&!['drink','gummy','candy'].includes(b.app))hit(18,'Polisorbatlı berrak form opak üründe gereksiz emülgatör ekler.');
  if(r.clean&&r.kind==='ow'&&r.rows.some(x=>x.id==='pea_protein')&&b.ph!==null&&b.ph<6)hit(50,'Bezelye proteini asitli üründe çöker.');
  if(b.app==='meat'&&r.rows.some(x=>get(x.id).code&&get(x.id).group==='colour'))hit(4,'Et ürünlerinde renklendirici izni ürün türüne göre değişir. Önce kategoriyi doğrulayın.');
  const d=dose(r,b);if(d&&d.pct>4)hit(d.pct>8?15:7,'Yeterli renk için üründe yaklaşık %'+f(d.pct,1)+' gerekir. Tadı ve kuru maddeyi değiştirir.');
  return {delta,good,bad};
 }

 /* ---------- dose from colour strength ---------- */
 const LOOK={drink:[1,'berrak sıvı'],gummy:[1.3,'yarı saydam jel'],candy:[1.5,'şeker katı'],yogurt:[2,'beyaz ve opak ürün'],milk:[1.6,'beyaz ve opak ürün'],icecream:[2.2,'havalı ve opak ürün'],cheese:[2,'opak ürün'],mayo:[2.2,'opak ürün'],sauce:[2.5,'koyu kıvamlı ürün'],cream:[3,'opak yağlı krema'],bakery:[3,'pişince rengi azalan hamur'],meat:[3,'koyu zeminli ürün'],snack:[4,'kuru yüzey kaplaması']};
 function dose(r,b){
  const colours=r.rows.filter(x=>NEED[x.id]);if(!colours.length||r.line)return null;
  // A spray feed is dosed as the finished powder, not as the wet feed.
  const k=r.kind==='spray'&&r.feed?.theoretical>0?100/r.feed.theoretical:1,strength=colours.reduce((a,x)=>a+x.pct*k/100/NEED[x.id],0),[factor,look]=LOOK[b.app]||[1.5,'genel ürün'];
  const g=factor*(b.strong?2:b.pale?.4:1)/strength,nice=v=>Number(v.toPrecision(2));
  const safe=Math.min(g,150);
  return {g:nice(safe),low:nice(safe/2),high:nice(Math.min(safe*2,200)),pct:nice(safe/10),look,...g>150?{capped:true}:{}};
 }
 const doseText=(r,b)=>{const d=dose(r,b);if(!d)return null;return '1 kg üründe '+f(d.low)+' – '+f(d.g)+' – '+f(d.high)+' g ile üç numune yapın (ortadaki ≈ %'+f(d.pct,3)+'). '+(r.kind==='spray'?'Miktar kurutulmuş toz içindir. ':'')+'Tipik ticari renk gücü ve '+d.look+' varsayıldı. Tedarikçinin renk değeri farklıysa dozu oranla düzeltin. Bu, izin verilen sınır değildir.'+(d.capped?' İstenen ton için gereken miktar üründe gerçekçi değil, doz %15’te kesildi. Başka pigment seçin.':'')};

 /* ---------- a trial recipe of the finished food ---------- */
 // First row takes the balance. [name, %, why]
 const line=text=>text.split('|').map(x=>{const [name,pct,why]=x.split(':');return {name,pct:pct==='*'?null:Number(pct),why}});
 const FOOD={
  drink:['Asitli içecek','Su:*:Ana bileşen|Şeker:9.5:Tat ve dolgunluk|Sitrik asit:0.18:Ekşilik ve koruma|Sodyum sitrat:0.04:pH’ı sabitler|Doğal aroma:0.08:Renge uyan tat','Şurup soğuduktan sonra, son sulandırmadan önce.'],
  yogurt:['Renkli yoğurt','Sade yoğurt:*:Ana bileşen|Şeker:6:Tat|Meyve püresi:5:Renge uyan doğal tat','Fermantasyon bitip yoğurt 20 °C altına soğuyunca.'],
  icecream:['Dondurma karışımı','Süt:*:Ana bileşen|Krema (%35 yağ):18:Yumuşaklık|Şeker:14:Tat ve donma noktası|Yağsız süt tozu:5:Gövde|Glukoz şurubu:4:İri buz kristalini önler|Stabilizör karışımı:0.4:Erimeyi yavaşlatır','Olgunlaştırma sonunda, dondurucudan hemen önce.'],
  milk:['Aromalı süt','Süt:*:Ana bileşen|Şeker:5:Tat|Karragenan:0.02:Çökmeyi önler|Doğal aroma:0.08:Tat','Isıya dayanıklı renk pastörizasyondan önce, hassas renk aseptik olarak sonra.'],
  cheese:['Sürülebilir peynir','Taze krem peynir:*:Ana bileşen|Krema:10:Sürülebilirlik|Tuz:0.8:Tat','Peynir 40 °C altına inince, yoğurma sırasında.'],
  mayo:['Renkli mayonez','Ayçiçek yağı:*:Yağ fazı|Su:12:Sulu faz|Pastörize yumurta sarısı:7:Emülgatör|Sirke (%5 asit):6:Koruma ve tat|Şeker:2:Denge|Hardal:1.5:Emülsiyona destek|Tuz:1.2:Tat','Yağ eklemeden önce sulu faza.'],
  sauce:['Domatesli sos','Su:*:Ana bileşen|Domates salçası:28:Gövde ve renk|Şeker:14:Denge|Sirke (%5 asit):9:Koruma|Modifiye nişasta:2.5:Kıvam|Tuz:2:Tat|Baharat:0.3:Tat','Pişirme bitince, 60 °C altında.'],
  sweetsauce:['Tatlı sos','Su:*:Ana bileşen|Şeker:32:Tat ve koruma|Glukoz şurubu:20:Parlaklık, kristali önler|Meyve püresi:18:Tat ve gövde|Pektin:0.5:Kıvam|Sitrik asit:0.4:Koruma ve jel','Pişirme bitince, 60 °C altında.'],
  cream:['Yağlı dolgu kreması','Pudra şekeri:*:Gövde ve tat|Bitkisel katı yağ:32:Yağ fazı|Yağsız süt tozu:12:Süt tadı|Lesitin:0.4:Akışkanlık|Vanilin:0.03:Tat','İnceltme bitip kütle 40 °C altına inince.'],
  choco:['Renkli beyaz kaplama','Beyaz çikolata:*:Ana bileşen|Kakao yağı:4:Akışkanlık|Lesitin:0.2:Akışkanlık','Temperlemeden önce, 40–45 °C eriyikte. Su girmesin.'],
  spread:['Beyaz çikolatalı sürülebilir krema','Beyaz çikolata:*:Açık renkli taban ve tat|Yüksek oleik ayçiçek yağı:24:Sürülebilir doku|Yağsız süt tozu:6:Süt tadı ve gövde|Lesitin:0.3:Akışkanlık','Karışım 40 °C altındayken. Su girmesin. Toz renk kullanıyorsanız kremayla birlikte inceltin.'],
  gummy:['Jelibon','Şeker:*:Gövde|Glukoz şurubu:38:Kristali önler|Su:12:Çözme|Jelatin 250 bloom:7:Jel|Sitrik asit:1.2:Ekşilik|Doğal aroma:0.2:Tat','Pişirme sonrası 80 °C altında, asitten hemen önce.'],
  vegangummy:['Pektinli jelibon','Şeker:*:Gövde|Glukoz şurubu:34:Kristali önler|Su:18:Çözme|Yüksek metoksilli pektin:1.8:Jel|Sitrik asit:1:Jeli kurar|Sodyum sitrat:0.3:Jeli geciktirir|Doğal aroma:0.2:Tat','Kalıba dökmeden hemen önce, asitle birlikte.'],
  candy:['Sert şeker','Şeker:*:Gövde|Glukoz şurubu:36:Kristali önler|Sitrik asit:0.8:Ekşilik|Doğal aroma:0.2:Tat','Pişen kütle 120 °C altına inince, yoğururken.'],
  bakery:['Kek hamuru','Un:*:Gövde|Şeker:22:Tat ve yumuşaklık|Yumurta:20:Yapı|Ayçiçek yağı:14:Yumuşaklık|Süt:12:Nem|Kabartma tozu:1.2:Kabarma|Tuz:0.2:Tat','Sıvılarla birlikte. Hassas renk pişirmeye değil, kremaya konur.'],
  meat:['Kaplamalı et ürünü','Et:*:Ana bileşen|Buz:8:Sıcaklık ve bağlama|Tuz:1.7:Bağlama ve koruma|Baharat karışımı:1.5:Tat','Baharatla birlikte, karışım 4 °C altındayken.'],
  snack:['Çeşnili cips','Cips tabanı:*:Ana bileşen|Ayçiçek yağı:5:Çeşniyi tutar|Çeşni karışımı:6:Tat','Tamburda çeşniyle birlikte.']};
 const foodKey=b=>b.spread?'spread':b.choco?'choco':b.app==='sauce'&&b.sweet?'sweetsauce':b.app==='gummy'&&(b.vegan||b.halal)?'vegangummy':b.app;
 function close(text,g,name){
  const rows=line(text).map(r=>({...r})),colour=round(g/10,3);rows.push({name,pct:colour,why:'Renk',colour:true});
  const main=rows.find(r=>r.pct===null);main.pct=round(100-rows.reduce((a,r)=>a+(r.pct||0),0),3);return rows;
 }
 function product(r,b){
  const d=dose(r,b),x=FOOD[foodKey(b)];if(!d||!x)return null;
  return {title:x[0],rows:close(x[1],d.g,r.kind==='spray'?'Renk tozu (bu reçete)':'Renk hazırlığı (bu reçete)'),when:x[2],dose:d};
 }

 /* ---------- different products, not another copy of the same one ---------- */
 // title | what it is | recipe with * as balance | colour strength against a drink | form kinds | when better | watch | sentence that designs it
 const IDEAS={
  drink:[['Evde sulandırılan renkli şurup','1 ölçü şurup, 9 ölçü suyla içilir.','Su:*|Şeker:58|Sitrik asit:1.4|Sodyum sitrat:0.3|Doğal aroma:0.7',9,'water solubil ow','Nakliye ve şişe maliyeti düşer, açıldıktan sonra da kullanılır.','Şeker 60 °Bx civarında tutulmazsa küflenir.','şurup için {renk} sıvı renk'],
   ['Toz içecek karışımı','Tüketici soğuk suya karıştırır.','Şeker:*|Sitrik asit:2.2|Sodyum sitrat:0.5|Doğal aroma:0.9',10,'spray dry','Soğuk zincir gerekmez, raf ömrü en uzun seçenektir.','Nem çekerse taşlaşır, saşe nem geçirmemeli.','sprey kurutma için {renk} içecek rengi'],
   ['Bulanık meyveli içecek','Meyve suyu ve emülsiyonla doğal bulanıklık.','Su:*|Meyve suyu konsantresi:6|Şeker:5|Sitrik asit:0.12|Pektin:0.08',1.6,'ow water','Renk solması gözle daha az seçilir, “meyveli” algısı güçlüdür.','Boyunda halka ve dipte tortu için 2 hafta bekletin.','bulanık meyve suyu için {renk}']],
  yogurt:[['Altta renkli meyve katmanı','Yoğurt beyaz kalır, renk meyve preparatındadır.','Meyve püresi:*|Şeker:34|Pektin:0.8|Limon suyu:1.5',3,'water','Renk yoğurdun tamamına değil küçük katmana girer, toplam renk maliyeti düşer.','Renk yoğurda geçmesin diye pektin jeli sıkı olmalı.','meyve sosu için {renk}'],
   ['İçilebilir yoğurt','Sade yoğurt inceltilir, şişeye dolar.','Yoğurt:*|Su:18|Şeker:7|Pektin:0.35|Doğal aroma:0.1',1.8,'water ow','Aynı hatta yeni ambalaj ve tüketim anı.','pH 4,2 civarında protein çökmesine karşı pektin gerekir.','ayran için {renk}'],
   ['Kapakta renkli çıtır','Yoğurda yenirken eklenen renkli şekerli granül.','Mısır gevreği parçası:*|Şeker:28|Glukoz şurubu:8|Hindistan cevizi yağı:5',4,'water dry','Renk ve çıtırlık raf boyunca korunur, asitle temas etmez.','Ayrı ve nem geçirmez hazne ister.','şeker kaplama için {renk}']],
  icecream:[['Dalgalı sos (ripple)','Beyaz dondurmanın içinde renkli şerit.','Su:*|Şeker:32|Glukoz şurubu:22|Meyve püresi:15|Pektin:0.6|Sitrik asit:0.3',3,'water','Az renkle güçlü görüntü verir.','Sos donmamalı, kuru maddesi %55 üstünde olmalı.','dondurma sosu için {renk}'],
   ['Sütsüz sorbe','Meyve, su ve şekerden yapılır.','Su:*|Meyve püresi:30|Şeker:18|Glukoz şurubu:6|Keçiboynuzu gamı:0.25|Sitrik asit:0.2',1.2,'water','Opak süt olmadığı için daha az renk yeter, vegan satılır.','Asitli olduğu için pancar ve spirulina yerine antosiyanin seçin.','sorbe meyve suyu için {renk}'],
   ['Çıtır yağlı kaplama','Çubuk dondurmayı saran ince kabuk.','Hindistan cevizi yağı:*|Pudra şekeri:34|Yağsız süt tozu:10|Lesitin:0.4',3,'susp oil','Ayrı doku ve yüksek kâr sağlar.','Suda çözünen renk burada çalışmaz, yağlı form gerekir.','yağlı kaplama kreması için {renk}']],
  mayo:[['Yoğurtlu dip sos','Yağı düşük, daha hafif sos.','Süzme yoğurt:*|Ayçiçek yağı:12|Sarımsak tozu:0.5|Tuz:0.9|Limon suyu:2',2,'water','Yağ maliyeti ve kalori düşer, suda çözünen renk kolay karışır.','Soğuk zincir zorunludur.','yoğurtlu sos için {renk}'],
   ['Renkli baharat yağı','Mayonezin üstüne dökülen süzülmüş yağ.','Ayçiçek yağı:*|Öğütülmüş baharat:6|Kurutulmuş sarımsak:1',1.5,'oil','Az miktarla güçlü görünüm verir.','Sarımsaklı yağda botulizm riski vardır, kurutulmuş sarımsak kullanın ve suyu uzak tutun.','yağ bazlı {renk}'],
   ['Yumurtasız sos','Bitkisel proteinli mayonez benzeri.','Ayçiçek yağı:*|Su:30|Bezelye proteini:2.5|Sirke (%5 asit):6|Şeker:2|Tuz:1.1|Ksantan:0.25',2.2,'water','Vegan raf ve yumurta alerjisi olanlar için.','Protein ve asit birlikte tanelenebilir, önce proteini ıslatın.','vegan mayonez için {renk}']],
  sauce:[['Kuru sos karışımı','Mutfakta su eklenip ısıtılır.','Maltodekstrin:*|Domates tozu:22|Şeker:18|Nişasta:15|Tuz:9|Sitrik asit:1.5',8,'dry spray','Ağır cam ve soğuk depo gerekmez.','Nem %5 altında kalmalı.','toz paçal {renk}'],
   ['Parlak meyve kaplama jeli','Tatlı, pasta ve peynir üstü jel.','Su:*|Şeker:36|Glukoz şurubu:22|Pektin:1.1|Sitrik asit:0.4',1.8,'water','Berrak olduğundan az renkle canlı görünür.','Pektin tipi yeniden ısıtılabilir olmalı.','pasta jölesi sosu için {renk}'],
   ['Yoğun sos bazı','Fabrika veya restoran 1’e 3 seyreltir.','Domates salçası:*|Şeker:18|Sirke (%5 asit):14|Tuz:6|Baharat:1',6,'water','Nakliye maliyeti düşer, müşteri kendi sosunu yapar.','Seyreltme sonrası pH yeniden ölçülmeli.','domates sosu için {renk}']],
  cheese:[['Peynirli kaplama tozu','Patlamış mısır ve cips için.','Peynir tozu:*|Maltodekstrin:28|Tuz:12|Peynir altı suyu tozu:15',4,'dry spray','Soğuk zincir gerekmez.','Topaklanma için nem bariyerli ambalaj.','cips için {renk} toz'],
   ['Mermer desenli krem peynir','Renkli kısım beyaz peynire az karıştırılır.','Krem peynir:*|Krema:8|Tuz:0.7|Nişasta:1',3,'water','Toplam renk azalır, görüntü özgün olur.','Renkli ve beyaz kısmın kıvamı eşit olmalı.','krem peynir için {renk}'],
   ['Baharat kabuklu peynir','Renk ve tat dış yüzeydedir.','Peynir bloğu:*|Öğütülmüş baharat:3|Zeytinyağı:1',2,'susp','Peynir kütlesine katkı girmez.','Baharat mikrobiyal yükü düşük olmalı.','baharat karışımı için {renk}']],
  milk:[['Toz süt içeceği','Sıcak veya soğuk süte karıştırılır.','Şeker:*|Yağsız süt tozu:22|Maltodekstrin:15|Doğal aroma:0.8',9,'spray dry','Isıya hassas renk UHT görmez.','Yavaş çözünürse lesitinle granüle edin.','sprey kurutma için süt {renk}'],
   ['Kaşıkla yenen puding','Aynı renk, jel dokuda.','Süt:*|Şeker:11|Nişasta:4|Karragenan:0.15',1.8,'water ow','Çökme sorunu yoktur.','Renk 60 °C altında eklenmeli.','süt tatlısı için {renk}'],
   ['Bitkisel içecek','Yulaf veya badem bazında.','Yulaf içeceği:*|Şeker:3|Ayçiçek yağı:1|Gellan gam:0.03',1.4,'water ow','Zemin sütten koyu, renk tonu farklı çıkar ve vegan satılır.','Kalsiyum rengi çöktürebilir, 7 gün izleyin.','vegan süt için {renk}']],
  cream:[['Renkli kakao yağı','Kalıba püskürtülen parlak renk.','Kakao yağı:*|Pudra şekeri:6',12,'susp oil','Kütleyi değil yalnız yüzeyi boyar, renk canlı kalır.','28–30 °C’de temperleyip ince püskürtün.','çikolata için yağ bazlı {renk}'],
   ['Su bazlı jel dolgu','Yağsız, parlak dolgu.','Glukoz şurubu:*|Şeker:30|Su:20|Pektin:1|Sitrik asit:0.5',1.6,'water','Suda çözünen doğal renkler doğrudan karışır.','Bisküvi yumuşamasın diye su aktivitesi 0,70 altı hedeflenir.','jelibon için {renk}'],
   ['Kaplamalık beyaz kütle','Gofret ve barı saran ince kat.','Bitkisel katı yağ:*|Pudra şekeri:48|Yağsız süt tozu:14|Lesitin:0.5',3,'susp oil','Tek kütle birçok üründe kullanılır.','Tane 25 µm altında olmazsa kumlu gelir.','gofret kaplaması için {renk}']],
  gummy:[['Ekşi kaplamalı şerit','Dışı asitli şekerle kaplanır.','Şeker:*|Glukoz şurubu:32|Buğday unu:16|Su:10|Sitrik asit:1.5',1.6,'water','Dış kat rengi canlı gösterir, yapışma azalır.','Kaplama nem çekerse erir.','ekşi jelibon için {renk}'],
   ['Sıvı dolgulu jel küre','Suda açılan alginat küre.','Su:*|Şeker:12|Kalsiyum laktat:2|Ksantan:0.3|Sitrik asit:0.15',1.2,'water','İçecek ve dondurma üstünde yeni ürün.','Renk dışarı sızar, alginat kabuğunu kalınlaştırın.','jel küreli içecek için {renk}'],
   ['Jöle kup','Kaşıkla yenen berrak jel.','Su:*|Şeker:15|Karragenan:0.5|Keçiboynuzu gamı:0.25|Sitrik asit:0.2',1,'water','Kurutma gerekmez, üretimi en kolay seçenektir.','Çocuklarda boğulma uyarısına göre kup boyu seçin.','berrak jöle içecek için {renk}']],
  candy:[['İnce şeker katlı draje','Merkez üstünde 20–40 kat renkli şurup.','Şeker:*|Su:28|Gam arabik:3|Pirinç nişastası:4',3,'water','Renk yalnız kabuktadır, ince katmanla canlı olur.','Her kat kurumadan yenisi verilirse benek olur.','draje kaplaması için {renk}'],
   ['Basılmış tablet şeker','Isı görmeden preste basılır.','Dekstroz:*|Sitrik asit:1.5|Magnezyum stearat:0.8|Doğal aroma:0.5',3,'spray dry','Spirulina ve pancar gibi ısıya hassas renkler korunur.','Renk tozu iri ise tablet benekli olur.','toz {renk}'],
   ['Yumuşak çiğneme şekeri','Çekilerek havalandırılır.','Şeker:*|Glukoz şurubu:42|Bitkisel yağ:6|Jelatin:1|Sitrik asit:0.9',2,'water','Renk pişirmeden sonra, 90 °C civarında girer.','Çekme rengi açar, dozu buna göre deneyin.','yumuşak şeker için {renk}']],
  bakery:[['Pişirme sonrası glazür','Renk fırına hiç girmez.','Pudra şekeri:*|Su:14|Glukoz şurubu:6|Limon suyu:1.5',2,'water','Isıya hassas E-kodsuz renkler canlı kalır.','Kuruma için oda nemi %55 altı.','şeker glazürü için {renk}'],
   ['Renkli krema dolgu','Beyaz kek, renkli iç.','Bitkisel krema:*|Pudra şekeri:20|Nişasta:2',2.5,'water wo','Pişme kaybı yoktur, daha az renk gerekir.','Soğuk zincir ve göç denemesi gerekir.','krema dolgu için {renk}'],
   ['Dekor şekeri','Kek ve kurabiye üstü renkli tane.','Kristal şeker:*|Su:1.5|Gam arabik:0.6',5,'water dry','Ayrı satılabilir, uzun raf ömürlüdür.','Kurutma 45 °C’yi geçmesin.','şeker kaplama için {renk}']],
  meat:[['Kuru marinat karışımı','Ete serpilir, rengi baharat verir.','Tuz:*|Tatlı paprika tozu:26|Soğan tozu:14|Sarımsak tozu:9|Karabiber:5',4,'dry','Renk baharattan gelir, ayrı renklendirici gerekmez.','Son üründeki tuzu hesaplayın.','köfte çeşnisi'],
   ['Yağlı hazır marinat','Et yüzeyini parlatır ve boyar.','Ayçiçek yağı:*|Tatlı paprika tozu:14|Tuz:12|Sarımsak tozu:4|Ksantan:0.2',3,'oil susp','Paprika yağda çözünür, rengi güçlü çıkar.','Kabın dibinde çökme olur, karıştırarak dozlayın.','yağ bazlı kırmızı marinat rengi'],
   ['Pişirme sonrası parlak sos','Hazır yemeğe son kat.','Su:*|Şeker:24|Domates salçası:16|Sirke (%5 asit):8|Tuz:3|Modifiye nişasta:3',2.5,'water','Renk ısıl işlemden sonra girer.','Soğutma hızını ve pH’ı izleyin.','barbekü sosu için {renk}']],
  snack:[['Yağlı kaplama bulamacı','Tat ve renk tek adımda püskürtülür.','Ayçiçek yağı:*|Çeşni karışımı:42|Lesitin:0.4',3,'oil susp','Toz kaybı azalır, renk eşit dağılır.','Nozul için tane 150 µm altı olmalı.','yağ bazlı {renk} kaplama'],
   ['Renkli hamurlu cips','Renk tabanın içindedir.','Mısır unu:*|Su:32|Ayçiçek yağı:3|Tuz:1',4,'dry water','Parmağa bulaşmaz.','Kızartma 170 °C üstündedir, yalnız ısıya dayanıklı renk seçin.','fırın tortilla hamuru için {renk}'],
   ['Kaplamalı kuruyemiş','Nişasta ve baharat kabuğu.','Fıstık içi:*|Buğday unu:18|Nişasta:10|Şeker:5|Tuz:2|Su:9',3,'dry','Yüksek katma değerli üründür.','Fıstık alerjeni için ayrı hat planlayın.','kuruyemiş çeşnisi']],
  general:[['Kullanıma hazır sıvı renk','Küçük işletmeye şişede satılır.','Su:*|Glukoz şurubu:30|Gliserin:10',20,'water','Doğrudan damlatılır, tartım hatası azalır.','Açıldıktan sonra soğukta saklanmalı.','su bazlı {renk}'],
   ['Toz renk karışımı','Kuru karışım ve çeşniye girer.','Maltodekstrin:*|Silika:1',25,'dry spray','Nakliyesi ucuz, raf ömrü uzundur.','Nem bariyerli ambalaj ister.','toz paçal {renk}'],
   ['Yağlı üründe kullanılacak renk','Krema ve çikolata benzeri kütle için.','Ayçiçek yağı:*|Lesitin:0.5',20,'oil susp wo','Sulu rengin ayrıldığı yerde çalışır.','Kullanmadan önce karıştırın.','krema için yağ bazlı {renk}']],
  seasoning:[['Yağlı marinat','Çeşni yağda askıda kalır, ete sürülür.','Ayçiçek yağı:*|Çeşni karışımı:38|Su:0|Lesitin:0.3',0,'','Yapışma daha iyidir, renk parlar.','Su girerse küflenir, kuru kap kullanın.','yağ bazlı turuncu marinat rengi'],
   ['Püskürtülen kaplama bulamacı','Cips hattında tek adımda verilir.','Ayçiçek yağı:*|Çeşni karışımı:45|Lesitin:0.5',0,'','Toz kaybı ve hava kirliliği azalır.','Nozul tıkanmasın diye 150 µm elekten geçirin.','cips çeşnisi paprika'],
   ['Sıvı sos bazı','Aynı tat, şişede.','Su:*|Çeşni karışımı:14|Şeker:12|Sirke (%5 asit):12|Modifiye nişasta:3',0,'','Yeni raf ve daha yüksek birim fiyat.','pH 4 altı ve sıcak dolum doğrulanmalı.','barbekü sosu için kırmızı']],
  glaze:[['Toz parlatıcı karışımı','Kullanıcı suyla açar.','Tapyoka dekstrini:*|Glukoz tozu:30|Şeker:15',0,'','Nakliye ucuz, koruyucu gerekmez.','Topaklanmaması için önce kuru karıştırın.','pasta ve meyve parlatıcısı'],
   ['Püskürtmeye hazır jel','Fırın ve pastane için ılık püskürtülür.','Su:*|Glukoz şurubu:38|Şeker:20|Pektin:1|Sitrik asit:0.4|Sodyum sitrat:0.3',0,'','Fırçaya göre hızlı ve eşit kat verir.','Nozul sıcaklığı 60–80 °C tutulmalı.','meyve parlatıcısı'],
   ['Renkli parlatıcı','Renk ve parlaklık tek katta.','Su:*|Gam arabik:30|Glukoz şurubu:12|Şeker:8',0,'','Bir işlem adımı azalır.','Renk suda çözünür olmalı, ayrı ton denemesi yapın.','draje kaplaması için kırmızı']],
  extraction:[['Sprey kurutulmuş renk tozu','Konsantre taşıyıcıyla kurutulur.','Renk konsantresi (40 °Bx):*|Maltodekstrin:28|Su:12',0,'','Soğuk zincir gerekmez, stok kolaylaşır.','Çıkış sıcaklığı rengi belirler.','sprey kurutma için kırmızı'],
   ['Renklendirici gıda şurubu','Reçinesiz, yalnız süzme ve koyulaştırma.','Meyve-sebze konsantresi:*|Glukoz şurubu:14|Limon suyu:4',0,'','E-kodsuz etiket adayıdır, hat daha basittir.','Renk gücü düşüktür, doz artar.','E-kodsuz kırmızı sıvı'],
   ['Posadan lif tozu','Ekstraksiyondan kalan posa kurutulup öğütülür.','Kurutulmuş posa:*|Maltodekstrin:10',0,'','Atık maliyeti gelire döner, fırın ürününe lif olur.','Çözücü kullanıldıysa kalıntı ve mikrobiyoloji ölçülmeden gıda olmaz.','fırın ürünü için kahverengi']]};
 const NAME={red:'kırmızı',pink:'pembe',orange:'turuncu',yellow:'sarı',green:'yeşil',blue:'mavi',purple:'mor',brown:'kahverengi',black:'siyah',white:'beyaz'};
 // The nut itself brings taste and part of the green, so less added colour is needed.
 const PISTACHIO=['Gerçek antepfıstıklı krema','Tadı ve yeşilin bir kısmı fıstığın kendisinden gelir.','Beyaz çikolata:*|Antepfıstığı ezmesi:20|Yüksek oleik ayçiçek yağı:14|Yağsız süt tozu:5|Lesitin:0.3',1.5,'susp oil','Ek renk ihtiyacı azalır, tat ve renk birbirini tutar.','Antepfıstığı ve süt alerjendir. Fıstık lotu değişince renk de değişir, her lotta ölçün.','çikolata kreması için doğal {renk}'];
 function ideas(b,routes=[]){
  const key=b.family==='colour'?(b.choco?'cream':b.app&&IDEAS[b.app]?b.app:'general'):b.family;
  const shadeName=b.shade?.name||b.tone?.name||NAME[b.colour]||'kırmızı';
  const list=b.app==='cream'&&shadeName==='fıstık yeşili'?[PISTACHIO,...IDEAS.cream]:IDEAS[key];
  return list.map(([title,what,text,factor,kinds,better,watch,ask])=>{
   const list=kinds.split(' '),r=factor?routes.find(x=>list.includes(x.kind)&&x.score>=40)||routes.find(x=>list.includes(x.kind)):null;
   let rows;if(r){const d=dose(r,{...b,app:'drink'});rows=close(text,d?Math.min(d.g*factor,150):5,'Renk: '+r.title)}else if(factor)rows=close(text,5,'Renk hazırlığı (önce tasarlayın)');else{rows=line(text);const m=rows.find(x=>x.pct===null);m.pct=round(100-rows.reduce((a,x)=>a+(x.pct||0),0),3)}
   rows=rows.filter(x=>x.pct>0);
   return {title,what,rows,route:r?.id||null,better,watch,ask:{text:ask.replace('{renk}',shadeName),family:/çeşni/.test(ask)?'seasoning':/parlatıcı/.test(ask)?'glaze':'colour'}};
  });
 }

 const api={SHADES,shade,palette,shares,matrix,solids,fit,dose,doseText,product,ideas,NEED,FOOD,IDEAS,GRIT,RED_BLUE};
 if(node)module.exports=api;else root.CLDesigner=api;
})(globalThis);
