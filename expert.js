'use strict';
const {topics}=require('./technical-context');
const Pilot=require('./public/pilot');
const {checkTexts}=require('./public/archive-local');
// Fixed public vocabulary. No original question, customer identifiers, prices or private recipe rows reach providers.
const EXTRA=[
 ['glucose',/\bglikoz\b|\bglucose\b|glikoz şurubu/],['fructose',/fruktoz|fructose/],['sucrose',/sakkaroz|sukroz|sucrose/],
 ['starch',/nişasta|starch/],['OSA starch',/\bosa\b/],['glycerin',/gliserin|glycerin/],['propylene glycol',/propilen glikol|propylene glycol|\bmpg\b/],
 ['ethanol',/etanol|ethanol/],['water',/\bsu\b|water|aqueous/],['sunflower oil',/ayçiçek|sunflower/],
 ['sodium hydroxide',/sodyum hidroksit|naoh/],['potassium hydroxide',/potasyum hidroksit|koh/],['citrate buffer',/sitrat|citrate/],
 ['potassium sorbate',/sorbat|sorbate/],['sodium benzoate',/benzoat|benzoate/],['carrot root',/havuç kök|carrot root/],
 ['red cabbage',/kırmızı lahana|red cabbage/],['purple sweet potato',/mor tatlı patates|purple sweet potato/],['hibiscus',/hibiskus|hibiscus/],
 ['grape',/üzüm|grape/],['red radish',/kırmızı turp|red radish/],['lemon',/limon|lemon/],['orange fruit',/portakal|orange fruit/],
 ['juice',/meyve suyu|juice/],['tea',/\bçay\b|\btea\b/],['yogurt',/yoğurt|yogurt/],['cheese',/peynir|cheese/],['chocolate',/çikolata|chocolate/],
 ['candy',/şekerleme|candy/],['bakery',/fırıncılık|bisküvi|kek|bakery/],['salt',/\btuz\b|\bsalt\b/],
 ['extraction',/ekstraksiyon|ekstrakte|extraction|ekstrakt/],['centrifugation',/santrifüj|centrifug/],['concentration',/konsantr|concentrat/],
 ['vacuum',/vakum|vacuum/],['mixing',/karıştır|mixing/],['particle size',/partikül|öğüt|particle/],['food-grade',/gıda sınıf|food.grade/],
 ['quality control',/kalite kontrol|\bqc\b/],['shelf life',/raf ömr|shelf.life/],['heat treatment',/ısıl işlem|ısıt|heat/],
 ['liquid',/sıvı|liquid/],['dry',/\bkuru\b|\bdry\b/],['fresh',/\btaze\b|\bfresh\b/],['polyphenols',/polifenol|polyphenol/],
 ['acidification',/asitle|acidif/],['fermentation',/ferment|mayala/],['microbiology',/mikrobiy|microbiol/],
 ['dose',/doz|dose/],['process',/proses|process|üretim/],['extraction yield',/verim|yield/],['Brix',/brix/],['viscosity',/viskoz|viscos/]
];
const techTerms=s=>[...new Set([...topics(String(s||'').slice(0,12000)),...EXTRA.filter(([,re])=>re.test(String(s||'').toLocaleLowerCase('tr'))).map(([x])=>x)])];
const numeric={ph:[0,14],temp:[-50,250],seconds:[0.001,864000],batchKg:[0.001,50000],rawKg:[0.01,50000],ratio:[0.1,100],cycles:[1,10],minutes:[1,1440],recoveryPct:[0,100],dosePct:[0,100],targetE1:[0.0001,100000]};
function safeNumber(v,min,max){return typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max?v:null;}
function prepare(body){
 const question=typeof body?.question==='string'?body.question.slice(0,4000):'';
 const k=body?.known&&typeof body.known==='object'?body.known:{};
 const terms=techTerms([question,body?.technicalContext,k.matrix,k.color,k.form,k.targetForm,k.phase,k.family].map(v=>typeof v==='string'?v.slice(0,4000):'').join(' '));
 const known={};
 for(const [n,[lo,hi]] of Object.entries(numeric)){const v=safeNumber(k[n],lo,hi);if(v!==null)known[n]=v;}
 // Only explicit numeric values from the request; never infer measured values.
 for(const [name,re,scale] of [['ph',/\bpH\s*[:=]?\s*(\d{1,2}(?:[.,]\d+)?)/i,1],['temp',/(\d{1,3}(?:[.,]\d+)?)\s*°\s*C/i,1],['seconds',/(\d+(?:[.,]\d+)?)\s*(?:sn|saniye|sec)\b/i,1],['minutes',/(\d+(?:[.,]\d+)?)\s*(?:dk|dakika|min)\b/i,1],['batchKg',/(?:parti|batch)\s*[:=]?\s*(\d+(?:[.,]\d+)?)\s*kg/i,1]]){
  const m=question.match(re);if(known[name]==null&&m){const v=safeNumber(Number(m[1].replace(',','.'))*scale,...numeric[name]);if(v!==null)known[name]=v;}
 }
 const hints={};
 if(Pilot.valid({targetForm:k.targetForm||'auto',matrix:k.matrix||'Diğer',phase:k.phase||'',family:k.family||'other',color:k.color||''})){
  for(const n of ['targetForm','matrix','phase','family','color'])if(k[n]&&!['auto','Diğer','other'].includes(k[n]))hints[n]=k[n];
 }
 if(['Belirsiz','Ekstrakt','Toz','Sıvı konsantre','Oleoresin'].includes(k.form)&&k.form!=='Belirsiz')hints.commercialForm=k.form;
 if(['water','ethanol_water','ethanol','oil','other'].includes(k.solvent))hints.solventSelection=k.solvent;
 if(['liquid','powder','standardized','coloring_food','ingredient'].includes(k.productForm))hints.extractionFormSelection=k.productForm;
 const extraction=body?.scope==='extraction'||hints.family==='extraction'||terms.includes('extraction');
 const basisKg=extraction?1:(known.batchKg??1);
 let archiveChecks=[];try{archiveChecks=checkTexts(body?.archiveChecks??[])}catch{}
 const charge=extraction&&known.rawKg!=null&&known.ratio!=null?{perCycleKg:Number((known.rawKg*known.ratio).toFixed(6)),totalKg:known.cycles!=null?Number((known.rawKg*known.ratio*known.cycles).toFixed(6)):null}:null;
 return {terms,known,hints,extraction,basisKg,basisSource:extraction||known.batchKg==null?'reference':'user',charge,archiveChecks};
}
const SCHEMA={title:'...',summary:'Kısa ve doğrudan yapılacak iş',recommendation:'Önerilen yol ve neden',parameters:[{name:'pH / sıcaklık / süre / faz / doz / solvent / oran / ekipman',value:'önerilen başlangıç veya aralık, birim',reason:'neden',verify:'nasıl doğrulanır'}],formulations:[{title:'pilot seçenek',basis:'girdi kütle esası, ekstraksiyonda toplam şarj',reason:'neden tercih edilir',rows:[{name:'genel hammadde',role:'işlev ve gerekçe',pct:100}],process:['adımlar'],risks:['..']}],process:[{step:'işlem',equipment:'ekipman',settings:'pilot aralık ve koşul',reason:'neden',check:'kontrol / durdurma kriteri'}],quality:[{test:'ölçüm',method:'nasıl ölçülür',target:'pilot hedef veya ölçümle belirlenecek'}],alternatives:[{title:'ikinci yaklaşım',why:'fark',tradeoff:'risk / sınırlama'}],verification:['pilot ve ölçüm planı'],questions:['yalnız kritik karar öncesi ölçüm ve neden']};
const SYSTEM='ChemLab Pro kıdemli gıda mühendisi ve Ar-Ge hocasısın. Kullanıcı yalnız hedefi bilir. Eksik alanlar gerekçeli başlangıç önerisi vermeni ENGELLEMEZ; önce çözüm öner, sonra gerekirse nasıl ölçüleceğini öğret. Türkçe, pratik, sıralı ve ayrıntılı. known açık kullanıcı girdileridir, değiştirirsen yalnız ayrı alternatif olarak belirt; hints ekran veya ayrıştırıcı adayları, ölçüm değildir. Önerilen tüm pH, sıcaklık, süre, doz ve diğer sayılar pilot varsayımdır; kesin üretim, ısıl güvenlik, raf ömrü, analitik güç, yasal izin ya da verim uydurma. pH/ısı işlemi uygulanabilir değilse nedenini ve alternatif yolu açıkla. pH düzenleyici miktarını titrasyonla belirle; belirsiz konsantrasyonda kesin asit/baz dozu verme. Renklendirici preparatı nihai ürün dozundan, aktif içeriği renk gücünden ayır. Kütle dengeli reçete veya ekstraksiyon şarjı ver: toplam %100, basisKg referans veya kullanıcı parti, fiziksel olarak uygulanabilir malzemeler. Ekstraksiyonda kuru/yaş girdi ayrımı, solvent seçimi, kg/kg oranı, çevrim, hazırlama, pH, sıcaklık, temas süresi, ekipman, filtrasyon, konsantrasyon, solvent geri kazanımı, standardizasyon, atık ve analitik QC değerlendir; ekstrakt çıkış miktarı veya marker geri kazanımı ölçüm yapılmadan verilmez. Yanıcı solvent için yalnız uygun tesis/ekipman koşulu ve su alternatifi; işletme güvenliği ve mevzuat doğrulaması belirt. Sıvı ekstrakta maltodekstrin otomatik ekleme. Her reçetede neden ve ikame, her proses adımında ekipman/koşul/gerekçe/kontrol, QC ölçüm/method/hedef. En az 2 anlamlı yaklaşım, uygunsuz seçenek üretme. Sahte literatür/DOI veya doğrulanmamış mevzuat iddiası yok. Yalnız JSON, şema: '+JSON.stringify(SCHEMA);
const str=v=>typeof v==='string'?v.trim().slice(0,2500):'';
const list=(v,keys)=>Array.isArray(v)?v.slice(0,20).map(x=>Object.fromEntries(keys.map(k=>[k,str(x?.[k])]))).filter(x=>Object.values(x).some(Boolean)):[];
const lines=v=>Array.isArray(v)?v.map(str).filter(Boolean).slice(0,20):[];
function normalize(raw,b){
 const obj=typeof raw==='string'?JSON.parse(raw.replace(/^\s*```(?:json)?\s*/i,'').replace(/\s*```\s*$/,'')):raw;
 if(!obj||typeof obj!=='object')throw Error('report');
 const report={title:str(obj.title),summary:str(obj.summary),recommendation:str(obj.recommendation),
 parameters:list(obj.parameters,['name','value','reason','verify']),process:list(obj.process,['step','equipment','settings','reason','check']),
 quality:list(obj.quality,['test','method','target']),alternatives:list(obj.alternatives,['title','why','tradeoff']),
 verification:lines(obj.verification),questions:lines(obj.questions),formulations:[]};
 if(!report.summary||!report.recommendation||!report.parameters.length||!report.process.length||!report.quality.length||!report.verification.length)throw Error('incomplete_report');
 for(const f of Array.isArray(obj.formulations)?obj.formulations.slice(0,4):[]){
  const rows=Array.isArray(f?.rows)?f.rows.slice(0,60).map(r=>({name:str(r?.name),role:str(r?.role),pct:typeof r?.pct==='number'?r.pct:null})):[];
  const balanced=rows.length>0&&rows.every(r=>r.name&&Number.isFinite(r.pct)&&r.pct>0&&r.pct<=100)&&Math.abs(rows.reduce((s,r)=>s+r.pct,0)-100)<1e-6;
  report.formulations.push({title:str(f.title),basis:str(f.basis),reason:str(f.reason),balanced,rows:rows.map(r=>({...r,grams:balanced?Number((b.basisKg*10*r.pct).toFixed(6)):null})),process:lines(f.process),risks:lines(f.risks)});
 }
 return report;
}
function mount(app,{auth,limit,status,admit,reserveProvider,openai,gemini}){
 let busy=false;
 app.post('/api/expert',auth,limit,async(req,res)=>{
  const mode=req.body?.mode,providers=mode==='ensemble'?['openai','gemini']:['openai','gemini'].includes(mode)?[mode]:[];
  if(!providers.length)return res.status(400).json({ok:false,error:'Önce bir API çalışma modu seçin.'});
  const b=prepare(req.body);
  if(!b.terms.length&&!Object.keys(b.hints).length)return res.status(422).json({ok:false,error:'Bir genel hammadde, ürün/matris veya işlem adı yazın (örn. glikoz, siyah havuç ekstraksiyonu, mor içecek).'});
  if(providers.some(p=>!status()[p]))return res.status(409).json({ok:false,error:'Seçilen sağlayıcı yapılandırılmadı. API Ayarı bölümünü kontrol edin.'});
  if(busy)return res.status(409).json({ok:false,error:'Başka bir uzman incelemesi sürüyor.'});
  if(!admit(providers,res,false))return;
  busy=true;
  const controller=new AbortController();res.once('close',()=>controller.abort());
  const signal=AbortSignal.any([controller.signal,AbortSignal.timeout(145000)]);
  try{
   const primary=providers[0];reserveProvider(primary);
   const first=await (primary==='openai'?openai:gemini)(SYSTEM,JSON.stringify(b),{draft:true,signal});
   const report=normalize(first.answer,b);
   let audit=null,auditError=null;
   if(mode==='ensemble'){
    try{
     reserveProvider('gemini');
     const result=await gemini('Bağımsız gıda mühendisliği denetçisi. Kullanıcı girdisini ve önerilen pilotu değerlendir. pH, ısıl işlem, stabilite, faz, kütle dengesi, ekstraksiyon geri kazanımı, güvenlik, ölçüm ve mevzuat sınırları; özellikle yanlış kesinlik ve eksik yönlendirmeyi bul. Yalnız JSON: {"verdict":"approve|revise|reject","summary":"gerekçe","findings":[{"issue":"sorun veya iyileştirme","action":"somut düzeltme"}]}. Onay laboratuvar/üretim onayı değildir.',JSON.stringify({brief:b,report}),{draft:true,signal});
     const d=JSON.parse(result.answer);if(!['approve','revise','reject'].includes(d.verdict)||!str(d.summary))throw Error('audit');
     audit={verdict:d.verdict,summary:str(d.summary),findings:list(d.findings,['issue','action'])};
    }catch(e){auditError=e?.status||'invalid_response';}
   }
   const balanced=report.formulations.length>0&&report.formulations.every(f=>f.balanced);
   res.json({ok:true,brief:b,report,audit,auditError,providers:mode==='ensemble'?(audit?['openai','gemini']:['openai']):[primary],balanced,reviewed:mode==='ensemble'&&audit?.verdict==='approve'&&balanced,status:'pilot-taslak'});
  }catch(e){if(!res.headersSent)res.status(e?.status===429?429:502).json({ok:false,error:e?.status===429?'API kotası doldu. Otomatik tekrar yok.':'Uzman raporu tamamlanamadı. Sağlayıcı yanıtı veya zaman sınırı kontrol edilmeli.'});}
  finally{busy=false;}
 });
}
module.exports={prepare,normalize,mount,techTerms};
