'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {prepare,normalize,mount}=require('../expert');
test('one sentence extraction works with no numeric data, only safe terms',()=>{
 const b=prepare({question:'Black carrot antosiyanin ekstraksiyonu yapmak istiyorum. Gizli müşteri ABC-123.'});
 assert.equal(b.extraction,true);assert.equal(b.basisKg,100);assert.equal(b.basisSource,'reference');
 assert.deepEqual(b.known,{});assert.ok(b.terms.includes('black carrot'));assert.ok(b.terms.includes('anthocyanin'));
 assert.doesNotMatch(JSON.stringify(b),/ABC|Gizli/);
});
test('glucose and a simple goal work without fill-in fields; user facts preserved',()=>{
 const b=prepare({question:'Glikoz ile berrak içecek pH 3,2, 85 °C, 30 sn',known:{ph:3.5,batchKg:2},technicalContext:'sıvı, sitrik asit; özel kod ABC'});
 assert.ok(b.terms.includes('glucose'));assert.equal(b.known.ph,3.5);assert.equal(b.known.temp,85);assert.equal(b.known.seconds,30);
 assert.equal(b.basisKg,100);assert.doesNotMatch(JSON.stringify(b),/ABC/);
});
const report=()=>({title:'Pilot',summary:'Önce test et',recommendation:'Sulu pilot',parameters:[{name:'pH',value:'pilot aralık',reason:'gerekçe',verify:'ölç'}],process:[{step:'Hazırla',equipment:'tank',settings:'pilot',reason:'gerekçe',check:'ölç'}],quality:[{test:'pH',method:'kalibre cihaz',target:'pilot hedef'}],verification:['ölç'],formulations:[{title:'pilot',rows:[{name:'Su',role:'çözücü',pct:90},{name:'Ekstrakt',role:'pigment',pct:10}]}]});
test('reference formula grams calculated only for balanced actual percentage rows',()=>{
 const b=prepare({question:'mor içecek'});const r=normalize(report(),b);assert.equal(r.formulations[0].rows[1].grams,10000);
 const broken=report();broken.formulations[0].rows[1].pct=8;assert.equal(normalize(broken,b).formulations[0].rows[0].grams,null);
});
test('dual expert endpoint calls both models without asking for missing fields and preserves review status',async()=>{
 let handler;const calls=[];mount({post(path,...fns){if(['/api/expert/preview','/api/expert/continue'].includes(path))return;assert.equal(path,'/api/expert');handler=fns.at(-1)}},{status:()=>({openai:true,gemini:true}),admit:()=>true,reserveProvider:p=>calls.push(p),openai:async(_s,input)=>{assert.match(input,/extraction/);return {answer:JSON.stringify(report())}},gemini:async()=>({answer:JSON.stringify({verdict:'revise',summary:'Pilot ayarı gerekli',findings:[{issue:'pH',action:'ölç'}]})})});
 const out={once(){},status(n){this.code=n;return this},json(d){this.data=d}};
 await handler({body:{question:'Black carrot antosiyanin ekstraksiyonu',mode:'ensemble'}},out);
 assert.deepEqual(calls,['openai','gemini']);assert.equal(out.data.ok,true);assert.equal(out.data.reviewed,false);assert.equal(out.data.audit.verdict,'revise');assert.equal(out.data.brief.basisSource,'reference');
});
test('missing provider blocks before calls; no implicit paid path',async()=>{
 let handler;mount({post(path,...fns){handler=fns.at(-1)}},{status:()=>({openai:false,gemini:true}),admit:()=>true,reserveProvider:()=>assert.fail('must not reserve')});
 const out={status(n){this.code=n;return this},json(d){this.data=d}};
 await handler({body:{question:'glikoz',mode:'ensemble'}},out);assert.equal(out.code,409);
 await handler({body:{question:'glikoz',mode:'local'}},out);assert.equal(out.code,400);
});

