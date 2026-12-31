'use strict';
// Commercial input and requested product, from the composer to the report.
// Synthetic sentences, a synthetic provider and fresh profiles only.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright-core');
const synthetic=require('./windows-api-fixture.cjs');
const mobile=process.env.CHEMLAB_TEST_WEBKIT==='1';
const key='chemlab_active_rd_v2';
async function run(width){
 const app=await synthetic(path.resolve(process.argv[2]||'.'),40,undefined,mobile);
 let browser;
 try{
  browser=mobile?await webkit.launch():await chromium.launch({executablePath:process.env.BROWSER_PATH});
  const errors=[];let tamper=false,previews=0,submitted=0,held=null,last=null;
  const open=async()=>{
   const c=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block',isMobile:mobile,hasTouch:mobile,acceptDownloads:true});
   const p=await c.newPage(),dialogs=[];p.setDefaultTimeout(30000);
   p.on('pageerror',e=>errors.push(e.message));
   const state={accept:false};
   p.on('dialog',d=>{dialogs.push(d.message());return state.accept?d.accept():d.dismiss()});
   await c.route('**/*',async route=>{
    const q=route.request(),url=new URL(q.url());
    if(url.origin!==app.origin)return route.abort();
    app.check(JSON.stringify(q.headers())+(q.postData()||''));
    if(url.pathname==='/api/expert'){submitted++;last=q.postDataJSON()}
    if(url.pathname==='/api/expert/preview'){
     previews++;
     const response=await route.fetch(),payload=await response.json();
     if(held)await held;
     if(tamper&&payload.plan?.material)payload.plan.material.inputForm='liquid_concentrate';
     return route.fulfill({response,json:payload});
    }
    return route.continue();
   });
   await p.goto(app.link);
   await p.waitForFunction(()=>document.querySelector('#studioService')?.innerText.includes(' / 40'));
   const t={c,p,dialogs,state,box:p.locator('#rdMaterial'),brief:p.locator('#universalBrief'),out:p.locator('#expertProjectOut'),
    input:p.locator('#rdInputForm'),output:p.locator('#rdOutputForm'),
    click:name=>p.getByRole('button',{name,exact:true}).first().click(),
    active:()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null')?.data,key),
    fits:async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),width+' px overflow')};
   return t;
  };
  const a=await open(),{p,box,brief,out}=a;
  // Side by side on wide screens, stacked on phones, hidden for other products.
  await a.click('Fikir geliştir');
  assert.equal(await box.isVisible(),false);
  await brief.fill('Barbekü çeşnisi');assert.equal(await box.isVisible(),false);
  await brief.fill('Siyah havuç ekstrakt tozu ile sıvı renklendirici üret');
  assert.match(await p.locator('#rdInputFormValue').innerText(),/Siyah havuç · Ekstrakt tozu/);
  assert.equal(await p.locator('#rdOutputFormValue').innerText(),'Sıvı');
  const [l,r]=await Promise.all([a.input.boundingBox(),a.output.boundingBox()]);
  if(width<560)assert.ok(r.y>l.y+l.height);else assert.ok(Math.abs(r.y-l.y)<4&&r.x>l.x+l.width);
  assert.ok(l.height>=44&&r.height>=44);await a.fits();
  // Eliminated forms and the next experiment, still without a model call.
  await box.getByText('Eleme gerekçeleri ve sonraki deney').click();
  await box.getByText(/Beklenen girdi · Ekstrakt tozu/).first().waitFor();
  assert.match(await box.innerText(),/doğrulanmış yerel oran yok/);
  // Weighing preview needs two explicit values and clears when the form changes.
  await box.getByText('Küçük numune tartımı · örnek hesap').click();
  const mass=p.getByLabel('Numune kütlesi gram'),share=p.getByLabel('Ticari girdi payı yüzde kütle'),result=box.locator('.rdWeighOut');
  await mass.fill('200');assert.equal(await result.innerText(),'');
  await share.fill('2,5');assert.match(await result.innerText(),/5 g ticari girdi \+ 195 g diğer bileşenler = 200 g/);
  await share.fill('120');assert.match(await result.innerText(),/0 ile 100/);
  await share.fill('2,5');await brief.fill('Siyah havuç standart tozu ile sıvı renklendirici üret');
  assert.equal(await mass.inputValue(),'');assert.equal(await share.inputValue(),'');
  // A direct contradiction stops locally.
  await brief.fill('Siyah havuç ekstrakt tozu ile sıvı renklendirici üret');
  await a.input.selectOption('oleoresin');
  assert.match(await box.locator('.rdMaterialStatus').innerText(),/farklı/);
  await a.click('OpenAI ile fikir geliştir');await out.getByText(/seçilen ticari girdi farklı/).waitFor();
  assert.equal(previews,0);
  // Another source never inherits the earlier choice.
  await brief.fill('Kırmızı pancar ekstraktı ile sıvı renklendirici');
  assert.equal(await a.input.inputValue(),'');
  await a.click('Yerel fikirleri incele');await out.getByText(/sıvı mı, toz mu/).waitFor();assert.equal(previews,0);
  await box.getByRole('button',{name:'Ekstrakt tozu',exact:true}).focus();await p.keyboard.press('Enter');
  assert.match(await p.locator('#rdInputFormValue').innerText(),/Kırmızı pancar · Ekstrakt tozu/);
  assert.equal(await box.locator('[data-blocking=true]').count(),0);
  // A server that answers with another form is refused before consent.
  await brief.fill('Siyah havuç ekstrakt tozu ile sıvı renklendirici üret');
  tamper=true;await a.click('OpenAI ile fikir geliştir');
  await out.getByText(/Ticari girdi veya hedef ürün eşleşmedi/).waitFor();
  tamper=false;assert.equal(a.dialogs.length,0);assert.equal(submitted,0);
  // Changing the request while the preview is open cancels it.
  let release;held=new Promise(done=>{release=done});
  await a.click('OpenAI ile fikir geliştir');await p.waitForTimeout(200);
  await p.evaluate(()=>{const b=document.getElementById('universalBrief');b.value+=' ';b.dispatchEvent(new Event('input',{bubbles:true}))});
  release();held=null;
  await out.getByText(/Talep, proje veya oturum değişti/).waitFor();
  assert.equal(a.dialogs.length,0);assert.equal(submitted,0);
  await brief.fill('Siyah havuç ekstrakt tozu ile sıvı renklendirici üret');
  await a.click('OpenAI ile fikir geliştir');await p.waitForFunction(()=>!document.querySelector('.rdActions button').disabled);
  assert.equal(a.dialogs.length,1);
  assert.match(a.dialogs[0],/Ticari girdi · Siyah havuç · Ekstrakt tozu/);assert.match(a.dialogs[0],/Hedef ürün · Sıvı/);
  assert.equal(submitted,0);assert.equal(app.calls.length,0);
  // An approved consultation keeps the pair and cannot offer a candidate from another form.
  a.state.accept=true;await a.click('OpenAI ile fikir geliştir');
  await out.getByText('Sentetik sonuç').first().waitFor();
  assert.equal(submitted,1);assert.equal(app.calls.length,5);assert.equal(last.question.includes('ekstrakt tozu'),true);
  assert.equal(await out.getByRole('button',{name:/taslağını aç/}).count(),0);
  // Offline. No matching template means a plan, not a borrowed dose.
  await a.c.setOffline(true);await a.click('Ürün tasarla');await a.click('Çevrimdışı pilot oluştur');
  await out.locator('.rdMaterialLine').first().waitFor();
  let saved=await a.active();
  assert.deepEqual(saved.report.formulations,[]);assert.equal(saved.brief.intent.inputForm,'extract_powder');
  assert.match(await out.innerText(),/Sonraki deney/);await a.fits();
  // The right form keeps its candidates and the pair stays visible in every stage.
  await a.click('Yeni çalışma');await brief.fill('Siyah havuç sıvı konsantresi ile sıvı renklendirici üret');
  await a.click('Çevrimdışı pilot oluştur');await out.locator('.expertRecipe').first().waitFor();
  saved=await a.active();
  assert.ok(saved.report.formulations.length>=2&&saved.report.formulations.length<=4);
  assert.match(await out.locator('.rdMaterialLine').first().innerText(),/Siyah havuç · Sıvı konsantre[\s\S]*Sıvı/);
  for(let stage=0;stage<7;stage++){
   await p.evaluate(([k,stage])=>{const s=JSON.parse(localStorage.getItem(k));s.stage=stage;s.data.selectedRecipe=0;window.ChemExpert.render(document.getElementById('expertProjectOut'),s.data,'all',stage)},[key,stage]);
   assert.equal(await out.locator('.rdMaterialLine').count(),1,'stage '+stage);await a.fits();
   if(stage===6){
    const [file]=await Promise.all([p.waitForEvent('download'),a.click('Reçete ve üretim planını indir (.txt)')]);
    const text=fs.readFileSync(await file.path(),'utf8');
    assert.match(text,/Ticari girdi · Siyah havuç · Sıvı konsantre/);assert.match(text,/Hedef ürün · Sıvı/);
   }
  }
  if(process.env.CHEMLAB_SHOTS)await p.screenshot({path:path.join(process.env.CHEMLAB_SHOTS,'material-'+width+'.png')});
  // A project saved before the separation opens without an invented form.
  await p.evaluate(k=>{const s=JSON.parse(localStorage.getItem(k));for(const n of ['inputForm','outputLiquid','otherInputs'])delete s.data.brief.intent[n];
   s.stage=1;localStorage.setItem(k,JSON.stringify(s));window.ChemExpert.render(document.getElementById('expertProjectOut'),s.data,'all',1)},key);
  assert.equal(await out.locator('.rdMaterialLine').count(),0);
  assert.ok(await out.locator('.expertRecipe').count()>=2);
  // A second profile has none of the first one's work.
  await a.c.setOffline(false);
  const b=await browser.newContext();
  assert.equal((await b.request.get(app.origin+'/')).status(),403);
  assert.deepEqual((await b.storageState()).origins,[]);
  await b.close();await a.c.close();
  assert.deepEqual(errors,[]);
  console.log(width+' px · pair visible in seven stages, wrong form refused before consent, no borrowed dose, unlinked profile refused');
 }finally{await browser?.close();await app.stop()}
}
if(process.argv[3])run(Number(process.argv[3])).catch(e=>{console.error(e.message.split('\n').slice(0,6).join('\n'),e.stack?.split('\n').filter(l=>l.includes('browser-material.cjs')).join(' '));process.exitCode=1});
else Promise.all([320,390,1440].map(width=>new Promise(done=>{
 require('node:child_process').spawn(process.execPath,[__filename,process.argv[2]||'.',String(width)],{stdio:'inherit',windowsHide:true}).on('exit',code=>{if(code)process.exitCode=1;done()});
})));
