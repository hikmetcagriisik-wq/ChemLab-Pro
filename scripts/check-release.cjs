
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {parseArgs}=require('node:util');
const root=path.join(__dirname,'../public');
const read=file=>fs.readFileSync(path.join(root,file),'utf8').replace(/\r\n/g,'\n');
function check(ok,message){if(!ok)throw Error(message)}

function assets(){
  const declaration=read('sw.js').match(/const SHELL = (\[[^\n]+\]);/);
  check(declaration,'Çevrimdışı dosya listesi okunamadı');
  const shell=JSON.parse(declaration[1].replace(/'/g,'"'));
  const files=fs.readdirSync(root).filter(f=>f!=='sw.js').map(f=>f==='index.html'?'/':'/'+f);
  check(shell.length===files.length&&files.every(f=>shell.includes(f)),'Çevrimdışı dosyalar ile dağıtım farklı');
  for(const [,file] of read('index.html').matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/gi)){
    check(shell.includes('/'+file.replace(/^\//,'')),'Arayüz betiği çevrimdışı listesinde eksik');
  }
  return [...shell,'/sw.js'];
}
async function verify(base,options){
  async function get(route,status=200){
    const res=await fetch(base+route,{redirect:'error',signal:AbortSignal.timeout(65000),cache:'no-store'});
    check(res.status===status,route+' HTTP '+res.status);
    check(res.headers.get('x-content-type-options')==='nosniff',route+' içerik koruması eksik');
    const api=route.startsWith('/api/');
    check((api?/no-store/:/no-cache|no-store/).test(res.headers.get('cache-control')),route+' önbellek ayarı hatalı');
    const type=api?'application/json':route.endsWith('.css')?'text/css':route.endsWith('.js')?'javascript':route.endsWith('.svg')?'image/svg+xml':route.endsWith('.png')?'image/png':route.endsWith('webmanifest')?'manifest+json':route.endsWith('.json')?'application/json':'text/html';
    check(res.headers.get('content-type')?.includes(type),route+' içerik türü hatalı');
    return (await res.text()).replace(/\r\n/g,'\n');
  }
  const health=async()=>JSON.parse(await get('/api/health'));
  const state=await health();
  check(state.ok&&state.authRequired,'Sunucu veya erişim ayarı hazır değil');
  check(state.gitCommit===options.commit,'Dağıtım sürümü farklı');
  await get('/api/ai/usage',401);
  const routes=assets();
  for(let i=0;i<routes.length;i+=4){
    await Promise.all(routes.slice(i,i+4).map(async route=>{
      check(await get(route)===read(route==='/'?'index.html':route),route+' yerel dosyayla eşleşmiyor');
    }));
  }
  check((await health()).gitCommit===state.gitCommit,'Kontrol sırasında sürüm değişti');
  const status={archive:state.archiveConfigured,gemini:state.providers?.gemini,openai:state.providers?.openai};
  console.log('Sürüm, erişim ve '+routes.length+' dosya doğrulandı. Bağlantı testi yapılmadı.',status);
  for(const key of Object.keys(status)){
    if(options['require-'+key])check(status[key]===true&&!state.quota?.paused?.includes(key),key+' etkin değil veya kotası beklemede');
  }
  if(!options.url)check(!state.aiConfigured&&!state.archiveConfigured,'Yerel kontrol yalıtılmadı');
}
async function run(){
  const bool={type:'boolean'};
  const {values:o}=parseArgs({options:{url:{type:'string'},commit:{type:'string'},'require-archive':bool,'require-gemini':bool,'require-openai':bool}});
  if(o.url!==undefined||o.commit!==undefined){
    check(/^https:\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)+\/?$/i.test(o.url)&&/^[a-f0-9]{40}$/.test(o.commit),'HTTPS kök adresi ve tam sürüm kodu gerekli');
    return verify(new URL(o.url).origin,o);
  }
  // Isolate from deployment environment and dotenv in the caller's working directory.
  process.chdir(fs.mkdtempSync(path.join(require('node:os').tmpdir(),'chemlab-check-')));
  const temp=process.cwd();
  process.env={NODE_ENV:'production',CHEMLAB_ACCESS_TOKEN:require('node:crypto').randomUUID(),RENDER_GIT_COMMIT:'local'};
  let server;
  try{
    const {app}=require('../server');
    server=app.listen(0,'127.0.0.1');
    await require('node:events').once(server,'listening');
    await verify('http://127.0.0.1:'+server.address().port,{...o,commit:'local'});
  }finally{
    server?.close();server?.closeAllConnections();
    process.chdir(__dirname);fs.rmdirSync(temp);
  }
}
run().catch(e=>{console.error(e.message);process.exitCode=1});
