'use strict';
// "Öğret": what each colour, form and raw material is, where it works, where it fails and why.
// Everything is read from the same tables the recipe engine uses, so the lesson and the recipe cannot disagree.
(function(root){
 const node=typeof module!=='undefined',C=node?require('./ingredient-catalog.js'):root.CLCatalog,N=node?require('./ingredient-notes.js'):root.CLNotes,E=node?require('./evaluation.js'):root.CLEval,D=node?require('./designer.js'):root.CLDesigner,M=node?require('./mentor.js'):root.CLMentor,L=node?require('./column-line.js'):root.CLColumn;
 const get=C.get,f=(v,d=1)=>Number(v).toLocaleString('tr-TR',{maximumFractionDigits:d});

 /* ---------- the forms ---------- */
 // [name, what it is, when to choose it, how a good one looks, the usual mistake]
 const FORM={
  water:['Su bazlı sıvı','Renk suda çözünmüş veya çok ince dağılmıştır.','İçecek, jelibon, dondurma, yoğurt gibi sulu üründe. Dozlaması en kolay formdur.','Dipte tortu yoktur, her lot aynı renk gücündedir, pH yazılı aralıktadır.','Yağlı kremaya veya çikolataya katmak. Renk nokta nokta ayrılır, çikolata kalınlaşır.'],
  oil:['Yağ bazlı renk','Yağda çözünen renk, sıvı yağla istenen güce getirilmiştir.','Margarin, krema, peynir, dolgu ve çikolata gibi yağlı üründe.','Soğukta berraktır veya eşit dağılmıştır, acı koku yoktur.','İçeceğe katmak. Yağ yüzeye çıkar ve halka yapar.'],
  susp:['Yağda öğütülmüş süspansiyon','Yağda çözünmeyen renk tozu, yağ içinde 20 mikrondan küçük öğütülmüştür.','Çikolata, kakao yağı ve yağlı dolgu gibi su istemeyen üründe.','Dilde kum hissi vermez, bir hafta sonra kolay karışır.','Kaba tozu yağa karıştırıp bırakmak. Dibe çöker ve benek yapar.'],
  ow:['O/W emülsiyon (suda yağ damlası)','Renkli yağ, gam veya nişasta ile sarılmış çok küçük damlalar hâlinde suya dağılmıştır.','Paprika veya beta-karoten gibi yağda çözünen rengi içeceğe koymak için.','Damla 1 mikron altındadır, bir hafta sonra üstte halka yoktur.','Homojenizatörü atlamak. Mikserle yapılan emülsiyon birkaç günde ayrılır.'],
  wo:['W/O emülsiyon (yağda su damlası)','Suda çözünen renk, küçük su damlaları hâlinde yağın içinde tutulur.','Pancar veya antosiyanin gibi suda çözünen rengi yağlı kremaya koymak için.','Suya damlatınca dağılmaz, yağa damlatınca dağılır.','Suyu %35 üstüne çıkarmak. Emülsiyon ters döner ve ayrılır.'],
  solubil:['Berrak çözündürülmüş renk','Yağda çözünen renk, çok miktarda emülgatörle gözle görünmeyen kümelere alınmıştır.','Berrak kalması gereken içecekte yağda çözünen renk kullanılacaksa.','Suda %0,1 çözeltisi berraktır.','Emülgatörü azaltmak. Renk bulanır, fazlası da acı tat verir.'],
  dry:['Toz paçal (kuru karışım)','Hazır renk tozu, şeker veya maltodekstrinle karıştırılmıştır.','Kurutucu kullanmadan, hemen toz ürün vermek için.','Üst, orta ve alttan alınan numune aynı rengi verir.','Az miktardaki rengi tek seferde dökmek. Önce eşit ağırlıkta taşıyıcıyla ön karışım yapın.'],
  spray:['Sprey kurutma besleme çözeltisi','Renk ve taşıyıcı suda karıştırılır, kurutucuda toz olur.','Uzun raf ömrü, kolay nakliye ve suda hemen açılan toz istendiğinde.','Toz nemi %3–5, su aktivitesi 0,30 altındadır, topaklanmaz.','Taşıyıcıyı az koymak. Şekerli besleme duvara yapışır ve verim düşer.'],
  'glaze-oil':['Yağ-mum parlatıcı','Sert mum, sıvı yağda eritilip soğutulmuştur.','Jelibon ve şeker drajede, kuru yüzeyde.','Elde iz bırakmaz, ince ve eşit parlar.','Fazla vermek. Yüzey mat ve yağlı kalır.'],
  'glaze-water':['Sulu parlatıcı','Şeker, dekstrin, gam veya pektin suda çözülmüştür.','Kuruyemiş, pasta, fırın ürünü ve çikolata drajede.','Kuruyunca parlar ve yapışmaz.','Jelibona sürmek. Su yüzeyi eritir ve ürünler yapışır.'],
  'glaze-emulsion':['Sulu mum emülsiyonu','Erimiş mum, sıcak suda küçük damlalara bölünüp soğutulmuştur.','Alkol istemeyen hatta ve meyve kaplamada.','Kaymak veya pul yoktur, ince püskürür.','Mumu soğuk suya dökmek. Mum pul pul donar.'],
  'glaze-alcohol':['Alkollü şellak parlatıcı','Şellak reçinesi gıda alkolünde çözülmüştür.','En yüksek parlaklık ve nem direnci gerektiğinde.','Hızlı kurur, katlar arasında yapışmaz.','Havalandırmasız alanda püskürtmek. Alkol buharı patlayabilir.'],
  'glaze-dry':['Toz parlatıcı','Suda açılan şeker, dekstrin ve maltodekstrin karışımıdır.','Kullanıcının kendi hazırlayacağı, uzun ömürlü ve hafif paket için.','85 °C suda 5 dakikada berraklaşır.','Nemli yerde açık bırakmak. Toz taşlaşır.'],
  'fruit-spray':['Meyve tozu beslemesi','Meyve konsantresi ve maltodekstrin suda karıştırılır, sprey kurutucuda toz olur.','Toz içecek, dondurma, puding ve dolguda gerçek meyve payı istendiğinde.','Serbest akar, 24 saat açık kalınca taşlaşmaz, suda topaksız açılır.','Taşıyıcıyı çok azaltmak. Meyve şekeri kurutucunun duvarına yapışır.'],
  'fruit-water':['Biber püresi','Biber konsantresi ve öğütülmüş posa, tuz ve asitle karıştırılıp pastörize edilir.','Sos, harç ve marinasyonda biber tadı ve gövde istendiğinde.','pH 4,5 altındadır, kapta kabarma ve üstte su yoktur.','Posanın çözücü kalıntısı belgesini istememek.'],
  'fruit-dry':['Toz biber karışımı','Öğütülmüş biber, tuz ve taşıyıcı kuru karıştırılır.','Soğuk zincir istemeyen, suyla açılan ürün için.','Topaksızdır, her torba aynı rengi verir.','Nemli odada doldurmak.'],
  'aroma-water':['Suda çözünen aroma','Koku maddeleri propilen glikol veya alkollü suda çözülmüştür.','İçecek, şurup, süt ürünü ve sosta. Dozlaması en kolay aromadır.','Berraktır, soğukta kristal bırakmaz, her lot şahitle aynı kokar.','Çikolataya veya sakıza koymak. Ürünü kalınlaştırır veya yumuşatır.'],
  'aroma-oil':['Yağda çözünen aroma','Koku maddeleri triasetin veya kokusuz yağda çözülmüştür.','Çikolata, krema, bisküvi ve sakızda. Isıya suda çözünenden dayanıklıdır.','Berraktır, reçine veya bayat yağ kokusu yoktur.','İçeceğe koymak. Yağ yüzeye çıkar.'],
  'aroma-ow':['O/W aroma emülsiyonu','Uçucu yağ, gam arabikle sarılmış çok küçük damlalar hâlinde suya dağılmıştır.','Bulanık içecek, sos ve süt ürününde.','Damla 1 mikronun altındadır, şişe boynunda halka yapmaz.','Ağırlaştırıcıyı unutmak. Yağ damlası üste çıkar.'],
  'aroma-dry':['Toza emdirilmiş aroma','Sıvı aroma tuz, şeker veya maltodekstrin yüzeyine yedirilmiştir.','Çeşni, toz içecek ve hamur karışımında, hemen kullanılacak ürün için.','Serbest akar, üç noktadan alınan numune aynı kokar.','Yağı %2,5’in üstüne çıkarmak. Toz topaklanır.'],
  'aroma-spray':['Kapsüllü aroma tozu','Aroma yağı gam arabik ve maltodekstrin içinde kurutulmuştur, koku kapsülde kalır.','Uzun raf ömrü ve suya girince açılan koku istendiğinde.','Yüzey yağı 100 g tozda 1 gramın, nem %4’ün altındadır.','Çıkış sıcaklığını yükseltmek. Koku bacadan gider.'],
  extraction:['Ekstraksiyon hattı','Bitkinin rengi su, alkol, yağ veya alkali ile çekilir, süzülür ve koyulaştırılır.','Pigmenti satın almak yerine kendiniz üretmek istediğinizde.','Posa renksizdir, konsantrenin renk gücü ve kuru maddesi hesapla uyumludur.','Yalnız °Bx’e bakmak. Şeker de °Bx’i yükseltir, rengi ayrıca ölçün.'],
  seasoning:['Kuru çeşni karışımı','Tuz, baharat ve tat vericiler eşit dağılacak sırayla karıştırılmıştır.','Et, cips, çorba ve sos üreticisine hazır lezzet vermek için.','Üç noktadan alınan numunenin tuzu aynıdır, topak yoktur.','Az miktardaki baharatı doğrudan dökmek. Bir lokma çok acı, diğeri tatsız olur.']};
 const lesson=(kind,family)=>{const x=FORM[family==='fruit'?'fruit-'+kind:family==='aroma'?'aroma-'+kind:family==='seasoning'?'seasoning':kind==='dry'&&family==='glaze'?'glaze-dry':kind];return x?{name:x[0],what:x[1],when:x[2],good:x[3],mistake:x[4]}:null};

 const form=kind=>{const x=FORM[kind];return x?{type:'form',id:'form:'+kind,name:x[0],what:x[1],when:x[2],good:x[3],mistake:x[4]}:null};

 /* ---------- one colour ---------- */
 const ORDER=['water','ow','solubil','wo','oil','susp','spray','dry'],WISH={water:'su bazlı sıvı',ow:'O/W emülsiyon',solubil:'solubilize',wo:'W/O emülsiyon',oil:'yağ bazlı',susp:'yağ bazlı',spray:'sprey kurutma',dry:'kuru karışım toz'};
 function why(m,kind){
  const solid=m.phase==='dispersion',oil=m.phase==='oil';
  if(kind==='wo'&&!oil&&!solid&&!/_cwd$/.test(m.id))return 'Rengi zayıftır, doz yükselir. Emülgatör PGPR son gıdada 500 mg/kg sınırını aşar. Yağlı ürün için yağda öğütülmüş bir renk seçin.';
  if(/_cwd$/.test(m.id))return ({wo:'Suda dağılan formdur. Yağlı ürün için aynı rengin yağda öğütülmüş formunu seçin.',ow:'Ticari form zaten emülsiyondur, doğrudan suya verilir.',solubil:'Dispersiyondur, hafif bulanıklık verir, tam berrak olmaz.',oil:'Suda dağılan formdur. Yağlı ürün için aynı rengin yağda öğütülmüş formunu seçin.',susp:'Suda dağılan formdur. Yağlı ürün için aynı rengin yağda öğütülmüş formunu seçin.',spray:'Zaten tozdur, yeniden kurutmak rengi azaltır.',dry:'Zaten tozdur, müşteriye olduğu gibi de verilebilir.'})[kind]||'';
  if(oil)return ({water:'Yağda çözünür, suya ancak emülsiyonla girer.',wo:'Zaten yağda çözünür, içine su koymaya gerek yoktur.',susp:'Yağda çözündüğü için öğütmeye gerek yoktur.',dry:'Yağlı renktir, toz olması için sprey kurutma gerekir.',solubil:'Bu rengin berrak form reçetesi yok, emülsiyon kullanın.',ow:'Bu rengin emülsiyon reçetesi yok.',spray:'Bu rengin sprey reçetesi yok.'})[kind]||'';
  if(solid)return ({ow:'Ne suda ne yağda çözünür, damla içine girmez.',solubil:'Çözünmeyen tozdur, berrak olmaz.',wo:'Suda çözünmez, yağlı üründe yağda öğütülmüş süspansiyon kullanılır.',oil:'Yağda çözünmez, öğütülüp süspansiyon yapılır.',spray:'Zaten ince tozdur, kurutmak bir şey kazandırmaz.',water:'Suda dağılan reçetesi yok.',susp:'Yağda süspansiyon reçetesi yok.'})[kind]||'';
  return ({ow:'Suda kendiliğinden çözünür, emülsiyona gerek yoktur.',solubil:'Suda zaten berrak çözünür.',oil:'Yağda çözünmez. Kuru tozu yağda öğütün veya W/O emülsiyon yapın.',susp:'Bu rengin yağda öğütülmüş reçetesi yok, W/O emülsiyon kullanın.',water:'Bu rengin su bazlı reçetesi yok.'})[kind]||'';
 }
 const COLOURS=M.PLANTS.map(p=>({label:p.label,ids:p.ids,hue:p.hue})).filter((p,i,a)=>a.findIndex(x=>x.ids.join()===p.ids.join())===i);
 const labelOf=id=>COLOURS.find(c=>c.ids[0]===id)||COLOURS.find(c=>c.ids.includes(id))||null;
 const LIGHT=['Işığa dayanıklı','Işıkta yavaş solar','Işıkta hızla solar'],DAMAGE=['Sıcaklık','Işık','Oksijen','Metal','pH'];
 function products(m){
  const ok=[],late=[],no=[],hue=labelOf(m.id)?.hue;
  for(const a of M.APPS){
   const {name,temp,phase}=a,ph=a.id==='pan'&&hue==='white'?7.5:a.ph;
   if(a.id==='cola'&&!['brown','black'].includes(hue))continue;
   if(D.like({app:a.id})==='drink'&&D.GRIT_IDS.has(m.id))no.push({name,why:'Suda çözünmez, berrak içecekte dipte tortu yapar. Bulanık ürüne uyar.'});
   else if(a.id==='cheese'&&m.id==='annatto_norbixin')ok.push({name,why:'Süte, mayalamadan önce verilir.'});
   else if(ph!=null&&m.ph&&(ph<m.ph[0]||ph>m.ph[1]))no.push({name,why:'pH '+f(ph)+' uygun değil, '+f(m.ph[0])+'–'+f(m.ph[1])+' ister.'});
   else if(temp>m.maxC)late.push({name,why:f(temp)+' °C bu renge fazladır. Ürün soğuyunca ekletin.'});
   else ok.push({name,why:phase==='oil'?'Yağlı form seçin.':phase==='dry'?'Toz form seçin.':''});
  }
  return {ok,late,no};
 }
 function colour(id){
  const m=get(id);if(!m||m.group!=='colour')return null;const hit=labelOf(id),can=new Set(D.forms(id).map(k=>k==='clean'?'water':k)),note=N.NOTE.get(id)||{},tag=N.advice({kind:'water',rows:[{id}]},{family:'colour'}).filter(x=>x.tag!=='Deneyin');
  const say=(hit?.ids[0]===id||hit?.ids.length>1?hit?.label:null)||m.name.split(/[(/]/)[0].trim(),tone=hit?M.COLOURS.find(c=>c.id===hit.hue)?.name:null;
  const forms=can.size?ORDER.map(k=>({kind:k,name:FORM[k][0],ok:can.has(k),why:can.has(k)?FORM[k][2]:why(m,k),ask:can.has(k)?say+' ile '+WISH[k]+' '+(tone||'')+' renklendirici':null})):[];
  const same=hit?COLOURS.filter(c=>c.hue===hit.hue&&!c.ids.includes(id)).map(c=>({label:c.label,id:c.ids[0],name:get(c.ids[0]).name})):[];
  return {type:'colour',id,name:m.name,label:say,code:m.code,tone,what:note.what||m.role,low:note.low,high:note.high,watch:m.watch,eu:C.EU[m.eu],blocked:m.eu==='no',ph:m.ph,maxC:m.maxC,light:E.LIGHT[id]??0,lightText:LIGHT[E.LIGHT[id]??0],phase:m.phase,
   dissolves:({water:'Suda çözünür',oil:'Yağda çözünür',dispersion:'Çözünmez, ince toz olarak dağılır',both:'Suda ve yağda dağılır'})[m.phase]||'',forms,products:products(m),tips:tag,need:E.NEED[id]||null,animal:C.animal.has(id),allergen:C.allergens[id]||null,same,make:D.sources([id])};
 }

 /* ---------- any raw material ---------- */
 const USE=m=>m.pilot?'Deneme aralığı %'+f(m.pilot[0],2)+'–'+f(m.pilot[1],2)+'. Bu bir yasal sınır değildir.':null;
 function material(id){
  if(String(id).startsWith('form:'))return form(String(id).slice(5));
  const m=get(id);if(!m)return null;if(m.group==='colour')return colour(id);const n=N.NOTE.get(id)||{},duties=N.DUTY.get(id)||[m.role];
  return {type:'material',id,name:m.name,code:m.code,group:C.GROUPS[m.group],what:n.what||m.role,duties,low:n.low,high:n.high,watch:m.watch,eu:C.EU[m.eu],blocked:m.eu==='no',ph:m.ph,maxC:m.maxC,use:USE(m),animal:C.animal.has(id),allergen:C.allergens[id]||null,flammable:C.flammable.has(id),
   dissolves:({water:'Suda çözünür',oil:'Yağda çözünür',dispersion:'Çözünmez, ince toz olarak dağılır',both:'Suda ve yağda dağılır',dry:'Kuru karışıma girer',solvent:'Çözücüdür'})[m.phase]||'',swap:M.swaps(id)};
 }
 // The plant or colour a sentence names, e.g. “pancar nedir”.
 const find=text=>{const t=C.stem(text||''),p=M.PLANTS.find(x=>new RegExp(x.re).test(t));return p?colour(p.ids[0]):null};
 // Short form for a chat answer.
 const brief=g=>g.type==='form'?{form:g.name,nedir:g.what,neZaman:g.when,iyisi:g.good,enSıkHata:g.mistake}:({ad:g.name,kod:g.code,nedir:g.what,izin:g.eu,pH:g.ph,enYüksekC:g.maxC,azOlursa:g.low,çokOlursa:g.high,dikkat:g.watch,...g.type==='colour'?{ışık:g.lightText,çözünme:g.dissolves,formlar:g.forms.map(x=>({form:x.name,olur:x.ok,neden:x.why})),uygunÜrünler:g.products.ok.map(x=>x.name),soğuyuncaEklenecek:g.products.late.map(x=>x.name),uygunOlmayan:g.products.no,uyarılar:g.tips.map(x=>x.tag+': '+x.text),yakınRenkler:g.same.map(x=>x.name)}:{görevleri:g.duties,kullanım:g.use,yerine:g.swap}});
 const api={find,brief,FORM,lesson,colour,material,COLOURS,labelOf};
 if(node)module.exports=api;else root.CLGuide=api;
})(globalThis);
