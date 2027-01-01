'use strict';
// Generated training archive, no private files, no API calls.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),express=require('express');
const {once}=require('node:events');
const live=process.argv.includes('--live'),marker='SYN-24',password='synthetic-archive-pass';
const sheets=[80,90].map((n,i)=>({name:'Deneme '+(i+1),rows:[['Ad','%'],['Siyah havuç',100-n],[marker,n],['Toplam',100]]}));
const source={workbooks:[{source:'Pilot.xlsx',sheets}]};
const file=o=>({name:'training.json',buffer:Buffer.from(JSON.stringify(o)),mimeType:'application/json'});
if(require.main===module)(async()=>{
 const app=express();app.use(express.static('public'));const server=app.listen(0,'127.0.0.1');await once(server,'listening');
 const base=live?'https://chemlab-pro-zhxr.onrender.com':'http://127.0.0.1:'+server.address().port;
 const b=await chromium.launch({executablePath:process.env.BROWSER_PATH});

 try{
  for(const width of [320,390,1440]){
   const ctx=await b.newContext({serviceWorkers:'block',viewport:{width,height:900}}),p=await ctx.newPage();
   const errors=[],blocked=[];
   let deny=false;
   p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>deny?d.dismiss():d.accept());
   p.setDefaultTimeout(12000);
   await p.route('**/*',r=>{
    const q=r.request();
    if(q.method()!=='GET'||q.url().includes(marker)||q.url().includes(password)){blocked.push('unexpected');return r.abort()}
    return new URL(q.url()).origin===base?r.continue():r.abort();
   });
   const el=id=>p.locator('#'+id),fits=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'overflow '+width);
   const status=t=>p.waitForFunction(t=>document.getElementById('vaultStatus').textContent.includes(t),t);
   const click=name=>p.getByRole('button',{name,exact:true}).first().click();
   await p.goto(base+'/#pilot');await el('rdComposer').waitFor();
   await p.locator('[data-rd-go=araclar]').click();await p.locator('#rdView-araclar .rdSecondaryActions>summary').click();await click('Excel arşivi aç');
   const other=await ctx.newPage();
   await other.route('**/*',r=>r.request().method()==='GET'&&new URL(r.request().url()).origin===base?r.continue():r.abort());
   await other.goto(base+'/#pilot');await other.locator('#rdComposer').waitFor();
   await p.bringToFront();await ctx.setOffline(true);
   const host=el('archiveRoleReview'),stats=()=>host.locator('.roleStats strong').allTextContents();
   const check=host.locator('input[type=checkbox]').first();
   const select=host.locator('select').last(),ref=host.getByLabel('Belge kodu ve sürümü');
   await el('privateFile').setInputFiles(file({...source,roleLog:[{revision:1}]}));await status('açılamadı');
   assert.equal(await host.isVisible(),false);
   await el('privateFile').setInputFiles(file(source));await host.locator('summary').first().click();
   assert.deepEqual(await stats(),['2','0','0']);await fits();
   // Follows the chosen theme; what matters is that it can be read on its own card.
   assert.ok(await host.locator('p').first().evaluate(n=>{const lum=c=>{const v=c.match(/[\d.]+/g).slice(0,3).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4});return .2126*v[0]+.7152*v[1]+.0722*v[2]};let b=n;while(b&&/, 0\)$|transparent/.test(getComputedStyle(b).backgroundColor))b=b.parentElement;const x=lum(getComputedStyle(n).color),y=lum(b?getComputedStyle(b).backgroundColor:'rgb(255,255,255)');return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)>=4.5}),'role table text unreadable');
   await check.check();await select.selectOption('carrier');await click('Farkları gör');
   assert.match(await host.innerText(),/Belge kodu ve sürümü gerekli/);
   await ref.fill('SYN-TDS-1');await click('Farkları gör');
   await ref.fill('SYN-TDS-2');assert.equal(await host.getByText('Seçili satırları onayla').count(),0);
   await click('Farkları gör');await click('Vazgeç');assert.deepEqual(await stats(),['2','0','0']);
   await click('Farkları gör');
   if(!live&&width===390&&process.env.CHEMLAB_ROLES_GUIDE==='1'){
    await host.evaluate(n=>n.scrollIntoView({block:'start'}));await p.waitForTimeout(350);
    await p.screenshot({path:'../../outputs/roles-390.png'});
   }
   await click('Seçili satırları onayla');assert.deepEqual(await stats(),['2','0','1']);
   assert.deepEqual(await p.evaluate(()=>window.localPilotChecks('Siyah havuç')),[]);
   await check.check();await select.selectOption('undo');await click('Farkları gör');await click('Seçili satırları onayla');
   assert.deepEqual(await stats(),['2','0','0']);
   for(const c of await host.locator('input[type=checkbox]').all())await c.check();
   await select.selectOption('carrier');await ref.fill('SYN-TDS-2');await click('Farkları gör');await click('Seçili satırları onayla');
   assert.deepEqual(await stats(),['2','0','2']);
   deny=true;await el('privateClose').click();deny=false;assert.equal(await host.isVisible(),true);
   await p.getByText('Şifreli cihaz kasası',{exact:true}).click();
   await el('vaultPassword').fill(password);await el('vaultExport').click();await status('Önce değişiklikleri');
   const save=async()=>{await el('vaultPassword').fill(password);await el('vaultSave').click()};
   await save();await status('kaydedildi');
   const contents=await p.evaluate(async pass=>JSON.parse(await ChemArchiveVault.open(await ChemArchiveVault.read(),pass)),password);
   assert.deepEqual(contents.workbooks,source.workbooks);assert.equal(contents.roleLog.length,4);
   await el('vaultPassword').fill(password);
   const [d]=await Promise.all([p.waitForEvent('download'),el('vaultExport').click()]);
   const bytes=require('node:fs').readFileSync(await d.path());
   assert.ok(!bytes.includes(marker)&&!bytes.includes('SYN-TDS'));
   await el('privateClose').click();await el('vaultPassword').fill(password);
   await el('vaultRestore').setInputFiles({name:'test.clav',buffer:bytes,mimeType:'application/octet-stream'});
   await status('Yedek bellekte');await host.locator('summary').first().click();assert.deepEqual(await stats(),['2','0','2']);
   await other.evaluate(async pass=>{
    const v=ChemArchiveVault,previous=await v.read(),s=JSON.parse(await v.open(previous,pass));s.example=true;
    await v.replace(previous,await v.seal(JSON.stringify(s),pass));
   },password);
   await save();await status('başka sekmede değişti');
   await el('vaultPassword').fill(password);await el('vaultExport').click();await status('başka sekmede değişti');
   assert.ok(await other.evaluate(async pass=>JSON.parse(await ChemArchiveVault.open(await ChemArchiveVault.read(),pass)).example,password));
   await fits();await el('wbReturn').click();await p.locator('[data-rd-go=pilot]').evaluate(n=>n.click());
   await el('universalBrief').fill('Berrak mor içecek pH 3,4, 85 °C, 30 sn, 250 kg');
   await click('Çevrimdışı pilot oluştur');
   const panel=p.locator('#expertProjectOut [data-device-archive]').first();
   if(!await panel.isVisible())await click('Teknik ayrıntılar');
   await panel.locator('summary').first().click();
   await panel.locator('details summary').first().click();
   assert.match(await panel.innerText(),/cihaz kararı Taşıyıcı/);assert.match(await panel.innerText(),/yüzde puan/);await fits();
   assert.ok(await p.evaluate(([m,p])=>![localStorage,sessionStorage].some(s=>[m,p].some(k=>JSON.stringify(s).includes(k))),[marker,password]));
   if(width===1440)await panel.getByText('Cihaz arşivini kapat',{exact:true}).click();
   else if(width===390)await p.evaluate(()=>document.querySelector('#btnResetApiBase').click());
   else await p.evaluate(()=>document.querySelector('#apiAccessToken').dispatchEvent(new Event('input')));
   assert.doesNotMatch(await p.locator('body').textContent(),/SYN-24|SYN-TDS/);
   assert.equal(await el('privateCount').textContent(),'');
   assert.deepEqual(errors,[]);assert.deepEqual(blocked,[]);await ctx.close();
   console.log(width,'px · scoped roles, undo, encrypted history, concurrent vault, pilot, offline and session cleanup passed');
  }
 }finally{await b.close();server.closeAllConnections();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
