
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');

// Match archive-inventory.sql and archive-reconcile.ps1. All digests stay server-side.
const digest=(salt,kind,value)=>createHash('sha256').update(salt+':'+kind+':'+value.normalize()).digest('hex');
const hex=value=>Buffer.from(value.normalize()).toString('hex');
function matchKey(salt,item){
  if(typeof item?.source_workbook!=='string'||typeof item.sheet_name!=='string'||!item.sheet_name||
    item.rows_truncated||!Array.isArray(item.rows)||!item.rows.length||item.rows.length>120||
    (item.total_rows!==undefined&&item.total_rows!==item.rows.length))return null;
  const parts=item.source_workbook.replaceAll('\\','/').split('/').slice(-2);
  if(parts.length!==2||parts.some(x=>!x||x==='.'||x==='..'))return null;
  const location=digest(salt,'path',parts.join('/'));
  const lines=[];
  for(const row of item.rows){
    if(!Array.isArray(row)||row.length>512)return null;
    const cells=[];
    for(const [index,value] of row.entries()){
      if(value===null||value==='')continue;
      let token;
      if(typeof value==='string')token='t'+hex(value);
      else if(Number.isFinite(value)){
        const bytes=Buffer.alloc(8);
        bytes.writeDoubleBE(value);
        token='n'+bytes.toString('hex');
      }else return null;
      cells.push((index+1)+':'+token);
    }
    if(cells.length)lines.push(cells.join(','));
  }
  if(!lines.length)return null;
  const values=digest(salt,'values',hex(item.sheet_name)+':'+lines.join('/'));
  return digest(salt,'match',location+values);
}
function loadVerification(file){
  if(file===undefined)return {mode:'unchecked',filter:pages=>pages};
  try{
    if(!path.isAbsolute(file))throw Error();
    const real=fs.realpathSync(file);
    const relative=path.relative(__dirname,real);
    if(!path.isAbsolute(relative)&&!relative.startsWith('..'+path.sep))throw Error();
    const stat=fs.statSync(real);
    if(!stat.isFile()||stat.size>16000000)throw Error();
    const {version,salt,matches}=JSON.parse(fs.readFileSync(real,'utf8'));
    if(version!==1||typeof salt!=='string'||!/^[a-f0-9-]{36}$/.test(salt)||!Array.isArray(matches)||
      matches.some(v=>typeof v!=='string'||!/^[0-9a-f]{64}$/.test(v)))throw Error();
    const allowed=new Set(matches);
    return {mode:'matched',filter:pages=>pages.filter(p=>allowed.has(matchKey(salt,p)))};
  }catch{
    // Keep local tools available without falling back to an unfiltered archive.
    return {mode:'unavailable',filter:()=>[]};
  }
}
module.exports={loadVerification,matchKey};
