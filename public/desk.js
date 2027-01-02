'use strict';
// The front desk: one sentence in, one clear answer out, with the real working team visible.
// Local answers are instant and free. The model team runs only with the person's key, at most one call per provider.
(function(){
 const M=window.CLMentor,C=window.CLCatalog,S=window.CLStudio,Z=window.CLSolver,L=window.CLColumn,H=window.CLHybrid;if(!M||!C||!S||!Z)return;
 const make=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
 const button=(text,fn,cls='btn')=>{const b=make('button',text,cls);b.type='button';b.onclick=fn;return b};
 const list=(items,tag='ul')=>{const u=make(tag);for(const x of items)u.append(make('li',x));return u};
 const fold=(parent,title,fn)=>{const d=make('details'),b=make('div');d.append(make('summary',title),b);let done=false;d.ontoggle=()=>{if(d.open&&!done){done=true;fn(b)}};parent.append(d);return d};
 const f=(v,d=2)=>Number(v).toLocaleString('tr-TR',{maximumFractionDigits:d});
 const load=(k,e)=>{try{return JSON.parse(localStorage.getItem(k))??e}catch{return e}},save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
 const token=()=>{try{return window.StudioJobs?.token?.()||sessionStorage.getItem('chemlab_access_token')||document.getElementById('apiAccessToken')?.value?.trim()||''}catch{return ''}};
 const LOG='chemlab_desk_log',LAST='chemlab_desk_last',PROFILE='chemlab_desk_profile';
 const STATE={wait:'Sırada',run:'Çalışıyor',done:'Tamamlandı',off:'Çalışmadı',bad:'Tamamlanamadı',ask:'Bilgi bekliyor'},MARK={done:'✓',bad:'!',off:'–',wait:'',run:'',ask:'?'};
 let link={openai:false,claude:false,models:{},known:false},watchers=[],api={};
 let openDesk=()=>{};const live=()=>link.openai||link.claude,designer=()=>link.claude?'Claude':link.openai?'ChatGPT':null;
 async function status(){
  try{const r=await fetch('/api/mentor/status',{cache:'no-store'}),x=await r.json();link={openai:x.openai===true,claude:x.claude===true,models:x.models||{},known:true}}catch{link={...link,known:false}}
  for(const w of watchers)w();return link;
 }
 async function copy(text,note,done='Kopyalandı.'){
  try{await navigator.clipboard.writeText(text);note.textContent=done}catch{const t=make('textarea');t.value=text;t.readOnly=true;t.rows=6;note.replaceChildren(make('span','Metni seçip kopyalayın.'),t);t.focus();t.select()}
 }
 const post=async(path,body)=>{const key=token(),r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json',...key?{Authorization:'Bearer '+key}:{}},body:JSON.stringify(body),signal:AbortSignal.timeout(30000)}),x=await r.json().catch(()=>null);if(!r.ok||!x?.ok)throw Object.assign(Error(r.status===401?'Uygulama erişim anahtarı gerekli. Bağlantılar bölümünden bir kez girin.':x?.error||'Sunucu yanıt vermedi.'),{status:r.status});return x};

 /* ---------- team card ---------- */
 const WAIT='Sunucu bağlantısı denetleniyor.',agent=(id,name,role,state,note,by)=>({id,name,role,state,note,by});
 function drawTeam(host,agents,foot){
  const u=make('ul',null,'team');
  for(const a of agents){const li=make('li');li.dataset.s=a.state;li.dataset.id=a.id;li.append(make('i',MARK[a.state]),make('strong',a.name+(a.by?' · '+a.by:'')),make('em',STATE[a.state]),make('small',a.note||a.role));u.append(li)}
  host.replaceChildren(make('h3','Ekip'),u);if(foot)host.append(make('p',foot,'deskNote'));
  const jump=button('Sonuca geç',()=>document.getElementById('deskMain')?.scrollIntoView({block:'start'}));host.append(jump);
 }

 /* ---------- recipe card ---------- */
 const EQUIPMENT=[['homogenizer','Homojenizatör',/homojenizat|homojeniz|\/50 bar|rotor-stator/i,'Rotor-stator ile 3 kat uzun karıştırın, damla daha iri kalır ve raf ömrü kısalır.'],['spray','Sprey kurutucu',/sprey kurut|püskürtmeli kurut/i,'Dış fason kurutma isteyin veya sıvı formu kullanın.'],['mill','Bilyalı değirmen',/bilyal|öğüt/i,'Hazır mikronize toz alın veya çözünen renge geçin.'],['pasteur','Pastörizatör',/pastör|sıcak dolum/i,'Kapalı kapta su banyosu kullanın, merkez sıcaklığını ölçün.'],['column','Ekstraksiyon kolonu',/kolon/i,'Karıştırmalı tankta üç kademe ekstraksiyon yapın.'],['evap','Vakum evaporatör',/evaporat|vakum/i,'Hazır konsantre alın. Açık kazanda koyulaştırmak rengi bozar.']];
 function missingKit(r){const p=load(PROFILE,{});if(!Array.isArray(p.kit))return [];const text=[r.equipment,...(r.steps||[]).map(s=>s.how)].join(' ');return EQUIPMENT.filter(([id,,re])=>re.test(text)&&!p.kit.includes(id)).map(([, name,,way])=>name+' listenizde yok. '+way)}
 function recipeTable(rows,kg,total=true,big=0){
  // With two columns each is worked out from the percentage. A row's own weight belongs to the batch it was made for.
  const first=r=>big?kg*r.pct/100:r.kg??kg*r.pct/100;
  const t=make('table',null,'deskRecipe'),h=make('tr'),b=make('tbody');for(const [x,c] of [['Madde ve görevi'],['%','num'],[big?M.kg(kg):'Tartım','num'],...big?[[M.kg(big),'num']]:[]])h.append(make('th',x,c));const head=make('thead');head.append(h);
  for(const r of rows){const tr=make('tr'),n=make('td',r.name);if(r.why||r.role)n.append(make('small',r.why||r.role));tr.append(n,make('td',f(r.pct,r.pct<1?3:2),'num'),make('td',M.kg(first(r)),'num'),...big?[make('td',M.kg(big*r.pct/100),'num')]:[]);b.append(tr)}
  t.append(head,b);if(total){const ft=make('tfoot'),tr=make('tr');tr.append(make('td','Toplam'),make('td',f(rows.reduce((a,r)=>a+r.pct,0)),'num'),make('td',M.kg(rows.reduce((a,r)=>a+first(r),0)),'num'),...big?[make('td',M.kg(big*rows.reduce((a,r)=>a+r.pct,0)/100),'num')]:[]);ft.append(tr);t.append(ft)}
  return t;
 }
 function line(rows){const t=make('table',null,'deskRecipe deskLine'),b=make('tbody'),h=make('tr'),head=make('thead');for(const x of ['Aşama ve ayar','Kabul değeri'])h.append(make('th',x));head.append(h);rows.forEach(([name,how,ok],i)=>{const tr=make('tr'),n=make('td');n.append(make('strong',(i+1)+'. '+name),make('small',how));tr.append(n,make('td',ok));b.append(tr)});t.append(head,b);return t}
 // Estimated look of the three trial doses in a 1 cm cell.
 function glassView(g){
  const s=make('section',null,'deskGlass'),row=make('div',null,'deskSwatches');s.append(make('h4','Sanal renk denemesi: '+g.name),row);
  for(const x of g.doses){const c=make('figure'),i=make('span');i.style.background=x.hex;i.setAttribute('role','img');i.setAttribute('aria-label',f(x.g)+' g/kg için tahmini renk');c.append(i,make('figcaption',f(x.g)+' g/kg'),make('small','L* '+f(x.lab[0],0)+' · a* '+f(x.lab[1],0)+' · b* '+f(x.lab[2],0)));row.append(c)}
  {const c=make('figure'),i=make('span');i.style.background=g.bottle.hex;i.setAttribute('role','img');i.setAttribute('aria-label','Şişede tahmini renk');c.append(i,make('figcaption','Şişede'),make('small','Orta doz, 5 cm kalınlık'));row.append(c)}
  if(g.off>4)s.append(verdict('Tam '+g.goal+' değil',['Tahmini ton '+g.name+'. İstenen '+g.goal+' aralığından yaklaşık '+g.off+'° uzak.'],'warn'));
  if(g.fade)s.append(make('p','Saklamada mavinin %30’u solarsa ton '+g.fade.name+' olur (ΔE ≈ '+f(g.fade.dE,0)+'). Raf ömrünü bu kayma belirler.'));
  s.append(make('p','pH 3 civarında berrak içecek, ilk üç kutu 1 cm kalınlık. Tipik pigment eğrileriyle hesaplandı, ölçüm değildir. Gerçek rengi kendi spektrofotometrenizle doğrulayın.','deskNote'));return s;
 }
 function steps(items){const o=make('ol',null,'deskSteps');for(const s of items){const li=make('li');li.append(make('p',(s.title?s.title+': ':'')+s.how));if(s.why)li.append(make('small','Neden: '+s.why));if(s.watch)li.append(make('small','Dikkat: '+s.watch));o.append(li)}return o}
 const risks=items=>list(items.map(x=>(x.sign||x.risk)+' → '+x.fix));
 function verdict(title,lines,tone){const v=make('div',null,'verdict');if(tone)v.dataset.tone=tone;v.append(make('strong',title));for(const x of lines)if(x)v.append(make('p',x));return v}

 // The expert's voice: what not to do, what to try, where it can be sold, and what every material is for.
 function expert(host,r){
  const notes=[...r.advice||[]];
  if(notes.length){
   if(r.use?.market)notes.push({tag:'Pazar',text:r.use.market,source:r.use.marketSource});
   const S=window.CLFactory;if(S)for(const id of r.pigments||[]){const eu=S.exportStatus(id,'EU'),us=S.exportStatus(id,'US');notes.push({tag:'Satış',text:C.get(id).name+'. AB: '+eu.text+' ABD: '+us.text})}
   const u=make('ul',null,'deskNotes');for(const x of notes){const li=make('li');li.dataset.tag=x.tag;li.append(make('b',x.tag),make('span',x.text));if(x.source){const a=make('a',x.source[0]);a.href=x.source[1];a.target='_blank';a.rel='noopener noreferrer';li.append(a)}u.append(li)}
   host.append(make('h4','Uzman notları'),u,make('p','Genel teknik bilgi ve özet düzeyinde okunan kaynaklardır. Lisans, izin ve analiz belgesini satıştan önce doğrulayın.','deskNote'));
  }
  if(r.teach?.length){
   const top=r.rows.filter(x=>!(r.pigments||[]).includes(x.id)&&x.id!=='water').sort((a,z)=>z.pct-a.pct)[0]?.id,g=make('div',null,'deskTeach');
   for(const x of r.teach){
    const n=make('details'),s=make('summary',x.name+' · %'+f(x.pct)),b=make('div');n.open=(r.pigments||[]).includes(x.id)||x.id===top;
    b.append(make('p',x.what+'.'),list(x.duties),make('p','Neden bu oran? '+x.why),make('p','Az olursa: '+x.low+'. Çok olursa: '+x.high+'.','deskNote'));if(x.watch)b.append(make('p','Dikkat: '+x.watch,'deskNote'));
    n.append(s,b);g.append(n)}
   host.append(make('h4','Her madde ne işe yarar?'),g);
  }
 }
 // A plain reply to every wish in the sentence: done, done differently, or not possible and why.
 function answers(host,d){
  if(!d.answers?.length)return;const warn=d.answers.some(a=>a.tone==='warn'),box=make('section',null,'deskAnswers'),u=make('ul');box.dataset.tone=warn?'warn':'ok';
  for(const a of d.answers){const li=make('li');li.dataset.tone=a.tone;li.append(make('b',(a.tone==='ok'?'✓ ':'! ')+a.ask),make('span',a.text));u.append(li)}
  box.append(make('h4','İstediğinizin cevabı'),u);host.append(box);
 }
 // Strength of the colour: how it was computed, the three grades, other carriers and a field for the person's own lot.
 function strengthView(host,d,index,again){
  const r=d.routes[index],s=r.sheet;if(!s)return;const box=make('section',null,'deskPower'),note=make('p',null,'deskNote');note.setAttribute('role','status');
  const change=q=>{try{const keep=d.routes[index];const next=M.rework(d,index,{assay:s.assay!==s.standard?s.assay:undefined,target:s.strength,system:s.system,...q});d.routes[index]=Object.assign(next,{author:keep.author,reasons:keep.reasons});again(next.limited?'Elinizdeki ham maddeyle bu güce çıkılamaz. En güçlü çalışan reçete gösteriliyor: '+next.sheet.strengthText+'.':'Reçete, doz ve kontrol tarifi yeniden hesaplandı.')}catch(e){note.textContent=e.message}};
  if(s.strengthText){
   box.append(make('h4','Renk gücü: '+s.strengthText),make('p','Hesabı: '+s.math+'.'));
   if(s.grades?.length>1){
    const t=make('table',null,'deskRecipe deskGrades'),h=make('tr'),head=make('thead'),b=make('tbody');for(const [x,c] of [['Aynı renk, üç güç'],['Müşteri dozu','num'],['']])h.append(make('th',x,c));head.append(h);
    for(const g of s.grades){const tr=make('tr'),n=make('td',g.name),act=make('td',null,'num');n.append(make('small',g.strength+(g.limited?' (ham maddeyle çıkılabilen en yüksek güç)':'')));g.now?act.append(make('b','Bu reçete')):act.append(button('Seç',()=>change({target:g.target}),'btn deskPick'));act.lastChild.setAttribute?.('aria-label',g.now?'Bu reçete':g.name+' seç');tr.append(n,make('td',g.dose?f(g.dose)+' g/kg':'—','num'),act);b.append(tr)}
    t.append(head,b);box.append(t);
   }
   if(s.systems?.length>1)fold(box,'Başka taşıyıcıyla aynı güç · '+(s.systems.length-1)+' seçenek',b=>{for(const x of s.systems.filter(x=>!x.now))b.append(make('h4',x.name),make('p',x.when),recipeTable(x.rows,1,true,100),button('Bu taşıyıcıyı kullan',()=>change({system:x.key})))});
   if(s.grades)fold(box,'Kendi ham maddemin gücüyle hesapla',b=>{
    const own=make('input'),want=make('input'),unit=s.unit==='CU'?'CU':'%';for(const [i,v,l] of [[own,s.assay,'Ham maddenin gücü ('+unit+')'],[want,s.strength,'İstediğim ürün gücü ('+unit+')']]){i.inputMode='decimal';i.value=String(Number(Number(v).toPrecision(3))).replace('.',',');const w=make('label',l);w.append(i);b.append(w)}
    const G=window.CLGrades,forms=[[G.RAW[s.id]?.[1],G.RAW[s.id]?.[0]],...(G.FORMS[s.id]||[])].filter(x=>x[0]),pickForm=make('div',null,'deskRow');
    if(forms.length>1)b.append(make('h4','Elinizdeki form hangisi?'),pickForm);for(const [v,t] of forms){const now=Math.abs(v-s.assay)<1e-9,x=button(t,()=>change({assay:v}));x.setAttribute('aria-pressed',String(now));pickForm.append(x)}
    own.id='powerOwn';want.id='powerWant';const num=(i,name)=>{const v=Number(i.value.trim().replace(/\.(?=\d{3}\b)/g,'').replace(',','.'));if(!(v>0))throw Error(name+' sıfırdan büyük bir sayı olmalı.');return v};
    b.append(make('p','Ham maddenin gücü tedarikçinin analiz belgesinde yazar. Tipik değer: '+s.raw+'.','deskNote'),button('Yeniden hesapla',()=>{try{change({assay:num(own,'Ham madde gücü'),target:num(want,'Ürün gücü')})}catch(e){note.textContent=e.message}},'btn btn-primary'));
    if(window.ChemOwn)b.append(button('Bu gücü hatırla, hep bununla hesapla',()=>{try{const x=window.ChemOwn.remember(s.id,num(own,'Ham madde gücü'));note.textContent=x?x+' kaydedildi. Bundan sonraki reçetelerde kendiliğinden kullanılır.':'Bu cihazda yer kalmadı.'}catch(e){note.textContent=e.message}}))});
  }else if(s.parts?.length)box.append(make('h4',s.total?'Renk gücü: toplam '+s.total:'Renk gücü'),list(s.parts.map(p=>p.name+': '+p.strength+' ('+p.raw+')')));
  const tail=[];if(s.keeping)tail.push('Dayanım: tahmini su aktivitesi '+f(s.keeping.aw)+'. '+s.keeping.text+' Gerçek değeri ölçün.');
  for(const c of s.carry||[])tail.push('Müşteriye taşınan '+c.name+': önerilen dozda ürünün 1 kilosunda ≈ '+f(c.mg,0)+' mg. '+(c.over?'SINIR AŞILIYOR. ':'')+c.text);
  if(tail.length)box.append(list(tail));
  const reads=s.read?[s.read]:(s.parts||[]).map(p=>p.read&&{...p.read,text:p.name+': '+p.read.text}).filter(Boolean);
  if(reads.length)fold(box,'Spektrofotometrede nasıl kontrol edeceksiniz?',b=>b.append(list(reads.map(x=>x.text)),make('p','Absorbans 0,3–0,7 arasında okunmalı. Dışındaysa seyreltmeyi değiştirin.','deskNote')));
  box.append(note);if(box.childElementCount>1)host.append(box);
 }
 // A powder in oil has no emulsifier unless one is added; what can replace each helping material stays in sight.
 function standInView(host,d,index){
  const r=d.routes[index],table=rows=>recipeTable(rows,1,true,batchOf(d)),x=M.dispersant(r);
  if(x){host.append(verdict(x.title,x.lines,x.rows?'warn':''));if(x.rows)fold(host,'Lesitinli formül · %1 ayçiçek lesitini',b=>b.append(table(x.rows)))}
  const all=M.standIns(d,index);if(!all.length)return;
  const box=make('section',null,'deskSwap');box.append(make('h4','Elinizde yoksa'),make('p','Yardımcı maddelerin karşılıkları. Ayrıntı için satıra dokunun. Tek maddeyi değiştirip 1 kg deneyin, etiket ve alerjen bilgisi de değişir.','deskNote'));
  for(const m of all){
   const n=make('details'),head=make('summary'),b=make('div'),usable=m.options.filter(o=>o.level!=='stop');
   head.append(make('b',m.name),make('span',usable.length?'Yerine: '+usable.map(o=>o.name).join(', '):'Yerine geçen güvenli madde yok'));
   b.append(make('p',('Görevi: '+m.role).replace(/\.?$/,'.')),make('p','Dikkat: '+m.care));
   for(const o of m.options){
    const c=make('div',null,'deskOption');c.dataset.level=o.level;
    c.append(make('strong',o.name),make('small',[o.level==='stop'?'Bu reçetede kullanmayın.':o.direct?'Aynı oranla denenebilir.':'Oranı farklıdır.',o.change,r.clean&&o.coded?'E numarası vardır, reçete E-kodsuz olmaktan çıkar.':'',...o.findings.map(y=>y.text)].filter(Boolean).join(' ')));
    if(o.rows&&o.level!=='stop'){const show=button('Bu maddeyle tartımı göster',()=>{c.append(table(o.rows));show.remove()},'btn deskPick');c.append(show)}
    b.append(c);
   }
   n.append(head,b);box.append(n);
  }
  host.append(box);
 }
 const batchOf=d=>d.brief.batchKg&&d.brief.batchKg!==1?d.brief.batchKg:100;
 // The same subject, asked as a development question instead of a recipe order.
 const grown=text=>'Ürün geliştirme ve makale: '+String(text||'').replace(/\btasarla\S*|re[çc]ete(?:si)?\s+(?:ver|yaz|istiyor)\S*/gi,'').trim();
 // The two things that change a colour recipe most. If the sentence left one out, one tap adds it.
 const PICK=[['Renk yazılmadı','Hangi renk?',['kırmızı','pembe','turuncu','sarı','yeşil','mavi','mor','kahverengi','siyah','beyaz'],x=>x],
  ['Kullanılacağı ürün yazılmadı','Müşteriniz nerede kullanacak?',['gazoz','jelibon','yoğurt','dondurma','çikolata','sert şeker','sos','sucuk'],x=>x+' için']];
 function missing(host,d){
  if(d.brief.family!=='colour')return;const open=PICK.filter(([key])=>d.assumed.some(x=>x.startsWith(key)));if(!open.length)return;
  const box=make('section',null,'deskMissing');box.append(make('h4','Daha doğru olsun diye'));
  for(const [,question,choices,add] of open){const row=make('div',null,'deskAlts');row.setAttribute('role','group');row.setAttribute('aria-label',question);
   for(const x of choices)row.append(button(x,()=>api.run(document.getElementById('deskAsk').value.trim()+' '+add(x))));box.append(make('p',question),row)}
  host.append(box);
 }
 // What this form is, for someone who meets it for the first time.
 function formLesson(host,d,r){const x=window.CLGuide?.lesson(r.kind,d.brief.fruit?'fruit':d.brief.family);if(!x)return;fold(host,'Bu form nedir, ne zaman seçilir?',b=>b.append(make('p',x.name+': '+x.what),list(['Ne zaman? '+x.when,'İyisi nasıl olur? '+x.good,'En sık hata: '+x.mistake])))}
 function recommended(host,d,index,{crew,papers,said:notice}={}){
  const r=d.routes[index],why=new Map((r.reasons||[]).map(x=>[x.name,x.why])),kg=d.brief.batchKg||1;host.replaceChildren();
  host.append(make('h3',(crew?'Ortak reçete: ':'Önerim: ')+r.title));
  if(crew)host.append(crew);
  const stop=r.evaluation.level==='stop';
  host.append(verdict(stop?'Bu reçeteyi uygulamayın':'Neden bu? · Kural puanı '+r.evaluation.total+'/100',[...new Set([...(r.good||[]).slice(0,2),(r.better||r.evaluation.better||'')+(r.clean?' E kodlu madde içermez.':''),...(r.evaluation.solutions||[]).slice(0,2).map(x=>x.risk+' Çözüm: '+x.fix)])],stop?'stop':r.evaluation.level==='warn'?'warn':''));
  if(index===0){answers(host,d);missing(host,d)}
  const colour=d.brief.family==='colour'&&r.use;
  if(r.rows.length){if(colour)host.append(make('h4','Renklendirici formülü'));host.append(recipeTable(r.rows.map(x=>({...x,why:why.get(x.name)||x.role})),1,true,batchOf(d)));
   // A producer can make this caramel too, so the reactor recipe is one tap away from the ready preparation.
   const made=colour&&r.rows.map(x=>/^caramel_([acd])$/.exec(x.id)).find(Boolean);if(made){const code='E150'+made[1],row=make('div',null,'deskRow');row.append(button(code+' karameli kendiniz üretin: reaktör reçetesi',()=>window.ChemDesk.run(code+' reçetesi'),'btn btn-secondary'));host.append(row)}if(!colour&&r.dose)host.append(make('h4','Üründe ne kadar kullanacaksınız?'),make('p',r.dose));if(!colour&&r.spec?.length)host.append(make('h4','Hedef değerler'),list(r.spec.map(([k,v])=>k+': '+v)))}
  else if(r.spec)host.append(make('h4','Hat değerleri'),list(r.spec.map(([k,v])=>k+': '+v)));
  if(r.own){const o=r.own;host.append(make('h4','Bu konsantreden satılacak ürün'),make('p',o.title+', '+o.strength+'. '+(o.makes?'Hattan çıkan konsantre yaklaşık '+f(o.makes,1)+' kg standart ürün yapar.':'')),recipeTable(o.rows,1,true,100),make('p',o.note,'deskNote'));if(o.steps.length)fold(host,'Standart ürünün yapılışı',b=>b.append(list(o.steps,'ol')))}
  if(notice){const n=make('p',notice,'deskDone');n.setAttribute('role','status');host.append(n)}
  if(r.rows.length)standInView(host,d,index);
  if(colour)strengthView(host,d,index,text=>{recommended(host,d,index,{crew,papers,said:text});host.querySelector('.deskDone')?.scrollIntoView({block:'center'})});
  formLesson(host,d,r);
  if(r.glass)host.append(glassView(r.glass));
  expert(host,r);
  if(r.carriers)fold(host,'Şurup seçenekleri: sorbitol, glikoz veya şeker',b=>{b.append(make('p','Renk maddeleri aynı kalır, yalnız şurup ve su değişir.'),list(r.carriers.map(x=>x.name+': %'+f(x.pct,1)+', su %'+f(x.water,1)+(x.now?' (bu reçete)':'')+'. '+x.good+' '+x.watch)))});
  host.append(make('h4',colour?'Laboratuvar denemesi, adım adım':'Sırayla ne yapacaksınız?'),steps(r.steps));
  if(colour&&r.plant)host.append(make('h4','Fabrikada üretim prosesi'),line(r.plant.rows),make('p','Beklenen çıktı ≈ '+f(r.plant.out,1)+' kg ('+r.plant.loss+'). Ekipman: '+r.equipment+'. Değerler başlangıç noktasıdır, ilk üç partide doğrulayın.','deskNote'));
  if(colour){const u=r.use;host.append(make('h4','Müşterinize vereceğiniz kullanım bilgisi'),list(['Kullanım yeri: '+u.app+'.',r.dose,'Ekleme anı: '+u.when,d.brief.base].filter(Boolean)))}
  if(colour&&r.spec?.length)fold(host,'Renklendiricinin teknik şartnamesi',b=>b.append(list(r.spec.map(([k,v])=>k+': '+v)),list(r.checks||[])));
  if(colour&&r.sources?.length)fold(host,'Pigmenti kendiniz üretmek isterseniz',b=>{const a=make('div',null,'deskRow');for(const x of r.sources)a.append(button(x,()=>api.run(x)));b.append(make('p','Kolon, çözücü, koyulaştırma ve sprey kurutma hesabını açar.','deskNote'),a)});
  const kit=missingKit(r);if(kit.length)host.append(verdict('Ekipmanınıza göre',kit,'warn'));
  host.append(make('h4','Bugün yapılacak deneme'),list([kg>1?'Önce 1 kg deneyin. '+f(kg,1)+' kg tartımı deneme tutunca yapın.':'1 kg deneyin, '+({colour:'renksiz',aroma:'aromasız'}[d.brief.family]||'katkısız')+' bir şahit ayırın.',...(r.checks||[]).slice(0,3)]));
  if(colour&&r.evaluation.level!=='stop'&&window.ChemDossier){const note=make('p',null,'deskNote'),k=window.ChemDossier.learned(d,r);note.setAttribute('role','status');if(k)host.append(verdict('Kendi denemelerinizden öğrendim',['Önceki '+k.n+' dosyanızda gereken doz, hesabın '+f(k.factor,2)+' katı çıktı. Yeni dosyada denenecek dozlar buna göre ayarlanır.']));
   host.append(button('Bu rengi üretime ve satışa götür',()=>{try{const id=window.ChemDossier.start(d,index);host.dispatchEvent(new CustomEvent('chemlab-dossier-open',{bubbles:true,detail:id}))}catch(e){note.textContent=e.message}},'btn btn-primary dossierGo'),make('p','Ürün dosyası açar. Sıradaki işi söyler, ölçümünüzü alır, formülü düzeltir, üretim ve satış kararını verir.','deskNote'),note)}
  const act=make('div',null,'deskRow'),said=make('p',null,'deskNote');said.setAttribute('role','status');
  if(r.rows.length)act.append(button('Deneme günlüğüne ekle',()=>{said.textContent=window.MentorPanel.trial(d,index)?'Eklendi. Sonucu Kayıtlar bölümüne yazın, sıradaki adımı söylesin.':'Günlük dolu veya kaydedilemedi.'}));
  act.append(button('Yazdır veya PDF',()=>window.MentorPanel.sheet(d,index)),button('Sekmeleri doldur',()=>{said.textContent=window.MentorPanel.fillTabs(d,index).notes.join(' · ')+'. Araçlar bölümünden açabilirsiniz.'}));
  host.append(act,said);
  const grow=make('div',null,'deskRow');grow.append(button('Bu ürünü geliştir: yeni yöntem, cihaz ve makale',()=>api.run(grown(d.said||document.getElementById('deskAsk').value))));host.append(grow);
  if(r.risks?.length)fold(host,'Neler ters gidebilir?',b=>b.append(risks(r.risks)));
  if(papers?.length)fold(host,'Tasarımcıya verilen kaynaklar · '+papers.length,b=>{const u=make('ul');for(const x of papers){const a=make('a',x.title+(x.year?' ('+x.year+')':''));a.href=x.url;a.target='_blank';a.rel='noopener noreferrer';const li=make('li');li.append(a);u.append(li)}b.append(make('p','Özet düzeyinde okundu, tam metinleri kontrol edilmedi.','deskNote'),u)});
 }

 /* ---------- main ---------- */
 function mount(home,{openTool=()=>{},go=()=>{},match}={}){
  const box=make('div',null,'desk');box.id='desk';openDesk=()=>go('danisman');
  const ask=make('section',null,'deskAsk'),q=make('textarea');q.id='deskAsk';q.rows=3;q.maxLength=1000;q.placeholder='Örn. Gazoz için koyu mor renk';q.setAttribute('aria-label','Ne yapmak istiyorsunuz?');
  const out=make('div',null,'desk'),team=make('section',null,'deskCard'),main=make('section',null,'deskCard'),more=make('div',null,'desk'),seat=make('div',null,'desk');out.id='deskOut';team.id='deskTeam';main.id='deskMain';
  const EX=['Gazoz için koyu mor','Siyah havuç için yeni üretim yöntemi','E202 içecekte izinli mi','Müşterim jelibon için kırmızı istiyor','Emülsiyon ayrışıyor, neden?','E150d karamel kontrolü','Renk gücü ölçümü','Siyah havuç ekstraksiyonu','Çikolata kreması için doğal fıstık yeşili'];
  const ex=make('div',null,'deskEx');for(const t of EX)ex.append(button(t,()=>{q.value=t;run()}));
  const check=(text,id)=>{const l=make('label'),n=make('input');n.type='checkbox';if(id)n.id=id;l.append(n,make('span',text));return [l,n]};
  const profile=load(PROFILE,{}),[lc,clean]=check('E-kodsuz'),[lv,vegan]=check('Vegan'),[lh,halal]=check('Helal'),[la,ai]=check('Yapay zekâ ekibi de çalışsın','deskAi'),kg=make('input');kg.inputMode='decimal';kg.placeholder='kg';kg.id='deskKg';kg.setAttribute('aria-label','Kaç kg');
  clean.checked=profile.clean===true;vegan.checked=profile.vegan===true;halal.checked=profile.halal===true;if(profile.kg>0)kg.value=String(profile.kg).replace('.',',');
  const opts=make('div',null,'deskOpts'),cost=make('p',null,'deskCost'),warn=make('p',null,'deskNote'),start=button('Başla',()=>run(),'btn btn-primary deskGo');warn.setAttribute('role','status');opts.append(lc,lv,lh,kg);
  const SAMPLES=window.CLSamples||[],row=make('div',null,'deskOpts');row.append(la);
  ask.append(make('h2','Ne yapmak istiyorsunuz?'),make('p','Bir cümle yazın. Eksikleri ben tamamlar, reçeteyi ve yapılışı veririm.','deskNote'),q,start,warn,row,cost,ex,opts);
  if(SAMPLES.length)fold(ask,'Örnek müşteri talepleri · '+SAMPLES.length+' ürün ailesi',b=>{b.append(make('p','Birine dokunun, sıfırdan formül, proses, doz ve alternatifleri hazırlayayım.','deskNote'));for(const [name,list] of SAMPLES){const d=make('div',null,'deskEx');for(const t of list)d.append(button(t,()=>{q.value=t;run();out.scrollIntoView({block:'start'})}));b.append(make('h4',name),d)}});
  const nextJob=make('section',null,'deskCard');nextJob.id='deskNext';const openFile=id=>{go('fabrika');window.ChemFactory?.open?.('dossier',{id});document.querySelector('.factory[data-tool=dossier]')?.scrollIntoView({block:'start'})};
  const showNext=()=>{const x=window.ChemDossier?.next();nextJob.hidden=!x;if(x)nextJob.replaceChildren(make('h3',x.title),make('p',x.text),button('Devam et',()=>openFile(x.id),'btn btn-primary'))};
  document.addEventListener('chemlab-dossier',showNext);box.addEventListener('chemlab-dossier-open',e=>openFile(e.detail));showNext();
  box.append(nextJob,ask,out);home.prepend(box);
  let turn=0,chosenAi=null,timer=null;
  const aiReady=()=>live()&&!!token();
  function refresh(){
   ai.disabled=!aiReady();ai.checked=aiReady()&&(chosenAi??load(PROFILE,{}).ai!==false);
   cost.replaceChildren();
   if(!link.known)cost.textContent='Yapay zekâ bağlantısı denetleniyor. Uygulamanın kendi reçetesi her zaman çalışır.';
   else if(!live())cost.append('Sunucuda yapay zekâ anahtarı yok. ',button('Bağlantılar',()=>go('ayar')));
   else if(!token())cost.append('Yapay zekâ ekibi için erişim anahtarınızı bir kez girin. ',button('Anahtarı gir',()=>{go('ayar');document.getElementById('linkKey')?.focus()}));
   else cost.textContent=ai.checked?(link.claude&&link.openai?'Claude tasarlar, ChatGPT denetler. İtiraz ederse Claude yanıtlayıp son reçeteyi yazar. En çok 3 ücretli çağrı.':link.claude?'Claude tasarlar. 1 ücretli çağrı, ikinci denetçi yok.':'Claude bağlı değil. ChatGPT tasarlar, 1 ücretli çağrı.'):'Kapalı. Yalnız uygulamanın ücretsiz kural motoru çalışır.';
  }
  ai.onchange=()=>{chosenAi=ai.checked;save(PROFILE,{...load(PROFILE,{}),ai:ai.checked});refresh()};
  watchers.push(refresh);document.getElementById('apiAccessToken')?.addEventListener('input',refresh);document.addEventListener('chemlab-key',refresh);
  q.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();run()}});
  const remember=(text,title,intent)=>{const all=load(LOG,[]);save(LOG,[{at:new Date().toISOString(),text,title,intent},...(Array.isArray(all)?all:[]).filter(x=>x?.text!==text)].slice(0,40));document.dispatchEvent(new Event('chemlab-desk-log'))};
  const past=u=>{const all=load(LOG,[]);return (Array.isArray(all)?all:[]).filter(x=>x?.intent===u.intent&&x.text!==u.text).length};
  const input=()=>{const v=Number(kg.value.trim().replace(',','.')),has=kg.value.trim()!=='';if(has&&!(v>0&&v<=100000))throw Error('Kilogramı 0 ile 100.000 arasında yazın.');save(PROFILE,{...load(PROFILE,{}),clean:clean.checked,vegan:vegan.checked,halal:halal.checked,kg:has?v:null});return {clean:clean.checked,vegan:vegan.checked,halal:halal.checked,...has?{batchKg:v}:{}}};
  function stopWatching(){clearTimeout(timer);timer=null}
  function begin(){turn++;stopWatching();out.replaceChildren(team,seat,main,more);for(const n of [seat,main,more])n.replaceChildren();return turn}

  function run(text,{resume}={}){
   if(text!==undefined)q.value=text;warn.textContent='';let o;try{o=input()}catch(e){warn.textContent=e.message;kg.focus();return}
   const u=Z.understand(q.value,o);
   if(u.intent==='empty'){warn.textContent=u.say;q.focus();return}
   const id=begin();if(!resume)save(LAST,{text:u.text,at:Date.now(),opts:{clean:o.clean,vegan:o.vegan,halal:o.halal}});
   if(!resume)setTimeout(()=>team.scrollIntoView({block:'start',behavior:'auto'}),0);
   ({design:design,product:product,trouble:trouble,lab:lab,ingredient:ingredient,stock:stock,improve:improve,match:toMatch,market:toMarket,factory:factory,caramel:caramel,develop:develop,additive:additive,unclear:unclear})[u.intent](u,o,id,resume);
  }
  const understood=text=>agent('read','Talep çözümleyici','Cümlenizi okur','done',text);
  const memory=u=>{const n=past(u);return agent('memory','Hafıza','Bu cihazdaki kayıtlar','done',n?n+' benzer talebiniz kayıtlı.':'Benzer kayıt yok, ilk çalışma.')};
  const aiOff=()=>agent('ai','Claude ve ChatGPT','Bağımsız yapay zekâ','off',ai.checked?'Başlatılamadı.':aiReady()?'Anahtarı kapalı tuttunuz.':live()?'Erişim anahtarı girilmedi.':link.known?'Sunucuda bağlantı yok.':WAIT);
  // The team card was drawn before the server answered, or Claude answered from the person's own app.
  const aiLine=(state,note)=>{const li=team.querySelector('li[data-id="ai"]');if(!li)return;li.dataset.s=state;li.children[0].textContent=MARK[state];li.children[2].textContent=STATE[state];li.children[3].textContent=note};
  watchers.push(()=>{if(link.known&&team.querySelector('li[data-id="ai"] small')?.textContent===WAIT)aiLine('off',aiOff().note)});

  /* ---- runs the server team and keeps the card honest ---- */
  function launch(body,local,turnId,done,job){
   const paint=(x,foot)=>drawTeam(team,[...local,...x],foot);
   const poll=async(key,miss=0)=>{
    if(turnId!==turn)return;
    let x;try{const r=await fetch('/api/mentor/team/'+encodeURIComponent(key),{cache:'no-store',signal:AbortSignal.timeout(15000)});x=await r.json();if(r.status===404){paint([agent('ai','Claude ve ChatGPT','','bad',x.error)]);return}if(!r.ok)throw Error()}catch{if(miss>20){paint([agent('ai','Claude ve ChatGPT','','bad','Sunucuya ulaşılamadı.')]);return}timer=setTimeout(()=>poll(key,miss+1),3000);return}
    if(turnId!==turn)return;
    const used=(x.models||[]).filter(m=>m.input!=null).map(m=>m.who+(m.model?' ('+m.model+')':'')+': '+f(m.input,0)+' giriş, '+f(m.output??0,0)+' çıkış token');
    paint(x.agents,[x.state==='run'?'Telefonu kilitleyebilirsiniz, çalışma sunucuda sürer.':x.calls+' ücretli çağrı yapıldı.',...used].join(' '));
    if(x.state==='run'){const b=button('Durdur',async()=>{b.disabled=true;try{await fetch('/api/mentor/team/'+encodeURIComponent(key)+'/cancel',{method:'POST'})}catch{}});team.append(b);timer=setTimeout(()=>poll(key),1800);return}
    if(x.error||x.warning)team.append(verdict('Yapay zekâ adımı tamamlanamadı',[x.error||x.warning],'warn'));
    if(x.state==='done')done(x);
   };
   if(job){void poll(job);return}
   paint([agent('ai','Claude ve ChatGPT','','run','Ekip kuruluyor.')]);
   post('/api/mentor/team',body).then(x=>{save(LAST,{...load(LAST,{}),job:x.id,jobAt:Date.now()});void poll(x.id)},e=>{if(turnId===turn)paint([agent('ai','Claude ve ChatGPT','','bad',e.message+' Aşağıdaki sonuç uygulamanın kendi hesabıdır.')])});
  }

  /* ---- colour, seasoning, glaze, extraction ---- */
  function design(u,o,id,resume){
   if(u.ecode){const note=verdict('E kodu: '+u.ecode.map(x=>x.code).join(', '),u.ecode.map(x=>x.note+(x.eu?' AB durumu: '+x.eu+'.':'')),u.ecode.some(x=>x.synthetic)?'warn':'');note.classList.add('deskEcode');out.insertBefore(note,main)}
   let d;try{d=M.design({text:u.design||u.text,...window.ChemOwn?.forDesign(),...o,coded:!!u.ecode})}catch(e){drawTeam(team,[understood(e.message)]);main.append(verdict('Talep işlenemedi',[e.message],'warn'));return}
   d.said=u.text;
   const b=d.brief;for(const g of ['cheap','stable'])if(u.goals.includes(g))b[g]=true;
   const subject=b.family==='extraction'?(d.routes[0].line?.profile.name||'Ekstraksiyon')+' ekstraksiyonu':b.family==='aroma'?[b.app&&b.appName,b.flavour+' aroması'].filter(Boolean).join(' · '):[b.appName,b.shade?.name||b.colourName,({seasoning:'çeşni',glaze:'parlatıcı'})[b.family]].filter(Boolean).join(' · ');
   let index=0;const names={main:()=>recommended(main,d,index)};
   const local=[understood(subject+(b.family==='colour'?(b.ph==null?' · yağlı ortam':' · pH '+f(b.ph,1))+' · en çok '+f(b.temp,0)+' °C':'')+(d.assumed.length?'. '+d.assumed.length+' eksik bilgiyi ben tamamladım.':'')),memory(u),agent('engine','Kural motoru','Yerel formülatör','done',d.routes.length+' reçete kurdu'+(d.rejected.length?', '+d.rejected.length+' taslağı hatalı bulup eledi.':'.'))];
   names.main();const notes=window.MentorPanel.fillTabs(d,0,null,true);
   if(!resume)remember(u.text,d.routes[0].title,'design');
   alternatives(d,i=>{index=i;recommended(main,d,i);main.scrollIntoView({block:'start'})});
   const done=x=>{
    const names=[x.designer,x.review?'ChatGPT':null].filter(Boolean);
    if(b.family==='extraction')return opinion(x,names);
    const by=x.designer,papers=(x.papers||[]).filter(p=>/^https:\/\//.test(p?.url||'')),p=S.proposal(x.design);if(!p)return;
    const j=S.judge(p,b,{by,papers}),fin=x.review?.final?S.proposal(x.review.final):null,last=fin?S.judge(fin,b,{by:by+' + ChatGPT',papers}).routes[0]:null,pick=j.routes.find(r=>r.id.endsWith('-'+((x.review?.pick||1)-1)))||j.routes[0];
    // The recipe both stand behind wins over the reviewer's own; each must still pass the rules.
    const back=x.joint?.final?S.proposal(x.joint.final):null,both=back?S.judge(back,b,{by:by+' + ChatGPT',papers}).routes[0]:null,top=both||last,best=top||pick;
    for(const r of [...top?[top]:[],...j.routes])d.routes.push(r);
    const crew=verdict(x.review?(both?by+' tasarladı, ChatGPT itiraz etti, Claude son hali yazdı':x.review.verdict==='onay'?by+' tasarladı, ChatGPT onayladı':by+' tasarladı, ChatGPT düzeltti'):by+' tasarladı, ikinci yapay zekâ denetlemedi',[p.analysis,x.review?.summary,x.joint?.summary,...!best?['Yapay zekâ reçeteleri kurallardan geçmedi. Aşağıdaki reçete uygulamanın kendi hesabıdır.']:x.joint&&!both?['Claude’un son hali kurala takıldı, '+(last?'ChatGPT’nin':'ilk tasarımın')+' kurallardan geçen reçetesi gösteriliyor.']:top||!x.review?[]:['Denetçinin son hali kurala takıldı, tasarımcının kurallardan geçen reçetesi gösteriliyor.']],x.review?'':'warn');
    if(x.review?.objections.length)fold(crew,'ChatGPT’nin itirazları · '+x.review.objections.length,h=>h.append(list(x.review.objections.map(y=>y.issue+(y.fix?' → '+y.fix:'')))));
    if(x.joint?.answers.length)fold(crew,'Claude’un itirazlara yanıtı · '+x.joint.answers.length,h=>h.append(list(x.joint.answers.map(y=>(y.accepted?'Kabul etti: ':'Kabul etmedi: ')+y.issue+(y.reason?' → '+y.reason:'')))));
    index=best?d.routes.indexOf(best):0;recommended(main,d,index,{crew,papers});alternatives(d,i=>{index=i;recommended(main,d,i,i===d.routes.indexOf(best)?{crew,papers}:{});main.scrollIntoView({block:'start'})},index,j.products);
    if(best)remember(u.text,best.title,'design');
   };
   const body=b.family==='extraction'?{matter:{kind:'extraction',id:b.pigment,kg:b.line?.rawKg||b.batchKg,goals:u.goals}}:{packet:S.packet(b)};
   if(resume)launch(body,local,id,done,resume);else if(ai.checked)launch(body,local,id,done);else drawTeam(team,[...local,aiOff()],notes.notes.length?'Hesap sekmeleri de dolduruldu: '+notes.notes.join(' · ')+'.':'');
   guest(d,body,first=>launch({...body,first},local,id,done),()=>id===turn,design=>{done({designer:'Claude',design,review:null,papers:[]})});
  }
  function alternatives(d,choose,current=0,made=[]){
   more.replaceChildren();
   const seen=new Set([d.routes[current]?.title]),card=make('section',null,'deskCard'),grid=make('div',null,'deskAlts');
   const colour=d.brief.family==='colour',fits=d.routes.filter(r=>!colour||r.fit!=='düşük'),pool=fits.length>3?fits:d.routes;
  for(const r of [...pool.filter(r=>r.author),...pool.filter(r=>!r.author)]){const key=r.title;if(seen.has(key)||grid.children.length>=(colour?8:5))continue;seen.add(key);const i=d.routes.indexOf(r),b=button('',()=>choose(i));b.append(make('span',(r.author?r.author+': ':'')+r.title),make('small',(r.clean?'E-kodsuz. ':'')+'Puan '+r.evaluation.total+'. '+(r.better||r.bad?.[0]||r.evaluation.better||'')));grid.append(b)}
   if(grid.children.length){card.append(make('h3',colour?'Alternatif renklendiriciler':'Başka yollar'),make('p','Dokununca '+(colour?'formülü ve üretim prosesi':'reçetesi')+' yukarıda açılır.','deskNote'),grid)}
   const ideas=[...made.map(x=>({title:x.title,what:x.what,why:x.why,watch:x.watch,rows:x.balanced?x.rows:[]})),...d.ideas.map(x=>({title:x.title,what:x.what,why:x.better,watch:x.watch,rows:x.rows}))].slice(0,5);
   if(ideas.length)fold(card,(colour?'Yapay zekânın önerdiği diğer renklendirici biçimleri · ':'Aynı fikirle yapılabilecek ürünler · ')+ideas.length,b=>{for(const x of ideas){b.append(make('h4',x.title),make('p',x.what+' '+(x.why||'')));if(x.rows?.length)b.append(recipeTable(x.rows.map(y=>({name:y.name,pct:y.pct,why:y.why})),1));if(x.watch)b.append(make('p','Dikkat: '+x.watch,'deskNote'))}});
   if(d.assumed.length)fold(card,'Sizin yerinize varsaydıklarım · '+d.assumed.length,b=>b.append(list(d.assumed)));
   fold(card,'Bütün ayrıntılar: puanlar, maliyet, uzman masası',b=>b.append(make('p','Aynı talep ayrıntılı tasarım masasında açılır.'),button('Ayrıntılı masayı aç',()=>window.MentorPanel.show({text:q.value,family:d.brief.family,clean:clean.checked,vegan:vegan.checked,halal:halal.checked,batchKg:d.brief.batchKg}),'btn btn-primary')));
   more.prepend(card);
  }

  /* ---- Claude through the person's own app, when the server has no Claude key ---- */
  function guest(d,body,review,current,show,asked){
   // Bağlantı durumu henüz gelmediyse beklenir; Claude bağlıyken “Claude bağlayıcısı” kartı gösterilmez.
   if(!link.known&&!asked&&navigator.onLine){void status().then(()=>{if(current())guest(d,body,review,current,show,true)});return}
   if(link.claude||!link.known&&!navigator.onLine)return;
   const card=make('section',null,'deskCard deskClaude'),note=make('p',null,'deskNote'),t=make('textarea'),asks=['measure','caramel','customer','dossier'].includes(body.matter?.kind),a=make('a',asks?'Claude’a yorumlat':'Claude’a tasarlat','btn btn-primary');note.setAttribute('role','status');
   const matter=!!body.matter,pack=body.packet,facts=matter?[]:window.CLEvidence.facts(window.CLEvidence.topics(d.routes[0],d.brief)).slice(0,6);
   const ctx=matter?S.matter(body.matter):null,full=matter?(()=>{const r=S.matterRequest('claude',ctx);return r.system+(ctx.kind==='develop'?'\n\nChemLab bağlayıcın varsa makale_ara aracıyla açık kaynak ara; bulduklarını yalnız açtığın özetlere dayandır.':'')+'\n\nYanıtı tek bir JSON kod bloğu olarak ver.\n\nVERİ:\n'+r.user})():S.relay('claude',pack,facts);
   let code=null,poll=null,used=false;
   const text=()=>code?'ChemLab bağlayıcısındaki tasarim_oku aracını '+code+' koduyla çağır, görevi yap ve sonucu aynı kodla tasarim_yaz aracıyla gönder. Bu araçlar sende yoksa bana yalnız “Görevi yapıştır” yaz, görev metni panomda hazır.':full;
   const point=()=>{const u='https://claude.ai/new?q='+encodeURIComponent(text());a.href=u.length<7500?u:'https://claude.ai/new'};
   const accept=first=>{used=true;clearTimeout(poll);card.remove();if(aiReady()&&ai.checked&&link.openai)review(first);else{aiLine('done','Claude kendi uygulamanızda çalıştı, ek API ücreti oluşmadı. ChatGPT denetlemedi.');show(first)}};
   const look=async()=>{if(!current()||used||!card.isConnected||!code)return;try{const r=await fetch('/api/mentor/desk/'+code,{cache:'no-store'}),x=await r.json();if(x.design){accept(x.design);return}if(x.seen)note.textContent='Claude görevi okudu, tasarlıyor.'}catch{}poll=setTimeout(look,4000)};
   a.target='_blank';a.rel='noopener noreferrer';a.onclick=async()=>{
    void copy(full,note,'Görev metni kopyalandı. Claude’da soruyu gönderin, sonra buraya dönün.');
    clearTimeout(poll);poll=setTimeout(look,4000)};
   point();
   const read=button('Claude’un yanıtını oku',async()=>{let x=t.value;if(!x.trim())try{x=await navigator.clipboard.readText()}catch{}
    if(!x.trim()||x.trim()===full.trim()){note.textContent='Önce Claude’un yanıtını kopyalayıp kutuya yapıştırın.';t.focus();return}
    if(matter){const s=S.unwrap(x,y=>S.solution(y,ctx.kind));if(!s){note.textContent='Yanıtta okunabilir sonuç yok. Claude’a “Yanıtı yalnız JSON kod bloğu olarak ver” yazın.';return}accept(s)}
    else try{accept(S.read(x))}catch(e){note.textContent=e.message}});
   t.rows=2;t.maxLength=80000;t.placeholder='Gerekirse Claude’un yanıtını buraya yapıştırın';t.setAttribute('aria-label','Claude yanıtı');
   const r=make('div',null,'deskRow');r.append(a);
   card.append(make('h3','Claude’u masaya alın'),make('p','Sunucuda Claude anahtarı yok. Kendi Claude uygulamanız ek API ücreti olmadan '+(asks?'yorumlayabilir. ':'tasarlayabilir. ')+(link.openai?'Dönünce ChatGPT denetler.':'')),r,note);
   fold(card,'Claude’da ChemLab bağlayıcısı yoksa',b=>{const k=make('div',null,'deskRow');k.append(read);b.append(make('p','Görev metni panonuzda. Claude’a yapıştırıp gönderin, yanıtını kopyalayın ve aşağıdaki düğmeye basın.'),t,k)});
   seat.replaceChildren(card);
   if(!matter)post('/api/mentor/desk',{packet:pack}).then(x=>{code=x.code;point()},()=>{});
  }

  /* ---- a second look at a problem, product or extraction line ---- */
  function opinion(x,by){
   const s=x.review||x.design,kind=s.recipe?.length;main.querySelector('.deskJoint')?.remove();const c=make('div',null,'deskJoint desk');
   c.append(verdict(x.review?by[0]+' yazdı, ChatGPT denetledi':by[0]+' değerlendirdi, ikinci yapay zekâ denetlemedi',[s.analysis],x.review?'':'warn'));
   if(kind&&s.balanced)c.append(make('h4','Geliştirilmiş reçete'),recipeTable(s.recipe,main.dataset.kg?Number(main.dataset.kg):1));
   else if(kind)c.append(make('p','Yapay zekânın reçetesi %'+f(s.total)+' toplamına geldi. Hatalı olduğu için göstermiyorum.','deskNote'));
   c.append(make('h4','Ne yapmalı?'),steps(s.points));if(s.risks.length)c.append(make('h4','Riskler'),risks(s.risks));if(s.tests.length)c.append(make('h4','Denemeler'),list(s.tests));
   if(x.papers?.length&&main.querySelector('.deskAdditives,.deskIdea'))fold(c,'Uzmanlara verilen makaleler · '+x.papers.length,b=>{const u=make('ul');for(const p of x.papers){const a=make('a',p.title+(p.year?' ('+p.year+')':''));a.href=p.url;a.target='_blank';a.rel='noopener noreferrer';const li=make('li');li.append(a);u.append(li)}b.append(make('p','Özet düzeyinde okundu, tam metinleri kontrol edilmedi.','deskNote'),u)});
   main.prepend(c);
  }
  function matterRun(u,id,matter,local,resume){
   const done=x=>opinion(x,[x.designer]);
   if(resume)launch({matter},local,id,done,resume);else if(ai.checked)launch({matter},local,id,done);else drawTeam(team,[...local,aiOff()]);
   guest({routes:[]},{matter},first=>launch({matter,first},local,id,done),()=>id===turn,first=>done({designer:'Claude',design:first,review:null}));
  }
  function trouble(u,o,id,resume){
   const t=u.trouble;delete main.dataset.kg;if(!resume)remember(u.text,t.name,'trouble');
   main.append(make('h3',t.name));if(t.stop)main.append(verdict('Önce partiyi ayırın',['Tatmayın, satmayın, sağlam partiyle karıştırmayın. Yeniden işlemeye kalite sorumlusu karar verir.'],'stop'));
   main.append(make('p','En olası nedenler sırayla. Önce “nasıl anlarsınız” kısmını yapın, sonra tek bir şeyi değiştirin.'));
   const l=make('ol',null,'causes');t.causes.forEach((c,i)=>{const li=make('li');li.append(make('strong',(i+1)+'. '+c.cause));for(const [k,v] of [['Nasıl anlarsınız: ',c.check],['Bugün: ',c.fix],['Bir daha olmasın: ',c.keep]]){const p=make('p');p.append(make('b',k),v);li.append(p)}l.append(li)});
   main.append(l,make('h4','Kanıtlayan deneme'),list(['Sorunlu ve sağlam partiden birer şahit ayırın.','Aynı gün yalnız bir değişkeni değiştirip 1 kg yapın.','pH, sıcaklık, süre ve görünümü aynı saatte yazın.']));
   matterRun(u,id,{kind:'trouble',id:t.id,app:u.app,system:u.system,ph:u.ph,goals:u.goals},[understood('Üretim sorunu: '+t.name),memory(u),agent('engine','Sorun çözücü','Yerel bilgi','done',t.causes.length+' neden ve ayırt edici test buldu.')],resume);
  }
  function product(u,o,id,resume){
   const p=u.product,w=o.batchKg||u.batchKg||1;main.dataset.kg=w;if(!resume)remember(u.text,p.name,'product');
   main.append(make('h3',p.name+' · '+f(w,2)+' kg'),make('p','Bu ürünü müşteriniz yapıyorsa size gereken yalnız rengidir:','deskNote'));
   const r=make('div',null,'deskRow');r.append(button(p.name+' için doğal renk tasarla',()=>run(({sauce:'domates kırmızısı',mayo:'açık sarı',drink:'koyu mor',icecream:'pembe',gummy:'kırmızı',bakery:'sarı',cream:'fıstık yeşili',milk:'pembe'}[p.app]||'kırmızı')+' renk, '+p.name+' için')));main.append(r);
   const want=[o.clean&&'E-kodsuz',o.vegan&&'vegan',o.halal&&'helal',...u.goals.map(g=>Z.GOALS.find(x=>x[0]===g)[1])].filter(Boolean);
   if(want.length)main.append(verdict('İsteğiniz: '+want.join(', '),['Aşağıdaki temel reçetedir. Uygun değişiklikleri “Değişik sürümler” bölümünde, yapay zekâ açıksa yeni reçete olarak görürsünüz.'],'warn'));
   main.append(recipeTable(p.rows.map(r=>({name:r.name,pct:r.pct,why:r.job})),w));if(p.ph)main.append(make('p','Hedef pH '+p.ph+(p.temp>60?' · işlem sıcaklığı '+p.temp+' °C':'')));
   main.append(make('h4','Yapılışı'),steps(p.steps),make('h4','Ters giderse'),risks(p.risks),make('h4','Ölçün'),list(p.tests),make('h4','Değişik sürümler'),list(p.variants.map(([a,b])=>a+': '+b)),make('p','Genel başlangıç reçetesidir. Önce 1 kg deneyin, ürün adı ve katkı sınırlarını mevzuattan kontrol edin.','deskNote'));
   matterRun(u,id,{kind:'product',id:p.id,goals:u.goals,clean:o.clean,vegan:o.vegan,halal:o.halal},[understood('Hazır ürün: '+p.name),memory(u),agent('engine','Reçete kitaplığı','Yerel bilgi','done','Temel reçete, toplam %100.')],resume);
  }
  function plain(u,title,nodes,engine){if(!['unclear'].includes(u.intent))remember(u.text,title,u.intent);drawTeam(team,[understood(title),engine,agent('ai','Claude ve ChatGPT','','off','Bu soru için gerekmedi, ücret oluşmadı.')]);main.append(make('h3',title),...nodes)}
  function lab(u){plain(u,'Ölçüm yorumu',[...u.rows.map(r=>verdict(r.name+' '+f(r.value,3)+(r.name==='Nem'||r.name==='Verim'?' %':''),[r.text],r.level==='ok'?'':r.level)),make('p','Yorum genel eşiklere dayanır. Kabul sınırını ürün şartnameniz belirler.','deskNote')],agent('engine','Laboratuvar yorumcusu','Yerel bilgi','done',u.rows.length+' değer okudu.'))}
  function ingredient(u){const x=u.item;plain(u,x.name+(x.code&&x.code!=='—'?' · '+x.code:''),[make('p',x.role+'. '+x.watch),list([x.ph?'Çalıştığı pH: '+x.ph.map(v=>f(v,1)).join(' – '):null,x.maxC?'Dayandığı en yüksek sıcaklık: '+x.maxC+' °C':null,x.pilot?'Deneme aralığı: %'+x.pilot.map(v=>f(v,2)).join(' – '):null,'AB durumu: '+x.eu].filter(Boolean)),...x.near.length?[make('h4','Yerine denenebilecekler'),list(x.near.map(y=>y.name+': '+y.role)),make('p','Bire bir değiştirmeyin. Oranı 1 kg denemeyle yeniden bulun.','deskNote')]:[]],agent('engine','Hammadde rehberi','Yerel bilgi','done',C.items.length+' madde içinde buldu.'));const code=window.ChemAdditives.normalize(x.code);if(code)window.ChemDevelop.additive(main,{codes:[code]})}
  // New methods, equipment, product ideas and open literature for what the sentence names.
  function develop(u,o,id,resume){
   delete main.dataset.kg;if(!resume)remember(u.text,'Geliştirme fikirleri','develop');
   const box=make('div');main.append(make('h3','Geliştirme ve kaynaklar'),box);const got=window.ChemDevelop.render(box,{text:u.text});
   if(got.names.length&&got.names.length<=2)box.before(make('p','Konu: '+got.names.join(', ')));
   matterRun(u,id,{kind:'develop',ids:got.ids,families:got.families,terms:got.terms,goals:u.goals},[understood('Ürün ve proses geliştirme'),memory(u),agent('engine','Geliştirme uzmanı','Yerel kütüphane','done',got.count+' fikir ve deneme planı getirdi.')],resume);
  }
  function additive(u){const box=make('div');plain(u,u.codes.map(c=>'E'+c).join(', ')+' · gıda katkısı bilgisi',[box],agent('engine','Mevzuat rehberi','AB katkı listesi','done','Resmî listeden okundu.'));window.ChemDevelop.additive(box,{codes:u.codes,app:u.app})}
  // A factory job opens its own small form right here, already filled from the sentence.
  function factory(u){const W=window.ChemFactory,name=W.title(u.tool);remember(u.text,name,'factory');drawTeam(team,[understood(name),memory(u),agent('engine','Fabrika uzmanı','Yerel hesap','done','Aşağıdaki form cümlenizden dolduruldu, eksikleri siz yazın.'),agent('ai','Claude ve ChatGPT','','off','İsterseniz sonucun altından iki uzmana danışın.')]);main.append(make('h3',name));W.draw(u.tool,main,u.pre)}
  // A paper sheet for the operator: charge, process with blank fields, limits, safety and stand-ins.
  function caramelSheet(r,big,extra){
   document.querySelector('.mentorSheet')?.remove();const s=make('section',null,'mentorSheet'),blank='Saat: ______   Sıcaklık: ______   Basınç: ______   pH: ______   A610: ______';
   const grid=(head,rows)=>{const t=make('table'),h=make('tr'),b=make('tbody'),top=make('thead');for(const x of head)h.append(make('th',x));top.append(h);for(const row of rows){const tr=make('tr');for(const x of row)tr.append(make('td',x));b.append(tr)}t.append(top,b);return t};
   const work=(items)=>{const o=make('ol');for(const x of items){const li=make('li');li.append(make('strong','☐ '+x.title+'. '),x.how+(x.why?' Neden: '+x.why:'')+(x.watch?' Dikkat: '+x.watch:''),make('p',blank));o.append(li)}return o};
   const amount=pct=>big?M.kg(big*pct/100):'______';
   s.append(make('h1',r.code+' üretim föyü · '+r.name),make('p','DENEME TASLAĞI · laboratuvarda denenmedi, onaylı üretim talimatı değildir'),make('p','Tarih: ____________   Parti no: ____________   Hazırlayan: ____________   Kontrol: ____________'),
    make('h2','Güvenlik: başlamadan önce'),list(r.safety),make('h2','Şarj reçetesi'),grid(['Madde','%','Tartılacak','Tartılan','Lot no','✓'],r.rows.map(x=>[x.name,f(x.pct,1),amount(x.pct),'','','☐'])),
    make('h2','Proses'),work(r.steps));
   if(extra.powder)s.append(make('h2',extra.powder.title),make('p',extra.powder.note),grid(['Madde','%','Tartılacak','Tartılan'],extra.powder.rows.map(x=>[x.name,f(x.pct,2),big?M.kg(x.kg):'______',''])),work(extra.powder.steps));
   s.append(make('h2','Lot analizleri (AB 231/2012)'),grid(['Sınır','Ölçülen','Uygun mu?'],r.limits.map(x=>[x,'','☐ Evet  ☐ Hayır'])),make('h2','Elinizde yoksa'),grid(['Madde','Yerine','Dikkat'],r.swaps.map(x=>[x.name,x.instead,x.note])),make('p','Dayanak: '+r.source));
   document.body.append(s);document.body.classList.add('mentorPrinting');
   const done=()=>{document.body.classList.remove('mentorPrinting');s.remove();window.removeEventListener('afterprint',done)};window.addEventListener('afterprint',done);window.print();
  }
  // An order for caramel gets the recipe and the process first. Checking a finished lot is one button further.
  function caramel(u,o,id,resume){
   const F=window.CLFactory,r=F.caramelRecipe(u.cls),big=o.batchKg||u.batchKg||0;delete main.dataset.kg;if(!resume)remember(u.text,r.code+' reçetesi','design');
   const extra=Z.caramelExtras(u,big);
   main.append(make('h3',(u.powder?r.code+' toz karamel reçetesi · ':r.code+' reçetesi · ')+r.name));
   if(extra.notes.length)main.append(verdict('Sorunuzun cevabı',extra.notes,u.without?'warn':'ok'));
   if(extra.compare){const g=make('div',null,'deskAlts');for(const c of extra.compare){const b=button('',()=>run(c.code+' reçetesi'));b.append(make('span',c.code+' · '+c.name),make('small',c.made),make('small','Yük: '+c.charge+'. Renk yoğunluğu: '+c.colour+'.'),make('small','Kullanım: '+c.use+'.'),make('small','Dikkat: '+c.caution));g.append(b)}main.append(make('h4','Dört sınıfın farkı (dokununca reçetesi açılır)'),g)}
   main.append(make('p',u.chosen?'Aşağıda sıfırdan üretim için başlangıç reçetesi ve prosesi var.':'Hangi sınıfı istediğinizi yazmadınız. Reaktansız ve en basit olanı (E150a) açtım. Müşterinizin ürününe göre aşağıdan seçin.','deskNote'));
   const pick=make('div',null,'deskAlts');for(const k of 'abcd'){const c=F.CARAMEL[k],x=button('',()=>run(c.code+' reçetesi'));x.append(make('span',c.code+' · '+c.name+(k===r.type?' (açık olan)':'')),make('small',c.use));if(k===r.type)x.setAttribute('aria-current','true');pick.append(x)}main.append(pick);
   main.append(make('p',[r.made,'Kullanıldığı yer: '+r.use,'Dikkat: '+r.caution].map(x=>x.replace(/\.$/,'')).join('. ')+'.'));
   if(r.estimate)main.append(verdict('Bu sınıfın reçetesi tahmindir',[r.source,'Üç küçük deneme yapıp analiz etmeden parti üretmeyin.'],'warn'));
   main.append(make('h4','Şarj reçetesi'),recipeTable(r.rows,1,true,big&&big!==1?big:0));
   const swap=make('section',null,'deskSwap');swap.append(make('h4','Elinizde yoksa'),make('p','Şarj maddelerinin karşılıkları. Ayrıntı için satıra dokunun. Tek maddeyi değiştirip 1 kg deneyin.','deskNote'));for(const x of r.swaps){const d=make('details'),h=make('summary'),b=make('div');h.append(make('b',x.name),make('span','Yerine: '+x.instead));b.append(make('p',x.note));d.append(h,b);swap.append(d)}main.append(swap);
   main.append(make('h4','Proses, adım adım'),steps(r.steps));
   if(extra.powder)main.append(make('h4',extra.powder.title),make('p',extra.powder.note,'deskNote'),recipeTable(extra.powder.rows.map(x=>({name:x.name,pct:x.pct})),1,true,big?extra.powder.feedKg:0),steps(extra.powder.steps));
   if(extra.use)main.append(make('h4',extra.use.title),list(extra.use.lines));
   main.append(make('h4','Lotun tutması gereken değerler (AB 231/2012)'),list(r.limits));
   main.append(verdict('Güvenlik: başlamadan önce',r.safety,'stop'));
   main.append(make('h4',r.alt.title),list(r.alt.lines));
   if(!r.estimate){const p=make('p','Dayanak: '+r.source+' '+r.result+' ','deskNote'),a=make('a','Kaynağı aç');a.href=r.url;a.target='_blank';a.rel='noopener noreferrer';p.append(a);main.append(p)}
   else main.append(make('p',r.result,'deskNote'));
   main.append(make('p','Reçete laboratuvarda denenmedi. Önce 1 kg ile, proses güvenliğini bilen biriyle deneyin; renk ve analiz sonuçlarına göre oranı düzeltin.','deskNote'));
   const row=make('div',null,'deskRow');row.append(button('Lotumu kontrol et ve reaktör hesabı',()=>run(r.code+' karamel kontrolü'),'btn btn-primary'),button('Yazdır veya PDF',()=>caramelSheet(r,big,extra),'btn'),button('Yeni yöntem ve makale',()=>run(r.code+' karamel için yeni yöntem ve makale')));main.append(row);
   matterRun(u,id,{kind:'caramelmake',type:r.type,kg:big||1},[understood(r.code+' üretim reçetesi'+(big?' · '+M.kg(big):'')),memory(u),agent('engine','Reçete uzmanı','Yerel bilgi','done','Reçete, proses, sınırlar ve güvenlik aşağıda.')],resume);
  }
  // Numbers from a factory form go to the two models; the form itself stays where it is.
  function consult({title,matter,lines=[]},resume){go('danisman');const id=begin();q.value='';save(LAST,{text:'',consult:{title,matter,lines},at:Date.now()});delete main.dataset.kg;main.append(make('h3',title),...lines.length?[verdict('Uygulamanın hesabı',lines)]:[]);
   remember(title,'İki uzmana danışıldı','consult');matterRun({text:title,intent:'consult',goals:[]},id,matter,[understood(title),agent('engine','Fabrika uzmanı','Yerel hesap','done','Ölçüm ve hesaplar hazır.')],resume);if(!resume)setTimeout(()=>team.scrollIntoView({block:'start'}),0)}
  function unclear(u){plain(u,'Bir bilgi daha gerekli',[make('p','Hangisi size yakın?'),(()=>{const d=make('div',null,'deskAlts');for(const [t,a] of [['Renklendirici','Yoğurt için pembe renk'],['Çeşni','Barbekü çeşnisi'],['Aroma verici','Kek için vanilya aroması'],['Geliştirme fikri','Siyah havuç için yeni üretim yöntemi'],['Parlatıcı','Draje parlatıcısı'],['Ekstraksiyon','Siyah havuç ekstraksiyonu'],['Hazır ürün','Ketçap reçetesi'],['Üretim sorunu','Ürünüm ayrışıyor, neden?']]){const b=button('',()=>{q.value=a;q.focus();q.scrollIntoView({block:'center'})});b.append(make('span',t),make('small','Örnek: '+a));d.append(b)}return d})()],agent('engine','Koordinatör','','ask','Hangi ürün veya sorun olduğunu söylemeniz yeterli.'))}
  function toMatch(u){const r=make('div',null,'deskRow');r.append(button('Renk eşitleme aracını aç',()=>match?.(),'btn btn-primary'));plain(u,'Referans renge yaklaşma',[make('p','Referansın ve numunenizin L*, a*, b* değerlerini girince araç hangi yöne düzelteceğinizi hesaplar.'),list(['İki numuneyi aynı kapta, aynı ışıkta ve aynı seyreltmede ölçün.','Önce ton yönünü (a*, b*), sonra koyuluğu (L*) düzeltin.','Her denemede dozu en çok %10 değiştirin.']),r],agent('engine','Renk uzmanı','','ask','Ölçüm değerlerinizi bekliyor.'))}
  function toMarket(u){const r=make('div',null,'deskRow');r.append(button('Sektör bölümünü aç',()=>go('takip'),'btn btn-primary'));plain(u,'Pazar ve sektör takibi',[make('p','Resmî duyurular, geri çağırmalar ve rakip haberleri Sektör bölümünde günlük toplanır.'),r],agent('engine','Sektör izleyicisi','','done','Kaynaklar Sektör bölümünde.'))}
  function improve(u,o,id){
   const last=load(LOG,[]).find?.(x=>x?.intent==='design'),names=u.goals.map(g=>Z.GOALS.find(x=>x[0]===g)[1]);
   if(!last){plain({...u,intent:'unclear'},'Hangi ürün için?',[make('p','Kayıtlı reçeteniz yok. Örneğin “gazoz için mor, ekonomik olsun” yazın.')],agent('engine','Koordinatör','','ask','Ürünü bekliyor.'));return}
   q.value=last.text+', '+names.join(', ');
   const LEVER={cheap:['Dozu üründe %30 – 60 – 100 basamaklı deneyin. Gözün ayırmadığı en düşük dozda kalın.','Renk gücünün fiyatını karşılaştırın: kg fiyatı ÷ renk birimi.','Emülsiyon gerekmiyorsa sulu veya kuru formu seçin.'],strong:['Ürün içi dozu artırmadan önce renk gücü yüksek lot isteyin.','Çökme olmadan taşıyabildiği en yüksek yükte kalın.'],stable:['Işık, oksijen ve ısıyı tek tek kapatan üç şahit yapın.','Koruyucunun çalıştığı pH’ı doğrulayın.'],lowsalt:['Tuzun en çok dörtte birini potasyum klorürle değiştirin, maya özütüyle dengeleyin.'],lowsugar:['Şekerin üçte birini inülin veya polidekstrozla değiştirin, su aktivitesini yeniden ölçün.'],protein:['Proteini %1’lik adımlarla artırın, her adımda kıvam ve çökmeyi ölçün.']};
   design({...u,intent:'design',text:q.value},o,id);main.prepend(verdict('Son çalışmanızı geliştirdim: '+names.join(', '),u.goals.flatMap(g=>LEVER[g]||[])));
  }
  function stock(u){
   const have=new Set(load('chemlab_mentor_stock',[]));
   if(!have.size){const r=make('div',null,'deskRow');r.append(button('Hammaddelerimi gir',()=>window.MentorPanel.openStock(),'btn btn-primary'));plain(u,'Elinizde ne var?',[make('p','Hammadde adlarını bir kez yapıştırın. Liste yalnız bu cihazda kalır, yapay zekâya gitmez.'),r],agent('engine','Stok uzmanı','','ask','Hammadde listenizi bekliyor.'));return}
   have.add('water');const found=new Map();
   for(const t of [...M.COLOURS.flatMap(c=>['','yağ bazlı ','toz '].map(k=>k+c.name+' renk')),...['barbekü','köfte','tavuk','cips','peynir','cajun'].map(x=>x+' çeşnisi'),'draje parlatıcısı','pasta parlatıcısı']){let d;try{d=M.design(t)}catch{continue}
    for(const r of d.routes){if(!r.rows.length)continue;const miss=r.rows.filter(x=>!have.has(x.id));if(miss.length<=2&&miss.length<r.rows.length&&!found.has(r.title))found.set(r.title,{t,r,miss})}}
   const top=[...found.values()].sort((a,b)=>a.miss.length-b.miss.length||b.r.evaluation.total-a.r.evaluation.total).slice(0,8),g=make('div',null,'deskAlts');
   for(const x of top){const b=button('',()=>run(x.t));b.append(make('span',x.r.title),make('small',x.miss.length?'Eksik: '+x.miss.map(m=>m.name).join(', '):'Bütün maddeler elinizde.'));g.append(b)}
   plain(u,top.length?'Elinizdekilerle yapabilecekleriniz':'Uygun reçete çıkmadı',[make('p',top.length?'Dokununca o renk veya çeşni için tasarım başlar.':'Listeye birkaç temel madde ekleyin: su, sitrik asit, gliserin, maltodekstrin, ayçiçek yağı.'),g],agent('engine','Stok uzmanı','','done',(have.size-1)+' maddeyle '+found.size+' reçete eşleşti.'));
  }
  const last=load(LAST,null);
  if(last?.text&&typeof last.text==='string'){
   if(last.job&&Date.now()-last.jobAt<55*60000){if(last.opts){clean.checked=!!last.opts.clean;vegan.checked=!!last.opts.vegan;halal.checked=!!last.opts.halal}setTimeout(()=>{try{run(last.text,{resume:last.job})}catch{}},0)}
   else{const b=button('Son talebim: '+last.text.slice(0,60),()=>run(last.text));ex.prepend(b)}
  }
  if(last?.consult&&last.job&&Date.now()-last.jobAt<55*60000)setTimeout(()=>{try{consult(last.consult,last.job)}catch{}},0);
  refresh();void status();api={run,consult};return box;
 }

 /* ---------- saved consultations ---------- */
 function history(host,go){
  const box=make('section',null,'deskCard');
  const draw=()=>{const all=load(LOG,[]),g=make('div',null,'deskAlts');for(const x of (Array.isArray(all)?all:[]).slice(0,40)){if(typeof x?.text!=='string')continue;const b=button('',()=>{if(x.intent==='consult'){go('fabrika');return}go('danisman');api.run(x.text)});b.append(make('span',x.text),make('small',(x.title||'')+' · '+new Date(x.at).toLocaleString('tr-TR')));g.append(b)}
   box.replaceChildren(make('h3','Taleplerim'),make('p',g.children.length?'Dokununca yeniden açılır. Yalnız bu cihazda durur.':'Danış bölümünde yaptığınız çalışmalar burada birikir.','deskNote'),g);
   if(g.children.length)box.append(button('Talep listesini temizle',()=>{if(confirm('Talep listesi silinsin mi? Deneme günlüğünüz kalır.')){save(LOG,[]);draw()}}))};
  draw();document.addEventListener('chemlab-desk-log',draw);host.prepend(box);return box;
 }

 /* ---------- connections ---------- */
 function links(host,{desktop=()=>null}={}){
  const box=make('div',null,'links');host.append(box);
  const key=make('section',null,'deskCard'),claude=make('section',null,'deskCard'),gpt=make('section',null,'deskCard'),mcp=make('section',null,'deskCard'),plant=make('section',null,'deskCard');box.append(key,claude,gpt,mcp,plant);
  const state=(on,text)=>{const s=make('span',text,'linkState');s.dataset.on=on===null?'':on?'yes':'no';s.prepend(make('i'));return s};
  const form=make('form'),user=make('input'),pass=make('input'),said=make('p',null,'deskNote');said.setAttribute('role','status');form.className='desk';
  user.type='text';user.name='username';user.autocomplete='username';user.value='chemlab';user.hidden=true;pass.type='password';pass.id='linkKey';pass.name='password';pass.autocomplete='current-password';pass.placeholder='Uygulama erişim anahtarı';pass.setAttribute('aria-label','Uygulama erişim anahtarı');
  const ok=make('button','Anahtarı kaydet','btn btn-primary');ok.type='submit';form.append(user,pass,ok);
  form.onsubmit=e=>{e.preventDefault();const v=pass.value.trim();if(!v){said.textContent='Anahtarı yazın.';pass.focus();return}const n=document.getElementById('apiAccessToken');if(!n){said.textContent='Anahtar alanı bulunamadı.';return}
   n.value=v;n.dispatchEvent(new Event('input',{bubbles:true}));n.dispatchEvent(new Event('change',{bubbles:true}));document.getElementById('btnSaveApiBase')?.click();pass.value='';said.textContent='Bu oturum için kaydedildi. Telefon sormuşsa Anahtar Zinciri’ne kaydedin, sonraki açılışta kendisi doldurur.';setTimeout(()=>{document.dispatchEvent(new Event('chemlab-key'));draw()},50);void status()};
  const draw=()=>{
   key.replaceChildren(make('h3','1. Erişim anahtarınız'),state(!!token(),token()?'Girildi':'Girilmedi'),make('p','Render’daki CHEMLAB_ACCESS_TOKEN değeridir. Ücretli çağrıları sizden başkası başlatamasın diye sorulur.'),form,said);
   claude.replaceChildren(make('h3','2. Claude · baş formülatör'),state(link.known?link.claude:null,!link.known?'Denetleniyor':link.claude?'Anahtar tanımlı · '+(link.models.claude||'Claude'):'Sunucuda anahtar yok'));
   if(link.claude)claude.append(make('p','Danış ekranında reçeteyi Claude tasarlar, ChatGPT denetler. ChatGPT itiraz ederse Claude yanıtlar ve son reçeteyi yazar.'));
   else{claude.append(make('p','Şimdilik Claude kendi uygulamanızla çalışır: Danış ekranındaki “Claude’a tasarlat” düğmesi. Tamamen kendiliğinden çalışması için Claude API anahtarı gerekir. Claude üyeliği bunun yerine geçmez, API ayrı ücretlidir.'));
    fold(claude,'API anahtarını bir kez ekleyin',b=>{b.append(list(['platform.claude.com adresinde hesap açın ve bakiye yükleyin.','API Keys bölümünden yeni anahtar oluşturup kopyalayın.','dashboard.render.com adresinde chemlab-pro hizmetini açın.','Environment bölümünde ANTHROPIC_API_KEY adıyla anahtarı ekleyin.','CHEMLAB_CLAUDE_ENABLED satırı varsa true yapın.','Save Changes deyin. Yeniden başlayınca bu ekranda yeşil ışık yanar.'],'ol'),make('p','Anahtarı sohbete veya bu uygulamaya yazmayın. Günde en çok 20 Claude çağrısı yapılır. Claude hesabınıza aylık harcama sınırı da koyun.'))})}
   gpt.replaceChildren(make('h3','3. ChatGPT · proses denetçisi'),state(link.known?link.openai:null,!link.known?'Denetleniyor':link.openai?'Anahtar tanımlı · '+(link.models.openai||'OpenAI'):'Sunucuda anahtar yok'));
   gpt.append(make('p','Model, Render’daki OPENAI_MODEL değeridir. Daha güçlü model daha pahalıdır, uygulama onu kendisi değiştirmez.'),make('p','Yeşil ışık anahtarın tanımlı olduğunu gösterir. Çalıştığını ilk gerçek çağrı kanıtlar.','deskNote'));
  };
  const url=location.origin+'/mcp',cn=make('p',null,'deskNote');cn.setAttribute('role','status');
  mcp.append(make('h3','4. MCP bağlantısı · kendi Claude ve ChatGPT uygulamanız'),make('p','Bu adresi ekleyince Claude, reçeteyi doğrudan bu ekrana yazabilir. API anahtarı gerekmez.'),make('code',url),button('Adresi kopyala',()=>copy(url,cn)),cn);
  fold(mcp,'Nasıl eklenir?',b=>window.MentorPanel?.connect(b));
  const p=load(PROFILE,{}),kit=new Set(p.kit||[]),checks=make('div',null,'deskOpts'),saved=make('p',null,'deskNote');saved.setAttribute('role','status');for(const [id,name] of EQUIPMENT){const l=make('label'),n=make('input');n.type='checkbox';n.checked=kit.has(id);n.onchange=()=>{n.checked?kit.add(id):kit.delete(id);save(PROFILE,{...load(PROFILE,{}),kit:[...kit]});saved.textContent='Kaydedildi.'};l.append(n,make('span',name));checks.append(l)}
  plant.append(make('h3','5. Ekipmanım'),make('p','Elinizde olanları işaretleyin. Reçete olmayan bir makine isterse başka yol söyler. Yalnız bu cihazda durur.'),checks,saved);
  watchers.push(draw);document.getElementById('apiAccessToken')?.addEventListener('input',()=>setTimeout(draw,0));draw();return box;
 }
 function badge(go){
  const b=make('button');b.type='button';b.id='appStatus';b.onclick=()=>go('ayar');const draw=()=>{b.replaceChildren();for(const [k,n] of [['claude','Claude'],['openai','ChatGPT']]){const s=make('span');s.dataset.on=link.known?(link[k]?'yes':'no'):'';s.append(make('i'),n);b.append(s)}b.setAttribute('aria-label',link.known?'Claude anahtarı '+(link.claude?'tanımlı':'yok')+', ChatGPT anahtarı '+(link.openai?'tanımlı':'yok')+'. Bağlantıları aç':'Bağlantılar denetleniyor')};watchers.push(draw);draw();return b;
 }
 window.ChemDesk={mount,history,links,badge,status,run:t=>{openDesk();api.run?.(t)},consult:x=>api.consult?.(x)};
})();
