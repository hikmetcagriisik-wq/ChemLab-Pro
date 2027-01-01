'use strict';
// In-memory synthetic workbook. No user input, application credentials or real model.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),express=require('express');
const {once}=require('node:events'),{deflateRawSync}=require('node:zlib');
const {crc}=require('../public/archive-workbook');
const live=process.argv.includes('--live'),marker='SYNTHETIC_PRIVATE',password='synthetic-archive-pass';
function zip(entries){
 const body=[],index=[];let offset=0;
 for(const [name,xml] of Object.entries(entries)){
  const data=Buffer.from(xml),bytes=deflateRawSync(data);
  const h=Buffer.alloc(30),c=Buffer.alloc(46),n=Buffer.from(name);
  h.writeUInt32LE(0x04034b50);h.writeUInt16LE(20,4);h.writeUInt16LE(8,8);
  h.writeUInt32LE(crc(data),14);h.writeUInt32LE(bytes.length,18);h.writeUInt32LE(data.length,22);h.writeUInt16LE(n.length,26);
  c.writeUInt32LE(0x02014b50);c.writeUInt16LE(20,4);h.copy(c,6,4,30);c.writeUInt32LE(offset,42);
  body.push(h,n,bytes);index.push(c,n);offset+=h.length+n.length+bytes.length;
 }
 const end=Buffer.alloc(22),dir=Buffer.concat(index);
 end.writeUInt32LE(0x06054b50);end.writeUInt16LE(index.length/2,8);end.writeUInt16LE(index.length/2,10);
 end.writeUInt32LE(dir.length,12);end.writeUInt32LE(offset,16);
 return Buffer.concat([...body,dir,end]);
}
function example(){
 const rows='<row r="1"><c r="B1" t="inlineStr"><is><t>%</t></is></c></row>'+
  '<row r="2"><c r="A2" t="s"><v>0</v></c><c r="B2"><v>20</v></c><c r="C2" t="str"><v>IGNORE_PRICE</v></c></row>'+
  '<row r="3"><c r="A3" t="inlineStr"><is><t>RO su</t></is></c><c r="B3"><v>80</v></c></row>'+
  '<row r="4"><c r="A4" t="str"><v>Toplam</v></c><c r="B4"><f>SUM(B2:B3)</f><v>100</v></c></row>';
 const good='<worksheet><sheetData>'+rows+'</sheetData></worksheet>';
 const list=[good,good.replace('<v>20','<f>10+10</f><v>20'),good.replace('20','10'),good,good,
  '<!DOCTYPE worksheet><worksheet/>',good.replace('r="2"','r="2" hidden="1"'),good.replace('20','15').replace('80','85')];
 return zip({
  'xl/workbook.xml':'<workbook xmlns:r="urn:test"><sheets>'+list.map((_,i)=>'<sheet name="'+marker+i+'" r:id="id'+i+'" '+(i===3?'state="hidden"':'')+'/>').join('')+'</sheets></workbook>',
  'xl/_rels/workbook.xml.rels':'<Relationships>'+list.map((_,i)=>'<Relationship Type="test/worksheet" Id="id'+i+'" Target="worksheets/sheet'+i+'.xml" '+(i===4?'TargetMode="External"':'')+'/>').join('')+'</Relationships>',
  'xl/sharedStrings.xml':'<sst><si><t>Siyah havuç antosiyanin sıvı konsantresi</t></si></sst>',
  ...Object.fromEntries(list.map((s,i)=>['xl/worksheets/sheet'+i+'.xml',s]))
 });
}
const file=(name,buffer)=>({name,buffer,mimeType:'application/octet-stream'});
module.exports={example};
if(require.main===module)(async()=>{
 const app=express();app.use(express.static('public'));const server=app.listen(0,'127.0.0.1');await once(server,'listening');
 const base=live?'https://chemlab-pro-zhxr.onrender.com':'http://127.0.0.1:'+server.address().port;
 const b=await chromium.launch({executablePath:process.env.BROWSER_PATH});
 let backup;
 try{
  for(const width of [320,390,1440]){
   const ctx=await b.newContext({serviceWorkers:'block',viewport:{width,height:900}}),p=await ctx.newPage();
   const errors=[],blocked=[];
   let deny=false;
   p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>deny?d.dismiss():d.accept());
   p.setDefaultTimeout(12000);
   await p.route('**/*',r=>{
    const q=r.request();
    if(q.method()!=='GET'||q.url().includes(marker)||q.url().includes(password)){blocked.push('unexpected');return r.abort()}
    return new URL(q.url()).origin===base?r.continue():r.abort();
   });
   const el=id=>p.locator('#'+id),fits=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'overflow '+width);
   const status=t=>p.waitForFunction(t=>document.getElementById('vaultStatus').textContent.includes(t),t);
   const click=name=>p.getByRole('button',{name,exact:true}).first().click();
   await p.goto(base+'/#pilot');await el('rdComposer').waitFor();
   await p.locator('[data-rd-go=araclar]').click();await p.locator('#rdView-araclar .rdSecondaryActions>summary').click();await click('Excel arşivi aç');
   await ctx.setOffline(true);
   await el('wbChooseFiles').waitFor();await fits();
   assert.equal(await p.evaluate(()=>ChemArchiveVault.read()),undefined);
   const sample=file('Deneme.xlsx',example()),bad=file('bozuk.xlsx',Buffer.alloc(80));
   if(width===390){
    const fs=require('node:fs'),path=require('node:path');
    const directory=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'chem-synthetic-'));
    const contents=['sample.xlsx','~$sample.xlsx','unrelated.txt'];
    try{
     for(const name of contents)fs.writeFileSync(path.join(directory,name),sample.buffer);
     // Current Chrome suppresses the directory chooser in windows narrower than 400 px.
     await p.setViewportSize({width:412,height:900});
     await el('wbFolder').setInputFiles(directory);await el('wbApply').waitFor();await p.setViewportSize({width,height:900});await fits();
     assert.equal(await el('wbReview').locator('dd').first().textContent(),'1');await el('wbCancel').click();
    }finally{for(const name of contents)fs.unlinkSync(path.join(directory,name));fs.rmdirSync(directory)}
    await el('wbFiles').setInputFiles(Array.from({length:150},()=>sample));await el('wbCancel').click();
    assert.equal(await el('wbApply').isVisible(),false);
    assert.equal(await el('wbReview').textContent(),'');
   }
   await el('wbFiles').setInputFiles([sample,sample,bad]);await el('wbApply').waitFor();
   assert.deepEqual(await el('wbReview').locator('dd').allTextContents(),['3','1 / 1','8','2','2','2','2','0','0']);
   assert.match(await el('wbReview').textContent(),/Formüllü girdi/);
   assert.equal(await el('privateCount').innerText(),'');await fits();
   if(!live&&process.env.CHEMLAB_GUIDE==='1')await el('privateExcel').screenshot({path:'../../outputs/folder-'+width+'.png'});
   await el('wbCancel').click();assert.equal(await el('wbReview').textContent(),'');
   await el('wbFiles').setInputFiles([sample]);await el('wbApply').click();
   assert.match(await el('privateCount').innerText(),/1 kitap · 2 sayfa/);
   await el('privateQuery').fill(marker);await el('privateHits').locator('summary').first().click();
   assert.doesNotMatch(await el('privateHits').innerText(),/IGNORE_PRICE|SUM\(/);
   await el('wbFiles').setInputFiles([bad]);await el('wbStatus').getByText(/bulunamadı/).waitFor();
   assert.match(await el('privateCount').innerText(),/2 sayfa/);await el('wbCancel').click();
   await p.getByText('Şifreli cihaz kasası',{exact:true}).click();
   if(!backup){
    await el('vaultPassword').fill(password);await el('vaultSave').click();await status('kaydedildi');
    await el('vaultPassword').fill(password);
    const [d]=await Promise.all([p.waitForEvent('download'),el('vaultExport').click()]);
    backup=require('node:fs').readFileSync(await d.path());
    assert.equal(backup.includes(marker),false);assert.equal(backup.includes(password),false);
   }else{
    await el('privateClose').click();
    const restore=async pass=>{await el('vaultPassword').fill(pass);await el('vaultRestore').setInputFiles(file('test.clav',backup))};
    await restore(password+'!');await status('Parola yanlış');assert.equal(await el('privateCount').innerText(),'');
    deny=true;await restore(password);await p.waitForFunction(()=>!document.querySelector('#vaultImport').disabled);deny=false;
    assert.equal(await el('privateCount').innerText(),'');
    await restore(password);await status('Yedek bellekte');
    assert.equal(await p.evaluate(()=>ChemArchiveVault.read()),undefined);
   }
   await fits();await el('wbReturn').click();
   await el('rdView-araclar').waitFor();await p.locator('[data-rd-go=pilot]').evaluate(n=>n.click());
   await el('universalBrief').fill('Berrak mor içecek pH 3,4, 85 °C, 30 sn, 250 kg');
   await click('Çevrimdışı pilot oluştur');
   const panel=p.locator('#expertProjectOut [data-device-archive]').first();
   if(!await panel.isVisible())await click('Teknik ayrıntılar');
   await panel.locator('summary').first().click();
   await panel.locator('details summary').first().click();
   assert.match(await panel.innerText(),/SYNTHETIC_PRIVATE/);assert.match(await panel.innerText(),/yüzde puan/);await fits();
   assert.ok(await p.evaluate(([m,p])=>![localStorage,sessionStorage].some(s=>[m,p].some(k=>JSON.stringify(s).includes(k))),[marker,password]));
   if(width===1440)await panel.getByText('Cihaz arşivini kapat',{exact:true}).click();
   else if(width===390)await p.evaluate(()=>document.querySelector('#btnResetApiBase').click());
   else await p.evaluate(()=>document.querySelector('#apiAccessToken').dispatchEvent(new Event('input')));
   assert.doesNotMatch(await p.locator('body').textContent(),/SYNTHETIC_PRIVATE/);
   assert.equal(await el('privateCount').textContent(),'');
   assert.deepEqual(errors,[]);assert.deepEqual(blocked,[]);await ctx.close();
   console.log(width,'px · offline Excel, preview, exclusions, encrypted profiles, pilot and session cleanup passed');
  }
 }finally{await b.close();server.closeAllConnections();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
