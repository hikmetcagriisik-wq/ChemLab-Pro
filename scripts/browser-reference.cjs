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
    const p=await ctx.newPage();p.setDefaultTimeout(18000);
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
   const initial=async(id,value)=>{
    await fill(trial,{'Yöntem kodu':'SYN-M','Deney numunesi':id,'Deneyi yapan':'LAB','Lot rumuzu (isteğe bağlı)':'L01',
     'Deney alt sınırı':'3,3','Deney üst sınırı':'3,5','Ölçülen sonuç':value,'Belirsizlik ±':'0,01'});
    await click('Aralıkları karşılaştır',trial);await click('Deney sonucunu kaydet',trial);
   };
   await initial('SYN-1','3,35');
   const panel=trial.locator('.lotBook');
   await panel.locator('summary').first().click();
   await panel.getByText(/İncelenebilir seri yok/).waitFor();
   await initial('SYN-2','3,38');
   await panel.locator('summary').first().click();
   await panel.getByText('Seriyi incele',{exact:true}).click();
   await panel.getByLabel('Belge kaynağı').selectOption('lab');
   await fill(panel,{'Belge ve sürüm rumuzu':'SYN-V1','Karar veren rumuzu':'QA','Karar gerekçesi':'İki bağımsız test incelendi'});
   deny=true;await click('Karşılaştırmaya aç',panel);assert.equal((await data()).lotReferences,undefined);
   deny=false;await click('Karşılaştırmaya aç',panel);
   await panel.getByText(/SYN-V1 · Etkin/).waitFor();await fits();
   const before=await data();assert.equal(before.lotReferences[0].trials.length,2);
   const other=await page(),archive=other.locator('#trialMemory');
   await other.locator('[data-rd-go=kayit]').click();await archive.locator('summary').first().click();
   await archive.locator('.lotBook summary').first().click();
   const withdraw=async scope=>{
    await scope.getByText('Referansı geri çek',{exact:true}).click();
    await fill(scope,{'Karar veren rumuzu':'QA','Karar gerekçesi':'Ölçüm yöntemi değişti'});
    await click('Geri çekmeyi kaydet',scope);
   };
   await ctx.setOffline(true);
   await draw();
   await out.locator('.lotHint:visible').first().waitFor();
   await trial.locator('summary').first().click();await panel.locator('summary').first().click();
   await panel.getByText('Yeni lotu karşılaştır',{exact:true}).click();
   await fill(panel,{'Karşılaştırma lotu':'l01','Karşılaştırma numunesi':'SYN-3','Karşılaştırmayı yapan':'LAB2','Yeni ölçüm (pH)':'3,46','Yeni belirsizlik ±':'0,01'});
   await click('Farkı hesapla',panel);await panel.getByText(/Farklı lot/).waitFor();
   await fill(panel,{'Karşılaştırma lotu':'L02'});
   await click('Farkı hesapla',panel);await panel.getByText('Referansın üstünde',{exact:true}).waitFor();
   await panel.getByText('Deney hedefi · Aralığın içinde',{exact:true}).waitFor();
   await fill(panel,{'Yeni ölçüm (pH)':'3,47'});
   assert.ok(await panel.getByRole('button',{name:'Lot ölçümünü kaydet'}).isDisabled());
   await click('Farkı hesapla',panel);await click('Lot ölçümünü kaydet',panel);
   await panel.getByText(/Yeni lot · L02/).waitFor();await fits();
   if(!live&&width===390&&process.env.CHEMLAB_REFERENCE_GUIDE==='1')await panel.locator('.lotRecord').first().screenshot({path:'../../outputs/reference-390.png'});
   const book=await data();assert.equal(book.trials.length,3);
   assert.equal(book.trials[0].referenceId,book.lotReferences[0].id);
   assert.equal(book.trials[0].value,3.47);assert.equal(book.trials[0].lot,'L02');
   await withdraw(archive.locator('.lotBook'));await archive.getByText(/Deney defteri değişti/).waitFor();
   assert.deepEqual(await data(),book);await other.close();
   await withdraw(panel);await panel.getByText(/SYN-V1 · Geri çekildi/).waitFor();
   assert.equal(await panel.getByText('Yeni lotu karşılaştır',{exact:true}).count(),0);
   assert.deepEqual((await data()).trials,book.trials);
   assert.ok(await p.evaluate(async k=>{
    const d=JSON.parse(localStorage.getItem(k)),pw='synthetic-test-password';
    const bytes=await ChemProjects.encryptBook(d,pw),copy=await ChemProjects.decryptBook(bytes,pw);
    const ref=PilotReview.records(copy).references.reviews[0];
    return !new TextDecoder().decode(bytes).includes('SYN-V1')&&ref.status==='withdrawn'&&ref.links.length===1;
   },store));
   await fits();assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
   await ctx.close();console.log(width,'px · paired lots, interval comparison, offline, stale, withdrawal and CLPF passed');
  }
 }finally{await browser.close();server.closeAllConnections();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
