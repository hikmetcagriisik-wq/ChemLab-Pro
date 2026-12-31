'use strict';
/* Günlük sektör bülteni. Sınıflandırma ve öneriler sabit kurallardır.
   Model çağrısı yoktur. Haber başlığı kanıt sayılmaz, yalnız inceleme konusu açar. */
(function(root){
 // Constants only. These phrases are everything that a topic scan sends out.
 const topics=[
  {id:'colour',label:'Renklendirici ve boyayan gıda',news:'("natural food color" OR "natural food colour" OR "food coloring" OR "gıda renklendirici")',fda:'reason_for_recall:(color OR dye OR "yellow 5" OR "red 40")',register:'"color additive"',
   words:/colou?r|\bdyes?\b|pigment|\be1\d\d|anthocyan|caroten|curcum|spirulina|titanium/,idea:'Berrak içecek için doğal renklendirici alternatifleri'},
  {id:'spice',label:'Baharat ve çeşni',news:'("spice blend" OR "seasoning blend" OR "spices market" OR "baharat ihracat")',fda:'product_description:(spice OR seasoning OR paprika OR turmeric OR cinnamon)',register:'spices lead',
   words:/spice|season|paprika|turmeric|curcum|peppercorn|black pepper|chilli|cinnamon|\bherbs?\b|oregano|cumin|aflatoxin/,idea:'Kuru Cajun çeşnisi'},
  {id:'sauce',label:'Sos ve emülsiyon',news:'("sauce manufacturer" OR "mayonnaise" OR "ketchup" OR "food emulsifier")',fda:'product_description:(sauce OR mayonnaise OR ketchup OR dressing)',register:'"food additive" emulsifier',
   words:/\bsauces?\b|mayonn|ketchup|dressing|emuls|mustard|\bdips?\b/,idea:'Mayonez tipi sos'},
  {id:'drink',label:'İçecek ve içecek tozu',news:'("beverage launch" OR "functional beverage" OR "powdered drink" OR "içecek yatırım")',fda:'product_description:(beverage OR drink OR juice OR powder)',register:'beverage "color additive"',
   words:/beverage|\bdrinks?\b|juice|\bsoda\b|smoothie|cordial/,idea:'Berrak mor içecek için antosiyanin'},
  {id:'label',label:'Alerjen, etiket ve kontaminant',news:'("undeclared allergen" OR "food fraud" OR "food adulteration" OR "gıda taklit tağşiş")',fda:'reason_for_recall:(undeclared OR allergen OR lead OR salmonella)',register:'food labeling allergen',
   words:/allerg|undeclared|\blabel|contamin|\blead\b|metal|salmonella|listeria|residue|fraud|adulter/,idea:'E kodsuz sarı renklendirici'},
  {id:'supply',label:'Hammadde, fiyat ve tedarik',news:'("ingredient prices" OR "food ingredients acquisition" OR "crop shortage" OR "spray drying plant" OR "gıda hammadde fiyat")',fda:'product_description:(extract OR concentrate OR ingredient)',register:'"food ingredient" import',
   words:/\bprices?\b|supply|harvest|\bcrops?\b|\bimports?\b|tariff|shortage|\bextracts?\b|concentrate/,idea:'Siyah havuç ve kırmızı lahana ile renklendirici alternatifleri'}
 ];
 const kinds={
  safety:['Gıda güvenliği','Aynı hammadde, lot veya tehlike sizde var mı? Giriş kontrol planını ve son analiz tarihini karşılaştırın.'],
  law:['Mevzuat','Belgenin resmî metnini, yürürlük tarihini ve ürün kategorinizi doğrulayın. Uygunluk doğrulanmadan etiket değiştirmeyin.'],
  rival:['Rakip ve ortaklık','Hedef müşteri, ürün formu ve iddia farkını tek sayfada karşılaştırın. İddiayı bağımsız kaynakla teyit edin.'],
  launch:['Yeni ürün ve talep','Aynı ihtiyaca farklı matris veya formla yanıt veren bir pilot fikri yazın. Önce müşteri ölçütünü sorun.'],
  supply:['Fiyat ve tedarik','İki tedarikçiden aynı renk gücü bazında teklif alın. Bir ikameyi küçük pilotta deneyin.'],
  science:['Teknoloji ve bilim','Yöntemin matrisini ve ölçeğini kontrol edin. Tek değişkenli bir karşılaştırma deneyi planlayın.'],
  other:['Diğer','Kaynağı okuyun. İşinizle ilgisi yoksa bülten dışında bırakın.']
 };
 const rules=[['safety',/recall|undeclared|salmonella|listeria|allergen|contaminat|\blead (?:level|contamin|in\b)|aflatoxin|toxin|geri çağ|taklit|tağşiş|foreign (?:body|matter)|outbreak|warning/],
  ['law',/regulation|final rule|proposed rule|petition|\bban(?:s|ned)?\b|approv|authori[sz]|directive|labell?ing|yönetmelik|mevzuat|tebliğ|yasak/],
  ['supply',/price|shortage|harvest|crop|tariff|supply|\bimports?\b|\bexports?\b|fiyat|hasat|ihracat|ithalat|tedarik/],
  ['rival',/acqui|merger|invest|(?:new|processing|production) plant\b(?!-)|facility|expansion|partnership|opens|capacity|satın al|yatırım|tesis|ortaklık/],
  ['launch',/launch|unveil|introduc|new (?:product|range|line)|trend|demand|market (?:size|growth)|lansman|yeni ürün|pazar/],
  ['science',/study|research|extract|encapsul|ferment|stabil|technolog|spray|patent|araştırma|teknoloji/]];
 const day=86400000,key='chemlab.sector.v1',fold=s=>String(s||'').toLocaleLowerCase('tr').normalize('NFC');
 // A plain company name. Search operators, quotes, addresses and numbers-only text are refused.
 function company(v){
  if(typeof v!=='string')return '';
  const s=v.normalize('NFC').replace(/\s+/g,' ').trim();
  return s.length>=3&&s.length<=60&&/^[\p{L}\d][\p{L}\d .&'’-]*$/u.test(s)&&/\p{L}{2}/u.test(s)&&!/\b(?:OR|AND|NOT)\b/.test(s)&&!/\d{6}/.test(s)?s:'';
 }
 function kindOf(x){
  if(x.source==='fda'||x.source==='fsa')return 'safety';
  if(x.source==='register')return 'law';
  const t=fold(x.title+' '+(x.note||''));
  return rules.find(([,re])=>re.test(t))?.[0]||'other';
 }
 function clean(x){
  if(!x||typeof x!=='object'||!['fda','fsa','register','efsa','news'].includes(x.source))return null;
  const s=(v,n)=>typeof v==='string'?v.replace(/\s+/g,' ').trim().slice(0,n):'';
  const title=s(x.title,260),url=s(x.url,900);
  if(!title||!/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(?:[/?]|$)/i.test(url)||!/^\d{4}-\d{2}-\d{2}$/.test(x.date))return null;
  return {source:x.source,title,url,date:x.date,...(s(x.note,320)?{note:s(x.note,320)}:{}),...(['1','2','3'].includes(x.level)?{level:x.level}:{}),
   ...(s(x.site,80)?{site:s(x.site,80)}:{}),...(x.company===true?{company:true}:{})};
 }
 // Fixed, explainable order. This is a reading priority, not a truth or risk score.
 function priority(x,now){
  const age=Math.max(0,(now-Date.parse(x.date))/day),kind=kindOf(x);
  return ({safety:40,law:36,rival:24,supply:22,launch:20,science:18,other:0})[kind]+(x.level==='1'?20:x.level==='2'?8:0)+(x.company?18:0)+(x.source==='news'?0:8)-Math.min(30,age);
 }
 const same=s=>fold(s).replace(/[^\p{L}\d]+/gu,' ').trim().slice(0,90);
 function merge(prior,rows,now){
  const old=new Map(),out=[],titles=new Set();
  for(const r of Array.isArray(prior?.rows)?prior.rows.slice(0,120):[]){const x=clean(r);if(x)old.set(x.url,{...x,seen:Number.isSafeInteger(r.seen)?r.seen:now})}
  const fresh=new Set();
  for(const r of Array.isArray(rows)?rows.slice(0,120):[]){
   const x=clean(r);if(!x)continue;
   if(!old.has(x.url))fresh.add(x.url);
   old.set(x.url,{...x,...(old.get(x.url)?.company?{company:true}:{}),seen:old.get(x.url)?.seen??now});
  }
  for(const x of [...old.values()].sort((a,b)=>priority(b,now)-priority(a,now)||b.date.localeCompare(a.date))){
   const t=same(x.title);if(titles.has(t)||now-Date.parse(x.date)>400*day)continue;
   titles.add(t);out.push(x);if(out.length===120)break;
  }
  return {at:now,first:!prior?.at,rows:out,fresh:out.filter(x=>fresh.has(x.url)).map(x=>x.url)};
 }
 // The daily page: a few items, what to check and the next step of the open project.
 function brief(entry,{now=Date.now(),project=null}={}){
  const rows=(entry?.rows||[]).map(clean).filter(Boolean),fresh=new Set(entry?.fresh||[]);
  const ranked=rows.map(x=>({...x,kind:kindOf(x),isNew:!entry.first&&fresh.has(x.url)})).sort((a,b)=>Number(b.isNew)-Number(a.isNew)||priority(b,now)-priority(a,now));
  const top=[],used=new Map();
  for(const x of ranked){if(x.kind==='other'||(used.get(x.kind)||0)>=2)continue;used.set(x.kind,(used.get(x.kind)||0)+1);top.push(x);if(top.length===6)break}
  const tasks=[];
  if(project)tasks.push(project);
  for(const x of top){const t=kinds[x.kind][1];if(tasks.length<3&&!tasks.includes(t))tasks.push(t)}
  const counts=Object.keys(kinds).map(k=>[k,ranked.filter(x=>x.kind===k).length]).filter(([,n])=>n);
  return {top,tasks,counts,total:rows.length,fresh:ranked.filter(x=>x.isNew).length};
 }
 const due=(entry,now)=>{if(!Number.isSafeInteger(entry?.at))return true;const a=new Date(entry.at),b=new Date(now);return a.toDateString()!==b.toDateString()&&now>entry.at};
 function toText(topic,entry,b){
  return ['ChemLab Pro · Günlük sektör bülteni',topic.label+' · '+new Date(entry.at).toLocaleString('tr-TR'),'',
   'Bugünkü işler',...b.tasks.map((x,i)=>(i+1)+'. '+x),'','Öne çıkan kayıtlar',
   ...b.top.map(x=>'- '+x.date+' · '+kinds[x.kind][0]+' · '+x.title+' · '+x.url),'',
   'Kaynak durumu',...(entry.sources||[]).map(s=>'- '+s.label+' · '+(states[s.state]||'bilinmiyor')+' · '+s.records+' kayıt'),'',
   'Başlıklar doğrulanmış bulgu değildir. Mevzuat ve güvenlik kararından önce resmî metni okuyun.'].join('\n');
 }
 const states={ok:'okundu',quota:'kota doldu',unavailable:'erişilemedi'};

 function mount(parent,{make,button,collapse,apply,agenda=()=>null}){
  const read=()=>{try{const d=JSON.parse(localStorage.getItem(key)||'{}');return d?.v===1?{v:1,entries:d.entries&&typeof d.entries==='object'&&!Array.isArray(d.entries)?d.entries:{},companies:(Array.isArray(d.companies)?d.companies:[]).map(company).filter(Boolean).slice(0,6),daily:d.daily===true,topic:d.topic}:{v:1,entries:{},companies:[],daily:false}}catch{return {v:1,entries:{},companies:[],daily:false}}};
  const write=fn=>{const d=read();fn(d);localStorage.setItem(key,JSON.stringify(d));return d};
  const token=()=>root.StudioJobs?.token();
  let active=null,start=()=>{};
  const wrapper=collapse(parent,'Sektör nöbeti · günlük bülten ve rakip takibi',host=>{
   const saved=read(),label=make('label','İzlenen alan'),select=make('select');
   for(const t of topics)select.add(new Option(t.label,t.id));
   if(topics.some(t=>t.id===saved.topic))select.value=saved.topic;
   label.append(select);
   const state=make('p'),out=make('div');state.setAttribute('role','status');
   const firms=make('div',null,'sectorFirms');
   const field=make('label','İzlenecek firma'),name=make('input');name.type='text';name.maxLength=60;name.autocomplete='off';name.placeholder='Kamuya açık ticari unvan';field.append(name);
   const list=make('ul');
   const drawFirms=()=>{
    list.replaceChildren();
    for(const c of read().companies){
     const li=make('li',c+' ');
     const x=button('Kaldır',()=>{write(d=>{d.companies=d.companies.filter(y=>y!==c)});drawFirms()});x.className='btn';x.setAttribute('aria-label',c+' takibini kaldır');
     const news=make('a','Haberlerde ara ↗');news.href='https://news.google.com/search?hl=tr&gl=TR&ceid=TR:tr&q='+encodeURIComponent('"'+c+'"');news.target='_blank';news.rel='noopener noreferrer';news.setAttribute('aria-label',c+' haberlerini Google Haberler’de aç');
     li.append(news,document.createTextNode(' '),x);list.append(li);
    }
    if(!list.childElementCount)list.append(make('li','Henüz firma eklenmedi.'));
   };
   const addFirm=button('Takibe ekle',()=>{
    const c=company(name.value),d=read();
    if(!c){state.textContent='3 ile 60 karakter arasında düz bir firma adı yazın.';return}
    if(d.companies.some(x=>fold(x)===fold(c))){state.textContent='Bu firma zaten listede.';return}
    if(d.companies.length>=6){state.textContent='En fazla altı firma izlenir. Önce birini kaldırın.';return}
    if(!confirm('“'+c+'” adı her taramada GDELT açık haber dizinine ve openFDA geri çağırma kayıtlarına gönderilecek. Yalnız kamuya açık rakip veya üretici adı ekleyin. Müşteri, tedarikçi ya da proje adı eklemeyin. Onaylıyor musunuz?'))return;
    try{write(x=>{x.companies=[...x.companies,c]});name.value='';drawFirms();state.textContent=c+' takibe alındı. Sonraki taramada aranır.'}catch{state.textContent='Firma kaydedilemedi. Cihaz alanını kontrol edin.'}
   });addFirm.className='btn';
   firms.append(make('strong','Rakip takibi'),field,addFirm,list);
   const daily=make('label',null,'sectorDaily'),check=make('input');check.type='checkbox';check.checked=saved.daily;daily.append(check,make('span','Uygulamayı açtığımda günde bir kez hazırla'));
   const topic=()=>topics.find(t=>t.id===select.value);
   const draw=()=>{
    out.replaceChildren();
    const entry=read().entries[select.value];if(!entry?.at)return;
    const b=brief(entry,{project:agenda()}),box=make('section',null,'sectorBrief');box.setAttribute('aria-label','Günlük sektör bülteni');
    box.append(make('h3','Bugünün bülteni'),make('p',new Date(entry.at).toLocaleString('tr-TR')+' · '+b.total+' kayıt · '+(entry.first?'ilk tarama':b.fresh+' yeni')));
    if(b.tasks.length){box.append(make('strong','Bugün yapılacaklar'));const ol=make('ol');for(const t of b.tasks)ol.append(make('li',t));box.append(ol)}
    const item=(host,x)=>{
     const a=make('article',null,'sectorItem');a.dataset.kind=x.kind;
     const h=make('p'),l=make('a',x.title);l.href=x.url;l.target='_blank';l.rel='noopener noreferrer';h.append(l);
     a.append(make('small',(x.isNew?'Yeni · ':'')+kinds[x.kind][0]+(x.level?' · FDA sınıf '+x.level:'')+(x.company?' · izlenen firma':'')+' · '+x.date.split('-').reverse().join('.')+' · '+(x.site||{fda:'openFDA',fsa:'FSA',register:'Federal Register',efsa:'EFSA',news:'Haber'}[x.source])),h);
     if(x.note)a.append(make('p',x.note,'muted'));
     a.append(make('p','Kontrol · '+kinds[x.kind][1]));host.append(a);
    };
    for(const x of b.top)item(box,x);
    if(!b.top.length)box.append(make('p','Bu alanda öne çıkan kayıt bulunmadı. Aşağıdaki kaynak durumunu kontrol edin.'));
    const rest=(entry.rows||[]).map(clean).filter(Boolean).filter(x=>!b.top.some(y=>y.url===x.url));
    if(rest.length)collapse(box,'Diğer kayıtlar · '+rest.length,p=>rest.slice(0,60).forEach(x=>item(p,{...x,kind:kindOf(x)})));
    collapse(box,'Kaynak durumu',p=>{for(const s of Array.isArray(entry.sources)?entry.sources.slice(0,8):[])p.append(make('p',String(s.label)+' · '+(states[s.state]||'bilinmiyor')+' · '+Number(s.records||0)+' konu kaydı'));
     p.append(make('p','Sıfır kayıt, kaynağın okunduğunu fakat bu konuda yeni bir kayıt bulunmadığını gösterir.'),make('p','Türkiye ve AB için ayrıca açın. Bu sayfalar otomatik okunmaz.'));
     for(const [t,u] of [['Tarım ve Orman Bakanlığı · Gıda','https://www.tarimorman.gov.tr/Konular/Gida-Ve-Yem-Hizmetleri'],['RASFF bildirimleri','https://webgate.ec.europa.eu/rasff-window/screen/search'],['EUR-Lex 1333/2008','https://eur-lex.europa.eu/eli/reg/2008/1333/oj/eng']]){const l=make('a',t+' ↗');l.href=u;l.target='_blank';l.rel='noopener noreferrer';const q=make('p');q.append(l);p.append(q)}});
    const bar=make('div',null,'rdToolLinks');
    const idea=button('Bu alandan ürün fikri geliştir',()=>{
     if(confirm('Yeni talep alanına “'+topic().idea+'” yazılsın mı? Haber başlıkları aktarılmaz. Kayıtlı reçete ve ölçümler korunur.'))apply(topic().idea);
    });
    const save=button('Bülteni indir (.txt)',()=>{
     const a=make('a'),url=URL.createObjectURL(new Blob([toText(topic(),entry,b)],{type:'text/plain;charset=utf-8'}));a.href=url;a.download='ChemLab-Sektor-Bulteni-'+new Date(entry.at).toISOString().slice(0,10)+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    });
    for(const x of [idea,save]){x.className='btn';bar.append(x)}
    box.append(make('p','Başlıklar doğrulanmış bulgu değildir. Karardan önce kaynağı okuyun. Sıralama okuma önceliğidir.','muted'),bar);out.append(box);
   };
   async function scan(automatic){
    if(active)return;
    const auth=token(),id=select.value;
    if(!auth){if(!automatic)state.textContent='AI ayarlarında ChemLab erişim anahtarını girin. Kayıtlı bülten açık.';return}
    if(!navigator.onLine){if(!automatic)state.textContent='Çevrimdışı. Kayıtlı bülten açık.';return}
    const task=active=new AbortController(),timer=setTimeout(()=>task.abort(),50000);
    scanBtn.disabled=select.disabled=true;state.textContent='Açık kaynaklar taranıyor…';
    const run=async()=>{
     if(automatic&&!due(read().entries[id],Date.now())){draw();state.textContent='';return}
     const companies=read().companies;
     const r=await fetch('/api/sector',{method:'POST',redirect:'error',cache:'no-store',signal:task.signal,headers:{Authorization:'Bearer '+auth,'Content-Type':'application/json'},body:JSON.stringify({topic:id,companies})});
     if(!r.ok)throw Object.assign(Error(),{status:r.status});
     const d=await r.json();
     if(!d?.ok||d.topic!==id||!Array.isArray(d.rows)||auth!==token()||active!==task)throw Error();
     const open=(d.sources||[]).filter(s=>s.state==='ok').length;
     if(!open)throw Object.assign(Error(),{status:503});
     write(x=>{x.topic=id;x.entries[id]={...merge(x.entries[id],d.rows,Date.now()),sources:d.sources.slice(0,8).map(s=>({label:String(s.label).slice(0,60),state:String(s.state),records:Number(s.records)||0}))}});
     draw();state.textContent=open===d.sources.length?'Bülten hazır. Model çağrısı yapılmadı.':'Bülten kısmi. '+(d.sources.length-open)+' kaynak okunamadı.';
    };
    try{if(navigator.locks)await navigator.locks.request('chemlab-sector',{signal:task.signal},run);else await run()}
    catch(e){if(active===task)state.textContent=({401:'ChemLab erişimi reddedildi.',403:'Bu oturumda dış kaynak taraması kapalı.',422:'Konu veya firma adı reddedildi.',429:'Arama kotası doldu.',503:'Hiçbir kaynak okunamadı.'})[e.status]||'Tarama tamamlanamadı.';state.textContent+=' Önceki bülten korundu. Otomatik tekrar yapılmadı.'}
    finally{clearTimeout(timer);if(active===task)active=null;scanBtn.disabled=select.disabled=false}
   }
   const scanBtn=button('Bugünün bültenini hazırla',()=>scan(false));
   select.onchange=()=>{state.textContent='';try{write(d=>{d.topic=select.value})}catch{}draw()};
   check.onchange=()=>{try{write(d=>{d.daily=check.checked});state.textContent=check.checked?'Açılışta günde bir tarama yapılır. Uygulama kapalıyken çalışmaz.':'Günlük hazırlık kapatıldı.'}catch{check.checked=!check.checked;state.textContent='Tercih kaydedilemedi.'}};
   const wipe=button('Bülten kayıtlarını temizle',()=>{if(active||!confirm('Bu cihazdaki bülten kayıtları silinsin mi? Firma listesi korunur.'))return;try{write(d=>{d.entries={}});draw();state.textContent='Bülten kayıtları temizlendi.'}catch{state.textContent='Kayıtlar silinemedi.'}});wipe.className='btn';
   host.append(make('p','Resmî geri çağırma, uyarı ve mevzuat kayıtları ile açık haber dizini taranır. Yalnız sabit konu ve onayladığınız firma adları gönderilir. Reçete ve talep gönderilmez. Model çağrısı ve ücret yok.'),
    label,scanBtn,daily,state,out,collapse(host,'Rakip ve firma listesi',p=>p.append(firms)),wipe);
   drawFirms();draw();
   start=()=>{if(read().daily&&!document.hidden&&due(read().entries[select.value],Date.now()))void scan(true)};
  });
  wrapper.classList.add('rdSector');
  return {start:()=>start()};
 }
 const api={topics,kinds,company,kindOf,clean,priority,merge,brief,due,toText,mount};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.SectorBrief=api;
})(globalThis);
