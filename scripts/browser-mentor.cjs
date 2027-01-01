'use strict';
// Consultant card in the real page: design, tab filling, own recipe check, AI consent and copy bridge.
// Model answers are synthetic and no external request leaves the browser.
const assert=require('node:assert/strict'),{once}=require('node:events');
const {chromium,webkit}=require('playwright-core');
const mobile=process.env.CHEMLAB_TEST_WEBKIT==='1';
async function run(width){
 const srv=require('../server').app.listen(0,'127.0.0.1');await once(srv,'listening');
 const base='http://127.0.0.1:'+srv.address().port;let browser;
 try{
  browser=mobile?await webkit.launch():await chromium.launch({executablePath:process.env.BROWSER_PATH});
  const c=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block'}),errors=[],sent=[],rooms=[];
  let state={ok:true,openai:true,claude:false},reply={status:200,json:{ok:true,calls:1,answers:[{provider:'OpenAI',model:'test',summary:'<b>Özet</b> yanıt',risks:['Risk A'],improvements:[],tests:['Test A'],usage:{input:100,output:50}}]}};
  await c.addInitScript(()=>{sessionStorage.setItem('chemlab_access_token','synthetic-access-key-000000000000')});
  await c.route('**/*',r=>{
   const q=r.request(),u=new URL(q.url());if(u.origin!==base)return r.abort();
   if(u.pathname==='/api/mentor/status')return r.fulfill({json:state});
   if(u.pathname==='/api/mentor'){sent.push(q.postData());return r.fulfill(reply)}
   if(u.pathname.startsWith('/api/room')){if(q.method()==='POST')rooms.push(q.postData());return r.continue()}
   if(q.method()==='POST'){sent.push('UNEXPECTED '+u.pathname);return r.abort()}
   return r.continue();
  });
  const p=await c.newPage();p.setDefaultTimeout(20000);p.on('pageerror',e=>errors.push(e.message));
  await p.goto(base,{waitUntil:'domcontentloaded'});
  const card=p.locator('#mentor'),ask=p.locator('#mentorAsk'),btn=n=>card.getByRole('button',{name:n,exact:true}),tab=n=>card.getByRole('tab',{name:n,exact:true}).click();await card.locator(':scope>summary').click();await ask.waitFor();
  const fits=async at=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),width+' px overflow · '+at);
  // Nothing typed at all still gives a complete, balanced design with its assumptions listed.
  await btn('Benim için tasarla').click();await card.getByText('Sizin yerinize varsaydıklarım').waitFor();
  const sum=()=>card.locator('.mentorRoute table').first().locator('tbody td:nth-child(2)').allInnerTexts().then(x=>x.reduce((a,v)=>a+Number(v.replace('.','').replace(',','.')),0));
  assert.ok(Math.abs(await sum()-100)<.05);await fits('design');
  // One section on screen; every old tab stays one click away.
  assert.equal(await p.locator('.rdView:visible').count(),1);
  const side=p.locator('.rdSide');assert.equal(await side.locator('.rdSideGroup .rdSideItem').count(),await p.locator('.nav-tab[data-tab]').count()-1);
  for(const id of ['araclar','takip','kayit','ayar']){await side.locator('[data-rd-go='+id+']').click();assert.deepEqual(await p.locator('.rdView:visible').evaluateAll(n=>n.map(x=>x.dataset.rdView)),[id]);await fits(id)}
  await side.locator('[data-rd-go=danisman]').click();
  // Options, filters, evaluation card, lessons.
  await ask.fill('Yoğurt için çilek pembesi');await btn('Benim için tasarla').click();
  const chips=card.locator('.mentorChips button');assert.ok(await chips.count()>=3);
  await card.locator('.mentorFilters').getByRole('button',{name:'E-kodsuz',exact:true}).click();
  assert.ok((await chips.filter({visible:true}).allInnerTexts()).every(t=>/E-kodsuz/.test(t)));
  await card.locator('.mentorFilters').getByRole('button',{name:'Hepsi',exact:true}).click();
  await tab('Değerlendirme');assert.equal(await card.locator('.mentorRoute .mentorScore').count(),4);await card.getByText('Bu reçete neden onaylandı?').waitFor();assert.equal(await card.locator('.mentorRoute .mentorTalk section').count(),3);await fits('evaluation');
  await tab('Öğren');assert.ok(await card.locator('.mentorTeach section').count()>=3);await fits('learn');
  await tab('Yapılış');await fits('steps');await ask.fill('');await btn('Benim için tasarla').click();
  for(const family of ['Çeşni','Parlatıcı','Renklendirici']){await btn(family).click();await card.locator('.mentorExamples button').first().click();assert.ok(Math.abs(await sum()-100)<.05,family)}
  await card.locator('.mentorChips button').nth(1).click();assert.equal(await card.locator('.mentorChips button').nth(1).getAttribute('aria-pressed'),'true');
  // Light and dark text must stay readable against the card.
  // Buttons fade between themes. Measure the settled colours, not a frame of the fade.
  await p.addStyleTag({content:'*{transition:none!important}'});
  const contrast=()=>p.evaluate(()=>{const lum=c=>{const v=c.match(/[\d.]+/g).slice(0,3).map(x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4});return .2126*v[0]+.7152*v[1]+.0722*v[2]};
   const bg=n=>{for(;n;n=n.parentElement){const c=getComputedStyle(n).backgroundColor;if(!/, 0\)$|transparent/.test(c))return c}return 'rgb(255,255,255)'};
   return [...document.querySelectorAll('#mentor :is(strong,p,li,td,th,span,h4,summary,button)')].filter(n=>n.offsetParent&&n.textContent.trim()&&!n.disabled).map(n=>{const a=lum(getComputedStyle(n).color),b=lum(bg(n));return [(Math.max(a,b)+.05)/(Math.min(a,b)+.05),n.tagName,n.textContent.slice(0,40)]}).filter(x=>x[0]<4.4)});
  // A hovered table row once turned dark under dark text.
  await card.locator('.mentorRoute table').first().locator('tbody tr').nth(1).hover();
  assert.deepEqual(await contrast(),[]);
  for(const t of ['Değerlendirme','Öğren','Reçete']){await tab(t);assert.deepEqual(await contrast(),[],t)}
  await p.evaluate(()=>document.body.classList.remove('rd-light'));assert.deepEqual(await contrast(),[]);await p.evaluate(()=>document.body.classList.add('rd-light'));
  // Missing material, own prices, printable sheet and the trial log all stay on the device.
  await p.locator('#mentorKg').fill('25');await btn('Benim için tasarla').click();
  await tab('Maliyet ve ikame');await card.getByLabel('Elimde olmayan hammadde').waitFor();
  await card.getByText(/^Eksik fiyat/).waitFor();
  for(const i of await card.locator('input[aria-label$="kg fiyatı"]').all())await i.fill('10');await card.getByText(/^Parti 250 · 1 kg 10/).waitFor();await fits('cost');
  await p.evaluate(()=>{window.__sheet=null;window.print=()=>{window.__sheet=document.querySelector('.mentorSheet').textContent;window.dispatchEvent(new Event('afterprint'))}});
  await btn('Üretim föyü yazdır').click();assert.match(await p.evaluate(()=>window.__sheet),/DENEME TASLAĞI.*Lot no/s);assert.equal(await p.locator('.mentorSheet').count(),0);
  await btn('Deneme günlüğüne ekle').click();await card.getByText('Deneme günlüğü',{exact:true}).click();
  const entry=card.locator('.mentorTools .mentorTools .mentorFold').first();await entry.locator('summary').click();await entry.getByLabel('Renk gücü').first().selectOption('weak');
  await btn('Kaydet ve sonraki adımı söyle').click();await btn('Bunu yeni deneme olarak ekle').click();await card.getByText(/deneme 2$/).waitFor();
  const saved=await p.evaluate(()=>localStorage.getItem('chemlab_mentor_trials'));assert.equal(JSON.parse(saved).length,2);
  const restore=card.getByLabel('Kayıtlı günlüğü geri yükle');await p.evaluate(()=>{const x=JSON.parse(localStorage.getItem('chemlab_mentor_trials'));localStorage.setItem('chemlab_mentor_trials',JSON.stringify(x.slice(0,1)))});
  await restore.setInputFiles({name:'g.json',mimeType:'application/json',buffer:Buffer.from(saved)});await card.getByText('1 deneme eklendi.').waitFor();
  await restore.setInputFiles({name:'g.json',mimeType:'application/json',buffer:Buffer.from('{bozuk')});await card.getByText('Dosya okunamadı.').waitFor();
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('chemlab_mentor_trials')).length),2);
 await fits('log');
  await p.locator('#mentorKg').fill('');
  // AI: exact preview, one request, text rendered as text.
  await ask.fill('GİZLİ-MÜŞTERİ için mor yoğurt');await btn('Benim için tasarla').click();
  await tab('Uzman masası');
  const gpt=btn('ChatGPT ile sor · 1 çağrı');await p.waitForFunction(()=>[...document.querySelectorAll('#mentor button')].some(b=>/^ChatGPT ile sor/.test(b.textContent)&&!b.disabled));
  assert.equal(await btn('Claude ile sor · 1 çağrı').isDisabled(),true);
  await card.getByText('Gönderilecek özeti gör').click();const preview=JSON.parse(await card.locator('pre').innerText());
  assert.equal(sent.length,0);await gpt.click();await card.getByText('<b>Özet</b> yanıt').waitFor();
  assert.equal(sent.length,1);assert.deepEqual(JSON.parse(sent[0]).packet,preview);assert.doesNotMatch(sent[0],/GİZLİ|MÜŞTERİ/);
  reply={status:429,json:{ok:false,error:'Dakikalık token sınırı doldu. Bir dakika sonra yeniden sorun. Otomatik tekrar yok.'}};
  await p.waitForFunction(()=>[...document.querySelectorAll('#mentor button')].some(b=>/^ChatGPT ile sor/.test(b.textContent)&&!b.disabled));
  await gpt.click();await card.getByText(/Dakikalık token sınırı/).waitFor();assert.equal(sent.length,2);await fits('ai');
  // Key-free desk: copy, paste both answers, verify locally, then adopt the agreed change.
  await p.evaluate(()=>{window.__copied=[];Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async t=>{window.__copied.push(t)}}})});
  await card.getByText('Kopyala-yapıştır ile ilerle').click();
  const head=await card.locator('.mentorRoute table').first().locator('tbody tr').first(),first=preview.rows[0],next=Number((first[1]*1.1).toFixed(2));
  const say=(changes,extra={})=>'Yanıt:\n```json\n'+JSON.stringify({summary:'Sentetik görüş',risks:['r'],improvements:[],tests:[],objections:[],changes,...extra})+'\n```';
  await btn('3. Yanıtları doğrula').click();await card.getByText('Önce en az bir yanıtı yapıştırın.').waitFor();
  await btn('1. Claude sorusunu kopyala').click();await card.getByLabel('Claude yanıtı').fill('düz yazı');await card.getByText(/okunabilir JSON bölümü yok/).waitFor();
  await card.getByLabel('Claude yanıtı').fill(say([{op:'set',id:first[0],to:'',pct:next,why:'n'},{op:'add',id:'sunflower',to:'',pct:10,why:'n'}],{sources:['Kaynak https://example.org/a']}));await card.getByText('Yanıt okundu: 2 öneri.').waitFor();
  await btn('2. ChatGPT sorusunu kopyala').click();await card.getByLabel('ChatGPT yanıtı').fill(say([{op:'set',id:first[0],to:'',pct:next,why:'evet'}],{objections:['Yağ eklenmesin']}));
  const copied=await p.evaluate(()=>window.__copied);assert.equal(copied.length,2);assert.match(copied[1],/Sentetik görüş/);assert.doesNotMatch(copied.join(),/GİZLİ|MÜŞTERİ/);
  await btn('3. Yanıtları doğrula').click();const box=card.locator('.mentorProposals input[type=checkbox]');await box.first().waitFor();
  assert.deepEqual(await box.evaluateAll(n=>n.map(x=>[x.checked,x.disabled])),[[true,false],[false,true]]);assert.deepEqual(await contrast(),[]);await fits('desk');
  // Live desk: both sides speak through the same room and the page shows it without a key.
  await btn('Canlı masayı aç').click();const code=await card.locator('.mentorCode strong').innerText();assert.match(code,/^[A-Z0-9]{4}(-[A-Z0-9]{4}){2}$/);
  // Without a connector: the page names the turn, hands over the question and takes the pasted answer.
  const hand=card.locator('.mentorHand');await hand.getByText('Sıra Claude’da · bağlayıcı gerekmez').waitFor();
  const openLink=hand.getByRole('link',{name:'1. Claude’u aç, soruyu gönder'});assert.match(await openLink.getAttribute('href'),/^https:\/\/claude\.ai\/new/);assert.doesNotMatch(decodeURIComponent(await openLink.getAttribute('href')),/GİZLİ|MÜŞTERİ/);
  await hand.locator('textarea').fill('boş yanıt');await hand.getByRole('button',{name:'2. Kopyaladığım yanıtı masaya koy'}).click();await card.locator('.mentorLive .mentorNote[role=status]').filter({hasText:/\S/}).waitFor();assert.equal(await card.locator('.mentorTalk section').count(),0);
  await card.getByText('Otomatik yol · ChemLab bağlayıcısı ekliyse').click();
  assert.match(await card.getByRole('link',{name:/Claude’u masaya çağır/}).getAttribute('href'),new RegExp('^https://claude\\.ai/new\\?q=.*'+code));
  const put=(who,text,verdict)=>fetch(base+'/api/room/'+code,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({who,text,verdict})}).then(r=>r.json());
  await hand.locator('textarea').fill(say([{op:'set',id:first[0],to:'',pct:next,why:'n'}]));await hand.getByRole('button',{name:'2. Kopyaladığım yanıtı masaya koy'}).click();
  await hand.getByText('Sıra ChatGPT’de · bağlayıcı gerekmez').waitFor();assert.match(await hand.getByRole('link').getAttribute('href'),/^https:\/\/chatgpt\.com\//);assert.equal((await put('chatgpt',say([{op:'set',id:first[0],to:'',pct:next,why:'evet'}]),'revizyon')).ok,true);
  await card.locator('.mentorLive .mentorTalk section').nth(1).waitFor();assert.deepEqual(await contrast(),[]);await fits('live');
  const opened=rooms.map(x=>JSON.parse(x)).filter(x=>x.packet);assert.equal(opened.length,1);assert.deepEqual(opened[0].packet,preview);assert.doesNotMatch(rooms.join(),/GİZLİ|MÜŞTERİ/);
  await box.first().waitFor();
  await btn('Seçilenlerle yeni reçete oluştur').click();await card.getByText('İlk reçeteyle karşılaştır').waitFor();assert.ok(Math.abs(await sum()-100)<.05);
  await tab('Değerlendirme');await card.getByText('✓ İki uzman incelemesi').waitFor();await tab('Reçete');await head.waitFor();assert.equal(sent.length,2);await fits('adopted');
  // Design from an empty page: the pasted recipe is judged, the invented one is rejected, and nothing is sent by itself.
  const lab=card.locator('.mentorStudio'),options=card.locator('.mentorChips .btn'),had=await options.count(),made=(title,rows)=>({title,kind:'water',rows:rows.map(([id,pct])=>({id,pct,why:'Sentetik neden'})),steps:[{title:'Karıştır',how:'30 °C',why:'Sentetik'}]});
  const ask1=lab.getByRole('link',{name:'1. Claude’u aç, soruyu gönder'});assert.match(await ask1.getAttribute('href'),/^https:\/\/claude\.ai\/new/);assert.doesNotMatch(decodeURIComponent(await ask1.getAttribute('href')),/GİZLİ|MÜŞTERİ/);
  await lab.locator('textarea').fill('düz yazı');await lab.getByRole('button',{name:'2. Kopyaladığım yanıtı oku ve denetle'}).click();await lab.getByText(/okunabilir reçete yok/).waitFor();
  await lab.locator('textarea').fill('```json\n'+JSON.stringify({analysis:'<i>Sentetik</i> gerekçe',recipes:[made('Sentetik baz',[['black_carrot',35],['glycerin',18],['citric',.6],['water',46]]),made('Uydurma',[['xyz',50],['water',50]])],products:[{title:'Sentetik ürün',what:'Deneme',rows:[{name:'Süt',pct:100}]}]})+'\n```');
  await lab.getByRole('button',{name:'2. Kopyaladığım yanıtı oku ve denetle'}).click();await lab.getByText('<i>Sentetik</i> gerekçe').waitFor();await lab.getByText(/1 tasarım denetimden geçti/).waitFor();await lab.getByText(/Sıra ChatGPT’de/).waitFor();
  assert.equal(await options.count(),had+1);await card.getByText('Claude bu oranları neden seçti?').waitFor();assert.equal(sent.length,2);assert.deepEqual(await contrast(),[]);await fits('studio');
  await tab('Bilimsel dayanak');await card.getByText(/açillenmiş antosiyaninler/).first().waitFor();assert.match(await card.locator('.mentorPapers a').first().getAttribute('href'),/^https:\/\//);await fits('science');
  // The customer's food is never formulated here; the colour carries its own plant process.
  assert.equal(await card.locator('.mentorIdeaGrid').count(),0);await tab('Yapılış');await card.getByText('Fabrikada üretim prosesi').waitFor();await fits('plant');
  // Own recipe stays on the device.
  await card.getByText('Kendi reçetemi denetle').click();await card.getByLabel('Denetlenecek reçete').fill('Tuz 60\nGizemli toz 10');await btn('Hataları bul').click();
  await card.locator('td',{hasText:'Tanınmadı'}).waitFor();assert.ok(await card.locator('.mentorFindings .stop,.mentorFindings .warn').count()>0);assert.equal(sent.length,2);
  await card.getByText(/^Hammadde rehberi/).click();await card.getByLabel('Hammadde ara').fill('E476');await card.locator('td',{hasText:'PGPR'}).first().waitFor();
  await card.getByText('Elimdeki hammaddeler').click();await card.getByLabel('Hammadde adları').fill('PGPR\nMaltodekstrin\nXQZ');await btn('Listeyi işaretle').click();await card.getByText(/1 ad tanınmadı/).waitFor();
  assert.doesNotMatch(await p.evaluate(()=>localStorage.getItem('chemlab_mentor_stock')),/XQZ/);
  await fits('tools');
  // Extraction: fill the real tabs, then prove a typed value is never overwritten.
  await btn('Ekstraksiyon').click();await ask.fill('200 kg kırmızı pancar');await btn('Benim için tasarla').click();await btn('Sekmeleri benim yerime doldur').click();
  await btn('Ekstraksiyon sekmesini aç').click();await p.locator('#exRawKg').waitFor();
  const v=id=>p.locator('#'+id).inputValue();assert.match(await v('exRawMaterial'),/pancar/i);
  assert.ok(Math.abs(Number(await v('exRawKg'))*Number(await v('exRatio'))-400)<5);assert.ok(await v('exTemp')&&await v('exPh'));
  await p.locator('#exTemp').fill('33');const bar=p.locator('#tab-extract .mentorBar');await bar.locator('input').fill('paprika');await bar.getByRole('button',{name:'Benim yerime doldur'}).click();
  await bar.getByText(/size ait 1 alan korundu/).waitFor();assert.equal(await v('exTemp'),'33');assert.match(await v('exRawMaterial'),/biber|paprika/i);
  assert.equal(await bar.locator('.mentorScore').count(),4);
  await p.evaluate(()=>ChemExpert.openTool('food'));const food=p.locator('#tab-food .mentorBar');await food.locator('input').fill('vegan peynir çeşnisi');await food.getByRole('button',{name:'Benim yerime doldur'}).click();
  await p.locator('#pilotSummary').filter({hasText:'Toplam %100'}).waitFor();await fits('food');
  await p.evaluate(()=>ChemExpert.openTool('prod'));const dry=p.locator('#tab-prod .mentorBar');await dry.locator('input').fill('kırmızı 20 kg');await dry.getByRole('button',{name:'Benim yerime doldur'}).click();assert.ok(Number(await v('sdCarrierMass'))>0);await fits('prod');
  assert.deepEqual(sent.filter(x=>x.startsWith('UNEXPECTED')),[]);assert.deepEqual(errors,[]);
  if(process.env.CHEMLAB_SHOTS)await p.screenshot({path:process.env.CHEMLAB_SHOTS+'/mentor-'+width+'.png'});
 }finally{await browser?.close();srv.close()}
}
(async()=>{for(const w of mobile?[390]:[320,390,1440])await run(w);console.log('mentor ok');process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