test('known dry feed and ratio compute theoretical solvent, not extract yield',()=>{
 const b=prepare({question:'siyah havuç ekstraksiyonu',known:{rawKg:10,ratio:8,cycles:2}});
 assert.deepEqual(b.charge,{perCycleKg:80,totalKg:160});assert.equal(b.basisKg,100);assert.equal(b.basisSource,'reference');
});

test('mobile client reconnects to a protected report without repeating the paid request',async()=>{
 const app=require('express')();app.use(require('express').json());
 let release,calls=0;
 const wait=new Promise(r=>{release=r});
 mount(app,{auth:(req,res,next)=>req.get('Authorization')==='Bearer test'?next():res.sendStatus(401),
  limit:(req,res,next)=>next(),admit:()=>true,status:()=>({openai:true}),reserveProvider:()=>{},
  openai:async(_,__,opts)=>{calls++;await wait;assert.equal(opts.signal.aborted,false);return {answer:JSON.stringify(report())}}});
 const server=app.listen(0,'127.0.0.1');await require('node:events').once(server,'listening');
 const url='http://127.0.0.1:'+server.address().port+'/api/expert';
 const run=(post=false,id='a'.repeat(32),token='test')=>fetch(url+(post?'':'/status'),{
  headers:{Authorization:'Bearer '+token,'X-Expert-Job':id,'Content-Type':'application/json'},
  method:post?'POST':'GET',body:post?JSON.stringify({mode:'openai',question:'Black carrot ekstraksiyonu'}):undefined});
 try{
  assert.equal((await run(true,'invalid')).status,400);
  assert.equal((await run(true)).status,202);
  assert.equal((await run(false,undefined,'wrong')).status,401);
  assert.equal((await run(false,'b'.repeat(32))).status,404);
  assert.equal((await run(true)).status,202);
  assert.equal((await run()).status,202);
  release();
  for(const post of [false,true]){
   const data=await (await run(post)).json();assert.ok(data.report);assert.equal(data.ok,true);
  }
  assert.equal(calls,1);
 }finally{release();server.close();server.closeAllConnections();}
});
test('async provider failures remain available after disconnect',async()=>{
 let post,get;
 mount({post:(p,...handlers)=>post=handlers.at(-1),get:(p,...handlers)=>get=handlers.at(-1)},
 {status:()=>({gemini:true}),admit:()=>true,reserveProvider:()=>{},gemini:async()=>{throw Object.assign(Error('private'),{status:429})}});
 const req={get:()=>'c'.repeat(32),body:{question:'glikoz',mode:'gemini'}};
 const res={status(n){this.code=n;return this},json(d){this.data=d}};
 await post(req,res);assert.equal(res.code,202);
 get(req,res);assert.equal(res.code,429);assert.doesNotMatch(res.data.error,/private/);
});
test('lost acknowledgement and a failed status check only retry GET',async()=>{
 const source=require('node:fs').readFileSync(require.resolve('../public/expert-panel.js'),'utf8');
 const start=source.indexOf(' async function watchReport(');
 const end=source.search(/^\s*(?:async\s+)?function install\(\)/m);
 assert.ok(start>=0&&end>start,'Cannot isolate the report watcher');
 const code=source.slice(start,end);
 const methods=[];let reportShown=false;
 const node={append(){},replaceChildren(){},scrollIntoView(){}};
 const watch=require('node:vm').runInNewContext(code+';watchReport',{
  busy:false,el:()=>node,make:()=>node,setBusy(){},controls:new Map(),AbortController,
  sessionStorage:{getItem:()=>'test',removeItem(){}},setTimeout:(fn,ms)=>{if(ms<12000)fn()},clearTimeout(){},
  fetch:async(path,opts)=>{
   methods.push(opts.method);
   if(methods.length<3)throw TypeError('Load failed');
   assert.equal(path,'/api/expert/status');
   return {ok:true,status:200,json:async()=>({ok:true,report:{}})};
  },showReport(){reportShown=true}
 });
 await watch({id:'d'.repeat(32),started:Date.now()},{question:'test'},true);
 assert.deepEqual(methods,['POST','GET','GET']);assert.ok(reportShown);
});

