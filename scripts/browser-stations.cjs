'use strict';
// Synthetic local data only. In live mode reject all mutating requests, including inference.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const {once}=require('node:events'),express=require('express');
const {append}=require('../public/projects'),{mergeBackup}=require('../public/factory-lab');
const live=process.argv.includes('--live');
function example(){
 let p=append(null,{type:'brief',title:'Sentetik pilot',data:{brief:'Kontrol'}},'brief');
 for(const i of [1,2]){
  p=append(p,{type:'sample',code:'N'+i,lot:'L'+i,test:'pilot',owner:'QC',acceptance:'Test',briefId:'brief',due:'2027-01-10'},'s'+i);
  p=append(p,{type:'inspection',owner:'QA',date:'2024-10-10',metric:'X',specId:'S',certId:'C'+i,coaLot:'L'+i,
   specUnit:'%',labUnit:'%',specMethod:'M',labMethod:'M',low:'0',high:'100',measured:i===1?'10':'10.2',sampleId:'s'+i,assayBasis:'wet'},'c'+i);
 }
 return p;
}
(async()=>{
 const app=express();app.use(express.static('public'));
 app.get('/api/health',(_,res)=>res.json({ok:true,providers:{openai:false},openaiOnly:true}));
 const server=app.listen(0,'127.0.0.1');await once(server,'listening');
 const origin=live?'https://chemlab-pro-zhxr.onrender.com':'http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH});
 try{
  for(const width of [320,390,1440]){
   const context=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block'});
   const page=await context.newPage(),errors=[],sent=[];
   page.setDefaultTimeout(9000);page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',r=>{
    const q=r.request();
    if(q.method()!=='GET'||new URL(q.url()).origin!==origin){
     if(q.method()!=='GET')sent.push(q.method());
     return r.abort();
    }
    return r.continue();
   });
   await page.goto(origin+'/#pilot');await page.locator('#rdComposer').waitFor();
   await page.evaluate(async p=>{await ChemProjects.repository(indexedDB).restore(p)},example());
   await page.locator('#universalBrief').fill('Ekonomik Cajun çeşnisi');
   const click=(root,name)=>root.getByRole('button',{name,exact:true}).first().click();
   await click(page,'Çevrimdışı pilot oluştur');
   const direct=width!==390;
   await click(page,direct?'Cihaz ve lot kontrolü':'Teknik ayrıntılar');
   const sheet=page.locator('[data-pilot-sheet]:visible').first();
   if(!direct)await sheet.locator(':scope > summary').click();
   assert.equal(await sheet.evaluate(n=>n.open),true);
   const fill=(name,value)=>sheet.getByLabel(name,{exact:true}).fill(String(value));
   const select=(name,value)=>sheet.getByLabel(name,{exact:true}).selectOption(value);
   const fit=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Taşma '+width);
   await fill('Giriş kg',250);
   await fill('Ölçülen net ürün kg',241);
   const devices=sheet.locator('[data-stations]');
   await devices.locator('summary').first().click();
   await sheet.getByText('Yeni cihaz ekle',{exact:true}).click();
   await fill('Cihaz kodu','K-01');await fill('En fazla yük kg',100);await fill('Bölüntü g',0.01);
   await fill('Üst sıcaklık °C',65);await fill('Ölçülen debi kg/sa',500);await fill('Şarj hazırlığı dk',5);
   await fill('İşlem sıcaklığı °C',70);
   await click(sheet,'Cihazı yerel kaydet');
   assert.match(await devices.innerText(),/Uygun değil/);
   assert.equal(await devices.locator('.stationCard button').count(),0);
   await fill('İşlem sıcaklığı °C',60);await click(sheet,'Cihazları karşılaştır');
   assert.match(await devices.innerText(),/3 eşit şarj/);assert.match(await devices.innerText(),/dk · 45/);await fit();
   if(!live&&process.env.CHEMLAB_GUIDE==='1')await devices.screenshot({path:'../../outputs/stations-'+width+'.png'});
   await click(devices,'Pilota aktar · K-01');
   assert.equal(await sheet.getByLabel('Şarj sınırı kg').inputValue(),'100');
   await click(sheet,'Yerel sürüm kaydet');
   const lots=sheet.locator('[data-substitute]');
   await lots.locator('summary').click();
   await click(lots,'Yerel COA kayıtlarını getir');
   await lots.locator('select').first().waitFor().catch(async()=>{throw Error(await lots.innerText())});
   await select('Kalite projesi','brief');
   await select('Değişecek satır','0');await select('Dengeleme satırı','1');
   await select('Referans COA','c1');await select('Aday COA','c2');
   await click(lots,'Referans lotu boş satıra al');
   await fill('Aday stok kg',0);await fill('Aday son kullanım','2099-01-01');
   await fill('Kontrol eden rumuzu','QC');await fill('Karşılaştırma belge kodu','S-01');
   await fill('Aday alt %',30);await fill('Aday üst %',33);
   await fill('Dengeleme alt %',24);await fill('Dengeleme üst %',26);
   const approve=async()=>{for(const n of await lots.getByRole('checkbox').all())await n.check()};
   await approve();
   await click(lots,'Lot denemesini hesapla');
   await lots.getByText(/Stok yetersiz/).waitFor();
   await fill('Aday stok kg',250);
   assert.equal(await lots.locator('input:checked').count(),0);
   await approve();await click(lots,'Lot denemesini hesapla');
   await lots.getByText(/Korunan aktif/).waitFor();await fit();
   if(!live&&process.env.CHEMLAB_GUIDE==='1')await lots.screenshot({path:'../../outputs/lot-'+width+'.png'});
   await click(lots,'Denemeyi ayrı sürüm kaydet');await lots.getByText(/ayrı kaydedildi/).waitFor();
   const state=await page.evaluate(()=>JSON.parse(localStorage.getItem('chemlab.factory.v1')));
   assert.equal(state.records.length,2);assert.equal(state.machines.length,1);
   const [v,base]=state.records;assert.equal(v.config.net,null);assert.equal(base.config.net,241);
   assert.equal(v.variant.lot,'L2');assert.ok(Math.abs(v.plan.weights[0].kg*1.02-base.plan.weights[0].kg)<1e-8);
   assert.equal(mergeBackup({version:1,records:[]},state).records.length,2);
   const forged=structuredClone(state);forged.records[0].variant.activeKg+=1;
   assert.throws(()=>mergeBackup({version:1,records:[]},forged),/uyuşmuyor/);
   await click(lots,'Lot denemesini hesapla');await lots.getByText(/Korunan aktif/).waitFor();
   await page.evaluate(async()=>{
    const db=ChemProjects.repository(indexedDB),[p]=await db.all();
    await db.save(p,{type:'issue',sampleId:'s2',kind:'separation',finding:'Test',containment:'Hold',owner:'QC',due:'2027-01-17'});
   });
   await click(lots,'Denemeyi ayrı sürüm kaydet');await lots.getByText(/Kalite kaydı değişti/).waitFor();
   assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('chemlab.factory.v1')).records.length),2);
   await sheet.getByText(/Sürüm geçmişi ve yedek · 2/).first().click();
   const pass='synthetic-profile-pass';
   await fill('Tesis yedek parolası',pass);
   const [file]=await Promise.all([page.waitForEvent('download'),click(sheet,'Şifreli tesis yedeği al')]);
   assert.equal(file.suggestedFilename(),'ChemLab-pilot.clpf');
   const bytes=require('node:fs').readFileSync(await file.path());
   assert.equal(bytes.includes(Buffer.from('K-01')),false);
   assert.equal(await sheet.getByLabel('Tesis yedek parolası').inputValue(),'');
   // Use a fresh, isolated browser profile. The original session stays intact.
   const second=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block'});
   const fresh=await second.newPage();fresh.setDefaultTimeout(9000);
   fresh.on('dialog',d=>d.accept());fresh.on('pageerror',e=>errors.push(e.message));
   await fresh.route('**/*',r=>r.request().method()==='GET'&&new URL(r.request().url()).origin===origin?r.continue():r.abort());
   await fresh.goto(origin+'/#pilot');await fresh.locator('#rdComposer').waitFor();
   await fresh.locator('#universalBrief').fill('Ekonomik Cajun çeşnisi');
   await click(fresh,'Çevrimdışı pilot oluştur');await click(fresh,'Cihaz ve lot kontrolü');
   const blank=fresh.locator('[data-pilot-sheet]:visible').first();
   await blank.getByText(/Sürüm geçmişi ve yedek · 0/).first().click();
   const restore=async value=>{
    await blank.getByLabel('Tesis yedek parolası').fill(value);
    await blank.getByLabel('Tesis yedeğini birleştir').setInputFiles({name:'test.clpf',mimeType:'application/octet-stream',buffer:bytes});
   };
   await restore(pass+'x');await blank.getByText(/Yedek açılamadı/).waitFor();
   assert.equal(await fresh.evaluate(()=>localStorage.getItem('chemlab.factory.v1')),null);
   await restore(pass);await blank.getByText(/3 kayıt eklendi/).waitFor();
   const copy=await fresh.evaluate(()=>JSON.parse(localStorage.getItem('chemlab.factory.v1')));
   assert.deepEqual(copy.records,state.records);assert.deepEqual(copy.machines,state.machines);await second.close();
   assert.deepEqual(errors,[]);assert.deepEqual(sent,[]);
   console.log(width,'px · Ekipman, lot, stok, ayrı sürüm, yedek ve eski kayıt koruması geçti.');
   await context.close();
  }
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});
