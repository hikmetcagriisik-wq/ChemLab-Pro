'use strict';
(function(root){
 // Private values are intentionally confined to the authorized, in-memory panel.
 // No storage, model submission, public recipe persistence or production transfer.
 const number=v=>typeof v==='number'?v:typeof v==='string'&&v.trim()!==''?Number(v.replace(',','.')):NaN;
 const canonical=v=>String(v??'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/ı/g,'i').replace(/\s+/g,' ').trim();
 const round=v=>Math.round((v+Number.EPSILON)*1e8)/1e8;
 const balanced=rows=>Array.isArray(rows)&&rows.length>=2&&rows.length<=30&&rows.every(r=>typeof r?.name==='string'&&r.name.trim()&&Number.isFinite(r.pct)&&r.pct>0&&r.pct<=100)&&Math.abs(rows.reduce((a,r)=>a+r.pct,0)-100)<.00001;
 function scale(rows,kg){
  const mass=number(kg);if(!balanced(rows)||!Number.isFinite(mass)||mass<=0||mass>50000)return null;
  return rows.map(r=>({name:r.name,pct:r.pct,kg:round(r.pct*mass/100)}));
 }
 function phaseOf(recipe){
  if(!recipe)return '';
  if(recipe.kind==='spray_feed')return 'powder';
  if(recipe.targetForm==='dispersion')return 'dispersion';
  return ['water','oil','o_w','w_o','powder','dry_blend','dispersion'].includes(recipe.targetPhase)?recipe.targetPhase:'';
 }
 function compare(reference,recipe){
  const a=reference?.rows,b=recipe?.rows;
  if(!recipe||!reference)return null;
  const phase=phaseOf(recipe),phaseMatch=!!phase&&reference.phases?.includes(phase);
  const unique=rows=>Array.isArray(rows)&&new Set(rows.map(r=>canonical(r.name))).size===rows.length;
  const ri=(reference.ingredients||[]).map(canonical),pi=(b||[]).map(r=>canonical(r.name));
  const overlap=ri.filter(k=>pi.includes(k)).length;
  const base={phaseMatch,overlap,referenceCount:ri.length,rows:[],exact:false};
  if(!phaseMatch||reference.status!=='table'||!balanced(a)||!balanced(b)||!unique(a)||!unique(b))return base;
  const mapA=new Map(a.map(r=>[canonical(r.name),r])),mapB=new Map(b.map(r=>[canonical(r.name),r]));
  const keys=[...new Set([...mapA.keys(),...mapB.keys()])];
  base.rows=keys.map(k=>{const x=mapA.get(k),y=mapB.get(k);return {name:(x||y).name,reference:x?.pct??null,pilot:y?.pct??null,delta:x&&y?round(y.pct-x.pct):null}});
  base.exact=base.rows.every(r=>r.delta!==null);return base;
 }
 const carrier=name=>/^(?:ro su|su|water|arıtılmış su|aritilmis su|ayçiçek yağı|aycicek yagi|sunflower oil|mct|mct yagi|gliserin|glycerin|maltodekstrin|maltodextrin)(?:\s+de\s*\d+(?:[-–]\d+)?)?$/.test(canonical(name));
 const restricted=name=>/asit|acid|koruyucu|preserv|benzo|sorbat|emulg|emuls|\be\s*\d|antioks|antiox|solvent|etanol|ethanol|sodyum|sodium|potasyum|potassium|polysorb|pgpr|tocopherol|tokoferol|lecithin|lesitin|silika|silica|wax|mum/.test(canonical(name));
 function vary(reference,changeIndex,carrierIndex,relative,target){
  // Deliberately limited to a small paired screening change; no automatic additive substitution.
  const rows=reference?.rows,delta=number(relative);
  if(reference?.status!=='table'||!balanced(rows)||target==='extraction'||!Number.isInteger(changeIndex)||!Number.isInteger(carrierIndex)||changeIndex===carrierIndex||!rows[changeIndex]||!rows[carrierIndex]||!carrier(rows[carrierIndex].name)||carrier(rows[changeIndex].name)||restricted(rows[changeIndex].name)||!Number.isFinite(delta)||Math.abs(delta)>20||delta===0)return null;
  const change=round(rows[changeIndex].pct*delta/100),shifted=rows.map((r,n)=>({name:r.name,pct:round(r.pct+(n===changeIndex?change:n===carrierIndex?-change:0))}));
  return balanced(shifted)?shifted:null;
 }
 function screening(reference,target){
  if(reference?.status!=='table'||!balanced(reference.rows)||target!=='colorant'||reference.phases?.length!==1||!['water','oil','dry_blend','powder','dispersion'].includes(reference.phases[0]))return null;
  const pigment=/antosiyan|anthocyan|black carrot|siyah havuc|betanin|red beet|pancar|spirulina|fikosiyan|phycocyan|safflower|aspir|klorofil|chlorophyll|karoten|carotene|lutein|kurkumin|curcumin|paprika|biksin|bixin|norbiksin|norbixin|karmin|carmine|hibiskus|hibiscus/;
  const indexes=reference.rows.map((r,i)=>({r,i})),p=indexes.filter(({r})=>pigment.test(canonical(r.name))&&!restricted(r.name)),c=indexes.filter(({r})=>carrier(r.name));
  // One pigment and one clearly named carrier; no guessed ratio in mixtures or emulsions.
  if(p.length!==1||c.length!==1)return null;
  const down=vary(reference,p[0].i,c[0].i,-10,target),up=vary(reference,p[0].i,c[0].i,10,target);
  return down&&up?{pigment:p[0].r.name,carrier:c[0].r.name,down,up}:null;
 }
 function hybrid(ref,f,target,weight=0.5){
  if(![0.25,0.5,0.75].includes(weight))return null;
  const c=compare(ref,f);
  if(!c?.exact||!c.phaseMatch||f.phaseCheck?.ok===false||!f.complete||!f.balanced||!['seasoning','glaze','sauce','colorant'].includes(target)||f.kind==='spray_feed'||f.column)return null;
  const candidates=c.rows.filter(r=>carrier(r.name));
  if(candidates.length!==1)return null;
  const base=candidates[0];
  const changes=c.rows.filter(r=>r!==base&&r.delta!==0);
  if(!changes.length||changes.some(r=>restricted(r.name)||Math.abs(r.delta)>r.reference*.4))return null;
  const rows=c.rows.map(r=>({name:r.name,pct:round(r.reference*(1-weight)+r.pilot*weight)}));
  return balanced(rows)?{...ref,id:'hybrid-'+ref.id+'-'+weight,title:'Hibrit pilot · %'+(100*weight)+' pilot · '+ref.title+' / '+f.title,rows,notes:['Aynı bileşenler ve faz için arşiv %'+(100-100*weight)+' ve pilot %'+(100*weight)+' ağırlıklı hesap. Ticari form, lot, ekipman ve doz sınırlarını kontrol et. Kaynak prosesini yeniden doğrula.',...ref.notes]}:null;
 }
 const engine={hybrid,canonical,balanced,scale,phaseOf,compare,carrier,restricted,vary,screening};
 if(typeof module==='object'&&module.exports){module.exports=engine;return;}
 let sessions=new WeakMap(),lastToken='',matches=new Map(),visible=new Set();
 function token(){return sessionStorage.getItem('chemlab_access_token')||document.getElementById('apiAccessToken')?.value||''}
 function node(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n}
 function line(parent,label,value){if(value!==undefined&&value!==null&&value!=='')parent.append(node('p',label+' · '+value))}
 function list(parent,arr){if(arr?.length){const ul=node('ul');for(const text of arr)ul.append(node('li',text));parent.append(ul)}}
 function source(item){return 'Belge '+item.source.doc+' / sayfa '+item.source.page+' · tarihsel kayıt; güncel parti/üretim onayı değil.'}
 function detail(parent,title,contents){const d=node('details',undefined,'expertOption');d.append(node('summary',title));contents(d);parent.append(d);return d}
 function button(text,action){const b=node('button',text,'btn');b.type='button';b.onclick=action;return b}
 function fmt(x){return x===null?'—':x.toLocaleString('tr-TR',{maximumFractionDigits:6})}
 function table(parent,headers,rows){
  const wrap=node('div');wrap.style.overflowX='auto';const t=node('table'),head=node('thead'),h=node('tr'),body=node('tbody');
  for(const label of headers)h.append(node('th',label));head.append(h);t.append(head);
  for(const values of rows){const tr=node('tr');for(const v of values)tr.append(node('td',String(v)));body.append(tr)}t.append(body);wrap.append(t);parent.append(wrap);
 }
 function resetIfTokenChanged(){
  const t=token();if(t!==lastToken){lastToken=t;matches.clear();sessions=new WeakMap();for(const el of visible)if(el.isConnected)el.replaceChildren(node('p','Erişim değişti. Aşamayı yeniden aç.','muted'));visible.clear()}return t;
 }
 // Clear a visible private record when the user changes the session credential.
 document.addEventListener('change',e=>{if(e.target?.id==='apiAccessToken')resetIfTokenChanged()});
 document.addEventListener('click',e=>{if(e.target?.closest('button')&&visible.size)queueMicrotask(resetIfTokenChanged)});
 function archiveTrial(box,ref,data,state,recipe,stage,intent,refresh){
  box.append(node('h3',ref.id.startsWith('hybrid-')?'Hibrit deneme · '+ref.title:'Arşivden seçili pilot'));
  line(box,'Referans',ref.title);line(box,'Teknoloji',(ref.phases||[]).join(' / '));line(box,'Kaynak',source(ref));
  box.append(node('p','Ayrı özel çalışma · AI reçetesi, denetim sonucu ve kayıtlı projeler değiştirilmez. Tüm değerler laboratuvar/pilot doğrulaması gerektirir.','callout callout-warn'));
  const change=button('Arşiv pilotunu bırak',()=>{delete state.refId;delete state.variant;refresh()});box.append(change);
  const rows=ref.rows;
  if(stage===0){line(box,'Karar','Bu referans, teknik hafıza içinden seçildi; aşağıdaki normal adaylarla ayrı karşılaştırılır.');}
  if(stage<=1){
   const label=node('label','Deneme giriş partisi (kg)');const mass=node('input');mass.type='number';mass.min='0.001';mass.max='50000';mass.step='any';mass.value=String(state.mass);label.append(mass);box.append(label);
   const output=node('div');box.append(output);
   function show(){
    output.replaceChildren();const original=scale(rows,state.mass);
    if(!original){output.append(node('p','Geçerli pozitif giriş miktarı gir.','muted'));return}
    table(output,[ref.id.startsWith('hybrid-')?'Hibrit girdi':'Tarihsel girdi','%','kg'],original.map(r=>[r.name,fmt(r.pct),fmt(r.kg)]));line(output,'Toplam giriş',fmt(number(state.mass))+' kg (çıktı veya gerçek verim değil)');
    const screen=screening(ref,intent.target);
    if(screen){detail(output,'Önerilen üç noktalı pilot tarama',d=>{
     line(d,'Girdi',screen.pigment);line(d,'Denge',screen.carrier);
     table(d,['Deneme girdisi','−%10 kg','Referans kg','+%10 kg'],original.map((r,i)=>[r.name,fmt(scale(screen.down,state.mass)[i].kg),fmt(r.kg),fmt(scale(screen.up,state.mass)[i].kg)]));
     line(d,'Amaç','Renk gücü ve ton eğrisini aynı matriste ölç. Üç giriş de aynı toplam kütlede, bütün diğer girdiler sabit. Optimum doz, ΔE ve gerçek stabilite ölçümle belirlenir.');
    });}
    if(state.variant){const v=scale(state.variant,state.mass);
     if(v){output.append(node('h4','Ayrı deneme varyantı'));table(output,['Girdi','Yeni %','Yeni kg','Fark (kg)'],v.map((r,i)=>[r.name,fmt(r.pct),fmt(r.kg),fmt(round(r.kg-original[i].kg))]));}}
   }
   mass.oninput=()=>{state.mass=mass.value;show()};show();
   const c=compare(ref,recipe);if(c&&c.phaseMatch&&c.rows.length)detail(box,'Seçili pilotla yüzde farkı',d=>{
    table(d,['Aynı ad / formu doğrula','Arşiv %','Pilot %','Fark (puan)'],c.rows.map(r=>[r.name,fmt(r.reference),fmt(r.pilot),fmt(r.delta)]));
    line(d,'Kural','Ad eşleşmesi ticari form, saflık, CU veya aktif madde eşdeğerliği değildir. Farklı adlara dozaj farkı hesaplanmaz.');
   });
   if(stage===1&&intent.target!=='extraction'&&rows.some(r=>carrier(r.name))&&rows.some(r=>!carrier(r.name))){
    detail(box,'Tek bileşen için kontrollü A/B denemesi',d=>{
     line(d,'Esas','Bir girdiyi en fazla ±%20 göreli değiştir; farkı açıkça seçilen ana taşıyıcı ile dengele. Renk, güvenlik ve mevzuat uygunluğu otomatik doğrulanmaz. Kritik katkı, koruyucu veya asit hedeflerini bu yöntemle değiştirme.');
     const target=node('select'),balance=node('select'),percent=node('input'),status=node('p');
     const a=node('label','Değişecek girdi'),b=node('label','Denge taşıyıcısı'),c=node('label','Göreli değişim (%)');
     target.add(new Option('Girdi seç',''));balance.add(new Option('Taşıyıcı seç',''));
     rows.forEach((r,i)=>{if(carrier(r.name))balance.add(new Option(r.name,String(i)));else if(!restricted(r.name))target.add(new Option(r.name,String(i)))});
     percent.type='number';percent.min='-20';percent.max='20';percent.step='any';percent.value='10';a.append(target);b.append(balance);c.append(percent);d.append(a,b,c);
     d.append(button('Dengeli denemeyi hesapla',()=>{
      const v=target.value!==''&&balance.value!==''?vary(ref,Number(target.value),Number(balance.value),percent.value,intent.target):null;
      if(!v){status.textContent='Geçersiz seçim veya yetersiz taşıyıcı; değişiklik yapılmadı.';return}
      state.variant=v;status.textContent='Deneme hesaplandı. Tarihsel reçete değişmedi.';show()
     }),button('Varyantı kaldır',()=>{delete state.variant;status.textContent='Tarihsel giriş reçetesi korunuyor.';show()}),status);
    })
   }
  }
  if(stage===1)detail(box,'Tarihsel proses ve doğrulama notları',d=>{list(d,ref.steps);list(d,ref.notes);for(const m of data.methods)detail(d,m.title,e=>{line(e,'Kaynak',source(m));list(e,m.steps);list(e,m.notes)});});
  if(stage===2){line(box,'Proses','Tarihsel işlem sırası, seçili özel referans');list(box,ref.steps);list(box,ref.notes);if(state.variant)line(box,'Varyant','A/B değişiminden sonra faz, viskozite, karışım, ısı ve stabiliteyi yeniden doğrula.');}
  if(stage===3){line(box,'Kontrol','Referans kimliği ve ticari form, COA metodu, pH/ısı/ışık, renk ve fiziksel stabilite; gerçek uygulamada karşılaştırmalı deneme.');for(const m of data.methods)detail(box,m.title,d=>{line(d,'Kaynak',source(m));list(d,m.steps);list(d,m.notes)});}
 }
 function draw(box,data,recipe,stage,basis,state,intent,candidates){
  box.replaceChildren();
  if(!data.configured){box.append(node('p','Özel teknik kütüphane henüz yapılandırılmamış. Mevcut pilot önerileri kullanılabilir.','muted'));return}
  const {materials,methods}=data;
  const references=[...data.references];
  if(data.pages?.length)detail(box,'PDF sayfa dizini · doğrulanmamış tarama',p=>{
   line(p,'Kapsam',data.coverage+' · Yalnız kelime eşleşmesi. Oran ve COA için asıl sayfayı kontrol et.');
   list(p,data.pages.map(x=>x.doc+' / '+x.page+' · '+x.tags.join(', ')));
  });
  box.append(node('p',references.length+' benzer kayıt · '+materials.length+' hammadde · '+methods.length+' analiz yöntemi','rdSignal'));
  if(!references.length&&!materials.length&&!methods.length){box.append(node('p','Bu hedefle eşleşen şirket kaydı yok. Genel mühendislik önerisi geçerlidir.','muted'));return}
  box.append(node('p','Eşleşme faz, ürün türü ve pigment/renk ailesine göre yapılır. Özel veriler modele gönderilmez.','muted'));
  const refresh=()=>draw(box,data,recipe,stage,basis,state,intent,candidates);
  const choose=r=>{state.refId=r.id;state.mass=basis;delete state.variant;refresh();box.scrollIntoView({block:'start',behavior:'smooth'})};
  if(stage<=1&&recipe?.complete){
   const h=references.map(r=>hybrid(r,recipe,intent.target)).find(Boolean);
   if(h){
    line(box,'Hibrit seçenek','Arşive yakın, eşit veya yeni pilota yakın oranları karşılaştır. Aynı adlı girdilerin ticari formunu doğrula. Bağımsız denetim yok.');
    for(const weight of [0.25,0.5,0.75]){
     const candidate=references.map(r=>hybrid(r,recipe,intent.target,weight)).find(x=>x&&x.id.slice(0,x.id.lastIndexOf('-'))===h.id.slice(0,h.id.lastIndexOf('-')));
     if(candidate)box.append(button('%'+(100-100*weight)+' arşiv · %'+(100*weight)+' pilot',()=>{state.hybrid=candidate;choose(candidate)}));
    }
   }else if(references.length)line(box,'Hibrit hesap','Otomatik harman için faz, bileşen, doz farkı veya kayıt kapsamı uygun değil. Arşiv ayrı incelenebilir.');
  }
  if(state.hybrid&&state.refId===state.hybrid.id)references.unshift(state.hybrid);
  const active=references.find(r=>r.id===state.refId&&r.status==='table'&&balanced(r.rows));
  if(active)archiveTrial(box,active,data,state,recipe,stage,intent,refresh);
  else if(stage<=1){const first=references.find(r=>r.status==='table'&&balanced(r.rows)&&(compare(r,recipe)?.phaseMatch||!recipe));if(first){line(box,'Doğrudan incelenebilen arşiv referansı',first.title);box.append(button('Arşiv reçetesiyle ayrı pilot aç',()=>choose(first)));}}
  if(stage===0&&references.length&&candidates?.length){
   detail(box,'Adayları teknik hafıza ile karşılaştır',d=>{
    const ranked=candidates.map(candidate=>{
     const a=references.map(ref=>({ref,comparison:compare(ref,candidate)})).filter(x=>x.comparison?.phaseMatch).sort((a,b)=>b.comparison.overlap-a.comparison.overlap);
     return [candidate.title||'Pilot',a.length?String(a.length):'0',a[0]?.comparison.overlap?String(a[0].comparison.overlap)+' / '+a[0].comparison.referenceCount:'—'];
    });table(d,['Pilot','Aynı teknoloji kayıtları','En iyi aynı ad eşleşmesi'],ranked);line(d,'Yorum','Ölçülmüş performans veya mevzuat uygunluğu sıralaması değildir; mevcut teknik sıralama korunur.');
   })
  }
  if(recipe&&references.length&&!active){
   const best=references.map(r=>({r,c:compare(r,recipe)})).filter(x=>x.c?.phaseMatch&&x.c.overlap>0).sort((a,b)=>b.c.overlap-a.c.overlap)[0];
   if(best)line(box,'Seçili pilot ile benzer bileşen',best.r.title+' · '+best.c.overlap+'/'+best.c.referenceCount+' (ad eşleşmesi, eşdeğer güç değil)');
  }
  if(stage<=2)for(const r of references)detail(box,r.title+' · '+(r.status==='table'?'%100 referans':'teknoloji örneği'),d=>{
    line(d,'Kaynak',source(r));line(d,'Esas',r.basis);line(d,'Bileşenler',r.ingredients.join(' · '));
    if(r.status==='table'&&balanced(r.rows)){
      const scaled=scale(r.rows,basis);if(scaled)table(d,['Girdi','% / 100 kg','Parti kg'],scaled.map(row=>[row.name,fmt(row.pct),fmt(row.kg)]));
      d.append(button('Bu referansı ayrı pilot olarak aç',()=>choose(r)));
    }else line(d,'Tartım','Tam yüzdeler veya şarj tutarlılığı doğrulanmadı; sayısal reçete çıkarılmadı.');
    list(d,r.steps);list(d,r.notes);
  });
  if(stage!==2)for(const m of materials)detail(box,m.title+' · '+m.form,d=>{line(d,'Kaynak',source(m));list(d,m.measurements);list(d,m.notes)});
  if(!active&&(stage>=2||stage===0))for(const m of methods)detail(box,m.title,d=>{line(d,'Kaynak',source(m));list(d,m.steps);list(d,m.notes)});
 }
 async function open(parent,intent,recipe,stage,basis=100,project,candidates=[],eligible=false){
  root.mountDeviceArchive?.(parent,recipe,candidates);
  const section=node('details',undefined,'expertOption');section.setAttribute?.('data-memory','');section.append(node('summary','Şirket teknik hafızası'));const box=node('div');section.append(box);parent.append(section);
  const t=resetIfTokenChanged();
  if(!t){box.append(node('p','Özel kaynaklar için uygulama erişim anahtarını gir. Çevrimdışı taslaklar ayrı çalışır.','muted'));return}
  for(const el of visible)if(!el.isConnected)visible.delete(el);visible.add(box);
  const key=JSON.stringify([intent.target,intent.color,intent.pigment,intent.raw,intent.phase,intent.emulsion,intent.form,intent.flavor]);
  const state=project&&typeof project==='object'?(sessions.get(project)||{}):{};
  if(project&&typeof project==='object')sessions.set(project,state);
  box.append(node('p','Benzer teknik kayıtlar aranıyor…','muted'));
  let pending=matches.get(key);
  if(!pending){
   if(matches.size>=16)matches.clear();
   pending=fetch('/api/company-evidence',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+t},body:JSON.stringify({intent}),cache:'no-store',...(typeof AbortSignal.timeout==='function'?{signal:AbortSignal.timeout(12000)}:{})}).then(async r=>{if(!r.ok)throw Error('access');return r.json()}).catch(e=>{matches.delete(key);throw e});
   matches.set(key,pending);
  }
  try{const data=await pending;if(t!==token()||!box.isConnected)return;draw(box,data,eligible?recipe:recipe&&{...recipe,complete:false},stage,Number(basis)||100,state,intent,candidates);
   if(data.configured&&(data.references.length||data.materials.length||data.methods.length)){section.querySelector('summary').textContent+=' · '+data.references.length+' reçete/proses';if(state.refId||stage===0&&data.references.length)section.open=true;}}
  catch{if(t===token())box.replaceChildren(node('p','Özel arşiv şu an alınamadı; mevcut pilot raporu korunuyor.','muted'))}
 }
 root.ChemCompany={open};
})(globalThis);
