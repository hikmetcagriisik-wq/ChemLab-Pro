'use strict';
(function(root){
 const matches=new Map();
 let lastToken='';
 function token(){return sessionStorage.getItem('chemlab_access_token')||document.getElementById('apiAccessToken')?.value||''}
 function node(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n}
 function line(parent,label,value){if(value)parent.append(node('p',label+' · '+value))}
 function list(parent,arr){if(arr?.length){const ul=node('ul');for(const text of arr)ul.append(node('li',text));parent.append(ul)}}
 function source(item){return 'Belge '+item.source.doc+' / sayfa '+item.source.page+' · tarihsel kayıt; güncel parti/üretim onayı değil.'}
 function detail(parent,title,contents){const d=node('details',undefined,'expertOption');d.append(node('summary',title));contents(d);parent.append(d)}
 function draw(box,data,recipe,stage,basis){
  box.replaceChildren();
  if(!data.configured){box.append(node('p','Özel teknik kütüphane henüz yapılandırılmamış. Mevcut pilot önerileri kullanılabilir.','muted'));return}
  const {references,materials,methods}=data;
  box.append(node('p',references.length+' benzer kayıt · '+materials.length+' hammadde · '+methods.length+' analiz yöntemi','rdSignal'));
  if(!references.length&&!materials.length&&!methods.length){box.append(node('p','Bu hedefle eşleşen şirket kaydı yok. Genel mühendislik önerisi geçerlidir.','muted'));return}
  box.append(node('p','Bu eşleşme faz, ürün türü ve pigment/renk ailesine göre yapılır. Kayıtlar modele gönderilmez ve üretim izni vermez.','muted'));
  const names=(recipe?.rows||[]).map(r=>String(r.name).toLocaleLowerCase('tr'));
  if(recipe&&references.length){
   const comparable=references.map(r=>({r,n:r.ingredients.filter(x=>names.some(y=>y.includes(x.toLocaleLowerCase('tr'))||x.toLocaleLowerCase('tr').includes(y))).length})).sort((a,b)=>b.n-a.n);
   if(comparable[0]?.n)line(box,'Seçili pilot ile benzer bileşen',comparable[0].r.title+' · '+comparable[0].n+'/'+comparable[0].r.ingredients.length+' (bileşen adı eşleşmesi, eşdeğer güç değil)');
   const matched=comparable.find(x=>x.r.status==='table'&&x.n>0);
   if(matched){const absent=matched.r.ingredients.filter(x=>!names.some(y=>y.includes(x.toLocaleLowerCase('tr'))||x.toLocaleLowerCase('tr').includes(y)));if(absent.length)line(box,'Karşılaştırılacak tarihsel girdiler',absent.join(' · ')+' — otomatik ikame değil; işlev ve ticari formu karşılaştır.');}
  }
  if(stage<=2)for(const r of references)detail(box,r.title+' · '+(r.status==='table'?'%100 referans':'teknoloji örneği'),d=>{
    line(d,'Kaynak',source(r));line(d,'Esas',r.basis);line(d,'Bileşenler',r.ingredients.join(' · '));
    if(r.rows){const t=node('table');const h=node('tr');for(const label of ['Girdi','% / 100 kg','Parti kg'])h.append(node('th',label));t.append(h);
      for(const row of r.rows){const tr=node('tr');for(const v of [row.name,row.pct.toLocaleString('tr-TR'),(basis*row.pct/100).toLocaleString('tr-TR',{maximumFractionDigits:4})])tr.append(node('td',v));t.append(tr)}d.append(t);
    }else line(d,'Tartım','Tam yüzdeler veya şarj tutarlılığı doğrulanmadı, sayısal reçete çıkarılmadı.');
    list(d,r.steps);list(d,r.notes);
  });
  if(stage!==2)for(const m of materials)detail(box,m.title+' · '+m.form,d=>{line(d,'Kaynak',source(m));list(d,m.measurements);list(d,m.notes)});
  if(stage>=2||stage===0)for(const m of methods)detail(box,m.title,d=>{line(d,'Kaynak',source(m));list(d,m.steps);list(d,m.notes)});
 }
 async function open(parent,intent,recipe,stage,basis=100){
  const section=node('details',undefined,'expertOption');section.append(node('summary','Şirket teknik hafızası'));const box=node('div');section.append(box);parent.append(section);
  const t=token();
  if(t!==lastToken){matches.clear();lastToken=t}
  if(!t){box.append(node('p','Özel kaynaklar için uygulama erişim anahtarını gir. Çevrimdışı taslaklar ayrı çalışır.','muted'));return}
  const key=JSON.stringify([intent.target,intent.color,intent.pigment,intent.raw,intent.phase,intent.emulsion,intent.form,intent.flavor]);
  box.append(node('p','Benzer teknik kayıtlar aranıyor…','muted'));
  let pending=matches.get(key);
  if(!pending){
   if(matches.size>=16)matches.clear();
   pending=fetch('/api/company-evidence',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+t},body:JSON.stringify({intent}),cache:'no-store',...(typeof AbortSignal.timeout==='function'?{signal:AbortSignal.timeout(12000)}:{})}).then(async r=>{if(!r.ok)throw Error('access');return r.json()}).catch(e=>{matches.delete(key);throw e});
   matches.set(key,pending);
  }
  try{const data=await pending;if(t!==token())return;draw(box,data,recipe,stage,Number(basis)||100);if(data.configured&&(data.references.length||data.materials.length||data.methods.length)){section.querySelector('summary').textContent+=' · '+data.references.length+' reçete/proses'; if(stage===0&&data.references.length)section.open=true;}}
  catch{box.replaceChildren(node('p','Özel arşiv şu an alınamadı; mevcut pilot raporu korunuyor.','muted'))}
 }
 root.ChemCompany={open};
})(globalThis);
