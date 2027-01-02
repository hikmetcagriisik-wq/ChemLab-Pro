'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),express=require('express');
const M=require('../public/mentor'),S=require('../public/studio'),Z=require('../public/solver'),T=require('../team'),MCP=require('../mcp');
const packet=S.packet(M.design('yoğurt için pembe').brief);
// A recipe the local engine already accepts stands in for a model answer.
const local=M.design('yoğurt için pembe'),good=local.routes.find(r=>S.KINDS.colour[r.kind]),rows=good.rows.map(r=>({id:r.id,pct:r.pct,why:'sentetik gerekçe'}));
const recipe=(title,r=rows)=>({title,kind:good.kind,rows:r,steps:[{title:'Karıştır',how:'25 °C’de 10 dakika',why:'Eşit dağılım'}],better:'Deneme',risks:[],tests:['pH'],sources:[]});
const DESIGN={analysis:'Sentetik analiz.',recipes:[recipe('Bir'),recipe('Bozuk',[{id:'water',pct:40,why:''}])],products:[]};
const REVIEW={pick:1,verdict:'düzeltildi',summary:'Sentetik denetim.',objections:[{issue:'Oran',fix:'Aynı kaldı'}],final:recipe('Son hal')};
const JOINT={summary:'Sentetik ortak karar.',answers:[{issue:'Oran',accepted:false,reason:'Sentetik gerekçe'}],final:recipe('Ortak hal')};
async function app({claude=true,openai=true,openaiFail=null,review=REVIEW,jointFail=null,spent=false}={}){
 const calls=[],a=express();a.use(express.json());const pass=(_q,_s,n)=>n();
 const say=(who,user,ans)=>{calls.push({who,user});return {answer:JSON.stringify(ans),model:who+'-test',usage:{input:10,output:5}}};
 T.mount(a,{auth:(q,s,n)=>q.get('x-chemlab-token')==='ok'?n():s.status(401).json({ok:false}),limit:pass,readLimit:pass,deskLimit:pass,status:()=>({openai}),admit:()=>true,record:()=>{},evidence:null,
  openai:async(sys,user)=>{if(openaiFail)throw openaiFail;return say('openai',user,/bağımsız denetçi/.test(sys)?review:/boş sayfadan/.test(sys)?DESIGN:{analysis:'a',points:[{title:'t',how:'h',why:'w'}],recipe:[],risks:[],tests:[]})},
  claude:{refusal:()=>!claude?{status:409,error:'kapalı'}:spent&&calls.some(c=>c.who==='claude')?{status:429,error:'Günlük Claude çağrı sınırı doldu.'}:null,ask:async(sys,user,o)=>{assert.equal(o.schema.type,'object');if(/ortak son reçeteyi/.test(sys)){if(jointFail)throw jointFail;return say('claude',user,JOINT)}return say('claude',user,/boş sayfadan/.test(sys)?DESIGN:{analysis:'a',points:[{title:'t',how:'h',why:'w'}],recipe:[],risks:[],tests:[]})}}});
 const s=await new Promise(r=>{const x=a.listen(0,()=>r(x))}),base='http://127.0.0.1:'+s.address().port;
 const post=(p,b,t='ok')=>fetch(base+p,{method:'POST',headers:{'content-type':'application/json','x-chemlab-token':t},body:JSON.stringify(b)}).then(async r=>({status:r.status,...await r.json()}));
 const get=p=>fetch(base+p).then(async r=>({status:r.status,...await r.json()}));
 const finish=async id=>{for(let i=0;i<100;i++){const x=await get('/api/mentor/team/'+id);if(x.state!=='run')return x;await new Promise(r=>setTimeout(r,10))}throw Error('bitmedi')};
 return {calls,post,get,finish,end:()=>new Promise(r=>s.close(r))};
}
const state=(x,id)=>x.agents.find(a=>a.id===id);
test('Claude designs, OpenAI objects, Claude answers once, rules decide',async()=>{
 const a=await app();try{
  const r=await a.post('/api/mentor/team',{packet});assert.equal(r.status,202);const x=await a.finish(r.id);
  assert.equal(x.state,'done');assert.equal(x.calls,3);assert.deepEqual(a.calls.map(c=>c.who),['claude','openai','claude']);
  // The answer back gets the objections and the reviewer's recipe, never the person's sentence.
  const back=JSON.parse(a.calls[2].user);assert.deepEqual(back.denetçi.itirazlar,REVIEW.objections);assert.equal(back.denetçi.sonHali.title,'Son hal');assert.equal(back.tasarım.title,'Bir');assert.equal(back.kuralMotoru,'bilinen kural ihlali yok');
  assert.equal(x.joint.final.recipes[0].title,'Ortak hal');assert.equal(x.joint.answers[0].accepted,false);assert.equal(state(x,'joint').by,'Claude');assert.match(state(x,'joint').note,/1 itiraza yanıt verdi, 0/);assert.equal(state(x,'chief').note,'Ortak son reçete kurallardan geçti.');
  assert.equal(x.designer,'Claude');assert.equal(x.agreed,true);assert.equal(state(x,'design').by,'Claude');assert.equal(state(x,'review').by,'ChatGPT');
  assert.match(state(x,'calc').note,/1 reçete kurallardan geçti, 1 reçete elendi/);
  // The reviewer sees what the rule engine refused.
  assert.match(JSON.parse(a.calls[1].user).tasarımlar[1].kuralMotoru,/^reddetti/);
  assert.doesNotMatch(a.calls.map(c=>c.user).join(),/yoğurt için pembe/);
 }finally{await a.end()}
});
test('an approval ends the round and a lost answer keeps the reviewed recipe',async()=>{
 const run=async o=>{const a=await app(o);try{return {x:await a.finish((await a.post('/api/mentor/team',{packet})).id),a}}finally{await a.end()}};
 const yes=await run({review:{...REVIEW,verdict:'onay',objections:[]}});
 assert.equal(yes.x.calls,2);assert.equal(yes.x.joint,null);assert.match(state(yes.x,'joint').note,/gerek kalmadı/);
 const lost=await run({jointFail:Object.assign(Error('x'),{status:504,safe:'Claude yanıt süresi doldu.'})});
 assert.equal(lost.x.state,'done');assert.equal(lost.x.calls,3);assert.equal(lost.x.joint,null);assert.equal(lost.x.agreed,true);assert.equal(state(lost.x,'joint').state,'bad');assert.match(lost.x.warning,/tekrar yapılmadı/);
 const cap=await run({spent:true});
 assert.equal(cap.x.calls,2);assert.match(state(cap.x,'joint').note,/sınırı doldu.*ChatGPT yazdı/);
});
test('a missing Claude is said openly and never shown as a review',async()=>{
 const a=await app({claude:false});try{
  const x=await a.finish((await a.post('/api/mentor/team',{packet})).id);
  assert.equal(x.calls,1);assert.equal(x.designer,'ChatGPT');assert.equal(state(x,'review').state,'off');assert.match(state(x,'review').note,/denetimi yapılmadı/);assert.equal(x.review,null);
  const y=await a.finish((await a.post('/api/mentor/team',{packet,first:DESIGN})).id);
  assert.equal(y.designer,'Claude');assert.equal(y.calls,1);assert.equal(state(y,'review').state,'done');
 }finally{await a.end()}
});
test('failures stop without a repeat and keep the finished design',async()=>{
 const a=await app({openaiFail:Object.assign(Error('x'),{status:429})});try{
  const x=await a.finish((await a.post('/api/mentor/team',{packet})).id);
  assert.equal(x.state,'done');assert.ok(x.design);assert.equal(state(x,'review').state,'bad');assert.match(x.warning,/tekrar yapılmadı/);assert.equal(x.calls,2);
 }finally{await a.end()}
 const b=await app({claude:false,openaiFail:Object.assign(Error('x'),{status:401})});try{
  const x=await b.finish((await b.post('/api/mentor/team',{packet})).id);assert.equal(x.state,'failed');assert.equal(state(x,'review').state,'off');assert.match(x.error,/reddedildi/);
 }finally{await b.end()}
});
test('paid team needs the access key; unknown input and ids are refused',async()=>{
 const a=await app();try{
  assert.equal((await a.post('/api/mentor/team',{packet},'no')).status,401);
  assert.equal((await a.post('/api/mentor/team',{packet:{family:'x'}})).status,400);
  assert.equal((await a.post('/api/mentor/team',{matter:{kind:'trouble',id:'__proto__'}})).status,400);
  assert.equal((await a.get('/api/mentor/team/none')).status,404);
  assert.equal(a.calls.length,0);
 }finally{await a.end()}
});
test('problems, products and extraction travel as fixed ids',async()=>{
 for(const raw of [{kind:'trouble',id:'separate',app:'mayo',system:'ow',ph:3.9},{kind:'product',id:'ketchup',goals:['cheap','gizli']},{kind:'extraction',id:'anthocyanin',kg:50}]){
  const m=S.matter({...raw,secret:'PRIVATE'});assert.ok(m,raw.kind);assert.doesNotMatch(S.matterRequest('openai',m).user,/PRIVATE|gizli/);
 }
 const a=await app();try{const x=await a.finish((await a.post('/api/mentor/team',{matter:{kind:'trouble',id:'fade'}})).id);assert.equal(x.state,'done');assert.equal(x.calls,2);assert.equal(x.review.points.length,1)}finally{await a.end()}
 assert.equal(S.solution({analysis:'a',points:[{title:'t',how:'h'}],recipe:[{name:'su',pct:90}]},'product').balanced,false);
});
test('the connector desk takes a design from Claude and refuses a broken one',async()=>{
 const call=(name,args)=>MCP.handle({jsonrpc:'2.0',id:1,method:'tools/call',params:{name,arguments:args}}).result;
 const kod=T.store.open(packet),task=call('tasarim_oku',{kod}).structuredContent;
 assert.ok(task.veri.maddeler.water);assert.match(task.görev,/tasarim_yaz/);
 const satirlar=rows.map(r=>({kimlik:r.id,yuzde:r.pct})),send=s=>call('tasarim_yaz',{kod,analiz:'Sentetik',receteler:[{ad:'Bir',bicim:good.kind,satirlar:s}]}).structuredContent;
 assert.equal(send([{kimlik:'water',yuzde:30}]).kabulEdilen.length,0);assert.equal(T.store.desk(kod).design,null);
 assert.equal(send(satirlar).kabulEdilen.length,1);assert.equal(T.store.desk(kod).design.recipes.length,1);
 assert.equal(call('tasarim_oku',{kod:'TXX-XXXX-XXXX'}).isError,true);
});
test('common finished products and bare measurements are recognised',()=>{
 for(const [q,id] of Object.entries({'protein bar':'bar','kurabiye':'cookie','çilek reçeli':'jam','mercimek çorbası':'soup','kakaolu puding':'pudding','tavuk marinesi':'marinade','tavuk pane harcı':'coating','soğuk çay reçetesi':'icetea','vişneli içecek':'fruitdrink','kek çöküyor':'cake'}))assert.equal(Z.understand(q).product?.id,id,q);
 for(const q of ['soğuk çay için sarı renk','bisküvi için pembe renk','pH 3,5 içecek için mor'])assert.equal(Z.understand(q).intent,'design',q);
 assert.equal(Z.understand('su aktivitesi 0,72').intent,'lab');assert.equal(Z.understand('rakipler ne yapıyor').intent,'market');
});
test('solver understands plain sentences without asking',()=>{
 const I={'Bu emülsiyonda faz ayrışması oluyor. Sebebini bul':['trouble','separate'],'Gazoz için koyu mor':['design'],'Yağ bazlı fıstık yeşili':['design'],'Cajun çeşnisi':['design'],'E kodsuz parlatıcı':['design'],'Yeni ketçap yapmak istiyorum':['product','ketchup'],'Ketçap için canlı kırmızı':['design'],
  'Solmayan pembe renk tasarla yoğurt için':['design'],'Rengim soluyor neden':['trouble','fade'],'pH 4,5 çıktı nem %6 yorumla':['lab'],'Ksantan gam nedir':['ingredient','xanthan'],'Elimdeki hammaddelerle ne yapabilirim':['stock'],'Referans renge yaklaştır':['match'],'Bu reçetenin maliyetini düşür':['improve'],'merhaba':['unclear'],'':['empty'],'mayonez küflendi':['trouble','spoil']};
 for(const [q,[intent,id]] of Object.entries(I)){const u=Z.understand(q);assert.equal(u.intent,intent,q);if(id)assert.equal(u.trouble?.id||u.product?.id||u.item?.id,id,q)}
 assert.equal(Z.understand('mayonez reçetesi 20 kg').batchKg,20);assert.equal(Z.TROUBLES.find(x=>x.id==='spoil').stop,true);
});
test('every product recipe totals 100 and every problem has a check and a fix',()=>{
 for(const [id,p] of Object.entries(Z.PRODUCTS)){assert.ok(Math.abs(p.rows.reduce((a,r)=>a+r.pct,0)-100)<1e-6,id);assert.ok(p.steps.length>=3&&p.risks.length>=2&&p.variants.length>=2&&p.tests.length>=3,id);assert.ok(Math.abs(Z.scale(p,20).reduce((a,r)=>a+r.kg,0)-20)<1e-6)}
 for(const t of Z.TROUBLES)for(const c of t.causes)assert.ok(c.cause&&c.check&&c.fix&&c.keep,t.id);
});
test('two anthocyanins show one total strength, unlike pigments do not',()=>{
 const G=require('../public/grades');
 const two=G.sheet({id:'x',kind:'water',pigments:['red_radish','black_carrot'],rows:[{id:'red_radish',pct:35},{id:'black_carrot',pct:15},{id:'water',pct:50}]});
 assert.equal(two.total,G.amount(20,'CU'));
 const mixed=G.sheet({id:'y',kind:'water',pigments:['red_radish','beet'],rows:[{id:'red_radish',pct:20},{id:'beet',pct:10},{id:'water',pct:70}]});
 assert.equal(mixed.total,undefined);
});
