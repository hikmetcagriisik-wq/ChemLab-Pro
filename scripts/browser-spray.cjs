'use strict';
// Synthetic standalone browser exercise. Local assets only, no API credentials.
const {chromium,webkit}=require('playwright-core');
const assert=require('node:assert/strict'),fs=require('node:fs/promises');
const express=require('express'),{once}=require('node:events');
const mobile=process.env.CHEMLAB_TEST_WEBKIT==='1';
(async()=>{
 const app=express();app.use(express.static('public'));
 const server=app.listen(0,'127.0.0.1');await once(server,'listening');
 const base='http://127.0.0.1:'+server.address().port;
 let browser;
 try{
  browser=mobile?await webkit.launch():await chromium.launch({executablePath:process.env.BROWSER_PATH});
  for(const width of [320,390,1440]){
   const c=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block',isMobile:mobile,hasTouch:mobile});
   const p=await c.newPage(),errors=[],posts=[];
   p.setDefaultTimeout(20000);
   p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
   await c.route('**/*',route=>{
    const r=route.request();if(r.method()!=='GET'){posts.push(r.method());return route.abort()}
    return new URL(r.url()).origin===base?route.continue():route.abort();
   });
   const click=(scope,name)=>scope.getByRole('button',{name,exact:typeof name==='string'}).first().click();
   const fits=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'overflow');
   await p.goto(base+'/#pilot');await p.locator('#rdComposer').waitFor();
   await p.locator('#universalBrief').fill('Spirulina sprey kurutma 250 kg');
   await c.setOffline(true);await click(p,'Çevrimdışı pilot oluştur');
   const out=p.locator('#expertProjectOut'),cards=out.locator('.expertRecipe'),card=cards.first();
   const box=card.locator('.rdSpray');
   await box.locator('summary').first().click();await fits();
   assert.match(await box.innerText(),/250 kg yaş besleme/);
   assert.match(await box.innerText(),/39,06242/);
   assert.match(await box.innerText(),/bilinmiyor/);
   assert.equal(await box.locator('input').count(),6);
   const values=['250','15','30','5','10','60'];
   for(const [i,v] of values.entries())await box.locator('input').nth(i).fill(v);
   const result=box.locator('.rdSprayResult');
   assert.match(await result.innerText(),/76 %[\s\S]+94,73684[\s\S]+72 %[\s\S]+üzerinde/);
   const dl=async scope=>{
    const [file]=await Promise.all([p.waitForEvent('download'),click(scope,'Plan ve ölçümleri indir')]);
    const content=await fs.readFile(await file.path(),'utf8');
    assert.match(content,/250 kg[\s\S]+75 kg[\s\S]+39,06242[\s\S]+76 %/);
   };
   await dl(box);
   if(width===390&&!mobile&&process.env.CHEMLAB_SPRAY_GUIDE==='1')await box.screenshot({path:'../../outputs/spray-v166.png'});
   const powder=box.getByLabel('Toplanan toz (kg)');
   await powder.fill('80');
   assert.match(await result.innerText(),/fazla/);
   assert.equal(await box.getByRole('button',{name:'Plan ve ölçümleri indir'}).isDisabled(),true);
   await powder.fill('30');await fits();
   const other=cards.nth(1).locator('.rdSpray');
   await other.locator('summary').first().click();assert.equal(await other.getByLabel('Toplanan toz (kg)').inputValue(),'');
   await click(card,'Teknik ayrıntılar');
   const selected=out.locator('.expertRecipe:visible').first();
   const scale=selected.locator('input[type=number]').first();assert.equal(await scale.inputValue(),'250');
   await scale.fill('125');assert.match(await selected.innerText(),/19,53121/);await scale.fill('250');
   await click(selected,/prosese geç/i);
   const processBox=out.locator('.rdSpray').first();await processBox.locator('summary').first().click();
   assert.equal(await processBox.getByLabel('Toplanan toz (kg)').inputValue(),'30');
   await dl(processBox);await fits();
   await click(processBox,'Ölçümleri temizle');
   assert.match(await processBox.innerText(),/bilinmiyor/);
   assert.equal(await processBox.getByLabel('Toplanan toz (kg)').inputValue(),'');
   if(width===1440){
    for(const [i,v] of values.entries())await processBox.locator('input').nth(i).fill(v);
    await p.evaluate(()=>{
     const key='chemlab_active_rd_v2',snapshot=JSON.parse(localStorage.getItem(key));
     snapshot.data.revisionId='another-revision';localStorage.setItem(key,JSON.stringify(snapshot));
    });
    let downloads=0;p.on('download',()=>downloads++);
    await click(processBox,'Plan ve ölçümleri indir');
    assert.match(await processBox.locator('.rdSprayResult').innerText(),/oturum değişti/);
    assert.equal(downloads,0);
   }
   assert.deepEqual(errors,[]);assert.deepEqual(posts,[]);
   await c.close();console.log(width+' px · '+(mobile?'WebKit':'Edge')+' · offline spray balance, observations, isolation, scaling and report OK');
  }
 }finally{await browser?.close();server.close();server.closeAllConnections()}
})().catch(e=>{console.error(e);process.exitCode=1});
