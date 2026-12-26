'use strict';
((root)=>{
 // These constants are the entire external query surface. No user text, document or project identifier.
 const topics=[
  ['Antosiyanin pH','Berrak mor içecek için antosiyanin','Sabit ticari formda pH ve tonu ölç. Kör matriste bulanıklığı da izle.'],
  ['Antosiyanin ekstrakt','Siyah havuç kolon ekstraksiyonu','Eş kuru madde girdisinde geri kazanım ile su tüketimini karşılaştır.'],
  ['Spirulina sprey kurutma','Spirulina sprey kurutma','Besleme ve tozdaki renk gücünü aynı kuru bazda karşılaştır.'],
  ['Kurkumin emülsiyon','Kurkumin emülsiyonu','Aynı yağ yükünde farklı dispersiyon yöntemlerini renk ve tortu açısından kıyasla.'],
  ['Paprika emülsiyon','Paprika oleoresin emülsiyonu','Emülsiyonların damlacık dağılımını ve ayrılan tabakayı eş sürede karşılaştır.'],
  ['Sos emülsiyon','Mayonez tipi sos','Aynı formülde ekleme sırasının viskozite ve faz ayrılmasına etkisini araştır.'],
  ['Çeşni stabilite','Kuru Cajun çeşnisi','İki ambalajda su aktivitesi ve akışkanlığı eş sürede kıyasla.'],
  ['Karamel stabilite','Karamel E150A renklendirici','Aynı ölçüm yönteminde renk gücü ve tortuyu referansla karşılaştır.']
 ];
 const day=86400000, key='chemlab.public.watch.v1';
 const word=(v,n=500)=>typeof v==='string'?v.replace(/\s+/g,' ').trim().slice(0,n):'';
 function clean(s){
  const url=word(s?.url,1500),title=word(s?.title,320);
  if(!title||!/^https:\/\/(?:doi\.org\/10\.\d{4,9}\/[^\s?#]+|openalex\.org\/W\d+|europepmc\.org\/articles\/PMC\d+)\/*$/i.test(url))return null;
  const year=Number(s.year);
  const provider=s.provider||'OpenAlex';
  if(!['OpenAlex','Europe PMC','DOAJ','Crossref'].includes(provider))return null;
  const excerpt=word(s.abstract||s.excerpt,1100);
  const scope=!excerpt?'Künye':s.liveStatus==='fetched'&&provider==='Europe PMC'?'Metin kesiti':provider==='Crossref'?'Kaynak kaydı':'Özet veya kayıt kesiti';
  return {id:url.toLowerCase().replace(/\/+$/,''),url,title,provider,year:Number.isInteger(year)&&year>=1600&&year<=new Date().getFullYear()+1?year:null,excerpt,scope,liveStatus:scope==='Metin kesiti'?'fetched':'retrieved'};
 }
 function update(prior,rows,now){
  const byId=new Map(),newIds=new Set();
  for(const r of Array.isArray(prior?.rows)?prior.rows.slice(0,50):[]){
   const item=clean(r);if(item)byId.set(item.id,{...item,firstSeen:Number.isSafeInteger(r.firstSeen)?r.firstSeen:now});
  }
  const known=byId.size;
  let found=0;
  for(const r of Array.isArray(rows)?rows.slice(0,50):[]){
   const item=clean(r);if(!item)continue;
   found++;
   const old=byId.get(item.id);
   if(!old)newIds.add(item.id);
   if(!old||!old.excerpt||item.liveStatus==='fetched')byId.set(item.id,{...item,firstSeen:old?.firstSeen??now});
  }
  if(!found)return null;
  const all=[...byId.values()].sort((a,b)=>b.firstSeen-a.firstSeen||b.year-a.year||a.title.localeCompare(b.title)).slice(0,50);
  return {at:now,rows:all,first:known===0,newIds:[...newIds]};
 }
 function due(entry,time){
  return !Number.isSafeInteger(entry?.at)||time-entry.at>=day;
 }
 function mount(parent,{make,button,collapse,apply}){
  const wrapper=collapse(parent,'Bilimsel radar · açık yayınları izle',holder=>{
   const label=make('label','Gönderilecek genel arama'),select=make('select');
   topics.forEach(([name],i)=>select.add(new Option(name,String(i))));
   label.append(select);
   const info=make('p','Sadece seçilen konu açık yayın kataloglarında aranır. Reçete ve talep gönderilmez. Model çağrısı yok. Bu cihazda konu başına son 50 açık kayıt saklanır.');
   const state=make('p'),results=make('div');state.setAttribute('role','status');
   const read=()=>{try{const data=JSON.parse(localStorage.getItem(key)||'{}');return data?.v===1&&data.entries&&typeof data.entries==='object'&&!Array.isArray(data.entries)?data.entries:{}}catch{return {}}};
   const current=()=>read()[select.value];
   const draw=entry=>{
    results.replaceChildren();
    const topic=topics[select.value];
    if(!Array.isArray(entry?.rows))return;
    const rows=entry.rows.map(clean).filter(Boolean);
    const fresh=new Set(Array.isArray(entry.newIds)?entry.newIds:[]);
    results.append(make('strong',new Date(entry.at).toLocaleString('tr-TR')+' · '+rows.length+' kayıt · '+(entry.first?'İlk tarama':fresh.size+' yeni görülen kayıt')),
     make('p','İlk görülme yayın tarihi değildir. Liste konu eşleşmesidir. Yöntem, matris ve bulgu ayrıca doğrulanmalı.'));
    const list=(block,values)=>values.forEach(s=>{
     const item=make('article',null,'rdIdeaItem');
     const link=make('a',s.title);link.href=s.url;link.target='_blank';link.rel='noopener noreferrer';
     item.append(make('small',(!entry.first&&fresh.has(s.id)?'Yeni · ':'')+s.provider+' · '+(s.year||'Yıl belirsiz')+' · '+s.scope),make('p'));
     item.lastChild.append(link);
     if(s.excerpt)collapse(item,'Kayıt içeriği',part=>part.append(make('p',s.excerpt)));
     const choose=button('Deney fikrine bağla',()=>{
      if(!confirm('Yeni talep alanına “'+topic[1]+'” yazılsın mı? Şu anki giriş değişir. Kayıtlı reçete ve ölçümler korunur.'))return;
      apply(topic[1],{url:s.url,title:s.title,year:s.year,scope:s.scope,trial:topic[2]});
     });
     choose.className='btn';item.append(choose);block.append(item);
    });
    results.append(make('p','Yerel deney fikri · '+topic[2]+' Bu öneri makalenin sonucu olarak yorumlanmamalı.'));
    list(results,rows.slice(0,3));
    if(rows.length>3)collapse(results,'Diğer kayıtlar · '+(rows.length-3),part=>list(part,rows.slice(3)));
   };
   let active=null,owner=null,timer;
   const stop=()=>{clearInterval(timer);owner=null;toggle.textContent='Bu oturumda günlük izle';select.disabled=false};
   const token=()=>root.StudioJobs?.token();
   async function load(automatic=false){
    if(active)return;
    const id=select.value,auth=token();
    if(automatic&&(!owner||owner!==auth)){stop();state.textContent='Oturum değişti. Takip durdu.';return}
    if(!auth){state.textContent='AI ayarlarında ChemLab erişim anahtarını girin.';return}
    if(automatic&&(document.hidden||!due(current(),Date.now())))return;
    const task=new AbortController();
    active=task;select.disabled=true;refresh.disabled=true;
    const timeout=setTimeout(()=>task.abort(),45000);
    state.textContent='Açık yayınlar aranıyor…';
    const search=async()=>{
     if(automatic&&!due(current(),Date.now())){draw(current());state.textContent='Bu cihazda güncellendi.';return}
     if(token()!==auth||task.signal.aborted)throw Error();
     const r=await fetch('/api/research',{method:'POST',redirect:'error',cache:'no-store',signal:task.signal,
      headers:{Authorization:'Bearer '+auth,'Content-Type':'application/json'},body:JSON.stringify({query:topics[id][0]})});
     if(!r.ok)throw Object.assign(Error(),{status:r.status});
     const d=await r.json();
     if(!d?.ok||auth!==token()||select.value!==id||task.signal.aborted||active!==task)throw Error();
     const store=read(),next=update(store[id],d.sources,Date.now());
     if(!next)throw Error();
     draw(next);store[id]=next;localStorage.setItem(key,JSON.stringify({v:1,entries:store}));
     state.textContent=owner?'Günlük izleme açık.':'Tarama tamamlandı.';
    };
    try{
     if(navigator.locks)await navigator.locks.request('chemlab-open-research-'+id,{signal:task.signal},search);else await search();
    }catch(e){
     if(active===task){
      stop();state.textContent=({401:'ChemLab erişimi reddedildi.',429:'Arama kotası doldu.'})[e.status]||'Tarama veya kayıt tamamlanamadı.';
      state.textContent+=' Otomatik takip durdu. Önceki kayıtlar korundu.';
     }
    }finally{
     clearTimeout(timeout);
     if(active===task){active=null;refresh.disabled=false;select.disabled=!!owner}
    }
   }
   const refresh=button('Şimdi tara',()=>load(false));
   const toggle=button('Bu oturumda günlük izle',()=>{
    if(owner){
     stop();active?.abort();active=null;refresh.disabled=false;state.textContent='Takip durdu.';return;
    }
    if(active)return;
    if(!token()){state.textContent='Takip için ChemLab erişimi gerekli.';return}
    owner=token();select.disabled=true;toggle.textContent='İzlemeyi durdur';state.textContent='Günlük izleme açık.';
    timer=setInterval(()=>load(true),600000);load(true);
   });
   toggle.className='btn';
   select.onchange=()=>{state.textContent='';draw(current())};
   const clear=button('Bu konunun kayıtlarını temizle',()=>{
    if(active||owner){state.textContent='Önce taramanın bitmesini bekleyin ve takibi durdurun.';return}
    if(!confirm('Seçili konunun bu cihazdaki açık kayıtları silinsin mi?'))return;
    const store=read();delete store[select.value];
    try{localStorage.setItem(key,JSON.stringify({v:1,entries:store}));draw();state.textContent='Kayıtlar temizlendi.'}catch{state.textContent='Kayıtlar silinemedi.'}
   });
   clear.className='btn';
   holder.append(info,label,make('p','Günlük takip bu sekme açık ve görünürken çalışır. Yenileme veya oturum değişiminde durur.','muted'),refresh,toggle,state,results,clear);
   draw(current());
  });
  wrapper.classList.add('rdRadar');
 }
 const api={topics,clean,update,due,mount};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ChemRadar=api;
})(globalThis);
