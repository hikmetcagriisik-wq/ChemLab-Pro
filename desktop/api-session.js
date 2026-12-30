'use strict';
// Optional single-user Windows runtime. No API key in files, environment,
// command-line arguments, callback URLs or web responses.
const crypto=require('node:crypto'),path=require('node:path');
const validModel=m=>typeof m==='string'&&/^(?:gpt-|o[1-9])[\w.:-]{0,100}$/i.test(m)&&!m.toLowerCase().includes('sk-');
function create({model,limit,key,consent}={}){
 if(consent!=='OPENAI API'||!validModel(model)||!Number.isSafeInteger(limit)||limit<1||limit>10000||
    typeof key!=='string'||!/^sk-[\w-]{20,512}$/.test(key)||model.includes(key))throw Error('setup');
 return {...controls({model,limit,active:()=>!!key}),key:()=>key,close(){key=''}};
}
function controls({model,limit,active,personal=false}){
 let used=0,review;
 const id=crypto.randomUUID(); // tab generation, never a standalone credential
 const stamp=body=>{
  const {previous,returnStage,...wire}=body;
  return crypto.createHash('sha256').update(JSON.stringify(wire)).digest('hex');
 };
 const view=()=>({id,model,limit,used,remaining:limit-used,...personal?{personal:true,connected:active()}:{} });
 const allow=(req)=>{
  if(req.method==='GET'&&['/api/health','/api/ai/usage','/kilavuz'].includes(req.url))return true;
  if(req.method==='GET'&&(req.url==='/'||/^\/[a-z0-9_-]+\.(?:js|css|svg|png|webmanifest|html)(?:\?[^#]*)?$/i.test(req.url)))return true;
  if(req.headers.authorization!=='Bearer desktop-'+id)return false;
  if(personal){
   if(req.method==='POST'&&req.url==='/api/plan/disconnect')return true;
   if(!active()||req.url.startsWith('/api/openai/'))return false;
   if(req.method==='POST'&&req.url==='/api/plan/catalog')return true;
  }
  if(req.method==='POST')return ['/api/expert/preview','/api/expert','/api/expert/continue','/api/openai/status','/api/openai/check-response'].includes(req.url);
  return (req.method==='GET'&&req.url==='/api/expert/status')||(req.method==='DELETE'&&req.url==='/api/expert');
 };
 return {
  view,allow,
  preview(body,max){
   review=null;
   if(!active()||!Number.isSafeInteger(max)||max<=0||max>limit-used)return false;
   review={digest:stamp(body),max,until:Date.now()+120000};return true;
  },
  confirm(body){
   const r=review;review=null;
   return !!(active()&&r&&Date.now()<r.until&&r.max<=limit-used&&r.digest===stamp(body));
  },
  consume(){
   if(!active()||used>=limit)throw Object.assign(Error('Windows oturum çağrı sınırı doldu.'),{status:429});
   used++;
  }
 };
}
function configure(home,model,personal=false){
 if(personal?!validPlanModel(model):!validModel(model))throw Error('model');
 for(const k of Object.keys(process.env))if(/^(?:CHEMLAB_|OPENAI_|GEMINI_|AI_STRATEGY$|RENDER_GIT_COMMIT$|QWEN_|DASHSCOPE_)/i.test(k))delete process.env[k];
 Object.assign(process.env,{
  CHEMLAB_WINDOWS_API:'true',CHEMLAB_GEMINI_ENABLED:'false',AI_STRATEGY:'openai',
  CHEMLAB_OPENAI_ENABLED:personal?'false':'true',OPENAI_MODEL:model,CHEMLAB_OPENAI_USE_PROVIDER_QUOTA:'true',
  CHEMLAB_FACTORY_RD:'true',CHEMLAB_SPECIALIST_AGENTS:'true',CHEMLAB_OPENAI_WEB_RESEARCH:'false',
  ...personal?{CHEMLAB_WINDOWS_PLAN:'true'}:{CHEMLAB_JOB_DIRECTORY:path.join(home,'operator-jobs')}
 });
}
async function start(){
 if(process.platform!=='win32')throw Error('Windows required');
 const input=require('./api-dialog').request();
 if(!input)return;
 const session=create(input);
 input.key='';
 const server=require('./start').launch({session});
 server.once('error',()=>{session.close();console.error('Başlatılamadı. Önce açık ChemLab konsolunu kapatın.');process.exitCode=1});
 server.once('ready',()=>console.log('OpenAI API oturumu hazır. Sağlayıcı yanıtı henüz doğrulanmadı. Kapatmak için Ctrl+C.'));
}
if(require.main===module)start().catch(()=>{console.error('Oturum açılmadı. Windows ayarlarını ve model kimliğini kontrol edin. Yerel araçlar için Baslat.cmd kullanın.');process.exitCode=1});
const validPlanModel=m=>typeof m==='string'&&/^[a-z0-9][a-z0-9_.:-]{0,99}$/i.test(m)&&!m.toLowerCase().includes('sk-');
module.exports={create,configure,controls,validPlanModel};
