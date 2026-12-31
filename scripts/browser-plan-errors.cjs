'use strict';
// Real local application routes, isolated browser profiles and synthetic model responses.
const assert=require('node:assert/strict'),path=require('node:path'),{chromium,webkit}=require('playwright-core');
const synthetic=require('./windows-api-fixture.cjs');
const guide=process.env.CHEMLAB_PLAN_ERROR_GUIDE==='1';
const mobile=process.env.CHEMLAB_TEST_WEBKIT==='1';
async function run(width){
 const personal=true;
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
  const temporary=width===320;
  app.failStream('subscription_sharing_'+(temporary?'usage_unavailable':width===390?'usage_limit_exceeded':'invalid_user'));
  await click('OpenAI ile fikir geliştir');
  const expected=temporary?'Plan kotası şu an':width===390?'Plan sınırına':'Kişisel oturum geçersiz';
  await p.waitForFunction(t=>document.querySelector('#studioService')?.textContent.includes(t),expected);
  assert.equal(app.calls.length,1);
  assert.equal(await p.locator('.rdProposalCards').count(),0);
  await click('Görev ve kullanımı incele');
  await panel.locator('.workStop').waitFor();
  assert.ok((await panel.innerText()).includes(expected));
  assert.match(await panel.innerText(),/Bu oturumda 1 istek/);
  assert.doesNotMatch(await panel.innerText(),/çağrı kaldı/);
  assert.equal(await panel.locator('a').getAttribute('href'),'https://chatgpt.com/settings/usage');
  assert.equal(await panel.locator('a').getAttribute('rel'),'noopener noreferrer');
  assert.equal(await panel.locator('[data-capacity=blocked]').count(),3);
  assert.doesNotMatch(await p.locator('body').innerText(),/SECRET_PART|SECRET_DIAG|subscription_sharing/);
  assert.equal(posts.length,0);
  await fit();
  if(guide&&width===390)await panel.screenshot({path:'../../outputs/plan-v177.png'});
  const check=panel.getByText('Plan modelini doğrula',{exact:true});
  assert.equal(await check.isVisible(),temporary);
  if(temporary){
   const n=app.catalog.requests;
   await check.click();await used(1);await panel.locator('.workHeading').waitFor();
   assert.equal(app.catalog.requests,n+1);assert.equal(posts.length,1);
   assert.equal(await panel.locator('.workStop').count(),0);
  }
  assert.equal(app.calls.length,1);assert.deepEqual(errors,[]);
  await click('Yerel çalış');
  await p.locator('#expertProjectOut .rdAdvice').waitFor();
  assert.equal(app.calls.length,1);await fit();
  console.log(width+' px · interrupted stream blocked, no replay, local pilot available');
 }finally{await browser?.close();await app.stop()}
}
if(Number(process.argv[2]))run(Number(process.argv[2])).catch(e=>{console.error(e.name,e.stack?.split('\n').filter(s=>s.includes('browser-plan-errors.cjs')).join(' '));process.exitCode=1});
else for(const width of [320,390,1440]){
 const child=require('node:child_process').spawnSync(process.execPath,[__filename,String(width),process.argv[2]||'.'],{stdio:'inherit',windowsHide:true});
 if(child.status!==0){process.exitCode=1;break}
}
