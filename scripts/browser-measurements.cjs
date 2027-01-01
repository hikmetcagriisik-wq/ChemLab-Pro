'use strict';
// Real local application routes, isolated browser profiles and synthetic model responses.
const assert=require('node:assert/strict'),path=require('node:path'),{chromium,webkit}=require('playwright-core');
const synthetic=require('./windows-api-fixture.cjs'),review=require('../public/measurement-review');
const mobile=process.env.CHEMLAB_TEST_WEBKIT==='1';
async function run(width){
 const personal=mobile||process.env.CHEMLAB_TEST_PERSONAL==='1';
 const app=await synthetic(path.resolve(process.argv[3]||'.'),18,undefined,personal);
 let browser;
 try{
  browser=mobile?await webkit.launch():await chromium.launch({executablePath:process.env.BROWSER_PATH});
  const c=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block',isMobile:mobile,hasTouch:mobile});
  const p=await c.newPage(),errors=[],bodies=[],dialogs=[];
  let allow=false,invalidate=false;
  p.setDefaultTimeout(20000);
  await c.route('**/*',async r=>{
   const q=r.request(),url=new URL(q.url());
   if(url.origin!==app.origin)return r.abort();
   app.check(JSON.stringify(q.headers())+(q.postData()||''));
   if(q.method()==='POST'&&['/api/expert/preview','/api/expert'].includes(url.pathname)){
    bodies.push(q.postDataJSON());
    if(url.pathname==='/api/expert'&&invalidate)
     await p.evaluate(()=>localStorage.setItem('chemlab.factory.v1',localStorage.getItem('chemlab.factory.v1')+' '));
   }
   return r.continue();
  });
  p.on('pageerror',e=>errors.push(e.name));
  p.on('dialog',d=>{
   if(!d.message().includes('model çağrısı'))return d.accept();
   dialogs.push(d.message());return allow?d.accept():d.dismiss();
  });
  const fit=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
  const click=(scope,name)=>scope.getByRole('button',{name,exact:true}).first().click();
  await p.goto(app.link);
  await p.waitForFunction(()=>document.querySelector('#studioService')?.innerText.includes('0 / 18'));
  assert.equal(await p.locator('.rdGuide').first().getAttribute('href'),'/kilavuz');
  const manual=await p.evaluate(async()=>{
   const r=await fetch('/kilavuz');return [r.status,r.headers.get('content-type'),(await r.arrayBuffer()).byteLength];
  });
  assert.equal(manual[0],200);assert.ok(manual[2]>4000);
  assert.match(manual[1],process.argv[3]?/application\/pdf/:/text\/plain/);
  await p.locator('#universalBrief').fill('Spirulina sprey kurutma 250 kg');
  await click(p,'Çevrimdışı pilot oluştur');
  const out=p.locator('#expertProjectOut'),box=out.locator('.rdSpray').first();
  await box.locator('summary').first().click();
  for(const [i,value] of ['250','15','30','5','10','60'].entries())await box.locator('input').nth(i).fill(value);
  const history=box.locator('.rdSprayHistory');
  await history.locator('summary').first().click();await history.getByText(/Bu pilot ve ölçekte/).first().waitFor();
  for(const [name,value] of Object.entries({'Numune kodu':'PRIVATE-N','Parti rumuzu':'PRIVATE-L','Kabul ölçütü':'PRIVATE-A',
   'Deneme kodu':'PRIVATE-D','Sorumlu rumuzu':'PRIVATE-Q','Analiz yöntemi':'PRIVATE-O','Kurutucu kodu':'PRIVATE-M','Atomizasyon yöntemi':'PRIVATE-Z'}))
    await history.getByLabel(name,{exact:true}).fill(value);
  await history.getByRole('checkbox').check();await click(history,'Ölçümü numuneye kaydet');
  await history.getByText(/Deneme kaydedildi/).waitFor();
  await history.locator('.rdSavedRun > summary').first().click();
  const local=history.locator('.rdMeasurement').first();
  await local.locator('summary').click();await fit();
  assert.match(await local.innerText(),/nem.*hedefin üzerinde/);
  assert.equal(bodies.length,0);
  await c.setOffline(true);await click(local,'OpenAI incelemesini önizle');
  await local.getByText(/Çevrimdışı çalışma/).waitFor();assert.equal(bodies.length,0);await c.setOffline(false);
  await p.locator('#privateChecks').evaluate(n=>n.checked=true);
  const original=await p.evaluate(()=>localStorage.getItem('chemlab_active_rd_v2'));
  await click(local,'OpenAI incelemesini önizle');
  await local.getByText(/İnceleme iptal edildi/).waitFor();
  assert.equal(app.calls.length,0);assert.equal(bodies.length,1);
  const req=review.request({v:1,family:'spray',codes:['wet_powder','aw_missing']});
  assert.deepEqual(bodies[0],req);
  assert.match(dialogs[0],/Toz nemi hedefin üzerinde/);
  assert.doesNotMatch(dialogs[0],/PRIVATE/);
  allow=true;await click(local,'OpenAI incelemesini önizle');
  const panel=out.locator('.rdMeasureDesk').first();await panel.waitFor();
  assert.equal(await panel.locator('details.rdMeasurement').count(),2);
  assert.equal(await panel.locator('a').first().getAttribute('href'),'https://example.org/s');
  assert.match(await panel.innerText(),/Karşı hipotez[\s\S]+Durdurma koşulu/);
  assert.equal(app.calls.length,5);assert.equal(app.reviews.length,5);
  for(const x of app.reviews)assert.deepEqual(x,review.validate(req));
  assert.deepEqual(bodies,[req,req,req]);await fit();
  assert.equal(await p.evaluate(()=>localStorage.getItem('chemlab_active_rd_v2')),original);
  assert.equal(await panel.locator('details.rdMeasurement').first().isVisible(),true);
  await click(panel,'Deneyi pilot planına aktar');
  const position=await out.locator('[data-trial][open]').first().getAttribute('data-pilot-position');
  const trial=out.locator('[data-trial][data-pilot-position="'+position+'"]').first();
  await trial.locator('.experimentPlan').waitFor();
  assert.match(await trial.getByLabel('Deney planı',{exact:true}).inputValue(),/İkinci numuneyi/);
  assert.equal(await trial.getByLabel('Ölçülen sonuç',{exact:true}).inputValue(),'');
  assert.equal(await trial.getByLabel('Deney alt sınırı',{exact:true}).inputValue(),'');
  assert.equal(app.calls.length,5);
  await trial.getByLabel('Deney özelliği').selectOption('ph');
  await trial.getByLabel('Deneyin yorumu').selectOption('undecided');
  await trial.getByLabel('Gözlem ve gerekçe').fill('PRIVATE-TEST');
  for(const [label,v] of Object.entries({'Yöntem kodu':'TEST-PH','Deney numunesi':'DEMO-1','Deneyi yapan':'Test','Lot rumuzu (isteğe bağlı)':'L-01',
   'Deney alt sınırı':'3,3','Deney üst sınırı':'3,5','Ölçülen sonuç':'3,8','Belirsizlik ±':'0,05'}))
    await trial.getByLabel(label,{exact:true}).fill(v);
  await click(trial,'Aralıkları karşılaştır');await click(trial,'Deney sonucunu kaydet');
  const prompt=trial.locator('.rdMeasurement').first();await prompt.locator('summary').click();
  assert.match(await prompt.innerText(),/pH · aralığın üstünde/);
  invalidate=width===1440;
  await click(prompt,'OpenAI incelemesini önizle');
  if(invalidate)await out.getByText(/Ölçüm değişti/).first().waitFor();else await out.getByText(/Model hipotezleri/).waitFor();
  assert.equal(app.calls.length,10);assert.equal(bodies.length,5);
  assert.deepEqual(bodies.at(-1),review.request({v:1,family:'spray',codes:['ph_high']}));
  assert.equal(await out.locator('.rdMeasureDesk').count(),invalidate?0:1);
  if(!invalidate){
   await click(out.locator('.rdMeasureDesk').first(),'Deneyi pilot planına aktar');
   const form=trial.locator('.experimentPlan');
   await form.getByText(/Başlangıç · DEMO-1/).waitFor();
   assert.equal(await trial.getByLabel('Ölçülen sonuç',{exact:true}).inputValue(),'');
   await c.setOffline(true);
   await trial.getByLabel('Deney özelliği').selectOption('ph');
   for(const [label,v] of Object.entries({'Yöntem kodu':'TEST-PH','Deney numunesi':'DEMO-2','Deneyi yapan':'Test',
    'Lot rumuzu (isteğe bağlı)':'L-01','Deney alt sınırı':'3,3','Deney üst sınırı':'3,5','Ölçülen sonuç':'3,4','Belirsizlik ±':'0,05'}))
    await trial.getByLabel(label,{exact:true}).fill(v);
   await click(trial,'Aralıkları karşılaştır');
   const save=trial.getByRole('button',{name:'Deney sonucunu kaydet',exact:true});
   assert.ok(await save.isDisabled());
   await form.getByLabel('Deneyin yorumu').selectOption('undecided');
   await form.getByLabel('Gözlem ve gerekçe').fill('Tek numune iki olasılığı ayırmaya yetmiyor.');
   await click(trial,'Aralıkları karşılaştır');
   await form.getByText(/daha düşük/).waitFor();
   await form.getByLabel('Gözlem ve gerekçe').fill('Tek numuneyle iki olasılık ayırt edilemedi.');
   assert.ok(await save.isDisabled());
   await click(trial,'Aralıkları karşılaştır');await save.click();
   const log=trial.locator('.investigationLog');await log.getByText(/daha düşük/).waitFor();
   assert.match(await log.innerText(),/DEMO-1[\s\S]*DEMO-2[\s\S]*− ilk\) -0,4 pH/);
   await fit();
   const ink=()=>log.locator('strong').last().evaluate(n=>getComputedStyle(n).color);
   assert.equal(await ink(),'rgb(19, 85, 78)');
   await log.locator('.sprayOrigin').first().getByText('Numune ve kurutma kaydı eşleşti.').waitFor();
   assert.ok(await p.evaluate(async()=>{
    const b=JSON.parse(localStorage.getItem('chemlab.factory.v1'));
    const x=await ExperimentBackup.pack(b,await ChemProjects.repository(indexedDB).all());
    return x.projects.length===1&&x.book.trials[1].investigation.pin.sample===x.projects[0].events[1].id;
   }));
   await p.locator('#rdTheme').evaluate(n=>n.click());await fit();
   assert.equal(await ink(),'rgb(237, 244, 249)');
   await fit();
   await p.locator('#rdTheme').evaluate(n=>n.click());
   assert.ok(await p.evaluate(async()=>{
    const data=JSON.parse(localStorage.getItem('chemlab.factory.v1')),pw='only-a-synthetic-pass';
    const b=await ChemProjects.encryptBook(data,pw),x=await ChemProjects.decryptBook(b,pw);
    const {rows,issues}=PilotReview.records(x),items=MeasurementReview.outcomes(rows);
    return items.length===2&&items[0].prior.id===items[1].row.id&&items[1].status==='spray'&&
     items[0].row.investigation.verdict==='undecided'&&issues.length===1&&issues[0].stage==='open'&&
     !new TextDecoder().decode(b).includes('DEMO-2');
   }));
   const memory=p.locator('#trialMemory');
   await p.locator('[data-rd-go=kayit]').click();if(!await memory.evaluate(n=>n.open))await memory.locator('summary').first().click();
   await memory.locator('.investigationLog > summary').first().click();
   await memory.getByText(/Tek numuneyle iki olasılık/).first().waitFor();
   await click(memory.locator('.investigationLog'),'Kurutma kaydını aç');
   await p.locator('#projectHistory .linkedRun').waitFor();
   assert.equal(await p.locator('#projectHistory .linkedRun').count(),1);
   assert.equal(app.calls.length,10);assert.equal(bodies.length,5);
  }
  assert.deepEqual(errors,[]);await fit();
  console.log(width+' px · '+(personal?'personal':'api')+' · offline, consent, spray and pH, 2 × 5 simulated calls, no private data'+(invalidate?', stale refusal':', linked trial, offline memory and CLPF'));
 }finally{await browser?.close();await app.stop()}
}
if(process.argv[2])run(Number(process.argv[2])).catch(e=>{console.error(e.name,e.stack?.split('\n').filter(s=>s.includes('browser-measurements.cjs')).join(' '));process.exitCode=1});
else for(const width of [320,390,1440]){
 const child=require('node:child_process').spawnSync(process.execPath,[__filename,String(width)],{stdio:'inherit',windowsHide:true});
 if(child.status!==0){process.exitCode=1;break}
}
