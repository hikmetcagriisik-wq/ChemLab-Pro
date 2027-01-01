'use strict';
// Only test doubles for OpenAI and research on localhost. The public URL accepts GETs only.
const {chromium}=require('playwright-core'),express=require('express');
const {once}=require('node:events'),assert=require('node:assert/strict');
const live=process.argv.includes('--live');
const app=express();app.use(express.json());app.use(express.static('public'));
app.get('/api/health',(_q,r)=>r.json({ok:true,providers:{openai:true},openaiOnly:true,aiConfigured:true,authRequired:true,factoryResearch:true,specialistAgents:true,specialistPlan:true}));
let calls=0,conflict=false,missing=false;
process.env.CHEMLAB_FACTORY_RD=process.env.CHEMLAB_SPECIALIST_AGENTS='true';
process.env.CHEMLAB_OPENAI_WEB_RESEARCH='false';
require('../expert-connectors').collectConnectors=async()=>{};
require('../expert').mount(app,{
 status:()=>({openai:true}),admit:()=>true,reserveProvider:()=>{},
 auth:(q,r,next)=>q.get('Authorization')==='Bearer synthetic-session'?next():r.sendStatus(401),limit:(_q,_r,n)=>n(),
 research:async()=>({sources:[{id:'L1',liveStatus:'retrieved',title:'Sentetik dayanak',excerpt:'Sentetik veri',url:'https://example.org/study'}]}),
 openai:async(_,json)=>{
  calls++;const input=JSON.parse(json);assert.doesNotMatch(json,/PRIVATE|NUM-0|SYN-LOT|synthetic-session/);
  const result=input.roles?{reviews:input.roles.map(({role})=>({
   role,disposition:'test',...require('./peer-fixture.cjs')(input,role),tests:['Referansla kıyasla'],limitations:'Doğrulama gerekli.',sourceIds:['L1'],
   ranges:role==='process'||role==='quality'?[{metric:'ph',stage:'application',unit:'pH',kind:'boundary',low:role==='process'&&conflict?5:3,high:role==='process'&&conflict?6:4}]:[]
  }))}:{answer:'Sentetik değerlendirme',ideas:[
   {id:'P1',decision:'test',why:'Suda dağılımı kıyasla.',risk:'Ton değişimi',trial:'Isıl işlemden önce ve sonra ölç.',sourceIds:['L1']},
   {id:'P2',decision:'exclude',why:'Ek kanıt gerekli.',risk:'Bulanıklık',trial:'Berraklığı kaydet.',sourceIds:[]}
  ]};
  if(missing&&result.reviews?.[0].role==='coordinator')result.reviews[0].checks.pop();
  return {answer:JSON.stringify(result),model:'synthetic-only',usage:{input:11,output:4}};
 }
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
   p.on('pageerror',e=>errors.push(e.message));let deny=!live&&width===320;const plans=[];
   p.on('dialog',d=>{
    if(d.message().includes('model çağrısı')){
     plans.push(d.message());
     if(deny){deny=false;return d.dismiss()}
    }
    return d.accept();
   });
   p.setDefaultTimeout(11000);
   await p.route('**/*',r=>{
    const q=r.request();if(new URL(q.url()).origin!==base)return r.abort();
    if(q.method()!=='GET'){posts.push(q.method());if(live)return r.abort()}
    return r.continue();
   });
   if(!live)await p.addInitScript(()=>sessionStorage.setItem('chemlab_access_token','synthetic-session'));
   await p.goto(base+'/#pilot');await p.locator('#rdComposer').waitFor();
   const brief=p.locator('#universalBrief'),out=p.locator('#expertProjectOut');
   await click('Fikir geliştir');
   const question='Berrak mor içecek pH 3,4, 85 °C, 30 sn, 250 kg';
   await brief.fill((live?'':'PRIVATE ')+question);
   const n=calls;
   if(!live){
    if(deny){
     await click('OpenAI ile fikir geliştir');
     await p.waitForFunction(()=>!document.querySelector('#universalBrief').disabled);
     assert.equal(calls,n);assert.equal(plans.length,1);
     assert.doesNotMatch(plans[0],/PRIVATE/);assert.match(plans[0],/En fazla 5 model çağrısı/);assert.match(plans[0],/250 kg parti/);
    }
    await click('OpenAI ile fikir geliştir');
    const cards=out.locator('.rdProposalCards');
    await cards.waitFor();await fits();assert.equal(calls,n+5);
    const peer=out.locator('.rdPeer').first();
    await peer.evaluate(n=>{for(let t=n;t;t=t.parentElement)if(t.tagName==='DETAILS')t.open=true});
    const assigned=require('../expert-specialists').selectRoles(require('../expert').prepare({question,consult:true,aim:'idea'})).length-2;
    assert.ok(assigned>6);assert.ok((await peer.innerText()).includes(assigned+'/'+assigned+' eşleşme'));
    assert.equal(await peer.locator('details').count(),assigned);
    await peer.locator('details summary').first().click();await fits();
    assert.match(await peer.innerText(),/Denetçi[\s\S]+Koordinatör/);
    if(process.env.CHEMLAB_PEER_GUIDE==='1')await peer.screenshot({path:'../../outputs/peer-'+width+'.png'});
    assert.equal(await cards.locator('h4').first().evaluate(n=>getComputedStyle(n).color),'rgb(23, 52, 74)');
    assert.equal(await cards.getByRole('button').count(),1);
    assert.equal(await cards.getByRole('link').count(),1);
    if(process.env.CHEMLAB_GUIDE==='1')await cards.screenshot({path:'../../outputs/proposals-'+width+'.png'});
    if(width===320){
     await brief.fill('Ketçap');await click('Fikri yerel pilota aktar');
     await out.getByText(/Eski fikir/).waitFor();assert.equal(calls,n+5);
     await brief.fill(question);await click('OpenAI ile fikir geliştir');await out.getByText(/Eski fikir/).waitFor({state:'detached'});
    }
    await click('Fikri yerel pilota aktar');
    await out.locator('.rdIdeaLink').first().waitFor();assert.equal(calls,n+(width===320?10:5));
   }else{
    await click('Yerel fikirleri incele');await click('Pilot 1 taslağını aç');
   }
   const trial=out.locator('[data-trial]').first();await trial.locator('summary').first().click();
   const picker=trial.locator('.rdTrialPicker');
   if(!live){
    await picker.locator('summary').click();await fits();
    assert.ok(plans[0].includes('teknik rolün ilk bulgusu'));
    await picker.getByLabel('Öneriyi incele').selectOption({label:'Kalite kontrol · Koordinatör'});
    await click('Deney planına aktar',picker);
    assert.match(await trial.getByLabel('Deney planı',{exact:true}).inputValue(),/^Kalite kontrol · Koordinatör/);
    assert.equal(await picker.locator('div strong').first().evaluate(n=>getComputedStyle(n).color),'rgb(18, 84, 79)');
    if(width===390&&process.env.CHEMLAB_REVIEW_GUIDE==='1')await picker.screenshot({path:'../../outputs/review-v165.png'});
   }
   const target=await p.evaluate(()=>JSON.parse(localStorage.getItem('chemlab_active_rd_v2')).data.brief.known);
   assert.deepEqual([target.ph,target.temp,target.seconds,target.batchKg],[3.4,85,30,250]);
   await trial.getByLabel('Deney özelliği').selectOption('ph');
   for(const [label,value] of Object.entries({'Yöntem kodu':'P-01','Deney numunesi':'NUM-01','Deneyi yapan':'QC','Deney alt sınırı':'3,3','Deney üst sınırı':'3,5','Ölçülen sonuç':'3,4','Belirsizlik ±':'0,2'})){
    await trial.getByLabel(label,{exact:true}).fill(value);
   }
   if(!live){
    await picker.getByLabel('Öneriyi incele').selectOption({index:0});
    await click('Deney planına aktar',picker);
    await picker.getByText(/Açık ölçüm alanları korunuyor/).waitFor();
    assert.match(await trial.getByLabel('Deney planı',{exact:true}).inputValue(),/^Kalite kontrol · Koordinatör/);
   }
   await click('Aralıkları karşılaştır',trial);
   await trial.getByText(/Sınırla örtüşüyor/).waitFor();
   await trial.getByLabel('Belirsizlik ±').fill('0,05');
   assert.equal(await trial.getByRole('button',{name:'Deney sonucunu kaydet'}).isDisabled(),true);
   await click('Aralıkları karşılaştır',trial);await trial.getByText(/Aralığın içinde/).waitFor();await fits();
   if(!live&&process.env.CHEMLAB_GUIDE==='1')await trial.screenshot({path:'../../outputs/measurement-'+width+'.png'});
   await click('Deney sonucunu kaydet',trial);await trial.getByText(/bu cihazda kaydedildi/).waitFor();
   const result=await p.evaluate(()=>JSON.parse(localStorage.getItem('chemlab.factory.v1')).trials[0]);
   if(!live)assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('chemlab_active_rd_v2')).data.report.formulations.length),1);
   assert.equal(result.kg,250);assert.equal(result.state,'inside');assert.equal(result.mode,live?'local':'idea');
   await p.reload();await p.locator('#expertProjectOut').getByText(/Deney sonucu ve performans · 1/).first().waitFor();
   if(!live){
    assert.match(result.test,/^Kalite kontrol · Koordinatör/);
    const saved=out.locator('[data-trial]').first();
    await saved.locator('summary').first().click();
    const reopened=saved.locator('.rdTrialPicker');
    await reopened.locator('summary').click();
    await reopened.getByLabel('Öneriyi incele').selectOption({label:'Kalite kontrol · Koordinatör · 1 kayıt'});
    assert.match(await reopened.innerText(),/NUM-01/);await fits();
    await saved.locator('summary').first().click();
   }
   if(!live&&width===1440){
    const review=out.locator('[data-trial]').first();await review.locator('summary').first().click();
    await review.getByLabel('Deney özelliği').selectOption('ph');
    for(const [label,v] of Object.entries({'Yöntem kodu':'P-01','Deney numunesi':'NUM-02','Deneyi yapan':'QC','Lot rumuzu (isteğe bağlı)':'SYN-LOT','Deney alt sınırı':'3,3','Deney üst sınırı':'3,5','Ölçülen sonuç':'3,8','Belirsizlik ±':'0,05'}))await review.getByLabel(label,{exact:true}).fill(v);
    await click('Aralıkları karşılaştır',review);await click('Deney sonucunu kaydet',review);
    await review.getByText(/bu cihazda kaydedildi/).waitFor();
    await p.locator('#rdEditRequest').click();await click('Fikir geliştir');await brief.fill(question);
    await click('OpenAI ile fikir geliştir');await out.getByText(/deney geçmişi değişti/i).first().waitFor();
    assert.equal(await out.getByRole('button',{name:'Fikri yerel pilota aktar'}).count(),0);
   }
   if(!live&&width===390){
    await p.locator('#rdEditRequest').click();await click('Ürün tasarla');await brief.fill(question);conflict=true;
    const k=calls;await click('AI ile 100 kg reçete oluştur');
    await out.getByText(/ortak aralık yok/).first().waitFor();await fits();
    assert.equal(calls,k+4);assert.equal(await out.locator('[data-trial]').count(),0);
    if(process.env.CHEMLAB_GUIDE==='1')await out.locator('.rdDecision').first().screenshot({path:'../../outputs/conflict-390.png'});
    conflict=false;
    // A held report leaves the editor open to correct the request.
    await p.locator('#rdComposer').waitFor({state:'visible'});
    await click('Fikir geliştir');await brief.fill(question);
    missing=true;const prior=calls;
    await click('OpenAI ile fikir geliştir');
    await out.getByText(/Pilot aktarımı kapalı/).first().waitFor();
    assert.equal(calls,prior+4);
    assert.equal(await out.locator('.rdIdeaItem').count(),0);
    missing=false;
   }
   if(live)assert.deepEqual(posts,[]);
   assert.deepEqual(errors,[]);await context.close();
   console.log(width,'px ·',live?'Yerel motor':'Sentetik OpenAI','· hedef, pilot, belirsizlik ve kayıt geçti.');
  }
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});
