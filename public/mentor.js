'use strict';
// Local mentor. Turns one plain sentence into complete starting recipes, steps, risks and rule-based
// expert reviews. Runs on the device, never calls a model and never sends text anywhere.
// Every percentage is a generic trial starting point, not a validated or permitted level.
(function(root){
 const node=typeof module!=='undefined';
 const C=node?require('./ingredient-catalog.js'):root.CLCatalog,L=node?require('./column-line.js'):root.CLColumn,E=node?require('./evaluation.js'):root.CLEval,D=node?require('./designer.js'):root.CLDesigner,N=node?require('./ingredient-notes.js'):root.CLNotes,A=node?require('./aroma.js'):root.CLAroma,G=node?require('./grades.js'):root.CLGrades;
 const {get,fold}=C,f=L.format,round=(v,n=4)=>Number(v.toFixed(n));

 const COLOURS=[['purple','mor',/\b(mor|eflatun|lila|violet|murdum|menekse|lavanta|patlican reng)/],['pink','pembe',/pembe|gul ?kurusu|gul reng|fusya|somon|flamingo/],['orange','turuncu',/turuncu|mercan|kiremit/,/portakal|seftali|kayisi|havuclu|balkabagi|mango|kavun|mandalina/],
  ['green','yeşil',/yesil|\bmint\b|\bhaki\b/,/fistik|nane|kivi/],['blue','mavi',/mavi|lacivert|turkuaz|\bindigo\b|gok reng/],['yellow','sarı',/\bsari\b|sarisi|\bbal reng|kehribar|altin reng|hardal reng/,/limon|ananas|muz/],['brown','kahverengi',/kahve ?rengi|kahverengi|(?:koyu|acik) kahve|kahve (?:sivi |toz |yagli )?renk|\bten reng|tarcin reng|cikolata reng|findik reng|kestane reng|\bbronz\b|\bkahve (?:os\b|ws\b|yag bazli|yagda|su bazli|tonu?\b)|(?:kremsi|sutlu|acik|koyu) kahve\b/,/karamel|kakao|kola\b/],
  ['black','siyah',/siyah(?! havuc)|kapkara|komur reng/],['white','beyaz',/beyaz|krem reng|fildisi|\bekru\b|kemik reng/,/opak|bulut/],['red','kırmızı',/kirmizi|bordo/,/visne|cilek|nar\b|domates|ketcap|kiraz|frambuaz|ahududu|bogurtlen|karpuz/]];
 // clean: colouring foods and food ingredients without an E code. oil/susp: carried in fat.
 const PIGMENTS={
  red:{water:[['black_carrot'],['red_radish'],['beet'],['carmine'],['elderberry'],['hibiscus'],['grape_skin'],['lycopene_cwd']],oil:[['paprika'],['lycopene']],clean:[['black_carrot_juice'],['radish_juice'],['beet_juice'],['tomato_col']],susp:[['black_carrot_powder'],['beet_powder'],['pepper_ground'],['carmine']]},
  pink:{water:[['beet'],['red_radish'],['carmine']],oil:[],clean:[['beet_juice'],['radish_juice']],susp:[['beet_powder'],['carmine']]},
  purple:{water:[['red_cabbage','spirulina_acid'],['purple_potato','spirulina_acid'],['black_carrot','spirulina_acid'],['black_carrot'],['purple_potato'],['red_cabbage'],['grape_skin'],['beet','spirulina']],oil:[],clean:[['red_cabbage_juice'],['black_carrot_juice'],['purple_potato_juice'],['beet_juice','spirulina']],susp:[['beet_powder','spirulina'],['black_carrot_powder']]},
  blue:{water:[['spirulina'],['spirulina_acid']],oil:[],clean:[['spirulina']],susp:[['spirulina']]},
  green:{water:[['safflower','spirulina'],['safflower','spirulina_acid'],['cu_chlorophyllin'],['chlorophyllin']],oil:[['cu_chlorophyll'],['chlorophyll']],clean:[['safflower','spirulina'],['spinach']],susp:[['safflower','spirulina'],['spinach']]},
  yellow:{water:[['safflower'],['beta_carotene_cwd'],['lutein_cwd']],oil:[['curcumin'],['lutein'],['beta_carotene']],clean:[['safflower'],['turmeric_root'],['carrot_juice']],susp:[['safflower'],['turmeric_root']],cleanOil:[['red_palm']]},
  orange:{water:[['safflower','red_radish'],['beta_carotene_cwd'],['annatto_norbixin']],oil:[['paprika'],['beta_carotene'],['annatto_bixin']],clean:[['carrot_juice'],['safflower','radish_juice'],['pepper_ground']],susp:[['pepper_ground']],cleanOil:[['red_palm']]},
  brown:{water:[['caramel_a'],['caramel_d'],['caramel_c']],oil:[],clean:[['burnt_sugar'],['malt_extract'],['cocoa']],susp:[['cocoa'],['burnt_sugar']]},
  black:{water:[['vegetable_carbon']],oil:[],clean:[],susp:[['vegetable_carbon']]},
  white:{water:[['calcium_carbonate']],oil:[],clean:[['rice_starch']],susp:[['rice_starch']]}};
 const PROCESSED=new Set(['cu_chlorophyll','cu_chlorophyllin','caramel_c','caramel_d']);
 const HALAL=new Set(['carmine','shellac','gelatin','ethanol','ipa']);
 // A plant or dye named in the request leads the answer; one written as unwanted never appears.
 // label|pattern|ids|usual colour
 const PLANTS=`Siyah havuç|(?:siyah|mor|kara) havuc|black_carrot,black_carrot_juice,black_carrot_powder|red
Mor patates|mor (?:tatli )?patates|purple_potato,purple_potato_juice|purple
Kırmızı lahana|(?:kirmizi|mor) lahana|red_cabbage,red_cabbage_juice|purple
Kırmızı turp|(?:kirmizi )?turp|red_radish,radish_juice|red
Üzüm kabuğu|uzum (?:kabugu|posasi)|grape_skin|red
Mürver|murver|elderberry|red
Hibiskus|hibiskus|hibiscus|red
Pancar|pancar|betanin|beet,beet_juice,beet_powder|pink
Spirulina|spirulina|fikosiyanin|spirulina,spirulina_acid|blue
Öğütülmüş zerdeçal|ogutulmus zerdecal(?: koku)?|zerdecal koku|turmeric_root|yellow
Zerdeçal|zerdecal|kurkumin|curcumin,turmeric_root|yellow
Turuncu havuç|turuncu havuc|carrot_juice,beta_carotene|orange
Beta-karoten|(?:beta.?)?karoten|beta_carotene,beta_carotene_cwd|orange
Öğütülmüş kırmızı biber|(?:ogutulmus|toz) (?:kirmizi )?biber|biber tozu|pepper_ground|orange
Paprika|paprika|kapsantin|kirmizi biber|paprika,pepper_ground|orange
Lutein|lutein|kadife cicegi|lutein,lutein_cwd|yellow
Annatto norbiksin|(?:annatto )?norbiksin|annatto_norbixin|orange
Annatto biksin|(?:annatto )?biksin|annatto_bixin|orange
Annatto|annatto|annatto_bixin,annatto_norbixin|orange
Bakır klorofilin|bakir(?:li)? klorofilin|cu_chlorophyllin,cu_chlorophyll|green
Bakır klorofil|bakir(?:li)? klorofil\\w*|e ?141|cu_chlorophyll,cu_chlorophyllin|green
Klorofilin|(?:magnezyum(?:lu)? |mg )?klorofilin|chlorophyllin,chlorophyll|green
Klorofil|(?:magnezyum(?:lu)? |mg )?klorofil|chlorophyll,chlorophyllin|green
Ispanak|ispanak|spinach|green
Allura kırmızısı|allura(?: red| kirmizi\\w*)?|e ?129|allura_lake,allura_red|red
Karmin|karmin|kosnil|carmine|red
Aspir|aspir|safflower|yellow
Domates konsantresi|domates (?:konsantresi|salcasi)|salca|tomato_col|red
Likopen|likopen|lycopene,lycopene_cwd,tomato_col|red
Karamel E150c|e ?150 ?c|amonyak(?:li)? karamel|caramel_c|brown
Karamel E150d|e ?150 ?d|sulfit(?:li)? karamel|caramel_d|brown
Karamel E150a|e ?150 ?a|sade karamel|caramel_a|brown
Karamel|karamel (?:renklendirici|boya|reng\\w*|renk\\w*)|e ?150|caramel_a,caramel_d,caramel_c|brown
Yanık şeker|yanik seker(?: surubu)?|burnt_sugar|brown
Kavrulmuş malt|(?:kavrulmus )?malt(?: ekstrakt\\w*)?\\b|malt_extract|brown
Kakao|kakao(?! ?(?:yag(?! bazli)|lu|krema|sos|dolgu|kapla|urun))|cocoa|brown
Bitkisel karbon|bitkisel (?:karbon|komur)|e ?153|vegetable_carbon|black
Kalsiyum karbonat|kalsiyum karbonat|e ?170|calcium_carbonate|white
Pirinç nişastası|pirinc nisasta\\w*|rice_starch|white
Kırmızı palm yağı|kirmizi palm(?: yag\\w*)?|red_palm|orange`.split('\n').map(x=>{const p=x.split('|');return {label:p[0],re:p.slice(1,-2).join('|'),ids:p.at(-2).split(','),hue:p.at(-1)}});
 // Known by name but without a recipe here: say what it is and what to use instead.
 // Raw material named in an extraction request: pattern | line | plant on that line.
 const SOURCES=[['siyah havuc|mor havuc|kara havuc','anthocyanin','carrot'],['mor (?:tatli )?patates','anthocyanin','potato'],['(?:kirmizi |mor )?lahana','anthocyanin','cabbage'],['turp','anthocyanin','radish'],['murver','anthocyanin','elderberry'],['uzum (?:kabugu|posasi)|enosiyanin|e ?163','anthocyanin','grape'],['hibiskus|hibiscus','anthocyanin','hibiscus'],['kelebek sarmasi','anthocyanin','butterfly'],['antosiyanin','anthocyanin',null],['pancar|betanin','betanin',null],['spirulina|fikosiyanin','phycocyanin',null],['zerdecal|kurkumin','curcumin',null],['paprika|kapsantin|kirmizi biber','paprika',null],['lutein|kadife','lutein',null],['annatto|biksin|norbiksin','annatto',null],
  ['ispanak','chlorophyll','spinach'],['isirgan','chlorophyll','nettle'],['yonca','chlorophyll','alfalfa'],['klorofil','chlorophyll',null],['karmin|kosnil','carmine',null],['aspir','safflower',null],['likopen|domates','lycopene',null],['havuc|(?:beta.?)?karoten','carrot',null],['gardenya(?! mavi)','safflower','gardenia'],['safran','safflower',null]];
 const OTHERS=[['Titanyum dioksit','titanyum|e ?171','white','Titanyum dioksit (E171) AB’de gıdada izinli değildir. Yerine nötr üründe kalsiyum karbonat, asitli üründe pirinç nişastası kullanılır.','titanium_dioxide'],['Gardenya mavisi','gardenya mavi\\w*','blue','Gardenya mavisi AB’de izinli değildir, ABD’de bazı ürünlerde onaylıdır. AB ve Türkiye için spirulina formları önerildi.'],['Gardenya sarısı','gardenya','yellow','Gardenya sarısı (krosin) AB’de izinli renklendirici değildir. Aynı ton için aspir önerildi.'],['Safran','safran','yellow','Safran baharattır, rengini krosin verir. Renk için kullanmak çok pahalıdır, aynı ton için aspir önerildi.'],
  ['Kelebek sarmaşığı','kelebek sarmasi\\w*','blue','Kelebek sarmaşığı AB’de izinli renklendirici değildir, ABD’de bazı ürünlerde onaylıdır. Yerine spirulina formları önerildi.'],['Jagua mavisi','jagua|genipap','blue','Jagua mavisinin AB izin kararı bulunamadı. Yerine spirulina formları önerildi.'],['Kırmızı pirinç (Monascus)','monaskus|monascus|kirmizi pirinc','red','Kırmızı fermente pirinç AB’de renklendirici olarak izinli değildir. Yerine karmin, pancar veya turp kullanılır.','monascus'],['Kök boya','kok ?boya|alizarin','red','Kök boya gıda renklendiricisi olarak AB listesinde yoktur. Yerine karmin, turp veya siyah havuç kullanılır.'],
  ['Riboflavin','riboflavin|b2 vitamini|e ?101\\b','yellow','Riboflavin (E101) ışıkta hızla bozulur ve suda az çözünür. Burada aynı sarı için aspir, kurkumin ve lutein reçeteleri var.'],['Demir oksit','demir oksit\\w*|e ?172',null,'Demir oksit mineral pigmenttir, bitkisel renk değildir ve izni ürüne göre dardır. Burada doğal seçenekler önerildi.'],['Kantaksantin','kantaksantin','orange','Kantaksantinin gıdadaki izni çok dardır. Yerine paprika, beta-karoten veya annatto önerildi.'],
  ['Sentetik boya','tartrazin|gun batimi sarisi|ponso|ponceau|karmoisin|azorubin|parlak mavi|indigotin|e ?(?:102|110|122|124|132|133)\\b',null,'Yazdığınız boya sentetiktir. Bu uygulama doğal renk için reçete kurar, aynı renge uygun doğal seçenekler önerildi.'],['Aronya, karadut ve benzeri meyveler','aronya|karadut|bogurtlen|kizilcik|yaban mersini|visne suyu|nar suyu','red','Bu meyveler de antosiyanin taşır ama burada ayrı reçetesi yok. Mürver ve siyah havuç reçetesini başlangıç alın, dozu kendi konsantrenizin renk gücüyle düzeltin.']];
 // Extraction asked for a source that has no line of its own here: pattern | nearest line | its plant | the honest reason.
 const STANDIN=[['gardenya mavi|genipin','phycocyanin',null,'Gardenya mavisi kolonda hazır çıkmaz. Meyvedeki geniposit önce enzimle genipine çevrilir, sonra amino asitle tepkimeye girip mavi olur. AB’de izinli renklendirici değildir, ABD’de bazı ürünlerde onaylıdır. AB ve Türkiye’ye satılabilecek mavi için spirulina hattını verdim.'],['jagua|genipap','phycocyanin',null,'Jagua mavisinin AB izin kararını bulamadım. Mavi için spirulina hattını verdim.'],['monaskus|monascus|kirmizi pirinc','betanin',null,'Kırmızı pirincin rengi bitkiden çekilmez, küf fermantasyonuyla oluşur. AB’de renklendirici olarak izinli değildir. Kırmızı-pembe için pancar hattını verdim.'],['mor misir','anthocyanin',null,'Mor mısır için doğrulanmış verim değerim yok. Aynı sulu antosiyanin hattını verdim, pigment miktarını kendi analizinizle değiştirin.'],['aronya|karadut|bogurtlen|kizilcik|yaban mersini|visne|nar\\b|kiraz|cilek|ahududu','anthocyanin','elderberry','Bu meyve için doğrulanmış verim değerim yok. Meyveye en yakın hat olan mürver hattını verdim, pigment miktarını ve kuru maddeyi kendi analizinizle değiştirin.'],['yesil cay|siyah cay|cay yapra|uzum cekirde|polifenol|zeytin yapra|kahverengi kabuk|sogan kabu','polyphenol',null,'Bu bitki için genel polifenol hattını verdim. Pigment veya polifenol miktarını kendi analizinizle değiştirin. Ürün renk için satılacaksa izin durumunu ayrıca doğrulayın.']];
 const standIn=t=>STANDIN.find(x=>new RegExp(x[0]).test(t))||null;
 const NO='(?:siz|suz)\\b|(?:li|lu|den|dan|ten|tan|i|u|in|un)?\\s+(?:icermeyen|icermesin|olmadan|olmasin|olmayan|istemiyorum|kullanma\\w*|haric|yerine)';
 function plants(t){
  const named=[],avoid=[],wish=[];let hue=null,rest=t;
  for(const {label,re,ids,hue:colour} of PLANTS){
   const no=new RegExp('(?:'+re+')(?:'+NO+')','g');
   if(no.test(rest)){avoid.push(...ids);rest=rest.replace(no,' ');continue}
   const yes=new RegExp('(?:'+re+')','g');if(yes.test(rest)){named.push(...ids);wish.push({label,ids});hue??=colour;rest=rest.replace(yes,' ')}
  }
  const other=[];for(const [label,re,colour,text,id] of OTHERS)if(new RegExp('(?:'+re+')(?:'+NO+')').test(rest))rest=rest.replace(new RegExp('(?:'+re+')(?:'+NO+')','g'),' ');else if(new RegExp(re).test(rest)){other.push({label,text,...id?{id}:{}});hue??=colour;rest=rest.replace(new RegExp(re,'g'),' ')}
  return {named:[...new Set(named)].filter(i=>!avoid.includes(i)),wish,other,avoid,hue,rest};
 }
 // Application guesses let a beginner start without knowing pH or heat. They are always shown.
 const APPS=[
  // [id, name, pH, hottest step °C, phase, words]. Typical values, always shown as an assumption.
  ['cola','Kola',2.5,30,'water',/\bkola\b(?! reng)|\bkolali/],['beer','Bira',4.3,72,'water',/\bbira\b(?! reng)/],
  ['spirit','Alkollü içecek',4,25,'water',/likor|viski|votka|kokteyl|alkollu ic|\bsarap\b(?! (reng|kirmizi))/],['mineral','Aromalı su / maden suyu',3.5,30,'water',/maden suyu|aromali su\b/],
  ['butter','Margarin / tereyağı',null,65,'oil',/margarin|tereyag\w*\b(?! (reng|sari))|sadeyag|yemeklik yag|kizartma yagi/],['halva','Helva / tahin',null,80,'oil',/\bhelva|tahin/],
  ['whip','Krem şanti',6.6,40,'water',/krem santi/],['pudding','Puding / sütlü tatlı',6.6,95,'water',/puding|sutlac|muhallebi|krem karamel|krem sokola/],
  ['jam','Reçel / meyve dolgusu',3.2,95,'water',/\brecel|marmelat|meyve(li)? (dolgu|preparat|mustahzar|pure)/],['jelly','Jöle / jelatinli tatlı',3.8,80,'water',/\bjole(?! seker)/],['marsh','Marshmallow',5.5,80,'water',/marsmelov|marshmallow|marsmallow/],
  ['pickle','Turşu / salamura',3.5,85,'water',/\btursu|salamura/],['mustard','Hardal',3.7,60,'water',/\bhardal(?! (reng|sari))/],['soy','Soya sosu',4.8,85,'water',/soya sos/],['vinegar','Sirke',2.8,25,'water',/\bsirke/],['soup','Çorba',6,95,'water',/corba(?!\w* cesni)/],
  ['pasta','Makarna / erişte',6.3,98,'water',/makarna|eriste|noodle|yufka/],['cereal','Kahvaltılık gevrek / ekstrüde çerez',6,140,'water',/kahvaltilik gevrek|misir gevreg|ekstrude( cerez)?/],
  ['fish','Surimi / balık ürünü',6.9,88,'water',/surimi|\bbalik\b(?! (cesni|yem))|balik (kofte|ezme|urun)|karides|yengec/],['vmeat','Burger / bitkisel köfte',6.2,75,'water',/burger|(bitkisel|vegan) (et|kofte|sosis|sucuk|salam)\b/],
  ['pan','Draje ve tablet kaplaması',6,50,'water',/\bdraje|(film|tablet|kapsul) kapla|\bkapsul|seker kabug/],['gum','Sakız',6.5,55,'water',/\bsakiz|ciklet/],['floss','Pamuk şeker',6,150,'dry',/pamuk seker|pismaniye/],
  ['sorbet','Sorbe / meyveli buz',3.3,80,'water',/\bsorbe|meyveli buz|buz parmak|granita/],
  ['drink','Asitli içecek',3.2,85,'water',/icecek|\bicecegi|surup|meyve nektari|gazoz|soda|limonata|serbet|meyve suyu|ice tea|soguk cay/],
  ['mayo','Mayonez',3.9,40,'both',/mayonez/],['sauce','Sos / ketçap',3.9,90,'water',/ketcap|\bsos\b|\bsosu/],
  ['yogurt','Yoğurt',4.3,45,'water',/yogurt|ayran|kefir/],['icecream','Dondurma',6.4,80,'water',/dondurma/],
  ['cheese','Peynir',5.4,75,'water',/peynir(?! tozu| cesni)/],['milk','Süt içeceği',6.6,135,'water',/kahve krema\w*|kahve beyazlat\w*|\bsut(u|unu)?\b|sutlu/],
  ['cream','Yağlı krema / dolgu',null,55,'oil',/krema|dolgu|cikolata|kokolin|gofret|waffle|findik ezmesi/],
  ['gummy','Jelibon / yumuşak şeker',3.4,85,'water',/jelibon|jole seker|yumusak seker|lokum/],
  ['candy','Sert şeker',4.5,130,'water',/sert seker|\bakide|bonbon|lolipop|lolly/],
  ['bakery','Fırın ürünü',6.5,98,'water',/kek|biskuvi|ekmek|firin|kurabiye|hamur/],
  ['meat','Et ürünü',5.8,75,'water',/sucuk|sosis|salam(?!ura)|kofte|\bet\b|tavuk|doner/],
  ['snack','Cips / çerez',null,60,'dry',/cips|cerez|kraker|patlamis|kuruyemis/],['mix','Toz çeşni',null,40,'dry',/cesni|baharat/]];
 const phaseOf=b=>APPS.find(a=>a[0]===b.app)?.[4];
 // Cheese gets its annatto in the milk (pH ≈6.6), where norbixin dissolves and then binds to the milk protein.
 const inMilk=(id,b)=>b.app==='cheese'&&id==='annatto_norbixin';
 // “Peynirli cips”, “sütlü çikolata”: the last product named before “için” is the product; words inside a longer name do not count twice.
 const appIn=t=>{const hit=[];for(const a of APPS)for(const m of t.matchAll(new RegExp(a[5].source,'g')))if(!hit.some(h=>m.index<h.to&&m.index+m[0].length>h.at))hit.push({a,at:m.index,to:m.index+m[0].length});return hit.sort((x,y)=>y.at-x.at)[0]?.a||null};
 // The caramel class a brown drink or sauce needs: the charge decides whether it stays clear.
 const CARAMEL_FOR={cola:['caramel_d','Kola asitlidir. E150d negatif yüklüdür ve asitte berrak kalır.'],drink:['caramel_d','Asitli içecekte E150d negatif yüklüdür ve berrak kalır.'],mineral:['caramel_d','Asitli suda E150d berrak kalır.'],beer:['caramel_c','E150c pozitif yüklüdür, bira proteinleriyle çökmez.'],spirit:['caramel_a','E150a yüksek alkolde berrak kalan sınıftır.'],soy:['caramel_c','Tuza dayanıklı E150c seçin.'],vinegar:['caramel_c','Sirkede tuz ve aside dayanıklı E150c denenir. Tortu denemesi yapın.']};
 // “Beyaz çikolata için kırmızı”: the first colour word names the product, not the wish.
 const DESCRIBE=/\bbeyaz (?=cikolata|kuvertur|kokolin|draje|peynir|krema|ekmek|et\b|un\b|leblebi|lokum|jelibon)|\bsiyah (?=cikolata|cay|zeytin|jelibon|ekmek)|\byesil (?=cay|zeytin|elma|mercimek)|\bkirmizi (?=et\b|sarap|mercimek|elma)|\bpembe (?=greyfurt|limonata)|\bsari (?=mercimek|leblebi)/g;
 const SEASONINGS={
  mango:['Mango ve acı biber çeşnisi',/mango\w*( (ve )?(aci(li)? )?biber\w*)?/,'salt:14 sucrose:40 md18:18.2 garlic:3 onion:4 paprika_sweet:4 chili:2 yeast_extract:4 flavour=Mango:3 lemon_powder:2 citric:2.5 malic:1 na_diacetate:1.3 silica:1'],
  seasalt:['Deniz tuzu ve krema çeşnisi',/deniz tuz|tuz\w* (ve )?krema|krema\w* (ve )?tuz/,'salt:22 whey:20 sour_cream:18 md18:24.5 sucrose:6 onion:4 yeast_extract:2 flavour=Krema:1.5 citric:0.5 silica:1.5'],
  sourcream_dill:['Ekşi krema ve dereotu çeşnisi',/(eksi krema|yogurt|krema)\w*.*dereot|dereot\w*.*(eksi krema|yogurt)/,'sour_cream:26 salt:18 whey:15 onion:12 md18:10 sucrose:6 garlic:4 herb_dry=Dereotu:3 yeast_extract:3 citric:1 na_diacetate:1 silica:1'],
  nacho:['Nacho çeşnisi',/nacho(?!.*sos\w* toz)/,'cheese:22 salt:18 tomato:12 whey:10 md18:9 onion:7 sucrose:6 chili:4 garlic:4 paprika_sweet:4 cumin:2 yeast_extract:1 silica:1'],
  peanutty:['Yer fıstıklı çeşni',/yer ?fistig|yer ?fistik/,'salt:20 sucrose:20 peanut:18 md18:16 corn_starch:6 whey:6 onion:4 hvp:4 yeast_extract:2 garlic:1.5 flavour=Kavrulmuş_yer_fıstığı:1.2 chili:0.3 silica:1'],
  milkcorn:['Süt mısırı çeşnisi',/sut(?:lu)? misir/,'sucrose:46 skim_milk:14 salt:12 md18:8.7 whey:8 corn_starch:8 flavour=Süt_mısırı:1.5 turmeric_sp:0.3 silica:1.5'],
  roastcorn:['Kavrulmuş mısır çeşnisi',/(?:kavrulmus|kozlenmis|kozde) misir/,'salt:24 sucrose:20 corn_starch:18 md18:14 whey:8 onion:6 yeast_extract:4 hvp:3 flavour=Kavrulmuş_mısır:1.2 turmeric_sp:0.5 garlic:0.3 silica:1'],
  sweetsour:['Tatlı ekşi çeşni',/tatli ?-?(?: ve)? ?eksi|eksi ?-?(?: ve)? ?tatli/,'sucrose:34 salt:16 md18:14 tomato:9 vinegar_powder:9 onion:5 garlic:3 citric:3 paprika_sweet:3 malic:1 ginger:1 soy_powder:1 silica:1'],
  salsa:['Salsa çeşnisi',/salsa/,'tomato:24 salt:20 onion:12 sucrose:12 md18:7 paprika_sweet:7 garlic:5 chili:4 cumin:3 vinegar_powder:3 citric:1.5 oregano:0.5 silica:1'],
  jalapeno:['Jalapeno biberli çeşni',/jalape/,'salt:20 sucrose:14 md18:14 paprika_sweet:12 onion:11 garlic:8 vinegar_powder:6 chili:5 tomato:4 cumin:1.5 flavour=Jalapeno:1.5 parsley:1 citric:1 silica:1'],
  steak:['Izgara biftek çeşnisi',/biftek|steak|antrikot|\brosto/,'salt:28 onion:14 md18:11 hvp:8 yeast_extract:8 garlic:8 sucrose:6 black_pepper:6 tomato:4 coriander:2.5 paprika_smoked:2 flavour=Izgara_et:1 oregano:0.5 silica:1'],
  bacon:['Füme et (bacon) tipi çeşni',/bacon|beykin/,'salt:26 sucrose:14 md18:13 paprika_smoked:12 hvp:9 onion:8 yeast_extract:6 salt_smoked:5 garlic:3 black_pepper:1.5 flavour=Füme_et_tipi_(bitkisel):1.5 silica:1'],
  grillchicken:['Izgara tavuk çeşnisi',/(?:izgara|kozde|kizarmis|firinda)\w* (?:tavuk|pilic)/,'salt:28 paprika_smoked:12 onion:12 md18:11 garlic:9 sucrose:7 hvp:5 yeast_extract:4 black_pepper:3 coriander:3 salt_smoked:2 oregano:1.5 turmeric_sp:1 flavour=Izgara_tavuk:0.5 silica:1'],
  cheesesauce:['Cheddar peynir sosu tozu',/(peynir|cheddar)\w* sos/,'cheese:28 md18:17.5 whey:16 corn_starch:12 salt:9 skim_milk:8 yeast_extract:3 onion:2 mustard:1 paprika_sweet:1 flavour=Cheddar:0.8 garlic:0.5 silica:0.5 citric:0.4 turmeric_sp:0.3'],
  taco:['Taco ve Meksika çeşnisi',/\btaco|meksika|fajita/,'salt:20 paprika_sweet:16 cumin:14 chili:10 onion:10 garlic:8 tomato:8 corn_starch:5 oregano:4 sucrose:3 citric:1 silica:1'],
  tandoori:['Tandoori çeşnisi',/tandoori|tanduri/,'paprika_sweet:24 salt:18 coriander:14 cumin:12 ginger:8 garlic:8 turmeric_sp:5 chili:4 black_pepper:3 citric:1.5 cinnamon:1 clove:0.5 silica:1'],
  teriyaki:['Soya soslu (teriyaki) çeşni',/teriyaki|soya sos/,'sucrose:28 soy_powder:24 md18:14 salt:12 garlic:6 onion:6 ginger:5 yeast_extract:3 citric:1 silica:1'],
  pickle:['Dereotlu turşu çeşnisi',/\btursu|dereot/,'salt:24 md18:22 vinegar_powder:14 sucrose:8 onion:8 garlic:7 herb_dry=Dereotu:5 na_diacetate:5 citric:3 yeast_extract:2 coriander:1 silica:1'],
  pesto:['Fesleğenli pesto çeşnisi',/pesto|feslegen/,'cheese:20 md18:20 salt:18 herb_dry=Fesleğen:16 garlic:12 sucrose:4 yeast_extract:4 lemon_powder:4 black_pepper:1 silica:1'],
  truffle:['Trüflü çeşni',/\btruf/,'md18:30 salt:26 mushroom:14 onion:8 yeast_extract:8 cheese:6 garlic:4 flavour=Trüf:1.5 silica:1.5 black_pepper:1'],
  sweetbbq:['Tatlı barbekü çeşnisi',/tatli (?:ve )?(?:fume )?(?:barbeku|bbq)|(?:barbeku|bbq)\w* (?:ve )?tatli/,'sucrose:38 salt:17 tomato:9 md18:7.3 paprika_smoked:7 paprika_sweet:6 onion:6 garlic:4 vinegar_powder:2 yeast_extract:1.5 flavour=Karamel:0.8 citric:0.4 silica:1'],
  seedcoat:['Ayçekirdeği kaplama sosu tozu',/cekirde\w*.*(?:kaplama|sos|tuzlu)|(?:kaplama|sos)\w*.*cekirde/,'salt:58 corn_starch:16 tapioca_dextrin:12 md18:8 sucrose:4 yeast_extract:1 silica:1'],
  smoky:['Füme ve ızgara çeşnisi',/\bfume|\bisli|\btutsu|izgara|duman/,'salt:22 paprika_smoked:18 sucrose:16 onion:10 garlic:8 md18:6.5 yeast_extract:6 tomato:5 salt_smoked:4 black_pepper:3 citric:0.5 silica:1'],
  cigkofte:['Çiğ köfte çeşnisi',/cig ?kofte/,'paprika_sweet:24 salt:20 chili:14 cumin:12 garlic:8 onion:8 black_pepper:6 tomato:5 sumac:2 silica:1'],
  sucuk:['Sucuk çeşnisi',/sucuk/,'salt:30 paprika_sweet:18 cumin:14 garlic:14 black_pepper:8 chili:6 sucrose:4 allspice:3 coriander:2 silica:1'],
  sausage:['Sosis ve salam çeşnisi',/sosis|salam/,'salt:40 paprika_sweet:12 black_pepper:12 coriander:10 garlic:8 sucrose:8 mustard:4 ginger:3 allspice:2 silica:1'],
  fish:['Balık çeşnisi',/balik|karides|deniz urun/,'salt:28 lemon_powder:14 onion:12 garlic:10 paprika_sweet:10 black_pepper:6 coriander:6 sucrose:5 parsley:4 md18:4 silica:1'],
  lahmacun:['Lahmacun harcı çeşnisi',/lahmacun|pide harc/,'salt:26 paprika_sweet:24 cumin:12 onion:10 black_pepper:9 garlic:8 sumac:5 chili:5 silica:1'],
  pizza:['Pizza çeşnisi',/pizza/,'oregano:20 salt:18 tomato:18 garlic:14 onion:12 paprika_sweet:10 black_pepper:4 sucrose:3 silica:1'],
  cajun:['Cajun çeşnisi',/cajun|kajun/,'paprika_sweet:28 salt:22 garlic:12 onion:12 black_pepper:8 chili:8 oregano:6 sucrose:3 silica:1'],
  marinade:['Et ve tavuk marinasyon çeşnisi',/marinasyon|marine|marinat/,'salt:26 paprika_sweet:20 garlic:12 onion:12 sucrose:10 lemon_powder:6 black_pepper:5 oregano:4 coriander:4 silica:1'],
  bbq:['Barbekü çeşnisi',/barbeku|bbq|mangal/,'salt:22 sucrose:24 paprika_sweet:7 paprika_smoked:7 onion:9 garlic:6 tomato:10 md18:5.5 black_pepper:1.5 vinegar_powder:4 citric:0.8 yeast_extract:2.2 silica:1'],
  cheddar:['Cheddar peynirli çeşni',/cheddar|\bcedar\b/,'cheese=Cheddar_peyniri_tozu:38 whey:20 salt:15 md18:8 yeast_extract:4 paprika_sweet:4 corn_starch:3.5 onion:3 garlic:1 flavour=Cheddar:1 citric:0.6 na_diacetate:0.5 turmeric_sp:0.4 silica:1'],
  cheese:['Peynir çeşnisi',/peynir|cheddar|parmesan/,'cheese:35 whey:22 salt:15 md18:10 yeast_extract:4 onion:4 garlic:1.5 na_diacetate:0.5 citric:0.5 paprika_sweet:3 corn_starch:3.5 silica:1'],
  ranch:['Ranch çeşnisi',/ranch|\brenc\b/,'sour_cream:24 onion:16 salt:16 whey:14 md18:9.5 garlic:8 sucrose:4 yeast_extract:3 parsley:2.5 black_pepper:1 citric:1 silica:1'],
  vinegar:['Tuz ve sirke çeşnisi',/sirke/,'md18:32 salt:28 vinegar_powder:15 sucrose:7 na_diacetate:6 onion:5 citric:3 yeast_extract:2 garlic:1 silica:1'],
  honeymustard:['Ballı hardal çeşnisi',/\bbal(li)?\b.*hardal|hardal.*\bbal/,'salt:20 sucrose:18 md18:18 honey_powder:15 mustard:10 onion:6 vinegar_powder:5 garlic:3 turmeric_sp:2 citric:1 yeast_extract:1 silica:1'],
  yogurtherb:['Yoğurtlu yeşillik çeşnisi',/yogurt\w*\W+(?:ve )?(?:yesillik|ot\b|otlu|bahce)|(?:yesillik|otlu)\w*\W+(?:ve )?yogurt/,'sour_cream=Yoğurt_tozu:26 salt:18 whey:14 onion:11 md18:11 sucrose:5 garlic:5 parsley:2.5 herb_dry=Dereotu:2 yeast_extract:2 citric:1.5 na_diacetate:1 silica:1'],
  yogurt:['Yoğurtlu çeşni',/yogurt/,'sour_cream=Yoğurt_tozu:30 whey:18 salt:18 md18:11.5 onion:8 sucrose:6 garlic:3 yeast_extract:2 citric:1.5 na_diacetate:1 silica:1'],
  sourcream:['Ekşi krema ve soğan çeşnisi',/eksi krema|sour cream|krema.*sogan/,'sour_cream:28 onion:20 salt:17 whey:15 sucrose:6 md18:5.5 yeast_extract:3 garlic:2.5 citric:1 parsley:1 silica:1'],
  ketchup:['Ketçap aromalı çeşni',/ketcap|domates/,'tomato:28 sucrose:24 salt:18 vinegar_powder:8 onion:6 md18:6 paprika_sweet:5 garlic:2 citric:1.5 cinnamon:0.3 clove:0.2 silica:1'],
  mustard:['Hardal çeşnisi',/hardal/,'sucrose:24 salt:20 md18:18 mustard:14 vinegar_powder:7 onion:6 yeast_extract:3 garlic:2 turmeric_sp:2 citric:1 na_diacetate:1 black_pepper:1 silica:1'],
  doner:['Döner çeşnisi',/doner/,'salt:28 onion:14 paprika_sweet:10 cumin:8 coriander:8 garlic:7 black_pepper:7 md18:7 oregano:4 sucrose:4 allspice:2 silica:1'],
  meatball:['Köfte çeşnisi',/kofte/,'salt:30 cumin:14 paprika_sweet:14 onion:14 black_pepper:8 garlic:8 coriander:5 allspice:2 oregano:2 md18:2 silica:1'],
  chili_lemon:['Acı limonlu çeşni',/\baci\w*(?: biber\w*)?\W+(?:ve )?limon\w*|limon\w*\W+(?:ve )?aci\w*(?: biber\w*)?/,'salt:28 lemon_powder:14 paprika_sweet:14 sucrose:12 md18:8.5 chili:8 onion:6 garlic:5 citric:3 silica:1.5'],
  lemon:['Limonlu çeşni',/limon/,'salt:30 lemon_powder:16 sucrose:14 md18:13.5 onion:8 garlic:5 citric:3.5 coriander:3 parsley:2 black_pepper:2 yeast_extract:2 silica:1'],
  curry:['Köri çeşnisi',/\bkori\b|curry/,'turmeric_sp:24 coriander:24 salt:14 cumin:12 md18:9 black_pepper:5 garlic:4 onion:4 chili:3 silica:1'],
  hot:['Acı biber çeşnisi',/\baci\w*(?: biber\w*)?|\bhot\b/,'salt:26 sucrose:16 paprika_sweet:14 md18:11.2 chili:10 onion:8 garlic:6 tomato:4 yeast_extract:3 citric:0.8 silica:1'],
  gardenherb:['Bahçe otlu çeşni',/bahce ot|yesillik|^(?!.*sarimsak).*\botlu/,'salt:26 md18:17 onion:12 garlic:8 parsley:8 sucrose:7 oregano:5 herb_dry=Fesleğen_ve_dereotu:5 lemon_powder:5 yeast_extract:4 black_pepper:2 silica:1'],
  garlicherb:['Sarımsaklı ve otlu çeşni',/sarimsak|akdeniz/,'salt:24 garlic:22 md18:14 onion:12 parsley:6 sucrose:6 yeast_extract:5 oregano:4 lemon_powder:4 black_pepper:2 silica:1'],
  onionring:['Soğan çeşnisi',/sogan/,'onion:32 salt:24 md18:16 sucrose:12 whey:6 garlic:4 yeast_extract:4 black_pepper:1 silica:1'],
  soup:['Çorba ve bulyon çeşnisi',/corba|bulyon|et suyu/,'salt:45 onion:12 corn_starch:12 yeast_extract:10 md18:8.5 sucrose:5 garlic:3 parsley:1.5 black_pepper:1.2 turmeric_sp:0.8 silica:1'],
  caramelsweet:['Karamelli tatlı çeşni',/karamel/,'sucrose:60 md18:15 skim_milk:10 salt:6 whey:6 flavour=Karamel:1.5 silica:1.5'],
  popcorn:['Patlamış mısır çeşnisi',/patlamis misir|popcorn|\bmisir(?! nisasta| unu)/,'salt:32 cheese:24 whey:16 md18:14 onion:6 yeast_extract:4 paprika_sweet:3 silica:1'],
  fries:['Patates kızartması çeşnisi',/patates/,'salt:34 paprika_sweet:20 onion:12 garlic:10 sucrose:7 black_pepper:5 md18:5 oregano:3 chili:3 silica:1'],
  pepper:['Karabiber çeşnisi',/karabiber|kara biber/,'salt:32 black_pepper:16 md18:15 onion:12 sucrose:8 garlic:7 yeast_extract:4 coriander:3 lemon_powder:2 silica:1'],
  mushroomy:['Mantarlı çeşni',/mantar/,'salt:24 md18:22 onion:12 mushroom:10 whey:10 sour_cream:6 yeast_extract:6 garlic:5 sucrose:2.5 black_pepper:1 parsley:0.5 silica:1'],
  paprika:['Paprika çeşnisi',/paprika|biber/,'paprika_sweet:30 salt:22 sucrose:14 onion:10 md18:8.2 tomato:6 garlic:5 yeast_extract:3 citric:0.8 silica:1'],
  butter:['Tereyağlı çeşni',/tereyag/,'salt:24 whey:22 md18:18 skim_milk:12 sour_cream:10 sucrose:6 onion:3 yeast_extract:2.5 flavour=Tereyağı:1.2 turmeric_sp:0.3 silica:1'],
  chicken:['Tavuk çeşnisi',/tavuk|pilic/,'salt:30 paprika_sweet:14 md18:12.5 onion:12 garlic:9 sucrose:6 coriander:4 yeast_extract:4 black_pepper:3 turmeric_sp:2 oregano:2 citric:0.5 silica:1'],
  salty:['Sade tuzlu çeşni',/\bsade\b|klasik tuzlu|(?:tuzlu|tuz) cesni/,'salt:62 md18:17 sucrose:6 corn_starch:6 yeast_extract:5 hvp:3 silica:1'],
  spice:['Karışık baharat çeşnisi',/baharatli|(?:karisik|genel) baharat/,'salt:26 paprika_sweet:14 onion:12 coriander:10 cumin:9 garlic:8 md18:7 black_pepper:5 sucrose:4 chili:2 oregano:1 turmeric_sp:1 silica:1']};
 // The snack carries the seasoning, it does not name the taste: “mısır çerezi için bacon çeşnisi” is bacon.
 const SNACK=/^.*?\b(?:cips\w*|cerez\w*|kraker\w*|noodle|(?:patlamis )?misir(?: cerez\w*)?|aycekirde\w*|kuruyemis\w*|patates(?: cips\w*)?)(?: ureticisi)? icin /,tasteOf=t=>t.replace(SNACK,'');
 // A taste named in the request but not built into the chosen profile is added, the rest shrinks in proportion.
 const TASTES=[['Acı',/\baci(li)?\b(?! badem)|\bhot\b/,'chili:4',99],['Limon',/limon/,'lemon_powder:5 citric:0.6',4],['Mango',/mango/,'flavour=Mango:2.5',1],['Bal',/\bbal(li)?\b/,'honey_powder:8',5],['Sarımsak',/sarimsak/,'garlic:6',7],['Soğan',/sogan/,'onion:6',8],['Füme',/\bfume|\bisli\b|duman/,'paprika_smoked:7',4],['Peynir',/peynir|cheddar|parmesan/,'cheese:12',8],['Domates',/domates/,'tomato:8',5],['Kekik',/kekik/,'oregano:4',2],['Karabiber',/karabiber/,'black_pepper:4',3],['Kimyon',/kimyon/,'cumin:6',4],['Hardal',/hardal/,'mustard:6',3],['Sumak',/sumak/,'sumac:6',4],['Zencefil',/zencefil/,'ginger:3',2],['Mantar',/mantar/,'mushroom:7',4],['Paprika',/paprika|tatli biber|\bbiberli/,'paprika_sweet:10',9],['Sirke',/sirke/,'vinegar_powder:7 na_diacetate:1',4],['Trüf',/\btruf/,'flavour=Trüf:1.5',1]];
 function addTastes(rows,text,said){
  let out=rows.map(r=>({...r}));
  for(const [name,re,more,enough] of TASTES){
   const m=re.exec(text);if(!m||new RegExp('^\\w*(?:siz|suz)\\b|^\\w* (?:icermeyen|olmadan|olmasin|istemiyor)').test(text.slice(m.index+m[0].length)))continue;
   const add=rowsFrom(more),lead=add[0];if((out.find(r=>r.id===lead.id&&(!lead.label||r.label===lead.label))?.pct||0)>=enough)continue;
   // One named flavour per recipe keeps the label and the tasting simple.
   const old=lead.id==='flavour'&&out.find(r=>r.id==='flavour');if(old){old.label=old.label.replace(/ aroması, toz$/,'')+' ve '+lead.label.toLocaleLowerCase('tr');continue}
   const total=add.reduce((a,r)=>a+r.pct,0),keep=new Set(['silica','salt']),give=out.filter(r=>!keep.has(r.id)&&!add.some(x=>x.id===r.id)),sum=give.reduce((a,r)=>a+r.pct,0);
   for(const r of give)r.pct=round(r.pct*(1-total/sum),2);
   for(const r of add){const have=out.find(x=>x.id===r.id);if(have)have.pct=round(have.pct+r.pct,2);else out.push(r)}
   const big=out.reduce((a,r)=>r.pct>a.pct?r:a);big.pct=round(big.pct+100-out.reduce((a,r)=>a+r.pct,0),3);
   said.push({ok:true,ask:name,text:'İstediğiniz tat için '+add.map(r=>'%'+f(r.pct)+' '+(r.label||get(r.id).name).toLocaleLowerCase('tr')).join(' ve ')+' eklendi, diğer maddeler orantılı azaltıldı. Tadımla ayarlayın.'});
  }
  return out.filter(r=>r.pct>0);
 }
 // Where a seasoning goes and how much: [pattern, place, low %, high %, when].
 const SERVE=[[/cekirde/,'Kabuklu çekirdeğe',4,8,'Tozu eşit ağırlıkta 40 °C suda topaksız açın. Tamburda dönen sıcak çekirdeğe püskürtün, 110–130 °C’de nemi %4 altına inene kadar kurutun.'],[/corba|bulyon|et suyu/,'1 litre sıcak suya',1,1.8,'Kaynama bitince ekleyip 2 dakika karıştırın.'],[/cig ?kofte/,'Çiğ köfte harcına',3,5,'Yoğurmanın başında, bulgurla birlikte verin.'],[/kofte|lahmacun|kiyma/,'Kıymaya',2.5,4,'Et 4 °C altındayken, yoğurmanın başında verin.'],[/sucuk/,'Sucuk hamuruna',5,6,'Et 0–2 °C’deyken kıyma makinesinden önce verin. Nitrit bu karışımda yoktur, kürleme tuzunu yetkili reçeteyle ayrı tartın.'],[/sosis|salam/,'Et hamuruna',3.5,4.5,'Kuterin başında, buz eklenmeden önce verin. Nitrit bu karışımda yoktur.'],
  [/doner|marinasyon|marine|marinat/,'Ete',3,5,'Yağ ve suyla bulamaç yapıp 4 °C’de 12–24 saat bekletin.'],[/patlamis misir|popcorn|\bmisir/,'Patlamış mısıra',4,7,'Sıcak yağ püskürttükten hemen sonra tamburda verin.'],[/cips|cerez|kraker|kuruyemis/,'Cips veya çereze',5,8,'Kızartma çıkışında, yüzey sıcak ve hafif yağlıyken tamburda verin.'],[/sos\w* toz|toz sos/,'Sıcak suya veya süte',12,20,'80–85 °C’ye ısıtıp 3 dakika karıştırın, nişasta kıvamı bu sıcaklıkta kurar.'],[/patates/,'Kızarmış patatese',1.5,2.5,'Yağdan çıkar çıkmaz serpin.'],[/balik|karides|deniz/,'Balığa',2,3,'Pişirmeden 20–30 dakika önce yüzeye serpin.'],[/tavuk|pilic|\bet\b|biftek|pirzola/,'Ete veya tavuğa',2,3,'Pişirmeden en az 1 saat önce yüzeye verin.'],[/pizza/,'Pizza sosuna',1,2,'Sosa pişirmeden önce, kalanını fırın çıkışında yüzeye verin.'],[/\bkori\b|curry|pilav|yemek/,'Yemeğe',.8,1.5,'Yağda 30 saniye ısıtıp açın, sonra suyu ekleyin.'],[/peynir|cheddar|krema|barbeku|bbq|ketcap|limon|\baci|paprika|biber|yogurt/,'Cips veya çereze',5,8,'Yüzey sıcak ve hafif yağlıyken tamburda verin. Et ürününde %2–3 ile başlayın.']];
 function serving(text,rows,more=1){
  const [,where,l0,h0,when]=SERVE.find(x=>x[0].test(text))||[0,'Ürüne',2,4,'Pişirmeden önce eşit dağıtın.'],low=round(l0*more,1),high=round(h0*more,1),mid=(low+high)/2,salt=saltOf(rows);
  const shell=/cekirde/.test(text);return where+' %'+f(low)+' – '+f(mid)+' – '+f(high)+' ('+(where.startsWith('1 litre')?'':'1 kg ürüne ')+f(low*10)+' – '+f(mid*10)+' – '+f(high*10)+' g) ile üç numune yapın. '+when+' Orta dozda ürüne yaklaşık %'+f(salt*mid/100,2)+' tuz girer.'+(shell?' Kabuklu çekirdekte tuzun büyük bölümü kabukta kalır.':salt*mid/100>2?' Bu yüksektir, ürünün kendi tuzunu azaltın.':'');
 }
 // The plain juice concentrate behind each purified plant pigment.
 const JUICE={black_carrot:'black_carrot_juice',beet:'beet_juice',red_radish:'radish_juice',purple_potato:'purple_potato_juice',red_cabbage:'red_cabbage_juice'};
 const GLAZES={
  light:['Karnaubalı parlatma yağı','Jelibon ve şekerlemede en basit, vegan ve ince film','oil','mct:96.8 carnauba:3 toco_mix:0.2',85,false],
  vegan:['Vegan yağ-mum parlatıcı','Draje, jelibon ve şekerlemede ince parlak film','oil','mct:89.8 carnauba:6 candelilla:4 toco_mix:0.2',85,false],
  classic:['Balmumu ve karnaubalı parlatıcı','Yapışmayı da azaltan esnek film','oil','mct:88 carnauba:5 beeswax:5 lecithin_sf:1.8 toco_mix:0.2',85,false],
  choco:['Çikolata draje için sulu parlatma','Kakao yağını yumuşatmadan parlak film kurar','water','water:46 gum_arabic:36 glucose_syrup:10 sucrose:7.8 k_sorbate:0.1 citric:0.1',70,false],
  seal:['Gam arabik astar','Drajede parlatmadan önce yağ ve nem geçişini kesen kat','water','water:45.8 gum_arabic:42 glucose_syrup:12 k_sorbate:0.1 citric:0.1',70,false],
  sealfast:['Alkollü gam arabik astar','Daha hızlı kuruyan, koruyucusuz astar','water','water:41 gum_arabic:42 glucose_syrup:12 ethanol:5',30,false],
  aqueous:['Alkolsüz sulu mum emülsiyonu','Yanıcı çözücü kullanmadan parlatma','emulsion','water:78 carnauba:12 gum_arabic:5.8 sucrose_ester:4 k_sorbate:0.2',90,false],
  pastry:['Pasta ve meyve parlatıcısı','Meyve, tart ve pastada berrak jel kat','water','water:38 glucose_syrup:40 sucrose:18 tapioca_dextrin:2 pectin:1.2 citric:0.4 na_citrate:0.3 k_sorbate:0.1',85,false],
  sugar:['E-kodsuz şeker-dekstrin parlatıcı','Draje, kuruyemiş ve meyvede ince, berrak ve E kodsuz film','water','water:40 glucose_syrup:38 sucrose:14 tapioca_dextrin:8',85,false],
  bakery:['Yumurtasız fırın parlatıcısı','Fırından önce sürülen vegan parlak kat','emulsion','water:82 pea_protein:8 md18:8 sunflower:1.8 lecithin_sf:0.2',60,false],
  powder:['Toz parlatıcı (suyla açılır)','Kullanıcı sıcak suyla açar, koruyucu gerekmez, nakliyesi ucuzdur','dry','tapioca_dextrin:40 md18:32 sucrose:28',85,false],
  shellacthin:['Püskürtmelik ince şellak','Tabancayla ince ve hızlı kuruyan parlak son kat','alcohol','ethanol:89 shellac:10 acetylated_mg:1',30,true],
  shellac:['Şellak bitiş katı','En yüksek parlaklık, nem bariyeri','alcohol','ethanol:70 shellac:25 acetylated_mg:5',30,true]};

 /* ---------- the strength and the trade shorthand of a request ---------- */
 const NOT_STRENGTH='etanol|alkol|seker|tuz|kuru|nem|yag(?! bazli|da)|kakao|brix|verim|indirim|dolgu|su\\b(?! bazli)|sut|asit|protein|maltodekstrin|doz|kazanim|randiman|polisorbat|pgpr|lesitin|gliserin|fistik|findik|daha|az\\b|fazla|kayip|dogal|bitkisel(?! karbon)|vegan|saf\\b|hammadde|ham madde|karisim|oran';
 const plain=x=>Number(/^\d{1,3}([. ]\d{3})+$/.test(x)?x.replace(/[. ]/g,''):x.replace(',','.'));
 // Finds the wanted strength of the product and, when the person says so, the strength of the drum in stock.
 function strengthIn(t){
  const marks=[],re=/(?:%|\byuzde )\s?(\d{1,3}(?:[.,]\d+)?)|(\d{1,3}(?:[.,]\d+)?)\s?%|(\d{1,3}(?:[. ]\d{3})+|\d+(?:,\d+)?)\s?(?:cu\b|renk birimi|kuvvet\w*)|\brenk gucu\w* (\d{1,3}(?:[. ]\d{3})+|\d+(?:,\d+)?)/g;
  for(const m of t.matchAll(re)){
   const pct=m[1]??m[2],value=plain(pct??m[3]??m[4]),after=t.slice(m.index+m[0].length,m.index+m[0].length+42),before=t.slice(Math.max(0,m.index-34),m.index);
   if(!(value>0)||pct&&(value>100||new RegExp('^(?:\'?\\w{0,3})?\\s*(?:'+NOT_STRENGTH+')').test(after)||/(?:doz|nem|kuru madde|kazanim|verim)\w*\s*$/.test(before)))continue;
   const stock=/(?:elim|stok|depo|hammadde|ham madde|tedarik)\w*[^%\d]{0,30}$/.test(before)||/^(?:'?l[iu]k)?(?: [a-z-]+){1,3}?(?:den|dan|(?<!karo)ten|tan|inden|undan|ndan|nden|yla|yle|iyle|uyla|[nkl]le|[nkl]la)\b/.test(after)&&!/^(?: [a-z-]+){0,3}? (?:sprey|ekstraks|kolon)/.test(after);
   marks.push({value,unit:pct?'%':'CU',stock,cwd:/^ ?(?:cwd|cws)\b/.test(after)});
  }
  // “6 CWD”, “%4 WS”, “10 OS”: the number in front of the trade code is the strength.
  if(!marks.some(x=>!x.stock)){const m=/(\d{1,3}(?:[.,]\d+)?) ?(?:cu )?(?:ws|cws|cwd|os)\b/.exec(t);if(m&&!marks.some(x=>x.value===plain(m[1])))marks.push({value:plain(m[1]),unit:'kod',stock:false})}
  // “E18 spirulina” is the class of the powder in the drum.
  const e=/\be ?(\d{1,2})\b(?= (?:sinif\w* )?(?:spirulina|fikosiyanin))|(?:spirulina|fikosiyanin) e ?(\d{1,2})\b/.exec(t);if(e)marks.push({value:Number(e[1]||e[2]),unit:'CU',stock:true});
  // Two strengths without a word for the stock: the one written at a dispersible powder is the raw material.
  const free=marks.filter(x=>!x.stock);if(free.length>1){const c=free.find(x=>x.cwd)||free.find(x=>x.hue==null&&x.unit==='%'&&x.value===Math.max(...free.map(y=>y.value)));if(c)c.stock=true}
  const want=marks.find(x=>!x.stock)||null,own=marks.find(x=>x.stock)||null;
  return {want:want&&{value:want.value,unit:want.unit},own:own&&{value:own.value,unit:own.unit,cwd:!!own.cwd}};
 }
 // WS, CWS, CWD, OS on a label, and “colour on salt”.
 const shorthand=t=>({ws:/\b(?:ws|cws)\b/.test(t),cwd:/\bcwd\b|soguk suda (?:dagil|cozun)/.test(t),os:/\bos\b/.test(t),plated:/(?:tuz|maltodekstrin|seker|tasiyici)\w* (?:uzerin|ustun)\w*|emdiril|yedirilmis toz/.test(t)});
 // Solid foods with a fat phase: an oil dispersible colour is a normal choice there even though the food holds water.
 const FAT_OK=new Set(['gum','bakery','candy','meat','vmeat','cheese','icecream','cereal','mayo','snack','mix']);

 function number(text,re){const m=re.exec(text);return m?Number(m[1].replace(',','.')):null}
 // “Müşterim gazoz üretiyor, mor WS istiyor”: the customer's food is the application, the rest is the order.
 // “Yeşilimsi sarı” is a yellow: the first word only names its undertone.
 const UNDER=/\b(?:yesil|sari|mavi|kirmizi|mor|turuncu|pembe|kahverengi|gri)[iu]?ms[iu]\b/g;
 const said=t=>{const m=/^(?:benim |bir |yeni )?musteri(?:m|miz|lerim|nin|)\b (.+?),? (?:uretiyor\w*|uretir|yapiyor\w*|satiyor\w*|ureticisi|ureten(?: bir)? firma\w*|fabrikasi|firmasi)\b[, ]*(?:ve |icin |onun icin |bizden |benden )*(.+)$/.exec(t);
  return m?m[1]+' icin '+m[2]:t.replace(/^(?:benim |bir |yeni )?musteri(?:m|miz)\b /,'')};
 function parse(input){
  const raw=typeof input==='string'?input:String(input?.text||''),t=said(C.stem(raw).replace(/\s+/g,' ').trim()),shell=/draje\w* (seker )?(kapla|kabu)|seker kabug/.test(C.stem(raw)),o=typeof input==='object'&&input?input:{};
  const assumed=[],set=(k,v,label)=>{assumed.push(label);return v};
  const source=SOURCES.find(x=>new RegExp(x[0]).test(t))||null,pigmentInText=source?.[1]||null;
  // “Ekstrakt” as an ingredient asks for a recipe; as something to obtain it asks for the line.
  const product=APPS.some(x=>x[5].test(t))||/renklendirici|\bmalt ekstrakt|maya ekstrakt/.test(t),draw=/ekstraks|ekstrakte|kolon(?! tipi (sprey|spray|kurut|puskurt))|ozutle|pigment\w* (uret|elde|cikar|al\b|ayir)|(ekstrakt|ekstre|ozut)\w* (uret|elde|cikar|hazirla|yap|al\b|proses|hatti)/.test(t)||/ekstrakt|ekstre\b|ozut/.test(t)&&!product;
  const split=/^(.*?)\bicin\b(.*)$/.exec(t),wanted=split&&split[2].trim(),hueWord=x=>COLOURS.some(c=>c[2].test(x)||c[3]?.test(x)),tintFor=!!split&&!/parlat|glaze|cesni|baharat|marinasyon|bulyon|sos\w* toz|toz sos|kaplama|muhur|\bastar|\bharc/.test(wanted)&&!A.wants(t)&&!A.fruit(t)&&(hueWord(wanted)||/renklendirici|\breng?k?\b|\brengi/.test(wanted)||PLANTS.some(p=>new RegExp(p.re).test(wanted)));
  const plantAroma=draw&&!source&&!standIn(t)&&!/pigment|\brenk|\brengi/.test(t)&&A.plant(t);
  let family=o.family||(plantAroma?'aroma':draw&&!/ekstrakt(i|tan|ten)? ile|ekstrakt tozu ile/.test(t)?'extraction':tintFor||/titanyum|e ?171\b|allura|tartrazin/.test(t)&&!/parlatici|parlatma/.test(t)?'colour':/parlatici|parlatma|\bglaze|draje kapla|gam arabik\w* (?:\w+ )?(?:kaplama|cozelti|solusyon|astar)|gomalak|\bsellak|muhurleme|yapisma\w* onle|kaplama (?:cozelti|solusyon|yag)|renkli kaplama/.test(t)?'glaze':/cesni|baharat|marinasyon|sos\w* toz|toz sos/.test(t)?'seasoning':A.wants(t)||A.fruit(t)?'aroma':/bulyon/.test(t)?'seasoning':'colour');
  let plant=family==='colour'?plants(t.replace(/mavi ?-? ?yesil/g,'turkuaz').replace(UNDER,' ')):{named:[],wish:[],other:[],avoid:[],hue:null,rest:t},side=plant.rest.split(/\bicin\b/).slice(1).join(' '),bare=plant.rest.replace(DESCRIBE,' '),colour=COLOURS.find(x=>x[0]===o.colour)||COLOURS.find(x=>x[2].test(side))||COLOURS.find(x=>x[2].test(bare))||(/beyaz (cikolata|kuvertur|kokolin|peynir)/.test(plant.rest)?null:COLOURS.find(x=>x[2].test(plant.rest)))||COLOURS.find(x=>x[0]===plant.hue)||COLOURS.find(x=>x[3]?.test(plant.rest)),at=(family==='aroma'?A.product(t):t).replace(/\b(sut|sutlu|yogurt|yogurtlu|ayran|kefir) icece\w*/g,'$1'),app=APPS.find(x=>x[0]===o.app)||(/cikolata|kokolin/.test(at)&&/draje/.test(at)&&!shell?APPS.find(x=>x[0]==='cream'):appIn(at.split(/\bicin\b/)[0])||appIn(at));
  // A cola that is not brown is simply a coloured soft drink.
  if(app?.[0]==='cola'&&!o.app&&colour&&!['brown','black'].includes(colour[0]))app=APPS.find(x=>x[0]==='drink');
  if(!colour&&pigmentInText&&family==='colour'&&!plant.avoid.length)colour=COLOURS.find(x=>x[0]===(pigmentInText==='anthocyanin'?'red':null));
  if(family==='colour'&&!colour)colour=set('colour',COLOURS.find(x=>x[0]==='red'),'Renk yazılmadı, kırmızı varsayıldı.');
  const ft=t.replace(/\S+ (tozu|sivisi|konsantresi|ekstrakti)( ile|ndan|nden)\b/g,' ');const code=family==='colour'?shorthand(t):{};let form=o.form||(code.plated?'dry':/sprey|spray|puskurt|besleme cozelti/.test(ft)?'spray':/emulsiyon|emulgator/.test(ft)?'emulsion':/yag bazli|yagda|yag fazi|yagli|suspansiyon/.test(ft)?'oil':/kuru karisim|toz pacal|toz karisim/.test(ft)?'dry':code.os?'oil':code.cwd&&!/sivi|sulu|su bazli/.test(ft)?'spray':code.ws&&!/\btoz/.test(ft)||/su bazli|sulu|suda|sivi/.test(ft)?'water':/pacal/.test(ft)?'dry':/\btoz/.test(ft)?'spray':null),powder=form==='spray'&&!o.form&&!code.cwd&&!/sprey|spray|puskurt|besleme cozelti/.test(ft);
  const formAsked=family==='colour'&&!!form,fatty=['oil','both'].includes(app?.[4]);
  if(family==='colour'&&!form)form=set('form',fatty?'oil':app?.[4]==='dry'?'dry':'water','Biçim yazılmadı, '+(app?app[1]+' için ':'')+(fatty?'yağ bazlı':app?.[4]==='dry'?'kuru':'su bazlı')+' seçildi.');
  let ph=o.ph??number(t,/ph ?[:=]? ?(\d{1,2}(?:[.,]\d+)?)/),temp=o.temp??number(t,/(\d{2,3}(?:[.,]\d+)?) ?(?:°|derece|c\b)/);
  if(ph!==null&&!(ph>=1&&ph<=13)){assumed.push('Yazılan pH geçerli aralıkta değildi, kullanılmadı.');ph=null}
  if(temp!==null&&!(temp>=0&&temp<=250)){assumed.push('Yazılan sıcaklık geçerli aralıkta değildi, kullanılmadı.');temp=null}
  if(family==='colour'){
   if(!app)assumed.push('Kullanılacağı ürün yazılmadı. Genel gıda koşulu varsayıldı.');
   if(form==='water'&&!app&&plant.named.includes('annatto_norbixin'))plant.named=['annatto_norbixin',...plant.named.filter(i=>i!=='annatto_norbixin')];
   // Gum base holds almost no water: a dispersion in oil stays dry inside it, so its pH says nothing.
   if(ph===null&&app?.[2]!==null&&!(app?.[0]==='gum'&&form==='oil'&&formAsked)){ph=app?app[0]==='pan'&&colour[0]==='white'?7.5:app[2]:({blue:6,green:6,pink:5,white:7.5,brown:5,black:5}[colour[0]]||4);
    // Without a product the guess must at least suit the pigment the person named.
    const lead=!app&&get(plant.named[0])?.ph,own=lead?Math.min(Math.max(ph,lead[0]+.5),lead[1]-.5):ph;if(own!==ph){ph=own;assumed.push('pH '+f(ph)+' varsayıldı, çünkü '+get(plant.named[0]).name+' pH '+f(lead[0])+'–'+f(lead[1])+' ister. Ürününüzde ölçün.')}else assumed.push('pH '+f(ph)+' varsayıldı. Ürününüzde ölçün.')}
   if(temp===null){temp=app?app[3]:70;assumed.push(app?.[0]==='bakery'?'Fırın 180 °C olsa da ürünün içi ≈98 °C’ye çıkar, hesap buna göre yapıldı. Kabukta renk kaybı daha fazladır.':'En yüksek proses sıcaklığı '+f(temp)+' °C varsayıldı.')}
  }
  let batch=o.batchKg??(()=>{const m=/(\d+(?:[.,]\d+)?) ?(ton|kg|kilo|litre|lt|gram|gr|g)\b/.exec(t);if(!m)return null;const v=Number(m[1].replace(',','.'));return m[2]==='ton'?v*1000:/^g/.test(m[2])?v/1000:v})();
  if(!(batch>0&&batch<=1e6))batch=set('batch',family==='extraction'?100:1,family==='extraction'?'100 kg ham madde varsayıldı.':'1 kg laboratuvar denemesi varsayıldı.');
  const vegan=!!(o.vegan||/\bvegan/.test(t)||app?.[0]==='vmeat'&&/bitkisel/.test(t)),halal=!!(o.halal||/helal/.test(t));
  if(halal)assumed.push('Helal uygunluğu tedarikçi belgesiyle doğrulanmalı. Karmin, şellak, jelatin ve alkol içeren seçenekler geri sıraya alındı.');
  const system=/\bo ?[\/-]? ?w\b|suda? icinde yag|suda yag/.test(t)?'ow':/\bw ?[\/-]? ?o\b|yagda? icinde su|yagda su/.test(t)?'wo':/solubil|cozundurulmus|cozunurlestir/.test(t)?'solubil':null;if(system&&!o.form)form=system==='solubil'?'water':'emulsion';
  const natural=!!o.natural||/\bdogal/.test(t),clean=!!o.clean||/temiz etiket|katkisiz|e.?kod(u)?.?(suz|yok|olma)|dogal renklendirici gida/.test(t),tone=E.tone(t),strong=/koyu|yogun|canli/.test(t),pale=/acik|pastel|soluk/.test(t),light=/seffaf|cam sise|vitrin|isik/.test(t);
  if(family==='colour'&&light)assumed.push('Ürün ışık görecek. Işığa duyarlı renkler geri sıraya alındı.');
  const choco=/cikolata|kokolin|pralin|kakao yag/.test(t)&&!['pan','milk','pudding','icecream'].includes(app?.[0]),cloud=/bulanik|bulutlu|opak icecek/.test(t),clear=!cloud&&/berrak|seffaf/.test(t),sweet=/dondurma|tatli\b|tatlisi|meyve sos|pasta|jole|seker/.test(t),shade=family==='colour'?D.shade(t,colour?.[0]):null;
  const spread=choco&&/krema|surul|ezme/.test(t)&&!/kaplama|draje|tablet|kuvertur/.test(t);
  if(natural&&plant.named.some(i=>/^allura/.test(i))){plant.named=plant.named.filter(i=>!/^allura/.test(i));plant.wish=plant.wish.filter(w=>!/^allura/.test(w.ids[0]));assumed.push('Allura kırmızısı sentetiktir, “doğal” isteğinize uymadığı için çıkarıldı.')}
  if(family==='colour'&&natural)assumed.push('Doğal renk istendi. Bakırla işlenmiş (E141) ve amonyaklı karamel renkler geri sıraya alındı. Etikete “doğal” yazmadan önce mevzuatı kontrol edin.');
  const base=family==='colour'&&choco&&!['brown','black'].includes(colour?.[0])?'Kahverengi kakaolu kütlede '+colour[1]+' görünmez. Müşterinizin tabanı beyaz çikolatalı veya kakao tozsuz, açık renkli olmalı.':null;if(base)assumed.push(base);
  if(shade)assumed.push('Ton '+shade.name+' olarak anlaşıldı. '+shade.note);
  if(family==='colour'&&choco)assumed.push('Çikolata sulu renk kabul etmez. Yağda dağılan seçenekler öne alındı.');
  if(family==='colour'&&cloud)assumed.push('Kalıcı bulanıklık istendi. Yağ damlacıklı emülsiyonlar öne alındı.');
  const stand=family==='extraction'&&!PIGMENTS_OK(o.pigment)?standIn(t):null;
  let pigment=PIGMENTS_OK(o.pigment)||stand?.[1]||pigmentInText;
  if(family==='extraction'&&!pigment){pigment={red:'anthocyanin',purple:'anthocyanin',pink:'betanin',blue:'phycocyanin',yellow:'curcumin',orange:'paprika',green:'chlorophyll'}[colour?.[0]]||'anthocyanin';assumed.push('Ham madde yazılmadı, '+L.PIGMENTS[pigment].name+' seçildi.')}
  const power=family==='colour'?strengthIn(t):{},stock={...o.assay||{}};let want=o.want||power.want||null;
  // “Elimdeki %20 norbiksin”: the drum in stock, converted to the unit of that raw material.
  if(power.own)for(const id of plant.named){const v=G.wanted(id,power.own)?.value;if(v>0&&!stock[id]&&G.plausible(id,v)&&(!power.own.cwd||/_cwd$/.test(id)))stock[id]=v}
  // Safflower is traded by the strength of the powder inside; no liquid reaches 100 CU, so the liquid is a tenth of it.
  if(want?.unit==='CU'&&want.value>=60&&plant.named.includes('safflower')&&!powder&&form==='water'&&!stock.safflower&&G.plausible('safflower',want.value)){
   stock.safflower=want.value;assumed.push('Aspirde '+f(want.value)+' CU, içindeki ekstrakt tozunun gücü sayıldı, çünkü sıvı bu güce çıkmaz. Sıvı '+f(want.value/10)+' CU hazırlandı. Müşteriniz başka güç istiyorsa “'+f(want.value/10)+' CU aspir” gibi yazın.');want={...want,value:want.value/10}}
  if(power.own?.cwd)plant.named.sort((a,z)=>/_cwd$/.test(z)-/_cwd$/.test(a));
  return {fruit:family==='aroma'&&!o.flavour?A.fruit(t):null,build:o.build||null,coded:!!o.coded,assay:Object.keys(stock).length?stock:null,want,ws:!!code.ws,plated:!!code.plated,fatForm:form==='oil'&&formAsked&&FAT_OK.has(app?.[0]),family,colour:family==='aroma'?null:colour?.[0]||null,colourName:family==='aroma'?null:colour?.[1]||null,app:app?.[0]||null,appName:app?.[1]||'Genel gıda',form,ph,temp,batchKg:batch,vegan,halal,clean,tone:family==='colour'&&tone&&tone.colour===colour?.[0]?tone:null,strong,pale,light,choco,spread,natural,base,cloud,clear,sweet,shade,shares:null,system,pigment,like:app?D.like({app:app[0]}):null,named:plant.named,wish:plant.wish,other:plant.other,avoid:plant.avoid,asked:formAsked||!!system,powder,gluten:/gluten(siz|suz| icermeyen| olmadan| olmasin)/.test(t),lowsalt:/(tuz|sodyum)\w* (azalt|dusuk)|(az|dusuk) (tuz|sodyum)/.test(t),line:o.line||{},mine:Object.keys(o.assay||{}),plant:o.plant||null,drawn:!!plantAroma,text:t,assumed};
 }
 function PIGMENTS_OK(k){return Object.hasOwn(L.PIGMENTS,k||'')?k:null}

 const rowsFrom=text=>text.split(' ').map(x=>{const [key,v]=x.split(':'),[id,title]=key.split('='),name=title?.replace(/_/g,' '),r={id,pct:Number(v)};if(name)r.label=id==='flavour'?name+' aroması, toz':id==='herb_dry'?'Kuru '+name.toLocaleLowerCase('tr'):name;return r});
 function finish(rows,batch){
  const total=rows.reduce((a,r)=>a+r.pct,0);
  if(Math.abs(total-100)>1e-6)throw Error('Reçete toplamı 100 değil: '+total);
  return rows.map(r=>{const m=get(r.id);if(!m)throw Error('Katalogda yok: '+r.id);
   return {id:r.id,name:(r.label||m.name)+(m.code?' ('+m.code+')':''),pct:round(r.pct),kg:batch*r.pct/100,role:r.role||m.role,watch:m.watch,group:m.group,...r.doc?{doc:true}:{}}});
 }
 function suitability(ids,b){
  let score=100;const good=[],bad=[];
  for(const id of ids){
   const m=get(id);
   if(m.eu==='no'){score-=60;bad.push(m.name+' AB’de izinli katkı değil.')}
   if(m.eu==='check'){score-=35;bad.push(m.name+' için izin durumu netleşmeli.')}
   if(b.halal&&HALAL.has(id)){score-=70;bad.push(m.name+' helal talebinde ayrıca karar ister.')}
   if(b.vegan&&C.animal.has(id)){score-=80;bad.push(m.name+' hayvansal kaynaklı.')}
   if(inMilk(id,b))good.push('Peynirde annatto süte, mayalamadan önce verilir. Norbiksin süt pH’ında (≈6,6) çözünür ve süt proteinine bağlanır. Yaklaşık beşte biri peynir suyuna geçer.');
   else if(b.ph!==null&&m.ph&&(b.ph<m.ph[0]||b.ph>m.ph[1])){score-=45;bad.push(m.name+' pH '+f(m.ph[0])+'–'+f(m.ph[1])+' ister, ürün pH '+f(b.ph)+'.')}
   if(['beet','beet_juice','beet_powder'].includes(id)&&b.ph!==null&&b.ph<4&&b.ph>=m.ph[0]){score-=25;bad.push('Pancar rengi en çok pH 5 çevresinde dayanır. pH '+f(b.ph)+' ürününde, ısı ve ışıkla birlikte çabuk solar. Isıl işlemden sonra ekleyin, koyu ambalajda raf ömrü denemesi yapın.')}
   if(b.temp!==null&&b.temp>m.maxC){score-=Math.min(40,10+(b.temp-m.maxC)/2);bad.push(m.name+' yaklaşık '+m.maxC+' °C üstünde zarar görür. Isıl işlemden sonra ekleyin.')}
  }
  if(!bad.length)good.push(b.ph===null?'Proses sıcaklığı bu pigmentin aralığında. Susuz yağda pH aranmaz.':'Seçilen pH ve sıcaklık bu pigmentin aralığında.');
  return {score:Math.max(0,Math.round(score)),good,bad};
 }
 // Ground plant food: needed when no E number is allowed, otherwise too weak and gritty to sell as a liquid colour.
 const GROUND=new Set(['turmeric_root','pepper_ground','spinach','tomato_col']);
 const split=(ids,total,b)=>{const s=D.shares(ids,b);return ids.map((id,i)=>({id,pct:round(total*s[i]/100)}))};
 const STEP=(title,how,why,watch)=>({title,how,why,watch});
 const weigh=STEP('Tart ve etiketle','Tabloda yazan gramları sırayla tartın. Her kaba adını ve lot numarasını yazın.','Hatanın en sık nedeni yanlış veya karışan tartımdır.','0,1 g hassas terazi kullanın. %0,5 altındaki maddeleri ayrı küçük kapta tartın.');
 // Crystalline pigments: only traces dissolve in cold oil, so an oil colour is a milled suspension.
 const CRYSTAL=new Set(['curcumin','lutein','beta_carotene','lycopene','annatto_bixin']);
 function colourRoute(kind,ids,b,variant=''){
  const crystal=ids.some(i=>CRYSTAL.has(i)),hard=b.choco&&!b.spread,pure=variant==='clean';
  // The strength written in the request belongs to the pigment that was named, or to any colour sold by CU when none was.
  const ask=ids.length===1&&!b.build&&b.want&&((b.named||[]).length?b.named.includes(ids[0])||b.named.some(i=>JUICE[i]===ids[0]||JUICE[ids[0]]===i):b.want.unit==='CU')?b.want:null,all=b,better=ask&&G.strongerForm(kind,ids[0],b,pure);
  b={...b,want:ask,assay:better?{...b.assay||{},[ids[0]]:better[0]}:b.assay};
  const plan=G.build(kind,ids,b,pure,D.shares(ids,b)),made=plan?plan.rows.map(r=>({...r})):D.matrix(kind,ids,b,pure),has=id=>!!made?.some(r=>r.id===id);
  const nameOf=i=>i==='burnt_sugar'&&['susp','dry'].includes(kind)?'Yanık şeker tozu':get(i).name,names=ids.map(nameOf).join(' + '),dried=i=>i==='burnt_sugar'?'kurutulmuş yanık şeker':/^Konsantre .* suyu$/.test(get(i).name)?'kurutulmuş '+get(i).name.slice(10).toLocaleLowerCase('tr'):get(i).name,lead=get(ids[0]),lowPh=has('citric')&&(lead.code==='E163'||/^(black_carrot|red_cabbage|radish|purple_potato)_juice$/.test(ids[0])||lead.ph&&lead.ph[1]<=5),alk=['annatto_norbixin','cu_chlorophyllin','chlorophyllin','carmine'].includes(ids[0]),lye=has('koh'),chalk=ids[0]==='calcium_carbonate';
  const neutral=!alk&&!chalk&&ids.some(i=>get(i).ph?.[0]>=5),blue=ids.some(i=>/^spirulina/.test(i)),base=['cocoa_butter','palm_olein','ho_sunflower','mct'].map(get).find(m=>made?.some(r=>r.id===m.id))?.name||'Yağ';
  let rows,steps,title,risks=[],checks=[],feed=null,equipment;
  // One pigment in a known carrier system: strength, assay and process come from the grade library.
  if(!plan&&ask&&made){const v=G.wanted(ids[0],ask)?.value,row=made.find(r=>r.id===ids[0]),fill=made.find(r=>r.id==='water')||made.slice().sort((a,z)=>z.pct-a.pct).find(r=>r!==row),power=b.assay?.[ids[0]]||G.RAW[ids[0]]?.[1];if(v>0&&power>0&&row&&fill){const next=round(Math.min(v/power*100,row.pct*2)),move=round(next-row.pct);if(fill.pct-move>5){row.pct=next;fill.pct=round(fill.pct-move)}}}
  if(plan){rows=made;title=plan.title;equipment=plan.equipment;feed=plan.feed||null;steps=plan.steps.map(x=>STEP(...x));risks=plan.risks.slice()}
  else if(kind==='water'&&pure){
   const powder=lead.phase==='dispersion',cold=ids.some(i=>get(i).maxC<=70),syrups=made.filter(r=>['invert_syrup','glucose_syrup','sucrose'].includes(r.id)).map(r=>get(r.id).name.toLocaleLowerCase('tr')).join(' ve '),juice=/_juice$/.test(ids[0]),low=Math.max(...ids.map(i=>get(i).ph?.[0]??3)),high=Math.min(...ids.map(i=>get(i).ph?.[1]??7));
   rows=made;
   title='E-kodsuz sıvı (renklendirici gıda)';equipment='Karıştırıcılı tank, °Bx ve pH metre, '+(cold?'temiz dolum ve soğuk depo':'plakalı pastörizatör');
   steps=[weigh,STEP(blue?'Şekeri çöz':'Şurubu hazırla',blue?'Şekeri 50 °C suda berraklaşana kadar çözün, sonra 25 °C’ye soğutun.':(syrups?syrups[0].toLocaleUpperCase('tr')+syrups.slice(1)+' ile suyu':'Suyu')+' 35–40 °C’de karıştırın.',blue?'Yoğun şeker çözeltisi mavi proteini ısıya karşı destekler. Karşılaştırmalı çalışmalarda sükroz trehalozdan daha iyi sonuç vermiştir.':juice?'Meyve-sebze konsantresi zaten yoğundur. Şurup yalnız kıvamı ve kristalleşmeyi dengeler, rengi gereksiz seyreltmez.':'Şeker suyu bağlar. Koruyucu kullanılmadığı için dayanımın yarısı buradan gelir.','Toplam çözünür katıyı ölçün, tahmin ≈ '+f(D.solids(made),0)+' °Bx.'+(D.solids(made)<60?' 60 altında kalırsa yalnız soğukta ve kısa süre saklayın.':'')),
    STEP('Rengi ekle',names+' ilavesini '+(blue?'25':'30')+' °C altında yapın, 15 dakika karıştırın.'+(powder?' Tozu önce biraz şurupla ezin.':''),'Renklendirici gıda kendi şekeri ve tadıyla gelir, yavaş çözünür.',powder?'Tane kalırsa kolloid değirmenden geçirin.':'Dipte tortu varsa süzün.'),
    ...has('lemon_juice')?[STEP('pH ayarla','Konsantre limon suyuyla pH '+(ids[0].startsWith('beet')?'4,5–5':high<=5?'3–3,5':'3,8–4,2')+' yapın. Tablodaki miktar başlangıçtır.',ids[0].startsWith('beet')?'Pancar rengi pH 5 civarında en kararlıdır, daha asitli yapmak rengi yıpratır.':'Hem rengi kararlı tutar hem mikrobu zorlar.','Az az ekleyip ölçün.')]:[STEP('pH ölç','Yalnız ölçün, '+f(low)+'–'+f(high)+' arasında olmalı.','Bu karışım asit sevmez.','Aralık dışındaysa farklı lot veya pigment kullanın.')],
    STEP(cold?'Soğuk koru':'Pastörize et',cold?'Renk hammaddesini pastörize veya aseptik alın. Kazanı ve kabı 85 °C suyla sıhhileştirin, temiz doldurun, 4 °C’ye indirin. Küçük ambalaj kullanın.':'85 °C’de 30 saniye denemesiyle başlayın, hemen soğutun.',cold?'Bu renk ısıtılamaz, yoğun şurup da steril filtreden geçmez. Güvenlik temiz hammadde, yüksek şeker ve soğuktan gelir.':'E kodlu koruyucu yerine ısı, şeker, asit ve soğuk birlikte çalışır.','Raf ömrünü yalnız mikrobiyoloji testiyle yazın.')];
   risks=[['Maya, gaz veya şişme','Su aktivitesi yüksek kaldı','Partiyi ayırın, °Bx ve pH’ı düzeltin, soğuk zincire alın'],['Tat baskın','Renklendirici gıda dozu yüksek','Renk gücü yüksek lot isteyin veya dozu azaltın'],blue?['Mavi griye dönüyor','Isı veya asit proteini bozdu','30 °C altında kalın, pH’ı 5,5 üstünde tutun']:['Renk kahverengiye dönüyor','Isı ve şeker birlikte','Isıl işlemi kısaltın, 4 °C’de saklayın']];
  }else if(kind==='susp'){
   rows=made;
   title=hard?(pure?'E-kodsuz kakao':'Kakao')+' yağında renk':pure?'E-kodsuz yağda toz süspansiyonu':'Yağda toz süspansiyonu';equipment='Kuru tank, bilyalı veya kolloid değirmen, ezme ölçeri'+(hard?', temperleme kabı':'');
   steps=[weigh,STEP('Kuruluğu doğrula',(names+' tozunun').replace(/tozu tozunun/,'tozunun')+' nemini ölçün, %5 altında olsun. Kaplar tamamen kuru olmalı.','Su, yağ içindeki tozu yapıştırır ve dibe indirir.','Islak kap kullanmayın.'),
    STEP('Tozu ıslat',base+' miktarının yarısını '+([has('mdg')&&'mono ve digliserit',has('lecithin_sf')&&'lesitin',has('toco_mix')&&'tokoferol'].filter(Boolean).join(' ve ')+' ile ').replace(/^ ile $/,'')+(hard?'45 °C’de eritin':'35–40 °C yapın')+', tozu ağır ağır yedirin.','Her tane yağla sarılınca topak açılır.','45 °C üstüne çıkmayın.'),
    STEP('Öğüt','Değirmende tane boyunu 20 µm altına indirin. Kalan yağı ekleyin.','Dil 25–30 µm üstündeki taneyi kum gibi hisseder. İnce tane daha güçlü renk verir.','Ezme ölçeriyle her geçişte bakın, sıcaklığı izleyin.'),
    hard?STEP('Kalıpla ve paketle','28–30 °C’ye temperleyip damla veya blok kalıba dökün, 12–15 °C’de dondurun, ışık geçirmez ambalaja alın.','Katı damla kolay tartılır ve rengi taşırken çökmez.','Yüzeyde beyazlama görürseniz yeniden eritip temperleyin.'):STEP('Dinlendir ve doldur','Havasını alın, kapalı ve ışıksız kaba doldurun. Kullanmadan önce karıştırın.','Toz zamanla çöker, bu doğaldır.','Çökme yüksekliğini 24 saat ve 7 günde ölçün.')];
   risks=[['Kumlu his','Tane iri','Yeniden öğütün'],['Dipte sert tortu','Nem veya iri tane','Nemi düşürün, lesitinli seçeneği deneyin'],['Sulu üründe benek','Yağ suya karışmaz','Su bazlı seçeneği kullanın']];
  }else if(kind==='ow'&&pure){
   rows=[...split(ids,18,b),{id:'pea_protein',pct:4},{id:'md10',pct:10},{id:'water',pct:68}];
   title='E-kodsuz O/W emülsiyon';equipment='Hidrasyon tankı, rotor-stator, yüksek basınçlı homojenizatör';
   steps=[weigh,STEP('Proteini ıslat','Bezelye proteinini 50 °C suda 45 dakika karıştırın, pH’ın 6,8–7,5 olduğunu ölçün.','Protein tam açılınca yağı sarar.','Köpürtmeyin.'),STEP('Yağı ısıt',names+' 50 °C’de tamamen eriyene kadar ısıtın.','Yarı katı yağ iyi parçalanmaz.','Aşırı ısıtmayın.'),
    STEP('Emülsiyon yap','Maltodekstrini sulu fazda çözün. Yağı ince akışla verin. Sonra 250 bar, iki geçiş.','Damlacık küçüldükçe halka azalır.','50 °C’yi geçerse soğutun.'),STEP('Koru','85 °C 30 saniye, hızlı soğutma, 4 °C.','Koruyucu yoktur, protein bozulmaya açıktır.','Açılınca kısa sürede tüketin.')];
   risks=[['Kesilme','Ürün pH 6 altında','Asitli ürün için gam arabikli O/W seçeneğini kullanın'],['Üstte yağ halkası','Damlacık büyük','Basınç ve geçişi artırın'],['Bozulma','Koruyucu yok','Soğuk zincir ve mikrobiyoloji']];
  }else if(kind==='water'){
   rows=made;const thick=has('xanthan'),glyc=has('glycerin'),caramel=/^caramel/.test(ids[0]),syrup=made.find(r=>['glucose_syrup','sucrose'].includes(r.id)),sorb=has('k_sorbate');
   title='Su bazlı sıvı';equipment='Karıştırıcılı tank, pH metre, '+(thick?'kolloid değirmen':D.solids(rows)>58?'100 µm süzgeç':'5–10 µm filtre');
   steps=[weigh,STEP('Sulu fazı hazırla',blue?(has('sorbitol')?'Sorbitol şurubunu suyla 30–35 °C’de karıştırın, sitratı ve varsa potasyum sorbatı çözün, 25 °C’ye soğutun.':'Kristal toz şekeri 50 °C suda berraklaşana kadar çözün, sitratı ekleyin ve 25 °C’ye soğutun.'):caramel?'Suyu 50 °C yapın.':'Suyu 30–35 °C yapın, '+[glyc&&(thick?'gliserinin yarısını':'gliserini'),syrup&&get(syrup.id).name.toLocaleLowerCase('tr')+'nu'].filter(Boolean).join(' ve ')+' ekleyin, 5 dakika karıştırın.'+(sorb&&!blue?' Potasyum sorbatı burada, asitten önce çözün.':''),blue?'Yoğun şurup mavi proteini ısıya karşı destekler ve suyu bağlar. Renge katkısı yoktur.':caramel?'Karamel koyu kıvamlıdır, ılık suda tortusuz açılır.':'Su bağlanınca akış ve raf ömrü iyileşir.',sorb?'Sorbatı asitten sonra eklerseniz beyaz kristal olarak çöker.':'Köpürtmeyin.'),
    ...(thick?[STEP('Kıvam vericiyi dağıt','Ksantanı kalan gliserinle ıslatıp hızlı karıştırmaya verin, 20 dakika bekleyin.','Pigment tanecikleri dibe çökmesin diye.','Balık gözü gibi topak kalmasın.')]:[]),
    chalk?STEP('pH’ı kontrol et','Yalnız ölçün, 7,5–9 arası beklenir. Asit eklemeyin.','Kalsiyum karbonat asitte çözünür ve gaz çıkarır.','Köpürme görürseniz durun, ortamda asit vardır.'):caramel?STEP('pH’ı ölç','Yalnız ölçün ve kaydedin.','Karamelin elektrik yükü sınıfına göre değişir. Ürünle birleşince çökme olup olmadığını pH ile birlikte izleyeceksiniz.','Asitli içecekte önce küçük şişede 24 saat bekletin.'):lye?STEP('Alkaliyi çöz ve pH’ı yükselt','Potasyum hidroksiti suyun onda birinde ayrı kapta çözüp soğutun. Ana suya azar azar vererek pH’ı '+(ids[0]==='carmine'?'10–11':'10,5–11,5')+' yapın. Renk girince pH düşer, yeniden ölçüp tamamlayın.',names+' yalnız alkali suda tam çözünür, asitte çöker. Bu pH’ta maya ve küf de çoğalamaz, bu yüzden koruyucu yoktur.','Potasyum hidroksit cildi ve gözü yakar. Gözlük, eldiven, önlük kullanın. Alkaliyi suya ekleyin, tersini yapmayın. Alüminyum kap kullanmayın.'):!rows.some(r=>get(r.id).group==='acid')&&get(ids[0])?.ph?.[1]>=7?STEP('pH’ı ölç','Yalnız ölçün ve kaydedin. Tartımda asit veya baz yok.','Bu renk nötr pH’ta da kullanılır, asit eklemek gerekmez.','Müşterinizin ürününün pH’ında küçük şişede 24 saat bekletin.'):STEP('pH ayarla',(alk?'Potasyum karbonatla pH 8–9':neutral?'Sitratla pH 6–7':lowPh?(has('na_citrate')?'Sitrik asit ve sitratla':'Sitrik asitle')+' pH 3–3,5':blue?'Sitrat ve çok az sitrik asitle pH 5,5–6':ids[0]==='beet'?'Sitrat ve sitrik asitle pH 4,8–5,2':(has('na_citrate')?'Sitrik asit ve sitratla':'Sitrik asitle')+' pH 4–4,5')+' aralığına getirin. Küçük küçük ekleyip her seferinde ölçün.',ids[0]==='beet'?'Pancar rengi pH 5 civarında en kararlıdır, hem asitte hem bazda hızlanan kayıp olur.':'Her pigmentin sevdiği pH farklıdır. Yanlış pH rengi değiştirir.','pH metreyi iki tampon çözeltiyle ayarlamadan ölçmeyin.'),
    STEP('Rengi ekle',names+' ilavesini yavaş yapın, 15 dakika karıştırın. '+(blue?'Karışım 30 °C altında olsun.':lead.maxC<=50?'Karışım 30 °C altında olsun.':'Karışım 40 °C altında olsun.')+(has('ascorbic')?' Askorbik asidi en son verin.':''),has('ascorbic')?'Askorbik asit oksijeni tutar. Yüksek miktarı ters etki yapabildiği için az kullanılır.':'Isı pigmenti gereksiz yıpratır.',thick?'Bu pigment çözünmez, asılı kalır. Topak görürseniz karıştırmayı sürdürün.':'Dipte çözünmeyen parça kalırsa süzün.'),
    STEP(thick?'Öğüt, doldur, sakla':'Süz, doldur, sakla',(thick?'Kolloid değirmenden geçirin':'Filtreleyin')+', koyu renkli ve tam dolu şişeye alın, 4 °C’de saklayın.','Işık ve hava rengi en hızlı solduran iki etkendir.','Açılış tarihini yazın.')];
   risks=[['Dipte tortu','pH kayması veya sert su','Arıtılmış su kullanın, pH’ı düzeltip yeniden süzün'],['Renk solması','Isı, ışık, oksijen','Soğutun, koyu ambalaj ve tam dolum'],['Ekşi koku veya küf','Yetersiz koruma','Partiyi imha edin, pH ve su aktivitesini düzeltin']];
   if(ids.length>1&&ids.includes('spirulina_acid'))risks.push(['Bulanma veya ince çökelti','Protein yapılı mavi ile antosiyanin asitte birleşebilir','%0,1 çözeltide 24 saat ve 7 gün bulanıklık ölçün. Bulanırsa mavi payını veya tedarikçi formunu değiştirin']);
   if(lye)risks.push(['pH 10 altına düşme','Havadaki karbondioksit veya asitli bulaşma','Kabı kapalı tutun, her açılışta pH ölçün, düşerse partiyi kullanmayın']);
   else if(!sorb||ids.includes('spirulina'))risks.push(['Bozulma, koku veya gaz',sorb?'Sorbat pH 5,5 üstünde zayıftır':caramel?'Koruyucu yoktur, kuru madde düşerse maya üreyebilir':'Bu pH’ta sorbat ve benzoat çalışmaz','Küçük parti yapın, 4 °C’de tutun, raf ömrünü mikrobiyoloji ile belirleyin']);
   if(alk)risks.push(['Asitli üründe çökme','Bu pigment düşük pH’ta çözünmez','Asitli ürün için başka pigment veya aside dayanıklı ticari form seçin']);
  }else if(kind==='wo'){
   rows=made;
   title='Yağda dağılan W/O emülsiyon';equipment='Isıtmalı tank, yüksek devirli karıştırıcı (rotor-stator)';
   steps=[weigh,STEP('Yağ fazını hazırla','Yağı 45 °C yapın, PGPR ve tokoferolü ekleyip tam çözün.','PGPR suyu yağ içinde küçük damla halinde tutar.','PGPR çözünmeden renge geçmeyin.'),
    STEP('Sulu rengi hazırla',names+' ile '+[has('glycerin')&&'gliserini',has('sucrose')&&'şekeri',has('water')&&'suyu',has('k_sorbate')&&'potasyum sorbatı',has('na_citrate')&&'sitratı',has('koh')&&'potasyum hidroksiti',has('k_carbonate')&&'potasyum karbonatı',has('citric')&&'sitrik asidi',has('lemon_juice')&&'limon suyunu',has('ascorbic')&&'askorbik asidi'].filter(Boolean).join(', ')+' 30 °C altında karıştırın. Kum ve parça olmamalı.'+(has('koh')?' Potasyum hidroksit yakıcıdır, gözlük ve eldivenle önce suda çözün.':''),'Pürüzsüz sulu faz, küçük damlacık demektir.','Bütün sulu faz %35’i geçmesin, fazlası emülsiyonu ters çevirir.'),
    STEP('Sulu fazı yağa ver','Yağ '+(blue?'30 °C’ye soğumuş ve ':'')+'dönerken sulu rengi çok ince akışla 10 dakikada verin.','Ters sırada eklerseniz emülsiyon ters döner.','Hep rengi yağa ekleyin, yağı renge değil.'),
    STEP('Homojenize et','5–10 dakika yüksek devir. '+(lead.maxC<=50||blue?'Sıcaklığı 35 °C altında tutmak için soğutun.':'50 °C’yi geçmeyin.'),'Küçük damlacık daha parlak ve kararlı renk verir.','Üstte su veya altta renk halkası olmamalı.')];
   risks=[['Altta renkli su toplanması','PGPR az veya karıştırma zayıf','Devri ve süreyi artırın, sonra PGPR’yi izinli sınır içinde deneyin'],['Beneklenme','Damlacık büyük','İkinci homojenizasyon'],['Üründe akma','Su aktivitesi farkı','Sulu fazı azaltın']];
  }else if(kind==='oil'){
   rows=made;title=(crystal?'Yağ bazlı süspansiyon (öğütülmüş)':'Yağ bazlı çözelti');equipment=(crystal?'Bilyalı veya kolloid değirmen, ':'')+'Isıtmalı tank, azot hattı, kapaklı dolum';
   steps=[weigh,STEP('Yağı ısıt',base+' 45–50 °C olsun. Tokoferolü'+(has('rosemary')?' ve biberiye ekstraktını':'')+(has('lecithin_sf')?' ve lesitini':'')+' ekleyin.',has('rosemary')?'Kırmızı biber rengi oksijene çok duyarlıdır, biberiye ekstraktı tokoferolü destekler.':'Ilık yağ rengi daha kolay çözer.','Su damlası girmesin. Kaplar kuru olmalı.'),
    crystal?STEP('Rengi öğüt ve dağıt',names+' ile yağın yarısını bilyalı veya kolloid değirmenden, tanecik 5 µm altına inene kadar geçirin. Kalan yağı ekleyip 20 dakika karıştırın. Ürünü soğutun, 50 °C’yi geçmesin.','Bu renk kristaldir, soğuk yağda çok az çözünür. Renk gücü ince tanecikten gelir.','Tane boyunu ezme ölçeriyle (grindometre) veya mikroskopla ölçün. Her dolumdan önce karıştırın.'):
    STEP('Rengi yedir',names+' ilavesini az yağla ezip ana tanka alın, 20–30 dakika karıştırın.','Ön ezme, kristal ve topak kalmasını önler.','Beyaz kâğıda bir damla damlatın. Tane görünüyorsa sürdürün.'),
    STEP('Azotla doldur','Üst boşluğa azot verin, koyu kaba doldurun.','Yağda çözünen renkler oksijenle solar.',hard?'Kakao yağı oda sıcaklığında donar. Etikete “45 °C’de eritip karıştırın” yazın.':'Soğukta kristal oluşuyor mu diye 4 °C’de bir şişe bekletin.')];
   risks=[crystal?['Dipte çökme','Tanecik iri veya yağ çok akışkan','Yeniden öğütün, kullanmadan karıştırın']:['Dipte kristal','Renk yağda tam çözünmedi','Isıtıp karıştırın, oranı düşürün'],['Boya veya balık kokusu','Oksidasyon','Taze yağ, antioksidan ve azot'],['Sulu üründe yüzmesi','Yağ suya karışmaz','O/W emülsiyon seçeneğini kullanın']];
  }else if(kind==='ow'){
   rows=made;const gum=has('osa_starch')?'Modifiye nişastayı':'Gam arabiği',oilName=has('coconut')?'hindistan cevizi yağı':'MCT yağı';
   title=b.cloud?'Bulanıklık veren O/W emülsiyon':'Suda dağılan O/W emülsiyon';equipment='Hidrasyon tankı, rotor-stator, yüksek basınçlı homojenizatör';
   steps=[weigh,STEP(gum+' ıslat','Suyu '+(has('osa_starch')?'50':'40')+' °C yapın'+(has('k_sorbate')?', potasyum sorbatı çözün':has('na_citrate')?', sitratı çözün':'')+'. '+gum+' serpip 30 dakika karıştırın, köpüğü inene kadar dinlendirin.'+(has('glucose_syrup')?' Glukoz şurubunu en son katın.':''),'Tam ıslanmazsa damlacığı saramaz.','Topak kalmasın.'),
    STEP('Yağ fazını hazırla',(has('ester_gum')?'Ester gamı '+oilName+' içinde 80 °C’de tam çözün, 55 °C’ye soğutun. Sonra ':'')+names+(has('ester_gum')?' ve':', '+oilName+' ve')+' tokoferolü 50 °C’de '+(crystal?'pürüzsüz olana kadar karıştırın. Önceden yağda öğütülmüş (mikronize) formu kullanın.':'tam çözün.'),has('ester_gum')?'Ester gam yağı ağırlaştırır, damlalar şişe boynuna daha yavaş çıkar.':'Kristal kalan renk emülsiyonda benek yapar.','Gerekirse süzün.'),
    STEP('Ön emülsiyon','Yağ fazını sulu faza ince akışla verin, 5 dakika yüksek devir.','Homojenizatöre eşit karışım gider.','Üstte yağ halkası kalmamalı.'),
    STEP('Homojenize et','200–300 bar, iki geçiş.'+(has('citric')?' Sitrik asidi en son, karıştırarak ekleyin ve pH’ı 3,5–4,2 arasında ölçün.':' Asit eklemeyin, pH 6–7 arasında kalsın. 72–75 °C’de 15 saniye tutup hemen 4 °C’ye soğutun.'),b.cloud?'0,5–1 µm damlacık ışığı en çok dağıtır. Daha küçüğü emülsiyonu saydamlaştırır, daha büyüğü halka yapar.':'Damlacık küçülünce halka ve çökme azalır.','Ürün 50 °C’yi geçerse soğutun.')];
   risks=[['Şişe boynunda renk halkası','Damlacık büyük veya yoğunluk farkı','Basınç ve geçiş sayısını artırın'],['Kıvamın aşırı artması','Emülgatör fazlası','Emülgatörü %2 basamakla azaltın'],b.cloud?['Bulanıklık zayıf','Damlacık çok küçük veya doz az','Basıncı düşürün, dozu %20 artırın']:['Bulanıklık','Emülsiyon doğal olarak bulanıktır','Berrak ürün için çözündürülmüş seçeneği kullanın']];
   if(has('ester_gum'))risks.push(['Mevzuat sınırı','Ester gam yalnız belirli içeceklerde ve sınırlı miktarda kullanılır','Son içecekteki miktarı doz × oran ile hesaplayıp resmî sınırla karşılaştırın']);
  }else if(kind==='solubil'){
   rows=made;
   title='Suda berrak çözündürülmüş renk';equipment='Isıtmalı tank, yavaş karıştırıcı';
   const wet=has('water');
   steps=[weigh,STEP('Rengi emülgatörde çöz',[names,has('mct')&&'MCT yağı',has('toco_mix')&&'tokoferol','polisorbat 80'].filter(Boolean).join(', ')+' karışımını 60 °C’de berraklaşana kadar karıştırın.','Emülgatör rengi göz görmeyecek kadar küçük kürelere hapseder.',wet?'Berraklaşmadan su eklemeyin.':'Berraklaşmadan sonraki adıma geçmeyin.'),
    ...has('glycerin')?[STEP('Gliserini ekle','50 °C’de yavaş karıştırın.',wet?'Su eklenirken oluşan jeli yumuşatır.':'Kıvamı düşürür, dozlamayı kolaylaştırır.','Hava kaptırmayın.')]:[],
    wet?STEP('Suyu damla damla ver','50 °C suyu 20 dakikada ekleyin. Önce koyulaşır, sonra incelir.','Ani su, bulanık ve kararsız karışım yapar.','Koyulaşınca durmayın, yavaşlayın.')
     :STEP('Dene, süz, doldur','Bir damlayı bir bardak suya bırakıp karıştırın, berrak veya hafif bulutlu dağılmalı. Karışımı 100 µm süzüp koyu, tam dolu kaba alın.','Bu formülde su yoktur. Suya müşterinin ürününde karışır.','Yağ damlası veya halka görürseniz polisorbat payını artırıp yeniden deneyin.')];
   risks=[['Seyreltince bulanma','Emülgatör az','Polisorbat/renk oranını artırın, taşınan miktarı sınırla karşılaştırın'],['Sabunsu tat','Emülgatör fazla','Doz düşürün veya gam arabik emülsiyonuna geçin']];
  }else if(kind==='dry'){
   const carrier=has('sucrose')?'pudra şekeri':'maltodekstrin',dye=ids.map(dried).join(' ve ');
   rows=made;title=(pure?'E-kodsuz toz':'Toz')+' paçal (kuru karışım)';equipment='Elek, V veya şerit karıştırıcı, toz emiş';
   steps=[weigh,STEP('Ön karışım yap','Renk tozunu ('+dye+') eşit ağırlıkta '+carrier+' ile karıştırıp 500 µm elekten geçirin.','Güçlü renk az miktardadır, tek seferde eşit dağılmaz.','Toz maskesi ve emiş kullanın.'),
    STEP('Basamaklı karıştır','Kalan '+carrier+' miktarını iki katına çıkararak ekleyin, her seferinde 5 dakika karıştırın.',has('sucrose')?'Tatlı üründe şeker taşıyıcı hem çabuk çözünür hem etikete yeni madde eklemez.':'Geometrik seyreltme homojenliği garanti etmeye en yakın basit yöntemdir.','Karıştırıcıyı %50–70 doldurun.'),
    STEP(pure?'Pirinç ununu ekle ve kontrol et':'Silikayı ekle ve kontrol et','Son 3 dakikada '+(pure?'pirinç unu':'silika')+'. Üst, orta ve alttan numune alın.',(pure?'Pirinç unu silikadan zayıf akış yardımcısıdır, ambalaj nemi kesmelidir.':'Silika topaklanmayı önler, fazla karıştırmak etkisini düşürür.'),'Üç numunenin rengi aynı olmalı.')];
   risks=[['Benekli renk','Ön karışım yapılmadı','Eleyip yeniden basamaklı karıştırın'],['Topaklanma','Nem','Ortam nemini %50 altına indirin'],['Suda geç çözünme','Topak veya soğuk su','Önce şekerle karıştırıp suya verin']];
  }
  const suit=suitability(ids,b);
  if(b.colour==='purple'&&b.ph!==null&&b.ph<4&&ids.every(i=>get(i).code==='E163'||/^(black_carrot|purple_potato|red_cabbage)_juice$/.test(i))){const near=ids[0].startsWith('red_cabbage');suit.score=Math.min(suit.score,89)-(near?15:35);suit.good=[];suit.bad.push('pH '+f(b.ph)+' ürününde '+(near?'kırmızı lahana tam mor değil, morumsu pembe (eflatun) görünür. Mavi eklemeden mora en yakın antosiyanin budur.':'antosiyanin mor değil kırmızı-pembe görünür. Mor için aside dayanıklı mavi ekli seçenek gerekir.'))}
  if(crystal&&!['wo','water','dry'].includes(kind)&&!ids.includes('curcumin')&&!(better&&better[0]>=90))suit.bad.push('Bu renk kristaldir ve yağda çok az çözünür. Oran, tedarikçinin öğütülmüş veya çözündürülmüş ticari formu içindir. Saf toz kullanmayın.');
  if(b.colour==='purple'&&b.ph!==null&&b.ph<4&&ids.includes('spirulina_acid')){suit.score=Math.min(100,suit.score+20);suit.good.push('Aside dayanıklı mavi, asitli üründe antosiyaninin kırmızıya kaymasını dengeler ve moru korur.')}
  const cara=b.colour==='brown'&&!b.natural&&CARAMEL_FOR[b.app];if(cara&&/^(caramel_|burnt_sugar|malt_extract)/.test(ids[0])){if(ids[0]===cara[0])suit.good.unshift(cara[1]);else{suit.score-=ids[0].startsWith('caramel_')?20:8;if(ids[0].startsWith('caramel_'))suit.bad.push('Bu ürün için uygun karamel sınıfı '+get(cara[0]).code+'.');else if(b.like==='drink')suit.bad.push('Uzun beklemede bulanma ve tortu yapabilir, müşterinin içeceğinde 28 gün izleyin.')}}
  if(inMilk(ids[0],b)&&kind==='water')suit.score=Math.min(100,suit.score+8);
  // The form asked for comes first; a poor pigment match can still push it down.
  // When the asked form cannot carry this pigment or cannot live in the product, rank by the nearest form that can.
  const body=get(ids[0]).phase,aqueous=phaseOf(b)==='water'&&!b.fatForm,fat=phaseOf(b)==='oil'&&['water','ow','solubil'].includes(b.system&&b.system!=='wo'?b.system:b.form),near=fat?'oil':b.system==='solubil'?body==='oil'?'solubil':'water':b.form==='oil'&&aqueous?body==='oil'?'emulsion':'water':b.system==='ow'&&body!=='oil'?'water':b.system==='wo'&&body==='oil'?(aqueous?'emulsion':'oil'):body==='dispersion'&&b.form==='emulsion'?(aqueous?'water':'oil'):b.form;
  const wanted={water:['water','solubil','ow'],oil:['oil','susp','wo'],emulsion:['ow','wo','solubil'],solubil:['solubil','ow','water'],spray:body==='dispersion'?['spray','','','dry']:['spray'],dry:['dry','spray']}[near]||[],rank=wanted.indexOf(kind),ground=!b.clean&&ids.every(i=>GROUND.has(i))&&!((b.named||[]).length&&b.named.every(i=>GROUND.has(i))),hit=!ground&&!!b.asked&&(b.powder?['spray','dry'].includes(kind):b.system&&near==='emulsion'?kind===b.system:near==='oil'?['oil','susp',body==='water'?'wo':''].includes(kind):near==='emulsion'?['ow','wo'].includes(kind):near==='spray'&&body==='dispersion'?kind==='dry':b.form==='water'&&body==='oil'?['solubil','ow'].includes(kind):rank===0);
  const score=Math.max(0,Math.min(100,suit.score-(rank<0?25:rank*4)-(ground?kind==='water'?25:8:0)-(ask&&plan?.limited?18:0)));
  if(ground&&kind==='water')suit.bad.push('Öğütülmüş bitkidir: zayıf boyar ve tanecik bırakır. Yalnız E kodu istenmiyorsa seçin.');
  const FORM={susp:'ince kuru toz',water:pure?'renklendirici gıda konsantresi':'sıvı konsantre veya çözünür toz',wo:'yoğun sıvı konsantre',oil:crystal?'yağda öğütülmüş form':'yağda çözünen form',ow:crystal?'yağda öğütülmüş form':'yağda çözünen form',solubil:crystal?'emülgatörde çözündürülmüş form':'yağda çözünen form',dry:alk?'suda çözünür (alkali işlenmiş) toz form':'toz form',spray:lead.phase==='oil'?crystal?'yağda öğütülmüş form':'yağda çözünen form':lead.phase==='water'&&G.solid(ids[0])>.9?'yoğun toz form':'sıvı konsantre, %'+f(G.solid(ids[0])*100,0)+' kuru madde'}[kind];
  // Say which sugar is meant and why it is there; it never adds colour.
  for(const x of rows){
   if(x.id==='sucrose'){const dry=kind==='dry';x.label=dry?'Pudra şekeri':'Kristal toz şeker (sakkaroz)';x.role=dry?'Taşıyıcı. Rengi seyreltir, renk vermez':blue?'Maviyi korur ve suyu bağlar, renk vermez':'Suyu bağlar, renk vermez'}
   if(x.id==='sorbitol')x.role='Maviyi korur, suyu bağlar, kristalleşmez. Renk vermez';
  }
  const formOf=id=>better&&id===ids[0]?better[1]:G.rawLabel(id,b.assay?.[id],kind);
  for(const x of rows)if(ids.includes(x.id))x.label=kind==='dry'&&/^Konsantre .* suyu$/.test(get(x.id).name)?get(x.id).name.slice(10).replace(/^./,c=>c.toLocaleUpperCase('tr'))+' tozu · kurutulmuş, '+formOf(x.id):nameOf(x.id)+' · '+(x.id==='burnt_sugar'&&['susp','dry'].includes(kind)?'sprey kurutulmuş':formOf(x.id)||(get(x.id).phase==='dispersion'?'ince toz':FORM));
  const final=finish(rows,b.batchKg);
  checks=['Renk: aynı seyreltmede L*a*b* veya absorbans, şahit numune ile yan yana','pH ve °Bx veya kuru madde','Ürün içinde ısıl işlemden önce ve sonra renk farkı','Işıkta ve karanlıkta 7 gün bekletme'];
  if(['oil','susp'].includes(kind))checks[1]='Nem (%0,5 altı) ve peroksit değeri';
  if(['ow','wo','solubil'].includes(kind))checks.push('Santrifüj: 3000 g, 10 dakika, ayrılma olmamalı');
  if(kind==='susp')checks.push('Tane boyu (20 µm altı) ve 7 günde çökme yüksekliği');
  if(pure)checks.push('Su aktivitesi, maya-küf sayımı ve hızlandırılmış raf ömrü');
  if(['dry','spray'].includes(kind))checks.push('Nem, su aktivitesi, dökme yoğunluğu, çözünme süresi');
  const short=!!(ask&&plan?.limited);if(short)suit.bad.push('Bu biçimde istediğiniz güce çıkılamaz. En çok '+G.amount(plan.strength,plan.unit)+' olur.');
  return {id:(pure?'clean-':'')+kind+'-'+ids.join('+'),kind,hit,short,assay:better?{[ids[0]]:better[0]}:null,asked:ask?{value:G.wanted(ids[0],ask)?.value||null,note:G.wanted(ids[0],ask)?.note||'',form:better?.[1]||''}:null,step:rank<0?9:rank,title:title+' · '+names,pigments:ids,score,good:suit.good,bad:suit.bad,rows:final,steps,feed,equipment,
   risks:risks.map(([sign,cause,fix])=>({sign,cause,fix})),checks,
   spec:spec(kind,final,feed,b),
   dose:'Son üründe '+(b.strong?'%0,15 – 0,30 – 0,60':b.pale?'%0,02 – 0,05 – 0,10':'%0,05 – 0,15 – 0,30')+' üçlü deneme yapın.'+(pure&&kind==='water'?' Renklendirici gıda daha zayıftır, 3–5 kat fazla doz gerekebilir.':'')+' Bunlar başlangıç denemesidir, izin verilen sınır değildir.'};
 }
 // Kilograms of 4 % moisture powder that 100 kg of a spray feed can give. Every per-kg figure of the powder rests on it.
 const powder=rows=>rows.reduce((a,r)=>a+r.pct*G.dryShare(r.id),0)/.96;
 // Technical parameters of the finished system. Creaming uses Stokes' law in a thin drink.
 function spec(kind,rows,feed,b){
  const sum=t=>rows.filter(r=>t(get(r.id),r)).reduce((a,r)=>a+r.pct,0),oil=sum(m=>m.phase==='oil'&&['liquid','colour'].includes(m.group)),colour=sum(m=>m.group==='colour'),em=rows.find(r=>['gum_arabic','osa_starch','pea_protein','pgpr','ps80'].includes(r.id)),out=[];
  const rise=d=>2*(d/2e6)**2*95*9.81/(9*.0012)*86400*1000;
  if(kind==='ow')out.push(['Tip','O/W: su içinde yağ damlası'],['Yağ fazı','%'+f(oil)],['Emülgatör / yağ',em?f(em.pct/oil)+' ('+get(em.id).name+')':'Reçetedeki emülgatörü tedarikçiyle doğrulayın'],['Hedef damlacık',b.cloud?'0,5–1 µm (D50), 2 µm üstü yok':'0,3–0,8 µm (D50), 2 µm üstü yok'],['Homojenizatör','200–300 bar, iki geçiş'],['İçecekte yükselme','0,5 µm ≈ '+f(rise(.5),1)+' mm/gün, 2 µm ≈ '+f(rise(2),0)+' mm/gün'],['Kontrol','3000 g 10 dakika, üstte halka olmamalı']);
  if(kind==='wo')out.push(['Tip','W/O: yağ içinde su damlası'],['Sulu faz','%'+f(100-oil-(em?.pct||0))],['PGPR / sulu faz',f((em?.pct||0)/(100-oil-(em?.pct||0)))],['HLB bölgesi','1,5–4'],['Hedef damlacık','1–3 µm'],['Ekleme sırası','Sulu faz yağa, tersi değil'],['Kontrol','Bir damla suya bırakın. Dağılmıyorsa W/O doğrudur']);
  if(kind==='solubil')out.push(['Tip','Misel: berrak çözündürme'],['Emülgatör / renk ve yağ',em?f(em.pct/oil):'Ölçün'],['HLB bölgesi','13–16'],['Hedef tanecik','0,1 µm altı, göz berrak görür'],['Kontrol','%0,1 suda bulanıklık ölçümü']);
  if(kind==='oil')out.push(['Yağ fazı','%'+f(oil)],['Renk yükü','%'+f(colour)],['Su','Yok, kaplar kuru olmalı'],['Kontrol',b.choco&&!b.spread?'Kalıpta matlık, çizgi ve benek gözlemi':'4 °C’de 48 saat kristal gözlemi']);
  if(kind==='susp')out.push(['Katı yükü','%'+f(colour)],['Hedef tane','20 µm altı'],['En fazla nem','%5 toz nemi'],['Kontrol','Ezme ölçeri ve 7 günlük çökme']);
  if(kind==='water')out.push(['Renk yükü','%'+f(colour)],['Su','%'+f(sum((m,r)=>r.id==='water'))],['Filtre',rows.some(r=>get(r.id).phase==='dispersion')?'Yalnız iri tane eleği':D.solids(rows)>58?'100 µm elek, yoğun şurup ince filtreden geçmez':'5–10 µm'],['Saklama','4 °C, ışıksız, tam dolu']);
  if(kind==='dry')out.push(['Renk yükü','%'+f(colour)],['Elek','500 µm'],['Karıştırıcı doluluğu','%50–70'],['Ortam nemi','%50 altı']);
  if(kind==='spray'&&feed)out.push(['Besleme kuru maddesi','%'+f(feed.solids)],['100 kg beslemeden teorik toz',f(feed.theoretical)+' kg'],['Uçacak su',f(feed.evaporated)+' kg'],['%85 toplama ile beklenen',f(feed.theoretical*.85)+' kg'],['Toz nemi','%3–5']);
  return out;
 }
 function colourDesign(b){
  const set=D.palette(b,PIGMENTS[b.colour]),out=[],phase=phaseOf(b),oilApp=phase==='oil';
  let chosen=b.pigment&&{anthocyanin:'black_carrot',betanin:'beet',phycocyanin:'spirulina',curcumin:'curcumin',paprika:'paprika',lutein:'lutein',annatto:b.form==='oil'?'annatto_bixin':'annatto_norbixin',chlorophyll:b.form==='oil'?'cu_chlorophyll':'cu_chlorophyllin',carmine:'carmine',safflower:'safflower',lycopene:'lycopene'}[b.pigment];
  const water=set.water.slice(),oil=set.oil.slice(),clean=(set.clean||[]).slice(),susp=(set.susp||[]).slice();
  if(b.named?.length)chosen=b.named.find(i=>[...water,...oil,...clean,...susp].some(x=>x.includes(i)))||b.named[0];
  if(chosen&&![...water,...oil,...clean,...susp].some(x=>x.includes(chosen))){b.assumed.push(get(chosen).name+' tek başına '+b.colourName+' vermez. Uygun pigmentler önerildi.');chosen=null}
  b.chosen=chosen||null;
  // A pigment the person named is always tried, even when it is not on the usual list for that colour.
  const listed=id=>[...water,...oil,...clean,...susp,...set.cleanOil||[]].some(x=>x.includes(id));
  for(const id of b.named||[])if(!listed(id)&&!E.hue([{id,pct:100}],b).some(x=>x.level==='stop')){const can=D.forms(id);if(can.includes('clean'))clean.unshift([id]);if(can.includes('susp'))susp.unshift([id]);if(can.includes('oil'))oil.unshift([id]);if(can.includes('water'))water.unshift([id])}
  if(chosen&&!b.named?.length){const list=get(chosen).phase==='oil'?oil:water;const i=list.findIndex(x=>x.length===1&&x[0]===chosen);if(i>=0)list.splice(i,1);list.unshift([chosen])}
  for(const ids of water)for(const kind of ['water','spray','dry','wo']){
   if(['wo','spray'].includes(kind)&&(get(ids[0]).phase==='dispersion'||/_cwd$/.test(ids[0])&&!(kind==='spray'&&b.form==='spray'&&!b.powder))||kind==='dry'&&/_cwd$/.test(ids[0])||kind==='wo'&&D.WEAK_WO.has(ids[0])||kind==='water'&&/_juice$/.test(ids[0])&&clean.some(x=>x.join()===ids.join()))continue;
   out.push(colourRoute(kind,ids,b));
  }
  for(const ids of oil)for(const kind of ['oil','ow','solubil','spray','dry']){
   if(kind==='dry'&&!(b.form==='dry'||b.powder||['snack','meat'].includes(b.like)))continue;
   if(!D.forms(ids[0]).includes(kind)||kind==='solubil'&&(b.clean||b.colour==='red'&&!(b.named||[]).includes(ids[0])))continue;
   out.push(colourRoute(kind,ids,b));
  }
  // “… ile W/O emülsiyon” for a colouring food that is normally sold as a syrup.
  if(b.system==='wo')for(const id of b.named||[])if(D.forms(id).includes('wo')&&!out.some(r=>r.kind==='wo'&&r.pigments.join()===id))out.push(colourRoute('wo',[id],b));
  const solid=id=>get(id).phase==='dispersion';
  for(const ids of clean)for(const kind of ['water','spray','dry']){if(kind==='spray'&&ids.some(solid)||kind==='dry'&&b.like==='drink'&&ids.some(solid))continue;out.push(colourRoute(kind,ids,b,'clean'))}
  for(const ids of susp)for(const v of ids.some(id=>get(id).code)?['']:['clean',''])out.push(colourRoute('susp',ids,b,v));
  for(const ids of set.cleanOil||[]){out.push(colourRoute('ow',ids,b,'clean'),colourRoute('oil',ids,b,'clean'));if(!b.clean)out.push(colourRoute('ow',ids,b))}
  // Without an oil soluble dye there is no oil phase to emulsify. Say so instead of inventing one.
  if(b.system==='ow'&&!out.some(r=>r.kind==='ow'))b.assumed.push(b.colourName+' veren doğal pigmentler suda çözünür. O/W emülsiyon gerekmez, su bazlı ve W/O seçenekleri hazırlandı.');
  if(b.avoid?.length)for(let i=out.length-1;i>=0;i--)if(out[i].pigments.some(x=>b.avoid.includes(x)))out.splice(i,1);
  for(const r of out){
   if(b.system&&r.kind===b.system)r.score=Math.min(100,r.score+25);
   if(b.assay&&r.pigments.length===1&&b.assay[r.pigments[0]]&&(b.named||[]).includes(r.pigments[0]))r.score=Math.min(100,r.score+12);
   if(b.ws&&!b.system&&!b.clean&&r.kind==='solubil')r.score=Math.min(100,r.score+12);
   if(b.clean&&!E.clean(r.rows))r.score=Math.max(0,r.score-30);
   if(b.natural){const made=r.pigments.filter(i=>PROCESSED.has(i));if(made.length){r.score=Math.max(0,r.score-35);r.bad.push(made.map(i=>get(i).name+' ('+get(i).code+')').join(', ')+' bitkisel kökenli olsa da kimyasal işlem görmüştür. “Doğal” isteğinize uymaz, yedek seçenektir.')}}
   if(b.light&&r.pigments.some(i=>E.LIGHT[i]===2))r.score=Math.max(0,r.score-20);
   if(chosen&&r.pigments.length===1&&r.pigments[0]===JUICE[chosen])r.score=Math.min(100,r.score+10);
   if(chosen&&r.pigments.includes(chosen)&&r.pigments.length===1)r.score=Math.min(100,r.score+15);
   if(phase==='water'&&['oil','wo','susp'].includes(r.kind)&&!b.fatForm){r.score=Math.max(0,r.score-25);r.bad.push('Ürününüz sulu. Yağ fazlı renk yüzeye çıkabilir.')}
   if(oilApp&&['water','ow','solubil'].includes(r.kind)){r.score=Math.max(0,r.score-20);r.bad.push('Ürününüz yağ ağırlıklı. Sulu renk ayrılabilir.')}
  }
  return out.sort((a,z)=>z.score-a.score);
 }
 const DRY_STEPS=[weigh,STEP('Ele','Bütün tozları 1 mm elekten geçirin. Topakları ezip yeniden eleyin.','Topak, üründe acı veya tuzlu nokta demektir.','Metal ve yabancı madde kontrolü yapın.'),
  STEP('Azları önce karıştır','%2 altındaki maddeleri tuz veya şekerin bir kısmıyla 5 dakika ön karıştırın.','Az miktar tek seferde eşit dağılmaz.','Renk eşit görünene kadar sürdürün.'),
  STEP('Ana karışım','Kalanları ekleyin, 10–15 dakika karıştırın. Silikayı son 2–3 dakikada verin.','Silika topaklanmayı önler.','Karıştırıcıyı %50–70 doldurun.'),
  STEP('Dene ve paketle','Üst, orta, alt numune alın. Üründe tadın, sonra nem geçirmeyen torbaya alın.','Üç noktanın tuzu ve rengi aynıysa karışım homojendir.','Ortam nemi %50 altında olsun.')];
 // Factory style blend: oleoresins take over half of the strong ground spices, the freed mass carries the savoury system.
 // [standardised extract, parts of ground spice replaced by one part]. Typical strengths, the supplier's sheet decides.
 const OLEO={paprika_sweet:['paprika',20],black_pepper:['pepper_or',20],chili:['capsicum_or',25]};
 function factoryMix(rows,{msg=false,hvp=true,body='yeast_extract',clean=false,filler='md18'}={}){
  const out=rows.map(r=>({...r})),of=id=>out.find(r=>r.id===id);let free=0;
  const add=(id,v)=>{v=round(v,2);if(v<=0)return 0;const s=of(id);if(s)s.pct=round(s.pct+v);else out.push({id,pct:v});return v},take=(id,share)=>{const s=of(id);if(!s)return 0;const v=round(s.pct*share,2);s.pct=round(s.pct-v);return v};
  for(const [id,[to,n]] of Object.entries(OLEO)){const s=of(id);if(!s||s.pct<1||clean&&get(to).code)continue;const v=take(id,.5);free+=v-add(to,Math.max(.02,v/n))}
  free+=take('md18',.7)+take('corn_starch',.5)+take('salt',.1)-add('sunflower',1);
  // A mainly sweet seasoning takes only a trace of glutamate and no meaty protein.
  const sweet=(of('sucrose')?.pct||0)>=45,room=Math.max(0,sweet?Math.min(free,3):free);if(sweet)hvp=false;
  if(msg){const v=add('msg',Math.min(10,room*.6));free-=v+add('ig',v*.05)}else free-=add(body,Math.min(6,room*.5,Math.max(0,10-(of(body)?.pct||0))));
  if(hvp)free-=add('hvp',Math.min(6,room*.25));
  add(filler,100-out.reduce((a,r)=>a+r.pct,0));
  return out.filter(r=>r.pct>0);
 }
 const SODIUM={salt:.393,msg:.123,ig:.11,hvp:.216,salt_smoked:.38,na_diacetate:.162},saltOf=rows=>rows.reduce((a,r)=>a+(r.id==='salt'||r.id==='salt_smoked'?r.pct:r.id==='hvp'?r.pct*.55:0),0);
 function dryTargets(rows){
  const pct=id=>rows.find(r=>r.id===id)?.pct||0,heat=pct('chili')*400+pct('capsicum_or')*10000,who=[...new Set(rows.map(r=>C.allergens[r.id]).filter(Boolean))];
  return [['Toplam tuz','%'+f(saltOf(rows))+(pct('hvp')?' (bitkisel proteinin tuzu %55 sayıldı, %35–56 arasında değişir, belgeden okuyun)':'')],['Sodyum','100 g çeşnide ≈ '+f(rows.reduce((a,r)=>a+r.pct*(SODIUM[r.id]||0),0),1)+' g'],['Nem','en çok %5 (105 °C)'],['Su aktivitesi','en çok 0,45 (25 °C)'],['Tane boyu','en az %95’i 1 mm altında, topaksız'],...heat?[['Acılık','≈ '+f(heat,0)+' SHU (toz biber 40.000, kapsikum özütü 1.000.000 SHU varsayıldı)']]:[],['Alerjen beyanı',who.length?who.join(', '):'reçetede beyanlı alerjen yok, hat bulaşmasını değerlendirin'],['Metal dedektörü','Fe 1,5 · Fe dışı 2,0 · paslanmaz 2,5 mm']];
 }
 const DAIRY_NOTE=['Tat, belgeli vegan peynir veya krema aromasıyla tamamlanmalı.','Peynir tadı zayıftır. E kodu taşımayan doğal aroma isterseniz tedarikçiden belge isteyin.'];
 function seasoningDesign(b){
  // Heat and lemon are tastes: a named meat keeps its own profile and gets them on top.
  const pick=t=>Object.keys(SEASONINGS).find(k=>SEASONINGS[k][1].test(t)&&!(['chili_lemon','hot','lemon','pepper','mushroomy','butter'].includes(k)&&/tavuk|pilic/.test(b.text))),key=pick(tasteOf(b.text))||pick(b.text),list=Object.values(SEASONINGS).map(x=>x[0].replace(/ çeşnisi$/,'').toLocaleLowerCase('tr'));
  const E_FREE=[['silica','rice_flour'],['citric','lemon_powder'],['malic','lemon_powder'],['na_diacetate','vinegar_powder'],['kcl','salt'],['msg','yeast_extract']],swap=(rows,from,share,to)=>{const out=rows.map(r=>({...r})),s=out.find(r=>r.id===from);if(!s)return null;const move=round(s.pct*share);s.pct=round(s.pct-move);const same=out.find(r=>r.id===to);if(same)same.pct=round(same.pct+move);else out.push({id:to,pct:move});return out.filter(r=>r.pct>0)};
  // Clean label: every E-coded helper leaves, its job moves to a food ingredient.
  const purify=rows=>{let v=rows;for(const [from,to] of E_FREE)v=swap(v,from,1,to)||v;const lemon=v.find(r=>r.id==='lemon_powder'),acid=rows.filter(r=>['citric','malic'].includes(r.id)).reduce((a,r)=>a+r.pct,0);
   // The maker must supply a flavour whose carrier has no E number.
   v=v.map(r=>r.id==='flavour'?{...r,label:(r.label||get(r.id).name)+' (E kodsuz taşıyıcılı)',doc:true}:r);
   if(lemon&&acid){const more=round(acid*2),m=v.find(r=>['md18','sucrose','corn_starch'].includes(r.id)&&r.pct>more+1);if(m){m.pct=round(m.pct-more);lemon.pct=round(lemon.pct+more)}}return v};
  // Yeast extract can carry gluten; mushroom powder gives the same savoury body without it.
  const safe=rows=>b.gluten?swap(rows,'yeast_extract',1,'mushroom')||rows:rows,umamiId=b.gluten?'mushroom':'yeast_extract';
  // A fully dairy-free version needs a flavour; keep yeast extract at a tasteable level.
  const dairyless=(rows,clean)=>{let v=rows;for(const id of ['cheese','whey','sour_cream','skim_milk'])v=swap(v,id,1,id==='cheese'?'yeast_extract':'md18')||v;v=v.map(r=>({...r}));const y=v.find(r=>r.id==='yeast_extract');
   if(y&&y.pct>10){const extra=round(y.pct-10);y.pct=10;const m=v.find(r=>r.id==='md18'),add=clean?extra:extra-1.5;if(m)m.pct=round(m.pct+add);else v.push({id:'md18',pct:round(add)});if(!clean){const have=v.find(r=>r.id==='flavour');if(have)have.pct=round(have.pct+1.5);else v.push({id:'flavour',pct:1.5})}}return v};
  const [plainTitle,,text]=SEASONINGS[key||'chicken'],extra=[],own=key?SEASONINGS[key][1].exec(b.text)?.[0]||'':'',raw=addTastes(rowsFrom(text),tasteOf(b.text).replace(own,' '),extra),plain0=b.clean?purify(raw):raw,bee=b.vegan&&raw.some(r=>r.id==='honey_powder'),plain=bee?swap(plain0,'honey_powder',1,'sucrose'):plain0,milky=plain.some(r=>['cheese','whey','sour_cream','skim_milk'].includes(r.id)),noMilk=b.vegan&&milky,base=noMilk?dairyless(plain,b.clean):plain,routes=[];
  // The title says which extra taste went in, so two requests never look the same.
  const WITH={'Acı':'acılı',Limon:'limonlu',Mango:'mangolu',Bal:'ballı','Sarımsak':'sarımsaklı','Soğan':'soğanlı','Füme':'füme',Peynir:'peynirli',Domates:'domatesli',Kekik:'kekikli',Karabiber:'karabiberli',Kimyon:'kimyonlu',Hardal:'hardallı',Sumak:'sumaklı',Zencefil:'zencefilli',Mantar:'mantarlı',Paprika:'paprikalı',Sirke:'sirkeli','Trüf':'trüflü'},title=plainTitle+(extra.length?' ('+extra.map(x=>WITH[x.ask]||x.ask.toLocaleLowerCase('tr')).join(', ')+')':'');
  b.answers=extra;if(!key)b.answers.unshift({ok:false,ask:'Çeşni türü',text:'Bu çeşninin hazır reçetesi yok. Genel amaçlı olduğu için tavuk çeşnisini başlangıç aldım. Hazır türler: '+list.join(', ')+'.'});
  const make=(id,name,draft,score,good,bad=[],more=1)=>{
   const soyless=/soya ?(siz|suz|icermeyen|olmadan)/.test(b.text),rows=safe(draft).filter(r=>!(soyless&&r.id==='soy_powder')).map(r=>r.id==='hvp'?{...r,label:soyless||b.gluten?'Hidrolize bitkisel protein, soya ve glutensiz tip':'Hidrolize bitkisel protein'}:r),animal=rows.filter(r=>C.animal.has(r.id)).map(r=>get(r.id).name),coded=rows.filter(r=>get(r.id).code);
   if(b.vegan&&animal.length){score-=60;bad=[...bad,'Hayvansal bileşen: '+animal.join(', ')+'.']}
   if(b.clean&&coded.length){score-=30;bad=[...bad,'E kodlu madde içerir: '+coded.map(r=>get(r.id).name+' ('+get(r.id).code+')').join(', ')+'. Yalnız karşılaştırma içindir.']}
   if(rows.some(r=>r.doc))bad=[...bad,'Aroma tozunun taşıyıcısında E kodu olmadığını tedarikçi belgesinden doğrulayın.'];
   const has=x=>rows.some(r=>r.id===x),oily=rows.filter(r=>['paprika','pepper_or','capsicum_or','sunflower'].includes(r.id)),small=rows.filter(r=>r.pct<=2&&!['silica','rice_flour'].includes(r.id)&&!oily.includes(r)).map(r=>(r.label||get(r.id).name).replace(/ \(I\+G\)$/,'').toLocaleLowerCase('tr')),flow=has('silica')?'Silikayı':has('rice_flour')?'Pirinç ununu':null;
   const steps=DRY_STEPS.map((x,i)=>i===2?small.length?{...x,how:'%2 ve altındaki maddeleri ('+small.join(', ')+') tuz veya şekerin bir kısmıyla 5 dakika ön karıştırın.'}:{...x,title:'Ön karışım yap',how:'Tuzu baharatların yarısıyla 5 dakika karıştırın.',why:'Ağır tuz ile hafif baharat tek seferde eşit dağılmaz.'}:i===3?{...x,how:'Kalanları ekleyin, 10–15 dakika karıştırın.'+(flow?' '+flow+' son 2–3 dakikada verin.':''),why:flow==='Silikayı'?x.why:flow?'Pirinç unu akışa yardım eder ama silikadan zayıftır.':x.why}:x);
   if(oily.length>1)steps.splice(2,0,STEP('Yağlı özütleri tuza yedir',oily.filter(r=>r.id!=='sunflower').map(r=>get(r.id).name.replace(/ \(.*\)$/,'')).join(', ')+' ile ayçiçek yağını 35–40 °C’de karıştırın. Tuz dönerken ince akıtın, 10 dakika karıştırın, 1 mm elekten geçirin.','Özüt doğrudan dökülürse renkli ve acı topak yapar. Tuz kristali yağı taşır ve eşit dağıtır.',has('capsicum_or')?'Kapsikum özütü yakıcıdır: gözlük, maske ve eldiven takın.':'Yağlı tuz topaklanırsa yeniden eleyin.'));
   routes.push({id,kind:'dry',title:name,pigments:[],score:Math.max(0,score),good,bad,rows:finish(rows.map(r=>r.id==='sucrose'?{...r,label:'Toz şeker (ince, sakkaroz)'}:r),b.batchKg),steps,equipment:'Elek, V veya şerit karıştırıcı, terazi, metal dedektörü',spec:dryTargets(rows),
    risks:[['Topaklanma','Nemli ham madde veya ortam','Kuru oda, '+(has('silica')?'silika ve ':'')+'nem geçirmeyen ambalaj'],['Bir ısırık çok tuzlu','Kötü karışım veya farklı tane boyu','Tuzu ince seçin, basamaklı karıştırın'],['Raf ömründe koku','Yağ oksidasyonu veya baharat kaybı','Taze baharat, ışıksız ambalaj'],['Mikrobiyal risk','Baharat ham maddesi','Sterilize baharat ve Salmonella analizi']].map(([sign,cause,fix])=>({sign,cause,fix})),
    checks:['Tuz ve nem analizi','Su aktivitesi (hedefi raf ömrü çalışmasıyla belirleyin)','Üç noktadan homojenlik','Üründe kör tadım',b.gluten?'Gluten analizi (20 mg/kg altı) ve hat temizliği kaydı':'Alerjen ve baharat lot belgeleri'],
    dose:serving(b.text,rows,more)})};
  const mark=b.clean?' · E-kodsuz':'';
  make('classic',title+(noMilk?' · süt içermeyen'+mark:b.clean?mark:'')+' · öğütülmüş baharatlı',base,88,['Bütün bileşenler kuru, tek karıştırıcı yeter.',...noMilk?['Süt bileşenleri çıkarıldı.']:[],...bee?['Bal yerine şeker kondu, tat yuvarlaklığı biraz azalır.']:[],...b.clean?['E kodlu madde yok. Akışı pirinç unu, ekşiliği limon ve sirke tozu sağlar.']:[]],[...b.clean?['Silika olmadığı için daha çabuk topaklanır. Nem geçirmeyen ambalaj ve kuru oda şart.']:[],...noMilk?[b.clean?DAIRY_NOTE[1]:DAIRY_NOTE[0]]:[]]);
  const tag=(noMilk?' · süt içermeyen':'')+mark,ask=/(glutamat|msg|e ?621)\W{0,2}(siz|icermeyen|yok)/.test(b.text),spice=Object.entries(OLEO).filter(([id,[to]])=>(base.find(r=>r.id===id)?.pct||0)>=1&&!(b.clean&&get(to).code)).map(([id])=>get(id).name.replace(/ \(.*\)$/,'').toLocaleLowerCase('tr')),
   // Names only the spices that this recipe really holds.
   free=spice.length?'Baharatın yarısı ('+spice.join(', ')+') standart özüte döndü. Lot farkı ve mikrobiyal yük azalır.':'1 kg karışımda 10 g ayçiçek yağı tozumayı azaltır.',cut=b.clean?{clean:true,hvp:false,body:umamiId,filler:'corn_starch'}:{hvp:!b.gluten,body:umamiId};
  const dessert=key==='caramelsweet',meat=['meatball','doner','marinade','lahmacun','sucuk','sausage'].includes(key),MEAT='Glutamat ve ribonükleotidin et karışımındaki izni ürün grubuna göre değişir (köfte, döner ve marine et ile sucuk ve sosis ayrı gruplardır). Ürün grubunuzu resmî katkı listesinden doğrulamadan kullanmayın.';
  if(!b.clean&&!dessert)make('full',title+tag+' · tam lezzet sistemi',factoryMix(base,{...cut,msg:true}),ask?30:meat?84:b.gluten?94:100,['Glutamat ve ribonükleotit birlikte çalışır, düşük dozda uzun süren tat verir.',free],['E621 ve E635 etikete yazılır.'+(b.gluten?'':' Hidrolize proteinin soya veya buğday kaynağını belgeden doğrulayın.'),...meat?[MEAT]:[]]);
  if(!dessert)make('natural',title+tag+(b.clean?' · özütlü':' · glutamat eklenmemiş'),factoryMix(base,cut),b.clean?96:ask?99:92,[(b.gluten?'Mantar tozu':b.clean?'Maya ekstraktı':'Maya ekstraktı ve hidrolize protein')+' gövdeyi kurar, glutamat eklenmez.',free],['Bu maddeler doğal glutamat taşır. Etikete “glutamat içermez” yazmayın.']);
  if(!b.clean&&!dessert){const v=factoryMix(base,{...cut,msg:true}).map(r=>({...r,pct:round(r.pct*.86,2)})),rest=(id,x)=>{const s=v.find(r=>r.id===id);if(s)s.pct=round(s.pct+x);else v.push({id,pct:round(x)})};rest('corn_starch',7);rest('md18',100-v.reduce((a,r)=>a+r.pct,0));make('value',title+tag+' · ekonomik dolgulu',v,ask?20:/ekonomik|\bucuz|uygun fiyat/.test(b.text)?101:76,['%14 dolgu ile kilogram maliyeti düşer.'],['Aynı tat için doz yaklaşık %16 artar. Karşılaştırmayı kg fiyatıyla değil, ürün başına maliyetle yapın.',...meat?[MEAT]:[]],1/.86)}
  if(dessert){const less=swap(base,'sucrose',.25,'md18'),more=swap(base,'sucrose',.08,'salt');if(more)make('salted',title+tag+' · tuzlu karamel',more,80,['Artan tuz tatlılığı dengeler ve karamel tadını öne çıkarır.']);if(less)make('lesssugar',title+tag+' · şekeri azaltılmış',less,74,['Şekerin dörtte biri maltodekstrine döndü.'],['Tatlılık azalır. “Şekeri azaltılmış” beyanı için son üründe en az %30 azalma gerekir, ürünü ölçmeden yazmayın.'])}
  const lean=factoryMix(base,{...cut,hvp:false}),low=b.clean?swap(base,'salt',.25,'onion'):swap(lean,'salt',.25,'kcl');if(low&&!dessert)make('lowsalt',title+(noMilk?' · süt içermeyen':'')+' · sodyumu azaltılmış'+mark,low,b.lowsalt?99:82,[b.clean?'Tuzun dörtte biri çıkarıldı, gövdeyi soğan tozu tamamlar.':'Sofra tuzunun dörtte biri potasyum klorürle değişti. Maya ekstraktı eksilen gövdeyi tamamlar.'],[b.clean?'Tuz azalınca baharat öne çıkar, tadımla dengeleyin.':'Metalik tat oluşabilir, tadımla doğrulayın.']);
  if(milky&&!noMilk)make('dairyfree',title+' · süt içermeyen'+mark,dairyless(base,b.clean),70,['Süt bileşenleri çıkarıldı.'],[DAIRY_NOTE[b.clean?1:0]]);
  if(!b.clean)make('clean',title+(noMilk?' · süt içermeyen':'')+' · E-kodsuz',noMilk?dairyless(purify(raw),true):bee?swap(purify(raw),'honey_powder',1,'sucrose'):purify(raw),noMilk?66:78,['E kodlu madde yok. Akışı pirinç unu, ekşiliği limon ve sirke tozu sağlar.'],['Silika olmadığı için daha çabuk topaklanır. Nem geçirmeyen ambalaj ve kuru oda şart.',...noMilk?[DAIRY_NOTE[1]]:[]]);
  if(b.gluten){b.answers.push({ok:true,ask:'Glutensiz',text:'Gluten taşıyabilen maya ekstraktı çıkarıldı, yerine mantar tozu kondu. Etikete “glutensiz” yazmak için her hammaddenin belgesi ve 20 mg/kg altı analiz gerekir.'})}
  if(b.lowsalt)b.answers.push({ok:true,ask:'Az tuzlu',text:'İlk reçetede sofra tuzu dörtte bir azaltıldı.'+(b.clean?'':' Yerine potasyum klorür (E508) girdi, metalik tat için tadım yapın.')});
  if(b.clean)b.answers.push({ok:true,ask:'E-kodsuz',text:'Bütün çeşitler E kodu olmadan kuruldu. Silika ve sitrik asit yerine pirinç unu, limon ve sirke tozu var.'});
  return routes.sort((a,z)=>z.score-a.score);
 }
 // Products that are glazed. order: best first; no: families that fail on it and why.
 const GLAZED=[
  {id:'fruit',re:/\belma|narenciye|portakal|mandalina|taze meyve|meyve mumu/,name:'taze meyve',order:['aqueous','shellac','vegan'],note:'Taze meyvede mum ve şellak yalnız bazı meyve türlerinde serbesttir. Meyveyi resmî listeden doğrulayın.',dose:'1 ton meyveye 1 – 1,5 – 2 litre emülsiyon püskürtün, sonra fırçalayıp kurutun.'},
  {id:'pastry',re:/pasta|meyve|tart|jole/,name:'pasta ve meyve',order:['pastry','sugar','powder'],dose:'1 kg pastaya 40 – 60 – 80 g, 1–2 mm kalınlıkta sürün.'},
  {id:'bake',re:/ekmek|firin|pogaca|borek|hamur|simit|corek/,name:'fırın ürünü',order:['bakery','sugar','powder'],dose:'Hamur ağırlığının %2 – 3 – 4’ü kadar sürün.'},
  {id:'choco',re:/cikolata|kokolin|pralin/,name:'çikolata draje',order:['choco','sugar','shellacthin','shellac','seal','sealfast'],dose:'Ürün ağırlığının toplam %1 – 1,5 – 2’si kadar, 2–3 ince katta verin.'},
  {id:'gummy',re:/jelibon|jole seker|yumusak seker|lokum|marsmelov/,name:'jelibon',order:['light','vegan','classic'],dry:'Sulu kat jelibonun yüzeyini eritir ve yapıştırır. Yağ-mum parlatıcı kullanın.'},
  {id:'nuts',re:/kuruyemis|findik|badem|fistik|leblebi|cekirdek/,name:'kuruyemiş',order:['sugar','seal','sealfast','light','vegan','shellacthin'],dose:'Ürün ağırlığının %1 – 2 – 3’ü kadar püskürtüp 60–70 °C havada kurutun.'},
  {id:'capsule',re:/kapsul|tablet|hap\b/,name:'tablet ve kapsül',order:['vegan','classic','shellacthin','shellac','aqueous'],note:'Kapsül ve tablet takviye edici gıda sınıfındadır. Kaplama maddesi izinlerini o sınıf için ayrıca doğrulayın.'},
  {id:'gum',re:/sakiz/,name:'sakız draje',order:['vegan','classic','light','seal','sugar'],note:'Sakız drajede önce şeker veya tatlandırıcı kaplaması yapılır. Parlatıcı en son kattır.'},
  {id:'dragee',re:/draje|seker/,name:'draje ve şekerleme',order:['vegan','classic','light','seal','sugar','aqueous','shellacthin','shellac']}];
 const ASKED_GLAZE=[['powder',/\btoz parlat|parlatici toz/],['seal',/gam arabik|\bastar/],['shellac',/sellak|gomalak/],['aqueous',/alkolsuz|sulu mum|mum emulsiyon/],['classic',/bal ?mumu|yapisma/],['vegan',/karnauba|kandelila|yag.?mum/],['sugar',/dekstrin/],['pastry',/pektin/]];
 // Water-soluble colour inside the gum coat, by wanted colour. The sorbate and acid stay in, so acid-stable forms are used.
 const TINT={brown:'caramel_d:2.6',red:'red_radish:4',pink:'beet:4',purple:'red_cabbage:3 spirulina_acid:1.5',yellow:'safflower:3',orange:'safflower:2 red_radish:2',blue:'spirulina_acid:3.5',green:'safflower:2 spirulina_acid:2.5',black:'vegetable_carbon:2'};
 function glazeDesign(b){
  const on=GLAZED.find(x=>x.re.test(b.text))||null,at=on||GLAZED.at(-1),choco=at.id==='choco',wet=/\bsulu parlat|su bazli parlat/.test(b.text),want=ASKED_GLAZE.find(x=>x[1].test(b.text))?.[0]||(wet&&!at.dry?at.order.find(id=>GLAZES[id][2]==='water')||at.order.find(id=>GLAZES[id][2]==='emulsion'):null)||null;
  if(!on)b.assumed.push('Parlatılacak ürün yazılmadı. Draje ve şekerleme varsayıldı.');
  const tint=COLOURS.find(x=>x[2].test(b.text)),paint=!at.dry&&(tint||/renkli/.test(b.text))?TINT[tint?.[0]]||(tint?null:TINT.brown):null,coat=paint&&rowsFrom(paint),list={...GLAZES};
  if(coat)list.tint=['Renkli gam arabik kat · '+(tint?.[1]||'kahverengi'),'Renk bu katta verilir, kuruyunca üstüne renksiz parlatıcı gelir','water','water:'+round(45.8-coat.reduce((a,r)=>a+r.pct,0),2)+' gum_arabic:42 glucose_syrup:12 k_sorbate:0.1 citric:0.1 '+paint,70,false];
  const routes=Object.entries(list).map(([id,[title,use,base,text,temp,fire]])=>{
   const rows=rowsFrom(text),animal=rows.filter(r=>C.animal.has(r.id)),n=at.order.indexOf(id),has=x=>rows.some(r=>r.id===x),name=x=>get(x).name.replace(/ \(.*\)$/,'').toLocaleLowerCase('tr'),say=ids=>{const l=ids.filter(has).map(name);return l.length>1?l.slice(0,-1).join(', ')+' ve '+l.at(-1):l[0]||''};
   let score=id==='tint'?118:n>=0?96-n*5:40;const good=[use+'.'],bad=[];
   if(id==='tint')good.push('Rengi muma koymak leke yapar, gamda çözmek eşit ve berrak renk verir.');else if(n<0)bad.push(at.dry&&['water','emulsion','dry'].includes(base)?at.dry:'Bu parlatıcı '+at.name+' için ilk tercih değildir.');else if(n===0)good.push(at.name[0].toLocaleUpperCase('tr')+at.name.slice(1)+' için ilk tercih.');
   if(at.note)bad.push(at.note);
   if(choco&&base==='oil')bad.push('MCT gibi sıvı yağ kakao yağını yumuşatır. Çikolatada matlaşma ve yağ beyazlaması yapar.');
   if(choco&&/^shellac/.test(id))good.push('Genellikle sulu parlatmanın üstüne son kat olarak uygulanır.');
   if(id==='pastry')bad.push('NH tipi (ısıyla geri eriyen) pektin seçin. Başka pektin tipi bu kuru maddede jelleşmeyebilir.');
   if(['sugar','powder'].includes(id))bad.push('Mum kadar nem bariyeri vermez ve nemli ortamda yapışabilir.');
   if(want===id)score=Math.max(score,90)+30;
   const coded=rows.filter(r=>get(r.id).code);
   if(b.clean){if(E.clean(rows.map(r=>({...r}))))score+=20;else{score-=35;bad.push('E kodlu madde içerir: '+coded.map(r=>get(r.id).name.replace(/ \(.*\)$/,'')+' ('+get(r.id).code+')').join(', ')+'. E-kodsuz isteğinize uymaz, karşılaştırma içindir.')}}
   if(animal.length&&b.vegan){score-=60;bad.push('Hayvansal bileşen: '+animal.map(r=>get(r.id).name).join(', ')+'.')}
   if(b.halal&&rows.some(r=>HALAL.has(r.id))){score-=40;bad.push('Alkol veya böcek kaynaklı reçine içerir, helal kararı gerekir.')}
   if(fire){score-=want===id?0:15;bad.push('Alkol çok yanıcıdır. Ex-proof alan ve havalandırma gerekir.')}
   const wax=base==='oil',steps=[weigh],WAX=['carnauba','candelilla','beeswax'],spray=choco?'Çözeltiyi 25–30 °C’ye soğutun. Dönen kazanda ürün 16–18 °C, hava %45 nem altındayken 2–3 ince kat verin. Her katı tam kurutun.':id==='pastry'?'40–50 °C’de fırça veya sprey ile ince sürün.':'Dönen kazanda az az verip her katta kurutun.',put=STEP('Uygula',spray,choco?'Sıcak veya nemli ortam kakao yağını yumuşatır ve parlaklığı bozar.':'İnce kat hem parlak hem berraktır.','Akma varsa sıcaklığı düşürün.');
   if(wax)steps.push(STEP('Mumu erit','MCT yağı ile '+say(WAX)+' karışımını '+(temp+3)+' °C’ye kadar yavaş ısıtın, tam berrak olana kadar karıştırın.','Karnauba mumu 82–86 °C’de erir. Erimeyen mum leke yapar.','Açık alev kullanmayın.'),
     STEP('Kontrollü soğut','Karıştırarak 45–50 °C’ye indirin, '+(has('lecithin_sf')?'ayçiçek lesitini ve ':'')+'tokoferolü ekleyin.','Yavaş ve sürekli karıştırma ince kristal verir.','Durgun soğutursanız taneli olur.'),
     STEP('Uygula','Dönen kazanda ürün ağırlığının %0,05–0,15’i ile başlayın, 2–3 seferde verin. 10–15 dakika döndürün.','Az az vermek ince ve eşit film yapar.','Fazlası mat ve yağlı bırakır.'));
   else if(id==='aqueous')steps.push(STEP('Gamı ıslat','Gam arabiği suyun tamamında 40 °C’de 30 dakika karıştırın, sonra 90 °C’ye ısıtın.','Tam ıslanan gam, mum damlasını sarar.','Köpürtmeyin.'),
     STEP('Mumu ve emülgatörü erit','Karnauba mumunu ve sukroz yağ asidi esterini 88–92 °C’de birlikte eritin.','İki faz aynı sıcaklıkta birleşmeli.','Yanık riskine karşı kalın eldiven.'),
     STEP('Emülsiyon yap','Eriyen mumu 90 °C’deki gam çözeltisine yüksek devirle verin, sıcakken homojenize edin.','Su soğuksa mum anında donar ve pul olur.','Kapalı kap kullanın, su kaybını tartıp tamamlayın.'),
     STEP('Hızla soğut','30 °C altına inin, potasyum sorbatı ekleyin. pH’ı ölçün, gerekirse çok az sitrik asitle 4,5–5,5 arasına getirin.','Damlacıklar donup sabitlenir. Sorbat düşük pH’ta çalışır.','Üstte kaymak varsa yeniden homojenize edin.'),
     at.id==='fruit'?STEP('Uygula','Yıkanmış ve kurutulmuş meyveye ince püskürtün, fırçalayın, 45 °C altında havayla kurutun.','İnce film su kaybını azaltır ve parlatır.','Kalın film meyvenin nefes almasını engeller, kötü tat yapar.'):put);
   else if(id==='sealfast')steps.push(STEP('Su ve alkolü karıştır','Oda sıcaklığında, yüksek devirli karıştırıcıda önce suyu sonra etanolü alın.','Alkol gamın topaklanmasını azaltır ve filmi hızlı kurutur.','Saf alkolü alevden ve kıvılcımdan uzak tartın.'),
     STEP('Gamı ver','Gam arabiği girdabın kenarından yavaş serpin. Tam çözününceye kadar karıştırın, 40 °C’yi geçmeyin.','Ilık su çözünmeyi hızlandırır, sıcakta alkol uçar.','Köpük oluşursa devri düşürüp dinlendirin.'),
     STEP('Şurubu ekle','Glukoz şurubunu ince akışla verin, homojen olana kadar karıştırın, 100 µm süzün.','Şurup filmin çatlamasını önler.','Kapalı kapta saklayın, alkol kaybını tartıyla izleyin.'),put);
   else if(/^shellac/.test(id))steps.push(STEP('Şellağı çöz','Kapalı kapta, 25–30 °C’de gıda sınıfı etanolde şellağı yavaş karıştırın. Çözününce asetillenmiş monogliseridi ekleyin.','Isıtmak buhar ve yangın riskini artırır. Asetillenmiş monogliserit filmin çatlamasını önler.','Kıvılcım, sigara, açık priz yok.'),
     STEP('Ayrı alanda uygula','İnce püskürtün, katlar arasında kurutun.',id==='shellacthin'?'İnce çözelti tabancayı tıkamaz, kalın kat yapışır.':'Kalın kat yapışır.','Kalıntı çözücüyü ve havalandırmayı doğrulayın.'));
   else if(id==='bakery')steps.push(STEP('Proteini ve maltodekstrini ıslat','Bezelye proteini ile maltodekstrini kuru karıştırıp 20 °C suya serpin, 30 dakika karıştırın.','Kuru ön karışım topaklanmayı önler. Protein pişerken kahverengi parlak kat kurar.','Köpürtmeyin.'),
     STEP('Yağı yedir','Ayçiçek lesitini ayçiçek yağında dağıtın, ince akışla suya verip 3 dakika yüksek devirde karıştırın.','Yağ damlaları yüzeyi parlatır, lesitin ayrılmayı önler.','Üstte yağ halkası kalırsa yeniden karıştırın.'),
     STEP('Sakla','Sürme günü hazırlayın, 4 °C’de tutun ve aynı gün tüketin.','Koruyucu yoktur, protein çabuk bozulur.','Ekşi koku varsa atın.'),STEP('Uygula','Pişirmeden hemen önce fırça veya spreyle ince sürün.','Fırın ısısı filmi pişirip sabitler.','Kalın kat kabarır ve benek yapar.'));
   else if(id==='powder')steps.push(STEP('Kuru karıştır','Tapyoka dekstrini, maltodekstrin ve ince şekeri 500 µm elekten geçirip 10 dakika karıştırın.','Eşit tane boyu suda topaksız açılır.','Oda nemi %50 altında olsun.'),
     STEP('Paketle','Nem geçirmeyen torbaya alın. Kullanma tarifi yazın: 1 kg toza 0,8 litre su.','Toz nem çekince taşlaşır.','Torbayı sıcakken kapatmayın.'),
     STEP('Müşteride aç ve uygula','85 °C suya serpin, berraklaşana kadar 5 dakika karıştırın, 40–50 °C’de ince sürün.','Dekstrin sıcakta açılır, soğurken parlak film kurar.','Hazırlanan sıvıyı aynı gün tüketin.'));
   else{const dusts=['gum_arabic','tapioca_dextrin','pectin','sucrose','na_citrate'];
    steps.push(STEP('Katıları çöz','Şu tozları birbirine karıştırın: '+dusts.filter(has).map(x=>x==='sucrose'?'ince şeker':name(x)).join(', ')+'. 45–50 °C suya '+(has('gum_arabic')&&rows.find(r=>r.id==='gum_arabic').pct>40?'yüksek devirde azar azar ':'')+'serpin, 30 dakika karıştırın. Sonra glukoz şurubunu ekleyin.','Kuru ön karışım topaklanmayı önler.','Köpürtmeyin.'),
     STEP('Isıl işlem',temp+' °C’de '+(temp>=80?'5':'20')+' dakika tutun.'+(has('k_sorbate')?' Potasyum sorbatı çözün, sitrik asidi en son ekleyin.':' E kodlu koruyucu yoktur, sıcak doldurun veya 4 °C’de saklayın.'),has('pectin')?'Pektin ancak bu sıcaklıkta tam açılır, asit eklenince jel kurar.':'Mikrobiyal güvenlik için.','Süreyi mikrobiyoloji ile doğrulayın.'),...id==='tint'?[STEP('Rengi ekle','30 °C altına soğutun. Rengi az suyla açıp ekleyin, 10 dakika karıştırın, 100 µm süzün.','Sıcakta eklenen doğal renk solar.','Her üretimde aynı seyreltmeyle absorbans okuyup şahitle karşılaştırın.')]:[],put)}
   const solids=rows.reduce((a,r)=>a+r.pct*(['water','ethanol'].includes(r.id)?0:['glucose_syrup'].includes(r.id)?.8:1),0),load=rows.filter(r=>WAX.includes(r.id)||r.id==='shellac').reduce((a,r)=>a+r.pct,0);
   return {id,spec:[wax?['Mum yükü','%'+f(load)]:['Kuru madde','%'+f(solids)+(base==='dry'?'':' (refraktometre şahidi, ilk partide kendi değerinizi yazın)')],...base==='alcohol'?[['Film bırakan madde','%'+f(solids)+', 1 kg çözeltiden ≈ '+f(solids*10,0)+' g film']]:[],['Hazırlama sıcaklığı','en çok '+(wax?temp+3:temp)+' °C'],['Kazan ortamı',choco?'16–18 °C, nem en çok %45':'18–22 °C, nem en çok %50'],['Kazan devri','kazan çapına göre 15–25 dev/dk, ürün kırılmadan yuvarlanmalı'],['Dinlendirme',wax?'12–24 saat, tepside ince serili':'katlar arası tam kuruma, sonda 12–24 saat']],kind:base==='oil'?'glaze-oil':'glaze-'+base,title,pigments:[],score:Math.max(0,score),good,bad,rows:finish(rows.map(r=>r.id==='sucrose'?{...r,label:base==='dry'?'Toz şeker (ince, sakkaroz)':'Kristal toz şeker (sakkaroz)'}:r),b.batchKg),steps,equipment:wax?'Isıtmalı karıştırıcılı kap, draje kazanı':id==='powder'?'Elek, V veya şerit karıştırıcı':id==='aqueous'?'İki ısıtmalı tank, rotor-stator veya homojenizatör, sprey':'Isıtmalı tank, karıştırıcı, sprey veya fırça',
    risks:[['Beyazlaşma','Mum kristalleri veya nem','Uygulama sıcaklığını ve ortam nemini düşürün'],['Matlık','Fazla parlatıcı veya tozlu yüzey','Yüzeyi tozdan arındırın, dozu azaltın'],['Yapışma','Nem çekme','Ortam nemi %50 altı, tam kuruma']].map(([sign,cause,fix])=>({sign,cause,fix})),
    checks:['Aynı ışıkta şahitle parlaklık (varsa 60° parlaklık ölçer)','Yapışma: 25 °C / %65 nemde 24 saat','Tat ve koku','Mum ve reçinenin gıda kategorisindeki sınırı'],
    dose:(id==='tint'?'Ürün ağırlığının toplam %2 – 3 – 4’ü kadar, 3–5 ince katta verin. Renk koyuluğu kat sayısıyla artar.':wax?'Ürün ağırlığının %0,05 – 0,10 – 0,15’i (1 kg ürüne 0,5 – 1 – 1,5 g) ile üç numune yapın.':n>=0&&at.dose||({tint:'Ürün ağırlığının toplam %2 – 3 – 4’ü kadar, 3–5 ince katta verin.',shellacthin:'Ürün ağırlığının %0,3 – 0,5 – 0,8’i kadar çözelti püskürtün.',aqueous:'Ürün ağırlığının %0,2 – 0,3 – 0,4’ü kadar emülsiyon verin.',shellac:'Ürün ağırlığının %0,1 – 0,2 – 0,3’ü kadar çözelti püskürtün.',pastry:'1 kg ürüne 40 – 60 – 80 g sürün.',bakery:'Hamur ağırlığının %2 – 3 – 4’ü kadar sürün.'})[id]||'Ürün ağırlığının toplam %1 – 2 – 3’ü kadar, 2–3 ince katta verin.')+(id==='powder'?' Miktar suyla açılmış sıvı içindir.':'')};
  }).filter((r,i,all)=>r.score>=45||all.filter(x=>x.score>=45).length<3).sort((a,z)=>z.score-a.score);
  const top=routes[0];b.answers=[{ok:true,ask:at.name[0].toLocaleUpperCase('tr')+at.name.slice(1),text:(on?'':'Ürün yazmadığınız için draje varsaydım. ')+'Bu ürün için sıram: '+at.order.map(id=>GLAZES[id][0].toLocaleLowerCase('tr')).join(', ')+'.'+(at.dry?' '+at.dry:'')}];
  if(want&&at.order.indexOf(want)<0)b.answers.push({ok:false,ask:GLAZES[want][0],text:'İstediğiniz için ilk sıraya koydum ama '+at.name+' için ilk tercihim '+GLAZES[at.order[0]][0].toLocaleLowerCase('tr')+' olur.'+(at.dry&&GLAZES[want][2]!=='oil'?' '+at.dry:'')});
  if(wet)b.answers.push(at.dry?{ok:false,ask:'Sulu parlatıcı',text:'Önermedim. '+at.dry}:{ok:true,ask:'Sulu parlatıcı',text:'İlk sırada: '+top.title+'.'});
  if(b.clean)b.answers.push(E.clean(top.rows)?{ok:true,ask:'E-kodsuz',text:'İlk seçenek E kodu içermez. Mum, gam arabik ve şellak E kodu taşıdığı için yalnız karşılaştırma olarak listede.'}:{ok:false,ask:'E-kodsuz',text:'Bu ürün için E kodu içermeyen uygun parlatıcı yok. Mum ve reçinelerin hepsi E kodu taşır.'});
  if(coat)b.answers.push({ok:true,ask:(tint?tint[1][0].toLocaleUpperCase('tr')+tint[1].slice(1)+' p':'Renkli p')+'arlatıcı',text:'Renk, suda çözünen gam katında verilir. Kuruduktan sonra üstüne '+(routes.find(r=>r.kind==='glaze-oil')?.title.toLocaleLowerCase('tr')||'renksiz parlatıcı')+' uygulayın. Rengi muma koymayın, leke yapar.'});
  else if(tint||/renkli/.test(b.text))b.answers.push({ok:false,ask:(tint?tint[1][0].toLocaleUpperCase('tr')+tint[1].slice(1)+' p':'Renkli p')+'arlatıcı',text:'Rengi parlatıcı muma koymayın, leke yapar. Önce şekerli veya gam arabikli kata suda çözünen rengi %0,2–1 verin, kurutun, en üste renksiz parlatıcıyı uygulayın. Renk reçetesi için “draje kaplaması için '+(tint?.[1]||'kırmızı')+' renklendirici” yazın.'});
  return routes;
 }
 // Same colour family from another plant, so the plan never rests on a single line.
 const SAME_HUE={carrot:['paprika','annatto'],anthocyanin:['betanin'],betanin:['anthocyanin'],phycocyanin:[],curcumin:['safflower','lutein'],safflower:['curcumin','lutein'],lutein:['curcumin','safflower'],paprika:['annatto','lycopene'],annatto:['paprika'],lycopene:['paprika'],chlorophyll:['safflower','phycocyanin'],carmine:['anthocyanin','betanin'],polyphenol:['anthocyanin']};
 const PRODUCT={carrot:['orange','turuncu havuç ile turuncu'],anthocyanin:['purple','gazoz için kırmızı'],betanin:['pink','yoğurt için pembe'],phycocyanin:['blue','dondurma için mavi'],curcumin:['yellow','sarı'],safflower:['yellow','sarı'],lutein:['yellow','sarı'],paprika:['orange','turuncu'],annatto:['orange','turuncu'],lycopene:['red','kırmızı yağ bazlı'],chlorophyll:['green','yeşil yağ bazlı'],carmine:['red','kırmızı'],polyphenol:['red','kırmızı']};
 const plantOf=b=>SOURCES.find(x=>x[1]===b.pigment&&x[2]&&new RegExp(x[0]).test(b.text||''))?.[2]||(x=>x?.[1]===b.pigment?x[2]:null)(standIn(b.text||''));
 function lineRoute(b,pigment,variant,score,lead){
  const mine=b.plant?.column?.[pigment],learned=mine&&b.line?.recovery==null;
  const o=L.design({...pigment===b.pigment?b.line:{rawKg:b.line?.rawKg,evapRate:b.line?.evapRate},...learned?{recovery:Math.min(100,mine.recovery)}:{},...b.plant?.spray?{collect:Math.min(100,b.plant.spray.collected)}:{},pigment,variant,plant:pigment===b.pigment?plantOf(b):null,rawKg:b.line?.rawKg||b.batchKg}),p=o.profile;
  const own=ownProduct(p,o,b,pigment===b.pigment?plantOf(b):null);
  return {...own?{own}:{},id:'line-'+pigment+(variant?'-'+variant:''),kind:'extraction',title:(variant?p.name:p.name+' · '+(p.resin?'reçineli kolon hattı':p.route==='solvent'?'çözücülü kolon hattı':p.route==='membrane'?'membranlı hat':'kolon hattı')),pigments:p.id?[pigment===b.pigment&&PLANT_DYE[plantOf(b)]||p.id]:[],score,good:[p.good||p.why,...lead?[lead]:[]],bad:[...p.bad?[p.bad]:[],...o.warnings.slice(0,-1)],rows:[],steps:o.steps,line:o,equipment:L.LINE.filter(x=>!(p.press&&/kolon/.test(x))).map(x=>p.tank?x.replace('Ekstraksiyon kolonları (ters akım)','Karıştırmalı tank ve santrifüj'):x).join(' → '),
   spec:[['Çözücü',p.solvent],['Sıvı oranı',f(o.ratio)+' L/kg, '+p.stages+' kademe'],['Sıcaklık ve süre',p.temp+' °C, '+f(p.hours)+' saat'],['pH',p.ph],[learned?'Kazanım (kendi '+mine.n+' partiniz)':'Kazanım varsayımı','%'+f(o.recovery,1)],['Konsantre',(o.concentrate>=10?f(o.concentrate,1)+' kg':kg(o.concentrate))+', %'+p.solids+' kuru madde'],['Renk gücü (pigment/konsantre)','%'+f(o.strength)],['Uçurulacak sıvı',f(o.evaporate,0)+' kg'],['Sprey besleme','%'+f(o.feed.feedSolids)+' kuru madde, taşıyıcı payı %'+f(o.feed.carrierShare)],['Kurutucu',p.spray.inlet+' °C giriş, '+p.spray.outlet+' °C çıkış']],
   products:['sıvı','sprey kurutma toz','emülsiyon'].map(x=>({label:x==='sıvı'?'Sıvı renk reçetesi':x==='emülsiyon'?'Emülsiyon reçetesi':'Sprey toz reçetesi',ask:{text:PRODUCT[pigment][1]+' '+x,family:'colour',pigment}})),
   feedSteps:L.sprayLesson(o),risks:[['Kolon tıkandı','İnce toz veya sıkışan yatak','Akışı durdurun, alttan yıkayın, tozu eleyin'],['Çıkış rengi erken soldu','Kanal açıldı veya çözücü hızlı','Debiyi yarıya düşürün, yatağı yeniden doldurun'],['Konsantre kahverengi','Fazla ısı veya süre','Vakumu derinleştirin, süreyi kısaltın'],['Evaporatörde köpük','Protein veya saponin','Vakumu yavaş açın, izinli köpük kesici deneyin']].map(([sign,cause,fix])=>({sign,cause,fix})),
   checks:['Giriş ve posada pigment (kaçan rengi gösterir)','Kademe çıkışlarında aynı seyreltmeyle absorbans','Konsantrede kuru madde, renk gücü, pH','Kalıntı çözücü, ağır metal, pestisit, mikrobiyoloji'],dose:'Önce 1 kg ham madde ile cam veya paslanmaz küçük kolonda aynı oranları deneyin.'};
 }
 // What leaves the line is not yet a product. The same strength engine turns it into one that can be sold lot after lot.
 // Colour units (E1%) expected from one percent of pigment, from public values of the pure pigment. Anthocyanin counts half, the rest is colourless at pH 3.
 const PER_PERCENT={anthocyanin:[3,'%1 antosiyanin ≈ 3 CU (pH 3’te E1% 300 sayıldı)'],phycocyanin:[.73,'%1 fikosiyanin ≈ 0,73 CU'],paprika:[12800,'%1 karotenoit ≈ 12.800 CU']};
 const PLANT_DYE={potato:'purple_potato',cabbage:'red_cabbage',radish:'red_radish',elderberry:'elderberry',grape:'grape_skin',hibiscus:'hibiscus',butterfly:'butterfly_pea',gardenia:'gardenia_yellow'};
 // Three plants have no row in the strength table. Their standard product is set on the pigment percentage of the line itself.
 const PLAIN={
  carrot_juice:{title:'E-kodsuz sıvı (renklendirici gıda)',unit:'% beta-karoten',dye:()=>85,rest:()=>({glucose_syrup:10,lemon_juice:2}),note:'Havuç suyunun rengi zayıftır. Daha güçlü turuncu için hazır beta-karoten formu alınır.',
   steps:['Karıştır: Glukoz şurubunu 40–45 °C’de suyla açın, havuç konsantresini yavaş karıştırarak verin.','pH’ı ayarla: Konsantre limon suyuyla 4,2–4,5 yapın.','Homojenize et: 150 barda bir geçiş yapın. Karoten küçük parçacıkta durur, iri kalırsa dibe çöker.','Pastörize et: 90 °C’de 30 saniye, hemen 10 °C’ye soğutun.','Doldur: İnce filtre kullanmayın, rengi tutar. Tam dolu koyu kaba alın, 0–4 °C’de saklayın.']},
  gardenia_yellow:{title:'Su bazlı sıvı konsantre',unit:'% krosin',dye:s=>200/s,rest:()=>({sorbitol:65,na_citrate:.3,citric:.1,k_sorbate:.1}),note:'Genipositi bu üründe de ölçün, kalırsa sarı renk zamanla yeşile döner.',
   steps:['Taşıyıcıyı hazırla: Sorbitol şurubunu suyla 30–35 °C’de karıştırın, sitratı ve potasyum sorbatı çözün.','Rengi ver: Krosin konsantresini 40 °C altında ince akışla ekleyin, 20 dakika karıştırın.','pH’ı ayarla: Sitrik asidi azar azar vererek 5,0–5,5 yapın. Sorbat bu aralıkta tam güçte değildir, şurubun suyu bağlaması da gerekir.','Ölç: °Bx, su aktivitesi (en çok 0,85) ve 440 nm’de renk gücünü yazın.','Süz ve doldur: 10 µm süzün, ışık geçirmeyen tam dolu kaba alın, serin yerde saklayın.']},
  butterfly_pea:{title:'Su bazlı sıvı konsantre',unit:'% antosiyanin',dye:s=>Math.min(70,50/s),rest:dye=>({sorbitol:dye>30?25:62,citric:.3,k_sorbate:.1}),note:'Şişede mor durur. pH’ı 6 dolayındaki üründe mavi, asitli içecekte mor verir.',
   steps:['Taşıyıcıyı hazırla: Sorbitol şurubunu suyla 30–35 °C’de karıştırın, potasyum sorbatı çözün.','Rengi ver: Konsantreyi 40 °C altında ince akışla ekleyin, 20 dakika karıştırın.','pH’ı ayarla: Sitrik asitle 3,2–3,5 yapın. Antosiyanin bu aralıkta en uzun dayanır, sorbat da burada çalışır.','Ölç: °Bx, su aktivitesi ve renk gücünü pH 3’te okuyun. Müşterinin pH’ındaki rengi ayrı kaba bakarak yazın.','Süz ve doldur: 50 µm süzün, tam dolu koyu kaba alın, 4 °C’de saklayın.']}};
 // These two leave the line as a resin and a dilute liquid, not as the powder the general recipe starts from.
 const LINE_STEPS={
  curcumin:['Polisorbatı ısıt: Polisorbat 80’i azot altında 75–80 °C yapın.','Reçineyi çöz: Hattan çıkan kurkumin reçinesini 50–60 °C’de yumuşatıp iki parçada verin. Toplam 25–30 dakika karıştırın, çözünmeyen kristal kalmasın.','Seyrelt ve koru: 50 °C’ye soğutun, propilen glikolü ve tokoferolü ekleyin, 15 dakika karıştırın.','Kontrol et: 1 g ürünü 1 litre suya damlatın. Hemen ve 24 saat sonra berrak kalmalı. Çözücü kalıntısını da ölçtürün.','Süz ve doldur: 100 µm süzgeçten geçirin, koyu ve tam dolu kaba alın, serin ve karanlık depoda tutun.'],
  spirulina:['Şurubu hazırla: Sorbitol şurubunu en çok 30 °C’de karıştırın, sitratı ve potasyum sorbatı çözün, 20–25 °C’ye getirin.','Mavi sıvıyı ver: Membrandan çıkan sıvıyı 25 °C altında, köpürtmeden 15 dakikada ekleyin.','pH’ı ayarla: 5,5–6,2 olmalı. Sitrik asidi seyreltip damla damla verin, pH 5’in altında mavi çöker.','Dinlendir ve ölç: 30 dakika yavaş karıştırın. Renk gücünü 620 nm’de ve su aktivitesini okuyun.','Süz ve doldur: 100 µm süzün, tam dolu koyu kaba alın, 4 °C’de saklayın. Isıtmayın.'],
  blueFood:['Şekeri çöz: Membrandan çıkan mavi sıvıyı 20–25 °C’de tutun, kristal şekeri üç parçada verip tamamen çözün.','pH’ı ölç: 5,8–6,5 olmalı. Asit eklemeyin, mavi çöker.','Ölç: Su aktivitesini, renk gücünü ve toplam canlı sayımını yazın. Koruyucu yoktur.','Süz ve doldur: 100 µm süzün, tam dolu koyu kaba alın. 0–4 °C’de kısa süre, uzun süre için –18 °C’de saklayın.']};
 function plainProduct(id,o){
  const x=PLAIN[id],dye=round(x.dye(o.strength),2),rest=x.rest(dye),water=round(100-dye-Object.values(rest).reduce((a,v)=>a+v,0),2);if(!(dye>0&&water>=0))return null;
  return {title:x.title,strength:G.amount(Number((dye*o.strength/100).toPrecision(2)),x.unit),makes:round(o.concentrate/dye*100,1),
   rows:finish([{id,pct:dye,label:'Hattınızdan çıkan konsantre',role:'Renk kaynağı'},...Object.entries(rest).map(([i,pct])=>({id:i,pct})),{id:'water',pct:water}].filter(r=>r.pct>0),100),
   note:'Konsantrenin gücü hattın hesabından alındı: '+G.amount(Number(o.strength.toPrecision(2)),x.unit)+'. Kendi analiziniz farklıysa oranı değiştirin. '+x.note,steps:x.steps};
 }
 function ownProduct(p,o,b,key){
  const plant=PLANT_DYE[key],base=p.id==='black_carrot'&&G.RAW[plant]?plant:p.id,id=PLANT_DYE[key]&&!G.RAW[PLANT_DYE[key]]?null:p.food&&p.id==='black_carrot'?JUICE[base]||'black_carrot_juice':p.food&&JUICE[p.id]&&G.RAW[JUICE[p.id]]?JUICE[p.id]:base,raw=G.RAW[id],plain=p.id==='carrot_juice'?p.id:PLANT_DYE[key];if(!raw)return PLAIN[plain]?plainProduct(plain,o):null;
  const known=/^%/.test(raw[2]),per=PER_PERCENT[o.id],assay=known?round(o.strength,2):per?Number((o.strength*per[0]).toPrecision(2)):raw[1],kind=id==='curcumin'?'solubil':D.forms(id).includes('water')||/_juice$/.test(id)?'water':'oil',x={text:'',colour:b.colour,family:'colour',batchKg:100,ph:null,temp:null,assay:{[id]:assay}};
  let plan;try{plan=G.build(kind,[id],id==='curcumin'?{...x,assay:{}}:x,/_juice$/.test(id)||p.food&&id==='safflower',null)}catch{return null}
  // A 25–40 % resin needs its polysorbate counted on the curcumin, not on the whole resin.
  if(id==='curcumin'&&plan){const dye=round(400/assay,2);plan={...plan,rows:[{id,pct:dye},{id:'ps80',pct:55},{id:'toco_mix',pct:.1},{id:'mpg',pct:round(44.9-dye,2)}]}}
  // The blue leaves the membrane as a dilute liquid, its own water replaces the water of the recipe.
  if(id==='spirulina'&&plan){const dye=round(Math.min(41.35,300/assay),2);plan={...plan,rows:[{id,pct:dye},{id:'sorbitol',pct:58},{id:'na_citrate',pct:.5},{id:'citric',pct:.05},{id:'k_sorbate',pct:.1},{id:'water',pct:round(41.35-dye,2)}].filter(r=>r.pct>0)}}
  const blueFood=id==='spirulina'&&p.food;if(blueFood&&plan)plan={...plan,title:'E-kodsuz sıvı (renklendirici gıda)',rows:[{id,pct:41.5},{id:'sucrose',pct:58.5}]};
  if(!plan?.rows?.length||plan.rows.some(r=>!(r.pct>0)))return null;
  const dye=plan.rows.find(r=>r.id===id);if(!dye)return null;
  const measured=known||per;
  return {title:plan.title,strength:G.amount(Number((dye.pct*assay/100).toPrecision(3)),raw[2]),makes:measured?round(o.concentrate/dye.pct*100,1):null,
   rows:finish(plan.rows.map(r=>({id:r.id,pct:r.pct,...r.id===id?{label:'Hattınızdan çıkan konsantre',role:'Renk kaynağı'}:r.id==='sucrose'?{label:'Kristal toz şeker',role:'Suyu bağlar, maviyi korur'}:{}})),100),
   note:known?'Konsantrenin gücü hattın hesabından alındı: %'+f(assay)+'. Kendi analiziniz farklıysa oranı ona göre değiştirin.':per?'Konsantre ≈ '+f(assay,1)+' CU sayıldı ('+per[1]+'). Tahmindir, renk birimini ölçüp oranı düzeltin.':'Konsantre '+f(assay,0)+' CU sayıldı. Gerçek gücü ölçmeden tartmayın.',
   steps:LINE_STEPS[blueFood?'blueFood':id]||(plan.steps||[]).map(s=>s[0]+': '+s[1].replace(/(?:Aspir ekstraktı|Annatto norbiksin|Karmin \/ karminik asit) tozunu/,'Hattan çıkan rengi'))};
 }
 function extractionDesign(b){
  if(/karamel|e ?150/.test(b.text||'')&&!SOURCES.some(x=>new RegExp(x[0]).test(b.text)))throw Error('Karamel bitkiden çekilmez, şekerin reaktörde ısıtılmasıyla yapılır. Fabrika bölümündeki “Karamel reaktörü” aracını açın, E150a, c ve d için adımları orada bulursunuz.');
  const key=plantOf(b),plant=L.PLANT[b.pigment]?.[key],p=L.PIGMENTS[b.pigment],g=plant?.pigment??p.pigment,found=SOURCES.some(x=>new RegExp(x[0]).test(b.text||'')),other=OTHERS.find(x=>new RegExp(x[1]).test(b.text||''));
  b.answers=[];
  const stand=standIn(b.text||'');
  if(plant?.law)b.answers.push({ok:false,ask:'İzin durumu',text:plant.law},{ok:true,ask:plant.name,text:'Ham madde: '+plant.raw.split(' · ')[0].toLocaleLowerCase('tr')+'. Hesap 1 kg ham maddede '+f(g,2)+' g pigment varsayar. Kendi analizinizi yazınca bütün miktarlar düzelir.'});
  else if(stand&&stand[1]===b.pigment)b.answers.push({ok:false,ask:'Yazdığınız bitki',text:stand[3]});
  else if(other)b.answers.push({ok:false,ask:other[0],text:other[3]+' Aşağıdaki hat “'+p.name+'” içindir.'});
  else if(found)b.answers.push({ok:true,ask:(plant?.name||p.name),text:'Ham madde: '+(plant?.raw||p.raw).split(' · ')[0].toLocaleLowerCase('tr')+'. Hesap 1 kg ham maddede '+f(g,2)+' g pigment varsayar.'+(plant?.range?(plant.range[0]<plant.range[1]?' Okuduğum yayınlarda '+f(plant.range[0],2)+'–'+f(plant.range[1],2)+' g/kg arasında değişiyor.':' Bu tek bir yayının değeridir.'):'')+' Kendi analizinizi yazınca bütün miktarlar düzelir.'});
  const out=[lineRoute(b,b.pigment,null,95)];
  for(const [key,v] of Object.entries(L.VARIANTS[b.pigment]||{}))if(!(plant?.law&&v.food))out.push(lineRoute(b,b.pigment,key,b.clean&&v.food?99:b.halal&&v.flammable?60:88));
  for(const id of key==='butterfly'?['phycocyanin']:SAME_HUE[b.pigment]||[])out.push(lineRoute(b,id,null,70,'Yakın renk ailesinden başka bir bitki. Ham madde bulunamazsa veya pH uymazsa düşünün.'));
  return out.sort((a,z)=>z.score-a.score);
 }

 /* ---------- rule based reviewers ---------- */
 const LEVEL={ok:0,warn:1,stop:2};
 const AGENTS=[['science','Bilim uzmanı','Pigment ve kimya uyumu'],['paper','Makale okuyucu','Kaynak ve kanıt düzeyi'],['chem','Kimya mühendisi','Faz, çözücü, pH'],['food','Gıda mühendisi','Güvenlik ve raf ömrü'],['process','Proses mühendisi','Akış, sıcaklık, süre'],['machine','Makine mühendisi','Ekipman ve temizlik'],['industry','Endüstri mühendisi','Kapasite ve kayıp'],['rnd','Ar-Ge mühendisi','Deney planı ve alternatif'],['quality','Kalite mühendisi','Mevzuat, alerjen, kayıt'],['operator','Usta operatör','Sahada dikkat']];
 function audit(rows,{kind='',ph=null,temp=null,vegan=false,app=null,heated=false,abroad=false}={}){
  const out=[],add=(agent,level,text)=>out.push({agent,level,text}),ids=new Set(rows.map(r=>r.id).filter(Boolean)),pct=id=>rows.filter(r=>r.id===id).reduce((a,r)=>a+r.pct,0);
  const known=rows.filter(r=>r.id).map(r=>({...r,m:get(r.id)})),total=rows.reduce((a,r)=>a+r.pct,0),sum=t=>known.filter(t).reduce((a,r)=>a+r.pct,0);
  if(rows.length)Math.abs(total-100)<=.05?add('rnd','ok','Toplam %100. Kütle dengesi tutuyor.'):add('rnd','stop','Toplam %'+f(total,2)+'. Reçete 100’e tamamlanmadan üretim yapmayın.');
  for(const r of rows.filter(r=>!r.id))add('science','warn','“'+r.name+'” katalogda tanınmadı. İşlevi ve sınırı denetlenemedi.');
  const water=sum(r=>r.id==='water'||['glucose_syrup','sorbitol','invert_syrup'].includes(r.id)||(r.m.group==='colour'&&r.m.phase==='water'&&!['dry','spray','susp'].includes(kind))),oil=sum(r=>r.m.phase==='oil'&&['liquid','colour','glaze','aroma'].includes(r.m.group)),emul=sum(r=>r.m.group==='emulsifier'||['gum_arabic','osa_starch','caseinate','whey_protein','pea_protein'].includes(r.id));
  if(water>1&&oil>1)emul>=.15?add('chem','ok','Su ve yağ birlikte, emülgatör var (%'+f(emul)+').'):add('chem','stop','Su ve yağ birlikte ama emülgatör yok. Karışım ayrılır.');
  if(ids.has('pgpr')&&water>oil&&oil>0)add('chem','stop','PGPR suyu yağ içinde tutar. Su yağdan fazla olduğunda yanlış emülgatördür.');
  if(kind==='dry'){const wet=sum(r=>['liquid'].includes(r.m.group)||(r.m.phase==='oil'&&r.m.group!=='colour'));if(wet>3)add('process','stop','Kuru karışımda %'+f(wet)+' sıvı var. Çamurlaşır, önce taşıyıcıya emdirin.');else add('process','ok','Kuru karışımda serbest sıvı %3 sınırının altında.')}
  if(temp!==null)for(const r of known.filter(r=>r.m.group==='colour'&&temp>r.m.maxC))add('process','warn',r.m.name+' için '+f(temp)+' °C yüksek. Rengi soğuduktan sonra ekleyin.');
  if(ph!==null)for(const r of known.filter(r=>r.m.group==='colour'&&r.m.ph&&!inMilk(r.id,{app})&&(ph<r.m.ph[0]||ph>r.m.ph[1])))add('science','stop',r.m.name+' pH '+f(r.m.ph[0])+'–'+f(r.m.ph[1])+' aralığında kalmalı. Ürün pH '+f(ph)+'.');
  if(ids.has('na_benzoate')&&(ids.has('ascorbic')||ids.has('na_ascorbate')))add('food','stop','Benzoat ile askorbik asit birlikte benzen oluşturabilir. Birini çıkarın.');
  if(ids.has('k_sorbate')&&ph!==null&&ph>6)add('food','warn','Sorbat pH 6 üstünde çok zayıf kalır.');
  if(ids.has('ascorbic')&&['black_carrot','red_radish','purple_potato','red_cabbage','grape_skin','hibiscus','elderberry'].some(x=>ids.has(x)))add('science','warn','Askorbik asit antosiyaninin solmasını hızlandırabilir. Ayrı deneme yapın.');
  if(!['spray','dry','susp','oil','wo'].includes(kind)&&pct('water')+sum(r=>r.m.group==='colour'&&r.m.phase==='water'&&G.solid(r.id)<.9)>=20&&pct('ethanol')<20){const keep=G.keeping(known);if(heated&&keep?.level==='warn')add('food','ok','Koruyucu yok, tahmini su aktivitesi '+f(keep.aw)+'. Pastörizasyon ve soğuk zincir bu reçetenin parçasıdır, atlamayın.');else if(keep&&keep.level==='warn'||pct('water')>=20&&!keep)add('food','warn','Sulu üründe koruyucu yok, tahmini su aktivitesi '+f(keep?.aw??1)+'. Isıl işlem, düşük su aktivitesi veya soğuk zincirle güvenliği kanıtlayın.')}
  if((ids.has('cu_chlorophyllin')||ids.has('chlorophyllin')||ids.has('annatto_norbixin'))&&ph!==null&&ph<5)add('chem','stop','Bu pigment asitte çöker. Asitli ürün için uygun değil.');
  if(['md18','glucose_powder','honey_powder','dextrose'].some(x=>pct(x)>25))add('process','warn','Yüksek şekerli dolgu kurutucuda ve torbada yapışır.');
  if(pct('salt')>50)add('food','warn','Tuz %50’nin üstünde. Dozu ve son üründeki tuzu hesaplayın.');
  for(const r of known){
   if(r.m.eu==='no')add('quality',abroad?'warn':'stop',r.m.name+': '+r.m.watch);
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
  const list=route.rows.length?audit(route.rows,{kind:route.kind,ph:route.kind==='extraction'?null:brief.ph,temp:brief.family==='colour'?brief.temp:null,vegan:brief.vegan,app:brief.app,abroad:route.only==='export',heated:/pastöri/i.test(route.steps.map(x=>x.title+x.how).join(' '))}):[];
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

 // Single pigments of the requested colour that fit its pH, vegan and halal limits. Used by the repair step.
 function choices(b,phase){
  const set=PIGMENTS[b.colour];if(!set)return [];
  return [...phase==='oil'?set.oil:[...b.clean?set.clean:[],...set.water,...set.clean]].filter(ids=>ids.every(id=>{const m=get(id);return ['ok','food'].includes(m.eu)&&!(b.ph!=null&&m.ph&&!inMilk(id,b)&&(b.ph<m.ph[0]||b.ph>m.ph[1]))&&!(b.vegan&&C.animal.has(id))&&!(b.halal&&HALAL.has(id))}));
 }
 // Best first, then one of every useful kind, so the comparison never rests on one answer.
 // What the person named goes first as long as it can work at all in that product.
 const lead60=(r,b)=>{const n=b.named||[];if(!n.length||r.score<40||!r.pigments.length)return 0;return r.pigments.every(x=>n.includes(x))?60:r.pigments.some(x=>n.includes(x))?25:0};
 function shortlist(routes,b){
  const list=routes.map(r=>({r,s:(r.rank??r.score)*.6+r.evaluation.total*.4+lead60(r,b)+(b.want&&r.asked&&!r.short&&r.hit?14:0)+(/chlorophyll/.test(b.named?.[0]||'')&&r.pigments[0]===b.named[0]?10:0)+(b.shade&&b.shares?.[r.pigments.join('+')]?12:0)})).sort((a,z)=>z.s-a.s).map(x=>x.r);
  // The physical form a flavour was asked in leads, with its weak point written on it.
  if(b.family==='aroma'&&b.form)list.sort((a,z)=>!!(z.lead&&z.evaluation.level!=='stop')-!!(a.lead&&a.evaluation.level!=='stop'));
  if(b.family!=='colour'||!list.length)return list.slice(0,8);
  const pick=[],add=r=>{if(r&&!pick.includes(r)&&pick.length<10)pick.push(r)},first=t=>list.find(r=>!pick.includes(r)&&t(r)),lead=r=>r.pigments.join('+');
  // Someone who names the plant and the form gets exactly that first, with its weak point and a better option written next to it.
  const said=r=>!b.wish?.length||b.wish.every(w=>r.pigments.some(p=>w.ids.includes(p))),fine=r=>(!b.clean||r.clean)&&r.evaluation.level!=='stop',usual=b.clean&&first(r=>r.clean)||list[0];
  const close=b.asked&&b.wish?.length?list.filter(r=>said(r)&&fine(r)&&r.score>=45&&r.step<9).sort((a,z)=>a.step-z.step)[0]:null;
  // When no recipe reaches the strength that was written, the strongest one in the asked form leads.
  const near=b.want&&b.asked?list.filter(r=>r.hit&&said(r)&&fine(r)&&r.score>=45&&r.sheet?.unit===b.want.unit):[],power=r=>Number(r.sheet.strength)||0,strong=near.length>1&&near.every(r=>r.short)?near.slice().sort((a,z)=>power(z)-power(a))[0]:null;
  const stock=r=>r.pigments.length===1&&b.assay?.[r.pigments[0]]>0;
  const exact=(strong&&power(strong)>=1.2*power(near[0])?strong:null)||(b.assay&&b.asked&&first(r=>stock(r)&&said(r)&&r.hit&&fine(r)&&r.score>=45))||(b.asked&&first(r=>said(r)&&r.hit&&fine(r)&&r.score>=(b.wish?.length?25:50)))||close||(b.wish?.length?first(r=>said(r)&&fine(r)&&r.score>=45):null);
  if(exact&&exact!==usual&&!(exact===strong&&usual.pigments.join()===strong.pigments.join()))b.instead=usual;
  // An order by E number wants the additive that carries that number ahead of the colouring food made from the same plant.
  const coded=b.coded&&!b.clean?list.find(r=>!r.clean&&said(r)&&fine(r)&&r.score>=25):null;if(coded)b.instead=null;
  add(coded||exact||usual);if(b.instead)add(usual);
  // The same plant in the same form from another raw material is the first alternative.
  if(b.asked&&b.wish?.length)for(const r of list)if(pick.length<4&&said(r)&&r.hit&&fine(r)&&r.score>=45)add(r);
  add(first(r=>r.clean));if(!b.clean)add(first(r=>!r.clean&&r.kind===(r.pigments.length&&get(r.pigments[0]).phase==='oil'?'ow':'water')&&r.score>=50)||first(r=>!r.clean&&r.score>=50));
  if(b.chosen&&!pick.some(r=>r.pigments.includes(b.chosen)))add(first(r=>r.pigments.includes(b.chosen)));
  for(const kinds of [['water'],['solubil'],['ow'],['wo'],['oil','susp'],['spray'],['dry']])if(!pick.some(r=>kinds.includes(r.kind)))add(first(r=>r.score>=20&&kinds.includes(r.kind)));
  add(first(r=>r.clean&&!pick.some(p=>p.clean&&p.kind===r.kind)));
  for(const r of list){if(pick.length>=10)break;if(r.score>=40&&!pick.some(p=>lead(p)===lead(r))&&pick.filter(p=>p.kind===r.kind).length<3)add(r)}
  for(const r of list){if(pick.length>=4)break;add(r)}
  const keep=b.instead?2:1;return [...pick.slice(0,keep),...pick.slice(keep).sort((a,z)=>list.indexOf(a)-list.indexOf(z))];
 }
 // Fit to the real product is judged on the repaired recipe, so the dose and taste notes match what is shown.
 // What the customer's food receives of a limited helper. A stronger grade carries less of it.
 function overLimit(r){
  for(const c of r.sheet?.carry||[])if(c.over){
   const out=(r.sheet.grades||[]).find(g=>{const h=g.rows.find(x=>x.id===c.id);return h&&g.dose*h.pct*10<=c.limit});
   r.score=Math.max(0,r.score-30);r.rank=(r.rank??r.score)-30;
   r.bad.unshift(c.name+' sınırı aşılır: bu dozda ürünün kilosunda '+f(c.mg,0)+' mg kalır, okuduğum AB sınırı '+f(c.limit,0)+' mg. '+(out?out.name+' dereceyi ('+out.strength+') seçin, sınırın altına iner.':'Bu ürün için öğütülmüş yağ dispersiyonunu seçin.'));
  }
 }
 function tune(routes,b){
  // With no E-free route left the E number is not a fault of one option against another.
  const none=b.family==='colour'&&b.clean&&!routes.some(r=>E.clean(r.rows));
  if(b.family==='colour')for(const r of routes){const q=r.assay?{...b,assay:{...b.assay||{},...r.assay}}:b;if(none)r.score=Math.min(100,r.score+20);const x=D.fit(r,q);r.rank=r.score+x.delta;r.score=Math.max(0,Math.min(100,r.rank));r.good=[...x.good,...r.good];r.bad=[...x.bad,...r.bad];r.dose=D.doseText(r,q)||r.dose;r.need=D.dose(r,q);r.use=D.use(r,q);r.glass=D.glass(r,q);r.sheet=r.kind==='extraction'?null:G.sheet(r,q);overLimit(r);r.carriers=r.sheet?.systems?null:D.carriers(r);r.plant=D.plant(r);r.sources=D.sources(r.pigments)}
  return routes;
 }
 /* ---------- a straight answer to every wish in the sentence ---------- */
 const WET_OF={oil:['water','solubil','ow']},KINDS={oil:['oil','susp','wo'],water:['water'],emulsion:['ow','wo'],spray:['spray'],dry:['dry']},KIND_NAME={oil:'Yağ bazlı',water:'Su bazlı',emulsion:'Emülsiyon',ow:'O/W emülsiyon',wo:'W/O emülsiyon',solubil:'Berrak çözündürülmüş',spray:'Sprey kurutma',dry:'Toz paçal'};
 const NO_CLEAN={black:'Siyahı yalnız bitkisel karbon (E153) verir, onun da E kodu vardır.',green:'E kodu taşımayan yeşilin mavisi düz spirulinadır ve pH 4,5 altında çöker. Ispanak da pH 5 altında zeytin rengine döner.',blue:'E kodu taşımayan mavi düz spirulinadır ve pH 4,5 altında çöker.',white:'E kodu taşımayan beyaz pirinç nişastasıdır, yalnız toz veya bulanık üründe çalışır.',purple:'Bu pH’ta E kodu taşımayan gerçek mor yok, sonuç eflatun veya pembe kalır.'};
 function wishes(b,routes,rejected){
  const out=(b.answers||[]).map(x=>({ask:x.ask,tone:x.ok?'ok':'warn',text:x.text})),say=(ask,tone,text)=>out.push({ask,tone,text});
  if(b.family!=='colour'&&routes.length){
   if(b.vegan)say('Vegan','ok','Bütün seçenekler bitkisel maddeyle kuruldu. Aroma ve taşıyıcı için tedarikçiden vegan belgesi isteyin.');
   if(b.halal){const odd=routes.filter(r=>r.rows.some(x=>HALAL.has(x.id)));say('Helal',odd.length?'warn':'ok',(odd.length?odd.map(r=>r.title).join(', ')+' için karar kuruluşuna sorulur, diğerleri uygundur. ':'Seçeneklerde karmin, şellak veya alkol yok. ')+'Aromanın alkol taşıyıcısını ve hayvansal girdileri belgeyle doğrulayın.')}
  }
  if(b.family!=='colour'||!routes.length)return out;
  // Numbers the person measured in their own plant come before any typical value.
  const used=(b.mine||[]).filter(id=>routes[0].pigments.includes(id)&&G.RAW[id]);
  if(used.length)say('Kendi ham maddeniz','ok',used.map(id=>get(id).name+' '+G.amount(b.assay[id],G.RAW[id][2])).join(', ')+' gücüyle hesaplandı. Lot değişince “Ham maddelerim” bölümünde yenileyin.');
  const dryer=b.plant?.spray,feed=routes.find(r=>r.kind==='spray'&&r.feed?.theoretical>0);
  if(dryer&&feed)say('Kendi kurutucunuz','ok','Son '+dryer.n+' partinizde tozun %'+f(dryer.collected,1)+' kadarı toplandı, rengin %'+f(dryer.kept,1)+' kadarı korundu. '+(routes.indexOf(feed)+1)+'. sıradaki tozda 100 kg beslemeden ≈'+f(feed.feed.theoretical*dryer.collected/100,1)+' kg toz bekleyin.'+(dryer.kept<97?' Hedef gücü tutturmak için beslemedeki rengi %'+f(10000/dryer.kept-100,1)+' artırıp aynı kuru maddeyi maltodekstrinden düşün.':''));
  const top=routes[0],what=r=>r.pigments.map(i=>get(i).name).join(' + ')+' ('+(x=>/^[OW]\//.test(x)?x:x.toLocaleLowerCase('tr'))(E.FORM[r.kind]||r.kind)+')',place=b.app?b.appName:'seçilen koşul',range=m=>'pH '+f(m.ph[0])+'–'+f(m.ph[1]),off=m=>m.ph&&b.ph!=null&&!inMilk(m.id,b)&&(b.ph<m.ph[0]||b.ph>m.ph[1]);
  for(const w of b.wish||[]){
   const i=routes.findIndex(r=>r.pigments.some(x=>w.ids.includes(x))),used=i>=0?routes[i].pigments.filter(x=>w.ids.includes(x)):[],bare=w.ids.map(get).filter(m=>!used.includes(m.id)&&off(m)),mix=i>=0&&routes[i].pigments.length>used.length?' Tek başına bu tonu vermediği için '+routes[i].pigments.filter(x=>!used.includes(x)).map(x=>get(x).name).join(' ve ')+' ile birlikte.':'';
   const swap=used.length&&bare.length?' '+bare[0].name+' '+range(bare[0])+' ister, bu yüzden '+get(used[0]).name+' kullanıldı.':'';
   if(i===0){const other=routes.findIndex(r=>!r.pigments.some(x=>w.ids.includes(x))&&r.score>=75),weak=top.bad.find(x=>/çözünmez|tortu|tanecik bırakır|çabuk solar|zarar görür/.test(x))||b.instead&&top.bad.find(x=>!/helal|mevzuat/.test(x));say(w.label,weak?'warn':'ok','İstediğiniz gibi ilk sırada.'+mix+swap+(weak?' Dikkat: '+weak+(b.instead?' Bu koşulda daha uygunu '+(routes.indexOf(b.instead)+1)+'. sırada: '+what(b.instead)+'.':other>0?' Daha dayanıklı seçenek '+(other+1)+'. sırada: '+what(routes[other])+'.':''):''))}
   else if(i>0)say(w.label,'warn',(i+1)+'. sırada.'+mix+' İlk sırada '+what(top)+' var. Nedeni: '+(routes[i].bad.find(x=>!/helal|mevzuat/.test(x))||'bu koşulda daha güvenli ve daha yüksek puanlı.')+swap);
   else{
    const list=w.ids.map(get),ph=list.filter(off),animal=b.vegan&&list.every(m=>C.animal.has(m.id)),haram=b.halal&&list.every(m=>HALAL.has(m.id)),hue=E.hue([{id:w.ids[0],pct:100}],b).some(x=>x.level==='stop');
    say(w.label,'warn',(animal?'Hayvansal kaynaklı, vegan isteğinize uymaz.':haram?'Böcek kaynaklı, helal isteğinize uymaz.':hue&&ph.length<list.length?'Tek başına '+b.colourName+' vermez.':ph.length===list.length?ph[0].name+' '+range(ph[0])+' ister, '+place+' pH '+f(b.ph)+'. Bu koşulda '+(b.ph<ph[0].ph[0]?'çöker, renk değiştirir veya çözülür':'renk değiştirir veya solar')+', bu yüzden reçete vermedim.':rejected.find(x=>x.title.includes(list[0].name))?.why?.[0]||'Bu koşulda kurallardan geçen reçetesi yok.')+' Yerine en uygunu: '+what(top)+'.');
   }
  }
  for(const o of b.other||[]){const i=o.id?routes.findIndex(r=>r.pigments.includes(o.id)):-1;say(o.label,'warn',o.text+(i>0?' Yine de reçetesi '+(i+1)+'. sırada, yalnız izin veren ülkeye ihracat içindir.':''))}
  if(b.asked&&b.form){
   const kinds=b.system?[b.system]:b.powder?['spray','dry']:b.form==='water'&&get(top.pigments[0])?.phase==='oil'&&['solubil','ow'].includes(top.kind)?WET_OF.oil:KINDS[b.form]||[b.form],name=b.powder?'Toz form':KIND_NAME[b.system||b.form],own=routes.findIndex(r=>kinds.includes(r.kind)&&(!b.wish?.length||r.pigments.some(p=>b.wish.some(w=>w.ids.includes(p))))),i=own>0&&routes[own].only&&kinds.includes(top.kind)?0:own,lead=get(top.pigments[0]),solid=lead?.phase==='dispersion',oily=lead?.phase==='oil';
   if(i===0){const weak=b.instead&&!b.wish?.length&&top.bad.find(x=>!/helal|mevzuat/.test(x));say(name,weak?'warn':'ok',(b.form==='water'&&oily&&!b.system?lead.name+' yağda çözünür. '+(top.kind==='solubil'?'Polisorbat 80 içinde çözüldüğü için suda berrak açılır.':'Emülsiyon yapıldığı için suya karışır, hafif bulanıklık verir.'):'İstediğiniz biçim ilk sırada.')+(weak?' Dikkat: '+weak+' Bu koşulda daha uygunu '+(routes.indexOf(b.instead)+1)+'. sırada: '+what(b.instead)+'.':''))}
   else{
    const thin=b.system==='wo'&&(b.named||[]).concat(b.wish?.flatMap(w=>w.ids)||[]).find(id=>D.WEAK_WO.has(id)),why=thin?get(thin).name+' zayıf bir renktir. W/O emülsiyonda doz çok yükselir ve emülgatör PGPR son gıdada 500 mg/kg sınırını aşar.':b.form==='oil'&&phaseOf(b)==='water'?'Yağ, '+b.appName.toLocaleLowerCase('tr')+' içinde çözünmez ve yüzeye çıkar. Yağda çözünen renk ancak emülsiyon olarak girer.':phaseOf(b)==='oil'&&kinds.some(k=>['water','ow','solubil'].includes(k))?(b.choco?'Çikolata su kabul etmez, az su bile kütleyi kalınlaştırır.':'Ürününüz yağ ağırlıklıdır, sulu renk ayrılır ve benek yapar.')+' Yağ bazlı form verdim.':b.form==='oil'&&!oily&&!solid?lead.name+' yağda çözünmez. Yağlı ürüne W/O emülsiyonla veya yağda öğütülmüş kuru toz olarak girer.':b.system==='wo'&&oily?lead.name+' zaten yağ fazında çözünür veya dağılır, içine su koymaya gerek yoktur.':b.form==='water'&&oily?lead.name+' yağda çözünür. Suya ancak emülsiyon veya çözündürülmüş form olarak girer.':kinds.includes('solubil')&&!oily?lead.name+' suda kendiliğinden çözünür, çözündürücü emülgatöre gerek yoktur.':kinds.includes('ow')&&!kinds.includes('wo')&&!oily?lead.name+' suda çözünür veya suda dağılır, O/W emülsiyona gerek yoktur.':kinds.includes('wo')&&solid?lead.name+' suda çözünmeyen ince tozdur, W/O emülsiyon çözünmüş renk ister. Yağlı üründe yağda öğütülmüş süspansiyon kullanılır.':b.form==='spray'&&solid?lead.name+' zaten ince tozdur, sprey kurutma bir şey kazandırmaz. Kuru paçal yeterlidir.':b.form==='emulsion'&&solid?lead.name+' suda ve yağda çözünmez. Emülsiyon değil, süspansiyon yapılır.':i>0?(routes[i].bad[0]||'İlk sıradaki bu üründe daha güvenlidir.'):'Bu koşulda kurallardan geçen '+name.toLocaleLowerCase('tr')+' reçete yok.';
    say(name,'warn',(i>0?(i+1)+'. sırada. ':'Önermedim. ')+why+' İlk öneri: '+what(top)+'.');
   }
  }
  if(b.want){
   const missed=r=>r.short||r.asked?.value>0&&r.sheet?.strength>0&&Math.abs(r.sheet.strength/r.asked.value-1)>.06;
   const ask=b.want.unit==='CU'?f(b.want.value)+' CU':b.want.unit==='kod'?f(b.want.value):'%'+f(b.want.value),can=routes.filter(r=>r.asked&&r.sheet?.strengthText),full=can.filter(r=>!missed(r)),lead1=can.find(r=>r===routes[0]),hit=lead1&&!missed(lead1)?lead1:full[0];
   const tell=r=>(r.asked.note?r.asked.note+' ':'')+(r.asked.form?'Bu güç için daha güçlü ham madde gerekir: '+r.asked.form+'. ':'')+'Hesap: '+r.sheet.math+'.';
   if(!can.length)say('Renk gücü '+ask,'warn',b.want.unit==='%'&&!(b.named||[]).length?'Yüzde hangi pigment için, yazılmamış. “%8 kurkumin” gibi yazın. Reçeteler standart güçte verildi.':'Bu pigmentte bu birimle hesap yapılamadı, reçeteler standart güçte.');
   else if(hit===routes[0])say('Renk gücü '+ask,'ok','İlk reçete '+hit.sheet.strengthText+'. '+tell(hit));
   else if(hit)say('Renk gücü '+ask,'warn',(routes.indexOf(hit)+1)+'. sıradaki '+what(hit)+' bu güçte. '+tell(hit)+(lead1?' İlk sıradaki en çok '+lead1.sheet.strengthText+' olur.':''));
   else{const top1=can.slice().sort((a,z)=>z.sheet.strength-a.sheet.strength)[0];const own=(G.FORMS[top1.pigments[0]]||[]).find(x=>x[0]>=top1.asked.value*.98);say('Renk gücü '+ask,'warn','Taşıyıcı eklenince bu güce çıkılamıyor. En güçlüsü '+top1.sheet.strengthText+', '+(routes.indexOf(top1)+1)+'. sırada.'+(own?' Bu güç ham maddenin kendisidir ('+own[1]+'): taşıyıcı eklemeden ambalajlayın veya kendi kolon hattınızda saflaştırın.':''))}
  }
  if(b.clean)routes[0].clean?say('E-kodsuz','ok','İlk sırada E kodu taşımayan reçete var. “Renklendirici gıda” sayılması için ekstraktın seçici saflaştırılmamış olması gerekir, tedarikçiden belge isteyin.'):routes.some(r=>r.clean)?say('E-kodsuz','warn',(routes.findIndex(r=>r.clean)+1)+'. sırada. İlk sıradaki E kodu taşır ama istediğiniz tona veya ürüne daha uygundur.'):say('E-kodsuz','warn','Bu koşulda E-kodsuz reçete yok. '+(NO_CLEAN[b.colour]||'E kodu taşımayan seçenekler bu pH veya sıcaklığa dayanmıyor.')+' En yakın seçenek ilk sırada.');
  else if(!routes.some(r=>r.clean))say('E-kodsuz seçenek','warn','Bu koşulda yok. '+(NO_CLEAN[b.colour]||'E kodu taşımayan seçenekler bu pH veya sıcaklığa dayanmıyor.'));
  if(b.family==='colour'&&/neon|fosfor|floresan/.test(b.text||''))say('Neon ton','warn','Doğal renkler ışık yayan neon etkisi vermez. En canlı doğal tonu verdim.');
  if(b.vegan)say('Vegan','ok','Bütün seçenekler hayvansal madde içermez.');
  if(b.halal)say('Helal',routes[0].rows.some(r=>HALAL.has(r.id))?'warn':'ok',routes[0].rows.some(r=>HALAL.has(r.id))?'İlk seçenek ayrıca karar ister.':'İlk seçenekte karmin, şellak veya alkol yok. Tedarikçi belgesi yine gerekir.');
  return out;
 }
 const dress=(r,b)=>{r.fit=r.score>=80?'yüksek':r.score>=50?'orta':'düşük';r.review=review(b,r);r.teach=N.teach(r,b);r.advice=N.advice(r,b);return r};
 // An order that names a colour which cannot live in that food, or is not permitted here, still gets its recipe.
 // It stands last and says under which condition it is right; the first answer stays the one that works.
 const ABROAD={monascus:'AB ve Türkiye’de gıda rengi olarak izinli değildir. Yalnız izin veren ülkeye ihracat içindir: alıcıdan o ülkenin izin metnini ve sitrinin sınırını yazılı isteyin.',titanium_dioxide:'AB ve Türkiye’de gıdada yasaktır. Yalnız izin veren ülkeye ihracat içindir: alıcıdan o ülkenin izin metnini ve sınırını yazılı isteyin.'};
 const KIND_BY={water:['water','solubil','ow'],oil:['oil','susp','wo'],emulsion:['ow','wo'],spray:['spray','dry','water'],dry:['dry','spray','water']};
 function byOrder(b,chosen){
  const out=[];
  for(const w of [...b.wish||[],...(b.other||[]).filter(o=>o.id).map(o=>({ids:[o.id]}))]){
   if(chosen.some(r=>r.pigments.some(x=>w.ids.includes(x))))continue;
   search:for(const id of w.ids){
    const m=get(id),away=!!ABROAD[id],off=b.ph!=null&&m.ph&&(b.ph<m.ph[0]||b.ph>m.ph[1]);
    if(b.vegan&&C.animal.has(id)||b.halal&&HALAL.has(id)||(b.avoid||[]).includes(id)||!away&&!off)continue;
    const x={...b,named:[id],wish:[],shade:null,tone:null,ph:off?round((m.ph[0]+m.ph[1])/2,1):b.ph,temp:b.temp==null?null:Math.min(b.temp,m.maxC),assumed:[]};
    for(const kind of (b.system?[b.system]:KIND_BY[b.form])||['water']){
     if(!D.forms(id).includes(kind))continue;
     const made=E.gate([colourRoute(kind,[id],x)],x,{audit:(rows,o)=>audit(rows,{...o,abroad:away}),options:{pigments:()=>[],rebuild:()=>null}}).routes[0];if(!made)continue;
     const r=tune([made],x)[0],why=away?ABROAD[id]:'Bu reçete yalnız müşterinin ürünü pH '+f(m.ph[0])+'–'+f(m.ph[1])+' arasındaysa doğrudur. Yazdığınız ürün pH '+f(b.ph)+' sayıldı, orada renk değişir ve solar. Müşteriye ürününün pH’ını ölçtürün.';
     r.title+=away?' · yalnız ihracat':' · yalnız pH '+f(m.ph[0])+'–'+f(m.ph[1])+' ürüne';r.only=away?'export':'ph';r.score=Math.min(r.score,45);r.bad.unshift(why);dress(r,x);out.push(r);break search;
    }
   }
  }
  return out;
 }
 function design(input){
  const brief=parse(input);
  const routes=brief.family==='extraction'?extractionDesign(brief):brief.family==='seasoning'?seasoningDesign(brief):brief.family==='glaze'?glazeDesign(brief):brief.family==='aroma'?A.design(brief,{finish,STEP,phase:phaseOf(brief)}):colourDesign(brief);
  const usable=r=>!r.pigments?.some(x=>(brief.avoid||[]).includes(x)),checked=E.gate(routes,brief,{audit,options:{pigments:choices,rebuild:(r,ids,x)=>x.family==='colour'&&ids.every(id=>{const can=D.forms(id);return can.includes(r.kind)||r.kind==='water'&&can.includes('clean')})&&(r.kind!=='susp'||(PIGMENTS[x.colour].susp||[]).some(y=>y.join()===ids.join()))?colourRoute(r.kind,ids,x,r.id.startsWith('clean-')&&ids.every(id=>!get(id).code)?'clean':''):null}}),chosen=shortlist(tune(checked.routes.filter(usable),brief),brief);
  if(!chosen.length)throw Error('Bu koşulda kurallardan geçen reçete yok, bu yüzden gösterilmedi. '+[...new Set(checked.rejected.flatMap(x=>x.why))].slice(0,3).join(' ')+' pH’ı, rengi veya ürün biçimini değiştirip yeniden deneyin.');
  chosen.forEach(r=>dress(r,brief));
  // What the customer named stays near the top, right behind the option that fits the food.
  if(brief.family==='colour'){const own=byOrder(brief,chosen);chosen.splice(1,0,...own.filter(r=>r.only==='ph'));chosen.push(...own.filter(r=>r.only!=='ph'))}
  const {text,...publicBrief}=brief;
  delete publicBrief.answers;
  return {brief:publicBrief,assumed:brief.assumed,answers:wishes(brief,chosen,checked.rejected),routes:chosen,ideas:D.ideas(brief,chosen),rejected:checked.rejected,lessons:LESSONS,
   next:['Belirsiz varsayımları düzeltin','1 kg deneme yapın','Ölçümleri kaydedin','Kırmızı notlar kapanmadan büyütmeyin']};
 }

 // The same option with the person's own raw material strength, target strength or carrier. Passes the same gate.
 function rework(d,index,{system,target,assay}={}){
  const old=d.routes[index],id=old?.pigments?.[0];if(!old||old.pigments.length!==1||!old.sheet?.systems)throw Error('Bu seçenekte güç hesabı yok.');
  for(const v of [target,assay])if(v!=null&&!(v>0))throw Error('Güç sıfırdan büyük olmalı.');
  const pure=/^clean-/.test(old.id),b={text:'',...d.brief,assay:{...d.brief.assay||{},...assay?{[id]:assay}:{}},build:{kind:old.kind,pigment:id,pure,system,target,assay}};
  const out=E.gate([colourRoute(old.kind,old.pigments,b,pure?'clean':'')],b,{audit,options:{pigments:()=>[],rebuild:()=>null}});
  if(!out.routes.length)throw Error('Bu güç kurallardan geçmedi. '+[...new Set(out.rejected.flatMap(x=>x.why))].slice(0,2).join(' '));
  const r=dress(tune(out.routes,b)[0],b);r.limited=!!target&&Math.abs(r.sheet.strength/target-1)>.01;return r;
 }
 // Recipes written by a model pass the same gate, repairs, dose and product steps as the built-in ones.
 function external(list,brief){
  const b={text:'',...brief,batchKg:brief.batchKg>0?brief.batchKg:1},routes=list.map(x=>{
   const rows=finish(x.rows,b.batchKg),pigments=rows.filter(r=>r.group==='colour').map(r=>r.id),s=suitability(pigments,b);
   // A dryer feed is judged by the dry powder it leaves, not by the wet feed.
   const dried=x.kind==='spray'?powder(rows):0,feed=dried>0&&dried<100?{solids:round(dried*.96,2),theoretical:dried,evaporated:100-dried}:null;
   return {...x,...feed?{feed}:{},title:x.title,pigments,rows,score:b.family==='colour'?s.score:80,good:s.good,bad:s.bad,equipment:x.equipment||'Adımlarda yazılı',dose:'Küçük ölçekte üç farklı miktar deneyin. Bunlar izin verilen sınır değildir.'};
  });
  const out=E.gate(routes,b,{audit,options:{pigments:()=>[],rebuild:()=>null}});tune(out.routes,b);
  for(const r of out.routes){r.spec=b.family==='colour'?spec(r.kind,r.rows,r.feed||null,b):[];r.fit=r.score>=80?'yüksek':r.score>=50?'orta':'düşük';r.review=review(b,r);r.teach=N.teach(r,b);r.advice=N.advice(r,b)}
  return out;
 }

 /* ---------- the user's own recipe, checked on the device ---------- */
 const ALIAS={'ro su':'water','ters osmoz su':'water','domates salcasi':'tomato_col',salca:'tomato_col','aci biber tozu':'chili','tatli paprika tozu':'paprika_sweet','tatli paprika':'paprika_sweet','paprika tozu':'paprika_sweet','siyah havuc suyu konsantresi':'black_carrot_juice','pancar suyu konsantresi':'beet_juice','kirmizi pancar suyu konsantresi':'beet_juice','turp suyu konsantresi':'radish_juice','havuc suyu konsantresi':'carrot_juice','mor patates suyu konsantresi':'purple_potato_juice','limon suyu konsantresi':'lemon_juice','limon suyu':'lemon_juice',kakao:'cocoa','kakao tozu':'cocoa',amonyak:'ammonia','bakir klorofil':'cu_chlorophyll','sukroz ester':'sucrose_ester','seker esteri':'sucrose_ester',hvp:'hvp','kopuk kesici':'antifoam','paprika oleoresin':'paprika','paprika oleoresini':'paprika',tuz:'salt',seker:'sucrose','pudra sekeri':'sucrose','toz seker':'sucrose',su:'water','saf su':'water',msg:'msg',maltodekstrin:'md10','sitrik asit':'citric','sitrik':'citric','kirmizi biber':'paprika_sweet','toz biber':'paprika_sweet',peg:null,pgpr:'pgpr','polisorbat 80':'ps80','polysorbate 80':'ps80','tween 80':'ps80',lesitin:'lecithin_sf','gam arabik':'gum_arabic','arap zamki':'gum_arabic',mct:'mct','aycicek yagi':'sunflower','propilen glikol':'mpg',mpg:'mpg',gliserin:'glycerin',titanyum:'titanium_dioxide','titanyum dioksit':'titanium_dioxide',silika:'silica','silikon dioksit':'silica',sorbat:'k_sorbate',benzoat:'na_benzoate','askorbik asit':'ascorbic',karmin:'carmine',spirulina:'spirulina','siyah havuc':'black_carrot',pancar:'beet',zerdecal:'curcumin',kurkumin:'curcumin',aspir:'safflower',karamel:'caramel_a',tokoferol:'toco_mix',alkol:'ethanol',etanol:'ethanol',karnauba:'carnauba',balmumu:'beeswax',sellak:'shellac','potasyum hidroksit':'koh',koh:'koh'};
 const PLANT=[[/kirmizi turp.*antosiyan/,'red_radish'],[/kirmizi lahana.*antosiyan/,'red_cabbage'],[/mor (tatli )?patates.*antosiyan/,'purple_potato'],[/\bbiksin/,'annatto_bixin'],[/\bnorbiksin/,'annatto_norbixin'],[/kapsantin|kapsorubin/,'paprika']];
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
  // Plant named together with its pigment, as the pilot engine writes it.
  for(const [re,id] of PLANT)if(re.test(n))return id;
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
 function packet(result,index=0,observed=null){
  const r=result.routes[index],b=result.brief;if(!r)throw Error('Seçenek bulunamadı.');
  return {v:1,family:b.family,...r.line?.variant?{variant:r.line.variant}:{},colour:b.colour,...b.tone?{tone:b.tone.name}:{},app:b.app,form:b.form,ph:b.ph,temp:b.temp,vegan:b.vegan,halal:b.halal,route:r.id,kind:r.kind,...observed?{observed}:{},
   rows:r.rows.map(x=>[x.id,x.pct]),pigment:b.family==='extraction'?r.line.id:null};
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
   designFamily:b.family==='seasoning'?'seasoning':['glaze','aroma'].includes(b.family)?'other':r.kind==='spray'||r.kind==='dry'?'colorant_powder':'colorant_liquid',
   designForm:{water:'liquid',solubil:'liquid',ow:'oil_emulsion',wo:'oil_from_water',oil:'anhydrous',susp:'anhydrous',dry:'dry_blend',spray:'powder_sd'}[r.kind]||'auto',designPh:b.ph??'',designTemp:b.temp??'',designColor:b.colourName||'',designBatch:Math.max(1,Math.round(b.batchKg))};
  if(r.kind==='spray'){
   // Weighed streams for the dryer balance. Solids come from the same table as the feed calculation.
   const sum=q=>round(r.rows.filter(q).reduce((a,x)=>a+x.pct,0)*b.batchKg/100,4),carrier=r.rows.filter(x=>/^(md|gum|osa|trehalose|corn_starch)/.test(x.id)),isC=x=>carrier.includes(x),colour=x=>x.group==='colour'||b.family==='aroma'&&!isC(x)&&x.id!=='water',extra=sum(x=>!isC(x)&&!colour(x)&&x.id!=='water'),dyes=r.rows.filter(colour),load=dyes.reduce((a,x)=>a+x.pct,0),dyeDry=b.family==='aroma'?100:load?round(dyes.reduce((a,x)=>a+x.pct*G.dryShare(x.id),0)/load*100,1):0;
   out.prod={sdMode:'streams',sdExtractMass:sum(colour),sdExtractPct:dyeDry,sdAddedWater:sum(x=>x.id==='water'),...extra>0?{sdOtherMass:extra,sdOtherPct:100}:{},sdCarrierMass:sum(isC),sdCarrierPct:95,sdKind:!carrier.length?'none':carrier.every(x=>/^md/.test(x.id))?'maltodextrin':carrier.every(x=>x.id==='gum_arabic')?'gum':'other',sdTargetMoisture:4};
  }
  if(b.family==='seasoning'||b.family==='aroma'&&r.kind==='dry')out.food={profile:'mentorDry',batchKg:String(b.batchKg),unit:'%',rows:r.rows.map(x=>({name:x.name,function:x.role.slice(0,300),value:String(x.pct)}))};
  if(b.family==='colour'){
   const em=r.rows.find(x=>x.group==='emulsifier'),map={pgpr:'pgpr_e476',ps80:'poly60',lecithin_sf:'lecithin_e322'};
   const dye={black_carrot_juice:'anthocyanin',red_cabbage_juice:'anthocyanin',radish_juice:'anthocyanin',purple_potato_juice:'anthocyanin',beet_juice:'betalain',beet_powder:'betalain',turmeric_root:'curcumin',pepper_ground:'paprika',spirulina_acid:'phycocyanin',spinach:'chlorophyll',black_carrot:'anthocyanin',red_radish:'anthocyanin',purple_potato:'anthocyanin',red_cabbage:'anthocyanin',beet:'betalain',curcumin:'curcumin',paprika:'paprika',safflower:'safflower',spirulina:'phycocyanin',chlorophyll:'chlorophyll',cu_chlorophyll:'chlorophyll',cu_chlorophyllin:'chlorophyll',chlorophyllin:'chlorophyll',caramel_a:'caramel',caramel_d:'caramel',lutein:'lutein',annatto_bixin:'annatto',annatto_norbixin:'annatto'},one=dye[r.pigments[0]],two=dye[r.pigments[1]],share=D.shares(r.pigments,b);
   out.rnd={...one?{rndPrimaryDye:one,rndSecondaryDye:two&&two!==one?two:'none',rndBlendPct:two&&two!==one?Math.round(share[0]):100}:{},rndBatchKg:Math.max(1,Math.round(b.batchKg)),rndTargetPh:b.ph!==null?Math.min(9,Math.max(2,b.ph)):'',rndProcessTemp:b.temp!==null?Math.min(145,Math.max(20,b.temp)):'',rndEmulsifier:em?(em.id==='ps80'?null:map[em.id]):r.rows.some(x=>x.id==='gum_arabic')?'gum_arabic':r.rows.some(x=>x.id==='osa_starch')?'osa_e1450':'none',rndEmulsifierPct:em?.pct??r.rows.find(x=>['gum_arabic','osa_starch'].includes(x.id))?.pct??0};
   if(out.rnd.rndEmulsifier===null){delete out.rnd.rndEmulsifier;delete out.rnd.rndEmulsifierPct}
  }
  return out;
 }
 const kg=v=>v>=1?f(v,3)+' kg':f(v*1000,v<.01?2:1)+' g';
 function text(result,index=0){
  const r=result.routes[index],out=[r.title,'Durum: deneme taslağı, doğrulanmadı','','VARSAYIMLAR',...result.assumed.map(x=>'- '+x)];
  if(r.rows.length)out.push('','REÇETE',...r.rows.map(x=>x.name+'\t%'+f(x.pct,2)+'\t'+kg(x.kg)));
  if(r.sheet?.strengthText)out.push('','RENK GÜCÜ',r.sheet.strengthText+' · '+r.sheet.math,...(r.sheet.grades||[]).map(x=>x.name+': '+x.strength+(x.dose?', müşteri dozu '+f(x.dose)+' g/kg':'')));
  if(r.family!=='colour'&&!r.pigments?.length&&r.spec?.length)out.push('','HEDEF DEĞERLER',...r.spec.map(([k,v])=>k+': '+v));
  if(r.own)out.push('','BU KONSANTREDEN SATILACAK ÜRÜN · '+r.own.title+', '+r.own.strength,...r.own.rows.map(x=>x.name+'\t%'+f(x.pct,2)),r.own.note);
  const dis=dispersant(r),stand=standIns(result,index);
  if(dis)out.push('','EMÜLGATÖR',dis.title+'. '+dis.lines.join(' '),...(dis.rows||[]).map(x=>x.name+'\t%'+f(x.pct,2)));
  if(stand.length)out.push('','ELİNİZDE YOKSA',...stand.map(x=>x.name+' → '+(x.options.filter(o=>o.level!=='stop').map(o=>o.name+(o.direct?'':' (oranı farklı)')).join(', ')||'karşılığı yok')+'. '+x.care));
  out.push('','ADIMLAR',...r.steps.map((s,i)=>(i+1)+'. '+s.title+': '+s.how+' Dikkat: '+s.watch));
  if(r.feedSteps)out.push('','SPREY BESLEME',...r.feedSteps.map((s,i)=>(i+1)+'. '+s.title+': '+s.how));
  out.push('','DENETİM',...r.review.flatMap(a=>a.notes.map(n=>a.name+' · '+({ok:'uygun',warn:'dikkat',stop:'DUR'})[n.level]+' · '+n.text)),'','KONTROLLER',...r.checks.map(x=>'- '+x),'',r.dose);
  return out.join('\n');
 }
 /* ---------- "I do not have this": functional replacements ---------- */
 // [ids that can replace the key, note]. direct=false means the dose is not comparable one to one.
 // Seasoning stand-ins. The helping materials (carriers, acids, emulsifiers and so on) are in the notes table.
 const SWAP={msg:[['yeast_extract'],'Umami daha zayıf, tuz ve maya notası gelir.'],yeast_extract:[['msg','hvp','mushroom'],'MSG daha güçlüdür, tadarak azaltın.'],cheese:[['sour_cream','whey'],'Peynir tadı düşer, belgeli aroma gerekebilir.'],
  kcl:[['salt'],'Sodyum geri yükselir.'],vinegar_powder:[['na_diacetate','lemon_powder'],'Çok daha güçlü olabilir.',false],lemon_powder:[['citric'],'Sitrik asit çok daha güçlüdür.',false]};
 function substitutes(result,index,id){
  const r=result.routes[index],b=result.brief,list=r?.rows.some(x=>x.id===id)?r.rows:r?.own?.rows||[],row=list.find(x=>x.id===id);if(!row)return [];
  let options=[],note='',direct=true;const alt=N.ALT[id],said=to=>alt?.[1].find(x=>x[0]===to);
  if(alt)options=alt[1].map(x=>x[0]);
  else if(SWAP[id])[options,note,direct=true]=SWAP[id];
  else if(row.group==='colour'){
   const phase=get(id).phase,hue=r.pigments.length>1?{safflower:'yellow',spirulina:'blue',red_radish:'red',beet:'pink'}[id]:b.colour,all=(PIGMENTS[hue]?.[phase==='oil'?'oil':'water']||[]).filter(x=>x.length===1).map(x=>x[0]);
   options=all.filter(x=>x!==id&&get(x).phase===phase&&!r.rows.some(y=>y.id===x));note='Renk güçleri farklıdır. Önce aynı seyreltmede renk gücünü eşitleyin.';direct=false;
  }
  const before=new Set(audit(list,{kind:r.kind,ph:b.ph,temp:b.temp,vegan:b.vegan,app:b.app}).filter(x=>x.level!=='ok').map(x=>x.text));
  return options.map(to=>{
   const m=get(to),rows=list.map(x=>x.id===id?{...x,id:to,name:m.name,role:m.role}:x),say=said(to),same=say?!!say[2]:direct,lead=r.pigments[0]&&get(r.pigments[0]);
   const fresh=audit(rows,{kind:r.kind,ph:b.ph,temp:b.temp,vegan:b.vegan,app:b.app}).filter(x=>x.level!=='ok'&&!before.has(x.text)&&(same||!/deneme aralığının/.test(x.text)));
   // The preparation has its own pH; only the acidic anthocyanin liquids sit where benzoate works.
   if(to==='na_benzoate'&&!(lead?.ph?.[1]<=5))fresh.push({agent:'food',level:'warn',text:'Bu karışımın pH’ı 4,5 altında değilse benzoat koruma sağlamaz. Önce ölçün.'});
   const change=say?say[1]:note;
   return {id:to,name:m.name+(m.code?' ('+m.code+')':''),role:m.role,direct:same,change,coded:!!m.code,rows:same?rows:null,note:(same?'Aynı oranla küçük deneme yapın. ':'Birebir aynı oranla değiştirmeyin. ')+change,findings:fresh,level:fresh.reduce((a,x)=>LEVEL[x.level]>LEVEL[a]?x.level:a,'ok')};
  }).sort((a,z)=>LEVEL[a.level]-LEVEL[z.level]||((r.clean||b.clean)?a.coded-z.coded:0));
 }
 // Every helping material of one recipe with what can take its place. Colours have their own alternative recipes.
 function standIns(result,index){
  const r=result.routes[index];if(!r)return [];
  const ids=[...new Set([...r.rows,...r.own?.rows||[]].map(x=>x.id))].filter(id=>id!=='water'&&(N.ALT[id]||SWAP[id])&&get(id).group!=='colour'&&!(r.pigments||[]).includes(id));
  return ids.map(id=>({id,name:get(id).name+(get(id).code?' ('+get(id).code+')':''),role:get(id).role,care:N.ALT[id]?.[0]||SWAP[id][1],options:substitutes(result,index,id)}));
 }
 // A powder colour in oil is a suspension, not an emulsion. Say so, and show the version with a dispersing agent.
 function dispersant(r){
  if(r?.kind!=='susp'||!r.rows?.length)return null;
  const has=r.rows.find(x=>get(x.id).group==='emulsifier'),base='Bu bir emülsiyon değildir: içinde su yok, renk tozu yağın içinde asılı durur.';
  if(has)return {title:'Emülgatör: '+get(has.id).name,lines:[base+' '+get(has.id).name+' burada tozu ıslatır ve karışımı akışkan tutar. Çökmeyi tek başına durdurmaz, kullanmadan önce karıştırın.'],rows:null};
  const oil=r.rows.filter(x=>get(x.id).group==='liquid').sort((a,z)=>z.pct-a.pct)[0];if(!oil||oil.pct<=1)return null;
  const rows=[...r.rows.map(x=>x===oil?{...x,pct:round(x.pct-1),...x.kg?{kg:x.kg*(x.pct-1)/x.pct}:{}}:x),{id:'lecithin_sf',name:get('lecithin_sf').name,pct:1,...r.rows[0].kg?{kg:oil.kg/oil.pct}:{},role:'Tozu ıslatır ve akışkan tutar'}];
  return {title:'Bu formülde emülgatör yok',lines:[base+' E numarası olmasın diye lesitin konmadı. Toz yine dağılır ama zor ıslanır, karışım koyu olur ve daha çabuk çöker.','Önerim aşağıdaki %1 ayçiçek lesitinli hal. Etikete E numarası yerine “emülgatör: ayçiçek lesitini” yazılabilir, ama yine katkı maddesi sayılır.'],rows};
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
  aroma:[['taste','Tat',[['ok','İyi'],['weak','Zayıf'],['strong','Çok güçlü veya yapay']]],['stable','Görünüm',[['ok','Ayrılma yok'],['bad','Bulandı, kristal veya topak']]],['heat','Isı veya bekleme sonrası',[['none','Denemedim'],['ok','Aynı kaldı'],['faded','Koku azaldı']]]],
  glaze:[['shine','Parlaklık',[['ok','İyi'],['weak','Mat'],['white','Beyaz leke']]],['stable','Yüzey',[['ok','Kuru'],['bad','Yapışkan']]]],
  extraction:[['colour','Çıkan renk',[['ok','Beklenen'],['weak','Zayıf']]],['residue','Posada renk',[['ok','Kalmadı'],['bad','Kaldı']]],['stable','Akış',[['ok','Düzenli'],['bad','Tıkandı veya kanal açtı']]],['heat','Koyulaştırma sonrası',[['none','Denemedim'],['ok','Aynı kaldı'],['faded','Soldu veya kahverengileşti']]]]};
 const FILL=['water','md10','md18','trehalose','mct','ho_sunflower','sucrose','mpg','triacetin'];
 // Scale chosen rows and let the main filler absorb the difference; total stays 100.
 function adjust(rows,ids,factor){
  const out=rows.map(r=>({...r})),pick=out.filter(r=>ids.includes(r.id)),filler=out.filter(r=>[...FILL,'invert_syrup','glucose_syrup'].includes(r.id)&&!ids.includes(r.id)).sort((a,z)=>z.pct-a.pct)[0];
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
  if(seen.stable==='bad')add(({wo:'Reçeteyi değiştirmeden yağa ekleme hızını yarıya indirin ve karıştırma süresini iki katına çıkarın.',ow:'Reçeteyi değiştirmeden homojenizatörden bir geçiş daha yapın.',oil:'Yeniden öğütün veya ısıtıp karıştırın, kullanmadan önce çalkalayın.',dry:'Tozları yeniden eleyin, oda nemini %50 altına indirin ve daha küçük kapta deneyin.',spray:'Çıkış sıcaklığını 5 °C düşürüp torbaya soğuduktan sonra alın.',extraction:'Debiyi yarıya indirin, yatağı alttan yıkayıp yeniden doldurun, ince tozu eleyin.'})[kind]||(family==='glaze'?'Oda nemini düşürün, bir kat az uygulayıp tam kurutun.':family==='aroma'?'35 °C’de kapalı kapta yeniden çözün. Geri gelirse aroma yükünü %20 azaltın.':'pH’ı ölçüp düzeltin, 5–10 µm filtreden yeniden geçirin.'),'Önce prosesi düzeltmek, hammaddeyi değiştirmekten ucuz ve hızlıdır.');
  if(seen.heat==='faded'&&family==='aroma')add('Aromayı üretimin en son ve en serin adımında ekleyin. Yetmezse kapsüllü toza geçin.','Uçucu maddeler sıcakta ve açık kapta kaybolur.');
  if(seen.taste==='strong')add('Üründeki dozu yarıya indirip yeniden tadın.','Çok güçlü aroma yapay ve acı algılanır.');
  if(seen.heat==='faded'&&family!=='aroma')add(family==='extraction'?'Ürün sıcaklığını 5–10 °C düşürün, vakumu derinleştirin ve süreyi kısaltın.':'Rengi ısıl işlemden sonra, soğuyunca ekleyip aynı numuneyi yineleyin.','Isı ve süre rengi en çok azaltan etkendir.');
  if(seen.hue==='off')add('Son üründe pH’ı ölçün ve aynı oranı üç pH noktasında (hedef, 0,3 altı, 0,3 üstü) deneyin.','Ton kaymasının pH’tan mı pigmentten mi geldiği böyle ayrılır.');
  if(family==='colour'&&colours.length&&seen.colour==='weak'){const more=adjust(rows,colours,1.2);more?add('Yalnız renk miktarını %20 artırın.','Tek değişken değişirse sonucu renge bağlayabilirsiniz.',more):add('Reçeteyi değiştirmeden üründeki dozu %20 artırın.','Bu karışım zaten yoğundur, içinde renge ayrılacak yer yoktur.')}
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
 // Every pigment this engine may propose itself is also open to the models, one that needs a supplier's paper included.
 const pigmentsFor=(colour,powders=false)=>{const p=Object.hasOwn(PIGMENTS,colour||'')?PIGMENTS[colour]:null;return p?[...new Set([...p.water,...p.oil,...p.clean||[],...powders?[...p.susp||[],...p.cleanOil||[]]:[]].flat())].filter(id=>get(id).eu!=='no'):[]};
 // Re-evaluates a changed recipe with the same gate.
 function assess(brief,r){const b={...brief},x=E.findings(r,b,audit),c=E.card(r,b,x);r.clean=c.clean;if(!c.clean)r.title=r.title.replace(/^E-kodsuz (.)/,(_,x)=>x.toLocaleUpperCase('tr'));r.form=r.label||E.FORM[r.kind]||r.kind;r.evaluation={...c,...E.explain(r,b,c,x),dialogue:E.dialogue(r,b,c,[],x),log:[]};r.review=review(b,r);r.teach=N.teach(r,b);return r}
 // Scores a recipe that another module or model wrote. Names are matched to the catalogue; too many unknowns means no score, never a guess.
 const PILOT_KIND={dry_seasoning:'dry',spray_feed:'spray',glaze:'',sauce:'',finished_food:''};
 const PILOT_PHASE={oil:'oil',water:'water',o_w:'ow',w_o:'wo',dry_blend:'dry',powder:'dry'};
 function score(rows,{kind='',phase='',text:ask='',colour=false}={}){
  const known=[],unknown=[];let total=0;
  for(const x of rows||[]){const pct=Number(x.pct);if(!(pct>0))continue;total+=pct;const id=identify(x.name);if(id)known.push({id,name:get(id).name,pct,role:x.role||''});else unknown.push(String(x.name||'').slice(0,100))}
  const covered=known.reduce((a,x)=>a+x.pct,0);
  if(!known.length||total<=0||covered<total*.9)return {ok:false,unknown,covered:total>0?round(covered/total*100,0):0};
  const merged=[...known.reduce((m,x)=>m.set(x.id,m.has(x.id)?{...m.get(x.id),pct:round(m.get(x.id).pct+x.pct)}:x),new Map()).values()];
  const k=Object.hasOwn(PILOT_KIND,kind)&&PILOT_KIND[kind]?PILOT_KIND[kind]:PILOT_PHASE[phase]||PILOT_KIND[kind]||'';
  let brief={family:'other',ph:null,temp:null,vegan:false,halal:false};
  if(ask)try{const b=parse({text:ask,...colour?{family:'colour'}:{}});brief={...b,family:colour&&b.colour?'colour':'other',ph:/\bph\b/i.test(ask)?b.ph:null,temp:/°\s*c|derece/i.test(ask)?b.temp:null}}catch{}
  const route={id:'external',kind:k,title:'',rows:merged,steps:[],risks:[]},balanced=Math.abs(total-100)<=.05,x=E.findings(route,brief,audit).filter(n=>!(balanced&&/^Toplam /.test(n.text)));
  if(unknown.length)x.push({crit:'form',level:'warn',text:'Katalogda tanınmayan: '+unknown.join(', ')+'.',fix:'Bu maddeleri spesifikasyonundan elle denetleyin.'});
  const c=E.card(route,brief,x);if(unknown.length)c.clean=false;
  return {ok:true,...c,...E.explain(route,brief,c,x),unknown,covered:round(covered/total*100,0),teach:N.teach(route,brief)};
 }
 const api={rework,assess,external,score,choices,powder,HALAL,pigmentsFor,substitutes,cost,adjust,nextTrial,OBSERVE,text,kg,parse,design,audit,review,readRecipe,checkRecipe,identify,dilution,packet,fills,AGENTS,LESSONS,COLOURS:COLOURS.map(([id,name])=>({id,name})),APPS:APPS.map(([id,name,ph,temp,phase])=>({id,name,ph,temp,phase})),PLANTS,standIns,dispersant,swaps:id=>N.ALT[id]?{names:N.ALT[id][1].map(x=>get(x[0]).name),note:N.ALT[id][0]}:SWAP[id]?{names:SWAP[id][0].map(x=>get(x).name),note:SWAP[id][1]}:null};
 if(node)module.exports=api;else root.CLMentor=api;
})(globalThis);
