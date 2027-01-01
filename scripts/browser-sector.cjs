'use strict';
// Daily sector brief in the real page. Every server answer here is synthetic.
const assert=require('node:assert/strict'),fs=require('node:fs'),{once}=require('node:events');
const {chromium,webkit}=require('playwright-core');
const mobile=process.env.CHEMLAB_TEST_WEBKIT==='1',key='chemlab.sector.v1';
const today=new Date().toISOString().slice(0,10);
const row=(source,title,x={})=>({source,title,url:'https://example.org/'+encodeURIComponent(title),date:today,...x});
async function run(width){
 const srv=require('../server').app.listen(0,'127.0.0.1');await once(srv,'listening');
 const base='http://127.0.0.1:'+srv.address().port;let browser;
 try{
  browser=mobile?await webkit.launch():await chromium.launch({executablePath:process.env.BROWSER_PATH});
  const c=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block',isMobile:mobile,hasTouch:mobile,acceptDownloads:true});
  const errors=[],bodies=[],models=[],dialogs=[];let answer,accept=true,held=null;
  await c.addInitScript(()=>{sessionStorage.setItem('chemlab_access_token','synthetic-access-key-000000000000')});
  await c.route('**/*',async r=>{
   const q=r.request(),u=new URL(q.url());
   if(u.origin!==base)return r.abort();
   if(u.pathname==='/api/sector'){
    bodies.push(q.postDataJSON());if(held)await held;
    return typeof answer==='number'?r.fulfill({status:answer,json:{ok:false}}).catch(()=>{}):r.fulfill({json:answer()}).catch(()=>{});
   }
   if(/^\/api\/(?:expert|ai|openai)/.test(u.pathname)&&q.method()==='POST'){models.push(u.pathname);return r.abort()}
   return r.continue();
  });
  const p=await c.newPage();p.setDefaultTimeout(20000);
  p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>{dialogs.push(d.message());return accept?d.accept():d.dismiss()});
  await p.goto(base+'/#pilot',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>window.StudioJobs?.token());
  const box=p.locator('.rdSector'),status=box.locator('[role=status]').first(),click=n=>box.getByRole('button',{name:n,exact:true}).click();
  const reveal=async()=>{await p.locator('[data-rd-go=takip]').click();for(const d of await p.locator('details:has(.rdSector)').all())if(!await d.evaluate(e=>e.open))await d.locator(':scope>summary').click();if(!await box.evaluate(e=>e.open))await box.locator(':scope>summary').click()};
  const fits=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),width+' px overflow');
  await reveal();
  // A company name needs its own consent. Search operators are refused locally.
  await box.getByText('Rakip ve firma listesi').click();
  const name=box.getByLabel('İzlenecek firma');
  await name.fill('a" OR "b');await click('Takibe ekle');await box.getByText(/düz bir firma adı/).waitFor();assert.equal(dialogs.length,0);
  accept=false;await name.fill('Örnek Renk Sanayi');await click('Takibe ekle');assert.match(dialogs[0],/GDELT.*openFDA/);
  assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),null);
  accept=true;await click('Takibe ekle');await box.getByText(/takibe alındı/).waitFor();
  assert.match(await box.locator('.sectorFirms li a').getAttribute('href'),/^https:\/\/news\.google\.com\/search\?.*%22%C3%96rnek%20Renk%20Sanayi%22$/);assert.equal(bodies.length,0);
  await p.locator('[data-rd-go=pilot]').evaluate(n=>n.click());await p.locator('#universalBrief').fill('PRIVATE gizli reçete ve müşteri');await p.locator('[data-rd-go=takip]').click();
  answer=()=>({ok:true,topic:'colour',at:Date.now(),sources:[{label:'openFDA',state:'ok',records:1},{label:'EFSA',state:'unavailable',records:0}],
   rows:[row('fda','Synthetic sauce recall',{level:'1',note:'Undeclared dye'}),row('news','Örnek Renk opens new plant',{company:true}),row('news','<img src=x onerror=alert(1)> study on pigment stability'),{source:'news',title:'bad',url:'javascript:alert(1)',date:today}]});
  await click('Bugünün bültenini hazırla');await status.getByText(/Bülten kısmi/).or(box.getByText(/Bülten kısmi/)).first().waitFor();
  assert.deepEqual(bodies,[{topic:'colour',companies:['Örnek Renk Sanayi']}]);
  assert.equal(await box.locator('.sectorItem').count(),3);assert.equal(await box.locator('.sectorItem img').count(),0);
  assert.match(await box.locator('.sectorItem').first().innerText(),/Gıda güvenliği · FDA sınıf 1/);
  assert.equal(await box.locator('.sectorBrief li').count()<=3,true);
  await fits();
  const [file]=await Promise.all([p.waitForEvent('download'),click('Bülteni indir (.txt)')]);
  const saved=fs.readFileSync(await file.path(),'utf8');assert.match(saved,/EFSA · erişilemedi/);assert.doesNotMatch(saved,/PRIVATE/);
  // Quota and an unusable answer keep the last brief and never repeat by themselves.
  answer=429;await click('Bugünün bültenini hazırla');await box.getByText(/Arama kotası doldu/).waitFor();
  answer=()=>({ok:true,topic:'colour',sources:[{label:'x',state:'unavailable',records:0}],rows:[]});
  await click('Bugünün bültenini hazırla');await box.getByText(/Hiçbir kaynak okunamadı/).waitFor();
  assert.equal(bodies.length,3);assert.equal(await box.locator('.sectorItem').count(),3);
  // Opt-in daily run. Same day: no request after reload. Next day: exactly one.
  await box.getByLabel('Uygulamayı açtığımda günde bir kez hazırla').check();
  await p.reload();await p.waitForTimeout(4600);assert.equal(bodies.length,3);
  await p.evaluate(k=>{const d=JSON.parse(localStorage.getItem(k));d.entries.colour.at-=86400000;localStorage.setItem(k,JSON.stringify(d))},key);
  answer=()=>({ok:true,topic:'colour',sources:[{label:'openFDA',state:'ok',records:1}],rows:[row('register','Synthetic color additive rule')]});
  await p.reload();await reveal();await box.getByText(/Bülten hazır/).waitFor();
  assert.equal(bodies.length,4);assert.match(await box.locator('.sectorItem').first().innerText(),/Yeni · Mevzuat/);
  // The idea transfer writes one fixed sentence, never a headline.
  await click('Bu alandan ürün fikri geliştir');
  assert.equal(await p.locator('#universalBrief').inputValue(),'Berrak içecek için doğal renklendirici alternatifleri');
  await c.setOffline(true);await reveal();await click('Bugünün bültenini hazırla');await box.getByText(/Çevrimdışı/).waitFor();
  assert.equal(await box.locator('.sectorItem').count(),4);assert.equal(bodies.length,4);await fits();
  assert.deepEqual(models,[]);assert.deepEqual(errors,[]);
  console.log(width+' px · sector brief, consent, quota, daily run and offline copy passed without a model call');
 }finally{await browser?.close();srv.closeAllConnections?.();srv.close()}
}
(async()=>{
 if(process.argv[2])await run(Number(process.argv[2]));
 else{
  const {spawn}=require('node:child_process');
  const codes=await Promise.all([320,390,1440].map(w=>new Promise(done=>spawn(process.execPath,[__filename,String(w)],{stdio:'inherit'}).on('close',done))));
  if(codes.some(Boolean))process.exitCode=1;
 }
})().catch(e=>{console.error(e.name,String(e.message).slice(0,600),e.stack?.match(/browser-sector.*?:\d+/)?.[0]||'');process.exitCode=1});
