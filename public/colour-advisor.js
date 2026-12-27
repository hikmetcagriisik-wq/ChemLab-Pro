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
  if(['outside','inconclusive','invalid'].includes(ctx.calibration)){
   actions.push('Tartım değişikliğini beklet. Aynı bazda denemeleri ve bağımsız kontrolü yeniden ölç.');
  }else if(['within','unchecked'].includes(ctx.calibration)){
   actions.push('Tartım için ölçülen aralık içindeki yerel denemeyi incele. Ayrı kontrolü ve hedef numuneyi karşılaştır.');
  }else if(diff&&num(dose)&&dose>0){
   if(diff.d&&diff.de>0){
    if(diff.d[0]!==0)actions.push('Doz arttığında L düşüyorsa ilk ayrı pilotu '+fmt(dose*(diff.d[0]>0?.9:1.1))+' g ile '+(diff.d[0]>0?'azaltarak':'artırarak')+' başlat. Bu yalnız açıklık yönü hipotezidir; pigment, matris ve tonun cevabını ölç.');
    actions.push('Mevcut preparat için '+fmt(dose*.9)+' / '+fmt(dose)+' / '+fmt(dose*1.1)+' g kontrol serisi · ±%10 başlangıç taraması. Aynı son kütleyi uyumlu bazla tamamla. Tonun doğrudan eşleşeceğini varsayma.');
   }else if(diff.ratio&&ctx.space==='net'&&ctx.linear===true){
    const newDose=dose*diff.ratio;
    if(num(newDose)&&newDose>0)actions.push('Aynı sabit son kütle ve doğrusal yöntem varsayımıyla '+fmt(dose)+' → '+fmt(newDose)+' g eş sinyal denemesi ('+fmt(newDose-dose)+' g). Hedef dozun baz ve kullanım sınırına sığdığını denetle.');
   }else if(diff.ratio&&ctx.space==='e1')actions.push('E1% için referans uygulama dozu ve eş yöntem gerekir. Spektro doz aracında tam tartımları gir.');
  }
  if(chromatic.length)actions.push('Yeni pigment gramı tek ölçümden belirlenemez. Ayrı aday kontrolü hazırla; bilinen ek doz, sabit toplam ve L,a,b ölçümünü kullanarak bir ila üç girdili renk hesabında en yakın tartımı hesapla.');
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
 // Each measured vertex is a separate, single-ingredient change balanced with carrier.
 // Project onto every affine face of the measured simplex, including edges and vertices.
 // A projection outside a face is discarded. No arbitrary dose grid or extrapolation.
 const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
 const diff=(a,b)=>a.map((x,i)=>x-b[i]);
 const norm=a=>Math.hypot(...a);
 const distance=(a,b)=>norm(diff(a,b));
 const mass=n=>num(n)&&n>=0&&n<=1e9;
 const labelOK=s=>typeof s==='string'&&s.trim()&&s.length<=180&&!/[\u0000-\u001f]/.test(s);
 function projectFace(vertices,ref,index){
  const anchor=vertices[index[0]],y=diff(ref,anchor),q=[],r=[];
  for(const id of index.slice(1)){
   const col=diff(vertices[id],anchor),span=norm(col),v=col.slice(),j=q.length;
   r[j]=[];
   // Modified Gram-Schmidt with a second pass. Treat near-dependent axes as ambiguous.
   for(let pass=0;pass<2;pass++)for(let k=0;k<j;k++){
    const coeff=dot(v,q[k]);
    r[k][j]=(r[k][j]||0)+coeff;
    for(let m=0;m<3;m++)v[m]-=coeff*q[k][m];
   }
   const length=norm(v);
   need(length>Math.max(1e-10,span*1e-6),'Ölçüm yanıtları birbirinden ayrılamıyor. Girdileri tek tek veya bağımsız yeni denemelerle inceleyin.');
   r[j][j]=length;q.push(v.map(x=>x/length));
  }
  const local=q.map(axis=>dot(y,axis));
  for(let j=local.length-1;j>=0;j--){
   for(let k=j+1;k<local.length;k++)local[j]-=r[j][k]*local[k];
   local[j]/=r[j][j];
  }
  local.unshift(1-local.reduce((s,n)=>s+n,0));
  if(local.some(x=>!num(x)||x< -1e-10||x>1+1e-10))return null;
  const weights=vertices.map(()=>0);
  const sum=local.reduce((s,x)=>s+Math.max(0,x),0);
  index.forEach((id,j)=>{weights[id]=Math.max(0,local[j])/sum});
  return weights;
 }
 function nearest({ref,base,tests,carrier,confirmed,control=null,repeat=null,space='cie'}){
  need(confirmed===true&&['cie','hunter'].includes(space)&&validLab(ref)&&validLab(base),'Aynı yöntem ve sabit toplamı onayla. Referans ve mevcut renk gerekli.');
  need(Array.isArray(tests)&&tests.length>=1&&tests.length<=3&&mass(carrier),'Bir ila üç deney ve kullanılabilir baz gramı gerekli.');
  need(tests.every(t=>labelOK(t?.name)&&mass(t.current)&&num(t.step)&&t.step!==0&&mass(t.current+t.step)&&mass(carrier-t.step)&&validLab(t.lab)),
   'Her denemede girdi adı, mevcut gram, geçerli artış veya azalış ve üç renk koordinatı gerekli. Tartım ve baz negatif olamaz.');
  need(new Set(tests.map(t=>t.name.trim().normalize().toLocaleLowerCase('tr'))).size===tests.length,'Her renk girdisi farklı olmalı.');
  need(repeat===null||validLab(repeat),'Kontrol tekrarı için üç geçerli koordinat gerekli.');
  const vertices=[base,...tests.map(t=>t.lab)],results=[],scatter=repeat?distance(base,repeat):null;
  if(repeat){
   need(tests.every(t=>distance(base,t.lab)>scatter),'Girdi etkisi kontrol tekrarı farkını aşmıyor. Yeni ölçümler alın.');
   // Compare each measured vertex with the affine span of the remaining vertices.
   // A large absolute change can still be indistinguishable from the other ingredients.
   if(tests.length>1)for(let i=0;i<vertices.length;i++){
    const edge=vertices.filter((_,j)=>j!==i),v=diff(vertices[i],edge[0]);
    const u=diff(edge[1],edge[0]),l=norm(u);
    need(l>0,'Deneme yanıtları aynı.');
    const w=diff(v,u.map(x=>x*dot(v,u)/(l*l)));
    if(edge.length===3){
     const b=diff(edge[2],edge[0]),z=diff(b,u.map(x=>x*dot(b,u)/(l*l)));
     const m=norm(z);need(m>0,'Deneme yanıtları bağımsız değil.');
     for(let k=0;k<3;k++)w[k]-=z[k]*dot(v,z)/(m*m);
    }
    need(norm(w)>scatter,'Girdi etkileri tekrar farkı içinde kalıyor. Tek değişkenli denemeleri yenileyin.');
   }
  }
  function interpolate(weights){
   const predicted=base.map((_,j)=>vertices.reduce((s,v,i)=>s+weights[i]*v[j],0));
   const rows=tests.map((t,i)=>{
    const change=weights[i+1]*t.step;
    return {name:t.name.trim(),from:t.current,to:t.current+change,change};
   });
   const left=carrier-rows.reduce((s,x)=>s+x.change,0);
   need(left>=-1e-10&&rows.every(x=>x.to>=0),'Baz dengesi geçersiz.');
   return {rows,carrier:Math.max(0,left),weights,predicted,error:distance(ref,predicted)};
  }
  for(let mask=1;mask<(1<<vertices.length);mask++){
   const ids=vertices.map((_,i)=>i).filter(i=>mask&(1<<i));
   const weights=projectFace(vertices,ref,ids);
   if(!weights||results.some(t=>distance(t.weights,weights)<1e-9))continue;
   results.push(interpolate(weights));
  }
  results.sort((a,b)=>a.error-b.error);
  const best=results[0],before=distance(base,ref);
  const centre=interpolate(vertices.map(()=>1/vertices.length));
  let validation=null;
  if(control!==null){
   need(validLab(control.lab)&&num(control.limit)&&control.limit>0&&control.limit<=1000&&control.confirmed===true,
    'Ayrı orta nokta ölçümü, pozitif hata sınırı ve kontrol tartımı onayı gerekli.');
   const residual=distance(control.lab,centre.predicted);
   validation={limit:control.limit,residual,state:residual<=control.limit?'within':'outside'};
  }
  const state=validation?.state==='outside'?'outside':before-best.error<=(scatter??0)+1e-10?'inconclusive':validation?.state||'unchecked';
  return {before,best,alternatives:results.slice(1,3),centre,validation,scatter,state,
   boundary:best.weights.some(x=>x<=1e-10)&&best.error>1e-8};
 }
 function linked(rows,total,indices,carrier){
  need(Array.isArray(rows)&&rows.length>1&&rows.length<=60&&rows.every(r=>labelOK(r?.name)&&num(r.pct)&&r.pct>=0&&r.pct<=100)&&
   Math.abs(rows.reduce((s,r)=>s+r.pct,0)-100)<1e-6,'Pilotun yüzde toplamını ve satırlarını kontrol edin.');
  need(mass(total)&&total>0&&Array.isArray(indices)&&indices.length>0&&indices.length<=3,'Numune kütlesi ve renk satırlarını seçin.');
  const selection=[...indices,carrier];
  need(selection.every(i=>Number.isInteger(i)&&rows[i])&&new Set(selection).size===selection.length,'Farklı renk ve dengeleme satırları seçin.');
  const values=rows.map(x=>x.pct*total/100);
  return {tests:indices.map(i=>({name:rows[i].name,current:values[i]})),carrier:values[carrier],values};
 }
 function trialSheet(recipe,model){
  const {rows,total,indices,carrier}=recipe;
  const base=linked(rows,total,indices,carrier);
  need(model.rows.length===indices.length&&model.rows.every((change,i)=>change.name===base.tests[i].name.trim()&&change.from===base.tests[i].current),'Pilot satırları değişti. Tartımları tekrar alın.');
  const proposed=base.values.slice();
  indices.forEach((k,j)=>{proposed[k]=model.rows[j].to});
  proposed[carrier]=model.carrier;
  need(proposed.every(mass)&&Math.abs(proposed.reduce((a,b)=>a+b,0)-total)<=1e-8*total,'Numune kütle dengesi sağlanamadı.');
  return rows.map((r,i)=>({name:r.name,from:base.values[i],to:proposed[i],pct:proposed[i]*100/total}));
 }
 // This is the only external payload. No raw question, sample dates, identifiers,
 // private formula, exact instrument readings, grams, or local history are sent.
 function publicContext(body){
  return {phase:pick(body?.phase,phases,'unknown'),matrix:pick(body?.matrix,matrices,'unknown'),
   pigment:pick(body?.pigment,pigments,'other'),asked:pick(body?.asked,pigments,'other'),topic:pick(body?.topic,topics,'general'),
   directions:[...new Set((Array.isArray(body?.directions)?body.directions:[]).filter(x=>typeof x==='string'&&Object.hasOwn(directions,x)))],
   trend:['measured_history','different_age'].includes(body?.trend)?body.trend:'none',
   phRisk:['acid','other'].includes(body?.phRisk)?body.phRisk:'unknown',heatRisk:['warm','other'].includes(body?.heatRisk)?body.heatRisk:'unknown',
   calibration:['within','outside','inconclusive','unchecked','invalid'].includes(body?.calibration)?body.calibration:'none',
   measurement:spaces.includes(body?.measurement)?body.measurement:'unknown'};
 }
 const api={nearest,linked,trialSheet,age,validValue,record,sameMethod,historyCompare,delta,advise,topic,requestedDirections,publicContext,pigmentOf};
 if(typeof module!=='undefined'&&module.exports){module.exports=api;return}
 root.ColourAdvisor=api;
 const create=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e};
 const today=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
 const historyKey='chemlab_colour_advisor_v1';
 const load=()=>{try{const a=JSON.parse(localStorage.getItem(historyKey)||'[]');return Array.isArray(a)?a.filter(x=>{try{return !!record(x)}catch{return false}}).slice(-200):[]}catch{return []}};
 const id=x=>document.getElementById(x);
 function read(e){const t=e?.value?.trim().replace('−','-');if(!t||!/^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)(?:e[+-]?\d+)?$/i.test(t))return null;const n=Number(t.replace(',','.'));return num(n)?n:null}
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
   confirmed.checked=false;linear.checked=false;lastDirections=[];syncMetric();resetFit(true);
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
  past.onchange=()=>{const r=load()[Number(past.value)];if(past.value===''||!r)return;lastDirections=[];resetFit(true);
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
  const calibration=create('details',null,'fitLab');calibration.append(create('summary','Pigment gramını ölçümlerden hesapla'));content.append(calibration);
  calibration.append(create('p','Her ayrı numunede tek girdiyi değiştirin. Farkı aynı bazla dengeleyin. Diğer bileşenler, lot, yöntem ve toplam kütle sabit kalsın.','muted'));
  const sub=(p,title)=>{const d=create('details');d.append(create('summary',title));p.append(d);return d};
  const panel=p=>{const g=create('div',null,'colourAdvisorGrid');p.append(g);return g};
  const labInputs=(p,label)=>['L','a','b'].map(k=>field(p,label+' '+k));
  const tick=(p,label)=>{const w=create('label'),e=create('input');e.type='checkbox';w.append(e,' '+label);p.append(w);return e};
  const letters=['A','B','C'];
  let recipe=null,assessment='none',epoch=0;
  const active=()=>box.isConnected&&(!context.current||context.current());
  const checkProject=()=>need(active(),'Pilot veya oturum değişti. Renk hesabını yeniden açın.');
  const transfer=create('div');calibration.append(transfer);
  const balance=field(calibration,'Mevcut uyumlu baz / taşıyıcı (g)');
  const trials=letters.map((letter,i)=>{
   const holder=sub(calibration,'Deneme '+letter+(i?' · isteğe bağlı':''));holder.open=i===0;
   const g=panel(holder);
   return {holder,name:field(g,'Girdi adı'),current:field(g,'Başlangıç g'),step:field(g,'Denemedeki fark g (+ / −)'),lab:labInputs(g,'Ölçülen')};
  });
  const checkRepeat=sub(calibration,'Başlangıç numunesini tekrar ölçtüm');
  const repeat=labInputs(panel(checkRepeat),'Tekrar');
  const calcConfirm=tick(calibration,'Son kütle, baz ve yöntem aynı. Her denemede tek renk girdisi değişti.');
  const centre=create('div',null,'fitCentre');calibration.append(centre);
  const holdout=sub(calibration,'Ayrı kontrol numunesiyle tahmini sına');
  holdout.append(create('p','Önce hesapla düğmesiyle kontrol tartımını bulun. Bu karışımı ayrıca hazırlayın ve ölçmeden önce kabul edeceğiniz en yüksek tahmin hatasını belirleyin.'));
  const limit=field(holdout,'Tahmin hatası sınırı'),observed=labInputs(panel(holdout),'Kontrol');
  const weighed=tick(holdout,'Yukarıdaki kontrol tartımını ayrı hazırladım ve aynı yöntemle ölçtüm.');
  const calcOut=create('div',null,'fitResult');calcOut.setAttribute('aria-live','polite');
  const supplied=a=>a.some(e=>e.value.trim());
  const showMass=x=>x!==0&&Math.abs(x)<.00001?x.toExponential(5):x.toLocaleString('tr-TR',{maximumSignificantDigits:9});
  const triple=v=>v.map(fmt).join(' / ');
  function resetFit(full=false){
   epoch++;calcOut.replaceChildren();centre.replaceChildren();assessment='none';
   calibration.hidden=['net','e1'].includes(metric.value);
   for(const e of [...observed,limit])e.value='';
   weighed.checked=calcConfirm.checked=false;
   if(full){
    for(const t of trials)for(const e of [t.step,...t.lab])e.value='';
    for(const e of repeat)e.value='';
   }
  }
  resetFit();
  for(const e of [metric,phase,matrix,pigment,series,method,date,production,ph,temp,...sample])e.addEventListener('input',()=>resetFit(true));
  for(const e of [refSeries,refProd,refDate,...ref])e.addEventListener('input',()=>resetFit());
  for(const e of [balance,...trials.flatMap(t=>[t.name,t.current,t.step,...t.lab])])e.oninput=()=>resetFit();
  for(const e of [limit,...observed])e.oninput=()=>{weighed.checked=false};
  content.addEventListener('input',e=>{
   epoch++;
   if((calibration.contains(e.target)&&!calcOut.contains(e.target))||e.target===confirmed){
    calcOut.replaceChildren();assessment=calibration.hidden?'none':'invalid';
   }
  });
  if(context.recipe){
   const {title,rows}=context.recipe;
   const inputs=sub(transfer,'Seçili pilotun tartımlarını kullan');
   inputs.append(create('p',title+' · Ölçülen numunenin kütlesini yazın. Yalnız renk girdilerini ve uygun dengeleme satırını seçin.'));
   const g=panel(inputs),total=field(g,'Numune toplamı (g)');
   const options=Object.fromEntries(rows.map((r,i)=>['r'+i,r.name+' · %'+fmt(r.pct)]));
   const picks=[...letters.map(x=>'Girdi '+x),'Baz / taşıyıcı'].map((label,i)=>select(g,label,{'':i===0||i===3?'Satır seçin':'Kullanma',...options},''));
   const info=create('p');info.setAttribute('role','status');
   const clear=()=>{
    if(!recipe)return;
    recipe=null;resetFit(true);
    for(const t of trials){
     t.holder.hidden=false;t.name.readOnly=t.current.readOnly=false;t.name.value=t.current.value='';
    }
    balance.value='';balance.readOnly=false;
    info.textContent='Pilottan alınan değerler temizlendi.';
   };
   g.oninput=clear;
   button(inputs,'Tartımları yükle',()=>{
    try{
     checkProject();
     need(picks[0].value&&picks[3].value&&(picks[1].value||!picks[2].value),'Önce A ve baz satırını seçin. C için B de gereklidir.');
     const indices=picks.slice(0,3).filter(e=>e.value).map(e=>Number(e.value.slice(1)));
     const carrier=Number(picks[3].value.slice(1)),mass=read(total);
     const spec=linked(rows,mass,indices,carrier);
     if(trials.some(t=>supplied([t.name,t.current,t.step,...t.lab]))&&!confirm('Mevcut deneme girişleri silinsin ve pilot değerleri yüklensin mi?'))return;
     resetFit(true);
     recipe={rows,total:mass,indices,carrier};
     balance.value=String(spec.carrier);balance.readOnly=true;
     trials.forEach((t,i)=>{
      const x=spec.tests[i];t.name.value=x?.name||'';t.current.value=x?String(x.current):'';
      t.holder.hidden=!x;t.holder.open=!!x;t.name.readOnly=t.current.readOnly=true;
     });
     info.textContent=showMass(mass)+' g numune · '+rows[carrier].name+' dengelenecek. Asıl reçete korunuyor.';
    }catch(e){info.textContent=e.message}
   });
   button(inputs,'Bağlantıyı kaldır',clear);inputs.append(info);
  }
  function weigh(p,model){
   const wrap=create('div',null,'fitRows');p.append(wrap);
   const lines=[];
   const row=(name,from,to)=>{
    const line=create('div'),change=to-from;
    line.append(create('span',name),create('b',showMass(to)+' g'),create('span',change===0?'sabit':(change>0?'+':'')+showMass(change)+' g'));
    wrap.append(line);lines.push(name+' | '+showMass(from)+' → '+showMass(to)+' g');
   };
   for(const x of model.rows)row(x.name,x.from,x.to);
   row(recipe?recipe.rows[recipe.carrier].name:'Baz',read(balance),model.carrier);
   return lines;
  }
  button(calibration,'Referansa en yakın gramı hesapla',()=>{
   epoch++;calcOut.replaceChildren();centre.replaceChildren();assessment='invalid';
   try{
    checkProject();
    const tests=trials.filter((t,i)=>i===0||supplied([t.name,t.current,t.step,...t.lab])).map(t=>({name:t.name.value,current:read(t.current),step:read(t.step),lab:t.lab.map(read)}));
    const args={space:metric.value,ref:valueOf(ref),base:valueOf(sample),tests,carrier:read(balance),
     repeat:supplied(repeat)?repeat.map(read):null,confirmed:confirmed.checked&&calcConfirm.checked};
    const fit=nearest(args),unit=metric.value==='cie'?'ΔE76':'Hunter Lab uzaklığı';
    const measureText='Beklenen L / a / b · '+triple(fit.centre.predicted);
    centre.append(create('strong','Bağımsız kontrol tartımı'),create('p',measureText));
    const centreLines=weigh(centre,fit.centre);
    const r=supplied([...observed,limit])||weighed.checked?nearest({...args,control:{lab:observed.map(read),limit:read(limit),confirmed:weighed.checked}}):fit;
    const b=r.best;
    const sheet=recipe?trialSheet(recipe,b):null;
    const card=create('div',null,'fitCard');calcOut.append(card);
    assessment=r.state;card.dataset.fitState=r.state;
    const heading={within:'Kontrol hatası sınır içinde',outside:'Durdur · kontrol hatası sınırı aştı',inconclusive:'Ayırt edilebilir iyileşme yok',unchecked:'Ön tahmin · bağımsız kontrol eksik'}[r.state];
    card.append(create('strong',heading));
    if(r.validation)card.append(create('p','Kontrol hatası '+fmt(r.validation.residual)+' · sınır '+fmt(r.validation.limit)));
    card.append(create('p',r.scatter==null?'Başlangıç tekrarı yok. Ölçüm saçılımı bilinmiyor.':'Tekrar farkı '+fmt(r.scatter)+' · iki okumadan belirsizlik çıkarılamaz.'));
    if(['outside','inconclusive'].includes(r.state)){
     card.append(create('p','Tartımı değiştirmeyin. Başlangıç, ayrı denemeler ve kontrolü aynı koşullarda yeniden ölçün.'));return;
    }
    card.append(create('h4',unit+' · '+fmt(r.before)+' → '+fmt(b.error)),create('p','En yakın pilot · tahmini L / a / b · '+triple(b.predicted)));
    const lines=weigh(card,b);
    if(r.boundary)card.append(create('p','Ölçüm bölgesinin sınırındasınız. Kalan fark için yeni deneme gerekir.'));
    card.append(create('p','Ölçümler arasında doğrusal yaklaşım. Terazi çözünürlüğü, faz ve kullanım sınırlarını doğrulayın. Pilot karışımı yeniden ölçün. Üretim onayı vermez.'));
    if(sheet){
     const list=sub(card,'Tam numune · '+showMass(recipe.total)+' g');
     for(const x of sheet)list.append(create('p',x.name+' · '+showMass(x.to)+' g · %'+showMass(x.pct)));
    }
    if(r.state!=='within')return;
    const verify=sub(card,'Yeni pilotun gerçek rengini karşılaştır');
    const fresh=labInputs(panel(verify),'Yeni pilot');
    const ok=tick(verify,'Önerilen tartım ayrı hazırlandı ve aynı yöntemle ölçüldü.');
    const result=create('p');result.setAttribute('role','status');
    verify.oninput=e=>{if(e.target!==ok)ok.checked=false;result.textContent=''};
    button(verify,'Pilot ölçümünü değerlendir',()=>{
     try{
      checkProject();need(ok.checked,'Yeni pilotun ölçümünü teyit edin.');
      const v=fresh.map(read),de=delta(args.space,args.ref,v).de;
      result.textContent='Ölçülen '+unit+' · '+fmt(de)+' · tahmin hatası '+fmt(distance(b.predicted,v))+' · '+(de<r.before?'Hedefe yaklaştı.':'İyileşme gözlenmedi.')+' Başlangıç kaydı korunuyor.';
     }catch(e){result.textContent=e.message}
    });
    verify.append(result);
    button(card,'Deneme föyünü indir',()=>{
     if(!active()||!confirm('Tartım ve ölçümleri içeren dosya bu cihaza indirilsin mi? Dosya şifresizdir.'))return;
     const log=['ChemLab Pro · Renk denemesi · Üretim veya kalite onayı değildir.',new Date().toISOString(),unit,
      'Referans '+triple(args.ref),'Başlangıç '+triple(args.base),'Tekrar '+(args.repeat?triple(args.repeat):'yok'),
      ...args.tests.map(t=>t.name+' | '+showMass(t.step)+' g fark | '+triple(t.lab)),
      'Kontrol · '+measureText,...centreLines,'Ölçülen '+triple(observed.map(read))+' · hata '+fmt(r.validation.residual)+' / '+fmt(r.validation.limit),
      'Pilot tahmini '+triple(b.predicted)+' · kalan fark '+fmt(b.error),...lines,
      ...(sheet?['Toplam '+showMass(recipe.total)+' g',...sheet.map(x=>x.name+' · '+showMass(x.to)+' g · %'+showMass(x.pct))]:[]),
      ok.checked&&validLab(fresh.map(read))&&result.textContent?'Pilot '+triple(fresh.map(read))+' · '+result.textContent:'Yeni pilot ölçümü kaydedilmedi.'];
     const a=create('a'),url=URL.createObjectURL(new Blob([log.join('\n')],{type:'text/plain;charset=utf-8'}));
     a.href=url;a.download='ChemLab-Renk-Deneme.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
    });
   }catch(e){calcOut.textContent=e.message}
  });
  calibration.append(calcOut);
  const conversation=create('div',null,'colourAdvisorConversation');conversation.setAttribute('aria-live','polite');content.append(conversation);
  const chips=create('div',null,'colourAdvisorButtons');content.append(chips);
  const question=create('textarea');question.className='input';question.rows=2;question.placeholder='Örn. Daha sarı olsun; hangi pigmenti eklemeliyim?';content.append(question);
  const actions=create('div',null,'colourAdvisorButtons');content.append(actions);
  let locked=false,previous='',lastDirections=[];
  function ctx(){
   let history=null;try{const r=makeRecord('sample');if(confirmed.checked)history=historyCompare(load(),r)}catch{}
   const a=age(refProd.value,refDate.value),b=age(production.value,date.value);
   return {lastDirections,calibration:assessment,space:metric.value,phase:phase.value,matrix:matrix.value,pigment:pigment.value,reference:valueOf(ref),sample:valueOf(sample),dose:read(dose),ph:read(ph),temp:read(temp),confirmed:confirmed.checked,linear:linear.checked,history,ageMismatch:a!=null&&b!=null&&a!==b};
  }
  function bubble(label,lines){const b=create('div',null,'colourAdvisorBubble');b.append(create('strong',label));for(const line of lines)b.append(create('p',line));conversation.append(b);while(conversation.children.length>16)conversation.firstElementChild.remove();return b}
  function ask(q){const s=q.trim()||'Referans tona nasıl yaklaşırım?';previous=s;const c=ctx(),a=advise(c,s);lastDirections=a.dirs.slice();bubble('Sen',[s]);bubble('Danışman · yerel',[...a.messages,...a.actions]);return {c,a}}
  for(const q of ['Hangi hammaddeyi eklemeliyim?','Kaç gram değiştirmeliyim?','Geçmiş ölçüm ne gösteriyor?','Proses nasıl etkiler?'])button(chips,q,()=>{question.value=q;ask(q)});
  button(actions,'Danışmana sor · ücretsiz',()=>{ask(question.value);question.value=''});
  const ai=button(actions,'AI ile ayrıntılı yorum · 1 istek',async()=>{
   if(locked)return;
   const session=()=>{try{return sessionStorage.getItem('chemlab_access_token')||id('apiAccessToken')?.value?.trim()||''}catch{return ''}};
   const token=session();
   if(!token){bubble('AI',['API ayarlarında erişim anahtarını gir. Yerel danışman çalışmaya devam eder.']);return}
   if(!active()){bubble('AI',['Pilot değişti. Renk hesabını yeniden açın.']);return}
   if(['outside','inconclusive','invalid'].includes(assessment)){
    bubble('Ölçüm kontrolü',['Tartım değerlendirmesi beklemede. Girdileri doğrulayın ve hesabı tekrarlayın. Model çağrılmadı.']);return;
   }
   const {c,a}=ask(question.value||previous);
   const p=publicContext({phase:c.phase,matrix:c.matrix,pigment:c.pigment,topic:a.topic,asked:a.asked,directions:a.dirs,trend:a.trend,calibration:c.calibration,measurement:c.space,phRisk:c.ph==null?'unknown':c.ph<5?'acid':'other',heatRisk:c.temp==null?'unknown':c.temp>=50?'warm':'other'});
   if(!confirm('Renk yorumu için en fazla 1 API çağrısı. Sağlayıcı kotası ve maliyet geçerli olabilir.\nYalnız şu kategoriler gönderilecek\n'+JSON.stringify(p,null,2)))return;
   const stamp=epoch,query=question.value;
   const fresh=()=>active()&&stamp===epoch&&session()===token&&query===question.value;
   locked=true;ai.disabled=true;const reply=bubble('AI · hazırlanıyor',['Ölçümler, tarihler, reçete ve mesaj metni cihazda kalır.']);
   try{
    const r=await fetch('/api/colour-advisor',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(p),signal:AbortSignal.timeout(65000)});
    const d=await r.json();
    if(!fresh()){reply.textContent='Oturum veya girişler değişti. Eski yanıt kullanılmadı.';return}
    if(!r.ok||!d.ok)throw Error(d.error||'AI yanıtı alınamadı.');
    reply.replaceChildren(create('strong',d.provider+' · teknik yorum · ölçüm değildir'));
    const counts=[d.model||'Model bildirilmedi','Giriş '+(d.usage?.input??'bilinmiyor'),'Çıkış '+(d.usage?.output??'bilinmiyor'),'Ücret bilinmiyor'];
    reply.append(create('p',counts.join(' · ')));
    for(const line of d.advice)reply.append(create('p',line));
   }catch(e){
    reply.replaceChildren(create('strong','AI yanıtı alınamadı'),create('p','Yerel plan korunuyor. '+(e.name==='TimeoutError'?'Bekleme süresi doldu.':e.message)+' Otomatik tekrar yapılmadı.'));
   }finally{locked=false;ai.disabled=false;if(fresh())question.value=''}
  });
  if(context.onRevision)button(actions,'Önerilen yönü reçete revizyonuna taşı',()=>{if(!active()||['outside','inconclusive','invalid'].includes(assessment)){bubble('Danışman',['Önce güncel pilotu ve kontrol ölçümlerini doğrulayın.']);return}const a=advise(ctx(),question.value||previous);if(!a.dirs.length){bubble('Danışman',['Önce ölçüm veya açık ton yönü gir.']);return}context.onRevision(a.dirs.map(d=>'Daha '+directions[d]).join(', ')+'; stabilite ve proses kontrolü; yeni pigment adaylarını karşılaştır.');});
  if(context.metric)box.addEventListener('toggle',()=>{if(box.open&&!ref.some(e=>e.value)&&!sample.some(e=>e.value)){row.querySelector('button')?.click()}},{once:true});
  return box;
 }
 api.mount=mount;
 function boot(){for(const [key,metric] of [['qcHunterResult','cie'],['qcSpectroResult','net']]){const anchor=id(key);if(anchor&&!anchor.dataset.colourAdvisor){anchor.dataset.colourAdvisor='1';const holder=create('div');anchor.after(holder);mount(holder,{metric})}}}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})(globalThis);
