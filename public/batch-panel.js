(function(root){
 'use strict';
 const api=root.BatchReview;
 if(!api||!root.ProcessCurve)return;
 const fmt=n=>Number.isFinite(n)?n.toLocaleString('tr-TR',{maximumSignificantDigits:7}):'—';
 const need=(v,msg)=>{if(!v)throw Error(msg)};
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const names={strength:'Renk gücü',brix:'Brix',ph:'pH',tone:'ΔE00'};
 const units={CU:'CU','E1%':'E1%',A:'A','Yöntem birimi':'Yöntem birimi'};
 const statuses={inside:'Ölçüm aralık içinde',overlap:'Sınırla örtüşüyor · tekrar gerekli',outside:'Sınır dışında · inceleme gerekli'};
 const limits={ph:'pH',brix:'°Bx',tone:'ΔE00'};
 const message={
  strength:'Yalnız aynı bazda doğrusal yanıt veren homojen ürün. Uygun renksiz baz için gücü ve payını sıfır girin. Ton ve pH ayrıca ölçülür.',
  joint:'Güç ve görünür Brix için kütleyle doğrusal davranış bu karışımda ayrı ayrı doğrulanmış olmalı. Denge sonrası ikisini de ölçün.',
  brix:'Yalnız su değişimi ve sabit sakkaroz eşdeğeri varsayılır. Sulu ekstraktta °Bx toplam kuru maddeyi göstermez.',
  ph:'Aynı numune ve stokta ölçülmüş titrasyon gerekir. pH değerlerinin aritmetik ortalaması alınmaz. Güvenlik açısından kritik pH sapmalarında kullanmayın.',
  tone:'Yalnız CIELAB ölçümleri. Işık kaynağı, gözlemci, geometri ve numune hazırlığı aynı olmalı. Hunter Lab değerlerini buraya girmeyin.'};
 const invalidate=()=>document.querySelectorAll('[data-batch-review]').forEach(n=>n.dispatchEvent(new Event('batch-stale')));
 root.addEventListener('storage',e=>{if(!e.key||['chemlab.factory.v1','chemlab_active_rd_v2'].includes(e.key))invalidate()});
 root.addEventListener('chemlab-trials',invalidate);
 const channel=typeof BroadcastChannel==='function'?new BroadcastChannel('chemlab-batch-revision'):null;
 if(channel)channel.onmessage=invalidate;
 root.addEventListener('chemlab-quality-update',()=>{invalidate();channel?.postMessage('changed')});
 let db;
 function mount(box,d,f,{add,section,field,read,write,capacity,resolution,isCurrent}){
  const scope=JSON.stringify([f.title,root.PilotReview.identity(d,f)]);
  const panel=section(box,'Parti düzeltme ve paçal');
  panel.dataset.batchReview='1';panel.classList.add('batchReview');
  const grid=parent=>add(parent,'div',null,'batchGrid');
  const note=(p,t,cls)=>add(p,'p',t,cls);
  const text=(p,title)=>{
   const e=add(add(p,'label',title),'input');e.maxLength=64;e.autocomplete='off';return e;
  };
  const options=(e,items)=>{e.replaceChildren();for(const [key,name] of items)add(e,'option',name).value=key};
  const select=(p,title,items)=>{
   const e=add(add(p,'label',title),'select');e.setAttribute('aria-label',title);
   options(e,Object.entries(items));return e;
  };
  const check=(p,title)=>{
   const node=add(p,'label',null,'batchCheck'),e=add(node,'input');e.type='checkbox';add(node,'span',title);return e;
  };
  const button=(p,title,fn,main=false)=>{
   const b=add(p,'button',title,main?'btn batchPrimary':'btn');b.type='button';
   b.onclick=async()=>{
    if(b.disabled||!b.isConnected)return;
    b.disabled=true;
    try{await fn()}catch(e){
     if(panel.isConnected)notice.textContent=e instanceof SyntaxError?'Defter okunamadı. Önce yedeği doğrulayın.':e.message;
    }finally{b.disabled=false}
   };
   return b;
  };
  const lab=(p,label)=>{
   const row=grid(p);
   const inputs=['L*','a*','b*'].map(t=>field(row,label+' '+t));
   return ()=>inputs.map(x=>x());
  };
  const controls=add(panel,'div'),nav=grid(controls);
  const mode=select(nav,'İnceleme türü',api.modes);
  const risk=select(nav,'Sapma sınıfı',{'':'Önce sınıflandırın',analytical:'Yalnız analitik sapma',safety:'Güvenlik veya bulaşma',legal:'Mevzuat veya alerjen',unknown:'Neden belirsiz',stability:'Stabilite veya faz sorunu'});
  const warning=note(controls,''),entry=add(controls,'div');
  entry.hidden=true;
  const form=section(entry,'1 · Ölçüm ve hedefler');form.open=true;
  const hints=note(form,''),fields=add(form,'div');
  const consent=section(entry,'2 · Kalite kontrolü');consent.open=true;
  note(consent,'Tüm girdiler için geçerlidir. Yerel proje kayıtları lot koduyla taranır. Bu tarama tesisin kalite kayıtlarının tamamını görmeyebilir.');
  const checks=Object.fromEntries(Object.entries(api.gates).map(([k,v])=>[k,check(consent,v)]));
  const permit=text(consent,'Yazılı değerlendirme kodu');
  const history=section(panel,'Kayıtlı incelemeler'),items=add(history,'div');
  const notice=note(panel,'','batchAlert');notice.setAttribute('role','alert');
  const output=add(panel,'div',null,'batchOutput');output.setAttribute('aria-live','polite');
  let serial=0,readInput,requestRun,optionsForRun,formStarted=false;
  function clear(){
   serial++;output.replaceChildren();notice.textContent='';
  }
  function uncheck(){for(const node of Object.values(checks))node.checked=false}
  function stale(){
   if(output.childElementCount||formStarted){
    clear();uncheck();notice.textContent='Çalışma veya kalite kayıtları değişti. Yeniden inceleyin.';
   }
   if(panel.open)reload();
  }
  panel.addEventListener('batch-stale',stale);
  box.addEventListener('process-restored',stale);
  controls.addEventListener('input',e=>{
   clear();if(form.contains(e.target)){formStarted=true;uncheck()}
  });
  function classify(){
   clear();uncheck();entry.hidden=risk.value!=='analytical';
   warning.className=entry.hidden&&risk.value?'batchAlert':'';
   warning.textContent=!risk.value?'Önce partiyi ayırın. Gıda güvenliği veya mevzuat şüphesinde düzeltme yapmayın.':
    entry.hidden?api.hold+(risk.value==='stability'?' Faz ayrılması, oksidasyon ve ambalajı ayrı inceleyin. Referansla aynı yöntem ve tarihlerde karşılaştırın.':''):
    'Yalnız laboratuvar taslağı. Ticari veriler ve ölçümler bu tarayıcıda kalır.';
  }
  risk.onchange=classify;
  function rebuild(){
   clear();uncheck();fields.replaceChildren();form.open=consent.open=true;
   const type=mode.value,dims=api.dimensions(type),blend=dims[0]==='strength';
   hints.textContent=message[type];formStarted=false;
   const selectors=[];
   function runSelect(parent,label){
    const pick=select(parent,label,{'':'Manuel giriş'});
    selectors.push(pick);return pick;
   }
   optionsForRun=()=>{
    const runs=root.ProcessCurve.merge(read().processRuns).filter(r=>r.closed&&r.scope===scope&&r.metric===dims[0]&&
     (type!=='joint'||r.points.at(-1)[2]!==null)).sort((a,b)=>b.start-a.start);
    for(const pick of selectors){
     const existing=pick.value;
     options(pick,[['','Manuel giriş'],...runs.map(r=>[root.ProcessCurve.id(r),r.batch+' · '+r.equipment+' · '+new Date(r.start).toLocaleDateString('tr-TR')])]);
     if(existing){pick.value=existing;if(!pick.value)pick.onchange()}
    }
   };
   const pick=runSelect(fields,'Kapalı partiden al'),common=grid(fields);
   const id=text(common,'Kaynak lot'),method=text(common,'Ölçüm yöntemi'),unit=blend?select(common,'Güç birimi',units):null;
   const net=field(common,'Ölçülen net kg'),cap=field(common,'Azami kütle kg',capacity.input.value),pilot=field(common,'Başlangıç numunesi g');
   note(fields,'Net ürün kütlesini tartın. Şarj miktarı aktarılmaz. ± alanlarına aynı birimde ölçüm payını girin. Bilinmeyeni sıfır saymayın.');
   const values=[],targets=[],stocks=[];
   let detail=()=>null;
   function connect(pick,lot,getters,main){
    pick.onchange=()=>{
     clear();uncheck();formStarted=true;
     const run=root.ProcessCurve.merge(read().processRuns).find(r=>root.ProcessCurve.id(r)===pick.value);
     const s=run?api.source(run,type):null;
     lot.value=s?.lot||'';lot.readOnly=!!s;
     getters.forEach(([value,u],i)=>{
      value.input.value=s?.values[i]??'';value.input.readOnly=!!s;u.input.value='';
     });
     if(main){
      method.value=s?.method||'';method.readOnly=!!s;net.input.value='';
      if(unit){unit.value=s?.unit||'CU';unit.disabled=!!s}
     }
    };
   }
   if(type==='tone'){
    const ref=lab(fields,'Referans'),measured=lab(fields,'Parti');
    const g=grid(fields),err=field(g,'ΔE00 ±'),limit=field(g,'ΔE00 üst sınır');
    targets.push(()=>[0,0,limit()]);values.push([()=>api.delta(ref(),measured()),err]);
    detail=()=>({reference:ref(),current:measured()});pick.parentElement.hidden=true;
   }else{
    for(const [j,dim] of dims.entries()){
     const g=grid(fields),name=names[dim];
     const measured=field(g,'Parti '+name),err=field(g,name+' ±');
     values.push([measured,err]);
     const limits=['alt','hedef','üst'].map(k=>field(g,name+' '+k));
     targets.push(()=>limits.map(read=>read()));
    }
    connect(pick,id,values,true);
   }
   if(blend){
    const step=field(common,'Pilot terazisi adımı g',resolution.input.value);
    detail=()=>step()===null?null:{step:step()};
    add(fields,'strong','Uygun stoklar');
    note(fields,'Aynı ölçüm yöntemini ve birimi kullanın. Kullanılabilir miktarı girin. Fiyat verilmezse maliyet kıyası yapılmaz.');
    const holder=add(fields,'div');
    const addStock=()=>{
     clear();uncheck();need(stocks.length<4,'En çok dört stok eklenebilir.');
     const block=add(holder,'div',null,'batchStock');
     const source=runSelect(block,'Stok partisinden al'),g=grid(block);
     const lot=text(g,'Stok lotu'),mass=field(g,'Kullanılabilir kg'),price=field(g,'Fiyat TL/kg');
     const data=dims.map(dim=>[field(g,'Stok '+names[dim]),field(g,'Stok '+names[dim]+' ±')]);
     const ok=check(block,'Stok, bu pilot için uygun ve aynı ölçüm bazında.');
     connect(source,lot,data,false);
     block.addEventListener('input',e=>{if(e.target!==ok)ok.checked=false});
     const reader=()=>({lot:lot.value.trim(),kg:mass(),price:price(),run:source.value||null,approved:ok.checked,values:data.map(row=>row.map(get=>get()))});
     stocks.push(reader);
     button(block,'Stoku çıkar',()=>{
      stocks.splice(stocks.indexOf(reader),1);selectors.splice(selectors.indexOf(source),1);block.remove();clear();uncheck();
     });
     optionsForRun();
    };
    addStock();button(fields,'Stok ekle',addStock);
   }
   if(type==='brix'){
    const g=grid(fields),basis=select(g,'Sulu ürün',{'':'Seçin',sucrose:'Yalnız sakkaroz ve su',extract:'Sulu ekstrakt · görünür °Bx'}),water=text(g,'İlave su lotu');
    note(fields,'20 °C referansını doğrulayın. Su uzaklaştırılacaksa ilave su lotunu boş bırakın.');
    detail=()=>({basis:basis.value,water:water.value.trim()||null});
   }
   if(type==='ph'){
    const g=grid(fields),kind=select(g,'Titrasyon yönü',{'':'Seçin',acid:'Asit',base:'Baz'}),stock=text(g,'Titrasyon stok lotu'),assay=field(g,'Stok saflığı %');
    const rows=add(add(fields,'label','Kümülatif stok g ve pH'),'textarea');rows.maxLength=4000;rows.rows=4;
    note(fields,'Her satırda gram ve pH arasına noktalı virgül koyun. İlk satır sıfır ilave ve başlangıç pH. Aynı numunede en az üç ölçüm gerekir.');
    detail=()=>({type:kind.value,stock:stock.value.trim(),assay:assay(),points:rows.value.trim()});
   }
   optionsForRun();
   requestRun=id=>{pick.value=id;need(pick.value,'Kapalı parti bulunamadı.');pick.onchange()};
   readInput=()=>{
    const classification=risk.value,flags=Object.fromEntries(Object.entries(checks).map(([k,c])=>[k,c.checked]));
    api.screen(classification,flags);
    return {classification,checks:flags,mode:type,lot:id.value.trim(),method:method.value.trim(),permit:permit.value.trim(),
     run:pick.value||null,kg:net(),pilot:pilot(),capacity:cap(),unit:unit?.value||limits[type],
     values:values.map(row=>row.map(get=>get())),targets:targets.map(get=>get()),stocks:stocks.map(get=>get()),detail:detail()};
   };
  }
  mode.onchange=()=>{try{rebuild()}catch{notice.textContent='Proses kayıtları açılamadı. Tesis yedeğini kontrol edin.'}};
  const sameContext=()=>panel.isConnected&&!panel.closest('[hidden]')&&isCurrent();
  function inspect(input,book,list){
   const hold=root.PilotReview.hold(d,f,input.kg);
   need(!hold,hold);
   for(const item of [input,...input.stocks]){
    const run=item.run&&book.processRuns?.find(r=>root.ProcessCurve.id(r)===item.run);
    if(run){const risk=root.PilotReview.hold(d,f,run.kg);need(!risk,risk)}
   }
   return api.evaluate(input,scope,book.processRuns,list);
  }
  async function quality(){
   db??=root.ChemProjects.repository(root.indexedDB);
   return db.all();
  }
  async function review(input,saved){
   clear();const ticket=serial;
   const list=await quality();if(serial!==ticket)return;
   need(sameContext(),'Etkin talep değişti. Reçeteyi yeniden açın.');
   const book=read(),result=inspect(input,book,list);
   if(saved)need(same(saved.versions,result.trace.versions),'Kalite projesi değişti. Yeni bir inceleme hazırlayın.');
   if(!result.options.length){notice.textContent=result.reason;return}
   const frozen=JSON.stringify(book);
   let selected=saved?.choice??0;
   const commit=async row=>{
    if(!confirm(saved?'Yeni numune ölçümü deftere eklensin mi?':'Yalnız laboratuvar taslağı olarak kaydedilsin mi?'))return;
    const latest=await quality();
    need(sameContext()&&serial===ticket&&frozen===JSON.stringify(read()),'Defter veya çalışma değişti. Yeniden inceleyin.');
    const verified=inspect(input,book,latest);
    need(same(verified,result),'İnceleme dayanağı değişti. Tekrar hesaplayın.');
    const next=api.merge(book.processRuns||[],book.batchReviews,[row]);
    write({...book,batchReviews:next});
    clear();reload();history.open=true;uncheck();
    notice.textContent=saved?'Tekrar ölçümü kaydedildi. Kalite kararı bekleniyor.':'Taslak saklandı. Parti ve stok kayıtları değiştirilmedi.';
    history.scrollIntoView({block:'nearest'});
   };
   const head=add(output,'div',null,'batchHead');
   add(head,'strong',input.lot+' · '+api.modes[input.mode]);
   note(head,'Laboratuvar taslağı · '+input.method+' · '+fmt(input.kg)+' kg · '+fmt(input.pilot)+' g başlangıç');
   const summary=section(output,'Ölçümler ve kayıt eşleşmesi');
   note(summary,'Yazılı değerlendirme · '+input.permit+' · Eşleşen lot '+result.trace.matched+' / '+api.lots(input).length+' · Bağlı girdi '+result.trace.upstream);
   if(result.trace.matched<api.lots(input).length)note(head,'Bazı lotlar yerel projelerde yok. Harici kalite kayıtlarını kontrol edin.','batchAlert');
   const dims=api.dimensions(input.mode),unit=j=>j===0?input.unit:'°Bx';
   for(const [i,t] of input.targets.entries())note(summary,names[dims[i]]+' · '+fmt(input.values[i][0])+' ± '+fmt(input.values[i][1])+' '+unit(i)+' · Aralık '+fmt(t[0])+'–'+fmt(t[2])+' · Hedef '+fmt(t[1]));
   for(const s of input.stocks)note(summary,s.lot+' · '+fmt(s.kg)+' kg mevcut · '+s.values.map(([v,u],j)=>fmt(v)+' ± '+fmt(u)+' '+unit(j)).join(' · '));
   if(input.mode==='ph')note(summary,'Stok '+input.detail.stock+' · %'+fmt(input.detail.assay)+' · '+input.detail.points.split('\n').join(' / '));
   if(input.mode==='brix')note(summary,input.detail.water?'İlave su lotu · '+input.detail.water:'Su uzaklaştırma');
   const alternatives=add(output,'div',null,'batchNav'),detail=add(output,'div');
   const describe=()=>{
    detail.replaceChildren();const r=result.options[selected];
    add(detail,'strong',r.label);
    if(r.amounts){
     const rows=add(detail,'div',null,'batchSteps');
     note(rows,fmt(input.pilot)+' g · '+input.lot+' başlangıç numunesi');
     r.pilot.forEach((v,j)=>{if(v>0)note(rows,'+ '+fmt(v)+' g · '+input.stocks[j].lot)});
     add(rows,'strong','Toplam '+fmt(input.pilot+r.pilot.reduce((a,b)=>a+b,0))+' g');
     if(r.realized){
      note(detail,'Tartım adımı '+fmt(input.detail.step)+' g · Her tartım için ± yarım adım ve giriş ölçümlerinin payı birlikte tarandı.');
      r.ideal.forEach((v,i)=>{if(Math.abs(v-r.pilot[i])>1e-10)note(detail,input.stocks[i].lot+' · İdeal '+fmt(v)+' g → tartım '+fmt(r.pilot[i])+' g')});
      r.realized.forEach(({nominal,min,max},j)=>note(detail,'Tartım sonrası tahmini '+names[dims[j]]+' · '+fmt(nominal)+' '+unit(j)+' · '+fmt(min)+'–'+fmt(max)));
     }else note(detail,'Terazi adımı girilmedi. Gram değerleri kuramsal. Tartılabilirliği doğrulayın.','batchAlert');
     if(result.rejected)note(detail,'Terazi denetimini geçmeyen seçenekler elendi.');
     if(r.cost!==null)note(detail,'Ek stok bedeli · '+fmt(r.cost)+' TL (teorik kütle için)');
     else note(detail,'Eksik fiyat · ek bedel karşılaştırılmadı.');
     const mass=section(detail,'Kuramsal kütle dengesi');
     note(mass,fmt(input.kg)+' kg başlangıç + '+fmt(r.added)+' kg ilave → '+fmt(r.total)+' kg. Kapasite '+fmt(input.capacity)+' kg.');
     r.amounts.forEach((v,i)=>{if(v>0)note(mass,input.stocks[i].lot+' · '+fmt(v)+' kg · kalan '+fmt(input.stocks[i].kg-v)+' kg')});
     note(mass,'Her özellikte toplam kütle × hedef = başlangıç yükü + eklenen özellik yükü. Laboratuvar tartımı ayrı değerlendirilir. Stok ayrılmadı.');
    }else if(input.mode==='brix'){
     note(detail,(r.change>0?'Su ilavesi ':'Uzaklaşan su ')+fmt(Math.abs(r.pilotChange))+' g · Numune sonu '+fmt(input.pilot+r.pilotChange)+' g');
     note(detail,'Teorik son kütle '+fmt(r.total)+' kg. Katı kaybı, köpük ve ısı etkisini ayrıca inceleyin.');
    }else if(input.mode==='ph'){
     note(detail,(r.exact?'Eğrideki nokta':'Eğri içinde ara değer')+' · '+fmt(r.pilotStock)+' g aynı stok · pH aralığı '+r.interval.map(n=>fmt(n)).join('–'));
     note(detail,'Yalnız ölçülen numune için. Partiye ölçeklenmez. Yeniden titrasyon ve yetkili incelemesi gerekir.');
    }else{
     note(detail,'ΔE00 '+fmt(r.distance)+' · Referans eksi numune · '+r.offset.map((v,i)=>['ΔL*','Δa*','Δb*'][i]+' '+fmt(v)).join(' · '));
     note(detail,'Doz üretilemez. Renk danışmanında ayrı denemeler hazırlayın ve aynı koşullarda yeni CIELAB ölçümü kaydedin.');
    }
    if(r.metrics){
     r.metrics.forEach(([v,u],i)=>note(detail,'Teorik '+names[dims[i]]+' · '+fmt(v)+' ± '+fmt(u)+' '+unit(i)));
     note(detail,'Teorik ± payı giriş ölçümlerinden gelir. Cihazın tam belirsizliği, kimyasal etkileşim ve proses kaybı dahil değildir.');
    }
    note(detail,'Kontrol numunesini ayırın. Tonu, gücü, pH ve stabiliteyi uygun yöntemle tekrar ölçün. Parti, kalite incelemesi tamamlanana kadar ayrı tutulur.');
    Array.from(alternatives.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===selected)));
   };
   if(!saved&&result.options.length>1)result.options.forEach((opt,i)=>button(alternatives,opt.label,()=>{selected=i;describe()}));
   describe();
   const stamp=()=>({id:crypto.randomUUID(),at:new Date().toISOString()});
   if(!saved){
    button(output,'Deneme taslağını sakla',async()=>{
     need(same(input,readInput()),'Girdiler değişti. Yeniden inceleyin.');
     await commit({...stamp(),v:1,scope,project:d.projectId||'local',revision:d.revisionId||'local',
      input,versions:result.trace.versions,choice:selected});
    },true);
   }else{
    const test=section(output,'Yeni numune ölçümü');test.open=true;
    const sample=text(test,'Yeni numune kodu');
    note(test,'Yöntem · '+input.method+' · Aynı yöntem ve birimle ölçün.');
    const labValue=input.mode==='tone'?lab(test,'Tekrar'):null;
    const pairs=dims.map((v,j)=>{
     const g=grid(test);
     return [labValue?()=>api.delta(input.detail.reference,labValue()):field(g,'Tekrar '+names[v]+' '+unit(j)),field(g,'Tekrar '+names[v]+' ±')];
    });
    button(test,'Ölçümü kaydet',async()=>{
     const row={...stamp(),parent:saved.id,method:input.method,sample:sample.value.trim(),lab:labValue?.()||null,values:pairs.map(p=>p.map(get=>get()))};
     api.testResult(saved,row);await commit(row);
    },true);
   }
   form.open=consent.open=history.open=false;
   output.scrollIntoView({block:'nearest'});
  }
  button(entry,'Denemeyi hesapla',()=>review(readInput()),true);
  function reload(){
   items.replaceChildren();
   try{
    const book=read(),logs=api.merge(book.processRuns||[],book.batchReviews);
    const rows=logs.filter(r=>r.scope===scope).reverse();
    if(!rows.length)note(items,'Bu reçeteye bağlı kayıt yok.');
    for(const row of rows){
     const item=add(items,'div',null,'batchStock');
     add(item,'strong',row.input.lot+' · '+api.modes[row.input.mode]);
     note(item,new Date(row.at).toLocaleString('tr-TR')+' · '+row.input.permit+' · '+row.input.method);
     for(const t of logs.filter(t=>t.parent===row.id)){
      const state=api.testResult(row,t);
      note(item,t.sample+' · '+t.values.map(([v,u],i)=>fmt(v)+' ± '+fmt(u)+' '+(i===0?row.input.unit:'°Bx')).join(' · ')+' · '+statuses[state],state==='inside'?'':'batchAlert');
     }
     button(item,'Yeniden denetle ve ölç',()=>{
      need(risk.value==='analytical','Önce güncel sapma sınıfını seçin.');
      return review(row.input,row);
     });
    }
    if(rows.length)note(items,'Sonuçlar laboratuvar kaydıdır. Uygunsuzluğu kapatmaz. Şifreli tesis yedeğini ayrıca alın.');
   }catch{note(items,'İncelemeler okunamadı. Mevcut kayıtlar korundu.')}
  }
  panel.addEventListener('toggle',()=>{
   if(panel.open){
    reload();
    try{if(!optionsForRun)rebuild();else optionsForRun()}catch{notice.textContent='Defter okunamadı. Şifreli tesis yedeğini kontrol edin.'}
   }else clear();
  });
  classify();
  return r=>{
   if(formStarted&&!confirm('Saklanmamış düzeltme alanları değişecek. Devam edilsin mi?'))return;
   panel.open=true;risk.value='';classify();mode.value=r.metric==='brix'?'brix':'strength';
   rebuild();requestRun(root.ProcessCurve.id(r));
   warning.textContent=r.batch+' · Son ölçüm alındı. Önce sapma sınıfını belirleyin.';panel.scrollIntoView({block:'start'});
  };
 }
 function reveal(sheet){
  const open=()=>{
   const panel=sheet.querySelector('[data-batch-review]');
   if(panel){panel.open=true;panel.scrollIntoView({block:'start'})}
  };
  if(sheet.dataset.built)open();else sheet.addEventListener('toggle',open,{once:true});
  sheet.open=true;
 }
 root.BatchPanel={mount,reveal};
})(globalThis);
