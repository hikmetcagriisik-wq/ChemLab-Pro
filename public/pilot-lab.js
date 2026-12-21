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
 const api={nextTrial,guidance,adjust,blend,lot,economics,mass,mixer,design,audit,balanced};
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
  const mode=pick(box,'Öncelik',['Teknik uyum','Ekonomik · ton başına','Stok formu','E kodsuz hedef','Stabilite riskleri','Farklı teknolojiler','Düşük doz']);
  add(box,'p','Yalnız eşdeğer renk ve performansta fiyatları karşılaştırın. Boş fiyat veya doz sıralamada sona gider. Stok formu fiziksel stok miktarını göstermez.');
  const entries=ranked.map(({f,status,selectable,codes,why},j)=>{
   const r=section(box,(j+1)+'. '+f.title);
   const g=grid(r),price=field(g,'Fiyat / kg'),dose=field(g,'Son üründe %');
   const match=f.rows.filter(x=>ChemRD.stockCandidates(x).some(t=>t.fit==='candidate')).length;
   return {f,status,selectable,codes,why,j,price,dose,match};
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
    seen.add(key);return {...e,cost,order};
   });
   data.sort((a,b)=>Number(b.selectable)-Number(a.selectable)||a.order-b.order||a.j-b.j);
   for(const e of data){
    add(list,'strong','#'+(e.j+1)+' · '+e.f.title+' · '+e.status);
    add(list,'p',[e.codes,e.match+'/'+e.f.rows.length+' form eşleşmesi',Number.isFinite(e.cost)?fmt(e.cost)+' / ton':'Maliyet bekleniyor',n===4?[e.why,...(e.f.risks||[]),...(e.f.disadvantages||[])].join(' '):''].filter(Boolean).join(' · '));
   }
  }
  box.oninput=paint;paint();
 }
 function mount(parent,d,f,scale,entry){
  if(!f.rows?.length||!balanced(f.rows.map(x=>x.pct)))return;
  const box=section(parent,'Pilot laboratuvarı · düzenle, denetle ve optimize et');
  const i=d.brief.intent||{},family=JSON.stringify([i.target,i.app,i.color,i.raw,f.targetPhase,f.kind,f.rows.map(x=>x.name)]);
  const key='chemTrial3:'+JSON.stringify([d.projectId,family,f.rows.map(x=>x.pct)]);
  const logKey='chemTrialHistory3';
  function read(k){try{const a=JSON.parse(localStorage.getItem(k));return Array.isArray(a)?a:[]}catch{return []}}
  const history=read(logKey).filter(x=>x?.family===family);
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
  const power=section(box,'Renk gücü · lot düzeltme ve ekonomik paçal');
  add(power,'p','Aynı pigment, ölçüm yöntemi, pH, dalga boyu ve doğrusal yanıt gerekir. Dengeleyici renksiz olmalı. İkame sonrası payı ayrıca doğrulayın.');
  const confirmPower=check(power,'Ölçümler karşılaştırılabilir ve taşıyıcı uyumlu');
  const A=pick(power,'Lot / düşük güçlü A',names),B=pick(power,'Yüksek güçlü B',names,Math.min(1,names.length-1));
  const fields=(p,t)=>{const g=grid(p);return t.map(x=>field(g,x))};
  const [oldP,newP]=fields(power,['A gücü','Yeni lot gücü']);
  result(power,'Lot değişimini taslağa uygula',()=>{
   need(confirmPower.checked,'Koşulları doğrulayın.');const j=A.selectedIndex,a=values();
   const next=adjust(a,locked(),b(),j,lot(a[j],val(oldP),val(newP)));apply(next);
   return 'Yeni pay %'+fmt(next[j])+' · Fark '+fmt(next[j]-a[j])+' puan. Diğer pigmentler sabit.';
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
   const tests=design(values(),locked(),b(),j.selectedIndex,k.selectedIndex,...delta.map(val));
   return 'Satır sırası · '+rows().map(x=>x.name).join(' / ')+'\n'+tests.map((a,n)=>(n+1)+'. % '+a.map(fmt).join(' / ')).join('\n')+'\nDeneme sırasını rastgeleleştirin. Aynı koşullarda ΔE, ayrışma ve akışı kaydedin.';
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
 root.PilotLab={mount,compare};
})(globalThis);
