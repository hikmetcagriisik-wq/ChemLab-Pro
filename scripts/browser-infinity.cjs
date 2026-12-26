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
    await p.goto(origin);await p.locator('#rdComposer').waitFor();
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
   if(width===390){
    await button('Fikir geliştir').click();
    await page.locator('#universalBrief').fill('PRIVATE siyah havuç için yeni ürün fikirleri');
    assert.equal(calls,0);await button('OpenAI ile fikir geliştir').click();
    await page.waitForFunction(()=>!!localStorage.getItem('chemlab.work.v1'));
    assert.ok(await page.evaluate(()=>!JSON.stringify(localStorage).includes('synthetic')));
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
   assert.deepEqual(errors,[]);
   console.log(width+' px · stüdyo, hesap, sürüm ve rapor geçti');await context.close();
  }
  console.log('Sentetik OpenAI · iki oturum, kesinti, devam, iptal · '+calls+' çağrı');
 }finally{complete=true;await browser.close();srv.close();srv.closeAllConnections()}
})().catch(e=>{console.error(e);process.exitCode=1});
