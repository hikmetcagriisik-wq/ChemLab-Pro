'use strict';
((root)=>{
 // Local technical screening. Never retain the user's free-text request in a suggestion or a watch query.
 const normalize=s=>String(s||'').toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/ı/g,'i');
 const rules=[
  ['phase',/ayris|ayril|faz fark|kesildi|kesilme|yag sal|kremala|serum|separat/,'Faz ayrılması','Proses','Damlacık dağılımı veya yetersiz ara yüzey kaplaması','Aynı formülde sadece karıştırma sırasını değiştir. Mikroskop görüntüsü ve eş sürede ayrılan tabaka oranını kıyasla.','Doğrulanan ekleme sırasını ve ekipman ayarını parti kaydına bağla.'],
  ['fade',/solma|soldu|soluyor|renk kay|renk ac|renk deg|renk don|retansiyon|sararma|kahverengi/,'Renk kaybı','Ortam','Işık yükü veya pigmentin pH duyarlılığı','Aynı partiden eş numuneleri aynı sıcaklıkta ışıkta ve karanlıkta izle. Başlangıç ve bitiş pH, L*a*b* ve absorbansı eş yöntemle karşılaştır.','Işık etkisi ayrışırsa ambalaj geçirgenliğini ve bekleme kaydını sıklaştır.'],
  ['sediment',/cokel|coktu|tortu|bulanik|dibe|puslan/,'Çökelme ve bulanıklık','Malzeme','Çözünürlük sınırı veya matrisle etkileşim','Kör matris, adayın çözücüdeki kontrolü ve bitmiş denemeyi eş koşulda izle. Bulanıklık ile tortuyu ayrı ölç.','Ticari form, çözünürlük ve matris koşulunu giriş kontrolüne ekle.'],
  ['dry',/yapis|duvar|cidar|yigilma/,'Duvar birikimi','Ekipman','Besleme veya hava koşullarında değişim','Kararlı referans ile sorunlu partinin giriş kuru maddesini, çıkış havasını ve toplanan kuru maddeyi eş süre için kıyasla.','İlişkiyi pilotta tek değişkenle sınayıp kayıt ve bakım planına aktar.'],
  ['yield',/randiman|verim|kayip|kaybi|dusuk cikti/,'Düşük geri kazanım','Ölçüm','Yaş ve kuru bazın karışması veya ölçülmeyen yan akış','Tartımı kontrol et. Aynı zaman aralığında besleme, ürün, kalıntı ve yan akışın kuru madde bilançosunu kapat.','Kayıp noktasına tartım ve numune alma kontrolü ekle.'],
  ['cake',/topak|kekles|akiskanlik|akmiyor/,'Topaklanma','Ortam','Nem alımı veya tane boyu farkı','Aynı lotun kapalı referansıyla açılmış numuneyi karşılaştır. Su aktivitesi, nem ve elekte kalan fraksiyonu aynı yöntemle ölç.','Doğrulanan ambalaj ve açıldıktan sonraki beklemeyi kaydet.'],
  ['foam',/kopuk|hava suruk/,'Köpüklenme','Ekipman','Karıştırmada hava sürüklenmesi','Aynı bileşim ve sıcaklıkta iki pilotta sadece hava girişini değiştir. Köpük yüksekliği ve sönme süresini ölç.','Sıvı seviyesi ve karıştırıcı konumunu izleme listesine ekle.'],
  ['oxidation',/oksida|oksit|aci[ml]as|ransit|ransi[tı]|bayat/,'Oksidasyon','Ortam','Oksijen teması veya hammadde lotu','Aynı formül ve lotta ambalajları karşılaştır. Baş boşluğu oksijenini ve matrise uygun doğrulanmış oksidasyon göstergesini izle.','Ambalaj ve lot bazlı değişimi birlikte izle.'],
  ['ph',/ph.{0,20}(sap|d[uü]s|yuksel|kay|oyn|deg|tut|anormal)|asitlik sap/,'pH sapması','Ölçüm','Ölçüm sapması veya tampon kapasitesi farkı','Kalibrasyon ve sıcaklığı kontrol et. Aynı numuneyi bağımsız ölçümle doğrula. Referans lotun titrasyon eğrisiyle kıyasla.','Numune sıcaklığı, elektrot kontrolü ve titrasyon kaydı oluştur.'],
  ['lot',/lot|tedarik|ikame|parti fark/,'Lot değişkenliği','Malzeme','Aktif madde ile ticari formun değişmesi','Eski ve yeni lotu aynı yöntemle kuru madde, aktivite ve çözünürlük açısından karşılaştır.','Tedarikçi belgesi ile giriş ölçümünü eşleştir. Kütlece bire bir ikame varsayma.'],
  ['heat',/isi[l ]|sicak|pastoriz|kayna[t]|derece|°c/,'Isıl geçmiş','Proses','Gerçek süre ve sıcaklığın referanstan sapması','Aynı partinin işlem öncesi ve sonrası analitik ölçümlerini karşılaştır. Kayıtlı süre ve ürün sıcaklığını referansla incele.','Sensör ve kayıt doğrulamasını kalite planına ekle. Güvenlik parametresini değiştirme.'],
  ['baseline',/$^/,'Ölçüm tekrarı','Ölçüm','Örnekleme veya yöntem farkı','Aynı partiden bağımsız tekrar ve kabul edilmiş referans al. Cihazı, yöntemi, sıcaklığı ve birimi eşleştir.','Referans, lot ve yöntem kimliklerini kaydet.']
 ];
 function diagnose(text){
  const q=normalize(text);
  const hold=/kontamin|bulas|alerjen|yabanci (madde|cisim)|metal parca|cam (parca|kir)|kuf|bozul|sismis|ambalaj sis|patojen|mikrob|zehirlen|salmonel|listeri|e[ .-]?coli|toksin|kritik limit|ccp sap|guvensiz|guvenlik suphe|kkp sap|kritik ph sap|geri cagirma|yasakli (madde|girdi)|mevzuata aykiri|yasal (limit|sinir).{0,20}(asildi|ust|as[aı]|gecti)|pestisit|agir metal|ta(g|k)sis|aflatoksin|kontamine|kirlilik suphe/.test(q);
  const batch=!hold&&/(parti|lot|urun).{0,24}(kurtar|duzeltme|spesifikasyon disi|standart disi)|spesifikasyon disi.{0,28}(parti|lot|urun)|uygunsuz parti|otomatik pacal/.test(q);
  const matched=rules.filter(([id,re])=>id!=='baseline'&&re.test(q));
  const causes=hold?[]:[...matched,rules.at(-1)].map(([id,,name,branch,reason,trial,action])=>({id,name,branch,reason,trial,action}));
  return {hold,batch,causes,needsDetail:!matched.length,notice:hold?'Partiyi izole et ve kalite sorumlusuna bildir. Serbest bırakma, tadım, paçal veya yeniden işleme önerisi durduruldu.':'Olası nedenler gözlenen belirtilere göre sıralandı. Referans ve ölçüm ile doğrula.'};
 }
 function score(values){
  if(!Array.isArray(values)||values.length!==3||values.some(v=>!/^(10|[1-9])$/.test(String(v))||!['number','string'].includes(typeof v)))throw Error('Üç puanı da 1–10 arasında tam sayı olarak girin.');
  return values.reduce((x,v)=>x*Number(v),1);
 }
 function numberList(s){
  const fields=String(s).trim().split(/[;\s]+/);
  if(fields.length>500||fields.some(x=>!/^[-+]?\d{1,9}(?:[.,]\d{1,9})?$/.test(x)))throw Error('Her ölçümü sayı olarak girin. Ölçümleri boşlukla ayırın.');
  return fields.map(x=>Number(x.replace(',','.')));
 }
 // Individuals chart with moving ranges of two. Assess new observations against a separate baseline.
 function chart(reference,observations){
  const ref=numberList(reference),sample=numberList(observations);
  if(ref.length<20)throw Error('Bu ön kontrol için en az 20 geçmiş ölçüm girin.');
  const mean=ref.reduce((a,b)=>a+b,0)/ref.length;
  const mr=ref.slice(1).reduce((v,x,k)=>v+Math.abs(x-ref[k]),0)/(ref.length-1);
  if(!mr)throw Error('Referans sabit. Ölçüm çözünürlüğünü ve geçmişi inceleyin.');
  const delta=3*mr/1.128,low=mean-delta,high=mean+delta;
  const outside=x=>x<low||x>high;
  return {low,mean,high,mr,referenceSize:ref.length,baselineWarning:ref.some(outside),sample,flags:sample.flatMap((x,i)=>outside(x)?[i+1]:[])};
 }
 function plan(i){
  if(i.target==='extraction')return 'Aynı hammadde lotunda iki ekstraksiyon yolunu eş kuru bazda karşılaştır. Toplam pigment geri kazanımı, çözücü ve su tüketimini raporla.';
  if(i.form==='powder_sd')return 'Taşıyıcı seçeneklerini aynı pigment girdisinde karşılaştır. Nem, geri kazanılan kuru madde ve normalize renk retansiyonunu ölç.';
  if(i.target==='seasoning')return 'Kör kodlu örnekleri eş uygulama dozunda kıyasla. Tat profili ve akışkanlığı ayrı puanla. Alerjen ve uygunluk kontrolünden sonra duyusal değerlendirme yap.';
  if(i.app==='mayonnaise'||i.emulsion)return 'Eş enerji ve aynı yağ oranında iki pilotu karşılaştır. Damlacık dağılımı, viskozite ve ayrılan tabaka oranını izle.';
  if(i.target==='sauce')return 'Aynı kuru madde ve test sıcaklığında akış, renk ve ayrılmayı referansla karşılaştır.';
  if(i.target==='glaze')return 'Kör yüzey ve kaplama pilotunu eş koşullarda karşılaştır. Parlaklık, yapışma ve kaplama homojenliğini kaydet.';
  if(i.phase==='water_solution')return 'Aynı pH ve ısıl geçmişte kör ve renkli örnekleri karşılaştır. Berraklık, ton ve tortuyu ölç. Ticari form ve renk gücü teyitsizken kesin doz verme.';
  return 'Referansa karşı tek faktörü değiştir. Ticari form, hedef faz ve ölçüm yöntemini sabitle. Uygulama koşullarında renk ve fiziksel kararlılığı izle.';
 }
 function ideas(engine,d,failed=()=>false){
  const i=d.brief.intent,shown=new Set(),options=[],excluded=[];
  if(i.conflict)return {options,excluded:['Faz şartları çelişiyor. Sürekli fazı belirtin.'],trial:plan(i)};
  for(const a of engine.rankedOptions(d)){
   const f=a.f;
   if(!f||d.report.formulations[a.index]!==f)continue;
   const key=normalize(f.title);
   if(shown.has(key))continue;
   if(!a.selectable||!f.balanced||!f.complete||failed(f)){
    excluded.push(f.title+' · '+(!a.selectable?a.why:!f.balanced||!f.complete?'Bileşim doğrulanamadı':'Geçmişte başarısız deneme'));continue;
   }
   shown.add(key);options.push({index:a.index,title:f.title,reason:a.why||f.reason,status:a.status,risk:f.critical||f.disadvantages||f.risks});
  }
  return {options:options.slice(0,4),excluded,trial:plan(i)};
 }
 function screen({out,body,engine,report,make,button,collapse,onSelect,failed,current,batchChoices=[]}){
  const panel=make('section',null,'expertStage rdAdvice'),check=diagnose(body.question);
  panel.setAttribute('aria-label','Yerel teknik inceleme');
  const head=body.aim==='problem'||check.hold?'Sorun incelemesi':'Ürün fikirleri';
  panel.append(make('small','YEREL ANALİZ · MODEL ÇAĞRISI YOK'),make('h3',head));
  if(check.hold){
   const text=make('p',check.notice,'rdHold');text.setAttribute('role','alert');
   panel.append(text,make('p','Olayı, etkilenen lotları ve ölçüm kanıtlarını tesisin uygunsuzluk kaydına ekleyin.'));
  }else if(body.aim==='problem'){
   panel.append(make('p',check.batch?'Önce partiyi ayırın. Güvenlik veya yasal uygunluk belirsizse kalite birimine bildirin.':check.needsDetail?'Belirti anlaşılmadı. Ne değişti, hangi aşamada ve hangi ölçüme göre?':check.notice));
   let first=true;
   for(const c of check.causes){
    const block=collapse(panel,c.name+' · '+c.branch,part=>{
     for(const [title,text] of [['Hipotez',c.reason],['Karşılaştırma deneyi',c.trial],['Doğrulanırsa',c.action]])part.append(make('strong',title),make('p',text));
    });
    block.open=first;first=false;
   }
   if(check.batch){
    panel.append(make('strong','Parti düzeltme · yalnız bu cihazda'));
    if(batchChoices.length){
     const choices=make('select');choices.setAttribute('aria-label','İncelenecek aktif reçete');
     for(const [i,item] of batchChoices.entries())choices.add(new Option(item.title,i));
     panel.append(make('p','Partinin bağlı olduğu reçeteyi seçin. Analitik koşulları ve kalite kaydını birlikte denetleyin.'),choices,
      button('Seçilen reçetede parti incele',()=>batchChoices[choices.selectedIndex]?.open()));
    }else panel.append(make('p','Çalışmayı açıp reçete kartından Parti düzeltme seçin. Önce ürün ve parti kimliğini doğrulayın.'));
   }
   workshop(panel,check.causes,{make,button,collapse});
  }else{
   const {options,excluded,trial}=ideas(engine,report,failed);
   const targets=report.brief.intent.requested||{};
   const known=[['batchKg','kg'],['ph','pH'],['temp','°C'],['seconds','sn']].filter(([k])=>Number.isFinite(targets[k])).map(([k,u])=>k==='ph'?'pH '+targets[k].toLocaleString('tr-TR'):targets[k].toLocaleString('tr-TR')+' '+u);
   if(known.length)panel.append(make('strong',known.join(' · ')));
   root.MaterialPanel?.heading(panel,report,{details:true});
   panel.append(make('p',trial));
   if(!options.length)panel.append(make('p','Seçilebilir bir pilot bulunamadı. Matris, ticari form ve fazı netleştirin. Kesin reçete oluşturulmadı.'));
   root.ChemFeasibility?.mount(panel,options.map(o=>({d:report,f:report.report.formulations[o.index]})),current,
    {kg:targets.batchKg,market:report.market,category:report.marketCategory});
   for(const [index,o] of options.entries()){
    const item=make('article',null,'rdIdeaItem');
    item.append(make('small',o.status),make('h4',o.title),make('p',o.reason));
    const risk=Array.isArray(o.risk)?o.risk[0]:o.risk;
    if(risk)item.append(make('p',risk,'muted'));
    item.append(button('Pilot '+(index+1)+' taslağını aç',()=>onSelect(o.index,trial)));
    panel.append(item);
   }
   if(excluded.length)collapse(panel,'Dışlanan seçenekler · '+excluded.length,part=>excluded.forEach(x=>part.append(make('p',x))));
  }
  out.replaceChildren(panel);panel.scrollIntoView({block:'nearest'});
 }
 function workshop(panel,causes,{make,button,collapse}){
  const field=(holder,title,tag='input')=>{
   const l=make('label',title),input=make(tag);input.maxLength=tag==='textarea'?4000:260;
   l.append(input);holder.append(l);return input;
  };
  collapse(panel,'Kök neden ve risk defteri',holder=>{
   holder.append(make('p','Balık kılçığı için nedenleri sınıflandır. Kanıt bittiğinde dur. Bu oturumdaki notları tarayıcı kendiliğinden kaydetmez.'));
   const l=make('label','İncelenen belirti'),select=make('select');
   for(const c of causes)select.add(new Option(c.name,c.id));
   l.append(select);holder.append(l);
   const branches=['Malzeme','Ekipman','Yöntem','Ölçüm','Ortam','İnsan'];
   const map=branches.map(x=>field(holder,x));
   const why=Array.from({length:5},(_,i)=>field(holder,(i+1)+'. neden ve dayanak'));
   const evidence=field(holder,'Ayırt edici deney ve ölçüm sonucu','textarea');
   const next=field(holder,'Düzeltici faaliyet, sorumlu ve yeniden kontrol tarihi');
   holder.append(make('h4','FMEA öncelik puanı'),make('p','1 düşük, 10 yüksek risk. Tespit zorluğunda 10 en zor. Kritik güvenlik bulguları için puanı beklemeyin.'));
   const ratings=['Şiddet','Oluşma olasılığı','Tespit zorluğu'].map(x=>{
    const input=field(holder,x);input.type='number';input.min=1;input.max=10;return input;
   });
   const result=make('p');result.setAttribute('role','status');
   const calculate=()=>{
    try{
     const n=score(ratings.map(x=>x.value));
     result.textContent='Risk öncelik sayısı '+n+' / 1000 · Üç puanın çarpımı. Üretim onayı vermez.';return n;
    }catch(e){result.textContent=e.message;return null}
   };
   for(const r of ratings)r.oninput=()=>{result.textContent=''};
   holder.append(button('Önceliği hesapla',calculate),result);
   holder.append(button('İncelemeyi JSON indir',()=>{
    const n=ratings.some(r=>r.value)?calculate():null;
    if(n===null&&ratings.some(r=>r.value))return;
    const data={v:1,type:'quality-investigation',status:'unconfirmed',createdAt:new Date().toISOString(),
     hypothesis:causes.find(c=>c.id===select.value),branches:Object.fromEntries(branches.map((s,i)=>[s,map[i].value])),
     why:why.map(x=>x.value),evidence:evidence.value,action:next.value,
     risk:n?{severity:+ratings[0].value,occurrence:+ratings[1].value,detection:+ratings[2].value,rpn:n}:null};
    const a=make('a'),url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
    a.href=url;a.download='inceleme-taslagi.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
   }),make('p','Dosya şifrelenmez. Yalnız güvenli cihazda saklayın.','muted'));
  });
  collapse(panel,'Proses sapması · bireysel kontrol grafiği',holder=>{
   holder.append(make('p','Tek değişken, aynı birim ve yöntem. Zaman sırasıyla, arada boşluk bırakarak girin. Virgül ondalık ayracıdır.'));
   const reference=field(holder,'Kararlı geçmiş seri · en az 20 değer','textarea'),observations=field(holder,'Yeni ölçümler','textarea');
   const result=make('div');result.setAttribute('role','status');
   reference.oninput=observations.oninput=()=>result.replaceChildren();
   holder.append(button('Sapmaları incele',()=>{
    try{
     const c=chart(reference.value,observations.value),fmt=n=>n.toLocaleString('tr-TR',{maximumSignificantDigits:7});
     const title=c.baselineWarning?'Geçmiş seride sınır ihlali var. Önce referansı inceleyin.':c.flags.length?'Sınır dışı ölçüm sıraları '+c.flags.join(', '):'Yeni seride bireysel sınır aşımı gözlenmedi.';
     result.replaceChildren(make('strong',title),make('p','Alt '+fmt(c.low)+' · Ortalama '+fmt(c.mean)+' · Üst '+fmt(c.high)));
     const canvas=make('canvas');canvas.width=760;canvas.height=230;canvas.style.width='100%';canvas.setAttribute('aria-label','Yeni ölçümler ve referans sınırları');
     const ctx=canvas.getContext('2d'),lo=Math.min(c.low,...c.sample),hi=Math.max(c.high,...c.sample);
     const y=v=>210-190*(v-lo)/(hi-lo),x=i=>c.sample.length===1?380:16+728*i/(c.sample.length-1);
     ctx.fillStyle='#fff';ctx.fillRect(0,0,760,230);
     for(const value of [c.low,c.high,c.mean]){
      ctx.fillStyle=value===c.mean?'#87969a':'#cc7045';ctx.fillRect(0,y(value),760,2);
     }
     ctx.beginPath();ctx.strokeStyle='#04796c';ctx.lineWidth=3;
     c.sample.forEach((v,i)=>ctx.lineTo(x(i),y(v)));ctx.stroke();
     c.sample.forEach((v,i)=>{ctx.fillStyle=c.flags.includes(i+1)?'#b23824':'#04796c';ctx.beginPath();ctx.arc(x(i),y(v),5,0,Math.PI*2);ctx.fill()});
     result.append(canvas,make('p','Referans ortalaması ± 3 × ortalama hareketli aralık / 1,128. Bunlar proses izleme sınırlarıdır. Ürün spesifikasyonu ayrıca değerlendirilir.'));
    }catch(e){result.textContent=e.message}
   }),result);
   const ref=make('a','NIST · Bireysel kontrol grafiği yöntemi');ref.href='https://www.itl.nist.gov/div898/handbook/pmc/section3/pmc322.htm';ref.target='_blank';ref.rel='noopener noreferrer';holder.append(ref);
  });
 }
 const api={diagnose,ideas,score,chart,plan,screen};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ChemAdviser=api;
})(globalThis);
