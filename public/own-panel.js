'use strict';
// “Ham maddelerim ve fabrikam”: own strengths, measured recoveries, lot trace and one full backup.
(()=>{
 const O=window.CLOwn,F=window.CLFactory,X=window.CLDossier,L=window.CLColumn;if(!O||!F||!L)return;
 const KEY='chemlab_own_v1',f=F.format;
 const make=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
 const button=(text,fn,cls='btn')=>{const b=make('button',text,cls);b.type='button';b.onclick=fn;return b};
 const fold=(host,title,fn,open)=>{const d=make('details'),b=make('div');d.append(make('summary',title),b);let done=false;const fill=()=>{if(d.open&&!done){done=true;fn(b)}};d.ontoggle=fill;if(open){d.open=true;fill()}host.append(d);return b};
 const verdict=(title,lines,tone)=>{const v=make('div',null,'verdict');if(tone)v.dataset.tone=tone;v.append(make('strong',title));for(const x of lines.filter(Boolean))v.append(make('div',x));return v};
 const field=(label,{value='',hint='',word=false}={})=>{const l=make('label',null,'fld'),n=make('input');n.type='text';if(!word)n.inputMode='decimal';n.maxLength=word?60:16;n.value=value;n.autocomplete='off';n.setAttribute('aria-label',label);l.append(make('span',label),n);if(hint)l.append(make('small',hint));l.input=n;l.label=label;return l};
 const choose=(label,options,value)=>{const l=make('label',null,'fld'),n=make('select');for(const [v,t] of options)n.add(new Option(t,v));if(value!=null)n.value=value;n.setAttribute('aria-label',label);l.append(make('span',label),n);l.input=n;return l};
 const grid=(...n)=>{const g=make('div',null,'flds');g.append(...n);return g},row=(...n)=>{const r=make('div',null,'deskRow');r.append(...n.filter(Boolean));return r},note=()=>{const n=make('p',null,'deskNote');n.setAttribute('role','status');return n};
 const num=l=>{const t=l.input.value.trim();if(!t)return undefined;const v=Number(t.replace(/\s/g,'').replace(/\.(?=\d{3}\b)/g,'').replace(',','.'));if(!Number.isFinite(v)){l.input.focus();throw Error(l.label+' alanına sayı yazın.')}return v};
 const plain=v=>String(Number(Number(v).toPrecision(5))).replace('.',','),today=()=>new Date().toISOString().slice(0,10),show=d=>d?d.split('-').reverse().join('.'):'';
 const load=()=>{try{return O.valid(JSON.parse(localStorage.getItem(KEY)))}catch{return O.blank()}};
 const save=x=>{try{localStorage.setItem(KEY,JSON.stringify(x));document.dispatchEvent(new Event('chemlab-own'));void navigator.storage?.persist?.().catch(()=>{});return true}catch{return false}};
 const keep=(x,said,ok)=>{said.textContent=save(x)?ok:'Bu cihazda yer kalmadı, kaydedilemedi.'};

 function materials(host){
  const box=make('div',null,'desk');host.append(box);
  const all=O.choices(),pick=choose('Ham madde',all.map(x=>[x.id,x.name])),form=choose('Elinizdeki form',[]),power=field('Renk gücü'),lot=field('Tedarikçi lotu (isteğe bağlı)',{word:true}),said=note(),rows=make('div',null,'deskAlts');
  const now=()=>all.find(x=>x.id===pick.input.value);
  const forms=()=>{const x=now();form.input.replaceChildren(...x.forms.map(([v,t])=>new Option(t,v)));power.firstChild.textContent='Belgedeki renk gücü ('+x.unit+')';power.input.value=plain(x.typical)};
  pick.input.onchange=forms;form.input.onchange=()=>{power.input.value=plain(form.input.value)};
  const draw=()=>{const own=load();rows.replaceChildren();for(const m of own.mats){const first=own.mats.find(y=>y.id===m.id)===m,r=make('div',null,'serie');r.append(make('span',O.label(m)+(m.lot?' · lot '+m.lot:'')+(m.date?' · '+show(m.date):'')+(first?' · kullanılıyor':' · eski')),button('Sil',()=>{const x=load();x.mats=x.mats.filter(y=>!(y.id===m.id&&y.lot===m.lot));save(x);draw()}));r.lastChild.setAttribute('aria-label',O.label(m)+' kaydını sil');rows.append(r)}if(!own.mats.length)rows.append(make('p','Henüz kayıt yok. Kaydettiğiniz güç, bundan sonraki her reçetede kendiliğinden kullanılır.','deskNote'))};
  box.append(make('p','Tedarikçinin analiz belgesindeki gücü bir kez yazın. Reçete, doz ve sprey beslemesi sizin malınıza göre hesaplanır.'),grid(pick,form,power,lot),row(button('Ham maddemi kaydet',()=>{try{const x=O.add(load(),{id:pick.input.value,power:num(power),lot:lot.input.value,date:today()});keep(x,said,(x.mats[0].note?x.mats[0].note+' ':'')+O.label(x.mats[0])+' kaydedildi.');draw()}catch(e){said.textContent=e.message}},'btn btn-primary')),said,rows);
  forms();draw();
 }
 function plant(host){
  const box=make('div',null,'desk'),learned=make('div');host.append(box);
  const draw=()=>{const k=O.learn(load()),s=k.spray;learned.replaceChildren(verdict('Fabrikanızın sayıları',[s?'Sprey kurutma, son '+s.n+' parti: toplama %'+f(s.collected,1)+', korunan renk %'+f(s.kept,1)+'.':'Sprey kurutma: kayıt yok, uygulama %85 toplama varsayar.',...Object.entries(k.column).map(([id,x])=>L.PIGMENTS[id].name+', son '+x.n+' parti: kazanım %'+f(x.recovery,1)+'.'),Object.keys(k.column).length?'':'Kolon: kayıt yok, uygulama pigmente göre tipik kazanım varsayar.'],s||Object.keys(k.column).length?'':'warn'))};
  box.append(make('p','Gerçek partilerinizi yazın. Uygulama varsayım yerine sizin son beş partinizin orta değerini kullanır.'),learned);
  fold(box,'Sprey kurutma partisi yaz',b=>{const q={feedKg:field('Besleme, kg'),feedSolids:field('Besleme kuru maddesi, %'),feedE1:field('Beslemenin renk gücü, E1%'),powderKg:field('Toplanan toz, kg'),moisture:field('Toz nemi, %',{value:'5'}),powderE1:field('Tozun renk gücü, E1%')},said=note();b.append(grid(...Object.values(q)),button('Partiyi kaydet',()=>{try{const x=O.record(load(),{kind:'spray',date:today(),...Object.fromEntries(Object.entries(q).map(([k,n])=>[k,num(n)]))});keep(x,said,x.runs[0].say+' Kaydedildi.');draw()}catch(e){said.textContent=e.message}},'btn btn-primary'),said)});
  fold(box,'Kolon ekstraksiyonu partisi yaz',b=>{const p=choose('Pigment',Object.entries(L.PIGMENTS).map(([k,x])=>[k,x.name])),q={rawKg:field('Ham madde, kg'),rawPower:field('Ham maddenin renk gücü',{hint:'E1% veya % pigment'}),outKg:field('Çıkan konsantre, kg'),outPower:field('Konsantrenin renk gücü',{hint:'Ham maddeyle aynı birim'})},said=note();b.append(grid(p,...Object.values(q)),button('Partiyi kaydet',()=>{try{const x=O.record(load(),{kind:'column',pigment:p.input.value,date:today(),...Object.fromEntries(Object.entries(q).map(([k,n])=>[k,num(n)]))});keep(x,said,x.runs[0].say+' Kaydedildi.');draw()}catch(e){said.textContent=e.message}},'btn btn-primary'),said)});
  fold(box,'Yazdığım partiler',b=>{const paint=()=>{b.replaceChildren();const own=load();if(!own.runs.length)b.append(make('p','Kayıt yok.','deskNote'));own.runs.slice(0,40).forEach((r,i)=>{const n=make('div',null,'serie');n.append(make('span',(r.date?show(r.date)+' · ':'')+(r.kind==='spray'?'Sprey · ':'Kolon · ')+r.say),button('Sil',()=>{const x=load();x.runs.splice(i,1);save(x);paint();draw()}));n.lastChild.setAttribute('aria-label',(i+1)+'. partiyi sil');b.append(n)})};paint()});
  draw();
 }
 function tracing(host){
  const w=field('Lot numarası veya müşteri kodu',{word:true}),out=make('div',null,'desk');
  host.append(make('p','Bir ham madde lotunun hangi ürünlere girdiğini ve kime gittiğini bulur. Bilgi, ürün dosyalarındaki lot defterinden gelir.'),grid(w),button('İzi bul',()=>{out.replaceChildren();try{const files=JSON.parse(localStorage.getItem('chemlab_dossiers')||'[]').filter(X.valid),hit=O.trace(files,w.input.value);
   out.append(verdict(hit.length?hit.length+' lot bulundu':'Kayıt bulunamadı',hit.length?[]:['Lot defterinde “kullanılan ham madde lotları” ve “kime gitti” alanlarını doldurduysanız burada görünür.'],hit.length?'':'warn'));
   for(const x of hit)out.append(verdict(x.no+' · '+(x.type==='pilot'?'pilot':'üretim')+' · '+x.title,['Eşleşen: '+x.where.join(', ')+(x.kg?' · '+x.kg+' kg':''),x.raw?'Ham madde lotları: '+x.raw:'Ham madde lotu yazılmamış.',x.to?'Kime gitti: '+x.to:'Müşteri yazılmamış.']))}catch(e){out.append(verdict('Aranamadı',[e.message],'warn'))}},'btn btn-primary'),out);
 }
 function backup(host){
  const said=note(),file=make('input'),out=make('div',null,'desk');file.type='file';file.accept='.json,application/json';file.setAttribute('aria-label','Tam yedek dosyası');
  const entries=()=>Object.keys(localStorage).map(k=>[k,localStorage.getItem(k)]);
  const down=()=>{const x=O.pack(entries()),u=URL.createObjectURL(new Blob([JSON.stringify(x)],{type:'application/json'})),a=make('a');a.href=u;a.download='chemlab-tam-yedek-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);said.textContent=Object.keys(x.data).length+' kayıt indirildi. Dosyayı özel klasörünüzde saklayın, paylaşmayın.'};
  file.onchange=async()=>{const t=file.files[0];if(!t)return;out.replaceChildren();try{if(t.size>3e7)throw Error('Dosya çok büyük.');let raw;try{raw=JSON.parse(await t.text())}catch{throw Error('Dosya okunamadı.')}const p=O.unpack(raw,k=>localStorage.getItem(k)),put=list=>{for(const [k,v] of list)localStorage.setItem(k,v)};
    put(p.add);out.append(verdict('Yedek okundu',[p.add.length+' eksik kayıt eklendi, '+p.same+' kayıt zaten aynıydı.',p.differ.length?p.differ.length+' kayıt bu cihazdakinden farklı, dokunmadım.':'']));
    if(p.differ.length)out.append(button('Farklı '+p.differ.length+' kaydı da yedekteki hâline getir',()=>{if(!confirm('Bu cihazdaki '+p.differ.length+' kayıt yedektekiyle değişecek. Önce şimdiki hâlin yedeği indirilecek. Devam edilsin mi?'))return;down();put(p.differ);said.textContent='Değiştirildi. Sayfayı yenileyin.'}));
    else said.textContent='Kayıtların görünmesi için sayfayı yenileyin.'}catch(e){said.textContent=e.message}finally{file.value=''}};
  host.append(make('p','Ürün dosyaları, lotlar, denemeler, ham maddeler, fiyatlar ve talepler tek dosyaya iner. Erişim anahtarı yedeğe girmez.'),button('Tam yedeği indir',down,'btn btn-primary'),said);
  fold(host,'Yedekten geri yükle',b=>b.append(make('p','Yalnız eksik kayıtlar eklenir, var olan hiçbir kayıt sorulmadan değişmez.','deskNote'),file,out));
 }
 function draw(host,pre={}){
  fold(host,'Ham maddelerim ve güçleri',materials,!pre.part||pre.part==='mats');fold(host,'Kurutucumun ve kolonumun sayıları',plant,pre.part==='plant');fold(host,'Lot izi: nereye gitti, neyden yapıldı?',tracing,pre.part==='trace');fold(host,'Tam yedek',backup,pre.part==='backup');
  host.append(make('p','Bu bilgiler yalnız bu cihazda durur, yapay zekâya ve sunucuya gitmez. Yapay zekâya sorarsanız yalnız reçetedeki yüzdeler gider.','deskNote'));
 }
 window.ChemOwn={draw,forDesign:()=>O.forDesign(load()),remember:(id,power)=>{const x=O.add(load(),{id,power,lot:'',date:today()});return save(x)?O.label(x.mats[0]):null},has:()=>load().mats.length>0};
})();
