'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),express=require('express');
const {once}=require('node:events'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {mount}=require('../expert');
const {replay,offer}=require('../expert-continuity');
Object.assign(process.env,{CHEMLAB_FACTORY_RD:'true',CHEMLAB_SPECIALIST_AGENTS:'true',CHEMLAB_MULTI_INSTANCE:'false',CHEMLAB_OPENAI_WEB_RESEARCH:'false',OPENAI_MODEL:'synthetic-model'});
require('../expert-connectors').collectConnectors=async()=>{};
const id='d'.repeat(32);
const payload={question:'PRIVATE berrak mor içecek, pH 3,4, 85 °C, 30 sn, 250 kg',mode:'openai',aim:'idea',consult:true};
const tick=()=>new Promise(r=>setTimeout(r,5));
async function fixture(t,{failAt=3,status=503,persistent=false,failTwice=false,hold=false}={}){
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
   admit:()=>true,status:()=>({openai:true}),paused:()=>paused,reserveProvider:()=>billed++,
   research:async()=>{searches++;return {sources:[{id:'L1',title:'Sentetik kaynak',url:'https://example.org/a',liveStatus:'retrieved',excerpt:'Test özeti'}]}},
   openai:async(_system,json)=>{
    const q=JSON.parse(json);calls.push(q);traces.push(q.roles?.[0].role||'synthesis');
    if(calls.length===failAt||failTwice&&calls.length===failAt+1)throw Object.assign(Error('PRIVATE'),{status});
    const data=q.roles?{reviews:q.roles.map(x=>({role:x.role,findings:['Sentetik bulgu'],tests:['Deney'],limitations:'Kontrol et',sourceIds:['L1'],disposition:x.role==='safety'&&hold?'hold':'test'}))}
      :{answer:'İnceleme tamamlandı',ideas:[{id:'P1',decision:'test',why:'Örnek plan',risk:'Renk',trial:'Ölçüm',sourceIds:['L1']}]};
    return {model:'synthetic-model',usage:{input:20,output:3},answer:JSON.stringify(data)};
   }});
  const s=app.listen(0,'127.0.0.1');servers.push(s);await once(s,'listening');
  base='http://127.0.0.1:'+s.address().port+'/api/expert';
 };
 await start();
 const run=async(body,token='one',endpoint=body===undefined?'/status':'',job=id)=>{
  const r=await fetch(base+endpoint,{method:body?'POST':'GET',headers:{'content-type':'application/json','X-Expert-Job':job,...(token?{authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined});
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
