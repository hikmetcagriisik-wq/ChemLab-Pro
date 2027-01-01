'use strict';
// Local application with controlled responses and no external requests.
const {chromium}=require('playwright-core'),express=require('express');
const {once}=require('node:events'),assert=require('node:assert/strict');

const app=express();app.use(express.json());app.use(express.static('public'));
app.get('/api/health',(_q,r)=>r.json({ok:true,providers:{openai:true},openaiOnly:true,aiConfigured:true,authRequired:true,factoryResearch:true,specialistAgents:true,specialistPlan:true,parallelPanels:true}));
const live=process.argv.includes('--live');
let calls=0,queries=0,billed=0,blocked=false,release,waiting,gate,conflict=false,failOnce=false;
process.env.CHEMLAB_FACTORY_RD=process.env.CHEMLAB_SPECIALIST_AGENTS='true';
process.env.CHEMLAB_OPENAI_WEB_RESEARCH='false';
require('../expert-connectors').collectConnectors=async()=>{};
require('../expert').mount(app,{
 status:()=>({openai:true}),admit:()=>true,reserveProvider:()=>billed++,panelBudget:(count,reserve)=>{if(blocked)return {code:429};if(reserve)billed+=count;return null},
 auth:(q,r,next)=>q.get('Authorization')==='Bearer synthetic-session'?next():r.sendStatus(401),limit:(_q,_r,n)=>n(),
 research:async()=>{queries++;return {sources:[{id:'L1',liveStatus:'retrieved',title:'Sentetik dayanak',excerpt:'Sentetik numune A ile karşılaştırıldı. İkinci pilotta renk farkı ölçüldü.',type:'literature',year:2025,url:'https://example.org/study'}]}},
 openai:async(_,json)=>{
  calls++;

  const input=JSON.parse(json);assert.doesNotMatch(json,/PRIVATE|NUM-01|synthetic-session|SYN-REF|SYN-OLD/);
  if(input.roles?.[0].role==='science'&&gate){waiting=true;await gate;waiting=false;
   if(failOnce){failOnce=false;throw Object.assign(Error('synthetic'),{status:503})}
  }
  const evidence=input.sources||input.evidence?.sources;
  assert.match(evidence[0].excerpt,/\[L1:2\] İkinci pilotta/);
  const result=input.roles?{reviews:input.roles.map(({role})=>({
   role,disposition:'test',...require('./peer-fixture.cjs')(input,role),tests:['Referansla kıyasla'],limitations:'Doğrulama gerekli.',sourceIds:['L1'],passage:role==='science'?'L1:1':null,
   ranges:role==='process'||role==='quality'?[{metric:'ph',stage:'application',unit:'pH',kind:'boundary',low:role==='process'&&conflict?5:3,high:role==='process'&&conflict?6:4}]:[]
  }))}:{answer:'Sentetik değerlendirme',ideas:[
   {id:'P1',decision:'test',why:'Suda dağılımı kıyasla.',risk:'Ton değişimi',trial:'Isıl işlemden önce ve sonra ölç.',sourceIds:['L1'],passage:'L1:2'},
   {id:'P2',decision:'exclude',why:'Ek kanıt gerekli.',risk:'Bulanıklık',trial:'Berraklığı kaydet.',sourceIds:[]}
  ]};
  return {answer:JSON.stringify(result),model:'synthetic-only',usage:{input:11,output:4}};
 }
});
(async()=>{
 const server=app.listen(0,'127.0.0.1');await once(server,'listening');
 const local='http://127.0.0.1:'+server.address().port,base=live?'https://chemlab-pro-zhxr.onrender.com':local;
 const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH});
 try{
  for(const width of [320,390,1440]){
   const context=await browser.newContext({serviceWorkers:'block',viewport:{width,height:900}});
   const p=await context.newPage(),errors=[],posts=[];
   let accepted=false;
   const click=name=>p.getByRole('button',{name,exact:true}).first().click();
   const fits=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'overflow '+width);
   p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(24000);
   await p.addInitScript(()=>sessionStorage.setItem('chemlab_access_token','synthetic-session'));
   p.on('dialog',d=>{
    if(d.message().includes('bir defalık devam')&&!d.message().includes('Proses kaydı korunur'))errors.push('lost panel');
    if(d.message().includes('İnceleme başlatılsın')){
     if(!d.message().includes('aynı anda')||!d.message().includes('En fazla 5')||d.message().includes('PRIVATE'))errors.push('invalid preview');
     if(!accepted)return d.dismiss();
    }
    return d.accept();
   });
   await p.route('**/*',async r=>{
    const req=r.request(),u=new URL(req.url());
    if(u.origin!==base)return r.abort();
    if(u.pathname.startsWith('/api/')){
     if(!['/api/health','/api/expert','/api/expert/preview','/api/expert/status','/api/expert/continue'].includes(u.pathname))return r.abort();
     if(req.method()==='POST'&&/SYN-REF|SYN-OLD/.test(req.postData()||''))errors.push('lot leaked');
     if(req.method()==='POST')posts.push([u.pathname,req.postDataJSON().parallelPanels]);
     if(live){
      const response=await r.fetch({url:local+u.pathname,maxRedirects:0});
      return r.fulfill({response});
     }
     return r.continue();
    }
    if(req.method()!=='GET'||req.headers().authorization){errors.push('unexpected external request');return r.abort()}
    return r.continue();
   });
   await p.goto(base+'/#pilot');await p.locator('#rdComposer').waitFor();
   const brief=p.locator('#universalBrief'),out=p.locator('#expertProjectOut'),option=p.locator('#rdParallelPanels');
   const before=calls,startQueries=queries;
   const strip=p.locator('#rdTargetStrip');
   await brief.fill('Dondurma −18 °C, 2 dk 30 sn, parti 0,25 ton');
   for(const expected of ['-18 °C','150 sn','250 kg'])assert.ok((await strip.innerText()).includes(expected));
   await fits();
   await brief.fill('Berrak mor içecek pH 3,4–4,2, 80–85 °C, parti 0 kg');
   await click('AI ile 100 kg reçete oluştur');
   await out.getByRole('alert').waitFor();
   await click('Çevrimdışı pilot oluştur');
   assert.match(await strip.innerText(),/tek bir sayısal hedef/);
   assert.equal(await brief.getAttribute('aria-invalid'),'true');
   assert.equal(await p.evaluate(()=>localStorage.getItem('chemlab_active_rd_v2')),null);
   await fits();
   await click('Fikir geliştir');
   await brief.fill('Berrak mor içecek pH 3,4, 85 °C, 2 dk 30 sn, parti 0,25 ton');
   assert.equal(await brief.getAttribute('aria-invalid'),'false');
   assert.equal(await strip.locator('strong').first().evaluate(n=>getComputedStyle(n).color==='rgb(25, 46, 55)'),true);
   if(!live&&width===390&&process.env.CHEMLAB_TARGET_GUIDE==='1'){
    const rect=await strip.evaluate(n=>{
     const a=document.querySelector('#rdComposer').getBoundingClientRect(),b=document.querySelector('.rdActions').getBoundingClientRect();
     return {x:a.x,y:a.y+scrollY,width:a.width,height:b.bottom-a.y};
    });
    await p.screenshot({path:'../../outputs/targets-v160.png',clip:rect,fullPage:true});
   }
   await brief.fill('PRIVATE berrak mor içecek pH 3,4, 85 °C, 2 dk 30 sn, parti 0,25 ton');
   assert.deepEqual(posts,[]);
   await p.evaluate(()=>{
    const d=ChemRD.localReport(ChemRD.intent(document.getElementById('universalBrief').value)),f=d.report.formulations[0];
    const trials=[1,2].map(n=>({v:1,id:'SYN-OLD'+n,at:new Date(2024,0,n).toISOString(),scope:PilotReview.identity(d,f),
     project:'SYN-OLD',revision:'SYN-OLD-v1',candidate:f.title,mode:'local',kg:250,sample:'old sample '+n,lot:'SYN-OLD',owner:'LAB',
     metric:'ph',unit:'pH',test:'SYN-OLD',method:'SYN-M',value:3.4,uncertainty:0.01,low:3.3,high:3.5,state:'inside'}));
    const lotReferences=[{v:1,id:'SYN-REF',at:new Date(2024,0,4).toISOString(),owner:'QA',reason:'SYN-REF',document:'SYN-REF',level:'lab',action:'adopt',trials:trials.map(t=>t.id)}];
    localStorage.setItem('chemlab.factory.v1',JSON.stringify({version:1,records:[],trials,lotReferences}));
   });
   await p.locator('.rdPairOptions>summary').click();
   assert.equal(await option.isChecked(),false);
   await option.check();await fits();
   blocked=true;await click('OpenAI ile fikir geliştir');
   await out.getByText(/aynı anda yer/).waitFor();
   assert.equal(calls,before);assert.equal(queries,startQueries);assert.equal(await option.isChecked(),false);
   blocked=false;await option.check();await click('OpenAI ile fikir geliştir');
   await p.waitForFunction(()=>document.querySelector('#rdParallelPanels').disabled===false);
   assert.equal(calls,before);assert.equal(queries,startQueries);
   accepted=true;failOnce=width===320;gate=new Promise(resolve=>{release=resolve});
   await option.check();await click('OpenAI ile fikir geliştir');
   const pair=out.locator('.rdLoading .rdPairLedger');
   await pair.locator('[data-state=done]').waitFor();
   assert.equal(waiting,true);assert.equal(calls,before+2);assert.equal(calls,billed);
   assert.deepEqual(await pair.locator('b').allTextContents(),['Çalışıyor','Yanıt alındı']);
   await fits();
   if(!live&&width===390&&process.env.CHEMLAB_PARALLEL_GUIDE==='1'){
    await pair.evaluate(n=>n.parentElement.parentElement.scrollIntoView({block:'center'}));
    await p.waitForTimeout(350);await p.screenshot({path:'../../outputs/parallel-390.png'});
   }
   release();gate=null;
   if(width===320){
    await out.getByText(/Proses kaydı korunur/).waitFor();await fits();
    assert.equal(calls,before+2);await click('Eksik aşamadan devam et');
   }
   await out.locator('.rdProposalCards').waitFor();
   await out.locator('.rdProposalCards .lotHint:visible').first().waitFor();
   assert.doesNotMatch(await out.locator('.rdProposalCards').innerText(),/SYN-REF|SYN-OLD/);
   const trace=out.locator('.rdProposalCards .claimPassage');
   await trace.locator('summary').click();
   assert.equal(await trace.locator('blockquote').innerText(),'İkinci pilotta renk farkı ölçüldü.');
   assert.equal(await trace.locator('a').getAttribute('href'),'https://example.org/study');
   await fits();
   if(!live&&width===390&&process.env.CHEMLAB_CLAIM_GUIDE==='1'){
    const card=out.locator('.rdProposalCards .rdIdeaItem').first();
    await card.scrollIntoViewIfNeeded();await p.waitForTimeout(400);await card.screenshot({path:'../../outputs/claim-v158.png'});
   }
   const ledger=out.locator('.claimReport').first();
   await ledger.locator('summary').first().click();
   await ledger.locator('.claimPassage summary').first().click();
   assert.equal(await ledger.locator('blockquote').innerText(),'Sentetik numune A ile karşılaştırıldı.');
   await fits();
   const total=width===320?6:5;
   assert.equal(calls,before+total);assert.equal(queries,startQueries+1);
   assert.equal(calls,billed);
   assert.equal(await option.isChecked(),false);
   if(width===320)assert.deepEqual(posts.pop(),['/api/expert/continue',undefined]);
   assert.deepEqual(posts.map(x=>x[0]),['/api/expert/preview','/api/expert/preview','/api/expert/preview','/api/expert']);
   assert.ok(posts.every(x=>x[1]===true));
   const pricing=out.locator('.rdFeasibility');
   const priorCalls=calls,priorPosts=posts.length;
   await pricing.locator(':scope > summary').click();
   assert.equal(await pricing.locator('[data-metric=kg]').inputValue(),'250');
   await pricing.locator('[data-metric=price]').first().fill('79123,56');
   await pricing.getByRole('button',{name:'Senaryoları hesapla'}).click();
   await pricing.locator('.feasibilityCard').first().waitFor();
   assert.equal(calls,priorCalls);assert.equal(posts.length,priorPosts);
   await fits();
   await click('Fikri yerel pilota aktar');await out.locator('.rdIdeaLink').first().waitFor();
   const data=await p.evaluate(()=>JSON.parse(localStorage.getItem('chemlab_active_rd_v2')).data);
   assert.equal(data.ideaLink.trace.key,'L1:2');
   assert.doesNotMatch(JSON.stringify(data),/79123/);
   assert.equal(await out.locator('.rdFeasibility[open]').count(),0);
   const carried=out.locator('.rdIdeaLink .claimPassage').first();
   await carried.locator('summary').click();
   assert.equal(await carried.locator('blockquote').innerText(),'İkinci pilotta renk farkı ölçüldü.');
   await fits();
   assert.deepEqual(data.brief.known,{ph:3.4,temp:85,seconds:150,batchKg:250});assert.equal(data.activity.calls.length,total);
   if(width!==320)assert.equal(data.evidence.specialists.parallel,true);
   else assert.equal(data.activity.calls[0].status,'http_503');
   const trial=out.locator('[data-trial]').first();
   await trial.locator('summary').first().click();
   await trial.locator('.lotBook summary').first().click();
   await trial.getByText(/SYN-REF · Etkin/).waitFor();
   await trial.getByLabel('Deney özelliği').selectOption('ph');
   await trial.getByText('Ölçüm öncesi tahmin',{exact:true}).click();
   for(const [name,value] of Object.entries({'Yöntem kodu':'SYN-M','Deney numunesi':'SYN-01','Deneyi yapan':'LAB',
    'Lot rumuzu (isteğe bağlı)':'L01','Deney alt sınırı':'3,3','Deney üst sınırı':'3,5','Beklediğiniz değer':'3,4','Tahmin hata payı ±':'0,1'}))
    await trial.getByLabel(name,{exact:true}).fill(value);
   await click('Tahmini sabitle');
   await trial.getByText('Bekleyen tahmine ölçüm gir',{exact:true}).click();
   for(const [name,value] of Object.entries({'İlk ölçüm (pH)':'3,35','Ölçüm belirsizliği ±':'0,02','Ölçen kişi rumuzu':'LAB'}))
    await trial.getByLabel(name,{exact:true}).fill(value);
   await click('İlk ölçümü kaydet');
   await trial.getByText('Hata payı içinde',{exact:true}).waitFor();
   const result=await p.evaluate(()=>JSON.parse(localStorage.getItem('chemlab.factory.v1')));
   assert.equal(result.forecasts[0].mode,'idea');assert.equal(result.forecasts[0].owner,'LAB');
   assert.equal(result.trials[0].revision,data.revisionId);assert.equal(result.trials[0].state,'inside');
   assert.equal(calls,before+total);assert.equal(posts.length,4);
   assert.deepEqual(errors,[]);await fits();await context.close();
   console.log(width,'px · synthetic parallel panels, refusal, cancel, ordering, activity, pilot transfer and measured forecast OK');
  }
 }finally{release?.();await browser.close();server.closeAllConnections();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});
