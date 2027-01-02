'use strict';
// The working team behind one request. Each listed agent is a real step with its own result:
// literature lookup, chief formulator (model), rule engine (code), independent reviewer (another model), coordinator.
// At most one call per provider, no automatic repeat, no free text from the person, nothing written to disk.
// A job keeps running when the phone locks; the page reads it back with its unguessable id.
const {randomBytes,randomInt}=require('node:crypto');
const S=require('./public/studio'),{gather,problem}=require('./mentor-api');
const TTL=60*60*1000,DESK_TTL=2*60*60*1000,MAX=100,ALPHABET='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const LABEL={claude:'Claude',openai:'ChatGPT'};
const fail=(text,status=400)=>Object.assign(Error(text),{status,safe:text});
const count=v=>Number.isSafeInteger(v)&&v>=0?v:null;
function create({now=Date.now}={}){
 const jobs=new Map(),desks=new Map();
 const sweep=()=>{for(const [k,j] of jobs)if(j.done&&now()-j.at>TTL||now()-j.at>2*TTL)jobs.delete(k);for(const [k,d] of desks)if(now()-d.at>DESK_TTL)desks.delete(k)};
 function open(packet){
  sweep();const ctx=S.context(packet);if(!ctx)throw fail('Tasarım özeti geçersiz. Talebi yeniden yazın.');
  if(desks.size>=MAX)throw fail('Şu anda çok fazla açık masa var. Birkaç dakika sonra deneyin.',503);
  let code;do code='T'+Array.from({length:11},()=>ALPHABET[randomInt(ALPHABET.length)]).join('').replace(/^(.{3})(.{4})/,'$1-$2-');while(desks.has(code));
  desks.set(code,{at:now(),ctx,design:null,seen:false,tries:0});return code;
 }
 function desk(code){sweep();const d=desks.get(String(code||'').trim().toUpperCase());if(!d)throw fail('Tasarım masası bulunamadı veya süresi doldu. ChemLab’de yeniden açın.',404);return d}
 return {jobs,desks,sweep,open,desk};
}
const store=create();

// Claude's own app reads the brief and writes its recipes here through the connector.
function deskTask(code){const d=store.desk(code);d.seen=true;const r=S.request('claude',d.ctx);return {görev:r.system.replace(/ JSON dışında metin yazma:.*$/s,' Sonucu tasarim_yaz aracıyla yaz.'),veri:JSON.parse(r.user),sonraki:'Tasarımı bitirince tasarim_yaz aracını aynı kodla çağırın. Reddedilen reçeteyi düzeltip yeniden yazabilirsiniz.'}}
function deskWrite(code,raw){
 const d=store.desk(code);if(d.tries>=5)throw fail('Bu masada beş yazma hakkı doldu.',409);
 const p=S.proposal(raw);if(!p)throw fail('Okunabilir reçete yok. En az bir reçete yazın.');
 d.tries++;const j=S.judge(p,d.ctx.brief,{by:'Claude'});
 if(j.routes.length)d.design=p;
 return {kabulEdilen:j.routes.map(r=>({ad:r.title,puan:r.evaluation.total,düzeltilenler:r.corrected||[]})),reddedilen:j.rejected,sonraki:j.routes.length?'Tasarım ChemLab’e ulaştı. Kullanıcıya ChemLab ekranına dönmesini söyleyin, ChatGPT denetimi orada başlar.':'Hiçbir reçete kurallardan geçmedi. Nedenleri düzeltip yeniden yazın.'};
}

