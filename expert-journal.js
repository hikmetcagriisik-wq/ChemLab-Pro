'use strict';
// One writable single-instance directory. No credentials, original request, model prompt or API headers in records.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const sizeLimit=2*1024*1024;
const valid=id=>typeof id==='string'&&/^[a-f0-9]{32}$/.test(id);
const sha=value=>crypto.createHash('sha256').update(value).digest();
function identity(req,id){
 if(!valid(id))return;
 const auth=req.get?.('Authorization')||'';
 // Both factors are required for a subsequent read. Only the derived, domain-separated locator is a filename.
 const secret=sha(JSON.stringify(['chemlab-job-v1',id,auth]));
 const locator=crypto.createHmac('sha256',secret).update('storage').digest('hex');
 return {locator,secret};
}
function createJournal(directory,now=Date.now){
 if(!directory)return null;
 let root;
 try{
  if(!path.isAbsolute(directory))throw Error();
  fs.mkdirSync(directory,{recursive:true,mode:0o700});
  root=fs.realpathSync(directory);
  const pub=fs.realpathSync(path.join(__dirname,'public'));
  const rel=path.relative(pub,root);
  if(!rel||(!rel.startsWith('..'+path.sep)&&rel!=='..'&&!path.isAbsolute(rel))||fs.lstatSync(directory).isSymbolicLink())throw Error();
 }catch{throw Error('Görev dizini kullanılamıyor. Uygulama dışı özel bir dizin seçin.')}
 function file(ref){return path.join(root,'cl-job-'+ref.locator+'.bin')}
 function prune(){
  for(const item of fs.readdirSync(root,{withFileTypes:true})){
   if(!item.isFile()||!/^cl-job-[0-9a-f]{64}\.bin(?:\.[0-9a-f]{16}\.tmp)?$/.test(item.name))continue;
   const name=path.join(root,item.name);
   try{if(now()-fs.statSync(name).mtimeMs>3000000)fs.unlinkSync(name)}catch{}
  }
 }
 function write(ref,entry){
  const data=Buffer.from(JSON.stringify(entry));
  if(!ref||data.length>sizeLimit)throw Error('job size');
  const iv=crypto.randomBytes(12),cipher=crypto.createCipheriv('aes-256-gcm',ref.secret,iv);
  cipher.setAAD(Buffer.from(ref.locator));
  const sealed=Buffer.concat([iv,cipher.update(data),cipher.final(),cipher.getAuthTag()]);
  const dest=file(ref),temp=dest+'.'+crypto.randomBytes(8).toString('hex')+'.tmp';
  let created=false,fd;
  try{
   fd=fs.openSync(temp,'wx',0o600);created=true;
   fs.writeFileSync(fd,sealed);fs.fsyncSync(fd);fs.closeSync(fd);fd=undefined;
   fs.renameSync(temp,dest);
  }finally{
   if(fd!==undefined)fs.closeSync(fd);
   if(created)try{fs.unlinkSync(temp)}catch{}
  }
 }
 function read(ref){
  if(!ref)return null;
  const dest=file(ref);
  try{
   const stat=fs.lstatSync(dest);
   if(!stat.isFile()||stat.size<29||stat.size>sizeLimit+28)throw Error();
   const data=fs.readFileSync(dest),cipher=crypto.createDecipheriv('aes-256-gcm',ref.secret,data.subarray(0,12));
   cipher.setAAD(Buffer.from(ref.locator));cipher.setAuthTag(data.subarray(-16));
   const row=JSON.parse(Buffer.concat([cipher.update(data.subarray(12,-16)),cipher.final()]));
   if(row.v!==1||!Number.isSafeInteger(row.until)||row.until<=now()||row.until>now()+3000000)return null;
   if(row.code===202)return {code:409,until:row.until,continuity:row.continuity,data:{ok:false,code:'interrupted',stage:row.data.stage,checkpoint:row.data.checkpoint,activity:row.data.activity,
    error:'Sunucu oturumu sonlandı. Son model çağrısının durumu belirsiz. Yeni çağrı başlatılmadı.'}};
   return row;
  }catch(e){
   if(e.code==='ENOENT')return null;
   // Never turn a damaged record into permission for a fresh expensive action.
   return {code:409,data:{ok:false,code:'unreadable',error:'Görev kaydı doğrulanamadı. Yeni çağrı başlatılmadı.'}};
  }
 }
 prune();
 return {write,read,prune};
}
const clean=(s,n=180)=>typeof s==='string'?s.replace(/\s+/g,' ').trim().slice(0,n):'';
function checkpoint(evidence={},candidates=[]){
 const sources=[];
 for(const s of evidence.sources||[]){
  if(s.citationStatus==='excluded'||!['retrieved','fetched'].includes(s.liveStatus)||!s.excerpt||!/^https:\/\/[^\s]{1,1300}$/i.test(s.url))continue;
  try{
   const u=new URL(s.url);
   if(u.username||u.password||u.search||u.hash)continue;
   sources.push({id:clean(s.id,50),type:clean(s.type,48),title:clean(s.title,280),url:u.href,year:Number.isInteger(s.year)?s.year:null,
    liveStatus:s.liveStatus,excerpt:clean(s.excerpt,440)});
   if(sources.length===20)break;
  }catch{}
 }
 const reviews=(evidence.specialists?.reviews||[]).filter(x=>x.status==='completed').slice(0,32).map(x=>({
  label:clean(x.label,90),finding:clean(x.findings?.[0],280),trial:clean(x.tests?.[0],280)
 }));
 // Before review show the line of investigation only. No amounts, operating parameters or approved formulas.
 const ideas=candidates.filter(x=>x?.balanced&&x.complete).slice(0,5).map(x=>clean(x.title)).filter(Boolean);
 return {v:1,sources,reviews,ideas};
}
module.exports={createJournal,identity,checkpoint};
