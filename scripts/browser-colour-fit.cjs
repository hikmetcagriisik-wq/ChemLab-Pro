'use strict';
// Only test doubles for OpenAI and research on localhost. The public URL accepts GETs only.
const {chromium}=require('playwright-core'),express=require('express');
const {once}=require('node:events'),assert=require('node:assert/strict');
const live=process.argv.includes('--live');
const app=express();app.use(express.json());app.use(express.static('public'));
app.get('/api/health',(_q,r)=>r.json({ok:true,providers:{openai:true},openaiOnly:true,aiConfigured:true,authRequired:true,factoryResearch:true,specialistAgents:true,specialistPlan:true}));
let request=null;
app.post('/api/colour-advisor',(q,r)=>{
 request=q.body;
 setTimeout(()=>r.json({provider:'OpenAI',ok:true,model:'synthetic',usage:{input:12,output:3},advice:['Sentetik test yanıtı']}),200);
});
(async()=>{
 const server=app.listen(0,'127.0.0.1');await once(server,'listening');
 const base=live?'https://chemlab-pro-zhxr.onrender.com':'http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH});
 try{
  for(const width of [320,390,1440]){
   const context=await browser.newContext({serviceWorkers:'block',viewport:{width,height:900}});
   const p=await context.newPage(),errors=[],posts=[];
   const click=(name,scope=p)=>scope.getByRole('button',{name,exact:true}).first().click();
   const fits=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'overflow '+width);
   p.on('pageerror',e=>errors.push(e.message));
   p.setDefaultTimeout(12000);
   p.on('dialog',d=>d.accept());
   await p.route('**/*',r=>{
    const q=r.request();if(new URL(q.url()).origin!==base)return r.abort();
    if(q.method()!=='GET'){posts.push(q.method());if(live||!q.url().endsWith('/api/colour-advisor'))return r.abort()}
    return r.continue();
   });
   if(!live)await p.addInitScript(()=>sessionStorage.setItem('chemlab_access_token','synthetic-session'));
   await p.goto(base+'/#pilot');await p.locator('#rdComposer').waitFor();
   await p.locator('[data-rd-go=araclar]').click();await p.locator('#rdView-araclar .rdSecondaryActions>summary').click();await click('Renk eşitle');
   const box=p.locator('#rdView-araclar .colourAdvisor'),fit=box.locator('.fitLab');
   const label=(root,name)=>root.getByLabel(name,{exact:true});
   const fill=async(root,pairs)=>{for(const [k,v] of Object.entries(pairs))await label(root,k).fill(String(v))};
   const enter=async(root,prefix,vals)=>fill(root,Object.fromEntries(['L','a','b'].map((x,i)=>[prefix+' '+x,vals[i]])));
   const open=async(root,heading)=>root.locator('summary').filter({hasText:heading}).first().click();
   await box.locator('select').first().selectOption('hunter');
   await enter(box,'Referans',['51,11','2,13','3,27']);await enter(box,'Numune',[50,0,0]);
   await box.getByLabel(/Aynı ölçüm yöntemi/).check();
   await open(box,'Pigment gramını');
   if(width===320)await context.setOffline(true);
   await fill(fit,{'Mevcut uyumlu baz / taşıyıcı (g)':14});
   for(const [i,k] of ['A','B','C'].entries()){
    const trial=fit.locator('details').filter({hasText:'Deneme '+k}).first();
    if(i)await open(fit,'Deneme '+k);
    await fill(trial,{'Girdi adı':'Sentetik '+k,'Başlangıç g':i+1,'Denemedeki fark g (+ / −)':[1,'−1','0,5'][i]});
    await enter(trial,'Ölçülen',[[50,10,0],[50,0,10],[60,0,0]][i]);
   }
   await fits();
   const run=()=>click('Referansa en yakın gramı hesapla',fit);
   await fit.getByLabel(/Son kütle/).check();await run();
   await fit.locator('[data-fit-state=unchecked]').waitFor();
   assert.equal(await fit.getByText('Deneme föyünü indir').count(),0);
   await open(fit,'Ayrı kontrol numunesiyle');
   await fill(fit,{'Tahmin hatası sınırı':'0,25'});
   await enter(fit,'Kontrol',[52.5,2.5,3]);
   await fit.getByLabel(/kontrol tartımını ayrı/).check();await run();
   await fit.locator('[data-fit-state=outside]').waitFor();
   assert.equal(await fit.getByText(/En yakın pilot/).count(),0);
   await fill(fit,{'Kontrol b':'2,5'});await fit.getByLabel(/kontrol tartımını ayrı/).check();await run();
   const card=fit.locator('[data-fit-state=within]');
   await card.waitFor();await fits();
   const palette=()=>card.locator('p').first().evaluate(n=>[getComputedStyle(n).color,getComputedStyle(n.parentElement).backgroundColor]);
   assert.deepEqual(await palette(),['rgb(23, 52, 74)','rgb(241, 247, 248)']);
   await p.evaluate(()=>document.getElementById('rdTheme').click());
   assert.deepEqual(await palette(),['rgb(229, 244, 243)','rgb(27, 53, 73)']);
   await p.evaluate(()=>document.getElementById('rdTheme').click());
   const result=await card.innerText();
   for(const str of ['1,213','1,673','3,0555','14,0585'])assert.ok(result.includes(str));
   if(!live&&process.env.CHEMLAB_GUIDE==='1')await card.screenshot({path:'../../outputs/colour-fit-'+width+'.png'});
   await open(card,'Yeni pilotun gerçek');
   await enter(card,'Yeni pilot',[51.11,2.13,3.27]);
   await card.getByLabel(/Önerilen tartım/).check();await click('Pilot ölçümünü değerlendir',card);
   await card.getByText(/Hedefe yaklaştı/).waitFor();await fits();
   const [dl]=await Promise.all([p.waitForEvent('download'),click('Deneme föyünü indir',card)]);
   const file=await require('node:fs/promises').readFile(await dl.path(),'utf8');
   assert.match(file,/Hedefe yaklaştı/);assert.doesNotMatch(file,/synthetic-session/);
   await context.setOffline(false);
   if(!live){
    const ai=()=>click('AI ile ayrıntılı yorum · 1 istek',box);
    await box.locator('textarea').fill('PRIVATE kaç gram?');await ai();
    await box.getByText('Sentetik test yanıtı').waitFor();assert.equal(request.calibration,'within');
    assert.doesNotMatch(JSON.stringify(request),/PRIVATE|Sentetik|51.11/);
    await ai();
    await p.evaluate(()=>sessionStorage.setItem('chemlab_access_token','second'));
    await box.getByText(/Eski yanıt kullanılmadı/).waitFor();assert.equal(await box.getByText('Sentetik test yanıtı').count(),1);
    assert.equal(posts.length,2);
   }
   await fill(box,{'Numune a':.02});
   assert.equal(await fit.locator('[data-fit-state]').count(),0);
   assert.equal(await label(fit,'Kontrol b').inputValue(),'');
   assert.equal(await label(fit,'Ölçülen L').first().inputValue(),'');
   await box.locator('select').first().selectOption('net');assert.ok(await fit.isHidden());
   await open(box,'Renk danışmanı');await p.locator('[data-rd-go=pilot]').evaluate(n=>n.click());
   await p.locator('#universalBrief').fill('Berrak mor içecek pH 3,4, 85 °C, 30 sn, 250 kg');
   await click('Çevrimdışı pilot oluştur');
   const out=p.locator('#expertProjectOut');
   await click('Teknik ayrıntılar',out);
   await click('Seç ve renk tonu ayarla',out);
   const lab=out.locator('.colourAdvisor:visible').first(),local=lab.locator('.fitLab');
   await lab.locator('select').first().selectOption('cie');
   await enter(lab,'Referans',[50,1,0]);await enter(lab,'Numune',[50,0,0]);
   await lab.getByLabel(/Aynı ölçüm yöntemi/).check();
   await open(lab,'Pigment gramını');await open(local,'Seçili pilotun');
   await fill(local,{'Numune toplamı (g)':100});
   const selections=local.locator('select');
   await selections.nth(0).selectOption('r0');await selections.nth(3).selectOption('r0');
   await click('Tartımları yükle',local);await local.getByText(/Farklı renk ve dengeleme/).waitFor();
   await selections.nth(3).selectOption('r1');await click('Tartımları yükle',local);
   await local.getByText(/Asıl reçete korunuyor/).waitFor();
   assert.equal(await label(local,'Başlangıç g').first().isEditable(),false);
   const firstTrial=local.locator('details').filter({hasText:'Deneme A'}).first();
   await fill(firstTrial,{'Denemedeki fark g (+ / −)':'0,00001'});
   await enter(firstTrial,'Ölçülen',[50,2,0]);
   await local.getByLabel(/Son kütle/).check();
   await click('Referansa en yakın gramı hesapla',local);
   await open(local,'Tam numune');
   await local.getByText(/Tam numune · 100 g/).waitFor();
   await fits();await fill(local,{'Numune toplamı (g)':200});
   assert.equal(await local.locator('[data-fit-state]').count(),0);
   assert.equal(await label(local,'Başlangıç g').first().inputValue(),'');
   if(live)assert.deepEqual(posts,[]);
   assert.deepEqual(errors,[]);await context.close();
   console.log(width,'px · üç renk, kontrol, pilot, dosya, geçersizleştirme ve reçete bağlantısı geçti.');
  }
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});
