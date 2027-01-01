'use strict';
// Synthetic laboratory history only. No credentials, production writes or inference.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),express=require('express'),{once}=require('node:events');
const live=process.argv.includes('--live');
const question='E150A üret';
const store='chemlab.factory.v1';
(async()=>{
 const app=express();app.use(express.static('public'));
 const server=app.listen(0,'127.0.0.1');await once(server,'listening');
 const base=live?'https://chemlab-pro-zhxr.onrender.com':'http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH});
 try{
  for(const width of [320,390,1440]){
   const ctx=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block'});
   const errors=[],requests=[];
   let deny=false;
   await ctx.route('**/*',route=>{
    const r=route.request();
    if(r.method()!=='GET'||r.url().includes('SYN-')){requests.push('unexpected');return route.abort()}
    return new URL(r.url()).origin===base?route.continue():route.abort();
   });
   const page=async()=>{
    const p=await ctx.newPage();p.setDefaultTimeout(live?20000:9000);
    p.on('dialog',d=>deny?d.dismiss():d.accept());p.on('pageerror',e=>errors.push(e.message));
    await p.goto(base+'/#pilot');await p.locator('#rdComposer').waitFor({state:'attached'});return p;
   };
   const p=await page(),out=p.locator('#expertProjectOut');
   const click=(name,scope=p)=>scope.getByRole('button',{name,exact:true}).first().click();
   const fill=async(scope,pairs)=>{for(const [n,v] of Object.entries(pairs))await scope.getByLabel(n,{exact:true}).fill(v)};
   const fits=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'overflow '+width);
   const data=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),store);
   if(!await p.locator('#universalBrief').isVisible())await p.locator('#rdEditRequest').click();
   await p.locator('#universalBrief').fill(question);await click('Ürün tasarla');await click('Çevrimdışı pilot oluştur');
   await click('Deney tasarla',out);
   const panel=out.locator('[data-study][open]').first();
   await panel.waitFor();await fits();
   await ctx.setOffline(true);
   await fill(panel,{'Cihaz kodu':'SYN-E','Hammadde lotu':'SYN-L','Yöntem ve standart kodu':'SYN-M',
    'En düşük devir (rpm)':'100','En yüksek devir (rpm)':'900','En kısa süre (sn)':'20','En uzun süre (sn)':'100',
    'En yüksek ΔE00':'5','En düşük net verim (%)':'85'});
   await click('Deney sırasını oluştur',panel);
   assert.match(await panel.innerText(),/uygunluğunu doğrulayın/);
   await panel.locator('[type=checkbox]').check();await click('Deney sırasını oluştur',panel);
   const record=async i=>{
    const [a,b]=await p.evaluate(k=>ResponseStudy.analyze(JSON.parse(localStorage.getItem(k)).studies[0]).next,store);
    await fill(panel,{'Numune kodu':'SYN-'+i,'Ölçülen ΔE00':String(1+(a-.5)**2+(b+.25)**2+.2*a*b),
     'ΔE00 belirsizliği':'0,02','Net verim (%)':String(95-3*(a+.25)**2-(b-.5)**2),'Verim belirsizliği (puan)':'0,05'});
    await click('Ölçümü kaydet',panel);
    assert.equal((await data()).studies[0].samples.length,i+1);
   };
   for(let i=0;i<11;i++)await record(i);
   await fits();assert.equal(await panel.locator('.studyMap button').count(),81);
   const sheet=out.locator('[data-pilot-sheet][open]').first();
   await panel.locator('.studyMap button').nth(40).click();
   assert.match(await panel.innerText(),/500 rpm · 60 sn/);
   await panel.evaluate(x=>x.scrollIntoView({block:'start'}));
   if(!live&&process.env.CHEMLAB_STUDY_GUIDE==='1'&&width===390){
    await p.waitForTimeout(400);await p.screenshot({path:'../../outputs/study-390.png'});
   }
   await record(11);assert.match(await panel.innerText(),/Doğrulama ölçümü uyumlu/);
   await panel.locator('summary').first().click();await sheet.locator('[data-study] > summary').click();
   assert.match(await panel.innerText(),/Doğrulama ölçümü uyumlu/);
   assert.ok(await p.evaluate(async k=>{
    const b=JSON.parse(localStorage.getItem(k)),pw='synthetic-passphrase',buf=await ChemProjects.encryptBook(b,pw);
    const copy=await ChemProjects.decryptBook(buf,pw);
    return ResponseStudy.analyze(ResponseStudy.merge([],copy.studies)[0]).confirmed&&!new TextDecoder().decode(buf).includes('SYN-L');
   },store));
   const book=await data();
   await p.evaluate(k=>dispatchEvent(new StorageEvent('storage',{key:k})),store);
   assert.match(await panel.innerText(),/Güncel çalışmayı/);
   assert.equal(await panel.locator('.studyMap button').count(),0);
   assert.deepEqual(await data(),book);await fits();
   assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
   await ctx.close();console.log(width,'px · independent samples, offline prediction, confirmation, CLPF and stale guard passed');
  }
 }finally{await browser.close();server.closeAllConnections();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
