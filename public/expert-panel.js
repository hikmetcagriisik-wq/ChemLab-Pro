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
   const compatible=['dry_seasoning','sauce','colorant_preparation'].includes(f.kind)&&d.audit?.verdict==='approve'&&typeof window.applyTechnicalPilot==='function';
   if(compatible){
    const family=f.kind==='dry_seasoning'?'seasoning':f.kind==='sauce'?'sauce':'colorant';
    const ingredients=f.rows.map(r=>({name:r.name,ingredient:r.name,function:r.role,percent:r.pct}));
    const steps=d.report.process.map(x=>[x.step,x.equipment,x.settings,x.reason,x.check].filter(Boolean).join(' · '));
    const checks=d.report.quality.map(x=>[x.test,x.method,x.target].filter(Boolean).join(' · '));
    const phase=d.brief.hints?.phase||'',form=d.brief.hints?.targetForm||'';
    // Never coerce an unspecified form to a liquid calculator.
    if(family!=='colorant'||(phase&&form&&form!=='auto')){
     const project={source:family==='colorant'?'technical-pilot':'food-product',brief:d.report.title,family,batchKg:batch,targetPh:d.brief.known?.ph??null,processTemp:d.brief.known?.temp??null,seconds:d.brief.known?.seconds??null,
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
  return {question:data.brief,known,technicalContext:[val('universalProduct'),val('universalMatrix'),color,selected('universalForm'),selected('universalBase'),selected('universalSolubility'),val('universalEquipment'),...Array.from(el('universalMaterialSelection')?.selectedOptions||[]).map(o=>o.textContent)].join(' '),scope:'project'};
 }
 function gather(scope){
  const p=project();
  if(scope==='extract')return {question:[val('exRawMaterial'),val('exTarget')].filter(Boolean).join(' · ')||p.question,scope:'extraction',known:{family:'extraction',ph:num('exPh'),temp:num('exTemp'),rawKg:num('exRawKg'),ratio:num('exRatio'),cycles:el('exCycles')?.dataset.expertTouched?num('exCycles'):null,minutes:num('exTime'),recoveryPct:num('exSolventRecovery'),solvent:val('exSolvent'),productForm:val('exProductForm')},technicalContext:[val('exParticle'),val('exSpecification'),selected('exSolvent'),selected('exProductForm'),selected('exMarket'),p.technicalContext].join(' ')};
  if(scope==='rnd')return {...p,question:[val('rndAiQuery')||p.question,selected('rndPrimaryDye'),selected('rndGrade')].filter(Boolean).join(' · '),known:{...p.known,ph:num('rndTargetPh')??p.known.ph,temp:num('rndProcessTemp')??p.known.temp,seconds:num('rndHoldSeconds')??p.known.seconds,batchKg:num('rndBatchKg')??p.known.batchKg,targetE1:num('rndTargetE1')},technicalContext:[p.technicalContext,selected('rndPrimaryDye'),selected('rndSecondaryDye'),selected('rndGrade'),selected('rndCarrier'),selected('rndEmulsifier'),el('rndClear')?.checked?'berrak suda çözünür':''].join(' ')};
  const q={design:'designBrief',sales:'salesSmartNote',prod:'prodAiQuery',qc:'qcAiQuery',food:'foodProductBrief'}[scope];
  if(q)return {...p,question:[val(q),p.question].filter(Boolean).join(' · '),scope};
  return p;
 }
 const names={ph:'pH',temp:'Sıcaklık (°C)',seconds:'Süre (sn)',batchKg:'Parti (kg)',rawKg:'Kuru hammadde (kg)',ratio:'Solvent/kuru hammadde (kg/kg)',cycles:'Çevrim',minutes:'Süre (dk)',recoveryPct:'Geri kazanım hedefi (%)',dosePct:'Doz (%)',targetE1:'Hedef E1% 1cm'};
 function render(container,d,part='all'){
  container.replaceChildren();const r=d.report,b=d.brief;
  container.append(make('h2',r.title||'Uzman teknik raporu','card-title'));
  container.append(make('p',(d.reviewed?'Gemini ve motor incelemesinden geçen pilot taslak':d.audit?'Gemini incelemesi var; aşağıdaki düzeltmeleri kontrol edin':d.auditError?'Denetçi yanıtı alınmadı — tek model taslağı':'Tek sağlayıcılı pilot taslak')+' · Laboratuvar/üretim onayı değildir.','callout callout-info'));
  group(container,'Önce ne yapmalısın?',r.summary);container.append(make('p',r.recommendation));
  if(r.application?.name){group(container,'Uygulama analizi · önerilen koşullar');const grid=make('div',null,'expertFacts');for(const [key,label] of Object.entries({name:'Aplikasyon',matrix:'Matris / faz',targetColor:'Hedef renk',ph:'Tipik pH (varsayım)',thermal:'Isıl işlem ve proses',form:'Renklendirici formu',constraints:'Kritik koşullar'})){if(!r.application[key])continue;const tile=make('div');tile.append(make('strong',label),make('span',r.application[key]));grid.append(tile)}container.append(grid)}
  if(r.dosages?.length&&['all','rnd','sales','extract'].includes(part)){
   group(container,'Nihai ürüne uygulama dozajı','Başlangıç deneme aralığıdır; ticari preparat bazında, aktif pigment veya yasal limit değildir.');
   for(const x of r.dosages){const card=make('div',null,'expertRecipe');group(card,x.material+' · '+x.application,fmt(x.lowPct)+'–'+fmt(x.highPct)+' % · Başlangıç '+fmt(x.startPct)+' % ('+fmt(x.mgPerKg)+' mg/kg)');
    const label=make('label','Nihai ürün miktarı (kg) '),kg=make('input');kg.type='number';kg.min='0.001';kg.max='50000';kg.step='any';kg.value='1';label.append(kg);const output=make('p');const update=()=>{const n=Number(kg.value);output.textContent=n>0&&n<=50000?'Başlangıç tartımı: '+fmt(n*x.startPct*10)+' g · deneme aralığı '+fmt(n*x.lowPct*10)+'–'+fmt(n*x.highPct*10)+' g':'Geçerli kg girin.'};kg.addEventListener('input',update);update();card.append(label,output,make('p',x.reason),make('p',x.method));container.append(card);}
  }
  const known=Object.entries(b.known||{}).map(([k,v])=>(names[k]||k)+': '+v);
  group(container,'Girdi ve öneri ayrımı',known.length?'Verdiğiniz sayısal hedefler: '+known.join(' · '):'Sayısal hedef verilmedi. Aşağıda başlangıç önerileri bulunuyor; ölçülmüş sonuç değildir.');
  container.append(make('p','Pilot miktar esası: '+b.basisKg+' kg '+(b.basisSource==='reference'?'(referans senaryo; gerçek üretim miktarı değil)':b.basisSource==='pilot-selected'?'(kullanıcının seçtiği pilot miktarı)':'(kullanıcı hedefi)')+(b.extraction?' · toplam giriş şarjı, ekstrakt çıkışı değil.':'.'),'muted'));
  if(b.charge)container.append(make('p','Girilen kuru hammadde ve solvent oranından hesaplanan teorik solvent şarjı: '+b.charge.perCycleKg+' kg/çevrim'+(b.charge.totalKg!=null?' · toplam '+b.charge.totalKg+' kg':' · çevrim sayısı bilinmediği için toplam yok')+'. Ekstrakt verimi değildir.','callout callout-info'));
  if(part==='all'||part==='rnd'||part==='extract'){
   group(container,'Önerilen çalışma koşulları');
   items(container,r.parameters,x=>[x.name,x.value,x.reason&&'Neden: '+x.reason,x.verify&&'Doğrulama: '+x.verify].filter(Boolean).join(' · '));
   for(const [index,recipe] of (r.formulations||[]).entries()){
    const card=make('div',null,'expertRecipe');group(card,recipe.title||'Pilot reçete / şarj',recipe.reason);
    card.append(make('p',recipeKinds[recipe.kind]||'Pilot reçete'));
    if(recipe.basis)card.append(make('p',recipe.basis));
    const label=make('label','Pilot parti / giriş miktarı (kg) '),scale=make('input');scale.type='number';scale.min='0.001';scale.max='50000';scale.step='any';scale.value=b.basisKg;label.append(scale);card.append(label);
    card.append(make('p',recipe.balanced?'%100 kütle dengesi · öneri':'Kütle dengesi doğrulanmadı · gram hesabı yapılmadı',recipe.balanced?'muted':'callout callout-warn'));
    const table=make('table',null,'expertTable'),thead=make('thead'),tr=make('tr');for(const x of ['Hammadde','İşlev / form / faz','%','g'])tr.append(make('th',x));thead.append(tr);table.append(thead);
    const body=make('tbody'),grams=[];for(const row of recipe.rows){const line=make('tr');for(const x of [row.name,[row.role,row.form,row.phase].filter(Boolean).join(' · '),row.pct??'—'])line.append(make('td',String(x)));const g=make('td');grams.push(g);line.append(g);body.append(line)}table.append(body);
    const update=()=>{const n=Number(scale.value);grams.forEach((g,i)=>g.textContent=recipe.balanced&&n>0&&n<=50000?fmt(n*recipe.rows[i].pct*10):'—')};scale.addEventListener('input',update);update();
    const wrap=make('div',null,'table-wrap');wrap.append(table);card.append(wrap);items(card,recipe.process);items(card,recipe.risks,x=>'Risk: '+x);
    if(recipe.balanced&&d.audit?.verdict!=='reject'){const msg=make('p');card.append(button('Bu reçeteyi pilot olarak seç ve aktar',()=>{if(!confirm('Seçilen pilot reçete ve proses bu cihazda kaydedilecek. Gerçek ölçüm veya üretim onayı değildir. Devam edilsin mi?'))return;try{msg.textContent=applyRecipe(d,index,Number(scale.value))}catch(e){msg.textContent=e.message}}),msg);}
    container.append(card);
   }
  }
  if(['all','prod','extract'].includes(part)){
   group(container,'Adım adım proses / ekipman');
   const ol=make('ol');for(const x of r.process)ol.append(make('li',[x.step,x.equipment&&'Ekipman: '+x.equipment,x.settings&&'Koşul: '+x.settings,x.reason&&'Neden: '+x.reason,x.check&&'Kontrol: '+x.check].filter(Boolean).join('\n')));container.append(ol);
  }
  if(['all','qc','extract'].includes(part)){group(container,'Kalite kontrol ve doğrulama');items(container,r.quality,x=>[x.test,x.method,x.target].filter(Boolean).join(' · '))}
  if(['all','sales','rnd','extract'].includes(part)){group(container,'Alternatif yöntemler');items(container,r.alternatives,x=>[x.title,x.why,x.tradeoff].filter(Boolean).join(' · '))}
  group(container,'Şimdi yapılacak pilot / ölçümler');items(container,r.verification);
  if(r.questions.length){group(container,'Yalnız gerekli doğrulama bilgileri');items(container,r.questions)}
  if(d.audit){group(container,'Gemini bağımsız denetimi',d.audit.summary+(d.audit.corrected?' · Denetçinin yapılandırılmış düzeltmeleri pilot taslağa işlendi; yeniden bağımsız onay yapılmadı.':''));items(container,d.audit.findings,x=>[x.issue,x.action].filter(Boolean).join(' → '))}
  if(part==='all'){
   drawEvidence(container,d);
   const follow=make('textarea');follow.rows=2;follow.placeholder='Takip sorusu: Neden bu pH? Alternatif pigment? Sprey beslemesi nasıl hazırlanır?';
   const followOut=make('div');container.append(follow,button('Danışmana devam sorusu sor',()=>{if(!follow.value.trim())return;start('dashboard',{question:follow.value,followUp:true,priorTerms:d.brief.terms,known:d.brief.known,scope:d.brief.extraction?'extraction':'project'},followOut)}),followOut);
   container.append(button('Raporu diğer bölümlere aktar',()=>{distribute(d);const msg=make('p','Reçete, proses, kalite ve ekstraksiyon bölümlerindeki uzman taslakları güncellendi. Ölçü alanları değiştirilmedi.','callout callout-info');container.append(msg)}));
   container.append(button('Raporu indir (.txt)',()=>{const all=container.innerText;const a=make('a');const url=URL.createObjectURL(new Blob([all],{type:'text/plain;charset=utf-8'}));a.href=url;a.download='ChemLab-Uzman-Raporu.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}));
  }
 }
 function distribute(d){
  for(const scope of ['rnd','prod','qc','extract','sales','design','food','report']){
   const target=el('tab-'+scope);if(!target)continue;
   let section=el('expert-report-'+scope);
   if(!section){section=make('details',null,'card expertStrip');section.id='expert-report-'+scope;target.prepend(section)}
   section.replaceChildren(make('summary','Uzman önerisi · '+(d.report.title||'Pilot plan')));
   const body=make('div');render(body,d,['rnd','prod','qc','extract','sales'].includes(scope)?scope:'all');section.append(body);section.open=true;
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
   latest=d;render(out,d);distribute(d);
   out.scrollIntoView({block:'start',behavior:'smooth'});
  }catch(e){out.textContent='Uzman raporu: '+e.message+'. Otomatik tekrar yapılmadı.'}
  finally{busy=false;controls.forEach(x=>x.button.disabled=false)}
 }
 function install(){
  const brief=el('universalBrief');if(!brief||el('expertProjectOut'))return;
  brief.placeholder='Ne yapmak istiyorsun? Örn. Black carrot antosiyanin ekstraksiyonu, mor içecek, glikoz şurubu…';
  const home=make('div',null,'expertPanel');home.append(make('h3','Uzman Ar-Ge rehberi'),make('p','Sadece aplikasyonu ve rengi ya da yapmak istediğin işlemi yaz. Danışman tipik pH, proses, ticari form, reçete, doz, QC ve alternatifleri çıkarır; literatür/mevzuat ve açık sektör kaynaklarını otomatik arar.'));
  const homeBtn=button('Uzman raporu hazırla · '+(strategy()==='ensemble'?'OpenAI + Gemini':strategy()),()=>start('dashboard'));const homeOut=make('div');homeOut.id='expertProjectOut';homeOut.setAttribute('role','status');const history=make('select');history.setAttribute('aria-label','Kaydedilmiş uzman pilotları');const refresh=()=>{history.replaceChildren(new Option('Kayıtlı pilot seçin',''));stored().forEach((x,i)=>history.add(new Option(x.data.report.title+' · '+new Date(x.date).toLocaleString('tr-TR'),String(i))))};refresh();home.append(homeBtn,history,button('Kayıtlı pilotu aç',()=>{const item=stored()[Number(history.value)];if(history.value===''||!item)return;latest=item.data;render(homeOut,latest);distribute(latest)}),homeOut);history.addEventListener('focus',refresh);
  brief.parentElement.append(home);controls.set('dashboard',{button:homeBtn,out:homeOut});
  el('globalAiStrategy')?.addEventListener('change',()=>homeBtn.textContent='Uzman raporu hazırla · '+(strategy()==='ensemble'?'OpenAI + Gemini':strategy()));
  el('exCycles')?.addEventListener('input',e=>e.target.dataset.expertTouched='1');
  for(const scope of ['rnd','extract','design','prod','qc','sales','food']){
   const tab=el('tab-'+scope);if(!tab)continue;
   const card=make('div',null,'card expertPanel'),q=make('textarea');q.rows=2;q.placeholder='Yalnız yapmak istediğiniz şeyi yazın (isteğe bağlı; mevcut alanlar da kullanılır).';
   q.setAttribute('aria-label',scopes[scope]+' uzman hedefi');card.append(make('h3',scopes[scope]+' · Uzman rehberi'),q);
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
