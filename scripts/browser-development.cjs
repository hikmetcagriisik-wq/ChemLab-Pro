'use strict';
// Development ideas, open-literature search and the additive card on a phone and a desktop.
// The literature answer is synthetic; no outside service or model is called.
const assert=require('node:assert/strict'),{once}=require('node:events');
const {chromium,webkit}=require('playwright-core');
const mobile=process.env.CHEMLAB_TEST_WEBKIT==='1';
async function run(width){
 const srv=require('../server').app.listen(0,'127.0.0.1');await once(srv,'listening');
 const base='http://127.0.0.1:'+srv.address().port;let browser;
 try{
  browser=mobile?await webkit.launch():await chromium.launch({executablePath:process.env.BROWSER_PATH});
  const phone=width<600,c=await browser.newContext({viewport:{width,height:844},serviceWorkers:'block',hasTouch:phone,...phone&&!mobile?{isMobile:true}:{}}),errors=[],sent=[];
  let down=false;
  await c.route('**/*',r=>{
   const q=r.request(),u=new URL(q.url());if(u.origin!==base)return r.abort();
   if(u.pathname==='/api/mentor/status')return r.fulfill({json:{ok:true,openai:false,claude:false,models:{}}});
   if(u.pathname==='/api/library/search'){sent.push(q.postData());if(down)return r.fulfill({json:{ok:false,terms:['black carrot'],links:[['Google Akademik','https://scholar.google.com/scholar?q=black']],error:'Açık makale dizinleri şu an yanıt vermiyor.'}});
    return r.fulfill({json:{ok:true,terms:['black carrot'],links:[['Europe PMC','https://europepmc.org/search?query=black']],articles:[{title:'Synthetic paper <b>x</b>',year:2025,url:'https://doi.org/10.1000/x',abstract:'Synthetic abstract.'},{title:'Synthetic general paper',year:2024,url:'https://doi.org/10.1000/y',abstract:'',general:true}],patents:[{title:'Synthetic patent',year:2001,number:'US1234567',url:'https://europepmc.org/article/PAT/US1234567',abstract:''}]}})}
   return r.continue();
  });
  const p=await c.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>errors.push(e.message));
  await p.goto(base,{waitUntil:'domcontentloaded'});
  const ask=p.locator('#deskAsk'),go=p.locator('.deskGo'),main=p.locator('#deskMain');await ask.waitFor();
  const tell=async t=>{await ask.fill(t);await go.click()};
  const fits=async at=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth)<=width,at+': sideways scroll');

  await tell('Siyah havuç için yeni üretim yöntemi');
  await main.locator('.deskTop').first().waitFor();assert.equal(await main.locator('.deskTop').count(),3);
  const card=main.locator('.deskTop').first();await card.locator('summary').first().click();
  await card.locator('ol li').first().waitFor();assert.equal(await card.locator('ol li').count(),3);
  await card.getByRole('button',{name:'Bu konuda makale ve patent ara'}).click();
  await card.getByRole('link',{name:/Synthetic paper <b>x<\/b> \(2025\)/}).waitFor();
  assert.equal(await card.locator('.deskFound b').count(),0,'paper titles are text, not markup');
  assert.equal(await card.getByRole('link',{name:/Synthetic paper/}).getAttribute('rel'),'noopener noreferrer');
  assert.match(await card.locator('.deskFound').innerText(),/bu ham maddeye özel değil[\s\S]*US1234567/);
  await fits('ideas');
  down=true;await main.getByRole('button',{name:'İsteğimle ilgili makaleleri ara'}).click();
  await main.getByText('Açık makale dizinleri şu an yanıt vermiyor.').waitFor();await main.getByRole('link',{name:'Google Akademik'}).waitFor();down=false;
  const before=await main.locator('.deskIdea').count();await main.getByRole('button',{name:/Diğer \d+ fikri de göster/}).click();
  assert.ok(await main.locator('.deskIdea').count()>before);await fits('all ideas');

  await tell('E202 içecekte izinli mi');
  await main.locator('.deskAdditive').waitFor();
  assert.match(await main.locator('.deskAdditive').innerText(),/Potasyum sorbat[\s\S]*En çok 300 mg\/l/);
  await main.locator('.deskAdditive select').selectOption('sauce');assert.match(await main.locator('.deskAdditive').innerText(),/En çok 1\s?000 mg\/kg|AB gıda kategorisi 12\.6/);
  await fits('additive');
  await tell('E171 kullanabilir miyim');await main.getByText('AB gıda katkısı listesinden çıkarıldı').waitFor();

  await tell('Gazoz için mor renklendirici');
  await main.getByRole('button',{name:'Bu ürünü geliştir: yeni yöntem, cihaz ve makale'}).click();
  await main.locator('.deskTop').first().waitFor();assert.match(await ask.inputValue(),/^Ürün geliştirme ve makale: Gazoz için mor/);
  await tell('Parlatıcı için yeni cihaz');await main.locator('[data-idea=draje-sprey]').waitFor();await fits('glaze');
  assert.ok(sent.every(x=>Object.keys(JSON.parse(x)).every(k=>['idea','family','text'].includes(k))));
  assert.deepEqual(errors,[]);
  console.log('development',width,'OK');
 }finally{await browser?.close();await new Promise(r=>srv.close(r))}
}
(async()=>{await run(390);await run(1280);process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
