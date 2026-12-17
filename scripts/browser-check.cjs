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
      for(const tab of tabs) {
        await page.locator('.nav-tab[data-tab="'+tab+'"]').click();
        await page.locator('#tab-'+tab).waitFor({state:'visible'});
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
