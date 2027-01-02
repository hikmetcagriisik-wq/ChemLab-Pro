'use strict';
// "Fabrika": six daily jobs on one screen. Everything is calculated on this device.
// Product names, lots and customers typed here are never sent; a model only gets fixed ids and numbers, shown first.
(function(){
 const F=window.CLFactory,M=window.CLMentor,C=window.CLCatalog,S=window.CLStudio;if(!F||!M||!C||!S)return;
 const make=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n},f=F.format;
 const button=(text,fn,cls='btn')=>{const b=make('button',text,cls);b.type='button';b.onclick=fn;return b};
 const list=(items,tag='ul')=>{const u=make(tag);for(const x of items)u.append(make('li',x));return u};
 const fold=(parent,title,fn,open)=>{const d=make('details'),b=make('div');d.append(make('summary',title),b);let done=false;const go=()=>{if(!done){done=true;fn(b)}};d.ontoggle=()=>{if(d.open)go()};if(open){d.open=true;go()}parent.append(d);return d};
 const verdict=(title,lines,tone)=>{const v=make('div',null,'verdict');if(tone&&tone!=='ok')v.dataset.tone=tone;v.append(make('strong',title));for(const x of lines)if(x)v.append(make('p',x));return v};
 const source=s=>{const p=make('p','Kaynak: ','deskNote');s.forEach((x,i)=>{const a=make('a',x[0]);a.href=x[1];a.target='_blank';a.rel='noopener noreferrer';p.append(i?', ':'',a)});return p};
 const load=(k,e)=>{try{return JSON.parse(localStorage.getItem(k))??e}catch{return e}},save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
 const LAST='chemlab_factory_measure',DONE='chemlab_lessons';
 let uid=0;
 const TOOLS=[['own','Ham maddelerim ve fabrikam','Kendi gücünüz, kendi veriminiz, lot izi ve tam yedek.'],['dossier','Ürün dosyası','Sıradaki işinizi söyler, üretim ve satış kararını verir.'],['customer','Müşteriye ürün öner','Ürününü seçin, uygun renkleri, dozu ve mesajı alın.'],['measure','Renk laboratuvarı','Güç, ton, indeks, toz rengi, Hunter Lab ve eşitleme.'],['caramel','Karamel E150 a, b, c, d','Üretim adımı, reaktör süresi, 4-MEI ve şartname.'],['quality','Kalite planı ve sertifika','Hangi testi, ne zaman yapacağınızı gösterir.'],['export','İhracat kontrolü','Bir rengin hangi ülkede kabul edildiğine bakın.'],['guide','Renk ve hammadde rehberi','Nedir, nerede çalışır, nerede çalışmaz, yerine ne konur?'],['learn','Öğren',F.LESSONS.length+' kısa ders ve alıştırma.']];

 /* ---------- form parts ---------- */
 function field(label,{value='',hint,text=false,placeholder=''}={}){const l=make('label',null,'fld'),n=make('input');n.type='text';if(!text)n.inputMode='decimal';n.maxLength=text?120:16;n.value=value;n.placeholder=placeholder;n.autocomplete='off';n.setAttribute('aria-label',label);l.append(make('span',label),n);if(hint){const h=make('small',hint);h.id='fh'+(++uid);n.setAttribute('aria-describedby',h.id);l.append(h)}l.input=n;l.label=label;return l}
 function choose(label,options,value){const l=make('label',null,'fld'),n=make('select');for(const [v,t] of options)n.add(new Option(t,v));if(value!=null&&options.some(o=>o[0]===value))n.value=value;n.setAttribute('aria-label',label);l.append(make('span',label),n);l.input=n;return l}
 const tick=(text,on)=>{const l=make('label'),n=make('input');n.type='checkbox';n.checked=!!on;l.append(n,make('span',text));l.input=n;return l};
 const read=l=>{const t=l.input.value.trim();if(!t)return undefined;const v=Number(t.replace(/\s/g,'').replace(/[−–]/g,'-').replace(',','.'));if(!Number.isFinite(v)){l.input.focus();throw Error(l.label+' alanına sayı yazın.')}return v};
 const put=(l,v)=>{(l.input||l.querySelector('input')).value=v==null?'':String(v).replace('.',',')};
 const grid=(...n)=>{const g=make('div',null,'flds');g.append(...n);return g};
 const row=(...n)=>{const r=make('div',null,'deskRow');r.append(...n);return r};
 const guard=(out,fn)=>{out.replaceChildren();try{fn()}catch(e){out.append(verdict('Eksik veya hatalı bilgi',[e.message],'warn'))}out.scrollIntoView?.({block:'nearest'})};
 function table(head,rows){const t=make('table',null,'deskRecipe'),h=make('tr'),b=make('tbody'),th=make('thead');head.forEach((x,i)=>h.append(make('th',x,i?'num':'')));th.append(h);for(const r of rows){const tr=make('tr');r.forEach((x,i)=>{const td=make('td',Array.isArray(x)?x[0]:x,i?'num':'');if(Array.isArray(x)&&x[1])td.append(make('small',x[1]));tr.append(td)});b.append(tr)}t.append(th,b);return t}
 // Both models look at the same numbers. The exact data is visible before anything leaves.
 function askTeam(host,title,matter,lines){
  const m=S.matter(matter);if(!m)return;
  const d=fold(host,'Claude ve ChatGPT de değerlendirsin',b=>{
   b.append(make('p','Claude yorumlar, ChatGPT denetler. Yalnız aşağıdaki genel bilgi gider. Müşteri, lot ve firma adı gitmez.'));
   const pre=make('pre',JSON.stringify(m.data,null,1),'factData');fold(b,'Ne gidiyor?',x=>x.append(pre));
   b.append(button('İki uzmana danış',()=>window.ChemDesk?.consult({title,matter,lines}),'btn btn-primary'));
  });d.classList.add('askTeam');
 }
 // Printing goes through a sheet of its own; nothing is uploaded.
 function print(title,parts){
  document.querySelector('.mentorSheet')?.remove();const s=make('section',null,'mentorSheet');s.append(make('h1',title));
  for(const p of parts){if(typeof p==='string')s.append(make('p',p));else if(p.h)s.append(make('h2',p.h));else{const w=make('div',null,'mentorTable'),t=make('table'),hr=make('tr');for(const x of p.head)hr.append(make('th',x));t.append(hr);for(const r of p.rows){const tr=make('tr');for(const x of r)tr.append(make('td',x));t.append(tr)}w.append(t);s.append(w)}}
  document.body.append(s);document.body.classList.add('mentorPrinting');
  const done=()=>{document.body.classList.remove('mentorPrinting');s.remove();window.removeEventListener('afterprint',done)};window.addEventListener('afterprint',done);window.print();
 }

 /* ---------- customer ---------- */
 function customer(host,pre={}){
  const app=choose('Müşterim ne üretiyor?',F.CUSTOMERS.map(x=>[x[0],x[1]]),pre.app),colour=choose('Hangi renk?',M.COLOURS.map(c=>[c.id,c.name[0].toLocaleUpperCase('tr-TR')+c.name.slice(1)]),pre.colour||'red'),market=choose('Nerede satılacak?',F.MARKETS.map(m=>[m[0],m[1]]),pre.market||'TR'),clean=tick('E-kodsuz',pre.clean),vegan=tick('Vegan',pre.vegan),halal=tick('Helal',pre.halal),opts=make('div',null,'deskOpts'),out=make('div',null,'desk');
  opts.append(clean,vegan,halal);
  const run=()=>guard(out,()=>{
   const q={app:app.input.value,colour:colour.input.value,market:market.input.value,clean:clean.input.checked,vegan:vegan.input.checked,halal:halal.input.checked},o=F.offer(q);
   if(o.short)out.append(verdict('Bilmeniz gereken',[o.short],'warn'));if(!o.items.length)out.append(verdict('Uygun ürün bulamadım',[...o.dropped,'Rengi, pazarı veya koşulları değiştirin.'],'warn'));else if(o.dropped.length)out.append(make('p','Bu pazar için elediklerim: '+o.dropped.join(' '),'deskNote'));
   const brief=t=>(/^.*?\.(?=\s)/.exec(t)||[t])[0];
   o.items.forEach((x,i)=>{const c=make('section',null,'offer');c.append(make('h4',(i?(i+1)+'. seçenek: ':'Önce bunu önerin: ')+x.title));if(x.why.length)c.append(list(x.why));c.append(make('p',brief(x.dose)));
    if(x.powder)c.append(make('p','Toz olarak da verebilirsiniz. '+brief(x.powder.dose)));
    const m=make('p',null,'chips');for(const s of x.market){const t=make('span',o.market+' · '+(x.market.length>1?s.name+': ':'')+F.STATUS[s.state]);t.dataset.s=s.state;t.title=s.text;m.append(t)}if(x.clean)m.append(make('span','E-kodsuz'));c.append(m,make('small',[...x.market.map(s=>s.text),...x.label].join(' ')));
    if(x.risk.length)fold(c,'Riski ve çözümü',b=>b.append(list(x.risk)));out.append(c)});
   if(o.items.length)out.append(make('p','Dozlar tipik ticari renk gücüne göredir. Sizin lotunuzun renk gücü farklıysa dozu oranla düzeltin. Bunlar izin verilen en yüksek doz değildir.','deskNote'));
   out.append(row(button('Birincinin reçetesini tasarla',()=>window.ChemDesk?.run(({choco:'çikolata',cola:'kola',beer:'bira',spirit:'likör'}[q.app]||F.CUSTOMERS.find(c=>c[0]===q.app)[2])+' için '+o.colour+' renk'+(q.clean?' e-kodsuz':'')))));
   if(o.cross.length)out.append(make('h4','Yanında bunları da önerin'),list(o.cross));
   if(o.message){const t=make('textarea'),said=make('p',null,'deskNote');t.value=o.message;t.rows=6;t.setAttribute('aria-label','Müşteriye gönderilecek mesaj');said.setAttribute('role','status');out.append(make('h4','Müşteriye hazır mesaj'),t,button('Mesajı kopyala',async()=>{try{await navigator.clipboard.writeText(t.value);said.textContent='Kopyalandı.'}catch{t.focus();t.select();said.textContent='Metin seçildi, kopyalayın.'}}),said)}
   fold(out,'Müşteriye sorulacak 7 soru',b=>b.append(list(o.ask,'ol')));fold(out,'Gönderilecek numune seti',b=>b.append(list(o.kit)));fold(out,'Hazırlanacak belgeler',b=>b.append(list(o.docs)));
   askTeam(out,o.customer+' müşterisine '+o.colour+' renk önerisi',{kind:'customer',...q},o.items.slice(0,3).map((x,i)=>(i+1)+'. '+x.title));
  });
  host.append(grid(app,colour,market),opts,button('Öneriyi hazırla',run,'btn btn-primary deskGo'),out);if(pre.app)run();
 }

 /* ---------- measurement ---------- */

 /* ---------- colour laboratory: four jobs that hand their numbers to each other ---------- */
 const K=F.LAB,num=(v,d=3)=>f(Number(Number(v).toPrecision(4)),d),plain=(v,d=3)=>v==null?'':String(Number(Number(v).toFixed(d))).replace('.',',');
 // Painted patches: what the numbers look like on a calibrated screen.
 function patches(items){const g=make('div',null,'swatches');for(const [name,c,note] of items){const b=make('div');const s=make('span');s.style.background=c.hex;s.setAttribute('role','img');s.setAttribute('aria-label',name+': '+c.name);b.append(s,make('b',name),make('small',c.name+(note?' · '+note:'')));g.append(b)}return g}
 const PLACE=[['strength','Renk gücü'],['tone','Renk tonu']];
 // The one answer a colour laboratory is asked for: strength, tone, or both?
 function placeOf(d){
  const g=make('div',null,'where'),x=d.diff,say={ok:['Aynı','ok'],weak:['Zayıf','warn'],strong:['Güçlü','warn']};
  for(const [k,name] of PLACE){const c=make('div'),v=k==='strength'?say[x.strength]||['Ölçülmedi','none']:x.tone===null?['Ölçülmedi','none']:x.tone?['Kaymış','warn']:['Aynı','ok'];c.dataset.tone=v[1];c.append(make('small',name+(x.guess?' (tahmin)':'')),make('strong',v[0]));
   if(k==='strength'&&x.factor)c.append(make('span','Referansın %'+f(100/x.factor,0)+' kadarı'));if(k==='tone')for(const s of x.shifts)c.append(make('span',s.name+' %'+f(Math.abs(s.change),0)+(s.change>=0?' fazla':' az')));g.append(c)}
  return g;
 }
 const JOBS=[['read','1 · Lotu ölç','Güç, pigment yüzdesi, indeks'],['even','2 · Farkı eşitle','Hangi lottan kaç kilo'],['dry','3 · Toz rengi','Teorik güç ve kurutma kaybı'],['look','4 · Hunter Lab','Rengi göster ve yorumla'],['sums','5 · Küçük hesaplar','Brix, kayıp, seyreltme, tartım, tuz']];
 function measure(host,pre={}){
  const bar=make('div',null,'labJobs'),body=make('div',null,'desk'),made={},shared={};bar.setAttribute('role','group');bar.setAttribute('aria-label','Renk laboratuvarı işleri');
  const open=(id,data)=>{for(const b of bar.children)b.setAttribute('aria-pressed',String(b.dataset.job===id));for(const k in made)made[k].box.hidden=k!==id;if(!made[id]){const box=make('div',null,'desk');body.append(box);made[id]={box,fill:DRAWJOB[id](box,pre,{open,shared})}}if(data)made[id].fill?.(data);if(data)bar.scrollIntoView?.({block:'start'})};
  for(const [id,name,hint] of JOBS){const b=button('',()=>open(id));b.dataset.job=id;b.append(make('span',name),make('small',hint));bar.append(b)}
  host.append(bar,body);open(JOBS.some(j=>j[0]===pre.job)?pre.job:'read');
 }
 function evenJob(host,pre){
  const kind=choose('Hangi renk?',[['red','Kırmızı-mor (antosiyanin)'],['beet','Pancar'],['other','Başka renk, yalnız güç']],'red'),out=make('div',null,'desk'),cards=make('div',null,'desk'),kg=field('Yapılacak parti, kg',{value:'100'}),tol=field('Kabul payı, ±%',{value:'5'}),aim=make('div');let lots=[],target={};
  const IDX={red:[['brown','Kahve indeksi','A420 ÷ tepe (A520 veya A525)'],['blue','Mavi indeks','A580 ÷ tepe (A520 veya A525)']],beet:[['tone','Ton oranı','A480 ÷ A535'],['brown','Kahve indeksi','A420 ÷ A535']],other:[]},idx=()=>IDX[kind.input.value];
  const parts=(hint={})=>({e1:field('Renk gücü, E1%',{value:plain(hint.e1),hint:'CU olarak da yazılır'}),...Object.fromEntries(idx().map(([k,n,t])=>[k,field(n,{value:plain(hint[k]),hint:t})]))});
  const values=p=>Object.fromEntries(Object.entries(p).map(([k,x])=>[k,x.input.type==='text'&&k==='name'?x.input.value.trim():read(x)]));
  const drawAim=v=>{target=parts(v);aim.replaceChildren(make('h4','Hedef: referans lot'),grid(...Object.values(target)))};
  const add=(v={})=>{if(lots.length>=6)return;const box=make('section',null,'lotCard'),p={name:field('Adı',{value:v.name||(lots.length?'Karıştırılacak lot '+lots.length:'Düzeltilecek lot'),text:true}),...parts(v),kg:field('Elimde kaç kg var?',{value:plain(v.kg),hint:'Boşsa sınırsız'})},me={box,p};
   box.append(grid(...Object.values(p)));if(lots.length)box.append(button('Bu lotu çıkar',()=>{lots=lots.filter(x=>x!==me);box.remove()}));lots.push(me);cards.append(box)};
  const reset=(data={})=>{lots=[];cards.replaceChildren();drawAim(data.target||{});for(const l of data.lots||[{},{}])add(l);out.replaceChildren()};
  kind.input.onchange=()=>{const keep=lots.map(l=>values(l.p)),t=values(target);reset({target:t,lots:keep})};
  const run=()=>guard(out,()=>{
   const q={kg:read(kg),tolerance:read(tol)??5,toneTolerance:read(tol)??5,target:values(target),lots:lots.map(l=>values(l.p)).filter((l,i)=>!i||l.e1!==undefined)},r=K.equalise(q),b=r.best,names=Object.fromEntries(idx().map(x=>[x[0],x[1]]));
   out.append(verdict(b.ok?'Hedefe ulaşılıyor':'Bu lotlarla hedefe ulaşılmıyor',r.notes,b.ok?'ok':'warn'));
   out.append(make('h4',f(q.kg,1)+' kg parti için'),table(['Koyacağınız','kg','Pay'],[...b.rows.map(x=>[x.name,f(x.kg,2),'%'+f(x.pct,1)]),...b.carrier.kg>.005?[['Taşıyıcı (maltodekstrin veya ürünün kendi taşıyıcısı)',f(b.carrier.kg,2),'%'+f(b.carrier.pct,1)]]:[]]));
   out.append(table(['Karışımda beklenen','Sonuç','Hedef'],[['Renk gücü, E1%',f(b.predicted.e1,2),f(r.target.e1,2)],...r.keys.map(k=>[names[k]||k,f(b.predicted[k],3),f(r.target[k],3)])]));
   if(r.rescue){const first=r.rescue.rows.find(x=>x.name===q.lots[0].name);out.append(verdict('Eldeki lottan daha çok kullanmak isterseniz',['“'+first.name+'” partide en çok %'+f(first.pct,0)+' olabilir. Karışım: '+r.rescue.rows.map(x=>x.name+' '+f(x.kg,1)+' kg').join(', ')+(r.rescue.carrier.kg>.05?', taşıyıcı '+f(r.rescue.carrier.kg,1)+' kg':'')+'.','Sonuç kabul payının yarısını aşmaz, ölçüm hatasına yer kalır.']))}
   out.append(make('h4','Nasıl uygulayın?'),list(r.todo,'ol'));
   fold(out,'Nasıl hesapladım?',x=>x.append(list(['Absorbanslar toplanır, indeksler toplanmaz. Bu yüzden her lotun 420, 520 ve 580 nm değerini ayrı ayrı topladım.','Taşıyıcı gücü düşürür ama indeksleri değiştirmez. Ton yalnız başka bir lotla düzelir.','Hesap berrak çözelti içindir. Pigmentler ürünün içinde birbirini etkileyebilir, bu yüzden küçük deneme şarttır.'])));
  });
  host.append(make('p','Referansa uymayan lotu, elinizdeki başka lotlarla ve taşıyıcıyla hedefe getirir. Kaç kilo koyacağınızı yazar.'),kind,aim,make('h4','Lotlar'),cards,row(button('Lot ekle',()=>add()),button('Örnek sayılarla dene',()=>{kind.input.value='red';reset({target:{e1:20,brown:.4,blue:.3},lots:[{name:'Esmerleşmiş lot',e1:24,brown:.55,blue:.3},{name:'Taze lot',e1:30,brown:.32,blue:.24},{name:'Mor patates',e1:22,brown:.36,blue:.52}]});run()})),grid(kg,tol),button('Karışımı hesapla',run,'btn btn-primary deskGo'),out);
  reset();
  return data=>{kind.input.value=data.kind||'red';reset(data);};
 }
 function dryJob(host){
  const a={feedE1:field('Beslemenin renk gücü, E1%',{hint:'Kurutmadan önce ölçün'}),feedSolids:field('Besleme kuru maddesi, %'),moisture:field('Toz nemi, %',{value:'5'}),feedKg:field('Besleme, kg',{hint:'Verim için, isteğe bağlı'}),powderKg:field('Çıkan toz, kg',{hint:'İsteğe bağlı'}),powderE1:field('Tozun renk gücü, E1%',{hint:'Ölçtüyseniz'})},out=make('div',null,'desk');
  const run=()=>guard(out,()=>{const q=Object.fromEntries(Object.entries(a).map(([k,x])=>[k,read(x)]).filter(x=>x[1]!==undefined)),r=K.powder(q);
   out.append(verdict(r.title,r.why,r.level),table(['Değer','Sonuç'],[[['Teorik toz rengi, E1%','Hiç renk kaybolmasaydı'],num(r.expected)],[['Koyulaşma','1 kg toz için gereken besleme'],f(r.concentration,2)+' kg'],...r.theoreticalKg!==null?[['Teorik toz',f(r.theoreticalKg,1)+' kg'],['Uçacak su',f(r.waterKg,1)+' kg']]:[],...r.collected!==null?[['Toplama verimi','%'+f(r.collected,1)]]:[],...r.kept!==null?[[['Korunan renk','Ölçülen ÷ teorik'],'%'+f(r.kept,1)]]:[],...r.overall!==null?[[['Çuvala giren renk','Beslemedeki rengin payı'],'%'+f(r.overall,1)]]:[]]),make('h4','Şimdi ne yapın?'),list(r.todo,'ol'))});
  host.append(make('p','Beslemeyi ölçün, tozun ne kadar güçlü çıkması gerektiğini söyleyeyim. Tozu da ölçerseniz kurutucuda ne kadar renk kaybettiğinizi bulurum.'),grid(...Object.values(a)),row(button('Teorik toz rengini hesapla',run,'btn btn-primary'),button('Örnek sayılarla dene',()=>{for(const [k,v] of Object.entries({feedE1:4,feedSolids:32,moisture:4,feedKg:100,powderKg:28,powderE1:11.2}))put(a[k],v);run()})),out);
  fold(host,'Tersini hesapla: istediğim toz için besleme çözeltisi',b=>{
   const q={target:field('İstediğim toz gücü, E1%'),e1:field('Konsantrenin gücü, E1%'),solids:field('Konsantrenin kuru maddesi, %'),feedSolids:field('Besleme kuru maddesi, %',{value:'30'}),moisture:field('Toz nemi, %',{value:'5'}),loss:field('Beklenen renk kaybı, %',{value:'3'}),kg:field('Hazırlanacak besleme, kg',{value:'100'})},o=make('div',null,'desk');
   b.append(grid(...Object.values(q)),button('Beslemeyi hesapla',()=>guard(o,()=>{const v=Object.fromEntries(Object.entries(q).map(([k,x])=>[k,read(x)])),r=K.feed({target:v.target,parts:[{name:'Renk konsantresi',e1:v.e1,solids:v.solids}],moisture:v.moisture??5,loss:v.loss??3,feedSolids:v.feedSolids??30,kg:v.kg??100});
    o.append(table(['Besleme çözeltisi','kg','Pay'],r.rows.map(x=>[x.name,f(x.kg,2),'%'+f(x.pct,1)])),list(['Yaklaşık '+f(r.powderKg,1)+' kg toz çıkar (toplama kaybı hariç).',...r.notes]))})),o)});
  return data=>{for(const [k,v] of Object.entries(data))if(a[k])put(a[k],plain(v))};
 }
 function lookJob(host){
  const space=choose('Cihazınızın ölçeği',[['cielab','CIELAB (L*a*b*)'],['hunter','Hunter Lab']],'cielab'),lim=field('En çok renk farkı, ΔE',{value:'2',hint:'Müşteriyle yazdığınız sınır'}),rows=['L','a','b'].map(k=>[field('Numune '+k),field('Referans '+k,{hint:k==='L'?'Boşsa yalnız rengi gösteririm':''})]),out=make('div',null,'desk');for(const x of rows.slice(1).flat())x.input.inputMode='text';
  const run=()=>guard(out,()=>{
   const s=rows.map(r=>read(r[0])),t=rows.map(r=>read(r[1])),sp=space.input.value,both=t.some(v=>v!==undefined),a=K.colour(s,sp),b=both?K.colour(t,sp):null;
   out.append(patches([['Numune',a],...b?[['Referans',b]]:[]]));
   if(b){const h=F.hunter({sample:a.lab,reference:b.lab,limit:read(lim)??2}),d=F.colourDecision({hunter:h});out.append(verdict(h.pass?'Fark sınırın içinde':'Fark sınırın dışında',[h.say,'ΔE00 '+f(h.value,2)+', sınırınız '+f(h.limit,2)+'.'],h.pass?'ok':'warn'));
    out.append(table(['Fark','Değer','Anlamı'],[['ΔL* açıklık',f(h.d.L,2),Math.abs(h.d.L)<.5?'aynı':h.d.L>0?'daha açık, renk zayıf olabilir':'daha koyu, renk güçlü olabilir'],['Δa*',f(h.d.a,2),Math.abs(h.d.a)<.5?'aynı':h.d.a>0?'kırmızı yönü':'yeşil yönü'],['Δb*',f(h.d.b,2),Math.abs(h.d.b)<.5?'aynı':h.d.b>0?'sarı yönü':'mavi yönü'],['ΔC* canlılık',f(h.d.C,2),Math.abs(h.d.C)<.5?'aynı':h.d.C>0?'daha canlı':'daha mat'],['ΔH* ton',f(h.d.H,2),h.d.H<.5?'aynı':'ton kaymış']]),make('h4',d.diff?.title||d.title),d.diff&&!h.pass?placeOf(d):'',list(d.todo,'ol'))}
   out.append(make('h4','İki ölçekte değerler'),table(['Değer','Numune',...b?['Referans']:[]],[['CIELAB L* / a* / b*',a.lab.map(v=>f(v,1)).join(' / '),...b?[b.lab.map(v=>f(v,1)).join(' / ')]:[]],['Hunter L / a / b',a.hunter.map(v=>f(v,1)).join(' / '),...b?[b.hunter.map(v=>f(v,1)).join(' / ')]:[]],[['Ton açısı, h°','0 kırmızı, 90 sarı, 180 yeşil, 270 mavi'],f(a.hue,0),...b?[f(b.hue,0)]:[]],[['Canlılık, C*','Büyükse renk daha doygun'],f(a.chroma,1),...b?[f(b.chroma,1)]:[]]]));
   out.append(make('p','Ekrandaki renk yaklaşıktır. İki ölçeğin sayıları birbirinin yerine yazılmaz, çevirme D65 ışığı ve 2° gözlemci içindir.','deskNote'));
  });
  host.append(make('p','Hunter cihazındaki üç sayıyı yazın. Rengi ekranda gösterir, referanstan ne yöne saptığını ve nedenini söylerim.'),space,...rows.map(r=>grid(...r)),lim,row(button('Rengi göster',run,'btn btn-primary'),button('Örnek sayılarla dene',()=>{space.input.value='cielab';[[46,42],[31,38],[-4,-9]].forEach((v,i)=>{put(rows[i][0],v[0]);put(rows[i][1],v[1])});run()})),out);
  fold(host,'L, a, b ne demek?',b=>b.append(list(['L: 0 siyah, 100 beyaz. Numunede yüksekse renk daha zayıf veya daha az kullanılmış.','a: artı kırmızı, eksi yeşil.','b: artı sarı, eksi mavi.','Güç farkı L ve canlılığı birlikte değiştirir. Ton farkı a ile b arasındaki dengeyi değiştirir.','İki numuneyi hep aynı dozda, aynı üründe ve aynı kapta okuyun.'])));
 }
 function sumsJob(host){
  const one=(title,say,parts,run)=>fold(host,title,b=>{const out=make('div',null,'desk');b.append(make('p',say,'deskNote'),grid(...Object.values(parts)),button('Hesapla',()=>guard(out,()=>out.append(verdict(...run(Object.fromEntries(Object.entries(parts).map(([k,x])=>[k,read(x)])))))),'btn btn-primary'),out)});
  host.append(make('p','Kalite masasında her gün yapılan kısa hesaplar.'));
  one('Seyreltme: partiye kaç kg renk koyayım?','Güçlü lotu istenen güce indirir. İki gücü aynı birimle yazın.',{power:field('Elinizdeki renk gücü'),target:field('İstenen renk gücü'),kg:field('Parti, kg',{value:'100'})},v=>{const r=K.need4(v);return [f(r.colour,2)+' kg renk, '+f(r.rest,2)+' kg taşıyıcı',['Hesap: '+f(v.kg)+' × '+f(v.target,3)+' ÷ '+f(v.power,3)+'.','Karışımı ölçün, sonuç %2’den çok saparsa düzeltin.'],'ok']});
  one('Brix çevirme: renk gücü başka Brix’te kaç olur?','Konsantreyi koyulaştırınca veya seyreltince renk gücü kuru maddeyle aynı oranda değişir.',{value:field('Ölçülen renk gücü'),from:field('Ölçtüğünüz Brix'),to:field('İstenen Brix')},v=>[f(v.to,1)+' °Bx’te ≈ '+f(K.brix(v),2),['Hesap: '+f(v.value,3)+' × '+f(v.to,1)+' ÷ '+f(v.from,1)+'.','Evaporatörde renk yanarsa gerçek sonuç daha düşük çıkar. Koyulaştırdıktan sonra yeniden ölçün.'],'ok']);
  one('Renk kaybı veya nem kaybı, %','Isı, ışık, raf ömrü veya kurutma denemesinde başlangıç ile son ölçümü karşılaştırır.',{start:field('Başlangıç değeri'),end:field('Son değer')},v=>{const r=K.loss(v);return [r<0?'Değer %'+f(-r,1)+' arttı':'Kayıp %'+f(r,1),[r<0?'Renk artmaz. Buharlaşma, farklı seyreltme veya ölçüm hatası arayın.':r<=5?'Küçük kayıp. Ölçüm tekrar hatasını da denetleyin.':r<=20?'Belirgin kayıp. Oksijeni, ışığı, pH’ı ve sıcaklığı sırayla deneyin.':'Büyük kayıp. Bu koşulda başka pigment veya koruma gerekir.'],r<0||r>20?'warn':'ok']});
  one('Numune tartımı: kaç gram alayım?','Spektrofotometrede 0,5 okuyacak tartımı verir.',{e1:field('Beklenen renk gücü, E1%'),volMl:field('Balon joje, mL',{value:'100'}),df:field('Ek seyreltme (yoksa 1)',{value:'1'})},v=>{const r=K.weigh(v);return ['≈ '+f(r.grams,4)+' g tartın',['Kabul aralığı '+f(r.range[0],4)+' – '+f(r.range[1],4)+' g (absorbans 0,2–0,8).',r.grams<.05?'Çok az. Tartım hatası büyür: daha çok tartıp ek seyreltme yapın.':''],r.grams<.05?'warn':'ok']});
  const line=(n,p,s)=>[field(n+', karışımdaki payı %',{value:p}),field(n+', tuz oranı %',{value:s})],rows=[...[['Tuz','','100'],['Hidrolize protein','','55'],['Maya ekstraktı','','10'],['Diğer','','0']].map(x=>line(...x))];
  fold(host,'Çeşnideki toplam tuz',b=>{const dose=field('Ürüne verilen çeşni, %',{value:'6'}),out=make('div',null,'desk');b.append(make('p','Tuz yalnız tuz satırından gelmez. Hidrolize protein, maya ekstraktı ve et aromaları da tuz taşır. Oranı tedarikçi belgesinden alın.','deskNote'),...rows.map(r=>grid(...r)),dose,button('Tuzu hesapla',()=>guard(out,()=>{const t=K.salt(rows.map(([p,s])=>({pct:read(p),salt:read(s)}))),d=read(dose);out.append(verdict('Karışımda toplam tuz %'+f(t,1),[d?'Ürüne %'+f(d,1)+' verilirse üründe %'+f(t*d/100,2)+' tuz olur (ürünün kendi tuzu hariç).':''],t>60?'warn':'ok'))}),'btn btn-primary'),out)});
  return ()=>{};
 }
 const DRAWJOB={read:readJob,even:evenJob,dry:dryJob,look:lookJob,sums:sumsJob};
 function readJob(host,pre={},{open,shared}={}){
  let scan=null;
  const pig=choose('Hangi pigment?',Object.entries(F.PIGMENTS).map(([k,p])=>[k,p.name]),pre.pigment||'anthocyanin'),how=make('p',null,'deskNote'),reads=make('div',null,'reads'),out=make('div',null,'desk'),file=make('input'),said=make('p',null,'deskNote');said.setAttribute('role','status');
  const mass=field('Tartım, g',{hint:'Çözdüğünüz numune'}),vol=field('Hacim, mL',{value:'100',hint:'Balon jojenin hacmi'}),df=field('Seyreltme katı',{value:'1',hint:'1 mL’yi 10 mL yaptıysanız 10'}),path=field('Küvet, cm',{value:'1'}),km=field('Kuru madde, %',{hint:'Bilmiyorsanız boş bırakın'}),rmass=field('Referans tartımı, g',{hint:'Boşsa numuneyle aynı sayılır'}),rdf=field('Referans seyreltmesi',{hint:'Boşsa numuneyle aynı sayılır'}),tol=field('Kabul payı, ±%',{value:'5'});
  let cells=[];
  const top=choose('Tepe rengi hangi dalga boyunda okudunuz?',[['520','520 nm (tedarikçi belgelerinin çoğu)'],['525','525 nm']],'520');
  const peakNm=()=>{const p=F.PIGMENTS[pig.input.value];return p.peaks?Number(top.input.value):p.nm};
  const nms=()=>{const p=F.PIGMENTS[pig.input.value];return [peakNm(),...p.extra]};
  function draw(){const p=F.PIGMENTS[pig.input.value];top.hidden=!p.peaks;how.textContent='Tepe '+peakNm()+' nm · çözücü: '+p.medium+'. Aynı çözücüyle sıfırlayın.';reads.replaceChildren(make('b','Dalga boyu'),make('b','Numune'),make('b','Referans lot'));cells=nms().map((n,i)=>{const a=make('input'),b=make('input');for(const [x,t] of [[a,'numune'],[b,'referans']]){x.inputMode='decimal';x.maxLength=12;x.setAttribute('aria-label','A'+n+' '+t);x.placeholder=!i&&t==='numune'?'gerekli':'varsa'}reads.append(make('span',n+' nm'+(i?'':' · asıl renk')),a,b);return {n,a,b}})}
  pig.input.onchange=top.input.onchange=draw;draw();
  const val=(n,name)=>{const t=n.value.trim();if(!t)return undefined;const v=Number(t.replace(',','.'));if(!Number.isFinite(v)){n.focus();throw Error(name+' sayı olmalı.')}return v};
  const space=choose('Ölçek',[['cielab','CIELAB (L*a*b*)'],['hunter','Hunter Lab']],'cielab'),lim=field('En çok renk farkı',{value:'2',hint:'Müşteriyle yazdığınız sınır'}),lab=['L','a','b'].map(k=>[field('Numune '+k),field('Referans '+k)]);for(const x of lab.slice(1).flat())x.input.inputMode='text';// the phone number pad has no minus sign
 
  function gather(){
   const sm={a:val(cells[0].a,cells[0].n+' nm'),massG:read(mass),volMl:read(vol),df:read(df)??1,path:read(path)??1,extra:Object.fromEntries(cells.slice(1).map(c=>[c.n,val(c.a,c.n+' nm')]).filter(x=>x[1]!==undefined))},ra=val(cells[0].b,'Referans '+cells[0].n+' nm');
   const ref=ra===undefined?undefined:{...sm,a:ra,massG:read(rmass)??sm.massG,df:read(rdf)??sm.df,extra:Object.fromEntries(cells.slice(1).map(c=>[c.n,val(c.b,'Referans '+c.n+' nm')]).filter(x=>x[1]!==undefined))};
   const L=lab.map(x=>x.map(read)),some=L.flat().some(v=>v!==undefined),q={kind:'measure',tolerance:read(tol)??5};
   if(sm.a!==undefined||!some)q.measure={pigment:pig.input.value,...F.PIGMENTS[pig.input.value].peaks?{nm:peakNm()}:{},sample:sm,...ref?{reference:ref}:{},...read(km)!==undefined?{solids:read(km)}:{}};
   if(some)q.hunter={sample:L.map(x=>x[0]),reference:L.map(x=>x[1]),space:space.input.value,limit:read(lim)??2};return q;
  }
  function show(){guard(out,()=>{
   const q=gather(),m=q.measure?F.measure(q.measure):null,h=q.hunter?F.hunter(q.hunter):null,d=F.colourDecision({measured:m,hunter:h,tolerance:q.tolerance});
   out.append(verdict(d.title,d.diff?[]:d.why,d.level));
   if(d.diff&&(d.diff.strength||d.diff.tone!==null)){out.append(make('h4',d.diff.title),placeOf(d))}
   if(d.diff)fold(out,'Neden böyle dedim?',b=>b.append(list(d.why)),d.level!=='ok');out.append(make('h4','Şimdi ne yapın?'),list(d.todo,'ol'));
   if(m?.reference&&d.diff&&!['none','unknown'].includes(d.diff.where)){const pick=x=>({e1:x.e1,brown:x.index.brown,blue:x.index.blue,tone:x.index.tone}),kind=q.measure.pigment==='anthocyanin'?'red':q.measure.pigment==='betanin'?'beet':'other';out.append(button('Bu lotu referansa eşitle',()=>open('even',{kind,target:pick(m.reference),lots:[{name:'Ölçtüğüm lot',...pick(m)},{}]}),'btn btn-primary'))}
   if(h){const a=K.colour(q.hunter.sample,h.space),b=K.colour(q.hunter.reference,h.space);out.append(patches([['Numune',a],['Referans',b]]))}
   else if(scan){try{out.append(make('h4','Küvetteki çözeltinin rengi'),patches([['Okunan çözelti',K.seen(scan)],['İki katı koyu',K.seen(scan,2)],['Yarısı',K.seen(scan,.5)]]))}catch{/* the scan does not cover the visible range */}}
   if(m){const rows=[[['Renk gücü, E1%','1 g / 100 mL çözeltinin absorbansı. Etiketteki CU çoğunlukla budur'],f(m.e1,2),m.reference?f(m.reference.e1,2):'–'],[['E10%','Bazı alıcılar bunu ister'],f(m.e10,1),m.reference?f(m.reference.e1*10,1):'–']];
    if(m.strength!==null)rows.push([['Referansa göre güç','%100 ise aynı dozu kullanın'],'%'+f(m.strength,1),'%100']);if(m.active!==null)rows.push([['Pigment miktarı',m.activeAs+' cinsinden'],'%'+f(m.active,2),'–']);if(m.dry!==null)rows.push([['Kuru bazda E1%','Nemin etkisi çıkarılmış'],f(m.dry,2),'–']);if(m.asta!==null)rows.push([['ASTA renk birimi','Paprika ticaretinde kullanılır'],f(m.asta,0),'–']);
    for(const [k,v] of Object.entries(m.index))rows.push([F.INDEX[k],f(v,3),m.reference?.index[k]!=null?f(m.reference.index[k],3):'–']);out.append(make('h4','Spektrofotometre'),table(['Değer','Numune','Referans'],rows));if(m.active===null)out.append(make('p','Bu pigment için resmî metinde doğruladığım saf madde değeri yok. Pigment yüzdesi uydurmuyorum, referans lotla karşılaştırın.','deskNote'));if(m.source)out.append(source([m.source]))}
   if(h)out.append(make('h4','Hunter / L*a*b*'),table(['Fark','Değer','Anlamı'],[['ΔL',f(h.d.L,2),Math.abs(h.d.L)<.5?'aynı':h.d.L>0?'daha açık':'daha koyu'],['Δa',f(h.d.a,2),Math.abs(h.d.a)<.5?'aynı':h.d.a>0?'kırmızı yönü':'yeşil yönü'],['Δb',f(h.d.b,2),Math.abs(h.d.b)<.5?'aynı':h.d.b>0?'sarı yönü':'mavi yönü'],['ΔC canlılık',f(h.d.C,2),Math.abs(h.d.C)<.5?'aynı':h.d.C>0?'daha canlı':'daha mat'],[h.e00===null?'ΔE Hunter':'ΔE00',f(h.value,2),h.pass?'sınırın içinde':'sınırın dışında']]));
   const sheet={at:new Date().toISOString(),name:m?m.name:'Renk',rows:[...m?[['E1% ('+m.nm+' nm)',f(m.e1,2)],...m.strength!==null?[['Referansa göre renk gücü','%'+f(m.strength,1)]]:[],...m.active!==null?[['Pigment ('+m.activeAs+')','%'+f(m.active,2)]]:[],...Object.entries(m.index).map(([k,v])=>[F.INDEX[k][0],f(v,3)])]:[],...h?[['L / a / b',q.hunter.sample.map(v=>f(v,2)).join(' / ')],['ΔE',f(h.value,2)]]:[]]};
   out.append(make('p',save(LAST,sheet)?'Sonuç analiz sertifikasına hazır.':'Sonuç bu cihaza kaydedilemedi.','deskNote'));
   if(m)fold(out,'Lotu standart renge getir',b=>{const kg=field('Elimdeki toz, kg',{value:'100'}),t=field('Hedef E1%',{value:m.reference?f(m.reference.e1,2).replaceAll('.',''):''}),g=field('Güçlü lotun E1%',{hint:'Yalnız lot zayıfsa'}),o=make('div');b.append(grid(kg,t,g),button('Hesapla',()=>guard(o,()=>o.append(verdict('Karışım',[F.standardise({kg:read(kg),e1:m.e1,target:read(t),strongE1:read(g)}).text,'Karıştırdıktan sonra üç noktadan numune alıp yeniden ölçün.'])))),o)});
   askTeam(out,'Renk ölçümü: '+d.title,q,d.why.slice(0,3));
  })}
  function example(){pig.input.value='anthocyanin';draw();[[.45,.5],[.2,.18],[.19,.2],[.01,.01]].forEach((v,i)=>{if(cells[i]){cells[i].a.value=String(v[0]).replace('.',',');cells[i].b.value=String(v[1]).replace('.',',')}});put(mass,.1);put(vol,100);put(df,10);put(km,95);[[38.2,37],[24.1,26.5],[3.4,2.1]].forEach((v,i)=>{put(lab[i][0],v[0]);put(lab[i][1],v[1])});labBox.open=true;show()}
  file.type='file';file.accept='.csv,.txt,.tsv,.dx,text/plain,text/csv';file.setAttribute('aria-label','Cihaz dosyası');
  file.onchange=async()=>{const x=file.files[0];if(!x)return;try{if(x.size>1e6)throw Error('Dosya 1 MB’den büyük. Tek numuneyi dışa aktarın.');const pts=F.spectrum(await x.text());scan=pts;let n=0;for(const c of cells){const v=F.at(pts,c.n);if(v!==null){c.a.value=f(v,4).replaceAll('.','');n++}}const top=F.peak(pts);said.textContent=pts.length+' nokta okundu, '+n+' değer dolduruldu. Görünür bölgede tepe '+f(top,0)+' nm.'+(Math.abs(top-cells[0].n)>12?' Beklenen tepe '+cells[0].n+' nm. Pigmenti, pH’ı ve çözücüyü denetleyin.':'')}catch(e){said.textContent=e.message}file.value=''};
  const up=make('div',null,'deskNote');up.append(make('p','Cihazın CSV veya TXT dosyasını da okuyabilirim:'),file,said);
  host.append(pig,top,how,reads,grid(mass,vol,df,path,km,tol));const extra=fold(host,'Referansı farklı tarttıysanız',b=>b.append(grid(rmass,rdf)));
  const labBox=make('details'),lb=make('div');labBox.append(make('summary','Hunter Lab değerlerini ekle'),lb);lb.append(grid(space,lim),grid(...lab.flat()));extra.after(labBox);
  host.append(up,button('Sonucu göster',show,'btn btn-primary deskGo'),button('Örnek sayılarla dene',example),out);
  fold(host,'Nasıl ölçülür? Adım adım',b=>b.append(list(['Cihazı 20 dakika ısıtın.','Numuneyi 0,001 g hassasiyetle tartın ve sayıyı yazın.','Yukarıdaki çözücüde çözün, balon jojeyi çizgisine tamamlayın.','Bulanıksa 0,45 µm filtreden süzün.','Küveti yalnız çözücüyle doldurup sıfırlayın.','Numuneyi okuyun. Absorbans 0,8’i geçerse seyreltin, katını yazın.','Referans lotu aynı gün, aynı şekilde ölçün.','Her ölçümü iki kez yapın. Sonuçlar %2’den çok ayrılırsa tekrarlayın.'],'ol')));
 }

 /* ---------- caramel ---------- */
 function caramel(host,pre={}){
  const type=choose('Karamel sınıfı',Object.entries(F.CARAMEL).map(([k,c])=>[k,c.code+' · '+c.name]),pre.type||'d'),body=make('div',null,'desk');host.append(type,body);
  const draw=()=>{
   const k=type.input.value,c=F.CARAMEL[k];body.replaceChildren();let hue,rx,solids,ci,vals={};
   body.append(verdict(c.code+' · '+c.name,[c.made,'Yükü: '+c.charge+'. Kime satılır: '+c.use+'.',c.not]));
   fold(body,'Renk ölçümü: güç, ton indeksi, EBC',b=>{
    const a6=field('A610'),a5=field('A510'),a56=field('A560',{hint:'İsteğe bağlı'}),gl=field('Çözelti, g/L',{value:'1',hint:'%0,1 çözelti = 1 g/L'}),km=field('Kuru madde, %'),o=make('div',null,'desk');
    b.append(make('p','1 g karamel tartın, 1 litreye suyla tamamlayın, 1 cm küvette okuyun.'),grid(a6,a5,a56,gl,km),button('Rengi hesapla',()=>guard(o,()=>{const r=F.caramelColour({type:k,a610:read(a6),a510:read(a5),a560:read(a56),gl:read(gl)??1,solids:read(km)});hue=r.hue;solids=read(km);
     o.append(...r.warnings.length?[verdict('Ölçüm uyarısı',r.warnings,'warn')]:[],table(['Değer','Sonuç'],[[['Renk gücü, üründe','%0,1 çözeltide A610'],f(r.asIs,4)],...r.ci!==null?[[['Renk yoğunluğu, kuru madde','Yasal tanım, şartnamede kullanılır'],f(r.ci,4)]]:[],...r.hue!==null?[[['Ton indeksi',r.hueSay],f(r.hue,2)]]:[],...r.ebc!==null?[[['EBC','Bira ve içecek alıcıları sorar'],f(r.ebc,0)]]:[],...r.tp!==null?[[['Renk gücü, 560 nm','ABD’li alıcılar kullanır'],f(r.tp,4)]]:[]]));
     ci=r.ci;if(ci!==null){const i=body.querySelector('[data-k=ci] input'),j=body.querySelector('[data-k=km] input');if(i)put(i.closest('label'),Number(ci.toFixed(4)));if(j)put(j.closest('label'),solids)}
     fold(o,'Suyla hedef renge indir',x=>{const kg=field('Parti, kg',{value:pre.kg?String(pre.kg):'1000'}),t=field('Hedef A610',{hint:'%0,1 çözeltide'}),q=make('div');x.append(grid(kg,t),button('Su miktarını bul',()=>guard(q,()=>{const d=F.dilute({kg:read(kg),asIs:r.asIs,target:read(t),solids:read(km)});q.append(verdict(f(d.water,1)+' kg su ekleyin',['Toplam '+f(d.total,1)+' kg olur.'+(d.solids?' Kuru madde %'+f(d.solids,1)+' değerine iner, mikrop dayanımını yeniden denetleyin.':'')]))})),q)});
     o.append(r.ebc===null?make('p','Bu sınıf için yayınlanmış EBC çevirme sayısı bulamadım.','deskNote'):'',source([F.SRC.eu,F.SRC.hue,F.SRC.ebc]))})),o)},true);
   fold(body,'Şartname kontrolü: 4-MEI, azot, kükürt',b=>{
    const km=field('Kuru madde, %',{value:solids!=null?String(solids).replace('.',','):''}),keys=[...new Map(c.limits.map(l=>[l.key==='deaMin'?'dea':l.key,l])).entries()],fs=keys.map(([key,l])=>{const x=field(l.name+(l.unit?', '+l.unit:''),{hint:'Sınır: '+(l.min!=null?'en az '+f(l.min,2)+' ':'')+(l.max!=null?'en çok '+f(l.max,2):'')+(l.eq?' (0,1 renge göre)':'')});x.dataset.k=key;if(key==='ci'&&ci!=null)put(x,Number(ci.toFixed(4)));return x}),o=make('div',null,'desk');
    km.dataset.k='km';b.append(make('p','Laboratuvar raporundaki sayıları ürünün kendisi üzerinden yazın. Yasal baza çevirmeyi ben yaparım.'),grid(km,...fs),button('Lotu denetle',()=>guard(o,()=>{vals=Object.fromEntries(fs.map(x=>[x.dataset.k,read(x)]).filter(x=>x[1]!==undefined));solids=read(km);const r=F.caramelCheck({type:k,solids,values:vals});
     o.append(verdict(r.title,[r.note],r.level),table(['Analiz','Yasal bazda','Durum'],r.rows.map(x=>[[x.name,x.raw!=null?'Ölçülen '+f(x.raw,3)+' '+x.unit:''],x.value!=null?f(x.value,3)+' '+x.unit:'–',x.state==='ok'?'Uygun':x.state==='bad'?'Sınır dışı':x.text])),source([F.SRC.eu,F.SRC.jecfa]),make('p','Bu sınırlar resmî metnin arama özetlerinden alındı. Sertifika vermeden önce yürürlükteki metni açıp karşılaştırın.','deskNote'))})),o)});
   fold(body,'Reaktör: ısıtma, soğutma ve basınç',b=>{
    const g={kg:field('Şurup, kg',{value:pre.kg?String(pre.kg):'1000'}),brix:field('Brix',{value:'75'}),from:field('Başlangıç, °C',{value:'60'}),to:field('Hedef, °C',{hint:'Kendi doğrulanmış sıcaklığınız',value:k==='d'?'130':k==='c'?'120':''}),jacket:field('Ceket, °C',{value:'160'}),area:field('Isı alanı, m²',{value:'5',hint:'Reaktör etiketinde yazar'}),u:field('Isı geçişi, W/m²K',{value:'300',hint:'Bilmiyorsanız bırakın'}),quenchKg:field('Soğutma suyu, kg',{value:'0',hint:'İçine verilen su'}),coolTo:field('Soğut, °C',{value:'80'}),coolant:field('Ceket suyu, °C',{value:'20'})},o=make('div',null,'desk');
    b.append(grid(...Object.values(g)),button('Süreyi hesapla',()=>guard(o,()=>{const q=Object.fromEntries(Object.entries(g).map(([n,x])=>[n,read(x)]).filter(x=>x[1]!==undefined)),r=F.reactor(q);rx=q;
     o.append(table(['Değer','Sonuç'],[['Isıtma süresi',f(r.heatMin,0)+' dk'],['Isıtma enerjisi',f(r.heatKwh,0)+' kWh'],[['Basınç, yalnız su buharı','Amonyak ve tepkime gazı bunu artırır'],f(r.barG,2)+' bar(g)'],...r.quench?[['Su verince sıcaklık',f(r.quench.to,0)+' °C'],['Su verince Brix',f(r.quench.brix,1)]]:[],...r.coolMin!=null?[['Ceketle soğutma',f(r.coolMin,0)+' dk']]:[],['Kuru madde',f(r.solidsKg,1)+' kg']]),list(r.notes),verdict('Reaktör güvenliği',F.SAFE,'stop'))})),o)});
   fold(body,'Üretim adımları ve nedenleri',b=>{const o=make('ol',null,'deskSteps');for(const [t,h,w] of F.PROCESS[k]){const li=make('li');li.append(make('p',t+': '+h),make('small','Neden: '+w));o.append(li)}b.append(o,...k==='a'||k==='b'?[]:[make('p','Amonyum ve sülfit oranı ürüne göre çok değişir. Uydurma bir sayı vermiyorum, kendi doğrulanmış oranınızı kullanın.')],verdict('Başlamadan önce',F.SAFE,'stop'),source(F.PROCESS_SRC[k].map(x=>F.SRC[x])))});
   if(k==='c'||k==='d')fold(body,'4-MEI: bir porsiyonda ne kadar?',b=>{const mg=field('4-MEI, mg/kg karamel'),dose=field('Doz, g karamel / kg ürün'),ser=field('Porsiyon, g',{value:'330'}),o=make('div',null,'desk');b.append(grid(mg,dose,ser),button('Hesapla',()=>guard(o,()=>{const r=F.mei({mg:read(mg),doseGkg:read(dose),servingG:read(ser)});o.append(verdict(r.level==='ok'?'Eşiğin altında':'Eşiğin üstünde',[r.text],r.level),source([F.SRC.prop65]))})),o)});
   const team=make('div');body.append(team);const ask=button('Claude ve ChatGPT’ye hazırla',()=>{team.replaceChildren();try{askTeam(team,c.code+' değerlendirmesi',{kind:'caramel',type:k,hue:hue??undefined,...solids?{solids,values:vals}:{},...rx?{reactor:rx}:{}},[c.name+', '+(Object.keys(vals).length?Object.keys(vals).length+' analiz':'genel proses')]);const d=team.querySelector('details');if(d)d.open=true}catch(e){team.append(verdict('Hazırlanamadı',[e.message],'warn'))}});body.append(ask);
  };
  type.input.onchange=draw;draw();
 }

 /* ---------- quality ---------- */
 function quality(host,pre={}){
  const fam=choose('Ürün grubu',Object.entries(F.QUALITY).map(([k,q])=>[k,q.name]),pre.family||'powder'),out=make('div',null,'desk');host.append(fam,out);
  const draw=()=>{const q=F.QUALITY[fam.input.value];out.replaceChildren(make('h4','Kontrol planı'));const u=make('ol',null,'causes');
   for(const r of q.rows){const li=make('li');if(r.ccp)li.dataset.ccp='1';li.append(make('strong',r.stage+': '+r.what+(r.ccp?' · KKN adayı':'')));for(const [a,b] of [['Nasıl: ',r.how],['Ne zaman: ',r.when],['Uymazsa: ',r.action]]){const p=make('p');p.append(make('b',a),b);li.append(p)}u.append(li)}
   out.append(u,make('p',F.HACCP_NOTE,'deskNote'),make('h4','Kabul sınırları'),list(q.limits),row(button('Planı yazdır veya PDF',()=>print('Kalite kontrol planı · '+q.name,['TASLAK · kendi tehlike analizinizle onaylayın','Tarih: ____________   Hazırlayan: ____________   Onay: ____________',{head:['Aşama','Kontrol','Yöntem','Sıklık','Uymazsa','KKN'],rows:q.rows.map(r=>[r.stage,r.what,r.how,r.when,r.action,r.ccp?'aday':''])},{h:'Kabul sınırları'},q.limits.join(' · ')]))));
   fold(out,'Analiz sertifikası hazırla',b=>{const last=load(LAST,null),name=field('Ürün adı',{text:true,value:q.name}),lot=field('Lot no',{text:true}),date=field('Üretim tarihi',{text:true,placeholder:'gg.aa.yyyy'}),exp=field('Son tarih',{text:true,placeholder:'gg.aa.yyyy'}),use=tick('Son renk ölçümümü ekle'+(last?' ('+last.name+', '+new Date(last.at).toLocaleDateString('tr-TR')+')':''),!!last&&fam.input.value!=='seasoning'&&fam.input.value!=='glaze');use.input.disabled=!last;const w=make('div',null,'deskOpts');w.append(use);
    b.append(make('p','Yazdıklarınız yalnız bu sayfada kalır. Ölçmediğiniz satır boş çıkar, elle doldurursunuz.'),grid(name,lot,date,exp),w,button('Sertifikayı yazdır veya PDF',()=>{const blank=({powder:['Nem, %','Toplam canlı, kob/g','Maya ve küf, kob/g','Salmonella, 25 g'],liquid:['pH','Brix','Toplam canlı, kob/g','Maya ve küf, kob/g'],caramel:['Kuru madde, %','pH','Renk yoğunluğu (610 nm)','Ton indeksi','4-MEI, mg/kg','SO₂, %','Viskozite'],seasoning:['Nem, %','Tuz, %','Toplam canlı, kob/g','Salmonella, 25 g'],glaze:['Peroksit değeri','Asitlik','Kuru madde, %'],extract:['Kuru madde, %','pH','Kalıntı çözücü, mg/kg']})[fam.input.value],rows=[...use.input.checked&&last?last.rows.map(r=>[r[0],r[1],'','']):[],...blank.map(x=>[x,'','',''])];
     print('Analiz sertifikası',['Ürün: '+(name.input.value||'____________')+'   Lot: '+(lot.input.value||'____________'),'Üretim: '+(date.input.value||'____________')+'   Son tarih: '+(exp.input.value||'____________'),{head:['Analiz','Sonuç','Şartname','Yöntem'],rows},'Karar:  ☐ Uygun   ☐ Uygun değil','Analiz eden: ____________   Kalite onayı: ____________   Tarih: ____________'])},'btn btn-primary'))});
  };fam.input.onchange=draw;draw();
 }

 /* ---------- export ---------- */
 function exporting(host,pre={}){
  const items=C.items.filter(x=>x.group==='colour'),mat=choose('Hangi renk?',items.map(x=>[x.id,x.name+(x.code&&x.code!=='—'?' · '+x.code:'')]),pre.id||'caramel_d'),out=make('div',null,'desk');host.append(mat,out);
  const draw=()=>{const id=mat.input.value,x=C.get(id);out.replaceChildren();const u=make('ul',null,'team');for(const [m,n] of F.MARKETS.slice().sort((a,b)=>(b[0]===pre.market)-(a[0]===pre.market))){const s=F.exportStatus(id,m),li=make('li');li.dataset.s=({ok:'done',no:'bad',limited:'ask',check:'ask'})[s.state];li.append(make('i',({ok:'✓',no:'!',limited:'~',check:'?'})[s.state]),make('strong',n),make('em',F.STATUS[s.state]),make('small',s.text));u.append(li)}
   out.append(u);if(x.watch)out.append(make('p','Dikkat: '+x.watch));
   if(['caramel_c','caramel_d'].includes(id))out.append(verdict('Karamel satarken',['ABD Kaliforniya: 4-MEI günde 29 µg’ı geçerse uyarı etiketi gerekebilir. Karamel aracındaki porsiyon hesabını kullanın.'],'warn'));
   out.append(verdict('Bu ekran izin belgesi değildir',['“Listede” demek, adı katkı listesinde geçiyor demektir. Ürün kategorisi ve en yüksek doz ayrıca denetlenir. Sevkten önce resmî metni açın veya alıcının mevzuat sorumlusundan yazılı onay alın.'],'warn'));
   const l=make('ul');for(const [,n,url] of F.MARKETS){const li=make('li'),a=make('a',n+' resmî kaynak');a.href=url;a.target='_blank';a.rel='noopener noreferrer';li.append(a);l.append(li)}fold(out,'Resmî kaynaklar',b=>b.append(l));fold(out,'İhracat dosyası',b=>b.append(list(F.offer({app:'drink',colour:'red',market:'EU'}).docs)))};
  mat.input.onchange=draw;draw();
 }

 /* ---------- lessons ---------- */
 function learn(host){
  const got=new Set(load(DONE,[])),score=make('p',null,'deskNote'),say=()=>{score.textContent=got.size+' / '+F.LESSONS.length+' ders tamamlandı.'};score.setAttribute('role','status');say();host.append(score);
  F.LESSONS.forEach((l,i)=>{const d=fold(host,(i+1)+'. '+l.title,b=>{const g=make('div',null,'deskAlts'),o=make('div');b.append(make('p',l.text),make('h4',l.question),g,o);l.choices.forEach((c,n)=>g.append(button(c,()=>{const right=n===l.answer;o.replaceChildren(verdict(right?'Doğru':'Olmadı, doğrusu: '+l.choices[l.answer],[l.why],right?'':'warn'));if(right){got.add(i);save(DONE,[...got]);say()}})))});});
  const a=make('a','Senaryolu kullanım kılavuzu','btn');a.href='/kilavuz';a.target='_blank';a.rel='noopener';host.append(a);
 }
 /* ---------- guide: one colour or raw material, explained ---------- */
 function guide(host,pre={}){
  const G=window.CLGuide;if(!G){host.append(make('p','Rehber yüklenemedi.'));return}
  const l=make('label',null,'fld'),n=make('select'),out=make('div',null,'desk');n.setAttribute('aria-label','Neyi öğrenmek istiyorsunuz?');out.setAttribute('aria-live','polite');
  const group=(name,items)=>{const g=make('optgroup');g.label=name;for(const [v,t] of items)g.append(new Option(t,v));n.append(g)};
  group('Formlar ve prosesler',Object.entries(G.FORM).map(([k,x])=>['form:'+k,x[0]]));group('Doğal renkler',G.COLOURS.flatMap(c=>c.ids.map(id=>[id,C.get(id).name])).filter((x,i,a)=>a.findIndex(y=>y[0]===x[0])===i));
  for(const [g,name] of Object.entries(C.GROUPS)){const own=C.items.filter(x=>x.group===g&&!(g==='colour'&&G.labelOf(x.id)));if(own.length)group(g==='colour'?'Diğer boyalar':name,own.map(x=>[x.id,x.name]))}
  l.append(make('span','Neyi öğrenmek istiyorsunuz?'),n);host.append(l,out);
  const tell=(title,lines,tone)=>out.append(verdict(title,lines.filter(Boolean),tone)),run=t=>window.ChemDesk?.run(t);
  const show=()=>{out.replaceChildren();const g=G.material(n.value);if(!g)return;
   if(g.type==='form'){tell(g.name,[g.what]);out.append(list(['Ne zaman seçilir? '+g.when,'İyisi nasıl olur? '+g.good,'En sık hata: '+g.mistake]));const ask={water:'Jelibon için su bazlı kırmızı renklendirici',oil:'Margarin için yağ bazlı sarı renklendirici',susp:'Çikolata için yağ bazlı pembe renklendirici',ow:'İçecek için O/W emülsiyon turuncu renklendirici',wo:'Yağlı krema için W/O emülsiyon pembe renklendirici',solubil:'Berrak içecek için solubilize sarı renklendirici',dry:'Kuru karışım toz kırmızı renklendirici',spray:'Pancar sprey kurutma besleme çözeltisi',extraction:'Siyah havuç ekstraksiyonu',seasoning:'Cips için barbekü çeşnisi','aroma-water':'Gazoz için çilek aroması','aroma-oil':'Çikolata için fındık aroması','aroma-ow':'Bulanık içecek için portakal aroması emülsiyon','aroma-dry':'Sarımsak aroması, tuzda toz','aroma-spray':'Nane aroması sprey kurutma','glaze-dry':'Toz parlatıcı','glaze-water':'Pasta için sulu parlatıcı','glaze-oil':'Jelibon için parlatıcı','glaze-emulsion':'Alkolsüz mum emülsiyonu parlatıcı','glaze-alcohol':'Draje için şellak parlatıcı'}[n.value.slice(5)];if(ask)out.append(row(button('Örnek reçete: '+ask,()=>run(ask))));return}
   tell(g.name+(g.code?' ('+g.code+')':''),[g.what+'.',g.dissolves+(g.ph?'. pH '+f(g.ph[0])+'–'+f(g.ph[1])+' arasında':'')+'. En çok '+f(g.maxC)+' °C.',g.type==='colour'?g.lightText+'.':g.use,g.eu+'.',g.animal?'Hayvansal kaynaklıdır, vegan ürüne uymaz.':null,g.allergen?'Alerjen: '+g.allergen+'.':null,g.flammable?'Yanıcıdır. Ex-proof alan gerekir.':null],g.blocked?'stop':'');
   if(g.type==='colour'){
    if(g.forms.length){out.append(make('h4','Hangi formda olur?'));const u=make('ul',null,'guideForms');for(const x of g.forms){const li=make('li');li.dataset.ok=x.ok;li.append(make('b',(x.ok?'✓ ':'✕ ')+x.name),make('span',x.why));if(x.ok)li.append(button('Reçetesini aç',()=>run(x.ask)));u.append(li)}out.append(u)}
    const p=g.products;out.append(make('h4','Hangi üründe çalışır?'));
    if(p.ok.length)out.append(make('p','Uygun: '+p.ok.map(x=>x.name).join(', ')+'.'));if(p.late.length)out.append(make('p','Soğuyunca eklenir: '+p.late.map(x=>x.name).join(', ')+'. Bu ürünlerin en yüksek sıcaklığı renge fazladır.'));if(p.no.length)fold(out,'Uygun olmayan '+p.no.length+' ürün ve nedeni',b=>b.append(list(p.no.map(x=>x.name+': '+x.why))));
    if(g.tips.length){out.append(make('h4','Dikkat'));const u=make('ul',null,'deskNotes');for(const t of g.tips){const li=make('li');li.dataset.tag=t.tag;li.append(make('b',t.tag),make('span',t.text));if(t.source){const a=make('a',t.source[0]);a.href=t.source[1];a.target='_blank';a.rel='noopener noreferrer';li.append(a)}u.append(li)}out.append(u)}
    if(g.same.length){out.append(make('h4','Yakın renk veren başka maddeler'));out.append(row(...g.same.slice(0,8).map(x=>button(x.label,()=>{n.value=x.id;show()}))))}
    if(g.make.length){out.append(make('h4','Kendiniz üretmek isterseniz'));out.append(row(...g.make.map(x=>button(x,()=>run(x)))))}
   }else{out.append(make('h4','Ne işe yarar?'),list(g.duties));if(g.swap)out.append(make('h4','Elinizde yoksa'),make('p',g.swap.names.join(', ')+'. '+g.swap.note))}
   out.append(make('h4','Az veya çok olursa'),list([g.low&&'Az: '+g.low+'.',g.high&&'Çok: '+g.high+'.',g.watch].filter(Boolean)));
  };
  n.onchange=show;if(pre.id&&G.material(pre.id))n.value=pre.id;else n.value=G.COLOURS[0].ids[0];show();
 }
 const DRAW={own:(h,p)=>window.ChemOwn?window.ChemOwn.draw(h,p):h.append(make('p','Bu bölüm yüklenemedi.')),dossier:(h,p)=>window.ChemDossier?window.ChemDossier.draw(h,p):h.append(make('p','Ürün dosyası yüklenemedi.')),customer,measure,caramel,quality,export:exporting,guide,learn},title=id=>TOOLS.find(t=>t[0]===id)[1];
 function draw(id,host,pre){const c=make('section',null,'factory');c.dataset.tool=id;host.append(c);DRAW[id](c,pre||{})}
 function mount(host){
  const g=make('div',null,'factoryTiles'),box=make('div',null,'desk');
  const open=(id,pre)=>{for(const b of g.children){const on=b.dataset.tool===id;b.setAttribute('aria-pressed',String(on))}const c=make('section',null,'deskCard');c.append(make('h3',title(id)));box.replaceChildren(c);draw(id,c,pre)};
  for(const [id,name,hint] of TOOLS){const b=button('',()=>{open(id);box.scrollIntoView({block:'start',behavior:'auto'})});b.dataset.tool=id;b.setAttribute('aria-pressed','false');b.append(make('span',name),make('small',hint));g.append(b)}
  const wrap=make('div',null,'desk');wrap.append(g,box);host.append(wrap);api.open=open;
 }
 const api={TOOLS,draw,title,mount,askTeam,print};window.ChemFactory=api;
})();
