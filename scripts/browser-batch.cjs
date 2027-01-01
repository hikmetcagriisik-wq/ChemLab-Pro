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
   const p=await page(),out=p.locator('#expertProjectOut'),memory=p.locator('#trialMemory');
   const click=(name,scope=p)=>scope.getByRole('button',{name,exact:true}).first().click();
   const fill=async(scope,pairs)=>{for(const [n,v] of Object.entries(pairs))await scope.getByLabel(n,{exact:true}).fill(v)};
   const fits=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'overflow '+width);
   const data=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),store);
   const draw=async()=>{
    if(!await p.locator('#universalBrief').isVisible())await p.locator('#rdEditRequest').click();
    await p.locator('#universalBrief').fill(question);await click('Ürün tasarla');await click('Çevrimdışı pilot oluştur');
    await click('Proses eğrisini izle',out);
    const root=out.locator('[data-process-curve][open]').first();
    await root.locator('select').first().waitFor();
    return root;
   };
   const root=await draw(),act=name=>click(name,root);
   await fits();assert.equal(await root.getByRole('combobox',{name:'İşlem',exact:true}).inputValue(),'caramel');
   await fill(root,{'Parti kodu':'SYN-1','Parti başlangıcı':'2022-01-01T11:00','Üretim hattı':'SYN-H','Parti girişi kg':'250','Proses sürümü':'SYN-R','Yöntem kodu':'SYN-M','Parti hedefi':'16'});
   await fill(root,{'Dakika':'5','Renk gücü':'15','Brix °Bx':'30'});
   await act('Ölçüm ekle');await act('Partiyi kapat');
   await act('Düzeltmeye aktar');
   const panel=out.locator('[data-batch-review][open]').first();
   const risk=panel.getByLabel('Sapma sınıfı'),mode=panel.getByLabel('İnceleme türü');
   const tap=label=>click(label,panel);
   const field=(label,part=panel)=>part.getByLabel(label,{exact:true});
   const preview=panel.locator('.batchOutput');
   const calc='Denemeyi hesapla',save='Deneme taslağını sakla';
   const prepare=async()=>{
    await fill(panel,{'Yazılı değerlendirme kodu':'QC-1'});
    for(const box of await panel.getByRole('checkbox').all())await box.check();
   };
   await risk.selectOption('safety');assert.match(await panel.innerText(),/Partiyi ayırın/);
   assert.equal(await panel.getByRole('button',{name:calc}).count(),0);
   await risk.selectOption('analytical');
   assert.equal(await field('Kaynak lot').inputValue(),'SYN-1');
   assert.equal(await field('Parti Renk gücü').inputValue(),'15');
   assert.equal(await field('Ölçülen net kg').inputValue(),'');
   await tap(calc);await panel.getByText(/İnceleme eksik/).waitFor();
   await fill(panel,{'Ölçülen net kg':'100','Azami kütle kg':'125','Başlangıç numunesi g':'100','Pilot terazisi adımı g':'0,1',
    'Renk gücü ±':'0,1','Renk gücü alt':'11','Renk gücü hedef':'12','Renk gücü üst':'13',
    'Stok lotu':'SYN-BAZ','Kullanılabilir kg':'50','Stok Renk gücü':'0','Stok Renk gücü ±':'0'});
   await prepare();await fits();await tap(calc);
   await preview.getByText(/25 g · SYN-BAZ/).waitFor();await fits();
   await preview.getByText(/Tartım sonrası tahmini/).waitFor();
   await preview.getByText('Kuramsal kütle dengesi').click();assert.match(await preview.innerText(),/100 kg başlangıç \+ 25 kg ilave → 125 kg/);
   if(process.env.CHEMLAB_GUIDE==='1'&&!live){
    await preview.getByText('Kuramsal kütle dengesi').click();
    await preview.evaluate(n=>n.scrollIntoView({block:'center'}));
    await p.screenshot({path:'../../outputs/batch-'+width+'.png'});
   }
   deny=true;await tap(save);deny=false;assert.ok(!(await data()).batchReviews);
   await tap(save);await panel.getByText(/Taslak saklandı/).waitFor();
   assert.equal((await data()).batchReviews.length,1);await tap('Yeniden denetle ve ölç');
   await fill(panel,{'Yeni numune kodu':'SYN-N','Tekrar Renk gücü CU':'12,1','Tekrar Renk gücü ±':'0,2'});
   await tap('Ölçümü kaydet');await panel.getByText(/Ölçüm aralık içinde/).waitFor();
   const book=await data();assert.equal(book.batchReviews.length,2);assert.equal(book.processRuns.length,1);
   assert.ok(await p.evaluate(async k=>{
    const b=JSON.parse(localStorage.getItem(k)),pw='synthetic-passphrase',buf=await ChemProjects.encryptBook(b,pw);
    const copy=await ChemProjects.decryptBook(buf,pw);
    return BatchReview.merge(copy.processRuns,[],copy.batchReviews).length===2&&!new TextDecoder().decode(buf).includes('SYN-BAZ');
   },store));
   if(!await p.locator('#universalBrief').isVisible())await p.locator('#rdEditRequest').click();
   await click('Sorun çöz');
   await p.locator('#universalBrief').fill('Ağır metal şüphesi olan parti kurtarma');
   await click('Yerel nedenleri incele');await out.getByText(/izole et/).waitFor();
   assert.equal(await out.getByText('Seçilen reçetede parti incele').count(),0);
   await p.locator('#universalBrief').fill('Spesifikasyon dışı parti için otomatik paçal');
   await click('OpenAI ile nedeni araştır');
   await click('Seçilen reçetede parti incele',out);
   await mode.selectOption('joint');await risk.selectOption('analytical');
   await panel.getByLabel('Kapalı partiden al').selectOption({index:1});
   assert.equal(await field('Parti Brix').inputValue(),'30');
   await fill(panel,{'Ölçülen net kg':'100','Azami kütle kg':'200','Başlangıç numunesi g':'100',
    'Renk gücü ±':'0,1','Renk gücü alt':'11','Renk gücü hedef':'12','Renk gücü üst':'13',
    'Brix ±':'0,2','Brix alt':'31','Brix hedef':'32','Brix üst':'33',
    'Stok lotu':'SYN-B','Kullanılabilir kg':'100','Stok Renk gücü':'0','Stok Renk gücü ±':'0','Stok Brix':'20','Stok Brix ±':'0,2'});
   await tap('Stok ekle');
   await fill(panel.locator('.batchStock').filter({hasText:'Stok lotu'}).nth(1),
    {'Stok lotu':'SYN-C','Kullanılabilir kg':'100','Stok Renk gücü':'10','Stok Renk gücü ±':'0,1','Stok Brix':'60','Stok Brix ±':'0,2'});
   await prepare();await tap(calc);await preview.getByText(/Teorik Brix · 32/).waitFor();assert.match(await preview.innerText(),/Teorik Renk gücü · 12/);
   await fits();await risk.selectOption('legal');assert.equal(await preview.textContent(),'');
   await risk.selectOption('analytical');await mode.selectOption('ph');
   await fill(panel,{'Kaynak lot':'SYN-P','Ölçüm yöntemi':'M','Ölçülen net kg':'100','Azami kütle kg':'120','Başlangıç numunesi g':'100',
    'Parti pH':'4','pH ±':'0,01','pH alt':'3,2','pH hedef':'3,4','pH üst':'3,6',
    'Titrasyon stok lotu':'SYN-T','Stok saflığı %':'10','Kümülatif stok g ve pH':'0;4\n0,1;3,6\n0,3;3,2'});
   await field('Titrasyon yönü').selectOption('acid');await prepare();await tap(calc);
   await preview.getByText(/0,2 g aynı stok/).waitFor();assert.doesNotMatch(await preview.innerText(),/Teorik son kütle/);await fits();
   await mode.selectOption('tone');await fill(panel,{'Kaynak lot':'SYN-A','Ölçüm yöntemi':'M','Ölçülen net kg':'100','Azami kütle kg':'120','Başlangıç numunesi g':'100',
    'Referans L*':'50','Referans a*':'0','Referans b*':'0','Parti L*':'50','Parti a*':'-4','Parti b*':'-2','ΔE00 ±':'0,2','ΔE00 üst sınır':'1'});
   await prepare();await tap(calc);await preview.getByText(/Δa\* 4/).waitFor();await fits();
   await mode.selectOption('brix');await fill(panel,{'Kaynak lot':'SYN-1','Ölçüm yöntemi':'M','Ölçülen net kg':'100','Azami kütle kg':'125','Başlangıç numunesi g':'100',
    'Parti Brix':'30','Brix ±':'0,1','Brix alt':'23','Brix hedef':'24','Brix üst':'25','İlave su lotu':'SYN-W'});
   await field('Sulu ürün').selectOption('extract');
   await prepare();await tap(calc);await preview.getByText(/Su ilavesi 25 g/).waitFor();
   const other=await page();
   await other.evaluate(async()=>{
    const db=ChemProjects.repository(indexedDB);
    let x=await db.save(null,{type:'brief',title:'SYN',data:{brief:'Pilot'}});
    x=await db.save(x,{type:'sample',briefId:x.id,test:'pilot',code:'SYN-S',lot:'syn-1',owner:'QC',due:'2027-01-15',acceptance:'SYN'});
    await db.save(x,{type:'issue',sampleId:x.events.at(-1).id,kind:'separation',finding:'SYN',containment:'SYN',owner:'QC',due:'2027-01-17'});
   });
   await panel.getByText(/kalite kayıtları değişti/).waitFor();assert.equal(await preview.textContent(),'');
   await ctx.setOffline(true);await panel.getByText('2 · Kalite kontrolü').click();
   await prepare();await tap(calc);await panel.getByText(/Açık uygunsuzluk/).waitFor();
   await panel.getByText('Kayıtlı incelemeler').click();await tap('Yeniden denetle ve ölç');
   await panel.getByText(/Açık uygunsuzluk/).waitFor();assert.equal(await preview.textContent(),'');
   assert.deepEqual(await data(),book);await fits();
   assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
   await ctx.close();console.log(width,'px · closed run, gates, five paths, trial, retest, encrypted backup, local routing, lot hold and offline stale guard passed');
  }
 }finally{await browser.close();server.closeAllConnections();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
