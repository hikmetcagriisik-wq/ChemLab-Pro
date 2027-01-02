'use strict';
// The factory desk: six jobs, filled by hand, by file and from a sentence. Synthetic data, no model call.
const assert=require('node:assert/strict'),{once}=require('node:events'),{chromium}=require('playwright-core');
const shots=process.env.CHEMLAB_SHOTS;
async function run(width){
 const srv=require('../server').app.listen(0,'127.0.0.1');await once(srv,'listening');const base='http://127.0.0.1:'+srv.address().port;let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.BROWSER_PATH});const phone=width<600;
  const c=await browser.newContext({viewport:{width,height:844},deviceScaleFactor:shots?2:1,serviceWorkers:'block',hasTouch:phone,isMobile:phone}),errors=[],sent=[];
  await c.route('**/*',r=>{const q=r.request(),u=new URL(q.url());if(u.origin!==base)return r.abort();
   if(u.pathname==='/api/mentor/status')return r.fulfill({json:{ok:true,openai:true,claude:false,models:{openai:'test-model',claude:null}}});
   if(u.pathname==='/api/mentor/team'){sent.push(q.postData());return r.fulfill({status:202,json:{ok:true,id:'job'}})}
   if(u.pathname==='/api/mentor/team/job')return r.fulfill({json:{ok:true,done:false,state:'run',agents:[]}});return r.continue()});
  const p=await c.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
  await p.addInitScript(()=>{window.print=()=>{window.__sheet=document.querySelector('.mentorSheet')?.innerText;window.dispatchEvent(new Event('afterprint'))}});
  await p.goto(base,{waitUntil:'domcontentloaded'});await p.locator('#deskAsk').waitFor();
  const side=p.locator('.rdSide'),f=p.locator('.factory:visible'),tile=id=>p.locator('.factoryTiles [data-tool='+id+']'),fld=n=>f.getByLabel(n,{exact:true}),btn=n=>f.getByRole('button',{name:n,exact:true});
  const fits=async at=>{const x=await p.evaluate(()=>({w:document.documentElement.scrollWidth,out:[...document.querySelectorAll('.factory *')].filter(n=>n.offsetParent&&!n.closest('pre')&&n.getBoundingClientRect().right>innerWidth+1).slice(0,3).map(n=>n.tagName+'.'+n.className)}));assert.ok(x.w<=width,at+' '+x.w);assert.deepEqual(x.out,[],at)};
  const shot=async(name,full)=>{if(shots)await p.screenshot({path:shots+'/'+name+'-'+width+'.png',fullPage:!!full})};
  const item=side.locator('[data-rd-go=fabrika]');const lab=await side.locator('.rdSideMain:visible span').evaluateAll(n=>n.filter(x=>x.scrollWidth>x.clientWidth+1).map(x=>x.textContent));assert.deepEqual(lab,[],'menu labels are cut');
  await item.click();assert.equal(await p.locator('.factoryTiles button').count(),8);await fits('tiles');await shot('fabrika');
  // Without an access key nothing may leave; with one the later steps do exactly one request.
  await p.locator('#appStatus').click();await p.locator('#linkKey').fill('synthetic-access-key-000000000000');await p.getByRole('button',{name:'Anahtarı kaydet'}).click();await p.getByText('Girildi',{exact:true}).waitFor();await item.click();
  // Customer
  await tile('customer').click();await fld('Müşterim ne üretiyor?').selectOption('gummy');await fld('Nerede satılacak?').selectOption('US');await btn('Öneriyi hazırla').click();
  assert.ok(await f.locator('.offer').count()>=2);assert.match(await f.locator('textarea').inputValue(),/jelibon/);await f.getByText('Riski ve çözümü').first().click();await fits('customer');await shot('musteri',true);
  // Measurement: by hand, then by file
  await tile('measure').click();await btn('Sonucu göster').click();await f.getByText('Eksik veya hatalı bilgi').waitFor();
  await btn('Örnek sayılarla dene').click();await f.locator('.verdict strong').first().waitFor();const text=await f.innerText();assert.match(text,/%90/);assert.match(text,/Kahve indeksi/);assert.match(text,/ΔE00/);await fits('measure');await shot('olcum',true);
  await f.getByText('Lotu standart renge getir').click();await fld('Güçlü lotun E1%').count();await btn('Hesapla').click();await f.getByText('Güçlü',{exact:false}).first().waitFor();
  await f.locator('input[type=file]').setInputFiles({name:'x.csv',mimeType:'text/csv',buffer:Buffer.from('nm;Abs\n'+Array.from({length:61},(_,i)=>{const n=400+i*5;return n+';'+(.8*Math.exp(-(((n-520)/45)**2))).toFixed(4).replace('.',',')}).join('\n'))});
  await f.getByText('61 nokta okundu').waitFor();assert.equal(await f.getByLabel('A520 numune').inputValue(),'0,8');
  // Two experts see numbers only, and the user sees them first
  await btn('Örnek sayılarla dene').click();await f.getByText('Claude ve ChatGPT de değerlendirsin').click();await f.getByText('Ne gidiyor?').click();assert.match(await f.locator('.factData').innerText(),/renkGücü/);assert.equal(sent.length,0);
  // Certificate takes the last measurement
  await tile('quality').click();assert.ok(await f.locator('.causes li').count()>6);await fits('quality');await shot('kalite');await btn('Planı yazdır veya PDF').click();assert.match(await p.evaluate(()=>window.__sheet),/Kalite kontrol planı/);
  await f.getByText('Analiz sertifikası hazırla').click();await fld('Lot no').count();await f.getByLabel('Lot no').fill('SENTETİK-1');await btn('Sertifikayı yazdır veya PDF').click();const sheet=await p.evaluate(()=>window.__sheet);assert.match(sheet,/SENTETİK-1/);assert.match(sheet,/E1%/);assert.equal(await p.locator('.mentorSheet').count(),0);
  // Caramel
  await tile('caramel').click();await f.getByLabel('A610').fill('0,15');await f.getByLabel('A510').fill('0,40');await f.getByLabel('Kuru madde, %').first().fill('65');await btn('Rengi hesapla').click();assert.match(await f.innerText(),/0,2308/);assert.match(await f.innerText(),/35\.294/);
  await f.getByText('Şartname kontrolü: 4-MEI, azot, kükürt').click();assert.equal(await f.locator('[data-k=ci] input').inputValue(),'0,2308');assert.equal(await f.locator('[data-k=km] input').inputValue(),'65');await f.locator('[data-k=mei] input').fill('900');await btn('Lotu denetle').click();await f.getByText('Lotu ayırın, 4-MEI sınır dışında').waitFor();
  await f.getByText('Reaktör: ısıtma, soğutma ve basınç').click();await btn('Süreyi hesapla').click();await f.getByText('Isıtma süresi').waitFor();await f.getByText('Üretim adımları ve nedenleri').click();await f.getByText('Uydurma bir sayı vermiyorum',{exact:false}).waitFor();await fits('caramel');await shot('karamel',true);
  for(const k of 'abc'){await fld('Karamel sınıfı').selectOption(k);await fits('caramel '+k)}
  // Export and lessons
  await tile('export').click();await fld('Hangi renk?').selectOption('vegetable_carbon');assert.match(await f.locator('li',{hasText:'ABD'}).first().innerText(),/Uygun değil/);await fits('export');await shot('ihracat');
  await tile('learn').click();await f.locator('summary').first().click();await f.getByRole('button',{name:'Numuneyi yaklaşık 4 kat',exact:false}).click();await f.getByText('1 / 18 ders').waitFor();await fits('learn');await shot('ogren');
  // Guide: a colour explains every form, a button opens exactly that recipe, and a question from the front desk lands here
  await tile('guide').click();await f.locator('select').first().selectOption('beet');assert.match(await f.innerText(),/Neden olmaz|Uygun değil|yağ/i);await fits('guide');await shot('rehber',true);
  // Contrast of everything on this screen
  const weakNow=()=>p.evaluate(()=>{const lum=c=>{const v=c.match(/[\d.]+/g).map(Number),g=v.slice(0,3).map(x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4});return .2126*g[0]+.7152*g[1]+.0722*g[2]},bg=n=>{for(;n;n=n.parentElement){const b=getComputedStyle(n).backgroundColor;if(!/, 0\)$|transparent/.test(b))return b}return 'rgb(255,255,255)'};return [...document.querySelectorAll('.rdView:not([hidden]) :is(p,li,td,small,span,strong,h3,h4,summary,button,label)')].filter(n=>n.offsetParent&&n.innerText?.trim()).filter(n=>{const a=lum(getComputedStyle(n).color),b=lum(bg(n));return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)<4.4}).slice(0,4).map(n=>n.tagName+' '+n.innerText.slice(0,40))});
  for(const dark of [false,true]){if(dark){await p.evaluate(()=>document.querySelector('#rdTheme').click());await p.evaluate(()=>Promise.all(document.getAnimations().map(a=>a.finished.catch(()=>{}))))}for(const id of ['dossier','customer','measure','caramel','quality','export','guide','learn']){await tile(id).click();if(id==='customer')await btn('Öneriyi hazırla').click();if(id==='measure')await btn('Örnek sayılarla dene').click();assert.deepEqual(await weakNow(),[],id+(dark?' dark':''))}}
  // From a sentence, then to the experts
  await side.locator('[data-rd-go=danisman]').click();await p.locator('#deskAsk').fill('GİZLİMARKA müşterim jelibon için kırmızı istiyor');await p.locator('.deskGo').first().click();await p.locator('#deskMain .offer').first().waitFor();assert.equal(sent.length,0);await shot('danis-musteri');
  await p.locator('#deskMain').getByText('Claude ve ChatGPT de değerlendirsin').click();await p.locator('#deskMain').getByRole('button',{name:'İki uzmana danış'}).click();
  for(let i=0;i<40&&!sent.length;i++)await p.waitForTimeout(100);
  const body=JSON.parse(sent[0]);assert.doesNotMatch(sent[0],/GİZLİMARKA/);assert.equal(body.matter.kind,'customer');assert.equal(sent.length,1);await shot('uzmanlar');
  // A reload picks the running job up again and never pays twice.
  await p.reload({waitUntil:'domcontentloaded'});await p.locator('#deskMain h3',{hasText:'kırmızı renk önerisi'}).waitFor();await p.waitForTimeout(600);assert.equal(sent.length,1);
  await p.locator('.rdSide [data-rd-go=kayit]').click();await fits('log');
  assert.deepEqual(errors,[]);console.log('fabrika',width,'ok, team request',sent.length);
 }finally{await browser?.close();srv.close()}
}
(async()=>{for(const w of (process.argv[2]?[+process.argv[2]]:[320,390,1280]))await run(w);process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
