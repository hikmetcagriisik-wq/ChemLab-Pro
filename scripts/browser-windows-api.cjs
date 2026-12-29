'use strict';
// Smoke the Windows session against a local, deterministic Responses test double.
// No operator keystrokes, real accounts, company files, or provider calls.
const {chromium}=require('playwright-core'),path=require('node:path'),assert=require('node:assert/strict');
const synthetic=require('./windows-api-fixture.cjs');
async function run(width){
 const root=path.resolve(process.argv[3]||'.');
 const guide=process.env.CHEMLAB_WINDOWS_GUIDE==='1';
 const personal=process.env.CHEMLAB_TEST_PERSONAL==='1',planGuide=process.env.CHEMLAB_REVIEW_GUIDE==='1';
 const a=await synthetic(root,18,undefined,personal);
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.BROWSER_PATH});
  const ctx=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block'});
  const page=await ctx.newPage(),errors=[],dialogs=[];
  let accept=false;
  page.setDefaultTimeout(25000);
  await ctx.route('**/*',route=>{
   const req=route.request();
   if(new URL(req.url()).origin!==a.origin)return route.abort();
   a.check(JSON.stringify(req.headers())+(req.postData()||''));
   return route.continue();
  });
  page.on('pageerror',()=>errors.push('page'));
  page.on('dialog',d=>{dialogs.push(d.message().includes('Windows · gpt-test-local')&&(!personal||d.message().includes('Kişisel ChatGPT planı')));return accept?d.accept():d.dismiss()});
  await page.goto(a.link);
  const service=page.locator('#studioService'),out=page.locator('#expertProjectOut'),brief=page.locator('#universalBrief');
  const click=name=>page.getByRole('button',{name,exact:true}).first().click();
  const fits=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
  const used=async n=>page.waitForFunction(n=>document.querySelector('#studioService')?.innerText.includes(n+' / 18'),n);
  await used(0);await fits();
  assert.equal(await page.locator('#apiAccessToken').inputValue(),'');
  await click('Fikir geliştir');
  await brief.fill('Berrak mor içecek pH 3,4, 85 °C, 30 sn, 250 kg');
  if(personal){
   assert.match(await service.innerText(),/Kişisel ChatGPT planı/);
   assert.equal(await page.locator('#studioAccess').isVisible(),false);
   if(width===390&&planGuide){
    await service.evaluate(n=>n.scrollIntoView({block:'center'}));await page.waitForTimeout(300);
    await page.screenshot({path:'../../outputs/plan-v164.png'});
   }
  }
  if(width===390&&guide&&!personal){
   await service.evaluate(n=>n.scrollIntoView({block:'center'}));await page.waitForTimeout(350);
   await page.screenshot({path:'../../outputs/windows-api-390.png'});
  }
  await click('OpenAI ile fikir geliştir');
  await page.waitForFunction(()=>!document.querySelector('#universalBrief').disabled);
  assert.equal(a.calls.length,0);assert.deepEqual(dialogs,[true]);
  accept=true;
  await page.locator('.rdPairOptions>summary').click();await page.locator('#rdParallelPanels').check();
  await click('OpenAI ile fikir geliştir');
  await out.locator('.rdProposalCards').waitFor();await used(5);
  await click('Fikri yerel pilota aktar');await out.locator('.rdIdeaLink').first().waitFor();
  assert.equal(await page.evaluate(()=>ChemExpert.latest().brief.known.batchKg),250);
  await fits();
  if(!await brief.isVisible())await page.locator('#rdEditRequest').click();
  await click('Ürün tasarla');await brief.fill('E150A sıfırdan üret');
  await click('AI ile 100 kg reçete oluştur');
  await used(12);
  assert.equal(await page.evaluate(()=>ChemExpert.latest()?.factory?.reviewed),5);
  const trace=await page.evaluate(()=>{
   const d=ChemExpert.latest();
   return [d.report.sourceNotes[0]?.trace?.text,d.evidence.specialists.reviews.find(x=>x.role==='coordinator')?.trace?.text];
  });
  assert.deepEqual(trace,['Sentetik renk ölçümü iki kez yapıldı.','Görsel değerlendirme ayrıca kaydedildi.']);
  assert.equal(a.calls.length,12);await fits();
  if(!await brief.isVisible())await page.locator('#rdEditRequest').click();
  await click('Ürün tasarla');await brief.fill('Berrak mor içecek pH 3,4');
  await click('AI ile 100 kg reçete oluştur');
  await out.getByText(/Windows oturumunda 6 çağrı kaldı/).waitFor();
  assert.equal(a.calls.length,12);assert.deepEqual(dialogs,[true,true,true]);
  a.check(await page.evaluate(()=>JSON.stringify([sessionStorage,localStorage,document.body.innerText,document.cookie])));
  await click('Çevrimdışı pilotu aç');
  await out.locator('[data-trial]').first().waitFor();
  assert.equal(a.calls.length,12);assert.deepEqual(errors,[]);await fits();
  if(personal){
   if(!await brief.isVisible())await page.locator('#rdEditRequest').click();
   const other=await ctx.newPage();await other.goto(a.origin);
   await other.getByText(/Windows · Kişisel ChatGPT planı/).waitFor({state:'attached'});
   await click('Plan bağlantısını kes');
   await other.getByText(/bağlantısı başka sekmede kapatıldı/).waitFor({state:'attached'});
   await other.close();
   await page.getByText(/Kişisel oturum kapandı/).waitFor();
   assert.equal(a.revoked(),1);assert.equal(a.calls.length,12);
   await page.reload();await page.getByText(/Kişisel erişim durdu/).waitFor({state:'attached'});
   console.log(width,'px · plan permission, stream and revocation OK');
  }
  console.log(width,'px · Windows approval, local idea transfer, production review, limit and fallback OK');
 }finally{await browser?.close();await a.stop()}
}
if(process.argv[2])run(Number(process.argv[2])).catch(e=>{console.error(e.name,e.stack?.split('\n').filter(s=>s.includes('browser-windows-api.cjs')).join(' '));process.exitCode=1});
else for(const w of [320,390,1440]){
 const child=require('node:child_process').spawnSync(process.execPath,[__filename,String(w)],{stdio:'inherit',windowsHide:true});
 if(child.status!==0){process.exitCode=1;break}
}
