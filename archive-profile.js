'use strict';

const {createHash}=require('node:crypto');
const roles=require('./public/role-profile');
const {topics}=require('./technical-context');
const local=require('./public/archive-local');

function numeric(cell){
  if(typeof cell==='number')return Number.isFinite(cell)?cell:NaN;
  const s=typeof cell==='string'?cell.trim():'';
  return /^-?\d+(?:[.,]\d+)?(?:e[+-]?\d{1,3})?$/i.test(s)?Number(s.replace(',','.')):NaN;
}

const normalize=v=>String(v??'').trim().toLowerCase().replace(/\u0307/g,'');
function percentHeader(cell){
  const v=normalize(cell);
  return v.length<=32&&v.includes('%')&&!/[\d]|price|cost|fiyat|maliyet|kdv|vat|kayıp|purity|saflık|loss|nem|moisture|kuru|dry|brix|ash|kül|active|aktif/.test(v);
}

// Accept only an unambiguous tabular section. The label column must contain
// a total marker and correspond to ingredient names in the data rows.
function commercialForm(value){
  const s=normalize(value).replace(/ı/g,'i').replace(/[_-]/g,' ');
  const powder=/\b(powder(ed)?|toz(u|u[n]u|lar[i]?)?)\b/.test(s);
  const extract=/\b(ekstrakt\w*|extracts?)\b/.test(s);
  const concentrate=/\b(konsantre\w*|concentrate[ds]?)\b/.test(s);
  const liquid=/\b(sivi|liquid)\b/.test(s);
  if(/\boleore(s|z)in\w*/.test(s))return powder||extract||concentrate?'ambiguous':'oleoresin';
  if(powder)return liquid||concentrate?'ambiguous':extract?'extract powder':'powder';
  if(concentrate)return extract?'ambiguous':liquid?'liquid concentrate':'concentrate';
  if(extract)return 'extract';
  return liquid?'liquid':'';
}
// Allow only a terminal, explicitly named non-ingredient line with no mass fraction.
function packagingLabel(name){
  return /^(?:ambalaj(?: gideri| maliyeti| bedeli)?|packaging(?: cost)?|packing(?: cost)?)\s*:?$/u.test(name);
}
function totalBase(cell){
  const amount=numeric(cell);
  // Binary spreadsheet summation can leave the declared 1 or 100 a few ULPs away.
  for(const base of [1,100])if(Math.abs(amount-base)<=64*Number.EPSILON*base)return base;
  return null;
}
function readSection(rows,start,end,col,label,base,mark){
  let packaging=false;
  const amounts=[];
  for(let r=start+1;r<end;r++){
    const cell=rows[r][col],name=normalize(rows[r][label]);
    if(!normalize(cell)&&!name)continue;
    if(packaging)return null;
    const v=numeric(cell);
    if(packagingLabel(name)){
      if(!amounts.length||(normalize(cell)&&v!==0))return null;
      packaging=true;
      continue;
    }
    if(!name&&v===0)continue;
    if(!name||/toplam|total/.test(name))return null;
    if(!Number.isFinite(v)||v<0||v>base)return null;
    if(v>0)amounts.push({name,pct:v*100/base});
  }
  if(amounts.length<2){mark('fewRows');return null;}
  if(Math.abs(amounts.reduce((s,r)=>s+r.pct,0)-100)>0.000001){mark('unbalanced');return null;}
  const bins=roles.profile(amounts);
  if(!bins){
    const classified=amounts.filter(r=>roles.role(r.name));
    mark(classified.reduce((sum,r)=>sum+r.pct,0)<80?'roleCoverage':'singleRole');
    return null;
  }
  // Count a repeated ratio pattern once, including translated or reordered copies.
  const pattern=amounts.map(r=>[roles.role(r.name),r.pct.toFixed(4)]).sort();
  const key=createHash('sha256').update(JSON.stringify(pattern)).digest('hex');
  const ingredients=[...new Set(amounts.flatMap(r=>roles.role(r.name)?topics(r.name):[]))];
  const grades=amounts.filter(r=>roles.role(r.name)==='pigment')
    .map(r=>({terms:topics(r.name),form:commercialForm(r.name)}));
  return {bins,key,ingredients,grades,...(packaging?{packaging:true}:{})};
}
const reasons=['shape','missingHeader','missingTotal','unsupportedBase','invalidCell','fewRows','unbalanced','roleCoverage','singleRole','ambiguous'];
function inspectSheet(item,mark){
  mark('shape');
  if(!Array.isArray(item?.rows)||item.rows_truncated||item.rows.length>120)return null;
  const rows=item.rows.map(v=>Array.isArray(v)?v:v?.row);
  if(rows.some(r=>!Array.isArray(r)||r.length>128))return null;
  mark('missingHeader');
  const headers=[];
  let section;
  for(let i=0;i<rows.length;i++){
    const row=rows[i];
    const label=row.findIndex(v=>/^(?:toplam|total)(?:\s|:|$)/.test(normalize(v)));
    if(label>=0){
      if(headers.length)mark('unsupportedBase');
      for(const [start,col] of headers){
        if(col<=label)continue;
        const base=totalBase(row[col]);
        if(!base)continue;
        mark('invalidCell');
        const candidate=readSection(rows,start,i,col,label,base,mark);
        if(!candidate)continue;
        if(section){mark('ambiguous');return null;}
        section=candidate;
        if(numeric(row[col])!==base)section.roundedTotal=true;
        if(Array.isArray(item.formulaCells)){
          const relevant=item.formulaCells.filter(([r,c])=>r>=start&&r<=i&&(c===col||c===label));
          section.cacheDependency=relevant.some(([r,c])=>r!==i||c!==col)?'inputs':
            relevant.length?'total':'none';
        }
      }
      headers.length=0;
    }else{
      row.forEach((cell,col)=>{if(percentHeader(cell))headers.push([i,col])});
      if(headers.length)mark('missingTotal');
      if(headers.length>16){mark('ambiguous');return null;}
    }
  }
  return section||null;
}

