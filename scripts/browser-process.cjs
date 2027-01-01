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
    const p=await ctx.newPage();p.setDefaultTimeout(live?20000:4500);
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
   await fill(root,{'Parti kodu':'SYN-1','Parti başlangıcı':'2022-01-01T11:00','Üretim hattı':'SYN-H','Parti girişi kg':'10','Proses sürümü':'SYN-R','Yöntem kodu':'SYN-M','Parti hedefi':'16'});
   const csv=root.locator('summary').filter({hasText:'CSV ile'});await csv.click();
   const file=buffer=>root.getByLabel('Altı sütunlu CSV').setInputFiles({name:'demo.csv',mimeType:'text/csv',buffer:Buffer.from(buffer)});
   await file('0;=1;;;;');await root.getByText(/Yalnız sayısal/).waitFor();
   const samples='dakika;renk;brix;sicaklik;ph;nem\n0;10;32;22;6;\n5;12;33;25;5,5;\n10;14;34;28;5;';
   await file(samples);await root.getByText(/3 yeni ölçüm/).waitFor();await fits();
   assert.equal((await data())?.processRuns,undefined);
   await act('Satırları ekle');
   const report=root.locator('.curveReport');
   await report.locator('svg').waitFor();assert.match(await report.innerText(),/≈ 5 dk/);
   await act('Partiyi sakla');assert.equal((await data()).processRuns[0].points.length,3);
   const snap=await data();
   await fill(root,{'Dakika':'16','Renk gücü':'16','Brix °Bx':'35'});
   await act('Ölçüm ekle');assert.match(await report.innerText(),/Hedef son ölçümde/);
   deny=true;await act('Partiyi kapat');deny=false;
   assert.deepEqual(await data(),snap);await act('Partiyi kapat');
   assert.equal((await data()).processRuns[0].closed,true);
   await act('Yeni parti');await fill(root,{'Parti kodu':'SYN-2','Parti başlangıcı':'2022-01-02T11:00'});
   await csv.click();await file(samples);await act('Satırları ekle');
   await root.getByText(/Geriye dönük sınama/).waitFor();assert.match(await report.innerText(),/1 parti .* hatası 1 dk/);
   await act('Partiyi sakla');await fits();
   const plot=report.getByRole('combobox',{name:'Grafikte göster'});
   await plot.selectOption('4');
   assert.match(await report.locator('svg').getAttribute('aria-label'),/pH/);
   assert.equal(await report.locator('circle').count(),3);
   await plot.selectOption('1');
   if(process.env.CHEMLAB_GUIDE==='1'&&!live){
    await report.evaluate(n=>n.scrollIntoView({block:'center'}));
    await p.screenshot({path:'../../outputs/process-'+width+'.png'});
   }
   await report.locator('summary').click();await fits();assert.match(await report.innerText(),/SYN-1/);
   const before=await data();
   const backup=await p.evaluate(async key=>{
    const data=JSON.parse(localStorage.getItem(key)),pw='only-a-synthetic-pass';
    const b=await ChemProjects.encryptBook(data,pw);
    if(new TextDecoder().decode(b).includes('SYN-1'))throw Error('plaintext');
    return [...b];
   },store);
   await p.reload();await p.locator('#rdComposer').waitFor({state:'attached'});
   const resumed=await draw();await click('Partiyi aç',resumed);
   assert.match(await resumed.innerText(),/SYN-2/);
   await ctx.setOffline(true);
   await fill(resumed,{'Dakika':'15','Renk gücü':'15,5'});
   await act('Ölçüm ekle');await act('Partiyi sakla');
   const full=await data();assert.equal(full.processRuns[1].points.length,4);
   await p.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[store,before]);
   await fill(resumed,{'Dakika':'20','Renk gücü':'17'});
   await act('Ölçüm ekle');await act('Partiyi sakla');await root.getByRole('alert').waitFor();
   assert.deepEqual(await data(),before);
   const sheet=out.locator('[data-pilot-sheet][open]').first();
   await sheet.locator('summary').filter({hasText:'Sürüm geçmişi ve yedek'}).first().click();
   await p.evaluate(k=>localStorage.removeItem(k),store);
   await fill(sheet,{'Tesis yedek parolası':'only-a-synthetic-pass'});
   await sheet.getByLabel('Tesis yedeğini birleştir').setInputFiles({name:'demo.clpf',mimeType:'application/octet-stream',buffer:Buffer.from(backup)});
   await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k))?.processRuns?.length===2,store);
   assert.deepEqual(await data(),before);await fits();
   assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
   await ctx.close();console.log(width,'px · process, CSV, forecast, history, cancel, resume, offline, stale, encrypted restore passed');
  }
 }finally{await browser.close();server.closeAllConnections();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
