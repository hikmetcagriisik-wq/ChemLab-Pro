'use strict';
// Fresh Node and Windows runtime for each synthetic operator. No live accounts.
const {chromium}=require('playwright-core'),path=require('node:path'),assert=require('node:assert/strict');
const synthetic=require('./windows-api-fixture.cjs');
async function run(width){
 const root=path.resolve(process.argv[3]||'.');
 const guide=process.env.CHEMLAB_RESUME_GUIDE==='1';
 const a=await synthetic(root,5);
 const limited=width===320,held=width===1440;
 if(limited)a.interrupt(3);
 else a.deny(held?401:429,3,held);
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.BROWSER_PATH});
  const ctx=await browser.newContext({viewport:{width,height:925},serviceWorkers:'block'});
  const page=await ctx.newPage(),errors=[],posts=[];
  page.setDefaultTimeout(17000);
  await ctx.route('**/*',route=>{
   const req=route.request(),u=new URL(req.url());
   if(u.origin!==a.origin)return route.abort();
   if(req.method()==='POST')posts.push(u.pathname);
   return route.continue();
  });
  page.on('pageerror',e=>errors.push(e.name));
  page.on('dialog',d=>d.accept());
  const fits=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
  const click=name=>page.getByRole('button',{name,exact:true}).first().click();
  await page.goto(a.link);
  await page.getByText(/Windows · OpenAI API · gpt-test-local/).first().waitFor();
  await click('Fikir geliştir');
  await page.locator('#universalBrief').fill('Berrak mor içecek pH 3,4, 85 °C, 30 sn, 250 kg');
  await click('OpenAI ile fikir geliştir');
  const out=page.locator('#expertProjectOut');
  await out.locator('.rdResumeReviews').waitFor();
  if(limited){
   assert.ok(await out.getByRole('button',{name:'Eksik aşamadan devam et'}).isDisabled());
   assert.match(await out.locator('.rdResumeBudget').innerText(),/2 çağrı kaldı.*3 çağrı/);
  }else assert.equal(await out.locator('.rdContinue').count(),0);
  assert.equal(a.calls.length,3);await fits();
  const initial=await page.evaluate(async()=>{
   const j=await StudioJobs.restore();
   return [j.snapshot.reason,j.snapshot.checkpoint.reviews.some(x=>x.trace),j.snapshot.checkpoint.reviews.some(x=>x.stop),
    /Sentetik renk|Kontrol et|ticket|gpt-test-local/.test(JSON.stringify(localStorage))];
  });
  assert.deepEqual(initial,[limited?'connection':held?'http_401':'credit',true,held,false]);
  await page.reload();
  const box=page.locator('#expertRecovery');
  await box.locator('summary').first().click();
  const usage=box.locator('summary').filter({hasText:'OpenAI · 3 çağrı'});
  assert.match(await usage.innerText(),/Girdi 42 \(2\/3 çağrı\) \/ çıktı 10 \(2\/3 çağrı\)/);
  const notes=box.locator('.rdResumeReviews');
  await notes.locator('summary').first().click();
  const filter=notes.getByRole('searchbox',{name:'Uzman veya bulgu ara'});
  await filter.fill('eslesmeyenXYZ');
  assert.equal(await notes.locator('article:visible').count(),held?1:0);
  if(held)assert.match(await notes.locator('article:visible').innerText(),/Duruş/);
  await filter.fill('bilimsel kanit');
  assert.equal(await notes.locator('article:visible').count(),held?2:1);
  const part=notes.locator('.claimPassage').first();
  await part.locator('summary').click();
  assert.equal(await part.locator('blockquote').innerText(),'Sentetik renk ölçümü iki kez yapıldı.');
  assert.ok(await notes.getByText('Sınır · Tesis koşulları doğrulanmadı.',{exact:true}).count());
  if(!held&&width===390&&guide){
   await filter.blur();await box.evaluate(node=>node.scrollIntoView({block:'start'}));
   await page.waitForTimeout(350);
   await page.screenshot({path:'../../outputs/retained-v159.png'});
  }
  await fits();
  if(held){
   assert.equal(await box.getByRole('button',{name:'Ara notlarla yerel pilota geç'}).count(),0);
   await box.getByText(/Teknik duruş var/).waitFor();
   await click('Takibi bırak');
  }else{
   await ctx.setOffline(true);
   await click('Ara notlarla yerel pilota geç');
   await page.waitForFunction(()=>window.ChemExpert.latest()?.recovered);
   const facts=await page.evaluate(()=>{
    const d=ChemExpert.latest(),work=d.recovered,r=work.reviews.find(x=>x.trace);
    return [d.brief.known.batchKg,d.brief.known.ph,ClaimTrace.lookup(r.trace,[r.trace.id],work.sources,1000).text];
   });
   assert.deepEqual(facts,[250,3.4,'Sentetik renk ölçümü iki kez yapıldı.']);
  }
  assert.equal(await page.evaluate(async()=>!!await StudioJobs.restore()),false);
  assert.equal(a.calls.length,3);assert.deepEqual(posts,['/api/expert/preview','/api/expert']);
  assert.deepEqual(errors,[]);await fits();
  console.log(width+'px · '+initial[0]+' · encrypted panel recovery, source, budget and local safety OK');
 }finally{await browser?.close();await a.stop()}
}
if(process.argv[2])run(Number(process.argv[2])).catch(e=>{console.error(e.name,e.stack?.split('\n').filter(s=>s.includes('browser-retained.cjs')).join(' '));process.exitCode=1});
else for(const w of [320,390,1440]){
 const child=require('node:child_process').spawnSync(process.execPath,[__filename,String(w)],{stdio:'inherit',windowsHide:true});
 if(child.status!==0){process.exitCode=1;break}
}
