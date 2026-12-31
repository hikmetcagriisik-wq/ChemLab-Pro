'use strict';
// Real local application routes, isolated browser profiles and synthetic model responses.
const assert=require('node:assert/strict'),path=require('node:path'),{chromium,webkit}=require('playwright-core');
const synthetic=require('./windows-api-fixture.cjs');
const guide=process.env.CHEMLAB_DOSE_GUIDE==='1';
const mobile=process.env.CHEMLAB_TEST_WEBKIT==='1';
async function run(width){
 const personal=mobile||process.env.CHEMLAB_TEST_PERSONAL==='1';
 const ceiling=.1;
 const adjust=rows=>{
  for(const r of rows)if(r.role==='quality'||r.role==='process')r.ranges=[
   {metric:'dosePct',unit:'% k/k',stage:'application',kind:'boundary',low:.01,high:r.role==='quality'?ceiling:.25}];
 };
 const adjustOutput=(data,q)=>{
  if(data.ideas&&q.optionMenu){
   assert.equal(q.known.dosePct,.05);
   assert.ok(!q.optionMenu.some(o=>o.id==='P1'));
   data.ideas.push({...data.ideas[0],id:q.optionMenu[0].id});
  }
 };
 const app=await synthetic(path.resolve(process.argv[3]||'.'),17,adjust,personal,adjustOutput);
 let browser;
 try{
  browser=mobile?await webkit.launch():await chromium.launch({executablePath:process.env.BROWSER_PATH});
  const c=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block',isMobile:mobile,hasTouch:mobile});
  const p=await c.newPage(),errors=[],posts=[];
  p.setDefaultTimeout(23000);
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
  const out=p.locator('#expertProjectOut'),brief=p.locator('#universalBrief');
  const click=name=>p.getByRole('button',{name,exact:true}).first().click();
  const fit=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
  const used=async n=>p.waitForFunction(n=>document.querySelector('#studioService')?.innerText.includes(n+' / 17'),n);
  await used(0);
  await click('Fikir geliştir');
  await brief.fill('Berrak mor içecek uygulama dozu 0,5 ml/kg');
  await p.locator('#rdTargetStrip .rdTargetWarning').waitFor();
  await click('OpenAI ile fikir geliştir');assert.equal(app.calls.length,0);
  await brief.fill('Berrak mor içecek pH 3,4, 85 °C, 30 sn, parti 250 kg, uygulama dozu 800 mg/kg PRIVATE');
  assert.match(await p.locator('#rdTargetStrip').innerText(),/0,08 % k\/k/);
  await click('OpenAI ile fikir geliştir');
  const notice=out.locator('.rdDoseReview');
  await notice.waitFor();await used(4);
  assert.equal(app.calls.length,4);
  assert.equal(await out.locator('.rdProposalCards button').count(),0);
  assert.equal(await notice.locator('strong').count(),2);
  assert.match(await notice.innerText(),/yüksek 0,2 % k\/k/);
  assert.doesNotMatch(await notice.innerText(),/PRIVATE/);await fit();
  if(guide&&width===390)await notice.screenshot({path:'../../outputs/dose-v178.png'});
  if(!await brief.isVisible())await p.locator('#rdEditRequest').click();
  await click('Fikir geliştir');
  await brief.fill('Yağ bazlı fıstık yeşili, uygulama dozu 0,5 g/kg PRIVATE');
  await click('OpenAI ile fikir geliştir');
  await out.locator('.rdProposalCards button').first().waitFor();
  await used(9);
  assert.equal(await out.locator('.rdProposalCards button').count(),1);
  assert.equal(await notice.count(),1);
  await click('Fikri yerel pilota aktar');await out.locator('.rdIdeaLink').first().waitFor();
  assert.equal(app.calls.length,9);
  assert.deepEqual(errors,[]);await fit();
  console.log(width+' px · '+(personal?'plan':'API')+' · 4 panels only on full stop, mixed series, forged ID dropped, eligible idea transferred');
 }finally{await browser?.close();await app.stop()}
}
if(Number(process.argv[2]))run(Number(process.argv[2])).catch(e=>{console.error(e.name,e.stack?.split('\n').filter(s=>s.includes('browser-dose-review.cjs')).join(' '));process.exitCode=1});
else for(const width of [320,390,1440]){
 const child=require('node:child_process').spawnSync(process.execPath,[__filename,String(width),process.argv[2]||'.'],{stdio:'inherit',windowsHide:true});
 if(child.status!==0){process.exitCode=1;break}
}
