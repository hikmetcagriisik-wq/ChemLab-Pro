'use strict';
const {chromium}=require('playwright-core');
const express=require('express'),assert=require('node:assert/strict');
const {once}=require('node:events');
const app=express();app.use(express.json());app.use(express.static('public'));
app.get('/api/health',(_,res)=>res.json({ok:true,providers:{openai:true},openaiOnly:true,authRequired:true,aiConfigured:true,factoryResearch:true,specialistAgents:true}));
let calls=0,complete=false,cancelled=false;
app.post('/api/openai/status',(req,res)=>{
 assert.deepEqual(req.body,{});assert.equal(req.get('Authorization'),'Bearer synthetic');
 res.json({catalog:{state:'visible',model:'synthetic-model'},last:{state:'refused',http:429,code:'project_spend_limit_exceeded',at:Date.now()}});
});
let searches=0;
app.post('/api/research',(req,res)=>{
 searches++;assert.deepEqual(req.body,{query:'Antosiyanin pH'});
 assert.equal(req.get('Authorization'),'Bearer synthetic');
 if(searches%2===0)return res.sendStatus(429);
 const record={title:'Sentetik çalışma',year:2024,url:'https://doi.org/10.1234/test-only',abstract:'<img onerror=alert(1)>'};
 res.json({ok:true,sources:[record,record,{...record,url:'javascript:alert(1)'}]});
});
require('../expert').mount(app,{
 auth:(req,res,next)=>req.get('Authorization')==='Bearer synthetic'?next():res.status(401).json({ok:false,error:'Yetki yok'}),
 limit:(_q,_s,n)=>n(),admit:()=>true,reserveProvider:()=>{},status:()=>({openai:true}),
 openai:async(_,prompt,{signal})=>{
  calls++;assert.ok(!prompt.includes('PRIVATE'));
  assert.ok(/new product development|troubleshooting/.test(prompt));
  while(!signal.aborted&&!complete)await new Promise(r=>setTimeout(r,50));
  if(signal.aborted)cancelled=true;
  return {model:'mock-138',usage:{input:23,output:9},answer:JSON.stringify({answer:'Sentetik teknik değerlendirme'})};
 }});
