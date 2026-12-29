'use strict';
// Isolated Windows server with synthetic Responses. Only loopback is allowed.
const {chromium}=require('playwright-core'),path=require('node:path'),assert=require('node:assert/strict');
const simulate=require('./windows-api-fixture.cjs');
async function run(width){
 const root=path.resolve(process.argv[3]||'.'),production=width===1440;
 const guide=process.env.CHEMLAB_REVIEW_GUIDE==='1';
 const server=await simulate(root,20,rows=>{
  for(const x of rows.slice()){
   if(width===320&&x.role==='safety')rows.push({role:'safety',disposition:'hold'});
   if(width===390&&['chemistry','process'].includes(x.role)){
    const low=x.role==='process'?5:3;
    x.ranges=[{metric:'ph',stage:'application',unit:'pH',kind:'boundary',low,high:low+1}];
   }
   if(production&&x.role==='stability')x.disposition='review';
  }
 });
 if(!production)server.deny(429,3);
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.BROWSER_PATH});
  const ctx=await browser.newContext({viewport:{width,height:910},serviceWorkers:'block'});
  const p=await ctx.newPage(),errors=[],posts=[];p.setDefaultTimeout(16000);
  await ctx.route('**/*',r=>{
   const q=r.request(),url=new URL(q.url());
   if(url.origin!==server.origin)return r.abort();
   if(q.method()==='POST')posts.push(url.pathname);
   return r.continue();
  });
  const click=name=>p.getByRole('button',{name,exact:true}).first().click();
  p.on('pageerror',e=>errors.push(e.name));p.on('dialog',d=>d.accept());
  await p.goto(server.link);
  await p.getByText(/Windows · OpenAI API · gpt-test-local/).first().waitFor();
  const brief=p.locator('#universalBrief'),out=p.locator('#expertProjectOut');
  const active=()=>p.evaluate(()=>localStorage.getItem('chemlab_active_rd_v2'));
  let previous=null;
  if(production){
   await brief.fill('Mayonez sos üret');
   await click('Çevrimdışı pilot oluştur');
   await out.locator('.expertRecipe').first().waitFor();
   previous=await active();assert.ok(previous);
   await p.locator('#rdEditRequest').click();
  }else await click('Fikir geliştir');
  await brief.fill('Berrak mor içecek, pH 3,4, 85 °C, 30 sn, 250 kg');
  await click(production?'AI ile 100 kg reçete oluştur':'OpenAI ile fikir geliştir');
  await out.locator('.rdRoleStatus').first().waitFor();
  assert.equal(await active(),previous);
  let panel=out;
  if(!production){
   assert.equal(await out.getByRole('button',{name:'Ara notlarla yerel pilota geç'}).count(),0);
   await p.reload();panel=p.locator('#expertRecovery');
   await panel.locator('summary').first().click();
   assert.equal(await panel.getByRole('button',{name:'Ara notlarla yerel pilota geç'}).count(),0);
   const saved=await p.evaluate(async()=> (await StudioJobs.restore()).snapshot.checkpoint.assessment);
   assert.equal(saved.state,'hold');assert.equal(saved.pending,1);
   assert.equal(saved.roles.find(r=>r.panel===2).state,'missing');
   assert.equal(saved.roles.find(r=>r.panel===3).state,'pending');
   if(width===320)assert.ok(saved.roles.some(x=>!x.received&&x.state==='hold'));
   if(width===390)assert.equal(saved.conflicts[0].kind,'conflict');
  }
  const status=panel.locator('.rdRoleStatus').first();await status.waitFor();
  assert.equal(await status.getAttribute('data-state'),production?'review':'hold');
  if(width===390){
   assert.match(await status.innerText(),/Ortak aralık yok/);
   if(guide)await status.screenshot({path:'../../outputs/review-v161.png'});
  }
  await status.locator('summary').click();
  assert.ok(await status.locator('.rdRoleRow[data-state='+(production?'review':'hold')+']').count());
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
  assert.equal(server.calls.length,production?4:3);assert.deepEqual(posts,['/api/expert/preview','/api/expert']);
  assert.deepEqual(errors,[]);
  if(production){
   await click('Önceki çalışmaya dön');
   await out.locator('.expertRecipe').first().waitFor();
   assert.deepEqual(JSON.parse(await active()).data,JSON.parse(previous).data);
  }
  console.log(width+' px · '+(production?'incomplete review, no synthesis, previous pilot preserved':width===390?'conflicting pH bounds after reload':'duplicate safety hold after reload')+' OK');
 }finally{await browser?.close();await server.stop()}
}
if(process.argv[2])run(Number(process.argv[2])).catch(e=>{console.error(e.name,e.stack?.split('\n').filter(s=>s.includes('browser-assessment.cjs')).join(' '));process.exitCode=1});
else for(const w of [320,390,1440]){
 const child=require('node:child_process').spawnSync(process.execPath,[__filename,String(w)],{stdio:'inherit',windowsHide:true});
 if(child.status!==0){process.exitCode=1;break}
}
