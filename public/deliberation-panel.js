(function(){
  if(typeof document==='undefined')return;
  function el(t,c,x){const n=document.createElement(t);if(c)n.className=c;if(x!=null)n.textContent=x;return n;}
  function esc(s){return String(s==null?'':s);}
  function token(){const i=document.getElementById('apiAccessToken');if(i&&i.value.trim())return i.value.trim();try{return sessionStorage.getItem('chemlab_access_token')||'';}catch(e){return '';}}
  function configure(){
    if(!window.ChemLabOpenAIOnly||!document.getElementById('clai3'))return;
    document.getElementById('clai3-open').textContent='Ar-Ge AI';
    document.querySelector('#clai3-box .h b').textContent='Ar-Ge (OpenAI)';
    document.getElementById('clai3-run').hidden=true;
  }
  window.ChemLabConfigureDeliberation=configure;
  function build(){
    if(document.getElementById('clai3'))return;
    const w=el('div');w.id='clai3';
    w.innerHTML='<button id="clai3-open">🧪 Ortak AI</button>'+
      '<div id="clai3-box" hidden><div class="h"><b>Ortak Ar-Ge (OpenAI + Gemini)</b><button id="clai3-x">✕</button></div>'+
      '<textarea id="clai3-q" rows="3" placeholder="Örn. Black carrot antosiyanin ekstraksiyonu, mor içecek — sadece hedefini yaz"></textarea>'+
      '<div class="r"><label>pH<input id="clai3-ph" type="number" step="0.1" placeholder="3,2"></label><label>°C<input id="clai3-t" type="number" placeholder="85"></label><label>renk<select id="clai3-c"><option value="">Belirsiz</option><option>mor</option><option>kırmızı</option><option>sarı</option><option>yeşil</option><option>turuncu</option><option>mavi</option><option>pembe</option></select></label></div>'+
      '<div class="r"><label>Parti (kg)<input id="clai3-kg" type="number" step="any" min="0.001" placeholder="İsteğe bağlı"></label><label>Faz<select id="clai3-phase"><option value="">Belirsiz</option><option>su</option><option>yağ</option><option>su+yağ</option><option>toz</option></select></label></div>'+
      '<button id="clai3-expert">Uzman raporu hazırla</button> <button id="clai3-run">Ölçülü ortak reçete</button><div id="clai3-out"></div></div>';
    document.body.appendChild(w);
    const st=el('style');st.textContent='#clai3{position:fixed;right:12px;bottom:12px;z-index:99999;font:13px/1.45 system-ui,sans-serif;color:#123}#clai3-open{border:0;border-radius:24px;padding:10px 16px;background:#0b5;color:#fff;font-weight:700;box-shadow:0 2px 10px rgba(0,0,0,.3);cursor:pointer}#clai3-box{width:min(440px,94vw);max-height:80vh;overflow:auto;background:#fff;border:1px solid #cde;border-radius:12px;box-shadow:0 6px 24px rgba(0,0,0,.25);padding:10px;margin-bottom:8px}#clai3 .h{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px}#clai3-x{border:0;background:none;font-size:15px;cursor:pointer}#clai3 textarea,#clai3 input,#clai3 select{width:100%;box-sizing:border-box;padding:6px;margin:3px 0}#clai3 .r{display:flex;gap:6px}#clai3 .r label{flex:1;font-size:11px;color:#123}#clai3 button:disabled{opacity:.5;cursor:wait}#clai3 p{white-space:pre-wrap}#clai3-expert,#clai3-run{padding:8px 12px;border-radius:8px;border:1px solid #0b5;background:#0b5;color:#fff;cursor:pointer}#clai3 .ok{background:#e8f5e9;border:1px solid #b7dfb9;border-radius:8px;padding:6px;margin:6px 0}#clai3 .err{background:#fdecea;border:1px solid #f5c6c0;border-radius:8px;padding:6px;margin:6px 0}#clai3 .b{display:inline-block;font-size:11px;border-radius:6px;padding:1px 6px;margin:1px;background:#eef}#clai3 table{border-collapse:collapse;width:100%;font-size:12px}#clai3 td,#clai3 th{border:1px solid #dde;padding:3px 5px;text-align:left}#clai3 details{margin:4px 0}#clai3 summary{cursor:pointer;color:#06c}';
    document.head.appendChild(st);
    document.getElementById('clai3-open').onclick=()=>{const b=document.getElementById('clai3-box');b.hidden=!b.hidden;};
    document.getElementById('clai3-x').onclick=()=>{document.getElementById('clai3-box').hidden=true;};
    document.getElementById('clai3-run').onclick=run;
    document.getElementById('clai3-expert').onclick=()=>{
      const value=id=>document.getElementById(id).value;
      const n=id=>value(id)===''?null:Number(value(id));
      const q=value('clai3-q');
      const context=window.ChemExpert?.gather('dashboard')||{};
      if(!window.ChemExpert)return;
      window.ChemExpert.start('dashboard',{question:q,known:{ph:n('clai3-ph'),temp:n('clai3-t'),batchKg:n('clai3-kg')},technicalContext:[value('clai3-c'),value('clai3-phase'),context.technicalContext].filter(Boolean).join(' '),mode:window.ChemLabOpenAIOnly?'openai':'ensemble'},document.getElementById('clai3-out'));
    };
    configure();
  }
  async function run(){
    const out=document.getElementById('clai3-out');const btn=document.getElementById('clai3-run');if(btn.disabled)return;btn.disabled=true;out.textContent='Ortak teknik inceleme çalışıyor…';
    const body={question:document.getElementById('clai3-q').value,mode:'deliberation_panel',strategy:'deliberation',context:{parameters:{ph:document.getElementById('clai3-ph').value,temp:document.getElementById('clai3-t').value,color:document.getElementById('clai3-c').value,phase:document.getElementById('clai3-phase').value,batchKg:document.getElementById('clai3-kg').value}}};
    const tk=token();
    try{
      const r=await fetch('/api/deliberate',{method:'POST',headers:{'content-type':'application/json',...(tk?{authorization:'Bearer '+tk}:{})},body:JSON.stringify(body)});
      const d=await r.json().catch(()=>({}));
      if(!r.ok||!d.ok){out.innerHTML='';out.appendChild(el('div','err','Hata ('+r.status+'): '+(d.error||'bilinmeyen')));return;}
      render(d,out);
    }catch(e){out.innerHTML='';out.appendChild(el('div','err','Ağ hatası: '+e.message));}finally{btn.disabled=false;}
  }
  function render(d,out){
    out.innerHTML='';
    const del=d.deliberation||{};const j=del.joint||{};
    out.appendChild(el('div',j.recommended?'ok':'err',j.decision||''));
    const v=el('div');const votes=del.votes||{};(del.trio?['gemini','qwen','motor']:['gemini','motor']).forEach(k=>v.appendChild(el('span','b',k+': '+(votes[k]||'—'))));v.appendChild(el('span','b','uzlaşma: '+(j.consensusLevel||'—')));out.appendChild(v);
    if(d.answer)out.appendChild(el('p',null,d.answer));
    function recipe(a,container){
      if(!a)return;
      container.appendChild(el('b',null,a.title||a.productName||'Reçete taslağı'));
      const rows=Array.isArray(a.rows)?a.rows:[];
      if(rows.length){
        const t=el('table');t.innerHTML='<tr><th>Hammadde / işlev</th><th>%</th><th>g</th></tr>';
        rows.forEach(r=>{const tr=el('tr');tr.appendChild(el('td',null,[r.name,r.role,r.form].filter(Boolean).join(' · ')));tr.appendChild(el('td',null,r.pct==null?'—':String(r.pct)));tr.appendChild(el('td',null,r.grams==null?'—':String(r.grams)));t.appendChild(tr);});
        container.appendChild(t);
        if(rows.every(r=>r.pct!=null))container.appendChild(el('div',null,'Toplam: %'+rows.reduce((n,r)=>n+Number(r.pct),0).toFixed(3)));
      }
      if(a.reason||a.approach)container.appendChild(el('p',null,a.reason||a.approach));
      for(const [key,label] of [['processSteps','Proses adımları'],['criticalParameters','Kritik parametreler'],['qualityChecks','Kalite kontrol'],['stabilityPlan','Stabilite planı'],['why','Teknik gerekçe'],['alt','İkameler'],['risks','Riskler'],['assumptions','Varsayımlar']]){
        if(!Array.isArray(a[key])||!a[key].length)continue;
        container.appendChild(el('b',null,label));const ul=el('ul');for(const x of a[key])ul.appendChild(el('li',null,typeof x==='string'?x:JSON.stringify(x)));container.appendChild(ul);
      }
    }
    if(d.productRecipe||d.reviewRecipe){
      out.appendChild(el('div',j.recommended?'ok':'err',j.recommended?'Ortak incelemeden geçen Ar-Ge taslağı':'Onaysız inceleme taslağı — üretim/aktarım için kullanılmaz.'));
      recipe(d.productRecipe||d.reviewRecipe,out);
    }
    if(Array.isArray(d.alternatives)&&d.alternatives.length){
      const det=el('details');det.appendChild(el('summary',null,'Alternatifler ('+d.alternatives.length+')'));
      d.alternatives.forEach(a=>{const item=el('details');item.appendChild(el('summary',null,a.title||'Alternatif'));recipe(a,item);det.appendChild(item);});
      out.appendChild(det);
    }
    if(Array.isArray(del.unresolved)&&del.unresolved.length){
      const u=el('div','err');u.appendChild(el('b',null,'Çözülmemiş çelişkiler (gizlenmez):'));
      const ul=el('ul');del.unresolved.forEach(x=>ul.appendChild(el('li',null,'['+(x.source||'')+'] '+(x.msg||x.reason||''))));u.appendChild(ul);out.appendChild(u);
    }
    (del.rounds||[]).forEach(r=>{
      const det=el('details');det.appendChild(el('summary',null,'Tur '+r.round+' — '+(r.objections||[]).length+' itiraz'));
      const ul=el('ul');(r.objections||[]).forEach(o=>ul.appendChild(el('li',null,'['+(o.source||'gemini')+'/'+o.severity+'/'+o.status+'] '+(o.reason||'')+(o.adjudication?' → '+o.adjudication:''))));
      det.appendChild(ul);out.appendChild(det);
    });
    if(del.innovations){
      const det=el('details');det.appendChild(el('summary',null,'Qwen innovasyon: ürün / proses / sektör'));
      const inn=del.innovations;[['productIdeas','Ürün'],['processAlternatives','Proses'],['sectorIdeas','Sektör']].forEach(([k,L])=>{
        if(Array.isArray(inn[k])&&inn[k].length){det.appendChild(el('b',null,L));const ul=el('ul');inn[k].forEach(x=>ul.appendChild(el('li',null,(x.title||'')+': '+(x.concept||x.change||x.idea||''))));det.appendChild(ul);}
      });
      out.appendChild(det);
    }
    out.appendChild(el('div','b','Tüm çıktılar Ar-Ge TASLAĞIDIR; laboratuvar/pilot doğrulaması zorunludur.'));
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',build);else build();
})();

