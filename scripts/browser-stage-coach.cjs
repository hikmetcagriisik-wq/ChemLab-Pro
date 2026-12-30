'use strict';
// Real local application routes, isolated browser profiles and synthetic model responses.
const assert=require('node:assert/strict'),path=require('node:path'),{chromium,webkit}=require('playwright-core');
const synthetic=require('./windows-api-fixture.cjs'),review=require('../public/stage-coach');
const guide=process.env.CHEMLAB_STAGE_GUIDE==='1';
const mobile=process.env.CHEMLAB_TEST_WEBKIT==='1';
async function run(width){
 const personal=mobile||process.env.CHEMLAB_TEST_PERSONAL==='1';
 const app=await synthetic(path.resolve(process.argv[3]||'.'),18,undefined,personal);
 let browser;
 try{
  browser=mobile?await webkit.launch():await chromium.launch({executablePath:process.env.BROWSER_PATH});
  const c=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block',isMobile:mobile,hasTouch:mobile});
  const p=await c.newPage(),errors=[],bodies=[],dialogs=[];
  let allow=false,invalidate=false;
  p.setDefaultTimeout(20000);
  await c.route('**/*',async r=>{
   const q=r.request(),url=new URL(q.url());
   if(url.origin!==app.origin)return r.abort();
   app.check(JSON.stringify(q.headers())+(q.postData()||''));
   if(q.method()==='POST'&&['/api/expert/preview','/api/expert'].includes(url.pathname)){
    bodies.push(q.postDataJSON());
    if(url.pathname==='/api/expert'&&invalidate)
     await p.evaluate(()=>{const key='chemlab_active_rd_v2',a=JSON.parse(localStorage.getItem(key));a.data.report.formulations[a.data.selectedRecipe].rows[0].pct+=1;localStorage.setItem(key,JSON.stringify(a))});
   }
   return r.continue();
  });
  p.on('pageerror',e=>errors.push(e.name));
  p.on('dialog',d=>{
   if(!d.message().includes('model çağrısı'))return d.accept();
   dialogs.push(d.message());return allow?d.accept():d.dismiss();
  });
  const fit=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
  const click=(scope,name)=>scope.getByRole('button',{name,exact:true}).first().click();
  await p.goto(app.link);
  await p.waitForFunction(()=>document.querySelector('#studioService')?.innerText.includes('0 / 18'));
  assert.equal(await p.locator('.rdGuide').first().getAttribute('href'),'/kilavuz');
  const manual=await p.evaluate(async()=>{
   const r=await fetch('/kilavuz');return [r.status,r.headers.get('content-type'),(await r.arrayBuffer()).byteLength];
  });
  assert.equal(manual[0],200);assert.ok(manual[2]>4000);
  assert.match(manual[1],process.argv[3]?/application\/pdf/:/text\/plain/);
  await p.locator('#universalBrief').fill('Spirulina sprey kurutma 250 kg PRIVATE');
  await click(p,'Çevrimdışı pilot oluştur');
  const out=p.locator('#expertProjectOut'),box=out.locator('.rdCoach').first();
  await click(out,'Teknik ayrıntılar');
  for(const [name,id] of [['1. Öneri',0],['2. Reçete',1],['4. Kontrol',3],['Mevzuat',5],['5. Sonuç',4],['Maliyet ve araştırma',6],['3. Proses',2]]){
   await click(out,name);assert.match(await box.innerText(),new RegExp(review.tasks[id].label));await fit();
  }
  await box.locator(':scope > details > summary').click();
  if(!mobile&&width===390&&guide)await box.screenshot({path:'../../outputs/coach-v171.png'});
  const launch=()=>click(box,'Uzman kapsamını önizle');
  await c.setOffline(true);await launch();await box.getByText(/Çevrimdışı çalışma/).waitFor();
  assert.equal(bodies.length,0);await c.setOffline(false);
  await p.locator('#privateChecks').evaluate(n=>n.checked=true);
  const original=await p.evaluate(()=>localStorage.getItem('chemlab_active_rd_v2'));
  const active=JSON.parse(original).data,position=active.selectedRecipe;
  const req=review.request(review.profile(active,2));
  await launch();await box.getByText(/İnceleme iptal edildi/).waitFor();
  assert.equal(app.calls.length,0);assert.deepEqual(bodies,[req]);
  assert.match(dialogs[0],/Üretim prosesi/);assert.doesNotMatch(dialogs[0],/PRIVATE|250 kg/);
  allow=true;await launch();
  const answer=box.locator('.rdCoachAnswer');await answer.waitFor();
  assert.equal(app.calls.length,5);assert.equal(app.reviews.length,5);
  for(const x of app.reviews)assert.deepEqual(x,review.validate(req));
  assert.deepEqual(bodies,[req,req,req]);await fit();
  assert.equal(await answer.locator('a').getAttribute('href'),'https://example.org/s');
  assert.equal(await p.evaluate(()=>localStorage.getItem('chemlab_active_rd_v2')),original);
  if(width===1440){
   invalidate=true;await launch();
   await box.getByText(/Eski değerlendirme gösterilmedi/).waitFor();
   assert.equal(await answer.count(),0);assert.equal(app.calls.length,10);
  }else{
   await click(answer,'Deney planına al');
   const trial=out.locator('[data-trial][open]').first();
   await trial.waitFor();assert.equal(await trial.getAttribute('data-pilot-position'),String(position));
   assert.match(await trial.getByLabel('Deney planı',{exact:true}).inputValue(),/OpenAI önerisi.*L1:1/);
   assert.equal(await trial.getByLabel('Ölçülen sonuç',{exact:true}).inputValue(),'');
   assert.equal(await trial.getByLabel('Deney alt sınırı',{exact:true}).inputValue(),'');
  }
  assert.deepEqual(errors,[]);await fit();
  console.log(width+' px · '+(personal?'personal':'api')+' · seven stages, offline, scope, privacy, '+app.calls.length+' simulated calls, '+(invalidate?'stale refusal':'transfer'));
 }finally{await browser?.close();await app.stop()}
}
if(process.argv[2])run(Number(process.argv[2])).catch(e=>{console.error(e.name,e.stack?.split('\n').filter(s=>s.includes('browser-stage-coach.cjs')).join(' '));process.exitCode=1});
else for(const width of [320,390,1440]){
 const child=require('node:child_process').spawnSync(process.execPath,[__filename,String(width)],{stdio:'inherit',windowsHide:true});
 if(child.status!==0){process.exitCode=1;break}
}
