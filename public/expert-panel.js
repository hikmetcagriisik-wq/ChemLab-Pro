'use strict';
(()=>{
 const el=id=>document.getElementById(id),val=id=>el(id)?.value?.trim()||'',num=id=>{const v=val(id);return v===''?null:Number(v.replace(',','.'))};
 const selected=id=>{const x=el(id);return x?.selectedOptions?.[0]?.textContent||''};
 const make=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
 const strategy=()=>['gemini','openai','ensemble'].includes(val('globalAiStrategy'))?val('globalAiStrategy'):'ensemble';
 const scopes={dashboard:'Genel talep',design:'Yeni ürün',rnd:'Formülasyon',extract:'Ekstraksiyon',prod:'Proses',qc:'Kalite kontrol',sales:'Satış',food:'Gıda ürünü'};
 const group=(parent,title,body)=>{const h=make('h3',title);parent.append(h);if(body)parent.append(make('p',body));};
 const items=(parent,arr,formatter)=>{if(!arr?.length)return;const ul=make('ul');for(const item of arr)ul.append(make('li',formatter?formatter(item):item));parent.append(ul)};
 const button=(label,fn)=>{const b=make('button',label,'btn btn-primary');b.type='button';b.onclick=fn;return b};
 const controls=new Map();let busy=false,latest=null;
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
 function drawEvidence(container,d){
  group(container,'Literatür, mevzuat ve açık sektör kaynakları');
  const e=d.evidence||{};container.append(make('p',`Makale kaydı: ${e.literatureFound||0} · Alınan mevzuat metni: ${e.legalFetched||0} · Alınan üretici sayfası: ${e.industryFetched||0}. Makale özeti, üretici beyanı ve resmi belge farklı kanıt türleridir. Kategori ve güncel izin ayrıca doğrulanmalıdır.`,'muted'));
  for(const source of e.sources||[]){const p=make('p');p.append(sourceLink(source),make('span',' · '+({retrieved:'kayıt/özet',fetched:'metin alındı',link_only:'yalnız bağlantı'}[source.liveStatus]||'kaynak')));container.append(p);}
  items(container,d.report.sourceNotes,x=>x.id+' · '+x.note);
  if(!e.literatureFound)container.append(make('p','İlgili makale kaydı otomatik alınamadı; öneri kaynakla doğrulanmış sayılmaz.','callout callout-warn'));
  items(container,d.report.regulatory,x=>[x.market,x.issue,x.sourceId].filter(Boolean).join(' · '));
 }
 function applyRecipe(d,index,batch){
   const f=d.report.formulations[index];if(!f?.balanced||d.audit?.verdict==='reject'||!Number.isFinite(batch)||batch<=0||batch>50000)throw Error('Dengeli, reddedilmemiş pilot ve geçerli kg miktarı gerekli.');
   const copy=savePilot(d,index,batch);if(!copy)throw Error('Pilot bu cihazda kaydedilemedi.');
   latest=copy;distribute(copy);
   // A generic pilot is deliberately not silently mapped into incompatible measured or concentrate fields.
   // For supported food families/preparations, use the existing revision-aware project transfer.
   const compatible=f.complete&&['dry_seasoning','sauce','colorant_preparation'].includes(f.kind)&&d.audit?.verdict==='approve'&&typeof window.applyTechnicalPilot==='function';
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
 function project(){
  const ids=['universalColor','universalFamily','universalBase','universalPh','universalTemp','universalBatch','universalMatrix','universalForm'];
  const [color,family,base,ph,temp,batchKg,matrix,form]=ids.map(val);
  const data={brief:val('universalBrief'),color,family,base,ph,temp,batchKg,matrix,form};
  let known={};try{known=Pilot.summary(data,ChemBrief.analyse(data),val('reviewForm')||'Belirsiz')}catch{}
  // Legacy auto-analysis may infer pH; only explicit form entries are user facts.
  for(const [k,id] of [['ph','universalPh'],['temp','universalTemp'],['batchKg','universalBatch']])known[k]=num(id);
  known.seconds=null;
  return {question:data.brief,manufacturingTarget:val('expertTarget')||undefined,known,technicalContext:[val('universalProduct'),val('universalMatrix'),color,selected('universalForm'),selected('universalBase'),selected('universalSolubility'),val('universalEquipment'),...Array.from(el('universalMaterialSelection')?.selectedOptions||[]).map(o=>o.textContent)].join(' '),scope:'project'};
 }
 function gather(scope){
  const p=project();
  if(scope==='extract')return {question:[val('exRawMaterial'),val('exTarget')].filter(Boolean).join(' · ')||p.question,scope:'extraction',known:{family:'extraction',ph:num('exPh'),temp:num('exTemp'),rawKg:num('exRawKg'),ratio:num('exRatio'),cycles:el('exCycles')?.dataset.expertTouched?num('exCycles'):null,minutes:num('exTime'),recoveryPct:num('exSolventRecovery'),solvent:val('exSolvent'),productForm:val('exProductForm')},technicalContext:[val('exParticle'),val('exSpecification'),selected('exSolvent'),selected('exProductForm'),selected('exMarket'),p.technicalContext].join(' ')};
  if(scope==='rnd')return {...p,question:[val('rndAiQuery')||p.question,selected('rndPrimaryDye'),selected('rndGrade')].filter(Boolean).join(' · '),known:{...p.known,ph:num('rndTargetPh')??p.known.ph,temp:num('rndProcessTemp')??p.known.temp,seconds:num('rndHoldSeconds')??p.known.seconds,batchKg:num('rndBatchKg')??p.known.batchKg,targetE1:num('rndTargetE1')},technicalContext:[p.technicalContext,selected('rndPrimaryDye'),selected('rndSecondaryDye'),selected('rndGrade'),selected('rndCarrier'),selected('rndEmulsifier'),el('rndClear')?.checked?'berrak suda çözünür':''].join(' ')};
  const q={design:'designBrief',sales:'salesSmartNote',prod:'prodAiQuery',qc:'qcAiQuery',food:'foodProductBrief'}[scope];
  if(q)return {...p,question:[val(q),p.question].filter(Boolean).join(' · '),scope,manufacturingTarget:scope==='food'?(val('foodProductFamily')==='sauce'?'sauce':val('foodProductFamily')==='beverage_powder'?'beverage_powder':'seasoning'):p.manufacturingTarget};
  return p;
 }
 const names={ph:'pH',temp:'Sıcaklık (°C)',seconds:'Süre (sn)',batchKg:'Parti (kg)',rawKg:'Kuru hammadde (kg)',ratio:'Solvent/kuru hammadde (kg/kg)',cycles:'Çevrim',minutes:'Süre (dk)',recoveryPct:'Geri kazanım hedefi (%)',dosePct:'Doz (%)',targetE1:'Hedef E1% 1cm'};
 const stepsList=[['Ürün önerisi','Hedef ve seçenekler'],['Formülasyon','100 kg reçeteler'],['Üretim prosesi','Seçilen reçetenin prosesi'],['Kalite kontrol','Ölçüm ve deneme'],['Müşteri uygulaması','Doz ve koşullar'],['Kaynaklar','Mevzuat ve literatür']];
 const recipeIndex=d=>Number.isInteger(d.selectedRecipe)&&d.report.formulations[d.selectedRecipe]?d.selectedRecipe:null;
 const view=(parent,title)=>{const n=make('div',null,'expertStage');group(n,title);parent.append(n);return n};
 function collapse(parent,title,fn){const d=make('details',null,'expertMore');d.append(make('summary',title));const content=make('div');fn(content);d.append(content);parent.append(d);return d;}
 function pair(parent,label,text){if(!text)return;const p=make('p');p.append(make('strong',label+' · '),document.createTextNode(text));parent.append(p);}
 function recipeCard(parent,d,f,index,choose){
   const card=make('section',null,'expertRecipe');group(card,(index===0?'Önerilen · ':'Alternatif '+(index+1)+' · ')+(f.title||recipeKinds[f.kind]||'Pilot reçete'),f.reason);
   pair(card,'Renk yaklaşımı',f.colorStrategy);pair(card,'Preparat türü',recipeKinds[f.kind]);
   if(f.basis)pair(card,'Kütle esası',f.basis);
   const scale=make('input');scale.type='number';scale.min='0.001';scale.max='50000';scale.step='any';scale.value=d.brief.basisKg||100;
   const label=make('label','Parti / giriş (kg) ');label.append(scale);card.append(label);
   const table=make('table',null,'expertTable'),thead=make('thead'),tr=make('tr');
   for(const text of ['Hammadde / E kodu','%','kg'])tr.append(make('th',text));thead.append(tr);table.append(thead);
   const tbody=make('tbody'),weights=[];
   for(const row of f.rows){
    const line=make('tr'),name=make('td');name.append(make('strong',row.name),make('small',row.identity?.code||'Kimlik doğrulanmalı','expertCode'));
    if(row.form||row.phase)name.append(make('small',[row.form,row.phase].filter(Boolean).join(' · '),'muted'));
    line.append(name,make('td',row.pct==null?'—':fmt(row.pct)));const kg=make('td');weights.push(kg);line.append(kg);tbody.append(line);
    const teach=make('tr'),cell=make('td');cell.colSpan=3;
    collapse(cell,'Neden bu hammadde? İkameleri göster',body=>{
      pair(body,'İşlev',row.role);pair(body,'Neden bu madde ve oran?',row.why||'Bu satır için sayısal gerekçe doğrulanmadı.');pair(body,'Preparat ve aplikasyon etkisi',row.effect||'Uygulama testinde doğrula.');
      if(row.substitutes?.length){group(body,'Alternatif hammaddeler');items(body,row.substitutes,x=>[x.name,x.condition].filter(Boolean).join(' · '));}else body.append(make('p','İkame belirtilmedi; doz ve faz uyumu doğrulanmadan değiştirmeyin.'));
      pair(body,'E kodu / statü',row.identity?.note);
      if(row.identity?.source){const link=make('a','AB kimlik listesi (izin anlamına gelmez)');link.href=row.identity.source;link.target='_blank';link.rel='noopener noreferrer';body.append(link)}
    });teach.append(cell);tbody.append(teach);
   }
   const foot=make('tfoot'),total=make('tr'),sum=make('td',f.balanced?'100':'—'),weightTotal=make('td');total.append(make('th','TOPLAM'),sum,weightTotal);foot.append(total);table.append(tbody,foot);
   const update=()=>{const n=Number(scale.value),ok=f.balanced&&n>0&&n<=50000;weights.forEach((g,i)=>g.textContent=ok?fmt(n*f.rows[i].pct/100):'—');weightTotal.textContent=ok?fmt(n):'—';};scale.addEventListener('input',update);update();
   const wrap=make('div',null,'table-wrap');wrap.append(table);card.append(wrap);
   if(f.balanced)card.append(make('p','%100 kütle dengesi · 100 kg referans; hazırlık kaybı veya ekstraksiyon çıkışı değildir.','muted'));else card.append(make('p','Kütle dengesi geçersiz; aktarılamaz.','callout callout-warn'));
   if(!f.complete)card.append(make('p','Bazı öğretici/proses/QC alanları eksik; üretim taslağı tamamlanmadan gerçek üretimde kullanmayın.','callout callout-warn'));
   items(card,f.risks,x=>'Risk: '+x);
   if(f.balanced&&d.audit?.verdict!=='reject')card.append(button(recipeIndex(d)===index?'Seçili reçete · prosese geç':'Bu reçeteyi seç · prosese geç',()=>{
    const n=Number(scale.value);if(!Number.isFinite(n)||n<=0||n>50000){scale.reportValidity();return;}choose(index,n);
   }));
   parent.append(card);
 }
 function drawSteps(parent,arr){
   if(!arr?.length){parent.append(make('p','Bu alternatif için üretim adımları henüz yapılandırılmadı. Müşteri prosesini üretim talimatı olarak aktarmayın.','callout callout-warn'));return;}
   const ol=make('ol',null,'expertProcess');for(const x of arr){const li=make('li');li.append(make('strong',x.step));pair(li,'Ekipman',x.equipment);pair(li,'Koşul',x.settings);pair(li,'Neden',x.reason);pair(li,'Kontrol',x.check);ol.append(li)}parent.append(ol);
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
   if(f?.applicationDose)drawDose(parent,f.applicationDose);else if(f)parent.append(make('p','Seçili reçete için bağlı dozaj yok; aşağıdaki genel aday dozlarını eşdeğer kabul etmeyin.','muted'));
   collapse(parent,'Tüm alternatiflerin uygulama dozları',body=>{
    const arr=r.formulations.map(x=>x.applicationDose).filter(Boolean);for(const dose of (arr.length?arr:r.dosages||[]))drawDose(body,dose);
    if(!arr.length&&!r.dosages?.length)body.append(make('p','Doz denemesi henüz üretilmedi.'));
   });
 }
 function render(container,d,part='all',initial=0){
  container.replaceChildren();const r=d.report;
  const panel=make('div',null,'expertWizard');container.append(panel);let current=Math.max(0,Math.min(5,initial));
  const select=(index,batch)=>{
   d.selectedRecipe=index;d.brief.basisKg=batch;d.brief.basisSource='pilot-selected';latest=d;
   if(!savePilot(d,index,batch))panel.prepend(make('p','Pilot bu cihazda kaydedilemedi; oturum içinde devam edin.','callout callout-warn'));
   if(container.closest('.expertStrip')){document.querySelector('[data-tab="dashboard"]')?.click();render(el('expertProjectOut'),d,'all',2);distribute(d);el('expertProjectOut').scrollIntoView({block:'start',behavior:'smooth'});return;}
   distribute(d);current=2;paint();panel.scrollIntoView({block:'start',behavior:'smooth'});
  };
  const jump=i=>{if((i===2||i===3)&&recipeIndex(d)===null)i=1;current=i;paint();panel.scrollIntoView({block:'start',behavior:'smooth'})};
  function paint(){
   panel.replaceChildren();
   const heading=make('div',null,'expertWizardHead');
   heading.append(make('p','ÜRETİM HEDEFİ · '+(targetNames[d.brief.manufacturingTarget]||'Pilot taslağı'),'expertEyebrow'),make('h2',r.title||'Ar-Ge çalışma planı'),make('p',d.reviewed?'Ortak denetim tamamlandı · Pilot taslağı':d.audit?.verdict==='reject'?'Denetçi reddetti · Revizyon gerekli':d.audit?'Teknik denetim var · Pilot doğrulama gerekli':'Pilot önerisi · Bağımsız denetim yok','muted'));panel.append(heading);
   const nav=make('nav',null,'expertSteps');nav.setAttribute('aria-label','Uzman çalışma aşamaları');
   for(let i=0;i<stepsList.length;i++){const b=make('button',(i+1)+'. '+stepsList[i][0],current===i?'expertStep current':'expertStep');b.type='button';if(current===i)b.setAttribute('aria-current','step');b.onclick=()=>jump(i);nav.append(b)}panel.append(nav);
   const f=recipeIndex(d)!==null?r.formulations[recipeIndex(d)]:null;
   if(f)panel.append(make('p','Seçili: '+f.title+' · '+fmt(d.brief.basisKg)+' kg','expertSelected'));
   const page=view(panel,stepsList[current][0]+' · '+stepsList[current][1]);
   if(current===0){
     page.append(make('p',r.summary),make('p',r.recommendation));
     for(const [i,opt] of (r.formulations||[]).entries()){
      const c=make('div',null,'expertOption');group(c,(i===0?'Öneri':'Alternatif '+(i+1))+' · '+opt.title,opt.colorStrategy||opt.reason);pair(c,'Preparat',recipeKinds[opt.kind]);pair(c,'Neden',opt.colorStrategy?opt.reason:'');c.append(button('Reçeteyi incele',()=>jump(1)));page.append(c);
     }
     if(r.formulationNote)page.append(make('p',r.formulationNote,'muted'));
     if(r.alternatives?.length)collapse(page,'Diğer yöntemler ve elenen seçenekler',x=>items(x,r.alternatives,a=>[a.title,a.why,a.tradeoff].filter(Boolean).join(' · ')));
     collapse(page,'Müşteri koşullarını incele',x=>drawApplication(x,d));
   }else if(current===1){
     page.append(make('p','Her seçenek 100 kg toplam giriş / %100 formül bazındadır. Parti miktarını istersen değiştirebilirsin.','muted'));
     for(const [i,option] of (r.formulations||[]).entries())recipeCard(page,d,option,i,select);
     if(!r.formulations?.length)page.append(make('p','Uygun üretim reçetesi alınamadı. Yeni talep veya alternatif iste.','callout callout-warn'));
   }else if(current===2){
     if(f){pair(page,'Üretilecek preparat',f.title);drawSteps(page,f.manufacturingSteps);items(page,f.risks,x=>'Risk: '+x);
     if(recipeIndex(d)===0)collapse(page,'İlk seçeneğin ek üretim parametreleri',x=>items(x,r.parameters,a=>[a.name,a.value,a.reason,a.verify].filter(Boolean).join(' · ')));
     if(f.complete&&d.audit?.verdict==='approve'){const msg=make('p');page.append(button('Seçili pilotu hesaplama alanlarına aktar',()=>{if(!confirm('Seçili reçete için uyumlu hesap alanları güncellensin mi? Mevcut proje sürümlenir; üretim onayı değildir.'))return;try{msg.textContent=applyRecipe(d,recipeIndex(d),d.brief.basisKg)}catch(e){msg.textContent=e.message}}),msg);}
     }
   }else if(current===3){
     if(f?.quality?.length)for(const check of f.quality){const c=make('div',null,'expertOption');group(c,check.test);pair(c,'Yöntem',check.method);pair(c,'Pilot hedef',check.target);page.append(c);}
     else page.append(make('p','Seçilen reçete için kalite planı eksik; deneme öncesi tamamla.','callout callout-warn'));
     group(page,'Doğrulama denemeleri');items(page,r.verification);if(r.questions?.length)collapse(page,'Doğrulanacak eksik bilgiler',x=>items(x,r.questions));
   }else if(current===4)drawApplication(page,d);
   else{
     drawEvidence(page,d);
     if(d.audit){group(page,'Gemini teknik denetimi',d.audit.summary);items(page,d.audit.findings,x=>[x.issue,x.action].filter(Boolean).join(' → '));}
     const follow=make('textarea');follow.rows=2;follow.placeholder='Örn. Bu pigment yerine ne kullanabilirim?';const out=make('div');
     page.append(follow,button('Danışmana sor',()=>{if(!follow.value.trim())return;start('dashboard',{question:follow.value,followUp:true,priorTerms:d.brief.terms,known:d.brief.known,manufacturingTarget:d.brief.manufacturingTarget,scope:d.brief.extraction?'extraction':'project'},out)}),out);
     page.append(button('Seçili pilotu kaydet',()=>{if(f)savePilot(d,recipeIndex(d),d.brief.basisKg)}));
     page.append(button('Reçete ve üretim planını indir (.txt)',()=>{
      if(!f)return;const parts=[r.title,f.title,'Parti: '+d.brief.basisKg+' kg',...f.rows.map(x=>x.name+' | '+(x.identity?.code||'')+' | '+x.pct+'% | '+fmt(d.brief.basisKg*x.pct/100)+' kg | '+x.role+' | '+x.why+' | '+x.effect),...(f.manufacturingSteps||[]).map(x=>[x.step,x.equipment,x.settings,x.reason,x.check].join(' · ')),...(f.quality||[]).map(x=>[x.test,x.method,x.target].join(' · ')),'Pilot taslağı; üretim onayı değildir.'];
      const a=make('a');const url=URL.createObjectURL(new Blob([parts.join('\n')],{type:'text/plain;charset=utf-8'}));a.href=url;a.download='ChemLab-Pilot-Recete.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
     }));
   }
   const bottom=make('div',null,'expertBottom');if(current>0){const prev=button('← Geri',()=>jump(current-1));prev.className='btn';bottom.append(prev)}if(current<5){const next=button(current===1&&recipeIndex(d)===null?'Önce alternatif reçeteyi seç':'Sonraki: '+stepsList[current+1][0]+' →',()=>jump(current+1));next.disabled=current===1&&recipeIndex(d)===null;bottom.append(next);}panel.append(bottom);
  }
  paint();
 }
 function distribute(d){
  const mapping={rnd:1,prod:2,qc:3,sales:4,design:0,report:5};
  if(d.brief.manufacturingTarget==='extraction')mapping.extract=2;
  if(['seasoning','sauce','beverage_powder','finished_food','glaze'].includes(d.brief.manufacturingTarget))mapping.food=1;
  for(const scope of ['rnd','prod','qc','extract','sales','design','food','report']){
   const target=el('tab-'+scope);if(!target)continue;let section=el('expert-report-'+scope);
   if(!(scope in mapping)){section?.remove();continue;}
   if(!section){section=make('details',null,'card expertStrip');section.id='expert-report-'+scope;target.prepend(section)}
   section.replaceChildren(make('summary','Seçili Ar-Ge çalışması · '+(d.report.title||'Pilot plan')));
   const body=make('div');render(body,d,'all',mapping[scope]);section.append(body);section.open=false;
  }
 }
 function outFor(scope){if(scope==='dashboard'||scope==='project')return el('expertProjectOut');return controls.get(scope)?.out||el('expertProjectOut')}
 async function start(scope='dashboard',override,outOverride){
  if(busy)return;
  const out=outOverride||outFor(scope),body=override||gather(scope),mode=body.mode||strategy();
  if(!body.question?.trim()){out.textContent='Yalnız ne yapmak istediğinizi yazın. Örnek: Black carrot antosiyanin ekstraksiyonu veya mor içecek.';return;}
  const token=sessionStorage.getItem('chemlab_access_token')||val('apiAccessToken');
  if(!token){out.textContent='API Ayarı bölümünden ChemLab erişim anahtarını girin.';return;}
  if(el('privateChecks')?.checked)try{body.archiveChecks=window.localPilotChecks?.(body.question)||[]}catch{}
  body.mode=mode;
  if(!confirm((mode==='ensemble'?'OpenAI + Gemini API (iki çağrı; OpenAI ayrı ücretli; açık kaynak taraması dahil)':mode+' API')+' ile uzman pilot raporu hazırlansın mı? Eksik değerler öneri olarak işaretlenecek; yalnız tanınan genel teknik terimler ve sayısal hedefler gönderilir.'))return;
  busy=true;controls.forEach(x=>x.button.disabled=true);out.textContent='Uzman teknik raporu hazırlanıyor…';
  try{
   const response=await fetch('/api/expert',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(body),signal:AbortSignal.timeout(155000)});
   const d=await response.json();if(!response.ok||!d.ok)throw Error(d.error||'HTTP '+response.status);
   latest=d;
   if(out.id==='clai3-out'&&el('expertProjectOut')){
    el('clai3-box').hidden=true;out.textContent='Çalışma proje masasına aktarıldı.';document.querySelector('[data-tab="dashboard"]')?.click();render(el('expertProjectOut'),d);distribute(d);el('expertProjectOut').scrollIntoView({block:'start',behavior:'smooth'});
   }else{render(out,d);distribute(d);out.scrollIntoView({block:'start',behavior:'smooth'});}
  }catch(e){out.textContent='Uzman raporu: '+e.message+'. Otomatik tekrar yapılmadı.'}
  finally{busy=false;controls.forEach(x=>x.button.disabled=false)}
 }
 function install(){
  const brief=el('universalBrief');if(!brief||el('expertProjectOut'))return;
  brief.placeholder='Ne yapmak istiyorsun? Örn. Black carrot antosiyanin ekstraksiyonu, mor içecek, glikoz şurubu…';
  const home=make('div',null,'expertPanel');home.append(make('h3','Ar-Ge danışmanı'),make('p','Aplikasyonu ve istediğin rengi yaz. Bizim üretimimiz varsayılan olarak renklendirici; müşteri prosesini ayrı gösteririz. Reçeteler 100 kg bazında hesaplanır.'));
  const target=make('select');target.id='expertTarget';target.setAttribute('aria-label','Bizim üreteceğimiz ürün');target.add(new Option('Renklendirici / otomatik hedef',''));for(const [key,label] of Object.entries(targetNames))target.add(new Option(label,key));const targetLabel=make('label','Bizim üreteceğimiz ürün');targetLabel.append(target);home.append(targetLabel);
  const homeBtn=button('Uzman raporu hazırla · '+(strategy()==='ensemble'?'OpenAI + Gemini':strategy()),()=>start('dashboard'));const homeOut=make('div');homeOut.id='expertProjectOut';homeOut.setAttribute('role','status');const history=make('select');history.setAttribute('aria-label','Kaydedilmiş uzman pilotları');const refresh=()=>{history.replaceChildren(new Option('Kayıtlı pilot seçin',''));stored().forEach((x,i)=>history.add(new Option(x.data.report.title+' · '+new Date(x.date).toLocaleString('tr-TR'),String(i))))};refresh();home.append(homeBtn);collapse(home,'Kayıtlı çalışmalar',holder=>holder.append(history,button('Kayıtlı pilotu aç',()=>{const item=stored()[Number(history.value)];if(history.value===''||!item)return;latest=item.data;render(homeOut,latest);distribute(latest)})));home.append(homeOut);history.addEventListener('focus',refresh);
  brief.parentElement.append(home);
  const top=el('universalWorkspace');if(top){
    const advanced=make('details',null,'expertMore');advanced.append(make('summary','Gelişmiş form ve yerel hesap araçları'));
    const review=el('briefReview'),pilot=el('pilotReview'),fields=el('projectFields'),actions=el('acceptBrief')?.parentElement;
    for(const n of [review,pilot,actions,fields])if(n&&top.contains(n))advanced.append(n);
    top.append(advanced);
  }
  controls.set('dashboard',{button:homeBtn,out:homeOut});
  el('globalAiStrategy')?.addEventListener('change',()=>homeBtn.textContent='Uzman raporu hazırla · '+(strategy()==='ensemble'?'OpenAI + Gemini':strategy()));
  el('exCycles')?.addEventListener('input',e=>e.target.dataset.expertTouched='1');
  for(const scope of ['rnd','extract','design','prod','qc','sales','food']){
   const tab=el('tab-'+scope);if(!tab)continue;
   const card=make('details',null,'card expertPanel'),q=make('textarea');card.append(make('summary',scopes[scope]+' · Yeni uzman talebi'));q.rows=2;q.placeholder='Yalnız yapmak istediğiniz şeyi yazın (isteğe bağlı; mevcut alanlar da kullanılır).';
   q.setAttribute('aria-label',scopes[scope]+' uzman hedefi');card.append(q);
   const out=make('div');out.setAttribute('role','status');
   const b=button('Uzman raporu hazırla',()=>{const body=gather(scope);if(q.value.trim())body.question=q.value+' · '+body.question;start(scope,body)});
   card.append(b,out);tab.prepend(card);controls.set(scope,{button:b,out});
  }
  // Existing AI actions use the guided path for API modes even if the numeric form is incomplete.
  for(const [id,scope] of [['btnRunExtractionAi','extract'],['btnRunRndAi','rnd'],['btnRunDesignAi','design'],['btnUniversalAi','dashboard']]){
   el(id)?.addEventListener('click',e=>{if(!['ensemble','gemini','openai'].includes(val('globalAiStrategy')))return;e.preventDefault();e.stopImmediatePropagation();start(scope)},true);
  }
 }
 window.ChemExpert={start,gather,render,latest:()=>latest};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install);else install();
})();
