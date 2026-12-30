'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {spawn}=require('node:child_process'),{once}=require('node:events');
const {identity,createJournal,checkpoint}=require('../expert-journal');
const fixture=String.raw`
 const app=require('express')(),dir=process.argv[1];
 require('./expert-connectors').collectConnectors=async()=>{};
 let calls=0;
 app.use(require('express').json());
 app.get('/count',(_,res)=>res.json(calls));
 require('./expert').mount(app,{
  jobDirectory:dir,auth:(req,res,next)=>['Bearer one','Bearer two'].includes(req.get('Authorization'))?next():res.sendStatus(401),
  limit:(_q,_s,next)=>next(),status:()=>({openai:true}),admit:()=>true,reserveProvider:()=>{},
  research:async()=>({sources:[{id:'A1',title:'Synthetic study',url:'https://doi.org/10.1234/abc',liveStatus:'retrieved',excerpt:'Technical content'}]}),
  openai:async(_system,prompt,options)=>{
   calls++;
   if(prompt.includes('PRIVATE'))throw Error();
   if(process.argv[2]==='panels'&&calls===3)await new Promise(()=>{});
   if(process.argv[2].startsWith('panels')){
    const data=JSON.parse(prompt),{roles}=data;
    if(roles)return {answer:JSON.stringify({reviews:roles.map(x=>({role:x.role,disposition:'test',...require('./scripts/peer-fixture.cjs')(data,x.role),tests:['test'],limitations:'test',sourceIds:['A1']}))})};
   }
   if(process.argv[2]==='wait')await new Promise((_,reject)=>options.signal.addEventListener('abort',()=>reject(new Error('cancel')),{once:true}));
   return {answer:JSON.stringify({answer:'Synthetic private result'}),model:'test-only',usage:{input:8,output:4}};
  }
 });
 const srv=app.listen(0,'127.0.0.1',()=>process.send(srv.address().port));
 process.on('disconnect',()=>process.exit(0));
`;
const id='4'.repeat(32);
function scratch(t){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'chemlab-journal-'));
 t.after(()=>{for(const name of fs.readdirSync(dir))fs.unlinkSync(path.join(dir,name));fs.rmdirSync(dir)});
 return dir;
}
async function launch(dir,wait=false,panels=''){
 const factory=panels?'true':'false';
 const child=spawn(process.execPath,['-e',fixture,dir,panels||(wait?'wait':'complete')],{cwd:path.resolve(__dirname,'..'),stdio:['ignore','ignore','inherit','ipc'],
  env:{...process.env,CHEMLAB_MULTI_INSTANCE:'false',CHEMLAB_FACTORY_RD:factory,CHEMLAB_SPECIALIST_AGENTS:factory,CHEMLAB_OPENAI_WEB_RESEARCH:'false',AI_STRATEGY:'openai'}});
 const [port]=await once(child,'message');
 const url='http://127.0.0.1:'+port;
 // These tests deliberately kill listeners. Do not reuse a socket across the
 // restart or retry a failed POST, even if the OS reassigns the same port.
 const request=(route,init={})=>fetch(url+route,{...init,headers:{...init.headers,Connection:'close'}});
 return {stop:async()=>{if(child.exitCode!==null||child.signalCode)return;const done=once(child,'exit');child.kill();await done},
  resume:ticket=>request('/api/expert/continue',{method:'POST',headers:{Authorization:'Bearer one','X-Expert-Job':id,'Content-Type':'application/json'},body:JSON.stringify({ticket})}),
  count:()=>request('/count').then(r=>r.json()),
  run:(method='GET',token='one',key=id)=>request('/api/expert'+(method==='GET'?'/status':''),{
   method,headers:{Authorization:'Bearer '+token,'X-Expert-Job':key,'Content-Type':'application/json'},
   body:method==='POST'?JSON.stringify({question:'PRIVATE Siyah havuç pH 3,4',mode:'openai',consult:!wait}):undefined
  })};
}
test('a real child process restart restores completed work privately and never duplicates a model call', {timeout:20000}, async t=>{
 const dir=scratch(t);
 const first=await launch(dir);
 try{
  assert.equal((await first.run('POST')).status,202);
  const result=await (await first.run()).json();
  assert.equal(result.storage,'journal');assert.equal(result.answer,'Synthetic private result');
  assert.equal((await first.run('GET','two')).status,404);
  assert.equal(await first.count(),1);
 }finally{await first.stop()}
 const files=fs.readdirSync(dir);assert.equal(files.length,1);assert.ok(!files[0].includes(id));
 const file=path.join(dir,files[0]),buffer=fs.readFileSync(file);
 for(const secret of ['Bearer one',id,'PRIVATE','Synthetic private result'])assert.equal(buffer.includes(secret),false);
 const next=await launch(dir);
 try{
  assert.equal((await next.run('GET','wrong')).status,401);assert.equal((await next.run('GET','two')).status,404);
  assert.equal((await next.run('GET','one','5'.repeat(32))).status,404);
  for(const method of ['GET','POST']){
   const data=await (await next.run(method)).json();
   assert.equal(data.answer,'Synthetic private result');assert.equal(data.storage,'restored');assert.equal(data.activity.calls[0].input,8);
  }
  buffer[16]^=1;fs.writeFileSync(file,buffer);
  assert.equal((await (await next.run('POST')).json()).code,'unreadable');assert.equal(await next.count(),0);
 }finally{await next.stop()}
});
test('on interruption keep public evidence, distinguish cancellation, never replay an uncertain paid call', {timeout:20000}, async t=>{
 for(const cancel of [false,true]){
  const dir=scratch(t),first=await launch(dir,true);
  try{
   await first.run('POST');
   const pending=await (await first.run()).json();assert.ok(pending.pending);
   assert.equal(pending.checkpoint.sources[0].title,'Synthetic study');
   assert.equal(await first.count(),1);
   if(cancel)assert.equal((await first.run('DELETE')).status,410);
  }finally{await first.stop()}
  const next=await launch(dir,true);
  try{
   for(const method of ['GET','POST']){
    const r=await next.run(method),data=await r.json();
    assert.equal(r.status,cancel?410:409);assert.equal(data.code,cancel?'cancelled':'interrupted');
    if(cancel)assert.equal(data.checkpoint,undefined);else assert.equal(data.checkpoint.sources.length,1);
   }
   assert.equal(await next.count(),0);
  }finally{await next.stop()}
 }
});
test('journal expiry, safe directory and public checkpoint allowlist',t=>{
 const dir=scratch(t);let now=Date.now();
 const store=createJournal(dir,()=>now),ref=identity({get:()=> 'alpha'},id);
 store.write(ref,{v:1,code:200,until:now+1,data:{ok:true}});
 now++;assert.equal(store.read(ref),null);
 now+=4000000;store.prune();assert.deepEqual(fs.readdirSync(dir),[]);
 assert.throws(()=>createJournal(path.resolve('public')));
 assert.throws(()=>createJournal('relative'));
 const bad={id:'bad',title:'PRIVATE',url:'https://example.org/report?token=secret',liveStatus:'fetched',excerpt:'PRIVATE'};
 const snap=checkpoint({sources:[bad,{...bad,url:'javascript:void(0)'},{...bad,url:'https://example.org/',citationStatus:'excluded'}],specialists:{reviews:[
  {status:'unavailable',label:'PRIVATE'},{status:'completed',label:'role',findings:['one'],tests:['two'],token:'PRIVATE'}]}},
  [{balanced:true,complete:true,title:'trial',rows:[{name:'PRIVATE'}]}]);
 assert.deepEqual(snap.ideas,['trial']);assert.equal(snap.reviews.length,1);
 assert.doesNotMatch(JSON.stringify(snap),/PRIVATE|secret/);
});

test('killed worker after two panels requires fresh consent and runs only missing reviews and synthesis', {timeout:25000},async t=>{
 const dir=scratch(t),first=await launch(dir,false,'panels');
 try{
  assert.equal((await first.run('POST')).status,202);
  for(let i=0;i<120&&await first.count()!==3;i++)await new Promise(r=>setTimeout(r,10));
  assert.equal(await first.count(),3);
 }finally{await first.stop()}
 const second=await launch(dir,false,'panels-complete');
 try{
  const d=await (await second.run()).json();
  assert.equal(d.code,'interrupted');assert.equal(d.continuation.panels,2);assert.equal(d.continuation.maxCalls,3);
  assert.equal(await second.count(),0);
  assert.equal((await second.resume(d.continuation.ticket)).status,202);
  const r=await (await second.run()).json();
  assert.equal(r.ok,true);assert.equal(r.answer,'Synthetic private result');
  assert.equal(r.evidence.specialists.decision.peer.paired,r.evidence.specialists.requested-2);
  assert.equal(r.activity.calls[2].status,'interrupted');
  assert.equal(r.activity.calls.length,6);assert.equal(await second.count(),3);
  assert.equal((await second.resume(d.continuation.ticket)).status,409);
 }finally{await second.stop()}
});
