'use strict';
// Flavourings: what was asked, which base carries it, and a complete trial recipe per physical form.
// Pure functions and general technical knowledge. No supplier, no customer, no private recipe.
// Limits written here carry a source; everything else is a bench starting point.
(function(root){
 const node=typeof module!=='undefined'&&module.exports;
 const C=node?require('./ingredient-catalog'):root.CLCatalog,get=C.get;
 const f=(v,d=2)=>Number(v).toLocaleString('tr-TR',{maximumFractionDigits:d}),r3=v=>Math.round(v*1000)/1000;

 /* ---------- what was asked ---------- */
 // “Vanilya aromalı süt için sarı renk” describes the customer's food; only “aroma” itself asks for a flavouring.
 const WORD=/\baroma(?!li|siz|tik|lan)\w*|\besans\w*|\blezzet verici/;
 const wants=t=>WORD.test(t)&&!/renklendirici|\brenk\b|\brengi|pigment/.test(t);
 // The flavour word itself must not be read as the customer's product: “tereyağı aroması” is not for butter.
 const product=t=>t.replace(/(?:(?!icin\b)\S+ ){0,3}(?:aroma(?!li)\w*|esans\w*|lezzet verici)(?: verici\w*)?/g,' ').replace(/\s+/g,' ').trim();
 // id, words, name, kind, base for 1 g/kg in the food (synthetic character materials) or the oil used.
 const OILS={orange:['orange_oil','orange_tf',60],mandarin:['mandarin_oil','mandarin_tf',60],lemon:['lemon_oil','lemon_tf',50],bergamot:['bergamot_oil',null,30],mint:['mint_oil',null,80],cinnamon:['cinnamon_oil',null,40],clove:['clove_oil',null,20],oregano:['oregano_oil',null,25],garlic:['garlic_oil',null,8],onion:['onion_oil',null,8],anise:['anise_oil',null,40]};
 const PROFILES=[
  ['vanilla',/vanil/,'Vanilya','synth','vanillin:8 ethyl_vanillin:2'],
  ['strawberry',/cilek/,'Çilek','synth','furaneol:2 ethyl_butyrate:1.5 ethyl_hexanoate:0.6 cis3_hexenol:0.4 g_decalactone:0.3 methyl_cinnamate:0.2'],
  ['banana',/\bmuz/,'Muz','synth','isoamyl_acetate:5 ethyl_butyrate:0.8 vanillin:0.3 cis3_hexenol:0.1 eugenol:0.05'],
  ['apple',/\belma/,'Elma','synth','hexyl_acetate:2 ethyl_2mb:1 ethyl_butyrate:0.5 cis3_hexenol:0.4'],
  ['peach',/seftali|kayisi|nektarin/,'Şeftali','synth','g_decalactone:1.5 g_undecalactone:0.8 ethyl_butyrate:0.5 linalool:0.2 cis3_hexenol:0.1 benzaldehyde:0.05'],
  ['cherry',/kiraz|visne/,'Vişne','synth','benzaldehyde:4 vanillin:0.5 ethyl_butyrate:0.3 eugenol:0.05'],
  ['raspberry',/ahududu|frambuaz/,'Ahududu','synth','raspberry_ketone:2 furaneol:0.5 ethyl_butyrate:0.3 cis3_hexenol:0.2 b_ionone:0.05'],
  ['pineapple',/ananas/,'Ananas','synth','allyl_hexanoate:1.5 ethyl_butyrate:1.5 ethyl_hexanoate:1 furaneol:0.8'],
  ['coconut',/hindistan ?cevizi|\bkokos|coconut/,'Hindistan cevizi','synth','g_nonalactone:2 vanillin:0.5 d_decalactone:0.3'],
  ['grape',/\buzum/,'Üzüm','synth','methyl_anthranilate:1.5 ethyl_butyrate:1 ethyl_2mb:0.2'],
  ['caramel',/karamel|toffee|dulce/,'Karamel','synth','ethyl_maltol:2.5 vanillin:2 furaneol:0.8'],
  ['butter',/tereyag|\bkrema|kaymak/,'Tereyağı','synth','acetoin:3 d_decalactone:0.6 vanillin:0.2'],
  ['mandarin',/mandalina/,'Mandalina','oil'],['blend',/misket limon|\blime\b/,'','blend'],['orange',/portakal/,'Portakal','oil'],['lemon',/limon/,'Limon','oil'],['bergamot',/bergamot/,'Bergamot','oil'],
  ['mint',/\bnane|mentol/,'Nane','oil'],['cinnamon',/tarcin/,'Tarçın','oil'],['clove',/karanfil/,'Karanfil','oil'],['oregano',/kekik/,'Kekik','oil'],['garlic',/sarimsak/,'Sarımsak','oil'],['onion',/\bsogan/,'Soğan','oil'],['anise',/anason|rezene/,'Anason','oil'],
  ['smoke',/duman|\bfume|tutsu|barbeku|\bbbq/,'Duman','smoke'],
  ['meat',/tavuk|\bet\b|\bet suyu|\bdana|\bkuzu|bulyon|kavrulmus/,'Et','meat'],
  ['blend',/antep ?fist|yer ?fist|findik|fistik|badem|ceviz|cikolata|kakao|kahve|karpuz|kavun|mango|bogurtlen|yaban mersini|\bincir|\bnar\b|\bgul\b|sakiz|\bbal\b|\bkola\b|yogurt|peynir|\bsut\b|greyfurt|kivi|armut|erik|tropik|orman meyve|karisik meyve|tutti|enerji|\bcay\b|safran|kakule|zencefil|biberiye|nar cicegi|lavanta|ihlamur|kestane|susam|tiramisu|cheesecake|kurabiye|salep|pamuk seker|lokum|badem ezmesi|krem ?bru|nugat|rom\b|konyak|viski|salatalik|domates|biber|hardal|ayran/,'','blend']];
 function profile(t){
  const at=WORD.exec(t)?.index??t.length,before=t.slice(0,at),near=before.split(' ').filter(Boolean).slice(-3).join(' ').replace(/^.*\bicin\b/,'');
  const find=s=>PROFILES.find(x=>x[1].test(s)),x=find(near)||find(product(t).split(/\bicin\b/).pop())||(WORD.test(t)?null:find(t));
  // A flavour this table does not know stays honest: a documented concentrate, never another taste.
  if(!x)return near.replace(FILLER,' ').replace(/\s+/g,'').length>2?{id:'blend',name:OTHER,kind:'blend',core:null}:null;
 const word=x[1].exec(x[1].test(near)?near:t)[0].trim();
  return {id:x[0],name:BLEND[word]||x[2]||word[0].toLocaleUpperCase('tr')+word.slice(1),kind:x[3],core:x[4]||null};
 }
 const BLEND={kayisi:'Kayısı',nektarin:'Nektarin',kiraz:'Kiraz',kaymak:'Kaymak',krema:'Krema',rezene:'Rezene',fume:'Füme',tutsu:'Tütsü',barbeku:'Barbekü',bbq:'Barbekü',tavuk:'Tavuk',dana:'Dana eti',kuzu:'Kuzu eti',bulyon:'Bulyon',kavrulmus:'Kavrulmuş et','misket limon':'Misket limonu',lime:'Misket limonu','antep fist':'Antep fıstığı',antepfist:'Antep fıstığı','yer fist':'Yer fıstığı',yerfist:'Yer fıstığı',findik:'Fındık',fistik:'Fıstık',badem:'Badem',ceviz:'Ceviz',cikolata:'Çikolata',kakao:'Kakao',kahve:'Kahve',karpuz:'Karpuz',kavun:'Kavun',mango:'Mango',bogurtlen:'Böğürtlen','yaban mersini':'Yaban mersini',incir:'İncir',nar:'Nar',gul:'Gül',sakiz:'Sakız',bal:'Bal',kola:'Kola',yogurt:'Yoğurt',peynir:'Peynir',sut:'Süt',greyfurt:'Greyfurt',kivi:'Kivi',armut:'Armut',erik:'Erik',tropik:'Tropik meyve','orman meyve':'Orman meyveleri','karisik meyve':'Karışık meyve',tutti:'Tutti frutti',enerji:'Enerji içeceği',cay:'Çay',safran:'Safran',kakule:'Kakule',zencefil:'Zencefil',biberiye:'Biberiye','nar cicegi':'Nar çiçeği',lavanta:'Lavanta',ihlamur:'Ihlamur',kestane:'Kestane',susam:'Susam',tiramisu:'Tiramisu',cheesecake:'Cheesecake',kurabiye:'Kurabiye',salep:'Salep','pamuk seker':'Pamuk şeker',lokum:'Lokum','badem ezmesi':'Badem ezmesi',krembru:'Krem brüle','krem bru':'Krem brüle',nugat:'Nugat',rom:'Rom',konyak:'Konyak',viski:'Viski',salatalik:'Salatalık',domates:'Domates',biber:'Biber',hardal:'Hardal',ayran:'Ayran'};
 const OTHER='İstenen tat',FILLER=/\b(bana|bir|bu|su|yag|sivi|toz|bazli|dogal|yapay|e|kodsuz|kod|vegan|helal|berrak|bulanik|guclu|yogun|hafif|kaliteli|iyi|en|ucuz|yeni|ozel|icin|lik|kg|kilo|gram|ve|ile|tatli|tuzlu|sulu|yagli|kapsullu|sprey|emulsiyon|kurutma|renksiz|cozunen|suda|yagda|olan|gida|urun\w*|tasarla\w*|uret\w*|yap\w*|hazirla\w*|istiyorum|lazim|oner\w*|\d+)\b/g;

 // Plants a flavour house extracts itself; the line is an alcohol column, not a pigment column.
 const HERB={mint:'nane yaprağı',cinnamon:'Seylan tarçını kabuğu',clove:'karanfil tomurcuğu',oregano:'kekik',anise:'anason tohumu',garlic:'sarımsak dilimi',onion:'soğan dilimi',orange:'portakal kabuğu',mandarin:'mandalina kabuğu',lemon:'limon kabuğu',bergamot:'bergamot kabuğu',Kahve:'kavrulmuş kahve',Kakule:'kakule tohumu',Zencefil:'zencefil',Biberiye:'biberiye yaprağı',Lavanta:'lavanta çiçeği',Ihlamur:'ıhlamur çiçeği',Gül:'gül yaprağı',Çay:'çay yaprağı'};
 const herbOf=p=>p&&(HERB[p.id]||HERB[p.name])||null;
 const plant=t=>{const p=profile(t);return !!p&&(p.id==='vanilla'||!!herbOf(p))};

 /* ---------- limits that the customer's food receives ---------- */
 const S1333={name:'AB 1333/2008, Ek III',url:'https://eur-lex.europa.eu/eli/reg/2008/1333/2026-08-18/eng'},S1334={name:'AB 1334/2008, Ek III',url:'https://eur-lex.europa.eu/eli/reg/2008/1334/2026-02-16'},SMOKE={name:'FSAI, duman aroması geçiş süreleri',url:'https://www.fsai.ie/Enforcement-and-Legislation/Legislation/Food-Legislation/Flavourings/Smoke-Flavourings'},CFR={name:'21 CFR 169.175 vanilya ekstraktı',url:'https://www.ecfr.gov/current/title-21/chapter-I/subchapter-B/part-169/subpart-B/section-169.175'};
 // mg per kg of food. Propylene glycol: 1 g/L in drinks, 3 g/kg elsewhere, from all sources. Triacetin is counted in the same group as a precaution.
 const carrierCap=(id,drink)=>id==='mpg'?(drink?1000:3000):id==='triacetin'?3000:null;
 const DRINK=new Set(['cola','beer','spirit','mineral','drink']);

 /* ---------- how much goes into the food ---------- */
 // Heat drives flavour off, cold dulls it, sugar and fat bodies need more.
 const NEEDS={bakery:[2.5,'fırında bir kısmı uçar',3.5],cereal:[2.5,'ekstrüderde bir kısmı uçar',3.5],icecream:[1.5,'soğuk tadı bastırır'],sorbet:[1.3,'soğuk tadı bastırır'],gummy:[2,'yoğun şeker tadı bastırır',4],candy:[2,'yoğun şeker ve ısı aromayı zayıflatır',12],gum:[10,'sakız mayası aromayı tutar',80],cream:[1.5,'yağ aromayı tutar',4],halva:[1.5,'yağ aromayı tutar',4],pan:[2,'yalnız yüzeyde kalır'],drink:[1,''],cola:[1,''],mineral:[.6,'şekersiz üründe tat daha belirgindir']};

 /* ---------- recipe pieces ---------- */
 const parse=s=>s.split(' ').filter(Boolean).map(x=>{const [id,v]=x.split(':');return {id,pct:Number(v)}}),sum=rows=>rows.reduce((a,r)=>a+r.pct,0);
 const fill=(rows,id)=>[...rows,{id,pct:r3(100-sum(rows))}],scale=(rows,to)=>{const s=sum(rows);const out=rows.map(r=>({...r,pct:r3(r.pct/s*to)}));out[0].pct=r3(out[0].pct+to-sum(out));return out};
 const JUICY=new Set(['Karpuz','Kavun','Mango','Böğürtlen','Yaban mersini','Nar','Greyfurt','Kivi','Armut','Erik','İncir','Tropik meyve','Orman meyveleri','Karışık meyve']);
 const SOLID=['vanillin','ethyl_vanillin','ethyl_maltol','furaneol','raspberry_ketone','methyl_cinnamate'];
 const names=ids=>{const l=ids.map(id=>get(id).name.replace(/ \(.*\)$/,'').toLocaleLowerCase('tr'));return l.length>1?l.slice(0,-1).join(', ')+' ve '+l.at(-1):l[0]||''};
 const W=['Tart','Terazide önce taşıyıcıyı, sonra aroma maddelerini ayrı küçük kaplara tartın. %1’in altındakileri 0,001 g duyarlı terazide tartın.','Aromada 0,1 g hata tadı değiştirir.','Çeker ocakta veya iyi havalandırılan yerde çalışın. Şişeleri hemen kapatın, doğrudan koklamayın.'];
 const REST=(out)=>['Dinlendir, süz, karşılaştır','Kapalı kapta 15–25 °C’de 24 saat bekletin. '+out+' Şahit numuneyle yan yana tadın.','Maddeler birbirine karışırken koku değişir. İlk saatte karar verilmez.','Kristal veya bulanıklık varsa 35 °C’de yeniden çözün. Geri gelirse aroma yükünü %20 azaltın.'];
 const FILLUP=(box)=>['Doldur ve etiketle',box+' Ad, lot, tarih, doz ve “doğrudan tüketilmez” yazısını koyun.','Işık, hava ve ısı uçucuları kaybettirir.','Yarım dolu kap bırakmayın, üstteki hava kokuyu bozar.'];
 const solids=rows=>rows.map(r=>r.id).filter(id=>SOLID.includes(id)),liquids=rows=>rows.map(r=>r.id).filter(id=>get(id).group==='aroma'&&!SOLID.includes(id));
 const dissolve=(rows,carrier)=>{const s=solids(rows),l=liquids(rows),out=[];
  if(s.length)out.push(['Katıları çöz',names(s)[0].toLocaleUpperCase('tr')+names(s).slice(1)+' maddelerini '+carrier+' içinde 40–45 °C’de, kapağı kapalı 20 dakika karıştırın. Berrak olunca 25 °C’ye soğutun.','Toz aroma maddeleri soğukta yavaş çözünür.','60 °C’yi geçmeyin, demir kap ve karıştırıcı kullanmayın.']);
  if(l.length)out.push(['Uçucuları ekle',names(l)[0].toLocaleUpperCase('tr')+names(l).slice(1)+' maddelerini 25 °C altında, yavaş karıştırarak verin. Kapağı kapatıp 15 dakika karıştırın.','Uçucu maddeler sıcakta kaybolur, bu yüzden en son girer.','Saf esterler ve uçucu yağlar yanıcıdır. Alevden ve kıvılcımdan uzak çalışın.']);return out};
 const NATURAL='“Doğal … aroması” yazmak için aroma maddelerinin en az %95’i adı geçen kaynaktan gelmelidir. Bu reçete bunu karşılamıyorsa etikete yalnız “aroma verici” yazılır.';

 // Each form: recipe, carrier, strength of the character materials and the steps.
 function forms(p,app){
  const out=[],add=(id,title,use,kind,rows,active,steps,x={})=>out.push({id,title,use,kind,rows,active,steps,...x}),n=p.name,lower=n.toLocaleLowerCase('tr');
  if(p.kind==='synth'){
   const core=parse(p.core),load=sum(core),ppm=load*10,pure=p.id==='vanilla';
   const ws=fill(core,'mpg'),os=fill(core,'triacetin');
   add('ws',n+' aroması · suda çözünen sıvı','Suya ve şuruba hemen karışır','water',ws,load,[W,...dissolve(ws,'propilen glikol'),REST('Sonra 5 µm süzün.'),FILLUP('Koyu cam, alüminyum veya HDPE kaba ağzına kadar doldurun.')],{label:'Suda çözünen sıvı',ppm,look:'Berrak, renksiz-açık sarı sıvı',density:'1,03–1,05',why:'Ana koku maddeleri tek tek seçildi, toplam aroma yükü %'+f(load)+'. 1 kg ürüne yaklaşık 1 g yeter.'});
   add('os',n+' aroması · yağda çözünen sıvı','Çikolata, krema, margarin ve bisküviye uyar','oil',os,load,[W,...dissolve(os,'triasetin'),REST('Sonra 5 µm süzün.'),FILLUP('Koyu cam veya alüminyum kaba ağzına kadar doldurun.')],{label:'Yağda çözünen sıvı',ppm,look:'Berrak, açık sarı sıvı',density:'1,14–1,16',why:'Triasetin hem yağa hem aroma maddelerine uyar, donmaz ve kokusuzdur.'});
   if(pure){
    const dry=parse('vanillin:10 ethyl_vanillin:10 md10:80');
    add('dry','Vanilya aroması · toz karışım','Kek, puding, toz içecek ve hamur karışımına girer','dry',dry,20,[W,['Ön karışım yap','Vanilin ve etil vanilini eşit ağırlıkta maltodekstrinle 5 dakika karıştırın, 500 µm eleyin.','Az miktardaki kuvvetli madde böyle eşit dağılır.','Toz vanilin statik yapar, kabı topraklayın.'],['Ana karışım','Kalan maltodekstrini ekleyip 15 dakika karıştırın. Üstten, ortadan ve alttan numune alıp aynı tadı verdiğini doğrulayın.','Eşit dağılım tadın her pakette aynı olmasını sağlar.','Fazla karıştırmak tozu ayırabilir.'],FILLUP('Nem geçirmeyen torbaya alın.')],{label:'Toz karışım',ppm:ppm*1.3,look:'Serbest akan beyaz-krem toz',why:'Kurutucu gerektirmez. Etil vanilin daha güçlü olduğu için maliyet düşer.'});
   }else{
    const dry=fill([...scale(core,2.5),{id:'silica',pct:2}],'md10');
    add('dry',n+' aroması · toza emdirilmiş','Kurutucu olmadan toz ürün verir','dry',dry,2.5,plate(dry,'maltodekstrin'),{label:'Toza emdirilmiş toz',ppm:ppm*1.2,look:'Serbest akan beyaz toz',why:'En hızlı toz yolu. Kısa raf ömrü için uygundur, aroma yüzeyde açıkta kalır.'});
    const oil=scale(core,4),spray=[...oil,{id:'mct',pct:4},{id:'gum_arabic',pct:16},{id:'md10',pct:16},{id:'water',pct:60}];
    add('spray',n+' aroması · sprey kurutma beslemesi','En uzun raf ömürlü toz, koku kapsül içinde kalır','spray',spray,4/.416,encapsulate(spray),{label:'Kapsüllü toz (sprey)',ppm:ppm*1.2,feed:true,look:'İnce, serbest akan toz',why:'Gam arabik yağ damlasını sarar, koku suya girince açılır.'});
   }
  }
  if(p.kind==='oil'){
   const [oil,tf,ppm]=OILS[p.id],citrus=!!tf;
   if(citrus){
    const ow=parse('water:68.2 gum_arabic:18 '+oil+':6.5 ester_gum:6.5 citric:0.5 na_citrate:0.2 k_sorbate:0.1');
    add('ow',n+' aroması · içecek emülsiyonu','Bulanık içecekte koku ve doğal meyve görünümü verir','ow',ow,6.5,[W,['Gamı aç','Potasyum sorbatı ve sitratı suda çözün. Gam arabiği 25–40 °C’de serpip 2 saat karıştırın, mümkünse bir gece dinlendirin.','Açılmamış gam damlayı saramaz.','Köpük çıkmadan sonraki adıma geçin.'],['Yağ fazını hazırla','Ester gamını '+names([oil])+' içinde 50 °C’de tamamen çözün, 25 °C’ye soğutun.','Ester gamı yağı ağırlaştırır, damla içeceğin üstüne çıkmaz.','Yağ fazı yoğunluğunu ölçün, hedef en az 0,95 g/mL.'],['Ön emülsiyon','Yağ fazını gam çözeltisine ince akışla, yüksek devirde 5 dakikada verin.','Kaba damla kırılır.','Sıcaklık 35 °C’yi geçmesin.'],['Homojenize et','250/50 bar basınçla iki geçiş yapın. Damla ortalaması 0,3–0,5 µm, en büyüğü 1 µm altında olsun.','Küçük damla halka yapmaz.','Mikroskopta 1 µm üstü damla görürseniz bir geçiş daha yapın.'],['Asitle ve doldur','Sitrik asidi az suyla açıp ekleyin, pH 4,0 ± 0,2 yapın. 50 µm süzüp doldurun, 4–15 °C’de saklayın.','Sorbat asitte çalışır.','Asidi yağdan önce vermeyin.']],{label:'O/W aroma emülsiyonu',ppm,look:'Süt beyazı, akışkan sıvı',why:'Uçucu yağ suda çözünmez. Gam arabik ve ağırlaştırıcı ile içecekte asılı kalır.'});
    const ws=parse(tf+':1.5 ps80:1 mpg:97.5');
    add('ws',n+' aroması · berrak içecek için sıvı','Berrak içecekte bulanıklık yapmaz','water',ws,1.5,[W,['Yağı emülgatöre al','Terpensiz yağı polisorbat 80 ile 25 °C’de 10 dakika karıştırın.','Yağ önce emülgatörle karışırsa suda daha iyi açılır.','Normal soğuk sıkım yağ kullanmayın, terpenler suda bulanır.'],['Propilen glikolü ver','Propilen glikolü yavaş ekleyip kapalı kapta 20 dakika karıştırın.','Aromayı suya taşır ve dozlamayı kolaylaştırır.','Bulanırsa yağı %1’e indirin.'],REST('Sonra 1 µm süzün.'),FILLUP('Koyu cam veya alüminyum kaba ağzına kadar doldurun.')],{label:'Suda çözünen berrak sıvı',ppm:10,look:'Berrak, açık sarı sıvı',density:'1,03–1,04',why:'Terpensiz yağ, normal yağdan kat kat güçlüdür. Az miktarı yeter ve berrak kalır.'});
   }else{
    const ws=parse(oil+':1 ps80:1 mpg:98');
    const ow=parse('water:71.2 gum_arabic:18 '+oil+':6 mct:4 citric:0.5 na_citrate:0.2 k_sorbate:0.1');
    add('ow',n+' aroması · O/W emülsiyon','Sos, süt ürünü ve şurupta güçlü tat verir','ow',ow,6,[W,['Gamı aç','Potasyum sorbatı ve sitratı suda çözün. Gam arabiği 25–40 °C’de serpip 2 saat karıştırın.','Açılmamış gam damlayı saramaz.','Köpük çıkmadan sonraki adıma geçin.'],['Yağ fazını hazırla',names([oil])[0].toLocaleUpperCase('tr')+names([oil]).slice(1)+' ile orta zincirli yağı 25 °C’de karıştırın.','Orta zincirli yağ damlanın zamanla büyümesini önler.','Uçucu yağı çıplak elle tutmayın.'],['Ön emülsiyon ve homojenizasyon','Yağ fazını gam çözeltisine 5 dakikada verin. 250/50 bar basınçla iki geçiş yapın, damla 1 µm altında olsun.','Küçük damla üste çıkmaz.','Sıcaklık 35 °C’yi geçmesin.'],['Asitle ve doldur','Sitrik asidi az suyla açıp ekleyin, pH 4,0 ± 0,2 yapın. 50 µm süzüp doldurun, 4–15 °C’de saklayın.','Sorbat asitte çalışır.','Asidi yağdan önce vermeyin.']],{label:'O/W aroma emülsiyonu',ppm,look:'Süt beyazı, akışkan sıvı',late:p.id==='mint'||p.id==='anise'?0:-4,why:'Yağ yükü sıvı biçimden altı kat fazladır. Ağırlaştırıcı yoktur, ince içecekte halka yapabilir.'});
    add('ws',n+' aroması · suda dağılan sıvı','Sos, içecek ve salamuraya sıvı olarak girer','water',ws,1,[W,['Yağı emülgatöre al',names([oil])[0].toLocaleUpperCase('tr')+names([oil]).slice(1)+' ile polisorbat 80’i 25 °C’de 10 dakika karıştırın.','Yağ önce emülgatörle karışırsa suda daha iyi açılır.','Yağı çıplak elle tutmayın, cildi yakabilir.'],['Propilen glikolü ver','Propilen glikolü yavaş ekleyip kapalı kapta 20 dakika karıştırın.','Aromayı suya taşır ve dozlamayı kolaylaştırır.','Bulanırsa yağı %0,5’e indirin.'],REST('Sonra 5 µm süzün.'),FILLUP('Koyu cam veya alüminyum kaba ağzına kadar doldurun.')],{label:'Suda dağılan sıvı',ppm:Math.min(ppm,10),weak:ppm>20,late:ppm>20?-14:0,look:'Berrak veya çok hafif puslu sıvı',density:'1,03–1,04',why:'AB’de aroma vericide polisorbat sınırı kiloda 10 gramdır. Bu yüzden emülgatör %1’de tutuldu, yağ da ona göre az.'});
   }
   const os=fill(parse(oil+':10 toco_mix:0.1'),'triacetin');
   add('os',n+' aroması · yağda çözünen sıvı','Çikolata, bisküvi, sakız ve yağlı sosa uyar','oil',os,10,[W,['Karıştır','Triasetine önce karışık tokoferolü, sonra '+names([oil])+' ekleyin. 25 °C’de kapalı kapta 20 dakika karıştırın.','Triasetin yoğun yağı dozlanabilir hâle getirir, tokoferol acımayı yavaşlatır.','Isıtmayın, koku uçar.'],REST('Sonra 5 µm süzün.'),FILLUP('Koyu cam veya alüminyum kaba ağzına kadar doldurun.')],{label:'Yağda çözünen sıvı',ppm,look:'Berrak sıvı',density:'1,10–1,14',why:'Yüzde 10 yağ yükü, dozu gram düzeyinde tutar.'});
   const salty=['garlic','onion','oregano','clove','cinnamon'].includes(p.id),base=salty&&p.id!=='cinnamon'?'salt':'md10',dry=parse(oil+':1 silica:2 '+base+':97');
   add('dry',n+' aroması · '+(base==='salt'?'tuza':'toza')+' emdirilmiş',base==='salt'?'Çeşni, et ve sosta hemen kullanılır':'Toz içecek ve hamur karışımına girer','dry',dry,1,plate(dry,base==='salt'?'kuru ince tuz':'maltodekstrin'),{label:base==='salt'?'Tuza emdirilmiş toz':'Toza emdirilmiş toz',ppm,look:'Serbest akan toz',why:'Uçucu yağ çok güçlüdür. Taşıyıcıya emdirmek tartım hatasını azaltır.'});
   const spray=parse(oil+':8 gum_arabic:16 md10:16 water:60');
   add('spray',n+' aroması · sprey kurutma beslemesi','En uzun raf ömürlü toz, koku kapsül içinde kalır','spray',spray,8/.416,encapsulate(spray),{label:'Kapsüllü toz (sprey)',ppm,feed:true,look:'İnce, serbest akan toz',why:'Kuru maddenin %20’si yağdır. Daha fazlası yüzey yağını ve acımayı artırır.'});
   const clean=parse(oil+':10 ho_sunflower:90');
   add('clean','E-kodsuz '+lower+' aroması · yağda','Yalnız uçucu yağ ve ayçiçek yağı','oil',clean,10,[W,['Karıştır',names([oil])[0].toLocaleUpperCase('tr')+names([oil]).slice(1)+' maddesini yüksek oleik ayçiçek yağına ekleyin, 25 °C’de kapalı kapta 20 dakika karıştırın.','İkisi de yağ olduğu için emülgatör gerekmez.','Yağın peroksit değeri 2 meq/kg altında olsun.'],REST('Sonra 10 µm süzün.'),FILLUP('Azotla kapatılmış koyu kaba doldurun, 4–15 °C’de saklayın.')],{label:'Yağda çözünen sıvı',ppm,look:'Berrak, açık sarı yağ',density:'0,90–0,92',why:'E kodu taşımaz. Uçucu yağın tamamı adı geçen bitkiden geliyorsa “doğal” ibaresine en yakın yoldur.'});
   if(base==='salt'){const ec=parse(oil+':1 rice_flour:6 salt:93');add('cleandry','E-kodsuz '+lower+' aroması · tuzda','Silisyum dioksit yerine pirinç unu kullanır','dry',ec,1,plate(ec,'kuru ince tuz','pirinç unu'),{label:'Tuza emdirilmiş toz',ppm,look:'Serbest akan toz',why:'Pirinç unu yağı emer ve topaklanmayı azaltır, silisyum kadar güçlü değildir.'})}
  }
  if(p.id==='vanilla'){
   const ex=parse('vanilla_bean:9.5 ethanol:26.5 water:64');
   add('extract','Vanilya ekstraktı · kendi ekstraksiyonunuz','Gerçek vanilya çubuğundan, E kodu olmadan','water',ex,9.5,[['Çubuğu hazırla','Nemi %20–25 olan vanilya çubuğunu 3–5 mm kesin. Toz yapmayın.','Küçük parça hızlı verir, toz kolonu tıkar.','Çubuğun vanilin ve nemini tedarikçi analizinden yazın.'],['Alkollü suyu hazırla','Gıda alkolü ve suyu karıştırıp hacimce %35 alkole ayarlayın.','Vanilin ve reçineler bu alkolde birlikte çözünür.','Etanol çok yanıcıdır. Ex-proof alan, topraklama ve havalandırma şarttır.'],['Kolonda dolaştır','Çubuğu kolona gevşek doldurun. Sıvıyı 40–45 °C’de, kapalı devrede 48–72 saat dolaştırın.','Sıvıyı dolaştırmak bekletmeden daha hızlı çeker.','45 °C üstünde koku kaybolur, alkol buharı artar.'],['Süz ve olgunlaştır','100 µm, sonra 5 µm süzün. Cam veya paslanmaz kapta 15–20 °C’de en az 30 gün dinlendirin.','Dinlenirken sert alkol kokusu yumuşar.','Posadaki alkolü geri kazanın, kanalizasyona vermeyin.'],['Ölç ve ayarla','Alkol, vanilin ve °Bx ölçün. Lotları karıştırıp kendi vanilin hedefinize getirin.','Her hasadın gücü farklıdır.','Seyreltirseniz alkolün %35’in altına inmediğini doğrulayın.']],{label:'Alkollü ekstrakt',ppm:95*8,look:'Berrak, kahverengi sıvı',density:'0,95–0,98',fire:true,why:'ABD standardı: litrede yaklaşık 100 g vanilya çubuğu ve hacimce en az %35 alkol. Bu reçete o tek katlı ekstraktın başlangıcıdır.',src:CFR});
   const sugar=parse('vanilla_bean:5 sucrose:95');
   add('sugar','E-kodsuz vanilya tozu · çubuktan','Kahverengi benekli, doğal vanilya görünümü','dry',sugar,5,[W,['Birlikte öğüt','Kuru vanilya çubuğunu (nem %8 altı) şekerin beşte biriyle soğutmalı değirmende 300 µm altına öğütün.','Şeker yağlı çubuğun yapışmasını önler.','Değirmen ısınırsa koku kaybolur, ara verin.'],['Karıştır','Kalan şekerle 10 dakika karıştırın, 500 µm eleyin.','Benekler eşit dağılır.','Topak varsa çubuk nemlidir, 40 °C’de kurutun.'],FILLUP('Nem geçirmeyen torbaya alın.')],{label:'Toz karışım',ppm:400,look:'Siyah benekli beyaz toz',why:'Etikette vanilya çubuğu ve şeker yazar.'});
  }
  if(p.kind==='smoke'){
   const clean=parse('paprika_smoked:42 salt_smoked:33 yeast_extract:12 onion:6 garlic:4 black_pepper:1.5 rice_flour:1.5');
   add('clean','E-kodsuz tütsü tadı · füme biber ve füme tuz','Duman aroması kullanmadan tütsü tadı verir','dry',clean,75,[W,['Ele ve ön karışım yap','Bütün tozları 800 µm eleyin. Sarımsak, karabiber ve pirinç ununu füme tuzun bir bölümüyle 5 dakika karıştırın.','Az miktardaki baharat eşit dağılır.','Topaklı baharatı kullanmayın.'],['Ana karışım','Kalanları ekleyip 12 dakika karıştırın.','Füme biber rengi ve tütsüyü birlikte verir.','Karıştırıcıyı yarıdan fazla, dörtte üçten az doldurun.'],FILLUP('Koku geçirmeyen çok katlı torbaya alın.')],{label:'Toz karışım',ppm:75*80,look:'Kırmızı-kahverengi toz',why:'Tütsülenmiş baharat ve tuz, “duman aroması” sayılan sıvı ürünlerden ayrı değerlendirilir. AB’deki kısıtlamaya karşı en sağlam yol budur.'});
   const oily=parse('aroma_os:10 ho_sunflower:90');
   add('os','Tütsü notası · yağda çözünen sıvı','Marine yağı, sos ve cips yağına girer','oil',oily,10,simple('yüksek oleik ayçiçek yağı','aroma_os'),{label:'Yağda çözünen sıvı',ppm:100,look:'Berrak yağ',density:'0,90–0,93',why:'Tedarikçiden duman aroması içermeyen, izinli maddelerle kurulmuş tütsü bileşimi isteyin.'});
   const dry=parse('smoke:3 md10:95 silica:2');
   add('dry','Duman aroması · toz seyreltme','Yalnız izni süren ürün ve ülke için','dry',dry,3,plate(dry,'maltodekstrin'),{label:'Toza emdirilmiş toz',ppm:60,look:'Açık kahverengi toz',late:-35,why:'Klasik yol budur, ama AB’de izinleri bitiyor. Yalnız karşılaştırma ve izinli pazar için.'});
  }
  if(p.kind==='meat'){
   const a=parse('process_flavour:28 yeast_extract:18 salt:28 ig:0.8 onion:6 garlic:3 black_pepper:0.7 md10:14.5 silica:1');
   add('dry',n+' aroması · toz, güçlü','Bulyon, cips, köfte ve çorbaya girer','dry',a,28,blendDry(),{label:'Toz karışım',ppm:28*50,look:'Açık kahverengi toz',why:'Et karakterini ısıl işlem aroması, gövdeyi maya ekstraktı, uzun tadı ribonükleotit verir.'});
   const c=parse('process_flavour:25 yeast_extract:26 salt:28 onion:8 garlic:4 black_pepper:1 rice_flour:8');
   add('clean','E-kodsuz '+lower+' aroması · toz','Ribonükleotit ve silisyum içermez','dry',c,25,blendDry(),{label:'Toz karışım',ppm:25*60,look:'Açık kahverengi toz',why:'Umami yalnız maya ekstraktından gelir. Tadı biraz daha kısa sürer.'});
   const o=parse('aroma_os:10 ho_sunflower:90');
   add('os',n+' aroması · yağda çözünen sıvı','Marine yağı ve cips yağına girer','oil',o,10,simple('yüksek oleik ayçiçek yağı','aroma_os'),{label:'Yağda çözünen sıvı',ppm:100,look:'Berrak yağ',density:'0,90–0,93',why:'Kızartma ve kavurma notası yağda daha uzun kalır.'});
  }
  // A bought compound, diluted: the usual route of a flavour blender, and the only honest one for complex profiles.
  if(p.kind==='synth'||p.kind==='blend'){
   const k=parse('aroma_ws:15 mpg:85');add('compound',n+' aroması · hazır konsantreden sıvı','Tedarikçinin yoğun aroması seyreltilir','water',k,15,simple('propilen glikol','aroma_ws'),{label:'Suda çözünen sıvı',ppm:150,look:'Berrak sıvı',density:'1,03–1,05',late:p.kind==='synth'?-12:0,why:p.kind==='synth'?'Koku uzmanınız yoksa en güvenli başlangıçtır. Bileşim tedarikçide kalır.':'Bu tat onlarca maddenin dengesidir. Tek tek madde yazmak yanıltıcı olur, belgeli konsantreden başlamak doğrudur.'});
  }
  if(p.kind==='blend'){
   const o=parse('aroma_os:12 triacetin:88');add('os',n+' aroması · yağda çözünen sıvı','Çikolata, krema ve bisküviye uyar','oil',o,12,simple('triasetin','aroma_os'),{label:'Yağda çözünen sıvı',ppm:120,look:'Berrak sıvı',density:'1,12–1,16',why:'Triasetin yağlı ürüne karışır ve donmaz.'});
   const d=parse('aroma_os:2.5 silica:2 md10:95.5');add('dry',n+' aroması · toza emdirilmiş','Kurutucu olmadan toz ürün verir','dry',d,2.5,plate(d,'maltodekstrin'),{label:'Toza emdirilmiş toz',ppm:120,look:'Serbest akan toz',why:'En hızlı toz yolu. Aroma yüzeyde açıkta kaldığı için raf ömrü kısadır.'});
   const s=parse('aroma_os:8 gum_arabic:16 md10:16 water:60');add('spray',n+' aroması · sprey kurutma beslemesi','En uzun raf ömürlü toz','spray',s,8/.416,encapsulate(s),{label:'Kapsüllü toz (sprey)',ppm:120,feed:true,look:'İnce, serbest akan toz',why:'Gam arabik kokuyu kapsül içinde tutar.'});
  }
  if(['synth','blend'].includes(p.kind)){
   const c=parse('aroma_nat:12 ho_sunflower:88');add('clean','E-kodsuz doğal '+lower+' aroması · yağda','Doğal aroma preparatı ve ayçiçek yağı','oil',c,12,simple('yüksek oleik ayçiçek yağı','aroma_nat'),{label:'Yağda çözünen sıvı',ppm:150,look:'Berrak, açık sarı yağ',density:'0,90–0,93',late:p.id==='vanilla'?-10:0,why:'Aroma preparatı adı geçen kaynaktan alınmışsa “doğal” ibaresine en yakın yoldur. Belgesini tedarikçiden isteyin.'});
   if(['strawberry','apple','peach','cherry','raspberry','pineapple','grape'].includes(p.id)||JUICY.has(p.name)){const j=parse('fruit_essence:40 fruit_conc:45 lemon_juice:3 water:12');add('fruit','E-kodsuz '+lower+' özü · meyve suyundan','Meyvenin buharından alınan koku ve kendi konsantresi','water',j,40,[W,['Karıştır','Aynı meyvenin konsantresini suyla açın, konsantre limon suyuyla pH 3,2–3,6 yapın. Meyve suyu aromasını 15 °C altında en son verin.','Koku maddesi ısınınca ilk uçan kısımdır.','Kabı açık bırakmayın.'],['Pastörize et','Kapalı eşanjörde 90 °C’de 15 saniye, hemen 10 °C’ye soğutun.','Koruyucu yoktur, güvenliği ısı ve soğuk sağlar.','Açık tankta ısıtmayın, kokunun çoğu kaybolur.'],FILLUP('Steril torbaya veya tam dolu şişeye alın, 0–4 °C’de saklayın.')],{label:'Meyve bazlı sıvı',ppm:40*120,look:'Meyvenin kendi renginde sıvı',density:'1,10–1,15',late:-6,why:'Etikette meyve suyu konsantresi ve meyve aroması yazar. Dozu yüksektir, ucuz değildir.'})}
  }
  const herb=herbOf(p);
  if(herb){
   const k=parse('herb_dry:15 ethanol:50 water:35');
   add('tincture',n+' ekstraktı · kendi kolonunuz','Kurutulmuş bitkiden, E kodu olmadan','water',k,15,[['Bitkiyi hazırla','Nemi %10’un altında, 2–4 mm kesilmiş '+herb+' kullanın. Toz yapmayın.','Küçük parça hızlı verir, toz kolonu tıkar.','Tür, hasat yılı ve uçucu yağ oranını tedarikçi analizinden yazın.'],['Çözücüyü hazırla','50 kg gıda alkolüyle 35 kg suyu karıştırın. Hacimce yaklaşık %66 alkol olur.','Alkol uçucu yağı, su tat maddelerini alır.','Etanol çok yanıcıdır. Ex-proof alan, topraklama ve havalandırma şarttır.'],['Kolonu doldur ve ıslat','Bitkiyi gevşek doldurun, çözücüyle ıslatıp 2 saat bekletin.','Kuru yatakta sıvı hep aynı yoldan akar.','Kolonun üstünde %20 boşluk bırakın, bitki şişer.'],['Çek','Sıvıyı 25–35 °C’de, kapalı devrede 12–24 saat dolaştırın. Her 4 saatte kırılma indisi ölçün, iki ölçüm aynıysa durun.','Ölçüm, bitkinin artık vermediğini gösterir.','40 °C üstünde uçucu koku kaybolur.'],['Süz ve dinlendir','100 µm, sonra 5 µm süzün. 4 °C’de 48 saat bekletip yeniden süzün.','Soğukta çöken mum ve reçine ayrılır, ürün sonra bulanmaz.','Posadaki alkolü geri kazanın, kanalizasyona vermeyin.'],['Ölç ve ayarla','Alkol, yoğunluk ve kuru maddeyi ölçün, şahitle tadın. Zayıfsa vakumda 40 °C altında koyulaştırın.','Her hasadın gücü farklıdır.','Koyulaştırırken ilk çıkan alkol kokuyu taşır, ayrı toplayıp geri ekleyin.']],{label:'Alkollü ekstrakt',herb,ppm:450,look:'Berrak, yeşil-kahverengi sıvı',density:'0,90–0,93',fire:true,why:'Ham maddeyi kendi kolonunuzda işler. Saf uçucu yağ için buhar damıtma gerekir, bu yol kokuyla birlikte bitkinin tadını da verir.'});
  }
  if(app==='gum'&&['oil','synth','blend'].includes(p.kind)){
   const oil=p.kind==='oil'?OILS[p.id][0]:null,k=oil?parse(oil+':70 mct:30'):parse('aroma_os:60 mct:40');
   add('neat',n+' aroması · sakız için yoğun yağ','Sakız mayasına doğrudan girer','oil',k,oil?70:60,simple('orta zincirli yağ',oil||'aroma_os'),{label:'Yoğun aroma yağı',ppm:oil?OILS[p.id][2]:600,look:'Berrak sıvı',density:'0,88–0,95',why:'Sakız, içecekten onlarca kat fazla aroma ister. Su ve propilen glikol mayayı yumuşatır, bu yüzden yoğun yağ gerekir.'});
  }
  return out;
 }
 function plate(rows,carrier,flow='silisyum dioksit'){
  const wet=names(liquids(rows).length?liquids(rows):rows.filter(r=>get(r.id).group==='aroma'||r.id==='smoke').map(r=>r.id)),s=solids(rows);
  return [W,['Taşıyıcıyı hazırla',carrier[0].toLocaleUpperCase('tr')+carrier.slice(1)+' nemi %'+(/tuz/.test(carrier)?'0,2':'5')+' altında olsun. 500 µm eleyip karıştırıcıya alın.'+(s.length?' Önce '+names(s)+' tozlarını az taşıyıcıyla ön karışım yapın.':''),'Nemli taşıyıcı yağı emmez, topaklanır.','Karıştırıcının yarısından fazlasını, dörtte üçünden azını doldurun.'],
   ['Aromayı püskürt',wet[0].toLocaleUpperCase('tr')+wet.slice(1)+' karışımını dönen toza 5 dakikada ince püskürtün, 10 dakika daha karıştırın.','Yavaş vermek ıslak topak oluşturmaz.','Sıcaklık 30 °C altında kalsın, kapağı kapalı tutun.'],
   ['Akışı düzelt',flow[0].toLocaleUpperCase('tr')+flow.slice(1)+' ekleyip 5 dakika karıştırın, 1 mm eleyin.','Yüzeydeki yağı emer, toz akar.','Elek üstünde kalan topağı ezip geri vermeyin, tartıp kaydedin.'],FILLUP('Alüminyum katlı torbaya alın, 25 °C altında saklayın.')];
 }
 function encapsulate(rows){
  return [W,['Duvarı aç','Gam arabik ve maltodekstrini 40–50 °C suda 2 saat karıştırın, 25 °C’ye soğutun.','Tam açılan gam yağ damlasını sarar.','Kuru madde %40 olmalı. Refraktometre değerini ilk partide kaydedin.'],
   ['Yağ fazını ver',(names(liquids(rows))+(rows.some(r=>r.id==='mct')?' ile orta zincirli yağı karıştırıp':' maddesini'))+' rotor-statorla 5 dakikada verin.'+(solids(rows).length?' Toz aroma maddelerini önce bu yağda 40 °C’de çözün.':''),'Kaba damla kırılır.','Köpük kesici gerekmeden önce devri düşürün.'],
   ['Homojenize et','200/50 bar, iki geçiş. Damla 1 µm altında olsun.','Küçük damla kururken içeride kalır.','Beslemeyi 4 saat içinde kurutun.'],
   ['Sprey kurut','Giriş 165–180 °C, çıkış 85–95 °C. Besleme debisini çıkış sıcaklığına göre ayarlayın.','Çıkış çok düşükse toz nemli kalır, çok yüksekse koku uçar.','Alkollü veya düşük parlama noktalı aromada patlama riskini değerlendirin.'],
   ['Soğut ve paketle','Tozu 30 °C altına soğutun, 300 µm eleyin. Nem en çok %4, yüzey yağı en çok 1 g/100 g toz.','Sıcak torbalanan toz topaklanır.','100 kg beslemeden kuramsal '+f(40/.96,1)+' kg toz çıkar. Farkı siklon ve duvar kaybı olarak yazın.']];
 }
 const simple=(carrier,id)=>[W,['Karıştır',names([id])[0].toLocaleUpperCase('tr')+names([id]).slice(1)+' maddesini '+carrier+' içine 25 °C altında yavaş verin, kapalı kapta 20 dakika karıştırın.','Konsantre, taşıyıcıyla dozlanabilir güce iner.','Konsantrenin taşıyıcısı farklıysa önce 10 g ile uyum denemesi yapın, ayrılma arayın.'],REST('Sonra 5 µm süzün.'),FILLUP('Koyu cam veya alüminyum kaba ağzına kadar doldurun.')];
 const blendDry=()=>[W,['Ele ve ön karışım yap','Tozları 800 µm eleyin. %3’ün altındaki maddeleri tuzun bir bölümüyle 5 dakika karıştırın.','Az miktardaki madde eşit dağılır.','Maya ekstraktı nem çeker, açık bırakmayın.'],['Ana karışım','Kalanları ekleyip 12 dakika karıştırın, 1 mm eleyin. Üç noktadan alınan numunede tuz farkı %5’i geçmesin.','Tuz ölçümü karışımın eşitliğini en kolay gösteren testtir.','Fazla karıştırmak tozu ayırır.'],FILLUP('Alüminyum katlı torbaya alın, nem %60 altında saklayın.')];

 /* ---------- advice ---------- */
 const TIPS={
  orange:['Bilin','Portakal yağı havayla acır, birkaç haftada reçine kokusu gelir. Küçük kap, azot ve 4–10 °C kullanın.'],lemon:['Bilin','Limon kokusunun ana maddesi sitral asitte bozulur ve yabancı tat verir. Asitli üründe raf ömrünü ayrıca deneyin.'],
  mint:['Müşteriye sorun','Nane yağındaki pulegon sınırlıdır: AB’de naneli alkolsüz içecekte 20, sakızda 350 mg/kg. Tedarikçiden pulegon analizi isteyin.',S1334],cinnamon:['Müşteriye sorun','Tarçındaki kumarin sınırlıdır: AB’de ince fırın ürününde 15, geleneksel tarçınlı ürünlerde 50 mg/kg. Düşük kumarinli (Seylan) kaynak isteyin.',S1334],
  cherry:['Bilin','Benzaldehit havayla benzoik aside döner ve dipte kristal bırakır. Kabı tam dolu tutun.'],strawberry:['Bilin','Furaneol demir ve oksijenle kararır. Paslanmaz veya cam kap ve azot kullanın.'],raspberry:['Bilin','Ahududu ketonu soğukta kristalleşebilir. Numuneyi 4 °C’de bir hafta bekletip bakın.'],
  vanilla:['Bilin','Vanilin demirle temas ederse morarır. Paslanmaz, cam veya plastik ekipman kullanın. Etil vanilin doğada bulunmaz, “doğal” yazılamaz.'],grape:['Bilin','Metil antranilat, vanilin ve benzaldehit gibi maddelerle birleşip sarı-turuncu renk verir. Başka aromayla karıştırmadan önce bekletip bakın.'],
  butter:['Kullanmayın','Diasetil önermedim. Buharını solumak akciğere kalıcı zarar verebilir. Bu reçete tereyağı notasını asetoin ve laktonla verir.'],caramel:['Bilin','Etil maltol demirle kırmızıya döner. Demir kap ve sert su kullanmayın.'],
  smoke:['Kullanmayın','AB, duman aromalarının iznini yenilemedi. Çorba, cips ve sos gibi ürünlerde süre 1 Temmuz 2026’da doldu, et, balık ve peynirde 1 Temmuz 2029’da doluyor.',SMOKE],garlic:['Ekipman','Sarımsak ve soğan yağının kokusu hatta kalır. Ayrı hat veya son sıra planlayın, contaları değiştirin.'],clove:['Bilin','Karanfil yağı çok güçlüdür ve ağzı uyuşturur. Dozu küçük adımlarla artırın.'],
  meat:['Müşteriye sorun','Isıl işlem aromasının ham maddesi (hayvansal, soya, buğday) helal, vegan ve alerjen beyanını değiştirir. Belge isteyin.'],coconut:['Bilin','Laktonlar ağızda uzun kalır. Dozu artırırken sabunsu tat gelirse azaltın.']};
 TIPS.onion=TIPS.garlic;
 const TASTE={water:'%8 şeker ve %0,1 sitrik asit içeren suya {doz} g/L koyun, 20 °C’de tadın. Asitsiz ürün içinse %8 şekerli suda tadın.',ow:'%8 şeker ve %0,1 sitrik asit içeren suya {doz} g/L koyup tadın, orta dozu şişede 48 saat bekletin. Boyunda halka veya dipte tortu olmamalı.',oil:'45 °C’de eritilmiş beyaz çikolataya veya ayçiçek yağına {doz} g/kg koyun, ertesi gün tadın.',dry:'Ilık suda veya sade cips üstünde {doz} g/kg ile tadın. Torbayı 7 gün 40 °C’de bekletip koku kaybını karşılaştırın.',spray:'Tozu %8 şekerli suda {doz} g/L ile tadın. 7 gün 40 °C’de bekleyen numuneyle karşılaştırın, yüzey yağını ölçtürün.'};
 // Carrier limits hold for every recipe, also one that a model wrote.
 function limits(rows){const out=[],has=id=>rows.some(r=>r.id===id);
  if(has('mpg'))out.push({tag:'Bilin',text:'Propilen glikol bütün kaynaklardan içecekte litrede 1 gramı, diğer gıdada kiloda 3 gramı geçmemeli. Müşterinin başka aroma ve renklerini de sayın.',source:S1333});
  if(has('ps80'))out.push({tag:'Bilin',text:'AB’de polisorbat, aroma vericinin kilosunda en çok 10 gram olabilir. Daha berrak olsun diye artırmayın. Baharat oleoresinli aromada sınır son gıdada kiloda 1 gramdır.',source:S1333});
  return out;
 }
 function advice(p,x,b){
  const out=[],tip=TIPS[p.id];
  if(tip)out.push({tag:tip[0],text:tip[1],...tip[2]?{source:tip[2]}:{}});
  out.push(...limits(x.rows));
  out.push({tag:'Deneyin',text:TASTE[x.kind].replace('{doz}',x.doseText)},{tag:'Satın alırken',text:'Her madde için gıda sınıfı belgesi, saflık, alerjen ve taşıyıcı beyanı, güvenlik bilgi formu isteyin. Parlama noktasına göre depo seçin.'});
  out.push({tag:'Müşteriye sorun',text:'Ürünün en yüksek sıcaklığını, pH’ını, yağ oranını ve satılacağı ülkeyi öğrenin. Dozu ve biçimi bunlar belirler.'},{tag:'Etiket',text:NATURAL+' Kuralı 1334/2008 ve Türk Gıda Kodeksi Aroma Vericiler Yönetmeliği’nden doğrulayın.'});
  const order=['Kullanmayın','Bilin','Deneyin','Satın alırken','Müşteriye sorun','Ekipman','Etiket'];return out.sort((a,z)=>order.indexOf(a.tag)-order.indexOf(z.tag));
 }

 /* ---------- teaching ---------- */
 // id: [what, duties, too little, too much] when the material is part of a flavouring.
 const TEACH={herb_dry:['Kurutulup kesilmiş yaprak, kabuk, tohum veya çiçek',['Kokuyu ve tadı verir'],'Ekstrakt zayıf kalır','Acı tat, çözücü bitkiyi kaplamaz'],mpg:['Renksiz, hafif tatlı, suyla karışan sıvı',['Aroma maddelerini çözer ve suya taşır','Kokuyu sıvıda tutar','Mikrop üremesini zorlaştırır'],'Aroma tam çözünmez, kristal kalır','Son gıdada sınır aşılır, acımsı tat gelir'],triacetin:['Gliserin ve sirke asidinden yapılan, donmayan sıvı',['Yağda çözünen aromayı seyreltir','Yağa ve çikolataya su katmadan karışır'],'Aroma fazla yoğun kalır, tartım hatası büyür','Acımsı tat ve sınır aşımı'],
  ps80:['Yağı suda dağıtan emülgatör',['Uçucu yağı küçük damlalara böler'],'Suda yağ halkası oluşur','Sabunsu tat, aroma vericide kiloda 10 g sınırı aşılır'],gum_arabic:['Akasya ağacının gamı',['Yağ damlasını sarar','Kururken koku için kabuk kurar'],'Yüzeyde yağ kalır, koku kaybolur','Çözelti koyulaşır, kurutucuya zor basılır'],
  md10:['Nişastadan gelen, az tatlı toz',['Güçlü aromayı seyreltir','Tozun tartılmasını ve akmasını kolaylaştırır'],'Toz yapışır, doz zor ayarlanır','Aroma zayıflar'],silica:['Çok ince, emici mineral toz',['Yağı emer, tozu akıcı tutar'],'Toz topaklanır','Tozuma ve kuru his'],salt:['İnce kuru tuz',['Uçucu yağı yüzeyinde taşır','Ağırlığıyla eşit dağılım sağlar'],'Yağ topaklanır','Son ürünün tuzu artar'],
  mct:['Kokusuz, acımayan hafif yağ',['Uçucu maddeyi seyreltir, damlanın büyümesini önler'],'Damla zamanla büyür','Aroma yükü düşer'],ho_sunflower:['Acımaya dayanıklı ayçiçek yağı',['Aromayı E kodu olmadan taşır'],'Koku fazla yoğun kalır','Aroma zayıflar'],ester_gum:['Çam reçinesinden yapılan ağırlaştırıcı',['Uçucu yağın yoğunluğunu suya yaklaştırır'],'Şişe boynunda yağ halkası oluşur','Reçinemsi acı tat ve sınır aşımı'],
  water:['Arıtılmış su',['Gamı ve asidi çözer'],'Karışım çok koyulaşır','Kuru madde düşer, kurutma uzar'],citric:['Limon asidi',['pH’ı düşürür, koruyucuyu çalıştırır'],'Koruyucu zayıf kalır','Ekşi tat'],na_citrate:['Sitrik asidin tuzu',['pH’ın oynamasını önler'],'pH kayar','Tuzlumsu tat'],toco_mix:['E vitamini karışımı',['Uçucu yağın acımasını yavaşlatır'],'Yağ erken acır','Ters etkiyle acıma hızlanabilir'],
  sucrose:['İnce toz şeker',['Vanilya çubuğunu öğütürken yapışmayı önler','Tatlılık ve hacim verir'],'Çubuk değirmende topaklanır','Vanilya zayıflar'],ethanol:['Gıda sınıfı alkol',['Vanilin ve reçineleri birlikte çözer','Ekstraktı bozulmadan saklar'],'Koku eksik çekilir, ekstrakt bozulabilir','Sert alkol kokusu, yanma riski'],rice_flour:['İnce pirinç unu',['Yağı emer, topaklanmayı azaltır'],'Toz topaklanır','Kumlu his'],lemon_juice:['Konsantre limon suyu',['pH’ı E kodu olmadan düşürür'],'pH yüksek kalır','Limon tadı öne çıkar']};
 // Why this percentage, in numbers the reader can check.
 function reason(r,x){
  const m=get(r.id);if(['extract','tincture'].includes(x.id))return r.id==='ethanol'?'Suyla birlikte hacimce yaklaşık %'+(x.id==='extract'?35:66)+' alkol verir. Koku ve reçine bu güçte birlikte çözünür.':r.id==='water'?'Alkolü istenen güce indirir, suda çözünen tat maddelerini alır.':'Sıvının bitkiyi tamamen kaplamasına izin veren en yüksek orandır. Daha çoğu sıvının dolaşmasını engeller.';
  if(r.pct===Math.max(...x.rows.map(y=>y.pct))&&m.group!=='aroma')return 'Kalanı tamamlar. Aromayı tartılabilir ve dozlanabilir güce indirir.';
  if(m.group==='aroma'||r.id==='smoke')return 'Önerilen dozda ('+f(x.doseMid,2)+' g/kg) müşterinin ürününe kiloda yaklaşık '+f(x.doseMid*(x.feed?r.pct/.416:r.pct)*10,1)+' mg verir.';
  return ({gum_arabic:'Yağ fazının yaklaşık '+f(r.pct/Math.max(.01,x.rows.filter(y=>get(y.id).phase==='oil').reduce((a,y)=>a+y.pct,0)),1)+' katı. Gam arabik zayıf emülgatördür, bol gerekir.',md10:'Gam arabikle birlikte kuru maddeyi %40’a çıkarır, kurutmada su az uçar.',ps80:'Aroma vericideki AB sınırı olan kiloda 10 gramda tutuldu.',silica:'Yüzeydeki yağı emecek kadar. Aroma yükünün yaklaşık '+f(r.pct/Math.max(.01,x.active),1)+' katı.',ester_gum:'Uçucu yağla eşit ağırlık. Yağ fazını suya yakın yoğunluğa getirmek için.',mct:'Uçucu maddeyle eşit ağırlık. Damlanın zamanla büyümesini önler.',toco_mix:'Uçucu yağın yaklaşık %1’i. Fazlası ters etki yapabilir.'})[r.id]||null;
 }

 /* ---------- the whole design ---------- */
 const GUARD={mpg:'aromayı berrak tutar',gum_arabic:'yağ damlasını sarar, kokuyu kaçırmaz',silica:'tozun topaklanmasını önler',ps80:'yağın üste çıkmasını geciktirir',ester_gum:'şişe boynunda halka oluşmasını önler',toco_mix:'uçucu yağın acımasını yavaşlatır',k_sorbate:'küf ve mayayı baskılar',mct:'damlanın zamanla büyümesini önler',rice_flour:'E kodu olmadan akışı düzeltir',citric:'pH’ı koruyucunun çalıştığı aralığa indirir',ethanol:'bozulmayı önler'};
 const BETTER={water:'İçecek, şurup, süt ürünü ve sosta. Hızlı karışır, kolay dozlanır.',oil:'Çikolata, krema, margarin, bisküvi ve sakızda. Su katmaz.',ow:'Bulanık içecekte, kokuyla birlikte doğal meyve görünümü istendiğinde.',dry:'Toz karışım ve çeşnide, kurutucu kullanmadan hemen ürün vermek için.',spray:'Uzun raf ömrü ve suya girince açılan koku istendiğinde.'};
 const FIT={water:{tincture:66,ws:92,compound:84,fruit:78,extract:74,ow:80,spray:70,dry:62,sugar:56,clean:44,cleandry:60,os:34},oil:{tincture:14,os:94,clean:90,compound:30,ws:26,spray:58,dry:52,sugar:54,ow:12,fruit:14,extract:22,cleandry:52},dry:{tincture:14,spray:94,dry:90,cleandry:88,sugar:84,clean:52,os:50,ws:38,compound:36,ow:15,fruit:12,extract:22},baked:{tincture:38,os:94,clean:86,spray:84,dry:80,sugar:80,compound:58,ws:66,ow:44,extract:42,cleandry:76,fruit:20},gum:{tincture:4,neat:98,spray:90,clean:50,os:46,dry:36,compound:22,ws:18,ow:16,sugar:30,extract:10,fruit:6},
  any:{tincture:58,ws:90,ow:86,os:84,dry:82,spray:80,clean:78,cleandry:74,compound:76,extract:72,sugar:70,fruit:68}};
 // Baked dough, gum and boiled sugar follow the flavour's volatility, not the food's water.
 const PHASE={bakery:'baked',cereal:'baked',gum:'gum',candy:'baked',snack:'snack'};
 // Chips and crackers take oil-soluble flavour with the spray oil on the hot surface.
 FIT.snack={...FIT.dry,os:84,clean:82,dry:92};
 const WANT={water:['water'],oil:['oil'],emulsion:['ow'],ow:['ow'],dry:['dry'],spray:['spray','dry']};
 function design(b,h){
  let p=profile(b.text);if(!p){p={id:'vanilla',name:'Vanilya',kind:'synth',core:PROFILES[0][4]};b.assumed.push('Hangi tat istediğinizi yazmadınız. Örnek olarak vanilya hazırladım. “Çilek aroması” veya “sarımsak aroması, toz” gibi yazın.')}
  const phase=PHASE[b.app]||(h.phase==='both'?'oil':h.phase||'any'),drink=DRINK.has(b.app),need=NEEDS[b.app]||[1,''],more=p.kind==='oil'&&need[2]||need[0],because=need[1],savoury=['garlic','onion','oregano','smoke','meat','clove'].includes(p.id),answers=[];
  if(!b.app)b.assumed.push('Aromanın gireceği ürünü yazmadınız. Doz genel gıdaya göre verildi.');
  const kinds=WANT[b.system==='ow'||/emulsiyon/.test(b.text)?'ow':b.form]||null;
  const routes=forms(p,b.app).map(x=>{
   let score=(FIT[phase]||FIT.any)[x.id]??60;const good=[x.use+'.',x.why],bad=[],coded=x.rows.filter(r=>get(r.id).code);
   if(savoury&&['any','snack'].includes(phase)&&x.kind==='dry')score+=12;score+=x.late||0;
   if(phase==='water'&&x.kind==='oil')bad.push('Yağ bazlı aroma '+(b.appName||'sulu ürün').toLocaleLowerCase('tr')+' içinde yüzeye çıkar.');
   if(phase==='oil'&&['water','ow'].includes(x.kind))bad.push('Su veya propilen glikol çikolatayı ve yağlı kremayı kalınlaştırır.');
   if(phase==='baked'&&['water','ow'].includes(x.kind)&&x.id!=='extract')bad.push('Yüksek ısıda propilen glikollü ve sulu aroma daha çok uçar.');
   if(phase==='gum'&&['water','ow'].includes(x.kind))bad.push('Su ve propilen glikol sakız mayasını yumuşatır.');
   if(phase==='snack')x.kind==='oil'?good.push('Püskürtme yağına karışır, fırın veya fritöz çıkışında sıcak yüzeye verilir.'):['water','ow'].includes(x.kind)&&bad.push('Sulu aroma çıtırlığı bozar.');
   if(phase==='dry'&&!['dry','spray'].includes(x.kind))bad.push('Sıvı aroma toz ürünü topaklar.');
   if(x.kind==='ow'&&b.clear){score-=45;bad.push('Emülsiyon berrak içeceği bulandırır.')}
   if(x.kind==='ow'&&b.cloud)score+=15;
   if(x.weak)bad.push('Yağ yükü düşüktür, hafif tat verir. Güçlü tat için emülsiyon veya kapsüllü toz seçin.');
   if(kinds?.includes(x.kind))score+=x.kind===kinds[0]?34:22;
   const synth=x.rows.some(r=>SYNTH.has(r.id));
   if(b.natural&&synth){score-=40;bad.push('Saf aroma maddeleriyle kuruldu. “Doğal” isteğinize uymaz, karşılaştırma içindir.')}else if(b.natural&&!x.rows.some(r=>['aroma_ws','aroma_os','smoke'].includes(r.id)))score+=12;
   if(b.clean){if(coded.length){score-=35;bad.push('E kodlu madde içerir: '+coded.map(r=>get(r.id).name.replace(/ \(.*\)$/,'')+' ('+get(r.id).code+')').join(', ')+'.')}else score+=20}
   if(b.drawn&&['extract','tincture'].includes(x.id))score+=60;
   if(b.halal&&x.rows.some(r=>r.id==='ethanol')){score-=40;bad.push('Alkolle çekilir, helal kararı gerekir.')}
   if(x.fire){score-=12;bad.push('Etanol çok yanıcıdır. Ex-proof alan olmadan yapılmaz.')}
   // Grams of this product per kg of food, then what its carrier leaves behind.
   let mid=x.ppm*more/(x.active*10);const carry=[];
   for(const r of x.rows){const cap=carrierCap(r.id,drink);if(!cap)continue;const top=cap/(r.pct*10);if(mid*1.5>top){if(mid>top){mid=top/1.5;score-=25;bad.push('Taşıyıcı sınırı dozu kısıtlar. Bu ürüne istenen tadı vermek için daha yoğun biçimi seçin.')}carry.push([r.id,cap,top,true])}else carry.push([r.id,cap,top,false])}
   if(mid>15&&!drink&&x.id!=='fruit'&&x.kind==='dry'){score-=22;bad.push('Bu üründe kiloda '+f(mid,0)+' g gerekir. Daha yoğun biçim daha ucuzdur.')}
   const nice=v=>v>=10?Math.round(v):v>=1?Math.round(v*10)/10:Math.round(v*100)/100;x.doseMid=nice(mid);
   const max=Math.min(...carry.map(c=>c[2]),Infinity),doses=[nice(mid/2),x.doseMid,nice(Math.min(mid*1.5,max))],unit=drink?'g/L':'g/kg',share=x.feed?40/.96:null;
   x.doseText=doses.map(v=>f(v)).join(' – ');
   const botanic=['extract','tincture'].includes(x.id),spec=[[botanic?'Bitki oranı':'Aroma yükü',x.feed?'tozda %'+f(x.active,1)+' (besleme %40 kuru madde)':'%'+f(x.active)],['Görünüm',x.look],...x.density?[['Yoğunluk, 20 °C',x.density+' g/mL (ilk partide kendi değerinizi yazın)']]:[],['Müşteri dozu',doses.map(v=>f(v)).join(' – ')+' '+unit],...carry.map(([id,cap,top])=>[id==='mpg'?'Propilen glikol payı':'Triasetin payı','orta dozda '+f(x.doseMid*x.rows.find(r=>r.id===id).pct*10,0)+' '+(drink?'mg/L':'mg/kg')+', sınır '+f(cap,0)+'; en çok doz '+f(top)+' '+unit]),
    ...x.kind==='spray'?[['Toz','nem en çok %4, su aktivitesi en çok 0,30'],['100 kg beslemeden',f(share,1)+' kg kuramsal toz']]:x.kind==='dry'?[['Toz','nem en çok %5, elek altı 1 mm']]:x.kind==='ow'?[['Damla','ortalama 0,3–0,5 µm, en çok 1 µm'],['pH','4,0 ± 0,2']]:[['Berraklık','20 °C ve 4 °C’de kristal veya ayrılma yok']],['Raf ömrü denemesi',x.kind==='spray'?'12 ay hedefiyle':x.id==='fruit'?'soğukta 3 ay hedefiyle':'6–12 ay hedefiyle']];
   const rows=h.finish(x.rows.map(r=>({...r,role:TEACH[r.id]?.[1][0],...r.id==='sucrose'?{label:'Toz şeker (ince, sakkaroz)'}:r.id==='herb_dry'?{label:'Kurutulmuş '+x.herb+' (kesilmiş)'}:{}})),b.batchKg);
   return {id:'aroma-'+x.id,gram:x.doseMid,kind:x.kind,lead:x.kind===kinds?.[0],label:x.label,flavour:p.id,title:x.title,pigments:[],score:Math.max(0,Math.min(150,score)),good,bad,rows,spec,steps:x.steps.map(s=>h.STEP(...s)),...x.feed?{feed:{solids:40,theoretical:40/.96}}:{},
    whys:Object.fromEntries(x.rows.map(r=>[r.id,reason(r,x)]).filter(y=>y[1])),notes:advice(p,x,b),guards:x.rows.filter(r=>GUARD[r.id]).map(r=>get(r.id).name+': '+GUARD[r.id]+'.'),better:BETTER[x.kind],
    equipment:{water:'Kapaklı paslanmaz tank, yavaş karıştırıcı, 5 µm filtre, çeker ocak',oil:'Kapaklı paslanmaz tank, yavaş karıştırıcı, 5 µm filtre, çeker ocak',ow:'Ceketli tank, rotor-stator, iki kademeli homojenizatör, pH metre, mikroskop',dry:'Püskürtme ağızlı şerit veya pulluk karıştırıcı, elek',spray:'Karıştırma tankı, homojenizatör, sprey kurutucu, elek, nem ölçer'}[x.kind],
    risks:RISK[x.kind].map(([sign,cause,fix])=>({sign,cause,fix})),checks:CHECK[x.kind],sources:[...x.src?[x.src]:[],...advice(p,x,b).filter(n=>n.source).map(n=>n.source)].filter((s,i,a)=>a.findIndex(y=>y.url===s.url)===i),
    dose:(drink?'Litreye ':'1 kg ürüne ')+doses.map(v=>f(v)).join(' – ')+' g ile üç numune yapın.'+(because?' '+(b.appName||'Bu ürün')+' için doz yükseltildi, çünkü '+because+'.':'')+' Bunlar deneme noktasıdır, izin verilen sınır değildir.'};
  }).sort((a,z)=>kinds?(z.kind===kinds[0])-(a.kind===kinds[0])||z.score-a.score:z.score-a.score).filter((r,i,a)=>r.gram<=(r.kind==='dry'?30:40)||a.filter(x=>x.gram<=30).length<3);
  if(p.name===OTHER)b.assumed.push('Yazdığınız tat için ayrı profilim yok. Başka bir tat vermek yerine, tedarikçiden alınacak belgeli konsantreyle ürün yapımını gösterdim.');
  const top=routes[0],weak=top.lead&&phase!=='any'&&top.bad.find(x=>/yüzeye çıkar|kalınlaştırır|topaklar|yumuşatır|bozar|daha çok uçar/.test(x)),fit=weak&&routes.find(r=>!r.lead);
  answers.push({ok:!weak,ask:p.name+' aroması',text:(top.lead?'İstediğiniz biçim ilk sırada: ':'İlk sırada: ')+top.label.replace(/^(\S)(?=[a-zçğıöşü])/,c=>c.toLocaleLowerCase('tr'))+'. '+(weak?'Dikkat: '+weak+(fit?' Bu ürüne daha uygunu: '+fit.label.replace(/^(\S)(?=[a-zçğıöşü])/,c=>c.toLocaleLowerCase('tr'))+'.':''):'Toplam '+routes.length+' farklı biçim hazırladım.')});
  if(b.drawn)answers.push({ok:true,ask:'Ekstraksiyon',text:(p.id==='vanilla'?'Vanilya':p.name)+' renk değil koku için çekilir. Bu yüzden renk kolonunu değil, alkollü aroma kolonunu verdim.'+(herbOf(p)?' Saf uçucu yağ istiyorsanız yöntem buhar damıtmadır.':'')});
  if(p.id==='smoke')answers.push({ok:false,ask:'Duman aroması',text:'AB duman aromalarının iznini yenilemedi. Bu yüzden ilk sıraya füme biber ve füme tuzla kurulan, duman aroması içermeyen seçeneği koydum.'});
  if(p.kind==='blend')answers.push({ok:true,ask:'Neden hazır konsantre?',text:p.name+' tadı onlarca maddenin dengesidir. Uydurma bileşim vermek yerine belgeli aroma konsantresinden ürün yapımını gösterdim.'});
  if(b.natural)answers.push(routes.some(r=>!r.rows.some(x=>SYNTH.has(x.id)))?{ok:true,ask:'Doğal',text:'Doğal kaynaklı seçenek öne alındı. '+NATURAL}:{ok:false,ask:'Doğal',text:NATURAL});
  if(b.clean)answers.push(routes.some(r=>r.rows.every(x=>!get(x.id).code))?{ok:true,ask:'E-kodsuz',text:'E kodu taşımayan seçenek var. Aroma maddelerinin E kodu olmaz, E kodu taşıyıcıdan gelir.'}:{ok:false,ask:'E-kodsuz',text:'Bu tat için E-kodsuz seçenek kuramadım.'});
  if(b.vegan)answers.push({ok:true,ask:'Vegan',text:'Aroma konsantresi ve ısıl işlem aroması için tedarikçiden vegan belgesi isteyin.'});
  b.answers=answers;b.flavour=p.name;return routes;
 }
 const SYNTH=new Set([...SOLID,'acetoin','ethyl_butyrate','ethyl_hexanoate','isoamyl_acetate','ethyl_2mb','hexyl_acetate','allyl_hexanoate','cis3_hexenol','g_decalactone','g_undecalactone','g_nonalactone','d_decalactone','linalool','eugenol','benzaldehyde','b_ionone','methyl_anthranilate']);
 const RISK={water:[['Dipte kristal','Soğukta çözünürlük düştü','35 °C’de çözün, aroma yükünü %20 azaltın'],['Suda bulanıklık','Yağ oranı yüksek veya terpenli yağ','Terpensiz yağ kullanın, yağı azaltın'],['Koku zayıfladı','Açık kap veya sıcak depo','Kapalı, tam dolu kap ve serin depo']],oil:[['Acı, reçine kokusu','Uçucu yağ havayla bozuldu','Azotla doldurun, peroksit ölçün, lotu ayırın'],['Yağda bulanıklık','Nem veya uyumsuz taşıyıcı','Taşıyıcı suyunu ölçün, triasetine geçin'],['Çikolatada yumuşama','Doz yüksek','Daha yoğun aroma kullanın']],ow:[['Şişe boynunda halka','Damla büyük veya yağ hafif','Bir geçiş daha homojenize edin, ester gamını kontrol edin'],['Dipte tortu','Yağ fazı fazla ağır','Ester gamını azaltın'],['Maya kokusu','pH yüksek veya sorbat az','pH 4,2 altına inin, partiyi ayırın']],
  dry:[['Topaklanma','Nemli taşıyıcı veya fazla yağ','Yağı %2,5 altına indirin, nemi ölçün'],['Tat her pakette farklı','Karışım eşit değil','Ön karışım ve püskürtmeyi düzeltin'],['Koku kayboldu','Aroma yüzeyde açıkta','Kapsüllü toza geçin']],spray:[['Toz yağlı ve yapışkan','Yüzey yağı yüksek','Yağ oranını azaltın, damlayı küçültün'],['Koku kayboldu','Çıkış sıcaklığı yüksek','Çıkışı 85–90 °C’ye indirin'],['Duvara yapışma','Kuru madde veya çıkış düşük','Beslemeyi %40’a getirin, debiyi azaltın']]};
 const CHECK={water:['Şahitle yan yana üçlü tat testi','Yoğunluk ve kırılma indisi','4 °C’de 7 gün: kristal yok','1 g/L suda berraklık'],oil:['Şahitle yan yana üçlü tat testi','Yoğunluk ve kırılma indisi','Peroksit değeri','Su oranı en çok %0,5'],ow:['Damla boyu','1 g/L şekerli-asitli suda 48 saat halka testi','pH','Maya ve küf sayımı'],dry:['Nem','Üç noktadan karışım eşitliği','Elek analizi','7 gün 40 °C koku kaybı'],spray:['Nem ve su aktivitesi','Yüzey yağı ve toplam yağ','Suda açılma süresi','7 gün 40 °C koku kaybı']};
 const NAMES=new Set([OTHER,...PROFILES.map(x=>x[2]).filter(Boolean),...Object.values(BLEND)]);
 const api={NAMES,limits,wants,product,profile,plant,forms,design,TEACH,PROFILES,OILS,SYNTH,SOURCES:{S1333,S1334,SMOKE,CFR},FORM:{water:'Suda çözünen sıvı',oil:'Yağda çözünen sıvı',ow:'O/W aroma emülsiyonu',dry:'Toz aroma',spray:'Kapsüllü toz (sprey)'}};
 if(node)module.exports=api;else root.CLAroma=api;
})(globalThis);
