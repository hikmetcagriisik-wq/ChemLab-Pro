'use strict';
// Only controlled technical fields cross the preview boundary. No formula or identifiers.
(function(root){
 const Trace=()=>typeof module==='object'?require('./claim-trace'):root.ClaimTrace;
 const tasks=[
  ['idea','Ürün fikri','innovation','İki ürün yönünü ayıran tek özelliği seç.','Aynı matriste referansla kör karşılaştırma planla.','new product development'],
  ['formula','Formülasyon','formulation','Kütle toplamını, fazı ve ticari formu doğrula.','Tek değişkeni değiştir. Kontrol numunesinde aynı toplam kütleyi koru.','formulation'],
  ['process','Üretim prosesi','equipment','Ekipmanın gerçek sıcaklık ve süre profilini hedefle karşılaştır.','Aynı partiden işlem öncesi ve sonrası numune ayır. Ölçek büyütmeden farkı ölç.','scale up'],
  ['quality','Kalite kontrol','analytical','Yöntemi, cihaz kontrolünü ve kabul sınırını deneyden önce kaydet.','Referansı ve bağımsız ikinci numuneyi aynı yöntemle ölç.','analytical measurement'],
  ['use','Müşteri uygulaması','sales','Hedef matriste çözünme, dağılım ve duyusal farkı birlikte incele.','Aynı matriste kontrol ile pilotu kodlayarak karşılaştır.','technical sales'],
  ['law','Mevzuat','regulatory','Ülke, ürün kategorisi, amaç, yürürlük tarihi ve resmî maddeyi doğrula.','Uygunluk doğrulanmadı. Belge ve kullanım sınırı incelemesini tamamlamadan onay verme.','regulatory'],
  ['study','Araştırma ve maliyet','science','Kaynağın matrisi, yöntemi ve ölçeği pilotla örtüşüyor mu?','Karşılaştırılabilir koşulları tekrarla. Verim ölçülene kadar birim maliyeti açık bırak.','stability']
 ].map(([id,label,role,task,next,term])=>({id,label,role,task,next,term}));
 const targets=['colorant','extraction','seasoning','sauce','glaze','beverage_powder','finished_food'];
 const enums={app:['fat_filling','beverage','mayonnaise','tomato_sauce','dairy','bakery','confectionery','snack'],
  phase:['oil_solution','oil_continuous','water_solution','water_continuous'],form:['powder_sd','dry_blend','anhydrous'],
  color:['green','purple','blue','orange','yellow','pink','red','brown'],emulsion:['w_o','o_w'],
  flavor:['cajun','aioli','ranch','tiramisu','chicken','bbq','cheese','hot','garlic']};
 const bounds={ph:[0,14],temp:[-50,250],seconds:[0.001,864000]};
 const need=ok=>{if(!ok)throw Error('Aşama, kaynak veya kapsam doğrulanamadı.')};
 const exact=(a,b)=>a===b||!!(a&&b&&typeof a==='object'&&typeof b==='object'&&Array.isArray(a)===Array.isArray(b)&&
  Object.keys(a).length===Object.keys(b).length&&Object.keys(b).every(k=>Object.hasOwn(a,k)&&exact(a[k],b[k])));
 function profile(d,stage){
  const b=d.brief,i=b.intent||{},matrix={},known={};
  for(const [k,list] of Object.entries(enums))if(list.includes(i[k]))matrix[k]=i[k];
  for(const [k,[min,max]] of Object.entries(bounds)){
   const v=b.known?.[k]??i.requested?.[k];
   if(Number.isFinite(v)&&v>=min&&v<=max)known[k]=v;
  }
  return {v:1,stage:tasks[stage].id,target:b.manufacturingTarget||i.target,matrix,known};
 }
 function request(r){
  const stage=tasks.findIndex(x=>x.id===r.stage);
  need(stage>=0&&targets.includes(r.target)&&exact(r,profile({brief:{manufacturingTarget:r.target,intent:r.matrix,known:r.known}},stage)));
  return {mode:'openai',consult:true,question:'Teknik aşama incelemesi',manufacturingTarget:r.target,known:r.known,stageReview:r};
 }
 function validate(body){
  const r=body.stageReview;
  need(exact(body,request(r)));
  return {...r,...tasks.find(x=>x.id===r.stage)};
 }
 const metrics={ph:'pH',delta:'Renk farkı',temp:'Ürün sıcaklığı',seconds:'İşlem süresi',viscosity:'Viskozite',haze:'Bulanıklık',active:'Aktif madde',moisture:'Nem',solids:'Kuru madde',water:'Su aktivitesi',yield:'Kütle verimi',retention:'Renk retansiyonu',other:'Diğer inceleme'};
 const instruction=' stageReview görevine odaklan. Yalnız şu JSON alanlarını döndür: answer (Türkçe, en çok 420 karakter), stage (stageReview.stage kodu), metric (deney ve yönteme uygun tek kod '+Object.entries(metrics).map(([k,v])=>k+' = '+v).join(', ')+'), reason, risk, experiment, method, criterion (her biri dolu, en çok 200 karakter), sourceIds (en çok 3 geçerli kaynak ID), passage (verilen metindeki [ID:sıra] kodu, köşeli parantezsiz). Kanıt yoksa sourceIds boş liste ve passage null. Hedefler ölçüm değildir. Deney ve durdurma koşulu öner. Reçete, kesin doz ve üretim onayı verme.';
 function check(a,r,sources){
  need(a&&exact(Object.keys(a).sort(),['answer','criterion','experiment','method','metric','passage','reason','risk','sourceIds','stage'])&&a.stage===r.stage&&typeof a.metric==='string'&&Object.hasOwn(metrics,a.metric));
  for(const k of ['answer','reason','risk','experiment','method','criterion'])
   need(typeof a[k]==='string'&&a[k].trim()&&a[k].length<=(k==='answer'?420:200)&&!/(?:https?:|www\.|doi\s*:|10\.\d{4,9}\/|[\u0000-\u0008])/i.test(a[k]));
  const ids=a.sourceIds,index=Trace().index(sources);
  need(Array.isArray(ids)&&ids.length<=3&&new Set(ids).size===ids.length&&ids.every(x=>index.has(x)));
  const passage=Trace().resolve(a.passage,ids,index,800);
  need(ids.length?passage:a.passage===null);
  return passage;
 }
 function note(d,f,stage){
  const i=d.brief.intent||{},k=profile(d,stage).known;
  const flags=[];
  if(!f)flags.push('Henüz aday seçilmedi');
  else if(f.feedOnly)flags.push('Yalnız besleme dengesi');
  else if(!f.complete||!f.rows?.length||!f.rows.every(x=>Number.isFinite(x.pct)&&x.pct>=0&&x.pct<=100)||
   Math.abs(f.rows.reduce((n,x)=>n+x.pct,0)-100)>0.001)flags.push('Kütle dengesi açık');
  if(i.app==='beverage'&&i.color==='purple')flags.push('Mor ton ve berraklığı gerçek pH’ta kontrol et');
  if(stage===2&&(k.temp==null||k.seconds==null))flags.push('Isıl profil eksik');
  if(stage===5&&(!d.market||!d.marketCategory))flags.push('Pazar veya kategori eksik');
  return flags.join(' · ');
 }
 const active=()=>JSON.parse(localStorage.getItem('chemlab_active_rd_v2')||'null');
 const snapshot=(d,pos)=>JSON.stringify([d.projectId,d.revisionId,d.selectedRecipe,d.market,d.marketCategory,d.brief,d.report.formulations[pos],d.evidence?.specialists?.assessment]);
 async function stamp(s){
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))).join('.');
 }
 async function current(link){
  try{
   const a=active(),stage=tasks.findIndex(t=>t.id===link.review.stage);
   const text=snapshot(a.data,link.position);
   return stage===a.stage&&exact(link.review,profile(a.data,stage))&&link.pilot===await stamp(text)&&
    active()?.stage===stage&&snapshot(active().data,link.position)===text;
  }catch{return false}
 }
 function add(host,tag,text,cls){
  const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;
  if(tag==='button')n.type='button';host.append(n);return n;
 }
 function mount(page,d,position,stage,launch){
  const f=d.report.formulations[position],t=tasks[stage],r=profile(d,stage),snapshotText=snapshot(d,position);
  page.addEventListener('input',e=>{if(e.target.matches('input,textarea,select'))e.target.dataset.stageEdit='1'});
  const section=add(page,'section',null,'rdCoach'),head=add(section,'div');
  add(head,'strong',t.label+' · Yerel kontrol');
  add(head,'small',f?'Aday '+(position+1):'Proje');
  const flags=note(d,f,stage);
  if(flags)add(section,'p',flags,'rdCoachWarn');
  add(section,'p',t.task);
  if(f)root.PilotReview?.stageAt?.(section,d,f,position,t.id);
  const box=add(section,'details');
  add(box,'summary','Sonraki adım ve OpenAI incelemesi');
  add(box,'p',t.next);
  const msg=add(box,'p');msg.setAttribute('role','status');
  try{request(r)}catch{msg.textContent='Önce ürün hedefini belirleyin. Yerel kontrol açık.';return}
  add(box,'small','Yalnız aşama, ürün sınıfı, matris ve belirtilen pH, sıcaklık, süre hedefleri paylaşılır. Reçete ve kayıtlar cihazda kalır.');
  const b=add(box,'button','Uzman kapsamını önizle','btn');
  const out=add(section,'div',null,'rdStageResult');
  const guard=()=>section.isConnected&&snapshot(d,position)===snapshotText;
  b.onclick=async()=>{
   if(b.disabled)return;
   b.disabled=true;msg.textContent='Kapsam kontrol ediliyor…';
   try{
    const link={kind:'stage',position,review:r,pilot:await stamp(snapshotText)};
    msg.textContent=await launch(link,guard,out)||'';
   }catch(e){msg.textContent=e.message}
   finally{b.disabled=false}
  };
 }
 function render(host,link,d,transfer){
  const a=d.stageAdvice,passage=check(a,link.review,d.evidence?.sources);
  const box=add(host,'article',null,'rdCoachAnswer');
  add(box,'strong',link.position<0?'Proje önerisi':'Aday '+(link.position+1)+' · Deney önerisi');
  for(const [key,title] of Object.entries({reason:'Gerekçe',risk:'Risk',experiment:'Deney',method:'Yöntem',criterion:'Önerilen ölçüt'})){
   const row=add(box,'p');add(row,'b',title+' · ');row.append(a[key]);
  }
  if(passage)Trace().render(box,passage,a.sourceIds,d.evidence.sources,800);
  else add(box,'p','Kaynak doğrulanmadı. Deney hipotezi olarak inceleyin.');
  add(box,'p','Deney özelliği · '+metrics[a.metric]);
  if(a.metric==='other'){add(box,'p','Bu inceleme için sayısal yöntem tanımlanmadı. Otomatik aktarım kapalı.');return}
  if(!transfer||link.position<0||!passage||link.review.stage==='law')return;
  const b=add(box,'button','Deney planına al','btn'),msg=add(box,'p');
  msg.setAttribute('role','status');
  b.onclick=async()=>{
   b.disabled=true;
   try{await transfer(root.StageMemory.describe(a))}
   catch(e){msg.textContent=e.message}
   finally{b.disabled=false}
  };
 }
 const api={tasks,metrics,request,profile,validate,check,note,instruction,current,mount,render};
 if(typeof module==='object')module.exports=api;else root.StageCoach=api;
})(globalThis);
