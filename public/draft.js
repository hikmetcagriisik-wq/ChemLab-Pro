'use strict';
(()=>{
const el=id=>document.getElementById(id),mode=el('globalAiStrategy'),box=el('pilotReview');
box.innerHTML=`<summary>Teknik taslak · Tüm bölümler</summary>
<div style="display:flex;gap:8px;flex-wrap:wrap;margin:12px 0">
<select class="input" id="reviewForm" aria-label="Hammadde ticari formu"><option value="Belirsiz">Hammadde formu seçin</option><option>Ekstrakt</option><option>Toz</option><option>Sıvı konsantre</option><option>Oleoresin</option></select>
<select class="input" id="reviewDepth" aria-label="İnceleme"><option value="balanced">Dengeli · 40 sn</option><option value="detail">Ayrıntılı · 60 sn</option></select>
<select id="personalModel" class="input" aria-label="Plan modeli" hidden></select>
<button id="signPlan" class="btn" hidden>Continue with ChatGPT</button><button id="endPlan" class="btn" hidden>Bağlantıyı kes</button></div>
<p id="planHint"></p>
<details id="connectionGuide"><summary>Bağlantıları kontrol et</summary>
<p id="connections" role="status" style="white-space:pre-line"></p>
<div id="geminiConnectionGuide"><p>Windows kurulumunda Baglantilari-Kur.cmd dosyasını açın. Render için sunucu yöneticisi aynı projenin ücretsiz katmanını, modelini ve dakika/gün sınırlarını doğrulamalı.</p>
<a href="https://aistudio.google.com/rate-limit" target="_blank" rel="noreferrer">AI Studio kotaları</a> · <a href="https://ai.google.dev/gemini-api/docs/pricing" target="_blank" rel="noreferrer">Model fiyatları</a>
<p>Model kontrolü yalnızca Google kataloğuna gider. Bir yerel kota hakkı ayrılır. Talep gönderilmez. Fatura durumu ve gerçek yanıt doğrulanmaz.</p>
<button class="btn" id="catalog" disabled>Gemini modelini doğrula</button>
<p id="catalogStatus" role="status"></p></div></details><p id="reviewSafe"></p>
<button id="runPilot" class="btn btn-primary">İncele ve taslağı hazırla</button>
<button class="btn" id="dropPilot">Vazgeç</button> <button class="btn" id="undoPilot">Geri al</button>
<div id="proposal" style="white-space:pre-line;overflow-wrap:anywhere;margin-top:12px" role="status"></div>`;
for(const [id,name] of [['plan','ChatGPT planım'],['pair','ChatGPT + Gemini']])mode.add(new Option(name,id));
const out=el('proposal'),model=el('personalModel'),run=el('runPilot'),key='chemPilotVersions1',field=el('universalBrief');
let account={},draft,job,revision=0;
const ids=['universalColor','universalFamily','universalBase','universalPh','universalTemp','universalBatch','universalMatrix','universalForm'];
function input(){
 const [color,family,base,ph,temp,batchKg,matrix,form]=ids.map(k=>el(k).value.trim());
 return {brief:field.value,color,family,base,ph,temp,batchKg,matrix,form};
}
function read(){
 const data=input();
 return Pilot.summary(data,ChemBrief.analyse(data),el('reviewForm').value);
}
function preview(){
 const b=read();
 el('planHint').hidden=!['plan','pair'].includes(mode.value);
 el('reviewSafe').textContent=(mode.value==='local'?'Yerel hesap · Dış istek yok':({plan:'Kişisel plan kotası · kredi ayarını kontrol edin',pair:'Kişisel plan + Gemini API · iki ayrı kota',gemini:'Gemini API · teyitli ücretsiz model gerekir',openai:'OpenAI API · ayrıca ücretli',ensemble:'İki API · OpenAI ayrıca ücretli'}[mode.value]+' · Gönderilecek özet'))+' · '+Object.entries(b).map(([k,v])=>({matrix:'Matris',ph:'pH',temp:'°C',seconds:'sn',batchKg:'kg',form:'Hammadde',targetForm:'Hedef form',color:'Renk',phase:'Faz',family:'Aile'}[k])+' '+(v||v===0?tr(v):'—')).join(' · ');
}
function reset(){revision++;job?.abort();job=null;draft=null;run.disabled=false;out.replaceChildren();restore();preview()}
async function info(){
 try{const r=await fetch('/api/personal');if(!r.ok)return;
 const next=await r.json();if(account.epoch!==next.epoch&&['pair','plan'].includes(mode.value))reset();account=next;
 el('planHint').textContent=account.remote?'Kişisel plan için Windows paketindeki desktop/ChatGPT.cmd ile izin ve kredi ayarlarını doğrulayın. Ortak sunucuda Plus kimliği kullanılmaz.':!account.enabled?'Plan kapalı · Kullanım izni ve kredi ayarı doğrulanmalı.':account.granted?'Plan izni alındı.':account.signed?'Giriş var, plan izni eksik.':'Kişisel giriş bekleniyor.';
 for(const value of ['plan','pair']){
  const opt=[...mode.options].find(o=>o.value===value);
  if(opt){opt.disabled=window.ChemLabOpenAIOnly||account.remote===true;opt.textContent=account.remote===true?(value==='plan'?'ChatGPT planım · yalnız Windows':'ChatGPT planım + Gemini · yalnız Windows'):(value==='plan'?'ChatGPT planım':'ChatGPT + Gemini');}
 }
 el('signPlan').hidden=!account.enabled;el('endPlan').hidden=!account.signed;
 model.hidden=!account.granted;const last=model.value;
 model.replaceChildren(...(account.models||[]).map(x=>new Option(account.names?.[x]||x,x)));if(account.models?.includes(last))model.value=last;
 }catch{}
}
const post=path=>fetch('/api/personal/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});
el('signPlan').onclick=async()=>{
 reset();
 const popup=window.open('about:blank','_blank');
 if(!popup){out.textContent='Giriş penceresi engellendi. Bu cihaz için açılır pencerelere izin verin.';return}
 popup.opener=null;
 try{
  const r=await post('login');if(!r.ok)throw Error();
  const url=new URL((await r.json()).url);
  if(url.origin!=='https://auth.openai.com'||url.pathname!=='/api/accounts/authorize')throw Error();
  popup.location.replace(url.href);
 }catch{popup.close();out.textContent='Giriş başlatılamadı. Cihaz oturumunu kontrol edin.'}
};
el('endPlan').onclick=async()=>{reset();const r=await post('logout');await info();if(!r.ok)out.textContent='Yerel oturum kapandı. Uzak izni ChatGPT ayarlarında kontrol edin.'};
window.addEventListener('focus',()=>{if(account.enabled)info()});
function history(){
 const h=JSON.parse(localStorage.getItem(key)||'[]');
 if(!Array.isArray(h))throw Error('Sürüm geçmişi okunamadı.');
 return h;
}
let context,identity,raw;
const references=[];
window.addEventListener('pilot-evidence',e=>{
 const item=e.detail;
 if(!item.checked||item.kind!=='Bilimsel kaynak'||!/^https:\/\//.test(item.url))return;
 if(!references.some(v=>v.id===item.id))references.push(structuredClone(item));
 reset();
});
const tr=v=>({auto:'Belirsiz',colorant:'Renklendirici',seasoning:'Kuru karışım',flavour:'Aroma',sauce:'Sos',beverage_powder:'Toz içecek',extraction:'Ekstraksiyon',other:'Diğer',water:'Sulu',oil:'Yağ',o_w:'O/W',w_o:'W/O',dry_blend:'Kuru karışım',liquid:'Sıvı',oil_emulsion:'O/W',oil_from_water:'W/O',powder_sd:'Sprey kurutma',dairy:'Süt',powder:'Toz',anhydrous:'Susuz yağ'}[v]||v);
const labels={local:'Yerel mühendislik',plan:'ChatGPT planı',gemini:'Gemini',openai:'OpenAI API',pair:'ChatGPT ve Gemini',ensemble:'OpenAI API ve Gemini'};
const token=()=>sessionStorage.getItem('chemlab_access_token');
const catalog=el('catalog');
window.ChemLabConfigureDraft=()=>{
 if(!window.ChemLabOpenAIOnly)return;
 el('geminiConnectionGuide').hidden=true;
 for(const opt of mode.options)if(['plan','pair'].includes(opt.value)){opt.hidden=true;opt.disabled=true;}
 if(['plan','pair'].includes(mode.value))mode.value='openai';
 preview();
};
window.ChemLabConfigureDraft();
el('connectionGuide').ontoggle=async()=>{
 if(!el('connectionGuide').open)return;
 const panel=el('connections');
 catalog.disabled=true;el('catalogStatus').textContent='';panel.textContent='Bağlantılar kontrol ediliyor…';
 try{
  const r=await fetch('/api/health',{cache:'no-store',signal:AbortSignal.timeout(8000)});
  if(!r.ok)throw Error();
  const h=await r.json(),access=h.deviceSession||!!token();
  panel.textContent=[h.deviceSession?'Windows · Cihaz oturumu':access?'Sunucu · Oturum anahtarı girildi':'Sunucu · API Ayarı bölümüne ChemLab erişim anahtarını girin.',
   ...(!h.openaiOnly?['Gemini · '+({missing_key:'Anahtar kayıtlı değil',model_or_limits:'Model adı, ücretsiz model eşleşmesi veya kota sınırları eksik',key_hint_mismatch:'Anahtarın maskeli proje işareti eşleşmiyor',multi_instance:'Ortak kota sayacı eksik',cooldown:'Kota beklemesinde',catalog_unavailable:'Model kataloğu yanıtı doğrulanamadı',catalog_pending:'Model kataloğu teyidi bekleniyor',configured:'Yapılandırıldı'}[h.geminiDiagnostic]||(h.providers.gemini?'Yapılandırıldı':'Bağlantı yapılandırılmadı'))]:[]),
   h.windowsApi?.personal?'Kişisel ChatGPT planı · '+(h.windowsApi.connected?'Uzman stüdyosu için izinli':'Kapalı'):'OpenAI API · '+(h.providers.openai?'Ücretli yol yapılandırıldı':'Kapalı'),
   'Özel arşiv · '+(h.archiveConfigured?'Erişimi Arşiv bölümünde sınayın':'Yerel JSON ile çalışabilirsiniz')].join('\n');
  catalog.disabled=!(access&&(h.geminiCatalogRetryAllowed||h.providers.gemini));
 }catch{panel.textContent='Sunucuya ulaşılamadı. Yerel çalışma açık.'}
};
catalog.onclick=async()=>{
 catalog.disabled=true;
 const label=el('catalogStatus');label.textContent='Model aranıyor…';
 try{
  const t=token(),r=await fetch('/api/gemini/catalog',{method:'POST',headers:{'Content-Type':'application/json',...(t?{Authorization:'Bearer '+t}:{})},body:'{}',signal:AbortSignal.timeout(13000)});
  if(!r.ok){label.textContent=({401:'Oturum veya API yetkisi geçersiz.',403:'Erişim reddedildi.',404:'Model bulunamadı.',409:'Yapılandırmayı kontrol edin.',422:'Model veya çıktı sınırı uyumsuz.',429:'Kota dolu.'})[r.status]||'Doğrulama başarısız.';return}
  const entry=await r.json();
  label.textContent=entry.model+' · Katalog erişimi var. Yanıt sınırı '+entry.maxOutput+' token.';
 }catch{label.textContent='Bağlantı kurulamadı.'}finally{catalog.disabled=false}
};
const live=()=>JSON.stringify([window.pilotContext(),field.value,read(),mode.value,model.value,el('reviewDepth').value]);
const managed=new Map();
function fillFields(a){
 const b=a.brief,o=a.draftPatch.option;
 const desc=[b.matrix,b.color,b.ph==null?'':'pH '+b.ph,b.temp==null?'':b.temp+' °C',b.seconds==null?'':b.seconds+' sn',b.batchKg?'parti '+b.batchKg+' kg':''].filter(Boolean).join(' · ');
 const map={designBrief:desc,designColor:b.color,designPh:b.ph,designTemp:b.temp,designBatch:b.batchKg,salesSmartNote:desc,
   prodAiQuery:desc+' · '+(o?.process||a.local.steps.join(' ')),qcAiQuery:desc+' · '+(o?.test||a.local.qc.join(' '))};
 if(['sauce','seasoning','flavour','beverage_powder'].includes(b.family))Object.assign(map,{foodProductBrief:desc,foodProductBatch:b.batchKg});
 if(b.family==='extraction')Object.assign(map,{exTarget:desc,exPh:b.ph,exTemp:b.temp});
 for(const [id,old] of managed)if(el(id).value===old)el(id).value='';
 managed.clear();
 for(const [id,v] of Object.entries(map)){
  const node=el(id);
  if(!node||node.value!==''||v==null||v==='')continue;
  if(node.type==='number'&&(node.min&&v<Number(node.min)||node.max&&v>Number(node.max)))continue;
  node.value=String(v);managed.set(id,node.value);
 }
}
const panels=[...document.querySelectorAll('.tab-panel')].map(tab=>{
 const d=document.createElement('details');d.className='pilotStrip';d.hidden=true;tab.prepend(d);return d;
});
function outcomeKey(a){
 const b=a.brief;
 return 'chemPilotResult1:'+JSON.stringify([b.matrix,b.family,b.phase,b.color,b.targetForm,b.form,b.ph,b.temp,b.seconds,
   a.draftPatch.option.rows.map(r=>[r.name,r.form,r.pct]).sort()]);
}
function outcome(a){
 try{return JSON.parse(localStorage.getItem(outcomeKey(a))||'{}').status||'pending'}catch{return 'pending'}
}
function display(a,saved=false){
 const b=a.brief,o=a.draftPatch.option;
 const lines=[b.matrix+' · '+(b.color||tr(b.family))+' · '+tr(b.targetForm)+' · '+(b.batchKg??'—')+' kg · pH '+(b.ph??'—')+' · '+(b.temp??'—')+' °C · '+(b.seconds??'—')+' sn',
 'Satış · '+(o?.reason||a.local.alternative||'Talep incelemesi')+' · Performans doğrulanmadı.',
 'Formülasyon · '+(o?o.rows.map(r=>r.name+' ('+r.form+') · %'+r.pct+' · '+r.grams+' g · '+r.role).join('\n'):a.local.rows.join('\n')||'Kesin doz hesaplanmadı.'),
 'Proses · '+(o?[o.equipment,o.process]:a.local.steps).join('\n'),
 'Kalite · '+(o?[o.test,o.criterion]:a.local.qc).join('\n'),
 'Risk · '+[o?.risk,...a.checks,...a.missingInputs,...a.conflicts].filter(Boolean).join(' · '),
 'Mevzuat ve raf ömrü doğrulanmadı. Laboratuvar ölçümü veya üretim onayı değildir.'];
 for(const d of panels){
  d.hidden=false;d.replaceChildren();
  const s=document.createElement('summary');s.textContent=(saved?'Kayıt':'Taslak')+' · '+a.requestId.slice(0,8)+' · '+(o?.title||b.matrix)+' · '+labels[a.mode];
  const v=document.createElement('div');v.textContent=lines.join('\n\n');d.append(s,v);
  if(saved&&o&&d.parentElement.id==='tab-qc'){
    d.open=true;
    const label=document.createElement('label'),status=document.createElement('select'),msg=document.createElement('p');
    label.textContent='Yerel pilot sonucu · aynı teknik koşullardaki önerilere uygulanır';
    status.className='input';status.id='pilotOutcome';
    for(const [k,v] of [['pending','Henüz değerlendirilmedi'],['pass','Pilotta uygun · önce göster'],['fail','Pilotta uygunsuz · önerme']])status.add(new Option(v,k));
    status.value=outcome(a);
    status.onchange=()=>{
     if(history()[0]?.requestId!==a.requestId)return reset();
     try{
      localStorage.setItem(outcomeKey(a),JSON.stringify({status:status.value,source:a.requestId,at:new Date().toISOString()}));
      msg.textContent='Yerel geri bildirim kaydedildi. Seri üretim kabulü verilmedi.';
     }catch{status.value=outcome(a);msg.textContent='Kayıt yapılamadı.'}
    };
    label.append(status);d.append(label,msg);
  }
  if(d.parentElement.id==='tab-report'){
   d.open=true;
   if(saved){
    const download=document.createElement('button');download.className='btn btn-sm';download.textContent='Taslak raporunu indir';
    download.onclick=()=>{
     const url=URL.createObjectURL(new Blob([s.textContent+'\n'+v.textContent+'\n'+a.evidence.map(e=>[e.id,e.title,e.url].join(' · ')).join('\n')],{type:'text/plain;charset=utf-8'}));
     const link=document.createElement('a');link.href=url;link.download='ChemLab-'+a.requestId.slice(0,8)+'.txt';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    };d.append(download);
   }
  }
 }
}
function restore(){
 panels.forEach(p=>p.hidden=true);
 try{const h=history()[0];if(h?.version===2&&h.local)display(h,true)}catch{}
}
function current(a){
 return a===draft&&context===live()&&identity===token()&&a.baseRevision===(history()[0]?.requestId||null);
}
function show(a){
 out.replaceChildren();
 const p=document.createElement('p');out.append(p);
 const button=(title,fn)=>{const b=document.createElement('button');b.type='button';b.className='btn btn-sm';b.textContent=title;b.onclick=fn;out.append(b);return b};
 const details=document.createElement('details'),summary=document.createElement('summary'),body=document.createElement('div');
 summary.textContent='Farkları gör';details.append(summary,body);out.append(details);
 function choose(option){
  a.draftPatch={...a.brief,option};a.corrections=option?.corrections||[];
  const ok=a.providers.filter(v=>v.status==='fulfilled');
  const title=ok.length===1?ok[0].name+' · tek görüş':ok.length===2?'İki bağımsız görüş':'Yerel ön inceleme';
  p.textContent=[title,option?.title||a.brief.matrix,option?.reason,option?.risk,...a.conflicts,...a.missingInputs,...a.checks.slice(0,2),option?.test||a.local.qc[0]].filter(Boolean).join(' · ').split(/\s+/).slice(0,115).join(' ');
  const old=history()[0]?.draftPatch;
  for(const x of out.querySelectorAll('a'))x.remove();
  for(const e of a.evidence){
   const link=document.createElement('a');link.href=e.url;link.textContent=e.id+' · '+e.title;link.target='_blank';link.rel='noreferrer noopener';out.append(link);
  }
  body.textContent=[...a.providers.map(x=>[x.name,x.model,x.status,x.errorCode,x.usage?JSON.stringify(x.usage):'Kullanım bilinmiyor','Maliyet doğrulanmadı'].filter(Boolean).join(' · ')),
    ...a.notes,...a.checks,...a.corrections,...a.local.rows,...a.local.steps,...a.local.qc,
    'Önceki seçim · '+(old?.option?.title||'—'),'Yeni seçim · '+(option?.title||'Yerel inceleme'),
    ...(option?[...option.rows.map(r=>r.name+' · '+r.form+' · %'+r.pct+' · '+r.grams+' g · '+r.role),option.equipment,option.process,option.test,option.criterion]:['Kesin reçete yok.'])].join('\n');
  display(a);
 }
 for(const option of a.alternatives)button(option.title,()=>{choose(option);details.open=true});
 choose(a.alternatives[0]||null);
 if(a.conflicts.length||(!a.alternatives.length&&a.mode!=='local'))return;
 const save=button('Onayla ve yeni sürüm kaydet',async()=>{
  save.disabled=true;
  try{
   if(a.draftPatch.option&&outcome(a)==='fail')throw Error('Aynı bileşim için uygunsuz pilot kaydı var. Kalite sonucunu inceleyin.');
   if(!current(a))throw Error('Talep veya oturum değişti. Yeniden inceleyin.');
   if(['plan','pair'].includes(a.mode)){
    const check=await fetch('/api/personal/check',{method:'POST',headers:{'Content-Type':'application/json','X-ChemLab-Model':model.value},body:'{}'});
    if(!check.ok)throw Error('Plan veya model izni doğrulanmadı.');
    await info();
   }
   if(!current(a))throw Error('Proje değişti. Yeniden inceleyin.');
   const h=history(),snapshot=structuredClone(a);
   if(a.draftPatch.option)Pilot.project(a.brief,a.draftPatch.option,raw,a.requestId);
   localStorage.setItem(key,JSON.stringify([snapshot,...h]));fillFields(snapshot);
   reset();out.textContent='Sürüm kaydedildi · '+a.requestId.slice(0,8)+' · Bölüm taslakları hazır. Mevcut ölçümler korundu.';
   if(a.draftPatch.option)button('Etkin çalışma alanına yükle',()=>{
     if(history()[0]?.requestId!==a.requestId||context!==live()||identity!==token())return reset();
     try{window.applyTechnicalPilot(Pilot.project(snapshot.brief,snapshot.draftPatch.option,raw,snapshot.requestId))}
     catch(e){out.textContent=e.message}
   });
  }catch(e){if(draft===a){p.textContent=e.message;save.disabled=false}}
 });
}
run.onclick=async()=>{
 if(run.disabled)return;
 if(['ensemble','openai','gemini'].includes(mode.value)&&window.ChemExpert){const b=read();if((mode.value==='openai'&&window.ChemLabFactoryRD)||Pilot.gaps(b).length||b.family==='extraction')return window.ChemExpert.start('dashboard');}
 reset();const rev=revision,brief=read(),plan=ChemBrief.analyse(input()),m=mode.value;
 if(!field.value.trim()||plan.errors.length){out.textContent=plan.errors.join(' ')||'Proje masasına talep yazın.';return}
 const gaps=Pilot.gaps(brief);
 const profile=FoodLab.profiles[({'Mayonez':'mayo','Ketçap':'ketchup','Tiramisu':brief.family==='flavour'?'tiramisuFlavour':'tiramisu'})[brief.matrix]];
 const local={alternative:profile?.alternative||'',rows:(profile?.rows||[]).map(x=>x.join(' · ')),steps:profile?.steps||plan.checks,qc:profile?.checks||plan.checks};
 context=live();identity=token();raw=field.value;
 const requestId=crypto.randomUUID(),h=history(),a={version:2,requestId,projectId:h[0]?.brief&&Pilot.sameStudy(h[0].brief,brief)?h[0].projectId:crypto.randomUUID(),baseRevision:h[0]?.requestId||null,mode:m,brief,local,providers:[],evidence:structuredClone(references),alternatives:[],conflicts:[],corrections:[],checks:[...plan.warnings,...(profile?.allergen?[profile.allergen]:[])],notes:plan.checks,missingInputs:[...gaps,...plan.missing].slice(0,3)};
 try{
 const matches=window.matchLocalPilot?.(raw)||0;
 const archiveChecks=el('privateChecks').checked?(window.localPilotChecks?.(raw)||[]):[];
 if(archiveChecks.length)a.checks.push(...ChemArchiveLocal.checkTexts(archiveChecks).map(v=>'Arşivden genel pilot kontrolü · '+v));
 if(matches)a.checks.push('Cihaz arşivinde '+matches+' sayfa eşleşti. Arşiv bölümünde inceleyin. Oranlar doğrulanmadı.');
 const prev=h.filter(x=>x.version===2&&x.brief&&Pilot.sameStudy(x.brief,brief)&&x.draftPatch?.option&&!x.conflicts?.length);
 if(prev.length)a.notes.push('Aynı teknik koşullarda '+prev.length+' önceki taslak var. Laboratuvar onayını ayrıca kontrol edin.');
 if(m==='local'&&!gaps.length&&brief.matrix!=='Diğer'&&prev.length){
   const unique=new Set();
   for(const x of prev.sort((a,b)=>Number(outcome(b)==='pass')-Number(outcome(a)==='pass'))){
    if(outcome(x)==='fail'){a.notes.push('Uygunsuz pilot geçmişi nedeniyle aday dışlandı.');continue}
    const o=x.draftPatch.option;
    const k=JSON.stringify(o.rows.map(r=>[r.name,r.form,r.pct]).sort());
    if(unique.has(k))continue;
    const copy={...o,provider:outcome(x)==='pass'?'yerel pilot · uygun':'yerel geçmiş · doğrulanmadı',title:'Önceki pilot · '+o.title.replace(/^(Önceki pilot · )+/,''),
     rows:Pilot.scale(o.rows,brief.batchKg),corrections:['Önceki parti '+x.brief.batchKg+' kg → '+brief.batchKg+' kg · yüzdeler korunarak yeniden hesaplandı.']};
    Pilot.project(brief,copy,raw,requestId);
    unique.add(k);a.alternatives.push(copy);if(unique.size===4)break;
   }
 }
 if(m!=='local'&&!gaps.length&&brief.family!=='extraction'){
 if(['plan','pair'].includes(m)&&(!account.granted||!model.value))throw Error('Kişisel plan izni yok.');
 if(!confirm(el('reviewSafe').textContent+(archiveChecks.length?'\nGenel arşiv kontrolleri: '+ChemArchiveLocal.checkTexts(archiveChecks).join(' · '):'')+'\nSeçili sağlayıcıya gönderilsin mi?'))return;
 job=new AbortController();run.disabled=true;out.textContent='İnceleme sürüyor…';
 const r=await fetch('/api/draft',{method:'POST',signal:job.signal,headers:{'Content-Type':'application/json',...(identity?{Authorization:'Bearer '+identity}:{})},body:JSON.stringify({requestId,mode:m,brief,model:['pair','plan'].includes(m)?model.value:'',depth:el('reviewDepth').value,epoch:account.epoch??null,archiveChecks})});
 if(!r.ok)throw Error('İstek durdu · HTTP '+r.status+' · Otomatik tekrar yok.');
 const result=await r.json();if(rev!==revision)return;
 if(result.requestId!==requestId||context!==live()||identity!==token())return reset();
 for(const k of ['providers','alternatives','conflicts','checks','notes'])if(!Array.isArray(result[k]))throw Error('Yanıt sözleşmesi geçersiz.');
 for(const option of result.alternatives)Pilot.project(brief,option,raw,requestId);
 a.providers=result.providers;a.alternatives=result.alternatives.filter(option=>outcome({...a,draftPatch:{option}})!=='fail');
 if(a.alternatives.length<result.alternatives.length)a.notes.push('Uygunsuz pilot sonucu bulunan bileşimler dışlandı.');a.conflicts=result.conflicts;a.checks.push(...result.checks);a.notes.push(...result.notes);
 }else if(m!=='local'){a.checks.unshift('Dış istek yapılmadı. Eksik alanları veya ekstraksiyon planını kontrol edin.')}
 draft=a;show(a);
 }catch(e){if(rev===revision)out.textContent=e.message+' Yerel araçlar açık.'}
 finally{if(revision===rev)run.disabled=false}
};
el('dropPilot').onclick=reset;
el('undoPilot').onclick=()=>{const h=history();if(h.length<2){out.textContent='Geri alınacak eski taslak yok.';return}
 if(confirm('Önceki bölüm taslağı yeni sürüm olarak geri yüklensin mi?')){
 localStorage.setItem(key,JSON.stringify([{...h[1],requestId:crypto.randomUUID(),baseRevision:h[0].requestId},...h]));fillFields(history()[0]);reset();out.textContent='Bölüm taslağı geri yüklendi.'}};
for(const ctrl of [mode,field,model,...ids.map(el),el('reviewForm'),el('reviewDepth')])ctrl.addEventListener('input',reset);
window.addEventListener('storage',reset);window.addEventListener('private-archive-change',reset);el('apiAccessToken').addEventListener('input',reset);preview();info();restore();
el('briefReview').after(box);
box.open=true;
})();
(()=>{
 const el=id=>document.getElementById(id),file=el('privateFile'),query=el('privateQuery'),count=el('privateCount'),hits=el('privateHits');
 const normalize=ChemArchiveLocal.norm;
 let pages=[],label='',epoch=0,sourceText='',busy=false;
 const vault=window.ChemArchiveVault,pw=el('vaultPassword'),status=el('vaultStatus');
 const wb=window.ChemArchiveWorkbook,review=el('wbReview'),note=el('wbStatus'),progress=el('wbProgress'),apply=el('wbApply'),cancel=el('wbCancel');
 const dom=(tag,text)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;return n};
 let controller,pending='';
 function clearScan(message=''){
  controller?.abort();controller=null;pending='';review.replaceChildren();note.textContent=message;
  progress.hidden=apply.hidden=cancel.hidden=true;el('wbFiles').value=el('wbFolder').value='';
 }
 function pageList(title,items){
  if(!items.length)return;
  const d=dom('details'),list=dom('ul'),more=dom('button','Sonraki 25');let shown=0;
  d.append(dom('summary',title+' · '+items.length),list,more);more.type='button';more.className='btn btn-sm';
  more.onclick=()=>{for(const item of items.slice(shown,shown+25))list.append(dom('li',item));shown+=25;more.hidden=shown>=items.length};
  more.onclick();review.append(d);
 }
 function previewBooks(s){
  const numbers=dom('dl');numbers.className='archiveHealthGrid';
  for(const [title,n] of [['Excel dosyası',s.files],['Tekrar / açılamayan',s.duplicates+' / '+s.unreadable],['Sayfa kaydı',s.examined],['Dengeli tablo',s.tables],['İşlev profili çıkarılan',s.profiles],['Formüllü toplam',s.cached]]){
   numbers.append(dom('dt',title),dom('dd',n));
  }
  const {counts}=ChemArchiveLocal.inventory(s.workbooks.flatMap(b=>b.sheets));
  numbers.append(dom('dt','Farklı ad ve oran bileşimi'),dom('dd',counts.compositions),
   dom('dt','Aynı bileşimde ek sayfa'),dom('dd',counts.duplicatePages),dom('dt','Tekrarlı satır içeren tablo'),dom('dd',counts.repeated));
  review.append(numbers,dom('p','Bellekte açınca Reçete sayımı bölümünden eşleşmeleri inceleyebilirsiniz.'),dom('p','İşlev profili için en az iki işlev ve kütlenin %80’inin tanınması gerekir. Kaynak güncelliği, benzersiz reçete sayısı ve üretim onayı doğrulanmadı.'));
  pageList('Açılabilecek tablolar',s.workbooks.flatMap(b=>b.sheets.map(t=>b.source+' · '+t.name+(t.cachedTotal?' · toplam ayrıca hesaplandı':''))));
  if(s.issues.length){
   const reasons=dom('details');reasons.append(dom('summary','Ayırma nedenleri'));
   for(const [id,n] of Object.entries(s.reasons))reasons.append(dom('p',wb.labels[id]+' · '+n));
   review.append(reasons);
   pageList('Ayrılan dosya ve sayfalar',s.issues.map(t=>[t.source,t.name,wb.labels[t.reason]].filter(Boolean).join(' · ')));
  }
  if(!s.tables){note.textContent='Açılacak dengeli tablo bulunamadı.';return}
  const text=JSON.stringify({workbooks:s.workbooks,unreadableCount:s.unreadable});
  if(new TextEncoder().encode(text).length>vault.maxBytes){note.textContent='20 MB sınırı aşıldı. Daha az kitap seçin.';return}
  pending=text;note.textContent='Önizleme hazır. Henüz açılmadı.';
  apply.textContent=s.tables+' tabloyu bellekte aç';apply.hidden=false;
 }
 for(const [key,id] of [['wbChooseFiles','wbFiles'],['wbChooseFolder','wbFolder']]){
  const picker=el(id);if(id==='wbFolder'&&!('webkitdirectory' in picker))el(key).hidden=true;
  el(key).onclick=()=>picker.click();
  picker.onchange=async()=>{
   const files=Array.from(picker.files);picker.value='';if(busy||!files.length)return;
   epoch++;clearScan('Dosyalar cihazda inceleniyor…');cancel.hidden=progress.hidden=false;
   const job=controller=new AbortController();
   try{
    const s=await wb.scan(files,{signal:job.signal,progress:(n,m)=>{progress.max=m;progress.value=n;note.textContent='İncelenen dosya · '+n+' / '+m}});
    if(controller===job)previewBooks(s);
   }catch(e){
    if(controller===job)clearScan(e.message==='browser'?'Güncel bir tarayıcıda HTTPS veya yerel başlatıcıyı kullanın.':'Okunabilir .xlsx seçin ve boyut sınırlarını kontrol edin.');
   }finally{if(controller===job){controller=null;progress.hidden=true}}
  };
 }
 cancel.onclick=()=>clearScan('Önizleme kapatıldı. Açık arşiv korunuyor.');
 apply.onclick=()=>{
  if(!pending||busy)return;
  if(pages.length&&!confirm('Açık arşiv bellekte değişsin mi? Kaydedilmemiş önceki içeriği yeniden seçmeniz gerekir. Şifreli kasa değişmez.'))return;
  loadText(pending,epoch);note.textContent='Arşiv bellekte açık. Kalıcı kayıt için şifreli cihaz kasasını kullanın.';
 };
 const roles=window.ChemArchiveRoles,host=el('archiveRoleReview');
 let snapshot,state,log=[],dirty=false;
 function drawRoles(){
  const original=state;
  roles.mountInventory(el('archiveInventory'),pages,state,host);
  if(!original){delete host.focusSource;host.replaceChildren();host.hidden=true;host.open=false;return}
  roles.mount(host,pages,state,log,(changes,next)=>{
   if(busy||original!==state||!sourceText)throw Error('Arşiv değişti veya işlem sürüyor. Yeniden açın.');
   const text=JSON.stringify({...JSON.parse(sourceText),roleLog:changes});
   if(new TextEncoder().encode(text).length>vault.maxBytes)throw Error('20 MB kasa sınırı aşılıyor. Kayıt değişmedi.');
   sourceText=text;state=next;log=changes;dirty=true;
   status.textContent='İşlev kararları bellekte. Kalıcı kayıt için şifreli kasaya kaydedin.';
   drawRoles();changed();host.scrollIntoView({block:'start'});
  },dirty);
 }
 const panels=new Map();
 function refresh(){
  for(const [section,recipes] of panels){
   section.replaceChildren();section.hidden=true;
   if(!section.isConnected){panels.delete(section);continue}
   if(!pages.length)continue;
   const matches=recipes.map(f=>({f,items:ChemArchiveLocal.comparePages(pages,f.rows,state?.profiles)})).filter(x=>x.items.length);
   section.hidden=false;
   section.append(dom('summary','Cihaz arşivi · '+(matches.length?matches.length+' ilişkili pilot':'yakın eşleşme yok')));
   const clear=dom('button','Cihaz arşivini kapat');clear.className='btn btn-sm';clear.type='button';clear.onclick=()=>el('privateClose').click();section.append(clear);
   if(!matches.length){section.append(dom('p','Ortak taşıyıcı tek başına yeterli olmaz. Adları, ticari formları ve yüzde tablosunu kontrol edin.'));continue}
   section.append(dom('p','Yalnız bu cihazda. Ad ve işlev benzerliği ön taramadır. Faz, ticari güç, baz, lot, pH ve proses doğrulanmadan oran aktarmayın.'));
   const fmt=n=>n==null?'—':n.toLocaleString('tr-TR',{maximumSignificantDigits:6});
   for(const {f,items} of matches){
    section.append(dom('strong',f.title||f.name||'Pilot'));
    for(const m of items){
     const d=dom('details');
     d.append(dom('summary',m.p.title+' · '+(m.full?'Aynı bileşen adları':m.anchors?'Kısmi ad eşleşmesi':'Aile benzerliği')));
     d.append(dom('p',m.common+' ortak ad · '+m.roles+' ortak işlev aralığı'+(m.similar?' · Benzer adlarda form ve kimlik kontrolü gerekli.':'')));
     if(!m.valid)d.append(dom('p','Pilot yüzdeleri eksik, tekrarlı veya dengesiz. Fark hesaplanmadı.'));
     d.append(dom('p','Arşiv % → pilot % · fark yüzde puan'));
     const ul=dom('ul');
     for(const row of m.lines)ul.append(dom('li',row.name+(row.localRole?' · cihaz kararı '+roles.options[row.localRole]:'')+' · '+fmt(row.archive)+' → '+fmt(row.pilot)+(row.delta==null?'':' · '+(row.delta>0?'+':'')+fmt(row.delta))));
     d.append(ul);section.append(d);
    }
   }
  }
 }
 window.mountDeviceArchive=(parent,recipe,candidates)=>{
  const section=dom('details');section.className='expertOption localWorkbook';section.dataset.deviceArchive='';
  parent.append(section);panels.set(section,recipe?[recipe]:candidates.filter(Boolean).slice(0,4));refresh();
 };
 function changed(){refresh();window.dispatchEvent(new Event('private-archive-change'))}
 const buttons=['vaultSave','vaultUnlock','vaultDelete','vaultExport','vaultImport','vaultRestore','wbChooseFiles','wbChooseFolder','wbApply'].map(el);
 const lock=on=>{busy=on;buttons.forEach(b=>b.disabled=on);file.disabled=on;el('privateClose').disabled=on;};
 function close(){
  clearScan();el('vaultRestore').value='';epoch++;pages=[];sourceText='';state=null;log=[];dirty=false;drawRoles();pw.value=file.value=query.value=label='';el('privateChecks').checked=false;changed();count.textContent='';hits.replaceChildren();
 }
 function show(){
  hits.replaceChildren();
  const terms=ChemArchiveLocal.terms(query.value),ranked=ChemArchiveLocal.rank(pages,query.value);
  count.textContent=label+(terms.length?' · '+ranked.length+' eşleşme · İlk 20 sayfa gösterilir':'');
  for(const {p,n} of ranked.slice(0,20)){
   const d=document.createElement('details'),title=document.createElement('summary');
   title.textContent=p.title+' · '+n+'/'+terms.length+' terim';d.append(title);
   d.ontoggle=()=>{
    if(!d.open||d.childElementCount>1)return;
    const v=document.createElement('div');v.style.cssText='white-space:pre-wrap;max-height:260px;overflow:auto';
    v.textContent=p.rows.map(r=>r.map(c=>c??'').join('  |  ')).join('\n');d.append(v);
    const values=ChemArchiveLocal.parse(p.rows,p.truncated||p.unverifiedCache);
    const note=document.createElement('p');
    note.textContent=values?'Açık yüzde tablosu · %100 dengeli. Kaynak güncelliği ve ticari onay ayrıca doğrulanmalı.':'Otomatik ölçekleme yok: açık ve tek %100 tablosu veya önbellek doğrulaması yetersiz.';
    d.append(note);
    if(values){
      const kg=document.createElement('input');kg.className='input';kg.type='number';kg.min='0.001';kg.max='50000';kg.step='any';kg.placeholder='Hedef parti kg';kg.setAttribute('aria-label','Hedef parti kg');
      const scaled=document.createElement('pre');scaled.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere';
      kg.oninput=()=>{const n=kg.valueAsNumber;scaled.textContent=Number.isFinite(n)&&n>=.001&&n<=50000?values.map(r=>r.name+' · '+r.pct.toFixed(4)+' % · '+(n*r.pct/100).toFixed(6)+' kg').join('\n'):'';};
      d.append(kg,scaled);
    }
   };hits.append(d);
  }
  return ranked.length;
 }
 window.localPilotChecks=value=>ChemArchiveLocal.signals(pages,value);
 window.matchLocalPilot=value=>{if(!pages.length)return 0;query.value=value;return show()};
 function loadText(text,id,sealed=false){
   if(epoch!==id)return;
   const archive=JSON.parse(text),books=archive.workbooks;
   if(!Array.isArray(books)||!books.length)throw Error('Arşiv çalışma kitapları bulunamadı.');
   const items=books.flatMap((b,i)=>b.sheets.map((s,j)=>{
    if(!Array.isArray(s.rows)||!s.rows.every(r=>Array.isArray(r)&&r.every(v=>v==null||['string','number','boolean'].includes(typeof v))))throw Error('Arşiv sayfası geçersiz.');
    const title='Kitap '+(i+1)+' / '+(j+1)+' · '+String(b.source||'').split(/[\\/]/).pop()+' · '+s.name;
    return {title:title+(s.cachedTotal?' · toplam ayrıca hesaplandı':''),rows:s.rows,truncated:!!s.rows_truncated,unverifiedCache:!!s.unverified_cache,text:normalize([title,...s.rows.flat()].join(' '))};
   }));
  if(!items.length)throw Error('Sayfa yok.');
  if('roleLog' in archive&&!sealed)throw Error('İşlev kararları yalnız şifreli kasadan yüklenir.');
  const history=Object.hasOwn(archive,'roleLog')?archive.roleLog:[];
  const checked=roles.analyze(items,history);
  clearScan();epoch++;file.value=query.value=pw.value='';el('privateChecks').checked=false;
  sourceText=text;pages=items;log=history;state=checked;dirty=false;drawRoles();changed();label=books.length+' kitap · '+items.length+' sayfa · okunamayan dosya '+(archive.unreadable?.length??archive.unreadableCount??'bilinmiyor');show();
 }
 file.onchange=async()=>{
  const f=file.files[0];file.value='';if(!f||busy)return;
  if(pages.length&&!confirm('Seçilen dosya bellekteki arşivin yerini alsın mı?'))return;
  clearScan();const id=++epoch;
  try{
   if(f.size>vault.maxBytes)throw Error();
   loadText(await f.text(),id);
  }catch{if(id===epoch){status.textContent='Arşiv açılamadı. workbooks içeren en fazla 20 MB JSON seçin.'}}
 };
 async function stored(){
  try{snapshot=await vault.read();status.textContent=snapshot?'Bu cihazda şifreli arşiv var.':'Bu cihazda kayıtlı arşiv yok.';}catch{status.textContent='Şifreli cihaz saklama kullanılamıyor. Dosya seçerek devam edin.';}
 }
 async function operation(fn){
  if(busy)return;lock(true);const password=pw.value;pw.value='';
  const id=++epoch;
  try{await fn(password,id);}catch(e){if(id===epoch)status.textContent=e.message||'Arşiv işlemi başarısız.';}finally{lock(false);}
 }
 el('vaultSave').onclick=()=>{
  if(!sourceText){status.textContent='Önce arşiv dosyasını açın.';return;}
  if(pw.value.length<12){status.textContent='En az 12 karakterli arşiv parolası girin.';return;}
  if(!confirm('Açık arşiv bu cihazda yeni parolayla şifrelensin mi? Varsa eski şifreli kayıt değişir.'))return;
  operation(async(password,id)=>{const sealed=await vault.seal(sourceText,password);if(id!==epoch)return;await vault.replace(snapshot,sealed);snapshot=sealed;if(id!==epoch)return;dirty=false;drawRoles();status.textContent='Şifreli arşiv bu cihazda kaydedildi.';});
 };
 el('vaultUnlock').onclick=()=>operation(async(password,id)=>{
  const record=await vault.read();if(!record)throw Error('Kayıtlı arşiv yok.');
  const text=await vault.open(record,password);if(id!==epoch||pages.length&&!confirm('Kayıtlı kasa bellekteki arşivin yerini alsın mı?'))return;loadText(text,id,true);snapshot=record;status.textContent='Şifreli arşiv açıldı.';
 });
 el('vaultExport').onclick=()=>operation(async(password,id)=>{
  if(dirty)throw Error('Önce değişiklikleri şifreli kasaya kaydedin.');
  const record=await vault.read();if(!record)throw Error('Önce arşivi şifreleyip kaydedin.');
  if(!vault.sameRecord(snapshot,record))throw Error('Kasa başka sekmede değişti. Güncel kasayı açın.');
  await vault.open(record,password);if(id!==epoch)return;
  const url=URL.createObjectURL(new Blob([vault.pack(record)],{type:'application/octet-stream'}));
  const link=dom('a');link.href=url;link.download='ChemLab-arsiv.clav';link.click();
  setTimeout(()=>URL.revokeObjectURL(url),30000);status.textContent='Kayıtlı kasanın şifreli yedeği hazırlandı.';
 });
 el('vaultImport').onclick=()=>el('vaultRestore').click();
 el('vaultRestore').onchange=()=>{
  const f=el('vaultRestore').files[0];el('vaultRestore').value='';if(!f||busy)return;
  operation(async(password,id)=>{
   if(f.size>vault.maxBytes+49)throw Error('Yedek boyutu desteklenmiyor.');
   const record=vault.unpack(new Uint8Array(await f.arrayBuffer()));
   const text=await vault.open(record,password);
   if(id!==epoch||!confirm('Yedek yalnız bellekte açılsın mı? Açık arşiv değişir. Kayıtlı kasa korunur.'))return;
   try{loadText(text,id,true)}catch{throw Error('Yedek içeriği okunamadı.')}
   status.textContent='Yedek bellekte açıldı. Kalıcı kayıt için ayrıca şifreleyip kaydedin.';
  });
 };
 el('vaultDelete').onclick=()=>{
  if(!confirm('Bu cihazdaki şifreli arşiv silinsin mi? Orijinal dosyanız etkilenmez.'))return;
  operation(async()=>{await vault.replace(snapshot,null);snapshot=undefined;close();status.textContent='Cihazdaki arşiv silindi.';});
 };
 const endSession=()=>{close();status.textContent='';};
 window.addEventListener('pagehide',endSession);
 el('btnResetApiBase')?.addEventListener('click',endSession);
 el('btnSaveApiBase')?.addEventListener('click',endSession);
 for(const event of ['input','change'])el('apiAccessToken')?.addEventListener(event,endSession);
 window.addEventListener('storage',e=>{if(!e.key||/token|auth|access|session/i.test(e.key))endSession()});
 stored();
 el('privateMatch').onclick=()=>{if(!pages.length){count.textContent='Önce arşiv seçin.';return}query.value=el('universalBrief').value;show()};
 el('privateClose').onclick=()=>{if(dirty&&!confirm('Kaydedilmemiş işlev kararları kaybolacak. Kapatılsın mı?'))return;close();status.textContent='Arşiv kapatıldı. Varsa şifreli cihaz kaydı korunur.';};el('privateChecks').onchange=()=>window.dispatchEvent(new Event('private-archive-change'));query.oninput=show;
})();

(()=>{
 const fields=document.getElementById('doeFields'),out=document.getElementById('doeRows');
 const names=['pH','Sıcaklık (°C)','Doz (%)'];
 const controls=names.map((name,i)=>['Alt','Üst'].map(k=>{
  const label=document.createElement('label'),v=document.createElement('input');
  label.className='field';label.textContent=name+' · '+k;
  v.className='input';v.type='number';v.min=0;v.max=[14,250,100][i];v.step='any';v.required=true;
  v.oninput=()=>out.replaceChildren();label.append(v);fields.append(label);return v;
 }));
 document.getElementById('buildDoe').onclick=()=>{
  try{
   for(const v of controls.flat())if(!v.reportValidity())return;
   const rows=Pilot.design(controls.map(pair=>pair.map(v=>v.valueAsNumber)));
   out.textContent=['Sıra · '+names.join(' · '),...rows.map((r,i)=>[i+1,...r].join(' · '))].join('\n');
  }catch(e){out.textContent=e.message}
 };
})();

(()=>{
 const host=document.createElement('details');
 host.className='card';host.style.marginBottom='12px';
 host.innerHTML='<summary>Doz ve renk farkı · Ölçümlerden ara değer hesapla</summary><p>Aynı matris, lot, pH, proses, referans ve ölçüm yöntemiyle elde edilmiş iki farklı noktayı girin. Hesap yalnız bu aralıkta doğrusal bir tahmin verir. En uygun dozu veya raf ömrünü göstermez.</p><div class="form-grid"></div><p role="status"></p>';
 document.getElementById('qcProjectContext').after(host);
 const fields=['A dozu (%)','A · ölçülen ΔE76','B dozu (%)','B · ölçülen ΔE76','Denenecek doz (%)'].map((name,i)=>{
  const l=document.createElement('label'),v=document.createElement('input');
  l.className='field';l.textContent=name;v.className='input';v.type='number';v.step='any';v.min=0;if(i%2===0)v.max=100;
  l.append(v);host.querySelector('.form-grid').append(l);return v;
 });
 host.oninput=()=>{
  const [a,b,c,d,x]=fields.map(v=>v.valueAsNumber);
  const value=Pilot.estimate([{dose:a,delta:b},{dose:c,delta:d}],x);
  host.querySelector('[role=status]').textContent=value===null?'Farklı iki ölçüm dozu ve aralarında bir deneme dozu girin.':'Hesaplanan ΔE76 ≈ '+value.toLocaleString('tr-TR',{maximumFractionDigits:3})+' · Pilot numunede ölçerek doğrulayın.';
 };
})();
