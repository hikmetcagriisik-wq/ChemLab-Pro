'use strict';
// Verify preview consent and a fully offline product on fresh synthetic profiles.
const path=require('node:path'),assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright-core');
const synthetic=require('./windows-api-fixture.cjs');
const mobile=process.env.CHEMLAB_TEST_WEBKIT==='1';
async function run(width){
 const app=await synthetic(path.resolve(process.argv[2]||'.'),18,undefined,mobile);
 let browser;
 try{
  browser=mobile?await webkit.launch():await chromium.launch({executablePath:process.env.BROWSER_PATH});
  {
   const c=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block',isMobile:mobile,hasTouch:mobile});
   const p=await c.newPage(),dialogs=[],errors=[];
   let previews=0,submitted=0;
   p.setDefaultTimeout(30000);
   p.on('pageerror',e=>errors.push(e.name));
   p.on('dialog',d=>{dialogs.push(d.message());return d.dismiss()});
   await c.route('**/*',async route=>{
    const q=route.request(),url=new URL(q.url());
    if(url.origin!==app.origin)return route.abort();
    app.check(JSON.stringify(q.headers())+(q.postData()||''));
    if(url.pathname==='/api/expert'){submitted++;return route.abort()}
    if(url.pathname==='/api/expert/preview'){
     previews++;
     const response=await route.fetch(),payload=await response.json();
     assert.deepEqual(payload.plan.exclude,['black_carrot']);
     if(previews===1)delete payload.plan.exclude;
     return route.fulfill({response,json:payload});
    }
    return route.continue();
   });
   await p.goto(app.link);
   await p.waitForFunction(()=>document.querySelector('#studioService')?.innerText.includes('0 / 18'));
   const click=name=>p.getByRole('button',{name,exact:true}).first().click();
   const input=p.locator('#universalBrief'),output=p.locator('#expertProjectOut');
   await click('Fikir geliştir');
   await input.fill('Siyah havuç olmasın, Spirulina sprey kurutma');
   assert.match(await p.locator('#rdTargetStrip').innerText(),/Hariç tutulanlar · Siyah havuç/);
   assert.equal(previews,0);
   await click('OpenAI ile fikir geliştir');
   await output.getByText(/Hariç tutulan konular doğrulanamadı/).waitFor();
   assert.equal(dialogs.length,0);
   await click('OpenAI ile fikir geliştir');
   await p.waitForFunction(()=>!document.querySelector('.rdActions button').disabled);
   assert.equal(dialogs.length,1);assert.match(dialogs[0],/Hariç tutulanlar · Siyah havuç/);
   assert.equal(previews,2);assert.equal(submitted,0);assert.equal(app.calls.length,0);
   await c.setOffline(true);
   await click('Ürün tasarla');await input.fill('Şekersiz tiramisu çeşnisi');
   await click('Çevrimdışı pilot oluştur');
   const panel=output.locator('.rdExclusions').first();await panel.waitFor();
   assert.match(await panel.innerText(),/seçilebilir pilot yok/);
   assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('chemlab_active_rd_v2')).data.report.formulations.length),0);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
   assert.equal(app.calls.length,0);assert.deepEqual(errors,[]);
   await c.close();
   console.log(width+' px · missing constraint blocks submission, intact preview declined, sugar-free pilot withheld offline');
  }
 }finally{await browser?.close();await app.stop()}
}
if(process.argv[3])run(Number(process.argv[3])).catch(e=>{console.error(e.name,e.stack?.split('\n').filter(l=>l.includes('browser-requirements.cjs')).join(' '));process.exitCode=1});
else for(const width of [320,390,1440]){
 const child=require('node:child_process').spawnSync(process.execPath,[__filename,process.argv[2]||'.',String(width)],{stdio:'inherit',windowsHide:true});
 if(child.status!==0){process.exitCode=1;break}
}
