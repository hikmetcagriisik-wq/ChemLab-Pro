'use strict';
const http=require('node:http'),fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path');
const {createPlan}=require('./plan');
function launch({open=true,home=path.join(process.env.LOCALAPPDATA||'.','ChemLabPersonal')}={}){
  fs.mkdirSync(home,{recursive:true});
  const file=path.join(home,'device.json');
  const device=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)):{host:'urn:uuid:'+crypto.randomUUID(),port:0};
  process.env.NODE_ENV='production';
  process.env.CHEMLAB_ACCESS_TOKEN=crypto.randomUUID();
  const {app}=require('../server');
  const ticket=crypto.randomUUID(),secret=crypto.randomUUID();
  let origin,plan,used=false;
  const server=http.createServer(async(req,res)=>{
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('Cache-Control','no-store');
    res.setHeader('X-Frame-Options','DENY');
    const end=(code,msg='')=>{res.writeHead(code);res.end(msg)};
    if('http://'+req.headers.host!==origin||req.headers.origin&&req.headers.origin!==origin)return end(403);
    if(req.url==='/start/'+ticket&&!used){
      used=true;res.setHeader('Set-Cookie','cl='+secret+'; Path=/; HttpOnly; SameSite=Strict');
      res.setHeader('Location','/');return end(303);
    }
    if(req.url.startsWith('/auth/callback?')){
      try{await plan.callback(Object.fromEntries(new URL(req.url,origin).searchParams));return end(200,'ChemLab Pro - uygulamaya donun.')}
      catch{return end(403,'Baglanti dogrulanamadi.')}
    }
    if(!req.headers.cookie?.split('; ').includes('cl='+secret)||
       req.method!=='GET'&&(req.headers.origin!==origin||!req.headers['content-type']?.startsWith('application/json')))return end(403);
    req.headers.authorization='Bearer '+process.env.CHEMLAB_ACCESS_TOKEN;
    if(req.url==='/api/personal/login'&&req.method==='POST'){
      try{res.setHeader('Content-Type','application/json');return end(200,JSON.stringify({url:plan.start()}))}catch{return end(403)}
    }
    if(req.url==='/api/personal/logout'&&req.method==='POST'){
      try{await plan.disconnect();return end(204)}catch{return end(502)}
    }
    app(req,res);
  });
  server.listen(device.port,'127.0.0.1',()=>{
    device.port=server.address().port;fs.writeFileSync(file,JSON.stringify(device));
    origin='http://127.0.0.1:'+device.port;
    plan=createPlan({hostId:device.host,redirect:origin+'/auth/callback',
      enabled:process.env.CHEMLAB_PERSONAL_AUTHORIZED==='yes'&&process.env.CHEMLAB_PLAN_CREDITS_OFF==='yes'});
    app.locals.plan=plan;
    const url=origin+'/start/'+ticket;
    if(open)require('node:child_process').execFile('rundll32.exe',['url.dll,FileProtocolHandler',url],{windowsHide:true});
    server.emit('ready',url);
  });
  return server;
}
if(require.main===module)launch();
module.exports={launch};