(async()=>{
 const srv=app.listen(0,'127.0.0.1');await once(srv,'listening');
 const origin='http://127.0.0.1:'+srv.address().port;
 const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH});
 try{
  for(const width of [320,390,1440]){
   const errors=[];
   const context=await browser.newContext({viewport:{width,height:880},serviceWorkers:'block'});
   const open=async(secret='synthetic')=>{
    const p=await context.newPage();p.setDefaultTimeout(12000);
    p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
    await p.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
    await p.addInitScript(v=>sessionStorage.setItem('chemlab_access_token',v),secret);
    await p.goto(origin+'/#pilot');await p.locator('#rdComposer').waitFor({state:'attached'});
    if(!await p.locator('#rdComposer').isVisible())await p.locator('#rdEditRequest').click();
    await p.locator('#rdComposer').waitFor();
    return p;
   };
   let page=await open();
   const button=name=>page.getByRole('button',{name,exact:true});
   const checkSize=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'overflow '+width);
   await checkSize();
   if(process.env.CHEMLAB_GUIDE==='1')await page.screenshot({path:'../../outputs/studio-'+width+'.png'});
   const disclosure=page.locator('.rdConnection');
   await disclosure.locator('summary').click();
   const before=calls;await button('Model erişimini kontrol et').click();
   await disclosure.getByText(/Katalogda görünüyor.*Proje harcama sınırı/).waitFor();
   assert.equal(calls,before);await checkSize();await disclosure.locator('summary').click();
   await page.locator('#universalBrief').fill('PRIVATE');
   const radar=page.locator('.rdRadar');
   await page.locator('[data-rd-go=takip]').click();await radar.locator('summary').first().click();const baseline=searches;
   await button('Bu oturumda günlük izle').click();
   await radar.getByText(/1 kayıt · İlk tarama/).waitFor();
   assert.equal(searches,baseline+1);assert.equal(await radar.locator('img').count(),0);
   await button('Şimdi tara').click();await radar.getByText(/Arama kotası doldu/).waitFor();
   assert.equal(searches,baseline+2);assert.equal(await radar.locator('article').count(),1);
   await button('Bu oturumda günlük izle').click();await button('İzlemeyi durdur').click();
   assert.equal(searches,baseline+2);await checkSize();
   await button('Deney fikrine bağla').click();await button('Pilot 1 taslağını aç').click();
   assert.equal(await page.evaluate(()=>window.ChemExpert.latest().proposedSource.title),'Sentetik çalışma');
   assert.equal(calls,before);
   await page.evaluate(()=>document.getElementById('rdEditRequest').click());
   await button('Sorun çöz').click();
   await page.locator('#universalBrief').fill('Mayonezde faz ayrışması');
   await button('Yerel nedenleri incele').click();
   const analysis=page.locator('.rdAdvice');
   await analysis.getByText(/Damlacık dağılımı/).waitFor();
   await analysis.getByText('Kök neden ve risk defteri').click();
   for(const [key,value] of [['Şiddet','8'],['Oluşma olasılığı','3'],['Tespit zorluğu','4']])await analysis.getByLabel(key).fill(value);
   await button('Önceliği hesapla').click();await analysis.getByText(/sayısı 96/).waitFor();
   const [note]=await Promise.all([page.waitForEvent('download'),button('İncelemeyi JSON indir').click()]);
   const investigation=JSON.parse(require('node:fs').readFileSync(await note.path(),'utf8'));
   assert.equal(investigation.status,'unconfirmed');assert.equal(investigation.risk.rpn,96);
   await analysis.getByText(/Proses sapması ·/).click();
   await analysis.getByLabel(/Kararlı geçmiş/).fill('10 11 '.repeat(10));
   await analysis.getByLabel(/Yeni ölçümler/).fill('10,5 28');await button('Sapmaları incele').click();
   await analysis.getByText(/Sınır dışı ölçüm sıraları 2/).waitFor();
   await checkSize();
   if(process.env.CHEMLAB_GUIDE==='1')await analysis.screenshot({path:'../../outputs/control-'+width+'.png'});
   await page.locator('#universalBrief').fill('Küf şüphesi');
   await button('OpenAI ile nedeni araştır').click();
   await analysis.locator('.rdHold').waitFor();assert.equal(calls,before);
   await button('Fikir geliştir').click();
   await page.locator('#universalBrief').fill('Berrak mor içecek pH 3,4, 85 °C, 30 sn, 250 kg');
   await button('Yerel fikirleri incele').click();assert.equal(await analysis.locator('article').count(),2);
   assert.equal(await analysis.locator('h4').first().evaluate(x=>getComputedStyle(x).color),'rgb(23, 52, 74)');
   assert.match(await analysis.innerText(),/250 kg.*3,4.*85 °C.*30 sn/);await checkSize();
   if(process.env.CHEMLAB_GUIDE==='1')await analysis.screenshot({path:'../../outputs/ideas-'+width+'.png'});
   await page.locator('#universalBrief').fill('Ketçap');
   await button('Pilot 2 taslağını aç').click();
   assert.match(await page.locator('#expertProjectOut').innerText(),/yeniden inceleyin/);
   assert.equal(calls,before);
   await button('Ürün tasarla').click();
   if(width===390){
    await button('Fikir geliştir').click();
    await page.locator('#universalBrief').fill('PRIVATE siyah havuç için yeni ürün fikirleri');
    assert.equal(calls,0);await button('OpenAI ile fikir geliştir').click();
    await page.waitForFunction(()=>Object.keys(localStorage).some(k=>k.startsWith('chemlab.work.v2.')));
    assert.ok(await page.evaluate(()=>!JSON.stringify(localStorage).includes('synthetic')&&!sessionStorage.getItem('expertPending')));
    await page.waitForFunction(()=>document.body.innerText.includes('1 çağrı'));
    await page.close();
    const other=await open('wrong');await other.waitForTimeout(700);
    assert.equal(await other.locator('#expertResume').count(),0);await other.close();
    complete=true;page=await open();
    await page.locator('#expertResume').click();
    await page.getByText('Sentetik teknik değerlendirme',{exact:true}).waitFor();
    assert.equal(calls,1);assert.match(await page.locator('#expertProjectOut').innerText(),/Girdi 23/);
    complete=false;
    await button('Sorun çöz').click();
    await page.locator('#universalBrief').fill('O/W emülsiyon neden faz ayrışması yapıyor?');
    await button('OpenAI ile nedeni araştır').click();
    await page.waitForFunction(()=>document.body.innerText.includes('1 çağrı'));
    await button('Görevi iptal et').click();
    await page.waitForFunction(()=>document.body.innerText.includes('Görev iptal edildi'));
    assert.equal(cancelled,true);assert.equal(calls,2);
    const otherTab=await context.newPage();await otherTab.goto(origin+'/#pilot');
    await otherTab.locator('#rdComposer').waitFor({state:'attached'});
    await page.route('**/api/expert',async route=>{
     await otherTab.evaluate(()=>{
      const key='chemlab_active_rd_v2',x=JSON.parse(localStorage.getItem(key));
      x.data.projectId='OTHER-PROJECT';localStorage.setItem(key,JSON.stringify(x));
     });
     await route.fulfill({json:{ok:true,answer:'OLD-ANSWER'}});
    },{times:1});
    await button('OpenAI ile nedeni araştır').click();
    await page.getByText(/Eski sonuç uygulanmadı/).waitFor();
    assert.doesNotMatch(await page.locator('#expertProjectOut').innerText(),/OLD-ANSWER/);
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('chemlab_active_rd_v2')).data.projectId),'OTHER-PROJECT');
    await otherTab.close();
    await button('Ürün tasarla').click();
   }
   await page.locator('#universalBrief').fill('Ekonomik Cajun çeşnisi');
   await button('Çevrimdışı pilot oluştur').click();
   await button('Teknik ayrıntılar').first().click();
   const lab=page.locator('details:visible').filter({has:page.locator(':scope > summary').filter({hasText:'Tesis, maliyet ve deney defteri'})}).last();
   await page.getByText('Tesis, maliyet ve deney defteri',{exact:true}).first().click();
   const sheet=page.locator('details[open]').filter({hasText:'Tesis, maliyet ve deney defteri'}).last();
   await sheet.getByLabel('Giriş kg').fill('250');
   await sheet.getByLabel('Şarj sınırı kg').fill('100');
   await sheet.getByRole('button',{name:'Hesapla',exact:true}).click();
   await checkSize();
   assert.match(await sheet.innerText(),/3 şarj/);
   await sheet.getByText('Yerel sürüm kaydet').click();
   const [file]=await Promise.all([page.waitForEvent('download'),sheet.getByText('Pilot dosyası JSON').click()]);
   const record=JSON.parse(require('node:fs').readFileSync(await file.path(),'utf8'));
   assert.equal(record.status,'pilot');assert.ok(record.sop.length&&record.qc.length);
   assert.equal(record.plan.kg,250);assert.equal(record.plan.charges,3);assert.equal(record.plan.unitCost,null);
   await page.evaluate(()=>document.getElementById('rdEditRequest').click());
   await button('Fikir geliştir').click();
   await page.locator('#universalBrief').fill('Berrak mor içecek pH 3,4, 85 °C, 30 sn, 250 kg');
   await button('Yerel fikirleri incele').click();
   await button('Pilot 2 taslağını aç').click();
   assert.deepEqual(await page.evaluate(()=>{const d=window.ChemExpert.latest();return [d.selectedRecipe,d.brief.known.batchKg,d.brief.known.ph]}),[1,250,3.4]);
   assert.deepEqual(errors,[]);
   console.log(width+' px · stüdyo, hesap, sürüm ve rapor geçti');await context.close();
  }
  console.log('Sentetik OpenAI · iki oturum, kesinti, devam, iptal · '+calls+' çağrı');
 }finally{complete=true;await browser.close();srv.close();srv.closeAllConnections()}
})().catch(e=>{console.error(e);process.exitCode=1});
