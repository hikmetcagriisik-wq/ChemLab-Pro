'use strict';
const {chromium}=require('playwright-core');
const {once}=require('node:events');
const assert=require('node:assert/strict');
const {example,comparisonExample}=require('./archive-example.cjs');
async function run(){
 const live=process.argv.includes('--live');
 const server=live?null:require('../server').app.listen(0,'127.0.0.1');
 if(server)await once(server,'listening');
 const base=live?'https://chemlab-pro-zhxr.onrender.com':'http://127.0.0.1:'+server.address().port;
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.BROWSER_PATH});
  for(const width of [320,390,1440]){
   const context=await browser.newContext({serviceWorkers:'block',viewport:{width,height:900}});
   const p=await context.newPage(),errors=[],writes=[];
   p.setDefaultTimeout(10000);
   p.on('pageerror',e=>errors.push(e.message));
   await p.route('**/*',r=>{
    const q=r.request(),url=new URL(q.url());
    if(q.method()!=='GET'||q.url().includes('PRIVATE')){writes.push(q.method());return r.abort()}
    if(url.origin!==base||q.headers().authorization)return r.abort();
    return r.continue();
   });
   await p.goto(base+'/#pilot',{timeout:45000});
   await p.locator('#rdComposer').waitFor();
   await p.locator('[data-rd-go=araclar]').click();await p.getByText('Laboratuvar, teknik hafıza ve diğer araçlar',{exact:true}).click();
   await p.getByRole('button',{name:'Arşivi denetle',exact:true}).click();
   const input=p.locator('#archiveHealthInput'),view=p.locator('#archiveHealthResult');
   const open=(...items)=>input.setInputFiles(items.map((x,i)=>({name:'PRIVATE-'+i+'.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(x))})));
   const fits=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
   await input.waitFor();await context.setOffline(true);
   const a=comparisonExample(),b=example();
   await open(a);await view.getByText('Arşiv karşılaştırması').waitFor();
   assert.equal(await view.locator('dd').count(),10);
   await view.getByText(/Yalnız sayılar farklı/).click();
   await view.getByText(/Tartımları/).waitFor();
   await fits();
   if(!live&&width===390&&process.env.CHEMLAB_REVIEW_GUIDE==='1'){
    await view.screenshot({path:'../../outputs/compare-v162.png',animations:'disabled'});
   }
   await open(a,b);await view.getByText(/Yerel dosya sayıları farklı/).waitFor();
   assert.equal(await view.locator('dd').count(),18);await fits();
   b.structure.files=b.coverage.files=8;b.structure.copies=5;
   await open(b,a);await view.getByText(/Dosya sayıları aynı/).waitFor();
   for(const items of [[a,a],[b,a,b],[a,{...b,target:-1}],[{...a,private:'PRIVATE'}],[{salt:'PRIVATE',matches:[]}]]){
    await open(...items);await view.getByText(/geçerli bir tarama/).waitFor();
    assert.equal(await view.locator('dd').count(),0);
   }
   await open(a);await view.getByText('Arşiv karşılaştırması').waitFor();
   await p.locator('#archiveHealthClear').click();assert.equal(await view.innerText(),'');
   await open(b);await view.getByText('Yapısal ön inceleme').waitFor();
   await p.locator('#archiveHealth > summary').click();
   await p.waitForFunction(()=>!document.getElementById('archiveHealthResult').childElementCount);
   assert.ok(await p.evaluate(()=>![localStorage,sessionStorage].some(s=>/PRIVATE|archive-comparison/.test(JSON.stringify(s)))));
   assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);
   await context.close();console.log(width,'offline comparison, pairing, rejection, privacy and clear passed');
  }
 }finally{await browser?.close();server?.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
