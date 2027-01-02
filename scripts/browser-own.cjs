'use strict';
// Own raw materials, measured plant numbers, lot trace, full backup, bench sums and the ready customer requests. Synthetic data, no model call.
const assert=require('node:assert/strict'),fs=require('node:fs'),{once}=require('node:events'),{chromium}=require('playwright-core');
const shots=process.env.CHEMLAB_SHOTS;
async function run(width){
 const srv=require('../server').app.listen(0,'127.0.0.1');await once(srv,'listening');const base='http://127.0.0.1:'+srv.address().port;let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.BROWSER_PATH});const phone=width<600;
  const c=await browser.newContext({viewport:{width,height:844},deviceScaleFactor:shots?2:1,serviceWorkers:'block',hasTouch:phone,isMobile:phone,acceptDownloads:true}),errors=[],posts=[];
  await c.route('**/*',r=>{const q=r.request(),u=new URL(q.url());if(u.origin!==base)return r.abort();if(q.method()!=='GET')posts.push(u.pathname+' '+q.postData());
   if(u.pathname==='/api/mentor/status')return r.fulfill({json:{ok:true,openai:false,claude:false,models:{}}});return r.continue()});
  const p=await c.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
  await p.goto(base,{waitUntil:'domcontentloaded'});await p.locator('#deskAsk').waitFor();
  const f=p.locator('.factory:visible'),go=()=>p.locator('.rdSide [data-rd-go=fabrika]').click(),home=()=>p.locator('.rdSide [data-rd-go=danisman]').click(),tile=id=>p.locator('.factoryTiles [data-tool='+id+']'),fld=n=>f.getByLabel(n,{exact:true}),btn=n=>f.getByRole('button',{name:n,exact:true});
  const fits=async at=>{const x=await p.evaluate(()=>({w:document.documentElement.scrollWidth,out:[...document.querySelectorAll('.factory *,.desk *')].filter(n=>n.offsetParent&&!n.closest('pre,.tableWrap,table')&&n.getBoundingClientRect().right>innerWidth+1).slice(0,3).map(n=>n.tagName+'.'+n.className)}));assert.ok(x.w<=width,at+' '+x.w);assert.deepEqual(x.out,[],at)};
  const shot=async(name,full)=>{if(shots)await p.screenshot({path:shots+'/'+name+'-'+width+'.png',fullPage:!!full})};
  // Ready customer requests: every family, one tap each
  await p.getByText('Örnek müşteri talepleri',{exact:false}).click();await p.getByText('Kolon ekstraksiyonu',{exact:true}).waitFor();assert.equal(await p.locator('.deskAsk details[open] h4').count(),16);await fits('samples');await shot('talepler');
  await p.getByRole('button',{name:'Berrak limonata için %8 kurkumin WS',exact:true}).click();await p.getByText('Hesap: 8,42 kg',{exact:false}).first().waitFor();await fits('recipe');
  // Own strength is saved once and the same request is recalculated
  await go();await tile('own').click();await fld('Ham madde').selectOption('curcumin');await f.getByLabel('Renk gücü',{exact:false}).first().fill('80');await f.getByLabel('Tedarikçi lotu (isteğe bağlı)').fill('SENTETİK-K1');await btn('Ham maddemi kaydet').click();
  await f.getByText('lot SENTETİK-K1',{exact:false}).waitFor();await fits('materials');await shot('hammaddelerim',true);
  await f.getByText('Kurutucumun ve kolonumun sayıları').click();await f.getByText('Sprey kurutma partisi yaz').click();
  for(const [k,v] of [['Besleme, kg','100'],['Besleme kuru maddesi, %','32'],['Beslemenin renk gücü, E1%','4'],['Toplanan toz, kg','27'],['Toz nemi, %','4'],['Tozun renk gücü, E1%','11']])await fld(k).fill(v);
  await f.getByRole('button',{name:/partiyi kaydet/i}).first().click();await f.getByText('son 1 parti',{exact:false}).first().waitFor();await fits('plant');await shot('fabrikam',true);
  await home();await p.locator('#deskAsk').fill('Berrak limonata için %8 kurkumin WS');await p.locator('.deskGo').click();
  await p.getByText('gücüyle hesaplandı',{exact:false}).first().waitFor();await p.getByText('10 kg × %80',{exact:false}).first().waitFor();await shot('kendi-gucum');
  // Bench sums
  await go();await tile('measure').click();await f.getByRole('button',{name:/Küçük hesaplar/}).click();await f.getByText('Brix çevirme: renk gücü başka Brix’te kaç olur?').click();
  await fld('Ölçülen renk gücü').fill('5');await fld('Ölçtüğünüz Brix').fill('15');await fld('İstenen Brix').fill('65');await f.locator('details[open]').getByRole('button',{name:'Hesapla',exact:true}).click();await f.getByText('65 °Bx’te ≈ 21,67').waitFor();
  await f.getByText('Seyreltme: partiye kaç kg renk koyayım?').click();await fld('Elinizdeki renk gücü').fill('20');await fld('İstenen renk gücü').fill('5');await f.locator('details[open]').first().getByRole('button',{name:'Hesapla',exact:true}).click();await f.getByText('25 kg renk, 75 kg taşıyıcı').waitFor();
  await f.getByText('Çeşnideki toplam tuz').click();await f.getByLabel('Tuz, karışımdaki payı %').fill('20');await f.getByLabel('Hidrolize protein, karışımdaki payı %').fill('10');await f.getByLabel('Hidrolize protein, tuz oranı %').fill('50');await btn('Tuzu hesapla').click();await f.getByText('toplam tuz %25',{exact:false}).waitFor();await fits('sums');await shot('kucuk-hesaplar',true);
  // Lot trace
  await p.evaluate(()=>{const X=window.CLDossier,d=X.create(window.CLMentor.design('İçecek için mor renklendirici'),0,{market:'TR'});d.lots.push({no:'P-7',type:'pilot',raw:'konsantre K-12',to:'M-9',kg:'20',out:'19'});localStorage.setItem('chemlab_dossiers',JSON.stringify([d]))});
  await p.reload({waitUntil:'domcontentloaded'});await p.locator('#deskAsk').waitFor({state:'attached'});await go();await tile('own').click();await f.getByText('Lot izi: nereye gitti, neyden yapıldı?').click();await fld('Lot numarası veya müşteri kodu').fill('k-12');await btn('İzi bul').click();await f.getByText('Kime gitti: M-9').waitFor();await fits('trace');await shot('lot-izi');
  // Full backup: down, lose the record, back again; keys never leave
  await p.evaluate(()=>localStorage.setItem('chemlab_access_token','synthetic-key'));await f.getByText('Tam yedek',{exact:true}).click();const [file]=await Promise.all([p.waitForEvent('download'),btn('Tam yedeği indir').click()]),path=await file.path(),text=fs.readFileSync(path,'utf8');
  assert.match(text,/chemlab_own_v1/);assert.match(text,/chemlab_dossiers/);assert.ok(!/synthetic-key/.test(text));await p.evaluate(()=>{localStorage.removeItem('chemlab_own_v1')});
  await f.getByText('Yedekten geri yükle').click();await f.getByLabel('Tam yedek dosyası').setInputFiles({name:'y.json',mimeType:'application/json',buffer:Buffer.from(text)});await f.getByText('1 eksik kayıt eklendi',{exact:false}).waitFor();assert.ok(await p.evaluate(()=>localStorage.getItem('chemlab_own_v1').includes('curcumin')));await fits('backup');
  // A sentence opens the right tool
  await home();await p.locator('#deskAsk').fill('lot izi bul');await p.locator('.deskGo').click();await p.locator('.factory[data-tool=own]:visible').first().waitFor();
  assert.ok(posts.every(x=>x.startsWith('/api/mentor/desk ')),'only the coded brief of a design may go: '+posts);assert.ok(!/SENTET|assay|"80"|:80[,}]|collected|plant|K-12|M-9/.test(posts.join()),posts.join().slice(0,600));assert.deepEqual(errors,[]);
 }finally{await browser?.close();srv.close()}
}
(async()=>{await Promise.all([390,1280].map(run));console.log('own ok');process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
