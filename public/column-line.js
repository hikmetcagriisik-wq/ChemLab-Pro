'use strict';
// Column extraction line sizing for natural pigments. Pure mass balance on stated assumptions.
// Every default is a trial starting point to be replaced by lot analysis. Not an equipment
// safety approval and not a validated yield.
(function(root){
 const T=(...a)=>Object.freeze(a);
 // rawDM: kuru madde %, pigment: g/kg ham madde, rec: kolondan kazanım %, sol: çekilen katı g/kg
 const PIGMENTS={
 anthocyanin:{name:'Antosiyanin (siyah havuç, mor patates, turp, hibiskus)',raw:'Siyah havuç · 3–5 mm dilim',dry:false,rawDM:12,pigment:1.5,rec:80,sol:70,
  route:'resin',solvent:'Arıtılmış su + sitrik asit',alt:'%20–50 etanollü asitli su verimi artırır ama ex-proof hat ister.',ratio:4,stages:3,temp:50,hours:3,ph:'3,0–3,5',
  resin:{type:'Gıda sınıfı makro gözenekli polimerik reçine',capacity:12,wash:3,eluent:'Asitlendirilmiş etanol %60 (h/h)',ethanol:60,elute:3,purity:20,loadBVh:3,eluteBVh:1.5},
  evapC:'45–55',vac:'80–120 mbar',solids:40,brix:'≈40–45 °Bx',id:'black_carrot',
  spray:{carrier:'md10',ratio:3,feed:25,inlet:'150–170',outlet:'75–85',moisture:4,why:'Asitli ortamda maltodekstrin antosiyanini cam yapı içinde tutar.'},
  why:'Antosiyanin suda ve asitte çözünür. pH 3 civarında kırmızı ve kararlıdır.',
  stop:'pH 4’ün üstüne çıkarsa veya ürün 60 °C’yi geçerse renk hızla azalır.'},
 betanin:{name:'Betanin (kırmızı pancar)',raw:'Kırmızı pancar · 3–5 mm kıyım',dry:false,rawDM:14,pigment:1,rec:80,sol:95,
  route:'membrane',solvent:'Arıtılmış su + sitrik asit + az askorbik asit',alt:'Şekeri azaltmak için maya fermantasyonu veya reçine kolonu.',ratio:2,stages:3,temp:25,hours:1.5,ph:'4,5–5,0',
  evapC:'35–45',vac:'50–80 mbar',solids:60,brix:'≈60–65 °Bx',id:'beet',
  spray:{carrier:'md10',ratio:1.5,feed:35,inlet:'140–160',outlet:'70–80',moisture:4,why:'Pancarın şekeri yapışkandır. Düşük DE’li taşıyıcı cam geçiş sıcaklığını daha çok yükseltir.'},
  why:'Betanin suda çözünür ama ısı ve oksijene en duyarlı renklerdendir.',
  stop:'Kahverengiye dönüş, 50 °C üstü ürün veya pH 6 üstü.'},
 phycocyanin:{name:'Fikosiyanin (spirulina mavisi)',raw:'Kuru spirulina tozu',dry:true,rawDM:94,pigment:100,rec:65,sol:350,
  route:'membrane',solvent:'Soğuk su + fosfat veya sitrat tampon',alt:'Dondur-çöz veya yüksek basınçla hücre açma.',ratio:15,stages:1,temp:25,hours:4,ph:'6,0–7,0',
  evapC:'≤35, ultrafiltrasyon',vac:'buharlaştırma yerine membran',solids:18,brix:'Brix kullanılmaz, protein ve KM ölçülür',id:'spirulina',
  spray:{carrier:'trehalose',ratio:1,feed:20,inlet:'120–140',outlet:'55–65',moisture:5,why:'Trehaloz protein yapılı pigmenti kururken korur.'},
  why:'Protein yapılı bir pigmenttir. Sıcaklık ve asit proteini bozar, mavi kaybolur.',
  stop:'45 °C üstü ürün, pH 4,5 altı veya mor-gri dönüş.',note:'İnce toz sabit yatağı tıkar. Karıştırmalı tank + santrifüj kullanın, kolon yalnız saflaştırma içindir.',tank:true},
 curcumin:{name:'Kurkumin (zerdeçal)',raw:'Kuru zerdeçal · 0,5–1 mm',dry:true,rawDM:90,pigment:35,rec:85,sol:110,
  route:'solvent',solvent:'Gıda sınıfı etanol %95',alt:'Aseton veya etil asetat, yalnız mevzuata uygun lisanslı hat.',ratio:6,stages:4,temp:45,hours:5,ph:'uygulanmaz',density:.80,flammable:true,
  evapC:'45–60',vac:'100–200 mbar',solids:85,brix:'Brix kullanılmaz, kalıntı çözücü ve KM ölçülür',id:'curcumin',
  spray:{carrier:'gum_arabic',ratio:9,feed:25,inlet:'160–180',outlet:'80–90',moisture:4,why:'Suda çözünmez. Önce ince öğütme veya emülsiyon, sonra gam arabikle kapsülleme gerekir.',emulsion:true},
  why:'Kurkumin yağ ve alkolde çözünür, suda çözünmez.',
  stop:'Kalıntı çözücü sınırı geçmeden kurutmaya veya karışıma almayın.'},
 paprika:{name:'Paprika oleoresini (kapsantin)',raw:'Kuru biber · pelet veya iri öğütme',dry:true,rawDM:90,pigment:5,rec:92,sol:110,
  route:'solvent',solvent:'Gıda sınıfı hekzan (lisanslı kapalı tesis)',alt:'Süperkritik CO₂ veya etanol/etil asetat.',ratio:5,stages:5,temp:45,hours:5,ph:'uygulanmaz',density:.66,flammable:true,
  evapC:'50–65',vac:'kademeli vakum + buhar/azot sıyırma',solids:99,brix:'Renk birimi (CU/ASTA) ve kalıntı çözücü ölçülür',id:'paprika',
  spray:{carrier:'osa_starch',ratio:4,feed:35,inlet:'160–180',outlet:'80–90',moisture:4,why:'Yağlı renk önce O/W emülsiyona çevrilir, duvar maddesi yağı sarar.',emulsion:true},
  why:'Karotenoidler yağda çözünür. Apolar çözücü rengi alır, şekeri bırakır.',
  stop:'65 °C üstü uzun süre, oksijen veya kalıntı çözücü.'},
 lutein:{name:'Lutein (kadife çiçeği)',raw:'Kurutulmuş taç yaprak peleti',dry:true,rawDM:90,pigment:15,rec:90,sol:90,
  route:'solvent',solvent:'Gıda sınıfı hekzan (lisanslı kapalı tesis)',alt:'Süperkritik CO₂ + etanol.',ratio:6,stages:5,temp:45,hours:5,ph:'uygulanmaz',density:.66,flammable:true,
  evapC:'50–60',vac:'kademeli vakum',solids:99,brix:'Lutein ester % ve kalıntı çözücü ölçülür',id:'lutein',
  spray:{carrier:'osa_starch',ratio:4,feed:35,inlet:'160–175',outlet:'80–88',moisture:4,why:'Yağ fazı kapsüllenir, oksijen teması azalır.',emulsion:true},
  why:'Çiçekte yağ asidi esteri halindedir. Serbest lutein için ayrıca sabunlaştırma gerekir.',
  stop:'Işık ve oksijen. Azot örtüsü kullanın.',note:'Sabunlaştırma ayrı bir kimyasal adımdır. Kaynaklarda KOH ile 65–75 °C örnekleri vardır, yetkili tesis gerekir.'},
 annatto:{name:'Annatto (biksin / norbiksin)',raw:'Bütün annatto tohumu',dry:true,rawDM:90,pigment:25,rec:85,sol:50,
  route:'alkali',solvent:'%1–2 potasyum hidroksit çözeltisi (norbiksin)',alt:'Biksin için sıcak bitkisel yağ veya izinli çözücü.',ratio:4,stages:2,temp:65,hours:2,ph:'11–12',caustic:true,
  evapC:'50–60',vac:'80–150 mbar',solids:25,brix:'Norbiksin % ve pH ölçülür',id:'annatto_norbixin',
  spray:{carrier:'md10',ratio:4,feed:25,inlet:'160–180',outlet:'80–90',moisture:4,why:'Alkali norbiksin tuzu suda çözünür halde kurutulur.'},
  why:'Pigment tohumun dış kabuğundadır. Alkali, biksini suda çözünen norbiksine çevirir.',
  stop:'pH 8 altına düşerse norbiksin çöker.',note:'Tohumu öğütmeyin, bulanıklık ve yağ gelir.'},
 chlorophyll:{name:'Klorofil (ısırgan, yonca, ıspanak)',raw:'Kurutulmuş yeşil yaprak · 1–3 mm',dry:true,rawDM:92,pigment:8,rec:80,sol:90,
  route:'solvent',solvent:'Gıda sınıfı etanol %90–95',alt:'Aseton veya hekzan, lisanslı hat.',ratio:8,stages:4,temp:40,hours:4,ph:'7–8',density:.80,flammable:true,
  evapC:'40–50',vac:'80–150 mbar',solids:85,brix:'Toplam klorofil ve kalıntı çözücü ölçülür',id:'chlorophyll',
  spray:{carrier:'gum_arabic',ratio:6,feed:25,inlet:'150–170',outlet:'75–85',moisture:4,why:'Yağda çözünen yeşil önce emülsiyona alınır.',emulsion:true},
  why:'Klorofil asit ve ısıda magnezyumunu kaybeder, zeytin yeşili olur.',
  stop:'pH 6 altı veya 60 °C üstü.',note:'Bakır klorofil/klorofilin üretimi ayrı kimyasal dönüşümdür. Serbest bakır sınırı ve ayrı E numarası vardır.'},
 carmine:{name:'Karminik asit (koşnil)',raw:'Kurutulmuş koşnil',dry:true,rawDM:90,pigment:190,rec:90,sol:350,
  route:'aqueous',solvent:'Sıcak arıtılmış su',alt:'Hafif alkali su.',ratio:20,stages:3,temp:90,hours:1,ph:'5–6',
  evapC:'50–65',vac:'100–200 mbar',solids:35,brix:'Karminik asit % ölçülür',id:'carmine',
  spray:{carrier:'md10',ratio:2,feed:28,inlet:'160–180',outlet:'80–90',moisture:4,why:'Dayanıklı pigment. Taşıyıcı akışı ve çözünürlüğü iyileştirir.'},
  why:'Karminik asit sıcak suda çözünür ve ısıya dayanıklıdır.',
  stop:'Protein alerjeni kalıntısı ve mikrobiyoloji uygun değilse bekletin.',note:'Hayvansal kaynaklıdır. Karmin lak üretimi ayrıca alüminyum/kalsiyum çöktürmesi ister.'},
 safflower:{name:'Aspir sarısı',raw:'Kurutulmuş aspir çiçeği',dry:true,rawDM:90,pigment:60,rec:85,sol:280,
  route:'resin',solvent:'Arıtılmış su + az sitrik asit',alt:'Düşük etanollü su.',ratio:12,stages:3,temp:45,hours:2.5,ph:'5–6',
  resin:{type:'Gıda sınıfı makro gözenekli polimerik reçine',capacity:35,wash:2,eluent:'Etanol %40 (h/h)',ethanol:40,elute:3,purity:35,loadBVh:2.5,eluteBVh:1.5},
  evapC:'45–55',vac:'80–120 mbar',solids:45,brix:'≈45–50 °Bx',id:'safflower',
  spray:{carrier:'md18',ratio:1.5,feed:32,inlet:'160–175',outlet:'80–90',moisture:4,why:'Isıya görece dayanıklı suda çözünen sarı.'},
  why:'Sarı pigment suda çözünür. Kırmızı kartamin suda çok az çözünür.',
  stop:'Kırmızı ton sızıyorsa pH ve teması denetleyin.',note:'Reçineyle saflaştırılan ürünün gıda mı katkı mı sayılacağını önceden doğrulayın.'},
 lycopene:{name:'Likopen (domates posası)',raw:'Kurutulmuş domates kabuğu',dry:true,rawDM:92,pigment:1.5,rec:80,sol:70,
  route:'solvent',solvent:'Etil asetat (lisanslı kapalı tesis)',alt:'Süperkritik CO₂, yağ yardımcı çözücü.',ratio:8,stages:4,temp:50,hours:4,ph:'uygulanmaz',density:.90,flammable:true,
  evapC:'40–55',vac:'100–200 mbar',solids:95,brix:'Likopen % ve kalıntı çözücü ölçülür',id:'lycopene',
  spray:{carrier:'osa_starch',ratio:5,feed:33,inlet:'160–175',outlet:'80–88',moisture:4,why:'Kristal likopen yağda dağıtılır, sonra kapsüllenir.',emulsion:true},
  why:'Yağda çözünür ve kabukta yoğunlaşır.',stop:'Işık, oksijen ve 60 °C üstü.'},
 carrot:{name:'Turuncu havuç suyu (beta-karoten)',raw:'Turuncu havuç · haşlanmış, ince kıyım',dry:false,rawDM:12,pigment:.08,rec:60,sol:75,
  route:'aqueous',press:true,cloud:true,solvent:'Arıtılmış su ile tek durulama + limon suyu',alt:'Kalsiyum tuzuyla karoteni çöktürüp santrifüjlemek rengi yoğunlaştırır, ayrı deneme ister.',ratio:.5,stages:1,temp:25,hours:.75,ph:'4,2–4,5',
  evapC:'50–60',vac:'100–150 mbar',solids:65,brix:'≈65–68 °Bx',id:'carrot_juice',
  spray:{carrier:'md10',ratio:1.2,feed:35,inlet:'150–170',outlet:'75–85',moisture:4,why:'Havucun şekeri yapışkandır. Maltodekstrin tozu kuru ve akıcı tutar.'},
  good:'En yalın turuncu. Çözücü yok, renklendirici gıda adayıdır.',bad:'Renk gücü düşüktür, şeker ve havuç tadı gelir.',why:'Karoten suda çözünmez, havuç suyunda asılı küçük parçacıklarda durur.',stop:'Işık ve hava. Renk parçacıkta olduğu için ince filtre rengi atar.',note:'Saf beta-karoten (E160a) bu hatla elde edilmez. O ürün sentez, fermantasyon veya özel çözücü tesisi ister, hazır süspansiyon olarak alınır.'},
 polyphenol:{name:'Diğer suda çözünen pigment (genel deneme)',raw:'Kurutulmuş bitki · 1–3 mm',dry:true,rawDM:90,pigment:20,rec:75,sol:220,
  route:'aqueous',solvent:'Arıtılmış su, gerekirse %20–40 etanol',alt:'pH taraması ile su.',ratio:10,stages:3,temp:50,hours:3,ph:'3–6 taranır',
  evapC:'45–55',vac:'80–120 mbar',solids:40,brix:'≈40 °Bx',id:null,
  spray:{carrier:'md10',ratio:2.5,feed:26,inlet:'150–170',outlet:'75–85',moisture:4,why:'İlk denemede güvenli orta değer.'},
  why:'Pigment bilinmiyorsa önce 100 g ölçekte su, asitli su ve %40 etanol karşılaştırılır.',stop:'Kimliği bilinmeyen ekstraktı gıdaya koymayın.'}
 };
 // Other ways to run the same pigment. Each one patches the base profile; numbers stay trial assumptions.
 const VARIANTS={
  anthocyanin:{
   sulu:{label:'sulu, reçinesiz (E-kodsuz aday)',food:true,resin:null,route:'aqueous',rec:72,solids:65,brix:'≈65 °Bx',evapC:'45–50',spray:{ratio:.8,feed:35},good:'Alkol ve reçine yok. Şeker ve tat birlikte kaldığı için renklendirici gıda adayıdır.',bad:'Renk gücü düşük, şeker yüksek. Toz daha yapışkan olur.'},
   etanollu:{label:'%40 asitli etanollü',resin:null,route:'solvent',solvent:'Gıda sınıfı etanol %40 (h/h) + sitrik asit',density:.94,flammable:true,ratio:4,rec:90,temp:40,solids:55,brix:'≈50–55 °Bx, alkol uçurulduktan sonra',good:'Renk kazanımı yüksektir, reçine gerekmez.',bad:'Yanıcı çözücü ve geri kazanım sistemi ister.'}},
  betanin:{pres:{label:'pres suyu (E-kodsuz aday)',food:true,press:true,raw:'Kırmızı pancar · ince kıyım, pres',solvent:'Arıtılmış su ile tek durulama + limon suyu',ratio:.5,stages:1,rec:62,temp:20,hours:.75,good:'En yalın yol. Az su uçurulur, enerji düşer.',bad:'Renk kazanımı daha düşük, toprak tadı ve şeker kalır.'}},
  phycocyanin:{dondur:{label:'dondur-çöz hücre açmalı',solvent:'Soğuk su + sitrat tampon, iki dondur-çöz çevrimi',ratio:10,rec:75,hours:16,temp:10,good:'Hücre daha iyi açılır, daha az su kullanılır.',bad:'Süre ve dondurma enerjisi artar. Uzun bekleme mikrobiyoloji ister.'},
   yalin:{label:'yalnız suyla (E-kodsuz aday)',food:true,solvent:'Soğuk arıtılmış su',ratio:12,rec:55,hours:3,temp:20,good:'Tampon tuzu eklenmez, renklendirici gıda adayıdır.',bad:'Renk kazanımı düşer, yosun kokusu daha belirgin kalır.'}},
  lycopene:{aseton:{label:'asetonlu',solvent:'Gıda sınıfı aseton (lisanslı kapalı tesis)',density:.79,rec:75,temp:45,good:'Suya da karıştığı için az nemli posada bile rengi çeker.',bad:'Çok yanıcıdır, konsantreye şeker ve su da taşır.'}},
  curcumin:{asetat:{label:'etil asetatlı',solvent:'Gıda sınıfı etil asetat (lisanslı kapalı tesis)',density:.90,rec:88,temp:50,good:'Şeker ve reçineyi daha az alır, kristalleştirme kolaylaşır.',bad:'Yanıcıdır, kalıntı sınırı ve koku denetimi ister.'}},
  paprika:{etanol:{label:'etanollü',solvent:'Gıda sınıfı etanol %96',density:.79,ratio:8,rec:72,temp:50,solids:85,good:'Hekzan kullanılmaz, belge talebi olan müşteriye daha uygundur.',bad:'Renk kazanımı düşer, şeker de gelir. Fazla ham madde gerekir.'}},
  lutein:{asetat:{label:'etil asetatlı',solvent:'Gıda sınıfı etil asetat (lisanslı kapalı tesis)',density:.90,rec:85,good:'Hekzan kullanılmaz.',bad:'Yanıcıdır, kazanım biraz düşer.'}},
  chlorophyll:{aseton:{label:'asetonlu',solvent:'Gıda sınıfı aseton %90 (lisanslı kapalı tesis)',density:.81,ratio:6,rec:88,temp:35,hours:2.5,good:'Daha hızlı ve daha yüksek kazanım.',bad:'Çok yanıcıdır, düşük parlama noktası için özel hat ister.'}},
  annatto:{dusuk:{label:'düşük alkali',solvent:'%0,5 potasyum hidroksit çözeltisi',ratio:6,stages:3,temp:55,hours:3,rec:75,good:'Aşındırıcı daha az, renk daha az yıpranır.',bad:'Daha çok sıvı uçurulur, kazanım düşer.'}},
  safflower:{sulu:{label:'sulu, reçinesiz (E-kodsuz aday)',food:true,resin:null,route:'aqueous',ratio:10,rec:78,solids:55,brix:'≈55 °Bx',spray:{ratio:1,feed:35},good:'Alkolsüz hat. Renklendirici gıda adayıdır.',bad:'Renk gücü düşük, çiçeksi tat kalır.'}},
  polyphenol:{etanollu:{label:'%40 etanollü',route:'solvent',solvent:'Gıda sınıfı etanol %40 (h/h)',density:.94,flammable:true,rec:85,good:'Hem su hem alkol seven pigmenti alır.',bad:'Yanıcı çözücü hattı gerekir.'}}};
 // Plants that share one line. range: g pigment per kg raw material reported in open papers; `pigment` is the working middle value.
 const PLANT={anthocyanin:{carrot:{name:'Siyah havuç antosiyanini',raw:'Siyah havuç · 3–5 mm dilim',range:[1.5,1.8]},
   potato:{name:'Mor patates antosiyanini',raw:'Mor patates · 3–5 mm dilim',rawDM:25,pigment:1,sol:60,range:[.9,1.8],tip:'Nişasta 60 °C üstünde jelleşir ve kolonu tıkar, sıcaklığı 50 °C’de tutun.'},
   cabbage:{name:'Kırmızı lahana antosiyanini',raw:'Kırmızı lahana · 3–5 mm kıyım',rawDM:9,pigment:.25,sol:55,range:[.25,.25],tip:'Çeşide göre çok değişir, tek bir yayın değeri bulundu. Kükürtlü koku kalırsa reçine yıkamasını uzatın.'},
   radish:{name:'Kırmızı turp antosiyanini',raw:'Kırmızı turp · 3–5 mm dilim',rawDM:6,pigment:.3,sol:40,range:[.11,.6],tip:'Renk kabuktadır. Turp kokusu reçine yıkaması ve vakumla azalır.'},
   elderberry:{name:'Mürver antosiyanini',raw:'Mürver meyvesi · sapsız, ezilmiş',rawDM:20,pigment:5,sol:120,range:[2,15.6],tip:'Yalnız olgun meyve kullanın. Ham meyve, sap ve çekirdek siyanojenik bileşik taşır, ısıl işlem şarttır.'},
   grape:{name:'Üzüm kabuğu antosiyanini (E163)',raw:'Kurutulmuş siyah üzüm posası · çekirdeksiz',dry:true,rawDM:90,pigment:8,sol:150,ratio:10,range:[.8,18.5],tip:'Şarap ve üzüm suyu posası sülfit taşıyabilir. Sülfiti ölçün, alerjen beyanı gerekebilir.'},
   hibiscus:{name:'Hibiskus antosiyanini',raw:'Kurutulmuş hibiskus çanak yaprağı · 2–4 mm',dry:true,rawDM:90,pigment:25,sol:400,ratio:15,range:[25,33],tip:'Yaprağın kendi asidi pH’ı 2,5 dolayına indirir. Sitrik asidi pH ölçmeden eklemeyin.'},
   butterfly:{name:'Kelebek sarmaşığı antosiyanini',raw:'Kurutulmuş kelebek sarmaşığı çiçeği · bütün veya iri kırık',dry:true,rawDM:90,pigment:5,sol:350,ratio:15,temp:55,ph:'5,5–6,5 (mavi), 3,0–3,5 (mor)',why:'Rengi ternatin adlı antosiyanindir. pH 6 dolayında mavi, asitte mordur.',stop:'pH 7’nin üstünde yeşile döner, 60 °C üstünde uzun beklerse solar.',tip:'Mavi istiyorsanız asit eklemeyin. Asit eklerseniz ürün mor olur.',law:'Kelebek sarmaşığı AB ve Türkiye’de izinli gıda rengi değildir, ABD’de bazı ürünlerde onaylıdır. Kilodaki 5 g pigment benim varsayımımdır, doğrulanmış bir değer bulamadım. İlk iş çiçeği ölçtürün.'}},
  // Gardenia: 8.6 g crocins per kg is one open figure (PMC9333430, fruit after geniposide removal). Butterfly pea: no verified figure found, 5 g/kg is an assumption.
  safflower:{gardenia:{name:'Gardenya sarısı (krosin)',raw:'Kurutulmuş gardenya meyvesi · kabuğu kırılmış, 2–4 mm',pigment:8.6,sol:320,ratio:12,temp:50,ph:'5–6',range:[8.6,8.6],
    resin:{type:'Gıda sınıfı makro gözenekli polimerik reçine',capacity:25,wash:3,eluent:'Önce %20 etanolle renksiz genipositi atın, sonra sarıyı etanol %70 (h/h) ile alın',ethanol:70,elute:3,purity:30,loadBVh:2,eluteBVh:1},
    why:'Krosin, suda çözünen ender karotenoitlerdendir. Meyvedeki geniposit renksizdir ama enzimle maviye döner ve sarıyı yeşertir, bu yüzden ayrılır.',stop:'Renk yeşile dönerse, ürün 60 °C’yi geçerse veya ışıkta beklerse.',tip:'Genipositi son üründe ölçün. Kalırsa sarı renk zamanla yeşile kayar.',
    law:'Gardenya sarısı AB ve Türkiye’de izinli gıda rengi değildir. Bu hattı yalnız izin veren ülkeye ihracat için kurun, alıcıdan o ülkenin izin metnini isteyin.'}},
  chlorophyll:{spinach:{name:'Ispanak klorofili',raw:'Kurutulmuş ıspanak yaprağı · 1–3 mm'},nettle:{name:'Isırgan klorofili',raw:'Kurutulmuş ısırgan yaprağı · 1–3 mm'},alfalfa:{name:'Yonca klorofili',raw:'Kurutulmuş yonca yaprağı · 1–3 mm'}}};
 const profileOf=(id,v)=>{const p=PIGMENTS[id],x=v&&Object.hasOwn(VARIANTS,id)&&Object.hasOwn(VARIANTS[id],v)?VARIANTS[id][v]:null;return x?{...p,...x,name:p.name+' · '+x.label,spray:{...p.spray,...x.spray||{}}}:p};
 const num=(v,d)=>v===undefined||v===null||v===''?d:typeof v==='number'?v:/^\s*\d+(?:[.,]\d+)?\s*$/.test(String(v))?Number(String(v).replace(',','.')):NaN;
 const need=(ok,msg)=>{if(!ok)throw Error(msg)};
 const within=(v,a,b,label)=>{need(Number.isFinite(v)&&v>=a&&v<=b,label+' '+String(a).replace('.',',')+'–'+String(b).replace('.',',')+' aralığında olmalı.');return v};
 function sprayFeed(input){
  const concentrateKg=within(num(input.concentrateKg),1e-6,1e7,'Konsantre (kg)'),
   solids=within(num(input.solids),.1,99.9,'Konsantre kuru maddesi (%)'),ratio=within(num(input.ratio),0,50,'Taşıyıcı oranı'),
   carrierDM=within(num(input.carrierDM,95),50,100,'Taşıyıcı kuru maddesi (%)'),feed=within(num(input.feed),5,60,'Besleme kuru maddesi (%)'),
   moisture=within(num(input.moisture,4),.1,20,'Toz nemi (%)'),recovery=within(num(input.recovery,85),1,100,'Toz geri kazanımı (%)');
  const extractDry=concentrateKg*solids/100,carrierDry=extractDry*ratio,carrierKg=carrierDry/(carrierDM/100),dry=extractDry+carrierDry;
  const total=dry/(feed/100),water=total-concentrateKg-carrierKg;
  // A negative value means the concentrate is too dilute for the requested feed solids.
  const dilute=water<-1e-9,feedKg=dilute?concentrateKg+carrierKg:total,actual=dry/feedKg*100;
  const theoretical=dry/(1-moisture/100),powder=theoretical*recovery/100;
  return {recovery,extractDry,carrierKg,carrierDry,waterKg:dilute?0:Math.max(0,water),feedKg,feedSolids:actual,dilute,
   missingRemoval:dilute?-water:0,theoretical,powder,evaporated:feedKg-theoretical,carrierShare:carrierDry/dry*100};
 }
 function design(input={}){
  let p=Object.hasOwn(PIGMENTS,input.pigment)?profileOf(input.pigment,input.variant):null;need(p,'Pigment türünü seçin.');
  need(!input.variant||p!==PIGMENTS[input.pigment],'Bu yöntem bu pigment için tanımlı değil.');
  const plant=Object.hasOwn(PLANT,input.pigment)&&Object.hasOwn(PLANT[input.pigment],input.plant||'')?PLANT[input.pigment][input.plant]:null;if(plant){const {name,range,tip,law,...rest}=plant;if(p.resin===null)delete rest.resin;p={...p,...rest,name:p.name.replace(PIGMENTS[input.pigment].name,name),range,tip}}
  const raw=within(num(input.rawKg,100),.01,1e6,'Ham madde (kg)'),dm=within(num(input.rawDM,p.rawDM),1,100,'Ham madde kuru maddesi (%)'),
   pigment=within(num(input.pigment_g,p.pigment),.001,900,'Pigment (g/kg)'),ratio=within(num(input.ratio,p.ratio),.5,60,'Sıvı oranı (L/kg)'),
   recovery=within(num(input.recovery,p.rec),1,100,'Kazanım (%)'),evapRate=within(num(input.evapRate,50),.1,1e6,'Evaporatör kapasitesi (kg/saat)'),
   columns=within(num(input.columns,p.route==='solvent'?3:2),1,12,'Kolon sayısı'),bulk=within(num(input.bulk,p.dry?.35:.5),.05,1.5,'Yığın yoğunluğu (kg/L)');
  need(Number.isInteger(columns),'Kolon sayısı tam sayı olmalı.');
  const density=p.density||1,dryRaw=raw*dm/100,solutes=Math.min(raw*p.sol/1000,dryRaw*.95),pigmentKg=raw*pigment/1000*recovery/100;
  need(pigmentKg<=dryRaw,'Pigment miktarı kuru maddeden fazla olamaz.');
  const liquidL=raw*ratio,liquidKg=liquidL*density,insoluble=Math.max(0,dryRaw-solutes),rawWater=raw-dryRaw;
  // Drained bed keeps liquid. Dry plant keeps 1.2 L per kg insoluble solids; fresh pulp pressed to about 17 % dry matter keeps 5 L. Both are explicit assumptions.
  const held=Math.min(insoluble*(p.dry?1.2:5),liquidL*.6),miscellaKg=Math.max(.001,liquidKg+(density===1?rawWater:0)-held*density+Math.max(solutes,pigmentKg));
  const bedL=raw/bulk*1.25/columns,diameter=Math.cbrt(bedL/1000/Math.PI),height=4*diameter;
  const spec={bedL,diameter,height,columns,freeboard:25};
  let resin=null,entering=miscellaKg,dry=Math.max(solutes*.9,pigmentKg);
  if(p.resin){
   // Bed must hold the pigment and also pass the whole extract within 12 hours; weak plants are limited by the second.
   const r=p.resin,volume=Math.max(pigmentKg*1000/r.capacity/.7,miscellaKg/(r.loadBVh*12)),eluate=volume*r.elute,ethanolL=eluate*r.ethanol/100;
   // Two alternating columns. Load time uses miscella volume over one resin bed.
   resin={volume,type:r.type,wash:volume*r.wash,eluate,ethanolKg:ethanolL*.79,eluent:r.eluent,loadHours:miscellaKg/(volume*r.loadBVh),
    eluteHours:r.elute/r.eluteBVh,loadBV:miscellaKg/volume,loadBVh:r.loadBVh,eluteBVh:r.eluteBVh,washBV:r.wash,eluteBV:r.elute,diameter:Math.cbrt(volume/1000/Math.PI)};
   resin.height=4*resin.diameter;dry=pigmentKg/(r.purity/100);entering=ethanolL*.79+(eluate-ethanolL)+dry;
  }
  const concentrate=dry/(p.solids/100),evaporate=Math.max(0,entering-concentrate),hours=evaporate/evapRate;
  const feed=sprayFeed({concentrateKg:concentrate,solids:p.solids,ratio:p.spray.ratio,feed:p.spray.feed,moisture:p.spray.moisture,recovery:input.collect>0&&input.collect<=100?input.collect:85});
  const flammable=!!p.flammable||!!p.resin,out={id:input.pigment,variant:input.variant||null,profile:p,raw,rawDM:dm,pigmentG:pigment,ratio,recovery,liquidL,liquidKg,held,miscellaKg,pigmentKg,
   bed:spec,resin,dry,concentrate,evaporate,evapRate,hours,feed,strength:pigmentKg/concentrate*100,powderStrength:pigmentKg/feed.theoretical*100,flammable,caustic:!!p.caustic};
  out.steps=steps(out);out.warnings=warnings(out);return out;
 }
 const f=(v,d=1)=>Number(v).toLocaleString('tr-TR',{maximumFractionDigits:Math.abs(v)<1?3:d});
 function steps(o){
  const p=o.profile,r=o.resin,s=[];
  const add=(title,how,why,watch)=>s.push({title,how,why,watch});
  add('Ham maddeyi hazırla',f(o.raw)+' kg '+p.raw+'. '+(p.cloud?'Yıkayın, soyun, 90 °C suda 5 dakika haşlayın, sonra kıyın.':p.tank?'Kuru, küfsüz ve kokusuz olmalı. Topakları 500 µm elekten geçirin.':p.dry?'Kuru, küfsüz ve yabancı maddesiz olmalı. İnce tozu eleyin.':'Yıkayın, sapını alın, eşit parçalayın.'),
   p.tank?'Topaksız toz suda eşit ıslanır.':'Eşit parça, sıvının yatağın her yerinden aynı hızda geçmesini sağlar.',p.tank?'Bu ham madde toz olduğu için kolona doldurulmaz, tankta çekilir.':'İnce toz kolonu tıkar. İri parça rengi içinde tutar.');
  if(p.press)add('Presle','Kıyımı bez veya vidalı presle sıkın, posayı '+f(o.liquidL)+' L suyla bir kez durulayıp yeniden sıkın. Limon suyuyla pH '+p.ph+' yapın.','Su az eklendiği için sonra az su uçurulur.','Kıyımı bekletmeyin, hava rengi soldurur.');
  else if(p.tank){
  add('Çözücüyü hazırla',p.solvent+': '+f(o.liquidL)+' L ('+f(o.ratio)+' L / kg ham madde). pH '+p.ph+'. Sıcaklık '+p.temp+' °C.',p.why,p.stop);
  add('Tankta çek ve santrifüjle','Tozu karıştırırken sıvıya yavaşça verin, yavaş devirde ≈'+f(p.hours)+' saat tutun. Sonra soğutmalı santrifüjle mavi sıvıyı yeşil çamurdan ayırın.','İnce toz kolonda sıkışıp akışı durdurur. Tank ve santrifüj aynı işi tıkanmadan yapar.','Köpürtmeyin, köpük proteini bozar. Sıvının rengini 30 dakikada bir ölçün, artış durunca bitirin.');
  }else{
  add('Kolonu doldur','Her biri yaklaşık '+f(o.bed.bedL)+' L yatak alan '+o.bed.columns+' kolon. İç çap ≈'+f(o.bed.diameter*100)+' cm, yatak boyu ≈'+f(o.bed.height*100)+' cm. Alt ve üstte paslanmaz elek.',
   'Boy/çap oranı 4 seçildi. Sıvı böylece kanal açmadan ilerler.','Doldururken bastırmayın. Üstte %25 şişme payı bırakın.');
  add('Çözücüyü hazırla',p.solvent+': '+f(o.liquidL)+' L ('+f(o.ratio)+' L / kg ham madde). '+(p.ph==='uygulanmaz'?'pH ayarı yok.':'pH '+p.ph+'.')+' Sıcaklık '+p.temp+' °C.',p.why,p.stop);
  add('Kolonu ters akımla çalıştır','Taze çözücü en fakir kolona, zengin sıvı en taze kolona girer. '+p.stages+' kademe, toplam ≈'+f(p.hours)+' saat. Aşağıdan yukarı yavaş ıslatın, sonra yukarıdan aşağı süzün.',
   'Ters akım aynı rengi daha az çözücüyle alır.','Çıkışın rengini 30 dakikada bir aynı seyreltmeyle ölçün. Artış durunca bitirin.');
  }
  if(p.cloud)add('Kaba elekten geçir','150–200 µm elek. Daha ince filtre kullanmayın.','Renk suda çözünmüş değildir, asılı parçacıklardadır.','Süzülen sıvı berraklaştıysa renk elekte kalmıştır, geri katın.');
  else add('Süz ve posayı boşalt','Kaba elek, sonra 25–50 µm ve 5–10 µm filtre. Yatakta ≈'+f(o.held)+' L sıvı kalır'+(p.dry?'':' (presledikten sonra)')+', süzdürün'+(o.profile.flammable?' ve posadaki çözücüyü kapalı sistemde geri kazanın.':p.dry?' veya presleyin.':' ve presleyin.'),
   'Bulanık sıvı evaporatörü ve reçineyi kirletir.',o.profile.flammable?'Çözücülü posayı açık alana çıkarmayın.':'Posayı bekletmeyin, küflenir.');
  // Phycocyanin is a protein and stays above an ultrafilter. Betanin (about 550 g/mol) passes it, so the clear permeate is kept.
  if(o.id==='phycocyanin')add('Ultrafiltrasyonla arındır ve koyulaştır','Önce mikrofiltrasyon, sonra 30–50 kDa ultrafiltrasyon. Üstte kalan mavi sıvıyı alın. Ürünü 35 °C altında tutun.','Fikosiyanin büyük bir proteindir, membranın üstünde kalır. Su, tuz ve küçük şekerler geçer.','Geçen sıvı maviyse membran yırtık veya gözeneği büyüktür. Durun.');
  else if(p.route==='membrane')add('Membranla durult, sonra koyulaştır','Mikrofiltrasyon veya ultrafiltrasyondan geçen berrak kırmızı sıvıyı alın. İsterseniz 150–300 Da nanofiltrasyonla ön koyulaştırma yapıp üstte kalanı alın. Ürünü 35 °C altında tutun.','Betanin küçük moleküldür, ultrafiltreden geçer. Protein, pektin ve bulanıklık üstte kalır. Rengi nanofiltrasyon tutar.','Ultrafiltrenin üstünde kalan kısmı ürün sanmayın. Nanofiltrasyondan geçen su kırmızıysa kayıp vardır.');
  if(r)add('Reçine kolonunda saflaştır',
   r.type+', ≈'+f(r.volume)+' L (çap ≈'+f(r.diameter*100)+' cm, boy ≈'+f(r.height*100)+' cm). Yükleme '+f(r.loadBVh)+' BV/saat, ≈'+f(r.loadHours)+' saat. Yıkama '+f(r.washBV)+' BV asitli su. Rengi '+f(r.eluteBV)+' BV '+r.eluent+' ile alın, '+f(r.eluteBVh)+' BV/saat.',
   'Reçine rengi tutar, şeker ve tuz geçer. BV, reçine yatağının hacmidir.','Çıkışta giriş renginin %5’i görünürse yüklemeyi kesin, kolon dolmuştur.');
  if(p.route==='solvent'||r)add('Çözücüyü geri kazan','Kapalı vakum evaporatörü + yoğuşturucu. Ürün '+p.evapC+' °C, '+p.vac+'.','Alkol veya çözücü gıdada kalmamalı, ayrıca tekrar kullanılır.','Kalıntı çözücü analizi sınırın altına inmeden sonraki adıma geçmeyin.');
  else if(o.id!=='phycocyanin')add('Vakumda koyulaştır','Ürün '+p.evapC+' °C, '+p.vac+'.','Vakum suyu düşük sıcaklıkta uçurur, renk korunur.','Köpük yükselirse vakumu yavaş açın.');
  add('Bitiş noktasını belirle','≈'+f(o.evaporate)+' kg sıvı uzaklaşınca ≈'+f(o.concentrate)+' kg konsantre kalır. Hedef %'+p.solids+' kuru madde ('+p.brix+'). '+f(o.evapRate)+' kg/saat '+(o.id==='phycocyanin'?'membranda':'evaporatörde')+' ≈'+f(o.hours)+' saat.',
   'Kuru madde ve renk gücü ayrı ölçülür. Brix tek başına rengi göstermez.','Ölçülen değer hesaptan %10’dan fazla saparsa durup kayıp noktasını arayın.');
  add('Standartlaştır ve sakla','Renk gücünü ölçün, hedefe seyreltin. pH, mikrobiyoloji ve ağır metal analizini alın. 4 °C, ışıksız, havasız ambalaj.','Her hasat farklıdır. Standartlaştırma müşteriye hep aynı rengi verir.','Parti numarası olmadan depoya almayın.');
  if(p.tip)s[0].watch+=' '+p.tip;
  return s;
 }
 function sprayLesson(o){
  const s=o.profile.spray,b=o.feed;
  return [
   {title:'Beslemeyi tart',how:f(o.concentrate)+' kg konsantre + '+f(b.carrierKg)+' kg taşıyıcı + '+f(b.waterKg)+' kg su = '+f(b.feedKg)+' kg besleme, %'+f(b.feedSolids)+' kuru madde.',why:s.why,watch:b.dilute?'Konsantre fazla sulu. Önce ≈'+f(b.missingRemoval)+' kg su daha uçurun veya daha düşük kuru maddeyi kabul edin.':'Taşıyıcının kendi nemini de hesaba katın.'},
   {title:'Taşıyıcıyı çöz',how:'Suyu 40–50 °C yapın, taşıyıcıyı yavaş serpin, 20–30 dakika karıştırın. Gam arabik kullanıyorsanız tam ıslanması için dinlendirin.',why:'Topak kalan toz nozulu tıkar.',watch:'Köpürtmeyin. Hava, tozu hafif ve oksijene açık yapar.'},
   s.emulsion?{title:'Emülsiyon yap',how:'Yağlı rengi sulu faza ince akışla verin. Yüksek devirli karıştırıcı, sonra 200–400 bar homojenizatör, iki geçiş.',why:'Damlacık ne kadar küçükse duvar maddesi onu o kadar iyi sarar.',watch:'Üstte yağ halkası varsa kurutmayın.'}
    :{title:'Rengi ekle',how:'Konsantreyi 25–35 °C’ye soğuyan karışıma ekleyin. pH’ı pigmentin aralığında doğrulayın.',why:'Sıcak karışıma eklenen pigment daha kurutucuya girmeden zarar görür.',watch:'pH kaymasını küçük asit ilaveleriyle düzeltin, yazın.'},
   {title:'Süz ve kurut',how:'100–150 µm elek. Hava girişi '+s.inlet+' °C, çıkışı '+s.outlet+' °C. Çıkış sıcaklığını besleme debisiyle ayarlayın.',why:'Çıkış sıcaklığı tozun nemini ve renk kaybını belirler.',watch:'Duvara yapışma varsa çıkışı düşürüp taşıyıcıyı artırın. Islak toz varsa beslemeyi azaltın.'},
   {title:'Topla ve ölç',how:'Teorik toz ≈'+f(b.theoretical)+' kg, %'+f(b.recovery,0)+' toplamayla ≈'+f(b.powder)+' kg. Nem hedefi %'+s.moisture+'.',why:'Toplanan toz ile teorik toz arasındaki fark kayıptır.',watch:'Renk gücünü kuru maddeye göre besleme ile karşılaştırın. Bu, renk tutunma oranıdır.'}];
 }
 function warnings(o){
  const w=[];
  if(o.profile.flammable)w.push('Yanıcı çözücü. Ex-proof kapalı hat, gaz algılama, topraklama, yetkili proje ve eğitimli operatör olmadan denemeyin. Mutfak tipi ocak veya açık kap kullanmayın.');
  else if(o.resin)w.push('Renk alma adımında alkol kullanılır. Reçine kolonu, tank ve evaporatör alkol buharına uygun olmalı.');
  if(o.caustic)w.push('Kuvvetli alkali cildi ve gözü yakar. Gözlük, eldiven ve yavaş ilave zorunlu. Alkaliyi suya ekleyin, suyu alkaliye değil.');
  if(o.feed.dilute)w.push('Konsantre, istenen besleme kuru maddesi için fazla sulu.');
  if(o.profile.spray.emulsion)w.push('Bu pigment suda çözünmez. Tozdan önce emülsiyon adımı şarttır.');
  if(o.resin&&o.resin.loadHours>12.01)w.push('Yükleme 12 saati aşıyor. İkinci reçine kolonu ekleyin veya ekstraktı önce koyulaştırın.');
  if(o.profile.note)w.push(o.profile.note);
  w.push('Sayılar başlangıç varsayımıdır. Lot analizi ve küçük kolon denemesi olmadan hat siparişi vermeyin.');
  return w;
 }
 const LINE=T('Yıkama ve parçalama','Ekstraksiyon kolonları (ters akım)','Kaba ve ince filtre','Reçine kolonu veya membran','Vakum evaporatörü + yoğuşturucu','Standartlaştırma tankı','Homojenizatör (yağlı pigment)','Sprey kurutucu + siklon + filtre','Elek, metal dedektörü, dolum');
 const api={PIGMENTS,VARIANTS,PLANT,LINE,design,sprayFeed,sprayLesson,format:f};
 if(typeof module!=='undefined')module.exports=api;else root.CLColumn=api;
})(globalThis);
