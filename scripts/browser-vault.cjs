'use strict';
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),express=require('express');
const app=express();app.use(express.static('public'));const srv=app.listen(0,'127.0.0.1');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH});
 try{
  const p=await browser.newPage({serviceWorkers:'block',viewport:{width:390,height:844}});
  const origin='http://127.0.0.1:'+srv.address().port;
  const marker='PRIVATE_SYNTHETIC_VAULT_CONTENT',password='test-unique-long-password';
  await p.route('**/*',r=>{
   const q=r.request();assert(!q.url().includes(marker));assert(!(q.postData()||'').includes(marker));assert(!(q.postData()||'').includes(password));
   return q.url().startsWith(origin+'/')?r.continue():r.abort();
  });
  p.on('dialog',d=>d.accept());await p.goto(origin+'/#laboratuvar');await p.locator('body.rd-legacy').waitFor();
  const archive=()=>p.locator('[data-tab=archive]').click();
  const expand=()=>p.locator('summary').filter({hasText:'Şifreli cihaz kasası'}).click();
  const status=async text=>p.waitForFunction(t=>document.getElementById('vaultStatus').textContent.includes(t),text);
  await archive();await expand();
  await p.locator('#privateFile').setInputFiles({name:'synthetic.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({workbooks:[{sheets:[{name:marker,rows:[['Su',100]]}]}]}))});
  await p.waitForFunction(()=>document.getElementById('privateCount').textContent.includes('1 kitap'));
  await p.locator('#vaultPassword').fill(password);await p.locator('#vaultSave').click();await status('kaydedildi');
  assert.equal(await p.evaluate(async marker=>{const r=await ChemArchiveVault.read();return Object.keys(r).sort().join(',')==='ciphertext,iv,salt,version'&&!JSON.stringify(r).includes(marker)&&!JSON.stringify(localStorage).includes(marker);},marker),true);
  await p.locator('#privateClose').click();assert.equal(await p.locator('#privateCount').innerText(),'');
  await p.reload();await archive();await expand();await status('şifreli arşiv var');
  await p.locator('#vaultPassword').fill('incorrect-long-password');await p.locator('#vaultUnlock').click();await status('Parola yanlış');
  assert.equal(await p.locator('#privateCount').innerText(),'');
  await p.locator('#vaultPassword').fill(password);await p.locator('#vaultUnlock').click();await status('arşiv açıldı');
  await p.locator('#privateQuery').fill(marker);assert.match(await p.locator('#privateHits').innerText(),/PRIVATE_SYNTHETIC/);
  await p.locator('#vaultDelete').click();await status('arşiv silindi');
  assert.equal(await p.evaluate(async()=>await ChemArchiveVault.read()),undefined);
  assert.equal(await p.locator('#privateCount').innerText(),'');
  console.log('Encrypted archive mobile Chromium: import, persistence, wrong password, unlock, search, delete, no raw network payload passed.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>srv.close());
