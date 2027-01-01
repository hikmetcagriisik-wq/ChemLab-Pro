'use strict';
const {chromium,webkit}=require('playwright-core'),express=require('express');
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),{once}=require('node:events');
const mobile=process.env.CHEMLAB_TEST_WEBKIT==='1';
const pass='synthetic-test-profile';
const dir=path.resolve(process.argv[2]||'.');
async function sample(){
 const P=require(path.join(dir,'public/projects')),D=require(path.join(dir,'public/drying')),R=require(path.join(dir,'public/rd-engine'));
 const T=require(path.join(dir,'public/pilot-review')),M=require(path.join(dir,'public/measurement-review'));
 const d=R.localReport(R.intent('Spirulina sprey kurutma 250 kg'));
 d.projectId='TEST';d.revisionId='REV1';
 const f=d.report.formulations[0],source=D.spraySource(d,f,250);
 const measured={feedKg:250,feedKM:15,powder:30,powderMoisture:5,feedStrength:10,powderStrength:60};
 const process={machine:'Test',atomizer:'Disk',inlet:140,outlet:75,rate:125,minutes:120,aw:0.4,awTemp:20};
 const p=P.appendSpray(null,{runCode:'D-01',lot:'L-01',date:'2026-05-05',owner:'Test',method:'Test 1',code:'N-01',
  acceptance:'Test ölçütü',confirmed:true,studio:{source,measured,process}});
 const run=p.events[2],pin=await M.sourcePin(p,run),review=M.forSpray(run.studio);
 const trace=M.proposal({kind:'spray',id:run.id,pin,review},
  {id:'wet_powder',hypothesis:'Besleme değişimi',alternative:'Ölçüm farkı',experiment:'Ayrı numuneyi karşılaştırın.',stop:'Ölçüm koşulları farklıysa durun.'});
 const row={v:1,id:'a',at:new Date().toISOString(),scope:T.identity(d,f),project:d.projectId,revision:d.revisionId,mode:'local',
  kg:250,candidate:f.title,lot:'L-01',sample:'N-02',owner:'Test',method:'M',metric:'moisture',unit:'%',test:'OpenAI önerisi · '+M.summary(review).topics[0].observation+' · Ayrı numuneyi karşılaştırın.',
  low:2,high:4,value:4.4,uncertainty:.1,state:'outside',investigation:{...trace,verdict:'undecided',reason:'Tek numune yeterli değil.'}};
 return {p,book:{version:1,records:[],trials:[row]}};
}
(async()=>{
 const app=express();app.use(express.static(path.join(dir,'public')));
 const server=app.listen(0,'127.0.0.1');await once(server,'listening');
 const base='http://127.0.0.1:'+server.address().port;
 let browser;
 try{
  browser=mobile?await webkit.launch():await chromium.launch({executablePath:process.env.BROWSER_PATH});
  for(const width of [320,390,1440]){
   const errors=[],outgoing=[],{p,book}=await sample();
   const create=async(seed)=>{
    const ctx=await browser.newContext({viewport:{width,height:920},serviceWorkers:'block',isMobile:mobile,hasTouch:mobile});
    const page=await ctx.newPage();page.setDefaultTimeout(15000);
    page.on('pageerror',e=>errors.push(e.name));
    await ctx.route('**/*',r=>{
     const req=r.request();
     if(req.method()!=='GET'){outgoing.push(req.method());return r.abort()}
     return new URL(req.url()).origin===base?r.continue():r.abort();
    });
    await page.goto(base);
    const memory=page.locator('#trialMemory');
    await memory.waitFor({state:'attached'});
    if(seed)await page.evaluate(async({p,book})=>{
     await ChemProjects.repository(indexedDB).restore(p);
     localStorage.setItem('chemlab.factory.v1',JSON.stringify(book));
    },{p,book});
    await ctx.setOffline(true);
    await page.locator('[data-rd-go=kayit]').click();await memory.locator(':scope > summary').click();
    const box=memory.locator('.linkedBackup');
    await box.locator(':scope > summary').click();
    const fit=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
    const password=value=>box.getByLabel('Bağlı yedek parolası').fill(value);
    const click=name=>box.getByRole('button',{name,exact:true}).click();
    const state=()=>page.evaluate(async()=>[(await ChemProjects.repository(indexedDB).all()).length,
     JSON.parse(localStorage.getItem('chemlab.factory.v1')||'{}').trials?.length||0]);
    const file=async(bytes,value=pass)=>{
     await password(value);
     await box.locator('input[type=file]').setInputFiles({name:'test.clpb',mimeType:'application/octet-stream',buffer:bytes});
    };
    return {page,box,ctx,fit,password,click,state,file,memory};
   };
   const first=await create(true);
   await first.password(pass);await first.fit();
   const [download]=await Promise.all([first.page.waitForEvent('download'),first.click('Bağlı yedeği indir')]);
   const bytes=await fs.readFile(await download.path());assert.equal(bytes.includes(Buffer.from('N-02')),false);
   assert.equal(download.suggestedFilename(),'ChemLab-deney.clpb');
   assert.equal(await first.box.getByLabel('Bağlı yedek parolası').inputValue(),'');
   await first.ctx.close();
   const second=await create(false),{box,file,state,fit,click,page,memory}=second;
   const expect=pattern=>box.getByText(pattern).first().waitFor();
   await file(bytes,pass+'wrong');await expect(/Yedek açılamadı/);assert.deepEqual(await state(),[0,0]);
   await file(bytes);await expect(/1 yeni deney/);await fit();
   if(!mobile&&width===390&&process.env.CHEMLAB_LINKED_GUIDE==='1')await box.screenshot({path:'../../outputs/linked-v170.png'});
   await click('Vazgeç');assert.deepEqual(await state(),[0,0]);
   await file(bytes);await expect(/1 yeni deney/);
   await page.evaluate(()=>localStorage.setItem('chemlab.factory.v1',JSON.stringify({version:1,records:[],equipment:'TEST'})));
   await click('Onayla ve birleştir');await expect(/Birleştirme yapılmadı/);assert.deepEqual(await state(),[0,0]);
   await page.evaluate(()=>localStorage.removeItem('chemlab.factory.v1'));
   await file(bytes);await expect(/1 yeni deney/);
   if(width===390){
    // A full second store must not undo appended projects or duplicate them on retry.
    await page.evaluate(()=>{
     const set=Storage.prototype.setItem;
     Storage.prototype.setItem=function(k,v){
      if(k==='chemlab.factory.v1'){Storage.prototype.setItem=set;throw new DOMException('full','QuotaExceededError')}
      return set.call(this,k,v);
     };
    });
    await click('Onayla ve birleştir');await expect(/Projeler kaydedildi/);assert.deepEqual(await state(),[1,0]);
    await file(bytes);await expect(/1 yeni deney · 0 proje/);
   }
   await click('Onayla ve birleştir');await expect(/Birleştirme tamamlandı/);
   assert.deepEqual(await state(),[1,1]);await fit();
   await memory.locator('.investigationLog > summary').first().click();
   await memory.getByText('Numune ve kurutma kaydı eşleşti.').first().waitFor();
   await memory.getByText(/D-01 · N-01 · L-01/).first().waitFor();
   await fit();await file(bytes);await expect(/tamamı zaten mevcut/);assert.deepEqual(await state(),[1,1]);
   await second.ctx.close();
   assert.deepEqual(errors,[]);assert.deepEqual(outgoing,[]);
   console.log(width,'px · paired file, two profiles, wrong password, consent cancellation, stale data, recovery'+(width===390?' with quota retry':'')+', offline lookup and deduplication passed');
  }
 }finally{await browser?.close();server.closeAllConnections();server.close()}
})().catch(e=>{console.error(e.name,e.message.slice(0,330),e.stack?.split('\n').filter(s=>s.includes('browser-linked-backup.cjs')).join(' '));process.exitCode=1});
