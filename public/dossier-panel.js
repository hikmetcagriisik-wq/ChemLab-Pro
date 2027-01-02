'use strict';
// The product dossier on screen: one next job, its boxes, two decisions and the lot book. Everything stays on this device.
(function(){
 const X=window.CLDossier,C=window.CLCatalog,M=window.CLMentor,F=window.CLFactory,S=window.CLStudio;if(!X||!C||!M||!F||!S)return;
 const KEY='chemlab_dossiers',MAX=40,f=F.format;
 const make=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
 const button=(text,fn,cls='btn')=>{const b=make('button',text,cls);b.type='button';b.onclick=fn;return b};
 const list=(items,tag='ul')=>{const u=make(tag);for(const x of items)u.append(make('li',x));return u};
 const fold=(parent,title,fn,open)=>{const d=make('details'),b=make('div');d.append(make('summary',title),b);let done=false;const fill=()=>{if(d.open&&!done){done=true;fn(b)}};d.ontoggle=fill;if(open){d.open=true;fill()}parent.append(d);return d};
 const verdict=(title,lines,tone)=>{const v=make('div',null,'verdict');if(tone)v.dataset.tone=tone;v.append(make('strong',title));for(const x of lines.filter(Boolean))v.append(make('div',x));return v};
 const row=(...n)=>{const r=make('div',null,'deskRow');r.append(...n.filter(Boolean));return r},row2=(...n)=>{const g=make('div',null,'flds');g.append(...n);return g};
 const say=()=>{const n=make('p',null,'deskNote');n.setAttribute('role','status');return n};
 const table=(head,rows)=>{const t=make('table',null,'deskRecipe'),h=make('tr'),b=make('tbody'),th=make('thead');head.forEach((x,i)=>h.append(make('th',x,i?'num':'')));th.append(h);for(const r of rows){const tr=make('tr');r.forEach((x,i)=>{const td=make('td',Array.isArray(x)?x[0]:x,i?'num':'');if(Array.isArray(x)&&x[1])td.append(make('small',x[1]));tr.append(td)});b.append(tr)}t.append(th,b);return t};
 const all=()=>{try{const x=JSON.parse(localStorage.getItem(KEY));return Array.isArray(x)?x.filter(X.valid):[]}catch{return []}};
 const write=a=>{try{localStorage.setItem(KEY,JSON.stringify(a.slice(0,MAX)));document.dispatchEvent(new Event('chemlab-dossier'));return true}catch{return false}};
 const put=d=>write([d,...all().filter(x=>x.id!==d.id)]);
 const TONE={ok:'done',warn:'done',fix:'bad',stop:'bad',run:'run',part:'bad',empty:'wait'},LABEL={ok:'Tamam',warn:'Tamam, riski var',fix:'Düzeltin',stop:'Durdurun',run:'Sürüyor',part:'Eksik',empty:'Bekliyor'};
 const day=d=>d.since?Math.floor((Date.now()-Date.parse(d.since))/864e5):null;

 /* ---------- boxes ---------- */
 const input=(label,{value='',key=false,max=16}={})=>{const n=make('input');n.type='text';if(!key)n.inputMode='decimal';n.maxLength=max;n.value=value;n.autocomplete='off';n.setAttribute('aria-label',label);return n};
 function labBoxes(label,value){
  const v=String(Array.isArray(value)?value.join(' '):value||'').split(/\s+/),box=make('div',null,'labTrio'),n=['L*','a*','b*'].map((k,i)=>{const x=input(label+' '+k,{value:v[i]||'',key:i>0,max:8});x.placeholder=k;return x});box.append(...n);
  box.read=()=>{const t=n.map(x=>x.value.trim());return t.some(Boolean)?t.join(' '):''};return box;
 }
 function box(q,value){
  const l=make(q.type==='lab'||q.type==='series'?'div':'label',null,'fld');l.append(make('span',q.label+(q.opt?' (isteğe bağlı)':'')));let read;
  if(q.type==='pick'){const n=make('select');for(const [v,t] of q.options)n.add(new Option(t,v));if(q.options.some(o=>o[0]===value))n.value=value;n.setAttribute('aria-label',q.label);l.append(n);read=()=>n.value}
  else if(q.type==='lab'){const n=labBoxes(q.label,value);l.append(n);read=n.read}
  else if(q.type==='series'){
   let rows=String(Array.isArray(value)?value.map(r=>r.join(' ')).join('\n'):value||'').split('\n').filter(x=>x.trim());const shown=make('div',null,'deskAlts'),d=input('Kaçıncı gün',{max:5}),v=labBoxes('Saklama ölçümü');d.placeholder='Gün';
   const draw=()=>shown.replaceChildren(...rows.map((r,i)=>{const [a,...b]=r.split(/\s+/),x=make('div',null,'serie');x.append(make('span',a+'. gün: '+b.join(' / ')),button('Sil',()=>{rows.splice(i,1);draw()}));x.lastChild.setAttribute('aria-label',a+'. gün ölçümünü sil');return x}));
   const add=()=>{const s=(d.value.trim()+' '+v.read()).trim();if(!d.value.trim()&&!v.read())return true;if(!X.series(s))return false;rows=rows.filter(r=>X.num(r.split(/\s+/)[0])!==X.num(d.value));rows.push(s);rows.sort((a,z)=>X.num(a.split(/\s+/)[0])-X.num(z.split(/\s+/)[0]));d.value='';for(const i of v.children)i.value='';draw();return true};
   const note=say();draw();l.append(shown,d,v,button('Bu ölçümü ekle',()=>{note.textContent=add()?'':'Günü ve üç değeri sayı olarak yazın.'}),note);
   read=()=>{if(!add())throw Error('Saklama ölçümünde günü ve üç L* a* b* değerini yazın.');return rows.join('\n')};
  }else{const n=input(q.label,{value:value??'',key:q.type==='text',max:q.type==='text'?160:16});l.append(n);read=()=>n.value.trim()}
  if(q.hint&&q.type!=='series')l.append(make('small',q.hint));return {node:l,read,key:q.key};
 }
 function form(host,d,stage,save){
  const x=d.data[stage]||{},q=X.fields(d,stage),main=q.filter(a=>!a.limit),lim=q.filter(a=>a.limit),boxes=main.map(a=>box(a,x[a.key])),g=make('div',null,'flds');g.append(...boxes.map(b=>b.node));host.append(g);
  if(lim.length)fold(host,'Sınırları müşteri şartnamesine göre değiştir',b=>{const more=lim.map(a=>box(a,x[a.key]));boxes.push(...more);const h=make('div',null,'flds');h.append(...more.map(y=>y.node));b.append(make('p','Boş bırakırsanız taslak sınır kullanılır. Taslak sınır yasal sınır değildir, ülkenizin güncel metnini yazın.','deskNote'),h)});
  const note=say();host.append(button('Kaydet ve değerlendir',()=>{try{const o={...x};for(const b of boxes)o[b.key]=b.read();note.textContent=save(o)||''}catch(e){note.textContent=e.message}},'btn btn-primary'),note);
 }

 /* ---------- one dossier ---------- */
 function open(host,id,{back,move=true}={}){
  const d=all().find(x=>x.id===id);if(!d){back?.();return}const r=X.decide(d),go=()=>open(host,id,{back}),keep=x=>{if(!put(x)){return 'Bu cihazda yer kalmadı. Yedek alıp eski dosyaları silin.'}go();return ''};
  const card=make('section',null,'deskCard'),where=F.MARKETS.find(m=>m[0]===d.market)[1];
  card.append(row(button('Bütün dosyalar',()=>back?.())),make('h3',d.title),make('p',(M.COLOURS.find(c=>c.id===d.ask.colour)?.name||'')+(d.ask.app?' · '+M.APPS.find(a=>a.id===d.ask.app)?.name:'')+' · Formül sürümü '+d.version+' · '+r.done+' / '+r.stages.length+' aşama tamam · '+where,'deskNote'));
  const bar=make('progress');bar.max=r.stages.length;bar.value=r.done;bar.setAttribute('aria-label','Tamamlanan aşama');card.append(bar);
  // The one next job.
  if(r.now){const n=r.now;card.append(make('h4','Sıradaki işiniz: '+n.name));
   if(n.say.length||n.todo.length)card.append(verdict(LABEL[n.state],[...n.say,...n.todo],n.state==='stop'?'stop':'warn'));
   const res=X.result(d,n.id);if(res.rows)card.append(button('Düzeltilmiş formülü uygula',()=>keep(X.revise(d,res.rows,res.why)),'btn btn-primary deskGo'));if(res.doses)card.append(button('Yeni dozlarla devam et',()=>keep(X.redose(d,res.doses)),'btn btn-primary deskGo'));
   if(n.state!=='stop'&&!res.rows&&!res.doses)card.append(list(n.guide,'ol'));actions(card,d,n,keep)}
  else card.append(verdict('Bütün aşamalar tamam',['Her üretim lotunu aşağıdaki deftere yazın. Karar her lot için yeniden verilir.']));
  if(r.also.length)card.append(verdict('Aynı anda sürenler',[...r.also,...day(d)!==null&&!X.passed(r.stages.find(s=>s.id==='hold').state)?['Bekleme denemesinin bugünü: '+day(d)+'. gün.']:[]]));
  decisions(card,d,r,keep);host.replaceChildren(card);
  const more=make('section',null,'deskCard');host.append(more);
  more.append(make('h4','Aşamalar'),make('p','Dokunup açın, ölçümü istediğiniz zaman yazın veya değiştirin.','deskNote'));
  const ul=make('ul',null,'team');for(const s of r.stages){const li=make('li');li.dataset.s=TONE[s.state];li.append(make('i',X.passed(s.state)?'✓':s.state==='stop'||s.state==='fix'?'!':''),make('strong',s.name),make('em',LABEL[s.state]));ul.append(li)}more.append(ul);
  for(const s of r.stages)if(s!==r.now&&s.id!==r.now?.id)fold(more,s.name,b=>{if(s.say.length)b.append(verdict(LABEL[s.state],[...s.say,...s.todo],s.state==='stop'?'stop':X.passed(s.state)&&s.state==='ok'?'':'warn'));b.append(list(X.guide(d,s.id),'ol'));actions(b,d,s,keep)});
  fold(more,'Formül ve sürümler',b=>{b.append(table(['Hammadde','%','1 kg'],d.rows.map(x=>[C.get(x.id).name,f(x.pct,2),M.kg(x.pct/100)])),make('p','Denenen dozlar: '+d.doses.map(x=>f(x)).join(' – ')+' g/kg'+(r.dose?' · seçilen '+f(r.dose)+' g/kg':'')));for(const h of d.history.slice().reverse())b.append(make('p','Sürüm '+h.version+' · '+new Date(h.at).toLocaleDateString('tr-TR')+' · '+(h.why||'')+' Eski formül: '+h.rows.map(x=>C.get(x.id)?.name+' %'+f(x.pct)).join(', '),'deskNote'))});
  lots(more,d,r,keep);experts(more,d,r,keep);
  const note=say();more.append(row(button('Dosyayı yazdır veya PDF',()=>print(d,r)),button('Dosyayı sil',()=>{if(confirm('Bu ürün dosyası ve lotları silinsin mi? Geri alınamaz.')){write(all().filter(x=>x.id!==id));back?.()}})),note);
  if(move)host.scrollIntoView?.({block:'start'});
 }
 function actions(host,d,n,keep){
  const s=n.id;
  if(s==='docs')host.append(letter(d));
  if(s==='pilot'){lotForm(host,d,'pilot',keep);return}
  if(s==='rule'){const m=F.MARKETS.find(x=>x[0]===d.market),a=make('a',m[1]+' resmî kaynak','btn'),l=make('label',null,'fld'),q=make('select');a.href=m[2];a.target='_blank';a.rel='noopener noreferrer';for(const [v,t] of F.MARKETS)q.add(new Option(t,v));q.value=d.market;q.setAttribute('aria-label','Satış pazarı');q.onchange=()=>{const e=JSON.parse(JSON.stringify(d));e.market=q.value;delete e.data.rule;e.sign={};keep(e)};l.append(make('span','Satış pazarı'),q);host.append(l,row(a))}
  form(host,d,s,o=>{const e=JSON.parse(JSON.stringify(d));e.data[s]=o;if(s==='rule'||s==='price')delete e.sign.sale;else e.sign={};if(s==='hold'&&!e.since&&X.series(o.series)?.[0]?.day===0)e.since=new Date().toISOString();if(s==='hold'&&!String(o.series||'').trim())delete e.since;return keep(e)});
 }
 function letter(d){const b=make('div'),note=say(),t=X.letter(d);fold(b,'Tedarikçiye gönderilecek yazı',x=>{const p=make('pre',t,'factData');x.append(p,button('Yazıyı kopyala',async()=>{try{await navigator.clipboard.writeText(t);note.textContent='Kopyalandı.'}catch{note.textContent='Kopyalanamadı, metni elle seçin.'}}),note)});return b}
 function decisions(host,d,r,keep){
  host.append(make('h4','Kararlar'));
  for(const [k,name,yes,no] of [['production','Üretim kararı','Üretime uygun','Büyük üretime henüz başlamayın'],['sale','Satış kararı','Satışa uygun','Henüz satmayın']]){
   const x=r[k],stop=r.stages.some(s=>s.state==='stop'),v=verdict(name+': '+(x.ok?yes:no),x.ok?[...x.risk.map(t=>'Risk: '+t),k==='sale'?'Her lot ayrıca serbest bırakılır.':'Girdiğiniz ölçümlere dayanır.']:['Eksik: '+x.missing.join(', ')+'.'],x.ok?'':stop?'stop':'warn');v.dataset.decision=k;host.append(v);
   if(x.ok)host.append(d.sign[k]?make('p','Onayınız kaydedildi: '+new Date(d.sign[k]).toLocaleString('tr-TR'),'deskNote'):button((k==='sale'?'Satış':'Üretim')+' kararını onaylıyorum',()=>{const e=JSON.parse(JSON.stringify(d));e.sign[k]=new Date().toISOString();keep(e)}));
  }
  host.append(make('p','Kararı yalnız yazdığınız ölçümler verir. Yapay zekâ bir aşamayı geçmiş sayamaz.','deskNote'));
 }

 /* ---------- lot book ---------- */
 function lotForm(host,d,type,keep){
  const last=d.lots[d.lots.length-1],q=X.lotFields(d),boxes=q.map(a=>box(a,'')),g=make('div',null,'flds'),note=say();g.append(...boxes.map(b=>b.node));
  host.append(g,button(type==='pilot'?'Pilot partiyi kaydet':'Üretim lotunu kaydet',()=>{const o=Object.fromEntries(boxes.map(b=>[b.key,b.read()])),z=X.lot(d,o);if(z.state==='part'){note.textContent=z.say.join(' ');return}if(d.lots.some(x=>x.no===o.no)){note.textContent='Bu lot numarası zaten var.';return}if(d.lots.length>=500){note.textContent='Defter doldu. Yedek alıp yeni dosya açın.';return}const e=JSON.parse(JSON.stringify(d));e.lots.push({...o,type,version:d.version,at:new Date().toISOString()});note.textContent=keep(e)},'btn btn-primary'),note);if(last)host.append(make('p','Son lot: '+last.no,'deskNote'));
 }
 function lots(host,d,r,keep){
  fold(host,'Lot defteri · '+d.lots.length,b=>{
   if(r.lots.say)b.append(verdict('Eğilim',[r.lots.say],r.lots.alert?'warn':''));
   for(const x of d.lots.slice().reverse().slice(0,60)){const z=X.lot(d,x),v=verdict(x.no+' · '+(x.type==='pilot'?'pilot':'üretim')+' · '+z.name,[...z.say,...z.todo,x.version!==d.version?'Eski formül sürümü '+x.version+'.':''],z.state==='ok'?'':z.state==='stop'?'stop':'warn');
    if(z.state==='hold'&&x.micro==='')v.append(row(...[['ok','Mikrobiyoloji uygun geldi'],['bad','Mikrobiyoloji uygun değil']].map(([m,t])=>button(t,()=>{const e=JSON.parse(JSON.stringify(d));e.lots.find(y=>y.no===x.no).micro=m;keep(e)}))));
    if(x.raw)v.append(make('div','Ham madde lotları: '+x.raw));if(x.to)v.append(make('div','Kime gitti: '+x.to));
    fold(v,x.to||x.raw?'İz bilgisini değiştir':'İz bilgisi ekle',c=>{const two=X.lotFields(d).filter(a=>a.opt).map(a=>box(a,x[a.key]||''));c.append(row2(...two.map(a=>a.node)),button('İz bilgisini kaydet',()=>{const e=JSON.parse(JSON.stringify(d)),y=e.lots.find(z=>z.no===x.no);for(const a of two)y[a.key]=a.read();keep(e)}))});
    v.append(button('Lotu sil',()=>{if(confirm(x.no+' silinsin mi?')){const e=JSON.parse(JSON.stringify(d));e.lots=e.lots.filter(y=>y.no!==x.no);keep(e)}}));b.append(v)}
   if(r.production.ok)fold(b,'Yeni üretim lotu yaz',c=>lotForm(c,d,'lot',keep));else b.append(make('p','Üretim lotu, üretim kararı çıkınca yazılır. Pilot partileri “Üç pilot parti” aşamasında kaydedin.','deskNote'));
  });
 }

 /* ---------- the two AI experts and the chat ---------- */
 function experts(host,d,r,keep){
  const snap=X.snapshot(d),lines=['Üretim: '+(r.production.ok?'uygun':'hazır değil'),'Satış: '+(r.sale.ok?'uygun':'hazır değil'),...r.now?['Sıradaki iş: '+r.now.name]:[]];
  window.ChemFactory?.askTeam(host,d.title,{kind:'dossier',file:snap},lines);
  fold(host,'Claude sohbetinde devam et',b=>{
   const code=JSON.stringify(snap),text='ChemLab bağlayıcısındaki urun_dosyasi aracını kullan. Bana sıradaki işi adım adım anlat, ölçümümü sor, yazdığım ölçümü araçla işle ve sonraki işe geç. Ölçüm uydurma. Sonunda yeni DOSYA metnini ver.\n\nDOSYA:\n'+code,note=say(),t=make('textarea');
   t.rows=3;t.maxLength=60000;t.placeholder='Claude’un verdiği yeni DOSYA metni';t.setAttribute('aria-label','Claude’dan gelen dosya');
   b.append(make('p','Genel formül ve ölçümler gider. Ürün adı, lot numarası, fiyat ve mevzuat notunuz gitmez.'),list(['Aşağıdaki düğmeyle dosyayı kopyalayın.','Claude’da ChemLab bağlayıcısı açıkken yapıştırıp gönderin. Claude sizi aynı sırayla yürütür.','Bitince Claude’un verdiği DOSYA metnini buraya yapıştırın.'],'ol'),button('Dosyayı Claude için kopyala',async()=>{try{await navigator.clipboard.writeText(text);note.textContent='Kopyalandı. Claude’a yapıştırın.'}catch{t.value=text;note.textContent='Kopyalanamadı. Kutudaki metni elle kopyalayın.'}}),t,button('Claude’dan gelen dosyayı işle',()=>{try{const s=t.value,a=s.indexOf('{'),z=s.lastIndexOf('}');let raw;try{raw=JSON.parse(s.slice(a,z+1))}catch{throw Error('DOSYA metni eksik. { ile başlayıp } ile biten metnin tamamını yapıştırın.')}note.textContent=keep(X.merge(d,raw))}catch(e){note.textContent=e.message}}),note);
  });
 }

 /* ---------- paper ---------- */
 function print(d,r){
  const rows=s=>X.fields(d,s).map(q=>{const v=d.data[s]?.[q.key];return v==null||v===''?null:[q.label,q.type==='pick'?q.options.find(o=>o[0]===v)?.[1]||'':String(v).replace(/\n/g,' | ')]}).filter(Boolean);
  window.ChemFactory?.print('Ürün dosyası · '+d.title,['Tarih: '+new Date().toLocaleString('tr-TR')+' · Formül sürümü '+d.version,'Üretim kararı: '+(r.production.ok?'UYGUN':'HAZIR DEĞİL. Eksik: '+r.production.missing.join(', ')),'Satış kararı: '+(r.sale.ok?'UYGUN':'HAZIR DEĞİL. Eksik: '+r.sale.missing.join(', ')),...r.sale.risk.map(x=>'Risk: '+x),{h:'Formül'},{head:['Hammadde','%','100 kg'],rows:d.rows.map(x=>[C.get(x.id).name,f(x.pct,2),f(x.pct,2)+' kg'])},...r.stages.flatMap(s=>s.id==='price'?[]:[{h:s.name+' · '+LABEL[s.state]},...s.say,...(s.id!=='pilot'&&rows(s.id).length?[{head:['Kayıt','Değer'],rows:rows(s.id)}]:[])]),...d.lots.length?[{h:'Lotlar'},{head:['Lot','Tür','Karar','Güç','ΔE00'],rows:d.lots.map(x=>{const z=X.lot(d,x);return [x.no,x.type==='pilot'?'Pilot':'Üretim',z.name,z.S?'%'+f(z.S,1):'–',z.diff!=null?f(z.diff,1):'–']})}]:[],{h:'Onay'},'Üretim: '+(d.sign.production&&r.production.ok?new Date(d.sign.production).toLocaleString('tr-TR'):'..............................'),'Satış: '+(d.sign.sale&&r.sale.ok?new Date(d.sign.sale).toLocaleString('tr-TR'):'..............................'),'Ad ve imza: ..............................','Kararlar yalnız girilen ölçümlere dayanır. Yasal izin belgesi değildir.']);
 }

 /* ---------- list ---------- */
 function draw(host,pre={}){
  const box=make('div',null,'desk');host.append(box);
  const home=()=>{
   const a=all(),g=make('div',null,'deskAlts'),note=say(),file=make('input');box.replaceChildren();
   box.append(make('p',a.length?'Dokunun, sıradaki işinizi göstereyim.':'Henüz dosyanız yok. Danış bölümünde renginizi yazın, çıkan formülün altında “Bu rengi üretime ve satışa götür” düğmesine basın.'));
   for(const d of a){const r=X.decide(d),b=button('',()=>open(box,d.id,{back:home}));b.append(make('span',d.title),make('small',r.done+' / '+r.stages.length+' · '+(r.now?'Sıradaki iş: '+r.now.name:'Tamam')+' · Üretim '+(r.production.ok?'uygun':'hazır değil')+' · Satış '+(r.sale.ok?'uygun':'hazır değil')));g.append(b)}
   file.type='file';file.accept='.json,application/json';file.setAttribute('aria-label','Yedek dosyası');
   file.onchange=async()=>{try{const t=file.files[0];if(!t)return;if(t.size>5e6)throw Error('Dosya çok büyük.');const x=JSON.parse(await t.text()),got=(x?.type==='chemlab-dosya'&&Array.isArray(x.items)?x.items:[]).filter(X.valid);if(!got.length)throw Error('Bu dosyada okunabilir ürün dosyası yok.');const have=all(),ids=new Set(have.map(d=>d.id)),add=got.filter(d=>!ids.has(d.id));if(have.length+add.length>MAX)throw Error('En çok '+MAX+' dosya saklanır.');if(!write([...add,...have]))throw Error('Bu cihazda yer kalmadı.');home();box.append(make('p',add.length+' dosya eklendi, '+(got.length-add.length)+' dosya zaten vardı ve değiştirilmedi.','deskNote'))}catch(e){note.textContent=e.message||'Dosya okunamadı.'}finally{file.value=''}};
   box.append(g);if(a.length)box.append(button('Yedeği indir',()=>{const u=URL.createObjectURL(new Blob([JSON.stringify({type:'chemlab-dosya',v:1,at:new Date().toISOString(),items:all()})],{type:'application/json'})),l=make('a');l.href=u;l.download='chemlab-urun-dosyalari.json';l.click();setTimeout(()=>URL.revokeObjectURL(u),1000);note.textContent='Yedeği özel klasörünüzde saklayın, paylaşmayın.'}));
   fold(box,'Yedekten geri yükle',b=>b.append(file));box.append(note,make('p','Dosyalar yalnız bu cihazın tarayıcısında durur. Tarayıcı verisi silinirse kaybolur, haftada bir yedek alın.','deskNote'));
  };
  pre.id?open(box,pre.id,{back:home}):home();
 }
 // From a designed route to a dossier. An unfinished twin is opened again instead of being doubled.
 function start(design,index){
  const r=design.routes[index],a=all(),ids=r.rows.map(x=>x.id+x.pct).join(),twin=a.find(d=>d.version===1&&d.kind===r.kind&&d.ask.app===(design.brief.app||null)&&d.ask.colour===design.brief.colour&&d.rows.map(x=>x.id+x.pct).join()===ids);
  if(twin)return twin.id;if(a.length>=MAX)throw Error('En çok '+MAX+' dosya saklanır. Yedek alıp eskileri silin.');
  const d=X.create(design,index,{past:a});if(!put(d))throw Error('Bu cihazda yer kalmadı.');return d.id;
 }
 const learned=(design,r)=>r.use&&design.brief.family==='colour'?X.factor(all(),{kind:r.kind,app:design.brief.app||null,rows:r.rows}):null;
 // One line for the front page.
 function next(){
  const d=all()[0];if(!d)return null;const r=X.decide(d),hold=r.stages.find(s=>s.id==='hold');
  const due=all().find(x=>{const n=day(x),s=X.series(x.data.hold?.series),last=s?.[s.length-1]?.day;return n!==null&&last!==undefined&&last<X.DAYS&&[7,14,21,28].some(k=>k>last&&k<=n)});
  if(due)return {id:due.id,title:due.title,text:'Bugün '+day(due)+'. gün. Saklama ölçümünü yapın.'};
  return {id:d.id,title:d.title,text:r.now?'Sıradaki işiniz: '+r.now.name+(r.now.state==='run'&&r.now.todo[0]?'. '+r.now.todo[0]:''):'Satışa uygun. Yeni lotları deftere yazın.',hold};
 }
 window.ChemDossier={draw,start,next,learned};
})();
