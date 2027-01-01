'use strict';
// Local application with controlled responses and no external requests.
const {chromium}=require('playwright-core'),express=require('express');
const {once}=require('node:events'),assert=require('node:assert/strict');

const app=express();app.use(express.json());app.use(express.static('public'));
app.get('/api/health',(_q,r)=>r.json({ok:true,providers:{openai:true},openaiOnly:true,aiConfigured:true,authRequired:true,factoryResearch:true,specialistAgents:true,specialistPlan:true}));
let calls=0,queries=0,stopAt=0,conflict=false;
process.env.CHEMLAB_FACTORY_RD=process.env.CHEMLAB_SPECIALIST_AGENTS='true';
process.env.CHEMLAB_OPENAI_WEB_RESEARCH='false';
require('../expert-connectors').collectConnectors=async()=>{};
require('../expert').mount(app,{
 status:()=>({openai:true}),admit:()=>true,reserveProvider:()=>{},
 auth:(q,r,next)=>q.get('Authorization')==='Bearer synthetic-session'?next():r.sendStatus(401),limit:(_q,_r,n)=>n(),
 research:async()=>{queries++;return {sources:[{id:'L1',liveStatus:'retrieved',title:'Sentetik dayanak',excerpt:'Sentetik veri',url:'https://example.org/study'}]}},
 openai:async(_,json)=>{
  calls++;
  if(calls===stopAt)throw Object.assign(Error('Synthetic failure'),{status:503});
  const input=JSON.parse(json);assert.doesNotMatch(json,/PRIVATE|NUM-01|synthetic-session/);
  const result=input.roles?{reviews:input.roles.map(({role})=>({
   role,disposition:'test',...require('./peer-fixture.cjs')(input,role),tests:['Referansla kıyasla'],limitations:'Doğrulama gerekli.',sourceIds:['L1'],
   ranges:role==='process'||role==='quality'?[{metric:'ph',stage:'application',unit:'pH',kind:'boundary',low:role==='process'&&conflict?5:3,high:role==='process'&&conflict?6:4}]:[]
  }))}:{answer:'Sentetik değerlendirme',ideas:[
   {id:'P1',decision:'test',why:'Suda dağılımı kıyasla.',risk:'Ton değişimi',trial:'Isıl işlemden önce ve sonra ölç.',sourceIds:['L1']},
   {id:'P2',decision:'exclude',why:'Ek kanıt gerekli.',risk:'Bulanıklık',trial:'Berraklığı kaydet.',sourceIds:[]}
  ]};
  return {answer:JSON.stringify(result),model:'synthetic-only',usage:{input:11,output:4}};
 }
});
(async()=>{
 const server=app.listen(0,'127.0.0.1');await once(server,'listening');
 const base='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH});
 try{
  for(const width of [320,390,1440]){
   const context=await browser.newContext({serviceWorkers:'block',viewport:{width,height:900}});
   const p=await context.newPage(),errors=[],posts=[];
   let deny=true;
   const click=name=>p.getByRole('button',{name,exact:true}).first().click();
   const fits=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'overflow '+width);
   p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(20000);
   await p.addInitScript(()=>sessionStorage.setItem('chemlab_access_token','synthetic-session'));
   p.on('dialog',d=>{
    if(d.message().includes('bir defalık devam')){
     assert.match(d.message(),/En fazla 3 ek çağrı/);assert.doesNotMatch(d.message(),/PRIVATE/);
     if(deny){deny=false;return d.dismiss()}
    }
    return d.accept();
   });
   await p.route('**/*',r=>{
    const q=r.request();if(new URL(q.url()).origin!==base)return r.abort();
    if(q.url().endsWith('/api/expert/continue'))posts.push(Object.keys(q.postDataJSON()));
    return r.continue();
   });
   await p.goto(base+'/#pilot');await p.locator('#rdComposer').waitFor();
   const brief=p.locator('#universalBrief'),out=p.locator('#expertProjectOut'),card=out.locator('.rdContinue');
   const before=calls,startQueries=queries;stopAt=before+3;
   await click('Fikir geliştir');
   await brief.fill('Berrak mor içecek pH 3,4, 85 °C, 30 sn, 250 kg');
   await click('OpenAI ile fikir geliştir');
   await card.waitFor();await fits();
   assert.equal(calls,before+3);assert.equal(queries,startQueries+1);
   assert.match(await card.innerText(),/2\/4 panel/);
   assert.equal(await p.evaluate(async()=>JSON.stringify(await StudioJobs.restore()).includes('ticket')),false);
   if(process.env.CHEMLAB_GUIDE==='1')await card.screenshot({path:'../../outputs/continue-'+width+'.png'});
   await click('Eksik aşamadan devam et');
   await card.getByText(/Devam onaylanmadı/).waitFor();
   assert.equal(calls,before+3);
   if(width===320){
    await brief.fill('Ketçap');await click('Eksik aşamadan devam et');
    await card.getByText(/kayıt değişti/).waitFor();
    assert.equal(posts.length,0);
   }
   if(width===390){
    await p.evaluate(()=>sessionStorage.setItem('chemlab_access_token','other'));
    await click('Eksik aşamadan devam et');await card.getByText(/kayıt değişti/).waitFor();
    assert.equal(posts.length,0);
   }
   await p.reload();
   await click('Yarım kalan raporu getir · yeni AI çağrısı yapmaz');
   await card.waitFor();assert.equal(calls,before+3);
   await click('Eksik aşamadan devam et');
   await out.locator('.rdProposalCards').waitFor();
   assert.equal(calls,before+6);assert.equal(queries,startQueries+1);
   assert.deepEqual(posts,[['ticket']]);
   await click('Fikri yerel pilota aktar');await out.locator('.rdIdeaLink').first().waitFor();
   const known=await p.evaluate(()=>JSON.parse(localStorage.getItem('chemlab_active_rd_v2')).data.brief.known);
   assert.deepEqual([known.batchKg,known.ph,known.temp,known.seconds],[250,3.4,85,30]);
   await fits();assert.deepEqual(errors,[]);
   assert.equal(await p.evaluate(async()=>!!await StudioJobs.restore()),false);
   if(width===390){
    await p.reload();await p.locator('#rdEditRequest').click();await click('Fikir geliştir');
    await brief.fill('Fıstık yeşili emülsiyon');
    stopAt=calls+3;
    await click('OpenAI ile fikir geliştir');await card.waitFor();
    await click('Devam iznini kaldır');
    await card.getByText(/Devam izni kaldırıldı/).waitFor();
    assert.equal(await card.getByRole('button').count(),0);assert.equal(calls,stopAt);
    await click('Aynı raporu kontrol et');
    await out.getByText(/Görev iptal edildi/).waitFor();
    assert.equal(calls,stopAt);assert.equal(posts.length,1);
   }
   await context.close();
   console.log(width,'px · duruş, onay, tek devam, aynı kaynak ve pilot geçti.');
  }
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});
