'use strict';
// Loopback-only exercise of the packaged Windows server. Never reads credentials.
const assert=require('node:assert/strict'),path=require('node:path'),{once}=require('node:events');
const fs=require('node:fs'),crypto=require('node:crypto'),os=require('node:os');
function candidate(name,extras={}){
 const row=(name,pct)=>({name,pct,role:'girdi',why:'pilot oran gerekçesi',effect:'işlev',form:'gıda tipi',phase:'water',substitutes:[{name:'ikame',condition:'KM yeniden hesapla'}]});
 return {title:name,kind:'colorant_preparation',targetForm:'liquid_ws',targetPhase:'water',balanced:true,complete:true,rows:[row(name,70),row('Su',30)],
 manufacturingSteps:Array.from({length:5},(_,n)=>({step:'Adım '+n,equipment:'Tank',settings:'20°C pilot',reason:'gerekçe',check:'ölçüm',correction:'dur ve ölç',execution:'ekle ve karıştır',record:'kayıt'})),
 quality:Array.from({length:4},(_,n)=>({test:'Test '+n,method:'analiz',target:'pilot kıyas'})),risks:['risk'],advantages:['avantaj'],disadvantages:['sınır'],critical:['durdurma'],useConditions:['kullanım'],phaseCheck:{ok:true},...extras};
}

