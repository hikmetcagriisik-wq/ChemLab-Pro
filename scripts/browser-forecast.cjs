'use strict';
// Synthetic laboratory history only. No credentials, production writes or inference.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),express=require('express'),{once}=require('node:events');
const live=process.argv.includes('--live');
const question='Berrak mor içecek pH 3,4, 85 °C, 30 sn, 250 kg';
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
    const p=await ctx.newPage();p.setDefaultTimeout(9000);
    p.on('dialog',d=>deny?d.dismiss():d.accept());p.on('pageerror',e=>errors.push(e.message));
    await p.goto(base+'/#pilot');await p.locator('#rdComposer').waitFor({state:'attached'});return p;
   };
   const p=await page(),out=p.locator('#expertProjectOut'),memory=p.locator('#trialMemory');
   const click=(name,scope=p)=>scope.getByRole('button',{name,exact:true}).first().click();
   const fill=async(scope,pairs)=>{for(const [n,v] of Object.entries(pairs))await scope.getByLabel(n,{exact:true}).fill(v)};
   const fits=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'overflow '+width);
   const data=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),store);
   const draw=async()=>{
    if(!await p.locator('#universalBrief').isVisible())await p.locator('#rdEditRequest').click();
    await p.locator('#universalBrief').fill(question);await click('Ürün tasarla');await click('Çevrimdışı pilot oluştur');
    await out.locator('[data-trial]').first().waitFor();
    return p.evaluate(()=>window.ChemExpert.latest().selectedRecipe);
   };
   assert.equal(await draw(),0);
   let trial=out.locator('[data-trial]').first();await trial.locator('summary').first().click();
   await trial.getByLabel('Deney özelliği').selectOption('ph');
   await fill(trial,{'Yöntem kodu':'SYN-M','Deney numunesi':'SYN-01','Deneyi yapan':'LAB','Lot rumuzu (isteğe bağlı)':'L01',
    'Deney alt sınırı':'3,3','Deney üst sınırı':'3,5','Ölçülen sonuç':'3,8'});
   await trial.getByText('Ölçüm öncesi tahmin',{exact:true}).click();
   await fill(trial,{'Beklediğiniz değer':'3,4','Tahmin hata payı ±':'0,1'});
   await click('Tahmini sabitle',trial);await trial.getByText(/Ölçüm girildikten/).waitFor();
   await fill(trial,{'Ölçülen sonuç':''});
   deny=true;await click('Tahmini sabitle',trial);deny=false;
   assert.ok(!(await data())?.forecasts);
   await click('Tahmini sabitle',trial);await trial.locator('.forecastReading').first().waitFor();
   const before=await data();assert.equal(before.forecasts[0].expected,3.4);assert.ok(!before.trials);
   await fits();
   const other=await page();
   const open=async c=>{
    const box=c.locator('#trialMemory');
    await c.locator('[data-rd-go=kayit]').click();if(!await box.evaluate(n=>n.open))await box.locator('summary').first().click();
    const view=box.locator('.forecastLog');await view.locator('summary').first().click();
    await view.getByText('Bekleyen tahmine ölçüm gir',{exact:true}).click();
    await fill(view,{'İlk ölçüm (pH)':'3,8','Ölçüm belirsizliği ±':'0,05','Ölçen kişi rumuzu':'LAB'});
    return view;
   };
   const stale=await open(other);
   await p.reload();await p.locator('#rdComposer').waitFor({state:'attached'});
   const view=await open(p);await ctx.setOffline(true);await fits();
   deny=true;await click('İlk ölçümü kaydet',view);assert.deepEqual(await data(),before);deny=false;
   await click('İlk ölçümü kaydet',view);await view.getByText('Hata payı dışında',{exact:true}).waitFor();
   await view.getByText('Deney hedefi · Aralığın dışında',{exact:true}).waitFor();
   const book=await data();assert.deepEqual(book.forecasts,before.forecasts);assert.equal(book.trials[0].forecastId,book.forecasts[0].id);
   assert.equal(book.trials[0].state,'outside');
   await click('İlk ölçümü kaydet',stale);await stale.getByText(/Tahmin veya ölçüm değişti/).waitFor();await other.close();
   assert.deepEqual(await data(),book);
   assert.ok(await p.evaluate(async key=>{
    const data=JSON.parse(localStorage.getItem(key)),pw='only-a-synthetic-pass';
    const b=await ChemProjects.encryptBook(data,pw),x=await ChemProjects.decryptBook(b,pw);
    const {rows,forecasts}=PilotReview.records(x),[g]=PilotReview.compareForecasts(rows,forecasts);
    return Math.abs(g.mae-0.4)<1e-10&&g.n===1&&g.outside===1&&!new TextDecoder().decode(b).includes('SYN-M');
   },store));
   await fits();assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
   if(!live&&process.env.CHEMLAB_FORECAST_GUIDE==='1'&&width===390)await view.screenshot({path:'../../outputs/forecast-390.png'});
   await ctx.close();console.log(width,'px · prospective estimate, reload, offline, cancellation, stale tab, deviation and CLPF passed');
  }
 }finally{await browser.close();server.closeAllConnections();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
