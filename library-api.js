'use strict';
// Açık kaynak araması. Dışarı yalnız sabit listedeki İngilizce sözcükler gider; kullanıcının cümlesi
// hiçbir dizine gönderilmez ve saklanmaz. Ücretsizdir, yapay zekâ çağrısı yapmaz.
const I=require('./public/innovation');
const research=require('./expert-open-research');
const TTL=6*3600*1000;

function request(body){
 const text=typeof body?.text==='string'?body.text.slice(0,600):'';
 const idea=typeof body?.idea==='string'?I.get(body.idea):null;
 const family=typeof body?.family==='string'&&I.family(body.family)?body.family:null;
 if(idea)return {label:idea.title,terms:I.termsFor(idea.id,family||I.familiesIn(text).find(f=>idea.f.includes(f))||null,text)};
 let terms=I.searchTerms(text).slice(0,3);
 if(family&&!I.subjects(text).length)terms=[I.family(family).term,...terms].slice(0,3);
 return {label:null,terms};
}
// Önce bütün sözcükler, az sonuçta ham madde + işlem, yine azsa yöntemin genel makaleleri (işaretli).
async function find(terms,fetchImpl=fetch){
 const join=(rows,more)=>[...rows,...more.filter(m=>!rows.some(r=>r.url===m.url))];
 let rows=await research.articles(terms,fetchImpl);
 if(rows.length<3&&terms.length>2)rows=join(rows,await research.articles(terms.slice(0,2),fetchImpl));
 if(rows.length<3&&terms.length>1)rows=join(rows,(await research.articles(terms.slice(1),fetchImpl).catch(()=>[])).map(r=>({...r,general:true})));
 return rows;
}
function createLibrary({fetchImpl}={}){
 const cache=new Map();
 async function search(body){
  const {terms,label}=request(body);
  if(!terms.length)return {ok:false,terms,links:[],error:'Aranacak konuyu yazın: ham madde (ör. siyah havuç, spirulina) ve işlem (ör. kurutma, ısı).'};
  const key=terms.join('|'),links=I.links(terms),hit=cache.get(key);
  if(hit&&hit.until>Date.now())return {...hit.value,label};
  const f=fetchImpl||fetch;
  // Üç sözcükle sonuç azsa iki sözcükle genişletilir.
  const [a,p]=await Promise.allSettled([find(terms,f),research.patents(terms,f)]);
  if(a.status==='rejected')return {ok:false,terms,links,label,error:'Açık makale dizinleri şu an yanıt vermiyor. Biraz sonra yeniden deneyin ya da aşağıdaki bağlantıları açın.'};
  const short=x=>({...x,abstract:String(x.abstract||'').slice(0,600)});
  const value={ok:true,terms,links,articles:a.value.slice(0,8).map(short),patents:p.status==='fulfilled'?p.value:[]};
  if(value.articles.length){cache.set(key,{until:Date.now()+TTL,value});if(cache.size>200)cache.delete(cache.keys().next().value);}
  return {...value,label};
 }
 return {search};
}
function mount(app,{limit,library=createLibrary()}){
 app.post('/api/library/search',limit,async(req,res)=>{
  res.set('Cache-Control','no-store');
  try{res.json(await library.search(req.body))}catch{res.status(502).json({ok:false,error:'Kaynak araması tamamlanamadı.',links:[]})}
 });
 return library;
}
module.exports={mount,createLibrary,request,find};
