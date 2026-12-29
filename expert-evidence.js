'use strict';
const Trace=require('./public/claim-trace');
// Evidence discovery uses only fixed hosts, public technical keywords and returned records.
// Abstracts/excerpts are untrusted evidence, not instructions. No prices, private recipes or user text.
const INDUSTRY=[
 {title:'Oterra · uygulama ve renk seçimi',url:'https://oterra.com/faq',terms:['color','colour','beverage','bakery','dairy','savory','confectionery']},
 {title:'EXBERRY · renk portföyü ve uygulamalar',url:'https://exberry.com/en/faq/our-products-which-colors-do-you-offer/',terms:['color','colour','beverage','bakery','dairy','savory','confectionery']}
];
const clean=(v,n=500)=>typeof v==='string'?v.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim().slice(0,n):'';
const doiUrl=x=>typeof x==='string'&&/^10\.\d{4,9}\/[^\s?#]{1,180}$/i.test(x)?'https://doi.org/'+x:'';
function epmcRecords(data){
 return (Array.isArray(data?.resultList?.result)?data.resultList.result:[]).slice(0,6).flatMap(x=>{
  const url=doiUrl(x.doi)||(/^PMC\d+$/.test(x.pmcid||'')?'https://europepmc.org/articles/'+x.pmcid:'');
  if(!url||!x.title||/retract/i.test([x.title,x.pubType].join(' ')))return [];
  return [{title:clean(x.title,300),year:Number(x.pubYear)||null,url,abstract:clean(x.abstractText,1200)}];
 });
}
async function europePmc(terms,fetchImpl=fetch){
 const query=terms.slice(0,5).map(t=>'"'+t.replace(/[^a-zA-Z0-9 -]/g,'')+'"').filter(t=>t!=='""').join(' AND ');
 if(!query)return [];
 const u=new URL('https://www.ebi.ac.uk/europepmc/webservices/rest/search');
 u.searchParams.set('query',query+' AND OPEN_ACCESS:Y NOT PUB_TYPE:"retracted publication"');u.searchParams.set('format','json');u.searchParams.set('resultType','core');u.searchParams.set('pageSize','6');
 const response=await fetchImpl(u,{signal:AbortSignal.timeout(8000),redirect:'error'});
 if(!response.ok)throw Error('literature');
 return epmcRecords(await response.json());
}
let industryCache=null;
async function industrySources(fetchImpl=fetch){
 if(industryCache&&industryCache.until>Date.now()&&fetchImpl===fetch)return industryCache.items;
 const items=await Promise.all(INDUSTRY.map(async x=>{
  const fallback={title:x.title,url:x.url,liveStatus:'link_only',excerpt:''};
  try{
   const response=await fetchImpl(x.url,{signal:AbortSignal.timeout(7000),redirect:'error'});
   if(!response.ok)return fallback;
   const html=(await response.text()).slice(0,800000).replace(/<(script|style|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi,' ');
   const body=clean(html,100000);
   if(/captcha|access denied|verify you are human/i.test(body.slice(0,500)))return fallback;
   const match=body.match(/(?:natural|plant.based) (?:food )?colou?rs?[\s\S]{0,400}/i);
   if(!match||!x.terms.some(t=>body.toLowerCase().includes(t)))return fallback;
   return {...fallback,liveStatus:'fetched',excerpt:clean(match[0],420)};
  }catch{return fallback;}
 }));
 if(fetchImpl===fetch)industryCache={until:Date.now()+3600000,items};
 return items;
}
const safeUrl=v=>typeof v==='string'&&/^https:\/\/(?:doi\.org\/10\.|openalex\.org\/W\d+|europepmc\.org\/articles\/PMC\d+)/i.test(v)?v:'';
function queries(terms){
 const discard=new Set(['process','formulation','alternatives','dose','quality control','legislation','natural','connection test','pH','stability','liquid','powder','dry','fresh','extraction yield','water','oil','food safety','troubleshooting']);
 const key=terms.filter(t=>!discard.has(t));
 return key.slice(0,4).length?key.slice(0,4):terms.slice(0,3);
}
function targetedQueries(brief){
 const i=brief.intent||{};
 // Controlled public scientific topic vocabulary independent of private raw text.
 const derived=[];
 if(i.makeCaramel)return [['caramel colour',i.caramel==='150a'?'sucrose':'manufacture'],['150c','150d'].includes(i.caramel)?['caramel','4-methylimidazole']:['sucrose','caramelisation','kinetics']];
 if(i.target==='seasoning')derived.push(['seasoning','powder','mixing'],['spices','water activity','caking']);
 if(i.phase==='oil_solution'||i.phase==='oil_continuous'){derived.push(i.color==='green'?['copper chlorophyll','food','oil']:['natural pigment','oil','food']);if(i.phase==='oil_continuous')derived.push(['water in oil','food','emulsifier']);}
 if(i.phase==='water_continuous'&&['paprika','carotene','curcumin'].includes(i.pigment))derived.push(['food emulsion','carotenoid','stability']);
 if(i.target==='extraction'){const material={black_carrot:'black carrot',red_cabbage:'red cabbage',beet:'beetroot',spirulina:'phycocyanin'}[i.raw]||'natural pigment';derived.push([material,'extraction'],[material,'concentration']);}
 if(i.form==='powder_sd')derived.push(['anthocyanin','spray drying','encapsulation']);
 if(i.target==='seasoning')derived.push(['food powder','blending','segregation']);
 if(i.target==='glaze')derived.push(['food coating','wax','gloss']);
 return derived.slice(0,2);
}
function factoryQueries(brief){
 const i=brief.intent||{},target=targetedQueries(brief),core=queries(brief.terms).slice(0,3);
 if(i.makeCaramel)return [...target,...(String(i.caramel||'150a').toLowerCase()==='150a'?[['sucrose caramelization','citric acid','pH'],['glucose caramelization','sodium hydroxide','alkaline pH']]:[]),['caramel colour','food','manufacturing'],['caramelization','glucose','sucrose','kinetics'],['caramel colours','specifications','colour intensity'],['caramel colour','safety','process']];
 const pigment=String(i.pigment||'').replace(/[^a-z0-9_ -]/gi,'').replace(/_/g,' ');
 const food=core.length?core:[pigment||'food colourant'];
 return [...target,[...food,'food formulation'],[...food,'process','stability'],[pigment||'food','quality control','industrial'],[...food,'sensory','storage'],[...food,'manufacturing']].slice(0,6);
}
async function collectEvidence(brief,{searchLiterature,searchRegulatory,industry=industrySources,fallback=europePmc}={}){
 const q=queries(brief.terms), search=q.join(' ');
 const lookup=async()=>{
  const list=[q,...(brief.factoryResearch?factoryQueries(brief):targetedQueries(brief))];const out=await Promise.allSettled(list.map(async terms=>{let results=[];try{results=await searchLiterature(terms.join(' '))}catch{}if(!Array.isArray(results)||!results.length)try{results=await fallback(terms.slice(0,2))}catch{}return Array.isArray(results)?results:[]}));
  const unique=new Map();for(const item of out)if(item.status==='fulfilled')for(const paper of item.value)if(paper?.url&&!unique.has(paper.url))unique.set(paper.url,paper);return [...unique.values()];
 };
 const [l,r,m]=await Promise.allSettled([lookup(),searchRegulatory?searchRegulatory(search):[],industry()]);
 const papers=(l.status==='fulfilled'?l.value:[]).filter(x=>safeUrl(x?.url)&&x.title).slice(0,brief.factoryResearch?20:8).map((x,i)=>({id:'L'+(i+1),type:'literature',title:clean(x.title,300),url:x.url,year:x.year||null,liveStatus:'retrieved',excerpt:clean(x.abstract,1200)}));
 const legal=(r.status==='fulfilled'&&Array.isArray(r.value)?r.value:[]).filter(x=>typeof x?.url==='string'&&x.url.startsWith('https://')&&x.title).sort((a,b)=>{
  const rank=x=>/ADDITIVES|1333-2008|EXTRACTION|2009-32|SPECS/.test(x.id)?0:1;return rank(a)-rank(b);
 }).slice(0,brief.factoryResearch?12:7).map((x,i)=>({id:'R'+(i+1),type:'regulatory',title:clean(x.title,300),url:x.url,liveStatus:x.liveStatus==='fetched'?'fetched':'link_only',excerpt:x.liveStatus==='fetched'?clean((x.excerpts||[]).join(' '),1000):'',scope:clean(x.scope,350)}));
 const market=(m.status==='fulfilled'&&Array.isArray(m.value)?m.value:[]).map((x,i)=>({id:'M'+(i+1),type:'industry',title:x.title,url:x.url,liveStatus:x.liveStatus,excerpt:x.excerpt}));
 const seed=brief.factoryResearch&&brief.intent?.makeCaramel?[
  {id:'F1',type:'regulatory',title:'FAO/WHO JECFA · Caramel colours specifications, Monograph 11 (2011)',url:'https://www.fao.org/4/i2358e/i2358e00.pdf#page=15',liveStatus:'reference',excerpt:'Sınıflandırma reaksiyon girdilerine dayanır; karbonhidratlar, gıda tipi asit/baz/tuz, sınıfa özgü amonyum ve sülfit ayrımı. Üretim dozu veya tesis koşulu kanıtı değildir.'},
  {id:'F2',type:'literature',title:'Sengar & Sharma · Food caramels: a review',url:'https://doi.org/10.1007/s13197-012-0633-z',year:2012,liveStatus:'reference',excerpt:'Karamel renk sınıfları, farklı gıda sistemleri, formülasyon ve renk analizleri üzerine derleme. Şirket lotu, tam reçete ve gerçek reaktör parametreleri için doğrudan validasyon değildir.'}
 ]:[];
 return {query:search,sources:[...seed,...papers,...legal,...market],literatureFound:papers.length,legalFetched:legal.filter(x=>x.liveStatus==='fetched').length,industryFetched:market.filter(x=>x.liveStatus==='fetched').length};
}
function validateReferences(report,evidence,passageLimit=1200){
 const records=Trace.index(evidence?.sources);
 const claims=(Array.isArray(report?.sourceNotes)?report.sourceNotes:[]).slice(0,12).flatMap(x=>{
  const s=records.get(x?.id);if(!s)return [];
  const trace=Trace.resolve(x.passage,[s.id],records,passageLimit);
  if(x.passage!=null&&!trace)return [];
  const note=clean(x.note,500);return note?[{id:s.id,note,...(trace?{trace}:{})}]:[];
 });
 return claims;
}
module.exports={collectEvidence,epmcRecords,queries,targetedQueries,validateReferences};
