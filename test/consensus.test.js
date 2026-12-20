'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),express=require('express'),crypto=require('node:crypto');
const {mount}=require('../draft'),Pilot=require('../public/pilot'),{analyse}=require('../public/brief');
const input={brief:'Berrak mor içecek pH 3,4, 85 °C, 30 sn, 250 kg'};
const brief=Pilot.summary(input,analyse(input),'Ekstrakt');
const option=(name,pct=100,form='Ekstrakt')=>({title:name,reason:'Teknik fark',process:'Sıra',equipment:'Tank',test:'Ton',criterion:'Pilot',risk:'Isı',rows:[{name,form,role:'Renk',pct,grams:2,explain:{why:'Renk sağlar',amount:'Pilot başlangıcı',instead:'Alternatif pilot',risk:'Ölçüm gerekir'}}]});
const design=(name,pct=100)=>({answer:'Pilot',ph:3.4,dose:null,alternatives:[option(name,pct)]});
const review=(status='pilot',n=1)=>({summary:'Bağımsız denetim',reviews:Array.from({length:n},(_,index)=>({index,verdict:status,issues:[{area:'kütle_dengesi',severity:status==='pilot'?'note':'critical',problem:'Kütle kontrolü',correction:'Dengeli pilot'}]}))});
async function harness(t,{responses,denyOnce=false,plan=false,research}={}){
 const app=express();app.use(express.json());const calls=[],reservations=[];let deny=denyOnce,granted=true;
 const provider=name=>async(system,input)=>{const data=JSON.parse(input);calls.push({name,system,data});const next=responses.shift();if(next instanceof Error)throw next;return {answer:JSON.stringify(next),usage:{total_tokens:10}}};
 if(plan)app.locals.plan={info:()=>({granted,models:['dynamic'],epoch:7}),validate:async()=>granted,review:async text=>{const index=text.indexOf('\n');return provider('plan')(text.slice(0,index),text.slice(index+1));}};
 mount(app,{auth:(q,r,n)=>q.get('authorization')?n():r.sendStatus(401),limit:(q,r,n)=>n(),status:()=>({openai:!plan,gemini:true}),admit:(names,res,charge)=>{if(deny&&names[0]==='gemini'){deny=false;res.status(429).json({retryAt:Date.now()+1000});return false;}if(charge)reservations.push(names[0]);return true;},openai:provider('openai'),gemini:provider('gemini'),research});
 const srv=app.listen(0,'127.0.0.1');await new Promise(r=>srv.once('listening',r));t.after(()=>{srv.close();srv.closeAllConnections()});
 const send=(body,authorization='test')=>fetch('http://127.0.0.1:'+srv.address().port+'/api/consensus',{method:'POST',headers:{'Content-Type':'application/json',...(authorization?{authorization}:{})},body:JSON.stringify(body)});
 const start=(depth='balanced',extra={})=>send({action:'start',requestId:crypto.randomUUID(),brief,mode:plan?'pair':'ensemble',model:plan?'dynamic':'',epoch:plan?7:null,depth,archiveChecks:[],...extra});
 const step=(state,auth)=>send({action:'next',requestId:state.requestId,stepToken:state.stepToken},auth);
 return {start,step,send,calls,reservations,revoke:()=>granted=false};
}
test('staged consensus: independent input, critique, revision, final audit, scaled exact candidate',async t=>{
 const h=await harness(t,{responses:[design('İlk'),design('Bağımsız'),review('revise'),design('Düzeltildi'),review()]});
 let s=await (await h.start()).json();assert.equal(s.stage,'design');
 for(let i=0;i<5;i++){const r=await h.step(s);assert.equal(r.status,200);s=await r.json();}
 assert.equal(s.stage,'done');const r=s.result;assert.equal(r.review.rounds,1);assert.equal(r.alternatives.length,1);assert.equal(r.alternatives[0].title,'Düzeltildi');assert.equal(r.alternatives[0].rows[0].grams,250000);assert.equal(r.providers.length,5);
 assert.deepEqual(h.calls.map(c=>c.name),['openai','gemini','gemini','openai','gemini']);
 assert.deepEqual(Object.keys(h.calls[1].data).sort(),['archiveChecks','brief']);assert.equal(h.calls[2].data.primary.alternatives[0].title,'İlk');assert.equal(h.calls[3].data.audit.reviews[0].verdict,'revise');assert.equal(h.calls[4].data.primary.alternatives[0].title,'Düzeltildi');
 assert.equal((await h.start('balanced',{archiveChecks:['PRIVATE']})).status,422);
});
test('local quota pause does not advance stage; second revision capped and invalid final excluded',async t=>{
 const h=await harness(t,{denyOnce:true,responses:[design('İlk'),design('Bağımsız'),review('revise'),design('Eksik',80),review('revise',0),design('Son'),review('reject')]});
 let s=await (await h.start('detail')).json();const old=s;
 s=await (await h.step(s)).json();assert.equal((await h.step(old)).status,409);
 assert.equal((await h.step(s,'other')).status,409);
 const paused=await h.step(s);assert.equal(paused.status,429);assert.equal(h.calls.length,1);
 for(let i=0;i<6;i++){const r=await h.step(s);assert.equal(r.status,200);s=await r.json();}
 assert.equal(h.calls.length,7);assert.equal(s.result.review.rounds,2);assert.equal(s.result.alternatives.length,0);assert.ok(s.result.conflicts.length);
});
test('malformed audit, provider failure and revoked plan never produce consensus',async t=>{
 const h=await harness(t,{responses:[design('İlk'),design('Bağımsız'),review('pilot',0)]});
 let s=await (await h.start()).json();s=await (await h.step(s)).json();s=await (await h.step(s)).json();
 assert.equal((await h.step(s)).status,502);assert.equal((await h.step(s)).status,409);
 const p=await harness(t,{plan:true,responses:[design('İlk')]});let j=await (await p.start()).json();j=await (await p.step(j)).json();p.revoke();assert.equal((await p.step(j)).status,409);assert.deepEqual(p.reservations,[]);
});

