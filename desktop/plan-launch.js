'use strict';
const http=require('node:http'),fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path');
const {once}=require('node:events');
const {execFile}=require('node:child_process');
const {createPlan}=require('./plan');
const {connect}=require('./plan-session');
function openOfficial(link){
 const url=new URL(link);
 if(url.origin!=='https://auth.openai.com'||url.pathname!=='/api/accounts/authorize')throw Error('login');
 return new Promise((resolve,reject)=>execFile(path.join(process.env.SystemRoot,'System32','rundll32.exe'),
  ['url.dll,FileProtocolHandler',url.href],{windowsHide:true,env:{...process.env,OPENAI_API_KEY:'',GEMINI_API_KEY:'',CHEMLAB_ACCESS_TOKEN:''}},
  err=>err?reject(Error('browser')):resolve()));
}
// One loopback listener per login. The callback is a browser navigation
// from the identity service. The issued state binds it to this attempt.
async function authorize({hostId,registration,saveRegistration,personalUse,creditsOff,open=openOfficial,create=createPlan,timeout=300000}){
 if(personalUse!==true||creditsOff!==true||!/^urn:uuid:[\da-f-]{36}$/i.test(hostId))throw Error('permission');
 const server=http.createServer();
 server.listen(0,'127.0.0.1');
 await once(server,'listening');
 const host='127.0.0.1:'+server.address().port,origin='http://'+host;
 let plan,timer,claimed=false,success=false;
 try{
  plan=create({hostId,registration,saveRegistration,enabled:true,redirect:origin+'/auth/callback'});
  const link=plan.start(),state=new URL(link).searchParams.get('state');
  if(!state)throw Error('state');
  await new Promise((resolve,reject)=>{
   timer=setTimeout(()=>reject(Error('timeout')),timeout);
   server.on('request',async(req,res)=>{
    res.setHeader('Cache-Control','no-store');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('Content-Security-Policy',"default-src 'none'; frame-ancestors 'none'");
    res.setHeader('Content-Type','text/plain; charset=utf-8');
    const fail=()=>{res.statusCode=403;res.end('Giriş doğrulanamadı.')};
    if(claimed||req.method!=='GET'||req.headers.host!==host||!req.url.startsWith('/auth/callback?')||
       req.headers.origin&&!['https://auth.openai.com',origin].includes(req.headers.origin))return fail();
    const params=new URL(req.url,origin).searchParams;
    if(new Set(params.keys()).size!==params.size||params.get('state')!==state||
        params.has('iss')&&params.get('iss')!=='https://auth.openai.com')return fail();
    claimed=true;
    try{
     await plan.callback(Object.fromEntries(params));
     res.end(plan.info().granted?'ChemLab Pro · Plan izni alındı. Modeli seçmek için Windows penceresine dönün.':
      'ChemLab Pro · Kimlik doğrulandı. Plan kullanım izni verilmedi.',resolve);
    }catch{fail();reject(Error('callback'))}
   });
   Promise.resolve(open(link)).catch(()=>reject(Error('browser')));
  });
  const account=plan.info();
  if(!account.signed||!account.granted||!account.models.length)throw Error('catalog');
  success=true;
  return plan;
 }finally{
  clearTimeout(timer);server.close();server.closeAllConnections();
  if(!success)plan?.end();
 }
}
function registrationStore(home){
 const file=path.join(home,'plan-installation.json');
 fs.mkdirSync(home,{recursive:true});
 const read=()=>JSON.parse(fs.readFileSync(file,'utf8'));
 if(!fs.existsSync(file)){
  const legacy=path.join(home,'device.json');
  const host=fs.existsSync(legacy)?JSON.parse(fs.readFileSync(legacy,'utf8')).host:null;
  fs.writeFileSync(file,JSON.stringify({hostId:host||'urn:uuid:'+crypto.randomUUID(),registration:null}),{flag:'wx',mode:0o600});
 }
 const current=read();
 if(current.registration&&(!/^oaiapp_[a-zA-Z0-9_-]+$/.test(current.registration.id)||typeof current.registration.sub!=='string'))throw Error('registration');
 return {hostId:current.hostId,registration:current.registration,workspace(){
  const space=current.registration?.space;
  if(!/^[0-9a-f-]{36}$/.test(space))throw Error('workspace');
  return path.join(home,'plan-studio',space);
 },saveRegistration:value=>{
  const data=read();
  if(data.hostId!==current.hostId||JSON.stringify(data.registration)!==JSON.stringify(current.registration))throw Error('changed');
  // Never write a token, nonce, verifier or OAuth response to this file.
  const registration=value?{id:value.id,sub:value.sub,space:current.registration?.space||crypto.randomUUID()}:null;
  const tmp=file+'.'+crypto.randomUUID();
  fs.writeFileSync(tmp,JSON.stringify({hostId:current.hostId,registration}),{flag:'wx',mode:0o600});
  fs.renameSync(tmp,file);
  current.registration=registration;
 }};
}
async function start(){
 if(process.platform!=='win32'||!process.env.LOCALAPPDATA)throw Error('Windows');
 const {ask}=require('./plan-dialog');
 if(ask()!==true)return;
 const home=path.join(process.env.LOCALAPPDATA,'ChemLabPersonal');
 const consent={personalUse:true,creditsOff:true};
 const registration=registrationStore(home);
 const plan=await authorize({...registration,...consent});
 try{
  const {models,names}=plan.info();
  const choice=ask(models.map(m=>names[m]+'  ('+m+')'));
  if(!choice){await plan.disconnect();return}
  const session=connect({...consent,model:models[choice.index],limit:choice.limit,plan});
  const server=require('./start').launch({session,home:registration.workspace()});
  await once(server,'ready');
  console.log('Kişisel uzman oturumu açık. İzin iptali için stüdyoda Plan bağlantısını kes seçeneğini kullanın. Konsolu kapatmak yalnız yerel oturumu bitirir.');
 }catch(e){plan.end();throw e}
}
if(require.main===module)start().catch(()=>{
 console.error('Kişisel oturum açılmadı. Kullanım iznini, hesabı ve açık uygulama pencerelerini kontrol edin. Yerel çalışma için Baslat.cmd kullanılabilir.');
 process.exitCode=1;
});
module.exports={authorize,registrationStore};
