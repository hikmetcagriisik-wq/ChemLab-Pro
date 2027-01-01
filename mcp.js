'use strict';
// Read-only MCP endpoint (stateless Streamable HTTP). Pure local calculations: no model call,
// no stored input, no private archive. Lets Claude and ChatGPT apps use the engine as a connector.
const C=require('./public/ingredient-catalog'),L=require('./public/column-line'),M=require('./public/mentor'),H=require('./public/hybrid');
const VERSIONS=['2025-11-25','2025-06-18','2025-03-26'];
const NOTE='Genel başlangıç taslağıdır. Laboratuvar denemesi, lot analizi ve resmî mevzuat kontrolü gerekir.';
const str=(description,extra={})=>({type:'string',description,maxLength:4000,...extra}),num=(description,minimum,maximum)=>({type:'number',description,minimum,maximum});
const obj=(properties,required=[])=>({type:'object',properties,required,additionalProperties:false});
const arr=(description,properties,required,minItems,maxItems)=>({type:'array',description,minItems,maxItems,items:obj(properties,required)});
const strip=r=>({ad:r.title,uyum:r.fit,artılar:r.good,uyarılar:r.bad,biçim:r.kind,reçete:r.rows.map(x=>({kimlik:x.id,madde:x.name,yüzde:x.pct,kg:Number(x.kg.toPrecision(6)),işlev:x.role})),adımlar:r.steps,ekipman:r.equipment,riskler:r.risks,kontroller:r.checks,doz:r.dose,denetim:r.review.map(a=>({uzman:a.name,düzey:a.level,notlar:a.notes.map(n=>n.text)}))});
const TOOLS={
 tasarla:{title:'Ürün tasarla',description:'Tek cümleden renklendirici, çeşni, parlatıcı veya ekstraksiyon için tam deneme reçeteleri, adımlar, riskler ve uzman denetimi üretir. Şirket adı veya gizli reçete göndermeyin.',
  schema:obj({talep:str('Örnek: gazoz için koyu mor sıvı renklendirici'),secenek:num('Kaç seçenek dönsün (1-5)',1,5)},['talep']),
  run:a=>{const d=M.design(a.talep);return {varsayımlar:d.assumed,seçenekler:d.routes.slice(0,Math.round(a.secenek||3)).map(strip),not:NOTE}}},
 hammadde_ara:{title:'Hammadde ara',description:'Genel gıda hammaddesi kataloğunda işlev, pH, ısı, deneme aralığı ve izin uyarılarını arar.',
  schema:obj({sorgu:str('Ad, E kodu veya işlev'),grup:{type:'string',enum:Object.keys(C.GROUPS)}},['sorgu']),
  run:a=>({sonuçlar:C.search(a.sorgu,{group:a.grup||'',limit:25}).map(x=>({id:x.id,ad:x.name,kod:x.code,grup:C.GROUPS[x.group],pH:x.ph,enYüksekC:x.maxC,denemeYüzde:x.pilot,izin:C.EU[x.eu],işlev:x.role,dikkat:x.watch})),not:NOTE})},
 kolon_hatti:{title:'Kolon hattı hesapla',description:'Doğal pigment için kolon ekstraksiyonu, reçine, evaporasyon ve sprey kurutma beslemesini kütle dengesiyle hesaplar.',
  schema:obj({pigment:{type:'string',enum:Object.keys(L.PIGMENTS)},hammadde_kg:num('Ham madde kg',.01,1e6),oran_L_kg:num('Sıvı oranı L/kg',.5,60),evaporator_kg_saat:num('Evaporatör kapasitesi',.1,1e6)},['pigment']),
  run:a=>{const o=L.design({pigment:a.pigment,rawKg:a.hammadde_kg,ratio:a.oran_L_kg,evapRate:a.evaporator_kg_saat});const {profile,steps,warnings,...numbers}=o;return {pigment:profile.name,hesap:numbers,adımlar:steps,spreyAdımları:L.sprayLesson(o),uyarılar:warnings,hat:L.LINE,not:NOTE}}},
 sprey_besleme:{title:'Sprey besleme hesapla',description:'Konsantreden sprey kurutucu besleme çözeltisi, toz ve uçacak su miktarını hesaplar.',
  schema:obj({konsantre_kg:num('Konsantre kg',1e-6,1e7),konsantre_km:num('Kuru madde %',.1,99.9),tasiyici_orani:num('Kuru taşıyıcı / kuru ekstrakt',0,50),besleme_km:num('Hedef besleme kuru maddesi %',5,60),toz_nemi:num('Toz nemi %',.1,20)},['konsantre_kg','konsantre_km','tasiyici_orani','besleme_km']),
  run:a=>({...L.sprayFeed({concentrateKg:a.konsantre_kg,solids:a.konsantre_km,ratio:a.tasiyici_orani,feed:a.besleme_km,moisture:a.toz_nemi}),not:NOTE})},
 recete_denetle:{title:'Reçete denetle',description:'Her satırı “madde miktar” olan reçeteyi kural tabanlı denetler. Gizli reçeteyi göndermeyin, uygulamanın cihaz içi denetimini kullanın.',
  schema:obj({recete:str('Satır satır madde ve miktar'),ph:num('Ürün pH',1,13),sicaklik:num('En yüksek °C',0,250),kuru:{type:'boolean'},vegan:{type:'boolean'}},['recete']),
  run:a=>{const r=M.checkRecipe(a.recete,{kind:a.kuru?'dry':'',ph:a.ph??null,temp:a.sicaklik??null,vegan:a.vegan===true});return {satırlar:r.rows,okunamayan:r.errors.length,sonuç:r.level,bulgular:r.findings,not:NOTE}}},
 oneri_dogrula:{title:'Öneriyi doğrula',description:'Bir reçete için önerilen değişiklikleri tek tek dener: toplamı 100’e dengeler, çözünürlük, pH, emülsiyon, koruyucu ve doz kurallarını denetler. Kimlikleri tasarla veya hammadde_ara verir. Reçete önermeden önce kullanın. Gizli reçete göndermeyin.',
  schema:obj({bicim:{type:'string',enum:['water','wo','oil','susp','ow','solubil','dry','spray','glaze-oil','glaze-water','glaze-emulsion','glaze-alcohol'],description:'tasarla sonucundaki biçim'},recete:arr('Mevcut reçete, toplam 100',{kimlik:str('Madde kimliği'),yuzde:num('Yüzde k/k',0,100)},['kimlik','yuzde'],1,40),
   degisiklikler:arr('Denenecek değişiklikler',{islem:{type:'string',enum:H.OPS,description:'set: oranı değiştir, add: ekle, remove: çıkar, swap: yerine koy'},kimlik:str('Değişecek madde'),yerine:str('swap için yeni madde kimliği'),yuzde:num('Son yüzde',0,100)},['islem','kimlik'],1,5),
   ph:num('Ürün pH',1,13),sicaklik:num('En yüksek °C',0,250),vegan:{type:'boolean'},helal:{type:'boolean'}},['bicim','recete','degisiklikler']),
  run:a=>{
   const rows=a.recete.map(x=>{const m=C.get(x.kimlik);if(!m)throw Error('Bilinmeyen madde kimliği: '+x.kimlik.slice(0,40));return {id:m.id,name:H.named(m.id),pct:x.yuzde,kg:x.yuzde/100,role:m.role,group:m.group}});
   if(new Set(rows.map(r=>r.id)).size!==rows.length)throw Error('Aynı madde iki kez yazılmış.');
   if(Math.abs(rows.reduce((s,r)=>s+r.pct,0)-100)>.05)throw Error('Reçete toplamı 100 olmalı.');
   const family=rows.some(r=>r.group==='colour')?'colour':a.bicim.startsWith('glaze')?'glaze':'seasoning',route={kind:a.bicim,rows},brief={family,ph:a.ph??null,temp:a.sicaklik??null,vegan:a.vegan===true,halal:a.helal===true};
   const c=H.changes(a.degisiklikler.map(x=>({op:x.islem,id:x.kimlik,to:x.yerine,pct:x.yuzde??0})));if(c.dropped)throw Error('Bir değişiklik geçersiz. Kimlik, yerine ve yüzde alanlarını denetleyin.');
   const one=H.verify(route,brief,[{provider:'öneri',changes:c.list}]),all=H.compose(route,brief,c.list);
   return {tekTek:one.map(x=>({değişiklik:x.label,düzey:x.level,notlar:x.notes.map(n=>n.text)})),birlikte:{düzey:all.level,hatalar:all.errors,notlar:all.notes.map(n=>n.text),reçete:all.rows.map(r=>({kimlik:r.id,madde:r.name,yüzde:r.pct}))},not:'stop düzeyindeki öneriyi kullanmayın. ok, bilinen bir kural ihlali bulunmadı demektir, doğruluk kanıtı değildir. '+NOTE}}},
 search:{title:'Bilgi ara',description:'Katalog ve kolon rehberinde arar. Sonuç kimliğini fetch ile açın.',schema:obj({query:str('Arama')},['query']),
  run:(a,base)=>({results:[...C.search(a.query,{limit:15}).map(x=>({id:'madde:'+x.id,title:x.name,url:base+'/kilavuz'})),...Object.entries(L.PIGMENTS).filter(([,p])=>C.fold(p.name+' '+p.raw).includes(C.fold(a.query))).map(([id,p])=>({id:'kolon:'+id,title:p.name+' · kolon hattı',url:base+'/kilavuz'}))]})},
 fetch:{title:'Kaydı aç',description:'search sonucundaki kaydın tam metnini verir.',schema:obj({id:str('Kayıt kimliği')},['id']),
  run:(a,base)=>{const [kind,id]=a.id.split(':');
   if(kind==='madde'&&C.get(id)){const x=C.get(id);return {id:a.id,title:x.name,text:[x.role,x.watch,C.EU[x.eu],x.pilot?'Deneme aralığı %'+x.pilot.join('–'):'',x.ph?'pH '+x.ph.join('–'):'','En yüksek '+x.maxC+' °C',NOTE].filter(Boolean).join('\n'),url:base+'/kilavuz',metadata:{kod:x.code||''}}}
   if(kind==='kolon'&&Object.hasOwn(L.PIGMENTS,id||'')){const o=L.design({pigment:id});return {id:a.id,title:o.profile.name,text:[...o.steps.map((s,i)=>(i+1)+'. '+s.title+': '+s.how),...o.warnings,NOTE].join('\n'),url:base+'/kilavuz',metadata:{}}}
   throw Error('Kayıt bulunamadı.')}}
};
function valid(schema,args){
 if(!args||typeof args!=='object'||Array.isArray(args))return 'Girdi nesne olmalı.';
 for(const k of schema.required)if(args[k]===undefined)return k+' gerekli.';
 for(const [k,v] of Object.entries(args)){
  const p=Object.hasOwn(schema.properties,k)?schema.properties[k]:null;if(!p)return 'Bilinmeyen alan: '+k.slice(0,40);
  if(p.type==='array'){
   if(!Array.isArray(v)||v.length<p.minItems||v.length>p.maxItems)return k+' geçersiz.';
   for(const x of v){const bad=valid(p.items,x);if(bad)return k+': '+bad}
   continue;
  }
  if(typeof v!==p.type||p.type==='number'&&!(Number.isFinite(v)&&v>=p.minimum&&v<=p.maximum)||p.enum&&!p.enum.includes(v)||p.maxLength&&v.length>p.maxLength)return k+' geçersiz.';
 }
 return null;
}
function handle(message,base=''){
 const {id,method,params}=message&&typeof message==='object'&&!Array.isArray(message)?message:{};
 const error=(code,text)=>({jsonrpc:'2.0',id:id??null,error:{code,message:text}}),ok=result=>({jsonrpc:'2.0',id,result});
 if(message?.jsonrpc!=='2.0'||typeof method!=='string')return error(-32600,'Geçersiz istek.');
 if(id===undefined)return null;
 if(!['string','number'].includes(typeof id))return error(-32600,'Geçersiz kimlik.');
 if(method==='initialize')return ok({protocolVersion:VERSIONS.includes(params?.protocolVersion)?params.protocolVersion:VERSIONS[0],capabilities:{tools:{}},serverInfo:{name:'chemlab-pro',title:'ChemLab Pro Danışman',version:'1.0.0'},instructions:'Gıda Ar-Ge hesapları ve genel deneme taslakları. Şirket adı, müşteri veya gizli reçete göndermeyin. '+NOTE});
 if(method==='ping')return ok({});
 if(method==='tools/list')return ok({tools:Object.entries(TOOLS).map(([name,t])=>({name,title:t.title,description:t.description,inputSchema:t.schema,annotations:{title:t.title,readOnlyHint:true,destructiveHint:false,idempotentHint:true,openWorldHint:false}}))});
 if(method==='tools/call'){
  const t=Object.hasOwn(TOOLS,params?.name||'')?TOOLS[params.name]:null;if(!t)return error(-32602,'Araç bulunamadı.');
  const args=params.arguments??{},bad=valid(t.schema,args);
  try{
   if(bad)throw Error(bad);
   const data=t.run(args,base);
   return ok({content:[{type:'text',text:JSON.stringify(data)}],structuredContent:data});
  }catch(e){return ok({content:[{type:'text',text:String(e.message||'Hesap yapılamadı.').slice(0,300)}],isError:true})}
 }
 return error(-32601,'Desteklenmeyen yöntem.');
}
const ORIGINS=new Set(['https://claude.ai','https://claude.com','https://chatgpt.com','https://chat.openai.com']);
function mount(app,{limit,base=()=>''}){
 app.all('/mcp',limit,(req,res)=>{
  res.set('Cache-Control','no-store');
  const origin=req.get('origin');
  if(origin&&!ORIGINS.has(origin)&&origin!==base())return res.status(403).json({jsonrpc:'2.0',id:null,error:{code:-32600,message:'Kaynak reddedildi.'}});
  if(req.method!=='POST'){res.set('Allow','POST');return res.status(405).json({jsonrpc:'2.0',id:null,error:{code:-32000,message:'Yalnız POST desteklenir.'}})}
  const v=req.get('mcp-protocol-version');
  if(v&&!VERSIONS.includes(v))return res.status(400).json({jsonrpc:'2.0',id:null,error:{code:-32600,message:'Protokol sürümü desteklenmiyor.'}});
  const out=handle(req.body,base());
  out?res.json(out):res.status(202).end();
 });
}
module.exports={mount,handle,TOOLS};