function parseSheet(item){
  return inspectSheet(item,()=>{});
}
function evidenceSheet(item){
  const section=parseSheet(item);
  // Diagnostics can count provisional matches. Never promote them to evidence
  // if cached inputs, repeated additions or a second percentage table remain.
  if(!section||section.cacheDependency==='inputs'||item.unverified_cache||item.unverifiedCache||
    (item.cachedFormula&&!item.formulaCells?.length))return null;
  const parsed=local.inspect(item.rows.map(r=>Array.isArray(r)?r:r.row));
  return parsed.profile&&local.distinctInputs(parsed.values)?section:null;
}
// A single fixed category, never content, for the local coverage audit.
function auditSheet(item){
  let stage=0;
  const result=inspectSheet(item,reason=>{stage=Math.max(stage,reasons.indexOf(reason))});
  return {result,reason:result?null:reasons[stage]};
}

function compareProfiles(target,results){
  if(!roles.valid(target))return null;
  const distinct=new Map();
  for(const item of results){
    const parsed=evidenceSheet(item);
    if(parsed)distinct.set(parsed.key,parsed.bins);
  }
  let functions=0,proportions=0;
  for(const bins of distinct.values()){
    const keys=new Set([...Object.keys(target),...Object.keys(bins)]);
    const common=[...keys].filter(k=>target[k]&&bins[k]);
    if(common.length<2||common.length/keys.size<0.75)continue;
    functions++;
    if(common.length===keys.size&&common.every(k=>target[k]===bins[k]))proportions++;
  }
  if(distinct.size<3)return 'insufficient';
  if(proportions>=3)return 'bands';
  if(functions>=3)return 'functions';
  return 'inconclusive';
}
module.exports={commercialForm,parseSheet,evidenceSheet,compareProfiles,auditSheet};
