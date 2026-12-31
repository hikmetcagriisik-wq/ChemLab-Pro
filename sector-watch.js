'use strict';
/* Anahtarsız resmî ve açık haber kaynaklarını sabit konularla tarar.
   Model çağrısı yapmaz. Kullanıcı talebi, reçete, müşteri veya proje bilgisi almaz.
   İzlenen firma adı yalnız kullanıcının ayrı onayıyla, haber dizininde ve openFDA'da aranır. */
const {topics,company}=require('./public/sector-brief');
const HOSTS=Object.freeze({
 fda:'https://api.fda.gov/food/enforcement.json',
 fsa:'https://data.food.gov.uk/food-alerts/id',
 register:'https://www.federalregister.gov/api/v1/documents.json',
 efsa:'https://www.efsa.europa.eu/en/all/rss',
 news:'https://api.gdeltproject.org/api/v2/doc/doc'
});
const labels={fda:'openFDA · geri çağırma',fsa:'FSA · gıda uyarısı',register:'Federal Register · mevzuat',efsa:'EFSA · yayın ve haber',news:'GDELT · haber dizini'};
const day=86400000,limitBytes=2000000;
const entities={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '};
const text=(v,n)=>typeof v!=='string'?'':v.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1').replace(/&(#x[0-9a-f]{1,6}|#\d{1,7}|[a-z]{2,5});/gi,(m,e)=>{
  if(e[0]!=='#')return entities[e.toLowerCase()]??' ';
  const c=e[1].toLowerCase()==='x'?parseInt(e.slice(2),16):Number(e.slice(1));
  return c>31&&c<0x10ffff&&!(c>=0xd800&&c<=0xdfff)?String.fromCodePoint(c):' ';
 }).replace(/<[^>]*>/g,' ').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g,' ').replace(/\s+/g,' ').trim().slice(0,n);
