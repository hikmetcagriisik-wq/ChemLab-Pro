'use strict';
// Static release pages only in --live. All API traffic goes to an isolated synthetic server.
const assert=require('node:assert/strict'),{once}=require('node:events'),{chromium}=require('playwright-core');
const live=process.argv.includes('--live');
Object.assign(process.env,{CHEMLAB_ACCESS_TOKEN:'synthetic-session',CHEMLAB_OPENAI_ENABLED:'true',
 OPENAI_API_KEY:'synthetic-api',OPENAI_MODEL:'synthetic-model',CHEMLAB_GEMINI_ENABLED:'false',CHEMLAB_SPECIALIST_AGENTS:'true',
 AI_STRATEGY:'openai',CHEMLAB_MULTI_INSTANCE:'false',CHEMLAB_FACTORY_RD:'true',CHEMLAB_OPENAI_USE_PROVIDER_QUOTA:'true'});
delete process.env.CHEMLAB_JOB_DIRECTORY;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH});
 const saved=global.fetch;
 try{
  for(const width of [320,390,1440]){
   const ctx=await browser.newContext({serviceWorkers:'block',viewport:{width,height:920}});
   let reads=0,calls=0,accept=false,dialogs=0;
   global.fetch=async(url,opt)=>{
    if(url==='https://api.openai.com/v1/models/synthetic-model'){reads++;return Response.json({id:'synthetic-model',object:'model'})}
    assert.equal(url,'https://api.openai.com/v1/responses');
    calls++;
    if(calls===1)return Response.json({error:{code:'api_key_spend_limit_exceeded',message:'SECRET'}},{status:429});
    assert.doesNotMatch(opt.body,/PRIVATE|SYN-LOT/);
    assert.equal(JSON.parse(opt.body).max_output_tokens,512);
    return Response.json({status:'completed',output_text:'{"kg":10.526}',usage:{input_tokens:11,output_tokens:6}});
   };
   delete require.cache[require.resolve('../server')];
   const api=require('../server');
   await assert.rejects(api.callCompatibleProvider('openai','test','test'),{status:429});
   const server=api.app.listen(0,'127.0.0.1');await once(server,'listening');
   const local='http://127.0.0.1:'+server.address().port;
   const base=live?'https://chemlab-pro-zhxr.onrender.com':local;
   try{
    const p=await ctx.newPage(),errors=[],posts=[];
    p.on('pageerror',e=>errors.push(e.name));
    p.on('dialog',d=>{dialogs++;assert.match(d.message(),/API kredisi/);return accept?d.accept():d.dismiss()});
    await p.route('**/*',async r=>{
     const q=r.request(),u=new URL(q.url());
     if(u.origin!==base)return r.abort();
     if(u.pathname.startsWith('/api/')){
      if(q.method()==='POST')posts.push(u.pathname);
      return r.fulfill({response:await r.fetch({url:local+u.pathname+u.search,maxRedirects:0})});
     }
     if(q.method()!=='GET'||u.search||q.headers().authorization)return r.abort();
     return r.continue();
    });
    await p.addInitScript(()=>sessionStorage.setItem('chemlab_access_token','synthetic-session'));
    p.setDefaultTimeout(live?45000:16000);
    await p.goto(base+'/#pilot');await p.waitForFunction(()=>window.ChemLabAIPaused===true);
    const box=p.locator('#studioAccess'),out=p.locator('#expertProjectOut');
    const click=async(name,where=p)=>where.getByRole('button',{name,exact:true}).first().click();
    const fits=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+2));
    const work=p.locator('#workAccess');
    await work.locator('summary').click();
    await work.locator('.workStop').waitFor();
    assert.match(await work.innerText(),/Sunucu · OpenAI API/);
    assert.equal(await work.locator('[data-capacity=blocked]').count(),3);
    assert.equal(await work.getByText('Plan modelini doğrula').isVisible(),false);
    await click('Fikir geliştir');
    await p.locator('#universalBrief').fill('PRIVATE Berrak mor içecek pH 3,4, 85 °C, 30 sn, 250 kg');
    await click('OpenAI ile fikir geliştir');
    await click('Duruş nedenini incele',out);
    assert.equal(reads,0);assert.equal(calls,1);
    await click('Model erişimini kontrol et',box);
    await box.getByText(/aylık harcama sınırı/).waitFor();
    assert.equal(reads,1);assert.equal(calls,1);await fits();
    assert.doesNotMatch(await box.innerText(),/SECRET|synthetic-api|synthetic-session/);
    const colour=()=>box.locator('strong').first().evaluate(el=>getComputedStyle(el).color);
    assert.equal(await colour(),'rgb(112, 54, 0)');
    await p.locator('#rdTheme').evaluate(n=>n.click());
    assert.equal(await colour(),'rgb(255, 218, 150)');await fits();
    await p.locator('#rdTheme').evaluate(n=>n.click());
    if(!live&&process.env.CHEMLAB_PEER_GUIDE==='1')await box.screenshot({path:'../../outputs/access-'+width+'.png'});
    const action='Tek yanıtı doğrula · API kullanır';
    await click(action,box);
    assert.equal(calls,1);assert.equal(dialogs,1);
    if(width===320){
     await click('Çevrimdışı pilotu aç',out);
     await out.getByRole('button',{name:'Pilot 1 taslağını aç'}).first().waitFor();
     assert.equal(calls,1);
    }
    if(width===390){
     await p.evaluate(()=>sessionStorage.setItem('chemlab_access_token','other'));
     await click(action,box);
     await box.getByText(/Kontrol izni eskidi/).waitFor();
     assert.equal(calls,1);
     await p.evaluate(()=>sessionStorage.setItem('chemlab_access_token','synthetic-session'));
     await click('Model erişimini kontrol et',box);
    }
    accept=true;
    await click(action,box);
    await box.getByText(/Tek yanıt doğrulandı/).waitFor();
    assert.match(await box.innerText(),/girdi 11 · çıktı 6/);
    await click('Kullanımı yenile',work);
    await work.locator('.workHeading').waitFor();
    assert.equal(await work.locator('[data-capacity=blocked]').count(),0);
    assert.match(await work.innerText(),/Son model yanıtı tamamlandı/);
    assert.equal(calls,2);assert.equal(dialogs,2);await fits();
    assert.equal(await p.evaluate(()=>window.ChemLabAIPaused),false);
    assert.equal(posts.filter(x=>x==='/api/openai/check-response').length,1);
    assert.equal(posts.filter(x=>x.startsWith('/api/expert')).length,0);
    assert.deepEqual(errors,[]);
    console.log(width+' px · synthetic spend stop, catalogue, consent, bounded response, no job replay OK');
   }finally{await ctx.close();server.close();server.closeAllConnections()}
  }
 }finally{global.fetch=saved;await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
