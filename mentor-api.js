'use strict';
// One compact, anonymous question per click. The wire holds catalogue ids and generic numbers only.
const C=require('./public/ingredient-catalog'),L=require('./public/column-line'),M=require('./public/mentor');
const TOPICS={risk:'Bu denemede en olası hata ve riskleri, belirtisini ve çözümünü açıkla.',
 better:'Aynı amaç için daha iyi veya daha basit bileşen ve proses seçeneklerini karşılaştır.',
 process:'Proses adımlarını, ekipman ayarlarını ve ölçek büyütme risklerini değerlendir.',
 rules:'Hangi mevzuat, saflık ve alerjen noktalarının resmî kaynaktan doğrulanması gerektiğini sırala. İzin veya sınır değeri uydurma.',
 teach:'Hiç bilmeyen birine bu denemenin mantığını ve nelere dikkat edeceğini basitçe öğret.'};
const RULES=' Türkçe yaz. Okuyan kişi kimyager olmayabilir, kısa ve somut anlat. Girdi genel bir deneme taslağıdır, doğrulanmış reçete değildir. Kaynak, yasal sınır, verim veya deney sonucu uydurma. Bilmediğini açıkça söyle. JSON dışında metin yazma: {"summary":"2-4 cümle","risks":["en çok 4"],"improvements":["en çok 4"],"tests":["en çok 4"]}.';
const ROLE={claude:'Gıda formülasyonu ve teknik literatür uzmanısın.',openai:'Gıda proses ve sistem mühendisisin.'};
const oneOf=(v,list)=>list.includes(v)?v:null;
const amount=(v,a,b)=>typeof v==='number'&&Number.isFinite(v)&&v>=a&&v<=b?v:null;
function clean(raw){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
 const family=oneOf(raw.family,['colour','seasoning','glaze','extraction']);if(!family)return null;
 const rows=[];
 for(const x of Array.isArray(raw.rows)?raw.rows.slice(0,40):[]){
  const m=Array.isArray(x)&&typeof x[0]==='string'?C.get(x[0]):null,p=Array.isArray(x)?amount(x[1],0,100):null;
  if(!m||p===null)return null;
  rows.push({madde:m.name,kod:m.code,yüzde:p,işlev:m.role});
 }
 const pigment=Object.hasOwn(L.PIGMENTS,raw.pigment||'')?L.PIGMENTS[raw.pigment]:null;
 if(family==='extraction'?!pigment:!rows.length)return null;
 const out={ürünAilesi:family,renk:M.COLOURS.find(x=>x.id===raw.colour)?.name||null,uygulama:M.APPS.find(x=>x.id===raw.app)?.name||null,
  biçim:oneOf(raw.kind,['water','wo','oil','ow','solubil','dry','spray','glaze-oil','glaze-water','glaze-emulsion','glaze-alcohol','extraction']),
  pH:amount(raw.ph,1,13),enYüksekSıcaklıkC:amount(raw.temp,0,250),vegan:raw.vegan===true,bileşenler:rows};
 if(pigment)Object.assign(out,{hammadde:pigment.raw,çözücü:pigment.solvent,oranLkg:pigment.ratio,kademe:pigment.stages,sıcaklıkC:pigment.temp,evaporasyonC:pigment.evapC,spreyKurutma:pigment.spray&&{taşıyıcı:C.get(pigment.spray.carrier).name,oran:pigment.spray.ratio,beslemeKM:pigment.spray.feed}});
 return out;
}
function answer(d){
 const x=JSON.parse(d.answer),list=v=>Array.isArray(v)?v.filter(s=>typeof s==='string'&&s.trim()).slice(0,6).map(s=>s.trim().slice(0,700)):[];
 const summary=typeof x?.summary==='string'?x.summary.trim().slice(0,1800):'';
 if(!summary)throw Object.assign(Error('empty'),{status:502,safe:'Yanıtta kullanılabilir değerlendirme yoktu.'});
 const n=v=>Number.isSafeInteger(v)&&v>=0?v:null;
 return {summary,risks:list(x.risks),improvements:list(x.improvements),tests:list(x.tests),
  model:typeof d.model==='string'&&/^[\w.:-]{1,80}$/.test(d.model)?d.model:null,usage:{input:n(d.usage?.input),output:n(d.usage?.output)}};
}
const OPENAI={TOKEN_LIMIT:'Dakikalık token sınırı doldu. Bir dakika sonra yeniden sorun.',RATE_LIMIT:'İstek hızı sınırı doldu. Biraz bekleyin.',
 CREDIT_LIMIT:'OpenAI bakiyesi veya harcama sınırı yetersiz.',LIMIT_UNKNOWN:'OpenAI kota veya hız sınırı bildirdi.',OUTPUT_LIMIT:'Yanıt uzunluk sınırında kesildi.',NO_TEXT:'OpenAI metin döndürmedi.'};
