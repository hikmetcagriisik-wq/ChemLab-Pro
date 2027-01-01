'use strict';
// Run locally, or exercise only public reads and offline tools on the deployed application.
// Isolated context, no stored user sessions and no authenticated network requests.
const {chromium}=require('playwright-core');
const {once}=require('node:events');
const assert=require('node:assert/strict');
const path=require('node:path');
const scenarios=[
 ['E150A üret',(i,f,d)=>{
  assert.equal(i.makeCaramel,true);
  assert.equal(f.feedOnly,true);
  for(const topic of ['caramel_base','caramel_acid','caramel_alkali'])assert.ok(d.report.coverageReview.rows.some(x=>x.id===topic));
 }],
 ['Berrak mor içecek, pH 3,4, 85 °C, 30 sn, 250 kg',(i,f,d)=>{
  assert.equal(i.phase,'water_solution');assert.equal(d.brief.known.batchKg,250);assert.equal(d.brief.known.ph,3.4);
  assert.ok(!d.brief.known.dosePct);assert.match(d.report.application.ph,/kırmızı|mor/i);
 }],
 ['W/O fıstık yeşili',(i,f)=>assert.equal(f.targetPhase,'w_o')],
 ['O/W karotenoid emülsiyonu',(i,f)=>assert.equal(f.targetPhase,'o_w')],
 ['Siyah havuç kolon ekstraksiyonu',(i,f)=>assert.ok(f.column)],
 ['Spirulina sprey kurutma',(i,f)=>assert.equal(f.kind,'spray_feed')],
 ['Ekonomik Cajun çeşnisi',(i,f)=>assert.equal(f.kind,'dry_seasoning')],
 ['Tiramisu aromalı kuru karışım',(i,f)=>{const names=f.rows.map(x=>x.name).join(' ');assert.match(names,/kahve/i);assert.match(names,/şeker/i)}],
 ['Ketçap sos üret',(i,f)=>assert.equal(f.targetPhase,'water')],
 ['Mayonez sos üret',(i,f)=>assert.equal(f.targetPhase,'o_w')],
 ['E kodsuz parlatıcı',(i,f,d)=>{assert.ok(i.noCode);assert.ok(f.foodCandidate);assert.equal(d.selectedRecipe??null,null)}]
];
async function run(){
 const live=process.argv.includes('--live');
 const server=live?null:require('../server').app.listen(0,'127.0.0.1');
 if(server)await once(server,'listening');
 const base=live?'https://chemlab-pro-zhxr.onrender.com':'http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH});
 try{
  const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
  const p=await context.newPage(),errors=[];
  await p.route('**/*',r=>{
   const q=r.request(),u=new URL(q.url());
   if(q.method()!=='GET'||u.origin!==base||q.headers().authorization||u.pathname.startsWith('/api/')&&u.pathname!=='/api/health')return r.abort();
   return r.continue();
  });
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(base+'/#pilot',{timeout:80000});p.setDefaultTimeout(9000);
  const button=name=>p.getByRole('button',{name,exact:true});
  await p.locator('#rdComposer').waitFor();
  for(const [question,verify] of scenarios){
   if(await button('Yeni çalışma').isVisible())await button('Yeni çalışma').click();
   await p.locator('#universalBrief').fill(question);
   await button('Çevrimdışı pilot oluştur').click();
   const d=await p.evaluate(()=>window.ChemExpert.latest());
   assert.ok(d?.report?.formulations.length,question);
   const f=d.report.formulations[d.selectedRecipe??0];
   verify(d.brief.intent,f,d);
   assert.ok(Math.abs(f.rows.reduce((a,b)=>a+b.pct,0)-100)<1e-6,question);
   assert.ok(f.manufacturingSteps?.length>0&&f.quality?.length>0,question);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+2),question);
   if(question.startsWith('Ekonomik')&&process.env.CHEMLAB_GUIDE==='1'){
    await button('Teknik ayrıntılar').first().click();
    const box=p.locator('details:visible').filter({hasText:'Tesis, maliyet ve deney defteri'}).last();
    await box.locator('summary').first().click();
    await box.getByLabel('Giriş kg').fill('250');await box.getByLabel('Şarj sınırı kg').fill('100');
    await box.getByText('Hesapla',{exact:true}).click();
    await box.locator('.plantSummary').scrollIntoViewIfNeeded();
    await box.locator('.plantSummary').screenshot({path:path.resolve('../../outputs/pilot-hesap.png')});
   }
   console.log(question+' · '+f.kind+' · '+f.targetPhase);
  }
  assert.deepEqual(errors,[]);
  console.log(scenarios.length+' senaryo · çevrimdışı motor · '+base);
 }finally{await browser.close();server?.close();server?.closeAllConnections()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
