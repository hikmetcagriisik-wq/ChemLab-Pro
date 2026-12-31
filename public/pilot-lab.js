'use strict';
(function(root){
 const sum=a=>a.reduce((s,x)=>s+x,0);
 const need=(ok,msg)=>{if(!ok)throw Error(msg)};
 const valid=(...xs)=>xs.every(x=>Number.isFinite(x)&&x>=0&&x<=1e10);
 const positive=(...xs)=>valid(...xs)&&xs.every(x=>x>0);
 const pct=(...xs)=>valid(...xs)&&xs.every(x=>x<=100);
 const balanced=a=>pct(...a)&&Math.abs(sum(a)-100)<1e-7;
 function adjust(a,locks,b,j,value){
  need(b!==j&&a[b]!=null&&a[j]!=null&&!locks[b]&&!locks[j],'İki farklı, kilitsiz girdi seçin.');
  const next=a.slice();next[j]=value;next[b]=0;next[b]=100-sum(next);
  need(balanced(next),'Dengeleyici yetersiz veya oran geçersiz.');return next;
 }
 function blend(space,weak,strong,target,capA,capB,costA,costB){
  need(pct(space,capA,capB)&&positive(weak,strong,target)&&valid(costA,costB)&&weak<strong,'A daha düşük güçte olmalı. Fiyat ve üst sınırları kontrol edin.');
  // Linear objective on a feasible interval. Balance is an uncoloured carrier.
  const lo=Math.max(0,(100*target-weak*capA)/strong,(100*target-weak*space)/(strong-weak));
  const hi=Math.min(space,capB,100*target/strong);
  need(lo<=hi+1e-9,'Bu hedef sınırlar içinde mümkün değil. Daha güçlü lot veya farklı kapasite deneyin.');
  return [...new Set([lo,hi])].map(b=>{
   const a=Math.max(0,(100*target-b*strong)/weak);
   return {a,b,base:Math.max(0,space-a-b),cost:a*costA+b*costB};
  }).sort((a,b)=>a.cost-b.cost);
 }
 function lot(amount,oldPower,newPower){
  need(positive(amount,oldPower,newPower),'Lot güçleri ve miktar pozitif olmalı.');
  return amount*oldPower/newPower;
 }
 function economics(price,dose){
  need(valid(price)&&positive(dose)&&dose<=100,'Fiyat ve yüzde dozu kontrol edin.');return price*dose*10;
 }
 function mass(input,km,filter,filterKM,evap,recovery,hold){
  need(positive(input,recovery)&&pct(km,filterKM,recovery)&&valid(filter,evap,hold),'Kütle, KM ve geri kazanım alanlarını kontrol edin.');
  const solid=input*km/100-filter*filterKM/100,wet=input-filter-evap;
  const net=wet*recovery/100-hold;
  need(solid>=0&&solid<=wet&&positive(net),'Su, kuru madde veya net miktar yetersiz. Kayıpları kontrol edin.');
  return {solid,wet,net,finalKM:100*solid/wet,lost:wet*(1-recovery/100)};
 }
 function mixer(d,rpm,D,power,litres){
  need(positive(d,rpm,D,power,litres),'Çap, devir, güç ve hacim pozitif olmalı.');
  return [Math.PI*d*rpm/60000,rpm*d/D,power*1000/litres];
 }
 function design(a,locks,b,j,k,x,y){
  need(j!==k&&positive(x,y),'İki farklı faktör ve pozitif değişim adımları seçin.');
  return [[0,0],[-1,-1],[1,1],[1,-1],[-1,1],[0,0]].map(([u,v])=>{
   const p=adjust(a,locks,b,j,a[j]+x*u),q=adjust(p,locks,b,k,a[k]+y*v);
   need(q[j]>0&&q[k]>0&&q[b]>0,'Değişim adımını küçültün.');return q;
  });
 }
 function audit(rd,f,i,rows,market,category){
  need(balanced(rows.map(x=>x.pct)),'Toplam %100 olmalı.');
  const current={...f,rows:rows.filter(x=>x.pct>0)};
  const phase=rd.phaseAudit(current,i),legal=rd.marketReview(current,market,category);
  const issues=[...phase.issues],notes=[...phase.warnings];
  const phases=current.rows.map(x=>rd.rowPhase(x.name,x.form,x.phase));
  if(f.targetPhase==='oil'&&phases.some(x=>['water','dispersion'].includes(x)))issues.push('Yağ çözeltisinde sulu veya dispers girdi var. W/O ya da ayrı dispersiyon deneyin.');
  if(f.targetPhase==='water'&&phases.includes('oil'))issues.push('Sulu çözeltide yağ fazı var. O/W veya suda uyumlu ticari form değerlendirin.');
  if(current.rows.some(x=>x.changed&&x.phase==='unknown'))issues.push('İkame fazı belirsiz. TDS doğrulaması olmadan ilerlemeyin.');
  if(f.kind==='colorant_preparation'&&!current.rows.some(x=>/pigment|renk|karoten|klorofil|lutein|carot|spirulina|aspir|karamel/i.test(x.name+' '+x.role)))notes.push('Renklendirici kimliğini ve aktif payı kontrol edin.');
  if(legal.status==='blocked')issues.push('Pazar/kategori kısıtı.');
  if(legal.status!=='allowed')notes.push('Ülke, son ürün kategorisi ve kullanım limitini belgeleyin.');
  const names=current.rows.map(x=>x.name).join(' ');
  if(/spirulina|fikosiyan/i.test(names))notes.push('pH ve ısı öncesi/sonrası mavi kaybını karşılaştırın.');
  if(/w_o|o_w/.test(f.targetPhase))notes.push('Faz yönünü, ayrışmayı, su aktivitesini ve mikrobiyolojik güvenliği kontrol edin.');
  if(f.targetPhase==='oil')notes.push('Gerçek çözünürlüğü, soğukta kristallenmeyi ve oksidasyonu kontrol edin.');
  if(rows.some(x=>!x.pct||x.changed))notes.push('İkame veya çıkarma var. Kimlik, doz, proses sırası ve alerjenleri tekrar doğrulayın.');
  return {issues,notes};
 }
 // Only compare operator-confirmed runs on the same response axis.
 function nextTrial(log,base,j,h,series,locks){
  need(series&&j!==h&&h>=0&&!locks[j]&&!locks[h],'Deney serisi, kilitsiz faktör ve ayrı dengeleyici seçin.');
  const a=base.items.map(t=>t.pct);
  const matches=log.filter(x=>x.series===series&&x.batch===base.batch&&valid(x.de)&&x.items?.length===a.length&&
   x.items.every((r,n)=>r.name===base.items[n].name&&(n===j||n===h||Math.abs(r.pct-a[n])<1e-8))&&balanced(x.items.map(r=>r.pct)));
  const groups=new Map();
  for(const x of matches){
   const p=x.items[j].pct;
   if(!groups.has(p))groups.set(p,[]);
   groups.get(p).push(x);
  }
  const points=[...groups].filter(([,g])=>g.every(x=>x.outcome==='Başarılı')).map(([p,g])=>({p,de:sum(g.map(x=>x.de))/g.length})).sort((x,y)=>x.de-y.de);
  need(points.length>=2,'Aynı seride en az iki ayrı oranda başarılı ve ΔE76 ölçülmüş deneme gerekiyor. Başarısız veya açık tekrarı olan oranları dışladım.');
  const best=points[0];
  const nearby=points.slice(1).filter(x=>![...groups.keys()].some(p=>p>Math.min(x.p,best.p)&&p<Math.max(x.p,best.p))).sort((x,y)=>x.de-y.de);
  need(nearby.length,'En iyi noktanın yanında uygun ölçüm yok. Başarısız aralığı aşmadan yeni ölçüm alın.');
  const other=nearby[0],mid=(best.p+other.p)/2;
  need(mid>0&&Math.abs(mid-best.p)>1e-8,'Adım çok küçük. En iyi noktayı tekrarlayın.');
  const proposal=adjust(a,locks,h,j,mid);
  need(proposal[h]>0,'Dengeleyici payını kontrol edin.');
  return {best,other,mid,proposal};
 }
 function guidance(f,rows){
  const text=rows.filter(x=>x.pct>0).map(x=>x.name).join(' ').toLocaleLowerCase('tr-TR');
  const list=[];
  for(const [pattern,tip] of [
   [/pgpr|polirisinoleat/,'PGPR · İç su damlalarının birleşmesini kontrol et. Çıkarma denemesinde ayrışma ve akışı izle. Gerçek yağ çözeltisinde gerekliliğini sorgula.'],
   [/pol[iy]sorbat|tween/,'Polisorbat · Yağ damlalarını sulu fazda dağıtma amacıyla aday. Köpük ve kremalaşmayı izle. 60 ve 80 için aynı dozu varsayma.'],
   [/osa\b|oktenil/,'OSA · Film ve dağılım etkisini taşıyıcısız kontrolle kıyasla. Maltodekstrine geçişte emülsiyon kararlılığını yeniden ölç.'],
   [/gliser|glycer|mpg|propilen/,'Gliserin / MPG · Taşıma ve akış ihtiyacını katkısız bazla karşılaştır. Çözünürlük ve tat değişimini kontrol et.'],
   [/tocobiol|tokofer/,'Tokoferol · Oksidasyona karşı katkısız kontrolle renk ve koku takibi yap. Ticari aktif oranını eşitle.'],
   [/mct|ayçiçek/,'Yağ taşıyıcı · Eş pigment yükünde iki yağda soğukta çökeltiyi ve oksidasyon farkını karşılaştır.']
  ])if(pattern.test(text))list.push(tip);
  if(f.targetPhase==='w_o'){
   list.push('İç su fazında pigment dağılımını, dış yağ fazında PGPR sistemini kontrol edin. PGPR sabitken ayçiçek lesitinli ve lesitinsiz iki numunede akış ve ayrışmayı karşılaştırın.');
   if(!/pgpr|polirisinoleat/.test(text))list.push('Düzeltme önerisi · PGPR içeren başlangıç sürümünü geri çağırın. Lesitini tek başına eşdeğer saymayın.');
  }else if(f.targetPhase==='o_w'){
   list.push('OSA nişastası ile Polysorbate 80 sistemlerini ayrı değerlendirin. Aynı yağ oranında damlacık dağılımı, opaklık ve kremalaşmayı kıyaslayın. Dozları eşitlemeyin.');
  }else if(f.targetPhase==='oil'){
   list.push('Tek yağ fazında su eklemeyin. MCT ile rafine ayçiçek yağını aynı pigment yükünde karşılaştırın. Soğukta kristal, koku ve renk kaybını izleyin. Tokoferol adayı için katkısız kontrol kullanın.');
  }else if(f.targetPhase==='water'){
   list.push('Önce sadece sulu bazla kontrol alın. Gliserin ve MPG adaylarını ayrı tarayın. Kalıntı, viskozite ve berraklığa etkisini ölçün. Berrak hedefte bulanıklığı maskeleyen koyulaştırıcı kullanmayın.');
  }
  if(f.kind==='spray_feed'||f.powderPlan)list.push('Taşıyıcı karşılaştırmasında OSA ve maltodekstrin denemelerini eş besleme KM değerinde planlayın. Viskozite, duvar kaybı ve pigment geri kazanımını ölçün.');
  if(f.kind==='dry_seasoning')list.push('Önce elek ve nem kontrolü yapın. Akış sorunu sürüyorsa silisyum dioksit adayını katkısız kontrolle karşılaştırın. Tat ve topaklanmayı izleyin.');
  if(f.kind==='sauce'||f.kind==='glaze')list.push('Ksantan ve pektin adaylarını ayrı numunelerde değerlendirin. pH, kuru madde ve iyon koşullarını kaydedin. Akış, yüzey parlaklığı ve su salmayı karşılaştırın.');
  if(f.kind==='extraction_charge')list.push('Solvent oranını değiştirirken hammadde KM bazını sabit tutun. Filtrat hacmini tek başına verim saymayın. Posada kalan renk ve filtrat gücünü karşılaştırın.');
  if(/spirulina|fikosiyan/.test(text))list.push('Mavi kaybında önce ısı ve pH etkisini ayrı ölçün. Sarı oranını değiştirmeden mavi bileşenin korunmasını kontrol edin.');
  if(/klorofil/.test(text)&&!/lutein|karoten|caroten/.test(text))list.push('Fıstık hedefinde eksik sarı alt ton için uyumlu lutein veya beta karoten içeren kartı karşılaştırın.');
  return list;
 }
 function dosePlan(dose,grams){
  const {lowPct:l,startPct:c,highPct:h}=dose;
  need(positive(grams,c)&&pct(l,c,h)&&l<=c&&c<=h,'Doz sırası ve numune kütlesini kontrol edin.');
  return shuffled([0,l,c,c,h]).map(percent=>{
   const pigment=grams*percent/100;
   return {percent,pigment,base:grams-pigment};
  });
 }
 function standardize(kg,a,b,target){
  need(positive(kg,a,b,target)&&a!==b&&target>=Math.min(a,b)&&target<=Math.max(a,b),'İki farklı pozitif güç ve aralarında bir hedef girin.');
  const first=kg*((target-b)/(a-b));
  return [first,kg-first];
 }
 function costsFor(input,net,materials,kwh,rate,other,credit,power,dose){
  need(positive(input,net)&&net<=input&&valid(materials,kwh,rate,other,credit),'Net çıkış girişten büyük olamaz. Maliyetler için geçerli değer veya açıkça 0 girin.');
  const total=materials+kwh*rate+other-credit;
  need(total>=0&&credit<=materials,'Geri kazanım tutarını kontrol edin.');
  const unit=total/net;
  return {total,unit,yieldPct:100*net/input,perPower:positive(power)?unit/power:null,ton:positive(dose)&&dose<=100?economics(unit,dose):null};
 }
 function capacity(kg,max){
  need(positive(kg,max),'Kapasite pozitif olmalı.');
  return Math.ceil(kg/max);
 }
 const problems=[
  [/ayr[iı]ş|ayris|emüls|faz ayr|yağ sal/,'Faz ayrışması','Önce faz yönünü ve emülgatörün ticari formunu doğrula. Damlacık dağılımını ve zamanla ayrışmayı kaydet.','Sabit reçetede sadece homojenizasyon koşulunu onaylı aralıkta değiştir.'],
  [/yapış|yapis|duvar|spray|sprey/,'Kurutucuda yapışma','Besleme kuru maddesi ve viskozitesini ölç. Çıkış havası, nem ve duvar kaybını aynı anda kaydet.','Ekipman sınırları içinde tek besleme değişkeniyle karşılaştır. Solventli akışta dur.'],
  [/topak|nemlen|akış|akis/,'Toz akışı','Su aktivitesi, nem ve ambalaj bütünlüğünü karşılaştır.','Aynı lottan iki küçük numunede ambalaj bariyerini karşılaştır.'],
  [/çök|cokel|tortu|bulan/,'Çökelti','Renksiz matrisi kontrol olarak kullan. pH ve partikül boyutunu karşılaştır.','Ön çözme ve ekleme sırasını ayrı pilotlarda değiştir.'],
  [/verim|kanal|ekstraks|kolon/,'Geri kazanım','Giriş ve fraksiyon kütlesini aynı analiz bazında karşılaştır. Basınç sapmasında tesis prosedürünü izle.','Fraksiyonları ayrı ölç. Düşük pigment geri kazanımını seyreltmeden ayır.'],
  [/matlaş|parla|film/,'Film ve parlaklık','Kaplama gramajı, yüzey nemi ve kuruma süresini ölç.','Aynı yüzeyde iki gramajı yan yana karşılaştır.'],
  [/koyu|açık ton|renk|solma|soldu|kahver|ton|sararma|karar/,'Ton veya renk kaybı','Aynı baz, tartım ve cihaz koşullarını doğrula. Sulu fazda pH kaymasını, ısı ve ışık etkisini ayrı kontrol et.','İşlem öncesi ve sonrası ΔE ve absorbansı karşılaştır. Ton farkında tek başına doz artışı yeterli olmayabilir.']
 ];
 const diagnose=q=>problems.filter(([re])=>re.test(q.toLocaleLowerCase('tr-TR'))).map(x=>x.slice(1));
 function eligibleOrder(a,b){return Number(b.selectable)-Number(a.selectable)||a.tier-b.tier||a.order-b.order||a.j-b.j}
 function shuffled(arr,random=Math.random){
  const out=arr.slice();
  for(let n=out.length-1;n>0;n--){const j=Math.floor(random()*(n+1));[out[j],out[n]]=[out[n],out[j]]}
  return out;
 }
 function colourTrials(ref,base,a,b,step){
  need([ref,base,a,b].every(v=>v.length===3&&v.every(Number.isFinite)&&v[0]>=0&&v[0]<=100)&&positive(step),'Dört L*a*b* ölçümünü ve adımı kontrol et.');
  const combos=[];
  for(let x=0;x<=4;x++)for(let y=0;y<=4-x;y++){
   const lab=base.map((v,i)=>v+(a[i]-v)*x/4+(b[i]-v)*y/4);
   combos.push({a:step*x/4,b:step*y/4,de:Math.hypot(...lab.map((v,i)=>v-ref[i]))});
  }
  return combos.sort((x,y)=>x.de-y.de).slice(0,3);
 }
 function scaleSpeed(d1,rpm,d2){
  need(positive(d1,rpm,d2),'Çaplar ve devir pozitif olmalı.');
  return rpm*d1/d2;
 }
 function extra(p,d,f,stage){
  const kg=d.brief.basisKg;
  if(stage===2){
   const scale=section(p,'Ölçek büyütme · karıştırıcı');
   const inputs=['Pilot çap mm','Pilot devir rpm','Yeni çap mm','Onaylı azami rpm'].map(n=>field(scale,n));
   result(scale,'Uç hızını karşılaştır',()=>{
    const [x,r,y,limit]=inputs.map(val),speed=scaleSpeed(x,r,y);
    need(positive(limit),'Onaylı sınır gerekli.');
    return (speed>limit?'DUR · kapasite aşılıyor. ':'')+'Eşit uç hızı için teorik '+fmt(speed)+' rpm. Geometri, güç/hacim, viskozite ve motor yükünü ayrıca doğrula.';
   });
  }
  if(stage===3){
   const lab=section(p,'Muadil ve ton ayarı · iki pigment');
   add(lab,'p','Aynı son kütle, matris, cihaz ve koşulda ölç. A ve B denemelerinde ayrı ayrı aynı gram artışı kadar baz azalt. Sadece ölçümler arasındaki doğrusal taramadır.');
   const sets=['Referans','Mevcut ürün','A artırılmış','B artırılmış'].map(s=>{add(lab,'strong',s);const g=grid(lab);return ['L*','a*','b*'].map(n=>field(g,n))});
   const increment=field(lab,'Artış g');
   result(lab,'Üç yakın denemeyi hesapla',()=>colourTrials(...sets.map(a=>a.map(val)),val(increment)).map(x=>'A +'+fmt(x.a)+' g · B +'+fmt(x.b)+' g · baz −'+fmt(x.a+x.b)+' g · tahmini ΔE76 '+fmt(x.de)).join('\n')+'\nAynı dozun tekrarını ve pigment sınırlarını doğrula. Ton eşleşmesi garanti edilmez.');
   const track=section(p,'Stabilite · zaman ve renk kaybı');
   const key='rdStab2'+JSON.stringify([d.projectId,f.title,kg,f.rows.map(r=>[r.name,r.pct])]);
   const code=field(track,'Seri kodu · lot ve saklama koşulu');code.inputMode='text';
   const day=field(track,'Gün'),delta=field(track,'Başlangıca göre ΔE76'),power=field(track,'Ölçülen güç');
   const view=add(track,'div');
   function render(){
    view.replaceChildren();
    const entries=local(key,[]).filter(x=>x.code===code.value.trim()).sort((a,b)=>a.day-b.day);
    const first=entries.find(x=>x.day===0);
    add(view,'p','Örnek takip günleri · '+[0,1,7,15,30,60,90].filter(n=>!entries.some(x=>x.day===n)).join(', '));
    for(const x of entries){
     add(view,'p',x.day+'. gün · ΔE76 '+fmt(x.delta)+(first?' · güç korunum %'+fmt(100*x.power/first.power):' · 0. gün bekleniyor'));
     const bar=add(view,'progress');bar.max=Math.max(1,...entries.map(y=>y.delta));bar.value=x.delta;bar.setAttribute('aria-label','ΔE76');
    }
   }
   code.oninput=render;render();
   result(track,'Ölçümü kaydet',()=>{
    const x={day:val(day),delta:val(delta),power:val(power),code:code.value.trim()},rows=local(key,[]);
    need(x.code&&valid(x.day,x.delta,x.power)&&Number.isInteger(x.day)&&(x.day||x.delta===0&&x.power>0),'Seri ve ölçümleri kontrol et. Gün 0 için ΔE sıfır ve güç pozitif olmalı.');
    need(!rows.some(y=>y.code===x.code&&y.day===x.day),'Bu gün kayıtlı. Tekrar için ayrı seri aç.');
    save(key,[...rows,x]);render();return 'Kaydedildi. Raf ömrü onayı değildir.';
   });
  }
  if(stage===6){
   const doc=section(p,'Teknik dosya · taslak indir');
   const type=pick(doc,'Belge',['Tartım föyü','Proses talimatı','COA boş ölçüm formu','TDS ön taslak','Ar-Ge değerlendirmesi']);
   action(doc,'Metin dosyasını indir',()=>{
    const warning=root.PilotReview?.hold(d,f,kg);
    if(warning&&type.selectedIndex<2){add(doc,'p',warning);return}
    const rows=[type.selectedOptions[0].text+' · ONAYSIZ TASLAK',f.title,...(root.MaterialPanel?.lines(d)||[]),'Giriş '+kg+' kg',warning];
    const sections=[f.rows.map(r=>r.name+' · %'+r.pct+' · '+fmt(kg*r.pct/100)+' kg'),(f.manufacturingSteps||[]).map((s,n)=>(n+1)+'. '+[s.step,s.settings,s.check,s.correction].filter(Boolean).join(' / ')),['Lot ____ Tarih ____ Onay ____',...(f.quality||[]).map(x=>x.test+' · '+x.method+' · Sonuç ____ Birim ____')],[f.targetForm,f.targetPhase,...(f.useConditions||[]),...(f.risks||[])],[f.reason,...(f.advantages||[]),...(f.disadvantages||[]),...(f.critical||[]),d.audit?.summary]];
    const a=make('a');a.href=URL.createObjectURL(new Blob([[...rows,...sections[type.selectedIndex]].filter(Boolean).join('\n')],{type:'text/plain;charset=utf-8'}));a.download='ChemLab-'+type.selectedOptions[0].text+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
   });
  }
  if(stage===0){
   const critique=section(p,'Karşı görüş · kanıt ve değişim riskleri');
   add(critique,'p',f.localSupplement?'Yerel ek aday · bağımsız denetim yok':d.audit?.summary||'Bağımsız denetim yok. Doğrulama gerekli.');
   if(!f.localSupplement)for(const x of d.audit?.findings||[])add(critique,'p',x.issue+' → '+x.action);
   add(critique,'p','Kütle dengesi · '+(f.balanced?'hesaplandı':'eksik')+' · Laboratuvar performansı doğrulanmadı.');
   const ph=field(critique,'Senaryo pH · sulu faz'),temp=field(critique,'Sıcaklık °C');
   result(critique,'Değişim risklerini tara',()=>{
    const h=val(ph),t=val(temp),names=f.rows.map(r=>r.name).join(' ');
    need((!ph.value.trim()||valid(h)&&h<=14)&&(!temp.value.trim()||Number.isFinite(t)&&t>=-50&&t<=300)&&(Number.isFinite(t)||Number.isFinite(h)),'pH veya sıcaklığı kontrol et.');
    const warnings=[];
    if(Number.isFinite(h)){
     if(f.targetPhase==='oil')warnings.push('Susuz yağda pH uygulanmaz.');
     else if(h<5&&/spirulina|fikosiyan|phycocyan/i.test(names))warnings.push('Asidik ortamda mavi kaybı ve çökeltiyi izle.');
     else warnings.push('Aynı dozda pH '+fmt(h)+' ve başlangıç pH değerinde ton ve bulanıklığı karşılaştır.');
    }
    if(Number.isFinite(t))warnings.push((t>=50?'Isı yükünü ve bekleme süresini incele. ':'')+'Hedef '+fmt(t)+' °C için işlem öncesi ve sonrası renk gücü ve ΔE ölç. Ekipman onayı gerekir.');
    return warnings.join(' ')+' Nitel tarama, ölçülmüş sonuç değildir.';
   });
  }
 }
 function recovery(mass,power,target,sample,limit){
  need(positive(mass,power,target,sample,limit)&&target<power&&sample<=mass*1000,'Güç hedeften yüksek, numune parti içinde ve tüm değerler pozitif olmalı.');
  const ratio=power/target-1;
  need(mass*(1+ratio)<=limit,'Son kütle ekipman kapasitesini aşıyor. İşlemi durdur.');
  return [mass*ratio,mass*(1+ratio),sample*ratio];
 }
 function drying(m,km,goal,carrier,carrierKM,moisture,yieldPct){
  need(positive(m,km,goal,carrierKM,yieldPct)&&valid(carrier)&&pct(km,goal,carrierKM,moisture,yieldPct)&&goal>=km&&moisture<100,'KM, nem ve geri kazanım yüzdelerini kontrol et.');
  const conc=m*km/goal,feed=conc+carrier,solids=(m*km+carrier*carrierKM)/100,theory=solids/(1-moisture/100);
  need(theory<=feed,'Besleme hedef tozdan daha kuru. Nemi kontrol et.');
  return [conc,m-conc,feed,100*solids/feed,theory,theory*yieldPct/100,feed-theory,theory*(1-yieldPct/100)];
 }
 function workshop(p,d,f,stage){
  if(stage===2){
   const steps=f.manufacturingSteps||[];
   if(steps.length){
    const walk=section(p,'Adım adım proses kontrolü');
    add(walk,'p','İşaretler bu ekranda geçici. Kayıt için föyü kullan.');
    const count=add(walk,'strong'),checks=[];
    steps.forEach((s,j)=>{
     const part=section(walk,(j+1)+' · '+s.step);
     for(const [k,v] of [['Amaç',s.reason],['Ekipman',s.equipment],['Uygulama',s.execution],['Ayar',s.settings],['Geçiş kontrolü',s.check||'Kriter eksik. Sorumlu belirlemeden ilerleme.'],['Sapma',s.correction||'Beklet ve kaliteye bildir.'],['Kayıt',s.record]])if(v)add(part,'p',k+' · '+v);
     const c=check(part,'Geçiş ölçümünü ve kabul kriterini doğruladım');
     checks.push(c);
     c.onchange=()=>{if(!c.checked)checks.slice(j+1).forEach(e=>e.checked=false);update()};
    });
    function update(){
     const n=checks.filter(c=>c.checked).length;
     count.textContent=n+' / '+checks.length+' kontrol · '+(steps[n]?.step||'Kalite incelemesine gönder');
     checks.forEach((c,j)=>c.disabled=j>n||!steps[j].check);
    }
    update();
   }
   if(f.column||f.powderPlan||['extraction_charge','spray_feed'].includes(f.kind)){
    const panel=section(p,'Filtrattan toza · birleşik kütle dengesi');
    add(panel,'p','Sadece sulu akış. KM kaybı olmayan evaporasyon ve aynı nemde toz kaybı varsayılır. °Bx değerini doğrulamadan KM yerine kullanma.');
    const safe=check(panel,'Solvent kalmadığı ve kurutma uygunluğu doğrulandı');
    const g=grid(panel),xs=['Sulu besleme kg','Başlangıç KM %','Konsantre KM %','Taşıyıcı kg','Taşıyıcı KM %','Toz nemi %','Toz geri kazanımı %'].map(x=>field(g,x));
    result(panel,'Dengeyi çıkar',()=>{
     need(safe.checked,'Solvent kontrolünü tamamla.');
     return drying(...xs.map(val)).map((v,j)=>['Konsantre kg','Evaporatörde su kg','Kurutucuya giriş kg','Giriş KM %','Teorik toz kg','Toplanan toz kg','Kurutucuda su kg','Kayıp toz kg'][j]+' · '+fmt(v)).join('\n');
    });
   }
  }
  if(stage===3){
   const box=section(p,'Parti kurtarma · karar ve küçük deneme');
   add(box,'p','Partiyi ayırın. Kapalı partiden veya manuel ölçümden başlayın. Sınıflandırma ve kalite incelemesi olmadan miktar önerilmez.');
   action(box,'Düzeltme incelemesini aç',()=>{
    const sheet=p.querySelector('[data-pilot-sheet]');
    if(sheet&&root.BatchPanel)root.BatchPanel.reveal(sheet);
    else add(box,'p','Bu reçetede inceleme aracı kullanılamıyor. Kalite sorumlusuna başvurun.');
   });
   sheet(p,d,f);
  }
 }
 function sheet(p,d,f){
  const box=section(p,'Üretim föyü · ana reçete');
  add(box,'p','Pilot laboratuvarındaki geçici değişiklikler dahil edilmez. Uzun reçeteler birden fazla sayfa olabilir.');
  if(f.column||!balanced(f.rows.map(r=>r.pct))||!positive(d.brief.basisKg)){
   add(box,'p','Kolon veya eksik denge için otomatik tartım kapalı. Proses hesabını kullan.');return;
  }
  const id=field(box,'Ürün kodu / revizyon / lot');id.maxLength=80;id.type='text';id.inputMode='text';
  function data(){
   return [['ONAYSIZ PİLOT',f.title,id.value||'Kod / revizyon / lot ______'],['Şarj kg',d.brief.basisKg,'Tarih ______'],['Girdi','%','kg','Gerçek / Lot'],
   ...f.rows.map(r=>[r.name,r.pct,Number((r.pct*d.brief.basisKg/100).toPrecision(10)),'______']),
   ['Toplam',100,d.brief.basisKg],['Adım','Ekipman / ayar','Geçiş kontrolü','Gerçek'],
   ...(f.manufacturingSteps||[]).map((s,j)=>[j+1+'. '+s.step,[s.equipment,s.settings].filter(Boolean).join(' · '),s.check||'DUR · kriter eksik','______']),
   ['QC','Yöntem','Hedef','Sonuç'],
   ...(f.quality||[]).map(q=>[q.test,q.method,q.target||'Belirlenmeli','______']),
   ['Riskler',(f.risks||[]).join(' / ')||'Kontrol et'],
   ['Operatör ______','Kalite ______','Sapma ______','İmza ______']];
  }
  action(box,'Yazdır / PDF',()=>{
   const warning=root.PilotReview?.hold(d,f,d.brief.basisKg);if(warning){add(box,'p',warning);return}
   const w=window.open('','_blank');if(!w){add(box,'p','Yazdırma için açılır pencereye izin ver.');return}
   w.opener=null;const doc=w.document;doc.title='ChemLab Pilot';
   const style=doc.createElement('style');style.textContent='@page{size:A4;margin:10mm}table{font:11px system-ui;border-collapse:collapse;width:100%;table-layout:fixed}td{border:1px solid #888;padding:5px;overflow-wrap:anywhere}tr{break-inside:avoid}tr:first-child{font-weight:bold}';doc.head.append(style);
   const table=doc.createElement('table');doc.body.append(table);
   for(const row of data()){const tr=table.insertRow();for(const v of row)tr.insertCell().textContent=typeof v==='number'?fmt(v):v||'—'}
   w.focus();w.print();
  });
  action(box,'Excel XML indir',()=>{
   const warning=root.PilotReview?.hold(d,f,d.brief.basisKg);if(warning){add(box,'p',warning);return}
   const esc=v=>String(v??'').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
   const xml='<?xml version="1.0" encoding="UTF-8"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="Pilot"><Table>'+data().map(row=>'<Row>'+row.map(v=>'<Cell><Data ss:Type="'+(typeof v==='number'?'Number':'String')+'">'+esc(v)+'</Data></Cell>').join('')+'</Row>').join('')+'</Table></Worksheet></Workbook>';
   const a=make('a');a.download='Pilot.xml';a.href=URL.createObjectURL(new Blob([xml],{type:'application/xml'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
  });
 }
 function profile(d,f,logs){
  const id=familyOf(d.brief.intent||{},f);
  const related=logs.filter(x=>sameFamily(x?.family,id));
  return {failed:related.filter(x=>x.ok===false||x.outcome==='Başarısız').length,passed:related.filter(x=>x.ok===true||x.outcome==='Başarılı').length};
 }
 function historyFor(d,f){
  const h=profile(d,f,['rdObservations1','chemTrialHistory3'].flatMap(k=>{const a=local(k,[]);return Array.isArray(a)?a:[]}));
  const observed=root.PilotReview?.history(d,f);
  if(observed?.failed)h.failed+=observed.failed;
  h.unavailable=!!observed?.unavailable;
  h.open=observed?.failed||0;h.reviewed=observed?.reviewed||0;
  return h;
 }
 function prioritize(d,ranked){
  const scores=new Map(ranked.map(x=>[x,historyFor(d,x.f)]));
  const order=x=>scores.get(x).open||scores.get(x).unavailable?3:scores.get(x).failed?2:1;
  return [...ranked].sort((a,b)=>a.tier-b.tier||Number(b.selectable)-Number(a.selectable)||order(a)-order(b));
 }
 function review(p,d,f){
  const box=section(p,'Karar özeti ve danışman · '+f.title);
  const h=historyFor(d,f);
  add(box,'p','Aynı uygulama, faz ve girdi listesi · '+h.passed+' başarılı, '+h.failed+' başarısız cihaz kaydı. Oran ve lot farklı olabileceği için ailedeki başarı sıralamayı yükseltmez.');
  if(h.reviewed)add(box,'p',h.reviewed+' sapmanın tekrar ölçümü incelendi. Kayıt bir üretim onayı vermez.');
  const issues=lessons(d,f);
  if(h.failed)add(box,'strong','Önceki sapmayı tekrar denemeden incele. '+issues.join(' · '));
  const tips=guidance(f,f.rows),risks=[...(f.phaseCheck?.issues||[]),...(f.risks||[]),...tips];
  add(box,'p','Kaynak · '+(d.status==='offline-pilot'||f.localSupplement?'Yerel hesap':'Rapor önerisi')+' · '+(d.audit?.verdict||'Bağımsız karar yok')+' · Üretim onayı verilmez.');
  const ask=add(box,'textarea');ask.placeholder='Örn. Faz ayrıldı, neyi kontrol edeyim?';ask.setAttribute('aria-label','Pilota danış');
  const transcript=add(box,'div');transcript.setAttribute('aria-live','polite');
  const dialog=Array.isArray(d.coachHistory)?d.coachHistory:(d.coachHistory=[]);
  function paint(){transcript.replaceChildren();for(const turn of dialog.filter(x=>x.title===f.title).slice(-4))add(transcript,'p',turn.topic+' — '+turn.answer)}
  paint();
  action(box,'Bu pilotu değerlendir',()=>{
   const q=ask.value.trim();if(!q)return;
   const safety=root.ChemAdviser?.diagnose(q);
   if(safety?.hold){transcript.replaceChildren();add(transcript,'p',safety.notice);return}
   const result=diagnose(q),topic=result.map(x=>x[0]).join(', ')||'Pilot incelemesi';
   const answer=[...result.flatMap(x=>x.slice(1)),...risks.slice(0,3),...(f.quality||[]).slice(0,3).map(x=>x.test)].filter(Boolean).join(' ');
   dialog.push({title:f.title,topic,answer:answer||'Mevcut ölçümlerle neden belirlenemedi. Kontrol numunesiyle karşılaştır.'});
   if(dialog.length>16)dialog.shift();ask.value='';paint();
  });
  add(box,'p','Yerel ön inceleme. Yeni formül için AI değişiklik alanını kullan. Özel bilgileri yazma.');
  const auditBox=section(box,'Girdi gerekçeleri ve çıkarma deneyi');
  for(const row of f.rows){
   add(auditBox,'strong',row.name+' · %'+fmt(row.pct));
   add(auditBox,'p',[row.role,row.effect,...(row.substitutes||[]).map(x=>[x.name,x.condition].join(' '))].filter(Boolean).join(' · ')||'İşlevi teknik föyden doğrula.');
   add(auditBox,'p',/asit|koruyucu|sorbat|benzo|emül|pgpr|polisor|alkol|solvent/i.test(row.name+' '+row.role)?'Kritik işlevi doğrulamadan çıkarma. Formül değişirse doğrulama planını yenile.':'İşlev kaybını kontrol numunesiyle değerlendir. İkameyi bire bir eşdeğer sayma.');
  }
  for(const tip of risks)add(box,'p',tip);
  const plan=section(box,'Deney sırası · kontrol ve tekrar');
  const factors=[...(f.quality||[]).map(x=>x.test),...issues].filter(Boolean);
  add(plan,'p','Aynı lot ve bazda rastgele sıra · '+shuffled(['Kontrol','Kontrol tekrarı','Tek değişkenli pilot','Pilot tekrarı']).join(' → '));
  add(plan,'p','Tek bir değişken seç. Deney öncesi kabul sınırlarını kaydet. Karşılaştır · '+(factors.join(', ')||'görünüm, homojenlik ve hedef performans'));
 }
 const api={profile,drying,recovery,colourTrials,scaleSpeed,dosePlan,standardize,costsFor,diagnose,capacity,shuffled,eligibleOrder,nextTrial,guidance,adjust,blend,lot,economics,mass,mixer,design,audit,balanced};
 if(typeof module!=='undefined'&&module.exports){module.exports=api;return}
 const fmt=x=>x.toLocaleString('tr-TR',{maximumSignificantDigits:7});
 const make=(t,s)=>{const e=document.createElement(t);if(s!=null)e.textContent=s;return e};
 function add(p,t,s){const e=make(t,s);p.append(e);return e}
 function section(p,title){
  const box=add(p,'details');box.className='expertMore';add(box,'summary',title);return add(box,'div');
 }
 function action(p,title,fn){
  const b=add(p,'button',title);b.type='button';b.className='btn btn-primary';b.onclick=fn;return b;
 }
 function check(p,title,v=false){
  const l=add(p,'label'),c=add(l,'input');c.type='checkbox';c.checked=v;c.style.width='auto';l.append(' '+title);return c;
 }
 function field(p,title,v){
  const l=add(p,'label',title),e=add(l,'input');e.inputMode='decimal';e.value=v??'';e.maxLength=18;
  return e;
 }
 const val=e=>/^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(e.value.trim())?Number(e.value.trim().replace(',','.')):NaN;
 function pick(p,title,values,index=0){
  const s=add(add(p,'label',title),'select');values.forEach((v,j)=>s.add(new Option(v,j)));s.selectedIndex=index;return s;
 }
 const grid=p=>{const g=add(p,'div');g.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,145px),1fr));gap:10px';return g};
 function result(p,btn,fn){
  const out=make('p');out.setAttribute('role','status');out.style.whiteSpace='pre-line';
  action(p,btn,()=>{try{out.textContent=fn()}catch(e){out.textContent=e.message}});p.append(out);
  p.addEventListener('input',()=>out.textContent='');return out;
 }
 function standalone(parent){
  const p=section(parent,'Hedef güçten 100 kg tasarla · iki stok formu');
  const pairs=[['bc12','bc90',12,90],['beet5','beet6',5,6],['saf100','saf120',100,120]];
  const label=id=>{const r=ChemRD.inventory.find(x=>x.id===id);return r.name+' '+r.form+' '+r.strength};
  const choice=pick(p,'Kaynak A ve B',['Özel iki lot',...pairs.map(([a,b])=>label(a)+' + '+label(b))]);
  const fields=grid(p),[a,b,t,ma,mb,ca,cb,c]=['A gücü','B gücü','Hedef güç','A üst sınır %','B üst sınır %','A fiyat/kg','B fiyat/kg','Renksiz baz fiyat/kg'].map(x=>field(fields,x));
  const ok=check(p,'İki kaynak aynı yöntem ve birime sahip. Doğrusallık ve baz uyumu teyit edildi.');
  choice.onchange=()=>{
   const q=pairs[choice.selectedIndex-1];
   [a,b,t,ma,mb,ca,cb,c].forEach(x=>x.value='');ok.checked=false;
   if(q){a.value=q[2];b.value=q[3]}
  };
  add(p,'p','Bağımsız kütle hesabı. Lot değerlerini teyit edin. Üst sınır için teknik kapasiteyi girin. Fiyatların tamamı isteğe bağlıdır.');
  result(p,'Ulaşılabilir karışımları hesapla',()=>{
   need(ok.checked,'Analiz koşullarını doğrulayın.');
   const priced=[ca,cb,c].some(x=>x.value.trim());
   const prices=priced?[ca,cb,c].map(val):[0,0,0];
   need(valid(...prices),'Üç fiyatı da aynı para biriminde tamamlayın.');
   const options=blend(100,val(a),val(b),val(t),val(ma),val(mb),prices[0],prices[1]);
   const price=x=>x.cost+x.base*prices[2];
   return options.sort((x,y)=>price(x)-price(y)).map((x,n)=>
    (priced&&!n?'En düşük girdi maliyeti':'Sınır karışımı')+' · A '+fmt(x.a)+' kg + B '+fmt(x.b)+' kg + baz '+fmt(x.base)+' kg'+(priced?' · '+fmt(price(x)/100)+' / kg':'')).join('\n')+
    '\nTüm ara paçallar aynı teorik gücü hedefler. Çözünme, KM, ton, pH ve işlem sonrası güç kontrolü gerekir.';
  });
 }
 function compare(p,ranked){
  standalone(p);
  const box=section(p,'Alternatifleri karşılaştır · stok, etiket ve maliyet');
  const mode=pick(box,'Öncelik',['Teknik uyum','Ekonomik · ton başına','Stok formu','E kodsuz hedef','Stabilite riskleri','Farklı teknolojiler','Düşük doz','Dengeli · stok, risk ve maliyet','En az girdi','En az proses adımı']);
  add(box,'p','Yalnız eşdeğer renk ve performansta fiyatları karşılaştırın. Boş fiyat veya doz sıralamada sona gider. Stok formu fiziksel stok miktarını göstermez.');
  const entries=ranked.map(({f,tier,status,selectable,codes,why},j)=>{
   const r=section(box,(j+1)+'. '+f.title);
   const g=grid(r),price=field(g,'Fiyat / kg'),dose=field(g,'Son üründe %');
   const match=f.rows.filter(x=>ChemRD.stockCandidates(x).some(t=>t.fit==='candidate')).length;
   return {f,tier,status,selectable,codes,why,j,price,dose,match};
  });
  const list=add(box,'div');
  function paint(){
   list.replaceChildren();
   const seen=new Set(),n=mode.selectedIndex;
   const data=entries.map(e=>{
    let cost=Infinity;
    try{cost=economics(val(e.price),val(e.dose))}catch{}
    const key=e.f.targetPhase||e.f.kind;
    const order=[e.j,cost,-e.match/e.f.rows.length,/E kodsuz aday/i.test(e.codes)?0:1,e.j,seen.has(key)?1:0,positive(val(e.dose))&&val(e.dose)<=100?val(e.dose):Infinity][n];
    seen.add(key);return {...e,cost,order:n===8?e.f.rows.length:n===9?(e.f.manufacturingSteps?.length||Infinity):n===4?(e.f.risks||[]).length:order};
   });
   // Compare costs only if every selectable alternative is priced.
   const priced=data.filter(x=>x.selectable).map(x=>x.cost);
   const max=Math.max(...priced,0);
   if(n===7){
    add(list,'p','Aynı teknik sınıfta %40 stok formu, %30 kayıtlı risk sayısı ve %30 göreli maliyet. '+(Number.isFinite(max)&&max>0?'Fiyatlar karşılaştırıldı.':'Eksik veya sıfır maliyet nedeniyle fiyat etkisi yok.')+' Karar desteği, performans ölçümü değildir.');
    for(const x of data){
     const price=Number.isFinite(max)&&max>0&&Number.isFinite(x.cost)?x.cost/max:0;
     x.order=0.4*(1-x.match/Math.max(1,x.f.rows.length))+0.3*Math.min(1,(x.f.risks||[]).length/4)+0.3*price;
    }
   }
   data.sort(eligibleOrder);
   for(const e of data){
    add(list,'strong','Aday '+(e.j+1)+' · '+e.f.title+' · '+e.status);
    add(list,'p',[e.codes,e.match+'/'+e.f.rows.length+' form eşleşmesi',Number.isFinite(e.cost)?fmt(e.cost)+' / ton':'Maliyet bekleniyor',n===4?[e.why,...(e.f.risks||[]),...(e.f.disadvantages||[])].join(' '):''].filter(Boolean).join(' · '));
   }
  }
  box.oninput=paint;paint();
 }
 function mount(parent,d,f,scale,entry){
  if(!f.rows?.length||!balanced(f.rows.map(x=>x.pct)))return;
  const box=section(parent,'Pilot laboratuvarı · düzenle, denetle ve optimize et');
  const i=d.brief.intent||{},family=familyOf(i,f);
  const key='chemTrial3:'+JSON.stringify([d.projectId,family,f.rows.map(x=>x.pct)]);
  const logKey='chemTrialHistory3';
  function read(k){try{const a=JSON.parse(localStorage.getItem(k));return Array.isArray(a)?a:[]}catch{return []}}
  const history=read(logKey).filter(x=>sameFamily(x?.family,family));
  const failures=history.filter(x=>x.outcome==='Başarısız');
  if(failures.length)add(parent,'p','Benzer pilotta önceki sorun · '+failures[0].note+' · Koşulları karşılaştırın.');
  const first=read(key)[0];
  if(first)add(parent,'p','Kayıtlı deney · '+fmt(first.batch)+' kg · '+first.items.filter(x=>x.pct).map(x=>x.name+' '+fmt(x.pct*first.batch/100)+' kg').join(' / ')+' · Ana proses eski oranlara aittir.');
  box.addEventListener('input',()=>box.querySelectorAll('[role=status]').forEach(x=>x.textContent=''));
  add(box,'p','Ayrı deney taslağı · Ana reçete ve onaylar değişmez. Deneme kayıtları bu tarayıcıda kalır. '+entry.status+' · '+entry.why);
  const names=f.rows.map(x=>x.name),locks=[],amounts=[],forms=[],costs=[],kms=[],labels=[];
  const batch=field(box,'Deneme şarjı (kg)',first?.batch??scale?.value??d.brief.basisKg??100);
  if(scale)scale.addEventListener('input',()=>{batch.value=scale.value;refresh()});
  const balance=pick(box,'Farkı karşılayacak taşıyıcıyı seçin',['Seçin',...names],first?.balance??0);
  const b=()=>balance.selectedIndex-1;
  const rows=()=>f.rows.map((r,j)=>{
   const name=forms[j].selectedOptions[0].textContent;
   return name===r.name?{...r,pct:val(amounts[j])}:{name,pct:val(amounts[j]),role:r.role,changed:true,phase:ChemRD.rowPhase(name,'','')};
  });
  const values=()=>amounts.map(val),locked=()=>locks.map(x=>x.checked);
  function apply(a){box.querySelectorAll('[role=status]').forEach(x=>x.textContent='');a.forEach((x,j)=>amounts[j].value=Number(x.toFixed(10)));refresh()}
  const info=add(box,'p');info.setAttribute('role','status');
  f.rows.forEach((r,j)=>{
   const wrap=add(box,'div');wrap.className='expertOption';
   labels.push(add(wrap,'strong'));
   const g=grid(wrap),a=first?.items?.[j];
   amounts.push(field(g,'Pay (%)',a?.pct??r.pct));
   costs.push(field(g,'Fiyat / kg',a?.cost));kms.push(field(g,'KM (%)',a?.km));
   const options=[r.name,...(r.substitutes||[]).map(s=>s.name).filter(Boolean)];
   const form=pick(wrap,'Hammadde / ikame',options,Math.max(0,options.indexOf(a?.name)));
   forms.push(form);
   const lock=check(wrap,'Kilitle',a?.lock);locks.push(lock);
   const remove=action(wrap,'Çıkar',()=>{amounts[j].value=0;refresh()});
   form.onchange=()=>{costs[j].value=kms[j].value='';refresh()};
   const sync=()=>{form.disabled=amounts[j].disabled=remove.disabled=lock.checked};
   lock.onchange=sync;sync();
   const note=section(wrap,'Neden ve hangi koşulda?');add(note,'p',r.why||r.role);
   for(const s of r.substitutes||[])add(note,'p',s.name+' · '+s.condition);
  });
  const advice=section(box,'Danışman · yardımcı madde ve kontrol önerileri');
  const status=add(box,'p');status.style.whiteSpace='pre-line';
  function review(){
   need(positive(val(batch))&&val(batch)<=50000,'Geçerli deneme miktarı girin.');
   return audit(ChemRD,f,i,rows(),d.market||'TR',d.marketCategory||ChemRD.marketCategory(i));
  }
  function refresh(){
   const a=values(),kg=val(batch);
   advice.replaceChildren();
   for(const tip of guidance(f,rows()))add(advice,'p',tip);
   add(advice,'p','Bunlar deney adaylarıdır. Uygulama kategorisini, tedarikçi formunu, izin ve limitleri doğruladıktan sonra ayrı pilot hazırlayın.');
   labels.forEach((l,j)=>l.textContent=rows()[j].name+' · '+(valid(a[j])&&positive(kg)?fmt(kg*a[j]/100)+' kg':'—')+' · Δ '+(valid(a[j])?fmt(a[j]-f.rows[j].pct)+' puan':'—'));
   info.textContent=pct(...a)?'Toplam %'+fmt(sum(a))+' · Fark '+fmt(100-sum(a))+' puan':'Payları kontrol edin.';
   try{
    const {issues,notes}=review();
    const avg=fields=>sum(a.map((x,j)=>x?x*val(fields[j])/100:0));
    const km=avg(kms),price=avg(costs);
    status.textContent=[...issues.map(x=>'DUR · '+x),...notes,
     a.every((x,j)=>!x||pct(val(kms[j])))?'KM %'+fmt(km)+' · Su '+fmt(kg*(1-km/100))+' kg (kalanın su olduğu varsayımı)':'KM için aktif satırları tamamlayın.',
     a.every((x,j)=>!x||valid(val(costs[j])))?'Girdi maliyeti '+fmt(price)+' / kg · '+fmt(kg*price)+' / şarj':'Fiyatlar eksik.'].join('\n');
   }catch(e){status.textContent=e.message}
  }
  box.addEventListener('input',refresh);refresh();
  result(box,'Taşıyıcıyla %100’e tamamla',()=>{
   const a=values(),j=b();need(j>=0&&!locks[j].checked,'Kilitsiz bir dengeleme girdisi seçin.');
   a[j]=0;a[j]=100-sum(a);need(balanced(a),'Diğer girdilerin toplamı %100’ü aşıyor.');apply(a);return 'Yeni pay %'+fmt(a[j])+' · Faz ve taşıyıcı kapasitesini doğrulayın.';
  });
  const snapshot=()=>({batch:val(batch),balance:balance.selectedIndex,items:rows().map((r,j)=>({name:r.name,pct:r.pct,lock:locks[j].checked,cost:costs[j].value,km:kms[j].value}))});
  result(box,'Deneme sürümünü bu cihazda sakla',()=>{
   const {issues}=review();need(!issues.length&&entry.selectable,'Koşul veya faz engeli var. Denemeyi gözlem olarak kaydedebilirsiniz.');
   localStorage.setItem(key,JSON.stringify([snapshot(),...read(key)].slice(0,5)));
   return 'Son deneme tekrar açılabilir. Ana reçetenin proses ve QC değerlerini yeni oranlara göre doğrulayın.';
  });
  const versions=read(key);
  if(versions.length){
   const v=pick(box,'Saklanan denemeler',versions.map((x,n)=>(n+1)+' · '+fmt(x.batch)+' kg · '+x.items.map(r=>fmt(r.pct)).join(' / ')));
   action(box,'Sürümü taslağa yükle',()=>{
    const x=versions[v.selectedIndex];batch.value=x.batch;balance.selectedIndex=x.balance;
    x.items.forEach((r,j)=>{locks[j].checked=r.lock;locks[j].onchange();costs[j].value=r.cost;kms[j].value=r.km;forms[j].selectedIndex=Array.from(forms[j].options).findIndex(t=>t.text===r.name)});
    apply(x.items.map(r=>r.pct));
   });
  }
  const optimize=section(box,'Tek girdide en düşük maliyetli deneme');
  const factor=pick(optimize,'Değişebilecek girdi',names);
  const min=field(optimize,'Doğrulanmış alt sınır %'),max=field(optimize,'Doğrulanmış üst sınır %');
  add(optimize,'p','Üstte taşıyıcı seçin ve iki fiyatı girin. Diğer oranlar sabittir. Üç aday için faz ve mevzuat ön kontrolü yapılır. Eşdeğer performans varsayılmaz.');
  result(optimize,'Üç senaryoyu karşılaştır',()=>{
   const j=factor.selectedIndex,h=b(),a=values(),low=val(min),high=val(max);
   need(entry.selectable&&h>=0&&j!==h&&balanced(a)&&positive(low,high)&&low<high&&high<=100&&positive(val(batch)),'Geçerli iki sınır ve ayrı taşıyıcı seçin.');
   const x=val(costs[j]),y=val(costs[h]);need(valid(x,y),'İki fiyatı girin.');
   const plans=[low,(low+high)/2,high].map(v=>{
    const next=adjust(a,locked(),h,j,v);
    need(next[h]>0,'Taşıyıcı yetersiz. Üst sınırı düşürün.');
    const check=audit(ChemRD,f,i,rows().map((r,z)=>({...r,pct:next[z]})),d.market||'TR',d.marketCategory||ChemRD.marketCategory(i));
    return {v,base:next[h],change:(v-a[j])*(x-y)*val(batch)/100,issues:check.issues};
   }).sort((u,v)=>u.issues.length-v.issues.length||u.change-v.change);
   return plans.map(t=>'%'+fmt(t.v)+' · taşıyıcı %'+fmt(t.base)+' · '+(t.issues.length?'DUR · '+t.issues.join(' '):'parti maliyet farkı '+fmt(t.change))).join('\n')+'\nAynı matriste kontrolle karşılaştır. Ana reçete değişmedi.';
  });
  const power=section(box,'Renk gücü · lot düzeltme ve ekonomik paçal');
  add(power,'p','Aynı pigment, ölçüm yöntemi, pH, dalga boyu ve doğrusal yanıt gerekir. Dengeleyici renksiz olmalı. İkame sonrası payı ayrıca doğrulayın.');
  const confirmPower=check(power,'Ölçümler karşılaştırılabilir ve taşıyıcı uyumlu');
  const A=pick(power,'Lot / düşük güçlü A',names),B=pick(power,'Yüksek güçlü B',names,Math.min(1,names.length-1));
  const fields=(p,t)=>{const g=grid(p);return t.map(x=>field(g,x))};
  const [oldP,newP]=fields(power,['A gücü','Yeni lot gücü']);
  result(power,'Lot değişimini taslağa uygula',()=>{
   need(confirmPower.checked,'Koşulları doğrulayın.');const j=A.selectedIndex,a=values();
   need(positive(val(batch))&&balanced(a)&&a[j]>0,'Şarjı ve yüzde dengesini kontrol et.');const next=adjust(a,locked(),b(),j,lot(a[j],val(oldP),val(newP)));apply(next);
   const carrier=b(),delta=val(batch)*(next[j]-a[j])/100;
   const km=kms.map(val);
   return 'Yeni tartım '+fmt(val(batch)*next[j]/100)+' kg · değişim '+fmt(delta)+' kg · '+rows()[carrier].name+' değişimi '+fmt(-delta)+' kg. '+(pct(km[j],km[carrier])?'Tahmini KM farkı '+fmt(delta*(km[j]-km[carrier])/100)+' kg (iki lot aynı KM ise). ':'KM etkisi için iki satırın KM değerini gir. ')+'Yeni pay %'+fmt(next[j])+' · Fark '+fmt(next[j]-a[j])+' puan. Diğer pigmentler sabit.';
  });
  add(power,'p','Paçal için diğer tüm girdiler renksiz olmalı. Üç fiyat ve iki kapasite sınırı gerekir.');
  const [strong,target,maxA,maxB]=fields(power,['B gücü','Nihai hedef güç','A üst sınır %','B üst sınır %']);
  result(power,'En düşük girdi maliyetini taslağa uygula',()=>{
   const j=A.selectedIndex,k=B.selectedIndex,h=b(),a=values();
   need(confirmPower.checked&&balanced(a)&&h>=0&&new Set([j,k,h]).size===3&&[j,k,h].every(z=>!locked()[z]),'İki kaynak ve taşıyıcı ayrı ve kilitsiz olmalı. Diğer girdiler renksiz olmalı.');
   const c=val(costs[h]),ca=val(costs[j]),cb=val(costs[k]);
   need(valid(c,ca,cb),'Her üç satırın fiyatını girin.');
   const opts=blend(a[j]+a[k]+a[h],val(oldP),val(strong),val(target),val(maxA),val(maxB),ca,cb);
   opts.sort((u,v)=>u.cost+u.base*c-v.cost-v.base*c);
   const best=opts[0];a[j]=best.a;a[k]=best.b;a[h]=best.base;apply(a);
   return opts.map((x,n)=>(n?'Diğer sınır':'Uygulanan')+' · A %'+fmt(x.a)+' / B %'+fmt(x.b)+' / taşıyıcı %'+fmt(x.base)+' · üç girdi / 100 kg '+fmt(x.cost+x.base*c)).join('\n');
  });
  const proc=section(box,'Net çıkış ve ekipman ölçeği');
  add(proc,'p','Kayıp yoksa 0, tam geri kazanım için 100 girin. Evaporasyon ve kurutma suyunu birlikte yazın. Geri kazanım homojen ürün kaybını temsil eder.');
  const loss=fields(proc,['Giriş KM %','Posa / filtre kg','Posa KM %','Uzaklaşan su kg','Geri kazanım %','Tankta kalan kg','Hedef net kg']);
  result(proc,'Net üretimi hesapla',()=>{
   const input=val(batch),arr=loss.map(val),goal=arr.pop(),m=mass(input,...arr);
   return 'Net '+fmt(m.net)+' kg · KM %'+fmt(m.finalKM)+' · toplama kaybı '+fmt(m.lost)+' kg'+(positive(goal)?' · Kayıplar orantılıysa gerekli giriş '+fmt(input*goal/m.net)+' kg':'')+
   (values().every((x,j)=>!x||valid(val(costs[j])))&&balanced(values())?' · Net kg başına malzeme '+fmt(sum(values().map((x,j)=>x?x*val(costs[j]):0))*input/100/m.net):'');
  });
  const mix=fields(proc,['Pilot çark mm','Pilot dev/dk','Büyük çark mm','Büyük mil gücü kW','Çalışma hacmi L']);
  result(proc,'Uç hızını eşleştir',()=>{
   const [v,r,p]=mixer(...mix.map(val));return fmt(v)+' m/s · eş uç hızında '+fmt(r)+' dev/dk · '+fmt(p)+' kW/m³. Geometri, viskozite ve motor limitleri doğrulanmadan ayar olarak kullanmayın.';
  });
  const qc=section(box,'Renk eşleme · iki tartımdan paçal düzelt');
  add(qc,'p','Aynı toplam kg ve matriste, yalnız seçili satır ve dengeleyici değişsin. İkinci tartımı ve ölçümleri girin. İki nokta arasında doğrusal tahmin yapılır.');
  const pigment=pick(qc,'Değişen girdi',names),second=field(qc,'İkinci tartım (g)');
  const coords=['Hedef','Taslak','İkinci'].map(s=>fields(qc,['L*','a*','b*'].map(x=>s+' '+x)));
  const same=check(qc,'Aynı baz, toplam, cihaz ve koşullar');
  result(qc,'En yakın tartımı taslağa uygula',()=>{
   const a=values(),j=pigment.selectedIndex,total=val(batch)*1000;
   need(same.checked&&balanced(a)&&positive(total),'Ölçüm koşullarını ve toplamı doğrulayın.');
   const [reference,product,other]=coords.map(row=>row.map(val));
   adjust(a,locked(),b(),j,val(second)*100/total);
   const q=ChemDose.lab({reference,product,second:other,g:total*a[j]/100,base:total,total:true,confirmed:true,secondG:val(second)});
   apply(adjust(a,locked(),b(),j,q.target*100/total));
   return 'ΔE76 '+fmt(q.distance)+' → tahmini '+fmt(q.residual)+' · Yeni tartım '+fmt(q.target)+' g · fark '+fmt(q.delta)+' g. '+(q.boundary?'Aralık sınırı. Yeni ölçüm alın. ':'')+'Yeni numunede doğrulayın.';
  });
  const exp=section(box,'Deney planı ve sonuç hafızası');
  const j=pick(exp,'Faktör 1',names),k=pick(exp,'Faktör 2',names,Math.min(1,names.length-1));
  const delta=fields(exp,['Adım 1 · yüzde puan','Adım 2 · yüzde puan']);
  result(exp,'2 × 2 tarama ve iki merkez denemesi',()=>{
   need(balanced(values())&&entry.selectable&&!review().issues.length,'Önce uygun bir reçete ve geçerli denge seçin.');
   const tests=shuffled(design(values(),locked(),b(),j.selectedIndex,k.selectedIndex,...delta.map(val)));
   for(const test of tests)need(!audit(ChemRD,f,i,rows().map((r,h)=>({...r,pct:test[h]})),d.market||'TR',d.marketCategory||ChemRD.marketCategory(i)).issues.length,'Deneme faz veya pazar kontrolünden geçmedi.');
   return 'Satır sırası · '+rows().map(x=>x.name).join(' / ')+'\n'+tests.map((a,n)=>(n+1)+'. % '+a.map(fmt).join(' / ')).join('\n')+'\nSıra rastgele oluşturuldu. Aynı koşullarda ΔE, ayrışma ve akışı kaydedin.';
  });
  const series=field(exp,'Ölçüm serisi kodu (isteğe bağlı)');series.inputMode='text';series.maxLength=32;
  const de=field(exp,'Ölçülen ΔE76 (isteğe bağlı)');
  add(exp,'p','Aynı hedef, matris, lot, cihaz, proses ve ölçüm koşulu için ortak anonim kod kullanın. Değişen tek bileşen Faktör 1 ve dengeleyici olsun. Başarı, diğer kalite kontrollerinin de geçtiğini belirtir.');
  const confirmed=check(exp,'Seride ölçüm koşulları ve hedef aynı');
  result(exp,'Ölçümlerden sonraki denemeyi tasarla',()=>{
   need(confirmed.checked&&entry.selectable&&!review().issues.length,'Önce koşulları, faz uyumunu ve seri karşılaştırmasını doğrulayın.');
   const n=j.selectedIndex;
   const {best,other,mid,proposal}=nextTrial(history,snapshot(),n,b(),series.value.trim(),locked());
   const revised=rows().map((r,z)=>({...r,pct:proposal[z]}));
   const report=audit(ChemRD,f,i,revised,d.market||'TR',d.marketCategory||ChemRD.marketCategory(i));
   need(!report.issues.length,report.issues.join(' '));
   return 'En düşük ortalama ΔE76 '+fmt(best.de)+' · %'+fmt(best.p)+' seviyesinde. Komşu %'+fmt(other.p)+' için ΔE76 '+fmt(other.de)+'. Arayı ölçmek için '+revised[n].name+' %'+fmt(mid)+' deneyin.\n'+revised.map(r=>r.name+' '+fmt(val(batch)*r.pct/100)+' kg').join(' / ')+'\nYeni performans ölçülmedi. En iyi numuneyi de tekrarlayın.';
  });
  const outcome=pick(exp,'Gözlem',['Başarısız','Başarılı','İncelemede']);
  const note=field(exp,'Koşul, ölçüm, sorun ve sonraki adım');note.inputMode='text';note.maxLength=300;
  const list=make('div');
  function paintLog(){
   list.replaceChildren();
   for(const x of history.slice(0,8))add(list,'p',x.date+' · '+(x.series||'')+(valid(x.de)?' ΔE76 '+fmt(x.de):'')+' · '+x.outcome+' · '+x.note+' · '+fmt(x.batch)+' kg · '+x.items.map(t=>t.name+' %'+fmt(t.pct)).join(', '));
  }
  result(exp,'Gözlemi kaydet',()=>{
   review();need(note.value.trim(),'Ölçüm veya gözlem ekleyin.');
   need(!de.value.trim()||valid(val(de)),'ΔE76 negatif olamaz.');
   const x={...snapshot(),series:series.value.trim(),de:de.value.trim()?val(de):null,family,date:new Date().toLocaleDateString('tr-TR'),outcome:outcome.selectedOptions[0].text,note:note.value.trim()};
   localStorage.setItem(logKey,JSON.stringify([x,...read(logKey)].slice(0,150)));history.unshift(x);paintLog();return 'Cihaza kaydedildi. Benzer reçetelerde son başarısızlık hatırlatılır.';
  });
  exp.append(list);paintLog();
 }
 function local(key,def){try{return JSON.parse(localStorage.getItem(key))??def}catch{return def}}
 function save(key,data){try{localStorage.setItem(key,JSON.stringify(data))}catch{throw Error('Tarayıcı kaydı başarısız. Boş alanı ve saklama iznini kontrol edin.')}}
 const machines=['Karıştırma kazanı','Homojenizatör','Basket mill','Kolon','Evaporatör','Sprey kurutucu','Filtre','Santrifüj','Solvent geri kazanımı'];
 function station(f){
  if(f.column)return 3;
  if(f.powderPlan||f.targetPhase==='powder')return 5;
  return ['w_o','o_w'].includes(f.targetPhase)?1:0;
 }
 function utilities(p,kg=100,idx=0){
  const box=section(p,'Sorun çöz · Paçal · Fabrika profili');
  add(box,'strong','Ön teşhis');
  const query=add(box,'input');query.placeholder='Örn. Emülsiyon ayrıştı';query.setAttribute('aria-label','Gözlenen sorun');
  const answer=add(box,'div');answer.setAttribute('aria-live','polite');
  query.oninput=()=>{
   answer.replaceChildren();mixResult.textContent='';if(!query.value.trim())return;
   const safety=root.ChemAdviser?.diagnose(query.value);
   if(safety?.hold){add(answer,'p',safety.notice);return}
   const hits=diagnose(query.value);
   if(!hits.length)add(answer,'p','Eşleşme yok. Çökelti, verim, renk, yapışma, parlaklık, ayrışma veya topaklanma deneyin.');
   for(const [title,why,trial] of hits){add(answer,'strong',title);add(answer,'p',why+' '+trial)}
  };
  const mix=section(box,'İki lotla hedef güce ulaş');
  add(mix,'p','Bu tasarım aracı yalnız onaylı stoklar içindir. Spesifikasyon dışındaki partiler için Parti düzeltme bölümünü açın.');
  const [a,b,t,m]=['Lot A gücü','Lot B gücü','Hedef güç','Toplam kg'].map((s,j)=>field(mix,s,j===3?kg:null));
  const confirmed=check(mix,'İki lot da kullanım için uygun. Pigment, matris, yöntem ve doğrusal güç ölçeği aynı.');
  const mixResult=result(mix,'Paçalı hesapla',()=>{
   need(!root.ChemAdviser?.diagnose(query.value).hold,'Güvenlik şüphesi. Partiyi ayırın.');
   need(confirmed.checked,'Ölçüm bazını kontrol edin.');
   const [x,y]=standardize(val(m),val(a),val(b),val(t));
   return 'A '+fmt(x)+' kg + B '+fmt(y)+' kg. Ton, KM ve stabiliteyi ayrıca ölç. L*a*b* için kullanma.';
  });
  const profile=section(box,'Ekipman sınırlarını kaydet');
  add(profile,'p','Bu tarayıcıda saklanır. Parti kapasitesi kg, sürekli hatta seçilen akış kg/saat. Seçilen ekipmana giren gerçek kütleyi kullan.');
  const machine=pick(profile,'Ekipman',machines,idx);
  const [limit,flow,load]=['Azami kg / parti','Akış kg/saat','İşlenecek kg'].map((s,j)=>field(profile,s,j===2?kg:null));
  const key=()=>'rdPlant1.'+machine.selectedIndex;
  const fill=()=>{const x=local(key(),{});limit.value=x.limit??'';flow.value=x.flow??''};fill();machine.onchange=fill;
  result(profile,'Kaydet ve kapasiteyi kontrol et',()=>{
   const cap=limit.value.trim()?val(limit):null,v=flow.value.trim()?val(flow):null,w=val(load);
   need((cap!=null||v!=null)&&[cap,v,w].every(n=>n===null||positive(n)),'Pozitif kapasite veya akış ve kütle girin.');
   save(key(),{limit:cap,flow:v});
   return [cap?'En az '+capacity(w,cap)+' parti':'',v?'Teorik akış süresi '+fmt(w/v)+' saat':'','Hazırlık ve bekleme hariç.'].join(' ');
  });
 }
 function sameFamily(a,b){
  if(a===b)return true;
  try{
   const canonical=value=>{const parts=JSON.parse(value);if(parts.length!==7||!Array.isArray(parts[6]))throw Error();parts[6].sort();return JSON.stringify(parts)};
   return canonical(a)===canonical(b);
  }catch{return false}
 }
 function familyOf(i,f){return JSON.stringify([i.target,i.app,i.color,i.raw,f.targetPhase,f.kind,f.rows.map(x=>x.name)])}
 function decision(p,d,f,stage){
  extra(p,d,f,stage);workshop(p,d,f,stage);
  const kg=d.brief.basisKg||100,i=d.brief.intent||{},family=familyOf(i,f);
  if(stage===2){
   const idx=station(f),plant=local('rdPlant1.'+idx,{});
   if(positive(plant.limit)){
    const mass=f.column?kg*f.column.raw/100:kg;
    add(p,'p','Kapasite ön kontrolü · '+machines[idx]+' · '+fmt(mass)+' kg '+(f.column?'yatak hammaddesi':'giriş varsayımı')+' · en az '+capacity(mass,plant.limit)+' parti. Gerçek kademe yükünü doğrula.');
   }
   utilities(p,f.column?kg*f.column.raw/100:kg,idx);
  }
  if(stage===4&&f.applicationDose){
   const pilot=section(p,'Otomatik doz taraması · kontrol ve tekrar');
   add(pilot,'p','Son ürün kütlesi sabit. Aralık pilot önerisidir. Önce mevzuat ve kullanım sınırlarını doğrula.');
   const size=field(pilot,'Her numune g',100);
   result(pilot,'Beş numune hazırla',()=>dosePlan(f.applicationDose,val(size)).map((x,n)=>
    (n+1)+'. %'+fmt(x.percent)+' · '+fmt(x.pigment)+' g preparat + '+fmt(x.base)+' g baz').join('\n')+'\nAynı ışık ve koşulda ΔE, ton ve stabiliteyi karşılaştır. Başlangıç dozunu iki kez ölç.');
  }
  if(stage===6){
   const box=section(p,'Net maliyet · verim ve ton başına kullanım');
   add(box,'p','Tek para birimi kullan. Geri kazanımı girdi fiyatından düşüldüyse tekrar sayma. Eksik kaleme yalnız gerçekten yoksa 0 gir.');
   const g=grid(box);
   const e=['Gerçek net çıkış kg','Toplam hammadde tutarı','Enerji kWh','Birim enerji fiyatı','Diğer giderler','Geri kazanım kredisi','Ölçülen güç (isteğe bağlı)','Nihai doz % (isteğe bağlı)'].map(s=>field(g,s));
   result(box,'Net maliyeti hesapla',()=>{
    need((!e[6].value.trim()||positive(val(e[6])))&&(!e[7].value.trim()||positive(val(e[7]))&&val(e[7])<=100),'Güç veya yüzde doz geçersiz.');
    const x=costsFor(kg,...e.map(val));
    return ['Kütle verimi %'+fmt(x.yieldPct),'Toplam '+fmt(x.total),'Net kg başına '+fmt(x.unit),x.perPower!=null?'kg başına bir güç birimi '+fmt(x.perPower):'',x.ton!=null?'Müşteri tonuna '+fmt(x.ton):''].filter(Boolean).join(' · ');
   });
  }
  if(![0,3,6].includes(stage))return;
  const key='rdObservations1',read=()=>{const a=local(key,[]);return Array.isArray(a)?a.filter(x=>x?.family):[]};
  const history=add(p,'div');
  function paint(){
   const pastTrials=local('chemTrialHistory3',[]);
   const trials=Array.isArray(pastTrials)?pastTrials.filter(x=>sameFamily(x?.family,family)&&['Başarılı','Başarısız'].includes(x.outcome)).map(x=>({...x,ok:x.outcome==='Başarılı'})):[];
   const a=[...read().filter(x=>sameFamily(x.family,family)),...trials];
   history.replaceChildren();
   if(a.length){
    const good=a.filter(x=>x.ok).length;
    add(history,'strong','Benzer girdiler · '+good+' başarılı / '+(a.length-good)+' başarısız kayıt · oran ve lot farklı olabilir');
    const counts=new Map();
    for(const x of a.filter(x=>!x.ok))for(const [name] of diagnose(String(x.note)))counts.set(name,(counts.get(name)||0)+1);
    for(const [name,n] of counts)if(n>=2)add(history,'p','Tekrarlayan sapma · '+name+' ('+n+' kayıt). Aynı koşulları tekrarlamadan önce kontrol numunesiyle nedeni ayır.');
    add(history,'p','Kayıt örneği · '+a[0].note);
    const problem=a.find(x=>!x.ok);
    if(problem)for(const [name,why,plan] of diagnose(String(problem.note)))add(history,'p','Önceki sapma · '+name+' · '+why+' '+plan);
   }
  }
  paint();
  if(stage===0)return;
  const book=section(p,'Deneme sonucunu kaydet · cihaz hafızası');
  const status=pick(book,'Sonuç',['Seçin','Başarılı','Başarısız']);
  const tag=pick(book,'Gözlem türü',['Genel','Çökelti','Ton sapması','Isıda renk kaybı','Faz ayrışması','Müşteri kabulü','Müşteri reddi','Topaklanma']);
  const note=add(book,'textarea');note.placeholder='Lot, ölçüm, koşul ve gözlem';note.maxLength=400;note.setAttribute('aria-label','Pilot gözlemi');
  const past=section(book,'Son denemeler');
  function list(){
   past.replaceChildren();
   for(const r of read().filter(x=>sameFamily(x.family,family)).slice(0,15))add(past,'p',[r.date,r.title,r.kg+' kg',r.ok?'Başarılı':'Başarısız',r.note,r.formula].join(' · '));
  }
  list();
  result(book,'Pilot sonucunu sakla',()=>{
   need(status.selectedIndex&&note.value.trim(),'Sonuç ve gözlem gerekli.');
   save(key,[{family,date:new Date().toLocaleDateString('tr-TR'),title:f.title,kg,formula:f.rows.map(x=>x.name+' %'+x.pct).join(', '),ok:status.selectedIndex===1,note:tag.selectedOptions[0].text+' · '+note.value.trim()},...read()].slice(0,150));
   note.value='';status.selectedIndex=0;paint();list();return 'Bu cihazda kaydedildi. Benzer girdilerde hatırlatılır.';
  });
  const refs=(d.evidence?.sources||[]).filter(s=>s.id&&['retrieved','fetched'].includes(s.liveStatus));
  const evidence=section(p,'Kaynaktan doğrulama deneyi oluştur');
  const matched=(d.report.sourceNotes||[]).filter(n=>refs.some(s=>s.id===n.id)&&n.note);
  if(!matched.length)add(evidence,'p','Eşleşen çevrimiçi kaynak notu yok. Araştırma bölümünde kaynağın kapsamını kontrol et.');
  for(const n of matched){
   const src=refs.find(s=>s.id===n.id);
   add(evidence,'strong',src.title);add(evidence,'p',n.note);
   const variable=pick(evidence,'Tek değişken',f.rows.map(x=>x.name));
   const change=field(evidence,'Pilot değişimi ve dengeleme yöntemi');change.inputMode='text';change.maxLength=100;
   result(evidence,'Kontrollü karşılaştırma yaz',()=>{
    need(change.value.trim(),'Değişikliği ve %100 dengeyi belirtin.');
    return src.id+' · '+f.title+' · A mevcut reçete. B '+variable.selectedOptions[0].text+' için '+change.value.trim()+'. Aynı lot ve prosesle karşılaştır. İzle · '+(f.quality||[]).map(x=>x.test).join(', ')+'. Kaynak kapsamı, faz, mevzuat ve denge doğrulanmadan uygulama.';
   });
  }
 }
 function lessons(d,f){
  const family=familyOf(d.brief.intent||{},f);
  const topics=new Set();
  for(const key of ['rdObservations1','chemTrialHistory3']){
   const logs=local(key,[]);
   if(Array.isArray(logs))for(const x of logs){
    if(x?.family!==family||!(x.ok===false||x.outcome==='Başarısız'))continue;
    for(const [topic] of diagnose(String(x.note)))topics.add(topic);
   }
  }
  return [...topics];
 }
 root.PilotLab={review,prioritize,historyFor,lessons,mount,compare,utilities,decision};
})(globalThis);