function link(v,host){
 try{
  const u=new URL(String(v).replace(/^http:/,'https:'));
  if(u.protocol!=='https:'||u.username||u.password||u.port||u.href.length>900||!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(u.hostname))return '';
  if(host&&u.hostname!==host&&!u.hostname.endsWith('.'+host))return '';
  u.hash='';return u.href;
 }catch{return ''}
}
// Accept only a real calendar date that is not in the future.
function date(v,now){
 const s=String(v||''),m=s.match(/^(\d{4})-?(\d{2})-?(\d{2})/);
 const t=m?Date.UTC(+m[1],+m[2]-1,+m[3]):Date.parse(s);
 if(!Number.isFinite(t)||t>now+2*day||t<Date.UTC(2000,0,1))return '';
 const out=new Date(t).toISOString().slice(0,10);
 return m&&out!==m[1]+'-'+m[2]+'-'+m[3]?'':out;
}
const row=(source,now,x)=>{
 const title=text(x.title,260),url=x.url,when=date(x.date,now);
 return title&&url&&when?{source,title,url,date:when,...(x.note?{note:text(x.note,320)}:{}),...(x.level?{level:x.level}:{}),...(x.site?{site:text(x.site,80)}:{})}:null;
};
const parse={
 fda:(d,now)=>(Array.isArray(d?.results)?d.results:[]).slice(0,12).map(x=>{
  const id=/^[A-Z]-\d{3,5}-\d{4}$/.test(x?.recall_number)?x.recall_number:'';
  return id&&row('fda',now,{title:text(x.product_description,170)+' · '+text(x.recalling_firm,70),date:x.report_date,note:x.reason_for_recall,
   level:{'Class I':'1','Class II':'2','Class III':'3'}[x.classification],url:HOSTS.fda+'?search=recall_number:%22'+id+'%22'});
 }),
 fsa:(d,now)=>(Array.isArray(d?.items)?d.items:[]).slice(0,30).map(x=>row('fsa',now,{title:x?.title,date:x?.created,url:link(x?.alertURL,'food.gov.uk')||link(x?.['@id'],'food.gov.uk'),
  note:Array.isArray(x?.problem)?x.problem.map(p=>text(p?.riskStatement,320)).find(Boolean):''})),
 register:(d,now)=>(Array.isArray(d?.results)?d.results:[]).slice(0,10).map(x=>row('register',now,{title:x?.title,date:x?.publication_date,note:x?.abstract,url:link(x?.html_url,'federalregister.gov')})),
 efsa:(xml,now)=>[...String(xml).slice(0,limitBytes).matchAll(/<item\b[^>]*>([\s\S]{1,20000}?)<\/item>/gi)].slice(0,40).map(([,x])=>{
  const get=k=>x.match(new RegExp('<'+k+'\\b[^>]*>([\\s\\S]*?)</'+k+'>','i'))?.[1]||'';
  return row('efsa',now,{title:get('title'),date:text(get('pubDate')||get('dc:date'),60),note:get('description'),url:link(text(get('link'),900),'efsa.europa.eu')});
 }),
 news:(d,now)=>(Array.isArray(d?.articles)?d.articles:[]).slice(0,40).map(x=>row('news',now,{title:x?.title,date:x?.seendate,url:link(x?.url),site:x?.domain}))
};
const stamp=t=>new Date(t).toISOString().slice(0,10);
function urls(topic,now){
 const from=now-120*day,fda=new URL(HOSTS.fda),fsa=new URL(HOSTS.fsa),reg=new URL(HOSTS.register);
 fda.search='search='+encodeURIComponent('('+topic.fda+') AND report_date:['+stamp(from).replace(/-/g,'')+' TO '+stamp(now).replace(/-/g,'')+']').replace(/%20/g,'+')+'&sort=report_date:desc&limit=12';
 fsa.searchParams.set('_limit','30');fsa.searchParams.set('_sort','-created');
 for(const [k,v] of [['per_page','10'],['order','newest'],['conditions[term]',topic.register],['conditions[agencies][]','food-and-drug-administration'],['conditions[publication_date][gte]',stamp(now-365*day)]])reg.searchParams.append(k,v);
 return {fda:fda.href,fsa:fsa.href,register:reg.href,efsa:HOSTS.efsa,news:newsUrl(topic.news,30)};
}
// Official recalls of the watched companies. This keeps working when the news index refuses a shared address.
const firmUrl=(names,now)=>HOSTS.fda+'?search='+encodeURIComponent('recalling_firm:('+names.map(x=>'"'+x+'"').join(' OR ')+') AND report_date:['+stamp(now-730*day).replace(/-/g,'')+' TO '+stamp(now).replace(/-/g,'')+']').replace(/%20/g,'+')+'&sort=report_date:desc&limit=12';
function newsUrl(query,days){
 const u=new URL(HOSTS.news);
 for(const [k,v] of [['query',query+' (sourcelang:english OR sourcelang:turkish)'],['mode','artlist'],['format','json'],['maxrecords','40'],['sort','datedesc'],['timespan',days+'d']])u.searchParams.set(k,v);
 return u.href;
}
async function pull(fetchImpl,url,signal,json){
 const r=await fetchImpl(url,{headers:{Accept:json?'application/json':'application/rss+xml, application/xml, text/xml','User-Agent':'ChemLab-Pro (public sector watch)'},redirect:'error',signal:AbortSignal.any([signal,AbortSignal.timeout(12000)])});
 if(r.status===404&&url.startsWith(HOSTS.fda))return {results:[]}; // openFDA answers "no match" with 404.
 if(!r.ok)throw Object.assign(Error('source'),{status:r.status});
 const reader=r.body?.getReader();if(!reader)throw Error('body');
 const chunks=[];let size=0;
 try{for(;;){const x=await reader.read();if(x.done)break;size+=x.value.length;if(size>limitBytes)throw Error('size');chunks.push(Buffer.from(x.value))}}finally{reader.cancel().catch(()=>{})}
 const body=Buffer.concat(chunks).toString('utf8');
 return json?JSON.parse(body):body;
}
/* One instance per server. Identical questions share a short cache, and the news
   index is asked at most once in six seconds. A failed source is not retried. */
