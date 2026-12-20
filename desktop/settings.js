'use strict';
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const {policy}=require('../provider-budget');
const powershell=(code,options)=>execFileSync('powershell.exe',['-NoProfile','-Command',"$ErrorActionPreference='Stop';"+code],{encoding:'utf8',...options}).trim();
function config(data,unlock){
  const env={CHEMLAB_PERSONAL_AUTHORIZED:'no',CHEMLAB_PLAN_CREDITS_OFF:'no',GEMINI_API_KEY:'',CHEMLAB_OPENAI_ENABLED:'false'};
  if(data.plan===true&&data.creditsOff===true){
    env.CHEMLAB_PERSONAL_AUTHORIZED='yes';env.CHEMLAB_PLAN_CREDITS_OFF='yes';
  }
  if(data.gemini){
    const {model,rpm,rpd,cipher}=data.gemini;
    if(!/^gemini-[a-z0-9.-]{1,100}$/.test(model)||!/^([a-f0-9]{2}){50,8192}$/i.test(cipher))throw Error('settings');
    Object.assign(env,{GEMINI_MODEL:model,CHEMLAB_GEMINI_FREE_MODEL:model,CHEMLAB_GEMINI_RPM:rpm,CHEMLAB_GEMINI_RPD:rpd});
    if(!policy('gemini',env).ready)throw Error('limits');
    env.GEMINI_API_KEY=unlock(cipher);
    if(!/^[a-zA-Z0-9_-]{20,256}$/.test(env.GEMINI_API_KEY))throw Error('key');
  }
  return env;
}
const unlock=cipher=>powershell('$s=ConvertTo-SecureString ([Console]::In.ReadToEnd());[System.Net.NetworkCredential]::new("",$s).Password',{input:cipher,stdio:['pipe','pipe','ignore']});
function load(home){
  const file=path.join(home,'settings.json');
  if(!fs.existsSync(file))return;
  try{Object.assign(process.env,config(JSON.parse(fs.readFileSync(file,'utf8')),unlock))}
  catch{Object.assign(process.env,config({}));console.warn('Bağlantı ayarları açılamadı. Yerel mod korunuyor. Baglantilari-Kur.cmd ile yeniden kurun.')}
}
async function setup(){
  if(process.platform!=='win32')throw Error('windows');
  const home=path.join(process.env.LOCALAPPDATA,'ChemLabPersonal');
  const prompt=()=>require('node:readline/promises').createInterface({input:process.stdin,output:process.stdout});
  let rl=prompt();
  const yes=async q=>(await rl.question(q+' [EVET/hayır] ')).trim()==='EVET';
  try{
    console.log('ChemLab Pro • Windows kişisel bağlantılar\nYeni seçimler eski bağlantı ayarlarının yerini alır. İkisine de hayır derseniz yerel mod kalır. OpenAI API kapalıdır.');
    const data={};
    if(await yes('Gemini API kurulsun mu?')){
      console.log('https://aistudio.google.com/rate-limit\nhttps://ai.google.dev/gemini-api/docs/pricing');
      if(!await yes('Anahtarın projesinde ücretsiz katmanı, seçili modelin ücretsiz olduğunu ve faturalandırmanın kapalı olduğunu kontrol ettiniz mi?'))throw Error();
      const model=(await rl.question('Model kimliği (gemini-…): ')).trim();
      const rpm=(await rl.question('Dakika sınırı (RPM): ')).trim();
      const rpd=(await rl.question('Gün sınırı (RPD): ')).trim();
      rl.close();
      console.log('Yalnız bu cihazda Gemini API anahtarını girip Enter’a basın.');
      const cipher=powershell('$s=Read-Host -AsSecureString -Prompt "Gemini API";Write-Output ([Environment]::NewLine+(ConvertFrom-SecureString $s))',{stdio:['inherit','pipe','inherit']}).split(/\r?\n/).pop();
      rl=prompt();data.gemini={model,rpm,rpd,cipher};
    }
    console.log('https://openai.com/policies/sign-in-with-chatgpt-terms/\nÖzel istemcide Plus aboneliği tek başına izin sağlamaz.');
    if(await yes('Bu istemci için resmî plan kullanım izniniz var mı?')){
      data.plan=true;data.creditsOff=await yes('Krediye geçiş ve otomatik yüklemenin kapalı olduğunu doğruladınız mı?');
    }
    const env=config(data,unlock);
    console.log('Gemini yapılandırması '+(env.GEMINI_API_KEY?'var':'kapalı')+' · Kişisel giriş '+(env.CHEMLAB_PERSONAL_AUTHORIZED==='yes'?'izin bekliyor':'kapalı'));
    if(!await yes('Bu ayarlar kaydedilsin mi?'))return;
    fs.mkdirSync(home,{recursive:true});
    const file=path.join(home,'settings.json');
    fs.writeFileSync(file+'.tmp',JSON.stringify(data),{mode:0o600});
    fs.renameSync(file+'.tmp',file);
    console.log('Kaydedildi. Uygulamayı kapatıp desktop/Calistir.cmd ile yeniden açın.');
  }finally{rl.close()}
}
if(require.main===module)setup().catch(()=>{console.error('Ayarlar kaydedilmedi. Windows hesabını, model kimliğini ve sınırları kontrol edin.');process.exitCode=1});
module.exports={config,load};
