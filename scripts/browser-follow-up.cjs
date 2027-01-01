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
    const at=await p.evaluate(()=>document.querySelector('[data-rd-go][data-on]').dataset.rdGo);await p.locator('[data-rd-go=pilot]').evaluate(n=>n.click());
    if(!await p.locator('#universalBrief').isVisible())await p.locator('#rdEditRequest').click();
    await p.locator('#universalBrief').fill(question);await click('Ürün tasarla');await click('Çevrimdışı pilot oluştur');
    await out.locator('[data-trial]').first().waitFor();
    const chosen=await p.evaluate(()=>window.ChemExpert.latest().selectedRecipe);await p.locator('[data-rd-go='+at+']').evaluate(n=>n.click());return chosen;
   };
   assert.equal(await draw(),0);
   let trial=out.locator('[data-trial]').first();await trial.locator('summary').first().click();
   await trial.getByLabel('Deney özelliği').selectOption('ph');
   await fill(trial,{'Yöntem kodu':'SYN-M','Deney numunesi':'SYN-01','Deneyi yapan':'LAB','Deney alt sınırı':'3,3','Deney üst sınırı':'3,5','Ölçülen sonuç':'3,8','Belirsizlik ±':'0,05'});
   await click('Aralıkları karşılaştır',trial);await click('Deney sonucunu kaydet',trial);
   assert.equal((await data()).trials[0].state,'outside');
   await out.locator('.rdTrialFlag:visible').first().waitFor();
   assert.equal(await draw(),1);
   const failedCard=out.locator('.expertRecipe').filter({has: p.locator('.rdTrialFlag:visible')}).first();
   await click('Teknik ayrıntılar',failedCard);
   const card=out.locator('.rdRecipeCards>.expertRecipe:visible').first();
   await click('Bu reçeteyi seç · prosese geç',card);
   assert.equal(await p.evaluate(()=>window.ChemExpert.latest().selectedRecipe),1);
   await card.locator('.rdTrialFlag:visible').first().waitFor();
   await p.locator('[data-rd-go=kayit]').click();await memory.locator('summary').first().click();
   const item=memory.locator('.trialCase').first();await item.locator('summary').first().click();
   await item.getByText('Yeni numuneyle tekrar ölç',{exact:true}).click();
   await item.getByLabel('Kontrol edilen etken').selectOption('device');
   await fill(item,{'Yapılan kontrol veya düzeltme':'Cihaz ve kontrol örneği incelendi','Yeni numune kodu':'SYN-01','Ölçen rumuzu':'LAB','Tekrar sonucu (pH)':'3,4','Tekrar belirsizliği ±':'0,05'});
   await click('Tekrarı karşılaştır',item);await item.getByText(/Bu numune ve yöntem/).waitFor();
   await fill(item,{'Yeni numune kodu':'SYN-02'});await click('Tekrarı karşılaştır',item);
   await fill(item,{'Tekrar sonucu (pH)':'3,42'});
   assert.ok(await item.getByRole('button',{name:'Tekrarı kaydet'}).isDisabled());
   await click('Tekrarı karşılaştır',item);await click('Tekrarı kaydet',item);
   assert.equal((await data()).trials.length,2);
   await memory.locator('[data-case-stage=awaiting]').waitFor();
   const other=await page(),otherBook=other.locator('#trialMemory'),otherCase=otherBook.locator('.trialCase').first();
   await other.locator('[data-rd-go=kayit]').click();await otherBook.locator('summary').first().click();await otherCase.locator('summary').first().click();
   await ctx.setOffline(true);
   await item.locator('summary').first().click();await fits();
   const review={'İnceleyen rumuzu':'QC','İnceleme gerekçesi':'Yöntem ve numune kontrol edildi'};
   await fill(item,review);
   assert.equal(await item.locator('.trialPoint strong').first().evaluate(n=>getComputedStyle(n).color),'rgb(23, 52, 74)');
   if(!live&&process.env.CHEMLAB_GUIDE==='1')await item.screenshot({path:'../../outputs/follow-up-'+width+'.png'});
   deny=true;await click('İncelemeyi kaydet',item);assert.equal((await data()).trialReviews,undefined);deny=false;
   assert.equal(await draw(),1);
   await click('İncelemeyi kaydet',item);assert.equal((await data()).trialReviews.length,1);
   await fill(otherCase,review);await click('İncelemeyi kaydet',otherCase);
   await otherCase.getByText(/Deney geçmişi değişti/).waitFor();await other.close();
   assert.equal((await data()).trialReviews.length,1);
   await memory.getByText('İlk ölçümlerde hedefe uyum',{exact:true}).click();
   await memory.getByText(/Aralıkta 0 \/ 1/).waitFor();
   assert.match(await memory.locator('.trialStat').innerText(),/Ayrı tekrar 1/);await fits();
   assert.equal(await draw(),0);
   await memory.getByLabel('Sapma durumu').selectOption('reviewed');
   await item.locator('summary').first().click();await fill(item,review);await click('Sapmayı yeniden aç',item);
   assert.equal((await data()).trialReviews.length,2);assert.equal(await draw(),1);
   assert.deepEqual((await data()).trials.map(x=>x.value),[3.42,3.8]);
   assert.ok(await p.evaluate(async key=>{
    const data=JSON.parse(localStorage.getItem(key)),pw='only-a-synthetic-pass';
    const b=await ChemProjects.encryptBook(data,pw),x=await ChemProjects.decryptBook(b,pw);
    return PilotReview.records(x).issues[0].stage==='reopened'&&!new TextDecoder().decode(b).includes('SYN-M');
   },store));
   await fits();assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
   await ctx.close();console.log(width,'px · deviation, alternate, retest, two tabs, review, reopening, encrypted backup passed');
  }
 }finally{await browser.close();server.closeAllConnections();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
