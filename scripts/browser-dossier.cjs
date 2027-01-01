'use strict';
// From a designed colour to a released lot, on a phone and a desktop. All measurements are synthetic, no model is called.
const assert=require('node:assert/strict'),{once}=require('node:events'),{chromium}=require('playwright-core');
const shots=process.env.CHEMLAB_SHOTS;
async function run(width){
 const srv=require('../server').app.listen(0,'127.0.0.1');await once(srv,'listening');const base='http://127.0.0.1:'+srv.address().port;let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.BROWSER_PATH});const phone=width<600;
  const c=await browser.newContext({viewport:{width,height:844},deviceScaleFactor:shots?2:1,serviceWorkers:'block',hasTouch:phone,isMobile:phone,acceptDownloads:true}),errors=[],sent=[];
  await c.route('**/*',r=>{const q=r.request(),u=new URL(q.url());if(u.origin!==base)return r.abort();
   if(u.pathname==='/api/mentor/status')return r.fulfill({json:{ok:true,openai:true,claude:false,models:{openai:'test-model',claude:null}}});
   if(u.pathname.startsWith('/api/mentor/')){if(q.postData())sent.push(q.postData());return r.fulfill({status:202,json:{ok:true,id:'job',state:'run',agents:[]}})}return r.continue()});
  await c.addInitScript(()=>{window.print=()=>{window.__sheet=document.querySelector('.mentorSheet')?.innerText;window.dispatchEvent(new Event('afterprint'))}});
  const p=await c.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
  await p.goto(base,{waitUntil:'domcontentloaded'});
  const ask=p.locator('#deskAsk'),f=p.locator('.factory:visible'),job=f.locator('.deskCard').first(),decision=k=>f.locator('.verdict[data-decision='+k+']');
  const fits=async at=>{const x=await p.evaluate(()=>({w:document.documentElement.scrollWidth,small:[...document.querySelectorAll('.factory input,.factory select,.factory textarea')].filter(n=>n.offsetParent&&n.type!=='file'&&parseFloat(getComputedStyle(n).fontSize)<16).length,out:[...document.querySelectorAll('.factory *')].filter(n=>n.offsetParent&&!n.closest('pre')&&n.getBoundingClientRect().right>innerWidth+1).slice(0,3).map(n=>n.tagName+'.'+n.className)}));assert.ok(x.w<=width+1,at+' '+x.w);assert.deepEqual(x.out,[],at);if(phone)assert.equal(x.small,0,at)};
  const shot=async n=>{if(shots)await p.screenshot({path:shots+'/'+n+'-'+width+'.png',fullPage:false})};
  const set=async(label,v,root=job)=>{const n=root.getByLabel(label,{exact:true});if(await n.evaluate(x=>x.tagName)==='SELECT')await n.selectOption(v);else await n.fill(v)};
  const lab=async(label,v,root=job)=>{for(const [i,k] of ['L*','a*','b*'].entries())await set(label+' '+k,v.split(' ')[i],root)};
  const save=(root=job)=>root.getByRole('button',{name:'Kaydet ve değerlendir'}).first().click(),now=t=>job.getByRole('heading',{name:'Sıradaki işiniz: '+t}).waitFor();
  await ask.waitFor();assert.equal(await p.locator('#deskNext').isVisible(),false);
  await ask.fill('GİZLİMARKA içecek için mor renklendirici');await p.locator('.deskGo').first().click();await p.getByRole('button',{name:'Bu rengi üretime ve satışa götür'}).click();
  await now('Hammadde belgeleri');assert.match(await decision('production').innerText(),/henüz başlamayın/);assert.match(await decision('sale').innerText(),/Henüz satmayın/);await fits('start');await shot('dosya-1');
  // Half a form is saved and says what is missing.
  const selects=job.locator('select');await selects.first().selectOption('yes');await save();await job.getByText(/^Eksik: /).first().waitFor();
  for(let i=0;i<await selects.count();i++)await selects.nth(i).selectOption('yes');await save();
  await now('1 kg laboratuvar partisi');await set('Elde ettiğiniz miktar (g)','960');await set('Ölçülen pH','4,2');await set('Görünüş','good');await set('Koku','good');await set('Renk gücü: standart seyreltmede absorbans veya E1%','12,5');await lab('Aynı seyreltmede L* a* b*','62 20 −24');await save();
  await job.getByText(/sitrik asit ekleyin/).waitFor();await shot('dosya-2');await set('Ölçülen pH','3,2');await save();
  // A wrong tone: the app rewrites its own formula.
  await now('Üründe renk denemesi');const before=await p.evaluate(()=>JSON.parse(localStorage.chemlab_dossiers)[0].rows);
  const seen=await p.evaluate(()=>{const d=JSON.parse(localStorage.chemlab_dossiers)[0],w={red_cabbage:1.35,spirulina_acid:.75},s=(g,k)=>CLDesigner.seenLab(CLDossier.pigments(d).map(id=>[id,.5*g*d.rows.find(r=>r.id===id).pct/100/CLEval.NEED[id]*(k?k[id]:1)])).lab.map(v=>v.toFixed(1)).join(' ');return {t:s(d.doses[1]),s:d.doses.map(g=>s(g,w)),names:CLDossier.fields(d,'colour').map(q=>q.label)}});
  await lab(seen.names[0],seen.t);for(const i of [1,2,3])await lab(seen.names[i],seen.s[i-1]);await save();await job.getByText(/Toplam renk gücü aynı kaldı/).waitFor();await fits('fix');await job.getByText('Sıradaki işiniz').scrollIntoViewIfNeeded();await shot('dosya-3');
  await job.getByRole('button',{name:'Düzeltilmiş formülü uygula'}).click();await job.getByText(/Formül sürümü 2/).first().waitFor();assert.notDeepEqual(await p.evaluate(()=>JSON.parse(localStorage.chemlab_dossiers)[0].rows),before);
  await now('1 kg laboratuvar partisi');await p.evaluate(()=>{const a=JSON.parse(localStorage.chemlab_dossiers),d=a[0];d.data.lab={out:'960',ph:'3,2',look:'good',smell:'good',e1:'12,5',std:'62 20 -24'};localStorage.chemlab_dossiers=JSON.stringify(a)});
  // A reload keeps the file and the front page names the job.
  await p.reload({waitUntil:'domcontentloaded'});await p.locator('[data-rd-go=danisman]:visible').first().click();await p.locator('#deskNext').getByText(/Sıradaki işiniz: Üründe renk denemesi/).waitFor();await shot('dosya-4');await p.locator('#deskNext').getByRole('button',{name:'Devam et'}).click();await now('Üründe renk denemesi');
  const again=await p.evaluate(()=>CLDossier.fields(JSON.parse(localStorage.chemlab_dossiers)[0],'colour').map(q=>q.label));await lab(again[1],'88 10 -12');await lab(again[2],'79 19 -22');await lab(again[3],'70 28 -31');for(const k of ['L*','a*','b*'])await set(again[0]+' '+k,'');await set(again[4],'2');await save();
  await now('Isı ve bekleme denemesi');await set('Müşteri rengi ekledikten sonra ürünü ısıtıyor mu?','yes');await lab('Isıtmadan önce L* a* b*','70 20 -22');await lab('Isıtmadan sonra L* a* b*','70 20 -21.5');await set('Saklama koşulu','room');
  await set('Kaçıncı gün','0');await lab('Saklama ölçümü','70 20 -22');await job.getByRole('button',{name:'Bu ölçümü ekle'}).click();await job.getByText(/^0\. gün/).waitFor();await save();
  // The long test runs on while the next job opens.
  await now('Güvenlik analizleri');await job.getByText('Aynı anda sürenler').waitFor();await fits('safe');await shot('dosya-5');
  for(const [k,v] of [['Toplam canlı (kob/g)','50'],['Maya ve küf (kob/g)','10'],['Kurşun (mg/kg)','9'],['Arsenik (mg/kg)','0,1'],['Kadmiyum (mg/kg)','0,05'],['Cıva (mg/kg)','0,01']])await set(k,v);await set('E. coli','none');await set('Salmonella (25 g)','none');await job.getByLabel(/^Özel analizler/).selectOption('yes');await set('Sonuçlar akredite laboratuvardan mı?','yes');await save();
  await job.getByText(/seyreltmeyle çözülmez/).waitFor();assert.equal(await decision('production').getAttribute('data-tone'),'stop');await set('Kurşun (mg/kg)','0,1');await save();
  await now('Üç pilot parti');for(let i=1;i<=3;i++){await set('Lot numarası','GİZLİLOT'+i);await set('Tartılan toplam (kg)','10');await set('Çıkan ürün (kg)','9,6');await set('pH','3,2');await set('Renk gücü, referansla aynı yöntem','12,4');await lab('Aynı seyreltmede L* a* b*','62 20 -24');await set('Görünüş ve koku','good');await set('Bu lotun mikrobiyolojisi','ok');await job.getByRole('button',{name:'Pilot partiyi kaydet'}).click();if(i<3)await job.getByText('Son lot: GİZLİLOT'+i).waitFor()}
  await now('İzin ve etiket');const book=f.locator('details').filter({has:p.locator('summary',{hasText:'Isı ve bekleme denemesi'})});await book.locator('summary').first().click();
  for(const [g,v] of [['7','70 20 -22'],['14','70.5 20 -21.5'],['28','71 19.5 -21']]){await set('Kaçıncı gün',g,book);await lab('Saklama ölçümü',v,book);await book.getByRole('button',{name:'Bu ölçümü ekle'}).click();await book.getByText(new RegExp('^'+g+'\\. gün')).waitFor()}
  await set('7 günde bulanma veya tortu','none',book);await save(book);await decision('production').getByText('Üretime uygun').waitFor();
  await p.getByRole('button',{name:'Üretim kararını onaylıyorum'}).click();await job.getByText(/Onayınız kaydedildi/).waitFor();await decision('production').scrollIntoViewIfNeeded();await fits('production');await shot('dosya-6');
  await set('Gıda kategorisi ve mevzuat maddesi','GİZLİNOT');for(const n of await job.getByLabel(/için sınır türü$/).all())await n.selectOption('qs');await set('HACCP planınız ve işletme kaydınız bu ürünü kapsıyor mu?','yes');await set('Etiket metni ve uyarılar hazır mı?','yes');await set('Yukarıdakileri resmî metinden kendiniz veya danışmanınız doğruladı mı?','yes');await save();
  await now('Maliyet ve fiyat');for(const n of await job.getByLabel(/fiyat \/ kg$/).all())await n.fill('10');await set('Fire (%)','5');await set('İşçilik, enerji, ambalaj / kg','2');await set('Satış kârı (%)','40');await save();await decision('sale').getByText('Satışa uygun').waitFor();await decision('sale').scrollIntoViewIfNeeded();await shot('dosya-7');
  // Lot book: a strong lot is not released, and it says how much base to add.
  await f.locator('summary',{hasText:/^Lot defteri/}).click();await f.locator('summary',{hasText:'Yeni üretim lotu yaz'}).click();const bk=f.locator('details').filter({has:p.locator('summary',{hasText:'Yeni üretim lotu yaz'})}).last();
  await set('Lot numarası','U1',bk);await set('Tartılan toplam (kg)','100',bk);await set('Çıkan ürün (kg)','96',bk);await set('pH','3,2',bk);await set('Renk gücü, referansla aynı yöntem','15',bk);await lab('Aynı seyreltmede L* a* b*','62 20 -24',bk);await set('Görünüş ve koku','good',bk);await bk.getByRole('button',{name:'Üretim lotunu kaydet'}).click();
  await f.locator('summary',{hasText:'Lot defteri · 4'}).click();await f.getByText('U1 · üretim · Düzelt').waitFor();await f.getByText(/19,2 kg kendi taşıyıcısından/).waitFor();await fits('lots');await shot('dosya-8');
  // Only anonymous numbers may leave; names, lots, prices and notes stay.
  await f.locator('.askTeam summary').first().click();await f.getByText('Ne gidiyor?').click();assert.doesNotMatch(await f.locator('.askTeam pre').innerText(),/GİZLİ/);
  await f.getByRole('button',{name:'Dosyayı yazdır veya PDF'}).click();assert.match(await p.evaluate(()=>window.__sheet),/Satış kararı: UYGUN/);
  await f.locator('.askTeam').getByRole('button',{name:'İki uzmana danış'}).click();await p.waitForTimeout(150);assert.doesNotMatch(sent.join(),/GİZLİ/);
  // Backup, delete, restore.
  await p.locator('[data-rd-go=fabrika]:visible').first().click();await p.locator('.factoryTiles [data-tool=dossier]').click();const [dl]=await Promise.all([p.waitForEvent('download'),f.getByRole('button',{name:'Yedeği indir'}).click()]),file=await dl.path();
  await p.evaluate(()=>localStorage.removeItem('chemlab_dossiers'));await p.locator('.factoryTiles [data-tool=dossier]').click();await f.getByText('Yedekten geri yükle').click();await f.getByLabel('Yedek dosyası').setInputFiles(file);await f.getByText(/1 dosya eklendi/).waitFor();assert.equal(await p.evaluate(()=>JSON.parse(localStorage.chemlab_dossiers)[0].lots.length),4);await fits('list');
  // A broken store never breaks the page.
  await p.evaluate(()=>{localStorage.chemlab_dossiers='[{"v":1},null,5]'});await p.reload({waitUntil:'domcontentloaded'});await p.locator('[data-rd-go=danisman]:visible').first().click();await ask.waitFor();assert.equal(await p.locator('#deskNext').isVisible(),false);
  assert.deepEqual(errors,[]);console.log('dossier ok',width);
 }finally{await browser?.close();srv.close()}
}
(async()=>{const w=process.argv[2]?[+process.argv[2]]:[390,1280];await Promise.all(w.map(run));process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
