'use strict';
// One compact, anonymous question per click. The wire holds catalogue ids and generic numbers only.
// Roles, wire format and answer parsing live in public/hybrid.js, shared with the page and MCP.
const H=require('./public/hybrid');
const {TOPICS}=H,clean=H.context;
const oneOf=(v,list)=>list.includes(v)?v:null;
function answer(d){
 const x=H.opinion(JSON.parse(d.answer));
 if(!x)throw Object.assign(Error('empty'),{status:502,safe:'Yanıtta kullanılabilir değerlendirme yoktu.'});
 const n=v=>Number.isSafeInteger(v)&&v>=0?v:null;
 // No web search on this path, so a source list from the model would be unverified by design.
 return {...x,sources:[],model:typeof d.model==='string'&&/^[\w.:-]{1,80}$/.test(d.model)?d.model:null,usage:{input:n(d.usage?.input),output:n(d.usage?.output)}};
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
  // An opinion already on the shared desk may be handed over for challenge; it is sanitised like any model text.
  const given=mode!=='both'&&req.body?.first&&typeof req.body.first==='object'?H.opinion(req.body.first):null;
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
    const {system,user:body}=H.request(name,context,topic,answers[0]||given);
    const signal=AbortSignal.any([cancel.signal,AbortSignal.timeout(85000)]);
    let d;
    if(name==='openai'){record('openai');d=await openai(system,body,{draft:true,compact:true,outputLimit:3000,signal})}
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
