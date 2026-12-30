'use strict';
// Real local application routes, isolated browser profiles and synthetic model responses.
const assert=require('node:assert/strict'),path=require('node:path'),{chromium,webkit}=require('playwright-core');
const synthetic=require('./windows-api-fixture.cjs');
const guide=process.env.CHEMLAB_WORK_GUIDE==='1';
const mobile=process.env.CHEMLAB_TEST_WEBKIT==='1';
async function run(width){
 const personal=mobile||process.env.CHEMLAB_TEST_PERSONAL==='1';
 const app=await synthetic(path.resolve(process.argv[3]||'.'),17,undefined,personal);
 let browser;
 try{
  browser=mobile?await webkit.launch():await chromium.launch({executablePath:process.env.BROWSER_PATH});
  const c=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block',isMobile:mobile,hasTouch:mobile});
  const p=await c.newPage(),errors=[],posts=[];
  p.setDefaultTimeout(13000);
  await c.route('**/*',async r=>{
   const q=r.request(),url=new URL(q.url());
   if(url.origin!==app.origin)return r.abort();
   app.check(JSON.stringify(q.headers())+(q.postData()||''));
   if(q.method()==='POST'&&url.pathname==='/api/plan/catalog')posts.push(q.postData());
   return r.continue();
  });
  p.on('pageerror',e=>errors.push(e.name));
  p.on('dialog',d=>d.accept());
  await p.goto(app.link);
  const panel=p.locator('#workAccess'),brief=p.locator('#universalBrief');
  const click=name=>p.getByRole('button',{name,exact:true}).first().click();
  const fit=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
  const used=async n=>p.waitForFunction(n=>document.querySelector('#studioService')?.innerText.includes(n+' / 17'),n);
  await used(0);
  const initial=app.catalog.requests;
  await click('Fikir geliştir');
  await brief.fill('Berrak mor içecek pH 3,4, 85 °C, 30 sn, 250 kg PRIVATE');
  await panel.locator('summary').click();
  await panel.locator('.workHeading').waitFor();
  assert.deepEqual(await panel.locator('.workTasks span').allTextContents(),[5,13,12].map(n=>'En fazla '+n+' çağrı'));
  assert.deepEqual(await panel.locator('.workNumbers strong').allTextContents(),['0','—','—']);
  assert.equal(app.catalog.requests,initial);
  const check=panel.getByText('Plan modelini doğrula',{exact:true});
  assert.equal(await check.isVisible(),personal);
  await fit();
  if(personal){
   await check.click();
   await panel.locator('.workHeading').waitFor();
   assert.equal(app.catalog.requests,initial+1);assert.deepEqual(posts,['{}']);
   assert.match(await panel.innerText(),/Model katalogda görüldü/);
  }
  assert.equal(app.calls.length,0);
  await p.locator('.rdPairOptions>summary').click();await p.locator('#rdParallelPanels').check();
  await click('OpenAI ile fikir geliştir');
  await p.locator('#expertProjectOut .rdProposalCards').waitFor();await used(5);
  await click('Kullanımı yenile');
  await panel.locator('.workHeading').waitFor();
  assert.match(await panel.innerText(),/Son model yanıtı tamamlandı/);
  assert.deepEqual(await panel.locator('.workNumbers strong').allTextContents(),['5','105','25']);
  assert.equal(await panel.locator('[data-kind=product]').getAttribute('data-capacity'),'short');
  assert.equal(await panel.locator('[data-kind=revision]').getAttribute('data-capacity'),'check');
  app.check(await panel.innerText());await fit();
  if(guide&&width===390)await panel.screenshot({path:'../../outputs/work-v173.png'});
  if(personal){
   const now=app.catalog.requests;
   if(width===320)app.catalog.visible=false;
   else app.catalog.status=width===390?429:401;
   await check.click();
   await panel.locator('.workStop').waitFor();
   assert.equal(app.catalog.requests,now+1);assert.equal(await check.isVisible(),false);
   assert.match(await panel.innerText(),width===320?/artık listede yok/:width===390?/kotası durdu/:/izni reddedildi/);
   assert.equal(await panel.locator('[data-capacity=blocked]').count(),3);
  }else{
   await c.setOffline(true);
   await panel.getByText(/Oturum veya kullanım değişti/).waitFor();
   assert.equal(await panel.locator('.workHeading').count(),0);
  }
  assert.deepEqual(errors,[]);assert.equal(app.calls.length,5);await fit();
  console.log(width+' px · '+(personal?'plan':'API')+' · scope, token totals, insufficient budget, '+(personal?'catalog stop':'offline'));
 }finally{await browser?.close();await app.stop()}
}
if(process.argv[2])run(Number(process.argv[2])).catch(e=>{console.error(e.name,e.stack?.split('\n').filter(s=>s.includes('browser-work.cjs')).join(' '));process.exitCode=1});
else for(const width of [320,390,1440]){
 const child=require('node:child_process').spawnSync(process.execPath,[__filename,String(width)],{stdio:'inherit',windowsHide:true});
 if(child.status!==0){process.exitCode=1;break}
}
