/* Danış ekranında “geliştirme ve kaynak” bölümü ve E numarası bilgi kartları. */
(function(root){
 'use strict';
 const I=root.ChemInnovation,A=root.ChemAdditives;
 const make=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
 const button=(text,run,cls='btn btn-secondary')=>{const b=make('button',text,cls);b.type='button';b.onclick=run;return b};
 const list=(items,tag='ul')=>{const l=make(tag);for(const x of items.filter(Boolean))l.append(make('li',x));return l};
 const link=(text,url)=>{const a=make('a',text);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a};
 const para=(head,text)=>{const p=make('p');p.append(make('b',head+': '),text);return p};

 /* ---------- open literature ---------- */
 const NOTE='Aramaya cümleniz değil, yalnız bu İngilizce sözcükler gönderilir. Özetler İngilizcedir ve tam metinler okunmadı; bir sonucu uygulamadan önce makalenin koşullarını kontrol edin.';
 function linkRow(links){const r=make('p',null,'deskLinks');for(const [name,url] of links)r.append(link(name,url));return r}
 function papers(box,x){
  box.replaceChildren();
  if(x.terms?.length)box.append(make('p','Aranan sözcükler: '+x.terms.join(', ')+'. '+NOTE,'deskNote'));
  if(!x.ok){box.append(make('p',x.error||'Arama yapılamadı.','deskNote'));if(x.links?.length)box.append(linkRow(x.links));return}
  const show=(title,rows,extra)=>{if(!rows.length)return;box.append(make('h5',title));const u=make('ul',null,'deskPapers');
   for(const p of rows){const li=make('li');li.append(link(p.title+(p.year?' ('+p.year+')':''),p.url));if(extra)li.append(make('small',' · '+extra(p)));if(p.abstract){const d=make('details');d.append(make('summary','Özeti göster'),make('p',p.abstract));li.append(d)}u.append(li)}box.append(u)};
  show('Makaleler',(x.articles||[]).filter(p=>!p.general));show('Yöntemle ilgili genel makaleler (bu ham maddeye özel değil)',(x.articles||[]).filter(p=>p.general));show('Patent kayıtları (eski olabilir)',x.patents||[],p=>p.number);
  if(!x.articles?.length&&!x.patents?.length)box.append(make('p','Bu sözcüklerle açık dizinlerde kayıt çıkmadı. Aşağıdaki bağlantılarda sözcükleri değiştirerek arayabilirsiniz.','deskNote'));
  box.append(make('p','Başka yerde de arayın:','deskNote'),linkRow(x.links||[]));
 }
 async function search(body){
  const r=await fetch('/api/library/search',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store'});
  if(r.status===429)return {ok:false,error:'Çok sık arama yaptınız. Birkaç dakika sonra yeniden deneyin.',links:[]};
  const x=await r.json().catch(()=>null);if(!x||typeof x.ok!=='boolean')return {ok:false,error:'Arama yanıtı okunamadı.',links:[]};
  return x;
 }
 function finder(host,label,body,terms){
  const row=make('div',null,'deskRow'),box=make('div',null,'deskFound');box.setAttribute('role','status');
  const b=button(label,async()=>{b.disabled=true;box.replaceChildren(make('p','Açık dizinlerde aranıyor…','deskNote'));
   try{papers(box,await search(body))}catch{papers(box,{ok:false,terms,error:'İnternet bağlantısı yok ya da sunucu yanıt vermiyor. Aşağıdaki bağlantılar internet gelince açılır.',links:I.links(terms||[])})}
   b.disabled=false;b.textContent='Yeniden ara'});
  row.append(b);host.append(row,box);
 }

 /* ---------- development ideas ---------- */
 function ideaCard(x,text,family){
  const d=make('details',null,'deskIdea'),s=make('summary'),b=make('div');d.dataset.idea=x.id;
  s.append(make('b',x.title),make('span',I.LEVELS[x.level]+' · '+I.COSTS[x.cost]));d.append(s,b);
  d.addEventListener('toggle',()=>{if(!d.open||b.childElementCount)return;
   b.append(make('p',x.what),para('Kazancı',x.gain),make('p','1 kg deneme planı:'),list(x.trial,'ol'),para('Ne ölçülecek',x.measure),para('Gereken ekipman',x.gear),para('Dikkat',x.caution));
   finder(b,'Bu konuda makale ve patent ara',{idea:x.id,family:family||undefined,text},I.termsFor(x.id,family,text));
  });
  return d;
 }
 function render(host,{text}){
  const plan=I.plan(text),family=plan.families.length===1?plan.families[0]:plan.families.find(f=>I.subjects(text).length&&I.family(f))||null;
  host.replaceChildren();
  host.append(make('p','Yeni yöntem, cihaz, proses ve ürün fikirleri. Her biri genel teknik bilgiye dayanan bir deneme planıdır; laboratuvar sonucu veya garanti değildir.','deskNote'));
  host.append(make('h4','Önce bunlara bakın'));
  for(const x of plan.top){const c=ideaCard(x,text,family);c.classList.add('deskTop');host.append(c)}
  const shown=new Set(plan.top.map(x=>x.id));
  for(const g of plan.groups){const items=g.items.filter(x=>!shown.has(x.id));if(!items.length)continue;host.append(make('h4',g.name));for(const x of items){shown.add(x.id);host.append(ideaCard(x,text,family))}}
  const rest=I.ideas({text,families:plan.families}).filter(x=>!shown.has(x.id));
  if(rest.length){const box=make('div'),b=button('Diğer '+rest.length+' fikri de göster',()=>{for(const [id,name] of I.AREAS){const items=rest.filter(x=>x.area===id);if(!items.length)continue;box.append(make('h4',name));for(const x of items)box.append(ideaCard(x,text,family))}b.remove()},'btn');const row=make('div',null,'deskRow');row.append(b);host.append(row,box)}
  host.append(make('h4','Bilimsel kaynak arayın'));
  const terms=plan.terms.length?plan.terms.slice(0,3):plan.families.slice(0,1).map(f=>I.family(f).term);
  if(terms.length)finder(host,'İsteğimle ilgili makaleleri ara',{text,family:family||undefined},terms);
  else host.append(make('p','Ham madde veya işlem adı yazarsanız (ör. “siyah havuç ısı”, “spirulina kurutma”) doğrudan makale araması açılır.','deskNote'));
  return {ids:plan.top.concat(plan.groups.flatMap(g=>g.items)).map(x=>x.id).filter((x,i,a)=>a.indexOf(x)===i).slice(0,8),families:plan.families.slice(0,4),terms:terms.slice(0,3),count:shown.size,names:plan.familyNames};
 }

 /* ---------- additive (E number) cards ---------- */
 let data=null,loading=null;
 const load=()=>data?Promise.resolve(data):loading||=fetch('/eu-additives.json').then(r=>{if(!r.ok)throw Error('liste');return r.json()}).then(x=>(data=x),e=>{loading=null;throw e});
 function usage(box,code,categories){
  const rows=A.uses(data,code,categories);
  for(const u of rows){box.append(make('h5',u.name+' · AB gıda kategorisi '+u.category));
   if(!u.rows.length){box.append(make('p','Bu kategoride listede satır yok: bu üründe izinli görünmüyor. Resmî veri tabanından doğrulayın.','deskNote'));continue}
   box.append(list(u.rows.map(r=>A.limitText(r)+(r.via?' · '+r.via:'')+(r.comment?' · Koşul: '+r.comment:'')+(r.note?' · Not: '+r.note:''))));}
 }
 // app: a product id of this app; without it the person picks one.
 function additive(host,{codes,app}){
  const wrap=make('div',null,'deskAdditives');host.append(wrap);wrap.append(make('p','E numarası bilgisi yükleniyor…','deskNote'));
  load().then(()=>{wrap.replaceChildren();
   for(const code of codes){const i=A.info(data,code);if(!i)continue;const card=make('section',null,'deskAdditive');card.dataset.code=i.code;
    card.append(make('h4',i.code+(i.name?' · '+i.name:'')));
    if(!i.known){card.append(make('p','Bu kod AB gıda katkısı listesinde yok. Yazımını kontrol edin.','deskNote'));wrap.append(card);continue}
    card.append(make('p',i.klass+(i.english?' · resmî adı: '+i.english:'')));
    const mine=(root.CLCatalog?.items||[]).filter(x=>x.code===i.code).slice(0,2);
    for(const x of mine){card.append(para(x.name,x.role));if(x.watch)card.append(para('Dikkat',x.watch))}
    if(i.note)card.append(make('p',i.note,'deskVerdictText'));
    if(i.listed){
     const out=make('div'),pick=make('select'),label=make('label','Hangi üründe? '),apps=Object.keys(A.APP_CATEGORIES),M=root.CLMentor;
     const first=make('option','Ürün seçin');first.value='';pick.append(first);
     for(const id of apps){const o=make('option',M?.APPS.find(x=>x.id===id)?.name||id);o.value=id;pick.append(o)}
     const draw=()=>{out.replaceChildren();if(pick.value)usage(out,code,A.APP_CATEGORIES[pick.value])};pick.onchange=draw;label.append(pick);
     card.append(make('p','AB listesinde '+A.categoryCount(data,code)+' gıda kategorisinde koşulu var.'),label,out);
     if(app&&A.APP_CATEGORIES[app]){pick.value=app;draw()}
    }
    wrap.append(card);
   }
   wrap.append(make('p','Kaynak: Avrupa Komisyonu gıda katkısı veri tabanı (AB 1333/2008 Ek II), '+data.retrieved.split('-').reverse().join('.')+' tarihinde alındı; son işlenen mevzuat '+data.latestAct.split('-').reverse().join('.')+'. Sık geçen koşullar Türkçedir, kalanlar resmî İngilizce metindir. Renk veya aroma preparatının içindeki taşıyıcı ve koruyucu için Ek III’e de bakılır. Türk Gıda Kodeksi’ni ayrıca kontrol edin.','deskNote'),linkRow([['Resmî veri tabanını aç','https://ec.europa.eu/food/food-feed-portal/screen/food-additives/search']]));
  }).catch(()=>wrap.replaceChildren(make('p','E numarası listesi açılamadı. İnternet bağlantısını kontrol edip yeniden deneyin.','deskNote')));
 }
 root.ChemDevelop={render,additive,search,load};
})(window);
