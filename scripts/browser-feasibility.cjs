'use strict';
const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const {once}=require('node:events');
async function run(){
 const live=process.argv.includes('--live'),server=live?null:require('../server').app.listen(0,'127.0.0.1');
 if(server)await once(server,'listening');
 const base=live?'https://chemlab-pro-zhxr.onrender.com':'http://127.0.0.1:'+server.address().port;
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.BROWSER_PATH});
  for(const width of [320,390,1440]){
   const ctx=await browser.newContext({viewport:{width,height:915},serviceWorkers:'block'});
   const p=await ctx.newPage(),errors=[];
   p.setDefaultTimeout(12000);
   p.on('pageerror',e=>errors.push(e.name));
   await ctx.route('**/*',route=>{
    const q=route.request();
    if(q.method()!=='GET'||q.headers().authorization||/SYNTHETIC|65432/.test(q.url())){errors.push('unexpected request');return route.abort()}
    return new URL(q.url()).origin===base?route.continue():route.abort();
   });
   await p.goto(base+'/#pilot',{timeout:50000});await p.locator('#rdComposer').waitFor();
   await ctx.setOffline(true);
   await p.evaluate(()=>localStorage.setItem('chemlab.factory.v1',JSON.stringify({version:1,records:[],machines:[
    {code:'SYNTHETIC',kind:'Karıştırıcı',capacity:125,resolution:1,setup:5,rate:100}]})));
   const fit=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'overflow '+width);
   const click=name=>p.getByRole('button',{name,exact:true}).first().click();
   const box=p.locator('#expertProjectOut .rdFeasibility'),results=box.locator('.feasibilityCard');
   const field=key=>box.locator('[data-metric='+key+']');
   const open=()=>box.locator(':scope > summary').click();
   const calculate=()=>click('Senaryoları hesapla');
   const brief=p.locator('#universalBrief');
   await click('Fikir geliştir');await brief.fill('Berrak mor içecek pH 3,4 85 °C 30 sn 250 kg');
   await click('Yerel fikirleri incele');await open();
   assert.equal(await field('kg').inputValue(),'250');
   assert.equal(await field('stock').count(),3);await fit();
   await box.getByLabel('Giriş cihazı grubu').selectOption('Karıştırıcı');
   for(const input of await field('price').all())await input.fill('1,60');
   for(const input of await field('stock').all())await input.fill('250');
   await field('stock').nth(1).fill('0');
   await calculate();await results.first().waitFor();
   assert.equal(await results.count(),2);assert.match(await results.first().innerText(),/stok yetersiz/);
   assert.doesNotMatch(await results.last().innerText(),/stok yetersiz/);
   await field('stock').nth(1).fill('250');assert.equal(await results.count(),0);
   await box.locator('details > summary').first().click();
   for(const [key,val] of Object.entries({net:200,other:100,sale:4,demand:500,investment:2250}))await field(key).first().fill(String(val));
   await calculate();await results.first().waitFor();await fit();
   const first=results.first();
   assert.equal(await first.locator('dd').last().innerText(),'3');assert.match(await first.innerText(),/750/);
   assert.doesNotMatch(await box.innerText(),/SYNTHETIC/);
   if(width===390&&!live&&process.env.CHEMLAB_REVIEW_GUIDE==='1'){
    await first.locator('summary').click();
    await first.screenshot({path:'../../outputs/feasibility-v163.png',animations:'disabled'});
   }
   await field('sale').first().fill('65432,79');await field('kg').fill('0');
   await calculate();assert.equal(await results.count(),0);
   await field('kg').fill('250');await calculate();
   await open();await field('kg').waitFor({state:'detached'});
   await open();assert.equal(await field('sale').first().inputValue(),'');
   await brief.fill('Başka talep');await field('kg').waitFor({state:'detached'});
   await brief.fill('Berrak mor içecek pH 3,4 85 °C 30 sn 250 kg');
   await click('Yerel fikirleri incele');await click('Pilot 2 taslağını aç');
   await open();await calculate();await results.first().waitFor();await fit();
   const other=await ctx.newPage();await ctx.setOffline(false);
   await other.goto(base+'/#pilot',{timeout:50000});
   await other.evaluate(()=>localStorage.removeItem('chemlab.factory.v1'));
   await field('kg').waitFor({state:'detached'});
   assert.equal(await p.evaluate(()=>[sessionStorage,localStorage].some(s=>JSON.stringify(s).includes('65432,79'))),false);
   assert.deepEqual(errors,[]);await ctx.close();
   console.log(width,'offline economics, shared inputs, equipment, production handoff and cross-tab cleanup OK');
  }
 }finally{await browser?.close();server?.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
