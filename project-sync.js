'use strict';
const crypto=require('node:crypto');
const fs=require('node:fs/promises');
const path=require('node:path');
const express=require('express');

const projectId=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const header=Buffer.from('CLP-PROJECT-1');
const maxSize=8388608+header.length+44;
const revision=/^[1-9]\d{0,6}\.clp$/;
function vaultSettings(env){
  const directory=env.CHEMLAB_SYNC_DIRECTORY;
  if(!directory||!path.isAbsolute(directory))return null;
  let accounts;
  try{accounts=JSON.parse(env.CHEMLAB_SYNC_ACCOUNTS)}catch{return null}
  if(!Array.isArray(accounts)||!accounts.length||accounts.length>1000||
    new Set(accounts.map(a=>a?.sha256)).size!==accounts.length||
    accounts.some(a=>!a||typeof a.space!=='string'||!/^[a-z0-9-]{1,64}$/.test(a.space)||
      !['read','write'].includes(a.mode)||typeof a.sha256!=='string'||!/^[a-f0-9]{64}$/.test(a.sha256)))return null;
  return {directory,accounts};
}
async function vaultPath(root,account,id,create){
  const dir=await fs.realpath(root);
  const relative=path.relative(await fs.realpath(__dirname),dir);
  if(!relative||(!relative.startsWith('..'+path.sep)&&relative!=='..'&&!path.isAbsolute(relative)))throw Error('unsafe root');
  let next=dir;
  for(const part of ['space-'+account.space,id]){
    next=path.join(next,part);
    if(create)await fs.mkdir(next,{mode:0o700}).catch(e=>{if(e.code!=='EEXIST')throw e});
    let stat;
    try{stat=await fs.lstat(next)}catch(e){if(e.code==='ENOENT'&&!create)return null;throw e}
    if(stat.isSymbolicLink()||!stat.isDirectory())throw Error('unsafe directory');
  }
  return next;
}
async function latest(dir){
  if(!dir)return 0;
  return (await fs.readdir(dir)).reduce((n,name)=>revision.test(name)?Math.max(n,parseInt(name,10)):n,0);
}
// A complete file becomes visible in one step. link never replaces an existing revision.
async function publish(dir,version,bytes){
  const temp=path.join(dir,'.'+crypto.randomUUID()+'.upload');
  const handle=await fs.open(temp,'wx',0o600);
  try{
    try{await handle.writeFile(bytes);await handle.sync()}finally{await handle.close()}
    await fs.link(temp,path.join(dir,version+'.clp'));
  }finally{await fs.unlink(temp).catch(()=>{})}
}
function syncRouter(env=process.env){
  const router=express.Router();
  const buckets=new Map();
  router.use((req,res,next)=>{
    res.set('Cache-Control','no-store');
    const config=vaultSettings(env);
    if(!config)return res.status(503).end();
    if(env.NODE_ENV==='production'&&!req.secure)return res.status(403).end();
    const match=/^Bearer ([A-Za-z0-9_-]{32,192})$/.exec(req.get('authorization')||'');
    if(!match)return res.status(401).end();
    const hash=crypto.createHash('sha256').update(match[1]).digest();
    const account=config.accounts.find(a=>crypto.timingSafeEqual(Buffer.from(a.sha256,'hex'),hash));
    if(!account)return res.status(401).end();
    if(req.method==='POST'&&account.mode!=='write')return res.status(403).end();
    const now=Date.now();
    let b=buckets.get(account.sha256);
    if(!b||now>=b.until){b={count:0,until:now+60000};buckets.set(account.sha256,b)}
    if(++b.count>40)return res.set('Retry-After','60').status(429).end();
    res.locals.vault={root:config.directory,account};next();
  });
  router.param('id',(_req,res,next,id)=>projectId.test(id)?next():res.status(400).end());
  router.get('/:id',async(req,res)=>{
    try{
      const {root,account}=res.locals.vault;
      const dir=await vaultPath(root,account,req.params.id,false);
      const head=await latest(dir);
      if(!head)return res.status(404).end();
      const raw=req.query.revision;
      if(raw!==undefined&&(typeof raw!=='string'||!/^[1-9]\d{0,6}$/.test(raw)))return res.status(400).end();
      const n=raw?Number(raw):head;
      if(n>head)return res.status(404).end();
      res.set('X-Project-Revision',String(n));
      if(!raw&&req.get('X-Known-Revision')===String(n))return res.status(204).end();
      const target=path.join(dir,n+'.clp');
      const stat=await fs.lstat(target);
      if(!stat.isFile()||stat.size>maxSize)throw Error('invalid snapshot');
      res.type('application/octet-stream').end(await fs.readFile(target));
    }catch{res.status(503).end()}
  });
  router.post('/:id',express.raw({type:'application/octet-stream',limit:maxSize,inflate:false}),async(req,res)=>{
    const base=req.get('X-Base-Revision');
    if(!/^(0|[1-9]\d{0,6})$/.test(base||'')||Number(base)>=9999999)return res.status(400).end();
    if(!Buffer.isBuffer(req.body)||req.body.length<=header.length+44||
      !header.equals(req.body.subarray(0,header.length)))return res.status(400).end();
    try{
      const {root,account}=res.locals.vault;
      const dir=await vaultPath(root,account,req.params.id,true);
      if(await latest(dir)!==Number(base))return res.status(409).end();
      const next=Number(base)+1;
      await publish(dir,next,req.body);
      res.status(201).json({revision:next});
    }catch(e){res.status(e.code==='EEXIST'?409:503).end()}
  });
  router.use((err,_req,res,_next)=>res.status(err.status===413?413:400).end());
  return router;
}
module.exports={syncRouter,vaultSettings};