async function runProviders(mode,openai,gemini,options={}){
 let post;const calls=[];
 mount({post:(p,...handlers)=>post=handlers.at(-1)},{status:()=>({openai:true,gemini:true}),admit:()=>true,reserveProvider:p=>calls.push(p),openai,gemini,waitForRetry:async()=>{},...options});
 const out={status(code){this.code=code;return this},once(){},json(d){this.data=d}};
 await post({body:{mode,question:'mor içecek'}},out);
 return {...out,calls};
}
test('unusable primary allows exactly one independent Gemini draft, never a self-review',async()=>{
 for(const initial of [async()=>({answer:'{'}),async()=>({answer:'{}'}),async()=>{throw new DOMException('test','TimeoutError')}]){
  const r=await runProviders('ensemble',initial,async prompt=>{
   assert.match(prompt,/formulations/);return {answer:JSON.stringify(report())};
  });
  assert.deepEqual(r.calls,['openai','gemini']);assert.deepEqual(r.data.providers,['gemini']);
  assert.ok(r.data.report.formulations[0].balanced);assert.equal(r.data.reviewed,false);assert.equal(r.data.audit,null);
  assert.ok(['json','fields','timeout'].includes(r.data.fallback.code));
 }
});
test('both failures retain sanitized reasons and single mode stays single',async()=>{
 const limited=async()=>{throw Object.assign(Error('private'),{code:'OUTPUT_LIMIT'})};
 const blocked=async()=>{throw Object.assign(Error('private'),{status:403})};
 const r=await runProviders('ensemble',limited,blocked);
 assert.match(r.data.error,/OpenAI.*uzunluk.*Gemini.*reddedildi/);assert.doesNotMatch(r.data.error,/private/);
 const s=await runProviders('openai',limited,blocked);
 assert.deepEqual(s.calls,['openai']);assert.equal(s.data.code,'limit');
});

function compactPilot(){
 return {title:'Mor',summary:'Pilot',recommendation:'Ton taraması',formulations:[{
  title:'Mor pilot',targetPhase:'water',targetForm:'liquid_ws',kind:'colorant_preparation',
  rows:[['Su',90,'sıvı','water','taşıyıcı','denge','seyreltme','RO su','ölç'],['Siyah havuç',10,'WS','water','pigment','renk','ton','lahana','doz ayarı']],
  manufacturingSteps:[['Karıştır','Tank','20 °C','homojenlik','tortu','durdur','sırayla','ısı']],
  quality:[['Ton','CIELAB','referans']]
 }]};
}
test('compact tables derive shared sections and replace incomplete repeated pigment families',()=>{
 const x=compactPilot(),f=x.formulations[0],duplicate=structuredClone(f);
 duplicate.rows.reverse();duplicate.rows[0][1]=20;duplicate.rows[1][1]=80;
 duplicate.quality=[];x.formulations.unshift(duplicate);
 const r=normalize(x,prepare({question:'mor içecek'}));
 assert.equal(r.formulations.length,1);assert.ok(r.formulations[0].complete);
 assert.equal(r.formulations[0].rows[1].grams,10000);assert.equal(r.process[0].step,'Karıştır');
 assert.equal(r.parameters[0].verify,'tortu');assert.match(r.verification[0],/CIELAB/);
 f.rows[0][1]=70;assert.throws(()=>normalize(x,prepare({question:'mor içecek'})),/incomplete/);
});
test('a failed audit retains the AI recipe and labelled local choices without another paid generation',async()=>{
 const r=await runProviders('ensemble',async()=>({answer:JSON.stringify(compactPilot())}),async()=>{throw Object.assign(Error(),{status:503})});
 assert.deepEqual(r.calls,['openai','gemini','gemini']);assert.match(r.data.auditError,/503/);assert.equal(r.data.auditRetried,true);
 assert.equal(r.data.reviewed,false);assert.equal(r.data.report.formulations[0].title,'Mor pilot');
 assert.ok(r.data.report.formulations.filter(f=>f.localSupplement).length>=2);
});
test('offline beverage choices vary with target and preserve explicit source',()=>{
 const rd=require('../public/rd-engine');
 const options=q=>rd.localReport(rd.intent(q)).report.formulations;
 for(const q of ['mor içecek','kırmızı içecek']){
  const fs=options(q);assert.equal(fs.length,4);
  assert.ok(fs.every(f=>f.balanced&&f.complete&&f.phaseCheck.ok));
  assert.equal(new Set(fs.map(f=>f.rows.map(r=>r.name).sort().join('|'))).size,4);
 }
 assert.match(options('kırmızı içecek')[0].title,/turp/);
 assert.ok(!options('siyah havuç kırmızı içecek').some(f=>/turp/.test(f.title)));
});
test('only the remaining configured provider is admitted when the other is rate limited',async()=>{
 for(const only of ['gemini','openai']){
  let handler;const calls=[];
  const generate=async()=>({answer:JSON.stringify(compactPilot())});
  mount({post:(p,...h)=>handler=h.at(-1)},{status:()=>({openai:true,gemini:true}),paused:n=>n!==only,
   admit:names=>{assert.deepEqual(names,[only]);return true},reserveProvider:n=>calls.push(n),openai:generate,gemini:generate});
  const res={once(){},status(){return this},json(d){this.data=d}};
  await handler({body:{question:'mor içecek',mode:'ensemble'}},res);
  assert.deepEqual(calls,[only]);assert.deepEqual(res.data.providers,[only]);
  assert.equal(res.data.reviewed,false);assert.match(res.data.auditError||res.data.fallback.message,/kota/);
 }
});

