'use strict';
// One factory's daily decisions: colour measurement, caramel (E150a–d), what to offer a customer,
// quality plans and export checks. Pure functions, no network. Every limit names its source.
(function(root){
 const node=typeof module!=='undefined'&&module.exports;
 const C=node?require('./ingredient-catalog.js'):root.CLCatalog,M=node?require('./mentor.js'):root.CLMentor,A=node?require('./aroma.js'):root.CLAroma,G=node?require('./engineering.js'):root.ChemEngineering,K=node?require('./colour-lab.js'):root.CLColourLab;
 const f=(v,d=2)=>Number(v).toLocaleString('tr-TR',{maximumFractionDigits:d});
 const ok=v=>typeof v==='number'&&Number.isFinite(v),pos=v=>ok(v)&&v>0;
 const need=(v,text)=>{if(!v)throw Error(text)};
 const SRC={lut:['AB 231/2012, E161b şartnamesi','https://legislation.gov.uk/eur/2012/231/annex/division/32/adopted'],lyc:['AB 231/2012, E160d şartnamesi','https://legislation.gov.uk/eur/2012/231/annex/division/32/adopted'],bixin:['JECFA annatto monografı (biksin)','https://www.fao.org/fileadmin/user_upload/jecfa_additives/docs/monograph17/additive-040-m17.pdf'],eu:['AB 231/2012 katkı şartnamesi','https://eur-lex.europa.eu/eli/reg/2012/231/2026-11-08/eng'],jecfa:['JECFA karamel monografı (2011)','https://www.fao.org/fileadmin/user_upload/jecfa_additives/docs/monograph11/additive-102-m11.pdf'],
  efsa:['EFSA karamel görüşü (2011)','https://efsa.europa.eu/en/efsajournal/pub/2004'],prop65:['OEHHA 4-MEI bilgi sayfası','https://oehha.ca.gov/proposition-65/4-methylimidazole-4-mei-fact-sheet'],fda:['FDA renk katkıları listesi','https://hfpappexternal.fda.gov/scripts/fdcc/?order=ASC&set=ColorAdditives&search=Use-current%C2%A4VARCHAR%C2%A4foods&cat=&showAll=true&sort=Sort_Unique_ID&startRow=1&type=column'],
  paprika:['JECFA paprika ekstraktı monografı','https://www.fao.org/fileadmin/user_upload/jecfa_additives/docs/monograph16/additive-510-m16.pdf'],spirulina:['FAO/JECFA spirulina ekstraktı monografı','https://www.fao.org/3/cd0124en/cd0124en.pdf'],chl:['AB 231/2012, E141(ii) şartnamesi','https://legislation.gov.uk/eur/2012/231/annex/division/21'],pc:['Bennett ve Bogorad formülü, açık erişimli çalışma','https://pmc.ncbi.nlm.nih.gov/articles/PMC8022431'],
  ebc:['J. Food Composition and Analysis 127 (2024) 105932','https://www.jsitri.cn/web/uploads/file/20240614/d3PVmG7L4210It417Gz8oU3b3854JBdj.pdf'],hue:['Linner ton indeksi','https://en.wikipedia.org/wiki/Linner_hue_index'],
  p4:['US 11,058,127 · düşük 4-MEI sınıf IV karamel','https://patents.justia.com/patent/11058127'],p3:['US 4,784,696 · basınç altında amonyak karameli','https://patents.justia.com/patent/4784696'],p3b:['US 4,614,662 · sürekli amonyak karameli','https://patents.google.com/patent/US4614662A/en']};

 /* ---------- 1. colour measurement ---------- */
 // pure = E1%1cm of the pure pigment, only where an official text gave it. Without it the percentage is not calculated.
 const PIGMENTS={
  anthocyanin:{name:'Antosiyanin (siyah havuç, turp, mor patates…)',nm:520,peaks:[520,525],pure:300,as:'antosiyanin',medium:'pH 3,0 tampon',src:'eu',red:true,extra:[420,580,700]},
  betanin:{name:'Pancar kırmızısı (betanin)',nm:535,pure:1120,as:'betanin',medium:'pH 5,0 tampon',src:'eu',red:true,extra:[480,420,580,700]},
  carmine:{name:'Karmin (karminik asit)',nm:494,pure:139,as:'karminik asit',medium:'seyreltik HCl',src:'eu',extra:[700]},
  curcumin:{name:'Kurkumin (zerdeçal)',nm:426,pure:1607,as:'kurkuminoid',medium:'etanol',src:'eu',extra:[700]},
  carotene:{name:'Beta-karoten',nm:455,pure:2500,as:'karoten',medium:'siklohekzan',src:'eu',extra:[]},
  paprika:{name:'Paprika (kapsantin)',nm:462,pure:2100,as:'karotenoid (kapsantin)',medium:'aseton',src:'paprika',extra:[460]},
  norbixin:{name:'Annatto norbiksin',nm:482,pure:2870,as:'norbiksin',medium:'seyreltik KOH',src:'eu',extra:[]},
  bixin:{name:'Annatto biksin (yağda)',nm:487,pure:3090,as:'biksin',medium:'aseton',src:'bixin',extra:[]},
  lycopene:{name:'Likopen',nm:470,pure:3450,as:'likopen',medium:'hekzan',src:'lyc',extra:[]},
  phycocyanin:{name:'Spirulina mavisi (fikosiyanin)',nm:618,pure:null,medium:'pH 6,0 tampon',src:'spirulina',extra:[620,652,280]},
  chlorophyllin:{name:'Bakır klorofilin',nm:405,pure:565,as:'bakır klorofilin',medium:'pH 7,5 fosfat tamponu',src:'chl',extra:[630]},
  cu_chlorophyll:{name:'Bakırlı klorofil (yağda)',nm:422,pure:540,lab:true,as:'bakırlı klorofil',medium:'kloroform',extra:[]},
  safflower:{name:'Aspir sarısı',nm:403,pure:null,medium:'pH 5 tampon',extra:[]},
  lutein:{name:'Lutein',nm:445,pure:2550,as:'lutein',medium:'kloroform ve etanol (1:9) veya hekzan, etanol ve aseton karışımı',src:'lut',extra:[]}
 };
 // Reads a device export: two columns, any usual separator, decimal comma or point.
 function spectrum(text){
  const rows=[];
  for(const line of String(text||'').slice(0,400000).split(/\r?\n/)){const m=/^\s*"?(\d{3,4}(?:[.,]\d+)?)"?\s*[;\t, ]\s*"?(-?\d+(?:[.,]\d+)?(?:e[-+]?\d+)?)"?(?:\s*[;\t, ]|\s*$)/i.exec(line);if(!m)continue;const nm=Number(m[1].replace(',','.')),a=Number(m[2].replace(',','.'));if(nm>=190&&nm<=1100)rows.push([nm,a])}
  rows.sort((a,b)=>a[0]-b[0]);const out=rows.filter((r,i)=>!i||r[0]!==rows[i-1][0]);
  need(out.length>=3,'Dosyada dalga boyu ve absorbans sütunu bulamadım. Cihazdan iki sütunlu CSV veya TXT olarak dışa aktarın.');
  need(out.length===rows.length,'Aynı dalga boyu birden çok kez var. Dosyada tek numune bırakın.');
  need(out.every(r=>r[1]>-1&&r[1]<=6),'Absorbans değerleri 6’nın üzerinde. Sütun ayracı yanlış okunmuş olabilir, ayracı noktalı virgül yapın.');
  return out;
 }
 function at(points,nm){
  const i=points.findIndex(p=>p[0]>=nm);if(i<0)return null;if(points[i][0]===nm)return points[i][1];if(!i)return null;
  const [a,b]=[points[i-1],points[i]];return b[0]-a[0]>10?null:a[1]+(b[1]-a[1])*(nm-a[0])/(b[0]-a[0]);
 }
 const peak=points=>{const v=points.filter(p=>p[0]>=380&&p[0]<=720);return v.length?v.reduce((a,b)=>b[1]>a[1]?b:a)[0]:null};

 function sample(x,p,who){
  need(pos(x.a),who+' için '+p.nm+' nm absorbansını girin.');for(const [k,n] of [['massG','tartım'],['volMl','hacim']])need(pos(x[k]),who+' için '+n+' girin.');
  const df=x.df??1,path=x.path??1;need(df>=1&&df<=1e6,'Seyreltme katı 1 veya daha büyük olmalı.');need(pos(path)&&path<=10,'Küvet yolu 0–10 cm olmalı.');need(x.massG<=1000&&x.volMl<=1e5&&x.a<=6,'Ölçüm değerleri gerçekçi aralıkta değil.');
  const e1=x.a*df*x.volMl/(100*x.massG*path),extra=x.extra||{},r=n=>ok(extra[n])&&extra[n]>=0?extra[n]:null;
  return {e1,e10:e1*10,a:x.a,df,path,r};
 }
 function indices(s,pig){
  const out={},a=s.a,r=s.r,p=PIGMENTS[pig];
  if(p.red){if(r(420)!==null)out.brown=r(420)/a;if(r(580)!==null)out.blue=r(580)/a;if(r(580)!==null&&r(420)>0)out.blueBrown=r(580)/r(420);if(pig==='betanin'&&r(480)!==null)out.tone=r(480)/a}
  if(p.extra.includes(700)&&r(700)!==null)out.haze=r(700)/a;
  if(pig==='phycocyanin'){if(r(620)!==null&&r(280)>0)out.purity=r(620)/r(280);if(r(620)!==null&&r(652)!==null)out.pc=(r(620)-.474*r(652))/5.34}
  if(pig==='chlorophyllin'&&r(630)>0)out.soret=a/r(630);
  return out;
 }
 const INDEX={brown:['Kahve indeksi','A420 ÷ tepe (A520 veya A525). Yükselirse renk esmerleşmiş demektir.'],blue:['Mavi indeks','A580 ÷ tepe (A520 veya A525). Yükselirse ton mora ve maviye kayar.'],tone:['Ton oranı','A480 ÷ A535. Yükselirse pancar sarıya, düşerse mora kayar.'],blueBrown:['Mavi/Kahve oranı','A580 ÷ A420. Düşerse mor parlaklığını kaybeder.'],haze:['Bulanıklık payı','A700 ÷ tepe. Berrak numunede sıfıra yakındır.'],purity:['Saflık (A620/A280)','Gıda sınıfı için genelde 0,7 ve üstü istenir.'],pc:['Küvetteki fikosiyanin, mg/mL','(A620 − 0,474 × A652) ÷ 5,34'],soret:['A405/A630 oranı','Aynı lotun zamanla değişimini izler.']};
 function measure(input){
  const p=Object.hasOwn(PIGMENTS,input?.pigment||'')?PIGMENTS[input.pigment]:null;need(p,'Pigmenti seçin.');
  const nm=input.nm??p.nm;need(nm===p.nm||p.peaks?.includes(nm),'Bu pigmentin tepe dalga boyu '+(p.peaks||[p.nm]).join(' veya ')+' nm.');const s=sample(input.sample||{},p,'Numune'),warnings=[],km=input.solids;if(nm!==p.nm)warnings.push({level:'note',text:'Tepeyi '+nm+' nm’de okudunuz. Tedarikçi belgeleri çoğunlukla '+p.nm+' nm kullanır, referansı da '+nm+' nm’de okuyun.'});if(p.lab)warnings.push({level:'note',text:'Saf madde değeri '+p.pure+' laboratuvar yöntemlerinde kullanılır, resmî metinde doğrulayamadım. Pigment yüzdesini tedarikçi belgesiyle karşılaştırın.'});if(km!=null)need(pos(km)&&km<=100,'Kuru madde 0–100 arasında olmalı.');
  let ref=null;const q=input.reference;if(q&&pos(q.e1))ref={e1:q.e1,index:{}};else if(q&&q.a!=null){const t=sample(q,p,'Referans');ref={e1:t.e1,index:indices(t,input.pigment)}}
  const index=indices(s,input.pigment),low=s.a<.2,high=s.a>.8;
  if(low||high){const d=s.df*s.a/.5;warnings.push({level:'warn',text:'Absorbans '+f(s.a,3)+'. En güvenilir aralık çoğu cihazda 0,2 – 0,8’dir. '+(high||d>=1?'Seyreltmeyi yaklaşık '+f(d,1)+' kat yapıp yeniden ölçün.':'Daha çok numune tartın.')})}
  if(index.haze>.05)warnings.push({level:'warn',text:'A700 yüksek, çözelti bulanık. Santrifüjleyin veya 0,45 µm filtreden süzüp yeniden ölçün. Bulanıklık rengi olduğundan güçlü gösterir.'});
  if(index.purity!=null&&index.purity<.7)warnings.push({level:'warn',text:'Saflık 0,7’nin altında. Protein ve başka maddeler yüksek, müşteriye gıda sınıfı mavi diye sunmadan önce arındırmayı denetleyin.'});
  if(index.pc<=0){delete index.pc;warnings.push({level:'stop',text:'652 nm değeri 620 nm’ye göre çok yüksek. Fikosiyanin hesaplanamıyor, iki okumayı denetleyin.'})}
  let active=p.pure?s.e1/p.pure*100:null;if(index.pc!=null)active=index.pc*s.df*s.path**-1*input.sample.volMl/(input.sample.massG*1000)*100;
  if(active!=null&&active>100)warnings.push({level:'stop',text:'Pigment %100’ü aşıyor. Tartım, hacim, seyreltme veya çözücüde hata var.'});
  const strength=ref?s.e1/ref.e1*100:null,asta=input.pigment==='paprika'&&s.r(460)!==null?s.r(460)*s.df*input.sample.volMl/(100*input.sample.massG*s.path)*16.4:null;
  return {pigment:input.pigment,name:p.name,nm,medium:p.medium,source:p.src?SRC[p.src]:null,e1:s.e1,e10:s.e10,dry:km!=null?s.e1*100/km:null,active,activeAs:input.pigment==='phycocyanin'?'fikosiyanin':p.as||null,asta,index,reference:ref,strength,warnings};
 }
 // Instrumental colour: sample minus reference, explained with everyday words.
 function hunter({sample:s,reference:r,space='cielab',limit=2}){
  for(const [v,n] of [[s,'Numune'],[r,'Referans']])need(Array.isArray(v)&&v.length===3&&v.every(ok)&&v[0]>=0&&v[0]<=100&&Math.abs(v[1])<=150&&Math.abs(v[2])<=150,n+' için L, a ve b değerlerini girin. L 0–100 arasındadır.');
  need(['cielab','hunter'].includes(space),'Renk ölçeğini seçin.');need(pos(limit)&&limit<=20,'Kabul sınırı 0–20 arasında olmalı.');
  const [L,a,b]=s.map((v,i)=>v-r[i]),c=v=>Math.hypot(v[1],v[2]),h=v=>(Math.atan2(v[2],v[1])*180/Math.PI+360)%360,dC=c(s)-c(r),dE=Math.hypot(L,a,b),e00=space==='cielab'?G.deltaE00(r,s):null;
  const dH=Math.sqrt(Math.max(0,a*a+b*b-dC*dC)),words=[],big=.5;
  if(Math.abs(L)>=big)words.push(L>0?'daha açık':'daha koyu');
  if(Math.abs(a)>=big)words.push(a>0?(r[1]<-5?'daha az yeşil':'daha kırmızı'):(r[1]>5?'daha az kırmızı':'daha yeşil'));
  if(Math.abs(b)>=big)words.push(b>0?(r[2]<-5?'daha az mavi':'daha sarı'):(r[2]>5?'daha az sarı':'daha mavi'));
  const value=e00??dE;
  return {space,d:{L,a,b,C:dC,H:dH},hue:[h(s),h(r)],chroma:[c(s),c(r)],dE,e00,value,limit,pass:value<=limit,tone:dH>Math.max(Math.abs(L),Math.abs(dC)),words,say:words.length?'Numune referanstan '+words.join(', ')+'.':'Numune ile referans arasında gözle seçilen bir yön yok.'};
 }
 // Spectro says how strong, Hunter says which way it moved. Together they give one decision.
 function colourDecision({measured=null,hunter:h=null,tolerance=5,toneTolerance=5}){
  need(measured||h,'Spektrofotometre veya Hunter ölçümlerinden en az birini girin.');need(pos(tolerance)&&tolerance<=50,'Renk gücü payı 0–50 arasında olmalı.');
  if(measured?.warnings.some(w=>w.level==='stop'))return {level:'stop',title:'Önce ölçümü düzeltin',why:measured.warnings.map(w=>w.text),todo:['Aynı numuneden iki yeni tartım yapın, sonuçların farkı %2’yi geçmesin.'],diff:null};
  const diff=K.diagnose({measured,hunter:h,tolerance,toneTolerance}),ref=measured?.reference?.index||{},now=measured?.index||{},why=[...(measured?.warnings||[]).map(w=>w.text),...diff.why];let todo=diff.todo.slice();
  const browned=ok(ref.brown)&&ok(now.brown)&&now.brown>ref.brown*1.1;
  let [level,title]={none:['ok','Kabul'],strength:['warn',diff.strength==='weak'?'Renk gücü düşük':'Renk gücü yüksek'],tone:['warn','Ton farklı'],both:['warn','Hem güç hem ton farklı'],look:['warn','Görünüm farklı'],unknown:measured&&!measured.reference?['warn','Ölçüm tamam, karar için referans gerekli']:['warn','Farkın nedeni için ölçüm eksik']}[diff.where];
  if(browned){level='stop';title='Esmerleşme var, dozla düzeltmeyin';todo=['Dozu artırarak düzeltmeyin, esmerlik de artar. Isı süresini, kurutucu çıkış sıcaklığını ve depo sıcaklığını denetleyin.','Bu lotu kahverengimsi tonu kaldıran ürünlere ayırın veya taze lotla paçallayıp yeniden ölçün.',...todo.filter(x=>!/çarpın|standart güce indirin|kat koyup|Doz değiştirmek çözmez|^Taze, az ısı/.test(x))]}
  if(level==='ok'&&measured?.warnings.some(w=>w.level!=='note')){level='warn';title='Sonuç uygun görünüyor, ölçümü tekrarlayın'}
  return {level,title,why,todo,diff};
 }
 // Bringing a powder lot to the strength on the label.
 function standardise({kg,e1,target,strongE1}){
  need(pos(kg)&&kg<=1e6&&pos(e1)&&pos(target),'Lot kg, ölçülen E1% ve hedef E1% gerekli.');
  if(Math.abs(e1/target-1)<1e-9)return {type:'none',text:'Lot hedef güçte.'};
  if(e1>target){const add=kg*(e1/target-1);return {type:'carrier',add,total:kg+add,text:f(kg,3)+' kg toza '+f(add,3)+' kg taşıyıcı ekleyin, '+f(kg+add,3)+' kg hedef güçte toz çıkar.'}}
  need(pos(strongE1)&&strongE1>target,'Lot zayıf. Karıştırmak için hedeften güçlü ikinci bir lotun E1% değerini girin.');
  const add=kg*(target-e1)/(strongE1-target);return {type:'blend',add,total:kg+add,text:f(kg,3)+' kg zayıf lota '+f(add,3)+' kg güçlü lot ekleyin, '+f(kg+add,3)+' kg hedef güçte toz çıkar.'};
 }

 /* ---------- 2. caramel ---------- */
 // Limits: EU 231/2012. eq = expressed on an equivalent colour basis (product with colour intensity 0.1).
 const L=(key,name,min,max,unit,eq)=>({key,name,min,max,unit,eq:!!eq});
 const CARAMEL={
  a:{code:'E150a',name:'Sade karamel',made:'Yalnız şeker ve ısı. Asit veya alkali kullanılabilir, amonyum ve sülfit kullanılmaz.',charge:'Zayıf, sınıfa göre hafif negatif',ebc:.053,use:'Yüksek alkollü içki, tatlı, fırın ürünü, sade etiket isteyen müşteri',not:'Renk gücü düşüktür, doz yükselir. Tadı belirgindir.',
   limits:[L('ci','Renk yoğunluğu',.01,.12,''),L('dea','DEAE selüloza bağlanan renk',null,50,'%'),L('n','Toplam azot',null,.1,'%'),L('s','Toplam kükürt',null,.2,'%')]},
  b:{code:'E150b',name:'Kostik sülfit karamel',made:'Sülfit bileşikleriyle. Amonyum kullanılmaz.',charge:'Negatif',ebc:null,use:'Konyak tipi içki, sirke, bazı özel içecekler',not:'Az üretilen sınıftır. Sülfit alerjen beyanını denetleyin.',
   limits:[L('ci','Renk yoğunluğu',.05,.13,''),L('deaMin','DEAE selüloza bağlanan renk',50,null,'%'),L('n','Toplam azot',null,.3,'%',true),L('so2','Kükürt dioksit',null,.2,'%',true),L('s','Toplam kükürt',.3,3.5,'%',true)]},
  c:{code:'E150c',name:'Amonyak karamel',made:'Amonyum bileşikleriyle. Sülfit kullanılmaz.',charge:'Pozitif',ebc:.076,use:'Bira, soya sosu, sos, sirke, fırın ürünü',not:'Asitli berrak içecekte ve negatif yüklü maddelerle çökebilir. 4-MEI ve THI her lotta izlenir.',
   limits:[L('ci','Renk yoğunluğu',.08,.36,''),L('nh3','Amonyak azotu',null,.3,'%',true),L('mei','4-MEI',null,200,'mg/kg',true),L('thi','THI',null,10,'mg/kg',true),L('s','Toplam kükürt',null,.2,'%',true),L('n','Toplam azot',.7,3.3,'%',true)]},
  d:{code:'E150d',name:'Amonyum sülfit karamel',made:'Hem amonyum hem sülfit bileşikleriyle.',charge:'Güçlü negatif',ebc:.085,use:'Kola ve asitli içecek, sos, çorba, çeşni',not:'Pozitif yüklü proteinle çökebilir. Birada çoğunlukla E150c seçilir. Sülfit ve 4-MEI izlenir.',
   limits:[L('ci','Renk yoğunluğu',.1,.6,''),L('deaMin','DEAE selüloza bağlanan renk',50,null,'%'),L('nh3','Amonyak azotu',null,.6,'%',true),L('so2','Kükürt dioksit',null,.2,'%',true),L('mei','4-MEI',null,250,'mg/kg',true),L('n','Toplam azot',.3,1.7,'%',true),L('s','Toplam kükürt',.8,2.5,'%',true)]}
 };
 const cls=x=>{const k=String(x||'').toLowerCase().replace(/^e?150/,'');need(Object.hasOwn(CARAMEL,k),'Karamel sınıfını seçin: E150a, b, c veya d.');return k};
 // Readings are of a solution with `gl` grams of product per litre. 0.1 % w/v = 1 g/L.
 function caramelColour({type,a610,a510,a560,gl=1,path=1,solids}){
  const k=cls(type);need(pos(a610)&&a610<=6,'610 nm absorbansını girin.');need(pos(gl)&&gl<=1000&&pos(path)&&path<=10,'Derişim ve küvet yolunu denetleyin.');if(solids!=null)need(pos(solids)&&solids<=100,'Kuru madde 0–100 arasında olmalı.');
  const asIs=a610/(gl*path),warnings=[];if(a610<.1||a610>.8)warnings.push('A610 '+f(a610,3)+'. 0,1 – 0,8 arasına gelecek derişimde yeniden ölçün, sonucu uygulama 1 g/L’ye çevirir.');
  const hue=pos(a510)?10*Math.log10(a510/a610):null;if(hue!==null&&(hue<2||hue>9))warnings.push('Ton indeksi beklenen aralığın dışında. 510 ve 610 nm okumalarını denetleyin.');
  return {type:k,code:CARAMEL[k].code,asIs,ci:solids!=null?asIs*100/solids:null,tp:pos(a560)?a560/(gl*path):null,hue,ebc:CARAMEL[k].ebc?asIs*20000/CARAMEL[k].ebc:null,warnings,hueSay:hue===null?null:hue>=6?'Sarı ve kırmızıya yakın, açık ton.':hue>=4.5?'Kırmızımsı kahve.':'Koyu, siyaha yakın kahve.'};
 }
 // values are as measured on the product; solids and colour intensity convert them to the basis of the limit.
 function caramelCheck({type,solids,values={}}){
  const k=cls(type),c=CARAMEL[k];need(pos(solids)&&solids<=100,'Kuru madde yüzdesi gerekli, sınırlar kuru madde ve renk yoğunluğuna göre verilir.');
  const ci=values.ci;if(ci!=null)need(pos(ci)&&ci<=2,'Renk yoğunluğu 0–2 arasında olmalı.');
  const rows=c.limits.map(l=>{
   const key=l.key==='deaMin'?'dea':l.key,raw=values[key];if(raw==null)return {...l,key,state:'missing',text:'Ölçülmedi'};
   need(ok(raw)&&raw>=0,l.name+' geçersiz.');
   if(l.eq&&ci==null)return {...l,key,raw,state:'missing',text:'Renk yoğunluğu olmadan çevrilemez'};
   const v=key==='ci'||key==='dea'?raw:l.eq?raw*100/solids*.1/ci:raw*100/solids,bad=l.min!=null&&(key==='dea'?v<=l.min:v<l.min)||l.max!=null&&v>l.max;
   return {...l,key,raw,value:v,state:bad?'bad':'ok'};
  });
  const bad=rows.filter(r=>r.state==='bad'),miss=rows.filter(r=>r.state==='missing');
  return {type:k,code:c.code,rows,level:bad.length?'stop':miss.length?'warn':'ok',title:bad.length?'Lotu ayırın, '+bad.map(r=>r.name).join(', ')+' sınır dışında':miss.length?'Karar için '+miss.length+' analiz eksik':'Girilen bütün değerler şartnameye uygun',note:'Arsenik, kurşun, cıva ve kadmiyum ayrıca laboratuvar raporuyla denetlenir.'};
 }
 // 4-MEI taken with one serving, against the Californian warning level.
 function mei({mg,doseGkg,servingG,perDay=1}){need([mg,doseGkg,servingG,perDay].every(pos)&&doseGkg<=1000,'4-MEI, doz ve porsiyon sıfırdan büyük olmalı.');const ug=mg*doseGkg*servingG/1000*perDay;return {ug,level:ug>29?'warn':'ok',text:'Günde '+f(ug,1)+' µg 4-MEI. Kaliforniya uyarı eşiği 29 µg/gün. '+(ug>29?'Bu pazarda uyarı etiketi gerekebilir, düşük 4-MEI kalite seçin.':'Eşiğin altında.')}}
 const CARAMEL_APPS=[['cola','Kola ve asitli içecek','d','Asitte çökmez, yükü negatiftir.'],['beer','Bira','c','Yükü pozitiftir, bira proteinleriyle çökmez.'],['soy','Soya sosu ve tuzlu sos','c','Tuza dayanıklı kalite seçin.'],['spirit','Viski, rom, likör','a','Yüksek alkolde berrak kalan kaliteyi seçin.'],['vinegar','Sirke','c','Asit ve tortu denemesini sirkenin kendisinde yapın.'],['bakery','Ekmek, bisküvi, kek','c','Sulu veya toz, hamura su fazıyla girer.'],['soup','Çorba, et suyu, çeşni','d','Toz form kuru karışıma uygundur.'],['dairy','Sütlü tatlı, dondurma','a','Sütün proteiniyle çökme denemesi yapın.'],['clean','Sade etiket isteyen müşteri','a','Renk amacı varsa yine E150a diye yazılır.']];

 // Jacketed reactor: how long to heat and cool, and the pressure water alone makes.
 const cpSyrup=bx=>4.187*(1-.0056*bx);
 const waterBar=t=>t<100?Math.max(0,10**(8.07131-1730.63/(233.426+t))/750.06):10**(8.14019-1810.94/(244.485+t))/750.06;
 function reactor({kg,brix,from=25,to,jacket,area,u=300,coolTo=null,coolant=null,uCool=150,quenchKg=0,quenchC=20}){
  need(pos(kg)&&kg<=1e5,'Şurup miktarını kg yazın.');need(pos(brix)&&brix<=90,'Brix 0–90 arasında olmalı.');need(ok(from)&&ok(to)&&to>from&&to<=200,'Hedef sıcaklık başlangıçtan yüksek ve en çok 200 °C olmalı.');need(ok(jacket)&&jacket>to,'Ceket sıcaklığı hedeften yüksek olmalı, yoksa reaktör hedefe ulaşmaz.');need(pos(area)&&pos(u),'Isı geçiş alanı gerekli.');
  const cp=cpSyrup(brix),UA=u*area/1000,heat=kg*cp*(to-from),heatMin=kg*cp/UA*Math.log((jacket-from)/(jacket-to))/60,bar=Math.max(0,waterBar(to)-1.01325),out={cp,heatKwh:heat/3600,heatMin,barG:bar,peakKw:UA*(jacket-from)};
  let T=to,m=kg,km=kg*brix/100,c=cp;
  if(quenchKg>0){need(quenchKg<=kg&&ok(quenchC)&&quenchC>=0&&quenchC<to,'Soğutma suyu şuruptan çok olamaz ve sıcaklığı hedeften düşük olmalı.');T=(m*c*T+quenchKg*4.187*quenchC)/(m*c+quenchKg*4.187);m+=quenchKg;c=cpSyrup(km/m*100);out.quench={kg:quenchKg,to:T,brix:km/m*100}}
  if(coolTo!=null){need(ok(coolTo)&&coolTo<to&&ok(coolant)&&coolant<coolTo,'Soğutma suyu, soğutma hedefinden soğuk olmalı.');const UC=uCool*area/1000;out.coolMin=T>coolTo?m*c/UC*Math.log((T-coolant)/(coolTo-coolant))/60:0;out.coolKwh=Math.max(0,m*c*(T-coolTo)/3600)}
  out.solidsKg=km;out.finalKg=m;
  out.notes=['Tepkime ısısı hesaba katılmadı. Karamelleşme kendi kendine de ısınır, hedefe 10–15 °C kala ısıtmayı kısın.','Isı geçiş katsayısı tahmindir. İlk partide ısınma süresini ölçüp katsayıyı düzeltin.'];
  return out;
 }
 // The blend that brings a caramel batch to the strength on its label with water.
 function dilute({kg,asIs,target,solids}){need([kg,asIs,target].every(pos)&&asIs>=target,'Ölçülen renk hedeften düşük. Suyla güçlendirilemez, daha koyu partiyle karıştırın.');const water=kg*(asIs/target-1);return {water,total:kg+water,solids:pos(solids)?solids*kg/(kg+water):null}}
 const SAFE=['Basınç, amonyak ve sülfit birlikte tehlikelidir. Emniyet ventili, patlama diski, amonyak algılayıcı, gaz yıkama ve acil soğutma çalışmadan başlamayın.','Asit ile bisülfiti açık kapta buluşturmayın, zehirli kükürt dioksit çıkar. Amonyak ve asidi ayrı hatlardan verin.','İlk denemeyi proses güvenliği sorumlusuyla, küçük basınçlı laboratuvar reaktöründe yapın.'];
 const PROCESS={
  a:[['Şurubu hazırla','Glikoz şurubu veya şekeri reaktöre alın, Brix ve pH yazın.','Farklı şeker farklı hızda koyulaşır.'],['Katalizörü ekle','Yalnız izinli asit veya alkaliyi karıştırarak verin. Amonyum ve sülfit koymayın.','Bu iki maddeden biri girerse ürün artık E150a olmaz.'],['Isıt ve renk izle','Doğrulanmış sıcaklığınıza çıkın. 10 dakikada bir numune alıp A610 ve ton indeksini ölçün.','Renk sona doğru hızlanır.'],['Hızlı soğut','Hedef rengin biraz altında ceketi soğutmaya alın, sıcak suyu yavaş verin.','Geç kalınırsa jel ve yanık tat oluşur.'],['Ayarla ve süz','Brix, pH ve renk gücünü ayarlayın, süzün, sıcakken doldurun.','Tortu ve mikrop riskini düşürür.']],
  b:[['Şurubu hazırla','Brix ve pH yazın.','Başlangıç sabit olmalı.'],['Sülfiti ver','Sülfit çözeltisini kapalı hattan, asitten ayrı verin.','Asitle buluşursa kükürt dioksit çıkar.'],['Kapalı reaktörde ısıt','Doğrulanmış sıcaklık ve sürenizi kullanın, renk izleyin.','Kükürt oranı rengi ve sınıfı belirler.'],['Soğut, gazı yıkamaya al','Basıncı yıkama kulesi üzerinden düşürün.','Çalışan ve çevre güvenliği.'],['Analiz et','SO₂, toplam kükürt, azot ve renk yoğunluğu.','Alerjen ve şartname kontrolü.']],
  c:[['Şurubu ön ısıt','Patent örneğinde kuru maddesi en az %75–80 olan şurup, katalizörden önce yaklaşık 110 °C’ye ısıtılıyor.','Aynı kaynak bunun 4-MEI ve THI’yi iyileştirdiğini bildiriyor.'],['Amonyağı kapalı hattan ver','Doğrulanmış oranınızı birkaç noktadan, yavaş verin.','Yerel fazlalık 4-MEI ve sıcak nokta yapar.'],['Basınç altında tut','Patent örneğinde süre 1–2 saat. 10 dakikada bir A610, A510 ve pH alın.','pH düşer, renk hızlanır.'],['Ani soğut','Basıncı yıkama kulesi üzerinden düşürün, 100 °C altına inin.','Tepkimeyi durdurur.'],['Süz ve serbest bırakma analizi','4-MEI, THI, amonyak azotu, toplam azot, renk yoğunluğu, yük testi.','E150c için yasal sınırlar bunlardır.']],
  d:[['Şurubu hazırla','Patent örneğinde glikoz şurubu kullanılıyor. pH’ı yazın.','Glikoz, tepkimeye hazır şekerdir.'],['Amonyum bisülfiti dozla','Doğrulanmış oranınızı kullanın. Aynı patent ailesi yavaş ve kademeli vermeyi, karışım pH’ını 5–6 tutmayı anlatıyor.','Bir anda verilen amonyum 4-MEI’yi yükseltir.'],['Kapalı reaktörde ısıt','Patentte 120–137 °C aralığı var. Basıncı ve sıcaklığı sürekli kaydedin.','Isı verdikçe tepkime kendi de ısınır.'],['Basıncı düşür ve soğut','Renk hedefinde gazı yıkama kulesine alın, 100 °C altına inin.','Renk ve viskozite hızla artmayı sürdürür.'],['Ayarla ve analiz et','4-MEI, SO₂, toplam azot ve kükürt, amonyak azotu, renk yoğunluğu, asitli içecekte berraklık.','Kola müşterisinin ilk soracağı değerler.']]};
 const PROCESS_SRC={a:['eu'],b:['eu'],c:['p3','p3b'],d:['p4']};

 /* ---------- 2b. making caramel from sugar ---------- */
 // Charges are kg per 100 kg syrup. Published worked examples where one could be read; E150b is our own estimate and says so.
 // S = glucose syrup. Steps are [title, how, why].
 const S='Glikoz şurubu (DE 75–80, kuru madde yaklaşık %80)';
 const RECIPES={
  a:{source:'ABD 2,784,118 patentinin 1. örneği (1957, süresi dolmuş).',url:'https://patentimages.storage.googleapis.com/a4/85/87/61ae1f8fe862f1/US2784118.pdf',result:'Patentte pişen kütle hacimce yaklaşık %35 suyla seyreltilince 15–20 Lovibond renk veriyor.',
   rows:[[S,100,'renge dönüşen şeker'],['Sodyum hidroksit çözeltisi (%30)',1.7,'ön işlem katalizörü, saf NaOH yaklaşık %0,5'],['Sülfürik asit çözeltisi (%50, gıda saflığında)',1.3,'pH’ı 3,0’a indirir, miktarı pH metreyle ayarlayın']],
   steps:[['Şurubu alın','Karıştırmalı, havalandırmalı kazana şurubu koyun, Brix ve pH yazın (yaklaşık 4,5). Kazanı yarıdan fazla doldurmayın.','Karamel köpürür.'],['Alkali ön işlem','NaOH çözeltisini karıştırarak ekleyin, yaklaşık 93 °C’de 15–30 dakika tutun.','Şekeri renk vermeye hazırlar.'],['pH’ı indirin','Sülfürik asidi azar azar ekleyerek pH 3,0 yapın.','Yakma adımı bu pH’ta başlar.'],['Yakın (karamelleştirin)','177 °C’ye çıkın ve yaklaşık 1 saat tutun. 10 dakikada bir numune alıp A610 okuyun.','Renk sona doğru hızlanır.'],['Soğutun ve sulandırın','Isıtmayı kesin, sıcaklık düşünce hacimce yaklaşık %35 sıcak suyu ince akışla verin.','Soğuyan kütle katılaşır. Soğuk su ani kaynama yapar.'],['Ayarlayın, süzün','pH, Brix ve renk yoğunluğunu ölçün, süzüp doldurun.','Lot şartnamesi bunlarla yazılır.']],
   alt:{title:'Daha açık renkli sade karamel (aynı patent, 2. örnek)',lines:['100 kg şuruba 0,8 kg %30 NaOH, 93 °C’de 15 dakika.','Sülfürik asitle pH 3,2–3,5.','149–152 °C’de yaklaşık 2,5 saat, sonra %35 su. Patentte renk 4–6 Lovibond.']}},
  b:{estimate:true,source:'Yayımlanmış bir çalışılmış örnek okuyamadım. Bu başlangıç benim tahminimdir, AB 231/2012 kükürt sınırları gözetildi.',result:'Bu sınıfın renk yoğunluğu düşüktür (0,05–0,13).',
   rows:[[S,100,'renge dönüşen şeker'],['Sodyum metabisülfit (E223)',3,'sülfit kaynağı. 2, 3 ve 4 kg ile üç deneme yapın'],['Sodyum hidroksit çözeltisi (%30)',3,'kostik ortam, pH 7–8 olacak kadar'],['Arıtılmış su',5,'metabisülfiti çözer']],
   steps:[['Çözelti hazırlayın','Metabisülfiti suda çözün. Asitli hiçbir şeyle aynı kaba koymayın.','Asitle kükürt dioksit gazı çıkar.'],['Şuruba verin','Şurubu 60–70 °C’ye ısıtın, önce NaOH’ı, sonra sülfit çözeltisini kapalı hattan ekleyin. pH’ı yazın.','Alkali ortamda gaz çıkışı azalır.'],['Kapalı reaktörde pişirin','140–150 °C’ye çıkın, 1–2 saat tutun, 15 dakikada bir A610 ve pH alın.','Süreyi ilk denemenin eğrisi belirler.'],['Soğutun','Basıncı gaz yıkama kulesi üzerinden düşürün, 100 °C altına inin.','Kalan SO₂ havaya değil yıkamaya gitsin.'],['Analiz edin','Renk yoğunluğu, SO₂, toplam kükürt, toplam azot.','Sınıfı ve alerjen beyanını bu sonuçlar belirler.']],
   alt:{title:'Oranı bulmak için üç deneme',lines:['Yalnız metabisülfiti değiştirin: 2, 3 ve 4 kg. Sıcaklık ve süre aynı kalsın.','Renk yoğunluğu, SO₂ ve toplam kükürdü sınırlarla karşılaştırın, uyan en düşük dozu seçin.']}},
  c:{source:'ABD 4,614,662 (amonyak oranı ve sıcaklık örnekleri, süresi dolmuş). Patent sürekli borulu reaktör anlatır; aşağıdaki kesikli kazan uyarlaması benim tahminimdir.',url:'https://patentimages.storage.googleapis.com/9f/a9/ed/259bda2efb7aa1/US4614662.pdf',result:'Patent örneğinde (62 DE, 82 Brix mısır şurubu, yaklaşık 170 °C, 6,5 bar, 14 dakika) A610 (%0,1) 0,105, pH 4,4, 4-MEI 54 ppm.',
   rows:[[S,100,'renge dönüşen şeker'],['Amonyak çözeltisi (%25)',9.6,'katalizör, şeker kuru maddesine göre yaklaşık %3 NH₃']],
   steps:[['Şurubu ön ısıtın','Kapalı, basınca dayanıklı reaktörde 90–100 °C’ye ısıtın. Su içeriğini düşük tutun.','Az su 4-MEI ve süreyi azaltır.'],['Amonyağı verin','Kapalı hattan, sıvı yüzeyinin altından, üç eşit porsiyonda yavaş dozlayın.','Yerel fazlalık 4-MEI ve sıcak nokta yapar.'],['Basınç altında pişirin','120–135 °C’de 1–2 saat tutun. Basınç yaklaşık 2–4 bar olabilir. 10–15 dakikada bir A610 ve pH alın.','Tepkime kendi de ısı verir.'],['Durdurun','Hedef rengin biraz altında soğutun, basıncı yıkama kulesi üzerinden düşürün.','Soğurken renk biraz daha artar.'],['Ayarlayın ve analiz edin','pH, Brix, renk yoğunluğu, 4-MEI, THI, amonyak azotu, toplam azot, biraya veya tuzlu çözeltide berraklık.','E150c sınırları bunlardır.']],
   alt:{title:'Amonyak oranını bulmak için üç deneme',lines:['100 kg şuruba 6,4 – 9,6 – 12,8 kg %25 amonyak (yaklaşık %2, %3, %4 NH₃).','Aynı sıcaklık ve süre. En düşük 4-MEI’yi veren ve rengi tutan oranı seçin.','Sürekli reaktörünüz varsa patent koşulu: 165–170 °C, 6,5–7 bar, 6–14 dakika.']}},
  d:{source:'ABD 9,565,866 patentinin 3. örneği (100 kg glikoza çevrildi). Patent yürürlükte olabilir; ticari üretimden önce patent durumunu kontrol ettirin.',url:'https://patentimages.storage.googleapis.com/4e/e7/58/c4e972018894a6/US9565866.pdf',result:'Patentte sonuç: A610 (%0,1) 0,228, pH 3,24, yoğunluk 1,262, viskozite 30 cP, 4-MEI 10 ppm.',
   rows:[[S,100,'renge dönüşen şeker (patentte DE 80 glikoz)'],['Arıtılmış su',26,'viskoziteyi düşürür'],['Amonyum bisülfit çözeltisi (%70)',30,'hem amonyum hem sülfit kaynağı'],['Fosforik asit (%85)',3.8,'başlangıç pH’ını yaklaşık 3,8 yapar'],['Amonyum hidroksit (%29)',1.3,'121 °C’de 30 dakikada verilir, hızı dizginler'],['Sodyum hidroksit çözeltisi (%50)',3.7,'pişirmeden sonra pH ayarı'],['Arıtılmış su (son ayar)',2,'pişirmeden sonra yoğunluk ayarı']],
   steps:[['Karışımı hazırlayın','Şurup, su, fosforik asit ve amonyum bisülfiti yaklaşık 65 °C’de kapalı kazana alın. pH yaklaşık 3,8.','Asit bisülfitten SO₂ çıkarır, kapak ve gaz yıkama hazır olmalı.'],['Kapatıp ısıtın','82 °C’de havalandırmayı kapatın ve ısıtmaya devam edin.','Gaz kazanda kalır.'],['121 °C’de amonyak verin','Amonyum hidroksiti 30 dakikada basınç altında dozlayın.','Renk oluşum hızını ve pH’ı dizginler.'],['138 °C’de tutun','En çok 138 °C, yaklaşık 4 bar. Toplam süre yaklaşık 2 saat, 10–15 dakikada bir renk izleyin.','138 °C üstünde renk ve katılaşma kontrolden çıkabilir.'],['Ani soğutun','Basıncı gaz yıkama üzerinden düşürün.','Tepkime durur.'],['Ayarlayın','NaOH ve suyla pH 2,4–3,4 ve yoğunluk 1,26’ya ayarlayın, süzün.','Asitli içecek müşterisi bu aralığı ister.']],
   alt:{title:'Daha sade ikinci yol (ABD 11,058,127, yürürlükte olabilir)',lines:['100 kg glikoz şurubuna 24 kg amonyum bisülfit çözeltisi (%68).','Fosforik asitle pH 5,1–5,5.','Kapalı reaktörde yaklaşık 3 saatte 133 °C’ye çıkın, A610 0,22–0,25 olunca ani soğutun.','pH 3,0 ve yoğunluk 1,27’ye ayarlayın. Patentte 4-MEI 7–12 ppm.']}}
 };
 // Stand-ins for the materials of each charge. Ratios are by mole (same acid, base, SO₂ or NH₃), then confirmed by trial.
 const KOH=['Sodyum hidroksit çözeltisi (%30)','Potasyum hidroksit çözeltisi (%30)','Yaklaşık 1,4 katı gerekir. pH metreyle ayarlayın.'];
 const SYRUP=[S,'İnvert şeker şurubu veya sakaroz çözeltisi','Renk oluşum süresi değişir. Sakaroz önce asitle parçalanmalıdır. Aynı kuru maddeyle deneyin.'];
 const SWAPS={
  a:[SYRUP,KOH,['Sülfürik asit çözeltisi (%50, gıda saflığında)','Fosforik asit veya sitrik asit çözeltisi','Miktarı pH 3,0 olana kadar pH metreyle belirleyin. Bu asitler kükürt eklemez.']],
  b:[SYRUP,['Sodyum metabisülfit (E223)','Potasyum metabisülfit (E224)','1 kg yerine 1,17 kg. Sülfit alerjen beyanı aynen sürer.'],['Sodyum metabisülfit (E223)','Sodyum sülfit (E221)','1 kg yerine 1,33 kg. Daha alkalidir, NaOH’ı azaltıp pH’ı ölçün.'],KOH],
  c:[SYRUP,['Amonyak çözeltisi (%25)','Amonyum hidrojen karbonat','1 kg çözelti yerine 1,16 kg. Isınınca CO₂ çıkar: köpürür ve basınç hızlı yükselir. Küçük deneme yapmadan kullanmayın.']],
  d:[SYRUP,['Amonyum bisülfit çözeltisi (%70)','Sodyum metabisülfit + amonyak çözeltisi (%25)','1 kg yerine 0,67 kg metabisülfit ve 0,48 kg amonyak. Sodyum ve kül artar; üç küçük deneme yapın.'],['Fosforik asit (%85)','Sülfürik asit (gıda saflığında)','Miktarı pH 3,8 olana kadar pH metreyle belirleyin. Sulandırırken asidi suya ekleyin.'],['Amonyum hidroksit (%29)','Amonyak çözeltisi (%25)','1 kg yerine 1,16 kg.'],['Sodyum hidroksit çözeltisi (%50)','Potasyum hidroksit çözeltisi (%50)','Yaklaşık 1,4 katı gerekir. pH metreyle ayarlayın.']]
 };

 function caramelRecipe(type){
  const k=cls(type),c=CARAMEL[k],r=RECIPES[k],total=r.rows.reduce((a,x)=>a+x[1],0);
  const rows=r.rows.map(([name,kg,why])=>({name,parts:kg,pct:Math.round(kg/total*1000)/10,why}));rows[0].pct=Math.round((rows[0].pct+100-rows.reduce((a,x)=>a+x.pct,0))*10)/10;
  const limits=c.limits.map(l=>l.name+' '+(l.min!=null&&l.max!=null?f(l.min,2)+'–'+f(l.max,2):l.max!=null?'en çok '+f(l.max,2):'en az '+f(l.min,2))+(l.unit?' '+l.unit:'')+(l.eq?' (renk yoğunluğu 0,1 bazında)':''));
  return {type:k,code:c.code,name:c.name,made:c.made,use:c.use,caution:c.not,rows,steps:r.steps.map(([title,how,why])=>({title,how,why})),limits,safety:k==='a'?['177 °C’lik şeker şurubu ağır yanık yapar. Yüz siperi, ısıya dayanıklı eldiven ve kapalı kazan kenarı kullanın.','Sıcak kütleye su ani kaynama yapar, ince akışla ve uzaktan verin.','Köpük taşabilir. Kazanda yer bırakın, ısıtmayı kesebilecek birini başında tutun.']:SAFE,source:r.source,url:r.url||null,result:r.result,estimate:!!r.estimate,alt:r.alt,swaps:SWAPS[k].map(([name,instead,note])=>({name,instead,note}))};
 }

 /* ---------- 3. what to offer a customer ---------- */
 const CUSTOMERS=[['gummy','Jelibon ve yumuşak şeker','jelibon','gummy'],['choco','Çikolata, kokolin, dolgu','çikolata','cream'],['drink','Asitli içecek','gazoz','drink'],['milk','Süt içeceği','süt içeceği','milk'],['yogurt','Yoğurt, ayran','yoğurt','yogurt'],['icecream','Dondurma','dondurma','icecream'],['candy','Sert şeker','sert şeker','candy'],['pan','Draje, kaplamalı şeker, tablet','draje kaplaması','pan'],['gum','Sakız','sakız','gum'],['jam','Reçel, meyve dolgusu','reçel','jam'],['cheese','Peynir','peynir','cheese'],['butter','Margarin, tereyağı','margarin','butter'],['pasta','Makarna, erişte','makarna','pasta'],['mayo','Mayonez','mayonez','mayo'],['bakery','Bisküvi, kek, ekmek','bisküvi','bakery'],['meat','Sucuk, sosis, köfte','sucuk','meat'],['vmeat','Burger, bitkisel köfte','bitkisel köfte','vmeat'],['fish','Surimi, balık ürünü','surimi','fish'],['snack','Cips ve çerez','cips','snack'],['sauce','Sos, ketçap','ketçap','sauce'],['cola','Kola','kola','cola'],['beer','Bira','bira','beer'],['spirit','Alkollü içki','likör','spirit']];
 const ASK=['Ürününüzün pH’ı ve en yüksek işlem sıcaklığı kaç?','Renk hangi adımda ekleniyor, sonrasında ısı var mı?','Ambalaj saydam mı, raf ömrü kaç ay?','Şu an hangi rengi, kaç g/kg kullanıyorsunuz?','E kodu, vegan, helal veya koşer isteğiniz var mı?','Hangi ülkelerde satılıyor?','Hedef renk için bir numune veya L*a*b* değeri verir misiniz?'];
 const CROSS={gummy:['Yapışmayı azaltan vegan parlatıcı (karnauba + MCT)','Jelibon için asit kaplama karışımı'],choco:['Çikolata draje için sulu parlatıcı','Gam arabik astar'],candy:['Draje parlatıcısı ve gam arabik astar','Toz renk ile tek seferde renk ve parlaklık denemesi'],snack:['Aynı renge uygun cips çeşnisi','Yağla püskürtülen renkli çeşni'],meat:['Köfte veya sucuk çeşnisi ile renk tek karışımda'],bakery:['Yumurtasız fırın parlatıcısı','Yanık şeker veya malt ile E-kodsuz kahverengi'],sauce:['Sos için baharat ve renk ön karışımı'],drink:['Renk + asit + aroma taşıyıcı ön karışım'],icecream:['Renkli sos ve kaplama'],yogurt:['Meyve müstahzarı için renk'],milk:['Kakao veya karamel aromalı toz karışım'],cola:['Düşük 4-MEI kalite E150d'],beer:['Maltsı renk için E-kodsuz kavrulmuş malt'],spirit:['Yüksek alkolde berraklık testli E150a']};
 const STATUS={ok:'Listede',limited:'Sınırlı',no:'Uygun değil',check:'Kontrol gerekli'};
 // US status per colour, from the FDA inventory; anything not seen there stays "check".
 const US={caramel_a:['ok','21 CFR 73.85'],caramel_c:['ok','21 CFR 73.85'],caramel_d:['ok','21 CFR 73.85'],carmine:['ok','21 CFR 73.100. Etikette “carmine” yazılır.'],annatto_bixin:['ok','21 CFR 73.30'],annatto_norbixin:['ok','21 CFR 73.30'],turmeric_sp:['ok','21 CFR 73.600'],curcumin:['check','Zerdeçal listede. Saflaştırılmış kurkumin için 73.600 ve 73.615 kimliğini denetleyin.'],paprika:['ok','21 CFR 73.345'],beet:['check','Pancar tozu listede (73.40). Konsantre betanin ekstraktı için kimliği denetleyin.'],beet_juice:['ok','21 CFR 73.40 ve 73.260'],spirulina:['limited','21 CFR 73.530. Yalnız sayılan ürünlerde.'],spirulina_acid:['limited','21 CFR 73.530. Yalnız sayılan ürünlerde.'],
  black_carrot:['limited','Sebze suyu (73.260) tanımına uyan, suyla elde edilmiş form gerekir.'],purple_potato:['limited','Sebze suyu (73.260) tanımına uyan form gerekir.'],red_radish:['limited','Sebze suyu (73.260) tanımına uyan form gerekir.'],red_cabbage:['limited','Sebze suyu (73.260) tanımına uyan form gerekir.'],black_carrot_juice:['ok','21 CFR 73.260'],radish_juice:['ok','21 CFR 73.260'],purple_potato_juice:['ok','21 CFR 73.260'],red_cabbage_juice:['ok','21 CFR 73.260'],cu_chlorophyllin:['limited','21 CFR 73.125. Yalnız narenciyeli kuru içecek karışımı, en çok %0,2.'],cu_chlorophyll:['check','Gıda listesinde görmedim.'],vegetable_carbon:['no','ABD gıda renk listesinde yok.'],titanium_dioxide:['limited','AB ve Türkiye’de yasak.'],lutein:['check','Gıda renklendiricisi olarak listede görmedim.'],safflower:['check','Listede görmedim.']};
 const MARKETS=[['TR','Türkiye','https://www.mevzuat.gov.tr'],['EU','Avrupa Birliği','https://eur-lex.europa.eu/eli/reg/2008/1333/2026-08-18/eng'],['UK','Birleşik Krallık','https://data.food.gov.uk/regulated-products/food_authorisations'],['US','ABD',SRC.fda[1]],['GULF','Körfez ülkeleri','https://www.gso.org.sa']];
 const marketName=id=>MARKETS.find(m=>m[0]===id)?.[1]||null;
 function exportStatus(id,market){
  const x=C.get(id);need(x,'Madde bulunamadı.');need(marketName(market),'Pazar seçin.');
  if(market==='US'){if(Object.hasOwn(US,id))return {state:US[id][0],text:US[id][1]};return x.group==='colour'?{state:'check',text:'FDA listesinde bu kimliği tek tek denetleyin.'}:{state:'check',text:'GRAS veya katkı izni ürün kullanımıyla denetlenir.'}}
  if(market==='GULF')return {state:'check',text:'GSO 2500 katkı standardını, helal belgesini'+(C.animal.has(id)||M.HALAL.has(id)?' ve hayvansal/alkollü kaynak yasağını':'')+' denetleyin.'};
  return {state:({ok:'ok',food:'ok',no:'no',check:'check'})[x.eu],text:x.eu==='ok'?'Katkı listesinde. Gıda kategorisi ve en yüksek dozu ekten okuyun.':x.eu==='food'?'Gıda bileşeni. Yalnız renk amacıyla seçici özütlendiyse katkı sayılabilir.':x.eu==='no'?'İzinli değil.':'Kimliği ve izni denetleyin.'};
 }
 const LABEL={EU:{caramel_c:'EFSA kabul edilebilir günlük alımı 100 mg/kg vücut ağırlığı. Yüksek dozlu üründe alımı hesaplayın.'},US:{caramel_c:'Kaliforniya’da 4-MEI için 29 µg/gün uyarı eşiği var.',caramel_d:'Kaliforniya’da 4-MEI için 29 µg/gün uyarı eşiği var.'}};
 const DOCS=['Ürün şartnamesi ve analiz sertifikası','Güvenlik bilgi formu','Alerjen, GDO ve ışınlama beyanı','Ağır metal, pestisit, mikotoksin ve mikrobiyoloji raporu','Helal ve istenirse koşer belgesi','Menşe ve sağlık sertifikası','Raf ömrü çalışması ve saklama koşulu','Alıcı ülke dilinde etiket'];
 function offer({app,colour,market='TR',clean=false,vegan=false,halal=false}){
  const c=CUSTOMERS.find(x=>x[0]===app);need(c,'Müşterinin ürününü seçin.');const col=M.COLOURS.find(x=>x.id===colour);need(col,'İstenen rengi seçin.');need(marketName(market),'Pazar seçin.');
  const d=M.design({text:c[2]+' için '+col.name,clean,vegan,halal}),seen=new Set(),items=[],dropped=[];
  const phase=M.APPS.find(x=>x.id===c[3])?.phase,oily=phase==='oil',take=(r,extra)=>{
   const ids=r.rows.filter(x=>C.get(x.id)?.group==='colour').map(x=>x.id),key=ids.slice().sort().join('+');if(!ids.length||seen.has(key))return;
   const states=ids.map(id=>({id,name:C.get(id).name,...exportStatus(id,market)})),no=states.find(s=>s.state==='no');
   if(no){dropped.push(C.get(no.id).name+': '+no.text);seen.add(key);return}
   seen.add(key);items.push({title:r.title,ids,kind:r.kind,clean:r.clean,score:r.evaluation.total,dose:r.dose,why:[...(extra?[extra]:[]),...(r.good||[]).slice(0,2)],risk:[...(r.evaluation.solutions||[]).map(x=>x.risk+' Çözüm: '+x.fix),...(r.bad||[])].slice(0,3),market:states,label:ids.map(id=>LABEL[market]?.[id]).filter(Boolean)})};
  const wanted=colour==='brown'&&!clean?({cola:'d',drink:'d',beer:'c',spirit:'a',sauce:'c',snack:'d',meat:'d',bakery:'c'})[app]:null;
  if(wanted){const info=CARAMEL_APPS.find(x=>x[2]===wanted&&(x[0]===app||['drink','snack','meat','sauce'].includes(app)))||CARAMEL_APPS.find(x=>x[2]===wanted),id='caramel_'+wanted,s=exportStatus(id,market);seen.add(id);
   items.push({title:CARAMEL[wanted].code+' · '+CARAMEL[wanted].name,ids:[id],kind:app==='snack'?'dry':'water',clean:false,score:null,dose:'1 kg üründe 1 – 3 – 10 g ile üç numune yapın. Lotun A610 değeri farklıysa dozu oranla düzeltin. Bu, izin verilen sınır değildir.',why:[info[3],'Yük: '+CARAMEL[wanted].charge+'.'],risk:[CARAMEL[wanted].not],market:[{id,name:CARAMEL[wanted].name,...s}],label:[LABEL[market]?.[id]].filter(Boolean)})}
  // Water never goes into chocolate, oil never into a drink, and a clean label wish is a condition.
  const safe=d.routes.filter(r=>r.evaluation.level!=='stop'&&(oily?!['water','ow','solubil','wo'].includes(r.kind):phase==='both'||!['wo','oil','susp'].includes(r.kind))),good=safe.filter(r=>r.fit!=='düşük'),fits=good.length?good:safe,pool=clean&&fits.some(r=>r.clean)?fits.filter(r=>r.clean):fits;
  for(const r of pool){if(items.length>=5)break;take(r)}
  for(const i of items){const same=pool.find(r=>['spray','dry'].includes(r.kind)&&r.kind!==i.kind&&r.rows.filter(x=>C.get(x.id)?.group==='colour').map(x=>x.id).sort().join('+')===i.ids.slice().sort().join('+'));if(same&&!['spray','dry'].includes(i.kind))i.powder={title:same.title,dose:same.dose}}
  const first=items[0],short=clean&&!items.every(i=>i.clean)?'Bu üründe E-kodsuz seçenek bulamadım. Aşağıdakiler E kodludur.':!items.length&&colour==='black'?'Siyaha en yakın yol koyu kahverengidir. Rengi kahverengi seçip alkalize kakao veya karamel seçeneklerine bakın.':null;
  // A colour being on the additive list says nothing about one meat product, where permissions are narrow.
  const meat=app==='meat'?'Et ürünlerinde renk izni çok dardır ve ürün türüne göre değişir: sucuk, sosis, köfte ve döner ayrı ayrı bakılır. “Listede” yazması bu üründe kullanılabileceği anlamına gelmez. Numune vermeden önce Gıda Katkı Maddeleri Yönetmeliği ekinde müşterinin ürün satırını okuyun.':null;
  return {customer:c[1],colour:col.name,market:marketName(market),marketId:market,items,dropped,short:[meat,short].filter(Boolean).join(' ')||null,ask:ASK,cross:CROSS[app]||[],assumed:d.assumed,docs:market==='TR'?DOCS.slice(0,4).concat(DOCS[6]):DOCS,
   kit:['Her öneriden düşük, orta ve yüksek dozla üç numune','Renksiz şahit','Ölçülmüş L*a*b* ve renk gücü etiketi','Işıkta ve karanlıkta 7 günlük karşılaştırma'],
   message:first?'Merhaba, '+c[1].toLocaleLowerCase('tr-TR')+' ürününüz için '+col.name+' renkte '+items.length+' doğal renk seçeneği hazırladık. İlk önerimiz: '+first.title+'. Düşük, orta ve yüksek dozlu numuneleri gönderebiliriz. Uygun formu kesinleştirmek için ürününüzün pH’ını, en yüksek işlem sıcaklığını ve satıldığı ülkeleri paylaşır mısınız?':null};
 }

 /* ---------- 4. quality plan ---------- */
 const Q=(stage,what,how,when,action,ccp)=>({stage,what,how,when,action,ccp:!!ccp});
 const COMMON=[Q('Hammadde','Belge, lot, ambalaj, yabancı madde','Gözle ve analiz sertifikasıyla','Her lot','Uygun değilse karantina'),Q('Depo','Sıcaklık, nem, ışık','Kayıtlı ölçüm','Günlük','Sapmada lotu ayır')];
 const SHIP=[Q('Serbest bırakma','Şartname, etiket, lot, son tarih','İki kişi kontrolü','Her lot','Eksikse sevk etme'),Q('Şahit','Mühürlü numune','Serin ve karanlık','Her lot','Raf ömrü + 6 ay sakla')];
 const QUALITY={
  powder:{name:'Sprey kurutulmuş toz renk',rows:[...COMMON,Q('Besleme','Brix, pH, viskozite, sıcaklık','Refraktometre, pH metre, viskozimetre','Her parti','Aralık dışındaysa kurutmaya verme'),Q('Besleme','Isıl işlem','Merkez sıcaklık ve süre kaydı','Her parti','Ulaşmadıysa yeniden ısıt veya ayır',true),Q('Kurutma','Giriş ve çıkış sıcaklığı, besleme hızı','Cihaz kaydı','15 dakikada bir','Çıkış değişirse önce beslemeyi ayarla'),Q('Toz','Nem','Nem tayin cihazı','Her varil','Yüksekse ayır, yeniden kurutma kararı al'),Q('Toz','Renk gücü E1%, kahve indeksi','Spektrofotometre','Her lot','Standart güce getir'),Q('Toz','L*a*b* ve ΔE','Hunter Lab','Her lot','Ton dışındaysa paçala'),Q('Toz','Metal','Metal dedektörü, test parçalarıyla','Başta, saatte bir, sonda','Son sağlam testten bu yana olan ürünü ayır',true),Q('Toz','Toplam canlı, maya-küf, Salmonella','Yetkili laboratuvar','Planınıza göre','Sonuç gelmeden sevk etme')],limits:['Nem genelde %5’in altında hedeflenir','Renk gücü referansın ±%5’i','ΔE müşteriyle yazılan sınır']},
  liquid:{name:'Sıvı ve emülsiyon renk',rows:[...COMMON,Q('Karışım','Ekleme sırası, tartım','Çift imza','Her parti','Sıra bozulduysa deneme yap, kalite karar versin'),Q('Emülsiyon','Damla boyutu, ayrışma','Mikroskop, santrifüj','Her parti','Yeniden homojenize et'),Q('Ürün','pH, Brix, viskozite','Cihazla','Her parti','Ayarla, yeniden ölç'),Q('Isıl işlem','Sıcaklık ve süre','Sürekli kayıt','Her parti','Ulaşmadıysa ayır',true),Q('Ürün','E1%, L*a*b*','Spektrofotometre ve Hunter','Her lot','Standart güce getir'),Q('Ürün','Mikrobiyoloji','Yetkili laboratuvar','Planınıza göre','Sonuç gelmeden sevk etme')],limits:['pH reçetedeki hedefin ±0,1’i','Santrifüjde ayrışma yok','Renk gücü referansın ±%5’i']},
  caramel:{name:'Karamel E150a–d',rows:[...COMMON,Q('Reaktör öncesi','Emniyet ventili, amonyak algılayıcı, gaz yıkama','Kontrol listesi','Her parti','Çalışmıyorsa başlama'),Q('Reaksiyon','Sıcaklık, basınç, pH','Sürekli kayıt','Sürekli','Hızlı yükselişte ısıtmayı kes, soğut'),Q('Reaksiyon','A610, A510, viskozite','Spektrofotometre','10 dakikada bir','Hedefin hemen altında soğut'),Q('Ürün','Renk yoğunluğu, ton indeksi, EBC','1 g/L çözelti, 610 ve 510 nm','Her lot','Suyla veya koyu lotla standartlaştır'),Q('Ürün','Kuru madde, pH, viskozite','Cihazla','Her lot','Ayarla'),Q('Ürün','4-MEI (c, d) ve THI (c)','Yetkili laboratuvar, LC-MS/MS','Her lot veya doğrulanmış sıklık','Sınır aşılırsa lotu ayır',true),Q('Ürün','SO₂, toplam azot ve kükürt, amonyak azotu','Laboratuvar','Her lot','Şartname dışıysa ayır'),Q('Ürün','Yük ve tortu','Müşterinin ürününde 24 saat','Her lot','Çökerse o müşteriye gönderme')],limits:['Sınıfın AB 231/2012 değerleri','Ton indeksi kendi standardınızın ±0,2’si','Müşterinin EBC aralığı']},
  seasoning:{name:'Çeşni',rows:[...COMMON,Q('Hammadde','Aflatoksin, Salmonella, pestisit (baharat)','Yetkili laboratuvar','Riskli baharatta her lot','Uygun değilse iade',true),Q('Karışım','Alerjen sırası ve hat temizliği','Hızlı alerjen testi','Her geçişte','Kalıntı varsa yeniden temizle',true),Q('Karışım','Homojenlik','Üç noktadan tuz tayini','Her parti','Fark %5’i aşarsa karıştırmayı uzat'),Q('Ürün','Nem, yığın yoğunluğu, akış','Cihazla','Her lot','Topaklanmada nem kaynağını bul'),Q('Ürün','Renk ve tat','Hunter Lab ve şahitle tadım','Her lot','Paçalla'),Q('Ürün','Metal','Dedektör','Başta, saatte bir, sonda','Son sağlam testten beri olanı ayır',true)],limits:['Tuz hedefin ±%5’i','Nem ürün şartnamesine göre','Beyan dışı alerjen yok']},
  glaze:{name:'Parlatıcı',rows:[...COMMON,Q('Eritme','Mum sıcaklığı ve süresi','Termometre','Her parti','Fazla ısındıysa peroksit ve kokuya bak'),Q('Karışım','Homojenlik, kristal','Cam üstünde film','Her parti','Yeniden ısıt, yavaş soğut'),Q('Ürün','Peroksit, asitlik','Titrasyon','Her lot','Yüksekse ayır'),Q('Uygulama','Parlaklık, yapışma','1 kg draje denemesi','Her lot','Doz ve kurutma havasını ayarla')],limits:['Peroksit yağ şartnamesine göre','24 saat sonra yapışma yok']},
  extract:{name:'Kolon ekstraksiyonu',rows:[...COMMON,Q('Hammadde','Pigment içeriği, nem','Spektrofotometre','Her lot','Düşükse miktarı hesapla artır'),Q('Kolon','Akış, pH, sıcaklık, basınç farkı','Cihaz kaydı','30 dakikada bir','Basınç artarsa akışı düşür'),Q('Kolon','Çıkış absorbansı','Spektrofotometre','Her fraksiyon','Çıkış giriş değerinin %10’una gelince kolonu değiştir'),Q('Evaporasyon','Ürün sıcaklığı, vakum, Brix','Sürekli kayıt','Sürekli','Sıcaklık pigment sınırını aşarsa durdur'),Q('Konsantre','E1%, kalıntı çözücü','Spektrofotometre, GC','Her lot','Çözücü yüksekse yeniden uçur',true)],limits:['Kütle dengesi %95–105 arası kapanır','Kalıntı çözücü yasal sınırın altında']}
 };
 const HACCP_NOTE='KKN işareti adaydır. Kendi tehlike analizinizle doğrulayın, kritik sınırı ölçümle belirleyin.';

 /* ---------- 5. short lessons ---------- */
 const LESSONS=[
  ['Spektrofotometre ne söyler?','Işığın ne kadarını boyanın yuttuğunu ölçer. Renk gücünü verir, gözün gördüğü tonu vermez. Önce boş çözücüyle sıfırlayın, küveti silin, absorbansı 0,2–0,8 arasına getirin.','Absorbans 1,9 çıktı. Ne yaparsınız?',['Sonucu aynen yazarım','Numuneyi yaklaşık 4 kat seyreltip yeniden ölçerim','Daha çok numune tartarım'],1,'1,9 ÷ 0,5 yaklaşık 4 eder. Çok koyu çözeltide cihaz gerçeği düşük gösterebilir.'],
  ['E1% ve renk gücü','E1%, 100 mL’de 1 g ürün olsaydı 1 cm küvette kaç absorbans okunacağıdır. Sayı iki katıysa yarı doz yeter.','Referans E1% 40, yeni lot 36. 100 g yerine kaç gram?',['90 g','100 g','111 g'],2,'100 × 40 ÷ 36 = 111 g. Lot zayıfsa doz artar.'],
  ['Kahve ve mavi indeks','Kırmızı-mor pigmentlerde 420 nm esmerliği, 520 nm asıl rengi, 580 nm mor ve mavi yönü gösterir.','Renk gücü aynı ama kahve indeksi %20 arttı. Ne demek?',['Lot daha güçlü','Pigment ısı veya depoda bozulmaya başlamış','Cihaz bozuk'],1,'Dozu artırmak esmerliği de artırır. Isı ve süreyi düşürmek gerekir.'],
  ['Hunter Lab okumak','L açıklık, a kırmızı–yeşil, b sarı–mavi yönüdür. Fark hesaplanırken numuneden referans çıkarılır.','Δb = +3 çıktı, hedef sarı. Numune nasıl?',['Daha sarı','Daha mavi','Daha koyu'],0,'b artınca sarı yönüne gidilir.'],
  ['Karamelin yükü','Karamel taneciği elektrik yükü taşır. Ürünün proteini veya zamkı zıt yüklüyse birleşip çöker.','Bira müşterisine genelde hangisi?',['E150a','E150c','E150d'],1,'E150c pozitif yüklüdür ve bira proteinleriyle çökmez. Kolada E150d seçilir.'],
  ['4-MEI neden izlenir?','Amonyumlu karamellerde ısıyla oluşan yan üründür. AB sınırı E150c için 200, E150d için 250 mg/kg’dır ve 0,1 renk yoğunluğuna göre verilir.','Hangi uygulama 4-MEI’yi düşürmeye yardım eder?',['Amonyumu bir anda vermek','Kademeli dozlamak ve hızlı soğutmak','Daha uzun pişirmek'],1,'Yerel fazlalık ve uzun süre 4-MEI’yi artırır.'],
  ['Sprey kurutucuda toz yapışıyor','Şekeri çok besleme, sıcakta yumuşar ve duvara yapışır. Taşıyıcı bu yumuşama sıcaklığını yükseltir.','İlk neyi değiştirirsiniz?',['Giriş sıcaklığını çok artırırım','Maltodekstrin oranını artırır, besleme hızını düşürürüm','Kurutucuyu durdurup temizlerim, aynı ayarla sürerim'],1,'Tek tek deneyin: önce taşıyıcı, sonra besleme hızı.'],
  ['Kolonda ne zaman dururum?','Kolon dolunca renk çıkıştan kaçar. Çıkışın absorbansı girişinkinin %10’una gelince kolon değişir.','Giriş 2,0, çıkış 0,2. Ne yaparsınız?',['Devam ederim','İkinci kolona geçerim','Akışı artırırım'],1,'0,2 ÷ 2,0 = %10. Kırılma noktasına geldiniz.'],
  ['Hangi ürüne hangi form?','Sulu ürüne suda çözünen, yağlı ürüne yağda çözünen veya yağda öğütülmüş renk verilir. Yağda çözünen rengi suya sokmanın yolu O/W emülsiyon, suda çözünen rengi yağa sokmanın yolu W/O emülsiyondur.','Müşteri çikolata yapıyor. Hangisini verirsiniz?',['Su bazlı sıvı','Yağda öğütülmüş veya yağda çözünen renk','O/W emülsiyon'],1,'Çikolata su kabul etmez. Az su bile çikolatayı kalınlaştırır.'],
  ['Fark güçte mi, tonda mı?','Renk gücü ne kadar renk olduğunu, indeksler nasıl bir renk olduğunu söyler. İndeks bir orandır, seyreltince değişmez. Güç düşük ama indeksler aynıysa doz yeter. İndeks değiştiyse başka bir lotla karıştırmak gerekir.','Güç %90, kahve ve mavi indeks referansla aynı. Ne yaparsınız?',['Başka lotla paçallarım','Dozu 1,11 ile çarparım','Lotu reddederim'],1,'100 ÷ 90 = 1,11. Ton aynı olduğu için doz farkı kapatır.'],
  ['Teorik toz rengi','Kurutucuda yalnız su uçar, renk kuru maddede kalır. Teorik toz gücü = beslemenin gücü ÷ kuru madde oranı × (1 − toz nemi). Ölçülen değer bundan düşükse renk ısıda kaybolmuştur.','Besleme E1% 4, kuru madde %32, toz nemi %4. Toz kaç olmalı?',['4','12','32'],1,'4 ÷ 0,32 × 0,96 = 12. Toz 11,2 çıktıysa rengin %93’ü korunmuştur.'],
  ['O/W mi, W/O mu?','İlk harf damlayı, ikinci harf çevreyi söyler. O/W suda yağ damlasıdır, W/O yağda su damlasıdır. Gam arabik O/W, PGPR W/O kurar.','Paprika rengini içeceğe koyacaksınız. Hangisi?',['W/O emülsiyon','O/W emülsiyon','Yağda çözelti'],1,'Paprika yağda çözünür. İçeceğe ancak suda dağılan küçük yağ damlası olarak girer.'],
  ['Renk ve pH','Antosiyaninler asitte kırmızı, nötrde mor ve mavidir. Düz spirulina pH 4,5 altında çöker. Klorofil asitte zeytin rengine döner. Karmin ve norbiksin asitte çöker.','Kırmızı lahana rengi pH 3 içecekte nasıl görünür?',['Mavi','Eflatun-pembe','Yeşil'],1,'pH düştükçe antosiyanin kırmızıya kayar. Gerçek mor için aside dayanıklı mavi eklenir.'],
  ['Beslemeden kaç kilo toz çıkar?','Kuru madde kaybolmaz, yalnız su uçar. Toz = besleme × kuru madde ÷ (1 − toz nemi). Sonra kurutucunun toplama oranıyla çarpın.','100 kg besleme %30 kuru madde, toz nemi %4, toplama %85. Kaç kg toz?',['30 kg','26,6 kg','85 kg'],1,'30 ÷ 0,96 = 31,25 kg. Bunun %85’i 26,6 kg’dır.'],
  ['E-kodsuz ne demek?','Meyve ve sebze suyu konsantresi gıda sayılır. Renk, tat ve şekerden ayrılıp saflaştırılırsa renklendirici katkı olur ve E numarası alır.','Turptan reçine kolonuyla saflaştırılmış antosiyanin nedir?',['Renklendirici gıda','Katkı (E163)','Aroma'],1,'Seçici saflaştırma yapıldı. Etikete E163 veya antosiyanin yazılır.'],
  ['Ekstraksiyonda ters akım','Temiz çözücü, rengi en çok tükenmiş ham maddeye girer. Renkli sıvı en taze ham maddeden çıkar. Böylece az çözücüyle çok renk alınır.','Taze çözücü önce hangi kolona girer?',['En taze ham maddeye','Rengi en çok tükenmiş ham maddeye','Fark etmez'],1,'Tükenmiş ham maddede kalan son rengi ancak temiz çözücü alır.'],
  ['Çeşniyi doğru karıştırmak','Ağır ve hafif tozlar tek seferde eşit dağılmaz. %2 altındaki maddeler önce tuzla ön karışım yapılır, akış yardımcısı en son girer.','Silikayı ne zaman verirsiniz?',['En başta','Son 2–3 dakikada','Paketlerken'],1,'Silika taneciklerin yüzeyini kaplar. Erken girerse baharatın tuza tutunmasını zorlaştırır.'],
  ['Parlatıcıyı ürüne göre seçmek','Jelibonda kuru yağ-mum, çikolatada sulu gam ve dekstrin, pastada pektinli sulu parlatıcı kullanılır.','Jelibona neden sulu parlatıcı vermeyiz?',['Pahalıdır','Yüzeyi eritir ve jelibonlar yapışır','Renk verir'],1,'Jelibonun yüzeyi şekerdir. Su onu çözer.']
 ].map(([title,text,question,choices,answer,why])=>({title,text,question,choices,answer,why}));

 /* ---------- data a model may see: fixed ids and numbers, never names or text ---------- */
 const r3=v=>v==null?null:Number(v.toPrecision(5));
 function facts(raw){
  if(raw?.kind==='measure'){
   const m=raw.measure?measure(raw.measure):null,h=raw.hunter?hunter(raw.hunter):null,d=colourDecision({measured:m,hunter:h,tolerance:raw.tolerance??5});
   return {konu:'renk ölçümü yorumu',pigment:m?m.name:null,tepeNm:m?.nm??null,E1:r3(m?.e1),pigmentYüzde:r3(m?.active),renkGücüYüzde:r3(m?.strength),indeksler:m?Object.fromEntries(Object.entries(m.index).map(([k,v])=>[INDEX[k][0],r3(v)])):null,referansİndeksler:m?.reference?Object.fromEntries(Object.entries(m.reference.index).map(([k,v])=>[INDEX[k][0],r3(v)])):null,
    fark:h?{ölçek:h.space,dL:r3(h.d.L),da:r3(h.d.a),db:r3(h.d.b),dC:r3(h.d.C),dH:r3(h.d.H),dE:r3(h.value),kabul:h.limit}:null,farkınYeri:d.diff?.title??null,dozÇarpanı:r3(d.diff?.factor),uygulamaKararı:d.title,uygulamaGerekçesi:d.why};
  }
  if(raw?.kind==='caramelmake'){
   const r=caramelRecipe(raw.type),kg=pos(raw.kg)&&raw.kg<=1e5?raw.kg:1;
   return {konu:'karamel üretim reçetesi',sınıf:r.code+' '+r.name,tanım:r.made,kullanım:r.use,partiKg:kg,tahminMi:r.estimate,başlangıçReçetesi:r.rows.map(x=>({name:x.name,pct:x.pct,why:x.why})),başlangıçAdımları:r.steps.map(s=>s.title+': '+s.how),hedefSınırlar:r.limits,güvenlik:r.safety,dayanak:r.source};
  }
  if(raw?.kind==='caramel'){
   const k=cls(raw.type),c=CARAMEL[k],chk=raw.solids?caramelCheck({type:k,solids:raw.solids,values:raw.values||{}}):null,re=raw.reactor?reactor(raw.reactor):null;
   return {konu:'karamel üretimi ve kalite',sınıf:c.code+' '+c.name,tanım:c.made,yük:c.charge,tonİndeksi:r3(raw.hue),analizler:chk?chk.rows.filter(x=>x.state!=='missing').map(x=>({ad:x.name,ölçülen:x.raw,sınırBazında:r3(x.value),enAz:x.min,enÇok:x.max,birim:x.unit,durum:x.state==='ok'?'uygun':'dışında'})):null,reaktör:re?{ısıtmaDk:r3(re.heatMin),soğutmaDk:r3(re.coolMin),suBuharıBasıncıBar:r3(re.barG),hedefC:raw.reactor.to}:null,adımlar:PROCESS[k].map(s=>s[0]+': '+s[1])};
  }
  if(raw?.kind==='customer'){
   const o=offer(raw);return {konu:'müşteriye ürün önerme',müşteriÜrünü:o.customer,renk:o.colour,pazar:o.market,istekler:['clean','vegan','halal'].filter(k=>raw[k]===true).map(k=>({clean:'E kodsuz',vegan:'vegan',halal:'helal'})[k]),uygulamaÖnerileri:o.items.map(x=>({ad:x.title,doz:x.dose,pazarDurumu:x.market.map(m=>m.name+': '+STATUS[m.state]),risk:x.risk}))};
  }
  return null;
 }
 /* ---------- which tool a sentence wants ---------- */
 const APP_RE=[['jam',/\brecel|marmelat|meyve(li)? dolgu/],['cheese',/peynir(?! (cesni|aroma))/],['butter',/margarin|tereyag/],['pasta',/makarna|eriste/],['vmeat',/burger|bitkisel (et|kofte)/],['fish',/surimi|\bbalik\b/],['mayo',/mayonez/],['cola',/\bkola\b|cola/],['beer',/\bbira/],['spirit',/likor|viski|\brom\b|alkollu/],['gummy',/jelibon|jole|yumusak seker/],['choco',/cikolata|kokolin|dolgu|krema/],['icecream',/dondurma/],['yogurt',/yogurt|ayran/],['milk',/\bsut/],['candy',/sert seker|bonbon/],['pan',/\bdraje|tablet kapla|\bkapsul/],['gum',/\bsakiz/],['bakery',/biskuvi|\bkek\b|ekmek|kurabiye|firin/],['meat',/sucuk|sosis|salam|kofte|\bet\b/],['snack',/cips|cerez|kraker/],['sauce',/\bsos|ketcap|mayonez/],['drink',/icecek|gazoz|limonata|soda|\bsurup/]];
 const MARKET_RE=[['US',/amerika|\babd\b|\busa\b/],['UK',/ingiltere|birlesik krallik/],['GULF',/korfez|dubai|suudi|katar|kuveyt|\bbae\b/],['EU',/avrupa|almanya|fransa|hollanda|italya|ispanya|\bab\b/]];
 const PIG_RE=[['betanin',/pancar|betanin/],['carmine',/karmin/],['curcumin',/zerdecal|kurkumin/],['phycocyanin',/spirulina|fikosiyanin/],['carotene',/karoten/],['paprika',/paprika/],['bixin',/(?<!nor)biksin/],['lycopene',/likopen/],['norbixin',/annatto|norbiksin/],['cu_chlorophyll',/bakirli klorofil(?!in)|yagda\w* (cozunen )?klorofil/],['chlorophyllin',/klorofil/],['safflower',/aspir/],['lutein',/lutein/],['anthocyanin',/antosiyanin|havuc|turp|patates|lahana/]];
 const pick=(list,t)=>list.find(x=>x[1].test(t))?.[0];
 const FORM_RE=[['ow',/\bo ?\/ ?w\b|suda yag/],['wo',/\bw ?\/ ?o\b|yagda su/],['susp',/suspansiyon|dispersiyon/],['solubil',/solubil|cozundur/],['spray',/spre|spray|besleme cozelti/],['extraction',/ekstra[ksc]|kolon hatti/],['glaze-oil',/parlatici/],['seasoning',/cesni/],['dry',/kuru karisim|toz pacal/]];
 function guess(text){
  const t=C.stem(text).replace(/\s+/g,' '),problem=/neden|niye|sorun|problem|cokuyor|coktu|ayris|kuflen|topaklan/.test(t),app=pick(APP_RE,t),market=pick(MARKET_RE,t),colour=M.COLOURS.find(c=>t.includes(C.fold(c.name))||c.id==='brown'&&/kahve|karamel/.test(t))?.id,type=/(?:^|[^0-9])150 ?([abcd])\b/.exec(t)?.[1];
  if(/geriye izle|izlenebilir|lot\w* iz(i|le)|hangi (urun|musteri)\w* (gitti|girdi)/.test(t))return {tool:'own',pre:{part:'trace'}};
  if(/\b(tam )?yede(k|g)\w*/.test(t)&&/indir|\bal\b|yukle|kayit/.test(t))return {tool:'own',pre:{part:'backup'}};
  if(/ham ?madde\w* (guc\w* )?(kaydet|tanit)|ham ?maddelerim/.test(t))return {tool:'own',pre:{part:'mats'}};
  if(/(kurutucu|kolon|fabrika)m\w* (sayi|verim|parti)/.test(t))return {tool:'own',pre:{part:'plant'}};
  if(/urun dosya|siradaki is|sira(da)? ne|uretime (hazir|gec|uygun)|satisa (hazir|gec|uygun)|uretebilir miyim|uretim karar|satis karar|lot defter/.test(t)||/satabilir miyim/.test(t)&&!market&&!pick(PIG_RE,t))return {tool:'dossier',pre:{}};
  // “… nedir”, “… ne işe yarar”, “… öğret”: open the guide on that form, colour or raw material.
  if(/\bnedir\b|ne ise yarar|ne demek|nerede kullanilir|ne icin kullanilir|rehber|ogret|hakkinda bilgi/.test(t)){
   const form=FORM_RE.find(x=>x[1].test(t))?.[0];if(form)return {tool:'guide',pre:{id:'form:'+form}};
   const plant=M.PLANTS.find(p=>new RegExp(p.re).test(t));if(plant)return {tool:'guide',pre:{id:plant.ids[0]}};
   const word=t.replace(/\b(nedir|ne ise yarar|ne demek|nerede kullanilir|ne icin kullanilir|rehber\w*|(bana )?\w*ogret\w*|hakkinda bilgi\w*|bana)\b/g,' ').replace(/\s+/g,' ').trim(),id=word&&(M.identify(word)||C.search(word,{limit:1})[0]?.id);if(id&&!/\bders|egitim|olcul|okun/.test(t))return {tool:'guide',pre:{id}};
  }
  if(/rehber/.test(t))return {tool:'guide',pre:{}};
  if(/ogret|egitim|\bders(ler)?\b|nasil (olcul|okun)/.test(t))return {tool:'learn',pre:{}};
  // “Karamel aroması üret” is a flavouring, not a caramel colour reactor.
  if(A.wants(t))return null;
  if(/musteri/.test(t)&&!/musteri bul/.test(t)&&/oner|ne sat|hangi|numune|teklif|istiyor|icin/.test(t)||/ne onere(yim|bilir)/.test(t))return {tool:'customer',pre:{app,colour,market,clean:/e ?-?kod ?suz|temiz etiket|sade etiket/.test(t),vegan:/vegan/.test(t),halal:/helal/.test(t)}};
  if(problem)return null;
  if(app&&/karamel reng|karamel renk/.test(t))return {tool:'customer',pre:{app,colour:'brown',market}};
  if(/kalite (plan|kontrol|guvence)|kontrol plan|haccp|\bkkn\b|analiz sertifika|\bcoa\b|sartname/.test(t))return {tool:'quality',pre:{family:type||/karamel/.test(t)?'caramel':/cesni|baharat/.test(t)?'seasoning':/parlat/.test(t)?'glaze':/kolon|ekstra/.test(t)?'extract':/emulsiyon|sivi/.test(t)?'liquid':'powder'}};
  if(type||/karamel.{0,30}(uret|reaktor|pisir|kontrol|analiz|parti|\blot|standart|yogunlu|ton indeks)|4 ?-? ?mei\b|\bebc\b/.test(t))return {tool:'caramel',pre:{type}};
  const job=/teorik toz|toz reng\w* (hesap|guc|olc)|kurutma(da)? kay|besleme.{0,20}(guc|renk)/.test(t)?'dry':/esitle|lot.{0,12}(karistir|pacal|fark)|fark.{0,20}(esit|kapat|gider)/.test(t)?'even':/hunter|\blab\b|l ?a ?b /.test(t)?'look':null;
  if(job&&!/recete|tasarla|hazirla/.test(t))return {tool:'measure',pre:{job,pigment:pick(PIG_RE,t)}};
  if(/spektro|absorbans|\be ?1 ?%|hunter|renk guc\w* (olc|hesap)|(mavi|kahve|blue|brown)\w*[ /]+(\w+ )?ind|pigment (yuzde|miktar)|yuzde pigment|\ba ?(420|520|580|610|618)\b/.test(t))return {tool:'measure',pre:{pigment:pick(PIG_RE,t)}};
  if(/ihrac|yurt ?disi/.test(t)||market&&/\bsat|gonder|izin|uygun mu/.test(t)&&!/recete|tasarla/.test(t))return {tool:'export',pre:{market}};
  return null;
 }
 const api={guess,SRC,PIGMENTS,INDEX,spectrum,at,peak,measure,hunter,colourDecision,standardise,LAB:K,CARAMEL,CARAMEL_APPS,caramelColour,caramelCheck,caramelRecipe,mei,reactor,dilute,SAFE,PROCESS,PROCESS_SRC,CUSTOMERS,MARKETS,STATUS,exportStatus,offer,QUALITY,HACCP_NOTE,LESSONS,facts,format:f};
 if(node)module.exports=api;else root.CLFactory=api;
})(globalThis);
