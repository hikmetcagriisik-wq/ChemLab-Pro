'use strict';
// Screen for the local mentor. Everything is computed on the device. A model is contacted only
// after a click, with the anonymous summary shown next to the button.
(function(){
 const M=window.CLMentor,C=window.CLCatalog,L=window.CLColumn;if(!M||!C||!L)return;
 const make=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
 const button=(text,fn,cls='btn')=>{const b=make('button',text,cls);b.type='button';b.onclick=fn;return b};
 const fold=(parent,title,fn,open=false)=>{const d=make('details',null,'mentorFold');d.append(make('summary',title));const box=make('div');let done=false;const fill=()=>{if(!done){done=true;fn(box)}};if(open){d.open=true;fill()}d.addEventListener('toggle',()=>{if(d.open)fill()});d.append(box);parent.append(d);return d};
 const list=(items,cls)=>{const u=make('ul',null,cls);for(const x of items)u.append(make('li',x));return u};
 const f=(v,d=2)=>Number(v).toLocaleString('tr-TR',{maximumFractionDigits:d});
 const LEVEL={ok:'Uygun',warn:'Dikkat',stop:'DUR'};
 const badge=level=>make('span',LEVEL[level],'mentorBadge '+level);
 const labelled=(text,node)=>{const l=make('label',text);l.append(node);return l};
 const select=(options,label)=>{const s=make('select');s.className='input';s.setAttribute('aria-label',label);for(const [v,t] of options)s.add(new Option(t,v));return s};
 const FAMILY=[['colour','Renklendirici'],['seasoning','Çeşni'],['glaze','Parlatıcı'],['extraction','Ekstraksiyon']];
 const token=()=>{try{return window.StudioJobs?.token?.()||sessionStorage.getItem('chemlab_access_token')||document.getElementById('apiAccessToken')?.value?.trim()||''}catch{return ''}};
 const STOCK='chemlab_mentor_stock';
 const stock=()=>{try{const x=JSON.parse(localStorage.getItem(STOCK)||'[]');return new Set(Array.isArray(x)?x.filter(id=>C.get(id)):[])}catch{return new Set()}};
 async function copy(text,note){
  try{await navigator.clipboard.writeText(text);note.textContent='Kopyalandı.'}
  catch{const t=make('textarea');t.value=text;t.readOnly=true;t.rows=8;t.className='input';note.replaceChildren(make('span','Metni seçip kopyalayın.'),t);t.focus();t.select()}
 }

 /* ---- fill native tab fields; the person's own entries always win ---- */
 const touched=new WeakSet(),mine=new WeakMap();
 for(const type of ['input','change'])document.addEventListener(type,e=>{if(e.isTrusted&&e.target?.id){touched.add(e.target);mine.delete(e.target);e.target.classList?.remove('mentorFilled')}},true);
 function fill(values){
  let done=0;const kept=[];
  for(const [id,value] of Object.entries(values)){
   const n=document.getElementById(id);if(!n||value===''||value===undefined||value===null)continue;
   const own=n.tagName==='SELECT'?touched.has(n):n.value!==''&&n.value!==n.defaultValue&&mine.get(n)!==n.value;
   if(own){kept.push(id);continue}
   if(n.tagName==='SELECT'&&![...n.options].some(o=>o.value===String(value)&&!o.disabled))continue;
   n.value=String(value);mine.set(n,n.value);n.classList.add('mentorFilled');
   n.dispatchEvent(new Event('input',{bubbles:true}));n.dispatchEvent(new Event('change',{bubbles:true}));done++;
  }
  return {done,kept:kept.length};
 }
 const TAB={extract:'extract',prod:'prod',rnd:'rnd',design:'design',food:'food'},TABNAME={extract:'Ekstraksiyon',prod:'Üretim / sprey',rnd:'Ar-Ge',design:'Tasarım',food:'Çeşni'};
 function fillTabs(result,index,only){
  const all=M.fills(result,index),out=[];
  for(const [tab,values] of Object.entries(all)){
   if(only&&tab!==only)continue;
   if(tab==='food'){
    try{window.ChemFoodPilot.restore(values,'Danışman taslağı');out.push(TABNAME.food+': reçete tablosu dolduruldu')}catch{out.push(TABNAME.food+': tablo doldurulamadı')}
    continue;
   }
   const r=fill(values);out.push(TABNAME[tab]+': '+r.done+' alan dolduruldu'+(r.kept?', size ait '+r.kept+' alan korundu':''));
  }
  return {tabs:Object.keys(all),notes:out};
 }

 /* ---- one option on screen ---- */
 function stepList(steps){
  const o=make('ol',null,'mentorSteps');
  for(const s of steps){const li=make('li');li.append(make('strong',s.title),make('p',s.how));const w=make('p',null,'mentorWhy');w.append(make('b','Neden: '),s.why);const d=make('p',null,'mentorWatch');d.append(make('b','Dikkat: '),s.watch);li.append(w,d);o.append(li)}
  return o;
 }
 function table(head,rows,numeric=[]){
  const wrap=make('div',null,'mentorTable'),t=make('table'),h=make('tr');wrap.tabIndex=0;
  for(const x of head)h.append(make('th',x));const th=make('thead');th.append(h);t.append(th);const b=make('tbody');
  for(const r of rows){const tr=make('tr');r.forEach((x,i)=>{const td=make('td',null,numeric.includes(i)?'num':'');td.append(x);tr.append(td)});b.append(tr)}
  t.append(b);wrap.append(t);return wrap;
 }
 function linePanel(box,result,index,redraw){
  const o=result.routes[index].line,grid=make('div',null,'mentorStats');
  const stat=(a,b)=>{const d=make('div');d.append(make('span',a),make('strong',b));grid.append(d)};
  stat('Çözücü',f(o.liquidL,0)+' L');stat('Kolon',o.bed.columns+' × '+f(o.bed.bedL,0)+' L');stat('Çap × yatak boyu',f(o.bed.diameter*100,0)+' × '+f(o.bed.height*100,0)+' cm');
  if(o.resin)stat('Reçine',f(o.resin.volume,1)+' L');
  stat('Uçacak sıvı',f(o.evaporate,0)+' kg');stat('Konsantre',M.kg(o.concentrate));stat('Pigment',M.kg(o.pigmentKg));stat('Sprey besleme',f(o.feed.feedKg,1)+' kg');stat('Teorik toz',f(o.feed.theoretical,1)+' kg');
  box.append(grid,make('p','Yol: '+L.LINE.join(' → '),'muted'));
  fold(box,'Kendi ölçümlerimle hesapla',b=>{
   const g=make('div',null,'mentorGrid'),inputs={};
   for(const [k,label,v] of [['rawKg','Ham madde (kg)',o.raw],['rawDM','Ham madde kuru maddesi (%)',o.rawDM],['pigment_g','Pigment (g/kg)',o.pigmentG],['ratio','Sıvı oranı (L/kg)',o.ratio],['recovery','Kazanım (%)',o.recovery],['columns','Kolon sayısı',o.bed.columns],['evapRate','Evaporatör (kg/saat)',o.evapRate]]){const i=make('input');i.className='input';i.inputMode='decimal';i.value=String(Number(v.toPrecision(6))).replace('.',',');inputs[k]=i;g.append(labelled(label,i))}
   const msg=make('p',null,'mentorNote');msg.setAttribute('role','status');
   b.append(g,button('Yeniden hesapla',()=>{const line=Object.fromEntries(Object.entries(inputs).map(([k,i])=>[k,i.value]));try{L.design({...line,pigment:o.id});redraw(line)}catch(e){msg.textContent=e.message}}),msg);
  });
 }
 function consult(box,result,index){
  const out=make('div',null,'mentorAnswer');out.setAttribute('role','status');
  const topic=select([['risk','Riskleri ve hataları bul'],['better','Daha iyi alternatif öner'],['process','Prosesi değerlendir'],['rules','Mevzuatta neyi doğrulamalıyım?'],['teach','Bana sıfırdan öğret']],'Danışma konusu');
  box.append(labelled('Ne öğrenmek istiyorsunuz?',topic));
  const row=make('div',null,'mentorActions'),note=make('p','Bağlantılar denetleniyor.','mentorNote');
  const show=d=>{
   out.replaceChildren();if(d.warning)out.append(make('p',d.warning,'mentorWatch'));
   for(const a of d.answers){const s=make('section');s.append(make('h5',a.provider+(a.model?' · '+a.model:'')),make('p',a.summary));
    for(const [k,t] of [['risks','Riskler'],['improvements','İyileştirmeler'],['tests','Testler']])if(a[k].length)s.append(make('strong',t),list(a[k]));
    if(a.usage.input!==null)s.append(make('p','Kullanım: '+f(a.usage.input,0)+' giriş, '+f(a.usage.output??0,0)+' çıkış token','muted'));out.append(s)}
   out.append(make('p','Yapay zekâ görüşü kanıt değildir. Ölçüm ve resmî kaynakla doğrulayın.','muted'));
  };
  const buttons=[];
  const ask=async mode=>{
   const key=token();
   buttons.forEach(b=>b.disabled=true);out.textContent='Uzman yanıtı bekleniyor. Bir dakika sürebilir.';
   try{
    const r=await fetch('/api/mentor',{method:'POST',headers:{'Content-Type':'application/json',...key?{Authorization:'Bearer '+key}:{}},body:JSON.stringify({packet:M.packet(result,index),topic:topic.value,mode}),signal:AbortSignal.timeout(180000)});
    const d=await r.json().catch(()=>null);
    if(r.status===401)out.textContent='Erişim anahtarı gerekli. Üstteki AI ayarları düğmesinden uygulama anahtarınızı girin.';
    else if(r.status===403)out.textContent='Bu oturum türünde hızlı soru kapalı. Aşağıdaki Kopyala ve sor yolunu kullanın.';
    else if(!r.ok||!d?.ok)out.textContent=d?.error||'Yanıt alınamadı. Yerel danışman çalışmaya devam eder.';
    else show(d);
   }catch(e){out.textContent=e.name==='TimeoutError'?'Yanıt süresi doldu. Otomatik tekrar yapılmadı.':'Sunucuya ulaşılamadı. Yerel danışman çalışmaya devam eder.'}
   finally{void status()}
  };
  const gpt=button('ChatGPT ile sor · 1 çağrı',()=>ask('openai')),claude=button('Claude ile sor · 1 çağrı',()=>ask('claude')),both=button('Claude + ChatGPT · 2 çağrı',()=>ask('both'));buttons.push(gpt,claude,both);row.append(gpt,claude,both);
  async function status(){
   let s={};try{const r=await fetch('/api/mentor/status',{cache:'no-store',signal:AbortSignal.timeout(20000)});if(r.ok)s=await r.json()}catch{}
   gpt.disabled=!s.openai;claude.disabled=!s.claude;both.disabled=!(s.openai&&s.claude);
   note.textContent=s.openai&&s.claude?'İki uzman da bağlı. İkili modda Claude formülü inceler, ChatGPT onu denetleyip sonucu yazar.':s.openai?'ChatGPT bağlı. Claude için API anahtarı tanımlı değil; aşağıdan Claude uygulamanıza ücretsiz sorabilirsiniz.':s.claude?'Claude bağlı. ChatGPT bağlantısı kapalı.':'API bağlantısı yok. Aşağıdaki Kopyala ve sor yolu anahtar istemez.';
  }
  gpt.disabled=claude.disabled=both.disabled=true;void status();
  box.append(row,note);
  fold(box,'Gönderilecek özeti gör',b=>{const p=make('pre',JSON.stringify(M.packet(result,index),null,1));b.append(make('p','Yazdığınız cümle, kendi reçeteniz ve hammadde listeniz gönderilmez.','muted'),p)});
  const bridge=make('div',null,'mentorBridge'),said=make('p',null,'mentorNote');said.setAttribute('role','status');
  bridge.append(make('strong','API’siz: Claude veya ChatGPT uygulamanıza sorun'),make('p','Soruyu kopyalayın, uygulamanızda yapıştırın, gelen yanıtı isterseniz buraya geri koyun.','muted'));
  const links=make('div',null,'mentorActions');links.append(button('Soruyu kopyala',()=>copy(M.question(result,index),said)));
  for(const [t,u] of [['Claude’u aç','https://claude.ai/new'],['ChatGPT’yi aç','https://chatgpt.com/']]){const a=make('a',t,'btn');a.href=u;a.target='_blank';a.rel='noopener noreferrer';links.append(a)}
  const back=make('textarea');back.className='input';back.rows=3;back.maxLength=20000;back.setAttribute('aria-label','Uygulamadan gelen yanıt');back.placeholder='İsteğe bağlı: gelen yanıtı buraya yapıştırın. Yalnız bu ekranda kalır.';
  bridge.append(links,said,back);box.append(bridge,out);
 }
 function route(result,index,host,redraw){
  const r=result.routes[index];host.replaceChildren();
  const head=make('div',null,'mentorRouteHead');head.append(make('h4',r.title),make('span','Uyum: '+r.fit,'mentorFit '+(r.fit==='yüksek'?'ok':r.fit==='orta'?'warn':'stop')));host.append(head);
  const stops=r.review.flatMap(a=>a.notes.filter(n=>n.level==='stop').map(n=>a.name+': '+n.text));
  if(stops.length){const s=make('div',null,'mentorStop');s.setAttribute('role','alert');s.append(make('strong','Üretmeden önce çözülmeli'),list(stops));host.append(s)}
  if(r.good.length)host.append(make('p',r.good.join(' ')));
  if(r.bad.length)host.append(list(r.bad,'mentorBad'));
  if(r.line)linePanel(host,result,index,redraw);
  if(r.rows.length){
   const have=stock();
   host.append(table(['Hammadde','%','Tartım','Ne işe yarar'],r.rows.map(x=>{const n=make('span',x.name);if(have.has(x.id))n.append(make('span','elinizde','mentorHave'));return [n,f(x.pct),M.kg(x.kg),x.role]}),[1,2]));
   if(have.size){const miss=r.rows.filter(x=>!have.has(x.id)&&x.id!=='water');host.append(make('p',miss.length?'Listenizde bulunmayan: '+miss.map(x=>x.name).join(', '):'Bütün hammaddeler listenizde var.','muted'))}
   host.append(make('p',r.dose,'mentorNote'));
  }
  const acts=make('div',null,'mentorActions'),said=make('p',null,'mentorNote');said.setAttribute('role','status');
  const fills=M.fills(result,index),tabs=Object.keys(fills);
  if(tabs.length)acts.append(button('Sekmeleri benim yerime doldur',()=>{
   const done=fillTabs(result,index);said.replaceChildren(make('span',done.notes.join(' · ')+'. '));
   for(const t of done.tabs)said.append(button(TABNAME[t]+' sekmesini aç',()=>panel.openTool(TAB[t])));
  },'btn btn-primary'));
  acts.append(button('Reçeteyi kopyala',()=>copy(M.text(result,index),said)));
  host.append(acts,said);
  fold(host,'Adım adım nasıl yapılır',b=>b.append(stepList(r.steps),make('p','Ekipman: '+r.equipment,'muted')),true);
  if(r.feedSteps)fold(host,'Sprey kurutma besleme çözeltisi',b=>b.append(stepList(r.feedSteps)));
  const worst=r.review.filter(a=>a.level!=='ok').length;
  fold(host,'10 uzman kuralının denetimi · '+(worst?worst+' uzman uyardı':'uyarı yok'),b=>{
   b.append(make('p','Bu denetim cihazınızda çalışan sabit kurallardır. Yapay zekâ görüşü değildir.','muted'));
   const g=make('div',null,'mentorAgents');
   for(const a of r.review){const c=make('section');const h=make('div');h.append(make('strong',a.name),badge(a.level));c.append(h,make('small',a.scope),list(a.notes.map(n=>n.text)));g.append(c)}b.append(g);
  });
  fold(host,'Sorun çıkarsa ne yapmalıyım',b=>b.append(table(['Belirti','Olası neden','Çözüm'],r.risks.map(x=>[x.sign,x.cause,x.fix]))));
  fold(host,'Hangi testleri yapmalıyım',b=>b.append(list(r.checks)));
  fold(host,'Yapay zekâ uzmanına sor (ChatGPT / Claude)',b=>consult(b,result,index));
 }
 function results(host,input,line){
  let d;host.replaceChildren();
  try{d=M.design(line?{...input,line}:input)}catch(e){host.append(make('p',e.message,'mentorWatch'));return}
  if(d.assumed.length){const a=make('div',null,'mentorAssumed');a.append(make('strong','Sizin yerinize varsaydıklarım'),list(d.assumed));host.append(a)}
  const chips=make('div',null,'mentorChips'),view=make('div',null,'mentorRoute');chips.setAttribute('role','group');chips.setAttribute('aria-label','Seçenekler');
  const pick=i=>{[...chips.children].forEach((b,n)=>b.setAttribute('aria-pressed',String(n===i)));route(d,i,view,next=>results(host,input,next))};
  d.routes.forEach((r,i)=>{const b=button('',()=>pick(i));b.append(make('strong',i===0?'Önerilen':(i+1)+'. seçenek'),make('span',r.title));chips.append(b)});
  if(d.routes.length>1)host.append(chips);host.append(view);pick(0);
  return d;
 }

 /* ---- tools below the question ---- */
 function checker(b){
  b.append(make('p','Her satıra madde ve miktar yazın. Reçeteniz bu cihazdan çıkmaz ve kaydedilmez.','muted'));
  const t=make('textarea');t.className='input';t.rows=7;t.maxLength=8000;t.setAttribute('aria-label','Denetlenecek reçete');t.placeholder='Tuz 30\nToz biber 20\nMaltodekstrin 50';
  const kind=select([['','Sıvı veya sos'],['dry','Kuru karışım'],['spray','Sprey besleme']],'Reçete türü'),ph=make('input'),temp=make('input'),vegan=make('input');
  for(const [n,l] of [[ph,'pH'],[temp,'Sıcaklık']]){n.className='input';n.inputMode='decimal';n.setAttribute('aria-label',l)}vegan.type='checkbox';
  const g=make('div',null,'mentorGrid');g.append(labelled('Tür',kind),labelled('Ürün pH · varsa',ph),labelled('En yüksek °C · varsa',temp));
  const v=make('label',null,'mentorCheck');v.append(vegan,' Vegan olmalı');
  const out=make('div');out.setAttribute('role','status');const num=x=>{const s=x.value.trim().replace(',','.');return s!==''&&Number.isFinite(Number(s))?Number(s):null};
  b.append(t,g,v,button('Hataları bul',()=>{
   const r=M.checkRecipe(t.value,{kind:kind.value,ph:num(ph),temp:num(temp),vegan:vegan.checked});out.replaceChildren();
   if(!r.rows.length){out.textContent='Okunabilir satır yok. Örnek: Tuz 30';return}
   out.append(table(['Yazdığınız','Tanınan madde','%'],r.rows.map(x=>[x.name,x.id?C.get(x.id).name:'Tanınmadı',f(x.pct)]),[2]));
   const u=make('ul',null,'mentorFindings');for(const x of r.findings){const li=make('li');li.append(badge(x.level),make('span',x.text));u.append(li)}out.append(u,make('p','Uyarı çıkmaması reçetenin güvenli olduğunu kanıtlamaz.','muted'));
  },'btn btn-primary'),out);
 }
 function guide(b){
  const q=make('input');q.className='input';q.type='search';q.placeholder='Örn. emülgatör, E330, mavi';q.setAttribute('aria-label','Hammadde ara');
  const g=select([['','Bütün gruplar'],...Object.entries(C.GROUPS)],'Hammadde grubu'),out=make('div'),count=make('p',null,'mentorNote');count.setAttribute('role','status');
  const paint=()=>{const rows=C.search(q.value,{group:g.value}),have=stock();count.textContent=rows.length+' hammadde';out.replaceChildren(table(['Hammadde','Ne işe yarar','pH','En yüksek °C','Deneme %','Dikkat ve izin'],rows.slice(0,60).map(x=>{const n=make('span',x.name+(x.code?' ('+x.code+')':''));if(have.has(x.id))n.append(make('span','elinizde','mentorHave'));return [n,x.role,x.ph?x.ph.map(v=>f(v,1)).join('–'):'—',String(x.maxC),x.pilot?x.pilot.map(v=>f(v,3)).join('–'):'—',x.watch+' '+C.EU[x.eu]+'.']})));if(rows.length>60)out.append(make('p','İlk 60 kayıt gösteriliyor. Aramayı daraltın.','muted'))};
  q.oninput=paint;g.onchange=paint;const grid=make('div',null,'mentorGrid');grid.append(q,g);b.append(grid,count,out);paint();
 }
 function dilute(b){
  const mk=(l,v)=>{const i=make('input');i.className='input';i.inputMode='decimal';i.value=v;return [i,labelled(l,i)]};
  const [s,a]=mk('Elimdeki renk gücü','50'),[t,c]=mk('İstediğim renk gücü','10'),[k,d]=mk('Üretilecek miktar (kg)','10'),g=make('div',null,'mentorGrid'),out=make('p',null,'mentorNote');g.append(a,c,d);out.setAttribute('role','status');
  b.append(make('p','İki güç aynı birimde olmalı (örneğin ikisi de E1% veya ikisi de %).','muted'),g,button('Hesapla',()=>{const n=x=>x.value.trim().replace(',','.');try{const r=M.dilution({strength:n(s),target:n(t),batchKg:n(k)});out.textContent=f(r.colourKg,3)+' kg renk + '+f(r.fillerKg,3)+' kg taşıyıcı. Renk oranı %'+f(r.pct)+'.'}catch(e){out.textContent=e.message}}),out);
 }
 function stockPanel(b){
  const note=make('p',null,'mentorNote');note.setAttribute('role','status');const paint=()=>{const n=stock().size;note.textContent=n?n+' hammadde bu cihazda işaretli.':'Henüz liste yok.'};
  const t=make('textarea');t.className='input';t.rows=4;t.maxLength=20000;t.setAttribute('aria-label','Hammadde adları');t.placeholder='Her satıra bir hammadde: Maltodekstrin, Sitrik asit, PGPR…';
  const file=make('input');file.type='file';file.accept='.json,.txt,.csv';file.setAttribute('aria-label','Hammadde listesi dosyası');
  const save=(names,ids=[])=>{const found=new Set(ids.filter(x=>C.get(x)));let missed=0;for(const n of names){const id=M.identify(n);id?found.add(id):missed++}if(!found.size){note.textContent='Listede tanınan hammadde bulunamadı.';return}try{localStorage.setItem(STOCK,JSON.stringify([...found]))}catch{note.textContent='Bu tarayıcı kayda izin vermiyor.';return}paint();if(missed)note.textContent+=' '+missed+' ad tanınmadı.'};
  file.onchange=async()=>{const x=file.files[0];if(!x)return;try{if(x.size>2e6)throw Error();const text=await x.text();if(/\.json$/i.test(x.name)){const j=JSON.parse(text);if(!Array.isArray(j.hammaddeler))throw Error();save([],j.hammaddeler.slice(0,500).map(h=>String(h?.katalog||'')))}else save(text.split(/\n|;/).map(s=>s.trim()).filter(Boolean).slice(0,500))}catch{note.textContent='Dosya okunamadı.'}finally{file.value=''}};
  b.append(make('p','Danışman, elinizdeki hammaddeleri reçetelerde işaretler. Yalnız genel katalog kimlikleri bu tarayıcıda saklanır.','muted'),t,button('Listeyi işaretle',()=>save(t.value.split(/\n|,|;/).map(s=>s.trim()).filter(Boolean).slice(0,500))),labelled('Ya da hazırlanmış dosyayı seçin',file),button('Listeyi sil',()=>{try{localStorage.removeItem(STOCK)}catch{}paint()}),note);paint();
 }
 function connect(b){
  const url=location.origin+'/mcp',said=make('p',null,'mentorNote');said.setAttribute('role','status');
  b.append(make('p','Claude ve ChatGPT uygulamanız ChemLab hesaplarını doğrudan kullanabilir. API anahtarı gerekmez. Bağlantı yalnız genel hesap araçlarını açar, arşivinizi ve reçetelerinizi göstermez.'),make('code',url),button('Adresi kopyala',()=>copy(url,said)),said,
   make('strong','Claude'),list(['Claude’da Ayarlar → Bağlayıcılar (Connectors) → Özel bağlayıcı ekle.','Adı ChemLab yazın, adresi yapıştırın, ekleyin.','Sohbette bağlayıcıyı açıp “ChemLab ile gazoz için mor renk tasarla” yazın.']),
   make('strong','ChatGPT'),list(['Ayarlar → Uygulamalar ve bağlayıcılar → Geliştirici modu. Hesap türünüzde görünmeyebilir.','Yeni bağlayıcı oluşturun, aynı adresi yapıştırın, kimlik doğrulama yok seçin.']),
   make('p','Bu sohbetlere gizli reçete, müşteri veya tedarikçi adı yazmayın.','mentorWatch'));
  if(!location.protocol.startsWith('https'))b.append(make('p','Şu an yerel adrestesiniz. Bağlayıcı için internetteki uygulama adresini kullanın.','muted'));
 }
 const panel={openTool:()=>{}};
 function mount(home,{openTool,deep}={}){
  if(openTool)panel.openTool=openTool;
  const d=make('details',null,'mentor');d.id='mentor';d.open=true;d.append(make('summary','Danışmanın'));
  const body=make('div',null,'mentorBody');d.append(body);
  body.append(make('p','Bir cümle yeter. Eksik bilgileri kendisi tamamlar, reçeteyi, prosesi ve riskleri anlatır.','mentorLead'));
  const kinds=make('div',null,'mentorKinds');kinds.setAttribute('role','group');kinds.setAttribute('aria-label','Ne yapmak istiyorsunuz?');let family='colour';
  const ask=make('textarea');ask.id='mentorAsk';ask.className='input';ask.rows=2;ask.maxLength=1000;ask.setAttribute('aria-label','Danışmana yazın');
  const HINT={colour:'Örn. Gazoz için koyu mor',seasoning:'Örn. 100 kg peynir çeşnisi',glaze:'Örn. Vegan draje parlatıcısı',extraction:'Örn. 200 kg siyah havuç'};
  const EX={colour:['Gazoz için koyu mor','Krema için yağ bazlı yeşil','Sprey kurutma için kırmızı','Turuncu emülsiyon','Toz paçal sarı'],seasoning:['Barbekü çeşnisi','Vegan peynir çeşnisi','Köfte çeşnisi','Acı limonlu çeşni','Ketçap çeşnisi'],glaze:['Vegan draje parlatıcısı','Pasta ve meyve parlatıcısı','Fırın ürünü parlatıcısı','Jelibon parlatıcısı'],extraction:['Siyah havuç','Kırmızı pancar','Spirulina','Zerdeçal','Paprika','Aspir','Annatto','Karmin']};
  const ex=make('div',null,'mentorExamples'),out=make('div',null,'mentorOut');out.id='mentorOut';out.setAttribute('aria-live','polite');
  const vegan=make('input');vegan.type='checkbox';const halal=make('input');halal.type='checkbox';
  const run=()=>{results(out,{text:ask.value,family,vegan:vegan.checked,halal:halal.checked});out.scrollIntoView({block:'nearest'})};
  const setFamily=k=>{family=k;[...kinds.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(FAMILY[i][0]===k)));ask.placeholder=HINT[k];ex.replaceChildren(...EX[k].map(t=>button(t,()=>{ask.value=t;run()})))};
  for(const [k,t] of FAMILY)kinds.append(button(t,()=>setFamily(k)));
  const checks=make('div',null,'mentorChecks');for(const [n,t] of [[vegan,' Vegan'],[halal,' Helal']]){const l=make('label',null,'mentorCheck');l.append(n,t);checks.append(l)}
  const go=make('div',null,'mentorActions');go.append(button('Benim için tasarla',run,'btn btn-primary'));
  if(deep)go.append(button('Aynı talebi derin AI raporuna aktar',()=>{if(!ask.value.trim()){ask.focus();return}deep(ask.value.trim())}));
  ask.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();run()}});
  body.append(kinds,ask,ex,checks,go,out);setFamily('colour');
  const tools=make('div',null,'mentorTools');body.append(tools);
  fold(tools,'Kendi reçetemi denetle',checker);fold(tools,'Hammadde rehberi · '+C.items.length+' madde',guide);fold(tools,'Renk seyreltme hesabı',dilute);fold(tools,'Elimdeki hammaddeler',stockPanel);
  fold(tools,'Temel bilgiler · sıfırdan başla',b=>{for(const [q,a] of M.LESSONS){b.append(make('strong',q),make('p',a))}});
  fold(tools,'Claude ve ChatGPT uygulamasına bağla',connect);
  home.prepend(d);bars();return d;
 }
 /* ---- small helper above the detailed tabs ---- */
 function bars(){
  const B={extract:['extraction','Hangi bitki? Boş bırakabilirsiniz','Örn. 50 kg kırmızı pancar'],food:['seasoning','Hangi çeşni?','Örn. barbekü çeşnisi'],rnd:['colour','Hangi renk, hangi ürün?','Örn. yoğurt için pembe'],design:['colour','Ne tasarlıyoruz?','Örn. gazoz için mor']};
  for(const [tab,[family,label,hint]] of Object.entries(B)){
   const host=document.getElementById('tab-'+tab);if(!host||host.querySelector('.mentorBar'))continue;
   const bar=make('section',null,'mentorBar'),q=make('input'),said=make('div',null,'mentorNote');q.className='input';q.maxLength=1000;q.placeholder=hint;said.setAttribute('role','status');
   const run=()=>{
    let d;try{d=M.design({text:q.value,...tab==='design'?{}:{family}})}catch(e){said.textContent=e.message;return}
    if(!M.fills(d)[tab]){said.textContent='Bu talep başka bir sekmeye ait. Stüdyodaki danışmanı kullanın.';return}
    const done=fillTabs(d,0,tab),r=d.routes[0],stops=r.review.flatMap(a=>a.notes).filter(n=>n.level==='stop').map(n=>n.text);
    said.replaceChildren(make('strong',r.title+' · '+done.notes.join(' ')),list([...d.assumed,...stops.map(x=>'DUR: '+x),'Doldurulan alanlar varsayımdır, değiştirebilirsiniz.']));
   };
   q.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();run()}});
   const row=make('div',null,'mentorBarRow');row.append(labelled(label,q),button('Benim yerime doldur',run,'btn btn-primary'));bar.append(row,said);host.prepend(bar);
  }
 }
 window.MentorPanel={mount,fill};
})();
