'use strict';
// Real local application routes, isolated browser profiles and synthetic model responses.
const assert=require('node:assert/strict'),path=require('node:path'),{chromium,webkit}=require('playwright-core');
const synthetic=require('./windows-api-fixture.cjs'),review=require('../public/stage-coach');
const limitsGuide=process.env.CHEMLAB_LIMITS_GUIDE==='1';
const contextGuide=process.env.CHEMLAB_CONTEXT_GUIDE==='1';
const guide=process.env.CHEMLAB_STAGE_GUIDE==='1';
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
  p.setDefaultTimeout(30000);
  await c.route('**/*',async r=>{
   const q=r.request(),url=new URL(q.url());
   if(url.origin!==app.origin)return r.abort();
   app.check(JSON.stringify(q.headers())+(q.postData()||''));
   if(q.method()==='POST'&&['/api/expert/preview','/api/expert'].includes(url.pathname)){
    bodies.push(q.postDataJSON());
    if(url.pathname==='/api/expert'&&invalidate)
     await p.evaluate(()=>{const key='chemlab_active_rd_v2',a=JSON.parse(localStorage.getItem(key));a.data.report.formulations[a.data.selectedRecipe].rows[0].pct+=1;localStorage.setItem(key,JSON.stringify(a))});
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
  await p.locator('#universalBrief').fill('Spirulina sprey kurutma 250 kg PRIVATE');
  await p.locator('#rdTargetStrip').getByText(/Parti kütlesi belirsiz/).waitFor();
  await p.locator('#universalBrief').fill('Siyah havuç olmasın, Spirulina sprey kurutma parti 250 kg PRIVATE');
  await p.locator('#rdTargetStrip .rdExclusions').filter({hasText:'Siyah havuç'}).waitFor();
  assert.equal(bodies.length,0);
  await p.locator('#rdTargetStrip').getByText('250 kg',{exact:true}).waitFor();
  await click(p,'Çevrimdışı pilot oluştur');
  const out=p.locator('#expertProjectOut'),box=out.locator('.rdCoach').first();
  await click(out,'Teknik ayrıntılar');
  for(const [name,id] of [['1. Öneri',0],['2. Reçete',1],['4. Kontrol',3],['Mevzuat',5],['5. Sonuç',4],['Maliyet ve araştırma',6],['3. Proses',2]]){
   await click(out,name);assert.match(await box.innerText(),new RegExp(review.tasks[id].label));await fit();
  }
  await box.locator(':scope > details > summary').click();

  const scope=box.locator('.rdCoachScope');
  assert.match(await scope.innerText(),/Spirulina/);
  assert.match(await scope.innerText(),/Sprey kurutma/);
  assert.match(await scope.innerText(),/Hariç · Siyah havuç/);
  if(limitsGuide&&!mobile&&width===390)await box.screenshot({path:'../../outputs/kisit-v176.png'});
  assert.doesNotMatch(await scope.innerText(),/PRIVATE|250/);
  await fit();
  if(contextGuide&&!mobile&&width===390)await box.screenshot({path:'../../outputs/context-v175.png'});
  const launch=()=>click(box,'Uzman kapsamını önizle');
  await c.setOffline(true);await launch();await box.getByText(/Çevrimdışı çalışma/).waitFor();
  assert.equal(bodies.length,0);await c.setOffline(false);
  await p.locator('#privateChecks').evaluate(n=>n.checked=true);
  const original=await p.evaluate(()=>localStorage.getItem('chemlab_active_rd_v2'));
  const active=JSON.parse(original).data,position=active.selectedRecipe;
  assert.equal(active.brief.known.batchKg,250);
  const req=review.request(review.profile(active,2));
  await launch();await box.getByText(/İnceleme iptal edildi/).waitFor();
  assert.equal(app.calls.length,0);assert.deepEqual(bodies,[req]);
  assert.match(dialogs[0],/Üretim prosesi/);assert.doesNotMatch(dialogs[0],/PRIVATE|250 kg/);
  assert.match(dialogs[0],/Spirulina/);assert.match(dialogs[0],/spray drying/);
  assert.equal(req.stageReview.topics.raw,'spirulina');
  assert.deepEqual(req.stageReview.topics.exclude,['black_carrot']);
  assert.match(dialogs[0],/Hariç · Siyah havuç/);
  allow=true;await launch();
  const answer=box.locator('.rdCoachAnswer');await answer.waitFor();
  assert.equal(app.calls.length,5);assert.equal(app.reviews.length,5);
  for(const x of app.reviews)assert.deepEqual(x,review.validate(req));
  assert.deepEqual(bodies,[req,req,req]);await fit();
  assert.equal(await answer.locator('a').getAttribute('href'),'https://example.org/s');
  assert.equal(await p.evaluate(()=>localStorage.getItem('chemlab_active_rd_v2')),original);
  if(width===1440){
   invalidate=true;await launch();
   await box.getByText(/Eski değerlendirme gösterilmedi/).waitFor();
   assert.equal(await answer.count(),0);assert.equal(app.calls.length,10);
  }else{
   await click(answer,'Deney planına al');
   const trial=out.locator('[data-trial][open]').first();
   await trial.waitFor();assert.equal(await trial.getAttribute('data-pilot-position'),String(position));
   assert.match(await trial.getByLabel('Deney planı',{exact:true}).inputValue(),/OpenAI önerisi.*L1:3/);
   assert.equal(await trial.getByLabel('Ölçülen sonuç',{exact:true}).inputValue(),'');
   assert.equal(await trial.getByLabel('Deney alt sınırı',{exact:true}).inputValue(),'');
   const why=trial.locator('.stageEvidence');await why.locator('summary').first().click();
   assert.match(await why.innerText(),/Sıcaklık değişimi/);
   const fill=async(scope,pairs)=>{for(const [n,v] of Object.entries(pairs))await scope.getByLabel(n,{exact:true}).fill(v)};
   assert.equal(await trial.getByLabel('Deney özelliği').inputValue(),'ph');
   await fill(trial,{'Yöntem kodu':'SYN-M','Deney numunesi':'DEMO-01','Deneyi yapan':'LAB','Lot rumuzu (isteğe bağlı)':'L01',
    'Deney alt sınırı':'3,3','Deney üst sınırı':'3,5'});
   await c.setOffline(true);
   if(width===320){
    await trial.getByText('Ölçüm öncesi tahmin',{exact:true}).click();
    await fill(trial,{'Beklediğiniz değer':'3,4','Tahmin hata payı ±':'0,1'});
    await click(trial,'Tahmini sabitle');
    const view=trial.locator('.forecastLog');
    await view.getByText('Bekleyen tahmine ölçüm gir',{exact:true}).click();
    await fill(view,{'İlk ölçüm (pH)':'3,8','Ölçüm belirsizliği ±':'0,05','Ölçen kişi rumuzu':'LAB'});
    await click(view,'İlk ölçümü kaydet');
   }else{
    await fill(trial,{'Ölçülen sonuç':'3,4','Belirsizlik ±':'0,05'});
    await click(trial,'Aralıkları karşılaştır');await click(trial,'Deney sonucunu kaydet');
   }
   await trial.locator('.stageHistory').waitFor();
   assert.ok(await p.evaluate(async forecast=>{
    const data=JSON.parse(localStorage.getItem('chemlab.factory.v1')),pw='synthetic-demo-only';
    const b=await ChemProjects.encryptBook(data,pw),x=await ChemProjects.decryptBook(b,pw);
    const book=PilotReview.records(x),row=book.rows[0];
    if(!row.stagePlan||row.stagePlan.review.stage!=='process'||row.stagePlan.passage.key!=='L1:3'||row.kg!==250||
      (forecast&&row.stagePlan.id!==book.forecasts[0].stagePlan.id)||new TextDecoder().decode(b).includes('DEMO-01'))return false;
    row.stagePlan.passage.text='edited';
    try{PilotReview.records(x);return false}catch{return true}
   },width===320));
   await c.setOffline(false);await p.reload();
   const memory=p.locator('#trialMemory');
   await memory.waitFor({state:'attached'});
   await p.locator('[data-rd-go=kayit]').click();if(!await memory.evaluate(n=>n.open))await memory.locator('summary').first().click();
   await c.setOffline(true);
   const history=memory.locator('.stageHistory');
   await history.locator('summary').first().click();
   const search=history.getByRole('searchbox');
   await search.fill('no-match');assert.equal(await history.locator('.stageReading').count(),0);
   await search.fill('DEMO');await history.locator('.stageReading > summary').click();
   await history.locator('.claimPassage > summary').click();
   assert.equal(await history.locator('a').first().getAttribute('href'),'https://example.org/s');
   assert.match(await history.innerText(),width===320?/Açık sapma/:/İçinde/);await fit();
   if(!mobile&&width===390&&guide)await history.screenshot({path:'../../outputs/stage-v172.png'});
   await p.locator('[data-rd-go=pilot]').evaluate(n=>n.click());
   if(width===390){
    const again=out.locator('[data-trial][data-pilot-position="'+position+'"]').first();
    await again.locator('summary').first().click();
    const local=again.locator('.stageHistory');
    await local.locator('summary').first().click();
    await local.locator('.stageReading > summary').click();
    await click(local,'Aynı planla yeni numune');
    assert.equal(await again.getByLabel('Deney özelliği').inputValue(),'ph');
    assert.equal(await again.getByLabel('Ölçülen sonuç',{exact:true}).inputValue(),'');
    assert.equal(await again.getByLabel('Deney alt sınırı',{exact:true}).inputValue(),'');
    await fill(again,{'Yöntem kodu':'SYN-M','Deney numunesi':'DEMO-02','Deneyi yapan':'LAB','Lot rumuzu (isteğe bağlı)':'L01',
     'Deney alt sınırı':'3,3','Deney üst sınırı':'3,5','Ölçülen sonuç':'3,5','Belirsizlik ±':'0,05'});
    await click(again,'Aralıkları karşılaştır');await click(again,'Deney sonucunu kaydet');
    await local.getByText(/2 ilk ölçüm/).waitFor();
    assert.match(await local.innerText(),/Sınırda 1/);
    const key='chemlab_active_rd_v2';
    const change=await p.evaluate(k=>{
     const raw=localStorage.getItem(k),data=JSON.parse(raw);
     data.data.report.formulations[data.data.selectedRecipe].rows[0].pct+=1;
     localStorage.setItem(k,JSON.stringify(data));return raw;
    },key);
    await fill(again,{'Deney numunesi':'DEMO-03','Ölçülen sonuç':'3,3'});
    await click(again,'Aralıkları karşılaştır');
    await again.getByText(/Pilot içerikleri değişti/).waitFor();
    assert.ok(await again.getByRole('button',{name:'Deney sonucunu kaydet'}).isDisabled());
    await p.evaluate(([k,v])=>localStorage.setItem(k,v),[key,change]);
   }
   await click(out,'Teknik ayrıntılar');await click(out,'3. Proses');
   if(width===320){
    const selected=await p.evaluate(()=>JSON.parse(localStorage.getItem('chemlab_active_rd_v2')).data.selectedRecipe);
    assert.notEqual(selected,position);assert.equal(await box.locator('.stageHistory').count(),0);
   }else await box.locator('.stageHistory').waitFor();
   await click(out,'4. Kontrol');assert.equal(await box.locator('.stageHistory').count(),0);
   assert.equal(app.calls.length,5);assert.equal(bodies.length,3);
  }
  assert.deepEqual(errors,[]);await fit();
  console.log(width+' px · '+(personal?'personal':'api')+' · seven stages, offline, scope, privacy, '+app.calls.length+' simulated calls, '+(invalidate?'stale refusal':'transfer, saved evidence, forecast or direct result, CLPF and offline recall'));
 }finally{await browser?.close();await app.stop()}
}
if(process.argv[2])run(Number(process.argv[2])).catch(e=>{console.error(e.name,e.stack?.split('\n').filter(s=>s.includes('browser-stage-coach.cjs')).join(' '));process.exitCode=1});
else for(const width of [320,390,1440]){
 const child=require('node:child_process').spawnSync(process.execPath,[__filename,String(width)],{stdio:'inherit',windowsHide:true});
 if(child.status!==0){process.exitCode=1;break}
}
