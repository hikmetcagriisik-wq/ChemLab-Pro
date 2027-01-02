'use strict';
// Customer requests from every product family: every alternative and every foldout is opened, nothing may be empty or throw. The free design desk may open, no model is called.
const assert=require('node:assert/strict'),{once}=require('node:events'),{chromium}=require('playwright-core');
const ASKS=['Jelibon için 9 CU siyah havuç WS renklendirici','Gofret kreması için %5 paprika OS renklendirici','Meyveli yoğurt için doğal yeşil WS renklendirici','Toz içecek için siyah havuç tozu, sprey kurutma','Cips için acılı taco çeşnisi','Ayçekirdeği kaplama sosu tozu','Jelibon için karnauba ve MCT yağlı parlatıcı','Gazoz için limonlu nane aroması','Toz içecek için vişne tozu, sprey kurutma','Biber konsantresi ile tuzlu biber püresi','100 kg gardenya kolon ekstraksiyonu','100 kg spirulina kolon ekstraksiyonu'];
(async()=>{
 const srv=require('../server').app.listen(0,'127.0.0.1');await once(srv,'listening');const base='http://127.0.0.1:'+srv.address().port,browser=await chromium.launch({executablePath:process.env.BROWSER_PATH});
 try{
  const queue=[...ASKS],work=async()=>{
   const c=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'}),errors=[],posts=[];
   await c.route('**/*',r=>{const q=r.request(),u=new URL(q.url());if(u.origin!==base)return r.abort();if(q.method()!=='GET'&&u.pathname!=='/api/mentor/desk')posts.push(u.pathname);if(u.pathname==='/api/mentor/status')return r.fulfill({json:{ok:true,openai:false,claude:false,models:{}}});return r.continue()});
   const p=await c.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>errors.push(e.message));await p.goto(base,{waitUntil:'domcontentloaded'});await p.locator('#deskAsk').waitFor();
   const main=p.locator('#deskMain'),unfold=()=>p.evaluate(async()=>{for(let i=0;i<6;i++){const closed=[...document.querySelectorAll('#desk details:not([open])')].filter(d=>!d.closest('.deskAsk'));if(!closed.length)break;for(const d of closed)d.open=true;await new Promise(r=>setTimeout(r,25))}const text=document.querySelector('#desk').textContent;return {junk:text.match(/.{0,40}(?:undefined|NaN|\[object|Infinity).{0,30}/)?.[0]||'',wide:document.documentElement.scrollWidth,folds:document.querySelectorAll('#deskMain details').length}});
   while(queue.length){
    const ask=queue.shift();await p.locator('#deskAsk').fill(ask);await p.locator('.deskGo').first().click();await main.getByRole('heading',{name:/^Önerim: /}).waitFor();
    const first=(await main.getByRole('heading',{name:/^Önerim: /}).innerText()).slice(8),others=await p.locator('#desk .deskAlts button:visible span').allInnerTexts();assert.ok(others.length>=2,ask);
    for(const title of [first,...others]){
     const at=ask+' · '+title;if(title!==first){await p.locator('#desk .deskAlts button:visible').filter({has:p.getByText(title,{exact:true})}).first().click();await main.getByRole('heading',{name:'Önerim: '+title,exact:true}).waitFor()}
     const x=await unfold();assert.equal(x.junk,'',at);assert.ok(x.wide<=390,at);assert.ok(x.folds>=2,at);assert.deepEqual(errors,[],at);
    }
   }
   // The person's own raw material changes the recipe.
   await p.locator('#deskAsk').fill(ASKS[0]);await p.locator('.deskGo').first().click();await main.getByRole('heading',{name:/^Önerim: /}).waitFor();await p.waitForTimeout(60);await unfold();
   const dye=()=>main.locator('.deskRecipe tbody tr td:nth-child(2)').first().innerText(),old=await dye();
   const own=p.locator('#powerOwn');await own.fill(String(Number((await own.inputValue()).replace('.','').replace(',','.'))*1.25).replace('.',','));await p.getByRole('button',{name:'Yeniden hesapla',exact:true}).click();await main.getByText('Reçete, doz ve kontrol tarifi yeniden hesaplandı.').waitFor();assert.notEqual(await dye(),old);
   assert.deepEqual(errors,[]);assert.deepEqual(posts,[]);await c.close();
  };
  await Promise.all([work(),work()]);console.log('katalog ok');
 }finally{await browser.close();srv.close()}
 process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
