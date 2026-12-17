'use strict';
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const { app } = require('../server');
async function run() {
  const server=app.listen(0,'127.0.0.1');
  let browser;
  try {
    await new Promise(resolve=>server.once('listening',resolve));
    const origin='http://127.0.0.1:'+server.address().port;
    browser=await chromium.launch({headless:true,...(process.env.BROWSER_PATH
      ?{executablePath:process.env.BROWSER_PATH}:{channel:'msedge'})});
    for(const [width,height] of [[1440,900],[390,844],[320,680]]) {
      const page=await browser.newPage({viewport:{width,height},serviceWorkers:'block'});
      const errors=[];
      let archiveRequest;
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('**/*',route=>{
        const u=new URL(route.request().url());
        if(u.origin===origin&&u.pathname==='/api/archive'){
          archiveRequest=route.request().postDataJSON();
          return route.fulfill({json:{ok:true,count:3,similarity:'bands',terms:['siyah havuç']}});
        }
        if(u.origin!==origin||u.pathname.startsWith('/api/')&&u.pathname!=='/api/health')return route.abort();
        return route.continue();
      });
      page.setDefaultTimeout(4000);
      await page.addInitScript(()=>localStorage.setItem('chemlab_access_token','synthetic-expired'));
      await page.goto(origin);
      assert.equal(await page.evaluate(()=>localStorage.getItem('chemlab_access_token')),null);
      await page.locator('#btnToggleApiConfig').click();
      await page.locator('#apiAccessToken').fill('synthetic-session');
      await page.locator('#btnSaveApiBase').click();
      assert.equal(await page.evaluate(()=>sessionStorage.getItem('chemlab_access_token')),'synthetic-session');
      assert.equal(await page.evaluate(()=>localStorage.getItem('chemlab_access_token')),null);
      await page.locator('#btnResetApiBase').click();
      await page.locator('#btnCloseApiConfig').click();
      if(process.env.CHEMLAB_CHECK_IMAGE==='1')await page.screenshot({path:'../local-'+width+'.png'});
      const nav=page.locator('.nav-tab[data-tab]');
      const tabs=await nav.evaluateAll(nodes=>nodes.map(n=>n.dataset.tab));
      assert.ok(tabs.length>=12);
      async function fill(values){
        for(const [id,v] of Object.entries(values))await page.locator('#'+id).fill(String(v));
      }
      const content=id=>page.locator('#'+id).textContent();
      for(const tab of tabs) {
        await page.locator('.nav-tab[data-tab="'+tab+'"]').click();
        await page.locator('#tab-'+tab).waitFor({state:'visible'});
        if(tab==='dashboard'){
          await fill({universalBrief:'Berrak mor içecek, pH 23'});
          assert.equal(await page.locator('#acceptBrief').isDisabled(),true);
          await fill({universalBrief:'Berrak mor içecek pH 3,4 · 85 °C · 30 sn · parti 250 kg'});
          assert.match(await content('briefReview'),/kırmızıya kayma/);
          await page.locator('#acceptBrief').click();
          await page.locator('#tab-design').waitFor({state:'visible'});
          for(const [id,v] of Object.entries({designPh:'3.4',designTemp:'85',designBatch:'250'}))
            assert.equal(await page.locator('#'+id).inputValue(),v);
          await page.locator('.nav-tab[data-tab="dashboard"]').click();
        }
        if(tab==='rnd'){
          await page.locator('#rndModePills [data-mode="powder_sd"]').click();
          await fill({rndActivePct:10});
          assert.equal(await page.locator('#rndCarrier').inputValue(),'');
          const save=page.locator('#btnSaveRecipeLib');
          await save.click();
          assert.match(await content('savedRecipeCount'),/^0 /);
          await page.locator('#rndCarrier').selectOption('gum_arabic');
          await page.locator('#rndGrade').selectOption('starter_black_carrot_powder');
          assert.match(await content('gradeInfo'),/90 /);
          assert.doesNotMatch(await content('rndGrade'),/pancar/);
          await save.click();
          await fill({rndActivePct:20});
          await save.click();
          assert.match(await content('savedRecipeCount'),/^2 /);
          await page.locator('#blendDesk summary').click();
          await page.locator('#blendA').selectOption({index:1});
          await page.locator('#blendB').selectOption({index:2});
          await fill({blendShare:25});
          assert.match(await content('blendPreview'),/12\.5000/);
          await page.locator('#saveBlend').click();
          const recipes=await page.evaluate(()=>JSON.parse(localStorage.getItem('chemlab_saved_recipes_v10')));
          assert.equal(recipes.length,3);
          assert.equal(recipes[0].rows[0].pct,12.5);
          const upload=items=>page.locator('#recipeBackupFile').setInputFiles({
            name:'synthetic.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({schemaVersion:1,recipes:items}))});
          await upload([{...recipes[0],id:'bad',data:{...recipes[0].data,primaryKey:'invalid'}}]);
          await page.waitForFunction(()=>document.getElementById('toast').textContent.includes('aktarılamadı'));
          assert.match(await content('savedRecipeCount'),/^3 /);
          await upload(recipes);
          await page.waitForFunction(()=>document.getElementById('toast').textContent.includes('içe aktarıldı'));
          assert.match(await content('savedRecipeCount'),/^3 /);
          await page.locator('#recipeBackupMode').selectOption('replace');
          page.once('dialog',dialog=>dialog.accept());
          await upload(recipes.slice(1));
          await page.waitForFunction(()=>document.getElementById('savedRecipeCount').textContent.startsWith('2 '));
          await page.locator('#undoRestore').click();
          assert.match(await content('savedRecipeCount'),/^3 /);
          await page.locator('#savedRecipeList [data-load]').last().click();
          assert.match(await content('rndRecipeBody'),/12\.50%/);
          await page.locator('#rndModePills [data-mode="liquid"]').click();
          await page.locator('#rndCarrier').selectOption('ro_water');
          await fill({rndActivePct:20});
        }
        if(tab==='archive'){
          await page.locator('#compareRoles').check();
          await fill({archiveSearchQuery:'siyah havuç'});
          await page.locator('#btnSearchArchive').click();
          await page.locator('#archiveSearchResults p').first().waitFor();
          assert.deepEqual(archiveRequest.profile,{carrier:4,pigment:3});
          assert.match(await content('archiveSearchResults'),/kütle payı aralıkları eşleşiyor/);
        }
        if(tab==='prod'){
          await fill({sdDryMatterKg:40,sdWaterKg:60,sdTargetMoisture:5});
          assert.match(await content('sdResults'),/42\.11 kg/);
          assert.match(await content('sdResults'),/geri kazanımı veri eksik/);
          await fill({sdLiquidColorStrength:10,sdMeasured0:40,sdMeasured1:10,sdMeasured2:18});
          assert.match(await content('sdResults'),/90\.00 %.*80\.00 %.*72\.00 %/);
        }
        if(tab==='qc'){
          await fill({labL1:50,labA1:2.6772,labB1:-79.7751,labL2:50,labA2:0,labB2:-82.7485});
          assert.match(await content('coaOutput'),/ΔE00 .*2\.0425/);
          await page.locator('#qcSpace').selectOption('hunter');
          assert.equal(await page.locator('#labA1').inputValue(),'');
          await fill({labL1:50,labA1:-2,labB1:-4,labL2:50,labA2:1,labB2:0});
          assert.match(await content('coaOutput'),/Hunter Lab .*5\.00/);
          assert.doesNotMatch(await content('coaOutput'),/ΔE00/);
          await fill({qcWeight:1,qcPrepVolume:100,qcSolvent:'Su',qcPathLength:1,qcMeasuredNm:520,
            qcBlank:0.1,qcDilution:2,qcAbs:0.5,qcAbs420:0.2,qcBbiFormula:'A420/A520'});
          assert.match(await content('qcSpectroResult'),/0\.5000/);
          assert.match(await content('coaOutput'),/520 nm.*0\.80/);
          await fill({qcMeasuredNm:515});
          assert.match(await content('coaOutput'),/515 nm/);
          assert.doesNotMatch(await content('qcSpectroResult'),/0\.5000/);
          await fill({qcDilution:''});
          assert.match(await content('qcSpectroResult'),/seyreltme/);
        }
        const diff=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
        if(diff>1)errors.push(tab+' overflow '+diff);
      }
      assert.deepEqual(errors,[],width+'px '+errors.join(', '));
      console.log(width+'px OK, '+tabs.length+' panels');
      await page.close();
    }
    const pwa=await browser.newContext({viewport:{width:390,height:844}});
    await pwa.route('**/*',route=>{
      const u=new URL(route.request().url());
      return u.origin!==origin?route.abort():route.continue();
    });
    const page=await pwa.newPage();
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(origin);
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:6000});
    const cached=await page.evaluate(async()=>{
      const keys=await caches.keys();
      return (await Promise.all(keys.map(async k=>(await (await caches.open(k)).keys()).map(r=>new URL(r.url).pathname)))).flat().sort();
    });
    assert.deepEqual(cached,['/','/brief.js','/engineering.js','/formulation.js','/icon.svg','/manifest.webmanifest','/role-profile.js']);
    await pwa.setOffline(true);
    await page.reload({timeout:6000});
    await page.locator('#universalBrief').fill('Berrak mor içecek pH 3,1');
    assert.match(await page.locator('#briefReview').textContent(),/kırmızıya kayma/);
    assert.equal(await page.evaluate(()=>fetch('/api/health').then(()=>true,()=>false)),false);
    assert.deepEqual(errors,[]);
    console.log('Offline shell OK, local triage available and API excluded');
    await pwa.close();
  } finally {
    await browser?.close();
    server.close();
  }
}
run().catch(e=>{console.error(e.message);process.exitCode=1});
