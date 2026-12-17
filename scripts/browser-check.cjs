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
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('**/*',route=>{
        const u=new URL(route.request().url());
        if(u.origin!==origin||u.pathname.startsWith('/api/')&&u.pathname!=='/api/health')return route.abort();
        return route.continue();
      });
      page.setDefaultTimeout(4000);
      await page.goto(origin);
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
  } finally {
    await browser?.close();
    server.close();
  }
}
run().catch(e=>{console.error(e.message);process.exitCode=1});