test('deep mode uses only public source records; rejects invented and conflicting audit decisions',async t=>{
 let queries=[];
 const h=await harness(t,{research:async q=>{queries.push(q);return [{title:'Synthetic open record',year:2025,url:'https://openalex.org/W1',abstract:'Synthetic abstract'},{title:'Invalid',url:'https://example.com/private'}];},responses:[design('İlk'),design('Bağımsız'),review('revise'),design('Son'),review()]});
 let s=await (await h.start('detail')).json();
 for(let i=0;i<5;i++){const r=await h.step(s);assert.equal(r.status,200);s=await r.json();}
 assert.equal(queries.length,1);assert.ok(!queries[0].includes('250'));assert.equal(s.result.review.sources.length,1);assert.equal(s.result.review.sources[0].id,'K1');
 assert.equal(h.calls[0].data.publicLiterature[0].abstract,'Synthetic abstract');assert.ok(!Object.hasOwn(h.calls[1].data.publicLiterature[0],'url'));assert.ok(!Object.hasOwn(h.calls[1].data,'primary'));
 const contradiction=review();contradiction.reviews[0].issues[0].severity='critical';
 const bad=await harness(t,{responses:[design('İlk'),design('Bağımsız'),contradiction]});
 s=await (await bad.start()).json();s=await (await bad.step(s)).json();s=await (await bad.step(s)).json();assert.equal((await bad.step(s)).status,502);
});
test('invalid mass or provider quota never yields an applicable shared recipe',async t=>{
 const h=await harness(t,{responses:[design('İlk'),design('Bağımsız'),review('revise'),design('Eksik',90),review('pilot',0)]});
 let s=await (await h.start()).json();
 for(let i=0;i<5;i++){const r=await h.step(s);assert.equal(r.status,200);s=await r.json();}
 assert.equal(s.result.alternatives.length,0);assert.ok(s.result.conflicts.length);
 const quota=Object.assign(Error('quota'),{status:429});
 const h2=await harness(t,{responses:[design('İlk'),quota]});
 s=await(await h2.start()).json();s=await(await h2.step(s)).json();
 const r=await h2.step(s);assert.equal(r.status,429);assert.equal((await r.json()).retryAt,undefined);assert.equal((await h2.step(s)).status,409);
});
