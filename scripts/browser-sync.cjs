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
              !payload.includes('Tube-QC')&&!payload.includes('Trial-Condition')&&!payload.includes('Pilot-X')&&!payload.includes('SyntheticSample')&&!payload.includes(password)&&!payload.includes(token));
          }
        }else if(u.pathname.startsWith('/api/')&&u.pathname!=='/api/health')return route.abort();
        return route.continue();
      });
      await p.goto(origin+'/#laboratuvar');await p.locator('body.rd-legacy').waitFor();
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
    await a.locator('#projectOp').selectOption('sample');
    await write(a,{code:'Pilot-X',lot:'TrialLot',owner:'QC',due:'2027-01-11',acceptance:'synthetic'},6);
    const engine=require('../public/projects');
    const stamp=new Date().toISOString();
    const entry=(candidate,abs,commercialForm,dosePct)=>{
      const spectrum={sampleCode:'S-'+candidate,methodCode:'Test-Method',window:{instrument:'Lab',low:0.1,high:0.7},
        pigment:'anthocyanin',solvent:'Water',wavelength:520,massG:1,prepVolume:100,pathLength:1,df:1,abs,blank:0};
      return {candidate,commercialForm,dosePct,spectrum,ph:3,asIs:engine.spectrum(spectrum).asIs};
    };
    const colour=engine.trialColour({space:'cie',standard:[51,-2,1],sample:[52,-1,1],referenceCode:'sample',
      sampleCode:'Pilot-X',method:'Trial-Condition',limit:3});
    const record={schema:'chemlab.offer-trial.v2',exportedAt:stamp,previousColours:[],performanceDeclared:false,
      reference:entry('A',0.2,'liquid_concentrate','0.1'),trial:entry('B',0.4,'extract_powder','0.05'),colour:{...colour,recordedAt:stamp}};
    await a.locator('#projectOp').selectOption('offerTrial');
    await a.locator('#project_trialFile').setInputFiles({name:'pilot.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(record))});
    await write(a,{owner:'Operator'},7);
    await a.locator('#projectOp').selectOption('phase');
    await a.locator('#project_sampleId').selectOption({index:1});
    await a.locator('#project_band').selectOption('oil');
    await a.locator('#project_direction').selectOption('O/W');
    await write(a,{method:'Tube-QC',oil:'1',water:'4',layer:'2',total:'50',temp:'4',hours:'24',limit:'3',owner:'QC'},8);
    await sync(a,'Sunucu sürümü 5');
    await sync(b,'Sunucu sürümü 5');
    assert.match(await b.locator('#projectHistory').textContent(),/Pilot-X.*Trial-Condition.*CIELAB ΔE00/);
    assert.match(await b.locator('#trackedProjectReport').textContent(),/Doz %0.05/);
    assert.match(await b.locator('#projectTrends').textContent(),/Tube-QC.*Üst serbest yağ.*24 saat .*%4 .*İnceleme bekliyor/);
    assert.equal(await b.locator('#projectTrends [data-criterion="separation"]').count(),1);

    for(const p of [a,b]){
      await p.locator('#projectOp').selectOption('sample');
      await write(p,{code:'duplicate',lot:'lot',owner:'QC',due:'2027-01-11',acceptance:'synthetic'},9);
    }
    await sync(a,'Sunucu sürümü 6');
    await sync(b,'daha önce kullanılmış');
    assert.equal(await b.locator('#syncDownload').isVisible(),true);
    assert.equal(await b.locator('#projectHistory').locator('text=duplicate').count()>0,true);
    assert.equal(traffic.length,6);assert.ok(traffic.every(Boolean));
    assert.deepEqual(errors,[]);
    console.log('Two isolated Edge profiles · encrypted phase and colour measurements, push, pull, conflict merge, auto-save and v1 download OK');
  }finally{
    await browser?.close();server.close();
    await fs.rm(dir,{recursive:true,force:true});
  }
}
main().catch(e=>{console.error(e.message.slice(0,260));process.exitCode=1});

