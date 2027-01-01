'use strict';
(()=>{
 // The brief is a deterministic view of the report's existing data, not a new
 // model call or an independent scientific validation.
 const cleanText=v=>typeof v==='string'?v.replace(/\s+/g,' ').trim():'';
 const array=v=>Array.isArray(v)?v:[];
 const uniqueText=values=>[...new Set(values.map(cleanText).filter(Boolean))];
 function buildResearchDigest(d={}, {formulation=null,stage='recipe'}={}){
  const e=d.evidence||{}, r=d.report||{};
  const eligible=array(e.sources).filter(s=>s&&array(e.sources).filter(x=>x?.id===s.id).length===1&&s.citationStatus!=='excluded'&&typeof s.url==='string'&&/^https:\/\//i.test(s.url));
  const sources=[...new Map(eligible.map(s=>[s.url,s])).values()];
  const read=sources.filter(s=>['retrieved','fetched'].includes(s.liveStatus)&&cleanText(s.excerpt));
  const methods=read.filter(s=>s.liveStatus==='fetched'&&Number(s.passages)>0);
  const notes=array(r.sourceNotes).flatMap(n=>{
   const source=sources.find(s=>s.id===n?.id);
   return source&&read.includes(source)&&cleanText(n.note)?[{source,text:cleanText(n.note),trace:n.trace}]:[];
  });
  const reviews=array(e.specialists?.reviews).filter(x=>x?.status==='completed');
  const ordered=[...reviews].sort((a,b)=>Number(b.role==='coordinator')-Number(a.role==='coordinator'));
  const findings=ordered.flatMap(x=>array(x.findings).slice(0,1).map(text=>({text:cleanText(text),label:x.label,trace:x.trace,sourceIds:array(x.sourceIds).filter(id=>read.some(v=>v.id===id))}))).filter(x=>x.text);
  const validations=uniqueText([...(formulation?array(formulation.quality).map(x=>[x.test,x.target].filter(Boolean).join(' · ')):[]),...ordered.flatMap(x=>array(x.tests).slice(0,1)),...array(r.verification),...array(r.questions)]);
  const steps=array(formulation?.manufacturingSteps);
  const processSteps=steps.filter(x=>!/^Üretim öncesi reçete|^Parti kapanışı/i.test(x.step||''));
  const decisions=stage==='process'&&formulation?(processSteps.length?processSteps:steps).map(x=>[x.step,x.settings,x.reason].filter(Boolean).join(' · ')):
   formulation?[formulation.reason||formulation.colorStrategy,...array(formulation.rows).filter(x=>x.why).slice(0,2).map(x=>x.name+' · '+x.why)]:
   stage==='consult'?[]:[r.recommendation||r.summary];
  const providers=uniqueText(array(e.connectors).filter(x=>x.state==='retrieved'||x.state==='fetched').map(x=>x.name).concat(read.map(s=>s.provider)));
  return {query:cleanText(e.query)||array(d.brief?.terms).filter(v=>typeof v==='string').join(' · '),sources,read,methods,notes,findings,validations,decisions:uniqueText(decisions),providers,reviews:reviews.length,requested:e.specialists?.requested||0,offline:d.status==='offline-pilot'||Boolean(e.offlineReferences),unavailable:d.aiFailure||e.webWarning||'',local:Boolean(formulation?.localSupplement),stage};
 }
 if(typeof module==='object'&&module.exports){module.exports={buildResearchDigest};return;}
 const el=id=>document.getElementById(id),val=id=>el(id)?.value?.trim()||'',num=id=>{const v=val(id);return v===''?null:Number(v.replace(',','.'))};
 const selected=id=>{const x=el(id);return x?.selectedOptions?.[0]?.textContent||''};
 const make=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
 const strategy=()=>window.ChemLabOpenAIOnly?'openai':['gemini','openai','ensemble'].includes(val('globalAiStrategy'))?val('globalAiStrategy'):(window.ChemLabOpenAIOnly?'openai':'ensemble');
 const scopes={dashboard:'Genel talep',design:'Yeni ürün',rnd:'Formülasyon',extract:'Ekstraksiyon',prod:'Proses',qc:'Kalite kontrol',sales:'Satış',food:'Gıda ürünü'};
 const group=(parent,title,body)=>{const h=make('h3',title);parent.append(h);if(body)parent.append(make('p',body));};
 const items=(parent,arr,formatter)=>{if(!arr?.length)return;const ul=make('ul');for(const item of arr)ul.append(make('li',formatter?formatter(item):item));parent.append(ul)};
 const button=(label,fn)=>{const b=make('button',label,'btn btn-primary');b.type='button';b.onclick=fn;return b};
 const controls=new Map();let busy=false,latest=null,mainStage=0,legacy=false,internalNav=false;
 function compose(open){const c=el('rdComposer'),b=el('rdEditRequest');if(c)c.hidden=!open;if(b){b.hidden=!latest;b.setAttribute('aria-expanded',String(open));b.textContent=open?'Talebi gizle':'Talebi düzenle';}}
 function setBusy(value){busy=value;for(const b of document.querySelectorAll('[data-studio-busy]'))b.disabled=value;el('expertProjectOut')?.setAttribute('aria-busy',String(value));}
 let watchChoice=null,liveTicket=null,requestEpoch=0,materialPanel=null;
 function studioVersion(){
  const d=restore()?.data;
  return d?JSON.stringify([d.projectId,d.revisionId,d.previous,d.selectedRecipe,d.brief?.basisKg,d.market,d.marketCategory]):'empty';
 }
 const activeKey='chemlab_active_rd_v2';
 const shelfKey='chemlab_public_research_v1';
 function researchShelf(){try{return JSON.parse(localStorage.getItem(shelfKey)||'[]').filter(x=>x?.url&&x.title).slice(0,80)}catch{return []}}
 function persist(d,stage){try{localStorage.setItem(activeKey,JSON.stringify({data:d,stage}));}catch{}try{
  const retrieved=(d.evidence?.sources||[]).filter(x=>['retrieved','fetched'].includes(x.liveStatus)&&/^https:\/\//.test(x.url)).map(x=>({url:x.url,title:x.title,type:x.type,year:x.year||null,excerpt:String(x.excerpt||'').slice(0,420),liveStatus:x.liveStatus,date:new Date().toISOString()}));
  if(retrieved.length){const byUrl=new Map();for(const item of [...retrieved,...researchShelf()])if(!byUrl.has(item.url))byUrl.set(item.url,item);localStorage.setItem(shelfKey,JSON.stringify([...byUrl.values()].slice(0,80)));}
 }catch{}}
 function restore(){try{const x=JSON.parse(localStorage.getItem(activeKey)||'null');return x?.data?.report?x:null}catch{return null}}
 /* ---- one section at a time: same blocks, same listeners, grouped menu ---- */
 const VIEWS=[['danisman','Danış','Talebinizi yazın, ekip çalışsın'],['fabrika','Fabrika','Müşteri, renk ölçümü, karamel, kalite, ihracat ve dersler'],['kayit','Kayıtlar','Geçmiş danışmalar, denemeler ve fabrika bilgileriniz'],['takip','Sektör','Makale, mevzuat, rakip ve pazar takibi'],['araclar','Araçlar','Bütün hesaplar ve bölümler, işe göre gruplu'],['ayar','Bağlantılar','Claude, ChatGPT ve uygulama ayarları'],['pilot','Derin rapor','Yirmi uzman rollü uzun araştırma raporu. Günlük işler için Danış yeterlidir.']];
 const ICON={fabrika:'M3 21V10l6 4v-4l6 4V4h5v17zM7 17h2M12 17h2M17 17h1',danisman:'M4 5h16v11H9l-5 4zM8 9h8M8 12h5',kayit:'M5 3h11l3 3v15H5zM9 9h6M9 13h6M9 17h4',takip:'M3 20V10M9 20V4M15 20v-8M21 20V7',araclar:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',ayar:'M9 15l6-6M10 6l2-2a4 4 0 0 1 6 6l-2 2M14 18l-2 2a4 4 0 0 1-6-6l2-2',pilot:'M4 4h10l6 6v10H4zM14 4v6h6'};
 const icon=d=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg'),p=document.createElementNS('http://www.w3.org/2000/svg','path');for(const [k,v] of Object.entries({viewBox:'0 0 24 24',width:22,height:22,fill:'none',stroke:'currentColor','stroke-width':1.7,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'}))s.setAttribute(k,v);p.setAttribute('d',d);s.append(p);return s};
 const DEPARTMENTS=[['Ürün geliştirme',['design','rnd','food']],['Üretim ve kalite',['prod','extract','qc']],['Bilgi ve arşiv',['catalog','knowledge','archive']],['Müşteri ve proje',['sales','projects','report']]];
 let activeView='danisman',viewChosen=false;
 function showView(id,scroll=true){
  const box=el('rdView-'+id);if(!box)return;
  const moved=activeView!==id;activeView=id;
  for(const n of document.querySelectorAll('[data-rd-view]'))n.hidden=n.dataset.rdView!==id;
  markNav();
  if(scroll&&moved)el('universalWorkspace')?.scrollIntoView({block:'start',behavior:'instant'});
 }
 // One menu for the whole app: a section or an opened tool is always marked.
 function markNav(){
  const tool=document.body.dataset.section,open=legacy&&tool&&tool!=='dashboard'?tool:null,on=(n,yes)=>{n.toggleAttribute('data-on',yes);yes?n.setAttribute('aria-current','page'):n.removeAttribute('aria-current')};
  for(const n of document.querySelectorAll('[data-rd-go]'))on(n,open?n.dataset.rdGo==='araclar':n.dataset.rdGo===activeView);
  for(const n of document.querySelectorAll('.rdSide [data-rd-tool]'))on(n,n.dataset.rdTool===open);
 }
 let leaveTools=()=>{};
 function go(id){leaveTools();window.history.replaceState(null,'',location.pathname+location.search+(id==='danisman'?'':'#'+id));viewChosen=true;showView(id);window.scrollTo({top:0,behavior:'instant'})}
 // Leaving a department tab returns to the section the person came from.
 function toStudio(){if(activeView==='pilot'){goMain(mainStage);return}internalNav=true;try{document.querySelector('[data-tab="dashboard"]')?.click()}finally{internalNav=false}el('universalWorkspace').open=true;showView(activeView,false)}
 const reveal=n=>{const v=n?.closest?.('[data-rd-view]');if(v)showView(v.dataset.rdView)};
 function sections({home,top,advanced,...blocks}){
  const side=make('nav',null,'rdSide');side.setAttribute('aria-label','Stüdyo bölümleri');
  const title=t=>side.append(make('p',t,'rdSideTitle'));
  for(const [id,name,hint] of VIEWS){
   const box=make('section',null,'rdView');box.id='rdView-'+id;box.dataset.rdView=id;box.setAttribute('aria-label',name);
   if(!['danisman','pilot'].includes(id)){const h=make('div',null,'rdIntro');h.append(make('h2',name),make('p',hint));box.append(h)}
   for(const n of blocks[id])if(n)box.append(n);
   home.append(box);
   const b=button('',()=>go(id));b.append(icon(ICON[id]),make('span',name));b.className='rdSideItem rdSideMain';b.dataset.rdGo=id;b.title=hint;side.append(b);
  }
  if(blocks.araclar.length){const g=make('div',null,'toolGroups');for(const [name,tabs] of DEPARTMENTS){const s=make('section');s.append(make('h3',name));for(const t of tabs)s.append(departmentLink(t,'btn'));g.append(s)}el('rdView-araclar').querySelector('.rdIntro').after(g)}
  for(const [name,tabs] of DEPARTMENTS){const d=make('details',null,'rdSideGroup');d.open=true;d.append(make('summary',name));for(const t of tabs)d.append(departmentLink(t,'rdSideItem'));side.append(d)}
  const find=button('Araç veya hesap ara',()=>el('findTool')?.click());find.className='rdSideItem rdSideFind';side.prepend(find);
  const shell=make('div',null,'rdShell');home.before(shell);shell.append(home);document.querySelector('header.topbar').after(side);
  new MutationObserver(markNav).observe(document.body,{attributes:true,attributeFilter:['data-section','class']});
 }
 function departmentLink(tab,cls){const n=document.querySelector('.nav-tab[data-tab="'+tab+'"]'),b=button(n?.textContent.trim()||tab,()=>toolJump(tab));b.className=cls;b.dataset.rdTool=tab;return b}
 function goMain(stage=mainStage){showView('pilot');internalNav=true;try{document.querySelector('[data-tab="dashboard"]')?.click();}finally{internalNav=false;}el('universalWorkspace').open=true;if(latest)render(el('expertProjectOut'),latest,'all',stage);(latest?el('expertProjectOut'):el('rdComposer'))?.scrollIntoView({block:'start',behavior:'smooth'});}
 const recipeKinds={colorant_preparation:'Renklendirici preparatı',finished_food:'Nihai gıda',extraction_charge:'Ekstraksiyon giriş şarjı',dry_seasoning:'Kuru çeşni',sauce:'Sos',glaze:'Parlatıcı/kaplama',spray_feed:'Sprey kurutucu beslemesi',unspecified:'Pilot kütle esası'};
 const fmt=n=>Number(n.toPrecision(8)).toLocaleString('tr-TR',{maximumSignificantDigits:8});
 const storeKey='chemlab_expert_pilot_v1';
 const targetNames={colorant:'Renklendirici preparatı',extraction:'Ekstraksiyon',seasoning:'Toz çeşni',sauce:'Sos',glaze:'Parlatıcı',beverage_powder:'Toz içecek karışımı',finished_food:'Nihai gıda'};
 function stored(){try{return JSON.parse(localStorage.getItem(storeKey)||'[]').filter(x=>x?.data?.report).slice(0,20)}catch{return []}}
 function savePilot(data,index,batch){
  try{const copy=structuredClone(data);copy.brief.basisKg=batch;copy.brief.basisSource='pilot-selected';copy.selectedRecipe=index;
   localStorage.setItem(storeKey,JSON.stringify([{date:new Date().toISOString(),data:copy},...stored()].slice(0,20)));
   return copy;
  }catch{return null;}
 }
 function sourceLink(source){const a=make('a',source.id+' · '+source.title);if(/^https:\/\//.test(source.url)){a.href=source.url;a.target='_blank';a.rel='noopener noreferrer'}return a}
 function panelTrace(parent,d){
  const reviews=array(d.evidence?.specialists?.reviews).filter(r=>r?.status==='completed');
  const records=d.ideaLink?d.ideaSources:d.evidence?.sources;
  const trace=window.ClaimTrace;
  if(!trace||!reviews.length)return;
  const linked=reviews.filter(r=>trace.lookup(r.trace,r.sourceIds,records,1000));
  const box=make('details',null,'claimReport');
  box.append(make('summary','Uzman bulguları · '+linked.length+' / '+reviews.length+' metin bağlantısı'));
  box.append(make('p','Her uzmanın ilk bulgusu gösterilir. Bağlantı sayısı doğruluk puanı vermez. Sayısal öneriler laboratuvar ölçümü gerektirir.'));
  for(const r of [...linked,...reviews.filter(r=>!linked.includes(r))]){
   const row=make('article',null,'digestRow');
   row.append(make('h4',r.label),make('p',r.findings?.[0]));
   if(linked.includes(r))trace.render(row,r.trace,r.sourceIds,records,1000);
   else row.append(make('p',r.passageRejected||r.trace?'Metin eşleşmedi. İnceleme gerekli.':'Kaynak cümlesi belirtilmedi.','digestMeta'));
   if(r.tests?.[0])row.append(make('p','Deney · '+r.tests[0]));
   if(r.limitations)row.append(make('p','Sınır · '+r.limitations,'digestMeta'));
   box.append(row);
  }
  parent.append(box);
 }
 function drawDigest(parent,d,options={}){
  if(d.recovered)collapse(parent,'Kesinti öncesi notlar · yerel pilot',box=>{
   box.append(make('p',d.recovered.stage+' · '+d.recovered.count+' kaynak kaydı. Model raporu tamamlanmadı. Taslak yerel motorla oluşturuldu.'));
   if(window.StudioJobs?.reviewNotes)window.StudioJobs.reviewNotes(box,d.recovered);
   else for(const x of d.recovered.reviews||[])box.append(make('p',[x.label,x.finding,x.trial].filter(Boolean).join(' · ')));
   for(const title of d.recovered.ideas||[])box.append(make('p','İncelenmemiş aday · '+title));
  });
  const ref=d.proposedSource;
  if(ref&&window.ChemRadar?.clean(ref)){
   const p=make('p','İncelenecek yayın · ');
   const link=make('a',ref.title);link.href=ref.url;link.target='_blank';link.rel='noopener noreferrer';
   p.append(link,make('span',' · '+ref.scope+' · Deneyle uyumu doğrulanmadı.'));parent.append(p);
  }
  if(d.pilotQuestion)parent.append(make('p','Karşılaştırma deneyi · '+d.pilotQuestion,'rdSignal'));
  const x=buildResearchDigest(d,options),section=make('section',null,'researchDigest');
  section.setAttribute('aria-label','Araştırma özeti');
  section.append(make('h3','Araştırma özeti'),make('p',x.offline?'Çevrimdışı çalışma · canlı araştırma yapılmadı.':x.read.length?x.read.length+' içerik alınan kaynak · '+x.methods.length+' deney/proses pasajı içeren kayıt · '+(x.requested?x.reviews+'/'+x.requested+' uzman sonucu':'uzman paneli kaydı yok'):x.sources.length?'Kaynak bağlantıları var; okunmuş kaynak içeriği gösterilemiyor.':'Bu çalışmada alınmış araştırma kaydı yok.','digestStatus'));
  const short=(v,n=260)=>v.length>n?v.slice(0,n).replace(/\s+\S*$/,'')+'…':v;
  const row=(title)=>{const box=make('div',null,'digestRow');box.append(make('h4',title));section.append(box);return box};
  let box=row('Neyi araştırdı?');
  if(x.query)box.append(make('p',short(x.query,280)));
  if(x.providers.length)box.append(make('p',x.providers.join(' · '),'digestMeta'));
  if(!x.query&&!x.providers.length)box.append(make('p','Arama konusu veya sağlayıcı kaydı bulunmuyor.'));
  box=row('Ne buldu?');
  if(x.notes.length){for(const n of x.notes.slice(0,3)){const p=make('p',short(n.text));p.append(make('span',' · AI kaynak yorumu · '),sourceLink(n.source));box.append(p);window.ClaimTrace?.render(box,n.trace,[n.source.id],d.evidence?.sources,1200)}}
  else if(x.read.length){for(const src of [...x.methods,...x.read.filter(s=>!x.methods.includes(s))].slice(0,2)){const p=make('p');p.append(sourceLink(src),make('span',' · '+short(src.excerpt)));box.append(p)}}
  else box.append(make('p','Doğrudan kaynak bulgusu yok. Referans veya bağlantı, okunmuş deney verisi değildir.'));
  box=row('Nasıl yorumladı?');
  if(x.findings.length)for(const f of x.findings.slice(0,2)){const p=make('p',short(f.text));p.append(make('small',' · '+f.label+' (AI uzman görüşü)'));box.append(p)}
  else box.append(make('p','Ayrı uzman bulgusu kaydedilmedi.'));
  panelTrace(section,d);
  if(x.decisions.length){const title=x.local||x.offline?'Yerel pilot önerisi':x.stage==='process'?'Prosese yansıyan taslak karar':'Reçeteye yansıyan taslak karar';box.append(make('strong',title));items(box,x.decisions.slice(0,2),v=>short(v));box.append(make('p','Öneri gerekçesi; doğrudan kaynak–oran eşlemesi veya tesis onayı değildir.','digestMeta'))}
  box=row('Ne doğrulanmalı?');
  if(x.validations.length)items(box,x.validations.slice(0,2),v=>short(v));
  else box.append(make('p','Uygun deney planı, gerçek lot verileri ve tesis koşulları doğrulanmalı.'));
  if(x.unavailable)box.append(make('p',short(x.unavailable),'digestMeta'));
  box.append(make('p','Pilot taslağı; üretim veya mevzuat onayı değildir.','digestMeta'));
  if(x.sources.length||x.findings.length||x.validations.length)collapse(section,'Kaynaklar ve ayrıntılı bulgular',body=>{
   for(const src of x.sources){const p=make('p');p.append(sourceLink(src),make('span',' · '+({fetched:'metin alındı',retrieved:'kayıt/özet',reference:'yerel referans',link_only:'yalnız bağlantı',search_summary:'arama özeti'}[src.liveStatus]||'kaynak')));body.append(p);if(x.read.includes(src))body.append(make('p',src.excerpt,'digestMeta'));if(src.scope)body.append(make('p',src.scope,'digestMeta'));}
   for(const n of x.notes){const p=make('p',n.text+' · AI kaynak yorumu · ');p.append(sourceLink(n.source));body.append(p);window.ClaimTrace?.render(body,n.trace,[n.source.id],d.evidence?.sources,1200);}
   for(const f of x.findings)body.append(make('p',f.label+' · '+f.text));
   if(x.validations.length){group(body,'Doğrulama planı');items(body,x.validations);}
  });
  parent.append(section);
  if(options.stage!=='consult')drawCoverage(parent,d);
 }
 function drawCoverage(parent,d){
  const review=d.report?.coverageReview,rows=array(review?.rows);
  const section=make('section',null,'researchDigest');
  section.setAttribute('aria-label','Teknik kapsam denetimi');
  section.append(make('h3','Yardımcı maddeler ve teknik kapsam'),make('p',review?.complete?'Kapsam başlıkları yanıtlandı · AI teknik kararları; deneysel onay değil.':rows.length?'Kapsam kısmi · koşullu/eksik konular için doğrulama gerekli.':'Bu eski veya yerel çalışmada kapsam incelemesi kaydı bulunmuyor. Canlı yeni çalışma ile değerlendirin.','digestStatus'));
  const labels={included:'Dahil edildi',conditional:'Koşullu · deney gerekli',excluded:'Uygun görülmedi',not_applicable:'Uygulanamaz',missing:'Değerlendirme eksik'};
  // Highlight the specific omissions the user raised; keep the larger checklist expandable.
  const primary=rows.filter(r=>['caramel_acid','caramel_alkali'].includes(r.id));
  const draw=(parent,r)=>{
   const box=make('div',null,'digestRow');
   box.append(make('h4',r.label+' · '+(labels[r.disposition]||'Belirsiz')),make('p',r.rationale),make('p','Doğrulama: '+r.verification,'digestMeta'));parent.append(box);
  };
  for(const r of primary)draw(section,r);
  const rest=rows.filter(r=>!primary.includes(r));
  if(rest.length)collapse(section,'Tüm teknik kontroller · '+rest.length,body=>rest.forEach(r=>draw(body,r)));
  parent.append(section);
 }
 function drawAgents(container,e){
  if(!e?.specialists&&!e?.connectors?.length)return;
  window.PilotReview?.board(container,e);
  const states={retrieved:'veri alındı',authorization_required:'harici yetkilendirme gerekli',unavailable:'erişilemedi',rate_limited:'sağlayıcı kotası',empty:'uygun kayıt alınmadı',not_applicable:'bu talepte uygulanmaz',equivalent_data_source:'eşdeğer veri erişimi',equivalent_calculation:'yerel hesap',completed:'tamamlandı',incomplete:'eksik'};
  collapse(container,'Uzmanlar ve araştırma bağlantıları'+(e.specialists?' · '+e.specialists.completed+'/'+e.specialists.requested+' uzman sonucu':''),body=>{
    if(e.specialists?.parallel)body.append(make('p','Tasarım ve proses birlikte çalıştı. Denetçi ve koordinatör ayrı aşamalardır.'));
   for(const c of e.connectors||[])body.append(make('p',c.name+' · '+(states[c.state]||c.state)+(Number.isFinite(c.records)?' · '+c.records+' kayıt':'')+(Number.isFinite(c.checked)?' · '+c.checked+' kimlik kontrolü':'')+(c.detail?' · '+c.detail:''),'muted'));
    for(const r of e.specialists?.reviews||[]){group(body,r.label+' · '+(states[r.status]||r.status));items(body,r.findings);items(body,r.tests,x=>'Doğrulama: '+x);if(r.limitations)body.append(make('p','Sınır: '+r.limitations));if(r.sourceIds?.length)body.append(make('p','Kaynaklar: '+r.sourceIds.join(', '),'muted'));}
  });
 }
 function drawEvidence(container,d){
  group(container,'Literatür, mevzuat ve açık sektör kaynakları');
  const e=d.evidence||{};if(e.offlineReferences)container.append(make('p','Çevrimdışı kaynak kataloğu: '+e.offlineReferences+' referans. Metinler bu oturumda indirilmedi; mevcut bilgi ve doğrulama notları gösteriliyor.','muted'));container.append(make('p',`Makale kaydı: ${e.literatureFound||0} · Alınan mevzuat metni: ${e.legalFetched||0} · Alınan üretici sayfası: ${e.industryFetched||0}. Makale özeti, üretici beyanı ve resmi belge farklı kanıt türleridir. Kategori ve güncel izin ayrıca doğrulanmalıdır.`,'muted'));
  drawAgents(container,e);
  for(const source of e.sources||[]){const p=make('p');p.append(sourceLink(source),make('span',' · '+({retrieved:'kayıt/özet',fetched:'metin alındı',link_only:'yalnız bağlantı',reference:'yerel referans'}[source.liveStatus]||'kaynak')+(source.provider?' · '+source.provider:'')+(source.citationStatus==='excluded'?' · ATIF ELENDİ':source.citationStatus==='identity_matched'?' · Atıf kimliği eşleşti':'')));container.append(p);}
  if(e.webFound)container.append(make('p','OpenAI web araştırması · '+e.webFound+' atıf. Arama özeti kaynak tam metni veya fabrika validasyonu değildir.','muted'));
  if(e.webWarning)container.append(make('p',e.webWarning,'callout callout-warn'));
  for(const {source,text,trace} of buildResearchDigest(d).notes){const line=make('p','AI kaynak yorumu · ');line.append(sourceLink(source),make('span',' · '+text));container.append(line);window.ClaimTrace?.render(container,trace,[source.id],e.sources,1200);}
  const shelf=researchShelf();if(shelf.length)collapse(container,'Cihazdaki araştırma arşivi ('+shelf.length+')',body=>{body.append(make('p','Önceki çevrimiçi oturumlarda alınan açık kaynak kayıtları. Tarihsel bilgi; yeniden güncellik ve kategori kontrolü gerekir.','muted'));for(const x of shelf){const p=make('p');p.append(sourceLink({...x,id:x.type==='regulatory'?'Mevzuat':x.type==='industry'?'Sektör':'Makale'}),make('span',' · '+x.date.slice(0,10)));if(x.excerpt)p.append(make('span',' — '+x.excerpt));body.append(p)}});
  if(!e.literatureFound)container.append(make('p','İlgili makale kaydı otomatik alınamadı; öneri kaynakla doğrulanmış sayılmaz.','callout callout-warn'));
  items(container,d.report.regulatory,x=>[x.market,x.issue,x.sourceId].filter(Boolean).join(' · '));
 }
 const trialHold=(d,f,kg)=>window.PilotReview?.hold?.(d,f,kg)??'Deney denetimi yüklenemedi. Çalışmayı yeniden açın.';
 const avoid=(d,f)=>!!trialHold(d,f)||!!window.PilotLab?.historyFor?.(d,f)?.failed;
 const needsReview=d=>!!ChemRD.reviewBarrier(d);
 const autoCandidate=d=>needsReview(d)?null:ChemRD.autoDraft(d,f=>!avoid(d,f));
 function applyRecipe(d,index,batch){
   if(needsReview(d))throw Error(ChemRD.reviewBarrier(d));
   const f=d.report.formulations[index];if(!f?.balanced||d.audit?.verdict==='reject'||d.factory&&f.factoryReview?.verdict!=='pilot'||!Number.isFinite(batch)||batch<=0||batch>50000)throw Error('Dengeli, reddedilmemiş pilot ve geçerli kg miktarı gerekli.');
   if(f.kind==='spray_feed'){
    const balance=ChemRD.sprayRecipe(f,batch);
    if(!balance.ok)throw Error(balance.reason);
   }
   const hold=trialHold(d,f,batch);if(hold)throw Error(hold);
   const copy=savePilot(d,index,batch);if(!copy)throw Error('Pilot bu cihazda kaydedilemedi.');
   latest=copy;distribute(copy);
   // A generic pilot is deliberately not silently mapped into incompatible measured or concentrate fields.
   // For supported food families/preparations, use the existing revision-aware project transfer.
   const compatible=!f.localSupplement&&f.complete&&['dry_seasoning','sauce','colorant_preparation'].includes(f.kind)&&d.audit?.verdict==='approve'&&typeof window.applyTechnicalPilot==='function';
   if(compatible){
    const family=f.kind==='dry_seasoning'?'seasoning':f.kind==='sauce'?'sauce':'colorant';
    const ingredients=f.rows.map(r=>({name:r.name,ingredient:r.name,function:r.role,percent:r.pct}));
    const steps=(f.manufacturingSteps?.length?f.manufacturingSteps:[]).map(x=>[x.step,x.equipment,x.settings,x.reason,x.check].filter(Boolean).join(' · '));
    const checks=(f.quality?.length?f.quality:[]).map(x=>[x.test,x.method,x.target].filter(Boolean).join(' · '));
    const phase=f.targetPhase||'',form=f.targetForm||'';
    // Never coerce an unspecified form to a liquid calculator.
    if(family!=='colorant'||(phase&&form&&form!=='auto')){
     const project={source:family==='colorant'?'technical-pilot':'food-product',brief:d.report.title,family,batchKg:batch,targetPh:null,processTemp:null,seconds:null,
      productDesign:{productFamily:family,productType:f.title,targetApplication:d.report.application?.name||'',targetBase:phase,targetForm:form,targetBatchKg:batch,feasibility:'AI pilot taslağı — doğrulama gerekli'},
      selectedAlternative:{title:f.title,formula:ingredients,processSteps:steps,qualityChecks:checks,criticalParameters:f.risks||[]},
      productRecipe:family==='colorant'?null:{productName:f.title,productFamily:family,batchKg:batch,ingredients,processSteps:steps,qualityChecks:checks,criticalParameters:f.risks||[],formulaStatus:'draft',validation:{status:'balanced_draft',totalPercent:100,issues:[]}}};
     try{window.applyTechnicalPilot(project);return 'Pilot kaydedildi ve uyumlu çalışma alanına aktarıldı.'}catch{return 'Pilot kaydedildi. Eski hesap alanları korunarak uzman reçete panosuna aktarıldı.';}
    }
   }
   return 'Pilot kaydedildi ve diğer bölümlere aktarıldı. Ölçüm alanları korunuyor.';
 }
 function profileQuestion(q,target){
  const i=ChemRD.intent(q,target);
  if(!q||i.target!=='extraction'||i.column||/tank|maserasyon|sulu ekstraksiyon|su ile|enzim|ultrason|yağ ile/i.test(q))return q;
  if(val('rdLine')==='bed'&&i.pigment==='anthocyanin')return q+' · kolon tipi ekstraksiyon etil alkol sitrik asit';
  return q;
 }
 function invalidTargets(question,out){
  const {errors}=ChemBrief.targets(question);
  if(!errors.length&&question.length<=4000)return false;
  const note=make('p',question.length>4000?'Talebi 4000 karaktere kısaltın.':errors.slice(0,3).join(' '),'rdHold');
  note.setAttribute('role','alert');
  out.replaceChildren(note);
  return true;
 }
 // One reading for local work, saved jobs and the server comparison.
 const bodyIntent=body=>ChemRD.previewMaterial(body);
 function invalidMaterial(body,out,purpose='design'){
  const i=bodyIntent(body),stops=ChemRD.materialStops(i,purpose);
  if(!stops.length)return false;
  const note=make('p',stops.join(' '),'rdHold');note.setAttribute('role','alert');
  out.replaceChildren(note);
  if(!body.followUp&&materialPanel&&!materialPanel.box.hidden)out.append(button('Girdi ve ürünü netleştir',()=>{compose(true);materialPanel.box.scrollIntoView({block:'center'});materialPanel.box.querySelector('.rdMaterialAsk button,select')?.focus()}));
  return true;
 }
 function project(){
  const material=materialPanel?.value();
  return {...(material?{material}:{}),question:profileQuestion(val('universalBrief'),val('expertTarget')||undefined),manufacturingTarget:val('expertTarget')||undefined,scope:'project',known:{}};
 }
 function gather(scope){
  if(scope==='dashboard'||scope==='project')return project();
  const ids={extract:['exRawMaterial','exTarget'],rnd:['rndAiQuery'],design:['designBrief'],sales:['salesSmartNote','salesQuestion'],prod:['prodAiQuery'],qc:['qcAiQuery'],food:['foodProductBrief']};
  const question=(ids[scope]||[]).map(val).filter(Boolean).join(' · ')||val('universalBrief');
  return {question:scope==='extract'?profileQuestion(question,'extraction'):question,scope:scope==='extract'?'extraction':'project',known:{},manufacturingTarget:scope==='extract'?'extraction':scope==='food'?(ChemRD.intent(question).target!=='colorant'?ChemRD.intent(question).target:val('foodProductFamily')==='sauce'?'sauce':val('foodProductFamily')==='beverage_powder'?'beverage_powder':'seasoning'):undefined};
 }

 const names={ph:'pH',temp:'Sıcaklık (°C)',seconds:'Süre (sn)',batchKg:'Parti (kg)',rawKg:'Kuru hammadde (kg)',ratio:'Solvent/kuru hammadde (kg/kg)',cycles:'Çevrim',minutes:'Süre (dk)',recoveryPct:'Geri kazanım hedefi (%)',dosePct:'Son ürün dozu (% k/k)',targetE1:'Hedef E1% 1cm'};
 const stepsList=[['Ürün önerisi','Hedef ve seçenekler'],['Formülasyon','100 kg reçeteler'],['Üretim prosesi','Seçilen reçetenin prosesi'],['Kalite kontrol','Ölçüm ve deneme'],['Uygulama','Doz ve koşullar'],['Mevzuat','Ülke ve kategori'],['Araştırma','Kaynaklar ve inovasyon']];
 const recipeIndex=d=>Number.isInteger(d.selectedRecipe)&&d.report.formulations[d.selectedRecipe]?d.selectedRecipe:null;
 const view=(parent,title)=>{const n=make('div',null,'expertStage');group(n,title);parent.append(n);return n};
 function collapse(parent,title,fn){const d=make('details',null,'expertMore');d.append(make('summary',title));const content=make('div');fn(content);d.append(content);parent.append(d);return d;}
 function pair(parent,label,text){if(!text)return;const p=make('p');p.append(make('strong',label+' · '),document.createTextNode(text));parent.append(p);}
 // Keep the same DOM when changing density so unsaved measurements survive.
 let expanded=false;
 try{expanded=localStorage.getItem('rdDetail')==='all'}catch{}
 function fold(parent,label,fill){
   const box=collapse(parent,label,fill);
   box.classList.add('rdFold');box.open=expanded;return box;
 }
 function density(panel){
   const toggle=button('',()=>{
     expanded=!expanded;
     try{localStorage.setItem('rdDetail',expanded?'all':'simple')}catch{}
     document.querySelectorAll('.rdDensity').forEach(b=>b.refresh());
   });
   toggle.className='btn rdDensity';
   toggle.refresh=()=>{
     toggle.textContent=expanded?'Sade görünüme geç':'Ayrıntıları aç';
     toggle.setAttribute('aria-expanded',String(expanded));
     panel.classList.toggle('rdSimple',!expanded);
     panel.querySelectorAll('.rdFold').forEach(box=>box.open=expanded);
   };
   toggle.refresh();return toggle;
 }
 // A reading aid only. No release or QC decisions depend on these marks.
 const progress=new WeakMap();
 function reviewList(page,d,f,stage){
   const nodes=[...page.querySelectorAll(stage===2?'.expertProcess>li':':scope > .expertOption')];
   if(!nodes.length)return;
   if(!progress.has(d))progress.set(d,new Map());
   const key=JSON.stringify([recipeIndex(d),d.brief.basisKg,stage,nodes.map(n=>n.textContent)]);
   const book=progress.get(d);
   if(!book.has(key))book.set(key,new Set());
   const read=book.get(key);
   const bar=make('div',null,'rdReadBar'),count=make('span'),meter=make('progress');
   count.setAttribute('role','status');meter.max=nodes.length;meter.setAttribute('aria-label','İnceleme ilerlemesi');
   const refresh=()=>{
     meter.value=read.size;
     count.textContent=read.size+' / '+nodes.length+' incelendi · Bu oturumda, onay sayılmaz';
   };
   const next=button('Sıradaki',()=>{
     const target=nodes.find((n,i)=>!read.has(i));
     if(target){target.focus({preventScroll:true});target.scrollIntoView({block:'center'})}
   });
   next.className='btn';bar.append(count,next,meter);
   (stage===2?nodes[0].parentNode:nodes[0]).before(bar);
   nodes.forEach((node,i)=>{
     node.tabIndex=-1;
     const label=make('label',null,'rdRead'),check=make('input');
     check.type='checkbox';check.checked=read.has(i);
     check.setAttribute('aria-label',(i+1)+'. '+(stage===2?'adımı':'kontrolü')+' inceledim');
     check.onchange=()=>{if(check.checked)read.add(i);else read.delete(i);refresh();next.disabled=read.size===nodes.length};
     label.append(check,make('span','İnceledim'));node.append(label);
   });
   refresh();next.disabled=read.size===nodes.length;
 }
 let openWork, specialistPlan=false,desktopApi=null,desktopOffline=false;
 function applyDesktop(info){
  if(!info||!window.StudioJobs?.attachDesktop?.(info.id,info.personal))return;
  const first=!desktopApi;desktopApi=info;
  // A session started by the Windows launcher exists for AI work, so it opens on that section.
  if(first&&!viewChosen&&activeView==='danisman'&&!latest)showView('pilot',false);
  window.dispatchEvent(new Event('chemlab-provider-ready'));
 }
 async function syncDesktop(){
  window.dispatchEvent(new Event('chemlab-work-changed'));
  if(!desktopApi)return;
  try{
   const r=await fetch('/api/health',{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(6000)});
   if(!r.ok)return;
   const h=await r.json();
   if(h.windowsApi?.id===desktopApi.id&&!desktopApi.ended){
    window.ChemLabAIPaused=h.quota?.paused?.includes('openai')===true;
    applyDesktop(h.windowsApi);
    if(h.windowsApi.personal&&!h.windowsApi.connected){
     requestEpoch++;liveTicket=null;
    }
   }
  }catch{}
 }
 async function approvePlan(body,token){
  const epoch=requestEpoch,version=studioVersion();
  const r=await fetch('/api/expert/preview',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
   body:JSON.stringify(body),signal:AbortSignal.timeout(12000),cache:'no-store',redirect:'error'});
  if(!r.ok)throw Error(r.status===401?'ChemLab oturumu doğrulanamadı.':r.status===422?'Teknik hedefi ve matrisi belirtin.':'İş kapsamı alınamadı. Model çağrılmadı.');
  const {ok,plan,available}=await r.json();
  if(!ok||plan?.version!==1||!Number.isSafeInteger(plan.maxCalls)||!Array.isArray(plan.roles))throw Error('İş kapsamı doğrulanamadı. Model çağrılmadı.');
  const withheld=ChemRD.excludeCodes(plan.exclude);
  const required=[...ChemRD.requirements(body.question).exclude,...ChemRD.excludeCodes(body.priorIntent?.exclude),...ChemRD.excludeCodes(body.stageReview?.topics?.exclude)];
  if(required.some(id=>!withheld.includes(id))||plan.exclude&&JSON.stringify(withheld)!==JSON.stringify(plan.exclude))
   throw Error('Hariç tutulan konular doğrulanamadı. Model çağrılmadı.');
  // The server must return exactly the pair shown on this screen. Anything else stops here.
  const material=body.stageReview||body.measurementReview?null:ChemRD.materialContext(bodyIntent(body));
  if(!body.stageReview&&!body.measurementReview&&JSON.stringify(plan.material??null)!==JSON.stringify(material))
   throw Error('Ticari girdi veya hedef ürün eşleşmedi. Model çağrılmadı.');
  if(body.stageReview&&(!plan.panels||JSON.stringify(plan.stageReview)!==JSON.stringify(StageCoach.validate(body))))
   throw Error('Aşama veya uzman kapsamı değişti. Model çağrılmadı.');
  if(body.measurementReview&&JSON.stringify(plan.measurementReview)!==JSON.stringify(MeasurementReview.validate(body)))
   throw Error('Ölçüm kapsamı değişti. Model çağrılmadı.');
  if(body.useCompanyChecks){
   if(!Array.isArray(plan.archiveChecks)||!el('privateChecks')?.checked)throw Error('Arşiv izni veya kapsamı değişti.');
   window.ChemArchiveLocal.checkTexts(plan.archiveChecks);
   body.archiveChecks=plan.archiveChecks;
  }
  if(desktopApi){
   if(plan.windowsApi?.id!==desktopApi.id)throw Error('Windows oturumu değişti. Uygulamayı yeniden açın.');
   applyDesktop(plan.windowsApi);
   if(available&&!desktopApi.fits)throw Error('Bu inceleme en fazla '+plan.maxCalls+' çağrı gerektiriyor. Windows oturumunda '+desktopApi.remaining+' çağrı kaldı. Model çağrılmadı.');
  }
  if(body.parallelPanels&&plan.parallelPanels!==true)throw Error('İki panel için aynı anda yer ayrılamıyor. Kota ve sunucu koşullarını inceleyin. Model çağrılmadı.');
  if(!available)throw Error(desktopApi?.personal?'Kişisel plan izni, model veya kota kullanılamıyor. Yerel pilot açık.':'OpenAI anahtarı veya kota kullanılamıyor. Yerel pilot açık.');
  if(epoch!==requestEpoch||studioVersion()!==version||window.StudioJobs?.token()!==token)throw Error('Talep, proje veya oturum değişti. Model çağrılmadı.');
  const unit={ph:'pH',temp:'°C',seconds:'sn',batchKg:'kg parti',rawKg:'kg girdi',ratio:'oran',cycles:'çevrim',minutes:'dk',dosePct:'% k/k son ürün dozu',recoveryPct:'% geri kazanım',targetE1:'E1'};
  const values=Object.entries(plan.targets).map(([k,v])=>(k==='dosePct'?v.toLocaleString('tr-TR',{maximumSignificantDigits:15}):fmt(v))+' '+(unit[k]||k));
  const lines=[desktopApi?.personal?'Kişisel ChatGPT planı · En fazla '+plan.maxCalls+' model çağrısı. Plan kotası kullanılır. Kredi ayarlarınızı kontrol edin. API anahtarına geçilmez.':'OpenAI API · En fazla '+plan.maxCalls+' model çağrısı. Gerçek kullanım yanıta bağlıdır. Ücret bilinmiyor. ChatGPT planından ayrıdır.',
   desktopApi?'Windows · '+desktopApi.model+' · Oturumda '+desktopApi.remaining+' çağrı kaldı. Çağrı adedi TL sınırı sağlamaz.':'',
   ...(body.useCompanyChecks?['Onayınıza sunulan arşiv kontrolleri',...window.ChemArchiveLocal.checkTexts(body.archiveChecks),
    ...(body.archiveChecks.length?[]:['Eşleşen kontrol yok.'])]:[]),
   ...(body.stageReview?[plan.stageReview.label+' · '+plan.stageReview.task,
    'Proje · '+StageCoach.summary(plan.stageReview).join(' · '),
    'Tartımlar, proje kodu, arşiv ve ölçümler gönderilmez.']:[]),
   ...(body.measurementReview?[plan.measurementReview.family,...plan.measurementReview.topics.map(x=>x.observation+' · '+x.check)]:[]),
   material?'Ticari girdi · '+[material,...(material.others||[])].map(x=>x.name+' · '+x.label).join(' + ')+'\n'+'Hedef ürün · '+material.target:'',
   withheld.length&&!body.stageReview?'Hariç tutulanlar · '+ChemRD.excludedLabels(plan).join(', '):'',
   'Teknik terimler · '+(plan.terms.join(', ')||'—'),values.length?'Hedefler · '+values.join(' / '):'',
   plan.panels?plan.panels+' panel · '+plan.roles.join(', '):'Bağımsız uzman panelleri kapalı.',
   plan.peerReview?'İki teknik çalışma → ayrı denetim → koordinatör yanıtı. Aynı model, dört panel.':'',
   plan.peerTargets?plan.peerTargets+' teknik rolün ilk bulgusu iki kez incelenir. Kapsam genişledikçe token tüketimi artabilir.':'',
   body.parallelPanels?'Tasarım ve proses istekleri aynı anda başlar. Biri durursa diğeri de ücretlendirilmiş olabilir. Bağımsız denetçi iki yanıtı bekler.':'',
   plan.web?'OpenAI web araştırması dahil.':'',
   'Araştırmada genel teknik kavramlar kullanılır. Modele teknik kontroller, açık kaynak özetleri ve gerekirse aday taslaklar iletilir. Özel arşiv satırları ve tesis kayıtları aktarılmaz.',
   'İnceleme başlatılsın mı?'];
  return confirm(lines.filter(Boolean).join('\n\n'));
 }
 function advisor(page,d,f,index){
  collapse(page,'AI ile konuş · soru sor veya değişiklik iste',p=>{
   const log=make('div'),q=make('textarea'),msg=make('p');
   q.rows=2;q.placeholder='Örn. Bu emülgatörü neden seçtin?';q.setAttribute('aria-label','Danışmana sor');
   msg.setAttribute('role','status');
   const draw=()=>{
    log.replaceChildren();
    for(const h of d.dialog||[])if(h.index===index){log.append(make('strong',h.topic),make('p',h.provider+' · '+h.answer));window.StudioJobs?.activity(log,h.activity);drawDigest(log,{evidence:h.evidence},{stage:'consult'});if(h.evidence){drawAgents(log,h.evidence);for(const src of h.evidence.sources||[]){if(src.citationStatus==='excluded')continue;const row=make('p');row.append(sourceLink(src));log.append(row);}}}
   };
   draw();
   const pendingKey='chemlabConsultPending:'+String(d.projectId||'report')+':'+index;
   const getPending=()=>{try{const j=JSON.parse(sessionStorage.getItem(pendingKey));return j&&/^[a-f0-9]{32}$/.test(j.id)&&Date.now()-j.started<2100000?j:null}catch{return null}};
   const ask=button(getPending()?'Yarım kalan danışmanlığı getir':'Uzmanlara sor · API araştırması',async()=>{
    const token=window.StudioJobs?.token()||sessionStorage.getItem('chemlab_access_token')||val('apiAccessToken');
    if(!token||(!q.value.trim()&&!getPending())){msg.textContent=token?'Sorunu yaz.':'AI ayarlarında erişim anahtarını gir.';return}
    if(!getPending()&&(invalidTargets(q.value,msg)||invalidMaterial({question:q.value,followUp:true,priorIntent:d.brief.intent,manufacturingTarget:d.brief.manufacturingTarget},msg,'dialogue')))return;
    ask.disabled=true;msg.textContent='Yanıt bekleniyor…';
    try{
     const b=d.brief;
     const prev=getPending(),job=prev||{id:Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join(''),started:Date.now()};
     const headers={Authorization:'Bearer '+token,'X-Expert-Job':job.id};
     const payload={consult:true,mode:strategy(),question:q.value,followUp:true,priorIntent:b.intent,priorTerms:b.terms,known:b.known,manufacturingTarget:b.manufacturingTarget,revise:f?.rows?.map(r=>r.name)||[],history:(d.dialog||[]).filter(h=>h.index===index).map(h=>h.topic).slice(-4)};
     const version=studioVersion(),query=q.value;
     if(!prev&&!specialistPlan&&payload.mode==='openai')throw Error('Uzman görev kapsamı doğrulanamadı. İstek gönderilmedi.');
     if(!prev&&specialistPlan&&payload.mode==='openai'){
      msg.textContent='Uzmanlıklar ve çağrı kapsamı belirleniyor…';
      if(!await approvePlan(payload,token)){msg.textContent='İnceleme başlatılmadı.';return}
      if(!page.isConnected||q.value!==query)throw Error('Soru değişti. İstek gönderilmedi.');
     }
     if(!prev)sessionStorage.setItem(pendingKey,JSON.stringify(job));
     let post=!prev,r,failures=0;
     while(Date.now()-job.started<1550000){
      const submit=post;post=false;let response;
      try{response=await fetch(submit?'/api/expert':'/api/expert/status',{method:submit?'POST':'GET',headers:submit?{...headers,'Content-Type':'application/json'}:headers,signal:AbortSignal.timeout(submit?35000:15000),cache:'no-store',body:submit?JSON.stringify(payload):undefined});r=await jobResponse(response);}
      catch{if(++failures>=5)throw Error('Danışmanlık arka planda devam edebilir; aynı işi yeniden sorgula.');await new Promise(resolve=>setTimeout(resolve,3000));continue;}
      if(!response.ok||!r.ok){sessionStorage.removeItem(pendingKey);throw Error(r.error||'Danışmanlık alınamadı.');}
      if(response.status===202&&r.pending){msg.textContent=r.stage||'Uzman araştırması devam ediyor…';await new Promise(resolve=>setTimeout(resolve,3000));continue;}
      sessionStorage.removeItem(pendingKey);break;
     }
     if(!r?.answer)throw Error('Danışmanlık yanıtı henüz hazır değil.');
     if(!page.isConnected||q.value!==query||window.StudioJobs?.token()!==token||studioVersion()!==version)throw Error('Talep, proje veya oturum değişti. Eski danışman yanıtı uygulanmadı.');
     d.dialog=[...(d.dialog||[]),{index,topic:r.topic,answer:r.answer,provider:r.provider,evidence:r.evidence,activity:r.activity}].slice(-16);
     if(latest===d)persist(d,mainStage);
     draw();msg.textContent='Reçete değişmedi. Yeni soru sorabilir veya değişiklik talebini aktarabilirsin.';
    }catch(e){msg.textContent=e.message||'Yanıt alınamadı. Otomatik tekrar yapılmadı.'}finally{void syncDesktop();ask.disabled=false;ask.textContent=getPending()?'Yarım kalan danışmanlığı getir':'Uzmanlara sor · API araştırması'}
   });
   p.append(make('p',(f?.title||'Proje')+' · Son dört teknik konu kullanılır. Modele tanınan terimler ve teknik hedefler gider. Özel bilgi yazma.','muted'),log,q,ask,msg);
   if(f&&!f.column)p.append(button('Yazdığımı revizyona aktar',()=>{
    const target=page.querySelector('[aria-label="AI değişiklik talebi"]');
    if(!target||!q.value.trim()){msg.textContent=target?'Önce değişikliği yaz.':'Reçete adımında bir aday seç.';return}
    target.value=q.value;for(let n=target.parentElement;n&&n!==page;n=n.parentElement)if(n.tagName==='DETAILS')n.open=true;
    target.focus();target.scrollIntoView({block:'center'});
   }));
  });
 }
 function revise(card,d,f,index,scale,stage){
  const box=collapse(card,'AI ile reçete ve prosesi değiştir',p=>{
   const q=make('textarea');q.rows=2;q.setAttribute('aria-label','AI değişiklik talebi');q.placeholder='Örn. Biraz daha sarı olsun, ısı yükünü azalt ve ekleme sırasını değiştir.';
   const msg=make('p');msg.setAttribute('role','status');
   p.append(make('strong',f.title),q,make('p','Yeni aday oluşturur. Eski reçete bu tarayıcıda saklanır. Modele genel teknik terimler gider, mevcut tartımlar gitmez. Özel bilgi yazma.','muted'));
   const chips=make('div',null,'rdToolLinks');
   for(const label of ['Daha sarı','Daha açık','Daha koyu','Daha canlı','Isı yükünü azalt','Ekleme sırasını değiştir','Gliserinsiz','Maliyeti azalt','Az girdi','Kolay üretim','Stabiliteyi artır','Renk gücünü artır']){
    const b=button(label,()=>{q.value=(q.value+' '+label).trim();q.focus()});b.className='btn';chips.append(b)
   }
   const topics=window.PilotLab?.lessons?.(d,f)||[];
   if(topics.length){
    const label='Önceki sapmaları incele · '+topics.join(', ');
    const b=button(label,()=>{if(!q.value.includes(label))q.value=(q.value+' '+label).trim();q.focus()});
    b.className='btn';chips.append(b);
   }
   p.append(chips,button('Yeni AI sürümü oluştur',()=>{
    const kg=Number(scale?.value??d.brief.basisKg);
    if(!q.value.trim()||!(kg>0&&kg<=50000)){msg.textContent='Değişikliği ve geçerli parti miktarını gir.';return}
    if(!window.StudioJobs?.token()&&!sessionStorage.getItem('chemlab_access_token')&&!val('apiAccessToken')){msg.textContent='AI ayarlarından uygulama erişim anahtarını gir. Reçeten korunuyor.';return}
    if(invalidTargets(q.value,msg))return;
    const change={question:q.value,followUp:true,priorIntent:d.brief.intent,manufacturingTarget:d.brief.manufacturingTarget};
    if(invalidMaterial(change,msg))return;
    const copy={...d,autoDraft:false,revisionId:crypto.randomUUID()};delete copy.previous;
    if(!savePilot(copy,index,kg)){msg.textContent='Eski sürüm kaydedilemedi. Cihaz alanını kontrol et.';return}
    const known={...d.brief.known,batchKg:kg};
    const update=ChemBrief.targets(q.value).known;
    if(update.seconds!=null)delete known.minutes;
    Object.assign(known,update);
    start('dashboard',{returnStage:stage===2?2:1,question:q.value,keep:d.brief.revision?.goals,revise:f.rows.map(r=>r.name),previous:copy.revisionId,followUp:true,known,priorTerms:d.brief.terms,priorIntent:d.brief.intent,manufacturingTarget:d.brief.manufacturingTarget,projectId:d.projectId,scope:d.brief.extraction?'extraction':'project'});
   }),msg)
  });
  box.open=stage===1||stage===2;
 }
 function compareVersion(parent,d,f){
  const old=stored().find(x=>x.data.revisionId===d.previous)?.data;
  if(!old)return;
  const prev=activeDraft(old);if(!prev)return;
  const totals=rows=>{const m=new Map();for(const r of rows)m.set(r.name,(m.get(r.name)||0)+r.pct);return m};
  const a=totals(prev.rows),b=totals(f.rows);
  const box=make('section',null,'rdVersionChanges');
  group(box,'Önceki sürümle fark · yüzde puan',prev.title+' → '+f.title);
  let changes=0;
  for(const name of new Set([...a.keys(),...b.keys()])){
   const delta=(b.get(name)||0)-(a.get(name)||0);
   if(Math.abs(delta)>1e-7){changes++;pair(box,name,(delta>0?'+':'')+fmt(delta))}
  }
  if(!changes)box.append(make('p','Girdi oranları aynı. Proses farklarını incele.'));
  collapse(box,'Proses farklarını incele',host=>{
   const describe=s=>[s?.step,s?.equipment,s?.settings,s?.execution,s?.check].filter(Boolean).join(' · ')||'—';
   const before=prev.manufacturingSteps||[],after=f.manufacturingSteps||[];
   let n=0;
   for(let i=0;i<Math.max(before.length,after.length);i++)if(describe(before[i])!==describe(after[i])){
    n++;pair(host,(i+1)+'. önce',describe(before[i]));pair(host,(i+1)+'. şimdi',describe(after[i]));
   }
   if(!n)host.append(make('p','Adım, ekipman, ayar ve kontrol alanları aynı.'));
  });
  box.append(button('Önceki sürümü aç',()=>{if(savePilot(d,recipeIndex(d),d.brief.basisKg))showReport(old,1);else box.append(make('p','Yeni sürüm kaydedilemedi.'))}));
  parent.append(box);
 }
 function snapshot(parent,entry){
  const t=entry.trial,x=entry.f.applicationDose;
  if(!t)return;
  parent.append(make('p',t.focus,'rdSignal'));
  if(entry.doseCheck?.target!=null)pair(parent,'İstenen son ürün dozu',String(entry.doseCheck.target).replace('.',',')+' % k/k · Seri hedefi kapsıyor. Hedefte ölçüm gerekli.');
  if(entry.doseCheck?.state==='inside')pair(parent,'Uzman doz aralığı',entry.doseCheck.range+' · Üç deney noktası aralıkta. Ölçüm ve mevzuat kontrolü gerekli.');
  if(x&&entry.tier!==4&&[x.lowPct,x.startPct,x.highPct].every(Number.isFinite))pair(parent,'Pilot · 1 kg son ürüne',[x.lowPct,x.startPct,x.highPct].map(v=>fmt(v*10)).join(' / ')+' g preparat');
  fold(parent,'Kritik işlem ve ilk ölçüm',body=>{pair(body,'İşlem',t.process);pair(body,'Kontrol',t.check)});
 }
 function recipeCard(parent,d,f,index,choose,entry){
   const card=make('section',null,'expertRecipe');group(card,(entry?entry.status+' · ':'')+(f.title||recipeKinds[f.kind]||'Pilot reçete'),f.reason);
   if(entry){pair(card,'Etiket',entry.codes);pair(card,'Değerlendirme',entry.why);if(!entry.selectable)pair(card,'Yalnız inceleme','Bu koşullarda seçilemez. '+entry.market);}
   window.PilotReview?.flag(card,d,f);
   if(index<0||f.localSupplement)pair(card,'Yerel pilot','Bağımsız AI denetimi yapılmadı.');
   pair(card,'Renk yaklaşımı',f.colorStrategy);pair(card,'Preparat türü',recipeKinds[f.kind]);pair(card,'Faz / form',({oil:'Sürekli yağ',water:'Sulu faz',o_w:'O/W · su sürekli',w_o:'W/O · yağ sürekli',dry_blend:'Kuru karışım',powder:'Toz/besleme'}[f.targetPhase]||f.targetPhase||'')+' · '+(f.targetForm||''));
   items(card,f.phaseCheck?.warnings,x=>'Faz notu: '+x);
   if(f.basis)pair(card,'Kütle esası',f.basis);
   const scale=make('input');scale.type='number';scale.min='0.001';scale.max='50000';scale.step='any';scale.value=f.kind==='spray_feed'?wetBatch(d):d.brief.basisKg||100;
   const label=make('label','Parti / giriş (kg) ');label.append(scale);card.append(label);
   const table=make('table',null,'expertTable'),thead=make('thead'),tr=make('tr');
   for(const text of ['Hammadde / E kodu','%','kg'])tr.append(make('th',text));thead.append(tr);table.append(thead);
   const tbody=make('tbody'),weights=[];
   for(const row of f.rows){
    const line=make('tr'),name=make('td');name.append(make('strong',row.name),make('small',row.identity?.code||'Kimlik doğrulanmalı','expertCode'));
    const stock=ChemRD.stockCandidates(row);if(stock.length)name.append(make('small',stock.filter(x=>x.fit==='candidate').map(x=>x.form+' · '+x.strength).join(' / ')||'Stok formu uyuşmuyor','rdIngredientRole'));if(row.role)name.append(make('small',row.role,'rdIngredientRole'));if(row.form||row.phase)name.append(make('small',[row.form,row.phase].filter(Boolean).join(' · '),'muted'));
    line.append(name,make('td',row.pct==null?'—':fmt(row.pct)));const kg=make('td');weights.push(kg);line.append(kg);tbody.append(line);
    const teach=make('tr'),cell=make('td');cell.colSpan=3;
    fold(cell,'Neden kullanılır? · Alternatifler',body=>{
      if(row.why)body.append(make('p',row.why,'rdIngredientWhy'));
      pair(body,'İşlev',row.role);pair(body,'Preparat ve aplikasyon etkisi',row.effect||'Uygulama testinde doğrula.');
      if(row.substitutes?.length){group(body,'Alternatif hammaddeler');items(body,row.substitutes,x=>[x.name,x.condition].filter(Boolean).join(' · '));}else body.append(make('p','İkame belirtilmedi; doz ve faz uyumu doğrulanmadan değiştirmeyin.'));
      pair(body,'E kodu / statü',row.identity?.note);const stock=ChemRD.stockCandidates(row);if(stock.length){group(body,'Stokta tanımlı ticari formlar');items(body,stock,x=>x.name+' · '+x.form+' · '+x.strength+' · '+(x.fit==='different'?'Farklı form/faz: doğrudan eşdeğer değil':'Form adayı; gerçek lot ve TDS doğrula'));}else if(/pigment|renk/i.test(row.role||''))body.append(make('p','Bu form için stok eşleşmesi bulunmadı; tedarik/kimlik doğrula.','muted'));
      if(row.identity?.source){const link=make('a','AB kimlik listesi (izin anlamına gelmez)');link.href=row.identity.source;link.target='_blank';link.rel='noopener noreferrer';body.append(link)}
    });teach.append(cell);tbody.append(teach);
   }
   const foot=make('tfoot'),total=make('tr'),sum=make('td',f.balanced?'100':'—'),weightTotal=make('td');total.append(make('th','TOPLAM'),sum,weightTotal);foot.append(total);table.append(tbody,foot);
   const spray=f.kind==='spray_feed'?make('p',null,'rdSignal'):null;
   const update=()=>{const n=Number(scale.value),ok=!needsReview(d)&&f.balanced&&n>=0.001&&n<=50000&&(!spray||entry?.selectable);
    if(spray){
     const plan=ChemRD.sprayRecipe(f,n);
     spray.textContent=ok&&plan.ok?'Yaş besleme '+fmt(n)+' kg · Teorik toz '+fmt(plan.theoreticalPowder)+' kg · Ölçülen verim ayrı.':plan.reason||'Kurutma pilotu beklemede.';
    }weights.forEach((g,i)=>g.textContent=ok?fmt(n*f.rows[i].pct/100):'—');weightTotal.textContent=ok?fmt(n):'—';};scale.addEventListener('input',update);update();
   const wrap=make('div',null,'table-wrap');wrap.append(table);card.append(wrap);if(spray)card.append(spray);if(entry)snapshot(card,entry);
   // The dual-engine card reads the same rows. Extraction charges are judged in the line calculator instead.
   if(f.kind!=='extraction_charge'&&!f.column)window.MentorPanel?.attach?.(card,f.rows,{kind:f.kind,phase:f.targetPhase,text:d.brief?.question||'',colour:['colorant_preparation','spray_feed'].includes(f.kind),teach:false});
   if(needsReview(d)){scale.disabled=true;pair(card,'İnceleme',ChemRD.reviewBarrier(d));}
   else if(!f.column)window.PilotLab?.mount(card,d,f,scale,entry);else pair(card,'Kolon hesabı','Proses ekranında stok, çözücü miktarı, debi ve geri kazanımı karşılaştırın.');
   const legal=ChemRD.marketReview(f,d.market||'TR',d.marketCategory||ChemRD.marketCategory(d.brief.intent));if(legal.status==='blocked')card.append(make('p','Pazar/kategori ön taraması: DURDUR. Yalnız araştırma taslağı; mevzuat aşamasında hükmü incele.','rdMarket blocked'));else card.append(make('p','Mevzuat: '+legal.market+' · '+(legal.status==='conditional'?'Koşullu':'Doğrulama gerekli')+'; ayrı aşamada kategori ve kaynak kontrolü.','muted'));
   if(f.balanced)card.append(make('p','%100 kütle dengesi · 100 kg referans; hazırlık kaybı veya ekstraksiyon çıkışı değildir.','muted'));else card.append(make('p','Kütle dengesi geçersiz; aktarılamaz.','callout callout-warn'));
   if(!f.complete)card.append(make('p','Bazı öğretici/proses/QC alanları eksik; üretim taslağı tamamlanmadan gerçek üretimde kullanmayın.','callout callout-warn'));
   if(f.advantages?.length||f.disadvantages?.length||f.useConditions?.length||f.critical?.length)fold(card,'Avantajlar · dezavantajlar · kullanım koşulları',body=>{for(const [label,data] of [['Avantaj',f.advantages],['Dezavantaj',f.disadvantages],['Kullanım',f.useConditions]])if(data?.length){group(body,label);items(body,data)}});
   items(card,f.critical,x=>'Kritik kontrol · '+x);
   items(card,f.risks,x=>'Risk: '+x);
   drawDigest(card,d,{formulation:f,stage:'recipe'});
   if(choose&&f.balanced&&f.phaseCheck?.ok!==false&&d.audit?.verdict!=='reject')card.append(button(recipeIndex(d)===index?'Seçili reçete · prosese geç':'Bu reçeteyi seç · prosese geç',()=>{
    const n=Number(scale.value);if(!Number.isFinite(n)||n<0.001||n>50000){scale.reportValidity();return;}
    const warning=trialHold(d,f,n);if(warning){
     const msg=card.querySelector('.rdTrialFlag')||make('p',null,'rdTrialFlag');
     msg.textContent=warning;msg.hidden=false;if(!msg.parentNode)card.append(msg);msg.scrollIntoView({block:'center'});return;
    }
    choose(index,n);
   }));
   parent.append(card);
 }
 function drawSteps(parent,arr){
   if(!arr?.length){parent.append(make('p','Bu alternatif için üretim adımları henüz yapılandırılmadı. Müşteri prosesini üretim talimatı olarak aktarmayın.','callout callout-warn'));return;}
   const ol=make('ol',null,'expertProcess');
   for(const x of arr){
     const li=make('li');li.append(make('strong',x.step));
     pair(li,'Koşul',x.settings);pair(li,'Kontrol',x.check);
     fold(li,'Uygulama, gerekçe ve hata çözümü',body=>{
       pair(body,'Ekipman',x.equipment);
       if(x.execution&&x.execution!==x.settings)pair(body,'Uygulama',x.execution);
       pair(body,'Neden',x.reason);
       pair(body,'Sapma / düzeltme',x.correction||'Kontrol dışına çıkarsa işlemi durdur, ölçümü doğrula ve ekipman prosedürüne göre yeniden değerlendir.');
       pair(body,'Kayıt',x.record||'Gerçek ölçüm, lot, süre ve sapma.');
     });
     ol.append(li);
   }
   parent.append(ol);
 }
 function drawDose(parent,x){
   if(!x)return;
   const card=make('section',null,'expertRecipe');group(card,x.material+' · '+x.application,fmt(x.lowPct)+'–'+fmt(x.highPct)+' % · Başlangıç '+fmt(x.startPct)+' % ('+fmt(x.mgPerKg)+' mg/kg)');
   const kg=make('input');kg.type='number';kg.min='0.001';kg.max='50000';kg.step='any';kg.value='100';
   const label=make('label','Müşterinin nihai ürünü (kg) ');label.append(kg);const output=make('p');const update=()=>{const n=Number(kg.value);output.textContent=n>0&&n<=50000?'Önerilen tartım: '+fmt(n*x.startPct*10)+' g · Deneme aralığı '+fmt(n*x.lowPct*10)+'–'+fmt(n*x.highPct*10)+' g':'Geçerli kg girin.'};kg.addEventListener('input',update);update();card.append(label,output,make('p',x.reason),make('p',x.method));parent.append(card);
 }
 function drawApplication(parent,d){
   const r=d.report;group(parent,'Müşterinin aplikasyonu — üretim reçetesi değildir');
   const grid=make('div',null,'expertFacts');
   for(const [key,label] of Object.entries({name:'Aplikasyon',matrix:'Matris / faz',targetColor:'Hedef renk',ph:'Müşteri pH varsayımı',thermal:'Müşteri prosesi / sıcaklık',form:'Uygun preparat formu',constraints:'Renk değişimi / stabilite'})){
     if(!r.application?.[key])continue;const tile=make('div');tile.append(make('strong',label),make('span',r.application[key]));grid.append(tile);
   }parent.append(grid);
   group(parent,'Nihai gıdaya renklendirici dozajı','Başlangıç denemesi; ticari preparat bazında, aktif pigment veya yasal limit değildir.');
   const selected=recipeIndex(d),f=selected!==null?r.formulations[selected]:null;
   const check=ChemRD.doseAudit(f,d.evidence?.specialists?.decision,d.brief?.known?.dosePct??d.brief?.intent?.requested?.dosePct);
   if(f&&check?.state==='blocked')parent.append(make('p',check.reason,'rdHold'));
   else if(f?.applicationDose)drawDose(parent,f.applicationDose);else if(f)parent.append(make('p','Seçili reçete için bağlı dozaj yok; aşağıdaki genel aday dozlarını eşdeğer kabul etmeyin.','muted'));
   collapse(parent,'Tüm alternatiflerin uygulama dozları',body=>{
    const arr=ChemRD.rankedOptions(d).filter(x=>x.selectable&&x.f.applicationDose).map(x=>({...x.f.applicationDose,material:x.f.title+' · '+x.codes}));for(const dose of (r.formulations.length||check?arr:r.dosages||[]))drawDose(body,dose);
    if(!arr.length&&!r.dosages?.length)body.append(make('p','Doz denemesi henüz üretilmedi.'));
   });
 }
 // A separate, bounded tabular archive; neither contents nor status leave this browser session.
 let importedArchive=[];
 async function xlsxRows(file){
  if(file.size>4000000)throw Error('XLSX en fazla 4 MB. Büyük çalışma kitaplarını CSV olarak ayırın.');
  const buf=await file.arrayBuffer(),v=new DataView(buf),u=new Uint8Array(buf);let end=-1;
  for(let i=u.length-22;i>=Math.max(0,u.length-65557);i--)if(v.getUint32(i,true)===0x06054b50){end=i;break}
  if(end<0)throw Error('Geçerli XLSX ZIP bulunamadı.');const count=v.getUint16(end+10,true);if(count>300)throw Error('Çok fazla ZIP girdisi.');
  let pos=v.getUint32(end+16,true);const files=new Map(),decode=new TextDecoder();
  for(let k=0;k<count;k++){if(pos+46>u.length||v.getUint32(pos,true)!==0x02014b50)throw Error('ZIP dizini geçersiz.');const method=v.getUint16(pos+10,true),size=v.getUint32(pos+20,true),raw=v.getUint32(pos+24,true),nl=v.getUint16(pos+28,true),extra=v.getUint16(pos+30,true),comment=v.getUint16(pos+32,true),off=v.getUint32(pos+42,true),name=decode.decode(u.slice(pos+46,pos+46+nl));files.set(name,{method,size,raw,off});pos+=46+nl+extra+comment;}
  async function xml(name){const f=files.get(name);if(!f)return null;if(f.raw>2000000||f.size>4000000||f.off+30>u.length||v.getUint32(f.off,true)!==0x04034b50)throw Error('XLSX girdi sınırı.');const start=f.off+30+v.getUint16(f.off+26,true)+v.getUint16(f.off+28,true);if(start+f.size>u.length)throw Error('ZIP veri sınırı.');
   let data=u.slice(start,start+f.size);if(f.method===8){if(typeof DecompressionStream==='undefined')throw Error('Bu tarayıcıda XLSX açılamıyor; CSV olarak kaydedin.');const reader=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();const chunks=[];let size=0;while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>2000000){await reader.cancel();throw Error('Açılmış XLSX boyutu aşıldı.');}chunks.push(value)}data=new Uint8Array(await new Blob(chunks).arrayBuffer())}else if(f.method!==0)throw Error('Desteklenmeyen XLSX sıkıştırması.');
   const s=decode.decode(data);if(/<!DOCTYPE|<!ENTITY/i.test(s))throw Error('Güvenli olmayan XML.');const doc=new DOMParser().parseFromString(s,'application/xml');if(doc.querySelector('parsererror'))throw Error('XML okunamadı.');return doc;
  }
  const sheetNames=[...files.keys()].filter(n=>/^xl\/worksheets\/sheet\d+\.xml$/.test(n));if(sheetNames.length!==1)throw Error('Bir sayfalı şablon gerekli; sayfaları ayrı dosya/CSV olarak aktarın.');
  const ss=await xml('xl/sharedStrings.xml'),strings=ss?[...ss.getElementsByTagNameNS('*','si')].map(n=>[...n.getElementsByTagNameNS('*','t')].map(t=>t.textContent).join('')):[],sheet=await xml(sheetNames[0]),out=[];
  for(const row of sheet.getElementsByTagNameNS('*','row')){if(out.length>=5000)throw Error('Satır sınırı.');const cells=[];for(const c of row.getElementsByTagNameNS('*','c')){const ref=c.getAttribute('r')||'',m=ref.match(/^([A-Z]{1,2})\d+$/);if(!m)throw Error('Geçersiz hücre.');const index=[...m[1]].reduce((a,ch)=>a*26+ch.charCodeAt(0)-64,0)-1;if(index>=30)throw Error('En fazla 30 sütun.');if(c.getElementsByTagNameNS('*','f').length)throw Error('Formüller kabul edilmez; değer olarak yapıştırın.');const kind=c.getAttribute('t'),val=c.getElementsByTagNameNS('*','v')[0]?.textContent||'';cells[index]=kind==='s'?strings[Number(val)]||'':kind==='inlineStr'?[...c.getElementsByTagNameNS('*','t')].map(x=>x.textContent).join(''):val;}out.push(Array.from(cells,v=>v??''));}
  return out;
 }
 function archivePanel(parent,d){
  group(parent,'Yerel reçete arşivi','CSV veya tek sayfalı XLSX şablonunu aç. Özel veriler yalnız bu sekmenin belleğinde kalır; mevcut şifreli şirket arşivi ayrıca korunur.');
  const file=make('input');file.type='file';file.accept='.csv,.xlsx,text/csv';const detail=make('p','Başlıklar: reçete; hammadde; yüzde; durum. Yüzdeyi 0–100 sayı olarak yaz; Excel formülü veya % biçimli 0–1 değer kullanma.','muted');
  const query=make('input');query.type='search';query.placeholder='Benzer reçete ara';query.value=[d?.brief?.intent?.raw,d?.report?.application?.name].filter(x=>x&&x!=='unspecified').join(' ').replaceAll('_',' ');
  const filter=make('select');for(const [id,label] of [['all','Tümü'],['validated','Laboratuvarda doğrulandı (beyan)'],['unverified','Doğrulanmamış']])filter.add(new Option(label,id));const msg=make('p'),results=make('div');
  const paint=()=>{results.replaceChildren();const matches=ChemRD.archiveMatches(importedArchive,query.value,filter.value);msg.textContent=importedArchive.length+' reçete · '+matches.length+' eşleşme';for(const x of matches.slice(0,40)){const original=importedArchive.find(y=>y.title===x.title);collapse(results,x.title+' · '+x.total+'% · '+(x.validated?'Laboratuvar doğrulama beyanı':'Doğrulanmamış'),b=>{items(b,x.rows,r=>r.name+' · '+r.pct+'%');if(!x.balanced)b.append(make('p','Kütle dengesi geçersiz; otomatik aktarım yok.','callout callout-warn'));if(x.declaredVerified)b.append(make('p','Dosyada doğrulanmış yazıyor; kanıt incelenmeden doğrulanmış sayılmaz.'));if(x.balanced)b.append(button(x.validated?'Doğrulama beyanını kaldır':'Laboratuvar verisiyle doğruladım',()=>{if(!original.validated&&!confirm('Bu reçeteyi gerçek laboratuvar sonuçları ve kendi kayıtlarınla doğruladığını beyan ediyor musun?'))return;original.validated=!original.validated;paint()}));});}};
  file.onchange=async()=>{try{const f=file.files[0];if(!f)return;const rows=f.name.toLowerCase().endsWith('.xlsx')?await xlsxRows(f):ChemRD.csvRows(await f.text());importedArchive=ChemRD.archiveRecipes(rows);query.value='';paint()}catch(e){msg.textContent='İçe aktarma başarısız: '+e.message}finally{file.value=''}};
  query.oninput=paint;filter.onchange=paint;parent.append(file,detail,query,filter,msg,results,button('Etkin çalışmayla benzer reçete bul',()=>{const active=d||latest;query.value=[active?.brief?.intent?.raw,active?.report?.application?.name,...(active?.report?.formulations?.[active?recipeIndex(active):0]?.rows||[]).map(r=>r.name)].filter(x=>x&&x!=='unspecified').join(' ').replaceAll('_',' ');paint()}),button('Oturum arşivini temizle',()=>{importedArchive=[];paint()}));paint();
 }
 function toolJump(tab,id){
  legacy=true;document.body.classList.add('rd-legacy');if(el('rdLegacyTools'))el('rdLegacyTools').textContent='Stüdyoya dön';
  internalNav=true;try{document.querySelector('[data-tab="'+tab+'"]')?.click()}finally{internalNav=false;}
  const n=id?el(id):el('tab-'+tab);if(n){for(let p=n;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;n.scrollIntoView({block:'start',behavior:'smooth'});}
 }
 function toolLinks(parent){
  const links=make('div',null,'rdToolLinks');for(const [name,tab,id] of [['QC / renk ölçümü','qc'],['pH laboratuvarı','qc','acidChem'],['Sprey kurutucu','prod','dryerPanel'],['Ekstraksiyon / Brix','extract','brixPanel'],['Hammadde rehberi','catalog'],['Müşteri / satış','sales'],['Proje / numune','projects'],['Şifreli arşiv','archive'],['Mevzuat hesapları','report']]){const b=button(name,()=>toolJump(tab,id));b.className='btn';links.append(b)}parent.append(links);
 }
 function drawMarket(parent,d,f){
  group(parent,'Pazar ve nihai gıda uygunluğu','E kodu = kimlik, izin değil. Kategori belirtilmediyse onay verilmez. Resmî hüküm bulunan sınırlı kurallar çevrimdışı ön taranır.');
  const category=make('select');for(const [id,label] of Object.entries(ChemRD.marketCategories))category.add(new Option(label,id));category.value=d.marketCategory||ChemRD.marketCategory(d.brief.intent);
  const market=make('select');for(const [id,x] of Object.entries(ChemRD.markets))market.add(new Option(x.name,id));market.value=d.market||'TR';
  const grid=make('div',null,'rdQuickCatalog');for(const [label,node] of [['Kesin nihai gıda kategorisi',category],['Hedef pazar',market]]){const l=make('label',label);l.append(node);grid.append(l)}parent.append(grid);
  const output=make('div');parent.append(output);
  const paint=()=>{d.marketCategory=category.value;d.market=market.value;if(latest===d)persist(d,mainStage);output.replaceChildren();
   const list=ChemRD.rankedOptions(d);
   for(const [n,item] of list.entries())pair(output,(n+1)+'. '+item.f.title,item.status+' · '+item.codes+' · '+item.market);
   if(!f){output.append(make('p','Önce bir reçete seç; nihai gıda kategorisini sonra teyit et.'));return;}
   const all=make('div',null,'rdMarketGrid');for(const [id,x] of Object.entries(ChemRD.markets)){const review=ChemRD.marketReview(f,id,category.value);const b=button(x.name+' · '+({blocked:'Kısıt / durdur',pending:'Doğrulama gerekli',conditional:'Koşullu'}[review.status]),()=>{market.value=id;paint()});b.className='btn rdMarket '+review.status;all.append(b)}output.append(all);
   const review=ChemRD.marketReview(f,market.value,category.value);const header=make('p',review.market+' · '+review.category+' · '+({blocked:'KISIT / DURDUR',pending:'DOĞRULAMA GEREKLİ',conditional:'KOŞULLU ÖN TARAMA'}[review.status]),'rdMarket '+review.status);output.append(header);
   for(const x of review.rows){const item=make('div',null,'expertOption');item.append(make('strong',x.name+' · '+x.code),make('p',({blocked:'DURDUR',pending:'BELİRSİZ',conditional:'KOŞULLU',ingredient:'GIDA GİRDİSİ'}[x.status])+' — '+x.note,'rdMarket '+x.status));output.append(item);}
   const a=make('a',review.basis);a.href=review.source;a.target='_blank';a.rel='noopener noreferrer';output.append(a,make('p','Kural inceleme tarihi: '+review.checked+' · '+review.note,'muted'));
  };market.onchange=paint;category.onchange=paint;paint();
 }

 // The default result is a weighing sheet. Technical review stays available on demand.
 function guardBatch(){
  const version=studioVersion(),session=window.StudioJobs?.token();
  return ()=>!busy&&version===studioVersion()&&session===window.StudioJobs?.token();
 }
 function compactRecipes(parent,d,ranked,details,overview,showStation){
   const head=make('div',null,'expertWizardHead');
   head.append(make('h2',d.report.title||'100 kg reçeteler'),make('p','100 kg giriş bazında · Pilot taslakları','muted'));
   if(d.report.application?.matrix)head.append(make('p',d.report.application.matrix,'muted'));
   if(d.factory)head.append(make('p',d.factory.reviewed+' teknik denetimli pilot / '+d.factory.requested+' hedef · '+d.factory.eligible+' aday. Puan yalnız pilot önceliği, üretim onayı değildir.','muted'));
   if(d.audit?.verdict==='reject')head.append(make('p','Denetim reddetti · Üretimde kullanmayın.','callout callout-warn'));
   if(d.aiFailure)head.append(make('p','AI yanıtı alınamadı; yerel pilot taslakları.','callout callout-warn'));
   else if(d.auditError||d.fallback)head.append(make('p','Bağımsız AI denetimi tamamlanmadı.','callout callout-warn'));
   parent.append(head);
   window.StudioJobs?.activity(parent,d.activity);
   window.PilotReview?.link(parent,d);
   window.PilotReview?.board(parent,d.evidence);
   if(showStation&&!needsReview(d)&&d.audit?.verdict!=='reject'){
    const usable=ranked.filter(e=>e.selectable&&e.f.complete&&e.f.balanced&&!e.f.feedOnly&&
     (!d.factory||e.f.factoryReview?.verdict==='pilot')&&!avoid(d,e.f)).map(({f})=>({d,f}));
    window.ChemFeasibility?.mount(parent,usable,guardBatch(),{
     kg:d.brief.known?.batchKg??d.brief.intent?.requested?.batchKg,market:d.market,category:d.marketCategory
    });
   }
   for(const [n,entry] of ranked.entries()){
     const f=entry.f,rows=Array.isArray(f.rows)?f.rows:[];
     const numeric=rows.length>0&&rows.every(row=>Number.isFinite(row.pct)&&row.pct>=0);
     const sum=numeric?rows.reduce((total,row)=>total+row.pct,0):null;
     const valid=entry.selectable!==false&&d.audit?.verdict!=='reject'&&Boolean(f.balanced)&&sum!==null&&Math.abs(sum-100)<=1e-4;
     const card=make('section',null,'expertRecipe');
     group(card,(n+1)+'. '+(f.title||'Pilot reçete'));
     window.PilotReview?.flag(card,d,f);
     if(!valid)card.append(make('p','Tartım yapılamaz · '+(entry.why||'Denetim ve kütle dengesini kontrol edin.'),'callout callout-warn'));
     if(f.factoryReview)card.append(make('p',f.factoryReview.verdict==='pilot'?'OpenAI teknik denetimi · '+f.factoryReview.score+'/100 pilot önceliği · '+f.factoryReview.action:'Denetim tamamlanmadı · '+f.factoryReview.action,'muted'));
     if(f.feedOnly)card.append(make('p','100 kg besleme; nihai ürün reçetesi değil, reaktan dozları doğrulanmadı.','callout callout-warn'));
     if(!entry.selectable)card.append(make('p','Yalnız inceleme · seçilemez.','callout callout-warn'));
     if(f.complete===false&&!f.feedOnly)card.append(make('p','Eksik pilot; üretim onayı yok.','callout callout-warn'));
     if(!f.balanced||sum===null||Math.abs(sum-100)>1e-4)card.append(make('p','Kütle dengesi geçersiz; tartıma uygun değil.','callout callout-warn'));
     const table=make('table',null,'expertTable'),thead=make('thead'),header=make('tr');
     for(const label of ['Hammadde','Oran (%)','Miktar (kg)'])header.append(make('th',label));
     thead.append(header);table.append(thead);
     const body=make('tbody');
     for(const row of rows){
       const tr=make('tr');
       tr.append(make('td',row.name||'Tanımsız hammadde'),make('td',Number.isFinite(row.pct)?fmt(row.pct):'—'),make('td',valid?fmt(row.pct):'—'));
       body.append(tr);
     }
     table.append(body);
     const foot=make('tfoot'),total=make('tr');
     total.append(make('th','TOPLAM'),make('td',sum===null?'—':fmt(sum)),make('td',valid?'100':'—'));
     foot.append(total);table.append(foot);
     const wrap=make('div',null,'table-wrap');wrap.append(table);card.append(wrap);
     if(f.kind!=='extraction_charge'&&!f.column)window.MentorPanel?.attach?.(card,rows,{kind:f.kind,phase:f.targetPhase,text:d.brief?.question||'',colour:['colorant_preparation','spray_feed'].includes(f.kind),teach:false});
     if(valid&&showStation&&f.kind==='spray_feed')drawSpray(card,d,f,wetBatch(d));
     const more=button('Teknik ayrıntılar',()=>details(entry.index));more.className='btn';card.append(more);
     if(valid&&showStation&&f.complete&&!f.feedOnly){
      const version=studioVersion(),session=window.StudioJobs?.token();
      window.PilotReview?.lotHint?.(card,d,f);
      window.PilotReview?.entry(card,d,f,()=>!busy&&version===studioVersion()&&session===window.StudioJobs?.token());
     }
     if(entry.selectable&&showStation){
      const pilot=button('Cihaz ve lot kontrolü',()=>details(entry.index,true));pilot.className='btn';card.append(pilot);
      if(window.ProcessCurve){
       const curve=button('Proses eğrisini izle',()=>details(entry.index,'curve'));curve.className='btn';card.append(curve);
       if(window.StudyPanel){
        const study=button('Deney tasarla',()=>details(entry.index,'study'));study.className='btn';card.append(study);
       }
       if(window.BatchPanel){
        const review=button('Parti düzeltme',()=>details(entry.index,'batch'));review.className='btn';review.dataset.batchIndex=String(entry.index);card.append(review);
       }
      }
     }
     parent.append(card);
   }
   if(!ranked.length)parent.append(make('p','Uygun reçete bulunamadı.','callout callout-warn'));
   drawDigest(parent,d);
   const overviewButton=button('Öneri ve proses incelemesi',overview);overviewButton.className='btn';parent.append(overviewButton);
 }
 function render(container,d,part='all',initial=0){
  container.replaceChildren();const r=d.report;
  const panel=make('div',null,'expertWizard');container.append(panel);let candidatePreview=recipeIndex(d)??ChemRD.rankedOptions(d)[0]?.index;let current=Math.max(0,Math.min(stepsList.length-1,initial));if((current===2||current===3)&&recipeIndex(d)===null)current=1;
  const isMain=container.id==='expertProjectOut';let recipeOnly=true;
  const select=(index,batch)=>{
   if(needsReview(d)||!ChemRD.rankedOptions(d).some(x=>x.index===index&&x.selectable))return;
   d.autoDraft=false;d.selectedRecipe=index;d.brief.basisKg=batch;d.brief.basisSource='pilot-selected';latest=d;persist(d,2);fillExtraction(d);
   if(!savePilot(d,index,batch))panel.prepend(make('p','Pilot bu cihazda kaydedilemedi; oturum içinde devam edin.','callout callout-warn'));
   if(container.closest('.expertStrip')){document.querySelector('[data-tab="dashboard"]')?.click();render(el('expertProjectOut'),d,'all',2);distribute(d);el('expertProjectOut').scrollIntoView({block:'start',behavior:'smooth'});return;}
   distribute(d);current=2;paint();panel.scrollIntoView({block:'start',behavior:'smooth'});
  };
  const jump=i=>{if(i!==1)candidatePreview=recipeIndex(d)??ChemRD.rankedOptions(d)[0]?.index;const wait=(i===2||i===3)&&recipeIndex(d)===null;if(wait)i=1;current=i;paint();if(wait){const n=make('p','Bu adım için önce bir reçete seçin. Otomatik seçim yapılmadı, çünkü koşullar doğrulanmadı.','callout callout-warn rdNeedRecipe');n.setAttribute('role','status');panel.querySelector('.expertSteps')?.after(n)}panel.scrollIntoView({block:'start',behavior:'smooth'})};
  function paint(){
   const baseOrder=ChemRD.rankedOptions(d),ranked=window.PilotLab?.prioritize?.(d,baseOrder)||baseOrder;
   if(d.autoDraft&&recipeIndex(d)!==null&&avoid(d,r.formulations[recipeIndex(d)])){
    d.selectedRecipe=null;d.autoDraft=false;if(current===2||current===3)current=1;
   }
   if(recipeIndex(d)!==null&&!ranked.some(x=>x.index===recipeIndex(d)&&x.selectable)){
    d.selectedRecipe=null;d.autoDraft=false;if(current===2||current===3)current=1;
   }
   panel.replaceChildren();if(isMain){mainStage=current;persist(d,current);}
   if(d.brief.intent?.exclude?.length){
    const notice=make('section',null,'rdExclusions');
    notice.append(make('strong','Hariç tutulanlar · '+ChemRD.excludedLabels(d.brief.intent).join(', ')),
     make('small',ranked.some(x=>x.selectable)?'Bileşim ve taşıyıcıları ürün belgesiyle kontrol edin. Etiket uygunluğu doğrulanmadı.':
     'Kısıtlara uyan seçilebilir pilot yok. Alternatif bileşen, form ve işlevi belirtin.'));
    panel.append(notice);
   }
   window.MaterialPanel?.heading(panel,d,{details:true});
   if(current===1&&recipeOnly){
    compactRecipes(panel,d,ranked,(index,openStation)=>{
     candidatePreview=index;recipeOnly=false;paint();
     if(openStation){
      const sheet=Array.from(panel.querySelectorAll('[data-pilot-sheet]')).find(n=>!n.closest('[hidden]'));
      if(sheet){
       if(openStation==='batch')return window.BatchPanel.reveal(sheet);
       if(['curve','study'].includes(openStation))sheet.addEventListener('toggle',()=>{
        const curve=sheet.querySelector(openStation==='study'?'[data-study]':'[data-process-curve]');
        if(curve){curve.open=true;curve.scrollIntoView({block:'start'})}
       },{once:true});
       sheet.open=true;sheet.scrollIntoView({block:'start'});
      }
     }
    },()=>{recipeOnly=false;jump(0);},isMain);
    if(isMain)window.StageCoach?.mount(panel,d,recipeIndex(d)??-1,current,reviewMeasurement);
    return;
   }
   const heading=make('div',null,'expertWizardHead');
   heading.append(make('p','ÜRETİM HEDEFİ · '+(targetNames[d.brief.manufacturingTarget]||'Pilot taslağı'),'expertEyebrow'),make('h2',r.title||'Ar-Ge çalışma planı'),make('p',d.status==='offline-pilot'?(d.aiFailure?'Yerel reçete · AI yanıtı alınamadı':'Çevrimdışı mühendislik taslağı · model çağrısı yapılmadı'):d.reviewed?(d.factory?'OpenAI ayrı teknik denetimi tamamlandı · Pilot taslağı':'Ortak denetim tamamlandı · Pilot taslağı'):d.audit?.verdict==='reject'?'Denetçi reddetti · Revizyon gerekli':d.audit?'Teknik denetim var · Pilot doğrulama gerekli':'Pilot önerisi · Bağımsız denetim yok','muted'));const idLine=make('p',(d.projectId?'Çalışma '+d.projectId+' · ':'')+(d.brief.intent?.phase==='oil_solution'?'Gerçek yağ çözeltisi':d.brief.intent?.phase==='oil_continuous'?'Yağ sürekli faz':d.brief.intent?.phase==='water_solution'?'Gerçek sulu çözelti':d.brief.intent?.phase==='water_continuous'?'Su sürekli faz':'Üretim hedefi')+' · 100 kg referans','expertIdentity');heading.append(idLine);if(r.application?.name&&d.brief.manufacturingTarget==='colorant')heading.append(make('p',r.application.name,'rdApplicationName'));
   if(d.autoDraft&&activeDraft(d))heading.append(make('p','Otomatik çalışma taslağı · '+activeDraft(d).title+' · Proses ve kalite planı hazır. Üretim onayı bekler.','rdSignal'));
   if(d.previous&&recipeIndex(d)!==null)heading.append(make('p','AI sürümü · reçete ve proses birlikte güncellendi. Değişiklikleri kontrol et.','muted'));
   if(d.aiFailure)heading.append(make('p',d.aiFailure+' Yeni AI isteği gönderilmedi.','callout callout-warn'));
   if(d.fallback)heading.append(make('p',d.fallback.message+' Raporu Gemini hazırladı. Bağımsız denetim yapılmadı.','callout callout-warn'));
   else if(d.auditError)heading.append(make('p','OpenAI reçetesi korundu. Gemini denetimi '+(d.auditRetried?'bir ek denemeye rağmen ':'')+'tamamlanamadı. '+d.auditError+' Reçete ve proses ön taslak olarak kullanılabilir; bağımsız denetim yapılmadı. Aynı raporu tekrar göndermek zorunda değilsin.','callout callout-warn'));
   const groupIndex=[0,1,2,3,4,3,4][current];
   const metrics=make('div',null,'rdMetrics');
   for(const [label,value] of [['Alternatif',String(ranked.length)],['Parti',fmt(d.brief.basisKg||100)+' kg'],['Aşama',(groupIndex+1)+' / 5']]){const m=make('div');m.append(make('span',label),make('strong',value));metrics.append(m)}heading.append(metrics);panel.append(heading);
   const guide=make('div',null,'rdFocusLine');
   const tasks=['Seçenekleri karşılaştır','Tartımları kontrol et','İşlem sırasını incele','Test planını incele','Uygulama dozunu incele','Pazarı ve sınırları kontrol et','Kaynakları incele ve kaydet'];
   guide.append(make('strong',(groupIndex+1)+' / 5'+' · '+tasks[current]),density(panel));
   panel.append(guide);
   const nav=make('nav',null,'expertSteps');nav.setAttribute('aria-label','Uzman çalışma aşamaları');
   const groups=['Öneri','Reçete','Proses','Kontrol','Sonuç'];
   nav.style.gridTemplateColumns='repeat(5,minmax(0,1fr))';
   groups.forEach((name,n)=>{
    const b=make('button',null,groupIndex===n?'expertStep current':'expertStep');
    b.type='button';b.setAttribute('aria-label',(n+1)+'. '+name);
    b.append(make('span',String(n+1),'rdStepNum'),make('span',name,'rdStepName'));
    if(groupIndex===n)b.setAttribute('aria-current','step');
    b.style.flex='1 1 0';b.style.minWidth='0';b.style.paddingInline='1px';b.onclick=()=>jump(n);nav.append(b);
   });
   panel.append(nav);
   if(groupIndex>=3){
    const sub=make('div',null,'rdToolLinks');
    for(const n of groupIndex===3?[3,5]:[4,6]){
     const b=button(n===6?'Maliyet ve araştırma':stepsList[n][0],()=>jump(n));
     b.className=current===n?'btn btn-primary':'btn';b.setAttribute('aria-pressed',String(current===n));sub.append(b);
    }
    panel.append(sub);
   }
   if(isMain)requestAnimationFrame(()=>{const tab=nav.children[groupIndex];if(tab)nav.scrollLeft=tab.offsetLeft-nav.offsetLeft-(nav.clientWidth-tab.offsetWidth)/2});
   const f=recipeIndex(d)!==null?r.formulations[recipeIndex(d)]:null;
   if(current>1&&ranked.length){
    const compare=make('select');compare.setAttribute('aria-label','Sıralı reçeteleri incele');
    compare.add(new Option('Reçeteleri karşılaştır · '+ranked.length+' seçenek',''));
    ranked.forEach((x,n)=>compare.add(new Option((n+1)+'. '+x.status+' · '+x.f.title+' · '+x.codes,String(x.index))));
    compare.onchange=()=>{if(compare.value!==''){candidatePreview=Number(compare.value);jump(1);panel.querySelector('.rdRecipeCards')?.scrollIntoView({block:'start'});}};
    compare.style.width='100%';panel.append(compare);
   }
   const active=ranked.find(x=>x.index===recipeIndex(d));
   if(f&&active&&current!==5&&current!==1){
    const strip=make('section',null,'expertSelected');
    strip.append(make('strong',(d.autoDraft?'Otomatik taslak · ':'Seçili · ')+f.title+' · '+fmt(d.brief.basisKg)+' kg'),make('p',active.codes+' · '+active.market),make('p',active.status+' · '+active.why,'rdRepeat'));
    if(current!==0&&current!==1)strip.append(button('Tüm seçenekleri karşılaştır',()=>jump(0)));
    window.PilotReview?.flag(strip,d,f);
    panel.append(strip);
   }
   const page=view(panel,stepsList[current][0]+' · '+stepsList[current][1]);
   const shown=current===1?ranked.find(x=>x.index===candidatePreview):active;
   if(d.brief.intent?.makeCaramel){
    page.append(make('p',r.title+' · Yüzdeler yalnız besleme içindir. Net ürün ve reaktan dozları doğrulanmadı.','rdSignal'));
    if(shown?.f?.feedOnly){
     page.append(make('p',shown.f.reason));
     if(current===1||current===2)collapse(page,'Reaktör kütle dengesi · gerçek ölçümler',box=>{
      const fields=['Besleme (kg)','Onaylı yardımcı toplamı (kg)','Sonradan eklenen su (kg)','Buhar ve gaz çıkışı (kg)','Filtre, numune ve hat kaybı (kg)'].map((title,k)=>{
       const field=make('input'),label=make('label',title);field.inputMode='decimal';
       if(!k)field.value=String(d.brief.basisKg||100);label.append(field);box.append(label);return field;
      });
      const output=make('p');output.setAttribute('role','status');box.append(output);
      const calculate=()=>{
       const values=fields.map(x=>/^\d+(?:[.,]\d+)?$/.test(x.value.trim())?Number(x.value.replace(',','.')):NaN);
       const [feed,aux,add,vap,loss]=values,total=feed+aux+add,net=total-vap-loss;
       output.textContent=!values.every(Number.isFinite)?'Her değeri ayrı gir. Kullanılmadıysa 0 yaz.':!(net>0&&feed>0&&Number.isFinite(total))?'Giriş ve çıkış miktarlarını kontrol et.':'Hesaplanan net '+fmt(net)+' kg · '+shown.f.rows.map(x=>x.name+' %'+fmt(feed*x.pct/total)).join(' · ')+' · Yardımcılar %'+fmt(100*aux/total)+' · Son su %'+fmt(100*add/total)+' (tüm girişler üzerinden). Kimyasal saflık hesabı değildir.';
      };
      fields.forEach(field=>field.oninput=calculate);calculate();
     });
    }
    if(r.advice&&current!==0)page.append(make('p',r.advice));
    if(current<2&&shown?.f&&shown.index===recipeIndex(d))page.append(button('Üretim adımlarını incele',()=>jump(2)));
   }
   if(d.brief.intent?.sourceCode)page.append(make('p',d.brief.intent.sourceCode+' · Ekstraksiyon bir ara aşamadır. Saflaştırma, kalıntı ve kimlik doğrulaması gerekir.','rdSignal'));
   if(isMain){
    window.StudioJobs?.activity(page,d.activity);
    if(current!==0){window.PilotReview?.link(page,d);window.PilotReview?.board(page,d.evidence)}
    window.StageCoach?.mount(page,d,shown?.index??-1,current,reviewMeasurement);
    advisor(page,d,shown?.f,shown?.index??-1);
    if(shown?.selectable&&current!==1)window.FactoryLab?.mount(page,d,shown.f,shown.index,guardBatch());
   }
   if(current<=1&&ChemRD.purpleDrink(d.brief.intent))page.append(make('p',ChemRD.purplePlan(d.brief.intent).context,'rdSignal'));
   if(current===1)page.append(button('Tüm reçeteleri karşılaştır · '+ranked.length,()=>jump(0)));
   if(isMain&&current===0){
    window.PilotReview?.link(page,d);
    if(d.status==='hold'||d.status==='review')window.PilotReview?.board(page,d.evidence);
   }
   if(isMain&&current===3&&shown?.selectable&&!shown.f.feedOnly){
    const version=studioVersion(),session=window.StudioJobs?.token();
    window.PilotReview?.entry(page,d,shown.f,()=>!busy&&version===studioVersion()&&session===window.StudioJobs?.token());
   }
   if(isMain&&shown?.f&&current<=3)window.PilotLab?.review?.(page,d,shown.f);
   if(isMain&&!d.brief.intent?.makeCaramel&&current<=3&&window.ChemCompany)window.ChemCompany.open(page,d.brief.intent||{},current===1?ranked.find(x=>x.index===candidatePreview)?.f:f,current,d.brief.basisKg,d,ranked.map(x=>x.f),!!shown?.selectable&&d.audit?.verdict!=='revise');
   if(current===0){
     page.append(make('p',r.summary),make('p','Deneme önceliği faz, talep, stok formu ve pazar ön kontrolüne göre sıralanır. Aynı düzeydeki sıra ölçülmüş performans değildir. E kodları kimlik adayıdır.','muted'));
     if(d.status!=='offline-pilot')pair(page,'Model yorumu',r.recommendation);
     const tools=make('div');window.PilotLab?.compare(tools,ranked);const optionGrid=make('div',null,'rdOptionGrid');page.append(optionGrid);
     ranked.forEach((entry,n)=>{
      const {f:opt,index:i}=entry,c=make('div',null,'expertOption');
      group(c,(n+1)+'. '+entry.status+' · '+opt.title,entry.codes);
      if(i<0||opt.localSupplement)pair(c,'Yerel pilot','AI denetimi yok');
      if(opt.balanced)pair(c,opt.feedOnly?'100 kg besleme':'100 kg giriş',opt.rows.map(row=>row.name+' %'+fmt(row.pct)+' · '+fmt(row.pct)+' kg').join(' · '));
      window.PilotReview?.flag(c,d,opt);
      const past=window.PilotLab?.historyFor?.(d,opt);
      if(past?.failed||past?.passed)pair(c,'Benzer denemeler',past.passed+' başarılı · '+past.failed+' başarısız. Oran ve lotu karşılaştır.');
      snapshot(c,entry);pair(c,'Pazar',entry.market);
      if(!entry.selectable||entry.index===recipeIndex(d))pair(c,'Neden',entry.why);
      if(opt.risks?.length)pair(c,'Risk',opt.risks.join(' '));
      fold(c,'Artılar, eksiler ve kullanım',c=>{
      if(entry.selectable&&entry.index!==recipeIndex(d))pair(c,'Neden',entry.why);
      if(opt.colorStrategy!==opt.reason)pair(c,'Yaklaşım',opt.colorStrategy);
      for(const [label,arr] of [['Avantaj',opt.advantages],['Dezavantaj',opt.disadvantages],['Koşul',opt.useConditions]])if(arr?.length)pair(c,label,arr.join(' '));
      const helpers=opt.rows.filter(row=>ChemRD.rowPhase(row.name,row.form,row.phase)==='emulsifier');
      for(const row of helpers)pair(c,row.name,[row.effect,row.substitutes?.[0]?.name&&'İkame adayı · '+row.substitutes[0].name,row.substitutes?.[0]?.condition].filter(Boolean).join(' '));
      });
      c.append(button(entry.selectable?'Reçeteyi incele':'Koşulları ve reçeteyi incele',()=>{candidatePreview=i;jump(1);panel.querySelector(".rdRecipeCards")?.scrollIntoView({block:"start"})}));optionGrid.append(c);
     });
     page.append(tools);
     if(d.brief.intent?.pistachio&&!d.brief.intent.emulsion&&!d.brief.intent.noCode)pair(page,'Fıstık tonu',ChemRD.pistachioTone);
     if(r.rejectedFormulations?.length){group(page,'Elenenler');items(page,r.rejectedFormulations,x=>x.title+' · '+x.issues.join(' · '));}
     if(r.formulationNote)page.append(make('p',r.formulationNote,'muted'));if(d.status!=='offline-pilot'&&r.formulations.length<3)page.append(button('Ayrı çevrimdışı alternatifleri incele',()=>{const local=ChemRD.localReport(d.brief.intent);showReport(local,0)}));
     if(r.alternatives?.length)fold(page,'Ek seçenekler ve gerekçeler',body=>items(body,r.alternatives,a=>[a.title,a.why,a.tradeoff].filter(Boolean).join(' · ')));
     collapse(page,'Müşteri koşullarını incele',x=>drawApplication(x,d));collapse(page,'Doğrudan laboratuvar ve arşiv araçları',toolLinks);
   }else if(current===1){
     const simple=button('Sadece 100 kg tartım tabloları',()=>{recipeOnly=true;paint();});simple.className='btn';page.append(simple);
     page.append(make('p','Her seçenek 100 kg toplam giriş / %100 formül bazındadır. Parti miktarını istersen değiştirebilirsin.','muted'));
     const selectors=make('div',null,'rdRecipePicker'),cards=make('div',null,'rdRecipeCards');page.append(selectors,cards);
     ranked.forEach((entry,n)=>{
      const {index:i,f:option}=entry,b=make('button',null,'rdRecipeChip');b.type='button';
      b.append(make('span',(n+1)+'. '+entry.status+(recipeIndex(d)===i?' · Seçili':''),'rdRecipeLabel'),make('strong',option.title||'Pilot reçete'),make('small',entry.codes));
      b.onclick=()=>{candidatePreview=i;paint();panel.querySelector('.rdRecipeCards')?.scrollIntoView({block:'start'})};selectors.append(b);
      recipeCard(cards,d,option,i,entry.selectable?select:null,entry);
      if(entry.selectable&&isMain)window.FactoryLab?.mount(cards.lastElementChild,d,option,i,guardBatch());

      if(!entry.selectable){
       const box=cards.lastElementChild;
       group(box,'Pilot prosesi');drawSteps(box,option.manufacturingSteps||[]);
       group(box,'Kalite kontrol');items(box,option.quality,x=>[x.test,x.method,x.target].join(' · '));
       if(option.applicationDose&&entry.tier!==4)drawDose(box,option.applicationDose);
       box.append(button('Karşılaştırmaya dön',()=>jump(0)));
      }
     });
     function preview(){for(const [n,b] of [...selectors.children].entries()){const on=ranked[n].index===candidatePreview;b.setAttribute('aria-pressed',String(on));b.classList.toggle('current',on);cards.children[n].hidden=!on;}}
     if(ranked.length){
       preview();
       requestAnimationFrame(()=>{const chip=selectors.querySelector('.current');if(chip)selectors.scrollLeft=chip.offsetLeft-selectors.firstElementChild.offsetLeft;});
     }
     if(!ranked.length){if(d.brief.intent?.column)pair(page,'Kontrol',r.summary);page.append(make('p','Uygun üretim reçetesi alınamadı. Yeni talep veya alternatif iste.','callout callout-warn'));if(d.status!=='offline-pilot')page.append(button('Aynı hedefi çevrimdışı dene',()=>{const local=ChemRD.localReport(d.brief.intent);showReport(local,0)}));}
   }else if(current===2){
     if(f){pair(page,'Üretilecek preparat',f.title);if(f.column)pair(page,'Güvenlik','Kapalı ve uygun tesis, onaylı çalışma aralıkları ve kalıntı kontrolü gerekir. Etanollü akışı doğrudan kurutmayın.');
     if(f.kind==='spray_feed'){
      if(isMain)drawSpray(page,d,f,wetBatch(d));
      pair(page,'Tartım esası','Adımlardaki örnek kütleler 100 kg referansa aittir. Seçili parti için kurutma dengesindeki tartımları kullanın.');
     }
     drawSteps(page,f.manufacturingSteps);
     if(f.extractionPlan&&Object.values(f.extractionPlan).some(Boolean)){group(page,'Ekstraksiyon ve konsantrasyon planı');for(const [key,label] of Object.entries({rawBasis:'Hammadde ve baz',solvent:'Solvent / miktar',ratio:'Katı–sıvı oranı',pH:'pH',temperature:'Ürün sıcaklığı',time:'Temas süresi',separation:'Ayırma',evaporation:'Evaporasyon uç noktası',massBalance:'Kütle dengesi'}))pair(page,label,f.extractionPlan[key]);}const calc=fold(page,'Hesaplar ve senaryolar',body=>drawPilotNumbers(body,f,d.brief.basisKg));
     if(!calc.lastElementChild.childElementCount)calc.remove();if(f.kind==='extraction_charge'&&f.powderPlan){group(page,'Ekstraktı toza dönüştür');drawPowderSteps(page,f.powderPlan);}else if(f.kind==='extraction_charge'){const cat=ChemRD.catalogue.find(c=>c.id===d.brief.intent?.raw);if(cat?.route==='oil'){page.append(make('p','Yağlı ekstraktın gerçek pigment ve yağ içeriği ölçüldükten sonra ayrı O/W besleme pilotu oluşturulur.','muted'),button('Ayrı yağ pigmenti sprey pilotu aç',()=>{const local=ChemRD.localReport(ChemRD.intent(cat.name+' sprey kurutma','colorant'));showReport(local,0)}));}}items(page,f.risks,x=>'Risk: '+x);
     if(recipeIndex(d)===0&&r.parameters?.length)collapse(page,'İlk seçeneğin ek üretim parametreleri',x=>items(x,r.parameters,a=>[a.name,a.value,a.reason,a.verify].filter(Boolean).join(' · ')));
     if(active?.selectable&&!f.column&&!f.localSupplement&&f.complete&&f.phaseCheck?.ok!==false&&d.audit?.verdict==='approve'&&ChemRD.marketReview(f,d.market||'TR',d.marketCategory||ChemRD.marketCategory(d.brief.intent)).status!=='blocked'){const msg=make('p');page.append(button('Seçili pilotu hesaplama alanlarına aktar',()=>{if(!confirm('Seçili reçete için uyumlu hesap alanları güncellensin mi? Mevcut proje sürümlenir; üretim onayı değildir.'))return;try{msg.textContent=applyRecipe(d,recipeIndex(d),d.brief.basisKg)}catch(e){msg.textContent=e.message}}),msg);}
     }
     drawDigest(page,d,{formulation:f,stage:'process'});
   }else if(current===3){
     if(f?.quality?.length)for(const check of f.quality){const c=make('div',null,'expertOption');group(c,check.test);pair(c,'Yöntem',check.method);pair(c,'Pilot hedef',check.target);page.append(c);}
     else page.append(make('p','Seçilen reçete için kalite planı eksik; deneme öncesi tamamla.','callout callout-warn'));
     collapse(page,'Laboratuvar araçlarını aç',toolLinks);group(page,'Doğrulama denemeleri');items(page,r.verification);if(r.questions?.length)collapse(page,'Doğrulanacak eksik bilgiler',x=>items(x,r.questions));
   }else if(current===4)drawApplication(page,d);
   else if(current===5)drawMarket(page,d,f);
   else{
     drawDigest(page,d,{formulation:f});drawEvidence(page,d);collapse(page,'Excel / CSV reçete arşivi',x=>archivePanel(x,d));if(r.alternatives?.length){group(page,'Alternatif teknoloji ve inovasyon');items(page,r.alternatives,x=>[x.title,x.why,x.tradeoff].filter(Boolean).join(' · '));}if(d.audit){group(page,d.audit.provider==='openai'?'OpenAI teknik denetimi':d.audit.provider==='local'?'Yerel teknik denetim':'Gemini teknik denetimi',d.audit.summary);items(page,d.audit.findings,x=>[x.issue,x.action].filter(Boolean).join(' → '));}
     const follow=make('textarea');follow.rows=2;follow.placeholder='Örn. Bu pigment yerine ne kullanabilirim?';const out=make('div');
     page.append(follow,button('Danışmana sor',()=>{if(!follow.value.trim())return;start('dashboard',{question:follow.value,followUp:true,priorTerms:d.brief.terms,priorIntent:d.brief.intent,projectId:d.projectId,known:d.brief.known,manufacturingTarget:d.brief.manufacturingTarget,scope:d.brief.extraction?'extraction':'project'},out)}),out);
     page.append(button('Seçili pilotu kaydet',()=>{if(f)savePilot(d,recipeIndex(d),d.brief.basisKg)}));
     page.append(button('Reçete ve üretim planını indir (.txt)',()=>{
      if(!f)return;const parts=[r.title,f.title,...(window.MaterialPanel?.lines(d)||[]),active.codes,active.market,active.why,'Parti: '+d.brief.basisKg+' kg',...f.rows.map(x=>x.name+' | '+(x.identity?.code||'')+' | '+x.pct+'% | '+fmt(d.brief.basisKg*x.pct/100)+' kg | '+x.role+' | '+x.why+' | '+x.effect+' | İkame: '+(x.substitutes||[]).map(v=>v.name+': '+v.condition).join('; ')),...(f.manufacturingSteps||[]).map(x=>[x.step,x.equipment,x.settings,x.reason,x.check,x.execution,x.correction,x.record].filter(Boolean).join(' · ')),...(f.extractionPlan?Object.entries(f.extractionPlan).map(([k,v])=>k+': '+v):[]),...(f.kind==='spray_feed'?sprayLines(ChemRD.sprayRecipe(f,wetBatch(d))):f.powderPlan?['Kurutma planı (100 kg besleme, senaryo): '+JSON.stringify(f.powderPlan)]:[]),...(f.quality||[]).map(x=>[x.test,x.method,x.target].join(' · ')),'Pilot taslağı; üretim onayı değildir.'];
      const a=make('a');const url=URL.createObjectURL(new Blob([parts.join('\n')],{type:'text/plain;charset=utf-8'}));a.href=url;a.download='ChemLab-Pilot-Recete.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
     }));
   }
   if(isMain&&current===0&&!shown&&ranked.length)page.append(button('Reçeteleri ve AI düzenleyiciyi aç',()=>jump(1)));
   if(isMain&&shown&&[0,1,2,3].includes(current)){
    const bar=make('div',null,'rdToolLinks');
    const lab=button(current===1?'Seç ve renk tonu ayarla':'Renk tonu ayarla',()=>{
     if(current===1){
      const kg=Number(panel.querySelector('.expertRecipe:not([hidden]) input[type=number]')?.value);
      if(!(kg>0&&kg<=50000)){lab.textContent='Geçerli parti kg gir';return}
      select(shown.index,kg);
     }
     if(current!==3)jump(3);
     const target=[...panel.querySelectorAll('summary')].find(x=>x.textContent.includes('Renk danışmanı · ne eklemeliyim?')||x.textContent.includes('Muadil ve ton ayarı'));
     if(target){for(let n=target.parentElement;n&&n!==panel;n=n.parentElement)if(n.tagName==='DETAILS')n.open=true;target.scrollIntoView({block:'start'});}
    });
    if(shown.selectable&&!shown.f.column&&window.PilotLab?.decision){
     lab.className='btn';bar.append(lab);
     page.append(bar);
    }
    if(shown.index>=0&&!shown.f.column&&shown.f.rows?.length){
     const colourVersion=studioVersion();
     if(window.ColourAdvisor?.mount)window.ColourAdvisor.mount(page,{
      current:()=>!busy&&colourVersion===studioVersion()&&page.isConnected,
      recipe:shown.selectable&&shown.f.complete&&!shown.f.feedOnly?{title:shown.f.title,rows:shown.f.rows.map(({name,pct})=>({name,pct}))}:null,
      phase:({o_w:'water_continuous',w_o:'oil_continuous',dry_blend:'dry',powder:'dry'}[shown.f.targetPhase]||(['water_solution','oil_solution','water_continuous','oil_continuous'].includes(d.brief.intent?.phase)?d.brief.intent.phase:({oil:'oil_continuous',water:'water_continuous'}[shown.f.targetPhase]||'unknown'))),matrix:({mayonnaise:'sauce',tomato_sauce:'sauce',snack:'sauce'}[d.brief.intent?.app]||d.brief.intent?.app),pigment:shown.f.rows.map(r=>window.ColourAdvisor.pigmentOf(r.name)).find(x=>x!=='other')||'other',series:d.projectId||'',onRevision:query=>{
       const box=page.querySelector('[aria-label="AI değişiklik talebi"]');
       if(box){box.value=query;for(let n=box.parentElement;n&&n!==page;n=n.parentElement)if(n.tagName==='DETAILS')n.open=true;box.focus();box.scrollIntoView({block:'center'})}
     }});
     revise(page,d,shown.f,shown.index,{get value(){return current===1?panel.querySelector('.expertRecipe:not([hidden]) input[type=number]')?.value:d.brief.basisKg}},current);
    }else if(shown.f.column)pair(page,'Kolon çalışması','Özel kolon hesabını Proses ekranından düzenle. Yeni AI raporu için Talebi düzenle seçeneğini kullan.');
   }
   if(d.previous&&current<=2){
    if(f&&shown?.index===recipeIndex(d))compareVersion(page,d,f);
    else page.append(button('Önceki sürümü aç',()=>{const old=stored().find(x=>x.data.revisionId===d.previous)?.data;if(old)showReport(old,1)}));
   }
   if(active&&f&&current>=2){
    fold(page,'Karar gerekçesi ve alternatif',page=>{
    pair(page,'Neden',active.why);
    pair(page,'Avantaj',f.advantages?.join(' '));pair(page,'Sınırlama',f.disadvantages?.join(' '));
    const alt=ranked.find(x=>x.selectable&&x.index!==active.index);
    if(alt)pair(page,'Alternatif',alt.f.title+' · '+alt.why);
    });
    if(f.critical?.length)pair(page,'Dikkat',f.critical.join(' '));
   }
   if(f&&active&&[0,2,3,4,6].includes(current))window.PilotLab?.decision?.(page,d,f,current);
   if(current>=2&&active&&f&&!f.column)window.PilotLab?.mount(page,d,f,null,active);
   if(f&&(current===2||current===3))reviewList(page,d,f,current);
   const flow=[0,1,2,3,5,4,6],at=flow.indexOf(current);
   const bottom=make('div',null,'expertBottom');
   if(at>0){const prev=button('← Geri',()=>jump(flow[at-1]));prev.className='btn';bottom.append(prev)}
   if(at<flow.length-1&&current!==1){
    const next=flow[at+1];
    bottom.append(button('Sonraki · '+(next===6?'Maliyet ve araştırma':stepsList[next][0])+' →',()=>jump(next)));
   }
   panel.append(bottom);
  }
  paint();
 }
 function distribute(d){
  document.body.classList.add('rd-active');
  const mapping={rnd:1,prod:2,qc:3,sales:4,design:0,report:5,extract:2,food:1};
  for(const scope of Object.keys(mapping)){
   const tab=el('tab-'+scope);if(!tab)continue;let section=el('expert-report-'+scope);
   if(!section){section=make('section',null,'card expertStrip');section.id='expert-report-'+scope;tab.prepend(section)}
   section.replaceChildren(make('p','AKTİF ÇALIŞMA · '+(d.projectId||'Pilot'),'expertEyebrow'),make('h3',d.report.title),make('p',recipeIndex(d)===null?'Henüz alternatif seçilmedi.':d.report.formulations[recipeIndex(d)].title+' · '+fmt(d.brief.basisKg)+' kg · '+ChemRD.codeSummary(d.report.formulations[recipeIndex(d)])),button('Aktif çalışmaya dön · '+stepsList[mapping[scope]][0],()=>goMain(mapping[scope])));
  }
 }
 function fillExtraction(d){
  if(d.brief.manufacturingTarget!=='extraction')return;
  const c=ChemRD.catalogue.find(x=>x.id===d.brief.intent?.raw);
  const f=d.report.formulations[recipeIndex(d)];if(!c||!f?.extractionPlan)return;
  const planned={exRawMaterial:c.name,exTarget:c.pigment,exSolvent:f.column?'ethanol_water':c.route==='oil'?'oil':'water',exProductForm:d.brief.intent.form==='powder_sd'||d.brief.intent.form==='dry_blend'?'powder':'liquid',exTemp:f.extractionPlan.temperature,exTime:f.extractionPlan.time,exPh:f.column?.ph??c.ph};
  // Keep measured pH, temperature and time separate from proposed process conditions.
  const names={exRawMaterial:'Kaynak',exTarget:'Hedef',exSolvent:'Çözücü',exProductForm:'Form',exTemp:'Önerilen °C',exTime:'Önerilen süre',exPh:'Önerilen pH'};
  const plannedText=Object.entries(planned).filter(([,v])=>v!=null&&!Number.isNaN(v)).map(([k,v])=>names[k]+' '+v).join(' · ');
  for(const key of ['exRawMaterial','exTarget']){
   const field=el(key);if(field&&!field.value.trim()&&planned[key])field.value=planned[key];
  }
  const note=el('exMassBalance');
  if(note)note.textContent='Taslak · '+plannedText+'. Ölçüm ve tesis ayarları değiştirilmedi. Proses aralıklarını reçetede doğrulayın.';
 }
 // A scale change recalculates planned weights only. Never replace a lab
 // reading with a recipe assumption or copy observations into model context.
 const wetBatch=d=>d.brief.basisSource==='pilot-selected'?d.brief.basisKg:
  d.brief.known?.batchKg??d.brief.intent?.requested?.batchKg??d.brief.basisKg??100;
 const sprayDrafts=new WeakMap();
 const sprayLabel={extract:'Ana girdi',carrier:'Taşıyıcı',water:'İlave su'};
 const sprayFmt=x=>x==null?'Ölçüm yok':fmt(x)+' %';
 function sprayLines(plan){
  if(!plan.ok)return ['Kurutma hesabı durdu · '+plan.reason];
  return ['Yaş besleme · '+fmt(plan.batch)+' kg · Reçete varsayımları',
   ...plan.parts.map(r=>[sprayLabel[r.group],r.name,fmt(r.kg)+' kg','KM %'+fmt(r.km),fmt(r.dryKg)+' kg kuru madde'].join(' · ')),
   'Toplam kuru madde · '+fmt(plan.dryKg)+' kg (%'+fmt(plan.feedKM)+')',
   'Taşıyıcının kuru maddedeki payı · %'+fmt(plan.carrierDryShare),
   'Besleme suyu · '+fmt(plan.waterKg)+' kg',
   'Hedef nem · %'+fmt(plan.moisture)+' · Kayıpsız teorik toz · '+fmt(plan.theoreticalPowder)+' kg',
   'Teorik su uzaklaştırma · '+fmt(plan.theoreticalWaterRemoval)+' kg',
   ...(plan.collectedScenario==null?[]:['Geri kazanım varsayımıyla toz · '+fmt(plan.collectedScenario)+' kg']),
   'Gerçek toz verimi ve renk retansiyonu için ayrı ölçüm gerekir.'];
 }
 function drawSpray(parent,d,f,batch){
  const plan=ChemRD.sprayRecipe(f,batch);
  if(!plan.ok){parent.append(make('p',plan.reason,'rdHold'));return}
  const guard=guardBatch(),session=window.StudioJobs?.token();
  const box=make('details',null,'expertMore rdSpray'),body=make('div');
  box.append(make('summary','Kurutma dengesi · '+fmt(batch)+' kg yaş besleme'),body);
  parent.append(box);
  const lines=sprayLines(plan),summary=make('div',null,'rdSprayStats');
  for(const [name,value] of [['Kuru madde',plan.dryKg],['Teorik toz',plan.theoreticalPowder],['Uzaklaşan su',plan.theoreticalWaterRemoval]]){
   const stat=make('div');
   stat.append(make('small',name),make('b',fmt(value)+' kg'));summary.append(stat);
  }
  body.append(summary,make('p','Hedef nem %'+fmt(plan.moisture)+' · Taşıyıcı payı kuru bazda %'+fmt(plan.carrierDryShare)+'. Kayıpsız hesap, ölçüm bekleniyor.'));
  collapse(body,'Tartım ve kuru madde hesabı',p=>{
   for(const line of lines)p.append(make('p',line));
   pair(p,'Hesap','Her girdinin kütlesi × KM yüzdesi / 100 toplanır. Teorik toz bu toplamın (1 − hedef nem / 100) değerine bölümüdür.');
   pair(p,'Plan',f.powderPlan.note);
   pair(p,'Hava giriş / çıkış senaryosu',f.powderPlan.inlet+' / '+f.powderPlan.outlet);
  });
  const fields=[
   ['feedKg','Tartılan besleme (kg)'],['feedKM','Ölçülen besleme KM (%)'],
   ['powder','Toplanan toz (kg)'],['powderMoisture','Ölçülen toz nemi (%)'],
   ['feedStrength','Besleme E1%'],['powderStrength','Toz E1%']
  ];
  const scope=JSON.stringify([d.projectId,d.revisionId,plan.parts,plan.moisture]);
  const saved=sprayDrafts.get(f);
  const values=saved?.scope===scope&&saved.sameUser()?saved.values:{};
  const grid=make('div',null,'rdCalcGrid'),out=make('div',null,'rdSprayResult');
  const input={};
  body.append(make('h4','Pilot ölçümleri'),make('p','İlk dört alanı ölçümle doldurun. Renk için aynı yöntemle, tartılan numune bazında iki E1% girin. Brix değerini KM yerine kullanmayın.'),grid,out);
  out.setAttribute('role','status');
  for(const [key,title] of fields){
   const label=make('label',title),x=make('input');
   x.inputMode='decimal';x.maxLength=19;x.autocomplete='off';x.setAttribute('aria-label',title);
   x.value=values[key]??'';input[key]=x;label.append(x);grid.append(label);
  }
  function measure(){
   const raw={};
   for(const [key,title] of fields){
    const s=input[key].value.trim();
    if(s&&!/^\d+(?:[,.]\d+)?$/.test(s))throw Error(title+' alanında birimsiz sayı girin.');
    raw[key]=s?Number(s.replace(',','.')):null;
   }
   return raw;
  }
  function calculate(){
   const raw=measure();
   if(Object.values(raw).every(x=>x==null))return null;
   const r=ChemDrying.observeSpray(plan,raw);
   return ['KM geri kazanımı · '+sprayFmt(r.dryRecovery),
    'Kuru bazda renk retansiyonu · '+sprayFmt(r.retained),
    'Toplam renk geri kazanımı · '+sprayFmt(r.colourRecovery),
    'Toplanan KM · '+fmt(r.recoveredDry)+' kg · Toplanmayan KM · '+fmt(r.uncollectedDry)+' kg',
    'Plana göre fark · '+fmt(r.massDelta)+' kg besleme · '+fmt(r.solidsDelta)+' yüzde puan KM',
    ...r.warnings];
  }
  function refresh(){
   out.replaceChildren();download.disabled=true;
   if(!guard()){out.textContent='Çalışma veya oturum değişti. Pilotu yeniden açın.';return}
   try{
    const measured=calculate();
    if(!measured){out.textContent='Gerçek verim ve renk retansiyonu bilinmiyor.';return}
    for(const line of measured)out.append(make('p',line));
    download.disabled=false;
   }catch(e){out.textContent=e.message}
  }
  const download=button('Plan ve ölçümleri indir',()=>{
   refresh();if(download.disabled||!box.isConnected)return;
   const content=['Kurutma pilotu · '+f.title,'Proje · '+d.projectId+' · Sürüm · '+(d.revisionId||'yerel'),...(window.MaterialPanel?.lines(d)||[]),...lines,
    'Operatör girdileri',...fields.map(([key,title])=>title+' · '+(input[key].value.trim()||'Ölçüm yok')),
    ...calculate(),'Pilot karşılaştırması. Üretim ve kalite onayı verilmedi.'];
   const a=make('a'),url=URL.createObjectURL(new Blob([content.join('\n')],{type:'text/plain;charset=utf-8'}));
   a.href=url;a.download='ChemLab-Kurutma-Pilotu.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
  const reset=button('Ölçümleri temizle',()=>{
   if(!guard()||!confirm('Bu kurutma denemesindeki geçici ölçümler temizlensin mi?'))return;
   for(const [k,x] of Object.entries(input)){x.value='';delete values[k]}
   sprayDrafts.delete(f);grid.dispatchEvent(new Event('input'));refresh();
  });
  reset.className='btn';
  body.append(make('p','Kaydetmediğiniz girişler geçicidir. Ölçümleri saklamak için numune seçin veya raporu indirin.','muted'),download,reset);
  window.SprayHistory?.mount(body,{d,f,batch,guard,measure,grid,openProject:(id,active)=>{
   if(!active())return;
   toolJump('projects','projectPassword');
   window.dispatchEvent(new CustomEvent('chemlab-show-spray',{detail:{id,active}}));
  }});
  grid.addEventListener('input',()=>{
   if(guard()){
    for(const [k,x] of Object.entries(input))values[k]=x.value;
    sprayDrafts.set(f,{scope,values,sameUser:()=>session===window.StudioJobs?.token()});
   }
   refresh();
  });
  box.addEventListener('toggle',()=>{if(box.open)refresh()});
  refresh();
 }
 function numberFields(parent,labels,values,compute){
  const grid=make('div',null,'rdCalcGrid'),fields=[];
  labels.forEach((label,i)=>{const l=make('label',label);const x=make('input');x.type='number';x.step='any';x.min='0';x.value=String(values[i]??'');l.append(x);grid.append(l);fields.push(x)});
  const output=make('div',null,'rdCalcResult');parent.append(grid,output);
  const update=()=>compute(fields.map(x=>x.value===''?NaN:Number(x.value)),output);fields.forEach(x=>x.addEventListener('input',update));update();return fields;
 }
 function drawPilotNumbers(parent,f,batch=100){
  if(f.kind==='spray_feed')return;
  if(f.column){
   const v=f.column;
   pair(parent,'Ekipman sınırı','Tesisin onaylı çalışma aralığı girilmeden sıcaklık, basınç ve debi atanmaz. Aşağıdaki hesaplar kapasite karşılaştırmasıdır.');
   group(parent,'Kolon hesabı · değiştirilebilir senaryo','İlave çözücüde kütle yüzdesi. Stok ve su değerleri varsayımdır. Hesap ana reçeteyi değiştirmez.');
   const params=numberFields(parent,['Hammadde kg','Çözücü kg / kg','Etanol stok %','Hedef etanol %','Sitrik stok %','Hedef aktif asit %'],[v.raw*batch/100,v.ratio,v.stock,v.target,v.acid,v.active],(a,out)=>{
    const x=ChemRD.columnMass(...a);
    out.textContent=x?'Etanol stoku '+fmt(x.alcohol)+' kg · saf etanol '+fmt(x.pure)+' kg · sitrik stok '+fmt(x.citric)+' kg · su '+fmt(x.water)+' kg · toplam giriş '+fmt(x.total)+' kg':'Stok gücü, asit ve hedeflerle geçerli su dengesi kurulamadı.';
   });
   group(parent,'Yatak ve solvent geri kazanımı','Hacim ve debi tesiste ölçülür. EBCT boş yatak temas süresidir. Gerçek kalış süresi ve güvenli işletme limiti değildir.');
   const run=numberFields(parent,['Yatak L','Debi L/saat','Çözücü yoğunluğu kg/L','Geri alınan kg','Geri alınan etanol %'],[null,null,null,null,null],([bed,flow,rho,recovered,purity],out)=>{
    const x=ChemRD.columnMass(...params.map(e=>e.value===''?NaN:Number(e.value)));
    const y=x&&ChemRD.columnRun(bed,flow,x.liquid,rho);
    let note=y?fmt(y.bv)+' BV/saat · EBCT '+fmt(y.ebct)+' dk · bir geçiş '+fmt(y.hours)+' saat':'Yatak, debi ve yoğunluk girin.';
    if(x&&recovered>=0&&purity>=0&&purity<=100){
     const recovery=recovered*purity/x.pure;
     note+=recovery>100||recovered>x.total?' · Geri kazanım bilançosu tutarsız.':' · Saf etanol geri kazanımı %'+fmt(recovery);
    }
    out.textContent=note;
   });
   group(parent,'Fraksiyonun katkısı','Aynı marker ve ölçüm yöntemi. Analizler aynı kütle bazında mg/kg olmalı. Tüm çıkışlar ölçülmeden toplam verim hesaplanmaz.');
   numberFields(parent,['Hammadde kg','Giriş mg/kg','İlk kesit kg','İlk kesit mg/kg','Son kesit kg','Son kesit mg/kg'],[v.raw*batch/100,null,null,null,null,null],([m,a,k,b,l,c],out)=>{
    if(![m,a,k,b,l,c].every(x=>x>=0&&Number.isFinite(x))||!m||!a||!k||!l){out.textContent='İki kesitin analizini ve kütlesini girin.';return;}
    const first=k*b,last=l*c;
    out.textContent=first+last>m*a||l+k>batch?'Giriş aşıldı. Birimleri, nem bazını ve tartımları kontrol edin.':'İki kesitte geri kazanım %'+fmt(100*(first+last)/(m*a))+' · Son kesit katkısı '+fmt(100*last/(m*a))+' yüzde puan · Birleşik güç '+fmt((first+last)/(k+l))+' mg/kg. Ek solvent geri kazanım maliyetiyle kıyaslayın.';
   });
   params.forEach(e=>e.addEventListener('input',()=>run[0].dispatchEvent(new Event('input'))));
   return;
  }
  const a=f.extractionCalc,p=f.powderPlan;let actualConc=null,actualKM=null,scaled=null,refreshScale=()=>{};
  if(a){
   group(parent,'Sıvı konsantre · kuru madde dengesi',a.assumptions);
   numberFields(parent,['Filtrat (kg)','Başlangıç KM (%)','Hedef KM (%)'],[a.filtrateKg*batch/100,a.startKM,a.targetKM],([m,b,t],out)=>{
    const r=ChemRD.solidsBalance(m,b,t);out.textContent=r?'Teorik konsantre '+fmt(r.concentrate)+' kg · Uzaklaştırılacak su '+fmt(r.evaporated)+' kg':'Geçerli KM ve kütle gir; hedef girişten düşük olmamalı.';actualConc=r?.concentrate??null;actualKM=r?t:null;refreshScale();
   });
   if(a.targetBrix!=null){group(parent,'Görünür Brix · bağımsız hesap','Refraktometre eşdeğeridir, gerçek KM veya pigment verimi değildir.');numberFields(parent,['Filtrat (kg)','Giriş °Bx','Hedef °Bx'],[a.filtrateKg*batch/100,a.initialBrix,a.targetBrix],([m,b,t],out)=>{const r=ChemRD.brixBalance(m,b,t);out.textContent=r?'Optik Brix varsayımıyla '+fmt(r.concentrate)+' kg · Su eşdeğeri '+fmt(r.evaporated)+' kg':'Geçerli Brix hedefi gir.'})}
   else parent.append(make('p','Bu protein ekstraktında Brix uç nokta değildir; gravimetrik KM ve fikosiyanin saflığı ölçülür.','muted'));
  }
  if(!p)return;
  group(parent,'Sprey kurutma · besleme reçetesi',p.note);
  pair(parent,'Kurutma taşıyıcısı',p.carrier);pair(parent,'Giriş/çıkış havası',p.inlet+' / '+p.outlet);
  const fields=numberFields(parent,['Konsantre (kg)','Konsantre KM (%)','Taşıyıcı (kg)','Taşıyıcı KM (%)','İlave su (kg)','Hedef nem (%)','KM geri kazanım (%)'],[p.extractKg,p.extractKM,p.carrierKg,p.carrierKM,p.addedWater,p.moisture,p.recovery],(v,out)=>{
   const r=ChemRD.powderBalance(...v.slice(0,6),Number.isNaN(v[6])?null:v[6]);out.textContent=r?'Besleme '+fmt(r.feedKg)+' kg · KM %'+fmt(r.feedKM)+' · Teorik toz '+fmt(r.theoreticalPowder)+' kg · Örnek toplanan '+(r.collectedScenario==null?'bilinmiyor':fmt(r.collectedScenario)+' kg')+' · Uzaklaşan teorik su '+fmt(r.theoreticalWaterRemoval)+' kg · Taşıyıcı / kuru katı %'+fmt(r.carrierDryShare):'Geçerli besleme ve nem değerleri gir.';
  });
  if(a){scaled=make('p',null,'rdCalcResult');const recalc=()=>{if(actualConc==null||actualKM==null||p.extractKg<=0){scaled.textContent='Önce geçerli konsantre hesabı gerekir.';return}const ratio=actualConc/p.extractKg,carrier=p.carrierKg*ratio,water=p.addedWater*ratio;const r=ChemRD.powderBalance(actualConc,actualKM,carrier,p.carrierKM,water,p.moisture,p.recovery);scaled.textContent=r?'Bu ekstraksiyonun teorik konsantresini kullanırsan: '+fmt(actualConc)+' kg konsantre + '+fmt(carrier)+' kg taşıyıcı + '+fmt(water)+' kg su → '+fmt(r.theoreticalPowder)+' kg teorik toz (%'+fmt(r.feedKM)+' besleme KM).':'Bu kütlelerle besleme kurulamadı.'};refreshScale=recalc;recalc();parent.append(scaled,button('Konsantreyi besleme hesabına uygula',()=>{if(actualConc==null)return;const r=actualConc/p.extractKg;[actualConc,actualKM,p.carrierKg*r,p.carrierKM,p.addedWater*r,p.moisture,p.recovery].forEach((v,i)=>fields[i].value=v);fields[0].dispatchEvent(new Event('input'));}));}
 }
 function drawPowderSteps(parent,p){
  drawSteps(parent,[
   {step:'Besleme girdilerini tart',equipment:'Terazi, KM analizi',settings:'100 kg bağımsız örnek: '+p.extractKg+' kg konsantre + '+p.carrierKg+' kg '+p.carrier+' + '+p.addedWater+' kg su. Yukarıda gerçek KM ile yeniden hesapla.',reason:'Taşıyıcı kuru katısını ve pigment konsantresini ayır.',check:'KM, Brix (uygunsa), renk gücü.'},
   {step:'Taşıyıcıyı hidrate et',equipment:'Ceketli karıştırıcı',settings:'Suya taşıyıcıyı azar azar ekle; 20–40°C pilot, TDS süresi; pigmenti ısıdan ayrı tut.',reason:'Topaklanmayı önle, viskozite ve kuruma davranışını düzenle.',check:'Tam hidratasyon, köpük, viskozite. İkame: maltodekstrin/gam arabik; Tg ve taşıyıcı KM hesabını yenile.'},
   {step:'Konsantreyi ekle ve filtrele',equipment:'Kapalı tank ve filtre',settings:'Soğutulmuş taşıyıcıya konsantreyi yavaş ekle; 10–20 dk pilot; nozul açıklığına uygun filtrasyon.',reason:'Homojen atomizasyon; pigment ısı/oksijen kaybını azalt.',check:'pH, KM, besleme viskozitesi, tortu, renk.'},
   {step:'Kurutma ve toplama',equipment:'Pilot kurutucu, siklon',settings:'Giriş '+p.inlet+'; çıkış '+p.outlet+'. Debiyi çıkış sıcaklığı, nozul ve ekipman kapasitesiyle ayarla.',reason:'Nem, yapışma ve renk retansiyonu dengesini bul.',check:'Gerçek toz nemi, aw, duvar kaybı, renk ve toplama kütlesi. Toz güvenliği ve tesis SOP.'},
   {step:'Soğutma ve son QC',equipment:'Nem kontrollü kuru alan ve ambalaj',settings:'Tozu nem ve ışıktan koruyarak soğut; kapalı nem bariyerli ambalaj.',reason:'Topaklanmayı ve pigment oksidasyonunu sınırla.',check:'Nem, aw, akış, rehidrasyon, renk gücü, mikrobiyoloji ve raf ömrü validasyonu.'}
  ]);
 }
 function activeDraft(d){return d.report.formulations[recipeIndex(d)]}
 function showReport(d,stage=0){
  showView('pilot');
  if(d.report?.formulations?.length&&d.report.formulations.every(f=>f.kind==='spray_feed')&&d.brief.basisSource!=='pilot-selected'){
   const kg=wetBatch(d);
   if(Number.isFinite(kg)&&kg>=.001&&kg<=50000)d.brief.basisKg=kg;
  }
  if(recipeIndex(d)===null){
   const idx=autoCandidate(d);
   if(idx!==null){d.selectedRecipe=idx;d.autoDraft=true;fillExtraction(d);}
  }
  legacy=false;document.body.classList.remove('rd-legacy');if(el('rdLegacyTools'))el('rdLegacyTools').textContent='Laboratuvar araçları';d.projectId=d.projectId||Date.now().toString(36).slice(-6).toUpperCase();latest=d;persist(d,stage);distribute(d);compose(false);goMain(stage);}
 function runLocal(body=project()){
  if(busy)return;if(!body.question?.trim()){el('expertProjectOut').textContent='Yapmak istediğin ürünü veya hedef rengi yaz.';return;}
  if(invalidTargets(body.question,el('expertProjectOut')))return;
  const i=bodyIntent(body);
  const design=!body.consult&&body.aim!=='problem'||body.aim==='idea';
  if(invalidMaterial(body,el('expertProjectOut'),design?'design':'dialogue'))return;
  const d=ChemRD.localReport(i);d.brief.known={...i.requested};
  const adviser=window.ChemAdviser;
  const screening=adviser?.diagnose(body.question);
  const aim=screening?.batch?'problem':body.aim||(body.consult?(/sorun çözme/.test(body.question)?'problem':'idea'):'product');
  if(aim!=='product'||screening?.hold){
   const out=el('expertProjectOut');
   if(!adviser){out.textContent='Yerel inceleme modülü yüklenemedi.';return}
   const failed=f=>avoid(d,f);
   const attached=watchChoice&&body.question===watchChoice.question?watchChoice.source:null;
   const signature=()=>JSON.stringify([project(),watchChoice?.source?.url,document.querySelector('.rdAim [aria-pressed=true]')?.id,localStorage.getItem(activeKey)]);
   const before=signature();
   const active=screening?.batch&&window.BatchPanel?restore()?.data:null;
   const batchChoices=active?ChemRD.rankedOptions(active).filter(e=>e.selectable).map(e=>({
    title:e.f.title,open:()=>{
     if(busy||signature()!==before){out.textContent='Talep veya proje değişti. Yeniden inceleyin.';return}
     latest=active;compose(false);goMain(1);
     const link=out.querySelector('[data-batch-index="'+e.index+'"]');
     if(link)link.click();else out.prepend(make('p','Kaynak reçete kullanılamıyor. Kayıtlı çalışmayı kontrol edin.'));
    }
   })):[];
   adviser.screen({out,body:{...body,aim},engine:ChemRD,report:d,make,button,collapse,failed,batchChoices,current:()=>!busy&&signature()===before,onSelect:(index,trial)=>{
    if(busy||signature()!==before||!adviser.ideas(ChemRD,d,failed).options.some(o=>o.index===index)){
     out.textContent='Talep, proje veya deneme geçmişi değişti. Fikirleri yeniden inceleyin.';return;
    }
    d.selectedRecipe=index;d.autoDraft=false;d.pilotQuestion=trial;
    if(attached){d.proposedSource=attached;d.pilotQuestion=attached.trial+' '+trial;}
    fillExtraction(d);showReport(d,1);
   }});
   return;
  }
  showReport(d,d.report.formulations.length?1:0);
 }
 function personalNotice(){return window.OpenAIWork?.planNotice?.(desktopApi)||''}
 function openAccess(){
  if(!desktopApi?.personal&&window.ChemDesk&&el('linkKey')&&!val('apiAccessToken')&&!window.StudioJobs?.token?.()){go('ayar');el('linkKey').scrollIntoView({block:'center'});el('linkKey').focus({preventScroll:true});return}
  showView('pilot');
  if(desktopApi?.personal){
   compose(true);el('studioService')?.scrollIntoView({block:'center'});return;
  }
  const box=el('studioAccess');if(!box)return;
  compose(true);box.open=true;box.scrollIntoView({block:'center'});box.querySelector('button')?.focus();
 }
 function outFor(scope){if(scope==='dashboard'||scope==='project')return el('expertProjectOut');return controls.get(scope)?.out||el('expertProjectOut')}
 async function start(scope='dashboard',override,outOverride){
  if(busy)return;
  const out=el('expertProjectOut')||outOverride||outFor(scope),body=override||gather(scope),mode=body.mode||strategy();
  const pairOption=el('rdParallelPanels');
  if(scope==='dashboard'&&!body.followUp&&mode==='openai'&&specialistPlan&&pairOption?.checked){
   body.parallelPanels=true;pairOption.checked=false;pairOption.onchange();
  }
  if(!internalNav){internalNav=true;try{document.querySelector('[data-tab="dashboard"]')?.click()}finally{internalNav=false}}
  if(!body.question?.trim()){out.textContent='Yalnız ne yapmak istediğinizi yazın. Örnek: Black carrot antosiyanin ekstraksiyonu veya mor içecek.';return;}
  if(invalidTargets(body.question,out))return;
  const screening=window.ChemAdviser?.diagnose(body.question);
  if(screening?.hold||screening?.batch){runLocal({...body,aim:'problem'});return}
  if(invalidMaterial(body,out,body.consult&&body.aim!=='idea'?'dialogue':'design'))return;
  const token=window.StudioJobs?.token()||sessionStorage.getItem('chemlab_access_token')||val('apiAccessToken');
  if(personalNotice()){
   out.replaceChildren(make('p',personalNotice()),button('Yerel çalış',()=>runLocal(body)));
   if(openWork)out.append(button('Görev ve kullanımı incele',openWork));return;
  }
  if(desktopApi?.personal&&!desktopApi.connected){out.replaceChildren(make('p','Kişisel bağlantı kapandı. Yeniden bağlanmak için Windows başlatıcısını açın.'),button('Yerel çalış',()=>runLocal(body)));return}
  if(desktopOffline){out.replaceChildren(make('p','Çevrimdışı paket model isteği göndermez. Yetkili API için desktop/OpenAI.cmd kullanın.'),button('Çevrimdışı pilotu aç',()=>runLocal(body)));return}
  if(!token){out.replaceChildren(make('p','AI için erişim anahtarı gerekli; yerel pilot bağlantısız çalışır.'),button('Çevrimdışı pilotu aç',()=>runLocal(body)));return;}
  if(!body.measurementReview&&el('privateChecks')?.checked){
   body.archiveChecks=window.localPilotChecks?.(ChemRD.requirements(body.question).positive)||[];
   if(mode==='openai'&&specialistPlan)body.useCompanyChecks=true;
  }
  body.mode=mode;
  if(mode==='openai'&&window.ChemLabAIPaused){
   const initial=requestEpoch;
   try{
    const h=await (await fetch('/api/health',{cache:'no-store'})).json();
    window.ChemLabAIPaused=h.quota?.paused?.includes('openai')===true;
   }catch{}
   if(initial!==requestEpoch||window.StudioJobs?.token()!==token)return;
   if(window.ChemLabAIPaused){
    out.replaceChildren(make('p','OpenAI beklemede. Yeni API çağrısı yapılmadı.'),button('Duruş nedenini incele',openAccess),
     button('Çevrimdışı pilotu aç',()=>{if(!busy&&initial===requestEpoch&&window.StudioJobs?.token()===token)runLocal(body);
      else out.textContent='Talep veya oturum değişti. Güncel talebi kullanın.'}));return;
   }
  }
  const epoch=requestEpoch;
  if(!window.StudioJobs){out.textContent='Görev takibi yüklenemedi. Sayfayı yenileyin. İstek gönderilmedi.';return}
  setBusy(true);
  let prior;
  try{prior=pendingReport()||await window.StudioJobs.restore()}finally{setBusy(false)}
  if(epoch!==requestEpoch||window.StudioJobs.token()!==token){out.textContent='Talep veya oturum değişti. İstek gönderilmedi.';return}
  if(prior){
   out.replaceChildren(make('p','Bitmemiş bir çalışma var. Durumunu kontrol edin. Yeni çağrı başlatılmadı.'),
    button('Aynı çalışmayı getir',()=>{if(window.StudioJobs.token()===token)watchReport(prior)}),
    button('Takibi bırak',()=>{liveTicket=null;window.StudioJobs?.forget(prior);el('expertResume')?.remove();out.textContent='Takip bırakıldı. Sunucudaki işlem iptal edilmedi.'}));
   return;
  }
  if(specialistPlan&&mode==='openai'){
   setBusy(true);
   try{
    if(!await approvePlan(body,token))return;
   }catch(e){
    out.replaceChildren(make('p',e.name==='TimeoutError'?'Önizleme zaman aşımı. Model çağrılmadı.':e.message),button('Çevrimdışı pilotu aç',()=>runLocal(body)));
    if(openWork)out.append(button('Görev sınırlarını gör',openWork));return;
   }finally{setBusy(false)}
  }else if(!confirm((mode==='ensemble'?'OpenAI + Gemini API (en fazla üç çağrı: OpenAI bir kez, Gemini denetimi yalnız 503 ve bütçe uygunsa bir kez daha denenir; OpenAI ayrı ücretli, kaynak taraması dahil. OpenAI yanıt veremezse Gemini raporu tek başına hazırlar.)':mode==='openai'&&window.ChemLabFactoryRD?(body.consult?'OpenAI teknik danışma (araştırma ve uzman görüşleri, API kredisi kullanılır)':'OpenAI Ar-Ge (araştırma, uzmanlar, en fazla 5 pilot ve denetim, API kredisi kullanılır)'):mode+' API')+' ile uzman pilot raporu hazırlansın mı? Eksik değerler öneri olarak işaretlenecek; yalnız tanınan genel teknik terimler ve sayısal hedefler gönderilir.'))return;
  const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('');
  const previous=body.previous;delete body.previous;
  const job={id,previous,consult:body.consult===true,base:restore()?.data?.revisionId||null,version:studioVersion(),returnStage:body.returnStage===2?2:1,started:Date.now(),projectId:body.followUp?body.projectId:undefined};
  delete body.returnStage;
  job.intent=bodyIntent(body);
  job.snapshot={stage:'İstek hazırlanıyor',storage:'memory'};
  setBusy(true);
  try{await window.StudioJobs.save(job,token)}
  catch(e){
   out.textContent=e.message==='busy'?'Bu oturumda başka bir çalışma var. Çalışmayı getirip durumunu kontrol edin. Yeni istek gönderilmedi.':'Şifreli takip kaydı oluşturulamadı. Cihaz depolamasını kontrol edin. Yeni istek gönderilmedi.';
   return;
  }finally{setBusy(false)}
  if(window.StudioJobs.token()!==token||epoch!==requestEpoch||job.version!==studioVersion()){
   window.StudioJobs.forget(job);out.textContent='Talep, çalışma veya oturum değişti. İstek gönderilmedi.';return
  }
  liveTicket={job,owner:token};
  el('expertResume')?.remove();el('expertRecovery')?.remove();await watchReport(job,body,true);
 }
 function linkedCurrent(link){
  return link.kind==='stage'?StageCoach.current(link):MeasurementReview.current(link);
 }
 async function reviewMeasurement(link,guard,target){
  const tools=window.StudioJobs,token=tools?.token(),epoch=requestEpoch,version=studioVersion();
  if(busy)return 'Mevcut çalışmanın tamamlanmasını bekleyin.';
  if(desktopOffline||!navigator.onLine)return 'Çevrimdışı çalışma. Yerel kontroller açık. OpenAI isteği gönderilmedi.';
  if(personalNotice())return personalNotice();
  if(!token||desktopApi?.personal&&!desktopApi.connected)return 'Yetkili OpenAI oturumu gerekli. AI ayarlarını veya kişisel başlatıcıyı kontrol edin.';
  if(!specialistPlan||strategy()!=='openai')return 'OpenAI uzman önizlemesi bu oturumda açık değil. Yerel kontrolleri kullanın.';
  if(window.ChemLabAIPaused)return 'OpenAI beklemede. Otomatik tekrar yapılmadı.';
  const body=link.kind==='stage'?StageCoach.request(link.review):MeasurementReview.request(link.review);
  const same=()=>epoch===requestEpoch&&version===studioVersion()&&tools.token()===token;
  const job={id:Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join(''),
   consult:true,base:restore()?.data?.revisionId||null,version,started:Date.now(),measurement:link,returnStage:mainStage,
   snapshot:{stage:link.kind==='stage'?'Aşama incelemesi hazırlanıyor':'Ölçüm incelemesi hazırlanıyor',storage:'memory'}};
  const changed='Çalışma, ölçüm veya oturum değişti. Model çağrılmadı.';
  if(!guard())return changed;
  setBusy(true);
  try{
   if(pendingReport()||await tools.restore())return 'Bitmemiş bir çalışma var. Önce mevcut işin durumunu kontrol edin.';
   if(!same()||!await linkedCurrent(link)||!same())return changed;
   if(!await approvePlan(body,token))return 'İnceleme iptal edildi. Model çağrılmadı.';
   if(!same()||!await linkedCurrent(link)||!same())return changed;
   await tools.save(job,token);
  }finally{setBusy(false)}
  if(!same()||!guard()||busy){tools.forget(job);return changed}
  liveTicket={job,owner:token};
  await watchReport(job,body,true,null,target);
 }
 function returnToPilot(parent,job){
  if(job.measurement?.kind==='stage'&&parent.closest('.rdStageResult'))return;
  parent.append(button(job.measurement?.kind==='stage'?'Çalışmaya dön':'Ölçümün kayıtlı olduğu pilota dön',()=>{
   if(busy||job.version!==studioVersion()){parent.append(make('p','Etkin proje değişti. Güncel kaydı yeniden açın.'));return}
   const saved=restore();if(!saved)return;
   latest=saved.data;compose(false);goMain(job.returnStage??saved.stage??1);
  }));
 }
 function pendingReport(){
  if(liveTicket&&window.StudioJobs?.owns(liveTicket.job,liveTicket.owner))return liveTicket.job;
 }
 function showIdea(out,d,job){
  const panel=make('section',null,'expertStage');
  group(panel,'Teknik danışman · OpenAI',d.topic);
  panel.append(make('p',d.answer,'rdIdeaAnswer'));
  if(job.measurement){
   const link=job.measurement,owner=window.StudioJobs.token(),epoch=requestEpoch;
   const canTransfer=()=>!busy&&panel.isConnected&&epoch===requestEpoch&&job.version===studioVersion()&&owner===window.StudioJobs.token();
   const transfer=async (description,row)=>{
    if(!canTransfer()||!await linkedCurrent(link)||!canTransfer())throw Error('Ölçüm, proje veya oturum değişti. Güncel kaydı açın.');
    const active=restore()?.data,f=active?.report?.formulations?.[link.position];
    if(link.kind==='stage'&&el('expertProjectOut').querySelector('[data-stage-edit]'))throw Error('Açık alanlarda değişiklik var. Önce çalışmanızı kaydedin.');
    if(!f?.complete||f.feedOnly||needsReview(active)||description.length>720)throw Error('Bu adayın deney planı aktarıma açık değil.');
    if(link.kind==='stage'&&(!window.StageMemory||!f.balanced||active.audit?.verdict==='reject'||
     !ChemRD.rankedOptions(active).some(x=>x.index===link.position&&x.selectable)))throw Error('Uygun bir pilot ve kaynak incelemesi gereklidir.');
    latest=active;compose(false);goMain(1);
    const card=Array.from(el('expertProjectOut').querySelectorAll('[data-trial]')).find(n=>Number(n.dataset.pilotPosition)===link.position);
    if(!card){out.prepend(make('p','Ölçüm kartı bulunamadı. Deney kaydedilmedi.'));return}
    card.addEventListener('toggle',()=>{
     const select=card.querySelector('[aria-label="Deney planı"]');
     if(!card.isConnected||!card.open||!select||owner!==window.StudioJobs.token()||epoch!==requestEpoch)return;
     if(link.kind==='stage'){
      try{window.StageMemory.capture(select,link,d)}
      catch{card.prepend(make('p','Önerinin kaynak ve aday bağı kurulamadı. Deney planı değiştirilmedi.','rdHold'));return}
     }else window.PilotReview.attach(select,description,link,row);
     select.focus();select.scrollIntoView({block:'center'});
    },{once:true});
    card.open=true;
   };
   if(link.kind==='stage'&&d.stageAdvice)StageCoach.render(panel,link,d,needsReview(d)?null:transfer);
   if(d.investigations)MeasurementReview.render(panel,link.review,d,needsReview(d)?null:transfer);
   if(!out.matches('.rdStageResult'))returnToPilot(panel,job);
  }
  window.StudioJobs?.activity(panel,d.activity);
  drawDigest(panel,{evidence:d.evidence||{},report:{},brief:{terms:[]}},{stage:'consult'});
  if(d.evidence)drawEvidence(panel,{evidence:d.evidence,report:{},brief:{terms:[]}});
  if(needsReview(d))panel.append(make('p','Uzman kontrolü açık. Pilot aktarımı kapalı. Gerekçeleri ve deneyleri yukarıda inceleyin.','rdHold'));
  if(!needsReview(d)&&Array.isArray(d.ideas)&&job?.intent&&window.PilotReview&&d.evidence?.specialists?.decision?.state!=='hold'){
   const owner=window.StudioJobs?.token(),epoch=requestEpoch;
   const signature=()=>JSON.stringify([project(),document.querySelector('.rdAim [aria-pressed=true]')?.id,studioVersion()]);
   const before=signature();
   const check=idea=>window.PilotReview.match(ChemRD,job.intent,idea,d.targets,avoid,d.evidence?.specialists);
   if(d.doseExclusions?.length){
    const box=make('details',null,'rdDoseReview');
    box.open=!d.ideas.length;
    box.append(make('summary','Doz denetiminde elenen pilotlar · '+d.doseExclusions.length),
     make('p','Bu aralıklar uzman önerisidir. Ölçüm ve mevzuat doğrulaması ayrıca gerekir.'));
    for(const item of d.doseExclusions)box.append(make('strong',item.title),make('p',item.reason));
    panel.append(box);
   }
   const cards=make('div',null,'rdProposalCards'),commercial=[];
   for(const idea of d.ideas){
    const box=make('article',null,'rdIdeaItem');
    box.append(make('small',idea.decision==='test'?'ÖNERİ · PİLOT DENEYİ':'İNCELEMEDE ELENDİ'),make('h4',idea.title),make('p',idea.why),make('p','Risk · '+idea.risk),make('p','Deney · '+idea.trial));
    window.ClaimTrace?.render(box,idea.trace,idea.sourceIds,d.evidence?.sources,800);
    for(const id of idea.sourceIds||[]){
     if(id===idea.trace?.id&&window.ClaimTrace?.lookup(idea.trace,idea.sourceIds,d.evidence?.sources,800))continue;
     const s=d.evidence?.sources?.find(x=>x.id===id&&x.citationStatus!=='excluded');if(s)box.append(sourceLink(s));
    }
    if(idea.decision==='test'){
     const why=make('p');
     try{
      const proposed=check(idea);
      commercial.push({d:proposed,f:proposed.report.formulations[0]});
      window.PilotReview.lotHint?.(box,proposed,proposed.report.formulations[0]);
      box.append(button('Fikri yerel pilota aktar',()=>{
       if(busy||requestEpoch!==epoch||before!==signature()||!owner||owner!==window.StudioJobs?.token()){
        why.textContent='Talep, çalışma veya oturum değişti. Eski fikir aktarılmadı.';return;
       }
       try{
        const pilot=check(idea);
        pilot.revisionId=crypto.randomUUID();
        // Keep idea references apart from the local recipe catalogue, which can reuse identifiers.
        const ids=new Set([...idea.sourceIds,...array(d.evidence?.specialists?.reviews).map(r=>r.trace?.id).filter(Boolean)]);
        pilot.ideaSources=(d.evidence?.sources||[]).filter(s=>ids.has(s.id)&&s.citationStatus!=='excluded')
         .map(({id,title,url,year,type,liveStatus,excerpt,scope,passages})=>({id,title,url,year,type,liveStatus,excerpt,scope,passages}));
        pilot.activity=d.activity;
        if(d.evidence?.specialists)pilot.evidence.specialists=d.evidence.specialists;
        fillExtraction(pilot);showReport(pilot,1);
       }catch(e){why.textContent=e.message}
      }));
     }catch(e){why.textContent=e.message}
     box.append(why);
    }
    cards.append(box);
   }
   window.ChemFeasibility?.mount(panel,commercial,()=>!busy&&requestEpoch===epoch&&before===signature()&&!!owner&&owner===window.StudioJobs?.token(),
    {kg:job.intent.requested?.batchKg});
   panel.append(cards,make('p',d.ideas.length?'Aktarım ek model çağrısı yapmaz. Tartımlar yerel motordan gelir.':d.doseExclusions?.length?'Elenen doz serileri aktarılmaz.':'Doğrulanmış fikir kartı alınamadı. Yerel inceleme kullanılabilir.'));
  }
  if(!job.measurement)panel.append(button('Ürün tasarımına geç',()=>{el('rdAim-product').click();el('universalBrief').focus()}));
  out.replaceChildren(panel);if(!out.matches('.rdStageResult'))compose(true);
 }
 function recoveryOptions(out,job,owner,live=false){
  const tools=window.StudioJobs;
  const same=()=>tools?.token()===owner&&tools.valid(job)&&job.version===studioVersion()&&(!live||tools.owns(job,owner));
  if(!same()||!job.intent)return;
  const epoch=requestEpoch;
  const detach=()=>{liveTicket=null;tools.forget(job);el('expertResume')?.remove();el('expertRecovery')?.remove()};
  tools.summary(out,job);
  const stopped=tools.blocked(job.snapshot?.checkpoint);
  if(!stopped)out.append(button('Ara notlarla yerel pilota geç',()=>{
   if(busy||!same()||requestEpoch!==epoch||tools.blocked(job.snapshot?.checkpoint)){out.textContent='Talep, inceleme veya oturum değişti. Ara sonuç uygulanmadı.';return}
   if(!confirm('Bu cihazda ara notları içeren bir pilot açılsın mı? Yerel taslak ve notlar tarayıcıda şifresiz saklanabilir. Takip bileti kaldırılır. Bu işlem sunucuda başlamış bir çağrıyı iptal etmez.'))return;
   if(!same()||requestEpoch!==epoch){out.textContent='Ara kayıt değişti. Güncel kaydı açın.';return}
   const i=job.intent,d=ChemRD.localReport(i);
   d.brief.known={...i.requested};
   const work=job.snapshot?.checkpoint;
   const prior=work?.sources||[];
   const urls=new Set(d.evidence.sources.map(s=>s.url));
   d.evidence.sources.push(...prior.filter(s=>!urls.has(s.url)));
   d.recovered={stage:job.snapshot?.stage||'Başlangıç',count:prior.length,assessment:work?.assessment,reviews:work?.reviews||[],ideas:work?.ideas||[],
    sources:prior.filter(s=>work?.reviews?.some(r=>r.trace?.id===s.id))};
   if(job.projectId)d.projectId=job.projectId;
   detach();showReport(d,d.report.formulations.length?1:0);
  }));
  if(live)out.append(button('Takibi bırak',()=>{
   if(!same()||!confirm('Bu cihazda takip kaydı kaldırılsın mı? Sunucudaki iş iptal edilmez.'))return;
   detach();out.textContent='Cihazdaki takip bırakıldı.';
  }));
 }
 async function watchReport(job,body,submit=false,ticket=null,target){
  if(busy)return;
  const out=target||el('expertProjectOut');
  const token=globalThis.window?.StudioJobs?.token()||sessionStorage.getItem('chemlab_access_token')||val('apiAccessToken');
  const headers={Authorization:'Bearer '+token,'X-Expert-Job':job.id};
  setBusy(true);controls.forEach(x=>x.button.disabled=true);
  const progress=make('div',null,'rdLoading'),note=make('p','Kaynaklar taranıyor ve rapor hazırlanıyor.');
  progress.append(make('span',null,'rdSpinner'),make('h3','Uzman teknik raporu hazırlanıyor'),note);
  out.replaceChildren(progress);progress.scrollIntoView({block:'center',behavior:'smooth'});
  const tools=typeof window!=='undefined'?window.StudioJobs:null;
  const counts=tools?.progress?.(progress);
  if(tools)tools.cancellation(progress,headers,note);
  if(ticket)note.textContent='Onayınızla eksik aşama kontrol ediliyor. Önceki yanıtlar korunuyor.';
  const epoch=tools?requestEpoch:0;
  const stale=()=>tools&&(tools.token()!==token||epoch!==requestEpoch||(job.version?studioVersion()!==job.version:(restore()?.data?.revisionId||null)!==(job.base||null)));
  let recover=true,failures=0,activity,continuation,retained=false;
  const deadline=Math.min(job.started+(job.consult?2100000:3000000),Date.now()+2150000);
  try{
   if(job.measurement&&(stale()||!await linkedCurrent(job.measurement)||stale())){
    recover=false;throw Error('Ölçüm kaydı değişti. İnceleme kapatıldı.');
   }
   if(!token)throw Error('AI ayarlarında erişim anahtarını girip raporu tekrar kontrol et.');
   while(Date.now()<deadline){
    // Never replay a billable request, even when its acknowledgement was lost.
    if(stale())throw Error('Oturum veya proje değişti.');
    const post=submit;submit=false;
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),post?35000:12000);
    let response,d;
    try{
     response=await fetch(post?(ticket?'/api/expert/continue':'/api/expert'):'/api/expert/status',{
      method:post?'POST':'GET',headers:post?{...headers,'Content-Type':'application/json'}:headers,
      body:post?JSON.stringify(ticket?{ticket}:body):undefined,cache:'no-store',redirect:'error',signal:controller.signal});
     d=await jobResponse(response);
     if(!post&&[502,503,504].includes(response.status)&&!d?.code)throw Error();
     if(!d||(typeof d.ok!=='boolean'&&!d.error))throw Error();
    }catch{
     failures++;
     if(failures>=6)throw Error('Sunucuya ulaşılamıyor. Bağlantı dönünce aynı raporu kontrol et.');
     note.textContent='Durum yanıtı gecikti. Aynı rapor kontrol ediliyor. Yeni AI isteği gönderilmiyor.';
     await new Promise(resolve=>setTimeout(resolve,Math.min(failures*2000,8000)));continue;
    }finally{clearTimeout(timer)}
    if(!post&&response.status===404&&failures>0&&failures<4){
     failures++;await new Promise(resolve=>setTimeout(resolve,3000));continue;
    }
    if(stale())throw Error('Çalışma değişti.');
    activity=d.activity;
    let saved=false;
    if(tools&&(response.status===202||d.checkpoint)&&![401,403,410].includes(response.status)){
     saved=await tools.capture(job,token,d);
     if(stale())throw Error('Oturum değişti.');
    }
    if(!response.ok||!d.ok){
     if([409,502,504].includes(response.status)&&d.continuation)continuation=d.continuation;
     // Provider refusals can leave useful, already paid-for notes but never authorize replay.
     retained=saved&&tools.canRetain(d);
     recover=retained||!!continuation||!!(ticket&&post&&[401,409,503].includes(response.status))||
      !post&&([401,404].includes(response.status)||d.code==='interrupted'||(response.status===503&&!d.code));
     if(response.status===429)window.ChemLabAIPaused=true;
     if(response.status===429&&d.retryAt) d.error+=' Tekrar kontrol zamanı '+new Date(d.retryAt).toLocaleTimeString('tr-TR')+'.';
     throw Object.assign(Error(d.error||'HTTP '+response.status),{status:response.status});
    }
    failures=0;
    if(response.status===202&&d.pending){
     counts?.(d);
     const phase=d.stage?.startsWith('Eşzamanlı panel · ')?'Tasarım ve proses incelemesi':d.stage;
     note.textContent=(phase||'Rapor sunucuda hazırlanıyor')+' · '+Math.floor((Date.now()-job.started)/1000)+' sn · '+(activity?.calls?.length||0)+' çağrı. '+(saved?'Ara kayıt bu cihazda şifrelendi.':'Cihaz kaydı güncellenemedi.')+(d.storage==='journal'?' Sunucu kaydı var.':' Sunucu belleğinde çalışıyor.');
     await new Promise(resolve=>setTimeout(resolve,3000));continue;
    }
    if(tools&&tools.token()!==token)throw Error('Oturum değişti. Yanıt alınmadı.');
    if(tools&&(restore()?.data?.revisionId||null)!==(job.base||null)){recover=false;throw Error('Başka bir çalışma açıldı. Eski sonuç uygulanmadı.')}
    if(job.measurement){
     recover=false;
     if(!await linkedCurrent(job.measurement)||stale())throw Error('Ölçüm değişti. Eski değerlendirme gösterilmedi.');
     if(job.measurement.kind==='stage'&&d.stageAdvice){
      StageCoach.check(d.stageAdvice,job.measurement.review,d.evidence?.sources);
      if(d.answer!==d.stageAdvice.answer||d.evidence?.specialists?.assessment?.state!=='test')throw Error('Uzman kararı doğrulanamadı.');
     }
     if(d.provider!=='openai'||!d.answer||!(job.measurement.kind==='stage'?d.stageAdvice:d.investigations)&&d.evidence?.specialists?.assessment?.state!=='hold'&&
       d.evidence?.specialists?.assessment?.state!=='review')throw Error('Ölçüm incelemesi veya uzman duruşu doğrulanamadı.');
     showIdea(out,d,job);return;
    }
    if(!job.consult&&d.report&&d.evidence?.specialists&&needsReview(d)){
     // A stopped design is evidence about an attempted task, never a new active pilot.
     const blocked=make('section',null,'expertStage rdBlockedReview');
     group(blocked,d.report.title,d.report.summary);
     blocked.append(make('p','Yeni pilot kaydedilmedi. Mevcut çalışma korunuyor.','rdSignal'));
     tools?.activity(blocked,d.activity);
     if(restore()?.data)blocked.append(button('Önceki çalışmaya dön',()=>{
      if(busy||stale()){blocked.textContent='Talep, çalışma veya oturum değişti.';return}
      const prior=restore();if(!prior?.data)return;
      latest=prior.data;compose(false);goMain(prior.stage||0);
     }));
     drawEvidence(blocked,d);
     out.replaceChildren(blocked);compose(true);recover=false;return;
    }
    if(job.consult&&d.answer){showIdea(out,d,job);recover=false;return;}
    if(!d.report)throw Error('Rapor yanıtı eksik.');
    if(el('clai3-box'))el('clai3-box').hidden=true;
    if(job.projectId)d.projectId=job.projectId;
    if(job.previous){
     const old=stored().find(x=>x.data.revisionId===job.previous)?.data;
     if(old){d.market=old.market;d.marketCategory=old.marketCategory}if(!old||!d.report.formulations?.length)throw Error('Seçilebilir revizyon üretilemedi. Eski reçeteyi açın.');
     d.previous=job.previous;d.brief.basisKg=old.brief.basisKg;d.market=old.market;d.marketCategory=old.marketCategory;
    }
    if(!d.report.formulations?.length){showReport(d,0);recover=false;return;}
    const ready=autoCandidate(d)!=null;
    showReport(d,ready?job.returnStage||1:1);
    if(!ready)out.prepend(make('p','Otomatik seçim yapılamadı. Uygunluk ve denetim notlarını incele.','callout callout-warn'));
    recover=false;return;
   }
   throw Error('Bekleme süresi doldu. Raporun durumunu tekrar kontrol edebilirsin.');
  }catch(e){
   if(stale()){
    recover=tools.token()!==token;
    out.textContent='Oturum, talep veya proje değişti. Eski sonuç uygulanmadı.';
    return;
   }
   if(job.previous&&!continuation&&!retained){
    const old=stored().find(x=>x.data.revisionId===job.previous)?.data;
    if(old){showReport(old,1);out.prepend(make('p','Revizyon alınamadı. Önceki sürüm açık. '+e.message,'callout callout-warn'));return}
   }
   if(!job.measurement&&!job.intent&&!window.ChemLabFactoryRD&&!recover&&body?.question&&[429,502,504].includes(e.status)){
    const local=ChemRD.localReport(bodyIntent(body));
    local.brief.known={...local.brief.intent.requested};local.aiFailure=e.message;showReport(local,local.report.formulations.length?1:0);return;
   }
   out.replaceChildren(make('p','Uzman raporu · '+e.message,'callout callout-warn'));
   if(desktopApi?.personal&&openWork){
    out.append(button('Görev ve kullanımı incele',openWork));
    if(job.intent&&body?.question&&!job.measurement)out.append(button('Yerel çalış',()=>runLocal(body)));
   }else if([429,502].includes(e.status))out.append(button('Bağlantıyı incele',openAccess));
   if(retained&&!continuation)out.append(make('p','Ara sonuçlar bu cihazda şifreli tutuluyor. Yeni model isteği gönderilmez. Notları inceleyin veya takibi bırakın.','rdSignal'));
   if(continuation&&tools&&(job.intent||job.measurement)){
    const initial=JSON.stringify([project(),document.querySelector('.rdAim [aria-pressed=true]')?.id]);
    const valid=()=>!busy&&!stale()&&job.version===studioVersion()&&initial===JSON.stringify([project(),document.querySelector('.rdAim [aria-pressed=true]')?.id]);
    tools.continueCard?.(out,job,token,continuation,valid,next=>{
     liveTicket={job,owner:token};watchReport(job,null,true,next);
    });
   }
   if(!job.snapshot?.activity||!job.intent)tools?.activity(out,activity);
   if(recover&&(!retained||continuation)&&Date.now()-job.started<3000000){
    out.append(make('p','Durum sorgusu yeni model çağrısı yapmaz. Sunucuda takip süresi üretim için 50, danışma için 35 dakikadır.'),
     button('Aynı raporu kontrol et',()=>{if(!stale())watchReport(job,body);else out.textContent='Oturum veya proje değişti.'}));
   }
   if(job.measurement){
    if(retained||continuation){
     tools.summary(out,job);
     out.append(button('İnceleme takibini bırak',()=>{if(!busy&&!stale()){tools.forget(job);liveTicket=null;out.replaceChildren();returnToPilot(out,job)}}));
    }
    returnToPilot(out,job);
   }
   else if(tools&&job.intent&&![401,403,410].includes(e.status))recoveryOptions(out,job,token,recover);
   else if(!job.intent)out.append(button('Çevrimdışı taslağı aç',()=>runLocal(body||project())));
  }finally{
   if(tools)void syncDesktop();
   if(!recover){if(tools){liveTicket=null;tools.forget(job)}else try{sessionStorage.removeItem('expertPending')}catch{}}
   setBusy(false);controls.forEach(x=>x.button.disabled=false);
  }
 }
 async function jobResponse(response){
  if(response.status===403&&desktopApi?.personal&&!response.headers.get('content-type')?.includes('application/json'))
   return {ok:false,code:'plan_denied',error:'Kişisel plan erişimi durdu. Görev ve kullanım bölümünü inceleyin. Yerel pilot açık.'};
  return response.json();
 }
 async function install(){
  const brief=el('universalBrief');if(!brief||el('expertProjectOut'))return;
  // A restored form must bind to the actual desktop session before it creates save guards.
  const onDevice=location.hostname==='127.0.0.1';
  const health=fetch('/api/health',{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(onDevice?4000:15000)})
   .then(r=>r.ok?r.json():null).catch(()=>null);
  if(onDevice&&restore()){
   const h=await health;
   if(h?.openaiOnly&&h.deviceSession&&h.windowsApi&&(h.providers?.openai||h.windowsApi.personal))
    window.StudioJobs?.attachDesktop?.(h.windowsApi.id,h.windowsApi.personal);
  }
  document.body.dataset.section=document.body.dataset.section||document.querySelector('.nav-tab.active')?.dataset.tab||'dashboard';
  document.body.classList.add('rd-modern');
  brief.placeholder='Örn. İçecek için koyu mor / Waffle kreması için fıstık yeşili / Barbekü çeşnisi';
  const top=el('universalWorkspace');top.classList.add('rdMain');
  const title=top.querySelector('summary');if(title)title.textContent='Ürün geliştirme stüdyosu';
  const home=make('div',null,'expertPanel rdHome');const composer=make('div',null,'rdComposer');composer.id='rdComposer';home.append(composer);
  const intro=make('div',null,'rdIntro');intro.append(make('h2','Ne üretmek istiyorsun?'),make('p','Tek talep üzerinden araştır, karşılaştır ve pilotu planla.'));composer.append(intro);
  const entry=make('div',null,'rdEntry');composer.append(entry);
  const target=make('select');target.id='expertTarget';target.setAttribute('aria-label','Bizim üreteceğimiz ürün');target.add(new Option('Otomatik · talebi algıla',''));for(const [key,label] of Object.entries(targetNames))target.add(new Option(label,key));
  const targetLabel=make('label','Üretim hedefi · isteğe bağlı');targetLabel.append(target);
  const aims=make('div',null,'rdAim');aims.setAttribute('role','group');aims.setAttribute('aria-label','Çalışma amacı');
  let aim='product';
  const templates={product:'Örn. Berrak mor içecek, pH 3,4, 85 °C, 30 sn, 250 kg',idea:'Örn. Siyah havuç ve spirulina ile yeni ürün fikirleri',problem:'Örn. O/W karotenoid emülsiyonunda faz ayrışması'};
  for(const [id,label] of [['product','Ürün tasarla'],['idea','Fikir geliştir'],['problem','Sorun çöz']]){
   const tab=button(label,()=>{
    aim=id;
    for(const item of aims.children)item.setAttribute('aria-pressed',String(item===tab));
    brief.placeholder=templates[id];briefLabel.textContent=id==='problem'?'Proses ve gözlenen sorun':id==='idea'?'Hammaddeler ve ürün hedefi':'Ürün ve uygulama koşulları';
    aiBtn.textContent=id==='product'?'AI ile 100 kg reçete oluştur':id==='idea'?'OpenAI ile fikir geliştir':'OpenAI ile nedeni araştır';
    localBtn.textContent=id==='product'?'Çevrimdışı pilot oluştur':id==='idea'?'Yerel fikirleri incele':'Yerel nedenleri incele';
    brief.focus();
   });
   tab.id='rdAim-'+id;tab.className='btn';tab.setAttribute('aria-pressed',String(id===aim));tab.setAttribute('data-studio-busy','');aims.append(tab);
  }
  entry.append(aims);brief.placeholder=templates.product;
  const briefLabel=make('label','Ürün ve uygulama koşulları');briefLabel.htmlFor='universalBrief';entry.append(briefLabel,brief,targetLabel);
  const intentLine=make('p','Talep yazınca matris ve faz tespit edilir.','rdSignal');
  const line=make('select');line.id='rdLine';
  line.add(new Option('Kolon · etanol ve sitrik asit (antosiyanin)','bed'));line.add(new Option('Katalog · kaynağa göre yöntem','catalog'));
  try{if(localStorage.getItem('rdLine')==='catalog')line.value='catalog'}catch{}
  const lineLabel=make('label','Ekstraksiyon tercihi · bu cihaz');lineLabel.append(line);entry.append(lineLabel);
  line.onchange=()=>{try{localStorage.setItem('rdLine',line.value)}catch{}detected()};
  const strip=make('section',null,'rdTargetStrip');strip.id='rdTargetStrip';
  strip.setAttribute('aria-label','Talep hedefleri');
  brief.setAttribute('aria-describedby',strip.id);
  const detected=()=>{
  materialPanel?.sync();
  const question=profileQuestion(brief.value,target.value||undefined);
  const i=ChemRD.intent(question,target.value||undefined);
  const {known,errors}=ChemBrief.targets(question);
  if(question.length>4000)errors.unshift('Talebi 4000 karaktere kısaltın.');
  const ambiguous=known.batchKg==null&&/\d\s*(kg|kilogram|g|gram|ton)\b/i.test(question);
  strip.replaceChildren();strip.hidden=!ambiguous&&!errors.length&&!Object.keys(known).length&&!i.exclude?.length;
  brief.setAttribute('aria-invalid',String(!!errors.length));
  if(!strip.hidden){
   const label={ph:'pH',temp:'Sıcaklık',seconds:'Süre',batchKg:'Parti',dosePct:'Uygulama dozu'},unit={ph:'',temp:' °C',seconds:' sn',batchKg:' kg',dosePct:' % k/k'};
   if(i.exclude?.length)strip.append(make('p','Hariç tutulanlar · '+ChemRD.excludedLabels(i).join(', '),'rdExclusions'));
   if(Object.keys(known).length)strip.append(make('small','Talepteki hedefler · ölçüm yapılmadı'));
   for(const [k,v] of Object.entries(known)){
    const item=make('span',label[k]+' ');
    item.append(make('strong',v.toLocaleString('tr-TR',{maximumSignificantDigits:15})+unit[k]));strip.append(item);
   }
   if(ambiguous&&!errors.length)strip.append(make('p','Parti kütlesi belirsiz. Hedefi “parti 250 kg” biçiminde yazın. Reçetedeki 100 kg yalnız referanstır.','rdTargetWarning'));
   if(errors.length)strip.append(make('p',errors.slice(0,3).join(' '),'rdTargetWarning'));
  }
  lineLabel.hidden=i.target!=='extraction';
  if(i.column){intentLine.textContent=(ChemRD.catalogue.find(x=>x.id===i.raw)?.pigment||'Ekstraksiyon')+' · '+ChemRD.columnNote(i);return;}const phase={oil_solution:'Gerçek yağ çözeltisi',oil_continuous:'Yağ sürekli faz',water_solution:'Gerçek su çözeltisi',water_continuous:'Sulu faz',auto:'Otomatik faz'};const matrix={fat_filling:'Yağlı waffle/dolgu',beverage:'İçecek',dairy:'Sütlü ürün',mayonnaise:'Mayonez',tomato_sauce:'Domates sos',bakery:'Fırıncılık',confectionery:'Şekerleme',snack:'Atıştırmalık',unknown:'Uygulama belirsiz'};intentLine.textContent=brief.value.trim()?targetNames[i.target]+' · '+matrix[i.app]+' · '+phase[i.phase]+(i.shade?' · '+i.shade:'')+(ChemRD.autoPigment(i)?' · Pigment otomatik seçilecek':'')+(ChemRD.catalogue.find(c=>c.id===i.raw)?' · '+ChemRD.catalogue.find(c=>c.id===i.raw).pigment:'')+(i.conflict?' · Faz şartları çelişiyor':''):'Talep yazınca matris ve faz tespit edilir.'};
  const catalog=make('select');catalog.id='rdPigmentCatalog';catalog.add(new Option('Hammadde / pigment seç',''));for(const c of ChemRD.catalogue)catalog.add(new Option(c.name+' · '+c.pigment,c.id));for(const c of ChemRD.caramelClasses)catalog.add(new Option(c.name,c.id));const catalogLabel=make('label','Pigment ve hammadde kataloğu');catalogLabel.append(catalog);
  const catalogRoute=make('select');catalogRoute.id='rdCatalogRoute';for(const [v,label] of [['extract','Sıvı ekstrakt / konsantre'],['extract_powder','Ekstraksiyon + ekstrakt tozu'],['spray','Hazır ekstrakttan sprey kurutma'],['liquid','Sıvı renk preparatı']])catalogRoute.add(new Option(label,v));const routeLabel=make('label','İşlem');routeLabel.append(catalogRoute);
  const pick=()=>{const c=ChemRD.catalogue.find(x=>x.id===catalog.value),car=ChemRD.caramelClasses.find(x=>x.id===catalog.value);if(car){brief.value=car.name+(catalogRoute.value==='spray'||catalogRoute.value==='extract_powder'?' sprey kurutma toz renklendirici':' renklendirici');target.value='colorant'}else if(c){brief.value=c.name+({extract:' ekstraksiyonu',extract_powder:' ekstraksiyonu ve ekstrakt tozu',spray:' sprey kurutma toz renklendirici',liquid:' sıvı renklendirici'}[catalogRoute.value]);target.value=catalogRoute.value.startsWith('extract')?'extraction':'colorant'}detected();};catalog.addEventListener('change',pick);catalogRoute.addEventListener('change',pick);
  const quick=make('div',null,'rdQuickCatalog');quick.append(catalogLabel,routeLabel);collapse(entry,'Katalogdan seç veya üretim hedefini değiştir',body=>body.append(quick,targetLabel));
  const syncCatalog=()=>{const i=ChemRD.intent(brief.value,target.value||undefined);if(i.raw!=='unspecified'&&ChemRD.catalogue.some(c=>c.id===i.raw))catalog.value=i.raw;else if(/150[abcd]/i.test(brief.value))catalog.value=i.caramel;else catalog.value='';detected();};
  brief.addEventListener('input',syncCatalog);target.addEventListener('change',detected);entry.append(intentLine,strip);
  materialPanel=window.MaterialPanel?.mount(entry,{question:()=>brief.value,target:()=>target.value||undefined,onChange:()=>edited()})||null;
  const action=make('div',null,'rdActions');const localBtn=button('Çevrimdışı pilot oluştur',()=>runLocal({...project(),aim}));localBtn.className='btn rdLocal';const aiBtn=button('AI ile 100 kg reçete oluştur',()=>{
   const b=project();
   if(aim!=='product'&&b.question.trim()){
    b.consult=true;b.aim=aim;
   }
   start('dashboard',b);
  });localBtn.setAttribute('data-studio-busy','');aiBtn.setAttribute('data-studio-busy','');action.append(aiBtn,localBtn);const service=make('p','AI ayarları kontrol ediliyor. Yerel pilot ücretsiz.','muted');service.id='studioService';
  const pairBox=make('details',null,'rdPairOptions');pairBox.hidden=true;
  const pairInput=make('input');pairInput.type='checkbox';pairInput.id='rdParallelPanels';pairInput.setAttribute('data-studio-busy','');
  const pairLabel=make('label');pairLabel.append(pairInput,make('span','Tasarım ve prosesi birlikte başlat'));
  pairBox.append(make('summary','Uzman çalışma sırası'),pairLabel,
   make('p','Varsayılan sıra tasarım, proses, denetim ve koordinasyon. Bu seçenek yalnız sıradaki yeni OpenAI talebi içindir. İlk iki panel birlikte başlar. Çağrı tavanı aynı kalır. Bir panel durursa ikisi de ücret doğurabilir.'));
  pairInput.onchange=()=>{pairBox.firstElementChild.textContent=pairInput.checked?'Uzman çalışma sırası · iki panel birlikte':'Uzman çalışma sırası'};
  pairBox.addEventListener('toggle',()=>{if(!pairBox.open&&!pairInput.checked)pairInput.onchange()});
  entry.append(action,service,pairBox);
  const statusPanel=collapse(entry,'OpenAI bağlantısı ve kullanım durumu',holder=>{
   const status=make('p','Katalog kontrolü model yanıtı üretmez. Kredi bakiyenizi göstermez.');status.setAttribute('role','status');
   let offer=null,checking=false;
   const notice=make('div',null,'rdAccessNotice');notice.hidden=true;
   const clear=()=>{offer=null;probe.hidden=true;notice.replaceChildren();notice.hidden=true};
   const present=state=>{
    if(!state)return;
    window.ChemLabAIPaused=state.blocked;
    notice.replaceChildren();notice.hidden=!state.blocked;
    if(state.blocked){
     notice.append(make('strong',state.message),make('p',state.manual?
      'Zaman aşımı bu duruşu kaldırmaz. Yetkili kişi nedeni giderdikten sonra tek yanıt kontrolünü kullanın.':
      state.retryAt?'En erken yeni istek · '+new Date(state.retryAt).toLocaleString('tr-TR'):'Kontrol sonucunu bekleyin.'));
     const dest=({api_key_spend_limit_exceeded:'api-keys',project_spend_limit_exceeded:'projects',
      organization_spend_limit_exceeded:'limits',organization_usage_limit_exceeded:'limits',credit_balance_exhausted:'billing',
      insufficient_quota:'billing',billing_hard_limit_reached:'billing'})[state.code];
     if(dest){
      const link=make('a','OpenAI ayarlarını aç ↗');link.href='https://platform.openai.com/settings/organization/'+dest;
      link.rel='noopener noreferrer';link.target='_blank';notice.append(link);
     }
     if(state.manual&&state.checkAfter>Date.now())notice.append(make('p','En erken kontrol · '+new Date(state.checkAfter).toLocaleString('tr-TR')));
     notice.append(make('p',state.storage==='directory'?'Duruş görev dizininde kayıtlı.':state.storage==='process'?'Duruş bu sunucu süreciyle sınırlı.':'Kayıt konumunu kontrol edin.'));
    }
    serviceState();
   };
   const probe=button('Tek yanıtı doğrula · API kullanır',async()=>{
    const item=offer;
    if(checking||busy||!item)return;
    if(item.owner!==window.StudioJobs.token()||item.until<=Date.now()){
     clear();status.textContent='Kontrol izni eskidi. Model erişimini tekrar kontrol edin.';return;
    }
    if(!confirm('Sunucudaki OpenAI hesabının yetkisi ve harcama sınırı kontrol edildi mi?\n\n'+item.model+' ile tek gerçek API çağrısı yapılacak. Sabit örnek 10 kg kuru madde ve %5 nem içerir. En fazla 512 çıktı tokenı. Tutar bilinmiyor. API kredisi kullanılabilir. Projeniz gönderilmez ve önceki görev yeniden başlamaz. Çağrıyı onaylıyor musunuz?'))return;
    if(item!==offer||item.owner!==window.StudioJobs.token())return;
    checking=true;probe.hidden=true;offer=null;check.disabled=true;
    status.textContent='Tek yanıt doğrulanıyor…';
    try{
     const response=await fetch('/api/openai/check-response',{method:'POST',headers:{Authorization:'Bearer '+item.owner,'Content-Type':'application/json'},
       cache:'no-store',redirect:'error',body:JSON.stringify({ticket:item.ticket,confirm:'one-paid-check'}),signal:AbortSignal.timeout(62000)});
     const d=await response.json();
     if(item.owner!==window.StudioJobs.token()){clear();status.textContent='Oturum değişti.';return}
     if(!response.ok||!d.ok||!d.result){status.textContent='Kontrol onayı geçerli değil veya bekleme süresi dolmadı. Durumu yeniden kontrol edin.';return}
     present(d.access);
     const r=d.result;
     status.textContent=(r.restored?'Tek yanıt doğrulandı. Uzman görevi ayrıca onay gerektirir.':r.attempts?'Yanıt doğrulanamadı.':'Yeni model çağrısı yapılmadı.')+
      ' '+d.model+' · '+r.attempts+' çağrı · girdi '+(r.input??'bilinmiyor')+' · çıktı '+(r.output??'bilinmiyor')+' token · ücret bilinmiyor.';
    }catch{status.textContent='Sonuç alınamadı. İstek ücretlenmiş olabilir. Otomatik tekrar yok.'}
    finally{checking=false;check.disabled=false;void syncDesktop()}
   });
   probe.className='btn';probe.hidden=true;
   el('apiAccessToken')?.addEventListener('change',()=>{clear();status.textContent='Oturum değişti. Erişimi kontrol edin.'});
   const check=button('Model erişimini kontrol et',async()=>{
    if(desktopOffline){status.textContent='Çevrimdışı çalışıyorsunuz. Model çağrısı yapılmadı.';return}
    if(checking)return;
    clear();
    const access=window.StudioJobs?.token();
    if(!access){status.textContent='AI ayarlarına ChemLab erişim anahtarı girin.';return}
    check.disabled=true;status.textContent='Model kataloğu kontrol ediliyor…';
    try{
     const response=await fetch('/api/openai/status',{method:'POST',headers:{Authorization:'Bearer '+access,'Content-Type':'application/json'},
      cache:'no-store',redirect:'error',body:'{}',signal:AbortSignal.timeout(17000)});
     if(!response.ok){status.textContent=response.status===401?'ChemLab oturumu reddedildi. Erişim anahtarını kontrol edin.':'Sunucu model erişimini kontrol edemedi.';return}
     const {catalog:c,last,challenge,access:state,windowsApi}=await response.json();
     window.dispatchEvent(new Event('chemlab-work-changed'));
     if(desktopApi&&windowsApi?.id===desktopApi.id)applyDesktop(windowsApi);
     if(access!==window.StudioJobs.token()){status.textContent='Oturum değişti.';return}
     present(state);
     if(challenge?.ticket&&c.state==='visible'){
      offer={...challenge,owner:access,model:c.model};
      probe.hidden=false;
     }
     const reasons={network:'Bağlantı kesildi',cancelled:'İşlem iptal edildi',incomplete:'Yanıt tamamlanmadı',empty:'Yanıt boş',billing_hard_limit_reached:'Faturalandırma sınırı',unauthorized:'OpenAI kimliği reddedildi',forbidden:'Katalog erişim izni yok',invalid_api_key:'OpenAI anahtarı geçersiz',rate_limit_exceeded:'Hız sınırı',slow_down:'Hız sınırı',model_not_found:'Model erişilemedi',not_found:'Model bulunamadı',limit_unknown:'Kota türü bilinmiyor',credit_balance_exhausted:'API kredisi tükendi',insufficient_quota:'API kotası yetersiz',project_spend_limit_exceeded:'Proje harcama sınırı',organization_spend_limit_exceeded:'Kuruluş harcama sınırı',api_key_spend_limit_exceeded:'Anahtar harcama sınırı',organization_usage_limit_exceeded:'Kuruluş kullanım sınırı'};
     const detail=x=>reasons[x.code]||('HTTP '+(x.http||'—'));
     const result=({visible:'Katalogda görünüyor · '+c.model,paused:'Beklemede · '+new Date(c.until).toLocaleString('tr-TR'),unreachable:'Katalog erişilemedi',disabled:'Sunucuda model hazır değil'})[c.state]||detail(c);
     const seen=last?(last.state==='completed'?'Son API yanıtı alındı (teknik doğrulama ayrı)':'Son API işlemi · '+detail(last))+' · '+new Date(last.at).toLocaleString('tr-TR'):'Bu sunucu oturumunda doğrulanmış model yanıtı yok.';
     status.textContent=result+'. '+seen+' Kredi ve ücret bilgisi bilinmiyor.'+
      (!challenge&&c.state==='visible'?' Tek yanıt kontrolü için yetki, bütçe ve bekleme süresini kontrol edin.':'');
    }catch{status.textContent='Bağlantı kontrolü tamamlanamadı. Yerel hesaplar kullanılabilir.'}
    finally{check.disabled=false}
   });
   check.className='btn';holder.append(status,notice,check,probe);
  });
  statusPanel.classList.add('rdConnection');statusPanel.id='studioAccess';
  const serviceState=()=>{
   if(desktopApi?.personal){
    statusPanel.hidden=true;unlink.hidden=!!desktopApi.ended;
    if(personalNotice()){service.textContent=personalNotice();return}
    service.textContent=desktopApi.connected?'Windows · Kişisel ChatGPT planı · '+desktopApi.model+' · '+desktopApi.used+' / '+desktopApi.limit+
     ' çağrı kullanıldı. '+(desktopApi.remaining?'Görevi önizleyip onaylayın. ':'Çağrı sınırına ulaşıldı. ')+
     'Kalan plan kotası ve kredi tüketimi bilinmiyor. Ücretli API yolu kapalı.':
     desktopApi.message||(desktopApi.reason===429?'Kişisel erişim durdu. Plan sınırını kontrol edin. Otomatik tekrar veya API geçişi yapılmadı.':
      'Kişisel erişim durdu. Model, izin veya kotayı kontrol edin. Yerel pilot kullanılabilir.');
    return;
   }
   if(desktopOffline){service.textContent='Windows · Çevrimdışı çalışma. Uygun kişisel plan için desktop/ChatGPT.cmd, ayrı yetkili API için desktop/OpenAI.cmd kullanın.';return}
   if(desktopApi){
    service.textContent='Windows · OpenAI API · '+desktopApi.model+' · '+desktopApi.used+' / '+desktopApi.limit+' çağrı kullanıldı. '+
     (window.ChemLabAIPaused?'Erişim beklemede. ':desktopApi.remaining?'Her görev onay gerektirir. ':'Oturum sınırı doldu. ')+
     'Ücret bilinmiyor. ChatGPT planından ayrıdır. Bağlantıyı kesmek için konsolda Ctrl+C.';
    return;
   }
   const access=!!(window.StudioJobs?.token()||sessionStorage.getItem('chemlab_access_token')||val('apiAccessToken'));
   if(window.ChemLabOpenAIOnly&&window.ChemLabAIPaused){service.textContent='OpenAI beklemede. Çevrimdışı pilot ve laboratuvar kullanılabilir.';return}
   service.textContent=window.ChemLabOpenAIOnly?
    'OpenAI API · '+(access?'Erişim anahtarı girildi':'AI ayarlarından erişim anahtarını girin')+' · Çağrılar kredi kullanır.':
    'AI için sunucu erişimi gerekir. Yerel pilot çevrimdışı çalışır.';
  };
  const planEvents=location.hostname==='127.0.0.1'&&typeof BroadcastChannel==='function'?new BroadcastChannel('chemlab-plan-logout'):null;
  function detachPlan(){
   requestEpoch++;liveTicket=null;desktopApi.connected=false;desktopApi.ended=true;
   window.StudioJobs.endDesktop();serviceState();window.dispatchEvent(new Event('chemlab-work-changed'));
  }
  if(planEvents)planEvents.onmessage=event=>{
   if(desktopApi?.personal&&event.data===desktopApi.id){
    desktopApi.message='Plan bağlantısı başka sekmede kapatıldı. Yerel araçlar açık.';
    detachPlan();
   }
  };
  const unlink=button('Plan bağlantısını kes',async()=>{
   if(!desktopApi?.personal||unlink.disabled||!confirm('Kişisel izin iptal edilsin mi? Başlamış çağrılar kotanıza yansıyabilir. Önce yerel projenizin yedeğini alın.'))return;
   unlink.disabled=true;
   const owner=window.StudioJobs.token();
   desktopApi.message='Kişisel oturum kapatılıyor…';
   detachPlan();planEvents?.postMessage(desktopApi.id);
   let ok=false;
   try{
    const r=await fetch('/api/plan/disconnect',{method:'POST',headers:{Authorization:'Bearer '+owner,'Content-Type':'application/json'},body:'{}',
     cache:'no-store',redirect:'error',signal:AbortSignal.timeout(45000)});
    ok=r.status===204;
   }catch{}
   desktopApi.message=ok?'Kişisel oturum kapandı. Yerel pilot kullanılabilir.':'İzin iptali doğrulanamadı. Konsolu kapatın ve ChatGPT ayarlarında uygulama erişimini kontrol edin.';
   serviceState();
  });
  unlink.hidden=true;entry.append(unlink);
  serviceState();el('apiAccessToken')?.addEventListener('change',serviceState);window.addEventListener('chemlab-provider-ready',serviceState);
  setTimeout(serviceState,2000);
  health.then(h=>{
   if(!h?.openaiOnly)return;
   specialistPlan=h.specialistPlan===true;
   if(h.deviceSession&&location.hostname==='127.0.0.1'){
    const localGuide=document.querySelector('.rdGuide');
    if(localGuide){localGuide.href='/kilavuz';localGuide.textContent='Yerel kılavuz'}
    if(h.windowsApi&&(h.providers?.openai||h.windowsApi.personal)){applyDesktop(h.windowsApi);if(h.providers?.openai)void offerResume()}
    else if(!h.providers?.openai){desktopOffline=true;serviceState();return}
   }
   pairBox.hidden=!(specialistPlan&&h.parallelPanels===true&&h.providers?.openai);
   el('apiAccessToken')?.addEventListener('input',()=>{pairInput.checked=false;pairInput.onchange()});
   window.ChemLabAIPaused=h.quota?.paused?.includes('openai')===true;
   if(desktopApi?.personal){serviceState();return}
   if(!h.providers?.openai){service.textContent='OpenAI yapılandırması eksik. Yerel pilot çalışır.';return}
   serviceState();
  }).catch(()=>{});
  const pendingSource=make('p',null,'rdSignal');pendingSource.hidden=true;entry.append(pendingSource);
  const clearWatch=()=>{watchChoice=null;pendingSource.hidden=true;pendingSource.textContent=''};
  const edited=()=>{requestEpoch++;clearWatch()};
  brief.addEventListener('input',edited);target.addEventListener('change',edited);line.addEventListener('change',edited);
  brief.setAttribute('data-studio-busy','');target.setAttribute('data-studio-busy','');line.setAttribute('data-studio-busy','');
  // Every block keeps its own code and listeners; only the section that shows it changes.
  const watchBox=make('div'),toolBox=make('div');
  window.ChemRadar?.mount(watchBox,{make,button,collapse,apply:(q,source)=>{
   if(busy)return;showView('pilot');
   target.value='';brief.value=q;syncCatalog();el('rdAim-idea').click();
   watchChoice={question:project().question,source};
   pendingSource.textContent='Yerel fikirler için inceleme adayı · '+source.title;pendingSource.hidden=false;
   localBtn.click();
  }});
  const sector=window.SectorBrief?.mount(watchBox,{make,button,collapse,
   agenda:()=>{const s=restore(),t=window.StageCoach?.tasks?.[s?.stage||0];return s?.data?.report&&t?'Açık proje · '+t.label+' aşaması. '+t.next:null},
   apply:q=>{if(busy)return;showView('pilot');requestEpoch++;clearWatch();target.value='';brief.value=q;materialPanel?.reset();syncCatalog();el('rdAim-idea').click()}});
  setTimeout(()=>sector?.start(),4000);
  window.PilotLab?.utilities?.(toolBox);
  window.ColourAdvisor?.mount?.(toolBox);
  const examples=make('div',null,'rdExamples');for(const [label,q] of [['Sıvı renk','Berrak gazlı içecek için doğal koyu mor sıvı renklendirici. Farklı pigment paçalları değerlendir.'],['Yağda çözünür renk','Waffle kreması için Antep fıstığı yeşili, yağda çözünür renklendirici.'],['Emülsiyon','Waffle kreması için Antep fıstığı yeşili W/O renklendirici; spirulina ve aspir değerlendir.'],['Toz renk','İçecek için suda dispers turuncu toz renklendirici.'],['Sprey kurutma','Siyah havuç konsantresi ile sprey kurutma toz renklendirici.'],['Ekstraksiyon','Siyah havuç antosiyanin ekstraksiyonu; kolon tipi, etanol ve sitrik asit.'],['Çeşni','Cips için barbekü çeşnisi, akışkan toz, düşük tuz.'],['Parlatıcı','Şekerleme için yağ bazlı parlatıcı, parlak yüzey, düşük yapışma.'],['Sos','Domates sos, acı, dökülebilir.']]){const b=button('',()=>{brief.value=q;target.value='';syncCatalog();brief.focus()});b.className='btn rdExample';b.append(make('strong',label),make('span',q));examples.append(b);}collapse(composer,'Örnek talepler',body=>body.append(examples));
  collapse(composer,'Sadece renk ile örnek talepler',body=>{body.append(make('p','Pigment adı yazmak zorunda değilsin. Renk ve varsa uygulama yeterli; bilinmeyen koşullar pilot varsayımıdır.','muted'));const list=make('div',null,'rdExamples');for(const q of ['Gazoz için koyu mor','Waffle kreması için fıstık yeşili','Mayonez için açık sarı','Yoğurt için çilek pembesi','Ketçap için canlı kırmızı','Şekerleme için gökyüzü mavisi','İçecek için turuncu toz renklendirici','Pastel mavi']){const b=button(q,()=>{brief.value=q;target.value='';syncCatalog();brief.focus()});b.className='btn rdExample';list.append(b);}body.append(list);});

  collapse(toolBox,'Ticari hammadde envanteri',body=>{body.append(make('p','Verdiğin stok referansları. Birimsiz renk gücü değerleri aktif yüzde/E1% olarak kabul edilmez.'));const select=make('select');select.add(new Option('Stok formunu incele',''));for(const x of ChemRD.inventory)select.add(new Option(x.name+' · '+x.form+' · '+x.strength,x.id));const out=make('p');select.onchange=()=>{const x=ChemRD.inventory.find(v=>v.id===select.value);out.textContent=x?x.name+' · '+x.form+' · '+x.strength+'. Faz: '+x.phase+'. Lot TDS/CoA ile kontrol.':''};body.append(select,out,make('p','Yardımcı tercihi: '+ChemRD.auxiliaries.join(', ')+'. Rosemary kullanılmaz.'));});
 const homeOut=make('div');homeOut.id='expertProjectOut';homeOut.setAttribute('role','status');
  const history=make('select');history.setAttribute('aria-label','Kaydedilmiş pilot çalışmalar');const refresh=()=>{history.replaceChildren(new Option('Kayıtlı pilot seçin',''));stored().forEach((x,i)=>history.add(new Option((x.data.report.formulations?.[x.data.selectedRecipe]?.title||x.data.report.title)+' · '+new Date(x.date).toLocaleString('tr-TR'),String(i))))};refresh();
  const options=make('div',null,'rdToolbar');const reset=button('Yeni çalışma',()=>{clearWatch();latest=null;mainStage=0;document.body.classList.remove('rd-active');try{localStorage.removeItem(activeKey)}catch{}homeOut.replaceChildren();brief.value='';target.value='';catalog.value='';materialPanel?.reset();el('rdAim-product')?.click();detected();brief.focus();document.querySelectorAll('.expertStrip').forEach(x=>x.remove());compose(true);brief.focus()});reset.className='btn rdPrimarySmall';reset.setAttribute('data-studio-busy','');options.append(reset);const edit=button('Talebi düzenle',()=>{compose(composer.hidden);if(!composer.hidden)brief.focus()});edit.id='rdEditRequest';edit.className='btn';edit.hidden=true;edit.setAttribute('data-studio-busy','');edit.setAttribute('aria-controls','rdComposer');options.append(edit);
  const historyBox=collapse(home,'Kayıtlı çalışmalar',holder=>{holder.append(history,button('Kayıtlı pilotu aç',()=>{const item=stored()[Number(history.value)];if(!busy&&history.value!==''&&item){historyBox.open=false;showView('pilot');showReport(item.data,0)}}));});historyBox.classList.add('rdHistory');const sheetBox=collapse(home,'Excel / CSV arşiv ve laboratuvar araçları',body=>{toolLinks(body);archivePanel(body,latest)});historyBox.addEventListener('toggle',()=>{if(historyBox.open)refresh()});history.addEventListener('focus',refresh);home.prepend(options);home.insertBefore(homeOut,historyBox);
  const actions=make('div',null,'rdToolLinks');
  function studioRoute(label,fn){const b=button(label,fn);b.className='btn';b.setAttribute('data-studio-busy','');actions.append(b)}
  studioRoute('Danışmana sor',()=>{const m=el('mentor');if(m){showView('danisman');m.open=true;m.scrollIntoView({block:'start'});el('mentorAsk').focus({preventScroll:true})}});
  studioRoute('Yeni ürün',()=>{reset.click()});
  studioRoute('Reçeteyi iyileştir',()=>{if(latest)goMain(1);else{showView('kayit');historyBox.open=true;refresh();history.focus()}});
  studioRoute('Üretim sorunu çöz',()=>{if(latest){goMain(2);const q=homeOut.querySelector('[aria-label="Pilota danış"]');if(q){q.closest('details').open=true;q.focus()}}else{brief.placeholder='Ürün ve gözlenen sorunu yaz. Örn. Yağlı dolguda faz ayrıldı.';brief.focus()}});
  studioRoute('Renk eşitle',()=>{
   let target=homeOut.querySelector('.colourAdvisor');
   if(latest&&!target){goMain(3);target=homeOut.querySelector('.colourAdvisor')}
   target=target||toolBox.querySelector('.colourAdvisor');
   if(!target){toolJump('qc','qcSpace');return}
   for(let n=target;n;n=n.parentElement)if(n.tagName==='DETAILS')n.open=true;
   reveal(target);target.scrollIntoView({block:'start'});target.querySelector('select')?.focus({preventScroll:true});
  });
  const trialBook=window.PilotReview?.memory?.(home,()=>!busy&&trialSession===window.StudioJobs?.token());
  let trialSession;
  if(trialBook){
   historyBox.before(trialBook);
   trialBook.addEventListener('toggle',()=>{if(trialBook.open)trialSession=window.StudioJobs?.token()});
   el('apiAccessToken')?.addEventListener('input',()=>{trialBook.open=false});
   studioRoute('Deney hafızası',()=>{reveal(trialBook);trialBook.open=true;trialBook.scrollIntoView({block:'start'})});
  }
  studioRoute('Analiz değerlendir',()=>toolJump('qc'));
  el('wbReturn')?.addEventListener('click',()=>{if(legacy)el('rdLegacyTools').click();el('rdView-'+activeView)?.scrollIntoView({block:'start'})});
  studioRoute('Excel arşivi aç',()=>{toolJump('archive','privateExcel');el('wbChooseFiles')?.focus({preventScroll:true})});
  studioRoute('Reçete sayımı',()=>{
   const view=el('archiveInventory');
   if(view&&!view.hidden){
    toolJump('archive','archiveInventory');view.querySelector('summary')?.focus({preventScroll:true});
   }else{
    toolJump('archive','privateExcel');
    if(!el('wbStatus').textContent)el('wbStatus').textContent='Sayım için Excel seçin veya aşağıdaki şifreli arşivi açın.';
    el('wbChooseFiles')?.focus({preventScroll:true});
   }
  });
  studioRoute('Arşivi denetle',()=>{toolJump('archive','archiveHealth');el('archiveHealthInput')?.focus({preventScroll:true})});
  studioRoute('Teknik hafıza',()=>{if(latest){goMain(0);const panel=homeOut.querySelector('[data-memory]');if(panel){panel.open=true;panel.scrollIntoView({block:'center'})}}else{intentLine.textContent='Ürünü tarif edip bir pilot aç. Teknik hafıza, çalışmayla eşleşen kayıtları getirecek.';brief.focus()}});
  const quickActions=collapse(toolBox,'Laboratuvar, teknik hafıza ve diğer araçlar',body=>body.append(actions));quickActions.classList.add('rdSecondaryActions');
  const advanced=make('details',null,'expertMore rdAdvanced');advanced.append(make('summary','Gelişmiş eski form ve hesap araçları'));
  // Preserve legacy DOM and events. Move existing content behind one explicit disclosure.
  const oldChildren=[...top.children].filter(n=>n!==title);
  for(const n of oldChildren)advanced.append(n);
  top.append(home,advanced);
  const mentor=window.MentorPanel?.mount(home,{openTool:toolJump,deep:q=>{if(busy)return;showView('pilot');requestEpoch++;clearWatch();target.value='';brief.value=q;materialPanel?.reset();syncCatalog();el('rdAim-product').click();detected();entry.scrollIntoView({block:'start'})}});
  openWork=window.OpenAIWork?.mount(home,{getDevice:()=>desktopApi,isOffline:()=>desktopOffline,isBusy:()=>busy,apply:applyDesktop,settings:openAccess});
  // Remove redundant legacy field labels and keep the shared textarea visible.
  const oldLabels=advanced.querySelectorAll('label[for="universalBrief"]');oldLabels.forEach(n=>n.remove());
  controls.set('dashboard',{button:aiBtn,out:homeOut});
  const legacyBtn=button('Laboratuvar araçları',()=>{legacy=!legacy;document.body.classList.toggle('rd-legacy',legacy);legacyBtn.textContent=legacy?'Stüdyoya dön':'Laboratuvar araçları';if(!legacy)toStudio();else{const shelf=document.querySelector('#tab-dashboard .toolShelf');shelf?.scrollIntoView({block:'start',behavior:'smooth'});}});legacyBtn.className='btn rdLocal';legacyBtn.id='rdLegacyTools';const moreSettings=make('div',null,'rdToolbar');moreSettings.append(legacyBtn);
  const themeKey='chemlab_studio_theme';let theme='light';try{theme=localStorage.getItem(themeKey)==='dark'?'dark':'light'}catch{}const themeBtn=button('',()=>{theme=theme==='dark'?'light':'dark';applyTheme();try{localStorage.setItem(themeKey,theme)}catch{}});themeBtn.className='btn rdTheme';themeBtn.id='rdTheme';function applyTheme(){document.body.classList.toggle('rd-light',theme==='light');document.documentElement.classList.toggle('dark',theme==='dark');themeBtn.textContent=theme==='light'?'Koyu tema':'Açık tema';themeBtn.setAttribute('aria-pressed',String(theme==='dark'));}applyTheme();moreSettings.append(themeBtn);const guide=make('a','Kılavuz','btn rdGuide');guide.href='/kilavuz';guide.target='_blank';guide.rel='noopener noreferrer';moreSettings.append(guide);const lookBox=collapse(home,'Görünüm, kılavuz ve tüm laboratuvar araçları',body=>body.append(moreSettings));lookBox.classList.add('rdSecondaryActions');
  const mainNav=document.querySelector('.nav-tab[data-tab="dashboard"]');if(mainNav){for(const n of mainNav.childNodes)if(n.nodeType===3&&n.textContent.trim())n.textContent='Stüdyo';}
  const header=document.querySelector('.topbar-inner');const headerStudio=button('Stüdyo',()=>{if(location.hash==='#laboratuvar')window.history.replaceState(null,'',location.pathname+location.search);classic(false);legacy=false;document.body.classList.remove('rd-legacy');legacyBtn.textContent='Laboratuvar araçları';toStudio()});headerStudio.className='btn rdHeaderStudio';header?.append(headerStudio);
  leaveTools=()=>{if(legacy||document.body.classList.contains('appClassic'))headerStudio.click()};
  if(window.ChemDesk)header?.append(window.ChemDesk.badge(go));
  const settings=button('AI ayarları',()=>{const open=document.body.classList.toggle('rd-settings');settings.setAttribute('aria-expanded',String(open));});settings.className='btn rdHeaderSettings';settings.setAttribute('aria-expanded','false');header?.append(settings);
  const tools=button('Araçlar',()=>el('findTool')?.click());tools.className='btn rdHeaderTools';header?.append(tools);
  const mapping={design:0,rnd:1,prod:2,extract:2,qc:3,sales:4,food:1,report:5};
  for(const n of document.querySelectorAll('.nav-tab[data-tab]'))if(n.dataset.tab in mapping)n.addEventListener('click',e=>{
   if(legacy||internalNav)return;
   e.preventDefault();e.stopImmediatePropagation();
   if(latest){goMain(mapping[n.dataset.tab]);return;}
   goMain(0);compose(true);if(n.dataset.tab==='extract')target.value='extraction';else if(n.dataset.tab==='food')target.value='seasoning';detected();brief.focus();
  },true);
  const route=(id,scope)=>el(id)?.addEventListener('click',e=>{if(legacy||location.hash==='#laboratuvar')return;e.preventDefault();e.stopImmediatePropagation();const body=gather(scope);if(body.question){compose(true);brief.value=body.question;target.value=body.manufacturingTarget||'';detected();goMain(0);if(['ensemble','gemini','openai'].includes(val('globalAiStrategy')))start('dashboard',body);else runLocal(body)}else goMain(0)},true);
  for(const [id,scope] of [['btnRunExtractionAi','extract'],['btnRunRndAi','rnd'],['btnRunDesignAi','design'],['btnUniversalAi','dashboard'],['btnRunFoodProductAi','food'],['btnRunSalesAi','sales']])route(id,scope);
  for(const n of document.querySelectorAll('[data-dashboard-tab]'))if(n.dataset.dashboardTab in mapping)n.addEventListener('click',e=>{if(legacy)return;e.preventDefault();e.stopImmediatePropagation();goMain(mapping[n.dataset.dashboardTab]);brief.focus()},true);
  // Keep floating assistant from obscuring work on mobile; users can still use it in legacy mode.
  const float=el('clai3-open');float?.addEventListener('click',e=>{if(legacy||e.isTrusted===false)return;e.preventDefault();e.stopImmediatePropagation();goMain(mainStage)},true);
  async function offerResume(){
   const owner=window.StudioJobs?.token();
   el('expertResume')?.remove();el('expertRecovery')?.remove();
   const pending=await window.StudioJobs?.restore()||pendingReport();
   if(owner!==window.StudioJobs?.token())return;
   if(!busy&&pending&&!el('expertResume')){
   const resume=button('Yarım kalan raporu getir · yeni AI çağrısı yapmaz',()=>{resume.remove();el('expertRecovery')?.remove();if(owner===window.StudioJobs?.token())watchReport(pending);else homeOut.textContent='Oturum değişti.'});
   resume.id='expertResume';homeOut.before(resume);
   if(pending.intent&&pending.version===studioVersion()){
    const panel=make('details',null,'expertMore');panel.id='expertRecovery';
    panel.append(make('summary','Bu cihazdaki ara sonuçları aç'));
    panel.ontoggle=()=>{
     if(!panel.open)return;
     if(!window.StudioJobs?.owns(pending,owner)){panel.remove();return}
     if(!panel.querySelector('section'))recoveryOptions(panel,pending,owner,true);
    };
    homeOut.before(panel);
   }
   }
  }
  const labLink=make('a','Tüm laboratuvar araçlarını aç','btn');
  labLink.href='#laboratuvar';
  // Advanced connection settings live under Bağlantılar. The classic layout gets them back in its header.
  const advancedAi=window.ChemDesk?make('div'):null,headerActions=document.querySelector('.topbar .header-actions'),apiBar=el('apiConfigBar'),homes=[headerActions,apiBar].map(n=>n&&{n,mark:n.parentNode.insertBefore(document.createComment('home'),n)});
  function classic(on){document.body.classList.toggle('appClassic',on);if(!advancedAi)return;for(const x of homes)if(x){if(on)x.mark.after(x.n);else advancedAi.append(x.n)}}
  const linkBox=make('div'),deskHome=make('div'),logHome=make('div'),factoryHome=make('div');window.ChemFactory?.mount(factoryHome);
  window.ChemDesk?.links(linkBox);if(advancedAi)collapse(linkBox,'Gelişmiş yapay zekâ ayarları',b=>b.append(advancedAi));classic(false);
  const match=()=>{go('araclar');[...actions.querySelectorAll('button')].find(b=>b.textContent==='Renk eşitle')?.click()};
  window.ChemDesk?.mount(deskHome,{openTool:toolJump,go,match});window.ChemDesk?.history(logHome,go);
  const freeChat=button('Serbest soru · Ortak AI',()=>el('clai3-open')?.click());freeChat.className='btn';freeChat.id='rdFreeChat';
  const deep=button('Derin rapor · 20 rol, yüksek token',()=>go('pilot'));deep.className='btn';deep.id='rdDeepReport';
  const extraTools=make('div',null,'rdToolLinks');extraTools.append(deep,freeChat);toolBox.prepend(extraTools);
  const labMode=()=>{
   if(location.hash!=='#laboratuvar')return;
   classic(true);if(!legacy)legacyBtn.click();
   document.querySelectorAll('.navGroup').forEach(g=>g.open=true);
   advanced.open=true;top.open=true;
   if(!document.body.classList.contains('rd-settings'))settings.click();
  };
  labLink.onclick=()=>{if(location.hash==='#laboratuvar')labMode()};
  window.addEventListener('hashchange',labMode);
  historyBox.before(labLink);
  sections({home,top,advanced,danisman:[deskHome,mentor],fabrika:[factoryHome],pilot:[options,el('workAccess'),composer,homeOut],araclar:[toolBox,sheetBox],takip:[watchBox],kayit:[logHome,historyBox,trialBook],ayar:[linkBox,lookBox,labLink,advanced]});
  const plainFocus=brief.focus.bind(brief);brief.focus=o=>{showView('pilot');plainFocus(o)};
  void offerResume();
  el('apiAccessToken')?.addEventListener('change',offerResume);
  detected();const saved=restore();if(saved){latest=saved.data;render(homeOut,latest,'all',saved.stage||0);distribute(latest);compose(false)}else compose(true);
  labMode();
  if(VIEWS.some(x=>x[0]===location.hash.slice(1)))showView(location.hash.slice(1),false);else if(latest)showView('pilot',false);else showView(onDevice&&desktopApi?'pilot':'danisman',false);
  window.addEventListener('hashchange',()=>{const id=location.hash.slice(1);if(!VIEWS.some(x=>x[0]===id))return;if(legacy)headerStudio.click();showView(id,false)});
 }
 window.ChemExpert={view:showView,start,gather,render,reviewMeasurement,openTool:toolJump,latest:()=>latest};
 function boot(){
  const files=['/openai-work.js','/stage-coach.js','/measurement-review.js','/experiment-backup.js','/spray-history.js','/claim-trace.js','/studio-jobs.js','/lot-reference.js','/stage-memory.js','/pilot-review.js','/plant-profile.js','/process-curve.js','/batch-review.js','/batch-panel.js','/response-study.js','/study-panel.js','/factory-lab.js','/feasibility.js','/adviser.js','/radar.js','/material-panel.js','/sector-brief.js'];
  function next(){
   const file=files.shift();if(!file)return bootLab();
   const s=make('script');s.src=file;s.onload=s.onerror=next;document.head.append(s);
  }
  next();
 }
 function bootLab(){
  if(!window.PilotLab){
   const lab=document.createElement('script');lab.src='/pilot-lab.js';lab.onload=lab.onerror=startStudio;document.head.append(lab);
  }else startStudio();
 }
 function startStudio(){if(window.ChemRD){install();return;}const script=document.createElement('script');script.src='/rd-engine.js';script.onload=install;script.onerror=()=>{console.error('Yerel Ar-Ge motoru yüklenemedi.');};document.head.append(script);}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
