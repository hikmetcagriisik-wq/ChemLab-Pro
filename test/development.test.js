'use strict';
// Development library, open-literature search and the additive dictionary. No network, no model.
const {test}=require('node:test'),assert=require('node:assert/strict'),express=require('express');
const I=require('../public/innovation'),A=require('../public/additives'),Z=require('../public/solver'),S=require('../public/studio'),LB=require('../library-api'),T=require('../team'),{handle}=require('../mcp');
const data=require('../public/eu-additives.json');

test('every development idea is a complete, measurable small trial',()=>{
 assert.ok(I.IDEAS.length>=40);assert.equal(new Set(I.IDEAS.map(x=>x.id)).size,I.IDEAS.length);
 const families=new Set(I.FAMILIES.map(f=>f.id)),areas=new Set(I.AREAS.map(a=>a[0]));
 for(const x of I.IDEAS){
  assert.ok(areas.has(x.area),x.id);assert.ok(x.f.length&&x.f.every(f=>families.has(f)),x.id);assert.equal(x.trial.length,3,x.id);
  for(const k of ['title','what','gain','gear','caution','measure'])assert.ok(x[k].length>3,x.id+' '+k);
  assert.ok(I.LEVELS[x.level]&&I.COSTS[x.cost],x.id);assert.ok(x.q.length&&x.q.every(w=>/^[a-zA-Z0-9 ₂-]+$/.test(w)),x.id);
 }
 for(const f of I.FAMILIES)assert.ok(I.ideas({families:[f.id]}).length>=3,f.id);
});
test('ideas follow the subject and the kind of question',()=>{
 assert.equal(I.plan('parlatıcı için yeni cihaz').top[0].id,'draje-sprey');
 assert.ok(I.plan('siyah havuç için yeni cihaz').top.every(x=>x.area==='cihaz'));
 assert.ok(I.plan('siyah havuç için yeni üretim yöntemi').top.every(x=>x.level!=='arastirma'));
 assert.deepEqual(I.plan('gazoz için mor renk').families,['anthocyanin','phycocyanin']);
 assert.ok(!I.plan('gazoz için mor renklendirici geliştirme').top.some(x=>x.id==='ogutme'));
});
test('only fixed search words ever leave: names, numbers and secrets stay behind',()=>{
 const said='Müşteri Deneme Gıda 4,75 TL için gizli ABC-991 reçetesi, siyah havuç ısı';
 assert.deepEqual(I.searchTerms(said),['black carrot','thermal stability']);
 const r=LB.request({text:said,idea:'recine'});assert.ok(r.terms.every(I.isTerm),r.terms.join());
 assert.deepEqual(LB.request({text:'Deneme Gıda gizli ABC-991'}).terms,[]);
 assert.ok(I.links(r.terms).every(([,url])=>url.startsWith('https://')&&!/991|gizli|Deneme/i.test(url)));
});

const article={title:'Black carrot anthocyanin food colorant: extraction and stability',doi:'10.1000/sentetik',pubYear:'2025',abstractText:'A food colorant study of black carrot anthocyanin extraction and thermal stability in beverages.',isOpenAccess:'Y'};
const patent={source:'PAT',id:'US1234567',title:'Food colorant drying process',pubYear:'2001',abstractText:'A food process.'};
function fake(seen,{down=false}={}){return async url=>{const u=String(url);seen.push(u);if(down)return new Response('',{status:503});
 const body=/SRC(%3A|:)PAT/.test(u)?{resultList:{result:[patent]}}:/europepmc|ebi\.ac\.uk/.test(u)?{resultList:{result:[article]}}:/doaj/.test(u)?{results:[]}:{message:{items:[]}};
 return new Response(JSON.stringify(body),{headers:{'content-type':'application/json'}})}}
test('the search returns papers and patents, is cached and never carries the sentence',async()=>{
 const seen=[],library=LB.createLibrary({fetchImpl:fake(seen)}),a=await library.search({text:'Deneme Gıda için siyah havuç ısı'});
 assert.equal(a.ok,true);assert.equal(a.articles[0].url,'https://doi.org/10.1000/sentetik');assert.equal(a.patents[0].number,'US1234567');
 assert.doesNotMatch(decodeURIComponent(seen.join()),/Deneme|Gıda/);
 const n=seen.length;await library.search({text:'siyah havuç ısı'});assert.equal(seen.length,n,'second identical search comes from the cache');
 const off=await LB.createLibrary({fetchImpl:fake([],{down:true})}).search({text:'spirulina kurutma'});
 assert.equal(off.ok,false);assert.ok(off.links.length);assert.match(off.error,/yanıt vermiyor/);
 assert.equal((await library.search({text:'merhaba'})).ok,false);
});

