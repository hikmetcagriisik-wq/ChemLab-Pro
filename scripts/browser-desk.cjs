'use strict';
// Phone and desktop shell plus the Danış flow: no sideways drift, one menu, real team states, Claude desk.
// The provider is synthetic; no model is called.
const assert=require('node:assert/strict'),{once}=require('node:events');
const {chromium,webkit}=require('playwright-core');
const mobile=process.env.CHEMLAB_TEST_WEBKIT==='1';
async function run(width){
 const srv=require('../server').app.listen(0,'127.0.0.1');await once(srv,'listening');
 const base='http://127.0.0.1:'+srv.address().port;let browser;
 try{
  browser=mobile?await webkit.launch():await chromium.launch({executablePath:process.env.BROWSER_PATH});
  const phone=width<600,c=await browser.newContext({viewport:{width,height:844},serviceWorkers:'block',hasTouch:phone,...phone&&!mobile?{isMobile:true}:{}}),errors=[],sent=[];
  let link={ok:true,openai:true,claude:false,models:{openai:'test-model',claude:null}},view={},design=null,missing=false;
  await c.route('**/*',r=>{
   const q=r.request(),u=new URL(q.url());if(u.origin!==base)return r.abort();
   if(u.pathname==='/api/mentor/status')return r.fulfill({json:link});
   if(u.pathname==='/api/mentor/team'){sent.push(q.postData());return r.fulfill({status:202,json:{ok:true,id:'job'}})}
   if(u.pathname==='/api/mentor/team/job')return missing?r.fulfill({status:404,json:{ok:false,error:'Bu çalışma artık sunucuda yok.'}}):r.fulfill({json:{ok:true,...view}});
   if(u.pathname==='/api/mentor/desk')return r.fulfill({json:{ok:true,code:'TAA-BBBB-CCCC'}});
   if(u.pathname.startsWith('/api/mentor/desk/'))return r.fulfill({json:{ok:true,seen:true,design}});
   return r.continue();
  });
  const p=await c.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>{errors.push(e.message);console.error('page:',e.message)});p.on('dialog',d=>d.accept());
  await p.goto(base,{waitUntil:'domcontentloaded'});
  const ask=p.locator('#deskAsk'),go=p.locator('.deskGo'),team=p.locator('#deskTeam'),main=p.locator('#deskMain'),side=p.locator('.rdSide');await ask.waitFor();
  const fits=async at=>{const x=await p.evaluate(()=>({w:document.documentElement.scrollWidth,small:[...document.querySelectorAll('input,select,textarea')].filter(n=>n.offsetParent&&!['checkbox','radio','range','color','file'].includes(n.type)&&parseFloat(getComputedStyle(n).fontSize)<16).map(n=>n.id||n.placeholder)}));assert.ok(x.w<=width+1,at+' slides sideways '+x.w);if(phone)assert.deepEqual(x.small,[],at+' makes iOS zoom')};
  const tell=async t=>{await ask.fill(t);await go.click()};
  const total=(n=0)=>main.locator('.deskRecipe').nth(n).locator('tbody td:nth-child(2)').allInnerTexts().then(x=>x.reduce((a,v)=>a+Number(v.replace(',','.')),0));
  // One menu everywhere, including on top of an opened tool.
  assert.deepEqual(await side.locator('.rdSideMain:visible').evaluateAll(n=>n.map(x=>x.dataset.rdGo)).then(x=>x.filter(v=>v!=='pilot')),['danisman','fabrika','kayit','takip','araclar','ayar']);
  const at=await side.boundingBox();phone?assert.ok(at.y+at.height>=843&&at.height<110):assert.ok(at.x===0&&at.width<300);
  // The rail never lies over the page.
  if(!phone)assert.ok((await p.locator('.deskAsk').boundingBox()).x>=at.x+at.width,'rail covers the desk');
  for(const id of ['fabrika','kayit','takip','araclar','ayar']){await side.locator('[data-rd-go='+id+']').click();await p.locator('#rdView-'+id).waitFor();await fits(id)}
  for(const t of ['extract','qc','prod','food','archive']){await p.evaluate(x=>ChemExpert.openTool(x),t);await p.locator('#tab-'+t).waitFor();assert.equal(await side.isVisible(),true);await fits(t)}
  await side.locator('[data-rd-go=danisman]').click();assert.equal(await p.locator('.rdView:visible').count(),1);
  // Without a key nothing is paid for and the answer is still complete.
  assert.equal(await p.locator('#deskAi').isDisabled(),true);
  await go.click();await p.getByText('Ne yapmak istediğinizi bir cümleyle yazın.').waitFor();
  await tell('GİZLİMARKA gazoz için koyu mor');await main.locator('.deskRecipe').first().waitFor();assert.ok(Math.abs(await total()-100)<.1);await main.getByText('Fabrikada üretim prosesi').waitFor();assert.ok(await main.locator('.deskLine tbody tr').count()>=5);await main.getByText('Müşterinize vereceğiniz kullanım bilgisi').waitFor();assert.equal(await main.getByText(/Renkli ürünün reçetesi|deneme reçetesi/).count(),0);
  assert.equal(await team.locator('li[data-s=off]').count(),1);assert.equal(sent.length,0);await fits('design');
  await p.locator('.deskAlts button').first().click();await main.locator('.deskRecipe').first().waitFor();
  // What can replace each helping material stays under the recipe; a powder in oil explains its emulsifier.
  await tell('Yağ bazlı E-kodsuz yeşil renklendirici');await main.getByText('Bu formülde emülgatör yok').waitFor();await main.getByText('Lesitinli formül · %1 ayçiçek lesitini').click();
  const rows=main.locator('.deskSwap details');await rows.first().waitFor();await rows.first().locator('summary').click();await rows.first().getByRole('button',{name:'Bu maddeyle tartımı göster'}).first().click();await rows.first().locator('.deskRecipe').waitFor();await fits('standins');
  await tell('Emülsiyon ayrışıyor, neden?');await main.locator('.causes li').nth(2).waitFor();
  await tell('Mayonez küflendi');await main.getByText('Önce partiyi ayırın').waitFor();
  await tell('Ketçap reçetesi 20 kg');await main.getByText('20 kg',{exact:true}).waitFor();assert.ok(Math.abs(await total()-100)<.1);
  // A batch size gives two weigh columns, the 1 kg trial and that batch, each adding up to its own weight.
  await p.locator('#deskKg').fill('250');await tell('Jelibon için doğal kırmızı');const sheet=main.locator('.deskRecipe').first();await sheet.getByText('250 kg').first().waitFor();
  assert.deepEqual(await sheet.locator('thead th').allInnerTexts().then(x=>x.slice(2).map(v=>v.toLocaleLowerCase('tr'))),['1 kg','250 kg']);assert.deepEqual(await sheet.locator('tfoot td').allInnerTexts().then(x=>x.slice(2)),['1 kg','250 kg']);await p.locator('#deskKg').fill('');
  // A sentence without a colour or a use asks with buttons instead of silently guessing.
  await tell('boya lazım');await main.locator('.deskMissing').waitFor();await main.locator('.deskMissing button',{hasText:/^mor$/}).click();await main.locator('.deskMissing button',{hasText:/^gazoz$/}).click();await main.locator('.deskMissing').waitFor({state:'detached'});assert.equal(await ask.inputValue(),'boya lazım mor gazoz için');await fits('missing');
  // An order for caramel or an E number gets a recipe, not a form asking for lab results.
  await tell('100 kg E150d reçetesi');await main.getByText('Şarj reçetesi').waitFor();await main.getByText('Proses, adım adım').waitFor();assert.ok(Math.abs(await total()-100)<.05);assert.equal(await main.locator('.deskAlts button[aria-current=true]').evaluate(n=>getComputedStyle(n).borderTopWidth),'2px','the open class is marked');assert.match(await main.locator('.deskRecipe thead').innerText(),/100 kg/);await fits('caramel');
  // Powder caramel adds the drying stage and stand-ins; the sheet prints; the ready preparation leads to the reactor recipe.
  await p.evaluate(()=>{window.__sheet='';window.print=()=>{window.__sheet=document.querySelector('.mentorSheet').innerText;window.dispatchEvent(new Event('afterprint'))}});
  await tell('1 ton E150d toz karamel üretimi');await main.getByRole('heading',{name:/sprey kurutma aşaması/}).waitFor();await main.getByRole('heading',{name:'Elinizde yoksa'}).waitFor();await main.locator('.deskSwap summary').nth(1).click();await fits('powder caramel');
  await main.getByRole('button',{name:'Yazdır veya PDF'}).click();const paper=await p.evaluate(()=>window.__sheet);assert.match(paper,/üretim föyü/i);assert.match(paper,/Toz karamel/);assert.doesNotMatch(paper,/undefined|NaN|\[object/);
  await tell('E150a ve E150d farkı nedir');await main.getByRole('heading',{name:/Dört sınıfın farkı/}).waitFor();
  await tell('Kola için E150d karamel rengi');await main.getByRole('button',{name:/kendiniz üretin/}).first().click();await main.getByText('Şarj reçetesi').waitFor();
  await tell('E162 reçetesi');await p.locator('.deskEcode').waitFor();assert.match(await main.locator('h3').first().innerText(),/pancar/i);
  await tell('merhaba');await team.locator('li[data-s=ask]').waitFor();
  await tell('pH 4,5 çıktı yorumla');await main.getByText('Ölçüm yorumu').waitFor();await fits('answers');
  // The key goes in once on the connections page; the team then runs with honest states.
  await p.locator('#appStatus').click();await p.locator('#linkKey').fill('synthetic-access-key-000000000000');await p.getByRole('button',{name:'Anahtarı kaydet'}).click();await p.getByText('Girildi',{exact:true}).waitFor();
  assert.equal(await p.evaluate(()=>localStorage.getItem('chemlab_access_token')),null);
  await side.locator('[data-rd-go=danisman]').click();
  const agents=(a,b,d,e,f)=>[['research','Araştırmacı',a],['design','Baş formülatör',b],['calc','Hesap denetçisi',d],['review','Proses denetçisi',e],['chief','Koordinatör',f]].map(([id,name,state])=>({id,name,role:'',state,note:'sentetik',by:id==='design'?'Claude':undefined}));
  view={state:'run',agents:agents('done','run','wait','wait','wait'),calls:1,models:[]};
  await tell('GİZLİMARKA yoğurt için pembe');await team.locator('li[data-id=design][data-s=run]').waitFor();assert.equal(await team.locator('li').count(),8);
  assert.equal(sent.length,1);assert.doesNotMatch(sent[0],/GİZLİ|MARKA/i);await fits('running');
  const made=await p.evaluate(()=>{const r=CLMentor.design('yoğurt için pembe').routes.find(x=>CLStudio.KINDS.colour[x.kind]);return {title:'Sentetik tasarım',kind:r.kind,rows:r.rows.map(x=>({id:x.id,pct:x.pct,why:'Sentetik neden'})),steps:[{title:'Karıştır',how:'25 °C, 10 dakika',why:'Sentetik'}],better:'',risks:[],tests:[],sources:[]}});
  design={analysis:'<b>Sentetik</b> gerekçe',recipes:[made],products:[]};
  // A locked phone or a reload picks the same job up again without a second call.
  await p.reload({waitUntil:'domcontentloaded'});await team.locator('li[data-s=run]').waitFor();assert.equal(sent.length,1);
  view={state:'done',agents:agents('done','done','done','done','done'),calls:2,models:[{who:'Claude',model:'m',input:10,output:5}],designer:'Claude',design,review:{pick:1,verdict:'düzeltildi',summary:'Sentetik denetim',objections:[{issue:'İtiraz',fix:'Çözüm'}],final:{analysis:'',recipes:[{...made,title:'Ortak son hal'}],products:[]}},agreed:true,papers:[]};
  await main.getByText('Claude tasarladı, ChatGPT düzeltti').waitFor();await main.getByText('Ortak reçete: ',{exact:false}).first().waitFor();await main.getByText('<b>Sentetik</b> gerekçe').waitFor();assert.ok(Math.abs(await total()-100)<.1);await fits('joint');
  // When the reviewer objects and Claude answers, the shared recipe leads and both voices are shown.
  view={...view,calls:3,joint:{summary:'Sentetik ortak karar',answers:[{issue:'İtiraz',accepted:false,reason:'Sentetik ret'}],final:{analysis:'',recipes:[{...made,title:'İkinci tur hali'}],products:[]}}};
  await p.reload({waitUntil:'domcontentloaded'});await main.getByText('Claude tasarladı, ChatGPT itiraz etti, Claude son hali yazdı').waitFor();await main.getByText('Ortak reçete: İkinci tur hali').first().waitFor();await main.getByText('Claude’un itirazlara yanıtı · 1').click();await main.getByText('Kabul etmedi: İtiraz → Sentetik ret').waitFor();assert.ok(Math.abs(await total()-100)<.1);await fits('answered');
  view={...view,joint:null,calls:1};
  // One provider only: never presented as a double check.
  view={...view,designer:'ChatGPT',review:null,calls:1,agents:agents('done','done','done','off','done')};
  await p.reload({waitUntil:'domcontentloaded'});await main.getByText('ChatGPT tasarladı, ikinci yapay zekâ denetlemedi').waitFor();
  // The person's own Claude writes through the desk; then the reviewer gets exactly that design.
  const seat=p.locator('.deskClaude'),link1=seat.getByRole('link',{name:'Claude’a tasarlat'});await p.waitForFunction(()=>document.querySelector('.deskClaude a')?.href.includes('TAA-BBBB-CCCC'));
  assert.match(await link1.getAttribute('href'),/^https:\/\/claude\.ai\/new\?q=/);
  await seat.getByText('Claude’da ChemLab bağlayıcısı yoksa').click();await seat.locator('textarea').fill('düz yazı');await seat.getByRole('button',{name:'Claude’un yanıtını oku'}).click();await seat.getByText(/okunabilir reçete yok/).waitFor();
  await p.evaluate(()=>{for(const k of ['localStorage']){const x=JSON.parse(window[k].getItem('chemlab_desk_last'));delete x.job}});
  await seat.locator('textarea').fill('```json\n'+JSON.stringify(design)+'\n```');await seat.getByRole('button',{name:'Claude’un yanıtını oku'}).click();
  await p.waitForFunction(()=>!document.querySelector('.deskClaude'));await main.getByText('ChatGPT tasarladı, ikinci yapay zekâ denetlemedi').waitFor();assert.equal(sent.length,2);assert.equal(JSON.parse(sent[1]).first.recipes.length,1);
  // A restarted server is said openly.
  missing=true;await tell('Gazoz için kırmızı');await team.getByText('Bu çalışma artık sunucuda yok.').waitFor();
  // Saved on this device, switchable, readable in both themes.
  await side.locator('[data-rd-go=kayit]').click();await p.getByText('Taleplerim').waitFor();assert.ok(await p.locator('#rdView-kayit .deskAlts button').count()>=3);
  await p.addStyleTag({content:'*{transition:none!important}'});
  const contrast=sel=>p.evaluate(s=>{const lum=c=>{const v=c.match(/[\d.]+/g).slice(0,3).map(x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4});return .2126*v[0]+.7152*v[1]+.0722*v[2]},bg=n=>{for(;n;n=n.parentElement){const c=getComputedStyle(n).backgroundColor;if(!/, 0\)$|transparent/.test(c))return c}return 'rgb(255,255,255)'};
   return [...document.querySelectorAll(s)].filter(n=>n.offsetParent&&!n.disabled&&[...n.childNodes].some(x=>x.nodeType===3&&x.textContent.trim())&&!n.closest('[aria-disabled=true]')).map(n=>{const a=lum(getComputedStyle(n).color),b=lum(bg(n));return [Math.round((Math.max(a,b)+.05)/(Math.min(a,b)+.05)*10)/10,n.tagName,n.className,n.textContent.trim().slice(0,40)]}).filter(x=>x[0]<4.3)},sel);
  for(const theme of ['light','dark']){
   if(theme==='dark'){await p.evaluate(()=>document.querySelector('#rdTheme').click())}
   for(const id of ['danisman','kayit','araclar','ayar']){await p.evaluate(v=>ChemExpert.view(v),id);assert.deepEqual(await contrast('.rdView :is(p,li,td,th,span,small,strong,em,h2,h3,h4,summary,button,label,a),.rdSide :is(span,button)'),[],theme+' '+id)}
   for(const t of ['extract','prod','qc','food','sales','design','rnd','catalog','knowledge','projects','report']){await p.evaluate(v=>ChemExpert.openTool(v),t);assert.deepEqual(await contrast('#tab-'+t+' :is(p,li,td,th,span,small,strong,h2,h3,h4,summary,button,label,div,option)'),[],theme+' '+t)}
   await p.evaluate(()=>document.querySelector('[data-rd-go=danisman]').click());
  }
  // A slow server is not called a missing one, and the person's own Claude is shown as having worked.
  const q=await c.newPage();q.setDefaultTimeout(8000);q.on('pageerror',e=>errors.push(e.message));let open=null;const held=new Promise(r=>open=r);
  await q.route('**/api/mentor/status',async r=>{await held;await r.fulfill({json:{ok:true,openai:true,claude:false,models:{}}})});await q.goto(base,{waitUntil:'domcontentloaded'});
  const line=q.locator('#deskTeam li[data-id=ai]');await q.locator('#deskAsk').fill('Gazoz için koyu mor');await q.locator('.deskGo').click();await line.getByText('Sunucu bağlantısı denetleniyor.').waitFor();open();await line.getByText('Erişim anahtarı girilmedi.').waitFor();
  const own=q.locator('.deskClaude');await own.getByText('Claude’da ChemLab bağlayıcısı yoksa').click();await own.locator('textarea').fill(JSON.stringify(design));await own.getByRole('button',{name:'Claude’un yanıtını oku'}).click();
  await line.getByText(/Claude kendi uygulamanızda çalıştı/).waitFor();assert.equal(await line.getAttribute('data-s'),'done');await q.locator('#deskMain').getByText('Claude tasarladı, ikinci yapay zekâ denetlemedi').waitFor();await q.close();
  assert.deepEqual(errors,[]);
  if(process.env.CHEMLAB_SHOTS)await p.screenshot({path:process.env.CHEMLAB_SHOTS+'/desk-'+width+'.png'});
 }finally{await browser?.close();srv.close()}
}
(async()=>{for(const w of mobile?[390]:process.env.W?[Number(process.env.W)]:[320,390,1280])await run(w);console.log('desk ok');process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
