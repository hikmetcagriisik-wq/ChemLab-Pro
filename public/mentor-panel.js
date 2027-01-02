'use strict';
// Screen for the local mentor. Everything is computed on the device. A model is contacted only
// after a click, with the anonymous summary shown next to the button.
(function(){
 const M=window.CLMentor,C=window.CLCatalog,L=window.CLColumn,H=window.CLHybrid,E=window.CLEval,S=window.CLStudio,V=window.CLEvidence;if(!M||!C||!L||!H||!E||!S||!V)return;
 const make=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
 const button=(text,fn,cls='btn')=>{const b=make('button',text,cls);b.type='button';b.onclick=fn;return b};
 const fold=(parent,title,fn,open=false)=>{const d=make('details',null,'mentorFold');d.append(make('summary',title));const box=make('div');let done=false;const fill=()=>{if(!done){done=true;fn(box)}};if(open){d.open=true;fill()}d.addEventListener('toggle',()=>{if(d.open)fill()});d.append(box);parent.append(d);return d};
 const list=(items,cls)=>{const u=make('ul',null,cls);for(const x of items)u.append(make('li',x));return u};
 const f=(v,d=2)=>Number(v).toLocaleString('tr-TR',{maximumFractionDigits:d});
 const LEVEL={ok:'Uygun',warn:'Dikkat',stop:'DUR'};
 const badge=level=>make('span',LEVEL[level],'mentorBadge '+level);
 const labelled=(text,node)=>{const l=make('label',text);l.append(node);return l};
 const select=(options,label)=>{const s=make('select');s.className='input';s.setAttribute('aria-label',label);for(const [v,t] of options)s.add(new Option(t,v));return s};
 const FAMILY=[['colour','Renklendirici'],['seasoning','Çeşni'],['aroma','Aroma verici'],['glaze','Parlatıcı'],['extraction','Ekstraksiyon']];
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
 function fillTabs(result,index,only,quiet){
  const all=M.fills(result,index),out=[];
  for(const [tab,values] of Object.entries(all)){
   if(only&&tab!==only||quiet&&tab==='food')continue;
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
  box.append(grid,make('p','Yol: '+[...o.steps.map(s=>s.title),...['osa_starch','gum_arabic'].includes(o.profile.spray.carrier)?['Taşıyıcıyla homojenize et']:[],'Kurut','Elek, metal dedektörü, dolum'].join(' → '),'muted'));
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
 /* ---- live desk: both apps join one room through the ChemLab connector, no key ---- */
 const GUEST={claude:{name:'Claude',home:'https://claude.ai/new',open:q=>'https://claude.ai/new?q='+encodeURIComponent(q)},chatgpt:{name:'ChatGPT',home:'https://chatgpt.com/',open:q=>'https://chatgpt.com/?q='+encodeURIComponent(q)}};
 const invite=(code,who)=>'ChemLab bağlayıcısındaki ortak masaya katıl. Masa kodu: '+code+'. Sen '+GUEST[who].name+' uzmanısın, araçlarda uzman değeri "'+who+'".\n1. masa_oku aracını bu kod ve uzman değeriyle çağır, taslağı ve karşı görüşü oku.\n2. Önemli iddialar için güvenilir makale ve resmî kaynak ara.\n3. Görüşünü masa_yaz ile yaz. Dönen kural motoru sonucunu dikkate al.\n4. masa_oku aracını bekle_sn 40 ile çağırıp karşı uzmanı bekle, yanıtını denetle ve yeniden yaz. Durum "uzlaştı" veya "tur sınırı" olana kadar sürdür.\nSonunda ortak kararı Türkçe ve kısa özetle. masa_oku aracı sende yoksa tahmin yürütme, bana ChemLab ekranındaki “Sıra” kutusunu kullanmamı söyle.';
 function liveDesk(box,result,index,adopt,out,topic){
  const r=result.routes[index],host=make('section',null,'mentorLive'),said=make('p',null,'mentorNote'),talk=make('div',null,'mentorTalk'),acts=make('div',null,'mentorActions'),turn=make('p',null,'mentorNote');said.setAttribute('role','status');talk.setAttribute('aria-live','polite');
  host.append(make('h5','Canlı masa · API anahtarı yok'),make('p','Kendi Claude ve ChatGPT uygulamanız aynı masaya oturur, birbirini okur ve yanıtlar. Hesap motoru her öneriyi sınar. Bağlayıcı eklemeden de çalışır, ekran sıradaki adımı söyler.','muted'),acts,said,turn,talk);box.append(host);
  let timer=null,last=0,all=[],turnOf='claude',hands=()=>{};
  const call=async(path,body)=>{const x=await fetch('/api/room'+path,{...body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{},cache:'no-store',signal:AbortSignal.timeout(20000)}),d=await x.json().catch(()=>null);if(!x.ok||!d?.ok)throw Object.assign(Error(d?.error||'Masaya ulaşılamadı.'),{gone:x.status===404});return d};
  const paint=d=>{
   for(const m of d.messages)if(m.n>last){last=m.n;all.push(m);
    const s=make('section',null,m.who),h=make('div');h.append(make('strong',m.n+'. '+m.provider),badge(m.verdict==='onay'?'ok':'warn'));h.lastChild.textContent=m.verdict==='onay'?'Onaylıyor':'Değişiklik istiyor';s.append(h,make('p',m.opinion.summary));
    if(m.opinion.objections.length)s.append(make('small','İtiraz'),list(m.opinion.objections));
    for(const c of m.checks){const p=make('p');p.append(badge(c.level),' '+c.label+(c.notes.length?' · '+c.notes.join(' '):''));s.append(p)}talk.append(s)}
   const done=d.state!=='sürüyor',was=turnOf;turnOf=done?'':d.turn;if(turnOf!==was)hands();
   turn.textContent=done?(d.state==='uzlaştı'?'İki uzman uzlaştı. Ortak karar aşağıda.':'Görüşme tamamlandı, tam uzlaşma yok. Farkları aşağıda görün.'):'Sıra: '+(GUEST[d.turn]?.name||'')+(all.length?'':'. Uygulamayı açıp başlatın.');
   const latest=['claude','chatgpt'].map(w=>all.filter(m=>m.who===w).at(-1)).filter(Boolean);
   if(d.messages.length&&latest.length===2)board(out,result,index,latest.map(m=>({...m.opinion,provider:m.provider})),adopt);
   return done;
  };
  const poll=async()=>{clearTimeout(timer);if(!host.isConnected||!r.room)return;
   if(!document.hidden)try{if(paint(await call('/'+r.room+'?after='+last)))return}catch(e){turn.textContent=e.message;if(e.gone){r.room=null;draw();return}}
   timer=setTimeout(poll,4000)};
  function draw(){
   acts.replaceChildren();
   if(!r.room){acts.append(button('Canlı masayı aç',async()=>{said.textContent='Masa hazırlanıyor.';try{r.room=(await call('',{packet:summary(result,index)})).code;last=0;all=[];turnOf='claude';talk.replaceChildren();said.textContent='';draw();void poll()}catch(e){said.textContent=e.message}},'btn btn-primary'));return}
   const code=make('p',null,'mentorCode');code.append('Masa kodu ',make('strong',r.room));acts.append(code);
   // Works on any account: the question travels by link or clipboard, the answer comes back by paste.
   const hand=make('section',null,'mentorHand');acts.append(hand);
   const t=make('textarea');t.className='input';t.rows=4;t.maxLength=60000;t.placeholder='Yanıtın tamamını buraya yapıştırın';
   const put=async text=>{if(!text.trim()){said.textContent='Önce yanıtı kopyalayın.';return}try{const d=await call('/'+r.room,{who:turnOf,text});t.value='';said.textContent='Yanıt masaya kondu ve hesapla sınandı.';if(paint(d))clearTimeout(timer)}catch(e){said.textContent=e.message}};
   hands=()=>{
    const g=GUEST[turnOf];if(!g){hand.hidden=true;return}hand.hidden=false;
    const other=all.filter(m=>m.who!==turnOf).at(-1),q=H.relay(turnOf==='claude'?'claude':'openai',summary(result,index),topic.value,other?.opinion||null),link=g.open(q),typed=t.value,a=make('a','1. '+g.name+'’'+(turnOf==='claude'?'u':'yi')+' aç, soruyu gönder','btn btn-primary');
    a.href=link.length<7500?link:g.home;a.target='_blank';a.rel='noopener noreferrer';a.onclick=()=>{void copy(q,said).then(()=>{if(said.textContent==='Kopyalandı.')said.textContent='Soru kopyalandı. '+g.name+' kutusu boş açılırsa yapıştırıp gönderin.'})};
    t.setAttribute('aria-label',g.name+' yanıtı');t.value=typed;
    const row=make('div',null,'mentorActions');row.append(a,button('2. Kopyaladığım yanıtı masaya koy',async()=>{let x=t.value;if(!x.trim())try{x=await navigator.clipboard.readText()}catch{said.textContent='Yanıtı aşağıdaki kutuya yapıştırıp düğmeye yeniden basın.';t.focus();return}if(x.trim()===q.trim()){said.textContent='Panoda hâlâ soru var. '+g.name+' yanıtını kopyalayın.';return}await put(x)}));
    hand.replaceChildren(make('strong','Sıra '+g.name+'’'+(turnOf==='claude'?'da':'de')+' · bağlayıcı gerekmez'),row,t)};
   hands();
   fold(acts,'Otomatik yol · ChemLab bağlayıcısı ekliyse',b=>{
    b.append(make('p','İki uygulama masaya kendisi bağlanır, siz kopyalamazsınız. “Araç bulunamadı” derse bağlayıcıyı kaldırıp yeniden ekleyin: '+location.origin+'/mcp. ChatGPT’de geliştirici modu gerekir ve hesap türünüzde olmayabilir.'));
    const row=make('div',null,'mentorActions');for(const who of ['claude','chatgpt']){const a=make('a',GUEST[who].name+(who==='claude'?'’u masaya çağır':'’yi masaya çağır'),'btn');a.href=GUEST[who].open(invite(r.room,who));a.target='_blank';a.rel='noopener noreferrer';row.append(a,button(GUEST[who].name+' metnini kopyala',()=>copy(invite(r.room,who),said)))}b.append(row)});
  }
  topic.addEventListener('change',()=>hands());draw();if(r.room){last=0;void poll()}
  return {first:()=>all.filter(m=>m.who==='claude').at(-1)?.opinion||null};
 }
 function consult(box,result,index,adopt){
  const out=make('div',null,'mentorAnswer');out.setAttribute('role','status');
  const flow=make('ol',null,'mentorFlow');for(const [t,d] of [['Claude','Formülü ve kimyayı inceler, değişiklik önerir'],['ChatGPT','Prosesi inceler, Claude’un hatasını arar'],['Hesap motoru','Her öneriyi reçetede dener'],['Siz','Seçer, 1 kg denersiniz']]){const li=make('li');li.append(make('strong',t),make('span',d));flow.append(li)}
  const topic=select([['better','Reçeteyi daha doğru hale getir'],['risk','Riskleri ve hataları bul'],['process','Prosesi değerlendir'],['rules','Mevzuatta neyi doğrulamalıyım?'],['teach','Bana sıfırdan öğret']],'Danışma konusu');
  box.append(flow,labelled('Ne yapsınlar?',topic));const desk=liveDesk(box,result,index,adopt,out,topic);
  const seen=H.result(result.routes[index],trials());if(seen)box.append(make('p','Bu reçetenin son deneme sonucu da uzmanlara iletilir.','mentorNote'));
  const row=make('div',null,'mentorActions'),note=make('p','Bağlantılar denetleniyor.','mentorNote');
  const buttons=[];
  const ask=async mode=>{
   const key=token();
   buttons.forEach(b=>b.disabled=true);out.textContent='Uzman yanıtı bekleniyor. İki uzman için üç dakika sürebilir.';
   try{
    const r=await fetch('/api/mentor',{method:'POST',headers:{'Content-Type':'application/json',...key?{Authorization:'Bearer '+key}:{}},body:JSON.stringify({packet:summary(result,index),topic:topic.value,mode,...mode==='openai'&&desk.first()?{first:desk.first()}:{}}),signal:AbortSignal.timeout(180000)});
    const d=await r.json().catch(()=>null);
    if(r.status===401)out.textContent='Erişim anahtarı gerekli. Üstteki AI ayarları düğmesinden uygulama anahtarınızı girin.';
    else if(r.status===403)out.textContent='Bu oturum türünde hızlı soru kapalı. Aşağıdaki anahtarsız yolu kullanın.';
    else if(!r.ok||!d?.ok)out.textContent=d?.error||'Yanıt alınamadı. Yerel danışman çalışmaya devam eder.';
    else board(out,result,index,[...mode==='openai'&&desk.first()?[{...desk.first(),provider:'Claude'}]:[],...d.answers.map(a=>({...a,provider:a.provider==='OpenAI'?'ChatGPT':a.provider,changes:a.changes||[]}))],adopt,d.warning);
   }catch(e){out.textContent=e.name==='TimeoutError'?'Yanıt süresi doldu. Otomatik tekrar yapılmadı.':'Sunucuya ulaşılamadı. Yerel danışman çalışmaya devam eder.'}
   finally{void status()}
  };
  const gpt=button('ChatGPT ile sor · 1 çağrı',()=>ask('openai')),claude=button('Claude ile sor · 1 çağrı',()=>ask('claude')),both=button('Claude + ChatGPT · 2 çağrı',()=>ask('both'));buttons.push(gpt,claude,both);row.append(both,gpt,claude);
  async function status(){
   let s={};try{const r=await fetch('/api/mentor/status',{cache:'no-store',signal:AbortSignal.timeout(20000)});if(r.ok)s=await r.json()}catch{}
   gpt.disabled=!s.openai;claude.disabled=!s.claude;both.disabled=!(s.openai&&s.claude);
   note.textContent=s.openai&&s.claude?'İki uzman da bağlı. Tek düğmeyle ortak karar alabilirsiniz.':s.openai?'ChatGPT bağlı. Claude’u üstteki canlı masadan anahtarsız katabilirsiniz.':s.claude?'Claude bağlı. ChatGPT bağlantısı kapalı.':'API bağlantısı yok. Üstteki canlı masa anahtar istemez.';
  }
  gpt.disabled=claude.disabled=both.disabled=true;void status();
  const api=make('section',null,'mentorBridge');api.append(make('strong','API ile tek düğme'),make('p','Sunucudaki anahtarla çalışır, çağrı başına ücret hesabınıza yansır. Masada Claude görüşü varsa ChatGPT onu denetler.','muted'),row,note);box.append(api);
  fold(box,'Gönderilecek özeti gör',b=>{const p=make('pre',JSON.stringify(summary(result,index),null,1));b.append(make('p','Yazdığınız cümle, kendi reçeteniz, fiyatlarınız, notlarınız ve hammadde listeniz gönderilmez.','muted'),p)});
  // Key-free path: the person carries both questions to their own apps. Pasted text stays on this screen.
  const bridge=make('div'),got={};
  bridge.append(make('p','Bağlayıcı kullanmadan, yanıtları elle taşıyarak çalışır. API ücreti yoktur. Sırayla ilerleyin.','muted'));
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
  fold(box,'Kopyala-yapıştır ile ilerle',b=>b.append(bridge));box.append(out);
 }
 let drawEvidence=()=>{};
 function proof(host,r){
  const d=make('div',null,'mentorProof');host.append(d);
  drawEvidence=()=>{const e=H.evidence(r,trials()),o=make('ol');d.replaceChildren(make('strong','Kanıt düzeyi '+e.done+' / '+e.total));
   for(const s of e.steps){const li=make('li',(s.done?'✓ ':'○ ')+s.title,s.done?'done':'');o.append(li)}d.append(o,make('p','Sıradaki: '+e.next));if(e.failed)d.append(make('p',e.failed+' deneme beklenen sonucu vermedi. Günlükteki öneriyi uygulayın.','mentorWatch'))};
  drawEvidence();
 }
 /* ---- evaluation card ---- */
 const STATE={ok:'Uygun',warn:'Koşullu',stop:'Uygun değil'};
 const meter=x=>{const d=make('div',null,'mentorScore '+x.level),h=make('div'),p=make('progress');p.max=100;p.value=x.score;p.setAttribute('aria-label',x.name+' '+x.score+' / 100');h.append(make('span',x.name),make('strong',x.score+' · '+STATE[x.level]));d.append(h,p,make('small',E.ENGINES[x.engine].name));return d};
 function evaluation(b,r,result){
  const e=r.evaluation,g=make('div',null,'mentorScores');for(const x of e.scores)g.append(meter(x));
  b.append(g,make('p','Puan, kural sonuçlarının özetidir. Reçetenin başarılı olma olasılığı değildir.','muted'));
  b.append(make('h5','İki motor nasıl karar verdi?'));const talk=make('div',null,'mentorTalk');for(const x of e.dialogue){const s=make('section',null,x.engine);s.append(make('strong',(x.engine==='both'?'Ortak karar':E.ENGINES[x.engine].name)+' · '+x.step),make('p',x.text));talk.append(s)}b.append(talk,make('p','Bu iki motor cihazınızdaki sabit uzman kurallarıdır, internet ve anahtar istemez. Gerçek Claude ve ChatGPT için Uzman masası sekmesini açın.','muted'));
  b.append(make('h5','Bu reçete neden onaylandı?'),list(e.why));
  if(e.guards.length)b.append(make('h5','Hangi hammadde hangi riski önledi?'),list(e.guards));
  if(e.solutions.length)b.append(make('h5','Risk ve çözüm notu'),table(['Risk','Çözüm'],e.solutions.map(x=>[x.risk,x.fix])));
  b.append(make('h5','Alternatifler hangi koşulda daha avantajlı?'),table(['Seçenek','Daha iyi olduğu koşul'],result.routes.filter(x=>x!==r).slice(0,9).map(x=>[x.title,x.evaluation.better])));
  proof(b,r);
  const worst=r.review.filter(a=>a.level!=='ok').length;
  fold(b,'10 uzman kuralının denetimi · '+(worst?worst+' uzman uyardı':'uyarı yok'),x=>{const q=make('div',null,'mentorAgents');for(const a of r.review){const c=make('section'),h=make('div');h.append(make('strong',a.name),badge(a.level));c.append(h,make('small',a.scope),list(a.notes.map(n=>n.text)));q.append(c)}x.append(q)});
 }
 function lessons(b,r){
  b.append(make('p','Her hammaddenin ne olduğu, neden bu oranda olduğu ve oran kayarsa ne olacağı.','muted'));const g=make('div',null,'mentorTeach');
  for(const x of r.teach){const s=make('section'),h=make('div');h.append(make('strong',x.name),make('b','%'+f(x.pct)));s.append(h,make('p',x.what+'.'));const d=make('dl');for(const [k,v] of [['Görevi',x.job],['Neden bu oran?',x.why],['Az olursa',x.low],['Çok olursa',x.high],['Dikkat',x.watch]])d.append(make('dt',k),make('dd',v));s.append(d);g.append(s)}b.append(g);
 }
 /* ---- published findings behind a recipe ---- */
 const papers=list=>{const u=make('ul',null,'mentorPapers');for(const x of list){const li=make('li');if(x.text)li.append(make('p',x.text));const a=make('a',x.title+(x.year?' ('+x.year+')':''));a.href=x.url;a.target='_blank';a.rel='noopener noreferrer';li.append(a);if(x.use)li.append(make('small','Uygulamada: '+x.use));u.append(li)}return u};
 function science(b,r,brief){
  const ids=V.topics(r,brief),known=V.facts(ids),live=make('div'),why=V.stress(r,brief);
  if(r.cited?.length)b.append(make('h5',r.author+' bu kaynaklara dayandığını yazdı'),papers(r.cited));
  b.append(make('h5','Bu renkle ilgili yayımlanmış bulgular'));
  b.append(known.length?papers(known):make('p','Bu madde için hazır bulgu kaydı yok. Aşağıdaki aramayı kullanın.'));
  if(known.length)b.append(make('p','Bulgular makale özetlerinden alındı, tam metinleri okunmadı. Koşullar sizinkinden farklı olabilir.','muted'));
  const ask=button('Güncel makaleleri ara · ücretsiz',async()=>{ask.disabled=true;live.textContent='Makale dizininde aranıyor.';
   const got=await Promise.allSettled(ids.map(async id=>{const x=await fetch('/api/mentor/evidence?topic='+id+'&why='+why,{cache:'no-store',signal:AbortSignal.timeout(25000)}),d=await x.json().catch(()=>null);if(!x.ok||!d?.ok)throw Error(d?.error||'Makale dizinine ulaşılamadı.');return d.papers}));
   const seen=new Set(known.map(x=>x.url)),all=got.flatMap(x=>x.status==='fulfilled'?x.value:[]).filter(x=>!seen.has(x.url)&&seen.add(x.url));ask.disabled=false;
   if(all.length)live.replaceChildren(papers(all),make('p','Cümleler makale özetinden otomatik seçildi ve İngilizcedir. Bağlantıyı açıp bütününü okuyun.','muted'));
   else live.textContent=got.every(x=>x.status==='rejected')?got[0]?.reason?.message||'Arama yapılamadı.':'Bu konu için yeni kayıt bulunamadı.'});
  if(ids.length)b.append(ask,make('p','Aramaya yalnız genel İngilizce konu adı gider: '+ids.map(id=>V.query(id,why).join(' + ')).join(' · '),'muted'),live);
 }
 /* ---- design from an empty page: the model writes, the engine decides ---- */
 function studio(host,d,add){
  const s=make('section',null,'mentorStudio'),said=make('p',null,'mentorNote'),out=make('div'),acts=make('div',null,'mentorActions'),pack=S.packet(d.brief),ids=V.topics(d.routes[0],d.brief),base=V.facts(ids);
  let turn='claude',first=null,live=[];said.setAttribute('role','status');
  s.append(make('h4','Yapay zekâya sıfırdan tasarlat'),make('p','Hazır şablon kullanmaz. Hedefinizi, '+S.menu(d.brief).length+' maddelik listeyi ve makale bulgularını alır, üç yeni reçete ve üç yeni ürün tasarlar. İkinci yapay zekâ ilkini denetler. Hesap motoru hatalı olanı eler.','muted'));
  const all=()=>[...base,...live].slice(0,8);
  const take=(p,who,sources)=>{
   const j=S.judge(p,d.brief,{by:GUEST[who].name,papers:sources});first=p;
   const box=make('section',null,'mentorStudioOut');box.append(make('h5',j.by+' ne düşündü?'),make('p',j.analysis||'Gerekçe yazmadı.'));
   box.append(make('p',(j.routes.length?j.routes.length+' tasarım denetimden geçti ve yukarıdaki seçeneklere eklendi.':'Hiçbir tasarım denetimden geçmedi.')+(j.rejected.length?' '+j.rejected.length+' tasarım elendi.':''),j.routes.length?'mentorPass':'mentorWatch'));
   if(j.rejected.length)fold(box,'Elenenler ve nedeni',b=>b.append(table(['Tasarım','Neden'],j.rejected.map(x=>[x.title,x.why.join(' ')]))));
   if(j.products.length)fold(box,j.by+' ürün önerileri · '+j.products.length,b=>{for(const x of j.products){b.append(make('h5',x.title),make('p',x.what+' '+x.why));if(x.rows.length)b.append(table(['Malzeme','%'],x.rows.map(y=>[y.name,f(y.pct)]),[1]));if(x.rows.length&&!x.balanced)b.append(make('p','Toplam %'+f(x.total)+'. Bu tarif dengeli değil, olduğu gibi denemeyin.','mentorWatch'));if(x.watch)b.append(make('p','Dikkat: '+x.watch,'muted'))}b.append(make('p','Ürün tarifleri hammadde kataloğuyla denetlenmedi. Fikir olarak kullanın.','muted'))},true);
   out.append(box);turn=who==='claude'?'chatgpt':'claude';draw();add(j.routes);
  };
  function draw(){
   const g=GUEST[turn],q=S.relay(turn==='claude'?'claude':'openai',pack,all(),first),link=g.open(q),a=make('a','1. '+g.name+(turn==='claude'?'’u':'’yi')+' aç, soruyu gönder','btn btn-primary'),t=make('textarea');
   a.href=link.length<7500?link:g.home;a.target='_blank';a.rel='noopener noreferrer';a.onclick=()=>{void copy(q,said).then(()=>{if(said.textContent==='Kopyalandı.')said.textContent='Soru kopyalandı. '+g.name+' açılınca kutuya yapıştırıp gönderin.'})};
   t.className='input';t.rows=3;t.maxLength=80000;t.placeholder='Yanıtın tamamını buraya yapıştırın';t.setAttribute('aria-label',g.name+' tasarım yanıtı');
   const row=make('div',null,'mentorActions'),other=button((turn==='claude'?'ChatGPT':'Claude')+' ile yap',()=>{turn=turn==='claude'?'chatgpt':'claude';draw()});
   row.append(a,button('2. Kopyaladığım yanıtı oku ve denetle',async()=>{let x=t.value;if(!x.trim())try{x=await navigator.clipboard.readText()}catch{said.textContent='Yanıtı kutuya yapıştırıp düğmeye yeniden basın.';t.focus();return}if(!x.trim()||x.trim()===q.trim()){said.textContent='Önce '+g.name+' yanıtını kopyalayın.';return}try{const p=S.read(x);said.textContent='';take(p,turn,all())}catch(e){said.textContent=e.message}}),other);
   acts.replaceChildren(make('strong',(first?'Sıra '+g.name+(turn==='claude'?'’da':'’de')+' · ilk tasarımı denetleyip kendi önerisini verecek':'Kendi hesabınızla · API ücreti yok')),row,t);
  }
  const api=button('ChatGPT API ile tek düğme · 1 ücretli çağrı',async()=>{
   const key=token();api.disabled=true;said.textContent='Makaleler toplanıyor ve tasarlanıyor. Üç dakika sürebilir.';
   try{const r=await fetch('/api/mentor/design',{method:'POST',headers:{'Content-Type':'application/json',...key?{Authorization:'Bearer '+key}:{}},body:JSON.stringify({packet:pack,...first?{first}:{}}),signal:AbortSignal.timeout(200000)}),x=await r.json().catch(()=>null);
    if(r.status===401)said.textContent='Erişim anahtarı gerekli. Üstteki AI ayarları düğmesinden uygulama anahtarınızı girin.';
    else if(!r.ok||!x?.ok)said.textContent=x?.error||'Yanıt alınamadı. Anahtarsız yolu kullanabilirsiniz.';
    else{const p=S.proposal(x.design);if(!p)throw Error('Yanıtta okunabilir reçete yok.');said.textContent=x.usage?.input!=null?'Kullanım: '+f(x.usage.input,0)+' giriş, '+f(x.usage.output??0,0)+' çıkış token.':'';take(p,'chatgpt',(x.papers||[]).filter(y=>/^https:\/\//.test(y?.url||'')))}
   }catch(e){said.textContent=e.name==='TimeoutError'?'Yanıt süresi doldu. Otomatik tekrar yapılmadı.':e.message||'Sunucuya ulaşılamadı.'}finally{api.disabled=false}});
  s.append(acts,said);draw();
  fold(s,'API ile tek düğme',b=>b.append(make('p','Sunucudaki OpenAI anahtarını kullanır, ücreti hesabınıza yansır. Önce ücretsiz makale araması yapar, sonra tek çağrı gönderir.','muted'),api));
  fold(s,'Gönderilecek bilgiyi gör',b=>b.append(make('p','Yazdığınız cümle, parti miktarı, reçeteleriniz ve fiyatlarınız gitmez. Hedef kodları, genel madde listesi ve makale başlıkları gider.','muted'),make('pre',JSON.stringify(S.context(pack).data.hedef,null,1))));
  s.append(out);host.append(s);
 }
 /* ---- other products that answer the same wish ---- */
 function ideas(host,d){
  if(!d.ideas?.length)return;const s=make('section',null,'mentorIdeas'),g=make('div',null,'mentorIdeaGrid');s.append(make('h4','Alternatif ürünler'),make('p','Aynı rengin başka tonu değil, satabileceğiniz farklı ürünler. Her birinin deneme reçetesi hazır.','muted'));
  for(const x of d.ideas){const c=make('article');c.append(make('strong',x.title),make('p',x.what),make('p',x.better,'mentorIdeaWhy'));
   fold(c,'Deneme reçetesi',b=>b.append(table(['Malzeme','%','1 kg için'],x.rows.map(y=>[y.name,f(y.pct),f(y.pct*10,1)+' g']),[1,2]),make('p','Dikkat: '+x.watch,'mentorWatch')));
   c.append(button('Bunun rengini tasarla',()=>panel.design(x.ask)));g.append(c)}
  s.append(g);host.append(s);
 }
 function facts(rows){const d=make('dl',null,'mentorSpec');for(const [k,v] of rows){const x=make('div');x.append(make('dt',k),make('dd',v));d.append(x)}return d}
 function route(result,index,host,redraw,adopt){
  const r=result.routes[index],e=r.evaluation;host.replaceChildren();
  const head=make('div',null,'mentorRouteHead'),tags=make('div',null,'mentorTags');tags.append(make('span','Genel puan '+e.total,'mentorFit '+e.level),make('span',r.form));if(r.author)tags.append(make('span',r.author+' tasarladı','clean'));if(r.clean)tags.append(make('span','E-kodsuz','clean'));if(r.score<50)tags.append(make('span','Ürününüze uyumu düşük','low'));
  head.append(make('h4',r.title),tags);host.append(head);
  const pass=make('p',null,'mentorPass');pass.append(make('strong','Çift motor denetiminden geçti. '),(r.corrected?'Otomatik düzeltildi: '+r.corrected.join(' '):r.line?'Çözücü oranı, süre, sıcaklık, koyulaştırma, sprey besleme ve ürün sınıfı denetlendi.':(result.brief.family==='colour'?'Renk tonu, pH, ısı, faz':'Faz, alerjen, mevzuat')+', %100 kütle ve proses sınırları denetlendi.'));host.append(pass);
  const notes=e.solutions;if(notes.length){const s=make('div',null,'mentorRisk');s.append(make('strong','Risk ve çözüm notu'));const u=make('ul');for(const x of notes.slice(0,3)){const li=make('li',x.risk+' ');li.append(make('b','Çözüm: '),x.fix);u.append(li)}s.append(u);if(notes.length>3)s.append(make('p',(notes.length-3)+' not daha Değerlendirme sekmesinde.','muted'));host.append(s)}
  const bar=make('div',null,'mentorTabs'),box=make('div',null,'mentorPane');bar.setAttribute('role','tablist');bar.setAttribute('aria-label','Reçete ayrıntıları');box.setAttribute('role','tabpanel');
  const TABS=[
   [r.line?'Hat hesabı':'Reçete',b=>{
    if(r.from){const was=new Map(r.from.map(x=>[x.id,x.pct])),now=new Map(r.rows.map(x=>[x.id,x.pct]));fold(b,'İlk reçeteyle karşılaştır',q=>q.append(table(['Hammadde','Önce %','Şimdi %'],[...new Set([...was.keys(),...now.keys()])].map(id=>[C.get(id).name,was.has(id)?f(was.get(id)):'—',now.has(id)?f(now.get(id)):'çıkarıldı']),[1,2])),true)}
    if(r.rows.length){
     const have=stock();
     b.append(table(['Hammadde','%','Tartım','Ne işe yarar'],r.rows.map(x=>{const n=make('span',x.name);if(have.has(x.id))n.append(make('span','elinizde','mentorHave'));return [n,f(x.pct),M.kg(x.kg),x.role]}),[1,2]));
     if(have.size){const miss=r.rows.filter(x=>!have.has(x.id)&&x.id!=='water');b.append(make('p',miss.length?'Listenizde bulunmayan: '+miss.map(x=>x.name).join(', '):'Bütün hammaddeler listenizde var.','muted'))}
     b.append(make('p',r.dose,'mentorNote'));
    }
    if(r.line)linePanel(b,result,index,redraw);
    if(r.reasons)b.append(make('h5',r.author+' bu oranları neden seçti?'),table(['Hammadde','Neden'],r.reasons.map(x=>[x.name,x.why||'Neden yazılmadı'])));
    if(r.use)b.append(make('h5','Müşteriye kullanım bilgisi'),list(['Kullanım yeri: '+r.use.app+'.','Ekleme anı: '+r.use.when,...result.brief.base?[result.brief.base]:[]]));
    if(r.good.length)b.append(make('p',r.good.join(' ')));if(r.bad.length)b.append(list(r.bad,'mentorBad'));
    if(r.spec?.length)b.append(make('h5','Teknik değerler'),facts(r.spec));
    if(r.products)b.append(make('h5','Bu renkle ne üretebilirim?'),(()=>{const a=make('div',null,'mentorActions');for(const p of r.products)a.append(button(p.label,()=>panel.design(p.ask)));return a})());
   }],
   ['Yapılış',b=>{if(r.plant)b.append(make('h5','Fabrikada üretim prosesi'),table(['Aşama','Ayar','Kabul değeri'],r.plant.rows),make('p','Beklenen çıktı ≈ '+f(r.plant.out,1)+' kg ('+r.plant.loss+').','muted'),make('h5','Laboratuvar denemesi'));b.append(stepList(r.steps),make('p','Ekipman: '+r.equipment,'muted'));if(r.feedSteps)b.append(make('h5','Sprey kurutma besleme çözeltisi'),stepList(r.feedSteps));b.append(make('h5','Sorun çıkarsa'),table(['Belirti','Olası neden','Çözüm'],r.risks.map(x=>[x.sign,x.cause||'—',x.fix])),make('h5','Yapılacak testler'),list(r.checks))}],
   ['Değerlendirme',b=>evaluation(b,r,result)],
   ...r.line?[]:[['Bilimsel dayanak',b=>science(b,r,result.brief)]],
   ...r.teach.length?[['Öğren',b=>lessons(b,r)]]:[],
   ['Uzman masası',b=>consult(b,result,index,adopt)],
   ...r.rows.length?[['Maliyet ve ikame',b=>{b.append(make('h5','Hammadde maliyeti'));costs(b,r);b.append(make('h5','Bu hammadde elimde yok'));missing(b,result,index)}]]:[]];
  const open=n=>{[...bar.children].forEach((b,i)=>{b.setAttribute('aria-selected',String(i===n));b.tabIndex=i===n?0:-1});box.replaceChildren();TABS[n][1](box)};
  TABS.forEach(([name],i)=>{const b=button(name,()=>open(i),'mentorTab');b.setAttribute('role','tab');bar.append(b)});
  bar.onkeydown=ev=>{const i=[...bar.children].indexOf(document.activeElement),n=ev.key==='ArrowRight'?i+1:ev.key==='ArrowLeft'?i-1:-1;if(i<0||!bar.children[n])return;ev.preventDefault();open(n);bar.children[n].focus()};
  host.append(bar,box);open(0);
  const acts=make('div',null,'mentorActions'),said=make('p',null,'mentorNote');said.setAttribute('role','status');
  const fills=M.fills(result,index),tabs=Object.keys(fills);
  if(tabs.length)acts.append(button('Sekmeleri benim yerime doldur',()=>{
   const done=fillTabs(result,index);said.replaceChildren(make('span',done.notes.join(' · ')+'. '));
   for(const t of done.tabs)said.append(button(TABNAME[t]+' sekmesini aç',()=>panel.openTool(TAB[t])));
  },'btn btn-primary'));
  acts.append(button('Üretim föyü yazdır',()=>sheet(result,index)),button('Deneme günlüğüne ekle',()=>{said.textContent=saveTrial(result,index)?'Günlüğe eklendi. Sonucu aşağıdaki Deneme günlüğü bölümüne yazın.':'Kaydedilemedi. Günlük 200 kayıtla dolu olabilir veya tarayıcı kayda izin vermiyor.';drawLog()}));
  acts.append(button('Reçeteyi kopyala',()=>copy(M.text(result,index),said)));
  host.append(acts,said);
 }
 const GROUPS=[['','Hepsi',()=>true],['clean','E-kodsuz',r=>r.clean],['water','Su bazlı',r=>['water','solubil'].includes(r.kind)],['ow','O/W emülsiyon',r=>r.kind==='ow'],['wo','W/O emülsiyon',r=>r.kind==='wo'],['oil','Yağ bazlı',r=>['oil','susp'].includes(r.kind)],['dry','Toz',r=>['dry','spray'].includes(r.kind)]];
 function results(host,input,line){
  let d;host.replaceChildren();
  input={...window.ChemOwn?.forDesign(),...input};try{d=M.design(line?{...input,line}:input)}catch(e){host.append(make('p',e.message,'mentorWatch'));return}
  const reply=d.answers?.length?list(d.answers.map(a=>a.ask+': '+a.text)):null,colour=d.brief.family==='colour',n=d.routes.length,clean=d.routes.filter(r=>r.clean).length,sum=make('div',null,'mentorSummary');
  sum.append(make('h3',n+' seçenek hazır'),make('p',(clean?clean+' seçenek E-kodsuz. ':colour?'Bu koşulda kurallardan geçen E-kodsuz seçenek yok. ':'')+(d.rejected.length?d.rejected.length+' taslak denetimde elendi. ':'')+'Bir karta dokunun, ayrıntısı altında açılsın.','muted'));if(reply){reply.className='mentorReply';sum.append(reply)}
  const go=(text,cls)=>button(text,()=>host.querySelector(cls)?.scrollIntoView({block:'start'}));if(d.brief.family!=='extraction'){const a=make('div',null,'mentorActions');a.append(go('Yapay zekâya sıfırdan tasarlat','.mentorStudio'));if(d.ideas.length)a.append(go('Alternatif ürünleri gör','.mentorIdeas'));sum.append(a)}host.append(sum);
  const filters=make('div',null,'mentorFilters'),chips=make('div',null,'mentorChips'),view=make('div',null,'mentorRoute');filters.setAttribute('role','group');filters.setAttribute('aria-label','Seçenek türü');chips.setAttribute('role','group');chips.setAttribute('aria-label','Seçenekler');
  const pick=i=>{[...chips.children].forEach((b,k)=>b.setAttribute('aria-pressed',String(k===i)));route(d,i,view,next=>results(host,input,next),next=>{d.routes.push(next);chip(next,d.routes.length-1);pick(d.routes.length-1);view.scrollIntoView({block:'start'})})};
  const chip=(r,i)=>{const b=button('',()=>{pick(i);view.scrollIntoView({block:'nearest'})}),t=make('span',null,'mentorTags');t.append(make('em',String(r.evaluation.total),'mentorFit '+r.evaluation.level),make('em',r.form));if(r.clean)t.append(make('em','E-kodsuz','clean'));b.append(make('strong',r.round?'Ortak sürüm '+r.round:r.author?r.author+' tasarımı':i===0?'Önerilen':(i+1)+'. seçenek'),make('span',r.title),t,make('small',r.better||r.evaluation.better));chips.append(b)};
  d.routes.forEach(chip);
  if(colour){const show=GROUPS.filter(g=>!g[0]||d.routes.some(g[2])&&!d.routes.every(g[2]));for(const g of show)filters.append(button(g[1],()=>{[...filters.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(show[i]===g)));[...chips.children].forEach((b,i)=>{b.hidden=!g[2](d.routes[i])});const first=d.routes.findIndex(g[2]);if(chips.querySelector('[aria-pressed=true]')?.hidden)pick(first)},'btn'));filters.firstChild.setAttribute('aria-pressed','true');if(show.length>2)host.append(filters)}
  host.append(chips);
  const extra=make('div',null,'mentorExtra');
  fold(extra,'Bütün seçenekleri tabloda karşılaştır',b=>b.append(table(['Seçenek','E-kodsuz','Formül','Stabilite','Mevzuat','Üretim','Genel'],d.routes.map(r=>[r.title,r.clean?'Evet':'Hayır',...r.evaluation.scores.map(x=>String(x.score)),String(r.evaluation.total)]),[2,3,4,5,6])));
  if(d.rejected.length)fold(extra,'Denetimde elenen '+d.rejected.length+' taslak ve nedeni',b=>{const by=new Map();for(const x of d.rejected){const k=x.why.map(w=>w.replace(/^.*? ile yeniden kuruldu\. /,'')).join(' ');by.set(k,[...(by.get(k)||[]),x.title])}b.append(table(['Neden','Elenen taslaklar'],[...by].map(([k,v])=>[k,v.join(', ')])))});
  if(d.assumed.length)fold(extra,'Sizin yerinize varsaydıklarım · '+d.assumed.length,b=>b.append(list(d.assumed)),true);
  host.append(extra,view);pick(0);ideas(host,d);
  if(d.brief.family!=='extraction')studio(host,d,made=>{const at=d.routes.length;for(const r of made){d.routes.push(r);chip(r,d.routes.length-1)}if(made.length){[...filters.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(!i)));[...chips.children].forEach(b=>{b.hidden=false});pick(at)}});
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
  const paint=()=>{const c=M.cost(r.rows,p);out.textContent=c.perKg===null?'Eksik fiyat: '+c.missing.join(', ')+'. Bilinen toplam '+f(c.total)+'.':'Parti '+f(c.total)+' · 1 kg '+f(c.perKg)+(c.top?' · En pahalı kalem '+c.top.name+' (%'+f(c.top.share,0)+')':'')+(r.kind==='spray'?'. Bu sulu beslemenin maliyetidir. 1 kg kuru toz en az '+f(c.perKg/M.powder(r.rows)*100)+' tutar, çünkü 100 kg besleme en çok '+f(M.powder(r.rows),1)+' kg toz verir':'')+'. Fire, enerji, işçilik ve ambalaj dahil değildir.'};
  b.append(make('p','Kendi kg fiyatlarınızı yazın. Fiyatlar yalnız bu tarayıcıda kalır, yapay zekâya gitmez. Hepsinde aynı para birimini kullanın.','muted'),
   table(['Hammadde','Tartım','Fiyat / kg'],r.rows.map(x=>{const i=make('input');i.className='input';i.inputMode='decimal';i.value=p[x.id]??'';i.setAttribute('aria-label',x.name+' kg fiyatı');i.oninput=()=>{if(i.value.trim())p[x.id]=i.value.trim();else delete p[x.id];store(PRICE,p);paint()};return [x.name,M.kg(x.kg),i]}),[1]),out);paint();
 }
 function sheet(result,index){
  document.querySelector('.mentorSheet')?.remove();
  const r=result.routes[index],s=make('section',null,'mentorSheet');
  s.append(make('h1','Üretim föyü · '+r.title),make('p','DENEME TASLAĞI · onaylı üretim talimatı değildir'),make('p','Tarih: ____________   Parti no: ____________   Hazırlayan: ____________   Kontrol: ____________'));
  if(result.answers?.length)s.append(make('h2','İstek ve cevabı'),list(result.answers.map(a=>a.ask+': '+a.text)));
  if(r.rows.length)s.append(table(['Hammadde','%','Tartılacak','Tartılan','Lot no','✓'],r.rows.map(x=>[x.name,f(x.pct),M.kg(x.kg),'','','☐'])));
  const dis=M.dispersant(r),stand=M.standIns(result,index);if(dis)s.append(make('p',dis.title+'. '+dis.lines.join(' ')));if(dis?.rows)s.append(make('h2','Lesitinli formül'),table(['Hammadde','%','Tartılacak'],dis.rows.map(x=>[x.name,f(x.pct),x.kg?M.kg(x.kg):''])));
  if(stand.length)s.append(make('h2','Elinizde yoksa'),table(['Madde','Yerine','Dikkat'],stand.map(x=>[x.name,x.options.filter(o=>o.level!=='stop').map(o=>o.name+(o.direct?'':' (oranı farklı)')).join(', ')||'—',x.care])));
  const g=r.sheet;if(g?.strengthText)s.append(make('h2','Renk gücü: '+g.strengthText),make('p','Hesabı: '+g.math+(g.read?'. Kontrol: '+g.read.text:'')),table(['Güç','Müşteri dozu (g/kg)'],(g.grades||[]).map(x=>[x.name+' · '+x.strength,x.dose?f(x.dose):'—'])));
  if(g?.keeping)s.append(make('p','Dayanım: tahmini su aktivitesi '+f(g.keeping.aw)+'. '+g.keeping.text+' Ölçülen: ______'));
  if(!r.pigments?.length&&r.spec?.length)s.append(make('h2','Hedef değerler'),table(['Değer','Hedef','Ölçülen'],r.spec.map(x=>[...x,''])));
  if(r.own)s.append(make('h2','Bu konsantreden satılacak ürün: '+r.own.title+', '+r.own.strength),table(['Madde','100 kg için','Tartılan'],r.own.rows.map(x=>[x.name,f(x.pct)+' kg',''])),make('p',r.own.note));
  s.append(make('h2','Adımlar'));const o=make('ol');for(const x of [...r.steps,...r.feedSteps||[]]){const li=make('li');li.append(make('strong','☐ '+x.title+'. '),x.how+' ',make('em','Dikkat: '+x.watch),make('p','Saat: ______   Sıcaklık: ______   pH: ______   Not: ______________________'));o.append(li)}s.append(o);
  if(r.plant)s.append(make('h2','Üretim prosesi ve ara kontroller'),table(['Aşama','Ayar','Kabul değeri','Ölçülen','✓'],r.plant.rows.map(x=>[...x,'','☐'])));
  const alerts=r.review.flatMap(a=>a.notes.filter(n=>n.level!=='ok').map(n=>n.text));if(alerts.length)s.append(make('h2','Uyarılar'),list(alerts));
  if(r.advice?.length)s.append(make('h2','Uzman notları'),list(r.advice.map(x=>x.tag+': '+x.text)));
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
   const u=make('ul',null,'mentorFindings');for(const x of r.findings){const li=make('li');li.append(badge(x.level),make('span',x.text));u.append(li)}out.append(u);attach(out,r.rows,{kind:{dry:'dry_seasoning',spray:'spray_feed'}[kind.value]||''});out.append(make('p','Uyarı çıkmaması reçetenin güvenli olduğunu kanıtlamaz.','muted'));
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
  b.append(make('p','Claude ve ChatGPT uygulamanız ChemLab hesaplarını doğrudan kullanabilir. API anahtarı gerekmez. Bağlantı hesap araçlarını ve sizin açtığınız ortak masayı açar, arşivinizi ve kendi reçetelerinizi göstermez.'),make('code',url),button('Adresi kopyala',()=>copy(url,said)),said,
   make('strong','Claude'),list(['Claude’da Ayarlar → Bağlayıcılar (Connectors) → Özel bağlayıcı ekle.','Adı ChemLab yazın, adresi yapıştırın, ekleyin.','Sohbette bağlayıcıyı açıp “ChemLab ile gazoz için mor renk tasarla” yazın.','Önceden eklediyseniz yeni araçlar için bağlayıcıyı kaldırıp yeniden ekleyin.']),
   make('strong','ChatGPT'),list(['Ayarlar → Uygulamalar ve bağlayıcılar → Geliştirici modu. Hesap türünüzde görünmeyebilir.','Yeni bağlayıcı oluşturun, aynı adresi yapıştırın, kimlik doğrulama yok seçin.','Ortak masaya yazmadan önce sizden onay isteyebilir.']),
   make('p','Bu sohbetlere gizli reçete, müşteri veya tedarikçi adı yazmayın.','mentorWatch'));
  if(!location.protocol.startsWith('https'))b.append(make('p','Şu an yerel adrestesiniz. Bağlayıcı için internetteki uygulama adresini kullanın.','muted'));
 }
 const panel={openTool:()=>{},design:()=>{}};
 function mount(home,{openTool,deep}={}){
  if(openTool)panel.openTool=openTool;
  const d=make('details',null,'mentor');d.id='mentor';d.open=!window.ChemDesk;d.append(make('summary',window.ChemDesk?'Ayrıntılı tasarım masası, maliyet ve deneme günlüğü':'Danışmanın'));
  const body=make('div',null,'mentorBody');d.append(body);
  body.append(make('p','Bir cümle yeter. Eksik bilgileri kendisi tamamlar, reçeteyi, prosesi ve riskleri anlatır.','mentorLead'));
  const kinds=make('div',null,'mentorKinds');kinds.setAttribute('role','group');kinds.setAttribute('aria-label','Ne yapmak istiyorsunuz?');let family='colour';
  const ask=make('textarea');ask.id='mentorAsk';ask.className='input';ask.rows=2;ask.maxLength=1000;ask.setAttribute('aria-label','Danışmana yazın');
  const HINT={colour:'Örn. Gazoz için koyu mor',seasoning:'Örn. 100 kg peynir çeşnisi',aroma:'Örn. Kek için vanilya aroması',glaze:'Örn. Vegan draje parlatıcısı',extraction:'Örn. 200 kg siyah havuç'};
  const EX={colour:['Gazoz için koyu mor','Krema için yağ bazlı yeşil','Sprey kurutma için kırmızı','İçecek için O/W turuncu','Mayonez için W/O pembe','Toz paçal sarı'],seasoning:['Barbekü çeşnisi','Vegan peynir çeşnisi','Köfte çeşnisi','Acı limonlu çeşni','Ketçap çeşnisi'],aroma:['Çilek aroması','Berrak içecek için portakal aroması','Kek için vanilya aroması','Sarımsak aroması, tuzda toz','Çikolata için fındık aroması','Nane ekstraktı üret'],glaze:['Vegan draje parlatıcısı','Pasta ve meyve parlatıcısı','Fırın ürünü parlatıcısı','Jelibon parlatıcısı'],extraction:['Siyah havuç','Kırmızı pancar','Spirulina','Zerdeçal','Paprika','Aspir','Annatto','Karmin']};
  const ex=make('div',null,'mentorExamples'),out=make('div',null,'mentorOut');out.id='mentorOut';out.setAttribute('aria-live','polite');
  const vegan=make('input');vegan.type='checkbox';const halal=make('input');halal.type='checkbox';const pure=make('input');pure.type='checkbox';
  const run=()=>{const kg=Number(amount.value.trim().replace(',','.'));if(amount.value.trim()&&!(kg>0&&kg<=100000)){out.textContent='Kilogramı 0 ile 100.000 arasında yazın.';return}
   results(out,{text:ask.value,family,vegan:vegan.checked,halal:halal.checked,clean:pure.checked,...amount.value.trim()?{batchKg:kg}:{}});out.scrollIntoView({block:'nearest'})};
  panel.design=q=>{setFamily(q.family);ask.value=q.text;results(out,{...q,vegan:vegan.checked,halal:halal.checked,clean:pure.checked});out.scrollIntoView({block:'start'})};
  const setFamily=k=>{family=k;[...kinds.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(FAMILY[i][0]===k)));ask.placeholder=HINT[k];ex.replaceChildren(...EX[k].map(t=>button(t,()=>{ask.value=t;run()})))};
  for(const [k,t] of FAMILY)kinds.append(button(t,()=>setFamily(k)));
  const checks=make('div',null,'mentorChecks');for(const [n,t] of [[pure,' E-kodsuz olsun'],[vegan,' Vegan'],[halal,' Helal']]){const l=make('label',null,'mentorCheck');l.append(n,t);checks.append(l)}
  const amount=make('input');amount.className='input';amount.inputMode='decimal';amount.placeholder='Boşsa 1 kg deneme';amount.id='mentorKg';checks.append(labelled('Kaç kg?',amount));
  const go=make('div',null,'mentorActions');go.append(button('Benim için tasarla',run,'btn btn-primary'));
  if(deep)go.append(button('Aynı talebi derin AI raporuna aktar',()=>{if(!ask.value.trim()){ask.focus();return}deep(ask.value.trim())}));
  ask.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();run()}});
  body.append(kinds,ask,ex,checks,go,out);setFamily('colour');
  const tools=make('div',null,'mentorTools');body.append(tools);
  fold(tools,'Deneme günlüğü',log);fold(tools,'Kendi reçetemi denetle',checker);fold(tools,'Hammadde rehberi · '+C.items.length+' madde',guide);fold(tools,'Renk seyreltme hesabı',dilute);fold(tools,'Elimdeki hammaddeler',stockPanel);
  fold(tools,'Temel bilgiler · sıfırdan başla',b=>{for(const [q,a] of M.LESSONS){b.append(make('strong',q),make('p',a))}});
  fold(tools,'Claude ve ChatGPT uygulamasına bağla',connect);
  panel.show=x=>{d.open=true;setFamily(x.family||'colour');ask.value=x.text;amount.value=x.batchKg?String(x.batchKg).replace('.',','):'';pure.checked=!!x.clean;vegan.checked=!!x.vegan;halal.checked=!!x.halal;run();d.scrollIntoView({block:'start'})};
  panel.stock=()=>{d.open=true;const s=[...tools.querySelectorAll(':scope>details')].find(x=>x.firstChild.textContent==='Elimdeki hammaddeler');if(s){s.open=true;s.scrollIntoView({block:'start'})}};
  home.prepend(d);bars();return d;
 }
 /* ---- small helper above the detailed tabs ---- */
 /* ---- the same evaluation card under any other recipe in the app ---- */
 function compact(e,title='Değerlendirme özeti'){
  const d=make('details',null,'mentorFold mentorEval '+e.level),h=make('summary'),b=make('div');
  h.append(title+' · ',make('span',e.total+' · '+STATE[e.level],'mentorFit '+e.level));d.append(h,b);d.open=e.level==='stop';
  const g=make('div',null,'mentorScores');for(const x of e.scores)g.append(meter(x));b.append(g);
  const stops=e.scores.flatMap(x=>x.notes).filter(x=>x.level==='stop');
  if(stops.length){const x=make('div',null,'mentorStop');x.append(make('strong','Bu reçeteyi uygulamayın'),list(stops.map(n=>n.text+(n.fix?' Çözüm: '+n.fix:''))));b.append(x)}
  else b.append(make('h5','Neden uygun bulundu?'),list(e.why));
  if(e.guards.length)b.append(make('h5','Hangi hammadde hangi riski önledi?'),list(e.guards));
  const risks=e.solutions.filter(x=>x.level!=='stop');if(risks.length)b.append(make('h5','Risk ve çözüm notu'),table(['Risk','Çözüm'],risks.map(x=>[x.risk,x.fix])));
  b.append(make('p','Claude ve ChatGPT motorlarının cihazdaki sabit kurallarıyla puanlandı. Laboratuvar sonucunun yerini tutmaz.','muted'));
  return d;
 }
 function attach(parent,rows,ctx={}){
  const host=make('div',null,'mentorAttach'),e=M.score(rows,ctx);
  if(!e.ok){host.append(make('p','Değerlendirme kartı çıkarılamadı. Katalogda tanınmayan madde: '+(e.unknown.slice(0,4).join(', ')||'liste boş')+'.','mentorNote'));parent.append(host);return host}
  host.append(compact(e));
  if(ctx.teach!==false)fold(host,'Hammaddeleri öğren · '+e.teach.length,b=>lessons(b,{teach:e.teach}));
  parent.append(host);return host;
 }
 function bars(){
  const B={extract:['extraction','Hangi bitki? Boş bırakabilirsiniz','Örn. 50 kg kırmızı pancar'],food:['seasoning','Hangi çeşni?','Örn. barbekü çeşnisi'],rnd:['colour','Hangi renk, hangi ürün?','Örn. yoğurt için pembe'],design:['','Ne tasarlıyoruz?','Örn. gazoz için mor'],prod:['spray','Hangi rengi toza çevirelim?','Örn. kırmızı, 20 kg']};
  for(const [tab,[family,label,hint]] of Object.entries(B)){
   const host=document.getElementById('tab-'+tab);if(!host||host.querySelector('.mentorBar'))continue;
   const bar=make('section',null,'mentorBar'),q=make('input'),said=make('div',null,'mentorNote'),opts=make('div',null,'mentorBarRow'),seen=make('div',null,'mentorAttach');q.className='input';q.maxLength=1000;q.placeholder=hint;said.setAttribute('role','status');
   const use=(d,i)=>{
    const done=fillTabs(d,i,tab),r=d.routes[i];
    said.replaceChildren(make('strong',r.title+' · '+done.notes.join(' ')),list([...d.assumed,...r.evaluation.solutions.slice(0,2).map(x=>x.risk+' Çözüm: '+x.fix),'Doldurulan alanlar varsayımdır, değiştirebilirsiniz.']));
    seen.replaceChildren(compact(r.evaluation));if(r.teach.length)fold(seen,'Hammaddeleri öğren · '+r.teach.length,b=>lessons(b,r));
   };
   const run=()=>{
    let d;opts.replaceChildren();seen.replaceChildren();
    try{d=M.design({...window.ChemOwn?.forDesign(),...family==='spray'?{text:q.value,family:'colour',form:'spray'}:{text:q.value,...family?{family}:{}}})}catch(e){said.textContent=e.message;return}
    const fit=d.routes.map((r,i)=>i).filter(i=>M.fills(d,i)[tab]&&(family!=='spray'||d.routes[i].kind==='spray'));
    if(!fit.length){said.textContent='Bu talep başka bir sekmeye ait. Stüdyodaki danışmanı kullanın.';return}
    if(fit.length>1){const pick=select(fit.map(i=>[String(i),d.routes[i].title+(d.routes[i].clean?' · E-kodsuz':'')+' · '+d.routes[i].evaluation.total]),'Seçenek');pick.onchange=()=>use(d,Number(pick.value));opts.append(labelled(fit.length+' seçenek var, değiştirince alanlar yeniden dolar',pick))}
    use(d,fit[0]);
   };
   q.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();run()}});
   const row=make('div',null,'mentorBarRow');row.append(labelled(label,q),button('Benim yerime doldur',run,'btn btn-primary'));bar.append(row,opts,said,seen);host.prepend(bar);
  }
 }
 window.MentorPanel={mount,fill,attach,connect,fillTabs,trial:(d,i)=>{const ok=saveTrial(d,i);if(ok)drawLog();return ok},sheet,show:x=>panel.show?.(x),openStock:()=>panel.stock?.()};
})();
