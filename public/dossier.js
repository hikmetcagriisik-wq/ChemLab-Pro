'use strict';
// Product dossier: takes one colour from the first lab kilo to released lots.
// Pure decisions on the person's own measurements. Missing evidence is never filled in, it becomes the next task.
(function(root){
 const node=typeof module!=='undefined'&&module.exports;
 const C=node?require('./ingredient-catalog.js'):root.CLCatalog,M=node?require('./mentor.js'):root.CLMentor,E=node?require('./evaluation.js'):root.CLEval,D=node?require('./designer.js'):root.CLDesigner,N=node?require('./ingredient-notes.js'):root.CLNotes,F=node?require('./factory.js'):root.CLFactory;
 const get=C.get,ok=v=>typeof v==='number'&&Number.isFinite(v),pos=v=>ok(v)&&v>0,round=(v,d=2)=>Number(v.toFixed(d)),f=(v,d=2)=>Number(v).toLocaleString('tr-TR',{maximumFractionDigits:d});
 const num=v=>{if(ok(v))return v;const s=String(v??'').trim().replace(/[−–]/g,'-').replace(',','.');return s!==''&&Number.isFinite(Number(s))?Number(s):null};
 const lab=v=>{const a=(Array.isArray(v)?v:String(v??'').trim().split(/[\s;/]+/).map(x=>x.replace(/,$/,''))).map(num);return a.length===3&&a.every(ok)&&a[0]>=0&&a[0]<=100&&Math.abs(a[1])<=150&&Math.abs(a[2])<=150?a:null};
 const series=v=>{const rows=Array.isArray(v)?v:String(v??'').split('\n').filter(x=>x.trim()).map(x=>x.trim().split(/[\s;/]+/));const out=[];for(const r of rows){const day=num(r[0]),x=lab(r.slice(1));if(!ok(day)||day<0||day>3650||!x)return null;out.push({day,lab:x})}out.sort((a,z)=>a.day-z.day);return new Set(out.map(x=>x.day)).size===out.length?out:null};
 const dE=(s,r)=>F.hunter({sample:s,reference:r}).value,hue=v=>(Math.atan2(v[2],v[1])*180/Math.PI+360)%360,turn=d=>((d+540)%360)-180;
 const WET=['water','ow','solubil'],DRY=['dry','spray'],STAGES=[['docs','Hammadde belgeleri'],['lab','1 kg laboratuvar partisi'],['colour','Üründe renk denemesi'],['hold','Isı ve bekleme denemesi'],['safe','Güvenlik analizleri'],['pilot','Üç pilot parti'],['rule','İzin ve etiket'],['price','Maliyet ve fiyat']];
 const MAKE=STAGES.slice(0,6).map(x=>x[0]);
 // Working limits to start from. They are editable and are not permitted limits.
 const LIMIT={tamc:[1000,'Toplam canlı','kob/g'],ym:[100,'Maya ve küf','kob/g'],pb:[2,'Kurşun','mg/kg'],as:[3,'Arsenik','mg/kg'],cd:[1,'Kadmiyum','mg/kg'],hg:[1,'Cıva','mg/kg']};
 const LOT={strength:5,dE:2,ph:.2},DAYS=28,FADE=5;
 const YES=[['','Seçin'],['yes','Evet'],['no','Hayır']];

 /* ---------- create ---------- */
 const pigments=d=>d.rows.filter(r=>get(r.id)?.group==='colour').map(r=>r.id);
 // A spray feed loses its water, so yield, price and legal limit are counted on the powder.
 const base=d=>d.kind==='spray'?M.powder(d.rows):100;
 const route=d=>({kind:d.kind,pigments:pigments(d),clean:d.rows.every(r=>!get(r.id).code),rows:d.rows.map(r=>({...r,name:get(r.id).name,role:get(r.id).role}))});
 const brief=d=>({family:'colour',...d.ask});
 const acidity=(steps,ids)=>{for(const s of steps||[]){const m=/pH (\d(?:,\d)?)[–-](\d(?:,\d)?)/.exec(s.how||'');if(m)return [num(m[1]),num(m[2])]}const r=ids.map(i=>get(i).ph).filter(Boolean);return r.length?[Math.max(...r.map(x=>x[0])),Math.min(...r.map(x=>x[1]))]:null};
 function create(design,index=0,{market='TR',past=[]}={}){
  const b=design.brief,r=design.routes[index];if(b.family!=='colour'||!r?.rows.length||!r.use)throw Error('Ürün dosyası renklendirici reçeteleri içindir.');
  const ids=r.pigments,k=factor(past,{kind:r.kind,app:b.app,rows:r.rows}),u=r.use.dose||{g:5,low:2.5,high:10};
  return {v:1,id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),created:new Date().toISOString(),title:r.title,ask:{colour:b.colour,app:b.app||null,ph:b.ph??null,temp:b.temp??null,clean:!!b.clean,vegan:!!b.vegan,halal:!!b.halal},market,kind:r.kind,rows:r.rows.map(x=>({id:x.id,pct:x.pct})),acid:acidity(r.steps,ids),guess:u.g,doses:[u.low,u.g,u.high].map(x=>round(x*(k?.factor||1),x<10?2:1)),version:1,history:[],data:{},lots:[],sign:{}};
 }
 function valid(d){
  return !!d&&d.v===1&&typeof d.id==='string'&&d.id.length<40&&typeof d.title==='string'&&d.title.length<300&&Array.isArray(d.rows)&&d.rows.length>0&&d.rows.length<=30&&d.rows.every(r=>get(r?.id)&&pos(r.pct))&&Math.abs(d.rows.reduce((a,r)=>a+r.pct,0)-100)<.1&&pigments(d).length>0&&!!E.FORM[d.kind]&&Array.isArray(d.doses)&&d.doses.length===3&&d.doses.every(pos)&&pos(d.guess)&&d.ask&&typeof d.ask==='object'&&M.COLOURS.some(c=>c.id===d.ask.colour)&&d.data&&typeof d.data==='object'&&Array.isArray(d.lots)&&d.lots.length<=500&&d.lots.every(x=>x&&typeof x==='object')&&Array.isArray(d.history)&&d.history.every(x=>x&&Array.isArray(x.rows))&&F.MARKETS.some(m=>m[0]===d.market)&&(d.acid===null||Array.isArray(d.acid)&&d.acid.every(ok))&&d.sign&&typeof d.sign==='object';
 }

 /* ---------- what to ask ---------- */
 const buy=d=>N.advice(route(d),brief(d)).filter(x=>x.tag==='Satın alırken').map(x=>x.text);
 const F1=(key,label,type,extra={})=>({key,label,type,...extra});
 function fields(d,stage){
  const clear=['drink','cola','beer','spirit','mineral'].includes(d.ask.app);
  if(stage==='docs')return [F1('coa','Her hammadde için analiz belgesi geldi mi?','pick',{options:YES}),F1('same','Belgedeki ad, lot ve kod gelen malla aynı mı?','pick',{options:YES}),F1('allergen','Alerjen ve GDO beyanı var mı?','pick',{options:YES}),...buy(d).length?[F1('special','Bu reçeteye özel belgeler geldi mi?','pick',{options:YES})]:[]];
  if(stage==='lab')return [F1('out','Elde ettiğiniz miktar (g)','num',{hint:d.kind==='spray'?'1000 g beslemeden en çok ≈'+f(base(d)*10,0)+' g toz çıkar':'1000 g tarttınız'}),...WET.includes(d.kind)?[F1('ph','Ölçülen pH','num',{hint:d.acid?'Hedef '+f(d.acid[0],1)+'–'+f(d.acid[1],1):''})]:[],...DRY.includes(d.kind)?[F1('moist','Nem (%)','num')]:[],F1('look','Görünüş','pick',{options:[['','Seçin'],['good','Düzgün, ayrılma yok'],['bad','Tortu, topak veya ayrılma var']]}),F1('smell','Koku','pick',{options:[['','Seçin'],['good','Normal'],['bad','Bozuk, ekşi veya yabancı']]}),F1('e1','Renk gücü: standart seyreltmede absorbans veya E1%','num',{hint:'Sonraki partiler buna göre ölçülür'}),F1('std','Aynı seyreltmede L* a* b*','lab',{hint:'Örnek: 62 12 -20'})];
  if(stage==='colour')return [F1('target','Hedef rengin L* a* b* değeri, varsa','lab',{opt:true,hint:'Müşteri numunesi veya rakip ürün'}),...d.doses.map((g,i)=>F1('s'+(i+1),f(g)+' g/kg numunesi L* a* b*','lab')),F1('eye','Hedef değer yoksa: gözünüz hangisini seçti?','pick',{opt:true,options:[['','Seçin'],...d.doses.map((g,i)=>[String(i+1),f(g)+' g/kg']),['none','Hiçbiri, ton yanlış'],['weak','Hepsi açık'],['strong','Hepsi koyu']]})];
  if(stage==='hold')return [F1('heat','Müşteri rengi ekledikten sonra ürünü ısıtıyor mu?','pick',{options:YES}),F1('hot0','Isıtmadan önce L* a* b*','lab',{opt:true}),F1('hot1','Isıtmadan sonra L* a* b*','lab',{opt:true}),F1('haze',clear?'7 günde bulanma veya tortu':'7 günde ayrılma, çökme veya renk akması','pick',{options:[['','7 gün dolmadı'],['none','Yok'],['light','Hafif, çalkalayınca geçiyor'],['bad','Var']]}),F1('series','Saklama ölçümleri: her satıra gün L a b','series',{hint:'0 62 12 -20\n7 61 12 -19\n28 60 13 -18'}),F1('cond','Saklama koşulu','pick',{options:[['','Seçin'],['cold','4 °C karanlık'],['room','25 °C karanlık'],['light','25 °C ışıkta']]})];
  if(stage==='safe')return [...Object.entries(LIMIT).map(([k,[v,name,unit]])=>F1(k,name+' ('+unit+')','num',{hint:'Taslak sınır '+f(num(d.data.safe?.['lim_'+k])??v)})),F1('ecoli','E. coli','pick',{options:[['','Seçin'],['none','Saptanmadı'],['found','Saptandı']]}),F1('salm','Salmonella (25 g)','pick',{options:[['','Seçin'],['none','Saptanmadı'],['found','Saptandı']]}),...special(d).length?[F1('extra','Özel analizler uygun mu? '+special(d).join(', '),'pick',{options:YES})]:[],F1('acc','Sonuçlar akredite laboratuvardan mı?','pick',{options:YES}),...Object.entries(LIMIT).map(([k,[v,name]])=>F1('lim_'+k,name+' sınırı','num',{opt:true,limit:true,hint:f(v)}))];
  if(stage==='rule')return [F1('ref','Gıda kategorisi ve mevzuat maddesi','text',{hint:'Resmî metinden yazın'}),...pigments(d).flatMap(id=>[F1('basis_'+id,get(id).name+' için sınır türü','pick',{options:[['','Seçin'],['limit','mg/kg sınırı var'],['qs','Miktar sınırı yok (quantum satis)'],['food','Renklendirici gıda, katkı değil']]}),F1('lim_'+id,get(id).name+' sınırı (mg saf pigment / kg ürün)','num',{opt:true}),F1('assay_'+id,get(id).name+' hammaddesinde saf pigment (%)','num',{opt:true})]),F1('haccp','HACCP planınız ve işletme kaydınız bu ürünü kapsıyor mu?','pick',{options:YES}),F1('label','Etiket metni ve uyarılar hazır mı?','pick',{options:YES}),F1('read','Yukarıdakileri resmî metinden kendiniz veya danışmanınız doğruladı mı?','pick',{options:YES})];
  if(stage==='price')return [...d.rows.map(r=>F1('p_'+r.id,get(r.id).name+' · fiyat / kg','num')),F1('loss','Fire (%)','num'),F1('other','İşçilik, enerji, ambalaj / kg','num'),F1('margin','Satış kârı (%)','num')];
  return [];
 }
 const special=d=>{const t=buy(d).join(' ');return [[/mikrosistin/,'mikrosistin'],[/PAH/,'PAH'],[/Nitrat/,'nitrat'],[/Sudan/,'Sudan boyaları'],[/Kurşun ve boya/,'boya hilesi'],[/3-MCPD/,'3-MCPD ve glisidil ester'],[/bakır/,'serbest bakır']].filter(x=>x[0].test(t)).map(x=>x[1])};

 /* ---------- judge one stage ---------- */
 const R=(state,say,todo=[],more={})=>({state,say:[].concat(say),todo:[].concat(todo),...more});
 const blank=(d,stage)=>{const x=d.data[stage]||{};return fields(d,stage).filter(q=>!q.opt&&(q.type==='num'?num(x[q.key])===null:q.type==='lab'?!lab(x[q.key]):!String(x[q.key]??'').trim()))};
 const wait=(d,stage)=>{const x=d.data[stage],b=blank(d,stage);return !x||!Object.values(x).some(v=>String(v??'').trim())?R('empty',[]):b.length?R('part','Eksik: '+b.slice(0,4).map(q=>q.label.replace(/\?.*$/,'?')).join(' · ')+(b.length>4?' ve '+(b.length-4)+' alan daha':'')+'.'):null};
 const bad=(x,rules)=>rules.find(([t])=>t);
 const JUDGE={
  docs(d,x){const no=fields(d,'docs').filter(q=>x[q.key]==='no');return no.length?R('fix','Eksik belge var. Bu hammaddeyle üretime geçmeyin.',['Aşağıdaki yazıyı tedarikçiye gönderin. Belge gelince “Evet” yapın.']):R('ok','Hammadde belgeleri tamam.')},
  lab(d,x){
   if(x.smell==='bad')return R('stop','Bozuk koku var. Bu partiyi kullanmayın ve tatmayın.',['Partiyi imha edin. Hammaddeleri tek tek koklayın, kapları sıhhileştirin ve baştan yapın.']);
   const say=[],todo=[],ph=num(x.ph),w=num(x.moist),out=num(x.out);let state='ok';const fix=(a,b)=>{state='fix';say.push(a);todo.push(b)};
   const full=base(d)*10,top=d.kind==='spray'?full*1.1:1100;if(out<=0||out>top)return R('fix',d.kind==='spray'?'1000 g beslemeden en çok ≈'+f(full,0)+' g toz çıkar. Yazdığınız miktar bunu aşıyor.':'Elde edilen miktar 0 ile 1100 g arasında olmalı.',[d.kind==='spray'?'Beslemeyi değil, kurutucudan topladığınız kuru tozu tartıp yazın.':'Kabın darasını düşüp yeniden tartın.']);
   if(num(x.e1)<=0)return R('fix','Renk gücü sıfırdan büyük olmalı.',['Absorbansı yeniden ölçün.']);
   if(ph!==null&&d.acid){const has=i=>d.rows.some(r=>r.id===i);if(ph<1||ph>13)return R('fix','pH 1–13 arasında olmalı.',['pH metreyi kalibre edip yeniden ölçün.']);
    if(ph>d.acid[1]+.05)fix('pH '+f(ph,2)+' yüksek, hedef '+f(d.acid[0],1)+'–'+f(d.acid[1],1)+'.',(has('lemon_juice')?'1 kg için 5 g konsantre limon suyu':'1 kg için 0,5 g sitrik asit')+' ekleyin, 5 dakika karıştırıp ölçün. Hedefe girene kadar tekrarlayın ve toplam eklediğinizi yazın.');
    else if(ph<d.acid[0]-.05)fix('pH '+f(ph,2)+' düşük, hedef '+f(d.acid[0],1)+'–'+f(d.acid[1],1)+'.','1 kg için 0,5 g trisodyum sitrat ekleyin, 5 dakika karıştırıp ölçün. Yavaş gidin, geri dönüşü zordur.')}
   if(w!==null&&(w<0||w>100))return R('fix','Nem 0–100 arasında olmalı.',['Nem tayinini yineleyin.']);
   if(w!==null&&w>6)fix('Nem %'+f(w)+', topaklanma ve bozulma riski var.','Kurutmayı uzatın veya çıkış sıcaklığını 2–3 °C artırın. %6 altına inince yeniden ölçün.');
   if(x.look==='bad')fix('Görünüş uygun değil.',({water:'pH’ı denetleyin, suyu arıtılmış suyla değiştirin ve yeniden süzün.',solubil:'Renk ve yağ toplamını %10 azaltın veya emülgatörü artırıp ılıkken yavaş su ekleyin.',ow:'Karışımı yeniden homojenize edin. Ayrılma sürerse emülgatörü artırın.',wo:'Sulu fazı yağa daha yavaş ekleyin, karıştırma hızını artırın.',oil:'40 °C’ye ısıtıp çözün. Soğuyunca kristal dönerse renk yükünü azaltın.',susp:'Öğütmeyi uzatın ve 100 µm süzün.',dry:'500 µm eleyin, topağı ezip 10 dakika yeniden karıştırın.',spray:'Beslemeyi süzün, kuru maddeyi ve çıkış sıcaklığını denetleyin.'})[d.kind]||'Karıştırma ve süzme adımını yineleyin.');
   if(state==='ok')say.push('Laboratuvar partisi uygun. Ölçtüğünüz renk gücü ve L*a*b* artık bu ürünün referansı.');
   const got=out/full*100;if(d.kind==='spray')say.push('Toz verimi %'+f(got,0)+' (en çok ≈'+f(full,0)+' g).');if(got<(d.kind==='spray'?70:90)){say.push(d.kind==='spray'?'Verim düşük. Duvara yapışmayı, siklonu ve çıkış sıcaklığını denetleyin.':'Kayıp %'+f(100-got,0)+'. Büyük partide maliyeti artırır.');if(state==='ok')state='warn'}
   return R(state,say,todo);
  },
  colour(d,x){
   const t=lab(x.target),s=[1,2,3].map(i=>lab(x['s'+i]));
   if(!t){
    if(!x.eye)return R('part','Hedef L* a* b* değerini yazın veya gözünüzün seçtiği dozu işaretleyin.');
    if(x.eye==='none')return R('fix','Dozla düzelmeyen ton farkı var.',['Hedef rengin bir numunesini ölçüp L* a* b* değerini yazın. Formülü ona göre kendim düzeltirim.']);
    if(x.eye==='weak')return range(d,2,'Üç numune de açık kaldı.');if(x.eye==='strong')return range(d,.5,'Üç numune de koyu kaldı.');
    const i=Number(x.eye)-1;return R('ok','Seçilen doz '+f(d.doses[i])+' g/kg. Bu numunenin rengi ürün hedefi oldu.',[],{dose:d.doses[i],goal:s[i]});
   }
   // Walk between the three doses on a log scale and find the closest colour.
   let best={e:Infinity};for(let k=0;k<2;k++)for(let j=0;j<=20;j++){const q=j/20,v=s[k].map((a,i)=>a+(s[k+1][i]-a)*q),e=dE(v,t);if(e<best.e)best={e,v,g:d.doses[k]*(d.doses[k+1]/d.doses[k])**q,end:k===0&&j===0?-1:k===1&&j===20?1:0}}
   const g=round(best.g,best.g<10?2:1),say='Hedefe en yakın doz '+f(g)+' g/kg, renk farkı ΔE00 '+f(best.e,1)+'.';
   if(best.e<=2)return R('ok',say,[],{dose:g,goal:best.v});
   if(best.end&&Math.abs(best.v[0]-t[0])>3&&(best.end>0)===(best.v[0]>t[0]))return range(d,best.end>0?2:.5,best.end>0?'En yüksek doz bile hedeften açık.':'En düşük doz bile hedeften koyu.');
   if(best.e<=3)return R('warn',say+' Gözle yan yana bakınca fark seçilebilir.',['Müşteriye göstermeden önce hedefle yan yana bakın.'],{dose:g,goal:best.v});
   const y=shift(d,best.v,t);
   return y?R('fix',[say,F.hunter({sample:best.v,reference:t}).say,y.why],['Düzeltilmiş formülü uygulayın, 1 kg yeniden yapın ve üç dozu yeniden ölçün.'],{rows:y.rows,why:y.why}):R('fix',[say,F.hunter({sample:best.v,reference:t}).say],['Bu fark eldeki pigmentlerin oranıyla kapanmıyor. Danış ekranından ikinci pigment içeren bir alternatif seçip onunla yeni dosya açın.'],{other:true});
  },
  hold(d,x){
   const say=[],todo=[];let state='ok';const set=(s,a,b)=>{const rank={ok:0,warn:1,run:2,part:3,fix:4,stop:5};if(rank[s]>rank[state])state=s;say.push(a);if(b)todo.push(b)};
   const a=lab(x.hot0),b=lab(x.hot1),weak=pigments(d).map(get).sort((p,q)=>p.maxC-q.maxC)[0];
   if(x.heat==='yes'){if(!a||!b)set('part','Isıtmadan önceki ve sonraki L* a* b* gerekli.');else{const e=dE(b,a);if(e<=2)set('ok','Isıda renk korundu (ΔE00 '+f(e,1)+').');else if(e<=FADE)set('warn','Isıda renk kaydı (ΔE00 '+f(e,1)+').','Rengi mümkünse ısıdan sonra ekletin veya dozu ısı kaybına göre yeniden seçin.');else set('fix','Isı rengi bozdu (ΔE00 '+f(e,1)+').','Müşteriye rengi '+f(weak.maxC,0)+' °C altında, ısıdan sonra ekletin ve denemeyi yineleyin. Mümkün değilse Danış ekranından ısıya dayanıklı alternatif seçin.')}}
   if(x.haze==='bad')set('fix','7 günlük denemede ayrılma veya tortu var.',({water:'pH’ı denetleyin, daha ince süzün. Protein yapılı mavi varsa payını azaltın veya tedarikçi formunu değiştirin.',ow:'Homojenizasyon basıncını veya emülgatörü artırın, damla boyunu ölçtürün.'})[d.kind]||'Karıştırma, öğütme ve kıvamı düzeltip yeniden deneyin.');
   else if(x.haze==='light')set('warn','Hafif ayrılma var.','Etikete “kullanmadan önce çalkalayın” yazın ve 28 gün izleyin.');else if(x.haze==='none')set('ok','7 günde ayrılma yok.');
   const s=series(x.series),tried=String(x.series??'').trim();let life=null;
   if(tried&&!s)set('part','Saklama ölçümleri okunamadı. Her satır: gün L a b. Örnek: 7 61 12 -19');
   else if(s?.length){const z=s[0],pts=s.map(q=>({day:q.day,e:q===z?0:dE(q.lab,z.lab)})),last=pts[pts.length-1],good=pts.filter((q,i)=>pts.slice(0,i+1).every(w=>w.e<=FADE)).pop();
    if(z.day!==0)set('part','İlk satır 0. gün olmalı.');
    else{life={days:good.day,last:last.day,e:last.e,points:pts};
     const xx=pts.reduce((m,q)=>m+q.day**2,0),k=xx?pts.reduce((m,q)=>m+q.day*q.e,0)/xx:0;if(k>.001)life.trend=Math.round(FADE/k);
     if(last.e>FADE&&good.day<DAYS)set('fix','Renk '+good.day+'. günden sonra sınırı aştı (ΔE00 '+f(last.e,1)+').','Işık geçirmez ve tam dolu kap, soğuk saklama ve daha az oksijenle yeni bir seri başlatın. Yine solarsa daha dayanıklı pigmente geçin.');
     else if(last.day<DAYS)set('run','Saklama denemesi sürüyor: '+last.day+'. gün, ΔE00 '+f(last.e,1)+'. '+(DAYS-last.day)+' gün kaldı.','Sonraki ölçümü yaklaşık '+([7,14,21,28].find(q=>q>last.day))+'. günde yapın.');
     else set('ok','Renk '+good.day+' gün korundu. Etikete bu koşulda en çok '+good.day+' gün yazın, daha uzunu için denemeyi sürdürün.')}}
   if(x.cond===''||x.cond===undefined)set('part','Saklama koşulunu seçin.');if(!x.haze)set('run','7 günlük ayrılma gözlemi bekleniyor.');if(!x.heat)set('part','Isıtma sorusunu yanıtlayın.');if(!tried)set('part','Saklama serisi başlamadı.','0. günü bugün ölçüp yazın.');
   return R(state,say,todo,{life});
  },
  safe(d,x){
   const over=Object.keys(LIMIT).filter(k=>num(x[k])>(num(x['lim_'+k])??LIMIT[k][0])),name=k=>LIMIT[k][1]+' '+f(num(x[k]))+' (sınır '+f(num(x['lim_'+k])??LIMIT[k][0])+')';
   if(Object.keys(LIMIT).some(k=>num(x[k])<0))return R('fix','Analiz sonucu eksi olamaz.',['Raporu yeniden okuyun.']);
   if(x.salm==='found'||x.ecoli==='found')return R('stop',(x.salm==='found'?'Salmonella':'E. coli')+' saptandı. Ürün insan gıdasına giremez.',['Partiyi kilitleyin. Kaynağı bulmak için hammadde, su ve yüzeyden numune alın. Hat temizliği doğrulanmadan üretmeyin.','Pilot partileri de ayrı tutun.']);
   if(over.length)return R('stop','Sınır aşıldı: '+over.map(name).join(', ')+'.',[over.some(k=>['pb','as','cd','hg'].includes(k))?'Ağır metal seyreltmeyle çözülmez. Hammadde lotunu reddedin, başka tedarikçi lotuyla yeniden başlayın.':'Partiyi kilitleyin. Su, hammadde ve dolum hijyenini denetleyip yeni parti yapın.']);
   if(x.extra==='no')return R('fix','Özel analizler uygun değil veya eksik.',['Laboratuvardan şunu isteyin: '+special(d).join(', ')+'.']);
   if(x.acc==='no')return R('fix','Kendi ölçümünüz izleme için iyidir, serbest bırakma için yetmez.',['Aynı numuneyi akredite bir laboratuvara gönderin.']);
   return R('ok','Güvenlik analizleri girdiğiniz sınırların içinde.');
  },
  rule(d,x){
   const st=pigments(d).map(id=>({id,name:get(id).name,...F.exportStatus(id,d.market)})),m=F.MARKETS.find(q=>q[0]===d.market)[1],no=st.filter(s=>s.state==='no');
   if(no.length)return R('stop',no.map(s=>s.name).join(', ')+' '+m+' pazarında izinli görünmüyor.',['Başka pazar seçin veya Danış ekranından başka pigment alın.']);
   const w=wait(d,'rule');if(w)return w;
   if(x.haccp==='no')return R('fix','HACCP planı veya işletme kaydı bu ürünü kapsamıyor.',['Fabrika bölümündeki kalite planını örnek alın, kritik noktaları yazın ve gıda güvenliği sorumlunuza onaylatın.']);
   if(x.read==='no'||x.label==='no')return R('fix',x.read==='no'?'Resmî metin doğrulanmadan satış kararı verilmez.':'Etiket hazır değil.',['Resmî kaynağı açın, ürün kategorisini bulun ve sınırı yazın.']);
   const dose=result(d,'colour').dose,say=[],todo=[];let state='ok';
   for(const id of pigments(d)){
    const basis=x['basis_'+id],lim=num(x['lim_'+id]),assay=num(x['assay_'+id]),pct=d.rows.find(r=>r.id===id).pct,n=get(id).name;
    if(basis==='food'&&get(id).code)return R('fix',n+' E kodlu bir katkıdır, renklendirici gıda sayılmaz.',['Sınır türünü resmî metne göre yeniden seçin.']);
    if(basis!=='limit'){say.push(n+': '+(basis==='qs'?'miktar sınırı yok, yine de gereken en az dozu kullanın.':'renklendirici gıda olarak beyan edildi.'));continue}
    if(!pos(lim)||!(pos(assay)&&assay<=100))return R('part',n+' için sınır ve saf pigment yüzdesi gerekli.');
    if(!dose)return R('part','Sınır hesabı için önce renk denemesi bitmeli.');
    const mg=dose*1000*pct/base(d)*assay/100;if(mg>lim){state='fix';say.push(n+' son üründe '+f(mg,1)+' mg/kg, sınır '+f(lim,1)+'.');todo.push('Dozu en çok '+f(dose*lim/mg,2)+' g/kg yapın ve rengi bu dozla yeniden deneyin.')}else say.push(n+' son üründe '+f(mg,1)+' mg/kg, sınırın %'+f(mg/lim*100,0)+'’i.');
   }
   return R(state,say,todo);
  },
  price(d,x){
   const b=blank(d,'price');if(b.length)return wait(d,'price');const loss=num(x.loss),other=num(x.other),margin=num(x.margin);
   if(d.rows.some(r=>num(x['p_'+r.id])<0)||loss<0||loss>=90||other<0||margin<=0)return R('fix','Fiyat eksi olamaz, fire %0–90 arasında, kâr sıfırdan büyük olmalı.',['Değerleri düzeltin.']);
   const raw=d.rows.reduce((a,r)=>a+r.pct/100*num(x['p_'+r.id]),0),cost=raw/(base(d)/100)/(1-loss/100)+other,price=cost*(1+margin/100),dose=result(d,'colour').dose;
   return R('ok',[...d.kind==='spray'?['Hesap kuru toz içindir: 1 kg toz için en az '+f(100/base(d))+' kg besleme gerekir.']:[],'1 kg maliyet '+f(cost)+', satış fiyatı '+f(price)+'. Vergi ve nakliye hariç.',...dose?['Müşteriye maliyeti: 1 ton ürün için '+f(price*dose)+' ('+f(dose)+' kg renklendirici).']:[]],[],{cost,price});
  }
 };
 function range(d,k,why){const next=d.doses.map(x=>round(x*k,x*k<10?2:1));return R('fix',why,['Yeni dozlarla üç numune daha yapın: '+next.map(x=>f(x)).join(' – ')+' g/kg. Renklendiriciyi yeniden üretmeniz gerekmez.'],{doses:next})}
 // Two pigments: move the visible share toward the hue that is missing, keep the total colour strength.
 function shift(d,seen,target){
  const ids=pigments(d);if(ids.length!==2||Math.hypot(target[1],target[2])<4)return null;
  const own=id=>{try{return d.ask.ph!==null&&d.ask.ph<=3.9?D.seenLab([[id,.5]]).hue:E.HUE[id]}catch{return E.HUE[id]}},h=ids.map(own);if(h.some(v=>!ok(v))||ids.some(id=>!pos(E.NEED[id])))return null;
  const now=hue(seen),gap=turn(hue(target)-now),span=Math.abs(turn(h[0]-h[1]));if(Math.abs(gap)<4||span<15)return null;
  const to=h.findIndex(v=>{const q=turn(v-now);return Math.sign(q)===Math.sign(gap)&&Math.abs(q)>=Math.abs(gap)*.8});if(to<0)return null;
  const pct=id=>d.rows.find(r=>r.id===id).pct,load=ids.map(id=>pct(id)/E.NEED[id]),sum=load[0]+load[1],share=load[to]/sum,step=Math.min(.15,Math.max(.03,Math.abs(gap)/span)),s=Math.min(.95,share+step);if(s-share<.005)return null;
  const next=new Map([[ids[to],round(s*sum*E.NEED[ids[to]])],[ids[1-to],round((1-s)*sum*E.NEED[ids[1-to]])]]),delta=[...next].reduce((a,[id,v])=>a+v-pct(id),0),fill=d.rows.find(r=>r.id==='water')||d.rows.filter(r=>!ids.includes(r.id)).sort((a,z)=>z.pct-a.pct)[0];
  if(!fill||fill.pct-delta<1||[...next.values()].some(v=>v<=0))return null;
  const rows=d.rows.map(r=>({id:r.id,pct:next.has(r.id)?next.get(r.id):r===fill?round(r.pct-delta):r.pct})),total=rows.reduce((a,r)=>a+r.pct,0);rows.find(r=>r.id===fill.id).pct=round(rows.find(r=>r.id===fill.id).pct+100-total,4);
  const found=M.audit(rows.map(r=>({...r,name:get(r.id).name})),{kind:d.kind,ph:d.ask.ph,temp:null,vegan:d.ask.vegan,app:d.ask.app});if(found.some(x=>x.level==='stop'))return null;
  return {rows,why:get(ids[to]).name+' %'+f(pct(ids[to]))+' yerine %'+f(next.get(ids[to]))+', '+get(ids[1-to]).name+' %'+f(pct(ids[1-to]))+' yerine %'+f(next.get(ids[1-to]))+' yapıldı. Toplam renk gücü aynı kaldı.'};
 }

 /* ---------- lots ---------- */
 const LOTF=d=>[F1('no','Lot numarası','text'),F1('raw','Kullanılan ham madde lotları','text',{opt:true,hint:'Örnek: konsantre K-12, sitrik asit S-4'}),F1('to','Kime gitti (müşteri kodu)','text',{opt:true,hint:'Sevkiyatta da yazabilirsiniz'}),F1('kg',d.kind==='spray'?'Kurutucuya verilen besleme (kg)':'Tartılan toplam (kg)','num'),F1('out',d.kind==='spray'?'Toplanan kuru toz (kg)':'Çıkan ürün (kg)','num'),...WET.includes(d.kind)?[F1('ph','pH','num')]:[],...DRY.includes(d.kind)?[F1('moist','Nem (%)','num')]:[],F1('e1','Renk gücü, referansla aynı yöntem','num'),F1('lab','Aynı seyreltmede L* a* b*','lab'),F1('look','Görünüş ve koku','pick',{options:[['','Seçin'],['good','Normal'],['bad','Ayrılma, topak veya bozuk koku']]}),F1('micro','Bu lotun mikrobiyolojisi','pick',{options:[['','Sonuç bekleniyor'],['ok','Uygun'],['bad','Uygun değil']]})];
 function lot(d,x){
  const q=LOTF(d).filter(k=>k.key!=='micro'&&!k.opt&&(k.type==='num'?num(x[k.key])===null:k.type==='lab'?!lab(x[k.key]):!String(x[k.key]??'').trim()));
  if(q.length)return {state:'part',name:'Eksik ölçüm',say:['Eksik: '+q.map(k=>k.label).join(', ')+'.'],todo:[]};
  const ref=d.data.lab||{},e=num(ref.e1),std=lab(ref.std);if(!pos(e)||!std)return {state:'part',name:'Referans yok',say:['Önce laboratuvar partisinin renk gücü ve L* a* b* değeri gerekli.'],todo:[]};
  const S=num(x.e1)/e*100,diff=dE(lab(x.lab),std),out=num(x.out),kg=num(x.kg),y=out/kg/base(d)*1e4,say=['Renk gücü referansın %'+f(S,1)+'’i, renk farkı ΔE00 '+f(diff,1)+', verim %'+f(y,1)+'.'],todo=[];
  if(!(kg>0&&out>0&&num(x.e1)>0))return {state:'part',name:'Hatalı giriş',say:['Kütle ve renk gücü sıfırdan büyük olmalı.'],todo:[]};
  if(y>(d.kind==='spray'?110:102))return {state:'part',name:'Tartım hatası',say:[d.kind==='spray'?'Toz, beslemedeki kuru maddeden fazla. Beslemenin kuru maddesini, tartıyı ve darayı denetleyin.':'Çıkan miktar tartılandan fazla. Tartıyı ve darayı denetleyin.'],todo:[]};
  if(x.look==='bad'||x.micro==='bad')return {state:'stop',name:'Ret',say:[x.micro==='bad'?'Mikrobiyoloji uygun değil.':'Görünüş veya koku bozuk.',...say],todo:['Lotu ayırın ve kilitleyin. Kök nedeni bulmadan paçallamayın.'],S,diff,y};
  let state='ok',name='Serbest';const hold=(n,a,b)=>{state=state==='ok'||n==='Ret'?(n==='Düzelt'?'fix':'hold'):state;name=name==='Serbest'?n:name;say.push(a);todo.push(b)};
  const ph=num(x.ph),rp=num(ref.ph);if(ph!==null&&rp!==null&&Math.abs(ph-rp)>LOT.ph)hold('Düzelt','pH '+f(ph)+', referans '+f(rp)+'.','pH’ı referansın ±'+f(LOT.ph,1)+' içine getirip rengi yeniden ölçün.');
  const w=num(x.moist);if(w!==null&&w>6)hold('Düzelt','Nem %'+f(w)+'.','Kurutmayı uzatın, %6 altında yeniden ölçün.');
  if(S>100+LOT.strength)hold('Düzelt','Lot fazla güçlü.',f(out)+' kg lota '+f(out*(S/100-1),2)+' kg kendi taşıyıcısından (renksiz baz) ekleyin, karıştırıp yeniden ölçün.');
  else if(S<100-LOT.strength)hold('Düzelt','Lot zayıf.','Gücü %100’ün üstünde bir lotla karıştırın. Yoksa müşteriye dozu '+f(100/S,2)+' katı olarak ayrı etiketle bildirin.');
  if(diff>LOT.dE)hold('Beklet','Ton veya görünüm referanstan farklı.',F.hunter({sample:lab(x.lab),reference:std}).say+' Aynı seyreltmeyle iki kez daha ölçün. Fark sürerse pigment lotunu ve pH’ı denetleyin.');
  if(state==='ok'&&x.micro!=='ok'){state='hold';name='Beklet';say.push('Mikrobiyoloji sonucu bekleniyor.');todo.push('Sonuç gelene kadar lotu sevk etmeyin.')}
  if(y<(d.kind==='spray'?70:90))say.push('Verim düşük, kaybın yerini bulun.');
  return {state,name,say,todo,S,diff,y};
 }
 // A drift is a pattern, so it is called only when the same direction repeats.
 function trend(d){
  const v=d.lots.map(x=>({no:x.no,...lot(d,x)})).filter(x=>ok(x.S));if(v.length<5)return {n:v.length,say:v.length?'Eğilim için en az 5 ölçülmüş lot gerekir, şu an '+v.length+'.':''};
  const s=v.slice(-5).map(x=>x.S),up=s.every((x,i)=>!i||x>s[i-1]),down=s.every((x,i)=>!i||x<s[i-1]),all=v.map(x=>x.S),mean=all.reduce((a,x)=>a+x,0)/all.length,sd=Math.sqrt(all.reduce((a,x)=>a+(x-mean)**2,0)/(all.length-1));
  const side=s.every(x=>x>101)||s.every(x=>x<99);
  return {n:v.length,mean,sd,alert:up||down||side,say:(up||down?'Son 5 lotta renk gücü sürekli '+(up?'artıyor':'düşüyor')+'. Hammadde gücünü, tartımı ve ısı süresini sınır aşılmadan denetleyin.':side?'Son 5 lot referansın hep '+(s[0]>100?'üstünde':'altında')+'. Formül gücünü referansa göre ayarlayın.':'Renk gücü dengeli.')+' Ortalama %'+f(mean,1)+', standart sapma '+f(sd,1)+'.'};
 }

 /* ---------- the whole dossier ---------- */
 function result(d,stage){
  if(stage==='pilot'){
   const p=d.lots.filter(x=>x.type==='pilot'&&x.version===d.version),r=p.map(x=>lot(d,x));let run=0;for(const x of r)run=x.state==='ok'?run+1:0;
   if(run>=3)return R('ok','Arka arkaya '+run+' pilot parti aynı sonucu verdi.');if(!p.length)return R('empty',[]);
   const last=r[r.length-1],due=r.slice(-3),idle=due.length===3&&due.every(x=>x.state==='ok'||x.name==='Beklet'&&ok(x.S)&&Math.abs(x.S-100)<=LOT.strength&&x.diff<=LOT.dE);return R(last.state==='ok'||last.state==='hold'||last.state==='part'?'run':last.state,['Arka arkaya uygun pilot: '+run+' / 3.',...last.state==='ok'?[]:['Son pilot: '+last.name+'. '+last.say.join(' ')]],last.todo,{idle});
  }
  if(stage==='rule')return JUDGE.rule(d,d.data.rule||{});
  const x=d.data[stage]||{};
  if(stage==='hold')return Object.values(x).some(v=>String(v??'').trim())?JUDGE.hold(d,x):R('empty',[]);
  // A dangerous finding is told at once, even while other boxes are still empty.
  if(stage==='safe'&&(x.salm==='found'||x.ecoli==='found'||Object.keys(LIMIT).some(k=>num(x[k])>(num(x['lim_'+k])??LIMIT[k][0]))))return JUDGE.safe(d,x);
  if(stage==='lab'&&x.smell==='bad')return JUDGE.lab(d,x);
  return wait(d,stage)||JUDGE[stage](d,x);
 }
 const passed=s=>s==='ok'||s==='warn';
 const g=(kg)=>M.kg(kg);
 function guide(d,stage){
  const app=M.APPS?.find(a=>a.id===d.ask.app)?.name||'müşterinin ürünü',three=d.doses.map(x=>f(x/2,x<2?3:2)+' g').join(', ');
  return ({
   docs:['Reçetedeki her hammadde için tedarikçiden analiz belgesi, şartname ve alerjen beyanı isteyin. Hazır yazı aşağıda.',...buy(d)],
   lab:['1 kg için tartın: '+d.rows.map(r=>get(r.id).name+' '+g(r.pct/100)).join(', ')+'.','Reçetedeki laboratuvar adımlarını sırayla uygulayın.','Oda sıcaklığına inince miktarı'+(WET.includes(d.kind)?', pH’ı':DRY.includes(d.kind)?', nemi':'')+' ve rengi ölçün. Seyreltmeyi yazın, bütün lotlarda aynısını kullanın.','100 g şahit numuneyi kapalı ve karanlık saklayın.'],
   colour:[app+' içinde üç numune yapın. 500 g ürüne sırayla '+three+' renklendirici koyun.','Ürünün normal işlemini uygulayın, sonra üçünü aynı kapta ve aynı ışıkta ölçün.','Hedef numuneyi de aynı cihazla ölçün. Yoksa gözünüzle seçin.'],
   hold:['Seçilen dozla ürün hazırlayın. Müşterinin sıcaklık ve süresini uygulayıp önce ve sonra ölçün.',['drink','cola','beer','spirit','mineral'].includes(d.ask.app)?'%0,1 çözeltiyi 24 saat ve 7 gün izleyin.':'Ürünü 7 gün izleyin, ayrılma ve renk akması arayın.','Renkli ürünü kapalı kapta saklayın. 0, 7, 14 ve 28. günde ölçüp yazın.'],
   safe:['Laboratuvar partisinden 200 g’ı steril kapta akredite laboratuvara gönderin.','İstenecek analizler: toplam canlı, maya-küf, E. coli, Salmonella, kurşun, arsenik, kadmiyum, cıva'+(special(d).length?', '+special(d).join(', '):'')+'.','Raporu beklerken bekleme denemesini sürdürün.'],
   pilot:['Gerçek ekipmanda arka arkaya üç küçük parti yapın, örneğin 10 kg'+(d.kind==='spray'?' besleme':'')+'. 10 kg için: '+d.rows.map(r=>get(r.id).name+' '+g(r.pct/10)).join(', ')+'.','Her partide farklı hammadde lotu kullanabiliyorsanız kullanın.','Her partiyi laboratuvardaki yöntemle ölçüp aşağıya yazın.'],
   rule:['Resmî metinde müşterinin ürün kategorisini bulun. Her pigment için sınırı yazın.','Hammaddenin saf pigment yüzdesi analiz belgesinde yazar.','Etikette renklendiricinin adını veya E kodunu, alerjenleri ve saklama koşulunu yazın.'],
   price:['Hammaddelerin güncel kg fiyatını yazın. Hepsi aynı para biriminde olsun.',d.kind==='spray'?'Fire için yalnız toz kaybını yazın, örneğin verim %85 ise 15. Uçan suyu uygulama kendisi hesaplar.':'Fire için pilot partilerin ortalama kaybını kullanın.']
  })[stage];
 }
 function decide(d){
  const stages=STAGES.map(([id,name])=>({id,name,...result(d,id)})),by=id=>stages.find(s=>s.id===id),stop=stages.find(s=>s.state==='stop'),miss=ids=>ids.map(by).filter(s=>!passed(s.state)).map(s=>s.name+(s.state==='stop'?' (durduran sorun)':s.state==='fix'?' (düzeltme gerekli)':s.state==='run'?' (sürüyor)':''));
  const mp=miss(MAKE),ms=miss(['rule','price']),risk=stages.filter(s=>s.state==='warn').flatMap(s=>s.say),blocked=by('rule').state==='stop';
  const production={ok:!mp.length&&!blocked,missing:blocked&&!mp.length?['İzin ve etiket (durduran sorun)']:mp,risk},sale={ok:production.ok&&!ms.length,missing:[...mp,...ms],risk};
  // Work first on what blocks, then in order; waiting tests never stop parallel work.
  const open=stages.filter(s=>!passed(s.state)),ready=s=>({colour:['lab'],hold:['colour'],safe:['lab'],pilot:['colour'],rule:['colour'],price:['colour']})[s.id]?.every(id=>passed(by(id).state))??true;
  const now=stop||open.find(s=>s.state==='fix')||open.find(s=>!(s.state==='run'&&(s.id==='hold'||s.idle))&&ready(s)&&!(s.id==='pilot'&&!passed(by('docs').state)))||open.find(ready)||open[0]||null;
  return {stages,done:stages.filter(s=>passed(s.state)).length,production,sale,now:now&&{id:now.id,name:now.name,state:now.state,guide:guide(d,now.id),say:now.say,todo:now.todo},also:stages.filter(s=>s!==now&&s.state==='run').map(s=>s.name+': '+(s.todo[0]||s.say[0])),dose:by('colour').dose||null,life:by('hold').life||null,lots:trend(d)};
 }
 // A new formula throws away what was measured on the old one.
 function revise(d,rows,why){
  const e=JSON.parse(JSON.stringify(d));e.history.push({version:d.version,rows:d.rows,why,at:new Date().toISOString(),colour:d.data.colour||null});e.history=e.history.slice(-20);e.rows=rows.map(r=>({id:r.id,pct:r.pct}));e.version++;e.sign={};
  const target=d.data.colour?.target;e.data={docs:d.data.docs,rule:d.data.rule,price:d.data.price};if(target)e.data.colour={target};for(const k of Object.keys(e.data))if(!e.data[k])delete e.data[k];return e;
 }
 function redose(d,doses){const e=JSON.parse(JSON.stringify(d));e.doses=doses;e.sign={};e.data.colour={target:d.data.colour?.target||''};delete e.data.hold;return e}
 // What the person's own trials say about the predicted dose.
 const sameMix=(a,b)=>a.kind===b.kind&&a.app===b.app&&pigments(a).sort().join()===pigments(b).sort().join();
 function factor(past,x){
  const v=(past||[]).filter(valid).filter(d=>sameMix({kind:d.kind,app:d.ask.app,rows:d.rows},x)).map(d=>{const q=result(d,'colour').dose;return q?q/d.guess:null}).filter(pos).sort((a,z)=>a-z);
  return v.length?{n:v.length,factor:round(v[(v.length-1)>>1],3)}:null;
 }
 function letter(d){return ['Merhaba,','','Gıda renklendiricisi üretiminde kullanmak üzere aşağıdaki hammaddeler için bilgi rica ediyorum:',...d.rows.filter(r=>r.id!=='water').map(r=>'- '+get(r.id).name+(get(r.id).code?' ('+get(r.id).code+')':'')),'','Her biri için lütfen gönderin:','1. Güncel şartname ve son lotun analiz belgesi','2. Alerjen, GDO ve ışınlama beyanı','3. Ağır metal, pestisit ve mikrobiyoloji sonucu','4. Saf pigment yüzdesi ve ölçüm yöntemi','5. Helal veya vegan belgesi, varsa','6. Raf ömrü, saklama koşulu, en küçük sipariş ve fiyat',...buy(d).map((x,i)=>(7+i)+'. '+x),'','Teşekkür ederim.'].join('\n')}

 /* ---------- what the two AI experts and the MCP tool may see ---------- */
 // Known ids, numbers and choices only: no title, lot number, price or free text.
 function snapshot(d){
  const keep=(s)=>{const x=d.data[s];if(!x)return undefined;const o={};for(const q of fields(d,s))if(q.type!=='text'&&x[q.key]!==undefined&&String(x[q.key]).trim()!=='')o[q.key]=q.type==='num'?num(x[q.key]):q.type==='lab'?lab(x[q.key]):q.type==='series'?series(x[q.key])?.map(r=>[r.day,...r.lab]):x[q.key];return o};
  const data={};for(const s of ['docs','lab','colour','hold','safe','rule']){const x=keep(s);if(x)data[s]=x}
  return {ask:d.ask,market:d.market,kind:d.kind,rows:d.rows,acid:d.acid,guess:d.guess,doses:d.doses,version:d.version,data,lots:d.lots.slice(-12).map((x,i)=>({type:x.type,version:x.version,no:String(i+1),kg:num(x.kg),out:num(x.out),ph:num(x.ph),moist:num(x.moist),e1:num(x.e1),lab:lab(x.lab),look:x.look,micro:x.micro}))};
 }
 function restore(raw){
  const a=raw?.ask||{},flag=k=>a[k]===true,cut=(v)=>Array.isArray(v)?v.slice(0,60):ok(v)?v:typeof v==='string'&&/^[a-z0-9]{1,8}$/.test(v)?v:undefined,d={v:1,id:'x',created:'',title:'Renklendirici',ask:{colour:a.colour,app:M.APPS.some(q=>q.id===a.app)?a.app:null,ph:ok(a.ph)&&a.ph>=1&&a.ph<=13?a.ph:null,temp:ok(a.temp)&&a.temp>=0&&a.temp<=250?a.temp:null,clean:flag('clean'),vegan:flag('vegan'),halal:flag('halal')},market:raw?.market,kind:raw?.kind,rows:Array.isArray(raw?.rows)?raw.rows.slice(0,31).map(r=>({id:r?.id,pct:r?.pct})):[],acid:Array.isArray(raw?.acid)?raw.acid.slice(0,2):null,guess:raw?.guess,doses:raw?.doses,version:1,history:[],data:{},lots:[],sign:{}};
  if(!valid(d))return null;
  for(const s of ['docs','lab','colour','hold','safe','rule']){const x=raw.data?.[s];if(x&&typeof x==='object'){d.data[s]={};for(const q of fields(d,s)){const v=cut(x[q.key]);if(v===undefined)continue;if(q.type==='pick'&&!q.options.some(o=>o[0]===v))continue;d.data[s][q.key]=v}}}
  if(Object.keys(d.data.rule||{}).length)d.data.rule.ref='yazıldı';
  for(const [i,x] of (Array.isArray(raw.lots)?raw.lots:[]).slice(0,12).entries())if(x&&typeof x==='object'){const o={type:x.type==='pilot'?'pilot':'lot',version:x.version===raw.version?1:0,no:String(i+1)};for(const q of LOTF(d))if(q.type!=='text'){const v=cut(x[q.key]);if(v!==undefined&&(q.type!=='pick'||q.options.some(p=>p[0]===v)))o[q.key]=v}d.lots.push(o)}
  return d;
 }
 // What came back from a chat: measurements are taken over, names, prices and lot numbers stay as they are here.
 function merge(d,raw){
  const n=restore(raw);if(!n)throw Error('Dosya kodu okunamadı. Claude’un verdiği DOSYA metninin tamamını yapıştırın.');
  if(n.kind!==d.kind||n.ask.colour!==d.ask.colour||pigments(n).sort().join()!==pigments(d).sort().join())throw Error('Bu kod başka bir ürüne ait.');
  const same=JSON.stringify(n.rows)===JSON.stringify(d.rows);let e=same?JSON.parse(JSON.stringify(d)):revise(d,n.rows,'Claude sohbetinde düzeltildi.');
  e.doses=n.doses;for(const s of ['docs','lab','colour','hold','safe','rule'])if(n.data[s]){const ref=e.data[s]?.ref;e.data[s]={...n.data[s]};if(s==='rule'){delete e.data[s].ref;if(ref)e.data[s].ref=ref}}
  const extra=n.lots.slice(Math.min(d.lots.length,12));for(const x of extra)e.lots.push({...x,version:x.version?e.version:0,no:'Sohbet '+(e.lots.length+1),at:new Date().toISOString()});
  e.sign={};return e;
 }
 const STATE={ok:'uygun',warn:'uygun, riski var',fix:'düzeltme gerekli',stop:'durduran sorun',run:'sürüyor',part:'eksik veri',empty:'başlamadı'};
 function facts(raw){
  const d=restore(raw);if(!d)return null;const x=decide(d),colour=M.COLOURS.find(c=>c.id===d.ask.colour)?.name;
  return {konu:'renklendirici ürün dosyası',renk:colour,müşteriÜrünü:M.APPS.find(a=>a.id===d.ask.app)?.name||null,pazar:F.MARKETS.find(m=>m[0]===d.market)[1],ürünPH:d.ask.ph,enYüksekC:d.ask.temp,biçim:E.FORM[d.kind],formül:d.rows.map(r=>({madde:get(r.id).name,yüzde:r.pct})),denenenDozlar:d.doses,seçilenDoz:x.dose,aşamalar:x.stages.filter(s=>s.id!=='price').map(s=>({aşama:s.name,durum:STATE[s.state],bulgu:s.say,yapılacak:s.todo})),saklama:x.life&&{günΔE:x.life.points.map(p=>[p.day,round(p.e,1)])},lotlar:d.lots.map(l=>{const r=lot(d,l);return {tür:l.type==='pilot'?'pilot':'üretim',karar:r.name,güç:ok(r.S)?round(r.S,1):null,ΔE:ok(r.diff)?round(r.diff,1):null}}),üretimKararı:x.production.ok?'uygun':'hazır değil',eksikler:x.production.missing,sıradakiİş:x.now?.name||null};
 }
 const api={STAGES,LIMIT,LOT,DAYS,FADE,STATE,create,valid,fields,lotFields:LOTF,result,lot,trend,decide,guide,revise,redose,factor,letter,snapshot,restore,merge,facts,route,pigments,passed,num,lab,series};
 if(node)module.exports=api;else root.CLDossier=api;
})(globalThis);
