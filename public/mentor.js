'use strict';
// Local mentor. Turns one plain sentence into complete starting recipes, steps, risks and rule-based
// expert reviews. Runs on the device, never calls a model and never sends text anywhere.
// Every percentage is a generic trial starting point, not a validated or permitted level.
(function(root){
 const node=typeof module!=='undefined';
 const C=node?require('./ingredient-catalog.js'):root.CLCatalog,L=node?require('./column-line.js'):root.CLColumn;
 const {get,fold}=C,f=L.format,round=(v,n=4)=>Number(v.toFixed(n));

 const COLOURS=[['purple','mor',/\b(mor|eflatun|lila|violet)/],['pink','pembe',/pembe|gulkurusu|fusya/],['orange','turuncu',/turuncu/,/portakal|seftali|kayisi|havuclu/],
  ['green','yeşil',/yesil/,/fistik|nane|kivi/],['blue','mavi',/mavi|lacivert|turkuaz/],['yellow','sarı',/\bsari\b|sarisi/,/limon|ananas|muz/],['brown','kahverengi',/kahve ?rengi|kahverengi/,/karamel|kakao|kola\b/],
  ['black','siyah',/siyah(?! havuc)|kapkara/],['white','beyaz',/beyaz/,/opak|bulut/],['red','kırmızı',/kirmizi|bordo/,/visne|cilek|nar\b|domates|ketcap/]];
 const PIGMENTS={
  red:{water:[['black_carrot'],['beet'],['carmine'],['red_radish']],oil:[['paprika'],['lycopene']]},
  pink:{water:[['beet'],['red_radish'],['carmine']],oil:[]},
  purple:{water:[['black_carrot'],['purple_potato'],['red_cabbage'],['beet','spirulina']],oil:[]},
  blue:{water:[['spirulina'],['jagua']],oil:[]},
  green:{water:[['safflower','spirulina'],['cu_chlorophyllin']],oil:[['cu_chlorophyll'],['chlorophyll']]},
  yellow:{water:[['safflower']],oil:[['curcumin'],['lutein'],['beta_carotene']]},
  orange:{water:[['safflower','red_radish'],['annatto_norbixin']],oil:[['paprika'],['beta_carotene'],['annatto_bixin']]},
  brown:{water:[['caramel_a'],['malt_extract'],['caramel_d']],oil:[]},
  black:{water:[['vegetable_carbon']],oil:[]},
  white:{water:[['rice_starch'],['calcium_carbonate']],oil:[]}};
 const HALAL=new Set(['carmine','shellac','gelatin','ethanol','ipa']);
 const SHARES={'safflower+spirulina':[65,35],'safflower+red_radish':[70,30],'beet+spirulina':[70,30]};
 // Application guesses let a beginner start without knowing pH or heat. They are always shown.
 const APPS=[['drink','Asitli içecek',3.2,85,'water',/icecek|gazoz|soda|limonata|serbet|meyve suyu|ice tea|soguk cay/],
  ['mayo','Mayonez',3.9,40,'oil',/mayonez/],['sauce','Sos / ketçap',3.9,90,'water',/ketcap|\bsos\b|\bsosu/],
  ['yogurt','Yoğurt',4.3,45,'water',/yogurt|ayran|kefir/],['icecream','Dondurma',6.4,80,'water',/dondurma/],
  ['cheese','Peynir',5.4,75,'water',/peynir(?! tozu| cesni)/],['milk','Süt içeceği',6.6,135,'water',/\bsut\b|sutlu/],
  ['cream','Yağlı krema / dolgu',null,55,'oil',/krema|dolgu|cikolata|kokolin|gofret|waffle|findik ezmesi/],
  ['gummy','Jelibon / yumuşak şeker',3.4,85,'water',/jelibon|jole seker|yumusak seker|lokum/],
  ['candy','Sert şeker / draje',4.5,130,'water',/draje|sert seker|akide|bonbon/],
  ['bakery','Fırın ürünü',6.5,180,'water',/kek|biskuvi|ekmek|firin|kurabiye|hamur/],
  ['meat','Et ürünü',5.8,75,'water',/sucuk|sosis|salam|kofte|\bet\b|tavuk|doner/],
  ['snack','Cips / çerez',null,60,'dry',/cips|cerez|kraker|patlamis|kuruyemis/]];
 const SEASONINGS={
  bbq:['Barbekü çeşnisi',/barbeku|bbq|mangal/,'salt:22 sucrose:24 paprika_sweet:14 onion:9 garlic:6 tomato:10 md10:5.5 black_pepper:1.5 vinegar_powder:4 citric:0.8 yeast_extract:2.2 silica:1'],
  cheese:['Peynir çeşnisi',/peynir|cheddar|parmesan/,'cheese:35 whey:22 salt:15 md10:10 yeast_extract:4 onion:4 garlic:1.5 na_diacetate:0.5 citric:0.5 paprika_sweet:3 corn_starch:3.5 silica:1'],
  sourcream:['Ekşi krema ve soğan çeşnisi',/eksi krema|sour cream|krema.*sogan|yogurt.*(cesni|baharat)/,'sour_cream:28 onion:20 salt:17 whey:15 sucrose:6 md10:5.5 yeast_extract:3 garlic:2.5 citric:1 parsley:1 silica:1'],
  ketchup:['Ketçap aromalı çeşni',/ketcap|domates/,'tomato:28 sucrose:24 salt:18 vinegar_powder:8 onion:6 md10:6 paprika_sweet:5 garlic:2 citric:1.5 cinnamon:0.3 clove:0.2 silica:1'],
  doner:['Döner çeşnisi',/doner/,'salt:28 onion:14 paprika_sweet:10 cumin:8 coriander:8 garlic:7 black_pepper:7 md10:7 oregano:4 sucrose:4 allspice:2 silica:1'],
  meatball:['Köfte çeşnisi',/kofte/,'salt:30 cumin:14 paprika_sweet:14 onion:14 black_pepper:8 garlic:8 coriander:5 allspice:2 oregano:2 md10:2 silica:1'],
  chili_lemon:['Acı limonlu çeşni',/limon|\baci/,'salt:28 lemon_powder:14 paprika_sweet:14 sucrose:12 md10:8.5 chili:8 onion:6 garlic:5 citric:3 silica:1.5'],
  soup:['Çorba ve bulyon çeşnisi',/corba|bulyon|et suyu/,'salt:45 onion:12 corn_starch:12 yeast_extract:10 md10:8.5 sucrose:5 garlic:3 parsley:1.5 black_pepper:1.2 turmeric_sp:0.8 silica:1'],
  paprika:['Paprika çeşnisi',/paprika|biber/,'paprika_sweet:30 salt:22 sucrose:14 onion:10 md10:8.2 tomato:6 garlic:5 yeast_extract:3 citric:0.8 silica:1'],
  chicken:['Tavuk çeşnisi',/tavuk|pilic/,'salt:30 paprika_sweet:14 md10:12.5 onion:12 garlic:9 sucrose:6 coriander:4 yeast_extract:4 black_pepper:3 turmeric_sp:2 oregano:2 citric:0.5 silica:1']};
 const GLAZES={
  vegan:['Vegan yağ-mum parlatıcı','Draje, jelibon ve şekerlemede ince parlak film','oil','mct:89.8 carnauba:6 candelilla:4 toco_mix:0.2',85,false],
  classic:['Balmumu ve karnaubalı parlatıcı','Yapışmayı da azaltan esnek film','oil','mct:88 carnauba:5 beeswax:5 lecithin_sf:1.8 toco_mix:0.2',85,false],
  seal:['Gam arabik astar','Drajede parlatmadan önce yağ ve nem geçişini kesen kat','water','water:52 gum_arabic:35 tapioca_dextrin:5 glucose_syrup:7.8 k_sorbate:0.1 citric:0.1',60,false],
  aqueous:['Alkolsüz sulu mum emülsiyonu','Yanıcı çözücü kullanmadan parlatma','emulsion','water:78 carnauba:12 gum_arabic:5.8 sucrose_ester:4 k_sorbate:0.2',90,false],
  pastry:['Pasta ve meyve parlatıcısı','Meyve, tart ve pastada berrak jel kat','water','water:38 glucose_syrup:40 sucrose:18 tapioca_dextrin:2 pectin:1.2 citric:0.4 na_citrate:0.3 k_sorbate:0.1',85,false],
  bakery:['Yumurtasız fırın parlatıcısı','Fırından önce sürülen vegan parlak kat','emulsion','water:82 pea_protein:8 md18:8 sunflower:1.8 lecithin_sf:0.2',60,false],
  shellac:['Şellak bitiş katı','En yüksek parlaklık, nem bariyeri','alcohol','ethanol:70 shellac:25 acetylated_mg:5',30,true]};

 function number(text,re){const m=re.exec(text);return m?Number(m[1].replace(',','.')):null}
 function parse(input){
  const raw=typeof input==='string'?input:String(input?.text||''),t=fold(raw).replace(/\s+/g,' ').trim(),o=typeof input==='object'&&input?input:{};
  const assumed=[],set=(k,v,label)=>{assumed.push(label);return v};
  const pigmentInText=['anthocyanin:siyah havuc|antosiyanin|hibiskus|mor (tatli )?patates|uzum kabugu|kirmizi lahana|turp','betanin:pancar|betanin','phycocyanin:spirulina|fikosiyanin','curcumin:zerdecal|kurkumin','paprika:paprika|kapsantin','lutein:lutein|kadife','annatto:annatto|biksin|norbiksin','chlorophyll:klorofil|isirgan|yonca','carmine:karmin|kosnil','safflower:aspir','lycopene:likopen']
   .map(x=>x.split(':')).find(([,r])=>new RegExp(r).test(t))?.[0]||null;
  let family=o.family||(/ekstrak(t|s)|ekstre|kolon|ozut|ozutle/.test(t)&&!/ekstrakt(i|tan|ten)? ile|ekstrakt tozu ile/.test(t)?'extraction':/parlatici|parlatma|\bglaze|draje kapla/.test(t)?'glaze':/cesni|baharat|marinasyon|bulyon/.test(t)?'seasoning':'colour');
  let colour=COLOURS.find(x=>x[0]===o.colour)||COLOURS.find(x=>x[2].test(t))||COLOURS.find(x=>x[3]?.test(t)),app=APPS.find(x=>x[0]===o.app)||APPS.find(x=>x[5].test(t));
  if(!colour&&pigmentInText&&family==='colour'){
   const map={anthocyanin:'red',betanin:'pink',phycocyanin:'blue',curcumin:'yellow',paprika:'orange',lutein:'yellow',annatto:'orange',chlorophyll:'green',carmine:'red',safflower:'yellow',lycopene:'red'};
   colour=COLOURS.find(x=>x[0]===map[pigmentInText]);
  }
  if(family==='colour'&&!colour)colour=set('colour',COLOURS.find(x=>x[0]==='red'),'Renk yazılmadı, kırmızı varsayıldı.');
  const ft=t.replace(/\S+ (tozu|sivisi|konsantresi|ekstrakti)( ile|ndan|nden)\b/g,' ');let form=o.form||(/sprey|spray|puskurt|besleme cozelti/.test(ft)?'spray':/emulsiyon|emulgator/.test(ft)?'emulsion':/yag bazli|yagda|yag fazi|yagli/.test(ft)?'oil':/kuru karisim|toz pacal|toz karisim/.test(ft)?'dry':/su bazli|sulu|suda|sivi/.test(ft)?'water':/pacal/.test(ft)?'dry':/\btoz/.test(ft)?'spray':null);
  if(family==='colour'&&!form)form=set('form',app?.[4]==='oil'?'oil':app?.[4]==='dry'?'dry':'water','Biçim yazılmadı, '+(app?app[1]+' için ':'')+(app?.[4]==='oil'?'yağ bazlı':app?.[4]==='dry'?'kuru':'su bazlı')+' seçildi.');
  let ph=o.ph??number(t,/ph ?[:=]? ?(\d{1,2}(?:[.,]\d+)?)/),temp=o.temp??number(t,/(\d{2,3}(?:[.,]\d+)?) ?(?:°|derece|c\b)/);
  if(ph!==null&&!(ph>=1&&ph<=13)){assumed.push('Yazılan pH geçerli aralıkta değildi, kullanılmadı.');ph=null}
  if(temp!==null&&!(temp>=0&&temp<=250)){assumed.push('Yazılan sıcaklık geçerli aralıkta değildi, kullanılmadı.');temp=null}
  if(family==='colour'){
   if(!app)assumed.push('Kullanılacağı ürün yazılmadı. Genel gıda koşulu varsayıldı.');
   if(ph===null&&app?.[2]!==null){ph=app?app[2]:({blue:6,green:6,pink:5}[colour[0]]||4);assumed.push('pH '+f(ph)+' varsayıldı. Ürününüzde ölçün.')}
   if(temp===null){temp=app?app[3]:70;assumed.push('En yüksek proses sıcaklığı '+f(temp)+' °C varsayıldı.')}
  }
  let batch=o.batchKg??(()=>{const m=/(\d+(?:[.,]\d+)?) ?(ton|kg|kilo|litre|lt|gram|gr|g)\b/.exec(t);if(!m)return null;const v=Number(m[1].replace(',','.'));return m[2]==='ton'?v*1000:/^g/.test(m[2])?v/1000:v})();
  if(!(batch>0&&batch<=1e6))batch=set('batch',family==='extraction'?100:1,family==='extraction'?'100 kg ham madde varsayıldı.':'1 kg laboratuvar denemesi varsayıldı.');
  const vegan=!!(o.vegan||/\bvegan/.test(t)),halal=!!(o.halal||/helal/.test(t));
  if(halal)assumed.push('Helal uygunluğu tedarikçi belgesiyle doğrulanmalı. Karmin, şellak, jelatin ve alkol içeren seçenekler geri sıraya alındı.');
  const clean=/temiz etiket|katkisiz|e kodsuz|dogal/.test(t);
  let pigment=PIGMENTS_OK(o.pigment)||pigmentInText;
  if(family==='extraction'&&!pigment){pigment={red:'anthocyanin',purple:'anthocyanin',pink:'betanin',blue:'phycocyanin',yellow:'curcumin',orange:'paprika',green:'chlorophyll'}[colour?.[0]]||'anthocyanin';assumed.push('Ham madde yazılmadı, '+L.PIGMENTS[pigment].name+' seçildi.')}
  return {family,colour:colour?.[0]||null,colourName:colour?.[1]||null,app:app?.[0]||null,appName:app?.[1]||'Genel gıda',form,ph,temp,batchKg:batch,vegan,halal,clean,pigment,line:o.line||{},text:t,assumed};
 }
 function PIGMENTS_OK(k){return Object.hasOwn(L.PIGMENTS,k||'')?k:null}

 const rowsFrom=text=>text.split(' ').map(x=>{const [id,v]=x.split(':');return {id,pct:Number(v)}});
 function finish(rows,batch){
  const total=rows.reduce((a,r)=>a+r.pct,0);
  if(Math.abs(total-100)>1e-6)throw Error('Reçete toplamı 100 değil: '+total);
  return rows.map(r=>{const m=get(r.id);if(!m)throw Error('Katalogda yok: '+r.id);
   return {id:r.id,name:(r.label||m.name)+(m.code?' ('+m.code+')':''),pct:round(r.pct),kg:batch*r.pct/100,role:r.role||m.role,watch:m.watch,group:m.group}});
 }
 function suitability(ids,b){
  let score=100;const good=[],bad=[];
  for(const id of ids){
   const m=get(id);
   if(m.eu==='no'){score-=60;bad.push(m.name+' AB’de izinli katkı değil.')}
   if(m.eu==='check'){score-=35;bad.push(m.name+' için izin durumu netleşmeli.')}
   if(b.halal&&HALAL.has(id)){score-=70;bad.push(m.name+' helal talebinde ayrıca karar ister.')}
   if(b.vegan&&C.animal.has(id)){score-=80;bad.push(m.name+' hayvansal kaynaklı.')}
   if(b.ph!==null&&m.ph&&(b.ph<m.ph[0]||b.ph>m.ph[1])){score-=45;bad.push(m.name+' pH '+f(m.ph[0])+'–'+f(m.ph[1])+' ister, ürün pH '+f(b.ph)+'.')}
   if(b.temp!==null&&b.temp>m.maxC){score-=Math.min(40,10+(b.temp-m.maxC)/2);bad.push(m.name+' yaklaşık '+m.maxC+' °C üstünde zarar görür. Isıl işlemden sonra ekleyin.')}
  }
  if(!bad.length)good.push('Seçilen pH ve sıcaklık bu pigmentin aralığında.');
  return {score:Math.max(0,Math.round(score)),good,bad};
 }
 const split=(ids,total)=>{const s=SHARES[ids.join('+')]||[100];return ids.map((id,i)=>({id,pct:round(total*s[i]/100)}))};
 const STEP=(title,how,why,watch)=>({title,how,why,watch});
 const weigh=STEP('Tart ve etiketle','Tabloda yazan gramları sırayla tartın. Her kaba adını ve lot numarasını yazın.','Hatanın en sık nedeni yanlış veya karışan tartımdır.','0,1 g hassas terazi kullanın. %0,5 altındaki maddeleri ayrı küçük kapta tartın.');
 // Crystalline pigments: only traces dissolve in cold oil, so an oil colour is a milled suspension.
 const CRYSTAL=new Set(['curcumin','lutein','beta_carotene','lycopene','annatto_bixin']);
 function colourRoute(kind,ids,b){
  const crystal=ids.some(i=>CRYSTAL.has(i));
  const names=ids.map(i=>get(i).name).join(' + '),lead=get(ids[0]),lowPh=lead.ph&&lead.ph[1]<=5,alk=['annatto_norbixin','cu_chlorophyllin'].includes(ids[0]),chalk=ids[0]==='calcium_carbonate';
  let rows,steps,title,risks=[],checks=[],feed=null,equipment;
  if(kind==='water'){
   const tail=chalk?[]:lowPh?[['citric',.4],['na_citrate',.2],['k_sorbate',.1]]:alk?[['k_carbonate',.3]]:ids.includes('spirulina')?[['na_citrate',.3],['citric',.03],['k_sorbate',.1]]:[['na_citrate',.2],['citric',.05],['k_sorbate',.1]];
   const p=lead.phase==='dispersion'?20:30,thick=lead.phase==='dispersion'?[['xanthan',.25]]:[],used=p+25+[...tail,...thick].reduce((a,x)=>a+x[1],0);
   rows=[...split(ids,p),{id:'glycerin',pct:25},...thick.map(([id,pct])=>({id,pct})),...tail.map(([id,pct])=>({id,pct})),{id:'water',pct:round(100-used)}];
   title='Su bazlı sıvı';equipment='Karıştırıcılı tank, pH metre, 5–10 µm filtre';
   steps=[weigh,STEP('Suyu ve gliserini karıştır','Suyu 30–35 °C yapın, gliserini ekleyin, 5 dakika karıştırın.','Gliserin suyu bağlar, akışı ve raf ömrünü iyileştirir.','Köpürtmeyin.'),
    ...(thick.length?[STEP('Kıvam vericiyi dağıt','Ksantanı gliserinin bir kısmıyla ıslatıp hızlı karıştırmaya verin, 20 dakika bekleyin.','Pigment tanecikleri dibe çökmesin diye.','Balık gözü gibi topak kalmasın.')]:[]),
    chalk?STEP('pH’ı kontrol et','Yalnız ölçün, 7,5–9 arası beklenir. Asit eklemeyin.','Kalsiyum karbonat asitte çözünür ve gaz çıkarır.','Köpürme görürseniz durun, ortamda asit vardır.'):STEP('pH ayarla',(lowPh?'Sitrik asit ve sitratla pH 3–3,5':alk?'Potasyum karbonatla pH 8–9':ids.includes('spirulina')?'Sitrat ve çok az sitrik asitle pH 5,5–6':'pH 5 civarına')+' getirin. Küçük küçük ekleyip her seferinde ölçün.','Her pigmentin sevdiği pH farklıdır. Yanlış pH rengi değiştirir.','pH metreyi iki tampon çözeltiyle ayarlamadan ölçmeyin.'),
    STEP('Rengi ekle',names+' ilavesini yavaş yapın, 15 dakika karıştırın. '+(lead.maxC<=50?'Karışım 30 °C altında olsun.':'Karışım 40 °C altında olsun.'),'Isı pigmenti gereksiz yıpratır.','Dipte çözünmeyen parça kalırsa süzün.'),
    STEP('Süz, doldur, sakla','Filtreleyin, koyu renkli ve tam dolu şişeye alın, 4 °C’de saklayın.','Işık ve hava rengi en hızlı solduran iki etkendir.','Açılış tarihini yazın.')];
   risks=[['Dipte tortu','pH kayması veya sert su','Arıtılmış su kullanın, pH’ı düzeltip yeniden süzün'],['Renk solması','Isı, ışık, oksijen','Soğutun, koyu ambalaj ve tam dolum'],['Ekşi koku veya küf','Yetersiz koruma','Partiyi imha edin, pH ve su aktivitesini düzeltin']];
   if(alk||chalk||ids.includes('spirulina'))risks.push(['Bozulma, koku veya gaz',alk||chalk?'Bu pH’ta sorbat ve benzoat çalışmaz':'Sorbat pH 5,5 üstünde zayıftır','Küçük parti yapın, 4 °C’de tutun, raf ömrünü mikrobiyoloji ile belirleyin']);
   if(alk)risks.push(['Asitli üründe çökme','Bu pigment pH 5 altında çözünmez','Asitli ürün için başka pigment seçin']);
  }else if(kind==='wo'){
   rows=[...split(ids,30),{id:'glycerin',pct:5},{id:'pgpr',pct:4},{id:'toco_mix',pct:.2},{id:'ho_sunflower',pct:60.8}];
   title='Yağda dağılan W/O emülsiyon';equipment='Isıtmalı tank, yüksek devirli karıştırıcı (rotor-stator)';
   steps=[weigh,STEP('Yağ fazını hazırla','Yağı 45 °C yapın, PGPR ve tokoferolü ekleyip tam çözün.','PGPR suyu yağ içinde küçük damla halinde tutar.','PGPR çözünmeden renge geçmeyin.'),
    STEP('Sulu rengi hazırla',names+' ile gliserini 30 °C altında karıştırın. Kum ve parça olmamalı.','Pürüzsüz sulu faz, küçük damlacık demektir.','Yoğun tozu kullanıyorsanız önce suda çözün ve suyu tabloya ekleyin.'),
    STEP('Sulu fazı yağa ver','Yağ dönerken sulu rengi çok ince akışla 10 dakikada verin.','Ters sırada eklerseniz emülsiyon ters döner.','Hep rengi yağa ekleyin, yağı renge değil.'),
    STEP('Homojenize et','5–10 dakika yüksek devir. '+(lead.maxC<=50?'Sıcaklığı 35 °C altında tutmak için soğutun.':'50 °C’yi geçmeyin.'),'Küçük damlacık daha parlak ve kararlı renk verir.','Üstte su veya altta renk halkası olmamalı.')];
   risks=[['Altta renkli su toplanması','PGPR az veya karıştırma zayıf','Devri ve süreyi artırın, sonra PGPR’yi izinli sınır içinde deneyin'],['Beneklenme','Damlacık büyük','İkinci homojenizasyon'],['Üründe akma','Su aktivitesi farkı','Sulu fazı azaltın']];
  }else if(kind==='oil'){
   rows=[...split(ids,15),{id:'toco_mix',pct:.3},{id:'mct',pct:84.7}];title=crystal?'Yağ bazlı süspansiyon (öğütülmüş)':'Yağ bazlı çözelti';equipment=(crystal?'Bilyalı veya kolloid değirmen, ':'')+'Isıtmalı tank, azot hattı, kapaklı dolum';
   steps=[weigh,STEP('Yağı ısıt','MCT yağını 45–50 °C yapın. Tokoferolü ekleyin.','Ilık yağ rengi daha kolay çözer.','Su damlası girmesin. Kaplar kuru olmalı.'),
    crystal?STEP('Rengi öğüt ve dağıt',names+' ile yağın yarısını bilyalı veya kolloid değirmenden, tanecik 5 µm altına inene kadar geçirin. Kalan yağı ekleyip 20 dakika karıştırın. Ürünü soğutun, 50 °C’yi geçmesin.','Bu renk kristaldir, soğuk yağda çok az çözünür. Renk gücü ince tanecikten gelir.','Tane boyunu ezme ölçeriyle (grindometre) veya mikroskopla ölçün. Her dolumdan önce karıştırın.'):
    STEP('Rengi yedir',names+' ilavesini az yağla ezip ana tanka alın, 20–30 dakika karıştırın.','Ön ezme, kristal ve topak kalmasını önler.','Beyaz kâğıda bir damla damlatın. Tane görünüyorsa sürdürün.'),
    STEP('Azotla doldur','Üst boşluğa azot verin, koyu kaba doldurun.','Yağda çözünen renkler oksijenle solar.','Soğukta kristal oluşuyor mu diye 4 °C’de bir şişe bekletin.')];
   risks=[crystal?['Dipte çökme','Tanecik iri veya yağ çok akışkan','Yeniden öğütün, kullanmadan karıştırın']:['Dipte kristal','Renk yağda tam çözünmedi','Isıtıp karıştırın, oranı düşürün'],['Boya veya balık kokusu','Oksidasyon','Taze yağ, antioksidan ve azot'],['Sulu üründe yüzmesi','Yağ suya karışmaz','O/W emülsiyon seçeneğini kullanın']];
  }else if(kind==='ow'){
   rows=[...split(ids,8),{id:'mct',pct:12},{id:'gum_arabic',pct:20},{id:'toco_mix',pct:.1},{id:'citric',pct:.2},{id:'k_sorbate',pct:.1},{id:'water',pct:59.6}];
   title='Suda dağılan O/W emülsiyon';equipment='Hidrasyon tankı, rotor-stator, yüksek basınçlı homojenizatör';
   steps=[weigh,STEP('Gam arabiği ıslat','Suyu 40 °C yapın, gamı serpin, 30 dakika karıştırın ve köpüğü inene kadar dinlendirin.','Gam tam ıslanmazsa damlacığı saramaz.','Topak kalmasın.'),
    STEP('Yağ fazını hazırla',names+', MCT ve tokoferolü 50 °C’de '+(crystal?'pürüzsüz olana kadar karıştırın. Önceden yağda öğütülmüş (mikronize) formu kullanın.':'tam çözün.'),'Kristal kalan renk emülsiyonda benek yapar.','Gerekirse süzün.'),
    STEP('Ön emülsiyon','Yağ fazını sulu faza ince akışla verin, 5 dakika yüksek devir.','Homojenizatöre eşit karışım gider.','Üstte yağ halkası kalmamalı.'),
    STEP('Homojenize et','200–300 bar, iki geçiş. Asit ve sorbatı sonra ekleyin.','Damlacık küçülünce halka ve çökme azalır.','Ürün 50 °C’yi geçerse soğutun.')];
   risks=[['Şişe boynunda renk halkası','Damlacık büyük veya yoğunluk farkı','Basınç ve geçiş sayısını artırın'],['Kıvamın aşırı artması','Gam fazlası','Gamı %2 basamakla azaltın'],['Bulanıklık','Emülsiyon doğal olarak bulanıktır','Berrak ürün için çözündürülmüş seçeneği kullanın']];
  }else if(kind==='solubil'){
   rows=[...split(ids,6),{id:'ps80',pct:34},{id:'mct',pct:4},{id:'glycerin',pct:20},{id:'water',pct:36}];
   title='Suda berrak çözündürülmüş renk';equipment='Isıtmalı tank, yavaş karıştırıcı';
   steps=[weigh,STEP('Rengi emülgatörde çöz',names+', MCT ve polisorbat 80’i 60 °C’de karıştırıp berraklaşana kadar bekleyin.','Emülgatör rengi göz görmeyecek kadar küçük kürelere hapseder.','Berraklaşmadan su eklemeyin.'),
    STEP('Gliserini ekle','50 °C’de yavaş karıştırın.','Su eklenirken oluşan jeli yumuşatır.','Hava kaptırmayın.'),
    STEP('Suyu damla damla ver','50 °C suyu 20 dakikada ekleyin. Önce koyulaşır, sonra incelir.','Ani su, bulanık ve kararsız karışım yapar.','Koyulaşınca durmayın, yavaşlayın.')];
   risks=[['Seyreltince bulanma','Emülgatör az','Polisorbat/renk oranını artırın, taşınan miktarı sınırla karşılaştırın'],['Sabunsu tat','Emülgatör fazla','Doz düşürün veya gam arabik emülsiyonuna geçin']];
  }else if(kind==='dry'){
   rows=[...split(ids,40),{id:'md10',pct:59},{id:'silica',pct:1}];title='Toz paçal (kuru karışım)';equipment='Elek, V veya şerit karıştırıcı, toz emiş';
   steps=[weigh,STEP('Ön karışım yap','Renk tozunu eşit ağırlıkta maltodekstrinle karıştırıp 500 µm elekten geçirin.','Güçlü renk az miktardadır, tek seferde eşit dağılmaz.','Toz maskesi ve emiş kullanın.'),
    STEP('Basamaklı karıştır','Kalan maltodekstrini iki katına çıkararak ekleyin, her seferinde 5 dakika karıştırın.','Geometrik seyreltme homojenliği garanti etmeye en yakın basit yöntemdir.','Karıştırıcıyı %50–70 doldurun.'),
    STEP('Silikayı ekle ve kontrol et','Son 3 dakikada silika. Üst, orta ve alttan numune alın.','Silika topaklanmayı önler, fazla karıştırmak etkisini düşürür.','Üç numunenin rengi aynı olmalı.')];
   risks=[['Benekli renk','Ön karışım yapılmadı','Eleyip yeniden basamaklı karıştırın'],['Topaklanma','Nem','Ortam nemini %50 altına indirin'],['Suda geç çözünme','Topak veya soğuk su','Önce şekerle karıştırıp suya verin']];
  }else{
   const oilPig=lead.phase==='oil';
   if(oilPig){
    rows=[...split(ids,8),{id:'osa_starch',pct:10},{id:'md10',pct:17},{id:'toco_mix',pct:.2},{id:'water',pct:64.8}];
    const dry=8+10*.95+17*.95+.2;feed={solids:dry,theoretical:dry/.96,evaporated:100-dry/.96};
   }else{
    const cold=ids.includes('spirulina'),carrier=cold?'trehalose':'md10',s=L.sprayFeed({concentrateKg:35,solids:40,ratio:lead.id==='beet'?1.5:1.2,feed:cold?22:32,moisture:4,recovery:85});
    const k=100/s.feedKg,p=round(35*k,1),c=round(s.carrierKg*k,1);
    rows=[...split(ids,p),{id:carrier,pct:c}];rows.push({id:'water',pct:round(100-rows.reduce((a,r)=>a+r.pct,0))});
    feed={solids:s.feedSolids,theoretical:s.theoretical*k,evaporated:s.evaporated*k};
   }
   const cold=lead.maxC<=50;title='Sprey kurutma besleme çözeltisi';equipment='Çözme tankı, '+(oilPig?'homojenizatör, ':'')+'120 µm elek, sprey kurutucu, siklon';
   steps=[weigh,STEP('Taşıyıcıyı çöz','Suyu 45 °C yapın, taşıyıcıyı serpin, 30 dakika karıştırın.','Topak kalan taşıyıcı nozulu tıkar.','Köpük oluşursa devri düşürün.'),
    oilPig?STEP('Emülsiyon yap',names+' ile tokoferolü 50 °C’de karıştırıp sulu faza verin. 250–400 bar, iki geçiş.','Yağlı renk duvar maddesinin içine girmeli.','Yağ halkası varsa kurutmayın.')
     :STEP('Rengi ekle','Karışımı '+(cold?'25':'35')+' °C altına soğutup '+names+' ekleyin.','Isı kurutucudan önce rengi eksiltmesin.','pH’ı pigment aralığında tutun.'),
    STEP('Kurut','Giriş '+(cold?'120–140':oilPig?'160–180':'150–170')+' °C, çıkış '+(cold?'55–65':'75–88')+' °C. 100 kg beslemeden teorik ≈'+f(feed.theoretical)+' kg toz çıkar, ≈'+f(feed.evaporated)+' kg su uçar.','Çıkış sıcaklığı tozun nemini belirler. Besleme hızıyla ayarlanır.','Duvara yapışma: çıkışı 5 °C düşürün, taşıyıcıyı artırın.'),
    STEP('Topla ve paketle','Kuru havada, nem geçirmeyen torbaya alın. Nem %3–5.','Toz havadan nem çekip taşlaşır.','Soğumadan ağzını kapatmayın, terler.')];
   risks=[['Duvara yapışma','Şeker veya düşük taşıyıcı','Taşıyıcıyı artırın, çıkışı düşürün'],['Renk kaybı','Çıkış sıcaklığı yüksek','Besleme debisini artırın'],['Nozul tıkanması','Topak veya kristal','120 µm elek ve yeniden çözme'],['Toz patlaması','Havada ince toz + kıvılcım','Topraklama ve toz emiş, yetkili risk değerlendirmesi']];
  }
  const suit=suitability(ids,b);
  if(b.colour==='purple'&&b.ph!==null&&b.ph<4&&ids.every(i=>get(i).code==='E163')){suit.score=Math.min(suit.score,89)-35;suit.good=[];suit.bad.push('pH '+f(b.ph)+' ürününde antosiyanin mor değil kırmızı-pembe görünür. Mor için pH 4,5 civarı veya aside dayanıklı izinli bir mavi denemesi gerekir.')}
  if(crystal&&kind!=='wo'&&kind!=='water'&&kind!=='dry')suit.bad.push('Bu renk kristaldir ve yağda çok az çözünür. Oran, tedarikçinin öğütülmüş veya çözündürülmüş ticari formu içindir. Saf toz kullanmayın.');
  // The form asked for comes first; a poor pigment match can still push it down.
  const wanted={water:['water','solubil','ow'],oil:['oil','wo'],emulsion:['ow','wo','solubil'],spray:['spray'],dry:['dry','spray']}[b.form]||[],rank=wanted.indexOf(kind);
  const score=Math.max(0,Math.min(100,suit.score-(rank<0?25:rank*4)));
  const FORM={water:'sıvı konsantre veya çözünür toz',wo:'yoğun sıvı konsantre',oil:crystal?'yağda öğütülmüş form':'yağda çözünen form',ow:crystal?'yağda öğütülmüş form':'yağda çözünen form',solubil:crystal?'emülgatörde çözündürülmüş form':'yağda çözünen form',dry:'toz form',spray:lead.phase==='oil'?crystal?'yağda öğütülmüş form':'yağda çözünen form':'sıvı konsantre, %40 kuru madde'}[kind];
  for(const x of rows)if(ids.includes(x.id))x.label=get(x.id).name+' · '+(get(x.id).phase==='dispersion'?'ince toz':FORM);
  const final=finish(rows,b.batchKg);
  checks=['Renk: aynı seyreltmede L*a*b* veya absorbans, şahit numune ile yan yana','pH ve °Bx veya kuru madde','Ürün içinde ısıl işlemden önce ve sonra renk farkı','Işıkta ve karanlıkta 7 gün bekletme'];
  if(['ow','wo','solubil'].includes(kind))checks.push('Santrifüj: 3000 g, 10 dakika, ayrılma olmamalı');
  if(['dry','spray'].includes(kind))checks.push('Nem, su aktivitesi, dökme yoğunluğu, çözünme süresi');
  return {id:kind+'-'+ids.join('+'),kind,title:title+' · '+names,pigments:ids,score,good:suit.good,bad:suit.bad,rows:final,steps,feed,equipment,
   risks:risks.map(([sign,cause,fix])=>({sign,cause,fix})),checks,
   dose:'Son üründe %0,05 – 0,15 – 0,30 üçlü deneme yapın. Bunlar başlangıç denemesidir, izin verilen sınır değildir.'};
 }
 function colourDesign(b){
  const set=PIGMENTS[b.colour],out=[],phase=APPS.find(a=>a[0]===b.app)?.[4],oilApp=phase==='oil';
  let chosen=b.pigment&&{anthocyanin:'black_carrot',betanin:'beet',phycocyanin:'spirulina',curcumin:'curcumin',paprika:'paprika',lutein:'lutein',annatto:b.form==='oil'?'annatto_bixin':'annatto_norbixin',chlorophyll:b.form==='oil'?'cu_chlorophyll':'cu_chlorophyllin',carmine:'carmine',safflower:'safflower',lycopene:'lycopene'}[b.pigment];
  const water=set.water.slice(),oil=set.oil.slice();
  if(chosen&&![...water,...oil].some(x=>x.includes(chosen))){b.assumed.push(get(chosen).name+' tek başına '+b.colourName+' vermez. Uygun pigmentler önerildi.');chosen=null}
  if(chosen){const list=get(chosen).phase==='oil'?oil:water;const i=list.findIndex(x=>x.length===1&&x[0]===chosen);if(i>=0)list.splice(i,1);list.unshift([chosen])}
  for(const ids of water)for(const kind of ['water','spray','dry','wo']){
   if(['wo','spray'].includes(kind)&&get(ids[0]).phase==='dispersion')continue;
   out.push(colourRoute(kind,ids,b));
  }
  for(const ids of oil)for(const kind of ['oil','ow','solubil','spray']){
   if(kind==='solubil'&&(b.clean||b.colour==='red'))continue;
   out.push(colourRoute(kind,ids,b));
  }
  for(const r of out){
   if(chosen&&r.pigments.includes(chosen)&&r.pigments.length===1)r.score=Math.min(100,r.score+15);
   if(phase==='water'&&['oil','wo'].includes(r.kind)){r.score=Math.max(0,r.score-25);r.bad.push('Ürününüz sulu. Yağ fazlı renk yüzeye çıkabilir.')}
   if(oilApp&&['water','ow','solubil'].includes(r.kind)){r.score=Math.max(0,r.score-20);r.bad.push('Ürününüz yağ ağırlıklı. Sulu renk ayrılabilir.')}
  }
  out.sort((a,z)=>z.score-a.score);
  // Keep the comparison varied: at most two routes of one kind.
  const seen={},pick=[];
  for(const r of out)if((seen[r.kind]=(seen[r.kind]||0)+1)<=(r.kind===out[0].kind?3:2))pick.push(r);
  return pick.slice(0,8);
 }
 const DRY_STEPS=[weigh,STEP('Ele','Bütün tozları 1 mm elekten geçirin. Topakları ezip yeniden eleyin.','Topak, üründe acı veya tuzlu nokta demektir.','Metal ve yabancı madde kontrolü yapın.'),
  STEP('Azları önce karıştır','%2 altındaki maddeleri tuz veya şekerin bir kısmıyla 5 dakika ön karıştırın.','Az miktar tek seferde eşit dağılmaz.','Renk eşit görünene kadar sürdürün.'),
  STEP('Ana karışım','Kalanları ekleyin, 10–15 dakika karıştırın. Silikayı son 2–3 dakikada verin.','Silika topaklanmayı önler.','Karıştırıcıyı %50–70 doldurun.'),
  STEP('Dene ve paketle','Üst, orta, alt numune alın. Üründe tadın, sonra nem geçirmeyen torbaya alın.','Üç noktanın tuzu ve rengi aynıysa karışım homojendir.','Ortam nemi %50 altında olsun.')];
 function seasoningDesign(b){
  const key=Object.keys(SEASONINGS).find(k=>SEASONINGS[k][1].test(b.text));
  if(!key)b.assumed.push('Çeşni türü yazılmadı. Tavuk çeşnisi başlangıç olarak seçildi.');
  const [title,,text]=SEASONINGS[key||'chicken'],base=rowsFrom(text),routes=[];
  const make=(id,name,rows,score,good,bad=[])=>{
   const animal=rows.filter(r=>C.animal.has(r.id)).map(r=>get(r.id).name);
   if(b.vegan&&animal.length){score-=60;bad=[...bad,'Hayvansal bileşen: '+animal.join(', ')+'.']}
   routes.push({id,kind:'dry',title:name,pigments:[],score:Math.max(0,score),good,bad,rows:finish(rows,b.batchKg),steps:DRY_STEPS,equipment:'Elek, V veya şerit karıştırıcı, terazi, metal dedektörü',
    risks:[['Topaklanma','Nemli ham madde veya ortam','Kuru oda, silika ve nem geçirmeyen ambalaj'],['Bir ısırık çok tuzlu','Kötü karışım veya farklı tane boyu','Tuzu ince seçin, basamaklı karıştırın'],['Raf ömründe koku','Yağ oksidasyonu veya baharat kaybı','Taze baharat, ışıksız ambalaj'],['Mikrobiyal risk','Baharat ham maddesi','Sterilize baharat ve Salmonella analizi']].map(([sign,cause,fix])=>({sign,cause,fix})),
    checks:['Tuz ve nem analizi','Su aktivitesi (hedefi raf ömrü çalışmasıyla belirleyin)','Üç noktadan homojenlik','Üründe kör tadım','Alerjen ve baharat lot belgeleri'],
    dose:'Cips ve çerezde %5–8, et ürününde %1–2,5 ile tadım denemesi yapın. Tuz katkısını etikette hesaplayın.'})};
  make('classic',title+' · dengeli',base,95,['Bütün bileşenler kuru, tek karıştırıcı yeter.']);
  const swap=(rows,from,share,to)=>{const out=rows.map(r=>({...r})),s=out.find(r=>r.id===from);if(!s)return null;const move=round(s.pct*share);s.pct=round(s.pct-move);const same=out.find(r=>r.id===to);if(same)same.pct=round(same.pct+move);else out.push({id:to,pct:move});return out.filter(r=>r.pct>0)};
  const low=swap(base,'salt',.25,'kcl');if(low)make('lowsalt',title+' · sodyumu azaltılmış',low,82,['Sofra tuzunun dörtte biri potasyum klorürle değişti.'],['Metalik tat oluşabilir, tadımla doğrulayın.']);
  const umami=swap(base,'md10',.4,'msg');if(umami)make('umami',title+' · güçlü umami',umami,78,['Dolgunun bir kısmı glutamatla değişti, tat dozu düşer.'],['E621 beyanı gerekir, bazı müşteriler istemez.']);
  const milky=base.some(r=>['cheese','whey','sour_cream'].includes(r.id));
  if(milky){let v=base;for(const id of ['cheese','whey','sour_cream'])v=swap(v,id,1,id==='cheese'?'yeast_extract':'md10')||v;
   // A fully dairy-free version needs a flavour; keep yeast extract at a tasteable level.
   const y=v.find(r=>r.id==='yeast_extract');if(y&&y.pct>10){const extra=round(y.pct-10);y.pct=10;const m=v.find(r=>r.id==='md10');if(m)m.pct=round(m.pct+extra-1.5);else v.push({id:'md10',pct:round(extra-1.5)});v.push({id:'flavour',pct:1.5})}
   make('dairyfree',title+' · süt içermeyen',v,b.vegan?96:70,['Süt bileşenleri çıkarıldı.'],['Tat, belgeli vegan peynir veya krema aromasıyla tamamlanmalı.']);
  }
  return routes.sort((a,z)=>z.score-a.score);
 }
 function glazeDesign(b){
  const pastry=/pasta|meyve|tart|jole/.test(b.text),bake=/ekmek|firin|pogaca|borek|hamur/.test(b.text);
  if(!pastry&&!bake&&!/draje|jelibon|seker|cikolata|kuruyemis/.test(b.text))b.assumed.push('Parlatılacak ürün yazılmadı. Draje ve şekerleme varsayıldı.');
  return Object.entries(GLAZES).map(([id,[title,use,base,text,temp,fire]])=>{
   const rows=rowsFrom(text),animal=rows.filter(r=>C.animal.has(r.id));let score=80;const good=[use+'.'],bad=[];
   if(id==='pastry'){score=pastry?98:45;bad.push('NH tipi (ısıyla geri eriyen) pektin seçin. Başka pektin tipi bu kuru maddede jelleşmeyebilir.')}else if(id==='bakery')score=bake?98:40;else if(pastry||bake)score=50;else score={vegan:94,classic:92,seal:85,aqueous:80,shellac:70}[id];
   if(animal.length&&b.vegan){score-=60;bad.push('Hayvansal bileşen: '+animal.map(r=>get(r.id).name).join(', ')+'.')}
   if(b.halal&&rows.some(r=>HALAL.has(r.id))){score-=40;bad.push('Alkol veya böcek kaynaklı reçine içerir, helal kararı gerekir.')}
   if(fire){score-=15;bad.push('Alkol çok yanıcıdır. Ex-proof alan ve havalandırma gerekir.')}
   const wax=base==='oil',steps=[weigh];
   if(wax)steps.push(STEP('Mumu erit','Yağ ve mumları '+(temp+3)+' °C’ye kadar yavaş ısıtın, tam berrak olana kadar karıştırın.','Karnauba 82–86 °C’de erir. Erimeyen mum leke yapar.','Açık alev kullanmayın.'),
     STEP('Kontrollü soğut','Karıştırarak 45–50 °C’ye indirin, tokoferolü ekleyin.','Yavaş ve sürekli karıştırma ince kristal verir.','Durgun soğutursanız taneli olur.'),
     STEP('Uygula','Dönen kazanda ürün ağırlığının %0,05–0,15’i ile başlayın, 2–3 seferde verin.','Az az vermek ince ve eşit film yapar.','Fazlası mat ve yağlı bırakır.'));
   else if(id==='aqueous')steps.push(STEP('Mumu ve emülgatörü erit','Karnauba ve sukroz esterini 88–92 °C’de birlikte eritin.','İki faz aynı sıcaklıkta birleşmeli.','Yanık riskine karşı kalın eldiven.'),
     STEP('Sıcak suyu ver','Gam çözeltisini 90 °C yapın, yüksek devirle mumu ekleyin, sıcak homojenize edin.','Su soğuksa mum anında donar ve pul olur.','Kapalı kap kullanın, su kaybını tartıp tamamlayın.'),
     STEP('Hızla soğut','30 °C altına inin, sorbatı ekleyin. pH’ı ölçün, sitrik asitle 4,5–5,5 arasına getirin.','Damlacıklar donup sabitlenir. Sorbat düşük pH’ta çalışır.','Üstte kaymak varsa yeniden homojenize edin.'));
   else if(id==='shellac')steps.push(STEP('Şellağı çöz','Kapalı kapta, 25–30 °C’de etanolde yavaş karıştırın.','Isıtmak buhar ve yangın riskini artırır.','Kıvılcım, sigara, açık priz yok.'),
     STEP('Ayrı alanda uygula','İnce püskürtün, katlar arasında kurutun.','Kalın kat yapışır.','Kalıntı çözücüyü ve havalandırmayı doğrulayın.'));
   else steps.push(STEP('Katıları çöz','Toz bileşenleri birbirine karıştırıp '+(id==='bakery'?'soğuk':'45–50 °C')+' suya serpin, 30 dakika karıştırın.','Kuru ön karışım topaklanmayı önler.','Köpürtmeyin.'),
     STEP('Isıl işlem',id==='bakery'?'Sürme günü hazırlayın, 4 °C’de tutun ve aynı gün tüketin.':temp+' °C’de tutup asidi en sonda ekleyin.','Mikrobiyal güvenlik ve doğru jel için.','Süreyi mikrobiyoloji ile doğrulayın.'),
     STEP('Uygula',id==='pastry'?'40–50 °C’de fırça veya sprey ile ince sürün.':id==='bakery'?'Pişirmeden hemen önce fırçayla ince sürün.':'Dönen kazanda az az verip her katta kurutun.','İnce kat hem parlak hem berraktır.','Akma varsa sıcaklığı düşürün.'));
   return {id,kind:base==='oil'?'glaze-oil':'glaze-'+base,title,pigments:[],score:Math.max(0,score),good,bad,rows:finish(rows,b.batchKg),steps,equipment:wax?'Isıtmalı karıştırıcılı kap, draje kazanı':'Isıtmalı tank, karıştırıcı, sprey veya fırça',
    risks:[['Beyazlaşma','Mum kristalleri veya nem','Uygulama sıcaklığını ve ortam nemini düşürün'],['Matlık','Fazla parlatıcı veya tozlu yüzey','Yüzeyi tozdan arındırın, dozu azaltın'],['Yapışma','Nem çekme','Ortam nemi %50 altı, tam kuruma']].map(([sign,cause,fix])=>({sign,cause,fix})),
    checks:['Aynı ışıkta şahitle parlaklık (varsa 60° parlaklık ölçer)','Yapışma: 25 °C / %65 nemde 24 saat','Tat ve koku','Mum ve reçinenin gıda kategorisindeki sınırı'],
    dose:'Ürün ağırlığına göre %0,05 – 0,10 – 0,15 deneyin.'+(base==='water'?' Astar katı için %1–3 kat kat uygulanır.':'')};
  }).sort((a,z)=>z.score-a.score);
 }
 function extractionDesign(b){
  const o=L.design({...b.line,pigment:b.pigment,rawKg:b.batchKg}),p=o.profile;
  return [{id:'line-'+b.pigment,kind:'extraction',title:p.name+' · kolon hattı',pigments:p.id?[p.id]:[],score:90,good:[p.why],bad:o.warnings.slice(0,-1),rows:[],steps:o.steps,line:o,equipment:L.LINE.join(' → '),
   feedSteps:L.sprayLesson(o),risks:[['Kolon tıkandı','İnce toz veya sıkışan yatak','Akışı durdurun, alttan yıkayın, tozu eleyin'],['Çıkış rengi erken soldu','Kanal açıldı veya çözücü hızlı','Debiyi yarıya düşürün, yatağı yeniden doldurun'],['Konsantre kahverengi','Fazla ısı veya süre','Vakumu derinleştirin, süreyi kısaltın'],['Evaporatörde köpük','Protein veya saponin','Vakumu yavaş açın, izinli köpük kesici deneyin']].map(([sign,cause,fix])=>({sign,cause,fix})),
   checks:['Giriş ve posada pigment (kaçan rengi gösterir)','Kademe çıkışlarında aynı seyreltmeyle absorbans','Konsantrede kuru madde, renk gücü, pH','Kalıntı çözücü, ağır metal, pestisit, mikrobiyoloji'],dose:'Önce 1 kg ham madde ile cam veya paslanmaz küçük kolonda aynı oranları deneyin.'}];
 }

 /* ---------- rule based reviewers ---------- */
 const LEVEL={ok:0,warn:1,stop:2};
 const AGENTS=[['science','Bilim uzmanı','Pigment ve kimya uyumu'],['paper','Makale okuyucu','Kaynak ve kanıt düzeyi'],['chem','Kimya mühendisi','Faz, çözücü, pH'],['food','Gıda mühendisi','Güvenlik ve raf ömrü'],['process','Proses mühendisi','Akış, sıcaklık, süre'],['machine','Makine mühendisi','Ekipman ve temizlik'],['industry','Endüstri mühendisi','Kapasite ve kayıp'],['rnd','Ar-Ge mühendisi','Deney planı ve alternatif'],['quality','Kalite mühendisi','Mevzuat, alerjen, kayıt'],['operator','Usta operatör','Sahada dikkat']];
 function audit(rows,{kind='',ph=null,temp=null,vegan=false}={}){
  const out=[],add=(agent,level,text)=>out.push({agent,level,text}),ids=new Set(rows.map(r=>r.id).filter(Boolean)),pct=id=>rows.filter(r=>r.id===id).reduce((a,r)=>a+r.pct,0);
  const known=rows.filter(r=>r.id).map(r=>({...r,m:get(r.id)})),total=rows.reduce((a,r)=>a+r.pct,0),sum=t=>known.filter(t).reduce((a,r)=>a+r.pct,0);
  if(rows.length)Math.abs(total-100)<=.05?add('rnd','ok','Toplam %100. Kütle dengesi tutuyor.'):add('rnd','stop','Toplam %'+f(total,2)+'. Reçete 100’e tamamlanmadan üretim yapmayın.');
  for(const r of rows.filter(r=>!r.id))add('science','warn','“'+r.name+'” katalogda tanınmadı. İşlevi ve sınırı denetlenemedi.');
  const water=sum(r=>r.id==='water'||['glucose_syrup','sorbitol','invert_syrup'].includes(r.id)||(r.m.group==='colour'&&r.m.phase==='water'&&!['dry','spray'].includes(kind))),oil=sum(r=>r.m.phase==='oil'&&['liquid','colour','glaze'].includes(r.m.group)),emul=sum(r=>r.m.group==='emulsifier'||['gum_arabic','osa_starch','caseinate','whey_protein','pea_protein'].includes(r.id));
  if(water>1&&oil>1)emul>=.15?add('chem','ok','Su ve yağ birlikte, emülgatör var (%'+f(emul)+').'):add('chem','stop','Su ve yağ birlikte ama emülgatör yok. Karışım ayrılır.');
  if(ids.has('pgpr')&&water>oil&&oil>0)add('chem','stop','PGPR suyu yağ içinde tutar. Su yağdan fazla olduğunda yanlış emülgatördür.');
  if(kind==='dry'){const wet=sum(r=>['liquid'].includes(r.m.group)||(r.m.phase==='oil'&&r.m.group!=='colour'));if(wet>3)add('process','stop','Kuru karışımda %'+f(wet)+' sıvı var. Çamurlaşır, önce taşıyıcıya emdirin.');else add('process','ok','Kuru karışımda serbest sıvı %3 sınırının altında.')}
  if(temp!==null)for(const r of known.filter(r=>r.m.group==='colour'&&temp>r.m.maxC))add('process','warn',r.m.name+' için '+f(temp)+' °C yüksek. Rengi soğuduktan sonra ekleyin.');
  if(ph!==null)for(const r of known.filter(r=>r.m.group==='colour'&&r.m.ph&&(ph<r.m.ph[0]||ph>r.m.ph[1])))add('science','stop',r.m.name+' pH '+f(r.m.ph[0])+'–'+f(r.m.ph[1])+' aralığında kalmalı. Ürün pH '+f(ph)+'.');
  if(ids.has('na_benzoate')&&(ids.has('ascorbic')||ids.has('na_ascorbate')))add('food','stop','Benzoat ile askorbik asit birlikte benzen oluşturabilir. Birini çıkarın.');
  if(ids.has('k_sorbate')&&ph!==null&&ph>6)add('food','warn','Sorbat pH 6 üstünde çok zayıf kalır.');
  if(ids.has('ascorbic')&&['black_carrot','red_radish','purple_potato','red_cabbage','grape_skin','hibiscus','elderberry'].some(x=>ids.has(x)))add('science','warn','Askorbik asit antosiyaninin solmasını hızlandırabilir. Ayrı deneme yapın.');
  if(kind!=='spray'&&pct('water')>=20&&!known.some(r=>r.m.group==='preservative'))add('food','warn','Sulu üründe koruyucu yok. Isıl işlem, düşük su aktivitesi veya soğuk zincirle güvenliği kanıtlayın.');
  if((ids.has('cu_chlorophyllin')||ids.has('annatto_norbixin'))&&ph!==null&&ph<5)add('chem','stop','Bu pigment asitte çöker. Asitli ürün için uygun değil.');
  if(['md18','glucose_powder','honey_powder','dextrose'].some(x=>pct(x)>25))add('process','warn','Yüksek şekerli dolgu kurutucuda ve torbada yapışır.');
  if(pct('salt')>50)add('food','warn','Tuz %50’nin üstünde. Dozu ve son üründeki tuzu hesaplayın.');
  for(const r of known){
   if(r.m.eu==='no')add('quality','stop',r.m.name+': '+r.m.watch);
   else if(r.m.eu==='check')add('quality','warn',r.m.name+': '+r.m.watch);
   if(r.m.pilot&&r.pct>r.m.pilot[1]*1.25)add('rnd','warn',r.m.name+' %'+f(r.pct,2)+'. Katalogdaki deneme aralığının üst ucu %'+f(r.m.pilot[1],2)+'.');
   if(C.flammable.has(r.id))add('machine','stop',r.m.name+' yanıcıdır. Ex-proof ekipman, topraklama ve havalandırma olmadan çalışmayın.');
   if(vegan&&C.animal.has(r.id))add('quality','stop',r.m.name+' hayvansal kaynaklı, vegan talebe uymaz.');
  }
  const all=[...new Set(known.map(r=>C.allergens[r.id]).filter(Boolean))];
  if(rows.length)add('quality',all.length?'warn':'ok',all.length?'Alerjen beyanı: '+all.join(', ')+'.':'Katalogda bilinen alerjen işareti yok. Tedarikçi beyanını yine isteyin.');
  if(['ps80','ps60','ps20','pgpr','mpg','quillaja'].some(x=>ids.has(x)))add('quality','warn','Emülgatör veya çözücü son ürüne taşınır. Doz × oran hesabını yapıp kategori sınırıyla karşılaştırın.');
  return out;
 }
 function review(brief,route){
  const list=route.rows.length?audit(route.rows,{kind:route.kind,ph:route.kind==='extraction'?null:brief.ph,temp:brief.family==='colour'?brief.temp:null,vegan:brief.vegan}):[];
  const add=(agent,level,text)=>list.push({agent,level,text}),lead=route.pigments[0]&&get(route.pigments[0]);
  add('paper','warn','Bu oranlar genel teknik bilgiden kurulmuş deneme noktasıdır. Yayın veya kendi deneyinizle doğrulanana kadar “kanıtlı” saymayın.');
  if(lead)add('science','ok',lead.name+': '+lead.role+'. '+lead.watch);
  if(route.line){const o=route.line;add('process',o.feed.dilute?'warn':'ok','Besleme %'+f(o.feed.feedSolids)+' kuru madde, taşıyıcı payı %'+f(o.feed.carrierShare)+'.');
   for(const w of o.warnings.slice(0,-1))add(/yanıcı|alkol|alkali/i.test(w)?'machine':'chem',/^Yanıcı/.test(w)?'stop':'warn',w);
   add('industry','ok','Evaporasyon darboğaz adayı: ≈'+f(o.hours)+' saat. Ekstraksiyon ≈'+f(o.profile.hours)+' saat.');add('quality','warn','Çözücü, kalıntı ve ürünün “gıda mı katkı mı” sınıfı üretimden önce belirlenmeli.')}
  add('machine','ok','Ekipman: '+route.equipment+'. İlk ve son yıkama suyunu renk kalmayana kadar kontrol edin.');
  if(!route.line)add('industry','ok','%3–5 karıştırma ve dolum kaybını ayrıca kaydedin. Hesap kaybı içermez.');
  add('operator','ok','Önce 1 kg deneyin. '+(route.steps[1]?.watch||'')+' Her sapmayı saatle birlikte yazın.');
  const seen=new Set(),dedup=list.filter(x=>{const k=x.agent+x.text;return !seen.has(k)&&seen.add(k)});
  return AGENTS.map(([id,name,scope])=>{const notes=dedup.filter(x=>x.agent===id);return {id,name,scope,notes:notes.length?notes:[{agent:id,level:'ok',text:'Bu seçenek için kural ihlali bulunmadı.'}],level:notes.reduce((a,x)=>LEVEL[x.level]>LEVEL[a]?x.level:a,'ok')}});
 }

 const LESSONS=[['pH nedir?','Ekşilik ölçüsüdür. 7 nötr, küçüldükçe asitli. Limon suyu yaklaşık 2–3’tür. Bitki renklerinin çoğu pH değişince ton değiştirir.'],
  ['Emülgatör ne yapar?','Su ile yağın arasına girip ayrılmalarını yavaşlatır. Suda yağ damlası O/W, yağda su damlası W/O olarak yazılır.'],
  ['Taşıyıcı neden var?','Rengi seyreltir, tozun yapışmasını önler, tartımı kolaylaştırır. Renk vermez.'],
  ['Kuru madde ve °Bx','Kuru madde, su uçunca kalan her şeydir. °Bx şekerli sıvılarda bunun hızlı tahminidir. Renk gücünü göstermez.'],
  ['BV (yatak hacmi)','Kolondaki reçinenin hacmidir. 3 BV yıkama, reçine hacminin üç katı sıvı demektir.'],
  ['Yüzde nasıl kullanılır?','Yüzdeyi toplam kiloyla çarpıp 100’e bölün. 5 kg partide %2 = 0,1 kg = 100 gram.'],
  ['Ne zaman durmalıyım?','Kırmızı “DUR” notu varsa, koku veya görünüm beklenenden farklıysa ya da madde kimliği belli değilse durun.']];

 function design(input){
  const brief=parse(input);
  const routes=brief.family==='extraction'?extractionDesign(brief):brief.family==='seasoning'?seasoningDesign(brief):brief.family==='glaze'?glazeDesign(brief):colourDesign(brief);
  for(const r of routes){r.fit=r.score>=80?'yüksek':r.score>=50?'orta':'düşük';r.review=review(brief,r)}
  const {text,...publicBrief}=brief;
  return {brief:publicBrief,assumed:brief.assumed,routes,lessons:LESSONS,
   next:['Belirsiz varsayımları düzeltin','1 kg deneme yapın','Ölçümleri kaydedin','Kırmızı notlar kapanmadan büyütmeyin']};
 }

 /* ---------- the user's own recipe, checked on the device ---------- */
 const ALIAS={amonyak:'ammonia','bakir klorofil':'cu_chlorophyll','sukroz ester':'sucrose_ester','seker esteri':'sucrose_ester',hvp:'hvp','kopuk kesici':'antifoam','paprika oleoresin':'paprika','paprika oleoresini':'paprika',tuz:'salt',seker:'sucrose','pudra sekeri':'sucrose','toz seker':'sucrose',su:'water','saf su':'water',msg:'msg',maltodekstrin:'md10','sitrik asit':'citric','sitrik':'citric','kirmizi biber':'paprika_sweet','toz biber':'paprika_sweet',peg:null,pgpr:'pgpr','polisorbat 80':'ps80','polysorbate 80':'ps80','tween 80':'ps80',lesitin:'lecithin_sf','gam arabik':'gum_arabic','arap zamki':'gum_arabic',mct:'mct','aycicek yagi':'sunflower','propilen glikol':'mpg',mpg:'mpg',gliserin:'glycerin',titanyum:'titanium_dioxide','titanyum dioksit':'titanium_dioxide',silika:'silica','silikon dioksit':'silica',sorbat:'k_sorbate',benzoat:'na_benzoate','askorbik asit':'ascorbic',karmin:'carmine',spirulina:'spirulina','siyah havuc':'black_carrot',pancar:'beet',zerdecal:'curcumin',kurkumin:'curcumin',aspir:'safflower',karamel:'caramel_a',tokoferol:'toco_mix',alkol:'ethanol',etanol:'ethanol',karnauba:'carnauba',balmumu:'beeswax',sellak:'shellac','potasyum hidroksit':'koh',koh:'koh'};
 function identify(name){
  const n=fold(name).replace(/[^a-z0-9% ]/g,' ').replace(/\s+/g,' ').trim();if(!n)return null;
  if(Object.hasOwn(ALIAS,n))return ALIAS[n];
  const e=/\be ?(\d{3}[a-f]?)\b/.exec(n);
  if(e){const hit=C.items.filter(x=>x.code&&fold(x.code).replace(/[^a-z0-9]/g,'').startsWith('e'+e[1]));if(hit.length===1)return hit[0].id}
  const base=x=>fold(x.name).split(/[(/]/)[0].replace(/[^a-z0-9% ]/g,' ').replace(/\s+/g,' ').trim();
  const de=/\bmaltodekstrin\b.*?\bde ?(\d{1,2})\b/.exec(n);if(de)return Number(de[1])>=15?'md18':'md10';
  const exact=C.items.find(x=>base(x)===n);if(exact)return exact.id;
  // The longest catalogue name inside the text wins on whole words. A shortened name counts only when a single entry starts with it.
  const hit=C.items.filter(x=>{const m=base(x);return m.length>3&&new RegExp('\\b'+m+'\\b').test(n)}).sort((a,z)=>base(z).length-base(a).length)[0];
  if(hit)return hit.id;
  const short=n.length>4?C.items.filter(x=>base(x).startsWith(n)):[];if(short.length===1)return short[0].id;
  const key=Object.keys(ALIAS).filter(k=>k.length>4&&new RegExp('\\b'+k).test(n)).sort((a,z)=>z.length-a.length)[0];
  return key?ALIAS[key]:null;
 }
 function readRecipe(text){
  const rows=[],errors=[];
  for(const line of String(text||'').split(/\n|;/).map(x=>x.trim()).filter(Boolean).slice(0,80)){
   const m=/^(.*?)[\s:=\t%-]*(\d+(?:[.,]\d+)?)\s*(kg|gr|g|%)?\s*$/i.exec(line);
   if(!m||!m[1].trim()){errors.push(line.slice(0,60));continue}
   rows.push({name:m[1].trim().slice(0,100),value:Number(m[2].replace(',','.')),unit:(m[3]||'').toLowerCase()});
  }
  const mass=rows.some(r=>/g/.test(r.unit)),grams=r=>r.unit==='kg'?r.value*1000:r.value,total=rows.reduce((a,r)=>a+grams(r),0);
  if(mass&&rows.some(r=>r.unit==='%'))errors.push('Yüzde ve gram aynı listede kullanılamaz.');
  const out=rows.map(r=>({id:identify(r.name),name:r.name,pct:mass&&total>0?round(grams(r)/total*100):r.value}));
  return {rows:out,errors,mass,total:mass?total:null};
 }
 function checkRecipe(text,options={}){
  const read=readRecipe(text);
  if(!read.rows.length)return {...read,findings:[],level:'stop'};
  const findings=audit(read.rows,options).sort((a,z)=>LEVEL[z.level]-LEVEL[a.level]);
  if(read.errors.length)findings.unshift({agent:'rnd',level:'warn',text:read.errors.length+' satır okunamadı. Her satıra “madde miktar” yazın.'});
  return {...read,findings,level:findings.reduce((a,x)=>LEVEL[x.level]>LEVEL[a]?x.level:a,'ok')};
 }
 function dilution({strength,target,batchKg}){
  const s=Number(strength),t=Number(target),b=Number(batchKg);
  if(!(s>0&&t>0&&b>0&&t<=s))throw Error('Hedef güç, eldeki güçten büyük olamaz. Bütün değerler sıfırdan büyük olmalı.');
  return {colourKg:b*t/s,fillerKg:b-b*t/s,pct:t/s*100};
 }
 // Only catalogue ids and generic numbers. The typed sentence and private recipes never enter it.
 function packet(result,index=0){
  const r=result.routes[index],b=result.brief;if(!r)throw Error('Seçenek bulunamadı.');
  return {v:1,family:b.family,colour:b.colour,app:b.app,form:b.form,ph:b.ph,temp:b.temp,vegan:b.vegan,route:r.id,kind:r.kind,
   rows:r.rows.map(x=>[x.id,x.pct]),pigment:b.family==='extraction'?b.pigment:null};
 }
 function fills(result,index=0){
  const r=result.routes[index],b=result.brief,out={};if(!r)return out;
  if(r.line){
   const o=r.line,p=o.profile,mid=s=>{const n=String(s).match(/\d+(?:,\d+)?/g)?.map(x=>Number(x.replace(',','.')));return n?.length?round(n.reduce((a,x)=>a+x,0)/n.length,2):''};
   const flame=!!p.flammable;
   out.extract={exRawMaterial:p.raw.split(' · ')[0],exTarget:p.name.split(' (')[0],exSolvent:p.route==='alkali'||/hekzan|asetat/i.test(p.solvent)?'other':/^Gıda sınıfı etanol/.test(p.solvent)?'ethanol':'water',
    exProductForm:'liquid',exRawKg:round(o.raw*o.rawDM/100,2),exRatio:round(o.liquidKg/(o.raw*o.rawDM/100),1),exCycles:1,exParticle:(p.raw.split(' · ')[1]||'iri öğütme')+' · tartılan '+f(o.raw)+' kg (KM %'+f(o.rawDM)+') · '+p.stages+' kademe ters akım, tek çözücü şarjı',exPh:/\d/.test(p.ph)?mid(p.ph):'',exTemp:p.temp,exTime:Math.min(1440,Math.round(p.hours*60)),exSolventRecovery:flame||o.resin?95:'',exMarket:'Türkiye + AB',
    exSpecification:'Renk gücü, kuru madde, pH, '+(flame||o.resin?'kalıntı çözücü, ':'')+'ağır metal, mikrobiyoloji'};
   out.prod={sdMode:'streams',sdExtractMass:round(o.concentrate,3),sdExtractPct:p.solids,sdAddedWater:round(o.feed.waterKg,3),sdCarrierMass:round(o.feed.carrierKg,3),sdCarrierPct:95,sdKind:/^md/.test(p.spray.carrier)?'maltodextrin':p.spray.carrier==='gum_arabic'?'gum':'other',sdTargetMoisture:p.spray.moisture};
   return out;
  }
  const label=b.family==='colour'?(b.colourName+' renklendirici'):r.title;
  out.design={designBrief:b.appName+' için '+label+'. Yerel danışman seçeneği: '+r.title+'. '+(b.ph!==null?'pH '+f(b.ph)+'. ':'')+(b.temp!==null?'En yüksek '+f(b.temp)+' °C.':''),
   designFamily:b.family==='seasoning'?'seasoning':b.family==='glaze'?'other':r.kind==='spray'||r.kind==='dry'?'colorant_powder':'colorant_liquid',
   designForm:{water:'liquid',solubil:'liquid',ow:'oil_emulsion',wo:'oil_from_water',oil:'anhydrous',dry:'dry_blend',spray:'powder_sd'}[r.kind]||'auto',designPh:b.ph??'',designTemp:b.temp??'',designColor:b.colourName||'',designBatch:Math.max(1,Math.round(b.batchKg))};
  if(b.family==='seasoning')out.food={profile:'mentorDry',batchKg:String(b.batchKg),unit:'%',rows:r.rows.map(x=>({name:x.name,function:x.role.slice(0,300),value:String(x.pct)}))};
  if(b.family==='colour'){
   const em=r.rows.find(x=>x.group==='emulsifier'),map={pgpr:'pgpr_e476',ps80:'poly60',lecithin_sf:'lecithin_e322'};
   const dye={black_carrot:'anthocyanin',red_radish:'anthocyanin',purple_potato:'anthocyanin',red_cabbage:'anthocyanin',beet:'betalain',curcumin:'curcumin',paprika:'paprika',safflower:'safflower',spirulina:'phycocyanin',chlorophyll:'chlorophyll',cu_chlorophyll:'chlorophyll',cu_chlorophyllin:'chlorophyll',caramel_a:'caramel',caramel_d:'caramel',lutein:'lutein',annatto_bixin:'annatto',annatto_norbixin:'annatto'},one=dye[r.pigments[0]],two=dye[r.pigments[1]],share=SHARES[r.pigments.join('+')];
   out.rnd={...one?{rndPrimaryDye:one,rndSecondaryDye:two&&two!==one?two:'none',rndBlendPct:two&&two!==one?share[0]:100}:{},rndBatchKg:Math.max(1,Math.round(b.batchKg)),rndTargetPh:b.ph!==null?Math.min(9,Math.max(2,b.ph)):'',rndProcessTemp:b.temp!==null?Math.min(145,Math.max(20,b.temp)):'',rndEmulsifier:em?(em.id==='ps80'?null:map[em.id]):r.rows.some(x=>x.id==='gum_arabic')?'gum_arabic':r.rows.some(x=>x.id==='osa_starch')?'osa_e1450':'none',rndEmulsifierPct:em?.pct??r.rows.find(x=>['gum_arabic','osa_starch'].includes(x.id))?.pct??0};
   if(out.rnd.rndEmulsifier===null){delete out.rnd.rndEmulsifier;delete out.rnd.rndEmulsifierPct}
  }
  return out;
 }
 const kg=v=>v>=1?f(v,3)+' kg':f(v*1000,v<.01?2:1)+' g';
 function text(result,index=0){
  const r=result.routes[index],out=[r.title,'Durum: deneme taslağı, doğrulanmadı','','VARSAYIMLAR',...result.assumed.map(x=>'- '+x)];
  if(r.rows.length)out.push('','REÇETE',...r.rows.map(x=>x.name+'\t%'+f(x.pct,2)+'\t'+kg(x.kg)));
  out.push('','ADIMLAR',...r.steps.map((s,i)=>(i+1)+'. '+s.title+': '+s.how+' Dikkat: '+s.watch));
  if(r.feedSteps)out.push('','SPREY BESLEME',...r.feedSteps.map((s,i)=>(i+1)+'. '+s.title+': '+s.how));
  out.push('','DENETİM',...r.review.flatMap(a=>a.notes.map(n=>a.name+' · '+({ok:'uygun',warn:'dikkat',stop:'DUR'})[n.level]+' · '+n.text)),'','KONTROLLER',...r.checks.map(x=>'- '+x),'',r.dose);
  return out.join('\n');
 }
 // Question for the user's own Claude or ChatGPT app. Same anonymous content as the API packet.
 function question(result,index=0){
  const r=result.routes[index],b=result.brief,p=packet(result,index);
  return ['Gıda formülasyonu ve teknik literatür uzmanı olarak aşağıdaki genel deneme taslağını denetle.',
   'Ürün: '+({colour:(b.colourName||'')+' renklendirici',seasoning:'çeşni',glaze:'parlatıcı',extraction:'doğal pigment ekstraksiyonu'})[b.family]+' · Seçenek: '+r.title,
   (b.ph!==null?'pH '+f(b.ph)+' · ':'')+(b.temp!==null?'en yüksek '+f(b.temp)+' °C':''),
   p.rows.length?'Reçete (% k/k):\n'+p.rows.map(([id,v])=>'- '+get(id).name+': '+f(v,2)).join('\n'):'Proses:\n'+r.steps.map((s,i)=>(i+1)+'. '+s.how).join('\n'),
   'İstenen: 1) En önemli hatalar ve riskler 2) Daha iyi alternatifler ve nedeni 3) Proses ayarları 4) Yapılacak testler. Bulduğun makale ve resmî kaynakların bağlantısını ver. Emin olmadığın sayıyı veya yasal sınırı uydurma. Türkçe ve basit yaz.'].filter(Boolean).join('\n\n');
 }

 /* ---------- "I do not have this": functional replacements ---------- */
 // [ids that can replace the key, note]. direct=false means the dose is not comparable one to one.
 const SWAP={glycerin:[['sorbitol','invert_syrup','glucose_syrup'],'Akışkanlık ve su bağlama değişir.'],sorbitol:[['glycerin','invert_syrup'],'Tatlılık değişir.'],
  md10:[['md18','resistant_dextrin','tapioca_dextrin'],'Nem çekme ve çözünme değişir.'],md18:[['md10','resistant_dextrin'],'Çözünme yavaşlayabilir.'],trehalose:[['md10','sucrose'],'Maviyi korumada daha zayıf olabilir.'],
  gum_arabic:[['osa_starch'],'Islatma ve kıvam değişir, az miktarla başlayın.'],osa_starch:[['gum_arabic'],'Gam arabik daha yavaş ıslanır.'],
  citric:[['malic','lactic','tartaric'],'Aynı gram aynı pH vermez. pH’a göre ekleyin.'],na_citrate:[['k_citrate','na_phosphate'],'pH’ı yeniden ölçün.'],k_carbonate:[['na_bicarbonate'],'Daha zayıf alkalidir, pH’a göre ekleyin.'],
  mct:[['ho_sunflower','rapeseed','sunflower'],'Oksidasyon riski artar, renk çözünürlüğü değişebilir.'],ho_sunflower:[['mct','rapeseed','sunflower'],'Yağ kokusunu izleyin.'],
  toco_mix:[['rosemary','asc_palmitate'],'Aktif oranları farklıdır.',false],silica:[['tcp'],'Aynı akış için daha fazla gerekebilir.'],k_sorbate:[['na_benzoate'],'Yalnız pH 4,5 altında etkilidir. Askorbik asitle birlikte kullanmayın.'],
  ps80:[['sucrose_ester','quillaja'],'Aynı berraklığı vermeyebilir.',false],pgpr:[['mdg'],'Tek başına yüksek su oranını tutmayabilir. Sulu fazı da azaltın.',false],xanthan:[['gellan','cmc'],'Etkili dozları çok farklıdır.',false],
  carnauba:[['candelilla'],'Film daha yumuşak ve daha az parlak olur.'],beeswax:[['candelilla'],'Vegan seçenektir, film daha kırılgandır.'],candelilla:[['beeswax','carnauba'],'Balmumu vegan değildir.'],
  msg:[['yeast_extract'],'Umami daha zayıf, tuz ve maya notası gelir.'],yeast_extract:[['msg','hvp','mushroom'],'MSG daha güçlüdür, tadarak azaltın.'],cheese:[['sour_cream','whey'],'Peynir tadı düşer, belgeli aroma gerekebilir.'],
  sucrose:[['dextrose'],'Tatlılığı daha azdır.'],kcl:[['salt'],'Sodyum geri yükselir.'],vinegar_powder:[['na_diacetate','lemon_powder'],'Çok daha güçlü olabilir.',false],lemon_powder:[['citric'],'Sitrik asit çok daha güçlüdür.',false],corn_starch:[['rice_flour','tapioca_dextrin'],'Ağız hissi değişir.'],
  shellac:[['hpmc','pullulan'],'Nem bariyeri daha zayıftır. Suyla hazırlanır, proses değişir.',false],pectin:[['gellan','carrageenan'],'Jel yapısı ve doz tümüyle değişir.',false]};
 function substitutes(result,index,id){
  const r=result.routes[index],b=result.brief,row=r?.rows.find(x=>x.id===id);if(!row)return [];
  let options=[],note='',direct=true;
  if(SWAP[id])[options,note,direct=true]=SWAP[id];
  else if(row.group==='colour'){
   const phase=get(id).phase,hue=r.pigments.length>1?{safflower:'yellow',spirulina:'blue',red_radish:'red',beet:'pink'}[id]:b.colour,all=(PIGMENTS[hue]?.[phase==='oil'?'oil':'water']||[]).filter(x=>x.length===1).map(x=>x[0]);
   options=all.filter(x=>x!==id&&get(x).phase===phase&&!r.rows.some(y=>y.id===x));note='Renk güçleri farklıdır. Önce aynı seyreltmede renk gücünü eşitleyin.';direct=false;
  }
  const before=new Set(audit(r.rows,{kind:r.kind,ph:b.ph,temp:b.temp,vegan:b.vegan}).filter(x=>x.level!=='ok').map(x=>x.text));
  return options.map(to=>{
   const m=get(to),rows=r.rows.map(x=>x.id===id?{...x,id:to,name:m.name}:x),lead=r.pigments[0]&&get(r.pigments[0]);
   const fresh=audit(rows,{kind:r.kind,ph:b.ph,temp:b.temp,vegan:b.vegan}).filter(x=>x.level!=='ok'&&!before.has(x.text)&&(direct||!/deneme aralığının/.test(x.text)));
   // The preparation has its own pH; only the acidic anthocyanin liquids sit where benzoate works.
   if(to==='na_benzoate'&&!(lead?.ph?.[1]<=5))fresh.push({agent:'food',level:'warn',text:'Bu karışımın pH’ı 4,5 altında değilse benzoat koruma sağlamaz. Önce ölçün.'});
   return {id:to,name:m.name+(m.code?' ('+m.code+')':''),role:m.role,direct,note:(direct?'Aynı oranla küçük deneme yapın. ':'Birebir aynı oranla değiştirmeyin. ')+note,findings:fresh,level:fresh.reduce((a,x)=>LEVEL[x.level]>LEVEL[a]?x.level:a,'ok')};
  }).sort((a,z)=>LEVEL[a.level]-LEVEL[z.level]);
 }

 /* ---------- raw material cost from the person's own prices ---------- */
 function cost(rows,prices={}){
  const lines=rows.map(r=>{const v=prices[r.id],p=v===''||v===undefined||v===null?NaN:Number(String(v).replace(',','.'));return {id:r.id,name:r.name,kg:r.kg,price:Number.isFinite(p)&&p>=0?p:null}});
  for(const x of lines)x.total=x.price===null?null:x.price*x.kg;
  const known=lines.filter(x=>x.total!==null),kgAll=lines.reduce((a,x)=>a+x.kg,0),total=known.reduce((a,x)=>a+x.total,0),missing=lines.filter(x=>x.total===null).map(x=>x.name);
  const top=[...known].sort((a,z)=>z.total-a.total)[0];
  return {lines,total,perKg:missing.length||!kgAll?null:total/kgAll,missing,top:top&&total>0?{name:top.name,share:top.total/total*100}:null};
 }

 /* ---------- next trial: one change at a time, from what was observed ---------- */
 const OBSERVE={colour:[['colour','Renk gücü',[['ok','İyi'],['weak','Zayıf'],['strong','Fazla koyu']]],['hue','Renk tonu',[['ok','İstediğim ton'],['off','Ton kaydı']]],['stable','Görünüm',[['ok','Ayrılma yok'],['bad','Ayrıldı, çöktü veya topaklandı']]],['heat','Isı veya ışık sonrası',[['none','Denemedim'],['ok','Aynı kaldı'],['faded','Soldu']]]],
  seasoning:[['taste','Tat',[['ok','İyi'],['salty','Çok tuzlu'],['weak','Zayıf'],['sour','Çok ekşi']]],['stable','Karışım',[['ok','Akışkan'],['bad','Topaklandı']]]],
  glaze:[['shine','Parlaklık',[['ok','İyi'],['weak','Mat'],['white','Beyaz leke']]],['stable','Yüzey',[['ok','Kuru'],['bad','Yapışkan']]]],
  extraction:[['colour','Çıkan renk',[['ok','Beklenen'],['weak','Zayıf']]],['residue','Posada renk',[['ok','Kalmadı'],['bad','Kaldı']]],['stable','Akış',[['ok','Düzenli'],['bad','Tıkandı veya kanal açtı']]],['heat','Koyulaştırma sonrası',[['none','Denemedim'],['ok','Aynı kaldı'],['faded','Soldu veya kahverengileşti']]]]};
 const FILL=['water','md10','md18','trehalose','mct','ho_sunflower','sucrose'];
 // Scale chosen rows and let the main filler absorb the difference; total stays 100.
 function adjust(rows,ids,factor){
  const out=rows.map(r=>({...r})),pick=out.filter(r=>ids.includes(r.id)),filler=out.filter(r=>FILL.includes(r.id)&&!ids.includes(r.id)).sort((a,z)=>z.pct-a.pct)[0];
  if(!pick.length||!filler)return null;
  const batch=out.reduce((a,r)=>a+r.kg,0),was=pick.reduce((a,r)=>a+r.pct,0);
  for(const r of pick)r.pct=round(r.pct*factor);
  filler.pct=round(filler.pct-(pick.reduce((a,r)=>a+r.pct,0)-was));if(filler.pct<=0)return null;
  for(const r of out)r.kg=batch*r.pct/100;
  return out;
 }
 function nextTrial(trial,seen={}){
  const steps=[],add=(change,why,rows=null)=>steps.push({change,why,rows}),{family,kind,rows=[],ph=null}=trial,colours=rows.filter(r=>r.group==='colour').map(r=>r.id);
  if(seen.smell==='bad')return {stop:true,steps:[{change:'Bu numuneyi tatmayın ve kullanmayın. Partiyi ayırıp etiketleyin.',why:'Beklenmeyen koku, köpürme veya küf bozulma işareti olabilir. Nedeni ve mikrobiyoloji sonucu belli olmadan yeni ayar yapmayın.',rows:null}]};
  const m=seen.ph===''||seen.ph===undefined||seen.ph===null?NaN:Number(String(seen.ph).replace(',','.'));
  if(family==='colour'&&ph!==null&&Number.isFinite(m)&&Math.abs(m-ph)>.3)add('Önce ürünün pH’ını '+f(ph)+' hedefine getirin veya danışmana gerçek pH’ı ('+f(m)+') yazıp yeniden tasarlatın.','pH farkı '+f(Math.abs(m-ph))+'. Bitki renklerinde ton ve dayanım önce pH’tan etkilenir.');
  if(seen.stable==='bad')add(({wo:'Reçeteyi değiştirmeden yağa ekleme hızını yarıya indirin ve karıştırma süresini iki katına çıkarın.',ow:'Reçeteyi değiştirmeden homojenizatörden bir geçiş daha yapın.',oil:'Yeniden öğütün veya ısıtıp karıştırın, kullanmadan önce çalkalayın.',dry:'Tozları yeniden eleyin, oda nemini %50 altına indirin ve daha küçük kapta deneyin.',spray:'Çıkış sıcaklığını 5 °C düşürüp torbaya soğuduktan sonra alın.',extraction:'Debiyi yarıya indirin, yatağı alttan yıkayıp yeniden doldurun, ince tozu eleyin.'})[kind]||(family==='glaze'?'Oda nemini düşürün, bir kat az uygulayıp tam kurutun.':'pH’ı ölçüp düzeltin, 5–10 µm filtreden yeniden geçirin.'),'Önce prosesi düzeltmek, hammaddeyi değiştirmekten ucuz ve hızlıdır.');
  if(seen.heat==='faded')add(family==='extraction'?'Ürün sıcaklığını 5–10 °C düşürün, vakumu derinleştirin ve süreyi kısaltın.':'Rengi ısıl işlemden sonra, soğuyunca ekleyip aynı numuneyi yineleyin.','Isı ve süre rengi en çok azaltan etkendir.');
  if(seen.hue==='off')add('Son üründe pH’ı ölçün ve aynı oranı üç pH noktasında (hedef, 0,3 altı, 0,3 üstü) deneyin.','Ton kaymasının pH’tan mı pigmentten mi geldiği böyle ayrılır.');
  if(family==='colour'&&colours.length&&seen.colour==='weak')add('Yalnız renk miktarını %20 artırın.','Tek değişken değişirse sonucu renge bağlayabilirsiniz.',adjust(rows,colours,1.2));
  if(family==='colour'&&colours.length&&seen.colour==='strong')add('Yalnız renk miktarını %20 azaltın.','Maliyet de düşer.',adjust(rows,colours,.8));
  if(family==='extraction'&&(seen.residue==='bad'||seen.colour==='weak'))add(seen.residue==='bad'?'Bir ters akım kademesi ekleyin veya parça boyunu küçültün. İkisini aynı anda yapmayın.':'Ham maddede pigmenti ölçtürün, sonra çözücü pH ve sıcaklığını denetleyin.',seen.residue==='bad'?'Renk posada kaldıysa sorun çekme adımındadır.':'Posa renksizken zayıf çıkış, ham maddenin zayıf olduğunu veya rengin bozulduğunu gösterir.');
  if(seen.taste==='salty')add('Tuzu %15 azaltın.','Önce uygulama dozunu da denetleyin, doz yüksekse reçete doğru olabilir.',adjust(rows,['salt'],.85));
  if(seen.taste==='sour')add('Asit kaynaklarını %20 azaltın.','Ekşilik son üründeki dozla birlikte değişir.',adjust(rows,['citric','vinegar_powder','lemon_powder','na_diacetate'].filter(x=>rows.some(r=>r.id===x)),.8));
  if(seen.taste==='weak')add('Reçeteye dokunmadan üründeki dozu %20 artırıp yeniden tadın.','Zayıf tat çoğu kez dozdan gelir.');
  if(seen.shine==='weak')add('Dozu azaltıp iki ince kat uygulayın, katlar arasında dönmeyi uzatın.','Fazla parlatıcı yüzeyi matlaştırır.');
  if(seen.shine==='white')add('Mumu tam berrak olana kadar ısıtıp kontrollü soğutun, ürünü oda sıcaklığına getirip uygulayın.','Beyaz leke iri mum kristali veya yoğuşan nemdir.');
  if(!steps.length)add('Aynı reçeteyi iki kez daha yapın. Sonra 7 gün ışıkta ve karanlıkta bekletin.','Bir iyi sonuç tesadüf olabilir. Üç tekrar ve dayanım denemesi olmadan büyütmeyin.');
  return {stop:false,steps};
 }
 const api={substitutes,cost,adjust,nextTrial,OBSERVE,text,question,kg,parse,design,audit,review,readRecipe,checkRecipe,identify,dilution,packet,fills,AGENTS,LESSONS,COLOURS:COLOURS.map(([id,name])=>({id,name})),APPS:APPS.map(([id,name])=>({id,name}))};
 if(node)module.exports=api;else root.CLMentor=api;
})(globalThis);
