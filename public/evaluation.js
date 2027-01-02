'use strict';
// Evaluation and self-correction engine. Two rule sets read every result before it is shown:
// "claude" covers formulation, chemistry, label; "gpt" covers process, scale and risk.
// Both are fixed rules on the device. No model is called and nothing leaves the browser.
// Scores summarise rule results. They are not a probability that a recipe will work.
(function(root){
 const node=typeof module!=='undefined'&&module.exports;
 const C=node?require('./ingredient-catalog'):root.CLCatalog;
 const get=C.get,f=(v,d=2)=>Number(v).toLocaleString('tr-TR',{maximumFractionDigits:d}),nice=v=>Number(v.toFixed(4));
 const ENGINES={claude:{name:'Claude Motoru',scope:'Formülasyon, kimya, temiz etiket'},gpt:{name:'ChatGPT Motoru',scope:'Proses, ölçek, üretim riski'}};
 const CRITERIA=[['form','Formülasyon ve faz doğruluğu','claude'],['stab','pH, ısı ve stabilite uygunluğu','claude'],['law','Mevzuat ve temiz etiket','claude'],['proc','Üretilebilirlik ve proses riski','gpt']];

 /* ---------- colour logic ---------- */
 // Approximate hue angle of each pigment. Blends use the share-weighted circular mean: a screening rule, not a colour measurement.
 const TARGET={red:15,orange:50,yellow:90,green:140,blue:245,purple:310,pink:350};
 const HUE={black_carrot:355,black_carrot_juice:355,purple_potato:350,purple_potato_juice:350,red_cabbage:338,red_cabbage_juice:338,grape_skin:355,elderberry:345,hibiscus:5,red_radish:15,radish_juice:15,beet:350,beet_juice:350,beet_powder:350,black_carrot_powder:355,carmine:355,monascus:5,
  spirulina:235,spirulina_acid:235,jagua:250,gardenia_blue:250,butterfly_pea:265,brilliant_blue:220,indigotine:255,safflower:95,gardenia_yellow:92,curcumin:95,turmeric_root:90,lutein:80,riboflavin:95,tartrazine:95,
  beta_carotene:65,beta_carotene_cwd:65,lycopene_cwd:30,lutein_cwd:80,carrot_juice:65,red_palm:65,paprika:45,pepper_ground:42,annatto_bixin:60,annatto_norbixin:60,lycopene:30,tomato_col:30,astax_none:35,sunset_yellow:55,allura_red:15,ponceau:18,carmoisine:0,chlorophyll:125,spinach:130,cu_chlorophyll:145,cu_chlorophyllin:150,chlorophyllin:130,allura_lake:15};
 // Colour strength:
 // Grams of the commercial colour form per kg of a clear drink for a medium shade. Red, purple and blue: the amount that
 // gives an absorbance of 0.5 in 1 cm at the strength in grades.js (5 ÷ E1%). Yellow looks weak at that absorbance, so it
 // counts about six times more. Starting points, to be replaced by the strength of the lot.
 const NEED={black_carrot:.125,black_carrot_juice:.5,red_radish:.125,radish_juice:.714,purple_potato:.25,purple_potato_juice:.833,red_cabbage:.2,red_cabbage_juice:.833,grape_skin:.5,hibiscus:1,elderberry:.2,beet:.638,beet_juice:1.49,beet_powder:.558,black_carrot_powder:.417,carmine:.1,spirulina:.278,spirulina_acid:.5,safflower:.3,
  curcumin:.03,lutein:.08,beta_carotene:.05,paprika:.25,annatto_bixin:.06,annatto_norbixin:.1,lycopene:.1,lycopene_cwd:.1,beta_carotene_cwd:.15,lutein_cwd:.16,chlorophyll:.5,cu_chlorophyll:.1,cu_chlorophyllin:.08,chlorophyllin:.12,allura_lake:.15,allura_red:.03,monascus:.3,titanium_dioxide:2,caramel_a:10,caramel_c:2.5,caramel_d:1.5,burnt_sugar:12,malt_extract:20,vegetable_carbon:.3,calcium_carbonate:4,rice_starch:15,spinach:6,tomato_col:20,carrot_juice:8,turmeric_root:1,pepper_ground:5,red_palm:5,cocoa:12};
 // Hue arc a component may come from. Outside it, the pigment dirties the target (red in green gives brown).
 const ARC={red:[315,75],orange:[335,105],yellow:[35,130],green:[62,265],blue:[195,305],purple:[215,40],pink:[295,75]};
 const inside=(a,[from,to])=>from<=to?a>=from&&a<=to:a>=from||a<=to;
 const PH_SHIFT=new Set(['black_carrot','black_carrot_juice','black_carrot_powder','purple_potato','purple_potato_juice','red_cabbage','red_cabbage_juice','grape_skin','elderberry']);
 const NEUTRAL={brown:['caramel_a','caramel_c','caramel_d','burnt_sugar','malt_extract','cocoa'],black:['vegetable_carbon','iron_oxide'],white:['rice_starch','calcium_carbonate','titanium_dioxide']};
 const LABEL={red:'kırmızı',orange:'turuncu',yellow:'sarı',green:'yeşil',blue:'mavi',purple:'mor',pink:'pembe',brown:'kahverengi',black:'siyah',white:'beyaz'};
 const TONES=[['fıstık yeşili','green',/fistik/,118,'sarı alt tonlu'],['sarımsı yeşil','green',/sarimsi yesil|sari ?-? ?yesil|kivi/,120,'sarı alt tonlu'],['yeşilimsi sarı','yellow',/yesilimsi sari/,104,'yeşil alt tonlu'],['nane yeşili','green',/\bnane/,160,'mavi alt tonlu'],['zeytin yeşili','green',/zeytin/,105,'sarı-kahve alt tonlu'],['çimen yeşili','green',/cimen/,132,'canlı, hafif sarı'],
  ['turkuaz','blue',/turkuaz|mavi ?-? ?yesil/,205,'yeşil alt tonlu'],['gökyüzü mavisi','blue',/gokyuzu|bebek mavi/,235,'açık'],['lacivert','blue',/lacivert/,255,'mor alt tonlu'],['bal rengi','yellow',/\bbal reng|kehribar/,82,'kahveye dönük'],['limon sarısı','yellow',/limon sari/,97,'yeşile yakın, parlak'],['altın sarısı','yellow',/altin sari|hardal sari/,75,'turuncu alt tonlu'],
  ['somon','pink',/somon/,20,'turuncu alt tonlu'],['fuşya','pink',/fusya/,335,'mor alt tonlu'],['bordo','red',/bordo|visne|koyu kirmizi/,358,'mavi alt tonlu koyu'],['domates kırmızısı','red',/domates|ketcap/,28,'turuncu alt tonlu'],['şeftali','orange',/seftali|kayisi/,55,'açık, sarıya yakın'],['lila','purple',/lila|eflatun/,305,'açık']];
 const tone=text=>{const x=TONES.find(t=>t[2].test(text||''));return x?{name:x[0],colour:x[1],hue:x[3],under:x[4]}:null};
 const gap=(a,b)=>{const d=Math.abs(a-b)%360;return d>180?360-d:d};
 const angle=(id,ph)=>{if(!Object.hasOwn(HUE,id))return null;if(PH_SHIFT.has(id)&&ph!==null&&ph!==undefined){if(ph>=6)return 255;if(ph>=4)return 325}return HUE[id]};
 const wanted=b=>b.tone&&b.tone.colour===b.colour?b.tone.hue:TARGET[b.colour];
 function hue(rows,b){
  const colours=rows.filter(r=>get(r.id)?.group==='colour'&&r.pct>0),out=[];
  if(!b.colour||!colours.length)return out;
  const name=b.tone&&b.tone.colour===b.colour?b.tone.name:LABEL[b.colour];
  if(Object.hasOwn(NEUTRAL,b.colour)){
   if(!colours.some(r=>NEUTRAL[b.colour].includes(r.id)))out.push({level:'stop',code:'hue',ids:colours.map(r=>r.id),text:'Hedef '+name+', ama reçetede bu rengi veren pigment yok.'});
   return out;
  }
  const goal=wanted(b),arc=b.tone?.name==='turkuaz'&&b.colour==='blue'?[120,305]:b.tone?.name==='yeşilimsi sarı'&&b.colour==='yellow'?[35,240]:ARC[b.colour];let x=0,y=0,total=0;const wrong=[];
  for(const r of colours){
   const a=angle(r.id,b.ph);if(a===null)continue;const w=r.pct/(NEED[r.id]||1);total+=w;x+=Math.cos(a*Math.PI/180)*w;y+=Math.sin(a*Math.PI/180)*w;
   if(!inside(a,arc))wrong.push(r.id);
  }
  if(!total){out.push({level:'stop',code:'hue',ids:colours.map(r=>r.id),text:'Hedef '+name+', seçilen pigment bu rengi vermez.'});return out}
  if(wrong.length){out.push({level:'stop',code:'hue',ids:wrong,text:wrong.map(id=>get(id).name).join(', ')+' hedef '+name+' tonuna zıttır. Rengi kirletir veya kahverengiye çevirir.'});return out}
  const off=gap((Math.atan2(y,x)*180/Math.PI+360)%360,goal);
  if(off>60)out.push({level:'stop',code:'hue',ids:colours.map(r=>r.id),text:'Bu pigmentler hedef '+name+' tonundan çok uzak.'});
  // In acid an anthocyanin alone never reaches purple, so the purple target is judged more strictly.
  else if(off>(b.colour==='purple'&&b.ph!=null&&b.ph<4?20:35))out.push({level:'warn',code:'tone',text:'Ton tam '+name+' olmayabilir'+(b.ph!==null&&b.ph!==undefined&&colours.some(r=>PH_SHIFT.has(r.id))?'. pH '+f(b.ph)+' ürününde antosiyanin '+(b.ph<4?'kırmızı-pembeye':b.ph<6?'mor-pembeye':'maviye')+' döner':'')+'.',fix:'1 g renk ile üründe ton denemesi yapın, L*a*b* ölçüp hedefle karşılaştırın.'});
  return out;
 }

 // Distance in degrees between the blend and the shade asked for; 0 for neutral colours.
 function offset(rows,b){
  if(!b.colour||Object.hasOwn(NEUTRAL,b.colour))return 0;let x=0,y=0;
  for(const r of rows){const a=get(r.id)?.group==='colour'?angle(r.id,b.ph):null;if(a===null)continue;const w=r.pct/(NEED[r.id]||1);x+=Math.cos(a*Math.PI/180)*w;y+=Math.sin(a*Math.PI/180)*w}
  return x||y?gap((Math.atan2(y,x)*180/Math.PI+360)%360,wanted(b)):0;
 }

 /* ---------- formulation and stability ---------- */
 const LIGHT={curcumin:2,turmeric_root:2,beet:2,beet_juice:2,beet_powder:2,spirulina:2,spirulina_acid:2,chlorophyll:2,spinach:2,riboflavin:2,lycopene:1,lycopene_cwd:1,beta_carotene:1,beta_carotene_cwd:1,lutein_cwd:1,lutein:1,paprika:1,pepper_ground:1,carrot_juice:1,red_palm:1,black_carrot:1,red_radish:1,purple_potato:1,red_cabbage:1,red_cabbage_juice:1,safflower:1,annatto_bixin:1,annatto_norbixin:1,cu_chlorophyll:1,cu_chlorophyllin:1,chlorophyllin:2,monascus:2};
 const WET=new Set(['water','ow','wo','solubil','glaze-water','glaze-emulsion','']);
 const ACIDS=['citric','malic','lactic','tartaric','acetic','phosphoric','fumaric','gdl','na_diacetate','vinegar_powder','lemon_powder','lemon_juice'];
 const EMUL=['gum_arabic','osa_starch','caseinate','whey_protein','pea_protein','soy_protein','skim_milk'];
 const pct=(rows,t)=>rows.filter(t).reduce((a,r)=>a+r.pct,0);
 const AGENT={science:'stab',chem:'form',rnd:'form',process:'proc',food:'proc',quality:'law',machine:'proc'};
 const FIX=[[/izin|yetki|belgelediği/i,'Hedef gıda için izin durumunu resmî kaynaktan doğrulatın, tedarikçiden bileşim beyanı isteyin.'],[/soğuduktan sonra ekleyin/,'Rengi ısıl işlemden sonra, ürün soğurken verin. Ekleme noktasını ve sıcaklığını yazın.'],[/koruyucu yok/,'Su aktivitesini ölçün, pastörize veya soğuk zincir kurun, raf ömrünü mikrobiyolojiyle belirleyin.'],[/Alerjen beyanı/,'Etikette beyan edin, hattı alerjen temizliğiyle ayırın.'],[/Sorbat pH/,'pH’ı 6 altına indirin veya soğuk zincirle kısa raf ömrü planlayın.'],
  [/taşınır|kategori sınırıyla/,'Doz × oran hesabını yapıp son gıdanın kategori sınırıyla karşılaştırın.'],[/Askorbik asit antosiyanin/,'Askorbik asitli ve asitsiz iki numuneyi yan yana bekletin.'],[/yapışır/,'Düşük DE taşıyıcı kullanın, çıkış sıcaklığını düşürün.'],[/deneme aralığının/,'Oranı aralığa çekin veya üç kademeli doz denemesi yapın.'],[/tanınmadı/,'Maddenin teknik adını veya E kodunu yazın, şartnamesini isteyin.'],[/Tuz %/,'Çeşni dozuyla son üründeki tuzu hesaplayın.']];
 function findings(route,b,audit){
  const rows=route.rows,out=[],add=(crit,level,text,x={})=>out.push({crit,level,text,...x}),id=x=>rows.some(r=>r.id===x);
  const product={...b,ph:b.family==='extraction'?null:b.ph??null,temp:b.family==='colour'?b.temp??null:null};
  if(rows.length)for(const x of audit(rows,{kind:route.kind,ph:product.ph,temp:product.temp,vegan:b.vegan,app:b.app||null,heated:/pastöri/i.test((route.steps||[]).map(x=>x.title+x.how).join(' '))})){
   if(x.level==='ok')continue;
   const flame=x.agent==='machine'&&/yanıcı/.test(x.text);
   add(/soğuduktan|asitte çöker|Sorbat|Benzoat/.test(x.text)?'stab':AGENT[x.agent]||'form',flame?'gate':x.level,x.text,{code:x.agent==='quality'&&rows.some(r=>get(r.id)?.eu==='check'&&x.text.startsWith(get(r.id).name))?'permit':undefined,fix:FIX.find(y=>y[0].test(x.text))?.[1]});
  }
  if(rows.length&&b.family==='colour'){
   for(const x of hue(rows,product))add('form',x.level,x.text,x);
   if(!rows.some(r=>get(r.id)?.group==='colour'))add('form','stop','Reçetede renk veren madde yok.',{code:'nocolour'});
  }
  // Flavourings: polysorbates at most 10 g/kg of the flavouring (1333/2008, Annex III).
  if(b.family==='aroma'&&rows.filter(r=>/^ps\d/.test(r.id)).reduce((t,r)=>t+r.pct,0)>1.0001)add('law','stop','Polisorbat aroma vericide en çok %1 olabilir (AB 1333/2008, Ek III).',{code:'psmax'});
  if(b.halal)for(const r of rows)if(['carmine','shellac','gelatin','ethanol','ipa'].includes(r.id))add('law','stop',get(r.id).name+' helal talebine uymaz veya ayrıca karar ister.',{code:'halal',ids:[r.id]});
  if(id('calcium_carbonate')&&WET.has(route.kind)&&ACIDS.some(id))add('form','stop','Kalsiyum karbonat asitle çözünür ve gaz çıkarır.',{code:'chalk'});
  if(id('calcium_carbonate')&&product.ph!==null&&product.ph<5)add('stab','stop','Ürün asitli. Kalsiyum karbonat çözünür, beyazlık kaybolur.',{code:'ph',ids:['calcium_carbonate']});
  const beet=rows.find(r=>/^beet/.test(r.id));if(beet&&product.ph!==null&&product.ph<4&&product.ph>=3)add('stab','warn','Pancar rengi pH '+f(product.ph)+' ürününde ısı ve ışıkla çabuk solar.',{fix:'Rengi ısıl işlemden sonra ekleyin, koyu ambalaj kullanın ve raf ömrünü ölçün.'});
  for(const r of rows){
   const m=get(r.id);if(!m)continue;
   if(m.pilot&&r.pct>m.pilot[1]*3)add('form','stop',m.name+' %'+f(r.pct)+', bilinen deneme aralığının üç katından fazla.',{code:'dose',ids:[r.id]});
   if(product.ph!==null&&m.ph&&m.group==='emulsifier'&&(product.ph<m.ph[0]||product.ph>m.ph[1])&&!['oil'].includes(route.kind))add('stab','warn',m.name+' pH '+f(m.ph[0])+'–'+f(m.ph[1])+' arasında iyi çalışır.',{fix:'Seyreltilmiş ürünü 24 saat bekletip halka ve çökme arayın.'});
   if(product.ph!==null&&['pea_protein','soy_protein','caseinate'].includes(m.id)&&product.ph<m.ph[0]&&route.kind==='ow')add('stab',m.id==='caseinate'||product.ph<5.5?'stop':'warn',m.name+' asitli üründe çöker, emülsiyon kesilir.',{code:'proteinph',ids:[m.id],fix:'Nötr üründe kullanın.'});
   if(m.group==='colour'&&m.ph&&product.ph!==null&&product.ph>=m.ph[0]&&product.ph<=m.ph[1]&&Math.min(product.ph-m.ph[0],m.ph[1]-product.ph)<.25)add('stab','warn',m.name+' pH sınırına çok yakın ('+f(product.ph)+').',{fix:'Ürün pH’ını 0,2 birim yukarı ve aşağı kaydırıp renk farkına bakın.'});
  }
  const emul=pct(rows,r=>get(r.id)?.group==='emulsifier'||EMUL.includes(r.id)),oil=pct(rows,r=>get(r.id)?.phase==='oil'&&['liquid','colour','glaze','aroma'].includes(get(r.id).group)),water=pct(rows,r=>r.id==='water'||get(r.id)?.group==='colour'&&get(r.id).phase==='water'||['glycerin','glucose_syrup','invert_syrup'].includes(r.id));
  if(route.kind==='ow'&&oil>0&&emul/oil<(id('sucrose_ester')||id('ps80')?.03:.15))add('form','warn','Emülgatör/yağ oranı '+f(emul/oil)+'. O/W için düşük.',{fix:'Emülgatörü artırın veya yağ fazını azaltın, damlacık boyunu ölçün.'});
  if(route.kind==='wo'&&water>0&&id('pgpr')&&pct(rows,r=>r.id==='pgpr')/water<.08)add('form','warn','PGPR/su oranı '+f(pct(rows,r=>r.id==='pgpr')/water)+'. W/O için düşük.',{fix:'Sulu fazı azaltın ya da PGPR’yi izinli sınır içinde artırın.'});
  const lead=rows.filter(r=>get(r.id)?.group==='colour');
  if(['oil','ow','susp','glaze-oil'].includes(route.kind)&&lead.some(r=>get(r.id).phase==='oil')&&!rows.some(r=>get(r.id)?.group==='antioxidant')&&!id('red_palm'))add('stab','warn','Yağ fazında antioksidan yok.',{fix:'Azotla doldurun, ışıksız ambalaj kullanın, peroksit sayısını izleyin.'});
  const bright=lead.filter(r=>LIGHT[r.id]===2);if(bright.length)add('stab','warn',bright.map(r=>get(r.id).name).join(', ')+' ışıkta hızlı solar.',{code:'light',fix:'Işık geçirmeyen ambalaj kullanın. Işıkta ve karanlıkta 7 günlük şahit numune bekletin.'});
  if(route.feed&&route.kind==='spray'){const s=route.feed.solids;if(s<15||s>50)add('proc','stop','Sprey besleme kuru maddesi %'+f(s)+'. Çalışma aralığı %15–50.',{code:'feed'});else if(s<20)add('proc','warn','Sprey besleme kuru maddesi %'+f(s)+'. Kapasite düşer, enerji artar.',{fix:'Taşıyıcıyı artırın ya da konsantreyi önce koyulaştırın.'})}
  if(route.line)extraction(route.line,add);
  return out.filter((x,i)=>out.findIndex(y=>y.text===x.text)===i);
 }
 // Screening limits for a column line. A value outside them needs a reason, not a silent pass.
 function extraction(o,add){
  const p=o.profile,out=Number(/(\d+)\D+(\d+)/.exec(p.spray.outlet)?.[2]),m=p.id&&get(p.id);
  if(o.ratio<(p.press?.4:1)||o.ratio>30)add('proc','stop','Sıvı oranı '+f(o.ratio)+' L/kg. Çalışma aralığı 1–30.',{code:'ratio'});else if(o.ratio>18)add('proc','warn','Sıvı oranı yüksek ('+f(o.ratio)+' L/kg). Evaporasyon maliyeti artar.',{fix:'Kademe sayısını artırıp toplam sıvıyı azaltın.'});
  if(p.hours>12)add('proc','warn','Bekletme '+f(p.hours)+' saat. Mikrobiyal ve renk kaybı riski artar.',{fix:'Sıcaklığı veya kademeyi değiştirin.'});
  if(m&&p.temp>m.maxC)add('stab','warn','Ekstraksiyon '+p.temp+' °C, pigment için üst sınır yaklaşık '+m.maxC+' °C.',{fix:'Süreyi kısaltın, çıkışı hemen soğutun.'});
  if(o.feed.feedSolids<15||o.feed.feedSolids>50)add('proc','stop','Sprey besleme kuru maddesi %'+f(o.feed.feedSolids)+'. Çalışma aralığı %15–50.',{code:'feed'});
  if(out>95)add('proc','warn','Kurutucu çıkışı '+out+' °C, renk kaybı beklenir.',{fix:'Besleme debisini artırın.'});
  if(o.hours>24)add('proc','warn','Koyulaştırma ≈'+f(o.hours,0)+' saat sürer.',{fix:'Daha büyük evaporatör veya ön koyulaştırma membranı planlayın.'});
  if(o.resin&&o.resin.loadHours>12)add('proc','warn','Reçine yüklemesi ≈'+f(o.resin.loadHours,0)+' saat.',{fix:'İkinci reçine kolonu ekleyin.'});
  if(o.flammable)add('proc','gate',p.flammable?'Yanıcı çözücü var. Ex-proof kapalı hat ve yetkili proje olmadan çalışılmaz.':'Renk alma adımında alkol var. Kolon, tank ve evaporatör alkol buharına uygun olmalı.');
  if(o.caustic)add('proc','gate','Kuvvetli alkali kullanılır. Gözlük, eldiven ve kontrollü dozlama zorunlu.');
  add('law','warn',p.food?'Seçici saflaştırma yok. Renklendirici gıda sayılma adayıdır, zenginleşme oranını hesaplatın.':'Çözücü veya reçine ile zenginleşen pigment çoğu durumda katkı sayılır, E kodu ister.',{fix:'Ürün sınıfını, kalıntı çözücüyü ve hedef kategoriyi üretimden önce yazılı doğrulatın.'});
 }

 /* ---------- score card ---------- */
 const EFFORT={water:5,dry:6,oil:12,susp:16,ow:22,wo:22,solubil:16,spray:26,extraction:28,'glaze-oil':14,'glaze-water':8,'glaze-emulsion':22,'glaze-alcohol':20,'glaze-dry':6};
 const codes=rows=>rows.filter(r=>get(r.id)?.code).map(r=>({id:r.id,name:get(r.id).name,code:get(r.id).code,colour:get(r.id).group==='colour'}));
 const clean=rows=>rows.length>0&&rows.every(r=>get(r.id)&&!get(r.id).code&&(r.doc||['food','aroma'].includes(get(r.id).eu)));
 const tier=(score,list)=>list.some(x=>x.level==='stop')?'stop':score>=75&&!list.some(x=>x.level==='gate'||['tone','permit'].includes(x.code))?'ok':'warn';
 function card(route,b,list){
  const e=codes(route.rows),base={form:0,stab:0,law:Math.min(45,e.filter(x=>!x.colour).length*7+e.filter(x=>x.colour).length*5),proc:EFFORT[route.kind]??10};
  const scores=CRITERIA.map(([id,name,engine])=>{
   const mine=list.filter(x=>x.crit===id);
   let s=100-base[id]-mine.reduce((a,x)=>a+({stop:60,gate:22,warn:x.code==='tone'?20:x.code==='light'?10:12}[x.level]||0),0);
   s=Math.max(0,Math.min(100,Math.round(s)));
   return {id,name,engine,score:s,level:tier(s,mine),notes:mine};
  });
  const all=scores.map(x=>x.score),total=Math.round(Math.min(...all)*.4+all.reduce((a,x)=>a+x,0)/4*.6);
  const level=scores.some(x=>x.level==='stop')?'stop':scores.some(x=>x.level==='warn')?'warn':'ok';
  return {scores,total,level,codes:e,clean:clean(route.rows)};
 }

 /* ---------- self-correction ---------- */
 const FILL=['water','md10','md18','ho_sunflower','mct','cocoa_butter','palm_olein','sunflower','rapeseed','invert_syrup','glucose_syrup','sucrose','corn_starch','rice_flour'];
 function rebalance(rows,keep=[]){
  const gapNow=nice(100-rows.reduce((a,r)=>a+r.pct,0));if(Math.abs(gapNow)<1e-6)return rows;
  const fill=FILL.map(id=>rows.find(r=>r.id===id&&!keep.includes(id))).find(r=>r&&r.pct+gapNow>0);
  if(fill){fill.pct=nice(fill.pct+gapNow);return rows}
  const total=rows.reduce((a,r)=>a+r.pct,0);if(!(total>0))return null;
  for(const r of rows)r.pct=nice(r.pct*100/total);
  const top=rows.reduce((a,r)=>r.pct>a.pct?r:a);top.pct=nice(top.pct+100-rows.reduce((a,r)=>a+r.pct,0));return rows;
 }
 const entry=(id,pct)=>{const m=get(id);return {id,name:m.name+(m.code?' ('+m.code+')':''),pct,kg:0,role:m.role,watch:m.watch,group:m.group}};
 // One repair per finding. Returns {rows,log} or null when no rule can repair it.
 function repair(route,b,x,options){
  let rows=route.rows.map(r=>({...r}));const has=id=>rows.some(r=>r.id===id),drop=ids=>{rows=rows.filter(r=>!ids.includes(r.id))};
  const names=ids=>ids.map(id=>get(id).name).join(', ');
  if(/^Toplam %/.test(x.text)){const r=rebalance(rows);return r&&{rows:r,log:'Toplam %100’e dengelendi.'}}
  if(/emülgatör yok/.test(x.text)){
   const oily=pct(rows,r=>get(r.id)?.phase==='oil')>50,id=oily?'pgpr':'gum_arabic',amount=oily?3:Math.min(20,Math.max(4,pct(rows,r=>get(r.id)?.phase==='oil')));
   if(has(id))return null;rows.push(entry(id,nice(amount)));const r=rebalance(rows,[id]);return r&&{rows:r,log:get(id).name+' %'+f(amount)+' eklendi. Su ve yağın ayrılmasını önler.'};
  }
  // A W/O route keeps PGPR: oil-in-water gums would turn it into another product. Water moves to the oil instead.
  if(/PGPR suyu yağ içinde/.test(x.text)&&route.kind==='wo'){
   const water=rows.find(r=>r.id==='water'),oil=rows.filter(r=>get(r.id)?.phase==='oil'&&get(r.id).group==='liquid').sort((a,z)=>z.pct-a.pct)[0];
   if(!water||!oil)return null;
   const wet=pct(rows,r=>!(get(r.id)?.phase==='oil'||['pgpr','toco_mix','lecithin_sf','mdg'].includes(r.id))),move=Math.round(Math.min(water.pct-1,wet-40)*100)/100;
   if(!(move>0))return null;
   water.pct=Math.round((water.pct-move)*1000)/1000;oil.pct=Math.round((oil.pct+move)*1000)/1000;
   return {rows,log:'Sudan %'+f(move)+' alınıp yağa verildi. PGPR’li emülsiyonda yağ sudan fazla olmalı.'};
  }
  if(/PGPR suyu yağ içinde/.test(x.text)){const p=rows.find(r=>r.id==='pgpr').pct;drop(['pgpr']);if(!has('gum_arabic'))rows.push(entry('gum_arabic',Math.max(8,p)));const r=rebalance(rows,['gum_arabic']);return r&&{rows:r,log:'PGPR yerine gam arabik kondu. Suyun çok olduğu sistem O/W emülgatör ister.'}}
  if(/benzen/.test(x.text)){drop(['ascorbic','na_ascorbate']);const r=rebalance(rows);return r&&{rows:r,log:'Askorbik asit çıkarıldı. Benzoatla birlikte benzen riski vardı.'}}
  if(x.code==='chalk'){drop(ACIDS);const r=rebalance(rows);return r&&{rows:r,log:'Asit çıkarıldı. Kalsiyum karbonatı çözüyordu.'}}
  if(x.code==='dose'){const r0=rows.find(r=>r.id===x.ids[0]),max=get(r0.id).pilot[1],was=r0.pct;r0.pct=max;const r=rebalance(rows,[r0.id]);return r&&{rows:r,log:get(r0.id).name+' %'+f(was)+' yerine %'+f(max)+' yapıldı.'}}
  if(x.code==='hue'&&x.ids){
   const rest=rows.filter(r=>get(r.id)?.group==='colour'&&!x.ids.includes(r.id));
   if(rest.length){const freed=pct(rows,r=>x.ids.includes(r.id)),sum=rest.reduce((a,r)=>a+r.pct,0);drop(x.ids);for(const r of rest)r.pct=nice(r.pct+freed*r.pct/sum);const r=rebalance(rows,rest.map(y=>y.id));return r&&{rows:r,log:names(x.ids)+' çıkarıldı. Hedef tona zıttı.'}}
  }
  // A pigment that fails on hue, pH, permission, vegan or halal is swapped for one that passes the same request.
  const bad=rows.filter(r=>get(r.id)?.group==='colour'&&(x.ids?x.ids.includes(r.id):x.text.startsWith(get(r.id).name)||/^Bu pigment asitte/.test(x.text)&&['cu_chlorophyllin','chlorophyllin','annatto_norbixin'].includes(r.id)));
  if(bad.length&&options){
   const phase=get(bad[0].id).phase,to=options.pigments(b,phase).find(ids=>ids.length===1&&!has(ids[0])&&get(ids[0]).phase===phase),made=to&&options.rebuild(route,to,b);
   if(made)return {route:made,log:route.pigments.map(id=>get(id).name).join(' + ')+' yerine '+get(to[0]).name+' ile yeniden kuruldu. '+x.text};
  }
  if(x.code==='halal'||/vegan talebe uymaz/.test(x.text)){
   const SWAP={beeswax:'candelilla',whey_protein:'pea_protein',caseinate:'pea_protein',gelatin:'pectin',skim_milk:'pea_protein',lactose:'md10',whey:'md10',cheese:'yeast_extract',sour_cream:'md10'},r0=rows.find(r=>(x.ids?x.ids.includes(r.id):x.text.startsWith(get(r.id)?.name)));
   if(r0&&SWAP[r0.id]&&!has(SWAP[r0.id])){const m=get(SWAP[r0.id]),amount=Math.min(r0.pct,m.pilot?.[1]??r0.pct);drop([r0.id]);rows.push(entry(m.id,nice(amount)));const r=rebalance(rows,[m.id]);return r&&{rows:r,log:get(r0.id).name+' yerine '+m.name+' kondu.'}}
  }
  return null;
 }
 // Draft → check → repair → check again. Stops after six repairs or at the first blocker no rule can solve.
 function correct(route,b,audit,options){
  let now=route;const log=[];
  for(let n=0;n<=6;n++){
   const list=findings(now,b,audit),stop=list.filter(x=>x.level==='stop');
   if(!stop.length)return {route:now,list,log,ok:true};
   let done=null;for(const x of stop){done=repair(now,b,x,options);if(done)break}
   if(!done||n===6)return {route:now,list,log,ok:false,why:stop.map(x=>x.text)};
   if(done.route){now=done.route;log.push(done.log);continue}
   const batch=b.batchKg>0?b.batchKg:1;for(const r of done.rows)r.kg=batch*r.pct/100;
   now={...now,rows:done.rows,pigments:done.rows.filter(r=>get(r.id)?.group==='colour').map(r=>r.id)};log.push(done.log);
  }
 }

 /* ---------- reasons, in plain words ---------- */
 const GUARD={koh:'pigmenti çözünür hâlde tutar, asitte çökmesini önler',citric:'pH kaymasını ve metalin soldurmasını önler',na_citrate:'pH’ın ürüne girince oynamasını azaltır',lemon_juice:'E kodu olmadan pH’ı düşürür',k_sorbate:'küf ve mayayı baskılar',na_benzoate:'asitli üründe bozulmayı geciktirir',toco_mix:'yağın acımasını ve rengin oksijenle solmasını geciktirir',gum_arabic:'yağ damlalarının birleşip halka yapmasını önler',osa_starch:'yağ damlasını sarar, tozda yüzey yağını azaltır',pgpr:'su damlalarının yağda birleşip çökmesini önler',ps80:'rengi berrak dağıtır, bulanmayı önler',
  glycerin:'suyu bağlar, donmayı ve kurumayı azaltır',invert_syrup:'su aktivitesini düşürür, koruyucusuz dayanımı destekler',glucose_syrup:'su aktivitesini düşürür, kristalleşmeyi önler',xanthan:'pigmentin dibe çökmesini önler',md10:'rengi seyreltir, duvara ve torbaya yapışmayı azaltır',trehalose:'kururken mavi proteini korur',silica:'tozun topaklanmasını önler',rice_flour:'E kodu olmadan akışı destekler',k_carbonate:'pigmentin çökmeden çözünmesini sağlar',pea_protein:'E kodu olmadan yağı tutar',sucrose:'su aktivitesini düşürür, mavi proteini ısıya karşı destekler',ester_gum:'yağı ağırlaştırır, şişe boynunda halkayı önler',ascorbic:'pancar rengini oksijene karşı korur',cocoa_butter:'çikolatanın kristal yapısını bozmadan rengi taşır',
  carnauba:'yüzeyi sertleştirir, çizilmeyi azaltır',beeswax:'filmin çatlamasını önler',candelilla:'vegan film esnekliği verir',lecithin_sf:'mumun eşit yayılmasını sağlar',tapioca_dextrin:'parlak film kurar',pectin:'akmayı önleyen jel kurar',mct:'rengi ve mumu taşır, acımaya dayanıklıdır',ho_sunflower:'acımaya daha dayanıklı yağ fazıdır',salt:'tadı taşır, suyu bağlar',yeast_extract:'tuz azalınca tadı tamamlar'};
 const BETTER={water:'Sulu üründe, hızlı ve kolay dozlama istendiğinde.',susp:'Yağlı krema, dolgu ve çikolata benzeri susuz üründe.',oil:'Yağ fazı olan üründe ve uzun raf ömründe.',ow:'Yağda çözünen renk sulu ürüne girecekse. Bulanık görünüm kabul ediliyorsa.',wo:'Suda çözünen renk yağlı kremaya girecekse.',solubil:'Yağda çözünen renk berrak içecekte kullanılacaksa.',dry:'Toz karışımda, hemen ve kurutucu olmadan üretimde.',spray:'Uzun raf ömrü, kolay nakliye ve toz ürün istendiğinde.',
  'glaze-oil':'Dönen kazanda draje ve jelibonda.','glaze-water':'Meyve, pasta veya astar katında.','glaze-emulsion':'Alkolsüz parlak film istendiğinde.','glaze-alcohol':'En yüksek parlaklık gerekiyorsa ve ex-proof alan varsa.','glaze-dry':'Uzun ömürlü, hafif ve suyla hemen açılan paket istendiğinde.',extraction:'Bu pigmenti kendiniz üretmek istediğinizde.'};
 const FORM={water:'Su bazlı sıvı',susp:'Yağda toz süspansiyonu',oil:'Yağ bazlı',ow:'O/W emülsiyon',wo:'W/O emülsiyon',solubil:'Berrak çözündürülmüş',dry:'Kuru karışım',spray:'Sprey kurutma','glaze-oil':'Yağ-mum','glaze-water':'Sulu','glaze-emulsion':'Sulu emülsiyon','glaze-alcohol':'Alkollü','glaze-dry':'Toz parlatıcı',extraction:'Ekstraksiyon hattı'};
 function explain(route,b,c,list){
  const ids=route.rows.map(r=>r.id),why=[];
  if(route.rows.length)why.push('Toplam %'+Number(route.rows.reduce((a,r)=>a+r.pct,0)).toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2})+'. '+(route.label||FORM[route.kind])+' için faz ve çözünürlük kuralları uyumlu.');
  const lead=ids.filter(id=>get(id)?.group==='colour').map(get);
  if(lead.length&&b.ph!==null&&b.ph!==undefined)why.push(lead.map(m=>m.name+(m.ph?' pH '+f(m.ph[0])+'–'+f(m.ph[1]):'')).join(', ')+' aralığı ürün pH '+f(b.ph)+' ile '+(lead.every(m=>!m.ph||b.ph>=m.ph[0]&&b.ph<=m.ph[1])?'uyumlu.':b.app==='cheese'&&lead.some(m=>m.id==='annatto_norbixin')?'dışında, ama renk pH 6,6’daki süte verilir.':'uyumsuz.'));
  if(route.line)why.push('Sıvı oranı '+f(route.line.ratio)+' L/kg, '+route.line.profile.stages+' kademe, '+route.line.profile.temp+' °C. Besleme %'+f(route.line.feed.feedSolids)+' kuru madde. Hepsi tarama sınırları içinde.');
  if(c.clean)why.push('Bütün bileşenler gıda sınıfında, katalogda E kodu yok.');
  const guards=route.guards||ids.filter(id=>GUARD[id]).slice(0,6).map(id=>get(id).name+': '+GUARD[id]+'.');
  return {why,guards,better:route.line&&route.good?.[0]||route.better||BETTER[route.kind]||'',solutions:list.filter(x=>x.level!=='ok').map(x=>({level:x.level,risk:x.text,fix:x.fix||(x.level==='gate'?'Uygun ekipman ve yetkili onay olmadan başlamayın.':'Küçük denemeyle doğrulayın, sonucu günlüğe yazın.')}))};
 }
 function dialogue(route,b,c,log,list){
  const risks=list.filter(x=>x.crit==='proc'),lead=route.rows.filter(r=>get(r.id)?.group==='colour').map(r=>get(r.id).name+' %'+f(r.pct)),tests=list.filter(x=>x.level==='warn').length;
  const draft=route.line?route.line.profile.name+' için '+route.line.profile.solvent+', '+route.line.profile.temp+' °C, '+route.line.profile.stages+' kademe önerdim.':'Taslak: '+(route.label||FORM[route.kind])+(lead.length?', '+lead.join(' + '):'')+'. '+(c.clean?'E kodu yok.':'E kodlu madde sayısı '+c.codes.length+'.');
  const check=log.length?'Revizyon istedim: '+log.join(' '):risks.length?'Revizyon gerekmedi. Üretimde dikkat: '+risks[0].text:'Revizyon gerekmedi. Proses sınırları uygun.';
  return [{engine:'claude',step:'Taslak',text:draft},{engine:'gpt',step:'Proses ve risk denetimi',text:check},{engine:'both',step:'Ortak onay',text:(c.level==='ok'?'İki motor uyarısız onayladı.':'İki motor koşullu onayladı. '+(tests?tests+' risk notu':'Ekipman şartı')+' aşağıda.')+' Genel puan '+c.total+'.'}];
 }
 // The single gate in front of every screen: only routes without a hard fault pass.
 function gate(routes,b,{audit,options}={}){
  const pass=[],rejected=[],same=(p,r)=>p.kind===r.kind&&p.rows.length&&JSON.stringify(p.rows.map(y=>[y.id,y.pct]))===JSON.stringify(r.rows.map(y=>[y.id,y.pct]));
  // Options that pass as designed come first; a repaired one equal to them is only reported as rejected.
  const tried=routes.map(r=>({r,x:correct(r,b,audit,options)})).sort((a,z)=>!!a.x.log.length-!!z.x.log.length);
  for(const {r,x} of tried){
   if(!x.ok){rejected.push({title:r.title,why:x.why});continue}
   if(pass.some(p=>same(p,x.route))){if(x.log.length)rejected.push({title:r.title,why:x.log});continue}
   const c=card(x.route,b,x.list),route=x.route;
   if(x.log.length){route.corrected=x.log;route.was=r.title}
   route.clean=c.clean;route.form=route.label||FORM[route.kind]||route.kind;
   route.evaluation={...c,...explain(route,b,c,x.list),dialogue:dialogue(route,b,c,x.log,x.list),log:x.log};
   pass.push(route);
  }
  return {routes:pass,rejected};
 }
 const api={NEED,offset,ENGINES,CRITERIA,HUE,ARC,TARGET,LIGHT,FORM,GUARD,BETTER,tone,hue,findings,card,correct,repair,gate,clean,codes,explain,dialogue};
 if(node)module.exports=api;else root.CLEval=api;
})(globalThis);