async function work(job,{openai,claude,record,status,evidence,articles=require('./library-api').find}){
 const {signal}=job.cancel,step=(id,state,note,by)=>{const a=job.agents.find(x=>x.id===id);Object.assign(a,{state},note!==undefined?{note}:{},by?{by}:{});job.at=Date.now()};
 const call=async(who,req,schema,limit)=>{
  const s=AbortSignal.any([signal,AbortSignal.timeout(175000)]);let d;
  if(who==='openai'){record('openai');job.calls++;d=await openai(req.system,req.user,{draft:true,outputLimit:limit,signal:s})}
  else{job.calls++;d=await claude.ask(req.system,req.user,{signal:s,schema,maxTokens:limit+6000,effort:'medium',timeout:175000})}
  job.models.push({who:LABEL[who],model:typeof d.model==='string'&&/^[\w.:-]{1,80}$/.test(d.model)?d.model:null,input:count(d.usage?.input),output:count(d.usage?.output)});
  return JSON.parse(d.answer);
 };
 const has={claude:!claude.refusal(),openai:status().openai===true};
 const maker=job.first?null:has.claude?'claude':'openai',checker=has.openai&&(job.first||maker==='claude')?'openai':null;
 let current='design';
 try{
  if(job.ctx){
   current='research';step('research','run');
   job.papers=await gather(job.ctx.brief,evidence).catch(()=>[]);
   step('research',job.papers.length?'done':'off',job.papers.length?job.papers.length+' açık kaynak özeti tasarımcıya verildi.':'Açık dizinlerden kaynak alınamadı. Tasarım kaynaksız sürüyor.');
  }else if(job.matter.kind==='develop'){
   current='research';step('research','run');
   const found=await articles(job.matter.terms).catch(()=>[]);
   job.papers=found.slice(0,6).map(x=>({title:x.title+(x.general?' (yöntemle ilgili genel)':''),year:x.year,url:x.url,abstract:String(x.abstract||'').slice(0,500)}));
   if(job.papers.length)job.matter.data.kaynaklar=job.papers.map((x,i)=>({no:i+1,başlık:x.title,yıl:x.year,özet:x.abstract}));
   step('research',job.papers.length?'done':'off',job.papers.length?job.papers.length+' açık makale özeti uzmanlara verildi.':'Açık dizinlerden kaynak alınamadı. Değerlendirme kaynaksız sürüyor.');
  }else step('research','off','Bu konu için ayrı makale araması yapılmadı.');
  if(signal.aborted)return;
  current='design';
  if(job.first){job.design=job.first;step('design','done','Claude uygulamanızdan gelen '+(job.ctx?job.first.recipes.length+' reçete':'görüş')+' alındı.','Claude')}
  else{
   step('design','run',undefined,LABEL[maker]);
   job.design=job.ctx?S.proposal(await call(maker,S.request(maker,job.ctx,job.papers),S.SCHEMAS.design,8000)):S.solution(await call(maker,S.matterRequest(maker,job.matter),S.SCHEMAS.solution,5000),job.matter.kind);
   if(!job.design)throw fail('Yanıtta okunabilir sonuç yoktu.',502);
   step('design','done',job.ctx?job.design.recipes.length+' reçete ve '+job.design.products.length+' alternatif ürün tasarladı.':job.design.points.length+' madde yazdı.');
  }
  job.designer=job.first?'Claude':LABEL[maker];
  current='calc';step('calc','run');let judged=null;
  if(job.ctx){judged=S.judge(job.design,job.ctx.brief,{by:job.designer,papers:job.papers});step('calc',judged.routes.length?'done':'bad',judged.routes.length+' reçete kurallardan geçti, '+judged.rejected.length+' reçete elendi.')}
  else step('calc',job.design.balanced?'done':'bad',job.design.recipe.length?'Toplam %'+job.design.total.toFixed(2).replace('.',',')+(job.design.balanced?'.':', 100 değil. Reçete gösterilmeyecek.'):'Hesaplanacak reçete yok.');
  current='review';
  if(!checker)step('review','off',maker==='openai'?'Claude bağlı değil. Tasarımı ChatGPT yaptı, bağımsız ikinci yapay zekâ denetimi yapılmadı.':'ChatGPT bağlı değil. Bağımsız denetim yapılmadı.');
  else{
   step('review','run',undefined,LABEL[checker]);
   try{
    job.review=job.ctx?S.review(await call(checker,S.reviewRequest(checker,job.ctx,job.papers,job.design,judged),S.SCHEMAS.review,4500)):S.solution(await call(checker,S.matterRequest(checker,job.matter,job.design),S.SCHEMAS.solution,5000),job.matter.kind);
    if(!job.review)throw fail('Denetim yanıtı okunamadı.',502);
    step('review','done',job.ctx?(job.review.verdict==='onay'?'Onayladı. ':'Düzeltti. ')+job.review.objections.length+' itiraz yazdı.':'İlk görüşü denetleyip son hali yazdı.');
   }catch(e){if(signal.aborted)return;const p=problem(e,checker);job.warning=p.error+' Tasarım gösteriliyor, otomatik tekrar yapılmadı.';step('review','bad',p.error)}
  }
  // One answer back when ChatGPT did not simply approve. Never a second round.
  current='joint';
  if(!job.ctx)step('joint','off','Ortak tur yalnız reçete tasarımında yapılır.');
  else if(!job.review)step('joint','off','Denetim olmadığı için ikinci tur yapılmadı.');
  else{
   const theirs=job.review.final?S.judge(job.review.final,job.ctx.brief,{by:'ChatGPT',papers:job.papers}):null,no=claude.refusal();
   if(job.review.verdict==='onay'&&(!theirs||theirs.routes.length))step('joint','off','ChatGPT onayladı, ikinci tura gerek kalmadı.');
   else if(no)step('joint','off',(has.claude?no.error:'Claude API bağlı değil.')+' Claude itirazlara yanıt veremedi, son hali ChatGPT yazdı.');
   else{
    step('joint','run',undefined,'Claude');
    try{
     job.joint=S.joint(await call('claude',S.jointRequest('claude',job.ctx,job.design,theirs,job.review),S.SCHEMAS.joint,4500));
     if(!job.joint)throw fail('Ortak tur yanıtı okunamadı.',502);
     step('joint','done',job.joint.answers.length+' itiraza yanıt verdi, '+job.joint.answers.filter(a=>a.accepted).length+' tanesini kabul etti.');
    }catch(e){if(signal.aborted)return;const p=problem(e,'claude');job.warning=p.error+' ChatGPT’nin son hali gösteriliyor, otomatik tekrar yapılmadı.';step('joint','bad',p.error)}
   }
  }
  current='chief';
  if(job.ctx&&(job.joint||job.review?.final)){
   const check=p=>p?S.judge(p,job.ctx.brief,{by:job.designer+' + ChatGPT',papers:job.papers}):null,a=check(job.joint?.final),b=check(job.review.final);
   job.agreed=!!(a?.routes.length||b?.routes.length);
   step('chief','done',a?.routes.length?'Ortak son reçete kurallardan geçti.':b?.routes.length?(job.joint?'Claude’un son hali kurala takıldı, ChatGPT’nin kurallardan geçen hali kullanılıyor.':'Denetlenmiş son reçete kurallardan geçti.'):'Denetçinin son hali kurala takıldı ('+((b||a)?.rejected[0]?.why[0]||'neden belirsiz').slice(0,160)+'). Tasarımcının kurallardan geçen reçetesi kullanılıyor.')}
  else step('chief',judged&&!judged.routes.length?'bad':'done',judged&&!judged.routes.length?'Yapay zekâ reçeteleri kurallardan geçmedi. Uygulamanın kendi reçetesi geçerli.':'Sonuç tek karta toplandı.');
  job.state='done';
 }catch(e){
  if(signal.aborted)return;
  const who=current==='design'?maker||'openai':checker||'openai',p=problem(e,who);step(current,'bad',p.error);
  for(const a of job.agents)if(a.state==='wait')Object.assign(a,{state:'off',note:'Önceki adım tamamlanmadığı için çalışmadı.'});
  job.state='failed';job.error=p.error+' Otomatik tekrar yok. Uygulamanın kendi reçetesi geçerli.';
 }finally{job.done=true;job.at=Date.now()}
}
const view=j=>({state:j.state,agents:j.agents,calls:j.calls,models:j.models,...j.error?{error:j.error}:{},...j.warning?{warning:j.warning}:{},...j.done&&j.design&&j.state==='done'?{designer:j.designer,design:j.design,review:j.review||null,joint:j.joint||null,agreed:j.agreed===true,papers:j.papers}:{}});
function mount(app,{auth,limit,readLimit,deskLimit,status,admit,...deps}){
 const safe=f=>(req,res)=>{res.set('Cache-Control','no-store');try{f(req,res)}catch(e){res.status(e.status||500).json({ok:false,error:e.safe||'İşlem yapılamadı.'})}};
 const find=req=>{store.sweep();const j=store.jobs.get(String(req.params.id||''));if(!j)throw fail('Bu çalışma artık sunucuda yok. Sunucu yeniden başlamış veya süre dolmuş olabilir.',404);return j};
 app.post('/api/mentor/team',auth,limit,safe((req,res)=>{
  store.sweep();const body=req.body||{},ctx=body.packet?S.context(body.packet):null,matter=!ctx&&body.matter?S.matter(body.matter):null;
  if(!ctx&&!matter)throw fail('Talep özeti geçersiz. Talebi yeniden yazın.');
  let first=null;if(body.first){first=ctx?S.proposal(body.first):S.solution(body.first,matter.kind);if(!first)throw fail('Claude yanıtı okunamadı.')}
  if([...store.jobs.values()].some(j=>!j.done))throw fail('Ekip başka bir talep üzerinde çalışıyor. Bitince yeniden deneyin.',409);
  const openai=status().openai===true,claude=!deps.claude.refusal();
  if(!openai&&(first||!claude))throw fail('Sunucuda çalışan yapay zekâ bağlantısı yok. Bağlantılar bölümüne bakın.',409);
  if(openai&&!admit(['openai'],res,false))return;
  if(store.jobs.size>=MAX)store.jobs.delete(store.jobs.keys().next().value);
  const id=randomBytes(18).toString('base64url'),agent=(id,name,role)=>({id,name,role,state:'wait',note:''});
  const job={at:Date.now(),done:false,state:'run',ctx,matter,first,papers:[],models:[],calls:0,cancel:new AbortController(),agents:[agent('research','Araştırmacı','Açık makale dizinleri'),agent('design','Baş formülatör','Kimya ve reçete'),agent('calc','Hesap denetçisi','Kütle, pH, ısı, faz ve doz kuralları'),agent('review','Proses denetçisi','Bağımsız ikinci görüş'),agent('joint','Ortak tur','Claude itirazlara yanıt verir'),agent('chief','Koordinatör','Ortak karar')]};
  store.jobs.set(id,job);void work(job,{...deps,status});
  res.status(202).json({ok:true,id});
 }));
 app.get('/api/mentor/team/:id',readLimit,safe((req,res)=>res.json({ok:true,...view(find(req))})));
 app.post('/api/mentor/team/:id/cancel',readLimit,safe((req,res)=>{const j=find(req);if(!j.done){j.cancel.abort();j.done=true;j.state='cancelled';for(const a of j.agents)if(['wait','run'].includes(a.state))Object.assign(a,{state:'off',note:'Durduruldu.'})}res.json({ok:true,...view(j)})}));
 app.post('/api/mentor/desk',deskLimit,safe((req,res)=>res.json({ok:true,code:store.open(req.body?.packet)})));
 app.get('/api/mentor/desk/:id',readLimit,safe((req,res)=>{const d=store.desk(req.params.id);res.json({ok:true,seen:d.seen,design:d.design})}));
}
module.exports={mount,work,view,create,store,deskTask,deskWrite};
