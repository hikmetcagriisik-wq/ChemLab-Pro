'use strict';
const http=require('node:http'),fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path');
function launch({open=true,offline=false,session=null,home=path.join(process.env.LOCALAPPDATA||'.','ChemLabPersonal')}={}){
  // Neither disconnected mode nor a separately authorized API session needs plan credentials.
  const createPlan=offline||session?null:require('./plan').createPlan;
  fs.mkdirSync(home,{recursive:true});
  const file=path.join(home,'device.json');
  const device=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)):{host:'urn:uuid:'+crypto.randomUUID(),port:0};
  process.env.NODE_ENV='production';
  if(session){
    if(offline||require.cache[require.resolve('../server')])throw Error('Use an isolated Windows session');
    require('./api-session').configure(home,session.view().model,session.personal===true);
  }else if(offline){
    Object.assign(process.env,require('./settings').config({}),{
      OPENAI_API_KEY:'',OPENAI_MODEL:'',ANTHROPIC_API_KEY:'',CHEMLAB_CLAUDE_ENABLED:'false',CHEMLAB_GEMINI_ENABLED:'false',AI_STRATEGY:'openai'
    });
  }else require('./settings').load(home);
  process.env.CHEMLAB_ACCESS_TOKEN=crypto.randomUUID();
  const {app}=require('../server');
  app.locals.deviceSession=true;
  if(session)app.locals.windowsApi=session;
  const ticket=crypto.randomUUID(),secret=crypto.randomUUID();
  let origin,plan,used=false;
  function guide(res){
    const pdf=path.join(__dirname,'../Kilavuz.pdf');
    const portable=fs.existsSync(pdf);
    const file=portable?pdf:path.join(__dirname,'../docs/studyo-v182.md');
    res.setHeader('Content-Type',portable?'application/pdf':'text/plain; charset=utf-8');
    res.setHeader('X-Content-Type-Options','nosniff');
    const stream=fs.createReadStream(file);
    stream.on('error',()=>{if(!res.headersSent)res.writeHead(404);res.end()});
    stream.pipe(res);
  }
  const server=http.createServer(async(req,res)=>{
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('Cache-Control','no-store');
    res.setHeader('X-Frame-Options','DENY');
    const end=(code,msg='')=>{res.writeHead(code);res.end(msg)};
    if('http://'+req.headers.host!==origin||req.headers.origin&&req.headers.origin!==origin)return end(403);
    if(req.method==='GET'&&req.url==='/start/'+ticket&&!used){
      used=true;res.setHeader('Set-Cookie','cl='+secret+'; Path=/; HttpOnly; SameSite=Strict');
      res.setHeader('Location','/');return end(303);
    }
    if(session){
      if(!req.headers.cookie?.split('; ').includes('cl='+secret)||!session.allow(req))return end(403);
      if(req.method!=='GET'&&(req.headers.origin!==origin||
         req.method==='POST'&&req.headers['content-type']?.split(';')[0].trim()!=='application/json'))return end(403);
      if(session.personal&&req.url==='/api/plan/disconnect'){
        try{await session.disconnect();return end(204)}catch{return end(502)}
      }
      if(req.method==='GET'&&req.url==='/kilavuz')return guide(res);
      req.headers.authorization='Bearer '+process.env.CHEMLAB_ACCESS_TOKEN;
      return app(req,res);
    }
    if(offline&&(req.method!=='GET'||req.url.startsWith('/auth/')||
       req.url.startsWith('/api/')&&!['/api/health','/api/ai/usage'].includes(req.url)))return end(403);
    if(req.method==='GET'&&req.url.startsWith('/auth/callback?')){
      try{
        const params=new URL(req.url,origin).searchParams;
        if(new Set(params.keys()).size!==params.size)return end(403);
        await plan.callback(Object.fromEntries(params));
        res.setHeader('Location','/auth/complete');return end(303);
      }
      catch{return end(403,'Baglanti dogrulanamadi.')}
    }
    if(req.method==='GET'&&req.url==='/auth/complete')return end(200,'ChemLab Pro - uygulamaya donun.');
    const sync=req.url.startsWith('/api/project-sync/');
    if(!['GET','POST'].includes(req.method)||req.method==='POST'&&!sync&&!['/api/gemini/catalog','/api/ai','/api/draft','/api/research','/api/sector','/api/archive','/api/personal/login','/api/personal/logout','/api/personal/check'].includes(req.url))return end(405);
    if(!req.headers.cookie?.split('; ').includes('cl='+secret)||
       req.method!=='GET'&&(req.headers.origin!==origin||!req.headers['content-type']?.startsWith(sync?'application/octet-stream':'application/json')))return end(403);
    if(req.method==='GET'&&req.url==='/kilavuz')return guide(res);
    if(!sync)req.headers.authorization='Bearer '+process.env.CHEMLAB_ACCESS_TOKEN;
    if(req.url==='/api/personal/check'&&req.method==='POST'){
      try{
        const m=req.headers['x-chemlab-model'];
        if(!m||!plan.info().models.includes(m))return end(403);
        return end(await plan.validate(m)?204:403);
      }catch{return end(403)}
    }
    if(req.url==='/api/personal/login'&&req.method==='POST'){
      try{res.setHeader('Content-Type','application/json');return end(200,JSON.stringify({url:plan.start()}))}catch{return end(403)}
    }
    if(req.url==='/api/personal/logout'&&req.method==='POST'){
      try{await plan.disconnect();return end(204)}catch{return end(502)}
    }
    app(req,res);
  });
  if(session)server.once('close',()=>session.close());
  server.listen(device.port||0,'127.0.0.1',()=>{
    device.port=server.address().port;
    const persist=registration=>{
      device.registration=registration;
      fs.writeFileSync(file+'.new',JSON.stringify(device),{mode:0o600});
      fs.renameSync(file+'.new',file);
    };
    persist(device.registration);
    origin='http://127.0.0.1:'+server.address().port;
    if(createPlan)plan=createPlan({registration:device.registration,saveRegistration:persist,hostId:device.host,redirect:origin+'/auth/callback',
      enabled:process.env.CHEMLAB_PERSONAL_AUTHORIZED==='yes'&&process.env.CHEMLAB_PLAN_CREDITS_OFF==='yes'});
    app.locals.plan=plan;
    const url=origin+'/start/'+ticket;
    if(open)require('node:child_process').execFile('rundll32.exe',['url.dll,FileProtocolHandler',url],{windowsHide:true,env:{...process.env,CHEMLAB_ACCESS_TOKEN:'',OPENAI_API_KEY:'',GEMINI_API_KEY:''}});
    server.emit('ready',url);
  });
  return server;
}
if(require.main===module){
  const offline=process.argv.includes('--offline');
  const instance=launch({offline});
  instance.on('error',e=>{
    console.error(e.code==='EADDRINUSE'?'Bu cihazda ChemLab baglanti noktasi kullanimda. Acik ChemLab penceresini kontrol edin.':'ChemLab baslatilamadi.');
    process.exitCode=1;
  });
  instance.once('ready',()=>console.log((offline?'ChemLab Pro - Yerel calisma. ':'ChemLab Pro. ')+'Kapatmak icin Ctrl+C.'));
}
module.exports={launch};