async function synthetic(root,limit=24,adjustReviews=()=>{},personal=false,adjustOutput=()=>{}){
 const home=fs.mkdtempSync(path.join(os.tmpdir(),'chem-api-check-'));
 const original=global.fetch;
 const model='gpt-test-local',key='sk-'+crypto.randomBytes(28).toString('hex');
 let session,revoked=0;
 const catalog={requests:0,status:200,visible:true};
 const calls=[],issues=[],reviews=[];
 let failedCode,denied=0,interruptAt=0,denyAt=0,hold=false;
 global.fetch=async(url,o)=>{
  if(personal){
   if(url==='https://auth.openai.com/api/accounts/oauth/token')return Response.json({access_token:key,refresh_token:'REFRESH_TEST_ONLY',id_token:'TEST_ONLY',expires_in:3600,scope:'resource.invoke chatgpt.tokens.use.direct'});
   if(url==='https://auth.openai.com/.well-known/openid-configuration')return Response.json({revocation_endpoint:'https://auth.openai.com/fixture/revoke'});
   if(url==='https://auth.openai.com/fixture/revoke'){revoked++;return Response.json({})}
   if(url==='https://api.openai.com/v1/models'){
    assert.equal(o.headers.Authorization==='Bearer '+key,true);
    catalog.requests++;
    if(catalog.status!==200)return new Response('',{status:catalog.status});
    return Response.json({models:[{slug:model,display_name:'Sentetik plan',visibility:catalog.visible?'list':'hidden'}]});
   }
  }
  if(url==='https://api.openai.com/v1/models/'+model)return Response.json({id:model,object:'model'});
  if(url!=='https://api.openai.com/v1/responses'){issues.push('unexpected endpoint');throw Error('outbound blocked')}
  if(o.headers.Authorization!=='Bearer '+key||o.redirect!=='error')issues.push('auth');
  const body=JSON.parse(o.body);
  if(body.store!==false||body.model!==model||o.body.includes(key)||/PRIVATE|synthetic-session|SYN-SECRET/.test(o.body))issues.push('payload');
  if(personal){
   assert.deepEqual(Object.keys(body).sort(),['input','model','store','stream']);assert.equal(body.stream,true);
   assert.deepEqual(body.input.map(x=>x.role),['developer','user']);
  }
  const q=JSON.parse(body.input[1].content[0].text);
  if(q.brief?.stageReview||q.stageReview)reviews.push(q.brief?.stageReview||q.stageReview);
  const review=q.brief?.measurementReview||q.measurementReview;
  if(review){
   assert.deepEqual(q.brief?.known||q.known,{});
   assert.deepEqual(q.brief?.archiveChecks||q.checks,[]);
   reviews.push(review);
  }
  calls.push(q.roles?.[0].role||'synthesis');
  if(personal&&failedCode){
   const code=failedCode;failedCode=null;
   return new Response('data: {"type":"response.output_text.delta","delta":"SECRET_PART"}\n\ndata: '+
    JSON.stringify({type:'response.failed',response:{status:'failed',error:{code,message:'SECRET_DIAG'}}})+'\n\n',
    {headers:{'Content-Type':'text/event-stream'}});
  }
  if(calls.length===interruptAt)throw new TypeError('synthetic interruption');
  if(denied&&calls.length>=denyAt)return Response.json({error:{code:denied===429?'api_key_spend_limit_exceeded':'invalid_api_key'}},{status:denied});
  const batch=['Sakkaroz','Glikoz şurubu','Dekstroz','Fruktoz','İnvert şurup'];
  const data=q.requiredCount?{title:'Sentetik deneme',sourceNotes:[{id:'L1',note:'Ölçüm tekrarı',passage:'L1:1'}],formulations:batch.slice(q.existing.length,q.existing.length+q.requiredCount).map(x=>candidate(x))}:
   q.candidates?{reviews:q.candidates.map(x=>({id:x.id,verdict:'pilot',score:85,issue:'pilot denemesi',action:'ölçüm'}))}:
   q.roles?{reviews:q.roles.map(x=>({role:x.role,...require('./peer-fixture.cjs')(q,x.role),...(x.role==='science'?{findings:['İkinci ölçümü aynı koşullarda karşılaştırın.']}:{}),tests:['Referans örneğini tekrar ölçün.'],limitations:'Tesis koşulları doğrulanmadı.',sourceIds:['L1'],passage:x.role==='coordinator'?'L1:2':x.role==='science'?'L1:1':null,disposition:hold&&x.role==='safety'?'hold':'test'}))}:
   q.stageReview?{answer:'Kontrol numunesini aynı koşullarda izleyin.',stage:q.stageReview.stage,metric:'ph',reason:'Sıcaklık değişimi pH ölçümünü etkileyebilir.',risk:'Karşılaştırma yanıltıcı olabilir.',experiment:'İşlem öncesi ve sonrası iki örnek ayırın.',method:'Aynı sıcaklıkta kalibre edilmiş pH metreyle ölçün.',criterion:'Önceden onaylanmış sınırlar yoksa denemeyi tekrarlayın.',sourceIds:['L1'],passage:'L1:3'}:
   q.measurementReview?{answer:'Sentetik değerlendirme. Bağımsız tekrar gerekli.',investigations:q.measurementReview.topics.map(({id})=>({
    id,hypothesis:'Numune homojen olmayabilir.',alternative:'Ölçüm yöntemi farklı olabilir.',
    experiment:'İkinci numuneyi aynı yöntemle ölçün.',stop:'Yöntem doğrulanmadıysa karşılaştırmayın.',sourceIds:['L1']
   }))}:
   {answer:'Sentetik sonuç',ideas:[{id:'P1',decision:'test',why:'Örnek plan',risk:'Renk',trial:'Ölçüm',sourceIds:['L1'],passage:'L1:1'}]};
  if(q.roles)adjustReviews(data.reviews);
  else adjustOutput(data,q);
  if(personal){
   const text=JSON.stringify(data);
   const events=[{type:'response.output_text.delta',delta:text},
    {type:'response.completed',response:{model,status:'completed',usage:{input_tokens:21,output_tokens:5},output:[{type:'message',content:[{type:'output_text',text}]}]}}];
   return new Response(events.map(x=>'data: '+JSON.stringify(x)+'\n\n').join(''),{headers:{'Content-Type':'text/event-stream'}});
  }
  return Response.json({model,status:'completed',usage:{input_tokens:21,output_tokens:5},
   output:[{type:'message',content:[{type:'output_text',text:JSON.stringify(data)}]}]});
 };
 if(personal){
  const plan=require(path.join(root,'desktop/plan')).createPlan({enabled:true,request:global.fetch,verifyToken:async()=>'synthetic-user',
   redirect:'http://127.0.0.1:8888/auth/callback',hostId:'urn:uuid:'+crypto.randomUUID()});
  const state=new URL(plan.start()).searchParams.get('state');
  await plan.callback({client_id:'oaiapp_fixture',code:'fake',state});
  session=require(path.join(root,'desktop/plan-session')).connect({plan,limit,model,personalUse:true,creditsOff:true});
 }else session=require(path.join(root,'desktop/api-session')).create({model,limit,key,consent:'OPENAI API'});
 require(path.join(root,'expert-evidence')).collectEvidence=async()=>({sources:[{id:'L1',title:'Sentetik ölçüm çalışması',liveStatus:'retrieved',excerpt:'Sentetik renk ölçümü iki kez yapıldı. Görsel değerlendirme ayrıca kaydedildi. Numunede pH ölçümü aynı sıcaklıkta tekrarlandı.',url:'https://example.org/s'}]});
 require(path.join(root,'expert-connectors')).collectConnectors=async()=>{};
 const srv=require(path.join(root,'desktop/start')).launch({session,home,open:false});
 const [link]=await once(srv,'ready');
 const origin=new URL(link).origin;
 const check=s=>{if(s.includes(key)||s.includes('REFRESH_TEST_ONLY')||s.includes(process.env.CHEMLAB_ACCESS_TOKEN))throw Error('credential disclosure')};
 const stop=async()=>{
  srv.closeAllConnections();await new Promise(resolve=>srv.close(resolve));global.fetch=original;
  assert.ok(!session.key());assert.deepEqual(issues,[]);
  for(const name of fs.readdirSync(home,{recursive:true})){
   const file=path.join(home,name);if(!fs.statSync(file).isFile())continue;
   check(fs.readFileSync(file,'utf8'));fs.unlinkSync(file);
  }
  if(!personal)fs.rmdirSync(path.join(home,'operator-jobs'));fs.rmdirSync(home);
 };
 return {origin,link,catalog,request:original,check,calls,reviews,failStream:code=>{failedCode=code},revoked:()=>revoked,interrupt:n=>{interruptAt=n},deny:(n,at=0,stop=false)=>{denied=n;denyAt=at;hold=stop},stop};
}
module.exports=synthetic;
