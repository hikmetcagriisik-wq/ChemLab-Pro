'use strict';
// Server-only evidence. Never serialize this pack into model prompts, public assets or logs.
const {norm,checkTexts}=require('./public/archive-local');
const CHECKS=['phase','acidity','oxidation','carrier','hydration','flavour','mixing','preservation'];
const TARGETS=['colorant','seasoning','sauce','glaze','extraction','finished_food'];
const COLORS=['red','pink','purple','blue','green','yellow','orange','brown','unknown'];
const PHASES=['water','oil','o_w','w_o','powder','dry_blend','dispersion','any'];
const txt=(v,n=400)=>typeof v==='string'&&v.length>0&&v.length<=n;
const tags=(v,allowed)=>Array.isArray(v)&&v.length<=24&&v.every(x=>txt(x,60)&&(!allowed||allowed.includes(x)));
const source=v=>v&&['A','B'].includes(v.doc)&&Number.isInteger(v.page)&&v.page>=1&&v.page<201;
const list=(v,n=20)=>Array.isArray(v)&&v.length<=n&&v.every(x=>txt(x,600));
const names=(v)=>Array.isArray(v)&&v.length<=30&&v.every(x=>txt(x,100));
const validRow=r=>r&&txt(r.name,100)&&typeof r.pct==='number'&&Number.isFinite(r.pct)&&r.pct>0&&r.pct<=100;
function validate(pack){
 if(!pack||pack.version!==1||!Array.isArray(pack.materials)||!Array.isArray(pack.references)||!Array.isArray(pack.methods)||pack.materials.length>300||pack.references.length>300||pack.methods.length>100)throw Error('invalid pack');
 const ids=new Set();
 for(const item of [...pack.materials,...pack.references,...pack.methods]){
  if(!item||!txt(item.id,50)||ids.has(item.id)||!txt(item.title,150)||!source(item.source)||!tags(item.families)||!tags(item.targets,TARGETS)||!tags(item.colors,COLORS)||!tags(item.phases,PHASES)||!list(item.notes)||!tags(item.checks,CHECKS))throw Error('invalid record');
  ids.add(item.id);
 }
 for(const m of pack.materials)if(!txt(m.form,100)||!list(m.measurements)||!names(m.aliases))throw Error('invalid material');
 for(const m of pack.methods)if(!list(m.steps))throw Error('invalid method');
 for(const r of pack.references){
  if(!names(r.ingredients)||!list(r.steps)||!['table','pattern'].includes(r.status)||!txt(r.basis,200))throw Error('invalid reference');
  if(r.status==='table'&&(!Array.isArray(r.rows)||r.rows.length<2||r.rows.length>30||!r.rows.every(validRow)||Math.abs(r.rows.reduce((sum,x)=>sum+x.pct,0)-100)>0.00001))throw Error('invalid balance');
  if(r.status==='pattern'&&r.rows!==undefined)throw Error('partial table');
 }
 return pack;
}
let cachedEnv, cachedPack;
function getPack(raw=process.env.CHEMLAB_PRIVATE_TECH_PACK){
 if(raw===cachedEnv)return cachedPack||null;
 cachedEnv=raw;cachedPack=null;
 if(!raw||raw.length>250000)return null;
 try{cachedPack=validate(JSON.parse(raw));}catch{}
 return cachedPack;
}
function context(i={}){
 const phase={water_solution:['water'],water_continuous:['water','o_w'],oil_solution:['oil'],oil_continuous:['oil','w_o','dispersion']}[i.phase]||[];
 if(['o_w','w_o'].includes(i.emulsion))phase.splice(0,phase.length,i.emulsion);
 if(i.form==='dry_blend'||i.form==='powder_sd')phase.splice(0,phase.length,'powder','dry_blend');
 return {target:TARGETS.includes(i.target)?i.target:'colorant',color:COLORS.includes(i.color)?i.color:'unknown',family:typeof i.pigment==='string'?i.pigment.slice(0,60):'',raw:typeof i.raw==='string'?i.raw.slice(0,60):'',flavor:typeof i.flavor==='string'?i.flavor.slice(0,60):'',phase,form:i.form};
}
function score(item,c){
 if(!item.targets.includes(c.target))return -1;
 const family=[c.family,c.raw,c.flavor].some(x=>x&&!['unknown','unspecified'].includes(x)&&item.families.includes(x));
 const color=c.color!=='unknown'&&item.colors.includes(c.color);
 const phase=c.phase.some(x=>item.phases.includes(x));
 if(c.target==='extraction'&&!family)return -1;
 if(c.target==='colorant'&&!family&&!color)return -1;
 if(c.target==='colorant'&&c.color!=='unknown'&&item.colors.length&&!color)return -1;
 if(c.target==='colorant'&&c.phase.length&&!phase&&!item.phases.includes('any'))return -1;
 // A dry-blend reference must not become a spray feed and vice versa.
 if(c.form==='powder_sd'&&item.status&&item.phases.includes('dry_blend')&&(!item.phases.includes('powder')||!item.families.includes('spray_feed')))return -1;
 if(['seasoning','sauce'].includes(c.target)&&c.flavor&&c.flavor!=='unknown'&&item.families.length&&!family&&!item.families.some(x=>['carrier','emulsifier'].includes(x)))return -1;
 return (family?8:0)+(color?5:0)+(phase?4:0)+(item.status==='table'?1:0);
}
function matches(pack,i){
 if(!pack)return {configured:false,materials:[],references:[],methods:[]};
 const c=context(i),rank=(items,limit)=>items.map(item=>({item,s:score(item,c)})).filter(x=>x.s>=0).sort((a,b)=>b.s-a.s).slice(0,limit).map(x=>x.item);
 return {...(pack===cachedPack?pageHints(i):{}),configured:true,materials:rank(pack.materials,12),references:rank(pack.references,6),methods:rank(pack.methods,6)};
}
// The only information that may escape to a provider is a fixed public engineering checklist.
function checksFor(i,pack=getPack()){
 const m=matches(pack,i);
 return checkTexts([...new Set([...m.references,...m.materials,...m.methods].flatMap(x=>x.checks))]);
}
function assessment(rows,refs){
 if(!Array.isArray(rows))return [];
 const query=rows.slice(0,30).map(x=>norm(x?.name).slice(0,100));
 return refs.map(r=>({id:r.id,coverage:r.ingredients.filter(n=>query.some(q=>q.length>2&&(q.includes(norm(n))||norm(n).includes(q)))).length,total:r.ingredients.length})).filter(x=>x.coverage>0);
}
module.exports={validate,getPack,context,matches,checksFor,assessment};