test('503 audit retries once, preserves original draft, never repeats OpenAI',async()=>{
 let attempts=0,waits=[];
 const r=await runProviders('ensemble',async()=>({answer:JSON.stringify(compactPilot())}),async()=>{
  if(++attempts===1)throw Object.assign(Error(),{status:503,retryAfterMs:7000});
  return {answer:JSON.stringify({verdict:'approve',summary:'Pilot kontrolü',findings:[]})};
 },{waitForRetry:async ms=>waits.push(ms)});
 assert.deepEqual(r.calls,['openai','gemini','gemini']);assert.deepEqual(waits,[7000]);
 assert.equal(r.data.auditRetried,true);assert.equal(r.data.auditError,null);assert.equal(r.data.audit.verdict,'approve');
});
test('audit never retries quota errors, auth errors, long retry-after or newly paused budget',async()=>{
 for(const props of [{status:429},{status:401},{status:503,retryAfterMs:30000}]){
  const r=await runProviders('ensemble',async()=>({answer:JSON.stringify(compactPilot())}),async()=>{throw Object.assign(Error(),props)});
  assert.deepEqual(r.calls,['openai','gemini']);assert.equal(r.data.auditRetried,false);
 }
 let pause=false;
 const r=await runProviders('ensemble',async()=>({answer:JSON.stringify(compactPilot())}),async()=>{throw Object.assign(Error(),{status:503})},{paused:()=>pause,waitForRetry:async()=>{pause=true}});
 assert.deepEqual(r.calls,['openai','gemini']);assert.equal(r.data.auditRetried,false);
});
test('automatic color selection sends only safe target and catalogue guidance, not customer text',()=>{
 const b=prepare({question:'Gazoz için koyu mor. Özel müşteri GIZ-789'});
 assert.equal(b.colorSelection.target,'Koyu mor');assert.equal(b.intent.app,'beverage');
 assert.ok(b.colorSelection.candidates.some(c=>c.id==='spirulina'));
 assert.ok(b.terms.includes('Koyu mor'));assert.doesNotMatch(JSON.stringify(b),/GIZ-789/);
 assert.equal(prepare({question:'Siyah havuç mor renk'}).colorSelection,undefined);
 assert.equal(prepare({question:'Barbekü çeşnisi'}).colorSelection,undefined);
});
