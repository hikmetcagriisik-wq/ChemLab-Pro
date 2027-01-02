'use strict';
// Published findings tied to the decisions inside a recipe. Each line was taken from an abstract or
// a search summary, never from a private document, and says so. Nothing here proves a recipe.
(function(root){
 const node=typeof module!=='undefined'&&module.exports,C=node?require('./ingredient-catalog.js'):root.CLCatalog;
 // topic → label, English search words (fixed, the only text that leaves the device), findings
 const TOPICS={
  anthocyanin:{name:'Antosiyaninler',terms:['anthocyanin','food','stability'],facts:[
   ['Siyah havuç, mor patates ve turp gibi kaynaklardaki açillenmiş antosiyaninler, açillenmemiş olanlardan daha dayanıklıdır. Kayıp düşük pH ve düşük sıcaklıkta azalır.','Mor havuç antosiyaninlerinin kararlılığı (pH 2,5–7, 4–40 °C)',2022,'https://www.pubmed.gov/35397275/','Antosiyaninli sıvılar pH 3–4 aralığında hazırlanır, 4 °C’de saklanır.'],
   ['Lokumda siyah havuç renginin kaybı sıcaklık ve pH yükseldikçe artar.','Stability of black carrot anthocyanins in the turkish delight (lokum) during storage',null,'https://agris.fao.org/search/en/records/65dfdf4e63b8185d9caf9ec7','Şekerlemede asidi azaltmak rengi zayıflatır.'],
   ['Bir patentte kırmızı lahana renginin b* değeri yaklaşık −15, mor havucunki 7–10 verilir. Yani lahana asitte daha mavimsi, mor havuç daha kırmızıdır.','Anthocyanin-based colorant, patent metni',null,'https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/12274278','Asitli içecekte mor için ilk kırmızı kaynak lahanadır.']]},
  radish:{name:'Kırmızı turp',terms:['radish','anthocyanin','colorant'],facts:[
   ['Model içeceklerde kırmızı turp ekstraktının rengi, sentetik allura kırmızısına çok yakındır.','Radish anthocyanin extract as a natural red colorant, model juice çalışması',2003,'https://ui.adsabs.harvard.edu/abs/2003BioEJ..14..217G/abstract','Parlak kırmızı istenen asitli üründe turp bu yüzden önerilir.']]},
  betalain:{name:'Pancar rengi (betalain)',terms:['betanin','stability','food'],facts:[
   ['Pancar rengi pH 5 civarında en kararlıdır. pH 3 ve 8’e doğru ve 85 °C’de kayıp hızlanır. Metal bağlayan sitrik asit yardımcı olur.','Betasiyanin kararlılığı üzerine 2022 çalışması',2022,'https://pmc.ncbi.nlm.nih.gov/articles/PMC9788644','Pancarlı tarifler pH 5’e yakın tutulur, çok asitli yapılmaz.'],
   ['Askorbik asit az miktarda korur, yaklaşık %0,7 üzerinde ters etki gösterebilir.','Pitaya betalain çalışması',null,'https://journal.ugm.ac.id/ijc/article/download/21678/14383','Askorbik asit giren pancar tariflerinde oran %0,3’te tutulur.']]},
  phycocyanin:{name:'Spirulina mavisi',terms:['phycocyanin','stability','sugar'],facts:[
   ['Fikosiyanin pH 5,5–6 aralığında ve yaklaşık 45 °C altında kararlıdır.','Physicochemical degradation of phycocyanin and means to improve its stability: A short review',2022,'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC9257648/','Mavi renk 30 °C altında ve en son eklenir.'],
   ['Sulu çözeltide sükroz, fikosiyanini trehalozdan daha iyi korur.','Role of saccharides on thermal stability of phycocyanin in aqueous solutions',2020,'https://ouci.dntb.gov.ua/works/4Yo5GX09','E-kodsuz mavi sıvıda şeker kullanılır.'],
   ['Bir karşılaştırmada fikosiyanini koruma sırası sorbitol, sükroz, glikoz, ksilitol, fruktoz ve maltoz olarak verilir. Başka bir çalışmada glikoz sükrozdan iyi çıkmıştır, yani sıra koşula göre değişir.','Thermokinetic stability of phycocyanin and phycoerythrin in food-grade preservatives',null,'https://www.researchgate.net/publication/279269904_Thermokinetic_stability_of_phycocyanin_and_phycoerythrin_in_food-grade_preservatives','E kodlu mavi sıvıda sorbitol şurubu, seçenek olarak glikoz şurubu verilir.'],
   ['pH 2,9 içecekte lambda karragenan eklenince ısıl işlemde yaklaşık %3 renk kaybı ve çökelme olmadığı bildirilir. 32 °C’de 6 hafta sonra mavinin %69–82’si kalmıştır, karragenansız örnekte %41–57.','Colored beverage having a low pH, patent metni (US 11,439,163)',2022,'https://patents.google.com/patent/US11439163','Asitli üründe düz spirulina değil korumalı form yazılır. Kullanım patentlidir, tedarikçiden lisans durumu istenir.']]},
  curcumin:{name:'Kurkumin',terms:['curcumin','emulsion','stability'],facts:[
   ['O/W emülsiyonda kurkuminin %85’inden fazlası pH 7 altında 37 °C’de bir ay korunur. pH 7–8’de %53–62’ye düşer.','Physical and Chemical Stability of Curcumin in Aqueous Solutions and Emulsions: Impact of pH, Temperature, and Molecular Environment',2017,'https://www.pubmed.gov/27935709/','Sulu üründe kurkumin emülsiyonla verilir.']]},
  carotene:{name:'Karotenoidler',terms:['beta-carotene','emulsion','stability'],facts:[
   ['β-karoten emülsiyonu 55 °C’de 7 gün tutulduğunda gam arabik, quillaja’dan daha iyi korur.','Bioaccessibility and stability of β-carotene encapsulated in plant-based emulsions: impact of emulsifier type and tannic acid',2019,'https://pubs.rsc.org/en/content/articlelanding/2019/fo/c9fo01370a','Asitli içecek emülsiyonunda gam arabik seçilir.']]},
  paprika:{name:'Paprika',terms:['paprika oleoresin','stability','encapsulation'],facts:[
   ['Paprika rengi ısı, ışık ve oksijene duyarlıdır. Püskürtmeli kurutmayla kaplama saklama kararlılığı için incelenmiştir.','Characterization of Spray-Dried Microcapsules of Paprika Oleoresin Induced by Ultrasound and High-Pressure Homogenization',2023,'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10609558/','Yağlı paprikada tokoferol, biberiye ve azotlu dolum kullanılır.']]},
  chlorophyllin:{name:'Bakır klorofilin',terms:['chlorophyllin','acid','stability'],facts:[
   ['Bakır klorofilin asitte çöker. Gam arabik, pektin, CMC, ksantan veya polisorbat 80, pH 3,5’te 28 gün kararlı tutmuştur.','Hosseini ve ark., Food Chemistry: X',2023,'https://pmc.ncbi.nlm.nih.gov/articles/PMC10740045','Asitli üründe düz klorofilin çözeltisi kullanılmaz.']]},
  safflower:{name:'Aspir',terms:['safflower yellow','stability','food'],facts:[
   ['Aspirin kırmızı pigmenti kartamin sulu asitte kararsızdır. Gıdada kullanılan, suda çözünen sarı pigmentlerdir.','Stability of carthamin from Carthamus tinctorius in aqueous solution: pH and temperature effects',null,'https://agris.fao.org/search/en/records/65de230b4c5aef494fda32b8','Aspir burada yalnız sarı için kullanılır.']]},
  caramel:{name:'Karamel',terms:['caramel colour','beverage','stability'],facts:[
   ['Amonyum sülfit karamel (E150d) asitli içecekte kararlıdır, sınıf II karamel kola pH’ında kararlı değildir.','Karamel renklendirici patent metni',null,'https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/11291217','Asitli üründe karamel sınıfı bu yüzden önemlidir.']]},
  panning:{name:'Draje parlatma',terms:['shellac','coating','food'],facts:[
   ['Çikolata drajede sıra, gam arabikli parlatma ve ardından şellak kaplamadır. Hava nemi %45’i geçmemelidir.','Special focus: Chocolate panning: Art or science?',null,'https://www.confectioneryproduction.com/feature/43764/special-focus-chocolate-panning-art-or-science/','Kaplama odasında nem ve sıcaklık sınırı uygulanır.']]},
  carmine:{name:'Karmin',terms:['cochineal','food','stability'],facts:[]},
  mineral:{name:'Beyaz ve siyah pigment',terms:['calcium carbonate','food','whitening'],facts:[]},
  seasoning:{name:'Toz çeşni',terms:['caking','powder','food'],facts:[]}
 };
 const OF=[[/radish/,['radish','anthocyanin']],[/black_carrot|purple_potato|cabbage|grape|hibiscus|elderberry/,['anthocyanin']],[/^beet/,['betalain']],[/spirulina/,['phycocyanin']],[/curcumin|turmeric/,['curcumin']],[/paprika|pepper_ground/,['paprika']],[/carotene|carrot_juice|lutein|lycopene|annatto|tomato/,['carotene']],[/chlorophyll|spinach/,['chlorophyllin']],[/safflower/,['safflower']],[/caramel|burnt_sugar|malt|cocoa$/,['caramel']],[/carmine/,['carmine']],[/calcium_carbonate|rice_starch|vegetable_carbon/,['mineral']]];
 // A second word narrows the live search to the stress the product really has.
 const STRESS={acid:'low pH',heat:'thermal degradation',light:'light',emulsion:'emulsion',spray:'spray drying',protein:'milk protein',storage:'storage'};
 function topics(route,brief){
  const out=[];for(const id of route.pigments||[])for(const [re,list] of OF)if(re.test(id))out.push(...list);
  if(brief.family==='glaze')out.push('panning');if(brief.family==='seasoning')out.push('seasoning');
  return [...new Set(out)].slice(0,3);
 }
 const stress=(route,b)=>route.kind==='spray'?'spray':['ow','solubil','wo'].includes(route.kind)?'emulsion':b.light?'light':['yogurt','milk','icecream'].includes(b.like||b.app)?'protein':b.ph!==null&&b.ph<4?'acid':b.temp>80?'heat':'storage';
 const facts=ids=>ids.flatMap(id=>(TOPICS[id]?.facts||[]).map(([text,title,year,url,use])=>({topic:id,text,title,year,url,use})));
 // Fixed words only: two codes in, one query out.
 function query(topic,why){if(!Object.hasOwn(TOPICS,topic||''))return null;return [...TOPICS[topic].terms.slice(0,2),Object.hasOwn(STRESS,why||'')?STRESS[why]:TOPICS[topic].terms[2]]}
 // Most useful sentence of an abstract: it must name a condition and a result.
 const COND=/\bpH\b|°\s?C|temperature|storage|light|emulsi|spray|acid|heat/i,RES=/stab|degrad|retention|half-?life|loss|increas|decreas|improv|protect|higher|lower/i;
 function key(abstract){
  const s=String(abstract||'').replace(/^abstract\s*/i,'').split(/(?<=[.!?])\s+(?=[A-Z])/).filter(x=>x.length>40&&x.length<420&&/[.!?]$/.test(x.trim())).map(x=>x.replace(/^(?:Results?|Conclusions?|Methods?|Background)\s+(?=[A-Z])/,''));
  const rank=s.map((x,i)=>({x,i,n:(COND.test(x)?2:0)+(RES.test(x)?2:0)+(/\d/.test(x)?1:0)+(/conclu|result|show|found/i.test(x)?1:0)})).sort((a,z)=>z.n-a.n||a.i-z.i)[0];
  return rank&&rank.n>=4?rank.x:'';
 }
 const api={TOPICS,STRESS,topics,stress,facts,query,key};
 if(node)module.exports=api;else root.CLEvidence=api;
})(globalThis);
