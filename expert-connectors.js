'use strict';
// Only fixed public hosts, read-only queries and allowlisted public vocabulary are sent.
// Credentials, private recipes and raw questions never cross these connector boundaries.
const {queries}=require('./expert-evidence');
const {collectOpenResearch}=require('./expert-open-research');
const ENDPOINTS=Object.freeze({consensus:'https://mcp.consensus.app/mcp',elicit:'https://elicit.com/api/mcp',wiley:'https://connector.scholargateway.ai/v2/mcp'});
const CC='https://chemicalcentury.com/api/v1/chemicals/';
const SSK='https://scholar-sidekick.com/api/audit';
const clean=(s,n=1000)=>typeof s==='string'?s.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim().slice(0,n):'';
const doi=s=>typeof s==='string'&&/^10\.\d{4,9}\/[^\s?#]{1,180}$/i.test(s.replace(/^https:\/\/doi\.org\//i,''))?s.replace(/^https:\/\/doi\.org\//i,''):'';
const status=(name,state,extra={})=>({name,state,...extra});
const publicSubject=b=>{
 const i=b.intent||{};
 if(i.makeCaramel)return 'food caramel colour class '+(['150a','150b','150c','150d'].includes(i.caramel)?i.caramel:'150a')+' carbohydrate manufacture process colour intensity';
 const words=queries(Array.isArray(b.terms)?b.terms:[]).filter(x=>typeof x==='string'&&/^[a-zA-Z0-9 _-]{1,60}$/.test(x)).slice(0,4);
 return (words.join(' ')||'food formulation')+' food manufacturing stability process';
};
function identityTerms(b){
 const i=b.intent||{},terms=b.terms||[];
 const allowed=['citric acid','ascorbic acid','sodium hydroxide','potassium hydroxide','glucose','sucrose','fructose','curcumin','chlorophyll','anthocyanin','beta carotene','glycerin','propylene glycol','ethanol','potassium sorbate','sodium benzoate','polysorbate 80','polysorbate 60','PGPR','OSA starch'];
 const found=allowed.filter(t=>terms.some(x=>String(x).toLowerCase()===t.toLowerCase()));
 if(i.makeCaramel)found.unshift('E'+(['150a','150b','150c','150d'].includes(i.caramel)?i.caramel:'150a'),'sucrose');
 return [...new Set(found)].slice(0,3);
}
function requestSignal(signal,ms){return signal?AbortSignal.any([signal,AbortSignal.timeout(ms)]):AbortSignal.timeout(ms)}
async function jsonHttp(fetchImpl,url,opts={},signal,ms=14000){
 const r=await fetchImpl(url,{...opts,redirect:'error',signal:requestSignal(signal,ms)});
 if(!r.ok)throw Object.assign(Error('connector_http'),{status:r.status});
 const txt=await r.text();if(txt.length>1500000)throw Error('connector_size');return JSON.parse(txt);
}
async function rpcMessage(response,id){
 if(/text\/event-stream/i.test(response.headers.get('content-type')||'')){
  const reader=response.body.getReader(),decoder=new TextDecoder();let buffer='';
  try{for(;;){const r=await reader.read();if(r.done)break;buffer+=decoder.decode(r.value,{stream:true});if(buffer.length>1500000)throw Error('connector_size');let sep;while((sep=buffer.search(/\r?\n\r?\n/))>=0){const match=buffer.slice(sep).match(/^\r?\n\r?\n/)[0];const frame=buffer.slice(0,sep);buffer=buffer.slice(sep+match.length);const data=frame.split(/\r?\n/).filter(x=>x.startsWith('data:')).map(x=>x.slice(5).trim()).join('\n');if(!data)continue;const value=JSON.parse(data);if(value.id===id)return value;}}}finally{reader.cancel().catch(()=>{});}
  throw Error('connector_rpc_missing');
 }
 const raw=await response.text();if(raw.length>1500000)throw Error('connector_size');return JSON.parse(raw);
}
async function mcpCall(name,tool,args,{fetchImpl=fetch,signal,token}={}){
 const endpoint=ENDPOINTS[name];if(!endpoint||!{consensus:['search'],elicit:['search_papers'],wiley:['search_wiley_fulltext']}[name].includes(tool))throw Error('connector_tool_not_allowed');
 const headers={'Content-Type':'application/json',Accept:'application/json, text/event-stream'};
 if(token)headers.Authorization='Bearer '+token;
 let id=0;
 async function rpc(method,params,notification=false){
  const req={jsonrpc:'2.0',method,params};if(!notification)req.id=++id;
  const r=await fetchImpl(endpoint,{method:'POST',headers:{...headers},body:JSON.stringify(req),redirect:'error',signal:requestSignal(signal,14000)});
  if(!r.ok)throw Object.assign(Error('connector_http'),{status:r.status});
  const session=r.headers.get('mcp-session-id');if(session)headers['Mcp-Session-Id']=session;
  if(notification){if(r.body)r.body.cancel().catch(()=>{});return;}
  const res=await rpcMessage(r,req.id);if(res.error||!res.result||res.result.isError)throw Error('connector_rpc_error');return res.result;
 }
 const initialized=await rpc('initialize',{protocolVersion:'2025-03-26',capabilities:{},clientInfo:{name:'ChemLab Pro',version:'1.0'}});
 if(!['2025-03-26','2025-06-18','2025-11-25','2024-11-05'].includes(initialized.protocolVersion))throw Error('connector_protocol');
 headers['MCP-Protocol-Version']=initialized.protocolVersion;
 await rpc('notifications/initialized',{},true);
 const listed=await rpc('tools/list',{}),spec=listed.tools?.find(t=>t.name===tool);
 if(!spec)throw Error('connector_tool_missing');
 // Respect published input schema and send only fields explicitly known to be public.
 const props=spec.inputSchema?.properties||{},params={};for(const [k,v] of Object.entries(args))if(Object.hasOwn(props,k))params[k]=v;
 if((spec.inputSchema?.required||[]).some(k=>!Object.hasOwn(params,k)))throw Error('connector_schema');
 return rpc('tools/call',{name:tool,arguments:params});
}
function literatureRecords(result,brand){
 const out=[],seen=new Set();let count=0;
 function visit(x,depth=0){if(++count>2200||depth>10||x===null||x===undefined)return;
  if(typeof x==='string'){const s=x.trim();if(s.startsWith('{')||s.startsWith('['))try{visit(JSON.parse(s),depth+1)}catch{}return;}
  if(Array.isArray(x)){for(const v of x.slice(0,100))visit(v,depth+1);return;}
  if(typeof x!=='object')return;
  const title=clean(x.title||x.paperTitle||x.paper_title,300),id=doi(x.doi||x.DOI||x.url||x.doi_url||x.doiUrl);
  const link=id?'https://doi.org/'+id:typeof x.url==='string'&&/^https:\/\/(?:consensus\.app|www\.consensus\.app|onlinelibrary\.wiley\.com|elicit\.com)\//.test(x.url)?x.url.slice(0,400):'';
  const excerpt=clean(x.abstract||x.takeaway||x.text||x.excerpt||x.snippet||x.passage||x.summary,1000);
  if(title&&link&&!seen.has(link)&&!/retract/i.test(title)){seen.add(link);out.push({type:'literature',title,url:link,year:Number(x.year||x.publication_year)||null,liveStatus:excerpt?'retrieved':'link_only',excerpt,provider:brand});}
  for(const v of Object.values(x).slice(0,60))visit(v,depth+1);
 }
 visit(result);return out.slice(0,6);
}
function applyCitationAudit(sources,claims,entries){
 const audited=[];const map=new Map();for(const e of entries||[]){const d=doi(e.retraction?.doi||e.matched?.doi||e.claimed?.doi||e.claim?.doi||e.doi);if(d)map.set(d.toLowerCase(),e);}
 for(const s of sources){const d=doi(s.url);if(!d)continue;const a=map.get(d.toLowerCase());if(!a)continue;
  const excluded=a.retraction?.isRetracted===true||a.retraction?.hasConcern===true||['mismatch','not_found','ambiguous'].includes(a.verdict);
  s.citationStatus=excluded?'excluded':a.verdict==='matched'?'identity_matched':'unverified';
  if(excluded){s.liveStatus='link_only';s.excerpt='';}audited.push({id:s.id,verdict:a.verdict||'unknown',retracted:a.retraction?.isRetracted===true,concern:a.retraction?.hasConcern===true});
 }
 return audited;
}
async function collectConnectors(brief,evidence,{fetchImpl=fetch,signal,env=process.env,mcp=mcpCall,openResearch=collectOpenResearch}={}){
 const notes=[],add=[],subject=publicSubject(brief),state=[];
 const researchTask=openResearch(brief,evidence,{fetchImpl,signal}).catch(()=>[{name:'Açık bilimsel veri tabanları',state:'unavailable'}]);
 const specs=[['Consensus','consensus','search',env.CHEMLAB_CONSENSUS_TOKEN,true],['Elicit','elicit','search_papers',env.CHEMLAB_ELICIT_TOKEN,false],['Wiley Scholar Gateway','wiley','search_wiley_fulltext',env.CHEMLAB_WILEY_TOKEN,false]];
 await Promise.all(specs.map(async ([label,name,tool,token,anonymous])=>{
  if(!token&&!anonymous){state.push(status(label,'authorization_required'));return;}
  try{const result=await mcp(name,tool,{query:subject,search_query:subject,question:subject,limit:3},{fetchImpl,signal,token});const rows=literatureRecords(result,label);add.push(...rows);state.push(status(label,rows.length?'retrieved':'empty',{records:rows.length}));}
  catch(e){state.push(status(label,e.status===401||e.status===403?'authorization_required':e.status===429?'rate_limited':'unavailable'));}
 }));
 const chemicals=identityTerms(brief);
 if(chemicals.length){const settled=await Promise.allSettled(chemicals.map(async id=>{
  const raw=await jsonHttp(fetchImpl,CC+encodeURIComponent(id)+'?detail=short',{},signal),data=raw.data;
  if(!data||Array.isArray(data)||data.ambiguity_warning)return null;
  const url=data.canonical_url;if(!/^https:\/\/chemicalcentury\.com\/articles\//.test(url||'')||!data.name)return null;
  const excerpt=clean(data.short_answer||data.summary,1000);
  return {type:'chemical',title:'CC INDEX · '+clean(data.name,100),url,liveStatus:excerpt?'retrieved':'link_only',excerpt,provider:'Chemical Century',scope:'CC INDEX, Chemical Century Editorial Team (edited by Gary Hodder), CC BY 4.0. Kimlik/bağlam; gıda kullanım onayı değildir.'};
 }));const found=settled.filter(x=>x.status==='fulfilled'&&x.value).map(x=>x.value);add.push(...found);state.push(status('Chemical Century',found.length?'retrieved':settled.every(x=>x.status==='rejected')?'unavailable':'empty',{records:found.length}));}else state.push(status('Chemical Century','not_applicable'));
 state.push(...await researchTask);
 const known=new Set((evidence.sources||[]).map(x=>x.url));for(const x of add){if(known.has(x.url))continue;known.add(x.url);evidence.sources.push({...x,id:'X'+known.size});}
 const claims=evidence.sources.filter(x=>x.type==='literature'&&doi(x.url)&&x.title).sort((a,b)=>Number(b.liveStatus==='fetched')-Number(a.liveStatus==='fetched')||Number(Boolean(b.excerpt))-Number(Boolean(a.excerpt))||Number(b.id?.startsWith('O'))-Number(a.id?.startsWith('O'))).slice(0,12).map(x=>({title:x.title,doi:doi(x.url)}));
 if(claims.length){try{const data=await jsonHttp(fetchImpl,SSK,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({claims,options:{checks:['retraction']}})},signal,20000);if(!data.ok||!Array.isArray(data.entries))throw Error('citation_audit');const audited=applyCitationAudit(evidence.sources,claims,data.entries);evidence.citationAudit=audited;state.push(status('Scholar Sidekick',audited.length?'retrieved':'empty',{checked:audited.length,excluded:audited.filter(x=>x.retracted||x.concern||['mismatch','not_found','ambiguous'].includes(x.verdict)).length}));}catch(e){state.push(status('Scholar Sidekick',e.status===429?'rate_limited':'unavailable'));}}else state.push(status('Scholar Sidekick','not_applicable'));
 state.push(status('ScholarGPT','equivalent_data_source',{detail:'OpenAlex + Europe PMC; doğrudan ChatGPT eklentisi değil'}),status('Chymia','equivalent_calculation',{detail:'Yerel kütle, faz ve KM hesapları; harici simülatör değil'}));
 evidence.connectors=state.sort((a,b)=>a.name.localeCompare(b.name));return evidence;
}
module.exports={collectConnectors,mcpCall,literatureRecords,applyCitationAudit,publicSubject,identityTerms};
