'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const crypto=require('node:crypto');
const fs=require('node:fs/promises');
const path=require('node:path');
const os=require('node:os');

async function main(){
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'chem-browser-sync-'));
  const token=crypto.randomBytes(32).toString('hex');
  const password='synthetic-pass-'+crypto.randomUUID();
  process.env.CHEMLAB_SYNC_DIRECTORY=dir;
  process.env.CHEMLAB_SYNC_ACCOUNTS=JSON.stringify([{space:'synthetic',mode:'write',sha256:crypto.createHash('sha256').update(token).digest('hex')}]);
  process.env.NODE_ENV='test';
  const {app}=require('../server');
  const server=app.listen(0,'127.0.0.1');
  await new Promise(resolve=>server.once('listening',resolve));
  const origin='http://127.0.0.1:'+server.address().port;
  let browser;
  const errors=[],traffic=[];
  try{
    browser=await chromium.launch({headless:true,...(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{channel:'msedge'})});
    const pageFor=async width=>{
      const profile=await browser.newContext({viewport:{width,height:850},serviceWorkers:'block'});
      const p=await profile.newPage();
      p.setDefaultTimeout(7000);
      p.on('pageerror',e=>errors.push(e.name));
      p.on('dialog',dialog=>dialog.accept());
      await p.route('**/*',route=>{
        const r=route.request(),u=new URL(r.url());
        if(u.origin!==origin)return route.abort();
        if(u.pathname.startsWith('/api/project-sync/')){
          if(r.method()==='POST'){
            const payload=r.postDataBuffer();
            traffic.push(payload?.slice(0,13).toString()==='CLP-PROJECT-1'&&
              !payload.includes('SyntheticSample')&&!payload.includes(password)&&!payload.includes(token));
          }
        }else if(u.pathname.startsWith('/api/')&&u.pathname!=='/api/health')return route.abort();
        return route.continue();
      });
      await p.goto(origin);
      await p.locator('#universalBrief').fill('SyntheticSample pH 3,4');
      await p.locator('[data-tab="projects"]').click();
      await p.locator('#projectSync summary').click();
      await p.locator('#project_title').waitFor();
      return p;
    };
    const a=await pageFor(1440),b=await pageFor(390);
    async function write(page,fields,seq){
      for(const [k,v] of Object.entries(fields))await page.locator('#project_'+k).fill(v);
      await page.locator('#projectSubmit').click();
      await page.waitForFunction(seq=>document.getElementById('projectFeedback').textContent.includes('#'+seq+' '),seq);
    }
    const auth=async(p,pass=password)=>{
      await p.locator('#syncToken').fill(token);
      await p.locator('#syncPass').fill(pass);
    };
    const check=async(p,phrase)=>{
      try{await p.waitForFunction(s=>document.getElementById('syncStatus').textContent.includes(s),phrase)}
      catch{throw Error('Expected '+phrase+', got '+(await p.locator('#syncStatus').textContent()).slice(0,150))}
      assert.equal(await p.locator('#syncPass').inputValue(),'');
      assert.equal(await p.locator('#syncToken').inputValue(),'');
    };
    const sync=async(p,phrase,pass=password)=>{
      await auth(p,pass);await p.locator('#syncNow').click();await check(p,phrase);
    };
    await write(a,{title:'SyntheticSample'},1);
    const id=await a.locator('#syncId').inputValue();
    assert.ok(id);
    await a.locator('#projectOp').selectOption('sample');
    await write(a,{code:'sample',lot:'lot',owner:'QC',due:'2027-01-10',acceptance:'synthetic'},2);
    await sync(a,'Sunucu sürümü 1');
    await b.locator('#syncId').fill(id);
    await sync(b,'Yedek açılamadı','another-test-password');
    assert.equal(await b.locator('#projectPick').inputValue(),'');
    await sync(b,'2 kayıt alındı');
    assert.equal(await b.locator('#projectPick').inputValue(),id);
    const observe=async(p,result,seq)=>{
      await p.locator('#projectOp').selectOption('observation');
      await p.locator('#project_sampleId').selectOption({index:1});
      await write(p,{method:'Test',result,owner:'QC'},seq);
    };
    await observe(a,'A111',3);await observe(b,'B222',3);
    await sync(a,'Sunucu sürümü 2');
    await sync(b,'1 kayıt alındı · 1 kayıt gönderildi');
    await a.locator('#syncAuto').check();
    await sync(a,'Otomatik eşitleme açık');
    for(const p of [a,b]){
      const text=await p.locator('#projectHistory').textContent();
      assert.match(text,/A111/);assert.match(text,/B222/);
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      const stored=await p.evaluate(()=>JSON.stringify([sessionStorage,localStorage]));
      assert.ok(!stored.includes(password)&&!stored.includes(token));
    }
    await observe(a,'A333',5);
    await check(a,'Sunucu sürümü 4');
    await a.locator('#syncStop').click();
    await sync(b,'Sunucu sürümü 4');
    assert.match(await b.locator('#projectHistory').textContent(),/A333/);
    await auth(b);
    await b.locator('#syncRevision').fill('1');
    await b.locator('#syncHistory').click();
    await check(b,'Sürüm doğrulandı');
    const download=b.waitForEvent('download');
    await b.locator('#syncDownload').click();
    const file=await download;
    const saved=await require('../public/projects').decrypt(new Uint8Array(await fs.readFile(await file.path())),password);
    assert.equal(saved.version,2);
    for(const p of [a,b]){
      await p.locator('#projectOp').selectOption('sample');
      await write(p,{code:'duplicate',lot:'lot',owner:'QC',due:'2027-01-11',acceptance:'synthetic'},6);
    }
    await sync(a,'Sunucu sürümü 5');
    await sync(b,'daha önce kullanılmış');
    assert.equal(await b.locator('#syncDownload').isVisible(),true);
    assert.equal(await b.locator('#projectHistory').locator('text=duplicate').count()>0,true);
    assert.equal(traffic.length,5);assert.ok(traffic.every(Boolean));
    assert.deepEqual(errors,[]);
    console.log('Two isolated Edge profiles · encrypted push, pull, conflict merge, auto-save and v1 download OK');
  }finally{
    await browser?.close();server.close();
    await fs.rm(dir,{recursive:true,force:true});
  }
}
main().catch(e=>{console.error(e.message.slice(0,260));process.exitCode=1});