function create({fetchImpl=fetch,clock=Date.now,wait=ms=>new Promise(r=>setTimeout(r,ms))}={}){
 const cache=new Map();let queue=Promise.resolve(),last=-Infinity,pausedUntil=0;
 function news(url,signal){
  const job=queue.then(async()=>{
   if(clock()<pausedUntil)throw Object.assign(Error('paused'),{status:429});
   const gap=last+6000-clock();if(gap>0)await wait(gap);
   signal.throwIfAborted();last=clock();
   try{return await pull(fetchImpl,url,signal,true)}
   catch(e){if(e.status===429)pausedUntil=clock()+900000;throw e}
  });
  queue=job.catch(()=>{});return job;
 }
 const relevant=(source,x,topic)=>!['fsa','efsa'].includes(source)||topic.words.test((x.title+' '+(x.note||'')).toLowerCase());
 async function one(source,url,topic,signal){
  const saved=cache.get(url);
  if(saved&&saved.until>clock())return {...saved.value,rows:saved.value.rows.filter(x=>relevant(source,x,topic))};
  try{
   const data=source==='news'?await news(url,signal):await pull(fetchImpl,url,signal,source!=='efsa');
   if(source==='efsa'&&!/<(?:rss|rdf:RDF|feed)\b/i.test(String(data).slice(0,3000)))throw Error('format');
   if(source!=='efsa'&&(!data||typeof data!=='object'))throw Error('format');
   const rows=parse[source](data,clock()).filter(Boolean),value={state:'ok',rows,at:clock()};
   if(cache.size>=60)cache.delete(cache.keys().next().value);
   cache.set(url,{until:clock()+1800000,value});
   return {...value,rows:rows.filter(x=>relevant(source,x,topic))};
  }catch(e){return {state:e.status===429?'quota':'unavailable',rows:[],at:clock()}}
 }
 async function collect({topic:id,companies=[]},signal){
  const topic=topics.find(t=>t.id===id);
  if(!topic||!Array.isArray(companies)||companies.length>6)throw Object.assign(Error('scope'),{status:422});
  const names=[...new Set(companies.map(x=>{const n=company(x);if(!n||n!==x)throw Object.assign(Error('company'),{status:422});return n}))];
  const list=Object.entries(urls(topic,clock()));
  const jobs=list.map(async([source,url])=>[source,labels[source],await one(source,url,topic,signal)]);
  if(names.length)jobs.push((async()=>{
   const r=await one('news',newsUrl(names.length>1?'('+names.map(x=>'"'+x+'"').join(' OR ')+')':'"'+names[0]+'"',30),topic,signal);
   return ['company','GDELT · izlenen firmalar',r];
  })(),(async()=>['company','openFDA · izlenen firmalar',await one('fda',firmUrl(names,clock()),topic,signal)])());
  const parts=await Promise.all(jobs),seen=new Set(),rows=[];
  for(const [scope,,r] of parts)for(const x of r.rows){
   if(seen.has(x.url)){if(scope==='company')rows.find(y=>y.url===x.url).company=true;continue}
   seen.add(x.url);rows.push(scope==='company'?{...x,company:true}:{...x});
  }
  return {topic:id,at:clock(),sources:parts.map(([source,label,r])=>({source,label,state:r.state,at:r.at,records:r.rows.length})),
   rows:rows.sort((a,b)=>b.date.localeCompare(a.date)).slice(0,80)};
 }
 return {collect};
}
function mount(app,{auth,limit,watch=create()}){
 app.post('/api/sector',auth,limit,async(req,res)=>{
  res.set('Cache-Control','private, no-store');
  const body=req.body||{};
  if(Object.keys(body).some(k=>!['topic','companies'].includes(k)))return res.status(422).json({ok:false,error:'Yalnız konu ve onaylı firma adı gönderilebilir.'});
  const stop=new AbortController();res.once('close',()=>stop.abort());
  try{return res.json({ok:true,...await watch.collect({topic:body.topic,companies:body.companies??[]},AbortSignal.any([stop.signal,AbortSignal.timeout(40000)]))})}
  catch(e){return res.headersSent||res.destroyed?undefined:res.status(e.status===422?422:502).json({ok:false,error:e.status===422?'Konu veya firma adı geçersiz.':'Sektör kaynakları okunamadı.'})}
 });
}
module.exports={HOSTS,create,mount,parse,urls,text,link,date};