// OCR hints are lookup aids only. Never use them for calculations or provider checks.
function pageHints(i,raw=process.env.CHEMLAB_PAGE_HINTS){
 if(!raw||raw.length>60000)return {};
 try{
  const entries=JSON.parse(raw);
  if(!Array.isArray(entries)||entries.length>600)return {};
  const c=context(i);
  const words={green:['klorofil','aspir','spirulina'],blue:['spirulina'],purple:['antosiyanin','spirulina','betanin'],red:['paprika','betanin','karmin','antosiyanin'],pink:['karmin','betanin'],orange:['paprika','annatto','karoten'],yellow:['aspir','lutein','zerdeçal','karoten'],brown:['karamel']};
  const query=new Set([...(words[c.color]||[]),({seasoning:'çeşni',glaze:'parlatıcı',sauce:'sos',extraction:'ekstraksiyon'})[c.target],...c.phase.map(x=>({o_w:'emülsiyon',w_o:'emülsiyon',dispersion:'dispersiyon',oil:'yağ',powder:'kurutma'})[x]),({spirulina:'spirulina',black_carrot:'antosiyanin',beet:'betanin',turmeric:'zerdeçal'})[c.raw]]);
  const pages=entries.filter(([doc,page,t])=>source({doc,page})&&tags(t)&&t.some(k=>query.has(k))).map(([doc,page,t])=>({doc,page,tags:t}));
  return {pages,coverage:entries.length+' sayfada olası konu bulundu'};
 }catch{return {}}
}
module.exports.pageHints=pageHints;
