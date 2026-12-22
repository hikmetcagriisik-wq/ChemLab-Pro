'use strict';
(function(root){
 const need=(ok,msg)=>{if(!ok)throw Error(msg)};
 const num=n=>Number.isFinite(n);
 const validLab=x=>Array.isArray(x)&&x.length===3&&x.every(v=>num(v)&&Math.abs(v)<=300)&&x[0]>=0&&x[0]<=100;
 const fmt=n=>n.toLocaleString('tr-TR',{maximumFractionDigits:5});
 const spaces=['cie','hunter','net','e1'];
 const validValue=(space,v)=>['cie','hunter'].includes(space)?validLab(v):['net','e1'].includes(space)&&num(v)&&v>0&&v<=1e7;
 const pick=(x,map,otherwise)=>typeof x==='string'&&Object.hasOwn(map,x)?x:otherwise;
 const pigments={
  anthocyanin:'Antosiyanin / siyah havuç',beet:'Pancar / betalain',spirulina:'Spirulina / fikosiyanin',safflower:'Aspir sarısı',
  chlorophyll:'Klorofil / klorofilin',carotene:'Beta-karoten',lutein:'Lutein',curcumin:'Kurkumin',paprika:'Paprika',caramel:'Karamel',other:'Diğer / karışım'
 };
 const phases={unknown:'Faz bilinmiyor',water_solution:'Berrak sulu çözelti',water_continuous:'Sulu matris · dispersiyon/emülsiyon olabilir',oil_solution:'Susuz gerçek yağ çözeltisi',oil_continuous:'Yağ sürekli faz · su toleransı ayrı doğrulanır',dry:'Kuru toz'};
 const matrices={unknown:'Matris bilinmiyor',beverage:'İçecek',fat_filling:'Yağlı dolgu / çikolata',dairy:'Süt / krema',bakery:'Fırıncılık',sauce:'Sos / çeşni',confectionery:'Şekerleme',other:'Diğer'};
 const directions={red:'kırmızı',green:'yeşil',yellow:'sarı',blue:'mavi',light:'açık',dark:'koyu'};
 const topics={general:'Renk düzeltme',dose:'Dozaj',ingredient:'Hammadde ve paçal',process:'Proses ve stabilite',history:'Tarih ve geçmiş ölçüm',explain:'Gerekçe ve kontrol'};
 function topic(q){
  q=String(q).toLocaleLowerCase('tr-TR');
  return /tarih|geçmiş|gün|raf ömr|yaşlan|bekle/.test(q)?'history':/p[hH]|ısıl|sıcak|pastör|ışık|oksid|proses|çök|ayrış|solma/.test(q)?'process':/gram|tartım|doz|kaç kg|yüzde/.test(q)?'dose':/madde|pigment|ekle|kat|paçal|karış|alternatif/.test(q)?'ingredient':/neden|niçin|nasıl|açıkla/.test(q)?'explain':'general';
 }
 function requestedDirections(q){
  const t=String(q).toLocaleLowerCase('tr-TR');
  return Object.keys(directions).filter(k=>t.includes('daha '+directions[k])||t.includes(directions[k]+' yön')||t.includes(directions[k]+' alt ton'));
 }
 function pigmentOf(s){
  s=String(s).toLocaleLowerCase('tr-TR');
  return Object.keys(pigments).find(k=>({
   anthocyanin:/antosiyan|anthocyan|havuç|carrot|turp|lahana/,beet:/pancar|beet|betala/,spirulina:/spirulin|fikosi|phycocyan/,safflower:/aspir|safflower/,
   chlorophyll:/klorofil|chlorophyll/,carotene:/karoten|carotene/,lutein:/lutein/,curcumin:/kurkumin|curcumin|zerdeçal/,paprika:/paprika/,caramel:/karamel|caramel|150[abcd]/,other:/$a/
  })[k].test(s))||'other';
 }
 function delta(space,ref,sample){
  need(validValue(space,ref)&&validValue(space,sample),'Referans ve numune ölçümlerini tamamla.');
  if(['net','e1'].includes(space))return {ratio:ref/sample,difference:ref-sample};
  const d=ref.map((v,i)=>v-sample[i]);
  return {d,de:Math.hypot(...d),chroma:Math.hypot(ref[1],ref[2])-Math.hypot(sample[1],sample[2]),
   directions:[d[0]>0?'light':d[0]<0?'dark':'',d[1]>0?'red':d[1]<0?'green':'',d[2]>0?'yellow':d[2]<0?'blue':''].filter(Boolean)};
 }
 const dateOK=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
 function age(start,end){return dateOK(start)&&dateOK(end)&&end>=start?(Date.parse(end)-Date.parse(start))/86400000:null}
 function record(r){
  need(['reference','sample'].includes(r.kind)&&spaces.includes(r.space)&&validValue(r.space,r.value),'Geçerli ölçüm gerekli.');
  need(dateOK(r.date)&&(!r.production||age(r.production,r.date)!=null),'Üretim ve ölçüm tarihlerini kontrol et.');
  need(typeof r.series==='string'&&r.series.trim().length&&typeof r.method==='string'&&r.method.trim().length,'Seri ve yöntem / koşul kimliği gerekli.');
  return {kind:r.kind,space:r.space,value:Array.isArray(r.value)?r.value.slice():r.value,date:r.date,production:r.production||'',series:r.series.trim().slice(0,80),method:r.method.trim().slice(0,120),phase:pick(r.phase,phases,'unknown'),matrix:pick(r.matrix,matrices,'unknown'),pigment:pick(r.pigment,pigments,'other')};
 }
 function historyCompare(history,current){
  const rows=history.filter(r=>r.kind==='sample'&&r.series===current.series&&r.method===current.method&&r.space===current.space&&r.production&&r.production===current.production&&r.phase===current.phase&&r.matrix===current.matrix&&r.pigment===current.pigment&&r.date<current.date&&validValue(r.space,r.value)).sort((a,b)=>a.date.localeCompare(b.date));
  if(!rows.length)return null;
  const first=rows[0];return {date:first.date,days:age(first.date,current.date),change:delta(current.space,current.value,first.value)};
 }
 function sameMethod(r,s){return r.space===s.space&&!!r.method&&r.method===s.method&&r.matrix===s.matrix&&r.phase===s.phase}
 function ingredients(dir,ctx){
  const oil=['oil_solution','oil_continuous'].includes(ctx.phase),dry=ctx.phase==='dry',water=['water_solution','water_continuous'].includes(ctx.phase);
  const hot=ctx.temp!=null&&ctx.temp>=50,acid=ctx.ph!=null&&ctx.ph<5;
  const sensitive=hot||acid||ctx.ph==null||ctx.temp==null;
  const suggestions={
   red:oil?['Paprika oleoresin OS · sıcak kırmızı/turuncu alt ton; fazla ekleme sarılığı da artırabilir.']:['Siyah havuç veya kırmızı turp antosiyanin · pH ve alt ton değişimini ölç.','Pancar kırmızısı · pembe/kırmızı aday; ısı ve ışık sonrası kaybı kontrol et.'],
   green:oil?['Yağda çözünür klorofil veya bakır klorofil E141(i) ticari formu · çimen tonuna kayabilir. Luteinle sıcak alt tonu ayrıca dene.']:['Suda çözünen klorofilin E141(ii) · gerçek formu, pH ve kategori uygunluğunu kontrol et.',...(!sensitive?['Aspir sarısı + spirulina · ayrı mavi/sarı güçleri ölç, soğuk ve pH uyumlu koşulda paçalla.']:[])],
   yellow:oil?['Lutein ester OS veya beta-karoten OS · farklı sarı/turuncu alt ton, lot gücü ve soğuk çözünürlük kontrolü.']:['Aspir sarısı WS · berraklık ve ticari renk gücü kontrolü.',...(ctx.phase==='water_continuous'?['Beta-karoten CWD / belgeli O/W · opaklık ve damlacık QC; gerçek berrak çözelti olarak kullanma.']:[])],
   blue:oil?['Gerçek yağ çözeltisinde suda çözünen fikosiyanin doğrudan kullanılamaz. Su toleransı varsa ayrı W/O pilotu ve PGPR ile taşıma değerlendir; gerçek yağ çözeltisi şartında yeni uyumlu kaynak gerekir.']:
    sensitive?['Mevcut pH/ısı riski çözülmeden spirulina ilavesini önceliklendirme. Asitli ortamda mor/mavi için farklı antosiyanin profili veya özel belgeli stabil mavi formu tara; garanti yok.']:['Spirulina fikosiyanin WS · soğuk, pH uyumlu koşulda mavi alt ton; asit/ısı/ışık deneyi gerekli.'],
   light:['Önce mevcut renk maddesini azaltarak ayrı numune hazırla. Beyazlatıcı veya opaklaştırıcı eklemeden optik etkiyi ölç.'],
   dark:['Önce mevcut pigment dozunu küçük adımla tara. Kahverengi karamel yalnız hedef ton ve pazar uygunsa ayrı seçenek; rengi kirletebilir.']
  };
  if(!oil&&!water&&!dry&&['red','yellow','green','blue'].includes(dir))return ['Faz bilinmiyor. Sulu/yağlı sistem ve ticari form netleşince '+directions[dir]+' pigment adayı seçilecek; yanlış faza girdi ekleme.'];
  return (suggestions[dir]||[]).map(s=>dry?s+' Kuru kullanımda doğrudan sıvı ekleme; uygun kuru/CWD veya kapsüllenmiş form ve nem-akış deneyi.':s);
 }
 function advise(ctx,question=''){
  const t=topic(question),messages=[],actions=[],asked=pigmentOf(question);
  let diff=null,dirs=requestedDirections(question);
  if(!dirs.length&&Array.isArray(ctx.lastDirections))dirs=ctx.lastDirections.filter(d=>typeof d==='string'&&Object.hasOwn(directions,d));
  const hasBoth=validValue(ctx.space,ctx.reference)&&validValue(ctx.space,ctx.sample);
  if(hasBoth&&!ctx.confirmed)messages.push('Karşılaştırmadan önce aynı matris, cihaz, yöntem ve hazırlama koşullarını teyit et.');
  if(hasBoth&&ctx.confirmed){
   diff=delta(ctx.space,ctx.reference,ctx.sample);
   if(diff.d){
    if(dirs.some(d=>!diff.directions.includes(d)))messages.push('Yazdığın ton yönü ölçülen hedef farkıyla örtüşmüyor. Öncelik girilen referans; ayrı bir hedef istiyorsan yeni referans gir.');
    dirs=diff.directions;
    messages.push((ctx.space==='cie'?'ΔE76 ':'Hunter Lab uzaklığı ')+fmt(diff.de)+' · hedef eksi numune: ΔL '+fmt(diff.d[0])+', Δa '+fmt(diff.d[1])+', Δb '+fmt(diff.d[2])+'.');
    messages.push(dirs.length?'Hedef için '+dirs.map(x=>directions[x]).join(' / ')+' yönleri değerlendirilmeli. Bir ekseni düzeltirken diğerleri değişebilir.':'Girilen koordinatlar eşit. Aynı ölçüm koşullarında pigment değişimi gerekmiyor.');
   }else messages.push('Referans / numune sinyal oranı '+fmt(diff.ratio)+'. Tek absorbans veya E1% değeri renk tonunu belirlemez; yeni pigment seçimi için L,a,b veya karşılaştırmalı spektrum gerekir.');
  }else if(!dirs.length)messages.push('Referans ve numune değerlerini gir veya “daha sarı”, “daha mavi” gibi gözlenen ton yönünü yaz.');
  const chromatic=dirs.filter(d=>['red','green','yellow','blue'].includes(d));
  if(chromatic.length>0){
   if(ctx.pigment!=='other'&&pigments[ctx.pigment])actions.push('Önce mevcut '+pigments[ctx.pigment]+' dozunu ve paçal oranını tek değişkenli kontrolle dene. Yeni pigment eklemek ikinci adımdır.');
   for(const d of chromatic)for(const x of ingredients(d,ctx))actions.push(directions[d]+' yönü · '+x);
   if(ctx.phase==='oil_continuous'&&chromatic.includes('blue'))actions.push('W/O denemesinde iç su fazı, PGPR, damlacık ve su aktivitesi kontrolü zorunlu. Susuz şartını değiştirme.');
   if(ctx.phase==='oil_solution'&&chromatic.includes('blue'))actions.push('Sulu pigment veya emülgatör ilavesi otomatik yapılmaz; susuz koşul korunur.');
  }
  for(const d of dirs.filter(x=>['light','dark'].includes(x)))actions.push(...ingredients(d,ctx));
  const dose=ctx.dose;
  if(diff&&num(dose)&&dose>0){
   if(diff.d&&diff.de>0){
    if(diff.d[0]!==0)actions.push('Doz arttığında L düşüyorsa ilk ayrı pilotu '+fmt(dose*(diff.d[0]>0?.9:1.1))+' g ile '+(diff.d[0]>0?'azaltarak':'artırarak')+' başlat. Bu yalnız açıklık yönü hipotezidir; pigment, matris ve tonun cevabını ölç.');
    actions.push('Mevcut preparat için '+fmt(dose*.9)+' / '+fmt(dose)+' / '+fmt(dose*1.1)+' g kontrol serisi · ±%10 başlangıç taraması. Aynı son kütleyi uyumlu bazla tamamla. Tonun doğrudan eşleşeceğini varsayma.');
   }else if(diff.ratio&&ctx.space==='net'&&ctx.linear===true){
    const newDose=dose*diff.ratio;
    if(num(newDose)&&newDose>0)actions.push('Aynı sabit son kütle ve doğrusal yöntem varsayımıyla '+fmt(dose)+' → '+fmt(newDose)+' g eş sinyal denemesi ('+fmt(newDose-dose)+' g). Hedef dozun baz ve kullanım sınırına sığdığını denetle.');
   }else if(diff.ratio&&ctx.space==='e1')actions.push('E1% için referans uygulama dozu ve eş yöntem gerekir. Spektro doz aracında tam tartımları gir.');
  }
  if(chromatic.length)actions.push('Yeni pigment gramı tek ölçümden belirlenemez. Ayrı aday kontrolü hazırla; bilinen ek doz, sabit toplam ve L,a,b ölçümünü kullanarak iki pigmentli ton aracında en yakın tartımı hesapla.');
  if(ctx.history){
   const h=ctx.history;
   messages.push('Aynı üretim serisinin '+h.date+' tarihli kaydından '+h.days+' gün geçti. '+(h.change.d?'Renk değişimi '+fmt(h.change.de):'Sinyal farkı '+fmt(h.change.difference))+'.');
   actions.push('Aynı saklama koşulu gerçekten korunduysa önce yaşlanma, ışık ve oksijen kaynaklı değişim ile başlangıç doz farkını ayır. Taze ve yaş eş numuneleri ölç; raf ömrü tahmin etme.');
  }
  if(ctx.ageMismatch)actions.push('Referans ve numune farklı yaşta. Aynı yaştaki kayıtları yan yana karşılaştır; yaşlanan referansı yeni üretimin tek standardı kabul etme.');
  if(t==='history'&&!ctx.history)actions.push('Aynı lot, üretim tarihi, yöntem ve saklama koşulu için önceki ölçümü kaydet. Farklı serilerden bozulma hızı çıkarma.');
  if(t==='process'||t==='explain'||dirs.length||ctx.history){
   if(ctx.phase==='oil_solution'||ctx.phase==='dry')actions.push('Susuz yağ veya kuru üründe doğrudan pH ayarı yapma. Oksijen, ışık, sıcaklık, dispersiyon ve nem koşullarını kıyasla.');
   else actions.push('Renk düzeltmeden önce pH, sıcaklık, bulanıklık ve çözünürlüğü kontrol et. Pigmentsiz baz ile ısı öncesi/sonrası eş numuneleri kıyasla; pH ve mikrobiyal güvenlik hedefini renk için değiştirme.');
   if(ctx.pigment==='spirulina')actions.push('Fikosiyanin: pH/asit ve sıcaklık sonrası mavi kaybını ölç. Ek dozla bozunmayı gizleme.');
   if(ctx.pigment==='anthocyanin')actions.push('Antosiyanin: pH yükseltmeyi otomatik çözüm sayma. Asitli matriste kırmızıya kayma ihtimalini ayrı ton serisiyle incele.');
  }
  if(asked!=='other'){
   const oil=ctx.phase==='oil_solution'||ctx.phase==='oil_continuous',water=ctx.phase==='water_solution'||ctx.phase==='water_continuous';
   if(oil&&['anthocyanin','beet','spirulina','safflower','caramel'].includes(asked))actions.push(pigments[asked]+' için suda çözünen ticari formu yağ çözeltisine doğrudan ekleme. Yağ dispersiyonu veya W/O ayrı teknoloji ve su toleransı gerektirir.');
   else if(water&&['paprika','carotene','lutein','curcumin'].includes(asked))actions.push(pigments[asked]+' için sulu sistemde yalnız belgeli WS/CWD veya opak matriste uygun O/W değerlendir. Saf yağ/oleoresin ve CWD berrak gerçek çözelti değildir.');
   else actions.push(pigments[asked]+' adayını ayrı kontrol numunesinde değerlendir; ticari form, güç ve spektral tonu kontrol et.');
   if(asked==='spirulina'&&(ctx.ph==null||ctx.ph<5||ctx.temp==null||ctx.temp>=50))actions.push('Fikosiyanin için pH ve sıcaklık koşullarını önce doğrula; mavi kaybı varsa ilave pigmentle telafi etmeyi önceliklendirme.');
  }
  if(t==='process'||t==='ingredient'){
   if(/oksid|ışık|solma|stabilite/i.test(question))actions.push('Önce kapalı karıştırma, ışık bariyeri ve oksijen temasını karşılaştır. Yağda uygun belgeli tokoferol karışımı, sulu sistemde uygun antioksidan adayları ayrı deneydir; askorbik asit antosiyaninlerde renk kaybını hızlandırabilir.');
   if(/emüls|ayrış|dispers/i.test(question))actions.push('W/O için PGPR, O/W için uygun OSA veya polisorbat adayları faz yönüne bağlıdır. Doz ve homojenizasyonu tedarikçi teknik şartı ile tara; faz ayrışması veya gerçek çözünürlüğü otomatik düzelttiğini varsayma.');
  }
  if(actions.length)actions.push('Tüm yeni girdiler için ticari form, saflık, renk gücü, E kodu/kategori, izin ve kullanım oranı doğrulanmalı. Yasal izin veya raf ömrü bu hesapla belirlenmez.');
  return {messages,actions,dirs,asked,topic:t,trend:ctx.history?'measured_history':ctx.ageMismatch?'different_age':'none'};
 }
 // Search a measured one- or two-factor simplex; no extrapolation.
 function nearest({ref,base,tests,carrier,confirmed}){
  need(confirmed&&validLab(ref)&&validLab(base),'Aynı yöntem ve sabit toplamı onayla; referans ve mevcut renk gerekli.');
  need(Array.isArray(tests)&&tests.length>=1&&tests.length<=2&&num(carrier)&&carrier>=0,'Deneyler ve kullanılabilir baz gramı gerekli.');
  need(tests.every(t=>typeof t.name==='string'&&t.name.trim()&&num(t.current)&&t.current>=0&&num(t.step)&&t.step!==0&&t.current+t.step>=0&&carrier-t.step>=0&&validLab(t.lab)),'Her denemede girdi adı, mevcut gram, gerçek değişim ve renk gerekir; negatif kütle olamaz.');
  need(new Set(tests.map(t=>t.name.trim().toLocaleLowerCase('tr'))).size===tests.length,'A ve B farklı girdiler olmalı.');
  const n=40,results=[];
  for(let a=0;a<=n;a++)for(let b=0;b<=(tests.length===2?n-a:0);b++){
   const factors=[a/n,b/n].slice(0,tests.length);
   const changes=tests.map((t,i)=>t.step*factors[i]),newCarrier=carrier-changes.reduce((x,y)=>x+y,0);
   if(newCarrier<0)continue;
   const predicted=base.map((v,i)=>v+tests.reduce((sum,t,j)=>sum+(t.lab[i]-v)*factors[j],0));
   const error=Math.hypot(...predicted.map((v,i)=>v-ref[i]));
   results.push({rows:tests.map((t,i)=>({name:t.name,from:t.current,to:t.current+changes[i],change:changes[i]})),carrier:newCarrier,error,predicted});
  }
  results.sort((a,b)=>a.error-b.error);
  return {before:Math.hypot(...ref.map((v,i)=>v-base[i])),best:results[0],alternatives:results.slice(1,3)};
 }
 // This is the only external payload. No raw question, sample dates, identifiers,
 // private formula, exact instrument readings, grams, or local history are sent.
 function publicContext(body){
  return {phase:pick(body?.phase,phases,'unknown'),matrix:pick(body?.matrix,matrices,'unknown'),
   pigment:pick(body?.pigment,pigments,'other'),asked:pick(body?.asked,pigments,'other'),topic:pick(body?.topic,topics,'general'),
   directions:[...new Set((Array.isArray(body?.directions)?body.directions:[]).filter(x=>typeof x==='string'&&Object.hasOwn(directions,x)))],
   trend:['measured_history','different_age'].includes(body?.trend)?body.trend:'none',
   phRisk:['acid','other'].includes(body?.phRisk)?body.phRisk:'unknown',heatRisk:['warm','other'].includes(body?.heatRisk)?body.heatRisk:'unknown',
   measurement:spaces.includes(body?.measurement)?body.measurement:'unknown'};
 }
 const api={nearest,age,validValue,record,sameMethod,historyCompare,delta,advise,topic,requestedDirections,publicContext,pigmentOf};
 if(typeof module!=='undefined'&&module.exports){module.exports=api;return}
 root.ColourAdvisor=api;
 const create=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e};
 const today=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
 const historyKey='chemlab_colour_advisor_v1';
 const load=()=>{try{const a=JSON.parse(localStorage.getItem(historyKey)||'[]');return Array.isArray(a)?a.filter(x=>{try{return !!record(x)}catch{return false}}).slice(-200):[]}catch{return []}};
 const id=x=>document.getElementById(x);
 function read(e){const t=e?.value?.trim();if(!t)return null;const n=Number(t.replace(',','.'));return num(n)?n:null}
 function mount(parent,context={}){
  const box=create('details',null,'colourAdvisor');parent.append(box);
  const title=create('summary','Renk danışmanı · ne eklemeliyim?');box.append(title);
  const content=create('div',null,'colourAdvisorBody');box.append(content);
  const note=create('p','Ölçüme ve tarihe göre pigment, doz ve proses önerisi. Sohbet ve kayıtlar cihazda kalır.','muted');content.append(note);
  function field(holder,label,type='text',value=''){const wrap=create('label',label),e=create('input');e.type=type;e.className='input';if(type==='text')e.autocomplete='off';e.value=value;wrap.append(e);holder.append(wrap);return e}
  function select(holder,label,options,value){const wrap=create('label',label),e=create('select');e.className='input';for(const [k,v] of Object.entries(options))e.add(new Option(v,k));e.value=Object.hasOwn(options,value)?value:Object.keys(options)[0];wrap.append(e);holder.append(wrap);return e}
  function button(holder,label,fn){const e=create('button',label,'btn');e.type='button';e.onclick=fn;holder.append(e);return e}
  const grid=create('div',null,'colourAdvisorGrid');content.append(grid);
  const metric=select(grid,'Ölçüm türü',{cie:'CIELAB',hunter:'Hunter Lab',net:'Net absorbans',e1:'E1% 1 cm'},context.metric||'cie');
  const phase=select(grid,'Faz',phases,context.phase),matrix=select(grid,'Uygulama',matrices,context.matrix),pigment=select(grid,'Mevcut renk girdisi',pigments,pick(context.pigment,pigments,'other'));
  const readGrid=create('div',null,'colourAdvisorGrid');content.append(readGrid);
  const ref=[field(readGrid,'Referans L / A'),field(readGrid,'Referans a'),field(readGrid,'Referans b')],sample=[field(readGrid,'Numune L / A'),field(readGrid,'Numune a'),field(readGrid,'Numune b')];
  const compare=create('label'),confirmed=create('input');confirmed.type='checkbox';compare.append(confirmed,' Aynı ölçüm yöntemi, cihaz ve hazırlama koşulları.');content.append(compare);
  function syncMetric(){const scalar=['net','e1'].includes(metric.value);for(const [arr,label] of [[ref,'Referans'],[sample,'Numune']]){arr[0].parentNode.firstChild.nodeValue=label+(scalar?(metric.value==='net'?' net A':' E1%'):' L');for(const e of arr.slice(1))e.parentNode.hidden=scalar}}
  metric.onchange=()=>{[...ref,...sample].forEach(e=>e.value='');confirmed.checked=false;linear.checked=false;lastDirections=[];syncMetric()};syncMetric();
  const row=create('div',null,'colourAdvisorButtons');content.append(row);
  const dose=field(grid,'Mevcut renklendirici (g)','text'),ph=field(grid,'Ölçülen pH (ops.)','text',context.ph??''),temp=field(grid,'Maruz kaldığı °C (ops.)','text',context.temp??'');
  const linearLabel=create('label'),linear=create('input');linear.type='checkbox';linearLabel.append(linear,' Spektro: doğrusal aralık ve sabit son kütle teyit edildi.');content.append(linearLabel);
  button(row,'Laboratuvar değerlerini al',()=>{
   const optical=context.metric==='net'||context.metric==='e1'||['net','e1'].includes(metric.value);
   if(optical&&id('dosespecMode')){
    metric.value=id('dosespecMode').value;ref[0].value=id('dosespecRef').value;sample[0].value=id('dosespecProduct').value;dose.value=id('dosespecG').value;
   }else if(id('qcSpace')){
    metric.value=id('qcSpace').value;['labL1','labA1','labB1'].forEach((x,n)=>ref[n].value=id(x).value);['labL2','labA2','labB2'].forEach((x,n)=>sample[n].value=id(x).value);dose.value=id('doselabG')?.value||'';
   }
   confirmed.checked=false;linear.checked=false;lastDirections=[];syncMetric();
  });
  const archive=create('details');archive.append(create('summary','Tarihli referans ve ölçüm geçmişi'));content.append(archive);
  const dates=create('div',null,'colourAdvisorGrid');archive.append(dates);
  const series=field(dates,'Numune seri / lot rumuzu','text',context.series||''),refSeries=field(dates,'Referans seri / lot rumuzu'),method=field(dates,'Yöntem ve koşul rumuzu (cihaz, matris, saklama)');
  const refDate=field(dates,'Referans ölçüm tarihi','date',today()),refProd=field(dates,'Referans üretim tarihi','date');
  const date=field(dates,'Numune ölçüm tarihi','date',today()),production=field(dates,'Numune üretim tarihi','date');
  const past=select(archive,'Tarih ve rumuzdan ölçüm yükle',{'':'Kayıt seç'},'');
  const result=create('p',null,'muted');archive.append(result);
  const valueOf=arr=>['net','e1'].includes(metric.value)?read(arr[0]):arr.map(read);
  const makeRecord=kind=>record({kind,series:kind==='reference'?refSeries.value:series.value,method:method.value,date:kind==='reference'?refDate.value:date.value,production:kind==='reference'?refProd.value:production.value,value:valueOf(kind==='reference'?ref:sample),space:metric.value,phase:phase.value,matrix:matrix.value,pigment:pigment.value});
  function refresh(){past.replaceChildren(new Option('Kayıt seç',''));load().forEach((r,i)=>past.add(new Option(r.date+' · '+(r.kind==='reference'?'Referans':'Numune')+' · '+r.series+' · '+r.method+' · '+r.space,i)))}
  refresh();
  function save(kind){try{const r=makeRecord(kind),rows=load();need(!rows.some(x=>JSON.stringify(x)===JSON.stringify(r)),'Aynı ölçüm zaten kayıtlı.');localStorage.setItem(historyKey,JSON.stringify([...rows,r].slice(-200)));refresh();result.textContent='Kaydedildi. Son 200 ölçüm bu cihazda saklanır.'}catch(e){result.textContent=e.message}}
  const historyButtons=create('div',null,'colourAdvisorButtons');archive.append(historyButtons);
  button(historyButtons,'Referansı kaydet',()=>save('reference'));button(historyButtons,'Numuneyi kaydet',()=>save('sample'));
  let loadedRef=null,loadedSample=null;
  past.onchange=()=>{const r=load()[Number(past.value)];if(past.value===''||!r)return;lastDirections=[];
   if(metric.value!==r.space){[...ref,...sample].forEach(e=>e.value='');metric.value=r.space;syncMetric()}
   const other=r.kind==='reference'?loadedSample:loadedRef;
   const mismatch=other&&!sameMethod(r,other),changedMethod=method.value.trim()&&method.value.trim()!==r.method;
   if(mismatch||changedMethod){(r.kind==='reference'?sample:ref).forEach(e=>e.value='');if(r.kind==='reference')loadedSample=null;else loadedRef=null}
   phase.value=r.phase;matrix.value=r.matrix;if(r.kind==='sample'||!sample.some(e=>e.value))pigment.value=r.pigment;method.value=r.method;
   if(r.kind==='reference'){refSeries.value=r.series;loadedRef=r}else{series.value=r.series;loadedSample=r}
   const arr=r.kind==='reference'?ref:sample;(Array.isArray(r.value)?r.value:[r.value]).forEach((v,i)=>arr[i].value=String(v));
   (r.kind==='reference'?refDate:date).value=r.date;(r.kind==='reference'?refProd:production).value=r.production;confirmed.checked=false;linear.checked=false;result.textContent=mismatch||changedMethod?'Farklı ölçüm koşulu: diğer değerler temizlendi. Uyumlu kaydı yükle.':'Ölçüm yüklendi. Karşılaştırmadan önce koşulları doğrula.';
  };
  for(const e of [...ref,...sample,phase,matrix,pigment,series,refSeries,method,refDate,refProd,date,production])e.addEventListener('input',()=>{confirmed.checked=false;linear.checked=false;lastDirections=[]});
  const calibration=create('details');calibration.append(create('summary','Pigment gramını ölçümlerden hesapla'));content.append(calibration);
  calibration.append(create('p','Mevcut reçeteyi sabit tut. Her aday için ayrı numunede yalnız o girdiyi değiştir ve aynı miktarı uyumlu bazdan düş veya baza ekle. Yeni girdi için mevcut gram 0 olabilir.','muted'));
  const balance=field(calibration,'Mevcut uyumlu baz / taşıyıcı (g)');
  const trials=['A','B'].map((letter,i)=>{
   const holder=create('details');holder.open=i===0;holder.append(create('summary','Deneme '+letter+(i?' · isteğe bağlı':'')));calibration.append(holder);
   const g=create('div',null,'colourAdvisorGrid');holder.append(g);
   return {name:field(g,'Girdi adı'),current:field(g,'Başlangıç g'),step:field(g,'Denemedeki fark g (+ / −)'),lab:['L','a','b'].map(n=>field(g,'Ölçülen '+n))};
  });
  const calcConfirmLabel=create('label'),calcConfirm=create('input');calcConfirm.type='checkbox';calcConfirmLabel.append(calcConfirm,' Denemelerde aynı son toplam, aynı baz ve yöntem kullanıldı.');calibration.append(calcConfirmLabel);
  const calcOut=create('div',null,'colourAdvisorBubble');calibration.append(calcOut);
  button(calibration,'Referansa en yakın gramı hesapla',()=>{
   calcOut.replaceChildren();
   try{
    need(['cie','hunter'].includes(metric.value),'Bu hesap üç renk koordinatıyla çalışır.');
    const test=trials.filter((t,i)=>i===0||[t.name,t.current,t.step,...t.lab].some(e=>e.value.trim())).map(t=>({name:t.name.value,current:read(t.current),step:read(t.step),lab:t.lab.map(read)}));
    const r=nearest({ref:valueOf(ref),base:valueOf(sample),tests:test,carrier:read(balance),confirmed:confirmed.checked&&calcConfirm.checked});
    const b=r.best;
    calcOut.append(create('strong','En yakın pilot · '+fmt(r.before)+' → '+fmt(b.error)+' tahmini renk farkı'),...b.rows.map(t=>create('p',t.name+' · '+fmt(t.from)+' → '+fmt(t.to)+' g ('+(t.change>=0?'+':'')+fmt(t.change)+' g)')),create('p','Uyumlu taşıyıcı '+fmt(b.carrier)+' g. Diğer girdiler sabit. Ölçülen aralıkta doğrusal yaklaşım; yeni numune hazırlayıp ölç.'));
   }catch(e){calcOut.textContent=e.message}
  });
  const conversation=create('div',null,'colourAdvisorConversation');conversation.setAttribute('aria-live','polite');content.append(conversation);
  const chips=create('div',null,'colourAdvisorButtons');content.append(chips);
  const question=create('textarea');question.className='input';question.rows=2;question.placeholder='Örn. Daha sarı olsun; hangi pigmenti eklemeliyim?';content.append(question);
  const actions=create('div',null,'colourAdvisorButtons');content.append(actions);
  let locked=false,previous='',lastDirections=[];
  function ctx(){
   let history=null;try{const r=makeRecord('sample');if(confirmed.checked)history=historyCompare(load(),r)}catch{}
   const a=age(refProd.value,refDate.value),b=age(production.value,date.value);
   return {lastDirections,space:metric.value,phase:phase.value,matrix:matrix.value,pigment:pigment.value,reference:valueOf(ref),sample:valueOf(sample),dose:read(dose),ph:read(ph),temp:read(temp),confirmed:confirmed.checked,linear:linear.checked,history,ageMismatch:a!=null&&b!=null&&a!==b};
  }
  function bubble(label,lines){const b=create('div',null,'colourAdvisorBubble');b.append(create('strong',label));for(const line of lines)b.append(create('p',line));conversation.append(b);while(conversation.children.length>16)conversation.firstElementChild.remove();return b}
  function ask(q){const s=q.trim()||'Referans tona nasıl yaklaşırım?';previous=s;const c=ctx(),a=advise(c,s);lastDirections=a.dirs.slice();bubble('Sen',[s]);bubble('Danışman · yerel',[...a.messages,...a.actions]);return {c,a}}
  for(const q of ['Hangi hammaddeyi eklemeliyim?','Kaç gram değiştirmeliyim?','Geçmiş ölçüm ne gösteriyor?','Proses nasıl etkiler?'])button(chips,q,()=>{question.value=q;ask(q)});
  button(actions,'Danışmana sor · ücretsiz',()=>{ask(question.value);question.value=''});
  const ai=button(actions,'AI ile ayrıntılı yorum · 1 istek',async()=>{
   if(locked)return;
   let token='';try{token=sessionStorage.getItem('chemlab_access_token')||id('apiAccessToken')?.value||''}catch{}
   if(!token){bubble('AI',['API ayarlarında erişim anahtarını gir. Yerel danışman çalışmaya devam eder.']);return}
   const {c,a}=ask(question.value||previous);
   const p=publicContext({phase:c.phase,matrix:c.matrix,pigment:c.pigment,topic:a.topic,asked:a.asked,directions:a.dirs,trend:a.trend,measurement:c.space,phRisk:c.ph==null?'unknown':c.ph<5?'acid':'other',heatRisk:c.temp==null?'unknown':c.temp>=50?'warm':'other'});
   locked=true;ai.disabled=true;const reply=bubble('AI · hazırlanıyor',['Genel teknik bağlam gönderiliyor. Ölçümler, tarihler, reçete ve mesaj metni cihazda kalır.']);
   try{const r=await fetch('/api/colour-advisor',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(p),signal:AbortSignal.timeout(65000)});const d=await r.json();if(!r.ok||!d.ok)throw Error(d.error||'AI yanıtı alınamadı.');reply.replaceChildren(create('strong',d.provider+' · teknik değerlendirme'));for(const line of d.advice)reply.append(create('p',line))}
   catch(e){reply.replaceChildren(create('strong','AI yanıtı alınamadı'),create('p','Yerel plan yukarıda korunuyor. '+(e.name==='TimeoutError'?'Bekleme süresi doldu.':e.message)+' Otomatik tekrar yapılmadı.'))}
   finally{locked=false;ai.disabled=false;question.value=''}
  });
  if(context.onRevision)button(actions,'Önerilen yönü reçete revizyonuna taşı',()=>{const a=advise(ctx(),question.value||previous);if(!a.dirs.length){bubble('Danışman',['Önce ölçüm veya açık ton yönü gir.']);return}context.onRevision(a.dirs.map(d=>'Daha '+directions[d]).join(', ')+'; stabilite ve proses kontrolü; yeni pigment adaylarını karşılaştır.');});
  if(context.metric)box.addEventListener('toggle',()=>{if(box.open&&!ref.some(e=>e.value)&&!sample.some(e=>e.value)){row.querySelector('button')?.click()}},{once:true});
  return box;
 }
 api.mount=mount;
 function boot(){for(const [key,metric] of [['qcHunterResult','cie'],['qcSpectroResult','net']]){const anchor=id(key);if(anchor&&!anchor.dataset.colourAdvisor){anchor.dataset.colourAdvisor='1';const holder=create('div');anchor.after(holder);mount(holder,{metric})}}}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})(globalThis);
