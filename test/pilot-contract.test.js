'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),express=require('express');
const {merge,mount}=require('../draft'),Pilot=require('../public/pilot'),{analyse}=require('../public/brief');
const input={brief:'Berrak mor içecek, pH 3,4, 85 °C, 30 sn, 250 kg'};
const b=Pilot.summary(input,analyse(input),'Ekstrakt');
const option=i=>({title:'A'+i,reason:'Teknik fark',process:'Karıştır',equipment:'Tank',test:'Ton',criterion:'Referans',risk:'Işık',
 rows:[{name:'A'+i,role:'Renk',pct:100,grams:1,form:'Ekstrakt'}]});
const result=(n,ph=3.4)=>({answer:'Pilot',ph,dose:null,alternatives:Array.from({length:n},(_,i)=>option(i))});
test('brief case, safety gate, theory and retention',()=>{
 assert.deepEqual([b.batchKg,b.ph,b.temp,b.seconds,b.color],[250,3.4,85,30,'mor']);
 assert.ok(Pilot.gaps({...b,form:'Belirsiz'}).length);
 assert.match(analyse(input).warnings.join(' '),/kırmızı/);
 const d=require('../public/engineering').spray({water:10,dry:10,moisture:5});
 assert.equal(d.theoretical.toFixed(3),'10.526');assert.equal(d.dryRecovery,null);
});
for(let n=0;n<=5;n++)test('candidate count '+n,()=>{
 const r=merge(b,[{name:'gemini',data:result(n)}]);assert.equal(r.alternatives.length,Math.min(4,n));
 if(n)assert.equal(r.alternatives[0].rows[0].grams,250000);
});
test('pH conflict, duplicates, mass imbalance, phase and form',()=>{
 const x=merge(b,[{name:'gemini',data:result(1)},{name:'openai',data:result(1,4)}]);
 assert.ok(x.conflicts.length);assert.equal(x.alternatives.length,1);
 for(const row of [{form:'oleoresin'},{pct:90}]){
 const data=result(1);Object.assign(data.alternatives[0].rows[0],row);
 assert.equal(merge(b,[{name:'gemini',data}]).alternatives.length,0)}
 for(const [brief,phase] of [['Tiramisu aromalı kuru karışım','dry_blend'],['Mayonez','o_w'],['Ketçap','water']])
 assert.equal(Pilot.summary({brief},analyse({brief}),'Toz').phase,phase);
});
test('HTTP pair, replay, invalid citation, offline, 401, 429 and only one provider',async t=>{
 const app=express();app.use(express.json());let err=0,calls=0,wrong=false,systems=[];
 const provider=async(system)=>{calls++;systems.push(system);if(err)throw Object.assign(Error(),{status:err});return {answer:JSON.stringify(result(2))}};
 const pass=(q,r,next)=>next();
 mount(app,{auth:(q,r,next)=>q.headers.authorization?next():r.sendStatus(401),limit:pass,admit:()=>true,status:()=>({gemini:true,openai:true}),gemini:provider,openai:()=>wrong?{answer:JSON.stringify({...result(1),answer:'https://fake.invalid'})}:provider()});
 const srv=app.listen(0,'127.0.0.1');await new Promise(r=>srv.once('listening',r));t.after(()=>srv.close());
 const send=(requestId=crypto.randomUUID(),auth=true,mode='ensemble',archiveChecks=[])=>fetch('http://127.0.0.1:'+srv.address().port+'/api/draft',{method:'POST',headers:{'Content-Type':'application/json',...(auth?{authorization:'synthetic'}:{})},body:JSON.stringify({requestId,mode,brief:b,model:'',depth:'balanced',epoch:null,archiveChecks})});
 const id=crypto.randomUUID();assert.equal((await send(id,false)).status,401);
 assert.equal((await (await send(id)).json()).providers.length,2);assert.equal((await send(id)).status,409);assert.equal(calls,2);
 assert.equal((await send(undefined,true,'gemini',['PRIVATE NAME'])).status,422);assert.equal(calls,2);
 assert.equal((await send(undefined,true,'gemini',['carrier'])).status,200);assert.match(systems.at(-1),/Taşıyıcı ve pigment/);
 wrong=true;const partial=await (await send()).json();assert.equal(partial.providers.filter(x=>x.status==='fulfilled').length,1);assert.equal(partial.alternatives.length,0);assert.match(partial.conflicts.join(' '),/Ortak inceleme tamamlanmadı/);
 assert.equal((await send(undefined,true,'openai')).status,502);
 err=429;assert.equal((await send(undefined,true,'gemini')).status,429);err=503;assert.equal((await send(undefined,true,'gemini')).status,502);
});
test('personal pair checks live access before reserving Gemini or starting either evaluation',async t=>{
 const app=express();app.use(express.json());let allowed=false,calls=0,reserved=0;
 const provider=async()=>{calls++;return {answer:JSON.stringify(result(1))}};
 app.locals.plan={info:()=>({epoch:7,models:['test'],granted:true}),validate:async()=>allowed,review:provider};
 const pass=(q,r,next)=>next();
 mount(app,{auth:pass,limit:pass,admit:(keys,res,charge)=>{if(charge)reserved++;return true},status:()=>({gemini:true}),gemini:provider});
 const srv=app.listen(0,'127.0.0.1');await new Promise(r=>srv.once('listening',r));t.after(()=>srv.close());
 const send=()=>fetch('http://127.0.0.1:'+srv.address().port+'/api/draft',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({requestId:crypto.randomUUID(),mode:'pair',brief:b,model:'test',depth:'balanced',epoch:7})});
 assert.equal((await send()).status,409);assert.deepEqual([reserved,calls],[0,0]);
 allowed=true;assert.equal((await send()).status,200);assert.deepEqual([reserved,calls],[1,2]);
});