test('questions about methods, papers and E numbers are told apart from recipe orders',()=>{
 for(const q of ['Siyah havuç için yeni üretim yöntemi','spirulina ile ilgili makale var mı','Sektördeki yeni teknolojiler neler','pancar ekstraksiyonunda verimi nasıl geliştiririm','çeşni için yeni ürün fikri','Ürün geliştirme ve makale: Gazoz için mor renklendirici'])assert.equal(Z.understand(q).intent,'develop',q);
 for(const q of ['E202 içecekte izinli mi','E471 nedir','E171 kullanabilir miyim','E903 nerede kullanılır','E1450 hangi gıdalarda kullanılır'])assert.equal(Z.understand(q).intent,'additive',q);
 assert.equal(Z.understand('E163 reçetesi').intent,'design');assert.equal(Z.understand('yeni ürün olarak mor renklendirici istiyorum').intent,'design');
 assert.equal(Z.understand('ürünüm soluyor nasıl iyileştiririm').intent,'trouble');assert.equal(Z.understand('E150d karamel sınırı nedir').intent,'caramel');
 assert.equal(Z.understand('rakip haberleri').intent,'market');
});
test('the additive dictionary reads the official list',()=>{
 assert.equal(A.normalize('E 202'),'202');assert.deepEqual(A.find('E163 ve e-330 ile E150d'),['163','330','150d']);
 assert.equal(A.info(data,'202').name,'Potasyum sorbat');
 const drink=A.forApp(data,'202','drink')[0];assert.equal(drink.category,'14.1.4');assert.equal(A.limitText(drink.rows[0]),'En çok 300 mg/l');
 assert.equal(A.info(data,'171').listed,false);assert.match(A.info(data,'171').note,/çıkarıldı/);
 assert.equal(A.info(data,'777').known,false);
 assert.ok(A.categoryCount(data,'621')>10);
});

test('the AI team gets library ideas and abstracts for a development question, never the sentence',async()=>{
 const raw={kind:'develop',ids:['recine','ultrason','uydurma'],families:['anthocyanin'],terms:['black carrot','gizli ABC-991'],goals:[]};
 const m=S.matter(raw);assert.equal(m.data.kütüphaneFikirleri.length,2);assert.deepEqual(m.terms,['black carrot']);
 assert.equal(S.matter({kind:'develop',ids:['uydurma']}),null);
 const calls=[],app=express();app.use(express.json());const pass=(_q,_s,n)=>n(),asked=[];
 const answer={analysis:'Sentetik.',points:[{title:'Yol 1',how:'1 kg deneme',why:'[1]'}],recipe:[{name:'Sentetik madde',pct:100,why:'deneme'}],risks:[],tests:[]};
 T.mount(app,{auth:pass,limit:pass,readLimit:pass,deskLimit:pass,status:()=>({openai:true}),admit:()=>true,record:()=>{},evidence:null,
  articles:async terms=>{asked.push(terms);return [{title:'Sentetik makale',year:2025,url:'https://doi.org/10.1000/x',abstract:'Özet.'}]},
  openai:async(_s,user)=>{calls.push(user);return {answer:JSON.stringify(answer),model:'o',usage:{}}},
  claude:{refusal:()=>null,ask:async(_s,user)=>{calls.push(user);return {answer:JSON.stringify(answer),model:'c',usage:{}}}}});
 const server=await new Promise(r=>{const x=app.listen(0,()=>r(x))}),base='http://127.0.0.1:'+server.address().port;
 try{
  const start=await fetch(base+'/api/mentor/team',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({matter:raw})}).then(r=>r.json());
  let x;for(let i=0;i<100;i++){x=await fetch(base+'/api/mentor/team/'+start.id).then(r=>r.json());if(x.state!=='run')break;await new Promise(r=>setTimeout(r,10))}
  assert.equal(x.state,'done');assert.equal(x.calls,2);assert.deepEqual(asked,[['black carrot']]);
  assert.equal(JSON.parse(calls[0]).kaynaklar[0].başlık,'Sentetik makale');assert.doesNotMatch(calls.join(),/991/);
  assert.equal(x.papers[0].url,'https://doi.org/10.1000/x');assert.equal(x.review.recipe[0].pct,100);
 }finally{await new Promise(r=>server.close(r))}
});
test('the connector offers ideas and the additive list without a network call',()=>{
 const call=(name,args)=>handle({jsonrpc:'2.0',id:1,method:'tools/call',params:{name,arguments:args}}).result;
 const ideas=call('gelistirme_onerileri',{talep:'spirulina mavisi için yeni yöntem',sayi:3}).structuredContent;assert.equal(ideas.fikirler.length,3);assert.equal(ideas.fikirler[0].deneme.length,3);
 const e=call('katki_sorgula',{kod:'E202',urun:'drink'}).structuredContent;assert.match(e.ürün[0].koşullar[0],/300 mg\/l/);
 assert.equal(call('katki_sorgula',{kod:'abc'}).isError,true);
 const tools=handle({jsonrpc:'2.0',id:1,method:'tools/list'}).result.tools;assert.equal(tools.find(t=>t.name==='makale_ara').annotations.openWorldHint,true);
});
