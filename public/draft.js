'use strict';
(()=>{
const el=id=>document.getElementById(id),mode=el('globalAiStrategy'),box=el('pilotReview');
box.innerHTML=`<summary>Teknik taslak · Tüm bölümler</summary>
<div style="display:flex;gap:8px;flex-wrap:wrap;margin:12px 0">
<select class="input" id="reviewForm" aria-label="Ticari form"><option>Belirsiz</option><option>Ekstrakt</option><option>Toz</option><option>Sıvı konsantre</option><option>Oleoresin</option></select>
<select class="input" id="reviewDepth" aria-label="İnceleme"><option value="balanced">Dengeli · 40 sn</option><option value="detail">Ayrıntılı · 60 sn</option></select>
<select id="personalModel" class="input" aria-label="Plan modeli" hidden></select>
<button id="signPlan" class="btn" hidden>Continue with ChatGPT</button><button id="endPlan" class="btn" hidden>Bağlantıyı kes</button></div>
<p id="planHint"></p><p id="reviewSafe"></p>
<button id="runPilot" class="btn btn-primary">İncele ve taslağı hazırla</button>
<button class="btn" id="dropPilot">Vazgeç</button> <button class="btn" id="undoPilot">Geri al</button>
<div id="proposal" style="white-space:pre-line;overflow-wrap:anywhere;margin-top:12px" role="status"></div>`;
for(const [id,name] of [['plan','ChatGPT planım'],['pair','ChatGPT + Gemini']])mode.add(new Option(name,id));
const out=el('proposal'),model=el('personalModel'),run=el('runPilot'),key='chemPilotVersions1',field=el('universalBrief');
let account={},draft,job,revision=0;
function read(){
 const a=ChemBrief.analyse({brief:field.value});
 const matrix=a.clearSolution?'Berrak içecek':/tiramisu/i.test(field.value)?'Tiramisu':/ketçap/i.test(field.value)?'Ketçap':/mayonez/i.test(field.value)?'Mayonez':/emülsiyon/i.test(field.value)?'Emülsiyon':/toz/i.test(field.value)?'Toz karışım':'Diğer';
 return {matrix,ph:a.ph??null,temp:a.temp??null,seconds:a.seconds??null,batchKg:a.batchKg??null,form:el('reviewForm').value};
}
function preview(){
 const b=read();
 el('reviewSafe').textContent=(mode.value==='local'?'Yerel hesap · Dış istek yok':'Gönderilecek özet · Kullanım kotası veya ücret doğabilir')+' · '+Object.entries(b).map(([k,v])=>k+' '+(v??'—')).join(' · ');
}
function reset(){revision++;job?.abort();job=null;draft=null;run.disabled=false;out.replaceChildren();preview()}
async function info(){
 try{const r=await fetch('/api/personal');if(!r.ok)return;
 const next=await r.json();if(account.epoch!==next.epoch)reset();account=next;
 el('planHint').textContent=account.remote?'Kişisel plan için Windows paketini bilgisayarında çalıştır. Ortak sunucuda plan paylaşılmaz.':!account.enabled?'Plan kapalı · Kullanım izni ve kredi ayarı doğrulanmalı.':account.granted?'Plan izni alındı.':account.signed?'Giriş var, plan izni eksik.':'Kişisel giriş bekleniyor.';
 el('signPlan').hidden=!account.enabled;el('endPlan').hidden=!account.signed;
 model.hidden=!account.granted;const last=model.value;
 model.replaceChildren(...(account.models||[]).map(x=>new Option(x,x)));if(account.models?.includes(last))model.value=last;
 }catch{}
}
const post=path=>fetch('/api/personal/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});
el('signPlan').onclick=async()=>{reset();const r=await post('login');if(r.ok)window.open((await r.json()).url,'_blank','noopener,noreferrer')};
el('endPlan').onclick=async()=>{reset();const r=await post('logout');await info();if(!r.ok)out.textContent='Yerel oturum kapandı. Uzak izni ChatGPT ayarlarında kontrol edin.'};
window.addEventListener('focus',()=>{if(account.enabled)info()});
function history(){return JSON.parse(localStorage.getItem(key)||'[]')}
function show(a){
 out.replaceChildren();
 const p=document.createElement('p');p.textContent=[a.providers.map(x=>x.name+' '+(x.model||'')+' '+x.status+' '+(x.usage?JSON.stringify(x.usage):'')).join(' · '),...a.conflicts,...a.missingInputs,...a.checks,...a.notes].join('\n').slice(0,580);out.append(p);
 const button=(title,fn)=>{const b=document.createElement('button');b.className='btn';b.textContent=title;b.onclick=fn;out.append(b)};
 const details=document.createElement('details'),summary=document.createElement('summary'),body=document.createElement('p');
 summary.textContent='Farkları gör';details.append(summary,body);out.append(details);
 function choose(option){
 a.draftPatch={...a.brief,option};a.corrections=option?.corrections||[];
 body.textContent=JSON.stringify({önce:history()[0]?.draftPatch||null,taslak:a.draftPatch},null,2);
 }
 for(const option of a.alternatives)button(option.title,()=>{choose(option);details.open=true});
 choose(a.alternatives[0]||null);
 if(!a.conflicts.length)button('Onayla ve yeni sürüm kaydet',async()=>{
 if(a.mode==='plan'||a.mode==='pair')await info();
 const h=history();if(a!==draft||a.baseRevision!==(h[0]?.requestId||null))return reset();
 localStorage.setItem(key,JSON.stringify([a,...h]));reset();out.textContent='Teknik taslak kaydedildi. Üretim onayı verilmedi.'});
}
run.onclick=async()=>{
 reset();const rev=revision,brief=read(),plan=ChemBrief.analyse({brief:field.value}),m=mode.value;
 if(!field.value.trim()||plan.errors.length){out.textContent=plan.errors.join(' ')||'Proje masasına talep yazın.';return}
 const requestId=crypto.randomUUID(),h=history(),a={version:1,requestId,projectId:h[0]?.projectId||crypto.randomUUID(),baseRevision:h[0]?.requestId||null,mode:m,brief,providers:[],evidence:[],alternatives:[],conflicts:[],checks:plan.warnings,notes:plan.checks,missingInputs:[...plan.missing,...(brief.form==='Belirsiz'?['Ticari formu doğrulayın.']:[])].slice(0,3)};
 try{
 if(m!=='local'){
 if(!confirm(el('reviewSafe').textContent+'\nSeçili sağlayıcıya gönderilsin mi?'))return;
 job=new AbortController();run.disabled=true;
 const token=sessionStorage.getItem('chemlab_access_token');
 const r=await fetch('/api/draft',{method:'POST',signal:job.signal,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify({requestId,mode:m,brief,model:model.value,depth:el('reviewDepth').value,epoch:account.epoch??null})});
 if(!r.ok)throw Error(r.status);
 const result=await r.json();if(rev!==revision||result.requestId!==requestId)return;
 Object.assign(a,result,{checks:[...plan.warnings,...result.checks]});
 }
 draft=a;show(a);
 }catch{if(rev===revision)out.textContent='İnceleme tamamlanmadı. İzin, kota ve model ayarlarını kontrol edin. Yerel çalışma açık.'}
 finally{if(revision===rev)run.disabled=false}
};
el('dropPilot').onclick=reset;
el('undoPilot').onclick=()=>{const h=history();if(h.length>1&&confirm('Önceki taslağı yeni sürüm olarak geri yükle?')){localStorage.setItem(key,JSON.stringify([{...h[1],requestId:crypto.randomUUID(),baseRevision:h[0].requestId},...h]));reset();out.textContent='Önceki taslak geri yüklendi.'}};
for(const ctrl of [mode,field,model,el('reviewForm'),el('reviewDepth')])ctrl.addEventListener('input',reset);
window.addEventListener('storage',reset);preview();info();
})();