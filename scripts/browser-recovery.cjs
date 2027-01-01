'use strict';
const {chromium}=require('playwright-core'),express=require('express');
const assert=require('node:assert/strict'),{once}=require('node:events');
const {mount}=require('../expert');
let count=0;
async function launch(port=0){
 const app=express();
 app.use(express.json());app.use(express.static('public'));
 app.get('/api/health',(_req,res)=>res.json({ok:true,openaiOnly:true,providers:{openai:true},aiConfigured:true,authRequired:true}));
 mount(app,{
  auth:(req,res,next)=>req.get('Authorization')==='Bearer synthetic-owner'?next():res.sendStatus(401),
  jobDirectory:null,limit:(_q,_s,n)=>n(),admit:()=>true,reserveProvider:()=>{},status:()=>({openai:true}),
  research:async()=>({sources:[{id:'A1',title:'Sentetik çalışma',type:'literature',url:'https://doi.org/10.1234/recovery',
   liveStatus:'retrieved',excerpt:'Örnek araştırma kaydı.'},{id:'B1',title:'PRIVATE',url:'https://example.org/',citationStatus:'excluded',excerpt:'bad'}]}),
  openai:async(s,p)=>{
   count++;assert.doesNotMatch(p,/PRIVATE|synthetic-owner/);
   await new Promise(()=>{});
  }
 });
 const srv=app.listen(port,'127.0.0.1');await once(srv,'listening');return srv;
}
const close=async srv=>{const closed=once(srv,'close');srv.close();srv.closeAllConnections();await closed};
async function main(){
 process.env.CHEMLAB_FACTORY_RD='false';
 let srv=await launch();
 const port=srv.address().port,base='http://127.0.0.1:'+port;
 const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH});
 try{
  for(const width of [320,390,1440]){
   const ctx=await browser.newContext({viewport:{width,height:910},serviceWorkers:'block'}),errors=[];
   const open=async(secret='synthetic-owner')=>{
    const p=await ctx.newPage();p.setDefaultTimeout(13000);
    await p.addInitScript(value=>sessionStorage.setItem('chemlab_access_token',value),secret);
    await p.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
    p.on('dialog',d=>d.accept());p.on('pageerror',e=>errors.push(e.message));
    await p.goto(base+'/#pilot');await p.locator('#rdComposer').waitFor({state:'attached'});return p;
   };
   const start=await open(),before=count;
   await start.evaluate(()=>{
    const id='chemlab_universal_workspace_v1',x=JSON.parse(localStorage.getItem(id)||'{}');
    localStorage.setItem(id,JSON.stringify({...x,brief:'prior approved text'}));
   });
   await start.locator('#universalBrief').fill('PRIVATE Berrak mor içecek pH 3,4, 85 °C, 30 sn, 250 kg');
   await start.getByRole('button',{name:'AI ile 100 kg reçete oluştur'}).click();
   await start.waitForFunction(()=>document.body.innerText.includes('1 çağrı. Ara kayıt bu cihazda şifrelendi.'));
   assert.equal(count,before+1);
   const initial=await start.evaluate(async()=>{
    const job=await window.StudioJobs.restore();
    return [job.intent.requested.batchKg,job.snapshot.checkpoint.sources.length,
     !/PRIVATE|synthetic-owner|Sentetik çalışma/.test(JSON.stringify(localStorage)),
     !JSON.stringify(job).includes('PRIVATE'),job.snapshot.activity.calls.length];
   });
   assert.deepEqual(initial,[250,1,true,true,1]);
   assert.equal(await start.evaluate(()=>JSON.parse(localStorage.getItem('chemlab_universal_workspace_v1')).brief),'prior approved text');
   await start.close();
   await close(srv);srv=await launch(port);
   const other=await open('different-secret');
   assert.equal(await other.evaluate(async()=>!!(await window.StudioJobs.restore())),false);
   assert.equal(await other.locator('#expertRecovery').count(),0);
   await other.evaluate(async()=>{await window.StudioJobs.save({id:'c'.repeat(32),started:Date.now()},window.StudioJobs.token())});
   const race=await other.evaluate(async()=>{
    const old=await StudioJobs.restore(),current=await StudioJobs.restore();
    const result={stage:'Güncel',checkpoint:{sources:[],reviews:[],ideas:[]}};
    const saved=await StudioJobs.capture(current,StudioJobs.token(),result);
    const stale=await StudioJobs.capture(old,StudioJobs.token(),{...result,stage:'Eski'});
    StudioJobs.forget(old);
    const restored=await StudioJobs.restore();
    return [saved,stale,restored.snapshot.stage,StudioJobs.owns(old,StudioJobs.token()),StudioJobs.owns(current,StudioJobs.token())];
   });
   assert.deepEqual(race,[true,false,'Güncel',false,true]);
   await other.close();
   const p=await open();await p.locator('#expertRecovery').waitFor();
   if(width===390){
    await p.locator('#expertResume').click();
    await p.getByText(/Rapor bulunamadı/).waitFor();
   }else{
    await ctx.setOffline(true);
    await p.locator('#expertRecovery summary').first().click();
   }
   const next=p.getByRole('button',{name:'Ara notlarla yerel pilota geç'});
   await next.waitFor();assert.equal(await p.getByText('Sentetik çalışma',{exact:true}).count(),1);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
   if(process.env.CHEMLAB_GUIDE==='1')await p.locator('.rdAdvice:visible').last().screenshot({path:'../../outputs/recover-'+width+'.png'});
   await next.click();
   await p.waitForFunction(()=>window.ChemExpert.latest()?.recovered);
   const saved=await p.evaluate(async()=>{
    const d=window.ChemExpert.latest();
    return [d.recovered.count,d.brief.known.batchKg,d.brief.known.ph,d.evidence.sources.some(s=>s.id==='A1'),!!await window.StudioJobs.restore()];
   });
   assert.deepEqual(saved,[1,250,3.4,true,false]);
   assert.equal(count,before+1);assert.deepEqual(errors,[]);
   await ctx.setOffline(false);
   const check=await open('different-secret');
   assert.equal(await check.evaluate(async()=>(await window.StudioJobs.restore()).id==='c'.repeat(32)),true);
   await ctx.close();
   console.log(width+' px · encrypted recovery, lost server state, source and targets preserved, no repeated model call');
  }
 }finally{await browser.close();await close(srv)}
}
main().catch(e=>{console.error(e);process.exitCode=1});
