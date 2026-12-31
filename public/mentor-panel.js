'use strict';
// Screen for the local mentor. Everything is computed on the device. A model is contacted only
// after a click, with the anonymous summary shown next to the button.
(function(){
 const M=window.CLMentor,C=window.CLCatalog,L=window.CLColumn,H=window.CLHybrid;if(!M||!C||!L||!H)return;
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
  head.forEach((x,i)=>h.append(make('th',x,numeric.includes(i)?'num':'')));const th=make('thead');th.append(h);t.append(th);const b=make('tbody');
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
 /* ---- two-expert desk: Claude proposes, ChatGPT challenges, the engine verifies, the person decides ---- */
 const APP={claude:'Claude',openai:'ChatGPT'};
 const summary=(result,index)=>M.packet(result,index,H.result(result.routes[index],trials()));
 function board(out,result,index,opinions,adopt,warning){
  const r=result.routes[index],brief=result.brief;out.replaceChildren();if(warning)out.append(make('p',warning,'mentorWatch'));
  const both=new Set(opinions.map(o=>o.provider)).size>1;if(both){r.reviewers=opinions.map(o=>o.provider);drawEvidence()}
  const items=H.verify(r,brief,opinions);
  out.append(make('h5',both?'Ortak karar':'Tek uzman görüşü'));
  if(items.length){
   const said=make('p',null,'mentorNote'),list2=make('div',null,'mentorProposals');said.setAttribute('role','status');
   const picked=()=>items.filter(x=>x.selected).map(x=>x.change);
   const paint=()=>{const c=picked();if(!c.length){said.textContent='Uygulamak istediğiniz öneriyi işaretleyin.';return}const v=H.compose(r,brief,c);said.textContent=v.level==='stop'?'Bu seçim birlikte uygulanamaz: '+[...v.errors,...v.notes.filter(n=>n.level==='stop').map(n=>n.text)].join(' '):c.length+' değişiklik birlikte denendi, toplam %100.'+(v.notes.length?' Dikkat: '+v.notes.map(n=>n.text).join(' '):' Yeni kural uyarısı yok.')};
   for(const x of items){
    const s=make('section'),l=make('label',null,'mentorCheck'),i=make('input');i.type='checkbox';i.checked=x.selected;i.disabled=x.level==='stop';i.onchange=()=>{x.selected=i.checked;paint()};
    l.append(i,make('strong',x.label));const h=make('div');h.append(l,badge(x.level));s.append(h,make('small',x.agree?'İki uzman da öneriyor':both?'Yalnız '+x.by[0]+' öneriyor':x.by[0]+' öneriyor'));
    for(const y of x.reasons)s.append(make('p',(both?y.provider+': ':'')+y.text));if(x.notes.length)s.append(list(x.notes.map(n=>n.text),'mentorBad'));list2.append(s);
   }
   out.append(make('p','Her öneri hesap motorunda tek tek denendi. İki uzmanın anlaştığı ve kural uyarısı çıkmayanlar işaretli gelir.','muted'),list2,said,
    button('Seçilenlerle yeni reçete oluştur',()=>{try{adopt(H.upgrade(r,brief,picked(),opinions.map(o=>o.provider)))}catch(e){said.textContent=e.message}},'btn btn-primary'));paint();
  }else{out.append(make('p',brief.family==='extraction'?'Ekstraksiyonda öneriler yazıyla gelir. Ölçüm değiştiyse “Kendi ölçümlerimle hesapla” bölümünü kullanın.':'Uygulanabilir bir oran değişikliği önerilmedi.'))}
  const dropped=opinions.reduce((n,o)=>n+(o.dropped||0),0);if(dropped)out.append(make('p',dropped+' öneri okunamadı veya katalogda olmayan madde içerdiği için alınmadı.','mentorWatch'));
  for(const a of opinions)fold(out,a.provider+' ne dedi?',b=>{
   b.append(make('p',a.summary));
   for(const [k,t] of [['objections','İtirazlar'],['risks','Riskler'],['improvements','Proses ve uygulama önerileri'],['tests','Testler']])if(a[k]?.length)b.append(make('strong',t),list(a[k]));
   if(a.sources?.length){const u=make('ul');for(const x of a.sources){const li=make('li'),n=make('a',x.title);n.href=x.url;n.target='_blank';n.rel='noopener noreferrer';li.append(n,' · '+x.host);u.append(li)}b.append(make('strong','Bildirdiği kaynaklar'),u,make('p','Bağlantıyı açıp okuyun. Yapay zekâ var olmayan veya konuyla ilgisiz kaynak yazabilir.','mentorWatch'))}
   if(a.usage?.input!=null)b.append(make('p',(a.model?a.model+' · ':'')+'Kullanım: '+f(a.usage.input,0)+' giriş, '+f(a.usage.output??0,0)+' çıkış token','muted'));
  },!items.length||opinions.length===1);
  out.append(make('p','Yapay zekâ görüşü kanıt değildir. Ölçüm ve resmî kaynakla doğrulayın.','muted'));
 }
 function consult(box,result,index,adopt){
  const out=make('div',null,'mentorAnswer');out.setAttribute('role','status');
  const flow=make('ol',null,'mentorFlow');for(const [t,d] of [['Claude','Formülü ve kimyayı inceler, değişiklik önerir'],['ChatGPT','Prosesi inceler, Claude’un hatasını arar'],['Hesap motoru','Her öneriyi reçetede dener'],['Siz','Seçer, 1 kg denersiniz']]){const li=make('li');li.append(make('strong',t),make('span',d));flow.append(li)}
  const topic=select([['better','Reçeteyi daha doğru hale getir'],['risk','Riskleri ve hataları bul'],['process','Prosesi değerlendir'],['rules','Mevzuatta neyi doğrulamalıyım?'],['teach','Bana sıfırdan öğret']],'Danışma konusu');
  box.append(flow,labelled('Ne yapsınlar?',topic));
  const seen=H.result(result.routes[index],trials());if(seen)box.append(make('p','Bu reçetenin son deneme sonucu da uzmanlara iletilir.','mentorNote'));
  const row=make('div',null,'mentorActions'),note=make('p','Bağlantılar denetleniyor.','mentorNote');
  const buttons=[];
  const ask=async mode=>{
   const key=token();
   buttons.forEach(b=>b.disabled=true);out.textContent='Uzman yanıtı bekleniyor. İki uzman için üç dakika sürebilir.';
   try{
    const r=await fetch('/api/mentor',{method:'POST',headers:{'Content-Type':'application/json',...key?{Authorization:'Bearer '+key}:{}},body:JSON.stringify({packet:summary(result,index),topic:topic.value,mode}),signal:AbortSignal.timeout(180000)});
    const d=await r.json().catch(()=>null);
    if(r.status===401)out.textContent='Erişim anahtarı gerekli. Üstteki AI ayarları düğmesinden uygulama anahtarınızı girin.';
    else if(r.status===403)out.textContent='Bu oturum türünde hızlı soru kapalı. Aşağıdaki anahtarsız yolu kullanın.';
    else if(!r.ok||!d?.ok)out.textContent=d?.error||'Yanıt alınamadı. Yerel danışman çalışmaya devam eder.';
    else board(out,result,index,d.answers.map(a=>({...a,provider:a.provider==='OpenAI'?'ChatGPT':a.provider,changes:a.changes||[]})),adopt,d.warning);
   }catch(e){out.textContent=e.name==='TimeoutError'?'Yanıt süresi doldu. Otomatik tekrar yapılmadı.':'Sunucuya ulaşılamadı. Yerel danışman çalışmaya devam eder.'}
   finally{void status()}
  };
  const gpt=button('ChatGPT ile sor · 1 çağrı',()=>ask('openai')),claude=button('Claude ile sor · 1 çağrı',()=>ask('claude')),both=button('Claude + ChatGPT · 2 çağrı',()=>ask('both'));buttons.push(gpt,claude,both);row.append(both,gpt,claude);
  async function status(){
   let s={};try{const r=await fetch('/api/mentor/status',{cache:'no-store',signal:AbortSignal.timeout(20000)});if(r.ok)s=await r.json()}catch{}
   gpt.disabled=!s.openai;claude.disabled=!s.claude;both.disabled=!(s.openai&&s.claude);
   note.textContent=s.openai&&s.claude?'İki uzman da bağlı. Tek düğmeyle ortak karar alabilirsiniz.':s.openai?'ChatGPT bağlı. Claude’u da katmak için aşağıdaki anahtarsız yolu kullanın.':s.claude?'Claude bağlı. ChatGPT bağlantısı kapalı.':'API bağlantısı yok. Aşağıdaki yol anahtar istemez.';
  }
  gpt.disabled=claude.disabled=both.disabled=true;void status();
  box.append(row,note);
  fold(box,'Gönderilecek özeti gör',b=>{const p=make('pre',JSON.stringify(summary(result,index),null,1));b.append(make('p','Yazdığınız cümle, kendi reçeteniz, fiyatlarınız, notlarınız ve hammadde listeniz gönderilmez.','muted'),p)});
  // Key-free path: the person carries both questions to their own apps. Pasted text stays on this screen.
  const bridge=make('div',null,'mentorBridge'),got={};
  bridge.append(make('strong','Anahtarsız ortak masa'),make('p','Kendi Claude ve ChatGPT uygulamanızla çalışır, API ücreti yoktur. Sırayla ilerleyin.','muted'));
  const step=(who,n,url)=>{
   const s=make('section'),said=make('p',null,'mentorNote'),links=make('div',null,'mentorActions'),t=make('textarea'),a=make('a',APP[who]+(who==='claude'?'’u aç':'’yi aç'),'btn');said.setAttribute('role','status');
   a.href=url;a.target='_blank';a.rel='noopener noreferrer';t.className='input';t.rows=3;t.maxLength=60000;t.setAttribute('aria-label',APP[who]+' yanıtı');t.placeholder='Gelen yanıtın tamamını buraya yapıştırın.';
   links.append(button(n+'. '+APP[who]+' sorusunu kopyala',()=>{if(who==='openai'&&!got.claude){said.textContent='Claude yanıtı yok. ChatGPT tek başına ilk görüşü verecek.'}else said.textContent='';const x=make('span');said.append(x);void copy(H.relay(who,summary(result,index),topic.value,who==='openai'?got.claude:null),x)}),a);
   t.oninput=()=>{delete got[who];said.textContent='';if(!t.value.trim())return;try{got[who]=H.read(t.value);said.textContent='Yanıt okundu: '+got[who].changes.length+' öneri.'}catch(e){said.textContent=e.message}};
   s.append(links,t,said);bridge.append(s);
  };
  step('claude',1,'https://claude.ai/new');step('openai',2,'https://chatgpt.com/');
  const last=make('p',null,'mentorNote');last.setAttribute('role','status');
  bridge.append(button('3. Yanıtları doğrula',()=>{const all=Object.keys(APP).filter(k=>got[k]).map(k=>({provider:APP[k],...got[k]}));if(!all.length){last.textContent='Önce en az bir yanıtı yapıştırın.';return}last.textContent='';board(out,result,index,all,adopt);out.scrollIntoView({block:'nearest'})},'btn btn-primary'),last);
  box.append(bridge,out);
 }
 let drawEvidence=()=>{};
 function proof(host,r){
  const d=make('div',null,'mentorProof');host.append(d);
  drawEvidence=()=>{const e=H.evidence(r,trials()),o=make('ol');d.replaceChildren(make('strong','Kanıt düzeyi '+e.done+' / '+e.total));
   for(const s of e.steps){const li=make('li',(s.done?'✓ ':'○ ')+s.title,s.done?'done':'');o.append(li)}d.append(o,make('p','Sıradaki: '+e.next));if(e.failed)d.append(make('p',e.failed+' deneme beklenen sonucu vermedi. Günlükteki öneriyi uygulayın.','mentorWatch'))};
  drawEvidence();
 }
 function route(result,index,host,redraw,adopt){
  const r=result.routes[index];host.replaceChildren();
  const head=make('div',null,'mentorRouteHead');head.append(make('h4',r.title),make('span','Uyum: '+r.fit,'mentorFit '+(r.fit==='yüksek'?'ok':r.fit==='orta'?'warn':'stop')));host.append(head);
  const stops=r.review.flatMap(a=>a.notes.filter(n=>n.level==='stop').map(n=>a.name+': '+n.text));
  if(stops.length){const s=make('div',null,'mentorStop');s.setAttribute('role','alert');s.append(make('strong','Üretmeden önce çözülmeli'),list(stops));host.append(s)}
  proof(host,r);
  if(r.from){const was=new Map(r.from.map(x=>[x.id,x.pct])),now=new Map(r.rows.map(x=>[x.id,x.pct]));fold(host,'İlk reçeteyle karşılaştır',b=>b.append(table(['Hammadde','Önce %','Şimdi %'],[...new Set([...was.keys(),...now.keys()])].map(id=>[C.get(id).name,was.has(id)?f(was.get(id)):'—',now.has(id)?f(now.get(id)):'çıkarıldı']),[1,2])),true)}
  if(r.good.length)host.append(make('p',r.good.join(' ')));
  if(r.bad.length)host.append(list(r.bad,'mentorBad'));
  if(r.line)linePanel(host,result,index,redraw);
  if(r.rows.length){
   const have=stock();
   host.append(table(['Hammadde','%','Tartım','Ne işe yarar'],r.rows.map(x=>{const n=make('span',x.name);if(have.has(x.id))n.append(make('span','elinizde','mentorHave'));return [n,f(x.pct),M.kg(x.kg),x.role]}),[1,2]));
   if(have.size){const miss=r.rows.filter(x=>!have.has(x.id)&&x.id!=='water');host.append(make('p',miss.length?'Listenizde bulunmayan: '+miss.map(x=>x.name).join(', '):'Bütün hammaddeler listenizde var.','muted'))}
   host.append(make('p',r.dose,'mentorNote'));
   fold(host,'Bu hammadde elimde yok',b=>missing(b,result,index));fold(host,'Hammadde maliyeti',b=>costs(b,r));
  }
  const acts=make('div',null,'mentorActions'),said=make('p',null,'mentorNote');said.setAttribute('role','status');
  const fills=M.fills(result,index),tabs=Object.keys(fills);
  if(tabs.length)acts.append(button('Sekmeleri benim yerime doldur',()=>{
   const done=fillTabs(result,index);said.replaceChildren(make('span',done.notes.join(' · ')+'. '));
   for(const t of done.tabs)said.append(button(TABNAME[t]+' sekmesini aç',()=>panel.openTool(TAB[t])));
  },'btn btn-primary'));
  acts.append(button('Üretim föyü yazdır',()=>sheet(result,index)),button('Deneme günlüğüne ekle',()=>{said.textContent=saveTrial(result,index)?'Günlüğe eklendi. Sonucu aşağıdaki Deneme günlüğü bölümüne yazın.':'Kaydedilemedi. Günlük 200 kayıtla dolu olabilir veya tarayıcı kayda izin vermiyor.';drawLog()}));
  acts.append(button('Reçeteyi kopyala',()=>copy(M.text(result,index),said)));
  host.append(acts,said);
  fold(host,'Ortak uzman masası · Claude + ChatGPT',b=>consult(b,result,index,adopt));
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

 }
 function results(host,input,line){
  let d;host.replaceChildren();
  try{d=M.design(line?{...input,line}:input)}catch(e){host.append(make('p',e.message,'mentorWatch'));return}
  if(d.assumed.length){const a=make('div',null,'mentorAssumed');a.append(make('strong','Sizin yerinize varsaydıklarım'),list(d.assumed));host.append(a)}
  const chips=make('div',null,'mentorChips'),view=make('div',null,'mentorRoute');chips.setAttribute('role','group');chips.setAttribute('aria-label','Seçenekler');
  const pick=i=>{[...chips.children].forEach((b,n)=>b.setAttribute('aria-pressed',String(n===i)));route(d,i,view,next=>results(host,input,next),next=>{d.routes.push(next);chip(next,d.routes.length-1);chips.hidden=false;pick(d.routes.length-1);view.scrollIntoView({block:'start'})})};
  const chip=(r,i)=>{const b=button('',()=>pick(i));b.append(make('strong',r.round?'Ortak sürüm '+r.round:i===0?'Önerilen':(i+1)+'. seçenek'),make('span',r.title));chips.append(b)};
  d.routes.forEach(chip);chips.hidden=d.routes.length<2;host.append(chips,view);pick(0);
  return d;
 }

 /* ---- missing material, cost, sheet, trial log: device only ---- */
 function missing(b,result,index){
  const r=result.routes[index],pick=select(r.rows.filter(x=>x.id!=='water').map(x=>[x.id,x.name]),'Elimde olmayan hammadde'),out=make('div',null,'mentorAgents'),have=stock();
  const paint=()=>{const all=M.substitutes(result,index,pick.value);out.replaceChildren();
   if(!all.length){out.append(make('p','Güvenli bir karşılık önerecek kural yok. Bu madde için tedarik edin veya başka seçenek seçin.'));return}
   for(const x of all){const s=make('section'),h=make('div');h.append(make('strong',x.name),badge(x.level));s.append(h,make('small',x.role),make('p',x.note));if(have.has(x.id))s.append(make('span','elinizde','mentorHave'));if(x.findings.length)s.append(list(x.findings.map(y=>y.text)));out.append(s)}};
  pick.onchange=paint;b.append(labelled('Elinizde olmayan madde',pick),out,make('p','Tek maddeyi değiştirip önce 1 kg deneyin. Etiket ve alerjen bilgisi de değişir.','muted'));paint();
 }
 const PRICE='chemlab_mentor_prices',LOG='chemlab_mentor_trials';
 const load=(key,empty)=>{try{return JSON.parse(localStorage.getItem(key))??empty}catch{return empty}},store=(key,v)=>{try{localStorage.setItem(key,JSON.stringify(v));return true}catch{return false}};
 const prices=()=>{const x=load(PRICE,{});return x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.entries(x).filter(([id])=>C.get(id))):{}};
 function costs(b,r){
  const p=prices(),out=make('p',null,'mentorNote');out.setAttribute('role','status');
  const paint=()=>{const c=M.cost(r.rows,p);out.textContent=c.perKg===null?'Eksik fiyat: '+c.missing.join(', ')+'. Bilinen toplam '+f(c.total)+'.':'Parti '+f(c.total)+' · 1 kg '+f(c.perKg)+(c.top?' · En pahalı kalem '+c.top.name+' (%'+f(c.top.share,0)+')':'')+'. Fire, enerji, işçilik ve ambalaj dahil değildir.'};
  b.append(make('p','Kendi kg fiyatlarınızı yazın. Fiyatlar yalnız bu tarayıcıda kalır, yapay zekâya gitmez. Hepsinde aynı para birimini kullanın.','muted'),
   table(['Hammadde','Tartım','Fiyat / kg'],r.rows.map(x=>{const i=make('input');i.className='input';i.inputMode='decimal';i.value=p[x.id]??'';i.setAttribute('aria-label',x.name+' kg fiyatı');i.oninput=()=>{if(i.value.trim())p[x.id]=i.value.trim();else delete p[x.id];store(PRICE,p);paint()};return [x.name,M.kg(x.kg),i]}),[1]),out);paint();
 }
 function sheet(result,index){
  document.querySelector('.mentorSheet')?.remove();
  const r=result.routes[index],s=make('section',null,'mentorSheet');
  s.append(make('h1','Üretim föyü · '+r.title),make('p','DENEME TASLAĞI · onaylı üretim talimatı değildir'),make('p','Tarih: ____________   Parti no: ____________   Hazırlayan: ____________   Kontrol: ____________'));
  if(r.rows.length)s.append(table(['Hammadde','%','Tartılacak','Tartılan','Lot no','✓'],r.rows.map(x=>[x.name,f(x.pct),M.kg(x.kg),'','','☐'])));
  s.append(make('h2','Adımlar'));const o=make('ol');for(const x of [...r.steps,...r.feedSteps||[]]){const li=make('li');li.append(make('strong','☐ '+x.title+'. '),x.how+' ',make('em','Dikkat: '+x.watch),make('p','Saat: ______   Sıcaklık: ______   pH: ______   Not: ______________________'));o.append(li)}s.append(o);
  const alerts=r.review.flatMap(a=>a.notes.filter(n=>n.level!=='ok').map(n=>n.text));if(alerts.length)s.append(make('h2','Uyarılar'),list(alerts));
  s.append(make('h2','Kontroller'),table(['Test','Sonuç','Uygun mu?'],r.checks.map(x=>[x,'','☐ Evet  ☐ Hayır'])));
  document.body.append(s);document.body.classList.add('mentorPrinting');
  const done=()=>{document.body.classList.remove('mentorPrinting');s.remove();window.removeEventListener('afterprint',done)};window.addEventListener('afterprint',done);
  window.print();
 }
 const trials=()=>valid(load(LOG,[]));
 function saveTrial(result,index,rows,title){
  const r=result.routes[index],all=trials();if(all.length>=200)return false;
  all.unshift({id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),date:new Date().toISOString(),title:title||r.title,family:result.brief.family,kind:r.kind,ph:result.brief.ph,rows:(rows||r.rows).map(({id,name,pct,kg,group})=>({id,name,pct,kg,group})),seen:{},note:''});
  return store(LOG,all);
 }
 let drawLog=()=>{};
 function valid(x){return Array.isArray(x)?x.filter(t=>t&&typeof t.id==='string'&&typeof t.title==='string'&&Number.isFinite(Date.parse(t.date))&&Array.isArray(t.rows)&&t.rows.length<=60&&Object.hasOwn(M.OBSERVE,t.family)&&t.rows.every(r=>C.get(r?.id)&&typeof r.name==='string'&&Number.isFinite(r.pct)&&Number.isFinite(r.kg))):[]}
 function log(b){
  const host=make('div',null,'mentorTools'),file=make('input'),said=make('p',null,'muted');said.setAttribute('role','status');file.type='file';file.accept='.json';
  // Restoring only adds records that are not here yet; nothing already saved is replaced.
  file.onchange=async()=>{const x=file.files[0];if(!x)return;try{if(x.size>5e6)throw Error();const now=trials(),ids=new Set(now.map(t=>t.id)),fresh=valid(JSON.parse(await x.text())).filter(t=>!ids.has(t.id));if(now.length+fresh.length>200)throw Error('Günlük 200 kayıtla sınırlı. Önce eski denemeleri silin.');if(!store(LOG,[...now,...fresh].sort((a,z)=>Date.parse(z.date)-Date.parse(a.date))))throw Error('Bu tarayıcı kayda izin vermiyor.');drawLog();said.textContent=fresh.length+' deneme eklendi.'}catch(e){said.textContent=e instanceof SyntaxError||!e.message?'Dosya okunamadı.':e.message}file.value=''};
  drawLog=()=>{
   drawEvidence();
   const all=trials();host.replaceChildren();
   if(!all.length){host.append(make('p','Henüz deneme yok. Bir tasarımda Deneme günlüğüne ekle düğmesine basın.','muted'));return}
   const update=(id,fn)=>{const now=trials(),t=now.find(x=>x.id===id);if(t){fn(t);store(LOG,now)}};
   for(const t of all)fold(host,new Date(t.date).toLocaleDateString('tr-TR')+' · '+t.title,box=>{
    const g=make('div',null,'mentorGrid'),advice=make('div',null,'mentorAnswer'),seen={...t.seen};advice.setAttribute('role','status');
    for(const [key,label,options] of M.OBSERVE[t.family]){const s=select(options,label);s.value=seen[key]||options[0][0];seen[key]=s.value;s.onchange=()=>{seen[key]=s.value};g.append(labelled(label,s))}
    const smell=select([['ok','Normal'],['bad','Bozuk koku, köpük veya küf']],'Koku');smell.value=seen.smell||'ok';seen.smell=smell.value;smell.onchange=()=>{seen.smell=smell.value};g.append(labelled('Koku',smell));
    const ph=make('input');ph.className='input';ph.inputMode='decimal';ph.value=seen.ph||'';ph.oninput=()=>{seen.ph=ph.value};g.append(labelled('Ölçülen ürün pH · varsa',ph));
    const note=make('textarea');note.className='input';note.rows=2;note.maxLength=2000;note.value=t.note||'';
    if(t.rows.length)box.append(table(['Hammadde','%','Tartım'],t.rows.map(x=>[x.name,f(x.pct),M.kg(x.kg)]),[1,2]));
    box.append(g,labelled('Notum',note),button('Kaydet ve sonraki adımı söyle',()=>{
     update(t.id,x=>{x.seen={...seen};x.note=note.value});drawEvidence();const n=M.nextTrial(t,seen);advice.replaceChildren(make('h5',n.stop?'Durun':'Sıradaki deneme · her seferinde yalnız bir değişiklik'));
     n.steps.forEach((x,i)=>{const s=make('section');s.append(make('strong',(i+1)+'. '+x.change),make('p',x.why));if(x.rows)s.append(table(['Hammadde','%','Tartım'],x.rows.map(y=>[y.name,f(y.pct),M.kg(y.kg)]),[1,2]),button('Bunu yeni deneme olarak ekle',()=>{const now=trials();if(now.length>=200){said.textContent='Günlük dolu. Önce eski denemeleri silin.';return}now.unshift({...t,id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),date:new Date().toISOString(),title:t.title.replace(/ · deneme \d+$/,'')+' · deneme '+(1+Number(/deneme (\d+)$/.exec(t.title)?.[1]||1)),rows:x.rows,seen:{},note:''});store(LOG,now);drawLog()}));advice.append(s)});
    },'btn btn-primary'),advice,button('Bu denemeyi sil',()=>{if(confirm('Bu deneme kaydı silinsin mi?')){store(LOG,trials().filter(x=>x.id!==t.id));drawLog()}}));
   });
   host.append(button('Günlüğü dosyaya kaydet',()=>{const a=make('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(trials(),null,1)],{type:'application/json'}));a.download='chemlab-deneme-gunlugu.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}));
  };
  b.append(make('p','Kayıtlar yalnız bu tarayıcıda durur. Tarayıcı verisi silinirse kaybolur, düzenli olarak dosyaya kaydedin.','muted'),host,labelled('Kayıtlı günlüğü geri yükle',file),said);drawLog();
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
  const run=()=>{const kg=Number(amount.value.trim().replace(',','.'));if(amount.value.trim()&&!(kg>0&&kg<=100000)){out.textContent='Kilogramı 0 ile 100.000 arasında yazın.';return}
   results(out,{text:ask.value,family,vegan:vegan.checked,halal:halal.checked,...amount.value.trim()?{batchKg:kg}:{}});out.scrollIntoView({block:'nearest'})};
  const setFamily=k=>{family=k;[...kinds.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(FAMILY[i][0]===k)));ask.placeholder=HINT[k];ex.replaceChildren(...EX[k].map(t=>button(t,()=>{ask.value=t;run()})))};
  for(const [k,t] of FAMILY)kinds.append(button(t,()=>setFamily(k)));
  const checks=make('div',null,'mentorChecks');for(const [n,t] of [[vegan,' Vegan'],[halal,' Helal']]){const l=make('label',null,'mentorCheck');l.append(n,t);checks.append(l)}
  const amount=make('input');amount.className='input';amount.inputMode='decimal';amount.placeholder='Boşsa 1 kg deneme';amount.id='mentorKg';checks.append(labelled('Kaç kg?',amount));
  const go=make('div',null,'mentorActions');go.append(button('Benim için tasarla',run,'btn btn-primary'));
  if(deep)go.append(button('Aynı talebi derin AI raporuna aktar',()=>{if(!ask.value.trim()){ask.focus();return}deep(ask.value.trim())}));
  ask.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();run()}});
  body.append(kinds,ask,ex,checks,go,out);setFamily('colour');
  const tools=make('div',null,'mentorTools');body.append(tools);
  fold(tools,'Deneme günlüğü',log);fold(tools,'Kendi reçetemi denetle',checker);fold(tools,'Hammadde rehberi · '+C.items.length+' madde',guide);fold(tools,'Renk seyreltme hesabı',dilute);fold(tools,'Elimdeki hammaddeler',stockPanel);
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
