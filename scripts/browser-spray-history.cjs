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
   const history=box.locator('.rdSprayHistory');
   const open=async()=>{
    await history.locator(':scope > summary').click();
    await history.getByText(/Bu pilot ve ölçekte/).first().waitFor();
   };
   const field=label=>history.getByLabel(label,{exact:true});
   const ack=history.getByRole('checkbox');
   const save=async()=>{await ack.check();await click(history,'Ölçümü numuneye kaydet')};
   const records=()=>p.evaluate(async()=> (await ChemProjects.repository(indexedDB).all()).map(x=>x.version));
   const values=['250','15','30','5','10','60'];
   for(const [i,v] of values.entries())await box.locator('input').nth(i).fill(v);
   await open();
   const meta={'Numune kodu':'SYN-N1','Parti rumuzu':'SYN-L1','Kabul ölçütü':'Nem ölçümü','Deneme kodu':'D1',
    'Sorumlu rumuzu':'OP','Analiz yöntemi':'Sentetik','Kurutucu kodu':'TEST','Atomizasyon yöntemi':'Disk'};
   for(const [name,value] of Object.entries(meta))await field(name).fill(value);
   await history.getByText('Hava, debi ve su aktivitesi',{exact:true}).click();
   await field('Ortalama besleme (kg/sa)').fill('125');
   await save();assert.match(await history.innerText(),/birlikte girin/);assert.deepEqual(await records(),[]);
   await field('Etkin besleme süresi (dk)').fill('120');
   await field('Su aktivitesi (aw)').fill('0,42');await field('aw sıcaklığı (°C)').fill('22');
   await save();
   await history.getByText(/Deneme kaydedildi · D1/).waitFor();
   assert.deepEqual(await records(),[3]);await fits();
   const entry=history.locator('.rdSavedRun').first();
   await entry.locator(':scope > summary').click();
   assert.match(await entry.innerText(),/SYN-N1[\s\S]+76 %[\s\S]+250 kg[\s\S]+0,42/);
   if(width===390&&!mobile&&process.env.CHEMLAB_HISTORY_GUIDE==='1')await entry.screenshot({path:'../../outputs/history-v167.png'});
   await field('Deneme kodu').fill('d1');await save();await history.getByText(/zaten kullanıldı/).waitFor();
   assert.deepEqual(await records(),[3]);
   await field('Deneme kodu').fill('D2');await save();
   await history.getByText(/Deneme kaydedildi · D2/).waitFor();assert.deepEqual(await records(),[4]);
   await c.setOffline(false);await p.reload();await box.locator('summary').first().click();await c.setOffline(true);await open();
   assert.equal(await history.locator('.rdSavedRun').count(),2);
   assert.equal(await box.getByLabel('Toplanan toz (kg)').inputValue(),'');
   await click(history,'Projede aç ve yedekle');
   await p.locator('#projectPassword').waitFor();await p.locator('#projectHistory').getByText(/SYN-L1/).first().waitFor();
   assert.match(await p.locator('#projectHistory').innerText(),/Stüdyo [\s\S]+Teorik toz 39,062422/);
   if(width===390){
    const pass='synthetic pilot backup';
    await p.locator('#projectPassword').fill(pass);
    const [download]=await Promise.all([p.waitForEvent('download'),p.locator('#exportProject').click()]);
    const data=await fs.readFile(await download.path());
    assert.equal(data.includes('SYN-L1'),false);
    const restored=await p.evaluate(async({file,pass})=>{
     const bytes=Uint8Array.from(file);
     const a=await ChemProjects.decrypt(bytes,pass);
     return [a.events.length,ChemDrying.sprayRecord(a.events.at(-1).studio).result.dryRecovery];
    },{file:Array.from(data),pass});
    assert.deepEqual(restored,[4,76]);
    // The portable server deliberately rejects an unpaired browser profile.
    if(!process.env.CHEMLAB_PORTABLE_TEST){
     const clean=await browser.newContext({serviceWorkers:'block'});
     await clean.route('**/*',r=>new URL(r.request().url()).origin===base&&r.request().method()==='GET'?r.continue():r.abort());
     const q=await clean.newPage();
     q.on('dialog',d=>d.accept());
     await q.goto(base+'/#pilot');await q.locator('#rdComposer').waitFor();
     await clean.setOffline(true);
     assert.equal(await q.evaluate(async()=> (await ChemProjects.repository(indexedDB).all()).length),0);
     await q.evaluate(()=>ChemExpert.openTool('projects','projectPassword'));
     const restore=async secret=>{
      await q.locator('#projectPassword').fill(secret);
      await q.locator('#projectFile').setInputFiles({name:'test.clp',mimeType:'application/octet-stream',buffer:data});
     };
     await restore(pass+'X');
     await q.locator('#projectBackupStatus').filter({hasText:/açılamadı/}).waitFor();
     assert.equal(await q.evaluate(async()=> (await ChemProjects.repository(indexedDB).all()).length),0);
     await restore(pass);
     await q.locator('#projectBackupStatus').filter({hasText:/geri yüklendi/}).waitFor();
     assert.match(await q.locator('#projectHistory').innerText(),/SYN-L1/);
     await clean.close();
    }
   }
   if(width===1440){
    await c.setOffline(false);
    const second=await c.newPage();await second.goto(base+'/#pilot');await second.locator('#expertProjectOut .rdSpray').first().waitFor();
    await c.setOffline(true);
    const prev=await p.evaluate(async()=> (await ChemProjects.repository(indexedDB).all())[0]);
    const append=(page,name,allowed=true)=>page.evaluate(async({prev,name,allowed})=>{
     const db=ChemProjects.repository(indexedDB);
     try{await db.saveSpray(prev,{...prev.events.at(-1),runCode:name},()=>allowed);return 'ok'}
     catch(e){return e.message}
    },{prev,name,allowed});
    assert.match(await append(p,'D3',false),/değişti/);
    assert.deepEqual(await records(),[4]);
    const race=await Promise.all([append(p,'D3'),append(second,'D4')]);
    assert.equal(race.filter(x=>x==='ok').length,1);
    assert.ok(race.some(x=>x.includes('başka sekmede')));
    assert.deepEqual(await records(),[5]);await second.close();
   }
   assert.deepEqual(errors,[]);assert.deepEqual(posts,[]);
   await c.close();console.log(width+' px · '+(mobile?'WebKit':'Edge')+' · sample, duplicate, second run, reload, project and history OK');
  }
 }finally{await browser?.close();server.close();server.closeAllConnections()}
})().catch(e=>{console.error(e);process.exitCode=1});