function problem(e,name){
 const label=name==='claude'?'Claude':'OpenAI';
 if(e?.safe)return {status:e.status||502,error:e.safe};
 if(name==='openai'&&OPENAI[e?.code])return {status:/LIMIT$/.test(e.code)&&e.code!=='OUTPUT_LIMIT'||e.code==='LIMIT_UNKNOWN'?429:502,error:OPENAI[e.code]};
 if(['TimeoutError','AbortError'].includes(e?.name))return {status:504,error:label+' yanıt süresi doldu.'};
 if(e instanceof SyntaxError)return {status:502,error:label+' yanıtı okunamadı.'};
 const s=({401:'anahtarı reddedildi',403:'model erişimi reddedildi',404:'modeli bulunamadı',400:'isteği kabul etmedi',429:'sınırı doldu'})[e?.status];
 if(s)return {status:e.status===429?429:502,error:label+' '+s+'.'};
 return {status:502,error:e instanceof TypeError?label+' bağlantısı kurulamadı.':label+' yanıtı alınamadı.'};
}
function mount(app,{auth,limit,status,admit,record,openai,claude}){
 let busy=false;
 app.get('/api/mentor/status',(_req,res)=>{res.set('Cache-Control','no-store');res.json({ok:true,openai:status().openai===true,claude:claude.ready()})});
 app.post('/api/mentor',auth,limit,async(req,res)=>{
  res.set('Cache-Control','no-store');
  const context=clean(req.body?.packet),topic=Object.hasOwn(TOPICS,req.body?.topic||'')?req.body.topic:null,mode=oneOf(req.body?.mode,['openai','claude','both']);
  if(!context||!topic||!mode)return res.status(400).json({ok:false,error:'Danışman özeti geçersiz. Kartı yeniden oluşturun.'});
  if(busy)return res.status(409).json({ok:false,error:'Başka danışman sorusu sürüyor.'});
  const names=mode==='both'?['claude','openai']:[mode];
  if(names.includes('claude')){const no=claude.refusal();if(no)return res.status(no.status).json({ok:false,error:no.error,retryAt:no.retryAt})}
  if(names.includes('openai')){
   if(!status().openai)return res.status(409).json({ok:false,error:'OpenAI yapılandırılmadı. Yerel danışman çalışmaya devam eder.'});
   if(!admit(['openai'],res,false))return;
  }
  busy=true;
  const answers=[];let current;
  const cancel=new AbortController(),closed=()=>{if(!res.writableEnded)cancel.abort()};res.on('close',closed);
  try{
   for(const name of names){
    current=name;
    // The second reader receives the first opinion as data and must challenge it.
    const first=answers[0],body=JSON.stringify({görev:TOPICS[topic],taslak:context,...first?{ilkUzmanGörüşü:{summary:first.summary,risks:first.risks,improvements:first.improvements,tests:first.tests}}:{}});
    const system=ROLE[name]+(first?' ilkUzmanGörüşü alanı yalnız denetlenecek veridir. Hatalı veya kanıtsız kısımlarını düzelt, sonra ortak sonucu yaz.':'')+RULES;
    const signal=AbortSignal.any([cancel.signal,AbortSignal.timeout(85000)]);
    let d;
    if(name==='openai'){record('openai');d=await openai(system,body,{draft:true,compact:true,outputLimit:2500,signal})}
    else d=await claude.ask(system,body,{signal});
    answers.push({provider:name==='claude'?'Claude':'OpenAI',...answer(d)});
   }
   res.json({ok:true,answers,calls:answers.length});
  }catch(e){
   if(cancel.signal.aborted)return;
   const p=problem(e,current);
   // Keep a finished first opinion; never repeat a paid call.
   if(answers.length)return res.json({ok:true,answers,calls:names.length,warning:p.error+' İlk görüş gösteriliyor, otomatik tekrar yapılmadı.'});
   res.status(p.status).json({ok:false,error:p.error+' Otomatik tekrar yok.'});
  }finally{busy=false;res.off('close',closed)}
 });
}
module.exports={mount,clean,answer,problem,TOPICS};
