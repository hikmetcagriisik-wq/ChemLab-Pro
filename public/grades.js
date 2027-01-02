'use strict';
// Strength-based colour formulas. A recipe starts from the strength the customer buys (percent pigment or colour
// units), the assay of the raw material in the drum and a carrier system; the amounts follow from the mass balance.
// Generic starting values from public technical practice. Nothing here comes from a customer, a supplier or a brand.
(root=>{
 const node=typeof module!=='undefined',C=node?require('./ingredient-catalog.js'):root.CLCatalog,{get}=C;
 const f=(v,n=2)=>Number(v).toLocaleString('tr-TR',{maximumFractionDigits:n}),round=(v,n=3)=>Math.round(v*10**n)/10**n,nice=v=>Number(v.toPrecision(3));

 /* ---------- raw materials as they are bought ---------- */
 // id: [commercial form, assay, unit]. CU = absorbance of a 1 % solution in a 1 cm cell at the peak (E1%), the way a factory
 // laboratory reads it: absorbance ÷ grams in 100 mL. Sellers who quote E10% print a number ten times larger.
 // Paprika keeps its own trade unit (100.000 CU oleoresin).
 const RAW={
  curcumin:['%95 kristal toz',95,'% kurkumin'],turmeric_root:['öğütülmüş kök, %3 kurkumin',3,'% kurkumin'],
  paprika:['oleorezin, 100.000 CU',100000,'CU'],lutein:['%20 yağda öğütülmüş form',20,'% lutein'],
  beta_carotene:['%30 yağda öğütülmüş form',30,'% beta-karoten'],beta_carotene_cwd:['%10 suda dağılan toz (CWD)',10,'% beta-karoten'],
  lutein_cwd:['%10 suda dağılan toz (CWS)',10,'% lutein'],
  lycopene:['%10 yağda öğütülmüş form',10,'% likopen'],lycopene_cwd:['%10 suda dağılan form (CWD)',10,'% likopen'],
  annatto_bixin:['%10 yağda öğütülmüş form',10,'% biksin'],annatto_norbixin:['%20 toz',20,'% norbiksin'],
  cu_chlorophyll:['%15 yağda çözünen ekstrakt',15,'% bakır klorofil'],chlorophyll:['%10 yağda çözünen ekstrakt',10,'% klorofil'],cu_chlorophyllin:['%95 toz (sodyum tuzu)',95,'% bakır klorofilin'],chlorophyllin:['%95 toz (potasyum tuzu)',95,'% klorofilin'],
  carmine:['%50 karminik asitli toz',50,'% karminik asit'],beet:['yüksek renkli sıvı konsantre, %0,7 betanin',.7,'% betanin'],beet_juice:['konsantre pancar suyu, %0,3 betanin',.3,'% betanin'],beet_powder:['konsantreden kurutulmuş toz, %0,8 betanin',.8,'% betanin'],black_carrot_powder:['sprey kurutulmuş toz, 12 CU',12,'CU'],
  black_carrot:['reçineyle saflaştırılmış konsantre, 40 CU',40,'CU'],purple_potato:['reçineyle saflaştırılmış konsantre, 20 CU',20,'CU'],red_cabbage:['reçineyle saflaştırılmış konsantre, 25 CU',25,'CU'],red_radish:['reçineyle saflaştırılmış konsantre, 40 CU',40,'CU'],grape_skin:['antosiyanin konsantresi, 10 CU',10,'CU'],elderberry:['antosiyanin konsantresi, 25 CU',25,'CU'],hibiscus:['antosiyanin konsantresi, 5 CU',5,'CU'],
  black_carrot_juice:['65 °Bx konsantre su, 10 CU',10,'CU'],purple_potato_juice:['65 °Bx konsantre su, 6 CU',6,'CU'],red_cabbage_juice:['65 °Bx konsantre su, 6 CU',6,'CU'],radish_juice:['65 °Bx konsantre su, 7 CU',7,'CU'],
  spirulina:['E18 sınıfı toz, 18 CU',18,'CU'],spirulina_acid:['aside dayanıklı ticari form, 10 CU',10,'CU'],safflower:['ekstrakt tozu, 100 CU',100,'CU'],
  vegetable_carbon:['ince toz',100,'% pigment']};
 // Other commercial forms of the same colour, for a drum that is not the usual one and for targets the usual one cannot reach.
 const FORMS={
  paprika:[[40000,'oleorezin, 40.000 CU'],[60000,'oleorezin, 60.000 CU'],[150000,'oleorezin, 150.000 CU']],
  lutein:[[10,'%10 yağda öğütülmüş form'],[21,'%40 lutein esteri, yağda (≈ %21 lutein)'],[30,'%30 yağda öğütülmüş form']],lutein_cwd:[[5,'%5 suda dağılan toz'],[20,'%20 suda dağılan toz']],
  beta_carotene:[[96,'%96 kristal toz'],[20,'%20 yağda öğütülmüş form'],[10,'%10 yağda öğütülmüş form']],beta_carotene_cwd:[[1,'%1 suda dağılan toz'],[20,'%20 suda dağılan toz (CWD)']],
  lycopene:[[6,'%6 domates oleorezini'],[20,'%20 yağda öğütülmüş form']],lycopene_cwd:[[5,'%5 suda dağılan form'],[20,'%20 suda dağılan toz']],
  annatto_bixin:[[5,'%5 yağda öğütülmüş form'],[20,'%20 yağda öğütülmüş form']],annatto_norbixin:[[5,'%5 sıvı'],[40,'%40 toz']],
  cu_chlorophyll:[[10,'%10 yağda çözünen macun'],[17,'%17 yağda çözünen macun']],carmine:[[20,'%20 toz'],[52,'%52 suda çözünen toz'],[60,'%60 toz']],curcumin:[[90,'%90 toz'],[8,'%8 polisorbatta çözülmüş hazır sıvı']],
  black_carrot:[[10,'sıvı konsantre, 10 CU'],[25,'sıvı konsantre, 25 CU'],[90,'saflaştırılmış toz (E163), 90 CU']],black_carrot_juice:[[6,'65 °Bx konsantre su, 6 CU'],[9,'65 °Bx konsantre su, 9 CU'],[12,'65 °Bx konsantre su, 12 CU']],black_carrot_powder:[[6,'sprey kurutulmuş toz, 6 CU'],[9,'sprey kurutulmuş toz, 9 CU']],
  red_radish:[[20,'sıvı konsantre, 20 CU'],[90,'saflaştırılmış toz, 90 CU']],purple_potato:[[60,'saflaştırılmış toz, 60 CU']],red_cabbage:[[60,'saflaştırılmış toz, 60 CU']],elderberry:[[60,'saflaştırılmış toz, 60 CU']],hibiscus:[[12,'ekstrakt tozu, 12 CU'],[25,'yüksek güçlü ekstrakt tozu, 25 CU']],grape_skin:[[30,'ekstrakt tozu, 30 CU']],
  beet:[[.5,'sıvı konsantre, %0,5 betanin'],[1,'yüksek renkli konsantre, %1 betanin']],beet_juice:[[.5,'konsantre pancar suyu, %0,5 betanin']],beet_powder:[[.33,'sprey kurutulmuş toz, %0,33 betanin'],[.6,'sprey kurutulmuş toz, %0,6 betanin'],[2,'yüksek renkli toz, %2 betanin (≈ 22 CU)']],
  spirulina:[[6,'E6 sınıfı toz, 6 CU'],[25,'E25 sınıfı toz, 25 CU'],[40,'E40 sınıfı toz, 40 CU']],safflower:[[40,'sıvı ekstrakt, 40 CU'],[160,'yüksek güçlü toz, 160 CU']]};
 // Dissolved and suspended solids of the raw material, needed for spray feeds and powder yield.
 const SOLID={black_carrot:.4,purple_potato:.4,red_cabbage:.4,red_radish:.4,grape_skin:.4,elderberry:.4,hibiscus:.4,beet:.6,caramel_a:.7,caramel_c:.65,caramel_d:.62,burnt_sugar:.72,malt_extract:.78,tomato_col:.3};
 // A purified plant colour above 50 CU is sold as a powder, the same name below that as a liquid concentrate.
 const solid=(id,assay)=>{const m=get(id);if(assay>=50&&SOLID[id]===.4)return .95;return SOLID[id]??(/_juice$/.test(id)?.65:m.phase==='oil'?1:RAW[id]||m.phase==='dispersion'||m.pilot?.[1]<=25?.95:.4)};
 // Peak used to check the strength of the finished colour: [nm, E1%1cm of the pure pigment or null, solvent].
 const READ={curcumin:[426,1607,'etanol'],paprika:[462,2100,'aseton'],beta_carotene:[455,2500,'siklohekzan'],beta_carotene_cwd:[455,2500,'siklohekzan (önce sıcak suda açın, sonra çekin)'],annatto_norbixin:[482,2870,'%0,5 potasyum hidroksit'],beet:[535,1120,'pH 5,0 tampon'],beet_juice:[535,1120,'pH 5,0 tampon'],beet_powder:[535,1120,'pH 5,0 tampon'],carmine:[494,139,'seyreltik hidroklorik asit'],
  lutein:[445,2550,'kloroform ve etanol (1:9) veya hekzan, etanol, aseton (80:10:10)'],lutein_cwd:[445,2550,'kloroform ve etanol (1:9), önce sıcak suda açın, sonra çekin'],lycopene:[472,null,'yönteminizdeki çözücü'],lycopene_cwd:[472,null,'yönteminizdeki çözücü'],annatto_bixin:[487,3090,'aseton (önce az tetrahidrofuranda çözün)'],cu_chlorophyll:[422,540,'kloroform (çeker ocakta) veya yönteminizdeki çözücü'],chlorophyll:[409,null,'yönteminizdeki çözücü'],cu_chlorophyllin:[405,565,'pH 7,5 tampon'],chlorophyllin:[405,null,'pH 9,0 tampon'],turmeric_root:[426,1607,'etanol'],
  black_carrot:[520,null,'pH 3,0 tampon'],spirulina:[618,null,'pH 6,0 tampon'],spirulina_acid:[618,null,'pH 6,0 tampon'],safflower:[403,null,'pH 5,0 tampon']};
 for(const id of ['purple_potato','red_cabbage','red_radish','grape_skin','elderberry','hibiscus','black_carrot_juice','black_carrot_powder','purple_potato_juice','red_cabbage_juice','radish_juice'])READ[id]=READ.black_carrot;

 /* ---------- carrier systems ---------- */
 // Row language: id:12 fixed % · id:3x three times the raw material · id:= takes what is left · id:=.6 takes 60 % of it.
 const SYS={
  // liquid, water phase
  acid:{fam:'acid',name:'Gliserinli',e:'citric:1.5 glycerin:=.65 water:=.35',when:'Suyu en iyi bağlayan, akışkan konsantre. Standart güçte koruyucu istemez. İlk seçim.'},
  acidSyrup:{fam:'acid',name:'Glikoz şuruplu, sorbatlı',e:'citric:1.5 k_sorbate:.1 glucose_syrup:=.85 water:=.15',when:'Müşteri gliserin (E422) istemiyorsa veya daha düşük maliyet için.'},
  acidLean:{fam:'acid',name:'Sulu, sorbatlı ekonomik',e:'citric:.8 na_citrate:.2 k_sorbate:.1 glycerin:12 water:=',when:'Kısa raf ömrü ve hızlı tüketim. Soğukta saklanır.'},
  juice:{fam:'juice',name:'Glikoz şuruplu, E-kodsuz',e:'lemon_juice:4 glucose_syrup:=.85 water:=.15',when:'Etikette E kodu istenmiyorsa.'},
  juiceGly:{fam:'acid',name:'Gliserinli, daha dayanıklı',e:'citric:1.5 glycerin:=.75 water:=.25',when:'E kodlu yardımcı sorun değilse. Kristalleşmez, koruyucu istemez.'},
  beet:{fam:'beet',name:'Gliserinli',e:'ascorbic:.3 citric:.15 na_citrate:.3 k_sorbate:.1 glycerin:=.6 water:=.4',when:'Dayanıklı ve akışkan pancar konsantresi.'},
  beetSyrup:{fam:'beet',name:'Glikoz şuruplu',e:'ascorbic:.3 citric:.15 na_citrate:.3 k_sorbate:.1 glucose_syrup:=.75 water:=.25',when:'Gliserin istenmiyorsa.'},
  beetJuice:{fam:'beetJuice',name:'Glikoz şuruplu, E-kodsuz',e:'lemon_juice:1 glucose_syrup:=.85 water:=.15',when:'Etikette E kodu istenmiyorsa.'},
  blue:{fam:'blue',name:'Sorbitol şuruplu',e:'sorbitol:58 na_citrate:.5 citric:.05 k_sorbate:.1 water:=',when:'Maviyi en iyi koruyan, kristalleşmeyen taşıyıcı.'},
  blueGlucose:{fam:'blue',name:'Glikoz şuruplu',e:'glucose_syrup:48 na_citrate:.5 citric:.05 k_sorbate:.1 water:=',when:'Sorbitol (E420) istenmiyorsa.'},
  blueTre:{fam:'blue',name:'Sorbitol ve trehalozlu',e:'sorbitol:50 trehalose:6 na_citrate:.5 citric:.05 k_sorbate:.1 water:=',when:'Ürün ısı görüyorsa karşılaştırma numunesi olarak.'},
  saff:{fam:'saff',name:'Gliserinli',e:'citric:.3 na_citrate:.1 glycerin:=.72 water:=.28',when:'Berrak, akışkan ve koruyucusuz.'},
  saffSyrup:{fam:'saffSyrup',name:'Glikoz şuruplu, E-kodsuz',e:'lemon_juice:2 glucose_syrup:=.78 water:=.22',when:'Etikette E kodu istenmiyorsa.'},
  lye:{fam:'lye',name:'Propilen glikollü',e:'koh:.1x mpg:3 water:=',when:'Soğukta çökmeyen, akışkan alkali konsantre.'},
  lyeGly:{fam:'lye',name:'Gliserinli',e:'koh:.1x glycerin:12 water:=',when:'Propilen glikol istenmiyorsa.'},
  greenLye:{fam:'greenLye',name:'Propilen glikollü',e:'koh:.1x mpg:12 water:=',when:'Parlak yeşil, soğukta akışkan.'},
  greenGly:{fam:'greenLye',name:'Gliserinli',e:'koh:.1x glycerin:18 water:=',when:'Propilen glikol istenmiyorsa.'},
  mgLye:{fam:'greenLye',name:'Propilen glikollü',e:'koh:.2x mpg:12 water:=',when:'Bakırsız yeşil, soğukta akışkan. Alkali kalmalıdır.'},
  mgPs:{fam:'greenLye',name:'Polisorbatlı, yüksek güç',e:'koh:.2x ps80:30 mpg:18 water:=',when:'Ürüne girince dibe çökmeyi azaltır. İlk saatlerde jelleşir, sonra açılır.'},
  greenPs:{fam:'greenLye',name:'Polisorbatlı, hafif asit denemesi',e:'koh:.1x ps80:20 mpg:10 water:=',when:'pH 4–5 ürününde çökmeyi geciktirmek için denenir. 7 gün çökme testi şarttır.'},
  carmineLye:{fam:'carmineLye',name:'Gliserinli',e:'koh:.13x glycerin:45 water:=',when:'Nötr üründe berrak, ısıya dayanıklı kırmızı.'},
  carmineMpg:{fam:'carmineLye',name:'Propilen glikollü',e:'koh:.13x mpg:30 glycerin:10 water:=',when:'Soğuk depoda daha akışkan.'},
  carmineWs:{fam:'carmineWs',name:'Suda çözünen karmin tozuyla',e:'citric:.02x mpg:=.64 water:=.36',when:'Ham maddeniz suda çözünen (WS) karmin tozuysa. Alkali istemez, %13 güce kadar çıkar.'},
  cwd:{fam:'cwd',name:'Sulu, sorbatlı',e:'citric:.25 k_sorbate:.1 water:=',when:'Kolay dozlanan, ürüne hafif bulutsu renk veren sıvı.'},
  cwdGly:{fam:'cwd',name:'Gliserinli, koruyucusuz',e:'citric:.2 glycerin:=.6 water:=.4',when:'Uzun depo ömrü ve donma direnci için.'},
  // clear liquids of oil soluble colours
  psMpg:{fam:'ps',name:'Polisorbat 80 ve propilen glikol',e:'ps80:11x toco_mix:.1 mpg:=',when:'Suda berrak, akışkan, susuz olduğu için koruyucu istemez.'},
  psNeat:{fam:'ps',name:'Yalnız polisorbat 80',e:'toco_mix:.1 ps80:=',when:'En güçlü ve en berrak form. Kıvamlıdır.'},
  psGly:{fam:'psGly',name:'Gliserin ve suyla seyreltilmiş',e:'ps80:7x toco_mix:.1 glycerin:=.62 water:=.38',when:'Daha az polisorbat taşır, düşük güçte ekonomik.'},
  psOil:{fam:'psOil',name:'Polisorbat 80 ve gliserin',e:'ps80:1.8x toco_mix:.2 glycerin:=',when:'Yağlı renk suda berrağa yakın açılır.'},
  psOilMpg:{fam:'psOil',name:'Polisorbat 80 ve propilen glikol',e:'ps80:1.5x toco_mix:.2 mpg:=',when:'Daha akışkan, salamura ve marinat için.'},
  psOilMax:{fam:'psOil',name:'Az polisorbatlı, en yüksek güç',e:'toco_mix:.2 ps80:=',when:'%8 ve üstü güç için. Suda berrak değil, ince bulutlu açılır.'},
  psOilNeat:{fam:'psOil',name:'Yalnız polisorbat 80',e:'toco_mix:.2 ps80:=',when:'En güçlü form. Kıvamlıdır, sıcakken doldurulur.'},
  psChl:{fam:'psOil',name:'Polisorbat 80 ve gliserin',e:'ps80:3.5x toco_mix:.1 glycerin:=',when:'Yağlı yeşili berrağa yakın açar.'},
  // oil phase
  oil:{fam:'oil',name:'Yağ bazlı',e:'toco_mix:.2 BASE:=',when:'En basit ve en güçlü yol.'},
  oilRose:{fam:'oil',name:'Yağ bazlı, çift antioksidanlı',e:'toco_mix:.2 rosemary:.2 BASE:=',when:'Paprika oksijene duyarlıdır, iki antioksidan birlikte çalışır.'},
  mill:{fam:'mill',name:'Öğütülmüş yağ dispersiyonu',e:'mdg:.5 toco_mix:1 BASE:=',when:'Suda çözünen veya kristal rengi yağa susuz taşır.'},
  millLec:{fam:'mill',name:'Lesitinli öğütülmüş dispersiyon',e:'lecithin_sf:1 toco_mix:.5 BASE:=',when:'Mono ve digliserit (E471) istenmiyorsa. Kıvamı daha düşüktür.'},
  millBare:{fam:'millBare',name:'Yalnız yağ, E-kodsuz',e:'BASE:=',when:'Etikette E kodu istenmiyorsa. Kıvamı yüksektir, çabuk çöker.'},
  // water in oil
  wo:{fam:'wo',name:'PGPR’li',e:'pgpr:5 toco_mix:.2 glycerin:3 ho_sunflower:=',when:'Sıvı rengi yağa taşır. PGPR hazırlık sınırında (%5) tutuldu.'},
  woLec:{fam:'wo',name:'PGPR ve lesitinli',e:'pgpr:4 lecithin_sf:1 toco_mix:.2 glycerin:3 ho_sunflower:=',when:'PGPR yükünü azaltmak için. Kararlılığı ayrıca sınayın.'},
  woBeet:{fam:'wo',name:'PGPR’li',e:'ascorbic:.2 pgpr:5 toco_mix:.2 glycerin:3 ho_sunflower:=',when:'Pancar rengini yağlı ürüne taşır.'},
  woBlue:{fam:'woCold',name:'PGPR’li, soğuk',e:'water:1.6x sucrose:.6x pgpr:5 toco_mix:.2 ho_sunflower:=',when:'Mavi proteini ısıtmadan yağa taşır.'},
  woPowder:{fam:'wo',name:'PGPR’li',e:'water:1.2x glycerin:3 pgpr:5 toco_mix:.2 ho_sunflower:=',when:'Suda çözünen tozu yağa taşır.'},
  woLye:{fam:'woLye',name:'PGPR’li',e:'koh:.1x water:3.5x glycerin:4 pgpr:5 toco_mix:.2 ho_sunflower:=',when:'Alkali isteyen rengi yağlı ürüne taşır.'},
  // oil in water
  gly:{fam:'gly',name:'Gliserin fazlı, sukroz esterli',e:'mct:1x sucrose_ester:1.5 lecithin_sf:.5 toco_mix:.5 water:7 glycerin:=',when:'Çok güçlü, koruyucusuz ve akışkan emülsiyon. pH 4 üstündeki ürün için.'},
  glyOil:{fam:'gly',name:'Gliserin fazlı, sukroz esterli',e:'mct:8 sucrose_ester:1.5 lecithin_sf:.5 toco_mix:.5 water:7 glycerin:=',when:'Çok güçlü, koruyucusuz ve akışkan emülsiyon. pH 4 üstündeki ürün için.'},
  gum:{fam:'gum',name:'Gam arabikli, aside dayanıklı',e:'mct:9 gum_arabic:20 toco_mix:.1 citric:.3 k_sorbate:.1 water:=',when:'Asitli içecek ve sos için.'},
  osaMild:{fam:'gum',name:'OSA nişastalı, asitsiz',e:'mct:10 osa_starch:14 glucose_syrup:10 toco_mix:.1 na_citrate:.2 water:=',when:'Gliserin istenmiyorsa. Koruyucusuzdur, soğukta ve kısa süre saklanır.'},
  sprMd:{fam:'spray',name:'Maltodekstrin DE 18',dry:'md18:=',when:'Suda en hızlı açılan, akışkan toz. İlk seçim.'},
  sprLow:{fam:'spray',name:'Maltodekstrin DE 10',dry:'md10:=',when:'Şekerli konsantrede duvara yapışmayı azaltır.'},
  sprGum:{fam:'spray',name:'Maltodekstrin ve gam arabik',dry:'gum_arabic:=.2 md10:=.8',when:'Rengi daha iyi sarar, depoda solma yavaşlar. Gam arabik E414 taşır.'},
  sprBlue:{fam:'sprayCold',name:'Trehaloz',dry:'trehalose:=',when:'Mavi proteini kururken en iyi koruyan taşıyıcı.'},
  sprBlueMd:{fam:'sprayCold',name:'Trehaloz ve maltodekstrin',dry:'trehalose:=.5 md10:=.5',when:'Daha ucuz. Renk kaybını trehalozlu partiyle karşılaştırın.'},
  sprLye:{fam:'sprayLye',name:'Maltodekstrin DE 18',dry:'md18:=',lye:'koh',when:'Alkali isteyen rengi suda hemen açılan toza çevirir.'},
  sprOsa:{fam:'sprayOil',name:'OSA nişastası ve maltodekstrin',dry:'osa_starch:=.4 md18:=.6',when:'Yüzeyde az yağ bırakır, suda açılır.'},
  sprGumOil:{fam:'sprayOil',name:'Gam arabik ve maltodekstrin',dry:'gum_arabic:=.4 md18:=.6',when:'Asitli içecek tozlarında daha kararlı.'},
  dryMd:{fam:'dry',name:'Maltodekstrin taşıyıcı',e:'silica:1 md10:=',when:'Tatsız, her üründe kullanılır.'},
  drySugar:{fam:'dry',name:'Şeker taşıyıcı',e:'silica:1 sucrose:=',when:'Şekerli üründe etikete yeni madde eklemez, çabuk açılır.'},
  drySalt:{fam:'dry',name:'Tuz taşıyıcı',e:'silica:1 salt:=',when:'Et, sos ve cips çeşnisinde. Tuzu müşterinin reçetesinden düşün.'},
  dryClean:{fam:'dry',name:'Maltodekstrin taşıyıcı, E-kodsuz',e:'rice_flour:5 md10:=',when:'Etikette E kodu istenmiyorsa.'},
  dryCleanSugar:{fam:'dry',name:'Şeker taşıyıcı, E-kodsuz',e:'rice_flour:5 sucrose:=',when:'Şekerli üründe, etikette E kodu istenmiyorsa.'},
  plateSalt:{fam:'plate',name:'Tuz üzerine emdirilmiş',e:'ho_sunflower:1 toco_mix:.1 silica:2.5 md18:25 salt:=',when:'Çeşni, cips ve et karışımında. Renk tuzla birlikte eşit dağılır. Tuz kristali az yağ tutar, bu yüzden maltodekstrin ve silika yağı emer.'},
  plateMd:{fam:'plate',name:'Maltodekstrin üzerine emdirilmiş',e:'ho_sunflower:1 toco_mix:.1 silica:2 md18:=',when:'Tuz istenmeyen kuru karışımda.'},
  osa:{fam:'gum',name:'OSA nişastalı',e:'mct:10 osa_starch:14 glucose_syrup:10 toco_mix:.1 citric:.1 k_sorbate:.1 water:=',when:'Nötr ürün ve sprey kurutmaya uygun taban.'}
 };
 // kind → pigment → [weak, standard, strong] in the raw material's unit | systems, first one leads
 const plan=text=>{const [g,s]=text.split('|');return {g:g.split(' ').map(Number),s:s.split(' ')}};
 const all=(ids,text)=>Object.fromEntries(ids.split(' ').map(id=>[id,plan(text)]));
 const PLAN={
  water:{black_carrot:plan('4 8 14|acid acidSyrup acidLean'),purple_potato:plan('3 6 10|acid acidSyrup acidLean'),red_cabbage:plan('3 6 10|acid acidSyrup acidLean'),red_radish:plan('4 8 13|acid acidSyrup acidLean'),elderberry:plan('3 6 10|acid acidSyrup acidLean'),grape_skin:plan('2 4 6|acid acidSyrup acidLean'),hibiscus:plan('1 2 3|acid acidSyrup acidLean'),
   beet:plan('.25 .35 .45|beet beetSyrup'),carmine:plan('2 3 4|carmineLye carmineMpg carmineWs'),spirulina:plan('2 3 4|blue blueGlucose blueTre'),spirulina_acid:plan('1.2 1.7 2.2|blue blueGlucose'),safflower:plan('6 10 15|saff saffSyrup'),
   cu_chlorophyllin:plan('3 5 8|greenLye greenGly greenPs'),chlorophyllin:plan('3 5 10|mgLye mgPs'),annatto_norbixin:plan('1 2.5 4|lye lyeGly'),beta_carotene_cwd:plan('1 2 3|cwd cwdGly'),lycopene_cwd:plan('1 2 3|cwd cwdGly'),lutein_cwd:plan('.5 1 2|cwd cwdGly')},
  clean:{black_carrot_juice:plan('2.5 4 7|juice juiceGly'),purple_potato_juice:plan('1.5 3 4.5|juice juiceGly'),red_cabbage_juice:plan('1.5 3 4.5|juice juiceGly'),radish_juice:plan('2 3.5 5.5|juice juiceGly'),beet_juice:plan('.15 .21 .25|beetJuice'),safflower:plan('6 10 15|saffSyrup saff')},
  solubil:{curcumin:plan('3 5 7.5|psMpg psGly psNeat'),paprika:plan('15000 25000 33000|psOil psOilMpg psOilNeat psOilMax'),cu_chlorophyll:plan('1 2 3|psChl'),chlorophyll:plan('.5 1 1.8|psChl')},
  oil:{curcumin:plan('4 6 9|mill millLec'),lutein:plan('1 2 4|oil'),beta_carotene:plan('1 3 6|oil mill'),lycopene:plan('.5 1 2|oil'),annatto_bixin:plan('1 2.5 4|oil'),paprika:plan('20000 40000 60000|oilRose oil'),cu_chlorophyll:plan('2 4 6|oil'),chlorophyll:plan('1 2 4|oil')},
  susp:{spirulina:plan('2.5 4 6|mill millLec'),safflower:plan('10 20 30|mill millLec'),carmine:plan('5 8 10|mill millLec'),beet_powder:plan('.12 .2 .27|mill millLec'),black_carrot_powder:plan('1.5 3 4|mill millLec'),vegetable_carbon:plan('8 12 18|mill millLec')},
  wo:{black_carrot:plan('5 9 14|wo woLec'),purple_potato:plan('3 5.5 7.5|wo woLec'),red_cabbage:plan('3.5 7 9.5|wo woLec'),red_radish:plan('5 9 14|wo woLec'),elderberry:plan('3.5 7 9.5|wo woLec'),grape_skin:plan('1.5 3 3.8|wo woLec'),hibiscus:plan('.8 1.4 1.9|wo woLec'),beet:plan('.12 .2 .27|woBeet'),
   spirulina:plan('1.2 2 2.6|woBlue'),spirulina_acid:plan('.7 1.1 1.4|woBlue'),safflower:plan('5 10 18|woPowder'),carmine:plan('1.5 3 4|woLye'),cu_chlorophyllin:plan('2 5 7.5|woLye'),chlorophyllin:plan('2 4 7|woLye'),annatto_norbixin:plan('.6 1.3 1.7|woLye')},
  ow:{paprika:plan('5000 8000 12000|gum osa'),lutein:plan('.5 1 1.5|gum osa'),beta_carotene:plan('.5 1 1.8|gum osa'),lycopene:plan('.3 .6 1|gum osa'),annatto_bixin:plan('.3 .6 1|gum osa'),curcumin:plan('.7 1.4 1.9|gum osa'),cu_chlorophyll:plan('.5 1 1.5|gum osa'),chlorophyll:plan('.5 .9 1.3|glyOil osaMild')}
 };
 // Spray dried: grades are carrier solids per part of colour solids, from the weakest powder to the strongest.
 const spr=(ids,g,s)=>all(ids,g+'|'+s);
 PLAN.spray={...spr('black_carrot purple_potato red_cabbage red_radish elderberry grape_skin hibiscus','4 1.3 .3','sprMd sprGum sprLow'),...spr('beet','2.6 1.7 1.2','sprMd sprLow sprGum'),...spr('safflower','8 3 1','sprMd sprGum'),...spr('spirulina spirulina_acid','3 1.6 .9','sprBlue sprBlueMd'),
  ...spr('carmine','14 8 4','sprLye'),...spr('cu_chlorophyllin chlorophyllin','16 8 4','sprLye'),...spr('annatto_norbixin','9 5 3','sprLye'),...spr('paprika lutein beta_carotene lycopene annatto_bixin cu_chlorophyll chlorophyll','4.5 3 2.2','sprOsa sprGumOil'),...spr('curcumin','24 14 9','sprOsa sprGumOil'),...spr('beta_carotene_cwd lycopene_cwd lutein_cwd','19 9 4','sprMd sprLow')};
 PLAN.sprayClean={...spr('black_carrot_juice purple_potato_juice red_cabbage_juice radish_juice beet_juice','2.4 1.6 1.1','sprMd sprLow'),...spr('safflower','8 3 1','sprMd sprLow')};
 // Solids the feed can carry and still atomise.
 const FEED={spray:35,sprayCold:22,sprayLye:28,sprayOil:35};
 const dry=text=>Object.fromEntries(text.split(';').map(x=>{const [ids,g,s]=x.trim().split('|');return ids.split(' ').map(id=>[id,plan(g+'|'+(s||'dryMd drySugar drySalt'))])}).flat());
 PLAN.dry=dry('black_carrot red_radish|6 12 20;purple_potato|3 6 10;red_cabbage elderberry|4 8 13;grape_skin|2 4 6;hibiscus|1 2 3;beet|.1 .2 .35;spirulina|3 6 10;spirulina_acid|2 3.5 6;safflower|10 25 50;carmine|2 4 8;cu_chlorophyllin chlorophyllin|6 11 24;annatto_norbixin|1 2 4;curcumin|.5 1 3;paprika|4000 6500 9000|plateSalt plateMd;beta_carotene|.5 1 2|plateSalt plateMd;lutein|.4 .8 1.6|plateSalt plateMd;lycopene|.2 .5 .9|plateSalt plateMd;annatto_bixin|.2 .5 .8|plateSalt plateMd;cu_chlorophyll|.3 .7 1.2|plateSalt plateMd;chlorophyll|.2 .5 .8|plateSalt plateMd');
 PLAN.dryClean=dry('black_carrot_juice|3 5 7.5|dryClean dryCleanSugar;purple_potato_juice red_cabbage_juice|1.8 3 4.5|dryClean dryCleanSugar;radish_juice|2 3.5 5|dryClean dryCleanSugar;beet_juice|.08 .14 .22|dryClean dryCleanSugar;safflower|10 25 50|dryClean dryCleanSugar');
 PLAN.suspClean={spirulina:plan('2.5 4 6|millBare'),safflower:plan('10 20 30|millBare'),beet_powder:plan('.12 .2 .27|millBare'),black_carrot_powder:plan('1.5 3 4|millBare')};
 const SALTY=new Set(['meat','snack','sauce','mayo','cheese','fish','vmeat','soup','mustard','pickle','soy']),SUGARY=new Set(['gummy','candy','bakery','icecream','yogurt','milk','drink','cream','jam','jelly','marsh','pan','gum','floss','sorbet','pudding','whip','cola','halva','cereal']);
 // The carrier the customer already has in the recipe comes first.
 const order=(s,b)=>{const like=b.plated?/maltodekstrin/.test(b.text||'')?/^plateMd$/:/^plateSalt$/:SALTY.has(b.app)?/^(drySalt|plateSalt)$/:SUGARY.has(b.app)?/Sugar$|^plateMd$/:/Md$|^dryClean$/,i=s.findIndex(k=>like.test(k));return i>0?[s[i],...s.filter((_,n)=>n!==i)]:s};
 // In a product above pH 4.5 the glycerol emulsion is stronger and keeps without a preservative.
 const GLY={paprika:plan('10000 20000 24000|gly gum osa'),lutein:plan('1 2 3|glyOil gum osa'),beta_carotene:plan('1 3 5|glyOil gum osa'),lycopene:plan('.5 1 1.8|glyOil gum osa'),annatto_bixin:plan('.5 1 1.8|glyOil gum osa')};
 // Largest share of the raw material that the system still carries, used when the drum is weak.
 const ROOM={acid:80,acidSyrup:80,acidLean:60,juice:90,juiceGly:88,beet:82,beetSyrup:82,beetJuice:90,blue:26,blueGlucose:30,blueTre:24,saff:45,saffSyrup:40,lye:30,lyeGly:30,greenLye:12,greenGly:12,mgLye:12,mgPs:12,greenPs:8,carmineLye:14,carmineMpg:14,carmineWs:26,dryMd:85,drySugar:85,drySalt:85,dryClean:90,dryCleanSugar:90,plateSalt:10,plateMd:12,cwd:40,cwdGly:40,psMpg:8.2,psNeat:10.55,psGly:5,psOil:35.5,psOilMpg:39,psOilNeat:46,psOilMax:68,psChl:22,oil:88.5,oilRose:85,mill:36,millLec:36,millBare:35,wo:40,woLec:40,woBeet:40,woBlue:15,woPowder:19,woLye:10,gly:24,glyOil:20,gum:14,osa:12,osaMild:13};

 const pick=(p,b)=>p?{g:p.g,s:order(p.s,b)}:null;
 const planFor=(kind,id,b={},pure=false)=>kind==='dry'?pick((pure?PLAN.dryClean:PLAN.dry)[id],b):kind==='spray'&&pure?PLAN.sprayClean[id]||null:kind==='water'&&pure?PLAN.clean[id]||null:pure?(kind==='susp'?PLAN.suspClean[id]||null:null):kind==='ow'&&GLY[id]&&!b.cloud&&(b.ph==null||b.ph>=4.5)?GLY[id]:PLAN[kind]?.[id]||null;
 // Pure crystals go through the mill; the milled commercial form is only diluted.
 const carriersOf=(p,id,power)=>id==='beta_carotene'&&p.s.includes('mill')?p.s.filter(k=>(k==='mill')===(power>=90)):p.s;
 const baseOil=b=>b.spread?'ho_sunflower':b.choco?'cocoa_butter':'ho_sunflower';
 // A spray feed: colour solids, carrier solids and water that leaves, with the powder it gives at 4 % moisture.
 function solveSpray({id,target,assay,system,b={},pure=false}){
  const p=planFor('spray',id,b,pure),raw=RAW[id],s=solid(id,assay);if(!p||!raw||!s)return null;
  const key=system&&p.s.includes(system)?system:p.s[0],sys=SYS[key],power=assay>0?assay:raw[1],total=FEED[sys.fam];
  // Powder strength = raw strength × colour solids share ÷ raw solids × 0.96.
  const strengthAt=ratio=>power/s/(1+ratio)*.96,ratio=target>0?Math.max(.5,power*.96/(s*target)-1):p.g[1];
  const dyeSolids=total/(1+ratio),pct=round(dyeSolids/s,2),rows=[{id,pct}],carrier=total-dyeSolids;
  for(const part of sys.dry.split(' ')){const [name,w]=part.split(':=');rows.push({id:name,pct:round(carrier*(Number(w)||1)/.95,2)})}
  if(sys.lye)rows.push({id:sys.lye,pct:round(pct*.1,2)});if(get(id).phase==='oil')rows.push({id:'toco_mix',pct:.2});
  rows.push({id:'water',pct:0});const last=rows.at(-1);last.pct=round(100-rows.slice(0,-1).reduce((a,r)=>a+r.pct,0),3);if(!(last.pct>0))return null;
  const solids=rows.reduce((a,r)=>a+r.pct*(r.id===id?s:dryShare(r.id)),0),powder=solids/.96,f0=x=>round(x,2);
  return {rows,key,system:sys,assay:power,unit:raw[2],strength:round(pct*power/powder,4),limited:target>0&&strengthAt(.5)<target*.995,target:target||strengthAt(ratio),raw:raw[0],grades:p.g.map(x=>round(strengthAt(x),4)),systems:p.s,feed:{solids:f0(solids),theoretical:powder,evaporated:100-powder}};
 }
 // One formula: how much raw material of this assay gives this strength, then the carrier around it.
 function solve(q){
  if(q.kind==='spray')return solveSpray(q);
  const {kind,id,target,assay,system,b={},pure=false}=q;
  const p=planFor(kind,id,b,pure),raw=RAW[id];if(!p||!raw)return null;
  const power=assay>0?assay:raw[1],want=target>0?target:p.g[1],load=want/power*100;
  // A wanted strength decides the carrier: the first system that can hold it, otherwise the roomiest one.
  const can=carriersOf(p,id,power),key=system&&can.includes(system)?system:can.find(k=>load<=ROOM[k]+1e-9&&!(k==='carmineWs'&&!(target>0)))||can.reduce((a,k)=>ROOM[k]>ROOM[a]?k:a),sys=SYS[key];
  let pct=want/power*100;const ceiling=ROOM[key],limited=pct>ceiling+1e-9;if(limited)pct=ceiling;
  pct=round(pct,2);
  const rows=[{id,pct}],rest=[];
  for(const part of sys.e.replace('BASE',baseOil(b)).split(' ')){
   const [name,v]=part.split(':');
   if(v[0]==='=')rest.push([name,Number(v.slice(1))||1]);else rows.push({id:name,pct:round(v.endsWith('x')?Number(v.slice(0,-1))*pct:Number(v),2)});
  }
  const left=round(100-rows.reduce((a,r)=>a+r.pct,0),3),share=rest.reduce((a,x)=>a+x[1],0);if(!(left>0))return null;
  rest.forEach(([name,w],i)=>rows.push({id:name,pct:i<rest.length-1?round(left*w/share,2):0}));
  const last=rows.at(-1);last.pct=round(100-rows.slice(0,-1).reduce((a,r)=>a+r.pct,0),3);
  // A strong grade leaves less room for the humectant. Where the estimate says the water is free again, sorbate goes in.
  if(!pure&&sys.fam==='acid'&&keeping(rows)?.level==='warn'){const w=rows.find(r=>r.id==='water');if(w?.pct>1){w.pct=round(w.pct-.1,3);rows.splice(-1,0,{id:'k_sorbate',pct:.1})}}
  return {rows:rows.filter(r=>r.pct>0),key,system:sys,assay:power,unit:raw[2],strength:round(pct*power/100,4),limited,target:want,raw:raw[0],grades:p.g,systems:can};
 }
 // Blends and pigments without a strength table: the same mass balance with one middle carrier ratio.
 function sprayBlend(ids,share,b={}){
  const s=ids.reduce((a,id,i)=>a+solid(id)*share[i]/100,0),blue=ids.some(id=>/^spirulina/.test(id)),oil=ids.every(id=>get(id).phase==='oil'),lye=ids.some(id=>['carmine','cu_chlorophyllin','chlorophyllin','annatto_norbixin'].includes(id)),key=blue?'sprBlue':oil?'sprOsa':lye?'sprLye':'sprMd',sys=SYS[key],total=FEED[sys.fam],ratio=oil?3:blue?1.6:lye&&ids.length===1?8:1.5,colour=total/(1+ratio)/s,rows=ids.map((id,i)=>({id,pct:round(colour*share[i]/100,2)})),carrier=total-total/(1+ratio);
  for(const part of sys.dry.split(' ')){const [name,w]=part.split(':=');rows.push({id:name,pct:round(carrier*(Number(w)||1)/.95,2)})}
  if(lye&&!blue)rows.push({id:'koh',pct:round(colour*.1,2)});if(ids.some(id=>get(id).phase==='oil'))rows.push({id:'toco_mix',pct:.2});
  const water=round(100-rows.reduce((a,r)=>a+r.pct,0),3);rows.push({id:'water',pct:water});
  const powder=rows.reduce((a,r)=>a+r.pct*dryShare(r.id),0)/.96;
  return {rows,key,system:sys,feed:{solids:round(powder*.96,2),theoretical:powder,evaporated:100-powder}};
 }
 const dryShare=id=>{const m=get(id);return id==='water'?0:m.group==='colour'?solid(id):m.phase==='oil'?1:['glucose_syrup','sorbitol','invert_syrup'].includes(id)?.75:.95};
 /* ---------- estimated water activity ---------- */
 // Norrish: aw = Xw·exp(−K·Xs²), mixture constant by mass. [molar mass, K, water share of the commercial form].
 const AW={glycerin:[92.1,1.16,0],sorbitol:[182.2,1.65,.3],mpg:[76.1,0,0],glucose_syrup:[430,2.31,.2],invert_syrup:[180.2,2.25,.25],sucrose:[342.3,6.47,0],trehalose:[342.3,6.47,.1],dextrose:[180.2,2.25,.08],honey:[180.2,2.25,.18],citric:[192.1,6.17,0],koh:[28,0,0],na_citrate:[73,0,0],salt:[29.2,0,0]};
 function aw(rows){
  let water=0;const list=[];
  for(const r of rows){const m=get(r.id);if(r.id==='water'){water+=r.pct;continue}const a=AW[r.id];if(a){water+=r.pct*a[2];list.push([r.pct*(1-a[2]),a[0],a[1]]);continue}
   if(m?.group==='colour'&&m.phase==='water'){const s=solid(r.id);if(s<.9){water+=r.pct*(1-s);list.push([r.pct*s*(/_juice$|^beet$|^caramel|syrup|sugar|malt/.test(r.id)?.85:.5),/^beet/.test(r.id)?342.3:180.2,/^beet/.test(r.id)?6.47:2.25])}}
   else if(r.id==='lemon_juice'){water+=r.pct*.55;list.push([r.pct*.4,192.1,6.17])}}
  if(!(water>0))return null;
  const n=water/18.02,mass=list.reduce((a,x)=>a+x[0],0),moles=list.reduce((a,x)=>a+x[0]/x[1],0);if(!moles)return 1;
  const M=mass/moles,K=list.reduce((a,x)=>a+x[2]*x[0]/mass*M/x[1],0),xs=moles/(n+moles);
  return round((1-xs)*Math.exp(-K*xs*xs),2);
 }
 const pctOf=(rows,id)=>rows.find(r=>r.id===id)?.pct||0;
 const sour=rows=>pctOf(rows,'lemon_juice')>=1.5||pctOf(rows,'citric')>=.2&&pctOf(rows,'na_citrate')<.2;
 // What the estimate means for keeping quality: level, sentence. Null when no free water or the alkali does the work.
 function keeping(rows){
  const a=aw(rows);if(a==null)return null;const lye=pctOf(rows,'koh')>0,acid=sour(rows),guard=rows.some(r=>get(r.id)?.group==='preservative');
  const base={aw:a,acid,guard,lye};
  if(lye)return {...base,level:'ok',text:'Koruma yüksek pH’tan gelir. pH 10,5 altına inerse yeniden ayarlayın.'};
  if(a<=.75)return {...base,level:'ok',text:'Su büyük ölçüde bağlı. Bakteri, maya ve küfün çoğu üreyemez.'};
  if(a<=.88&&acid)return {...base,level:'ok',text:'Düşük su ve asit birlikte korur. Dayanıklı maya ve küf için serin depo ve sayım gerekir.'};
  if(guard)return {...base,level:'ok',text:(acid?'Asit ve sorbat birlikte korur.':'Sorbat bu pH’ta zayıftır, 4 °C depo şarttır.')+' Açılınca çabuk tüketilmelidir.'};
  return {...base,level:'warn',text:'Su serbest ve koruyucu yok. Isıl işlem ve soğuk zincir şarttır.'};
 }
 const amount=(v,unit)=>unit==='CU'?f(v,v>=100?0:1)+' CU':'%'+f(v,2)+' '+unit.slice(2);
 const rawLabel=(id,assay,kind)=>{const r=RAW[id];if(!r)return '';if(assay>0&&Math.abs(assay-r[1])>1e-9)return 'sizin lotunuz, '+amount(assay,r[2]);return kind==='dry'&&solid(id)<.9?(/_juice$/.test(id)?'':'kurutulmuş toz, ')+amount(r[1],r[2]):r[0]};
 // Share of the usual commercial strength; the dose is corrected with it.
 const e1=id=>{const r=RAW[id];return !r||id==='paprika'?null:r[2]==='CU'?r[1]:READ[id]?.[1]?READ[id][1]*r[1]/100:null}; // E1% of the usual commercial form
 const relative=(id,assay)=>RAW[id]&&assay>0?assay/RAW[id][1]:1;

 /* ---------- process per family ---------- */
 // [title, how, why, watch]. {c} pigment name, {o} carrier oil, {t} powder from 100 kg feed, {e} water removed.
 const T={
  weigh:['Tart','Bütün maddeleri 0,1 g duyarlı terazide ayrı kaplara tartın. %1’in altındakileri 0,01 g duyarlı terazide tartın.','Küçük maddelerdeki hata, rengi ve dayanımı en çok bozan hatadır.','Ham maddenin lot numarasını ve renk gücünü yazın.']};
 const FAM={
  acid:{title:'Su bazlı sıvı konsantre',equipment:'Ceketli karıştırıcılı tank, pH metre, refraktometre, 100 µm süzgeç',steps:[
    ['Asidi çöz','Sitrik asidi reçetedeki suda 25–30 °C’de tamamen çözün.<k_sorbate: Sorbatı asitten önce çözün.>< na_citrate: Sitratı da burada verin.>','Asit konsantreye doğrudan verilirse bir bölgede çöker ve ton kayar.','Berrak olmadan devam etmeyin.'],
    ['Taşıyıcıyı ekle','<glycerin:Gliserini><glucose_syrup:Glikoz şurubunu> 40–50 °C’de akışkanlaştırıp karıştırarak verin, 10 dakika karıştırın.','Taşıyıcı suyu bağlar.<!k_sorbate: Koruyucu olmadan dayanımı bu sağlar.>','Köpürtmeyin.'],
    ['Rengi ver','{c} konsantresini 40 °C altında ince akışla ekleyin, 15–20 dakika karıştırın.','Yavaş ilave topak ve koyu bölge oluşmasını önler.','Hava kaptırmayın, oksijen antosiyanini soldurur.'],
    ['Ayarla','pH’ı 2,8–3,6 arasına getirin. °Bx ve renk gücünü ölçün, güçlü çıkarsa aynı taşıyıcıyla seyreltin.','Antosiyanin en kırmızı ve en dayanıklı hâlini bu aralıkta alır.','pH metreyi iki tamponla ayarlayın.']],
   risks:[['Dipte tortu','Sert su, yüksek pH veya protein','Arıtılmış su kullanın, pH’ı düzeltip yeniden süzün'],['Ton mora kaydı','pH yükseldi','Sitrik asitle pH 3,5 altına inin'],['Maya veya gaz','Su aktivitesi yüksek kaldı','°Bx’i yükseltin, soğukta tutun, partiyi ayırın']]},
  juice:{fill:null,title:'E-kodsuz sıvı (renklendirici gıda)',equipment:'Ceketli tank, refraktometre, pH metre, plakalı pastörizatör',steps:[
    ['Şurubu hazırla','Glikoz şurubunu suyla 40–45 °C’de akışkan olana kadar karıştırın.','Meyve-sebze konsantresi zaten yoğundur. Şurup yalnız gücü ayarlar ve suyu bağlar.','Toplam çözünür katı 62 °Bx altına inmesin.'],
    ['Rengi ver','{c} konsantresini 35 °C altında ekleyin, 15–20 dakika yavaş karıştırın.','Konsantre kendi şekeriyle gelir, yavaş çözünür.','Dipte kalanı sıyırıp karıştırın.'],
    ['pH ayarla','Konsantre limon suyuyla pH 3–3,5 yapın. Tablodaki miktar başlangıçtır.','Hem kırmızı tonu hem dayanımı bu aralık korur.','Az az ekleyip ölçün.'],
    ['Pastörize et','85 °C’de 30 saniye denemesiyle başlayın, 25 °C altına hızlı soğutun.','E kodlu koruyucu yerine ısı, şeker, asit ve soğuk birlikte çalışır.','Isıdan önce ve sonra renk gücünü karşılaştırın, kayıp %5’i geçmesin.']],
   risks:[['Maya, gaz veya şişme','Su aktivitesi yüksek kaldı','°Bx ve pH’ı düzeltin, soğuk zincire alın'],['Tat baskın','Renklendirici gıda dozu yüksek','Renk gücü yüksek konsantre isteyin'],['Renk kahverengiye dönüyor','Isı ve şeker birlikte','Isıl işlemi kısaltın, 4 °C’de saklayın']]},
  beet:{fill:'100 µm süzgeçten geçirin, tam dolu koyu kaba alın, 4 °C’de saklayın.',title:'Su bazlı sıvı konsantre',equipment:'Ceketli tank, pH metre, refraktometre, soğutma',steps:[
    ['Koruyucu çözeltiyi hazırla','Potasyum sorbatı suda çözün, sonra sitratı ve sitrik asidi ekleyin. Askorbik asidi en son verin.','Sorbat asitten sonra verilirse çöker. Askorbik asit pancar rengini oksijenden korur.','Askorbik asidi hazırlayınca bekletmeyin.'],
    ['Taşıyıcıyı ekle','<glycerin:Gliserini><glucose_syrup:Glikoz şurubunu> 30 °C’de karıştırarak verin.','Su bağlanınca hem bozulma hem betanin kaybı yavaşlar.','40 °C’yi geçmeyin.'],
    ['Rengi ver','{c} konsantresini 25 °C altında ekleyin, 15 dakika karıştırın.','Betanin ısıya en duyarlı kırmızılardandır.','Demir ve bakır yüzey kullanmayın, metal rengi soldurur.'],
    ['pH ayarla','Sitrat ve sitrik asitle pH 4,8–5,2 yapın.','Betanin pH 5 civarında en kararlıdır.','535 ve 480 nm’de okuyun. 480 artıyorsa kahverengileşme başlamıştır.']],
   risks:[['Renk kahverengiye döndü','Isı, metal veya oksijen','Soğuk çalışın, askorbik asidi ve paslanmaz hattı denetleyin'],['Toprak kokusu','Ham madde','Kokusu alınmış konsantre isteyin'],['Maya','Su aktivitesi yüksek','°Bx’i yükseltin, 4 °C’de tutun']]},
  blue:{fill:'100 µm süzgeçten geçirin, tam dolu koyu kaba alın, 4 °C’de saklayın.',title:'Su bazlı sıvı konsantre',equipment:'Ceketli soğutmalı tank, düşük devirli karıştırıcı, pH metre, 100 µm süzgeç',steps:[
    ['Şurubu hazırla','{y} suyla 30–35 °C’de karıştırın.{z} Sitratı ve sorbatı çözün, sitrik asidi en son verin, 25 °C’ye soğutun.','Yoğun şurup mavi proteini ısıya karşı destekler ve suyu bağlar. Renge katkısı yoktur.','Renk girmeden sıcaklığın 25 °C olduğunu ölçün.'],
    ['Tozu üç parçada ver','{c} tozunu üç eşit parçada, her parçada 10–15 dakika karıştırarak ekleyin.','Tek seferde verilen toz dışı jelleşen topak yapar.','Yüksek devir protein köpürtür ve rengi düşürür.'],
    ['Dinlendir','30 dakika yavaş karıştırın, köpüğü indirin.','Protein tam açılınca renk gücü yerine oturur.','30 °C’yi geçmeyin.'],
    ['pH ayarla','pH 5,5–6,2 olmalı. Gerekirse çok az sitratla düzeltin.','Mavi pH 4,5 altında çöker, 7 üstünde solar.','618 nm’de renk gücünü okuyun.']],
   risks:[['Mavi griye dönüyor','Isı veya asit proteini bozdu','30 °C altında kalın, pH’ı 5,5 üstünde tutun'],['Topak ve jel','Toz tek seferde verildi','Üç parçada verin, topağı süzgeçte ezmeyin'],['Bozulma, koku veya gaz','Protein mikrop için besindir. Sorbat pH 5,5 üstünde zayıf kalır','Temiz hammadde, 4 °C ve mikrobiyoloji']]},
  saff:{fill:'10 µm filtreden geçirin, tam dolu koyu kaba alın, serin depoda tutun.',title:'Su bazlı sıvı konsantre',equipment:'Ceketli tank, pH metre, 10 µm filtre',steps:[
    ['Asidi çöz','Sitrat ve sitrik asidi suda çözün.','Sarı ton pH 4–6’da sabittir.','Berrak olmalı.'],
    ['Rengi çöz','{c} tozunu 35–40 °C’de üç parçada ekleyin, 20 dakika karıştırın.','Toz az suda bal gibi kıvamlanır, parçalı ilave topağı önler.','Çözünmeyen kısmı süzün, ezmeyin.'],
    ['Taşıyıcıyı ekle','Gliserini 40 °C’de verin, 15 dakika karıştırın.','Gliserin suyu bağlar ve soğukta akışı korur.','Hava kaptırmayın.'],
    ['Ayarla','pH 4–5 yapın, 403 nm’de renk gücünü okuyun.','Lotlar arasında güç farkı olur, her parti ayarlanır.','Güçlü lotu gliserinle seyreltin.']],
   risks:[['Dipte tortu','Protein veya çözünmemiş toz','10 µm filtreden geçirin'],['Koyu kahve ton','Uzun ısı','45 °C üstüne çıkmayın'],['Kıvam çok yüksek','Renk yükü fazla','Gücü bir kademe düşürün']]},
  lye:{fill:'10 µm filtreden geçirin, plastik veya paslanmaz, sıkı kapaklı kaba alın. Alüminyum kullanmayın.',title:'Su bazlı alkali konsantre',equipment:'Paslanmaz kapalı tank, pH metre (alkali elektrot), 10 µm filtre',steps:[
    ['Alkaliyi çöz','Potasyum hidroksiti suyun onda birinde ayrı kapta çözüp soğutun, sonra kalan 50 °C suya yavaşça verin.','Renk yalnız alkali suda çözünür, asitte çöker.','Potasyum hidroksit cildi ve gözü yakar. Gözlük, eldiven kullanın. Alkaliyi suya ekleyin, tersini yapmayın.'],
    ['Rengi çöz','{c} tozunu üç parçada verin, 50–55 °C’de 30–45 dakika karıştırın.','Asit hâlindeki renk, potasyum tuzuna döndükçe çözünür.','Damla testinde tane kalmamalı.'],
    ['pH ayarla','pH 11–12,5 yapın. Düşükse çok az alkali çözeltisi ekleyin.','Bu pH’ta renk çözünür kalır, maya ve küf çoğalamaz. Bu yüzden koruyucu yoktur.','Alüminyum kap kullanmayın.'],
    ['Taşıyıcıyı ekle','<mpg:Propilen glikolü><glycerin:Gliserini> ekleyin, 15 dakika karıştırın, 30 °C’ye soğutun.','Soğukta kristalleşmeyi azaltır.','482 nm’de renk gücünü okuyun.']],
   risks:[['Asitli üründe çökme','Renk düşük pH’ta çözünmez','Aside dayanıklı ticari form veya başka pigment seçin'],['pH düştü, dipte turuncu tortu','Havadan karbondioksit aldı','Kabı kapalı tutun, pH’ı yükseltip ısıtın'],['Cilt yanığı','Yakıcı alkali','Kişisel koruyucu ve göz duşu']]},
  greenLye:{fill:'10 µm filtreden geçirin, plastik veya paslanmaz, sıkı kapaklı kaba alın. Alüminyum kullanmayın.',title:'Su bazlı alkali konsantre',equipment:'Paslanmaz kapalı tank, güçlü karıştırıcı, pH metre, 10 µm filtre',steps:[
    ['Alkaliyi çöz','Potasyum hidroksiti suda çözün, 40 °C’de tutun.','Yeşil tuz hafif alkali suda berrak açılır.','Gözlük ve eldiven kullanın.'],
    ['Rengi dört parçada ver','{c} tozunu dört parçada, her parçada 10 dakika karıştırarak ekleyin.','Karışım önce koyulaşır, sonra incelir. Tek seferde verilirse taşlaşır.','Koyulaşınca karıştırmayı durdurmayın.'],
    ['Taşıyıcıyı ekle','<mpg:Propilen glikolü><glycerin:Gliserini> verin.<ps80: Polisorbatı 50 °C’de en son ekleyin.>','Soğukta jelleşmeyi önler.','Köpürtmeyin.'],
    ['Ayarla','pH 9,5–10,7 olmalı. 405 ve 630 nm’de okuyun.','İki tepe oranı, yeşilin bozulup bozulmadığını gösterir.','Serbest bakırı hammadde belgesinden denetleyin.']],
   risks:[['Asitli üründe çökme','pH 5 altında klorofilin çözünmez','Polisorbatlı seçeneği 7 gün deneyin veya aspir ve spirulina karışımına geçin'],['Jelleşme','Toz hızlı verildi','40 °C’de karıştırmayı sürdürün'],['Köpük','Yüksek devir','Devri düşürüp dinlendirin']]},
  carmineLye:{fill:'10 µm filtreden geçirin, plastik veya paslanmaz, sıkı kapaklı kaba alın. Alüminyum kullanmayın.',title:'Su bazlı alkali konsantre',equipment:'Paslanmaz kapalı tank, pH metre, 10 µm filtre',steps:[
    ['Alkaliyi çöz','Potasyum hidroksiti suyun onda birinde çözüp soğutun, kalan suya verin.','Karmin yalnız alkali suda çözünür.','Gözlük ve eldiven kullanın.'],
    ['Rengi çöz','{c} tozunu 50–60 °C’de üç parçada verin, 30 dakika karıştırın, pH’ı 10–11 yapın.','Çözünürlük pH ile artar.','Damla testinde tane kalmamalı.'],
    ['Taşıyıcıyı ekle','<glycerin:Gliserini><mpg+glycerin: ve ><mpg:propilen glikolü> ekleyin, 15 dakika karıştırın.','Suyu bağlar, kıvamı düzenler.','Hava kaptırmayın.'],
    ['Ayarla','Renk gücünü 518 veya 494 nm’de yönteminize göre okuyun, taşıyıcıyla seyreltin.','Karmin lotları arasında güç farkı büyüktür.','pH 10 altına düşerse kullanmayın.']],
   risks:[['Asitli üründe çökme','pH 4 altında karmin çöker','Aside dayanıklı karminik asit formu isteyin'],['Alerji','Böcek proteini','Etikette E120 beyanı ve alerji uyarısı'],['Ton mora kaydı','pH çok yüksek','pH 10–11 arasında kalın']]},
  carmineWs:{fill:'50 µm süzgeçten geçirin, tam dolu koyu kaba alın, 30 °C altında doldurun.',title:'Su bazlı sıvı konsantre',equipment:'Ceketli karıştırıcılı tank, pH metre, 50 µm süzgeç',steps:[
    ['Çözeltiyi hazırla','Suyu 50 °C yapın, sitrik asidi çözün, propilen glikolü ekleyip 5 dakika karıştırın.','Az miktarda asit, karminin amonyak kokusunu ve pH’ını düzenler. Glikol soğukta çökmeyi önler.','Berrak olmadan devam etmeyin.'],
    ['Rengi çöz','{c} tozunu dört parçada verin, her parçada 10 dakika karıştırın.','Tek seferde verilen toz dışı ıslanmış topak yapar.','Tozutmayın, maske takın. Karmin proteini alerji yapabilir.'],
    ['Olgunlaştır','50 °C’de 20 dakika daha karıştırın, sonra 30 °C altına soğutun.','Son taneler bu sürede çözünür.','Süzgeç kâğıdında nokta kalmamalı.'],
    ['Ayarla','pH’ı ölçün, 6,5–8,0 arasında tutun. Renk gücünü 494 nm’de seyreltik asitte okuyun, güçlüyse aynı çözücüyle seyreltin.','pH 5 altında karmin çökmeye başlar.','pH 6,5 altındaysa asidi bir sonraki partide azaltın.']],
   risks:[['Dipte kırmızı tortu','Ham madde suda çözünen tip değil veya pH düşük','Tedarikçiden suda çözünen (WS) tip isteyin, pH’ı denetleyin'],['Asitli üründe çökme','pH 4 altında karmin çöker','Aside dayanıklı karminik asit formu isteyin'],['Alerji','Böcek proteini','Etikette E120 beyanı ve alerji uyarısı']]},
  cwd:{fill:null,title:'Su bazlı sıvı dispersiyon',equipment:'Rotor-stator, homojenizatör, 50 µm süzgeç',steps:[
    ['Suyu hazırla','<k_sorbate:Sorbatı suda çözün, sonra sitrik asidi ekleyin.><!k_sorbate:Gliserini suyla 40 °C’de karıştırın, sitrik asidi çözün.>','<k_sorbate:Sorbat asitten önce çözülmezse çöker.><!k_sorbate:Gliserin suyu bağlar, koruyucu gerekmez.>','Klorsuz su kullanın, klor karoteni soldurur.'],
    ['Tozu aç','{c} tozunu 40–45 °C’de yüksek devirle üç parçada verin, 20 dakika karıştırın.','Tozun içindeki nişasta veya gam açılınca karoten çok ince dağılır.','Topak kalırsa 10 dakika daha karıştırın.'],
    ['Homojenize et','50–100 bar, bir geçiş.','Ticari dispersiyon zaten incedir. Yüksek basınç tonu sarartır.','Basınçtan önce ve sonra rengi karşılaştırın.'],
    ['Soğut','25 °C altına inin, 50 µm süzün, azotla doldurun.','Oksijen karotenin en büyük düşmanıdır.','455 nm’de renk gücünü okuyun.']],
   risks:[['Şişe boynunda halka','Damlacık iri','Basıncı 100 bara çıkarın, bir geçiş daha'],['Ton sarardı','Fazla basınç veya ısı','Basıncı düşürün'],['Küf','pH 4,5 üstünde sorbat zayıf','pH 3,5–4 arasında tutun']]},
  ps:{title:'Suda berrak çözündürülmüş renk',equipment:'Ceketli tank (90 °C), çapa karıştırıcı, azot, 100 µm süzgeç',steps:[
    ['Polisorbatı ısıt','Polisorbat 80’i azot altında 75–80 °C yapın.','Kristal renk soğuk polisorbatta çözünmez.','90 °C üstüne çıkmayın, sabunsu koku başlar.'],
    ['Rengi iki parçada çöz','{c} tozunu iki parçada verin. Her parçada 10 dakika, toplam 25–30 dakika karıştırın.','Polisorbat, rengi göz görmeyecek kadar küçük kürelere hapseder. Oran renk başına yaklaşık 11 kattır.','Cam üstünde bir damla ışığa karşı berrak olmalı. Tane varsa süreyi uzatın.'],
    ['Seyrelt ve koru','50 °C’ye soğutun, <mpg:propilen glikolü ve >tokoferolü ekleyin, 15 dakika karıştırın.','<mpg:Propilen glikol kıvamı düşürür, dozlamayı kolaylaştırır.><!mpg:Sıcakken eklenen tokoferol eşit dağılır.>','Su eklemeyin, jel yapar.'],
    ['Kontrol et','1 g ürünü 1 litre suya damlatın. Hemen ve 24 saat sonra berrak kalmalı.','Bulanıyorsa polisorbat azdır veya kristal kalmıştır.','426 nm’de renk gücünü okuyun.']],
   risks:[['Seyreltince bulanma veya sarı tortu','Kristal kaldı veya polisorbat az','80 °C’de yeniden çözün, oranı artırın'],['Sabunsu tat','Dozda polisorbat fazla','Daha güçlü kademeyi seçip dozu düşürün'],['Işıkta solma','Kurkumin ışığa duyarlı','Koyu ambalaj, şeffaf şişede başka sarı']]},
  psGly:{title:'Suda berrak çözündürülmüş renk',equipment:'Ceketli tank (90 °C), çapa karıştırıcı, 100 µm süzgeç',steps:[
    ['Rengi polisorbatta çöz','Polisorbat 80’i 75–80 °C yapın, {c} tozunu iki parçada verin, 30 dakika karıştırın.','Renk önce susuz fazda tam çözünmeli.','Damla berrak olmadan devam etmeyin.'],
    ['Gliserini ver','Tokoferolü ekleyin, 60 °C’de gliserini ince akışla verin.','Gliserin, su eklenirken oluşacak jeli yumuşatır.','Yavaş karıştırın.'],
    ['Suyu damla damla ver','50–60 °C suyu 20–30 dakikada ekleyin. Önce koyulaşır, sonra incelir.','Ani su, bulanık ve kararsız karışım yapar.','Koyulaşınca durmayın, yavaşlayın.'],
    ['Kontrol et','1 g ürünü 1 litre suya damlatın, 24 saat izleyin. 4 °C’de bir şişe bekletin.','Az polisorbat soğukta kristal bırakabilir.','426 nm’de renk gücünü okuyun.']],
   risks:[['Soğukta bulanma','Polisorbat/renk oranı düşük','Oranı artırın veya propilen glikollü sisteme geçin'],['Jel kaldı','Su hızlı verildi','60 °C’de yavaş karıştırıp bekleyin'],['Küf','Su var','Su aktivitesini ölçün, soğukta tutun']]},
  psOil:{title:'Suda açılan berrağa yakın renk',equipment:'Ceketli tank, çapa karıştırıcı, azot',steps:[
    ['Polisorbatı ılıt','Polisorbat 80’i 40–45 °C yapın. Güçlü kademede 60 °C.','Yağlı ekstrakt ılıkta akışkanlaşır.','Kuru kap kullanın.'],
    ['Rengi ver','{c} ekstraktını önceden 40 °C’ye ısıtıp karıştırın, polisorbata ince akışla verin, 25 dakika karıştırın.','Yağ, polisorbatın içinde çözünür.','Karışım tek faz ve parlak olmalı.'],
    ['Seyrelt ve koru','Tokoferolü ekleyin<glycerin:, gliserini verin><mpg:, propilen glikolü verin>, 15 dakika karıştırın.','<glycerin|mpg:Kıvamı düşürür, dozlamayı kolaylaştırır.><!glycerin|mpg:Tokoferol rengin yağla birlikte acımasını geciktirir.>','Faz ayrılırsa polisorbatı %5 artırın.'],
    ['Kontrol et','1 g ürünü 1 litre suya damlatın. 1 saatte yağ halkası olmamalı.','Halka, polisorbatın az olduğunu gösterir.','Tam berraklık gerekiyorsa bulanıklığı ölçün.']],
   risks:[['Üstte yağ halkası','Polisorbat/ekstrakt oranı düşük','Oranı artırın'],['Renk solması','Oksijen','Azot ve tokoferol, koyu kap'],['Tat','Polisorbat fazla','Dozu düşürün, gam arabikli emülsiyonu deneyin']]},
  oil:{fill:null,title:'Yağ bazlı çözelti',equipment:'Azotlu ceketli tank, karıştırıcı, 100 µm süzgeç',steps:[
    ['Ham maddeyi uyandır','{c} bidonunu 45–50 °C’ye ısıtıp dibine kadar karıştırın.','Öğütülmüş veya yoğun form depoda çöker. Karıştırılmadan alınan renk her partide farklı çıkar.','Su damlası girmesin.'],
    ['Yağı hazırla','{o} yarısını azot altında 45–50 °C yapın, tokoferolü<rosemary: ve biberiye ekstraktını> ekleyin.','Antioksidan renk girmeden önce yağda olmalı.','60 °C’yi geçmeyin.'],
    ['Rengi ver','Rengi ince akışla verin, 30 dakika karıştırın. Kalan yağı ekleyip 10 dakika daha karıştırın.','Basamaklı seyreltme eşit güç verir.','Beyaz kâğıda bir damla damlatın, tane olmamalı.'],
    ['Ayarla','Renk gücünü ölçün, güçlü partiyi yağla seyreltin. 30 °C’ye soğutup azotla doldurun.','Müşteri gramla değil renk gücüyle satın alır.','4 °C’de bir şişe bekletin, kristal arayın.']],
   risks:[['Dipte çökme','Kristal renk iri veya karıştırılmamış','Yeniden öğütün, kullanmadan karıştırın'],['Boya veya balık kokusu','Oksidasyon','Taze yağ, antioksidan ve azot'],['Sulu üründe yüzme','Yağ suya karışmaz','Emülsiyon veya polisorbatlı seçeneği kullanın']]},
  oilFine:{fill:null,title:'Yağ bazlı süspansiyon',equipment:'Azotlu ceketli tank, rotor-stator, 100 µm süzgeç, ezme ölçeri',steps:[
    ['Ham maddeyi uyandır','{c} bidonunu 45–50 °C’ye ısıtıp dibine kadar karıştırın.','Renk, yağda yüzen çok ince kristaldir ve depoda çöker. Karıştırılmadan alınırsa her parti farklı çıkar.','Ezme ölçeriyle bakın. 10 µm üstünde tane varsa bilyalı değirmenden bir geçiş verin.'],
    ['Yağı hazırla','{o} yarısını azot altında 45–50 °C yapın, tokoferolü ekleyin.','Antioksidan renk girmeden önce yağda olmalı.','60 °C’yi geçmeyin, kristal kısmen erir ve soğuyunca irileşir.'],
    ['Rengi dağıt','Rengi ince akışla verin, rotor-statorla 10 dakika dağıtın. Kalan yağı ekleyip 15 dakika yavaş karıştırın.','Kristal çözünmez, eşit dağıtılır. Basamaklı seyreltme eşit güç verir.','Hava kaptırmayın, oksijen karoteni soldurur.'],
    ['Ayarla','Renk gücünü ölçün, güçlü partiyi yağla seyreltin. 30 °C’ye soğutup karıştırarak azotla doldurun.','Müşteri gramla değil renk gücüyle satın alır.','Etikete “kullanmadan önce çalkalayın” yazın. 4 °C’de bir şişe bekletin.']],
   risks:[['Dipte çökme','Kristal iri veya karıştırılmamış','Değirmenden bir geçiş verin, kullanmadan karıştırın'],['Ton soldu','Oksijen veya ışık','Azot, tokoferol ve koyu dolu kap'],['Sulu üründe yüzme','Yağ suya karışmaz','Emülsiyon veya suda dağılan (CWD) formu kullanın']]},
  mill:{fill:null,title:'Öğütülmüş yağ dispersiyonu',equipment:'Kuru tank, rotor-stator, sepetli bilyalı değirmen, soğutucu (chiller), ezme ölçeri',steps:[
    ['Kuruluğu doğrula','{c} tozunun nemini ölçün, %5 altında olsun. Kap, değirmen ve bilye tamamen kuru olmalı.','Su, tozu yağ içinde yapıştırır ve dibe indirir.','Nemli tozu 40 °C’de vakumda kurutun.'],
    ['Emülgatörü çöz','<mdg:Mono ve digliseridi><lecithin_sf:Lesitini> tokoferol ve yağın onda biriyle 55–60 °C’de çözün, ana yağa verin, 30 °C’ye soğutun.','Emülgatör tanenin yüzeyini sarar, çökmeyi ve kıvamı düşürür.','Soğuk yağda pul bırakırsa yeniden ısıtın.'],
    ['Ön dağıt','Tozu rotor-statorla 15 dakikada yedirin.','Topaklı giriş değirmenin eleğini tıkar.','Hava kaptırmayın.'],
    ['Değirmende öğüt','2 mm bilyeyle, ürün 20–25 °C’de kalacak şekilde 2–4 saat öğütün. Her 30 dakikada tane boyu ölçün.','Renk gücü ince taneden gelir. Dil 20 µm üstünü kum gibi hisseder.','Hedef 5 µm altı. En fazla 10 µm. 30 °C’yi geçerse durup soğutun.'],
    ['Hava al ve doldur','Vakumda 15 dakika hava alın, bilyeyi ayırın, 100 µm süzün, koyu kaba doldurun.','Hava hem dozu hem rengi bozar.','Kullanmadan önce karıştırın notunu etikete yazın.']],
   risks:[['Kumlu his veya benek','Tane iri','Süreyi uzatın, bilye doluluğunu artırın'],['Dipte sert tortu','Nem veya az emülgatör','Nemi düşürün, emülgatörü 0,2 puan artırın'],['Renk öğütürken soldu','Değirmen ısındı','Soğutucuyu düşürün, devri azaltın']]},
  wo:{fill:null,title:'Yağda dağılan W/O emülsiyon',equipment:'İki ceketli tank, rotor-stator, yüksek basınçlı homojenizatör, soğutucu',steps:[
    ['Yağ fazını hazırla','Yağı 45–50 °C yapın, PGPR’yi<lecithin_sf:, lesitini> ve tokoferolü tam çözün, 25 °C’ye soğutun.','PGPR suyu yağ içinde küçük damla hâlinde tutar.','Bulanık kalırsa renge geçmeyin.'],
    ['Sulu rengi hazırla','{c}<glycerin: ile gliserini><water:, suyu><sucrose:, şekeri><ascorbic:, askorbik asidi><koh:, potasyum hidroksiti><citric:, sitrik asidi> 30 °C altında karıştırın, 100 µm süzün.','Pürüzsüz sulu faz küçük damlacık demektir.','Sulu faz toplamın %45’ini geçmesin, emülsiyon ters döner.'],
    ['Sulu fazı yağa ver','Yağ hızlı dönerken rengi 15 dakikada ince akışla verin, rotor-statorla 20 dakika karıştırın.','Ters sırada eklerseniz emülsiyon ters döner.','Hep rengi yağa ekleyin.'],
    ['Dinlendir ve homojenize et','Birkaç saat dinlendirip havasını alın. 100–200 bar, iki geçiş, ürün 30 °C altında.','Küçük damlacık daha parlak ve kararlı renk verir.','İki geçiş arasında soğutun.'],
    ['Tipi doğrula','Bir damlayı suya bırakın, dağılmamalı. 3000 g 10 dakika santrifüjde altta renkli su olmamalı.','Dağılıyorsa emülsiyon ters dönmüştür.','40 °C’de 7 gün şahit bekletin.']],
   risks:[['Altta renkli su','Damlacık iri','İkinci ve üçüncü geçiş, basıncı 200 bara çıkarın'],['Ters dönme','Sulu faz fazla veya yanlış sıra','Gücü bir kademe düşürün'],['Mevzuat sınırı','PGPR payı %5’i geçti','Miktarı düşürün, kategori sınırını doğrulayın']]},
  gly:{title:'Suda dağılan O/W emülsiyon',equipment:'İki ceketli tank, rotor-stator, yüksek basınçlı homojenizatör',steps:[
    ['Gliserin fazını hazırla','Sukroz esterini gliserin ve suda 75–80 °C’de tam çözün, 55 °C’ye soğutun.','Gliserin hem dış faz hem koruyucudur. Serbest su çok azdır.','Topak kalırsa 80 °C’de bekletin.'],
    ['Yağ fazını hazırla','{c}, MCT yağı, lesitin ve tokoferolü 50–55 °C’de tek faz olana kadar karıştırın.','İki faz aynı sıcaklıkta birleşmeli.','Kristal renk ise önceden öğütülmüş form kullanın.'],
    ['Ön emülsiyon','Yağı gliserin fazına 15 dakikada ince akışla verin, rotor-statorla 15 dakika karıştırın.','Yoğun gliserin damlayı parçalar.','Üstte yağ kalmamalı.'],
    ['Homojenize et','200 bar, iki geçiş, ürün 50 °C altında. 25 °C’ye soğutup süzün.','Damlacık küçüldükçe halka azalır.','%1 suda 24 saat halka ve çökme arayın.']],
   risks:[['Şişe boynunda halka','Damlacık iri','Basıncı veya geçişi artırın'],['Asitli üründe kesilme','Sukroz ester pH 4 altında zayıflar','Gam arabikli seçeneğe geçin'],['Kıvam yüksek','Yağ fazı fazla','Gücü bir kademe düşürün']]},
  gum:{title:'Suda dağılan O/W emülsiyon',equipment:'Hidrasyon tankı, rotor-stator, yüksek basınçlı homojenizatör',steps:[
    ['Gamı ıslat','Suyu 40–50 °C yapın<k_sorbate:, sorbatı çözün>.<na_citrate: Sitratı çözün.> <gum_arabic:Gam arabiği><gum_arabic+osa_starch: ve ><osa_starch:OSA nişastasını> serpip 45 dakika karıştırın, köpüğü indirin.<citric: Sitrik asidi sorbat çözündükten sonra verin.><glucose_syrup: Glikoz şurubunu en son ekleyin.>','Tam ıslanmazsa damlacığı saramaz.','Topak kalmasın.'],
    ['Yağ fazını hazırla','{c}, MCT yağı ve tokoferolü 50 °C’de tek faz yapın.','Kristal kalan renk emülsiyonda benek yapar.','Gerekirse süzün.'],
    ['Ön emülsiyon','Yağ fazını ince akışla verin, 5–10 dakika yüksek devir.','Homojenizatöre eşit karışım gider.','Üstte yağ halkası kalmamalı.'],
    ['Homojenize et','200–300 bar, iki geçiş.<citric: Sitrik asidi en son verin, pH 3,5–4,2 olsun.><na_citrate: Asit vermeyin, pH 6–7 arasında kalsın. 72–75 °C’de 15 saniye tutup hemen 4 °C’ye soğutun.>','Damlacık küçülünce halka ve çökme azalır.','50 °C’yi geçerse soğutun.']],
   risks:[['Şişe boynunda renk halkası','Damlacık iri veya yoğunluk farkı','Basınç ve geçişi artırın'],['Kıvamın aşırı artması','Emülgatör fazla','Gamı %2 basamakla azaltın'],['Bulanıklık','Emülsiyon doğal olarak bulanıktır','Berrak ürün için polisorbatlı seçeneği kullanın']]}
 };
 const DRYER=[['Duvara yapışma','Şekerli konsantre veya yüksek çıkış','Maltodekstrin DE 10’a geçin, taşıyıcı oranını artırın, çıkışı 5 °C düşürün'],['Toz nemli ve topaklı','Çıkış düşük veya ortam nemli','Besleme hızını azaltın, tozu kuru havada toplayın'],['Nozul tıkanması','Topak veya kristal','120 µm elek, beslemeyi sürekli karıştırın'],['Toz patlaması','Havada ince toz ve kıvılcım','Topraklama, toz emiş ve yetkili risk değerlendirmesi']];
 const collect=['Topla ve paketle','Siklondan kuru havada alın, 250 µm eleyin, nem bariyerli torbaya doldurun. Nem %3–5 olsun.','Toz havadan nem çekip taşlaşır.','Soğumadan torbanın ağzını kapatmayın, terler.'];
 FAM.spray={fill:null,title:'Sprey kurutma besleme çözeltisi',cleanTitle:'E-kodsuz sprey kurutma besleme çözeltisi',equipment:'Çözme tankı, 120 µm elek, kolon tipi sprey kurutucu, siklon',steps:[
   ['Taşıyıcıyı çöz','Suyu 60–70 °C yapın, taşıyıcıyı karıştırarak serpin, 20–30 dakikada tam çözün. Sonra 25–30 °C’ye soğutun.','Sıcak suda topaksız açılır. Renk gelmeden soğutulmazsa baştan kayıp olur.','Topak nozulu tıkar.'],
   ['Rengi ekle','{c} konsantresini 30 °C altında ekleyin, 15 dakika karıştırın, 120 µm elekten geçirin.','Kurutucudan önceki her ısı rengi eksiltir.','pH, sıcaklık, kuru madde ve viskoziteyi yazın. Kuru madde %{s} olmalı.'],
   ['Kurut','Giriş 150–165 °C, çıkış 80–90 °C. Nozullu kurutucuda 15–22 bar ile başlayın. 100 kg beslemeden teorik {t} kg toz çıkar, {e} kg su uçar.','Çıkış sıcaklığını besleme hızı belirler, tozun nemini de o ayarlar.','Beklenen toplama %80–90. Duvara yapışıyorsa çıkışı düşürün.'],collect],risks:DRYER};
 FAM.sprayCold={...FAM.spray,steps:[['Taşıyıcıyı çöz','Suyu 40 °C yapın, taşıyıcıyı serpin, 20 dakikada çözün, 20–25 °C’ye soğutun.','Trehaloz mavi proteinin çevresinde camsı bir kalkan kurar.','Renk girmeden sıcaklığı ölçün.'],['Rengi üç parçada ver','{c} tozunu üç parçada, yavaş karıştırarak 30 dakikada açın. <spirulina_acid:pH 3,2–4,2 olsun.><!spirulina_acid:pH 5,5–6,5 olsun.>','Hızlı karıştırma köpük yapar ve proteini bozar.','Kuru madde %{s}, sıcaklık 25 °C altında olmalı.'],['Kurut','Giriş 120–140 °C, çıkış 55–65 °C. 100 kg beslemeden teorik {t} kg toz çıkar, {e} kg su uçar.','Mavi 65 °C üstünde hızla solar. Düşük çıkış, yavaş besleme demektir.','Önce ve sonra 618 nm okuyun, kayıp %10’u geçmesin.'],collect],risks:[['Mavi griye döndü','Çıkış sıcaklığı yüksek','Çıkışı 60 °C altına indirin'],...DRYER.slice(1)]};
 FAM.sprayLye={...FAM.spray,steps:[['Alkaliyi ve rengi çöz','Potasyum hidroksiti suyun bir kısmında çözün. {c} tozunu 50 °C’de üç parçada verin, 30 dakika karıştırın, pH 9,5–11.','Renk yalnız alkali suda çözünür. Çözünmeden kurutulursa toz suda açılmaz.','Gözlük ve eldiven kullanın. Damla testinde tane kalmamalı.'],['Taşıyıcıyı ekle','Maltodekstrini kalan 60 °C suda çözüp renge verin, 20 dakika karıştırın, 120 µm süzün.','Taşıyıcı gücü ayarlar ve yapışmayı önler.','Kuru madde %{s} olmalı.'],['Kurut','Giriş 160–175 °C, çıkış 80–90 °C. 100 kg beslemeden teorik {t} kg toz çıkar, {e} kg su uçar.','Bu renk ısıya dayanır, çıkış nemi belirler.','Alkali tozdur, maske ve emiş kullanın.'],collect],risks:[['Toz suda çökelti bırakıyor','Renk tam çözünmeden kurutuldu','pH’ı yükseltip yeniden çözün'],...DRYER]};
 FAM.sprayOil={...FAM.spray,equipment:'Hidrasyon tankı, rotor-stator, yüksek basınçlı homojenizatör, kolon tipi sprey kurutucu',steps:[['Duvar maddesini ıslat','<osa_starch:OSA nişastasını><gum_arabic:gam arabiği><md18|md10: ve maltodekstrini> 50–60 °C suda 45 dakika karıştırın.','Duvar maddesi tam açılmazsa yağı saramaz, toz yüzeyinde yağ kalır.','Köpüğü indirin.'],['Emülsiyon yap','{c} ile tokoferolü 50–55 °C’de karıştırıp sulu faza ince akışla verin, rotor-stator 10 dakika. 200–300 bar, iki geçiş.','Küçük damla hem rengi korur hem tozun suda açılmasını sağlar.','Üstte yağ halkası varken kurutmayın. Kuru madde %{s} olmalı.'],['Kurut','Giriş 160–180 °C, çıkış 80–90 °C. 100 kg beslemeden teorik {t} kg toz çıkar, {e} kg su uçar.','Hızlı kabuk oluşumu yağı içeride tutar.','Yüzey yağını ölçün, %2 altı iyidir.'],collect],risks:[['Toz yağlı ve topaklı','Emülsiyon iri veya duvar maddesi az','Basıncı artırın, taşıyıcı oranını yükseltin'],...DRYER]};
 FAM.dry={fill:null,title:'Toz paçal (kuru karışım)',cleanTitle:'E-kodsuz toz paçal (kuru karışım)',equipment:'500 µm elek, V veya şerit karıştırıcı, toz emiş',steps:[
   ['Ön karışım yap','{c} tozunu eşit ağırlıkta taşıyıcıyla karıştırıp 500 µm elekten geçirin.','Güçlü renk az miktardadır, tek seferde eşit dağılmaz.','Toz maskesi ve emiş kullanın.'],
   ['Basamaklı karıştır','Kalan taşıyıcıyı her seferinde iki katına çıkararak ekleyin, her adımda 5 dakika karıştırın.','Geometrik seyreltme eşit renk verir.','Karıştırıcıyı %50–70 doldurun.'],
   ['Akış maddesini ver ve kontrol et','<silica:Silikayı><rice_flour:Pirinç ununu> son 3 dakikada ekleyin. Üst, orta ve alttan numune alın.','Fazla karıştırmak akış etkisini düşürür.','Üç numunenin renk farkı ΔE 1 altında olmalı.'],
   ['Paketle','Metal dedektöründen geçirip nem bariyerli torbaya alın.','Toz nem çekince taşlaşır.','Oda nemini %50 altında tutun.']],risks:[['Benekli renk','Ön karışım yapılmadı','Eleyip yeniden basamaklı karıştırın'],['Topaklanma','Nem','Ortam nemini %50 altına indirin'],['Torbada ayrışma','Taşıyıcının tane boyu çok farklı','Renk tozuna yakın tane boyunda taşıyıcı seçin']]};
 FAM.plate={fill:null,title:'Toz taşıyıcıya emdirilmiş renk',equipment:'Şerit karıştırıcı, ısıtmalı kap, sprey nozulu, 1 mm elek',steps:[
   ['Renkli yağı hazırla','{c}, ayçiçek yağı ve tokoferolü 45–50 °C’de tek faz olana kadar karıştırın.','Ilık yağ ince püskürür ve taneyi eşit sarar.','Kristal veya topak kalmasın.'],
   ['Taşıyıcıya püskürt','Taşıyıcıyı karıştırıcıda döndürürken renkli yağı 5–10 dakikada ince püskürtün, 15 dakika daha karıştırın.','Renk, tane yüzeyine yapışır. Bu yüzden çeşnide eşit dağılır.','Dökmeyin, topak yapar.'],
   ['Akıcılığı ayarla','Silikayı verip 3 dakika karıştırın, 1 mm elekten geçirin.','Silika yüzeydeki yağı bağlar.','Avuçta sıkınca topak kalıyorsa yağ fazladır.'],
   ['Paketle','Işık geçirmez, oksijen bariyerli torbaya alın.','Yüzeydeki renk oksijene açıktır.','Raf ömrünü üç ayda bir renk ölçerek izleyin.']],risks:[['Topaklanma','Yağ yükü fazla','Gücü bir kademe düşürün veya silikayı %3’e çıkarın'],['Solma','Yüzey oksijene açık','Bariyerli ambalaj, tokoferol, küçük torba'],['Yağ sızması','Taşıyıcı az emiyor','Maltodekstrinli seçeneğe geçin']]};
 FAM.beetJuice={...FAM.juice,steps:[FAM.juice.steps[0],['Rengi ver','{c} konsantresini 25 °C altında ekleyin, 15 dakika yavaş karıştırın.','Betanin ısıya en duyarlı kırmızılardandır.','Demir ve bakır yüzey kullanmayın.'],['pH ayarla','Konsantre limon suyuyla pH 4,5–5 yapın.','Pancar rengi pH 5 civarında en kararlıdır, daha asitli yapmak rengi yıpratır.','535 ve 480 nm’de okuyun.'],['Soğuk koru','Pastörize hammadde alın, hattı 85 °C suyla sıhhileştirin, temiz doldurup 4 °C’ye indirin.','Bu renk uzun ısı görürse kahverengiye döner.','Açılınca kısa sürede tüketin.']]};
 FAM.saffSyrup={...FAM.saff,title:'E-kodsuz sıvı (renklendirici gıda)',steps:[['Şurubu hazırla','Glikoz şurubunu suyla 40–45 °C’de karıştırın.','Şurup suyu bağlar, koruyucu yerine çalışır.','Toplam çözünür katı 65 °Bx üstünde olsun.'],['Rengi çöz','{c} tozunu 40 °C’de üç parçada ekleyin, 25 dakika karıştırın.','Kıvamlı şurupta toz yavaş açılır.','Topağı ezmeyin, süzün.'],['pH ayarla','Limon suyu konsantresiyle pH 4–5 yapın.','Sarı ton bu aralıkta sabittir.','Az az ekleyin.'],['Pastörize et','85 °C’de 30 saniye denemesiyle başlayın, hemen soğutun.','E kodlu koruyucu yoktur.','403 nm’de kaybı ölçün.']]};
 FAM.woCold={...FAM.wo,steps:FAM.wo.steps.map((s,i)=>i===1?['Mavi çözeltiyi hazırla','Kristal şekeri suda çözüp 25 °C’ye soğutun. {c} tozunu üç parçada yavaş karıştırarak verin.','Şeker mavi proteini destekler.','30 °C’yi geçmeyin.']:i===3?['Homojenize et','100 bar, iki geçiş. Ürün 28 °C altında kalsın, geçişler arasında soğutun.','Yüksek basınç ürünü ısıtır, mavi ısıda solar.','618 nm’de güç kaybını izleyin.']:s)};
 FAM.woLye={...FAM.wo,steps:FAM.wo.steps.map((s,i)=>i===1?['Alkali renk çözeltisini hazırla','Potasyum hidroksiti suda çözün. {c} tozunu 50 °C’de üç parçada çözün, gliserini ekleyin, 30 °C’ye soğutun.','Renk yalnız alkali suda çözünür.','Gözlük ve eldiven kullanın. Damla testinde tane kalmamalı.']:s)};
 const SHORT={acid:'su bazlı',juice:'E-kodsuz sıvı'};

 // <id:text> stays only when the recipe holds the ingredient, <!id:text> only when it does not; a|b is either, a+b is both.
 const only=(s,has)=>s.replace(/<\s?(!?)([\w|+]+):([^<>]*)>/g,(_,no,ids,text)=>{const yes=ids.includes('+')?ids.split('+').every(has):ids.split('|').some(has);return yes!==!!no?text:''}).replace(/\{c\},/,'{c} ile').replace(/ ile,/,' ile');
 const fillText=(s,x)=>s.replace(/\{(\w)\}/g,(_,k)=>x[k]);
 // The share of every ingredient is written where it enters the tank, so the steps can be followed without the table.
 const WORD={citric:'sitrik asi[dt]',na_citrate:'sitrat',k_sorbate:'(?:potasyum )?sorba[td]',glycerin:'gliserin',glucose_syrup:'gl[iu]koz şuru[bp]',sorbitol:'sorbitol şuru[bp]',trehalose:'trehaloz',mpg:'propilen glikol',ps80:'polisorba[td](?: 80)?',toco_mix:'tokoferol',rosemary:'biberiye ekstraktı',koh:'potasyum hidroksi[dt]',mdg:'mono ve digliseri[dt]',lecithin_sf:'lesitin',pgpr:'PGPR',sucrose_ester:'sukroz ester',gum_arabic:'gam arabi[kğ]',osa_starch:'OSA nişasta',md10:'maltodekstrin',md18:'maltodekstrin',ascorbic:'askorbik asi[dt]',silica:'silika',rice_flour:'pirinç un',lemon_juice:'limon suyu',salt:'tuz',mct:'MCT yağ',water:'(?<!limon |meyve |sebze |pancar |havuç )su(?=yu|da|ya|yla)'};
 function shares(steps,rows){
  const left=new Map(rows.filter(r=>WORD[r.id]&&r.pct>0).map(r=>[r.id,r.pct])),out=steps.map(q=>[...q]);
  for(const [id,v] of left)for(const q of out.slice(1)){const m=new RegExp('(?<!\\p{L})'+WORD[id]+'[’\\p{L}]*(?: 80’?\\p{L}*)?','iu').exec(q[1]);if(!m)continue;const end=m.index+m[0].length;if(q[1].startsWith(' (%',end))break;q[1]=q[1].slice(0,end)+' (%'+f(v)+')'+q[1].slice(end);break}
  return out;
 }
 FAM.millBare={...FAM.mill,title:'E-kodsuz öğütülmüş yağ dispersiyonu'};
 // Steps, equipment and risks of the system, with the numbers of this recipe written in.
 const GROUND=['Kristali öğüt','{c} tozunu MCT yağı ve tokoferolle bilyalı değirmenden geçirip 5 µm altına indirin.','Bu renk yağda çok az çözünür, ince kristal olarak taşınır.','Ezme ölçeriyle bakın. Benek kalırsa bir geçiş daha.'];
 function dress(x,name,pure,kind,{id}){
  const fine=x.system.fam==='oil'&&['lutein','beta_carotene','lycopene','annatto_bixin'].includes(id),fam=FAM[fine?'oilFine':x.system.fam],words={c:name,o:x.rows.some(r=>r.id==='cocoa_butter')?'Kakao yağının':'Ayçiçek yağının',y:x.rows.some(r=>r.id==='glucose_syrup')?'Glikoz şurubunu':'Sorbitol şurubunu',z:x.rows.some(r=>r.id==='trehalose')?' Trehalozu burada çözün.':''};
  let own=fam.steps;
  if(id==='curcumin'&&x.system.fam==='gum')own=own.map((q,i)=>i===1?GROUND:q);
  if(id==='curcumin'&&x.system.fam==='sprayOil')own=own.map((q,i)=>i===1?['Kristali ıslak öğüt','{c} tozunu duvar maddesi çözeltisine yedirip bilyalı değirmende 5 µm altına öğütün. Sonra 200 bar, bir geçiş.','Kristal renk ne suda ne yağda çözünür, gücü ince taneden gelir.','Kuru madde %{s} olmalı.']:q);
  if(id==='curcumin'&&x.system.fam==='plate')own=FAM.dry.steps;
  if(x.system.fam==='millBare')own=FAM.mill.steps.filter(q=>q[0]!=='Emülgatörü çöz').map(q=>q[0]==='Ön dağıt'?['Ön dağıt','{o} tamamını 35–40 °C yapın, tozu rotor-statorla 20 dakikada yedirin.','Emülgatör yoktur, bu yüzden toz daha yavaş ıslanır.','Hava kaptırmayın.']:q);
  // Cocoa butter sets solid: mill it warm, mould it instead of pouring.
  if(x.rows.some(r=>r.id==='cocoa_butter'))own=own.map(q=>{const how=q[1].replace('30 °C’ye soğutun','40 °C’ye soğutun').replace('ürün 20–25 °C’de kalacak şekilde','ürün 40–45 °C’de kalacak şekilde').replace(/30 °C’ye soğutup azotla doldurun\./,'28–30 °C’ye temperleyip damla veya blok kalıba dökün.').replace('koyu kaba doldurun','28–30 °C’ye temperleyip damla kalıba dökün');return [q[0],how,q[2],q[3].replace('30 °C’yi geçerse','50 °C’yi geçerse')]});
  const steps=[T.weigh,...own,...fam.fill===null?[]:[['Süz ve doldur',(fam.fill||'100 µm süzgeçten geçirin, koyu ve tam dolu kaba alın, serin ve karanlık depoda tutun.'),'Hava ve ışık rengi en hızlı solduran iki etkendir.','Şahit numune ayırın, kaba lot ve renk gücünü yazın.']]];
  if(x.feed)Object.assign(words,{t:f(x.feed.theoretical,1),e:f(x.feed.evaporated,0),s:f(x.feed.solids,0)});
  return {...x,pure,kind,title:pure&&fam.cleanTitle||fam.title,equipment:fam.equipment,steps:shares(steps.map(q=>q.map(y=>only(y,i=>x.rows.some(r=>r.id===i)))),x.rows).map(q=>q.map(y=>fillText(y,words).replace(/(Konsantre [^.,]*? suyu) konsantresini/g,'$1nu').replace(/(Konsantre [^.,]*? suyu) tozunu/g,'$1nu').replace(/tozu tozunu/g,'tozunu'))),risks:fam.risks};
 }
 // Everything colourRoute needs for one pigment in one system, or null when the general matrix has to serve.
 /* ---------- the strength written in the request ---------- */
 const PAPRIKA_CU=10000; // trade habit: “%4 paprika” is an oleoresin of 40.000 CU
 // {value, unit} of the request in the unit of this raw material, or null when the two do not belong together.
 function wanted(id,w){
  const raw=RAW[id];if(!raw||!w||!(w.value>0))return null;const cu=raw[2]==='CU';
  if(id==='paprika')return w.unit!=='CU'?{value:w.value*PAPRIKA_CU,note:'%1 paprika, ticari adlandırmayla 10.000 CU sayıldı.'}:w.value>=1000?{value:w.value}:null;
  if(w.value>=1000)return null;
  // No beet liquid holds 1 % betanin. The number on the label of a beet colour is its CU.
  if(/^beet/.test(id)&&w.value>=1){const v=round(w.value/READ.beet[1]*100,4);return {value:v,note:'Pancarda “'+f(w.value)+'” ticari adlandırmadır. '+f(w.value)+' CU, yani yaklaşık %'+f(v,2)+' betanin olarak okudum.'}}
  if(cu)return {value:w.value,note:w.unit==='%'?'Bu renkte güç yüzdeyle değil CU ile satılır, '+f(w.value)+' CU olarak okudum.':''};
  if(w.unit!=='CU')return {value:w.value};
  const pure=READ[id]?.[1];return pure?{value:round(w.value/pure*100,4),note:f(w.value)+' CU, %'+f(w.value/pure*100,2)+' '+raw[2].slice(2)+' eder.'}:null;
 }
 // A stronger drum of the same colour when the usual one cannot reach the wanted strength in this form.
 // Could this number be the strength of this raw material at all?
 const plausible=(id,v)=>{const all=[RAW[id]?.[1],...(FORMS[id]||[]).map(x=>x[0])].filter(x=>x>0);return all.length>0&&v>=Math.min(...all)/3&&v<=Math.max(...all)*2};
 function strongerForm(kind,id,b={},pure=false){
  const t=wanted(id,b.want);if(!t||b.assay?.[id])return null;const now=solve({kind,id,b,pure,target:t.value});if(!now||!now.limited)return null;
  const up=(FORMS[id]||[]).filter(x=>x[0]>RAW[id][1]&&(kind!=='spray'||solid(id)>=.9||solid(id,x[0])<.9)).sort((a,z)=>a[0]-z[0]);return up.find(x=>!solve({kind,id,b,pure,target:t.value,assay:x[0]}).limited)||up.at(-1)||null;
 }
 function build(kind,ids,b={},pure=false,share=null){
  if(kind==='spray'&&(ids.length>1||!planFor(kind,ids[0],b,pure))){const x=sprayBlend(ids,share||[100],b);return dress(x,ids.map(i=>get(i).name).join(' ve '),pure,kind,{})}
  if(ids.length!==1)return null;const id=ids[0],want=b.build&&b.build.kind===kind&&b.build.pigment===id&&!!b.build.pure===!!pure?b.build:{},p=planFor(kind,id,b,pure);if(!p||b.cloud&&kind==='ow')return null;
  const x=solve({kind,id,b,pure,system:want.system,assay:want.assay||b.assay?.[id],target:want.target||wanted(id,b.want)?.value||(kind==='spray'?null:p.g[b.strong?2:b.pale?0:1])});if(!x)return null;
  return dress(x,get(id).name,pure,kind,{id});
 }

 /* ---------- what is carried into the food ---------- */
 // Limits read from public consolidated texts; each needs the official version for the exact category.
 const LIMIT={mpg:{final:1000,text:'AB listesinde propilen glikol taşıyıcı olarak son gıdada en çok 1000 mg/kg (içecekte litre başına).'},pgpr:{prep:5,final:500,text:'AB listesinde PGPR renk hazırlığında en çok %5, son gıdada en çok 500 mg/kg. Ürün grubu dardır.'}};
 function carry(rows,doseG){
  return rows.filter(r=>['mpg','pgpr','ps80','sucrose_ester','ethanol','sorbitol','k_sorbate'].includes(r.id)).map(r=>{
   const mg=doseG>0?r.pct/100*doseG*1000:null,l=LIMIT[r.id],over=!!l&&((l.prep&&r.pct>l.prep+1e-9)||(l.final&&mg!==null&&mg>l.final));
   return {id:r.id,name:get(r.id).name.replace(/ \(.*\)$/,''),pct:r.pct,mg:mg===null?null:nice(mg),limit:l?.final||null,over,text:l?.text||'Son gıdanın kategori sınırıyla karşılaştırın.'};
  });
 }
 /* ---------- how to check the strength ---------- */
 function reading(id,strength,kind){
  const r=READ[id],raw=RAW[id];if(!r||!raw||!(strength>0))return null;const [nm,pure,medium]=r;
  // Both cases aim at an absorbance of 0.5 in a 1 cm cell, in the straight part of the instrument.
  let gramsPer100=null;
  if(raw[2]==='CU')gramsPer100=id==='paprika'?null:.5/strength;
  else if(pure)gramsPer100=.5/(pure*strength/100);
  if(id==='paprika')gramsPer100=null;
  // A water-soluble colour inside oil is not seen by the instrument until it is taken into water.
  const pull=['susp','wo','oil'].includes(kind)&&['water','dispersion','both'].includes(get(id).phase)&&id!=='vegetable_carbon'?' Yağlı numunede önce rengi suya alın: tarttığınız numuneyi tamponla 40 °C’de 15 dakika çalkalayın, santrifüjleyin, alttaki sulu kısmı okuyun.':'';
  return {nm,medium,mg:gramsPer100?nice(gramsPer100*1000):null,text:(gramsPer100?'Ürünün '+(gramsPer100>=.1?f(gramsPer100,2)+' g':f(gramsPer100*1000,gramsPer100*1000<10?1:0)+' mg')+' kadarını '+medium+' ile 100 mL’ye tamamlayın. '+nm+' nm’de, 1 cm küvette absorbans ≈0,50 okunmalı.'+(gramsPer100<.1?' Bu kadar azı tartmak zordur: 100 katını tartıp iki basamakta seyreltin.':''):'Ürünü '+medium+' ile absorbans 0,3–0,7 olacak şekilde seyreltin, '+nm+' nm’de okuyun. Aynı seyreltmedeki referans lotla karşılaştırın.')+pull+' Farkı orana çevirip partiyi ayarlayın.'};
 }
 // The sheet under a recipe: strength, three grades, other carriers, carry-over and the reading that proves it.
 function sheet(r,b={}){const out=describe(r,b);if(['water','solubil','ow'].includes(r.kind))out.keeping=keeping(r.rows);return out}
 function describe(r,b){
  const one=(r.pigments||[]).length===1&&r.pigments[0],pure=/^clean-/.test(r.id||''),p=one&&planFor(r.kind,one,b,pure),row=one&&r.rows.find(x=>x.id===one),g=r.need?.g||null;
  const assay=one&&(b.build&&b.build.pigment===one&&b.build.assay||b.assay?.[one])||null;
  // Anthocyanins are all read at the same wavelength, so their units add up to one strength.
  const ids=(r.pigments||[]),add=ids.length>1&&ids.every(id=>RAW[id]?.[2]==='CU'&&READ[id]===READ.black_carrot),dry=r.kind==='spray'&&r.feed?.theoretical>0?100/r.feed.theoretical:1;
  if(!one||!RAW[one]||!row)return {...add?{total:amount(round(ids.reduce((a,id)=>a+(r.rows.find(y=>y.id===id)?.pct||0)*RAW[id][1],0)*dry/100,3),'CU')}:{},carry:carry(r.rows,g),parts:(r.pigments||[]).filter(id=>RAW[id]).map(id=>{const x=r.rows.find(y=>y.id===id),feed=r.kind==='spray'&&r.feed?.theoretical>0?100/r.feed.theoretical:1;return x?{id,name:get(id).name,strength:amount(round(x.pct*feed*RAW[id][1]/100,3),RAW[id][2]),raw:RAW[id][0],read:reading(id,x.pct*feed*RAW[id][1]/100,r.kind)}:null}).filter(Boolean)};
  const raw=RAW[one],power=assay||raw[1],feed=r.kind==='spray'&&r.feed?.theoretical>0?100/r.feed.theoretical:1,strength=round(row.pct*feed*power/100,4),out={id:one,name:get(one).name,raw:r.asked?.form||rawLabel(one,assay),assay:power,standard:raw[1],unit:raw[2],strength,strengthText:amount(strength,raw[2]),math:f(row.pct,2)+' kg × '+(raw[2]==='CU'?f(power,1)+' CU':'%'+f(power,1))+(feed!==1?' ÷ '+f(r.feed.theoretical,1)+' kg toz':' ÷ 100 kg')+' = '+amount(strength,raw[2]),carry:carry(r.rows,g),read:reading(one,strength,r.kind)};
  if(!p)return out;
  const key=p.s.find(k=>{const y=solve({kind:r.kind,id:one,b,pure,system:k,assay,target:strength});return y&&y.rows.length===r.rows.length&&y.rows.every(q=>r.rows.some(z=>z.id===q.id))})||p.s[0];
  out.system=key;out.pure=pure;
  const doseOf=s=>g&&strength?nice(g*strength/s):null;
  const levels=r.kind==='spray'?solveSpray({id:one,b,pure,system:key,assay}).grades:p.g;out.grades=levels.map((t,i)=>{const y=solve({kind:r.kind,id:one,b,pure,system:key,assay,target:t});return y?{name:['Düşük güç','Standart','Yüksek güç'][i],target:t,strength:amount(y.strength,raw[2]),limited:y.limited,dose:doseOf(y.strength),now:Math.abs(y.strength-strength)<1e-6*Math.max(1,strength)||Math.abs(y.strength/strength-1)<.004,rows:y.rows.map(q=>({...q,name:get(q.id).name}))}:null}).filter(Boolean);
  const fits=x=>x&&!(b.clean&&x.rows.some(q=>q.id!==one&&get(q.id).code));out.systems=(r.kind==='spray'?p.s:carriersOf(p,one,power)).map(k=>{const y=solve({kind:r.kind,id:one,b,pure,system:k,assay,target:strength});return fits(y)?{key:k,name:SYS[k].name,when:SYS[k].when,now:k===key,strength:amount(y.strength,raw[2]),limited:y.limited,coded:y.rows.some(q=>q.id!==one&&get(q.id).code),rows:y.rows.map(q=>({...q,name:get(q.id).name}))}:null}).filter(Boolean);
  return out;
 }
 const api={FORMS,wanted,plausible,strongerForm,aw,keeping,RAW,SOLID,solid,dryShare,sprayBlend,solveSpray,FEED,SYS,PLAN,GLY,FAM,ROOM,LIMIT,READ,planFor,solve,build,sheet,carry,reading,amount,rawLabel,relative,e1};
 if(node)module.exports=api;else root.CLGrades=api;
})(globalThis);
