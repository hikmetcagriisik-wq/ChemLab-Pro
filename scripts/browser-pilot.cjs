'use strict';
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),express=require('express');
const {mount}=require('../draft');
const app=express();app.use(express.json());let calls=0;
function provider(name){
 return async(system,input)=>{
  calls++;assert(!input.includes('PRIVATE'));assert.equal(JSON.parse(input).batchKg,250);
  return {answer:JSON.stringify({answer:'Sentetik pilot',ph:3.4,dose:null,alternatives:[{title:'Pilot '+name,reason:'Deneysel aday',equipment:'Test tankı',process:'Kontrolle karşılaştırın',risk:'Isı ve ışık',test:'Renk farkı',criterion:'Referans numune',rows:[{name:'Test '+name,role:'Sentetik',pct:100,form:'Ekstrakt',grams:2}]}]})};
 };
}
const next=(_q,_r,n)=>n();mount(app,{admit:()=>true,auth:next,limit:next,status:()=>({openai:true,gemini:true}),openai:provider('A'),gemini:provider('B')});
app.use(express.static('public'));
const srv=app.listen(0,'127.0.0.1');
(async()=>{
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH});try{
const p=await browser.newPage({serviceWorkers:'block',viewport:{width:390,height:844}});
const origin='http://127.0.0.1:'+srv.address().port;
p.setDefaultTimeout(5000);p.on('pageerror',e=>{throw e});
await p.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
p.on('dialog',d=>d.accept());await p.goto(origin);
await p.locator('#globalAiStrategy').selectOption('ensemble');
await p.locator('#universalBrief').fill('PRIVATE Berrak mor içecek, pH 3,4, 85 °C, 30 sn, 250 kg');
await p.locator('#runPilot').click();assert.equal(calls,0);
await p.locator('#reviewForm').selectOption('Ekstrakt');
const versions=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('chemPilotVersions1')||'[]'));
const save=p.getByText('Onayla ve yeni sürüm kaydet',{exact:true});
await p.locator('#runPilot').click();await save.waitFor();assert.equal(calls,2);
await p.locator('#dropPilot').click();assert.equal((await versions()).length,0);
for(const option of ['A','B']){
 await p.locator('#runPilot').click();await p.getByRole('button',{name:'Pilot '+option,exact:true}).click();
 await save.click();await p.getByText('Etkin çalışma alanına yükle',{exact:true}).waitFor();
 const a=(await versions())[0];assert.equal(a.draftPatch.option.title,'Pilot '+option);assert.equal(a.corrections.length,1);
 const reports=await p.locator('.pilotStrip').allTextContents();assert.equal(reports.length,13);assert(reports.every(x=>x.includes(a.requestId.slice(0,8))&&x.includes('250000 g')));
}
await p.locator('#undoPilot').click();assert.equal((await versions())[0].draftPatch.option.title,'Pilot A');
await p.locator('#runPilot').click();await save.waitFor();
await p.locator('#universalBrief').fill('Yeni talep');assert.equal(await save.count(),0);
await p.locator('[data-tab=report]').click();assert.match(await p.locator('#tab-report .pilotStrip').innerText(),/Pilot A/);
console.log('Synthetic paired review, 13 views, correction, cancel, save, restore, stale request and report passed.');
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>srv.close());
