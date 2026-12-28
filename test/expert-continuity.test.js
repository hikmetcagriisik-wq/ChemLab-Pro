'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),express=require('express');
const {once}=require('node:events'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {mount}=require('../expert');
const {replay,offer}=require('../expert-continuity');
Object.assign(process.env,{CHEMLAB_FACTORY_RD:'true',CHEMLAB_SPECIALIST_AGENTS:'true',CHEMLAB_MULTI_INSTANCE:'false',CHEMLAB_OPENAI_WEB_RESEARCH:'false',OPENAI_MODEL:'synthetic-model'});
require('../expert-connectors').collectConnectors=async()=>{};
const id='d'.repeat(32);
const payload={question:'PRIVATE berrak mor içecek, pH 3,4, 85 °C, 30 sn, 250 kg',mode:'openai',aim:'idea',consult:true};
function candidate(name,extras={}){
 const row=(name,pct)=>({name,pct,role:'girdi',why:'pilot oran gerekçesi',effect:'işlev',form:'gıda tipi',phase:'water',substitutes:[{name:'ikame',condition:'KM yeniden hesapla'}]});
 return {title:name,kind:'colorant_preparation',targetForm:'liquid_ws',targetPhase:'water',balanced:true,complete:true,rows:[row(name,70),row('Su',30)],
 manufacturingSteps:Array.from({length:5},(_,n)=>({step:'Adım '+n,equipment:'Tank',settings:'20°C pilot',reason:'gerekçe',check:'ölçüm',correction:'dur ve ölç',execution:'ekle ve karıştır',record:'kayıt'})),
 quality:Array.from({length:4},(_,n)=>({test:'Test '+n,method:'analiz',target:'pilot kıyas'})),risks:['risk'],advantages:['avantaj'],disadvantages:['sınır'],critical:['durdurma'],useConditions:['kullanım'],phaseCheck:{ok:true},...extras};
}
const tick=()=>new Promise(r=>setTimeout(r,5));
async function fixture(t,{failAt=3,status=503,persistent=false,failTwice=false,hold=false,panelBudget=()=>null,intercept}={}){
 const calls=[],traces=[],servers=[];let searches=0,billed=0,paused=false;
 const dir=persistent?fs.mkdtempSync(path.join(os.tmpdir(),'chemlab-resume-')):undefined;
 t.after(()=>{
  for(const s of servers){s.closeAllConnections();s.close()}
  if(dir){for(const name of fs.readdirSync(dir))fs.unlinkSync(path.join(dir,name));fs.rmdirSync(dir)}
 });
 let base;
 const start=async()=>{
  const app=express();app.use(express.json());
  mount(app,{jobDirectory:dir,limit:(_q,_r,n)=>n(),auth:(q,r,n)=>q.get('authorization')?n():r.sendStatus(401),
   admit:()=>true,status:()=>({openai:true}),paused:()=>paused,reserveProvider:()=>billed++,panelBudget:(n,reserve)=>{
    const denial=panelBudget(n,reserve);
    if(reserve&&!denial)billed+=n;
    return denial;
   },
   research:async()=>{searches++;return {sources:[{id:'L1',title:'Sentetik kaynak',url:'https://example.org/a',liveStatus:'retrieved',excerpt:'Test özeti'}]}},
   openai:async(_system,json,options)=>{
    const q=JSON.parse(json);calls.push(q);traces.push(q.roles?.[0].role||'synthesis');
    const callNo=calls.length;
    if(intercept)await intercept(callNo,q,options.signal);
    if(callNo===failAt||failTwice&&callNo===failAt+1)throw Object.assign(Error('PRIVATE'),{status});
    const batch=['Sakkaroz','Glikoz şurubu','Dekstroz','Fruktoz','İnvert şurup'];
    const data=q.requiredCount?{title:'Sentetik deneme',formulations:batch.slice(q.existing.length,q.existing.length+q.requiredCount).map(x=>candidate(x))}:
      q.candidates?{reviews:q.candidates.map(x=>({id:x.id,verdict:'pilot',score:85,issue:'pilot denemesi',action:'ölçüm'}))}:q.roles?{reviews:q.roles.map(x=>({role:x.role,...require('../scripts/peer-fixture.cjs')(q,x.role),tests:['Deney'],limitations:'Kontrol et',sourceIds:['L1'],disposition:x.role==='safety'&&hold?'hold':'test'}))}
      :{answer:'İnceleme tamamlandı',ideas:[{id:'P1',decision:'test',why:'Örnek plan',risk:'Renk',trial:'Ölçüm',sourceIds:['L1']}]};
    return {model:'synthetic-model',usage:{input:20,output:3},answer:JSON.stringify(data)};
   }});
  const s=app.listen(0,'127.0.0.1');servers.push(s);await once(s,'listening');
  base='http://127.0.0.1:'+s.address().port+'/api/expert';
 };
 await start();
 const run=async(body,token='one',endpoint=body===undefined?'/status':'',job=id,method)=>{
  const r=await fetch(base+endpoint,{method:method||(body?'POST':'GET'),headers:{'content-type':'application/json',...(job===null?{}:{'X-Expert-Job':job}),...(token?{authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined});
  return {status:r.status,data:r.status===401?null:await r.json()};
 };
 const next=(ticket,token='one',other={},job=id)=>run({ticket,...other},token,'/continue',job);
 async function end(){
  for(let i=0;i<100;i++){const r=await run();if(r.status!==202)return r;await tick()}
  throw Error('pending');
 }
 return {calls,traces,start,next,run,end,dir,pause:v=>paused=v,totals:()=>[calls.length,billed,searches]};
}
for(const persistent of [false,true])test('explicit continuity · '+(persistent?'encrypted server restart':'memory')+' · no re-search, scope replacement or duplicate charge',async t=>{
 const a=await fixture(t,{persistent});
 assert.equal((await a.run(payload)).status,202);
 const error=await a.end();assert.equal(error.status,502);assert.equal(error.data.code,'http_503');
 const plan=error.data.continuation;
 assert.deepEqual([plan.mode,plan.panels,plan.steps,plan.maxCalls,plan.sources],['idea',2,0,3,1]);
 assert.doesNotMatch(JSON.stringify(error),/PRIVATE|stockReference|continuity|auxiliaryPreferences/);
 if(persistent){
  for(const name of fs.readdirSync(a.dir))assert.doesNotMatch(fs.readFileSync(path.join(a.dir,name),'utf8'),/Sentetik|PRIVATE|Bearer|stockReference/);
  await a.start();
 }
 const id=plan.ticket;
 assert.equal((await a.next(id,'')).status,401);
 assert.equal((await a.next(id,'two')).status,409);
 assert.equal((await a.next(id,'one',{},'0'.repeat(32))).status,409);
 assert.equal((await a.next(id,'one',{question:'edited'})).status,409);
 assert.equal((await a.next('b'.repeat(32))).status,409);
 assert.equal((await a.run(payload)).status,502);
 a.pause(true);assert.equal((await a.next(id)).status,409);a.pause(false);
 assert.deepEqual(a.totals(),[3,3,1]);
 const pair=await Promise.all([a.next(id),a.next(id)]);
 assert.deepEqual(pair.map(x=>x.status).sort(),[202,409]);
 const r=await a.end();assert.equal(r.status,200);assert.equal(r.data.ideas[0].id,'P1');
 assert.deepEqual(a.totals(),[6,6,1]);assert.equal(a.traces[2],a.traces[3]);
 assert.equal(a.calls[5].known.batchKg,250);assert.equal(a.calls[5].known.ph,3.4);
 assert.equal(a.calls[5].comparison.state,'test');assert.doesNotMatch(JSON.stringify(a.calls),/PRIVATE|Bearer|ticket/);
 assert.equal(r.data.activity.calls.length,6);assert.equal(r.data.activity.calls[2].status,'http_503');
 assert.equal(r.data.continuation,undefined);
 if(persistent)await a.start();
 assert.equal((await a.next(id)).status,409);assert.equal((await a.run()).status,200);
});
test('only one explicit continuation is allowed after a second failure',async t=>{
 const a=await fixture(t,{failAt:5,failTwice:true});await a.run(payload);
 const {ticket,panels,maxCalls}=(await a.end()).data.continuation;
 assert.deepEqual([panels,maxCalls],[4,1]);
 await a.next(ticket);assert.equal((await a.end()).data.continuation,undefined);
 assert.equal((await a.next(ticket)).status,409);assert.deepEqual(a.totals(),[6,6,1]);
});
test('hold after resumed production prevents drafting',async t=>{
 const a=await fixture(t,{hold:true});await a.run({...payload,consult:false});
 const plan=(await a.end()).data.continuation;
 assert.deepEqual([plan.mode,plan.maxCalls],['design',11]);
 await a.next(plan.ticket);
 const r=await a.end();assert.equal(r.data.status,'hold');assert.equal(r.data.report.formulations.length,0);
 assert.deepEqual(a.totals(),[5,5,1]);
});
test('no continuation for access, 429, multi-instance, expired or changed deployment',async t=>{
 for(const status of [401,403,429]){
  const a=await fixture(t,{status});await a.run(payload);
  assert.equal((await a.end()).data.continuation,undefined);
  assert.equal((await a.next('0'.repeat(32))).status,409);assert.deepEqual(a.totals(),[3,3,1]);
 }
 const work=require('../expert-continuity').create({});work.evidence={sources:[]};
 const job={continuity:work,code:409,data:{code:'interrupted'},until:Date.now()+100000};
 assert.ok(offer(job));assert.equal(offer(job,job.until),undefined);
 process.env.CHEMLAB_MULTI_INSTANCE='true';assert.equal(offer(job),undefined);process.env.CHEMLAB_MULTI_INSTANCE='false';
 process.env.OPENAI_MODEL='changed';assert.equal(offer(job),undefined);process.env.OPENAI_MODEL='synthetic-model';
});
test('factory checkpoints reuse normalized results only for matching step and input',async()=>{
 const rows=[];replay(rows)('audit',{id:4}).save({verdicts:[{score:80}]});
 const fresh=replay(rows)('audit',{id:4}).value;fresh.verdicts[0].score=0;
 assert.equal(rows[0].value.verdicts[0].score,80);
 assert.throws(()=>replay(rows)('audit',{id:3}));assert.throws(()=>replay(rows)('design',{id:4}));
});

test('production resumes an interrupted audit on the same five designs after remount without redisclosing drafts',async t=>{
 const a=await fixture(t,{failAt:7,persistent:true});
 await a.run({question:'PRIVATE E150A sıfırdan üret',mode:'openai'});
 const failed=await a.end(),plan=failed.data.continuation;
 assert.equal(failed.status,502);assert.equal(a.calls[6]?.candidates?.length,5);
 assert.deepEqual([plan.panels,plan.steps,plan.mode,plan.maxCalls],[4,2,'design',7]);
 assert.doesNotMatch(JSON.stringify(failed),/"formulations"|"factorySteps"|"rows"|PRIVATE/);
 await a.start();
 assert.equal((await a.next(plan.ticket)).status,202);
 const result=await a.end();assert.equal(result.status,200);
 assert.deepEqual(a.calls[6],a.calls[7]);
 assert.equal(result.data.factory.reviewed,5);
 assert.ok(result.data.report.formulations.every(x=>x.balanced&&x.factoryReview.verdict==='pilot'));
 assert.deepEqual(a.totals(),[8,8,1]);
});
test('cancellation permanently revokes outstanding continuation permission',async t=>{
 const a=await fixture(t,{persistent:true});
 await a.run(payload);const failed=await a.end(),plan=failed.data.continuation;
 await a.start();
 const r=await a.run(null,'one','',id,'DELETE');assert.equal(r.status,410);
 await a.start();assert.equal((await a.next(plan.ticket)).status,409);
 assert.equal((await a.run()).status,410);assert.deepEqual(a.totals(),[3,3,1]);
});

const parallel={...payload,parallelPanels:true};
async function waitFor(fn){
 for(let k=0;k<200;k++){if(await fn())return;await tick()}
 throw Error('condition not met');
}
test('concurrent design and process are independent, charged once, and joined in logical order',async t=>{
 const release={},budget=[];release.promise=new Promise(resolve=>{release.resolve=resolve});
 const a=await fixture(t,{failAt:0,panelBudget:(n,r)=>{budget.push([n,r]);return null},intercept:i=>i===1?release.promise:null});
 t.after(()=>release.resolve());
 const plan=await a.run(parallel,'one','/preview');
 assert.equal(plan.data.plan.parallelPanels,true);assert.equal(plan.data.plan.maxCalls,5);
 assert.deepEqual(a.totals(),[0,0,0]);
 assert.equal((await a.run(parallel)).status,202);
 await waitFor(async()=>!!(await a.run()).data.checkpoint?.reviews.length);
 const partial=await a.run(parallel);
 assert.deepEqual(partial.data.activity.calls.map(x=>x.status),['pending','completed']);
 assert.deepEqual(budget,[[2,false],[2,false],[2,true]]);
 assert.deepEqual(a.totals(),[2,2,1]);
 assert.deepEqual(a.calls[0].previous,[]);assert.deepEqual(a.calls[1].previous,[]);
 assert.deepEqual(a.calls[0].brief,a.calls[1].brief);
 assert.doesNotMatch(JSON.stringify(a.calls),/PRIVATE|parallelPanels/);
 release.resolve();
 const result=await a.end();
 assert.equal(result.status,200);
 assert.equal(result.data.evidence.specialists.parallel,true);
 assert.deepEqual(a.calls[2].previous.map(r=>r.role),a.calls.slice(0,2).flatMap(c=>c.roles.map(x=>x.role)));
 assert.equal(a.calls[3].previous.at(-1).role,'independent');
 assert.deepEqual(a.totals(),[5,5,1]);
});
test('out-of-order saved panel survives a restart, continuation runs only the missing sibling and downstream steps',async t=>{
 const a=await fixture(t,{failAt:1,persistent:true});
 await a.run(parallel);
 const failed=await a.end(),plan=failed.data.continuation;
 assert.equal(failed.status,502);assert.equal(plan.panels,1);assert.equal(plan.maxCalls,4);assert.equal(plan.retainedPanel,'process');
 assert.deepEqual(failed.data.activity.calls.map(x=>x.status),['http_503','completed']);
 assert.ok(failed.data.checkpoint.reviews.length);
 await a.start();assert.equal((await a.next(plan.ticket)).status,202);
 const result=await a.end();assert.equal(result.status,200);
 assert.deepEqual(a.traces,['science','process','science','independent','coordinator','synthesis']);
 assert.deepEqual(a.totals(),[6,6,1]);
 assert.equal((await a.next(plan.ticket)).status,409);
});
test('parallel production honors a safety stop before drafting and completes real workflow with synthetic designs',async t=>{
 for(const hold of [false,true]){
  const a=await fixture(t,{failAt:0,hold});
  await a.run({question:'E150A sıfırdan üret',mode:'openai',parallelPanels:true});
  const r=await a.end();assert.equal(r.status,200);
  assert.equal(r.data.report.formulations.length,hold?0:5);
  assert.deepEqual(a.totals(),hold?[4,4,1]:[7,7,1]);
 }
});
test('two requests require paired admission before research and again before dispatch',async t=>{
 for(const late of [true,false]){
  const a=await fixture(t,{panelBudget:(n,reserve)=>reserve===late?{code:429}:null});
  const preview=await a.run(parallel,'one','/preview');assert.equal(preview.data.plan.parallelPanels,late);
  const first=await a.run(parallel);
  const r=late?await a.end():first;assert.equal(r.status,429);
  assert.deepEqual(a.totals(),[0,0,late?1:0]);assert.equal(r.data.continuation,undefined);
 }
});
test('simultaneous 429 or authorization failure blocks all new calls, never retried',async t=>{
 for(const status of [401,429]){
  const a=await fixture(t,{failAt:1,status});
  await a.run(parallel);const r=await a.end();
  assert.equal(r.data.continuation,undefined);assert.deepEqual(a.totals(),[2,2,1]);
  assert.deepEqual(r.data.activity.calls.map(x=>x.status),['http_'+status,'completed']);
  assert.equal(r.data.activity.calls[1].output,3);
 }
});
test('one cancellation stops both running panels, no later checkpoint or restart',async t=>{
 let stops=0;
 const a=await fixture(t,{failAt:0,intercept:(_i,_q,signal)=>new Promise((_,reject)=>{
  signal.addEventListener('abort',()=>{stops++;reject(signal.reason)},{once:true});
 })});
 await a.run(parallel);await waitFor(()=>a.calls.length===2);
 assert.equal((await a.run(null,'one','',id,'DELETE')).status,410);
 await waitFor(()=>stops===2);
 const r=await a.run();assert.equal(r.status,410);assert.equal(r.data.checkpoint,undefined);assert.equal(r.data.continuation,undefined);
 assert.deepEqual(a.totals(),[2,2,1]);
});
test('rolling provider guard reserves two units together, including the later retry boundary',()=>{
 const {createBudget}=require('../provider-budget');
 const env={OPENAI_MODEL:'mock',CHEMLAB_OPENAI_ENABLED:'true',CHEMLAB_OPENAI_RPD:'4',CHEMLAB_OPENAI_RPM:'2'};
 let time=1;const b=createBudget(()=>time,env),pair=['openai','openai'];
 assert.equal(b.check(['openai'],true),null);time=100;
 assert.equal(b.check(pair,true).retryAt,60001);assert.equal(b.status('openai').minuteLeft,1);
 b.check(['openai'],true);assert.equal(b.check(pair,true).retryAt,60100);
 time=60100;assert.equal(b.check(pair,true),null);assert.equal(b.status('openai').dayLeft,0);
 assert.equal(b.check(pair,true).retryAt,86400100);
 assert.equal(b.check([...pair,'openai'],true).code,409);
});
test('pair selection requires a tracked single-instance job and never increases the web ceiling',async t=>{
 const checks=[],a=await fixture(t,{panelBudget:(n,r)=>{checks.push([n,r]);return null}});
 assert.equal((await a.run(parallel,'one','',null)).status,409);
 process.env.CHEMLAB_OPENAI_WEB_RESEARCH='true';
 try{
  const plan=await a.run(parallel,'one','/preview');assert.equal(plan.data.plan.maxCalls,6);
  assert.deepEqual(checks,[[3,false]]);
  process.env.CHEMLAB_MULTI_INSTANCE='true';
  assert.equal((await a.run(parallel)).status,409);assert.deepEqual(a.totals(),[0,0,0]);
 }finally{process.env.CHEMLAB_MULTI_INSTANCE='false';process.env.CHEMLAB_OPENAI_WEB_RESEARCH='false'}
});
test('malformed paired response stops review before a third invocation',async()=>{
 let attempts=0;const panels=[];
 await assert.rejects(require('../expert-specialists').runSpecialists({brief:{terms:[]},evidence:{sources:[]},reservePair:()=>{},panels,
  call:async()=>({answer:++attempts===1?'invalid':'{"reviews":[]}'})}),SyntaxError);
 assert.equal(attempts,2);assert.equal(panels[0],undefined);assert.ok(panels[1].every(r=>r.status==='incomplete'));
});
