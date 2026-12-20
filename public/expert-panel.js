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
 function project(){
  const ids=['universalColor','universalFamily','universalBase','universalPh','universalTemp','universalBatch','universalMatrix','universalForm'];
  const [color,family,base,ph,temp,batchKg,matrix,form]=ids.map(val);
  const data={brief:val('universalBrief'),color,family,base,ph,temp,batchKg,matrix,form};
  let known={};try{known=Pilot.summary(data,ChemBrief.analyse(data),val('reviewForm')||'Belirsiz')}catch{}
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
  const known=Object.entries(b.known||{}).map(([k,v])=>(names[k]||k)+': '+v);
  group(container,'Girdi ve öneri ayrımı',known.length?'Verdiğiniz sayısal hedefler: '+known.join(' · '):'Sayısal hedef verilmedi. Aşağıda başlangıç önerileri bulunuyor; ölçülmüş sonuç değildir.');
  container.append(make('p','Pilot miktar esası: '+b.basisKg+' kg '+(b.basisSource==='reference'?'(referans senaryo; gerçek üretim miktarı değil)':'(kullanıcı hedefi)')+(b.extraction?' · toplam giriş şarjı, ekstrakt çıkışı değil.':'.'),'muted'));
  if(b.charge)container.append(make('p','Girilen kuru hammadde ve solvent oranından hesaplanan teorik solvent şarjı: '+b.charge.perCycleKg+' kg/çevrim'+(b.charge.totalKg!=null?' · toplam '+b.charge.totalKg+' kg':' · çevrim sayısı bilinmediği için toplam yok')+'. Ekstrakt verimi değildir.','callout callout-info'));
  if(part==='all'||part==='rnd'||part==='extract'){
   group(container,'Önerilen çalışma koşulları');
   items(container,r.parameters,x=>[x.name,x.value,x.reason&&'Neden: '+x.reason,x.verify&&'Doğrulama: '+x.verify].filter(Boolean).join(' · '));
   for(const recipe of r.formulations||[]){
    const card=make('div',null,'expertRecipe');group(card,recipe.title||'Pilot reçete / şarj',recipe.reason);
    if(recipe.basis)card.append(make('p',recipe.basis));
    card.append(make('p',recipe.balanced?'%100 kütle dengesi · öneri':'Kütle dengesi doğrulanmadı · gram hesabı yapılmadı',recipe.balanced?'muted':'callout callout-warn'));
    const table=make('table',null,'expertTable'),thead=make('thead'),tr=make('tr');for(const x of ['Hammadde / işlev','%','g'])tr.append(make('th',x));thead.append(tr);table.append(thead);
    const body=make('tbody');for(const row of recipe.rows){const line=make('tr');for(const x of [[row.name,row.role].filter(Boolean).join(' · '),row.pct??'—',row.grams??'—'])line.append(make('td',String(x)));body.append(line)}table.append(body);
    const wrap=make('div',null,'table-wrap');wrap.append(table);card.append(wrap);items(card,recipe.process);items(card,recipe.risks,x=>'Risk: '+x);container.append(card);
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
  if(d.audit){group(container,'Gemini bağımsız denetimi',d.audit.summary);items(container,d.audit.findings,x=>[x.issue,x.action].filter(Boolean).join(' → '))}
  if(part==='all'){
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
  if(!confirm((mode==='ensemble'?'OpenAI + Gemini API (iki çağrı; OpenAI ayrı ücretli)':mode+' API')+' ile uzman pilot raporu hazırlansın mı? Eksik değerler öneri olarak işaretlenecek; yalnız tanınan genel teknik terimler ve sayısal hedefler gönderilir.'))return;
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
  const home=make('div',null,'expertPanel');home.append(make('h3','Uzman Ar-Ge rehberi'),make('p','Sadece hedefini yaz. pH, proses, doz, ekipman ve pilot koşullarını gerekçeleriyle önersin; ölçüm gerektiren noktaları nasıl doğrulayacağını anlatsın.'));
  const homeBtn=button('Uzman raporu hazırla · '+(strategy()==='ensemble'?'OpenAI + Gemini':strategy()),()=>start('dashboard'));const homeOut=make('div');homeOut.id='expertProjectOut';homeOut.setAttribute('role','status');home.append(homeBtn,homeOut);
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
