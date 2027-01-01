'use strict';
// Read only static assets and public capability flags. Synthetic offline pilot.
const {chromium,webkit}=require('playwright-core'),assert=require('node:assert/strict'),{once}=require('node:events');
const live=process.argv.includes('--live'),mobile=process.env.CHEMLAB_TEST_WEBKIT==='1';
async function contrast(p){
 return p.evaluate(()=>{
  const keys=['.rdFocusLine>strong','.expertSelected>strong','.rdCoach>div:first-child>strong','.rdExclusions>strong'];
  const rgb=s=>s.match(/[0-9.]+/g).map(Number);
  function luminance(list){
   return list.slice(0,3).reduce((sum,c,i)=>{
    const x=c/255;
    return sum+[.2126,.7152,.0722][i]*(x<=.04045?x/12.92:Math.pow((x+.055)/1.055,2.4));
   },0);
  }
  return keys.map(selector=>{
   const el=document.querySelector('#expertProjectOut '+selector);
   if(!el?.getClientRects().length)return null;
   let bg=[255,255,255],layers=[];
   for(let node=el;node;node=node.parentElement)layers.push(rgb(getComputedStyle(node).backgroundColor));
   for(const [r,g,b,a=1] of layers.reverse())bg=[r,g,b].map((x,i)=>x*a+bg[i]*(1-a));
   const fg=rgb(getComputedStyle(el).color),alpha=fg[3]??1;
   const high=luminance(fg.slice(0,3).map((x,i)=>x*alpha+bg[i]*(1-alpha))),low=luminance(bg);
   return (Math.max(high,low)+.05)/(Math.min(high,low)+.05);
  });
 });
}
async function run(){
 const srv=live?null:require('../server').app.listen(0,'127.0.0.1');
 if(srv)await once(srv,'listening');
 const base=live?'https://chemlab-pro-zhxr.onrender.com':'http://127.0.0.1:'+srv.address().port;
 let browser;
 try{
  browser=mobile?await webkit.launch():await chromium.launch({executablePath:process.env.BROWSER_PATH});
  for(const width of [320,390,1440]){
   const ctx=await browser.newContext({serviceWorkers:'block',viewport:{width,height:910},isMobile:mobile,hasTouch:mobile});
   const p=await ctx.newPage(),errors=[];
   p.on('pageerror',e=>errors.push(e.name));
   p.setDefaultTimeout(45000);
   await p.route('**/*',r=>{
    const q=r.request(),u=new URL(q.url());
    if(u.origin!==base)return r.abort();
    if(q.method()!=='GET'||q.headers().authorization||u.pathname.startsWith('/api/')&&!['/api/health','/api/personal','/api/mentor/status'].includes(u.pathname)){
     errors.push('restricted');return r.abort();
    }
    return r.continue();
   });
   await p.goto(base+'/#pilot',{waitUntil:'domcontentloaded'});
   const w=p.locator('#workAccess');
   await w.locator('summary').click();
   await w.getByText(/Önce AI ayarlarında ChemLab erişimini doğrulayın/).waitFor();
   assert.equal(await w.getByText('Plan modelini doğrula').isVisible(),false);
   await w.locator('summary').click();
   const click=(scope,name)=>scope.getByRole('button',{name,exact:true}).first().click();
   await p.locator('#universalBrief').fill('Siyah havuç olmasın, Spirulina sprey kurutma parti 250 kg');
   await click(p,'Çevrimdışı pilot oluştur');
   const out=p.locator('#expertProjectOut'),box=out.locator('.rdCoach').first();
   await click(out,'Teknik ayrıntılar');
   await click(out,'3. Proses');
   await box.waitFor();
   for(const light of [true,false]){
    assert.equal(await p.evaluate(()=>document.body.classList.contains('rd-light')),light);
    // Off-screen WebKit transitions may stay paused indefinitely. Inspect the
    // final computed colours, not unrelated progress indicators on the page.
    await p.evaluate(()=>{
     for(const node of document.querySelectorAll('.rdFocusLine,.expertSelected,.rdCoach,.rdExclusions')){
      for(let n=node;n;n=n.parentElement)for(const a of n.getAnimations()){
       if(a.transitionProperty&&Number.isFinite(a.effect.getComputedTiming().endTime))a.finish();
      }
     }
    });
    const ratios=await contrast(p);
    console.log(width,light?'light':'dark',ratios.map(r=>r?.toFixed(2)));
    assert.ok(ratios.every(x=>x>=4.5));
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
    if(!live&&process.env.CHEMLAB_VISUAL_CHECK==='1'&&width===1440&&light){
     await p.locator('.rdFocusLine').first().evaluate(el=>el.scrollIntoView({block:'center'}));
     await p.screenshot({path:'../../outputs/Proses-okunabilirlik.png'});
    }
    if(light)await p.locator('#rdTheme').evaluate(n=>n.click());
   }
   assert.deepEqual(errors,[]);await ctx.close();
  }
 }finally{await browser?.close();srv?.close();srv?.closeAllConnections()}
}
run().catch(e=>{console.error(e.name,e.stack?.split('\n').filter(x=>x.includes('browser-readability')));process.exitCode=1});
