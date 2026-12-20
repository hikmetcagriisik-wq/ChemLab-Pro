(function(){
  if(typeof document==='undefined')return;
  function el(t,c,x){const n=document.createElement(t);if(c)n.className=c;if(x!=null)n.textContent=x;return n;}
  function esc(s){return String(s==null?'':s);}
  function token(){const i=document.getElementById('apiAccessToken');if(i&&i.value.trim())return i.value.trim();try{return localStorage.getItem('chemlab.token')||'';}catch(e){return '';}}
  function build(){
    if(document.getElementById('clai3'))return;
    const w=el('div');w.id='clai3';
    w.innerHTML='<button id="clai3-open">🧪 Üçlü AI</button>'+
      '<div id="clai3-box" hidden><div class="h"><b>Üçlü Deliberasyon (OpenAI+Gemini+Qwen)</b><button id="clai3-x">✕</button></div>'+
      '<textarea id="clai3-q" rows="2">pH 3,2 şeffaf içecek için doğal mor renklendirici, pastörize 85°C</textarea>'+
      '<div class="r"><label>pH<input id="clai3-ph" type="number" step="0.1" value="3.2"></label><label>°C<input id="clai3-t" type="number" value="85"></label><label>renk<select id="clai3-c"><option>mor</option><option>kırmızı</option><option>sarı</option><option>yeşil</option><option>turuncu</option><option>mavi</option><option>pembe</option></select></label></div>'+
      '<button id="clai3-run">▶ Çalıştır</button><div id="clai3-out"></div></div>';
    document.body.appendChild(w);
    const st=el('style');st.textContent='#clai3{position:fixed;right:12px;bottom:12px;z-index:99999;font:13px/1.45 system-ui,sans-serif;color:#123}#clai3-open{border:0;border-radius:24px;padding:10px 16px;background:#0b5;color:#fff;font-weight:700;box-shadow:0 2px 10px rgba(0,0,0,.3);cursor:pointer}#clai3-box{width:min(440px,94vw);max-height:80vh;overflow:auto;background:#fff;border:1px solid #cde;border-radius:12px;box-shadow:0 6px 24px rgba(0,0,0,.25);padding:10px;margin-bottom:8px}#clai3 .h{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px}#clai3-x{border:0;background:none;font-size:15px;cursor:pointer}#clai3 textarea,#clai3 input,#clai3 select{width:100%;box-sizing:border-box;padding:6px;margin:3px 0}#clai3 .r{display:flex;gap:6px}#clai3 .r label{flex:1;font-size:11px}#clai3-run{padding:8px 12px;border-radius:8px;border:1px solid #0b5;background:#0b5;color:#fff;cursor:pointer}#clai3 .ok{background:#e8f5e9;border:1px solid #b7dfb9;border-radius:8px;padding:6px;margin:6px 0}#clai3 .err{background:#fdecea;border:1px solid #f5c6c0;border-radius:8px;padding:6px;margin:6px 0}#clai3 .b{display:inline-block;font-size:11px;border-radius:6px;padding:1px 6px;margin:1px;background:#eef}#clai3 table{border-collapse:collapse;width:100%;font-size:12px}#clai3 td,#clai3 th{border:1px solid #dde;padding:3px 5px;text-align:left}#clai3 details{margin:4px 0}#clai3 summary{cursor:pointer;color:#06c}';
    document.head.appendChild(st);
    document.getElementById('clai3-open').onclick=()=>{const b=document.getElementById('clai3-box');b.hidden=!b.hidden;};
    document.getElementById('clai3-x').onclick=()=>{document.getElementById('clai3-box').hidden=true;};
    document.getElementById('clai3-run').onclick=run;
  }
  async function run(){
    const out=document.getElementById('clai3-out');out.innerHTML='Çalışıyor… (üçlü deliberasyon)';
    const body={question:document.getElementById('clai3-q').value,mode:'deliberation_panel',strategy:'deliberation',context:{parameters:{ph:+document.getElementById('clai3-ph').value,temp:+document.getElementById('clai3-t').value,color:document.getElementById('clai3-c').value,phase:'su',batchKg:1}}};
    const tk=token();
    try{
      const r=await fetch('/api/deliberate',{method:'POST',headers:{'content-type':'application/json',...(tk?{authorization:'Bearer '+tk}:{})},body:JSON.stringify(body)});
      const d=await r.json().catch(()=>({}));
      if(!r.ok||!d.ok){out.innerHTML='';out.appendChild(el('div','err','Hata ('+r.status+'): '+(d.error||'bilinmeyen')));return;}
      render(d,out);
    }catch(e){out.innerHTML='';out.appendChild(el('div','err','Ağ hatası: '+e.message));}
  }
  function render(d,out){
    out.innerHTML='';
    const del=d.deliberation||{};const j=del.joint||{};
    out.appendChild(el('div',j.recommended?'ok':'err',j.decision||''));
    const v=el('div');const votes=del.votes||{};['gemini','qwen','motor'].forEach(k=>v.appendChild(el('span','b',k+': '+(votes[k]||'—'))));v.appendChild(el('span','b','uzlaşma: '+(j.consensusLevel||'—')));out.appendChild(v);
    if(d.productRecipe&&Array.isArray(d.productRecipe.rows)){
      out.appendChild(el('b',null,'Önerilen reçete: '+(d.productRecipe.title||'')));
      const t=el('table');t.innerHTML='<tr><th>Hammadde</th><th>%</th></tr>';
      d.productRecipe.rows.forEach(r=>{const tr=el('tr');tr.appendChild(el('td',null,r.name));tr.appendChild(el('td',null,String(r.pct)));t.appendChild(tr);});
      out.appendChild(t);
    }
    if(Array.isArray(d.alternatives)&&d.alternatives.length){
      const det=el('details');det.appendChild(el('summary',null,'Alternatifler ('+d.alternatives.length+')'));
      d.alternatives.forEach(a=>{det.appendChild(el('div',null,'• '+(a.title||'')+' — '+(a.approach||a.reason||'')));});
      out.appendChild(det);
    }
    if(Array.isArray(del.unresolved)&&del.unresolved.length){
      const u=el('div','err');u.appendChild(el('b',null,'Çözülmemiş çelişkiler (gizlenmez):'));
      const ul=el('ul');del.unresolved.forEach(x=>ul.appendChild(el('li',null,'['+(x.source||'')+'] '+(x.msg||x.reason||''))));u.appendChild(ul);out.appendChild(u);
    }
    (del.rounds||[]).forEach(r=>{
      const det=el('details');det.appendChild(el('summary',null,'Tur '+r.round+' — '+(r.objections||[]).length+' itiraz'));
      const ul=el('ul');(r.objections||[]).forEach(o=>ul.appendChild(el('li',null,'['+o.source+'/'+o.severity+'/'+o.status+'] '+(o.reason||'')+(o.adjudication?' → '+o.adjudication:''))));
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
