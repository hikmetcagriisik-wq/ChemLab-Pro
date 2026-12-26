
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const {once}=require('node:events');
const {app}=require('../server');

async function run(){
  const server=app.listen(0,'127.0.0.1');
  let browser;
  try{
    await once(server,'listening');
    const origin='http://127.0.0.1:'+server.address().port;
    browser=await chromium.launch(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{channel:'msedge'});
    const context=await browser.newContext({serviceWorkers:'block',viewport:{width:390,height:844}});
    await context.route('**/*',route=>{
      const url=new URL(route.request().url());
      if(url.origin!==origin||url.pathname.startsWith('/api/')&&url.pathname!=='/api/health')return route.abort();
      return route.continue();
    });
    const page=await context.newPage();
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(5000);
    const field=id=>page.locator('#'+id);
    const save=()=>field('btnSaveRecipeLib').click();
    const library=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('chemlab_saved_recipes_v10')||'[]'));
    await page.goto(origin+'/#laboratuvar');await page.locator('body.rd-legacy').waitFor();
    await page.locator('[data-tab=rnd]').click();
    await field('rndCarrier').selectOption('ro_water');
    await field('rndGrade').selectOption('starter_black_carrot_liquid');
    await field('rndActivePct').fill('10');
    await save();
    const [first]=await library();
    assert.equal(first.version,1);
    await field('rndActivePct').fill('15');
    await save();
    const [second]=await library();
    assert.equal(second.previousRevisionId,first.id);
    await page.locator('#methodPanel summary').click();
    await field('detachStudy').click();
    await save();
    const [third]=await library();
    assert.equal(third.version,1);
    assert.notEqual(third.revisionKey,first.revisionKey);
    assert.deepEqual((await library()).slice(1),[second,first]);
    await field('methodChoice').selectOption('from_scratch');
    page.once('dialog',d=>d.accept());
    await field('startMethod').click();
    assert.equal(await field('rndActivePct').inputValue(),'');
    assert.equal((await library()).length,3);
    await field('methodChoice').selectOption('improve_existing');
    await field('methodA').selectOption(second.id);
    page.once('dialog',d=>d.accept());
    await field('startMethod').click();
    assert.equal(await field('rndActivePct').inputValue(),'15');
    await field('rndActivePct').fill('17');
    const other=await context.newPage();
    await other.goto(origin+'/#laboratuvar');await other.locator('body.rd-legacy').waitFor();
    await other.evaluate(()=>{
      const key='chemlab_saved_recipes_v10';
      const current=JSON.parse(localStorage.getItem(key));
      current[1].date='CHANGED';
      localStorage.setItem(key,JSON.stringify(current));
    });
    await save();
    assert.equal((await library()).length,3);
    assert.match(await field('toast').textContent(),/Kaynak değişti/);
    assert.deepEqual(errors,[]);
    console.log('Study isolation, explicit revisions, new drafts and stale source protection OK');
  }finally{await browser?.close();server.closeAllConnections();server.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
