'use strict';
// Key-free public scientific discovery. Fixed endpoints and a controlled topic vocabulary only.
// Never send original user text, private recipe, customer, revision, batch data, token or archive.
const HOSTS=Object.freeze({crossref:'https://api.crossref.org/works',doaj:'https://doaj.org/api/v4/search/articles/',epmc:'https://www.ebi.ac.uk/europepmc/webservices/rest/',pubchem:'https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/'});
const clean=(s,n=900)=>typeof s==='string'?s.replace(/<[^>]*>/g,' ').replace(/&(?:#176|deg);/gi,'°').replace(/&(?:#181|micro);/gi,'µ').replace(/&(?:#37|percnt);/gi,'%').replace(/&#8722;/g,'−').replace(/&amp;/gi,'&').replace(/&lt;/gi,'<').replace(/&gt;/gi,'>').replace(/\s+/g,' ').trim().slice(0,n):'';
const doiUrl=s=>typeof s==='string'&&/^10\.\d{4,9}\/[^\s?#]{1,180}$/i.test(s.replace(/^https:\/\/doi\.org\//i,''))?'https://doi.org/'+s.replace(/^https:\/\/doi\.org\//i,'').toLowerCase():'';
const key=s=>doiUrl(s)||String(s||'').replace(/\/$/,'');
const TOPICS=[
 ['black carrot','black carrot'],['anthocyanin','anthocyanins'],['black_carrot','black carrot'],['red cabbage','red cabbage'],['red radish','red radish'],['beetroot','beetroot betalain'],['red beet','beetroot betalain'],['beet','beetroot betalain'],['betalain','betalains'],['betanin','betanin'],
 ['spirulina','spirulina phycocyanin'],['phycocyanin','phycocyanin'],['safflower','safflower pigment'],['curcumin','curcumin'],['turmeric','curcumin'],['paprika','paprika oleoresin'],['beta carotene','beta carotene'],['beta-carotene','beta carotene'],['carotene','beta carotene'],['carotenoid','carotenoids'],['lutein','lutein'],['chlorophyll','chlorophyll'],['chlorophyllin','copper chlorophyllin'],['caramel','caramel colour'],['caramel manufacture','caramel colour'],
 ['ranch','ranch seasoning'],['cheese','cheese'],['mayonnaise','mayonnaise'],['ketchup','ketchup'],['yogurt','yogurt'],['carbonated beverage','carbonated beverage'],['juice','juice'],['beverage','beverage'],['bakery','bakery'],['confectionery','confectionery'],['glaze','food coating'],['seasoning','seasoning'],['sauce','sauce'],['waffle filling','wafer filling']
];
const TOPIC_MAP=new Map(TOPICS);
const PROCESS=['extraction','spray drying','drying','emulsion','oil in water','water in oil','mixing','encapsulation','heat treatment','stability','oxidation','concentration','quality control','shelf life','particle size','storage'];
const pureNames=Object.freeze({'sucrose':'sucrose','glucose':'D-glucose','fructose':'D-fructose','citric acid':'citric acid','ascorbic acid':'L-ascorbic acid','sodium hydroxide':'sodium hydroxide','potassium hydroxide':'potassium hydroxide','ethanol':'ethanol','glycerin':'glycerol','propylene glycol':'propylene glycol','potassium sorbate':'potassium sorbate','sodium benzoate':'sodium benzoate','curcumin':'curcumin','beta carotene':'beta-carotene','lutein':'lutein'});
function publicTopics(brief){
 const i=brief?.intent||{},known=new Set((Array.isArray(brief?.terms)?brief.terms:[]).filter(x=>typeof x==='string').map(x=>x.toLowerCase()));
 [i.pigment,i.raw,i.target].forEach(x=>{if(typeof x==='string'&&TOPIC_MAP.has(x.toLowerCase()))known.add(x.toLowerCase())});
 let roots=[...new Set([...known].map(x=>TOPIC_MAP.get(x)).filter(Boolean))].slice(0,3);
 if(i.makeCaramel)roots=['caramel colour','sucrose'];
 if(!roots.length)roots=[i.target==='seasoning'?'seasoning':i.target==='glaze'?'food coating':i.target==='sauce'?'food sauce':'food colourant'];
 if(i.form==='powder_sd')known.add('spray drying');
 if(i.target==='extraction')known.add('extraction');
 if(i.emulsion)known.add('emulsion');
 const processes=PROCESS.filter(x=>known.has(x)).slice(0,2);
 const tech=processes[0]|| (i.makeCaramel?'caramelization':'stability');
 const chemicalKeys=[...(i.makeCaramel?(String(i.caramel||'150a').toLowerCase()==='150a'?['sucrose','citric acid','sodium hydroxide']:['sucrose']):[]),...Object.keys(pureNames).filter(x=>known.has(x))];
 return {roots,tech,processes,chemicalKeys:[...new Set(chemicalKeys)].slice(0,3),query:[roots[0],roots.length>1?roots[1]:'food',tech].join(' ')};
}
function status(name,state,extra={}){return {name,state,...extra}}
const signalOf=(s,ms)=>s?AbortSignal.any([s,AbortSignal.timeout(ms)]):AbortSignal.timeout(ms);
async function pull(fetchImpl,url,signal,json=true,ms=10000){
 const r=await fetchImpl(url,{headers:{'Accept':json?'application/json':'application/xml','User-Agent':'ChemLab-Pro/134 (public scientific evidence lookup)'},redirect:'error',signal:signalOf(signal,ms)});
 if(!r.ok)throw Object.assign(Error('public_source_http'),{status:r.status});
 // Read response as bounded stream; no unlimited document or XML expansion.
 let chunks=[],total=0;const reader=r.body?.getReader();if(!reader)throw Error('no_body');
 try{for(;;){const x=await reader.read();if(x.done)break;total+=x.value.length;if(total>4500000)throw Error('response_size');chunks.push(x.value);}}finally{reader.cancel().catch(()=>{});}
 const out=new TextDecoder().decode(Buffer.concat(chunks.map(x=>Buffer.from(x))));
 return json?JSON.parse(out):out;
}
function source(brand,title,url,year,excerpt,scope,extra={}){
 title=clean(title,300);excerpt=clean(excerpt,1000);if(!title||!url)return null;
 return {type:'literature',title,url,year:Number(year)||null,excerpt,liveStatus:excerpt?'retrieved':'link_only',provider:brand,scope,...extra};
}
function crossrefRecords(data){
 const a=data?.message?.items;if(!Array.isArray(a))return [];
 return a.slice(0,10).flatMap(x=>{
  if(x.type!=='journal-article'||/retract|withdrawn/i.test([x.title,x.subtype,x.relation&&Object.keys(x.relation),...(x['update-to']||[]).map(v=>v.type)].join(' ')))return [];
  const url=doiUrl(x.DOI),year=x.published?.['date-parts']?.[0]?.[0]||x.issued?.['date-parts']?.[0]?.[0];
  // Crossref is metadata; only record abstracts, never claim full-text or exact process validation.
  const s=source('Crossref',x.title?.[0],url,year,x.abstract,'Yayıncı DOI kaydı; varsa yalnız özet, tam metin ve endüstriyel validasyon değildir.');
  return s?[s]:[];
 });
}
function doajRecords(data){
 const a=data?.results;if(!Array.isArray(a))return [];
 return a.slice(0,10).flatMap(x=>{
  const b=x.bibjson||{},d=(Array.isArray(b.identifier)?b.identifier:[]).find(y=>String(y.type).toLowerCase()==='doi')?.id;
  if(/retract|withdrawn/i.test(b.title||''))return [];
  const s=source('DOAJ',b.title,doiUrl(d),b.year,b.abstract,'Açık erişimli dergi dizini; özet kayıtları. Deney ve ölçek koşulları ayrıca doğrulanmalıdır.');
  return s?[s]:[];
 });
}
function epmcRows(data){
 const a=data?.resultList?.result;if(!Array.isArray(a))return [];
 return a.slice(0,12).flatMap(x=>{
  if(/retract|withdrawn|preprint/i.test([x.title,x.pubType,x.source].join(' ')))return [];
  const pmc=/^PMC\d+$/.test(x.pmcid||'')?x.pmcid:'';
  const url=doiUrl(x.doi)||(pmc?'https://europepmc.org/articles/'+pmc:'');
  const s=source('Europe PMC',x.title,url,x.pubYear,x.abstractText,'Açık literatür özeti; makale metni yalnız lisans doğrulanırsa incelenir.',{pmcid:pmc,oa:x.isOpenAccess==='Y'});
  return s?[s]:[];
 });
}
function ccLicense(xml){
 const permissions=xml.match(/<permissions\b[^>]*>[\s\S]*?<\/permissions>/i)?.[0]||'';
 // Avoid inferring rights from cited papers or text mentioning CC. Commercial use: BY, BY-SA, CC0 only.
 const match=permissions.match(/https?:\/\/creativecommons\.org\/(?:licenses\/(?:by|by-sa)\/[1-4]\.0|publicdomain\/zero\/1\.0)\/?(?=["'<\s])/i);
 return match?.[0]||'';
}
const quantitative=/(?:\b\d+(?:[.,]\d+)?\s*(?:°\s*[CF]|deg\.?\s*C|%|mg\b|g\s*\/\s*[lL]|g\b|kg\b|mL\b|L\b|min\b|minutes?\b|hours?\b|h\b|rpm\b|bar\b|MPa\b|nm\b|°?Brix\b|kPa\b)|\bpH\s*(?:of\s*)?\d)/i;
const techWords=/temperature|process|extraction|solvent|drying|colour|color|pigment|emuls|stability|retention|viscosity|brix|yield|concentration|mixing|sucrose|caramel|water activity|pH|oxidation|storage|quality|heat/i;
function methodPassages(xml,topics){
 if(typeof xml!=='string'||xml.length>4500000||!ccLicense(xml))return null;
 const body=xml.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i)?.[1]||'';
 const sections=[...body.matchAll(/<sec\b[^>]*>\s*<title\b[^>]*>([\s\S]*?)<\/title>([\s\S]*?)(?=<sec\b|$)/gi)];
 let found=[];
 for(const s of sections){
  const title=clean(s[1],100);if(!/method|material|experiment|result|procedure|preparation|process|extraction|analysis|characterization/i.test(title))continue;
  if(/statistical|ethics|author|reference/i.test(title))continue;
  const paragraphs=[...s[2].matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)];
  for(const p of paragraphs){
   const raw=clean(p[1].replace(/<xref\b[^>]*>[\s\S]*?<\/xref>/gi,' '),3000);
   for(const sentence of raw.split(/(?<=[.!?])\s+(?=[A-Z(])/).filter(x=>x.length>=45&&x.length<=480)){
    if(!quantitative.test(sentence)||!techWords.test(sentence))continue;
    const score=topics.roots.filter(k=>sentence.toLowerCase().includes(k.split(' ')[0])).length*3+(topics.tech&&sentence.toLowerCase().includes(topics.tech)?2:0)+(/method|material|experiment/i.test(title)?2:1);
    found.push({title,sentence,score});
   }
  }
 }
 found=found.sort((a,b)=>b.score-a.score);
 const picked=[];let length=0;
 for(const f of found){if(picked.some(x=>x.sentence===f.sentence)||length+f.sentence.length>880)continue;picked.push(f);length+=f.sentence.length;if(picked.length>=3)break;}
 if(!picked.length)return null;
 return {excerpt:picked.map(x=>'['+x.title+'] '+x.sentence).join(' ').slice(0,1100),license:ccLicense(xml),passages:picked.length};
}
function relevant(row,topics){const s=((row.title||'')+' '+(row.excerpt||'')).toLowerCase();
 if(topics.roots[0]==='caramel colour')return /caramel/i.test(s)&&/food|sugar|sucrose|colour|color|glucose|carameliz|caramelis|manufactur|process/.test(s);
 return topics.roots.some(k=>k.split(' ').filter(w=>w.length>3).some(w=>s.includes(w)))||topics.roots[0]==='food colourant'&&/food|colour|color|pigment/.test(s);
}
async function pubChem(fetchImpl,n,signal){
 const name=pureNames[n];if(!name)return null;
 const url=HOSTS.pubchem+encodeURIComponent(name)+'/property/Title,MolecularFormula,MolecularWeight,IUPACName,XLogP/JSON';
 const data=await pull(fetchImpl,url,signal),a=data?.PropertyTable?.Properties;
 if(!Array.isArray(a)||a.length!==1)return null;const p=a[0],cid=Number(p.CID);
 if(!Number.isSafeInteger(cid)||cid<=0||!p.Title||!p.MolecularFormula||!Number.isFinite(Number(p.MolecularWeight)))return null;
 return {type:'chemical',title:'PubChem · '+clean(p.Title,100),url:'https://pubchem.ncbi.nlm.nih.gov/compound/'+cid,liveStatus:'retrieved',provider:'PubChem',scope:'Saf bileşiğin kimliği; ticari karışım, çözünürlük, saflık, doz veya mevzuat izni kanıtı değildir. XLogP hesaplanmış değerdir.',excerpt:'CID '+cid+'; Molekül formülü '+clean(p.MolecularFormula,100)+'; molekül ağırlığı '+Number(p.MolecularWeight)+' g/mol; IUPAC: '+clean(p.IUPACName,160)+(Number.isFinite(p.XLogP)?'; hesaplanan XLogP '+p.XLogP:'')};
}
const cache=new Map();
async function collectOpenResearch(brief,evidence,{fetchImpl=fetch,signal}={}){
 const t=publicTopics(brief),cacheKey=JSON.stringify(t),state=[],add=[];
 const existing=fetchImpl===fetch&&cache.get(cacheKey);
 let available;
 if(existing&&existing.until>Date.now())available=structuredClone(existing.value);
 else{
  const c=new URL(HOSTS.crossref);c.searchParams.set('query.bibliographic',t.query);c.searchParams.set('rows','8');c.searchParams.set('filter','type:journal-article');
  const phrases=t.roots[0]==='caramel colour'?['caramel colour','caramel color','caramelization','caramelisation']:[t.roots[0]];
  const term=phrases.map(x=>'"'+x+'"').join(' OR ');
  const d=new URL(HOSTS.doaj+encodeURIComponent('bibjson.title:('+term+')'));d.searchParams.set('pageSize','8');
  const e=new URL(HOSTS.epmc+'search');e.searchParams.set('query','('+term+') AND OPEN_ACCESS:Y NOT PUB_TYPE:"retracted publication"');e.searchParams.set('format','json');e.searchParams.set('resultType','core');e.searchParams.set('pageSize','10');
  const jobs=[['Crossref',async()=>crossrefRecords(await pull(fetchImpl,c,signal))],['DOAJ',async()=>doajRecords(await pull(fetchImpl,d,signal))],['Europe PMC',async()=>epmcRows(await pull(fetchImpl,e,signal))],['PubChem',async()=>{const rows=[];for(const n of t.chemicalKeys){try{const x=await pubChem(fetchImpl,n,signal);if(x)rows.push(x)}catch(err){if(err.status===429)throw err;if(err.status!==404)throw err;}}return rows}]];
  const results=await Promise.all(jobs.map(async([name,fn])=>{if(name==='PubChem'&&!t.chemicalKeys.length)return {name,state:'not_applicable',rows:[]};try{const rows=(await fn()).filter(x=>x.type==='chemical'||relevant(x,t)).slice(0,name==='Europe PMC'?8:5);return {name,state:rows.length?'retrieved':'empty',rows}}catch(e){return {name,state:e.status===429?'rate_limited':'unavailable',rows:[]}}}));
  const ep=results.find(x=>x.name==='Europe PMC'),candidates=(ep?.rows||[]).filter(x=>x.oa&&x.pmcid).slice(0,3);
  // Selective retrieval of OA body sections, never publisher paywall or unsupported licence.
  const full=await Promise.allSettled(candidates.map(async x=>{
   const xml=await pull(fetchImpl,HOSTS.epmc+x.pmcid+'/fullTextXML',signal,false,10000),p=methodPassages(xml,t);
   if(!p)return null;
   x.excerpt=p.excerpt;x.liveStatus='fetched';x.scope='Europe PMC açık lisanslı deney/proses pasajı ('+p.license+'); makalenin kendi deney koşulları, fabrika reçetesi onayı değildir.';x.passages=p.passages;
   return p.passages;
  }));
  const fullCount=full.filter(x=>x.status==='fulfilled'&&x.value).length;
  results.push({name:'Europe PMC · deney metni',state:fullCount?'retrieved':candidates.length&&full.every(x=>x.status==='rejected')?'unavailable':candidates.length?'empty':'not_applicable',rows:[],count:fullCount,detail:'Yalnız açık lisanslı yöntem/sonuç pasajları'});
  available=results;
  if(fetchImpl===fetch&&results.some(x=>x.state==='retrieved')){cache.set(cacheKey,{until:Date.now()+1800000,value:structuredClone(results)});if(cache.size>100)cache.delete(cache.keys().next().value);}
 }
 // Stronger text supersedes metadata for the same DOI, preserving existing source IDs.
 const sources=evidence.sources||(evidence.sources=[]),lookup=new Map(sources.map(x=>[key(x.url),x]));
 const rank=x=>x.liveStatus==='fetched'?4:x.liveStatus==='retrieved'&&x.excerpt?3:x.liveStatus==='reference'?2:1;
 let index=0;while(sources.some(s=>s.id==='O'+(index+1)))index++;
 for(const r of available){
  let upgraded=0,added=0;
  for(const row of r.rows||[]){
   const {pmcid,oa,...s}=row,k=key(s.url),old=lookup.get(k);
   if(old){if(old.citationStatus!=='excluded'&&rank(s)>rank(old)){Object.assign(old,s,{id:old.id});upgraded++;}continue;}
   let id;do{id='O'+(++index)}while(sources.some(x=>x.id===id));
   const newRow={id,...s};sources.push(newRow);lookup.set(k,newRow);added++;if(s.type==='literature')evidence.literatureFound=(evidence.literatureFound||0)+1;
  }
  state.push(status(r.name,r.state,{records:r.count??r.rows?.length??0,detail:r.detail||((r.rows?.length||0)>0?added+' yeni, '+upgraded+' daha güçlü kayıt; tekrar DOI birleştirildi':'')}));
 }
 evidence.openResearch=state;return state;
}
// Fixed-term article lookup over three open indexes at once: one refusing index never hides the others.
const FIELD=/food|colou?r|pigment|stabil|beverage|emulsi|storage|encapsul|coating|powder|dye/i;
// Same words, other sciences: crop genetics, medicine and market studies do not help a recipe.
const OTHER=/\bgen(?:e|es|ome|omic|etic)|transcript|cultivar|biotype|seedling|\blea(?:f|ves)\b|\bleaved|phenotyp|genotyp|breeding|biosynth|fertili|root yield|cancer|tumou?r|\bmice\b|\brats?\b|clinical|patient|plasma|nephro|neuro|diabet|sales|package siz|solar cell|sensor|indigo|photocatal|wastewater|promoter region|probiotic|aging/i;
const FOOD=/food|beverage|drink|juice|yog|dairy|milk|ice cream|confection|candy|chocolate|bakery|stabil|degrad|encapsul|emulsi|spray|colou?r|storage/i;
async function articles(terms,fetchImpl=fetch){
 const t=terms.slice(0,4).map(x=>String(x).replace(/[^a-zA-Z0-9 -]/g,'').trim()).filter(Boolean);if(!t.length)return [];
 const phrase='"'+t[0]+'"',c=new URL(HOSTS.crossref),d=new URL(HOSTS.doaj+encodeURIComponent('bibjson.title:('+phrase+')'+(t.length>1?' AND ('+t.slice(1).map(x=>'"'+x+'"').join(' OR ')+')':''))),e=new URL(HOSTS.epmc+'search');
 c.searchParams.set('query.bibliographic',t.join(' '));c.searchParams.set('rows','10');c.searchParams.set('filter','type:journal-article,has-abstract:true');
 d.searchParams.set('pageSize','10');
 e.searchParams.set('query',t.map(x=>'"'+x+'"').join(' AND ')+' AND OPEN_ACCESS:Y NOT PUB_TYPE:"retracted publication"');e.searchParams.set('format','json');e.searchParams.set('resultType','core');e.searchParams.set('pageSize','8');
 const got=await Promise.all([['epmc',e,epmcRows],['doaj',d,doajRecords],['crossref',c,crossrefRecords]].map(async([name,url,read])=>{try{return {name,rows:read(await pull(fetchImpl,url,null,true,9000))}}catch(x){return {name,code:x.status||(x.name==='TimeoutError'?'timeout':'network')}}}));
 if(got.every(x=>x.code))throw Object.assign(Error('literature'),{states:Object.fromEntries(got.map(x=>[x.name,x.code]))});
 const root=t[0].split(' ')[0].slice(0,7).toLowerCase(),seen=new Set();
 return got.flatMap(x=>x.rows||[]).filter(x=>{const body=x.title+' '+x.excerpt;return body.toLowerCase().includes(root)&&FIELD.test(body)&&!OTHER.test(x.title)&&!seen.has(key(x.url))&&seen.add(key(x.url))}).map(x=>{const body=(x.title+' '+x.excerpt).toLowerCase();return {x,n:(x.title.toLowerCase().includes(root)?2:0)+(FOOD.test(x.title)?2:0)+t.slice(1).filter(w=>body.includes(w.toLowerCase())).length*2+(x.excerpt?1:0)}})
  .filter(r=>r.n>=4).sort((a,z)=>z.n-a.n||(z.x.year||0)-(a.x.year||0)).map(({x})=>({title:x.title,year:x.year,url:x.url,abstract:x.excerpt}));
}
// Europe PMC also indexes older life-science patent documents; useful for equipment and method ideas.
async function patents(terms,fetchImpl=fetch){
 const t=terms.slice(0,2).map(x=>String(x).replace(/[^a-zA-Z0-9 -]/g,'').trim()).filter(Boolean);if(!t.length)return [];
 const e=new URL(HOSTS.epmc+'search');e.searchParams.set('query','SRC:PAT AND '+t.map(x=>'"'+x+'"').join(' AND '));e.searchParams.set('format','json');e.searchParams.set('resultType','core');e.searchParams.set('pageSize','12');
 const data=await pull(fetchImpl,e,null,true,9000),rows=data?.resultList?.result;if(!Array.isArray(rows))return [];
 return rows.filter(x=>x.source==='PAT'&&/^[A-Z]{2}[A-Z0-9]{4,20}$/.test(x.id||'')&&clean(x.title)&&!OTHER.test(x.title)&&FOOD.test(x.title+' '+(x.abstractText||'')))
  .map(x=>({title:clean(x.title,200),year:Number(x.pubYear)||null,number:x.id,url:'https://europepmc.org/article/PAT/'+x.id,abstract:clean(x.abstractText,500)})).sort((a,z)=>(z.year||0)-(a.year||0)).slice(0,5);
}
module.exports={patents,articles,collectOpenResearch,publicTopics,crossrefRecords,doajRecords,epmcRows,methodPassages,ccLicense};
