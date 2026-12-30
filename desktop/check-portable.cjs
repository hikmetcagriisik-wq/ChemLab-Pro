'use strict';
// Only synthetic sessions and an ephemeral device directory. No commercial archive or provider.
const {once}=require('node:events'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),http=require('node:http');
const assert=require('node:assert/strict');
const {launch}=require('./start');
async function main(){
 const home=fs.mkdtempSync(path.join(os.tmpdir(),'chemlab-check-'));
 const start=async()=>{
  const srv=launch({home,open:false,offline:true});
  const [link]=await once(srv,'ready');
  assert.equal(srv.address().address,'127.0.0.1');
  return {srv,link,origin:new URL(link).origin};
 };
 const close=srv=>{srv.closeAllConnections();return new Promise(resolve=>srv.close(resolve))};
 const {srv,origin,link}=await start();
 try{
  const first=await fetch(link,{redirect:'manual'});
  assert.equal(first.status,303);
  const flags=first.headers.get('set-cookie');
  assert.match(flags,/HttpOnly/);assert.match(flags,/SameSite=Strict/);
  const headers={cookie:flags.split(';')[0]};
  assert.equal((await fetch(link,{redirect:'manual'})).status,403);
  assert.equal((await fetch(origin)).status,403);
  assert.equal((await fetch(origin,{headers})).status,200);
  const book=origin+'/kilavuz';
  assert.equal((await fetch(book)).status,403);
  assert.equal((await fetch(book,{headers:{...headers,origin:'https://example.org'}})).status,403);
  const help=await fetch(book,{headers});
  assert.equal(help.status,200);
  const pdf=fs.existsSync(path.join(__dirname,'../Kilavuz.pdf'));
  assert.equal(help.headers.get('content-type'),pdf?'application/pdf':'text/plain; charset=utf-8');
  assert.ok(Buffer.from(await help.arrayBuffer()).equals(fs.readFileSync(path.join(__dirname,pdf?'../Kilavuz.pdf':'../docs/studyo-v171.md'))));
  assert.equal((await fetch(origin,{headers:{...headers,origin:'https://example.org'}})).status,403);
  await new Promise((resolve,reject)=>http.get(origin,{headers:{...headers,host:'example.org'}},res=>{
   res.resume();res.statusCode===403?resolve():reject(Error('host'));
  }).on('error',reject));
  for(const route of ['ai','research','personal/login','expert','openai/status','project-sync/push']){
   const r=await fetch(origin+'/api/'+route,{method:'POST',headers:{...headers,origin,'content-type':'application/json'},body:'{}'});
   assert.equal(r.status,403,route);
  }
  const state=await (await fetch(origin+'/api/health',{headers})).json();
  assert.equal(state.providers.openai,false);assert.equal(state.providers.gemini,false);
  if(process.env.CHEMLAB_TEST_BROWSER){
   const {chromium}=require('playwright-core'),browser=await chromium.launch({executablePath:process.env.BROWSER_PATH});
   const otherHome=path.join(home,'edge');
   const other=launch({home:otherHome,open:false,offline:true});
   const [browserLink]=await once(other,'ready');
   try{
    const context=await browser.newContext({serviceWorkers:'block',viewport:{width:390,height:852}});
    const page=await context.newPage(),errors=[];
    page.on('pageerror',()=>errors.push('browser'));
    await page.route('**/*',r=>r.request().url().startsWith(new URL(browserLink).origin+'/')?r.continue():r.abort());
    await page.goto(browserLink);
    assert.equal(page.url(),new URL(browserLink).origin+'/');
    await page.locator('#rdAim-idea').click();
    await page.locator('#universalBrief').fill('Berrak mor içecek pH 3,4, 250 kg');
    await page.getByRole('button',{name:'Yerel fikirleri incele'}).click();
    await page.getByRole('button',{name:'Pilot 2 taslağını aç'}).click();
    assert.equal(await page.evaluate(()=>window.ChemExpert.latest().brief.known.batchKg),250);
    assert.deepEqual(errors,[]);
    console.log('Portable Edge local pilot and 250 kg transfer OK');
   }finally{await browser.close();await close(other);fs.unlinkSync(path.join(otherHome,'device.json'));fs.rmdirSync(otherHome)}
  }
 }finally{await close(srv)}
 const next=await start();
 try{
  assert.equal(next.origin,origin);assert.notEqual(next.link,link);
  // A pooled fetch socket can belong to the just-closed listener. Verify both
  // tickets over fresh connections to the restarted server without redirects.
  const fresh=url=>new Promise((resolve,reject)=>{
   http.get(url,{agent:false},res=>{
    res.on('end',()=>resolve(res.statusCode));res.on('error',reject);res.resume();
   }).on('error',reject);
  });
  assert.equal(await fresh(link),403);
  assert.equal(await fresh(next.link),303);
  assert.equal(await fresh(next.link),403);
 }finally{await close(next.srv)}
 fs.unlinkSync(path.join(home,'device.json'));fs.rmdirSync(home);
 console.log('Loopback, one-time ticket, Host, Origin, protected cookie, local-only routes and restart OK');
}
main().catch(e=>{console.error('Portable check failed',e.code||e.name,e.stack?.split('\n').find(s=>s.includes('check-portable.cjs:'))?.match(/:\d+:\d+/)?.[0]);process.exitCode=1});
