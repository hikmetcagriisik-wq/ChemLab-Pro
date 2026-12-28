(function(root){
 'use strict';
 const api=root.ResponseStudy;
 const fmt=v=>v.toLocaleString('tr-TR',{maximumFractionDigits:4});
 const state={inside:'İki hedefin içinde',outside:'Hedef dışı',overlap:'Sınırla örtüşüyor'};
 const need=(ok,msg)=>{if(!ok)throw Error(msg)};
 const stale=()=>document.querySelectorAll('[data-study]').forEach(p=>p.dispatchEvent(new Event('study-stale')));
 root.addEventListener('storage',e=>{if(!e.key||['chemlab.factory.v1','chemlab_active_rd_v2'].includes(e.key))stale()});
 root.addEventListener('chemlab-trials',stale);
 function mount(box,d,f,{add,section,field,read,write,isCurrent,equipment}){
  const scope=JSON.stringify([d.projectId,d.revisionId,f.title,root.PilotReview.identity(d,f)]);
  const panel=section(box,'Deney tasarımı · renk ve verim');
  panel.dataset.study='1';panel.classList.add('studyPanel');
  const status=add(panel,'p');status.setAttribute('role','status');
  const body=add(panel,'div');
  const note=(p,t)=>add(p,'p',t);
  const grid=p=>add(p,'div',null,'plantRow');
  function code(parent,title,value=''){
   const n=add(add(parent,'label',title),'input');
   n.maxLength=64;n.value=value;n.autocomplete='off';return ()=>n.value.trim();
  }
  function safe(fn){
   try{status.textContent='';fn()}catch(e){
    status.textContent=e instanceof SyntaxError?'Tesis defteri okunamadı. Yedeği kontrol edin.':e.message;
    status.scrollIntoView({block:'center'});
   }
  }
  function action(p,title,fn){
   const b=add(p,'button',title,'btn');b.type='button';b.onclick=()=>safe(fn);return b;
  }
  function invalidate(){
   body.replaceChildren();status.textContent='Kayıt değişti. Güncel çalışmayı yeniden açın.';
  }
  panel.addEventListener('study-stale',invalidate);box.addEventListener('process-restored',invalidate);
  const current=()=>need(panel.isConnected&&!panel.closest('[hidden]')&&isCurrent(),'Reçete veya oturum değişti. Güncel çalışmayı açın.');
  function save(before,study){
   current();
   const warning=root.PilotReview.hold(d,f);need(!warning,warning);
   const book=read(),found=book.studies?.find(s=>s.id===study.id);
   need(JSON.stringify(found)===JSON.stringify(before),'Seri başka bir ekranda değişti. Yeniden açın.');
   write({...book,studies:api.merge(book.studies,[study])});
   render(study.id);status.textContent=before?'Ölçüm cihazda saklandı.':'Deney sırası kaydedildi.';
   panel.scrollIntoView({block:'start'});
  }
  function start(){
   note(body,'Yalnız bağımsız olarak değiştirilebilen karıştırma hızı ve süresi için. Isıl işlem, güvenlik sınırı ve kritik kontrol noktalarında kullanmayın.');
   const inputs=grid(body);
   const device=code(inputs,'Cihaz kodu',equipment.value),lot=code(inputs,'Hammadde lotu'),method=code(inputs,'Yöntem ve standart kodu');
   note(body,'Alt ve üst sınırı tam sayı girin. Ara noktaların tam sayı olması için fark 8’in katı olmalı.');
   const limits=grid(body);
   const fields=['En düşük devir (rpm)','En yüksek devir (rpm)','En kısa süre (sn)','En uzun süre (sn)','En yüksek ΔE00','En düşük net verim (%)'].map(t=>field(limits,t));
   note(body,'11 bağımsız hazırlama · 4 köşe, 4 kenar ortası ve 3 merkez kontrolü. Uygun bir tahmin varsa 1 ek doğrulama. Aynı parti kütlesi, cihaz, lot, renk standardı ve metot gerekli.');
   const label=add(body,'label'),approved=add(label,'input');approved.type='checkbox';
   label.append('Tüm hız ve süre birleşimleri pilot çalışma için önceden değerlendirildi ve uygun bulundu.');
   action(body,'Deney sırasını oluştur',()=>{
    need(approved.checked,'Önce çalışma aralığının uygunluğunu doğrulayın.');
    const [ra,rb,sa,sb,maxDelta,minYield]=fields.map(g=>g());
    save(undefined,api.create({scope,equipment:device(),lot:lot(),method:method(),rpm:[ra,rb],seconds:[sa,sb],maxDelta,minYield}));
   });
  }
  const setting=(s,p)=>{const [r,t]=api.settings(s,p);return fmt(r)+' rpm · '+fmt(t)+' sn'};
  const result=r=>'ΔE00 '+fmt(r.delta)+' ± '+fmt(r.uDelta)+' · verim %'+fmt(r.yield)+' ± '+fmt(r.uYield)+' puan';
  function map(s,a){
   const target=a.candidate;
   const card=add(body,'div',null,'studyResult');
   add(card,'strong',a.weak?'Model uyumu zayıf':!target?'Uygun yeni nokta yok':a.rows.length===11?'Bağımsız doğrulama önerisi':a.confirmed?'Doğrulama ölçümü uyumlu':'Doğrulama başarısız');
   if(target){
    note(card,setting(s,target.point));
    note(card,'Tahmin · '+result(target));
    if(a.rows[11])note(card,'Ayrı ölçüm · '+result(a.rows[11]));
   }else note(card,'Tekrar saçılımını, ölçüm yöntemini ve hedefleri inceleyin.');
   note(card,'Pilot değerlendirme · üretim ve kalite onayı vermez.');
   const heat=add(body,'div',null,'studyMap');
   heat.setAttribute('aria-label','Tahmin haritası');heat.setAttribute('role','group');
   const info=note(body,'Bir hücre seçerek tahmini inceleyin.');info.setAttribute('aria-live','polite');
   for(const cell of a.grid){
    const flag=!cell.physical?'invalid':cell.state;
    const detail=setting(s,cell.point)+' · '+(cell.physical?'Tahmin · '+result(cell)+' · '+state[flag]:'Fiziksel aralık dışında');
    const b=action(heat,cell===target?'★':cell.measured?'●':flag==='inside'?'✓':flag==='overlap'?'?':'×',()=>{
     heat.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed','false');
     b.setAttribute('aria-pressed','true');info.textContent=detail;
    });
    b.className=flag;b.title=detail;b.setAttribute('aria-label',detail);b.setAttribute('aria-pressed','false');
   }
   note(body,'Hız sağa, süre yukarı artar. ● plan noktası · ★ tahmin adayı · ✓ hedef içinde · ? belirsiz · × dışarıda.');
   const diag=section(body,'Etkiler ve tahmin sınırları');
   for(const [name,m] of [['ΔE00',a.color],['Net verim',a.net]]){
    add(diag,'strong',name+' · merkezde tam aralık etkisi');
    note(diag,'Hız '+fmt(2*m.coef[1])+' · süre '+fmt(2*m.coef[2])+' · etkileşim katsayısı '+fmt(m.coef[3]));
    note(diag,'Merkez standart sapması '+fmt(m.sd)+' · uyumsuzluk karekök ortalaması '+fmt(m.lack));
   }
   note(diag,'İkinci derece yüzey 11 hazırlamadan hesaplanır. Pay, mutlak ağırlıklı ölçüm sınırları, merkez sapması ve uyumsuzluk toplamıdır. Güven aralığı vermez. İki hedefi payla karşılayan yeni noktalarda daha düşük renk farkı ve daha yüksek verim eşit ağırlık taşır. Doğrulama modele eklenmez.');
  }
  function review(s){
   const a=api.analyze(s),i=s.samples.length;
   note(body,s.equipment+' · '+s.lot+' · '+s.method+' · '+new Date(s.at).toLocaleDateString('tr-TR'));
   note(body,'ΔE00 ≤ '+fmt(s.maxDelta)+' · net verim ≥ %'+fmt(s.minYield));
   if(a.grid)map(s,a);
   if(a.next){
    const title=i===11?'Doğrulama':(i+1)+' / 11'+(i%5===0?' · Merkez kontrolü':'');
    add(body,'strong',title+' · '+setting(s,a.next));
    const inputs=grid(body),id=code(inputs,'Numune kodu');
    const values=['Ölçülen ΔE00','ΔE00 belirsizliği','Net verim (%)','Verim belirsizliği (puan)'].map(t=>field(inputs,t));
    note(body,'Her adımda yeni bir hazırlama kullanın. Net verimi aynı giriş kütlesine göre ölçün. Saklanan ölçümler değiştirilemez.');
    action(body,'Ölçümü kaydet',()=>{
     const [delta,uDelta,yieldPct,uYield]=values.map(g=>g());
     const sample={code:id(),at:new Date().toISOString(),point:a.next,delta,uDelta,yield:yieldPct,uYield};
     save(s,{...s,samples:[...s.samples,sample]});
    });
   }
   if(i){
    const last=a.rows[i-1];
    note(body,'Son ölçüm · '+last.code+' · '+state[last.state]);
    note(body,'İki hedefi karşılayan ve diğer ölçümlerin gerisinde kalmayan numuneler · '+(a.front.map(x=>x.code).join(', ')||'henüz yok'));
   }
   const all=section(body,'Deney sırası ve ölçüm geçmişi');
   for(const [j,p] of (i===12?[...s.plan,a.rows[11].point]:s.plan).entries()){
    const r=a.rows[j];
    add(all,'strong',(j+1)+'. '+setting(s,p));
    note(all,r?r.code+' · '+new Date(r.at).toLocaleString('tr-TR')+' · '+result(r)+' · '+state[r.state]:'Bekliyor');
   }
  }
  function render(id){
   body.replaceChildren();current();
   const list=api.merge(read().studies).filter(s=>s.scope===scope).reverse();
   const selected=id===undefined?list[0]:list.find(s=>s.id===id);
   if(list.length){
    const picker=add(add(body,'label','Deney serisi'),'select');
    for(const s of list)add(picker,'option',s.lot+' · '+s.method+' · '+s.samples.length+' ölçüm · '+s.id.slice(0,6)).value=s.id;
    add(picker,'option','Yeni seri oluştur').value='';picker.value=selected?.id||'';
    picker.onchange=()=>safe(()=>render(picker.value));
   }
   const warning=root.PilotReview.hold(d,f);
   if(warning){note(body,warning);return}
   if(selected)review(selected);else start();
  }
  panel.addEventListener('toggle',()=>{if(panel.open)safe(()=>render())});
 }
 root.StudyPanel={mount};
})(globalThis);
