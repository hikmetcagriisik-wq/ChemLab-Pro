'use strict';
// Optional single-user Windows runtime. No API key in files, environment,
// command-line arguments, callback URLs or web responses.
const crypto=require('node:crypto'),path=require('node:path');
const validModel=m=>typeof m==='string'&&/^(?:gpt-|o[1-9])[\w.:-]{0,100}$/i.test(m)&&!m.toLowerCase().includes('sk-');
function create({model,limit,key,consent}={}){
 if(consent!=='OPENAI API'||!validModel(model)||!Number.isSafeInteger(limit)||limit<1||limit>10000||
    typeof key!=='string'||!/^sk-[\w-]{20,512}$/.test(key)||model.includes(key))throw Error('setup');
 let used=0,review;
 const id=crypto.randomUUID(); // tab generation, never a standalone credential
 const stamp=body=>{
  const {previous,returnStage,...wire}=body;
  return crypto.createHash('sha256').update(JSON.stringify(wire)).digest('hex');
 };
 const view=()=>({id,model,limit,used,remaining:limit-used});
 const allow=(req)=>{
  if(req.method==='GET'&&['/api/health','/api/ai/usage'].includes(req.url))return true;
  if(req.method==='GET'&&(req.url==='/'||/^\/[a-z0-9_-]+\.(?:js|css|svg|png|webmanifest|html)(?:\?[^#]*)?$/i.test(req.url)))return true;
  if(req.headers.authorization!=='Bearer desktop-'+id)return false;
  if(req.method==='POST')return ['/api/expert/preview','/api/expert','/api/expert/continue','/api/openai/status','/api/openai/check-response'].includes(req.url);
  return (req.method==='GET'&&req.url==='/api/expert/status')||(req.method==='DELETE'&&req.url==='/api/expert');
 };
 return {
  view,allow,key:()=>key,
  preview(body,max){
   review=null;
   if(!key||!Number.isSafeInteger(max)||max<=0||max>limit-used)return false;
   review={digest:stamp(body),max,until:Date.now()+120000};return true;
  },
  confirm(body){
   const r=review;review=null;
   return !!(key&&r&&Date.now()<r.until&&r.max<=limit-used&&r.digest===stamp(body));
  },
  consume(){
   if(!key||used>=limit)throw Object.assign(Error('Windows oturum çağrı sınırı doldu.'),{status:429});
   used++;
  },
  close(){review=null;key=''}
 };
}
function configure(home,model){
 if(!validModel(model))throw Error('model');
 for(const k of Object.keys(process.env))if(/^(?:CHEMLAB_|OPENAI_|GEMINI_|AI_STRATEGY$|RENDER_GIT_COMMIT$|QWEN_|DASHSCOPE_)/i.test(k))delete process.env[k];
 Object.assign(process.env,{
  CHEMLAB_WINDOWS_API:'true',CHEMLAB_GEMINI_ENABLED:'false',AI_STRATEGY:'openai',
  CHEMLAB_OPENAI_ENABLED:'true',OPENAI_MODEL:model,CHEMLAB_OPENAI_USE_PROVIDER_QUOTA:'true',
  CHEMLAB_FACTORY_RD:'true',CHEMLAB_SPECIALIST_AGENTS:'true',CHEMLAB_OPENAI_WEB_RESEARCH:'false',
  CHEMLAB_JOB_DIRECTORY:path.join(home,'operator-jobs')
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
module.exports={create,configure};
