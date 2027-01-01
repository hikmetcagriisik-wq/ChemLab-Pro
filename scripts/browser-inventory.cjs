'use strict';
// Only generated data. Reject non-GET and off-origin requests, including in live mode.
const {chromium,webkit}=require('playwright-core'),assert=require('node:assert/strict');
const {once}=require('node:events');
const live=process.argv.includes('--live'),mobile=process.env.CHEMLAB_TEST_WEBKIT==='1';
const marker='SYN-24';
const sheet=(name,rows)=>({name,rows:[['Ad','%'],...rows,['Toplam',100]]});
const source={workbooks:[{source:'Örnek.xlsx',sheets:[
 sheet('Pilot A',[['Su',80],['Siyah havuç',20]]),
 sheet('Pilot B',[['Siyah havuç',20],['Su',80]]),
 sheet('Pilot C',[['Su',70],['Siyah havuç',30]]),
 sheet('Pilot D',[['Su',20],['Su',60],['Siyah havuç',20]]),
 sheet('Pilot E',[[marker,90],['Siyah havuç',10]]),
 sheet('Pilot F',[['Su',80],['Siyah havuç',19]])]}]};
const file=value=>({name:'training.json',buffer:Buffer.from(JSON.stringify(value)),mimeType:'application/json'});
async function run(){
 const srv=live?null:require('express')().use(require('express').static('public')).listen(0,'127.0.0.1');
 if(srv)await once(srv,'listening');
 const base=live?'https://chemlab-pro-zhxr.onrender.com':'http://127.0.0.1:'+srv.address().port;
 let b;
 try{
  b=mobile?await webkit.launch():await chromium.launch({executablePath:process.env.BROWSER_PATH});
  for(const width of [320,390,1440]){
   const c=await b.newContext({serviceWorkers:'block',viewport:{width,height:910},hasTouch:mobile,isMobile:mobile});
   const p=await c.newPage(),errors=[];
   p.on('pageerror',e=>errors.push(e.name));p.on('dialog',d=>d.accept());
   p.setDefaultTimeout(18000);
   await p.route('**/*',r=>{
    const q=r.request();
    if(q.method()!=='GET'||q.url().includes(marker)||q.headers().authorization){errors.push('unexpected request');return r.abort()}
    return new URL(q.url()).origin===base?r.continue():r.abort();
   });
   const el=id=>p.locator('#'+id),fits=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
   const click=name=>p.getByRole('button',{name,exact:true}).first().click();
   await p.goto(base+'/#pilot');await el('rdComposer').waitFor();
   await p.locator('[data-rd-go=araclar]').click();await p.locator('#rdView-araclar .rdSecondaryActions>summary').click();await click('Excel arşivi aç');
   await c.setOffline(true);
   await el('privateFile').setInputFiles(file(source));
   const host=el('archiveInventory'),filter=host.getByLabel('İnceleme türü');
   await el('wbReturn').click();
   const menu=p.locator('#rdView-araclar .rdSecondaryActions').first();
   if(!await menu.evaluate(n=>n.open))await menu.locator('summary').first().click();
   await click('Reçete sayımı');await filter.waitFor();
   assert.equal(await host.evaluate(n=>n.open),true);
   assert.deepEqual(await host.locator('.inventoryStats strong').allTextContents(),['6','1','1','3','1','1']);
   const entry=host.locator('details').first();
   await entry.locator('summary').click();await entry.getByText(/Satır sıraları farklı/).waitFor();
   assert.match(await entry.innerText(),/1 → 2/);await fits();
   await filter.selectOption('versions');await entry.locator('summary').click();
   await entry.getByText(/Su · %80 → %70/).waitFor();
   assert.match(await entry.innerText(),/-10 puan/);await fits();
   if(!live&&width===390&&process.env.CHEMLAB_COUNT_GUIDE==='1')await host.screenshot({path:'../../outputs/sayim-v174.png'});
   await filter.selectOption('repeated');await entry.locator('summary').click();await entry.getByText(/Kademeli/).waitFor();
   await filter.selectOption('invalid');await entry.locator('summary').click();
   await entry.getByText(/doğrulanamadı/).waitFor();
   await filter.selectOption('roles');await entry.locator('summary').click();
   await click(marker+' işlevini incele');
   const roles=el('archiveRoleReview'),row=roles.locator('label.inventoryFocus');
   assert.match(await row.innerText(),/Pilot E/);assert.equal(await row.locator('input').isChecked(),false);
   await row.locator('input').check();await roles.locator('select').last().selectOption('carrier');
   await roles.getByLabel('Belge kodu ve sürümü').fill('SYN-TDS-01');await click('Farkları gör');await click('Seçili satırları onayla');
   assert.match(await filter.locator('[value=roles]').textContent(),/· 0/);
   assert.equal(await p.evaluate(()=>window.localPilotChecks('Siyah havuç').length),0);
   await fits();await click('Arşivi kapat');
   assert.equal(await host.isVisible(),false);assert.equal(await host.textContent(),'');
   assert.equal(await p.evaluate(()=>JSON.stringify(localStorage).includes('SYN-24')||JSON.stringify(sessionStorage).includes('SYN-24')),false);
   assert.deepEqual(errors,[]);await c.close();
   console.log(width+' · '+(mobile?'WebKit':'Edge')+' · offline, same composition, order, variants, review, scoped roles, cleanup OK');
  }
 }finally{await b?.close();srv?.close();srv?.closeAllConnections()}
}
run().catch(e=>{console.error(e.name,e.stack?.split('\n').filter(s=>s.includes('browser-inventory')));process.exitCode=1});
