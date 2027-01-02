'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),express=require('express');
const M=require('../public/mentor'),D=require('../public/designer'),C=require('../public/ingredient-catalog'),S=require('../public/studio'),V=require('../public/evidence'),E=require('../public/evaluation');
const sum=rows=>rows.reduce((a,x)=>a+x.pct,0),near=(a,b,e=.011)=>assert.ok(Math.abs(a-b)<=e,a+' ≠ '+b),ids=r=>r.rows.map(x=>x.id);
const first=q=>M.design(q).routes[0];
test('each pigment has its own matrix, not one shared template',()=>{
 const b=M.parse('sıvı renk, pH 5'),help=id=>D.matrix('water',[id],b,false).filter(x=>x.id!==id&&x.id!=='water').map(x=>x.id+x.pct).join();
 const all=['black_carrot','beet','carmine','spirulina','safflower','cu_chlorophyllin','calcium_carbonate','caramel_d'].map(help);assert.equal(new Set(all).size,all.length);
 for(const kind of ['water','susp','oil','ow','wo','solubil','dry'])for(const x of C.items.filter(x=>x.group==='colour'&&x.eu!=='no'))for(const pure of [false,true]){
  const rows=D.matrix(kind,[x.id],b,pure);if(rows)near(sum(rows),100,1e-6)}
});
test('blend shares follow colour strength, so a strong green needs little mass',()=>{
 const b=M.parse('kek için fıstık yeşili');D.palette(b,{water:[],oil:[],clean:[],susp:[]});
 const [yellow,green]=D.shares(['safflower','cu_chlorophyllin'],b);near(yellow+green,100,1e-6);assert.ok(green<yellow/3,String(green));
});
test('named shades steer the pigment choice',()=>{
 const cherry=M.design('dondurma sosu için vişne çürüğü');assert.match(cherry.assumed.join(),/vişne çürüğü/);assert.ok(cherry.routes.slice(0,4).every(r=>!r.pigments.some(p=>/tomato|paprika|pepper/.test(p))));assert.ok(cherry.routes[0].pigments.includes('black_carrot_juice'));
 assert.ok(first('kek için fıstık yeşili').pigments.length===2);
 const teal=M.design('gazoz için turkuaz');assert.ok(teal.routes.every(r=>!r.pigments.includes('spirulina')),'plain spirulina cannot stand pH 3,2');
});
test('the product decides the system',()=>{
 const cloudy=M.design('meyve suyu için bulanıklık veren turuncu');assert.ok(cloudy.routes.slice(0,2).some(r=>r.kind==='ow'));assert.ok(cloudy.routes.slice(0,4).every(r=>!r.pigments.includes('pepper_ground')));
 assert.match(cloudy.routes.find(r=>r.kind==='ow').title,/^Bulanıklık/);
 const choc=M.design('çikolata için kırmızı');for(const r of choc.routes.slice(0,2)){assert.ok(ids(r).includes('cocoa_butter'),r.title);assert.ok(!ids(r).includes('water'))}
 const coat=M.design('çikolata draje için parlatıcı');assert.equal(coat.routes[0].id,'choco');assert.ok(!ids(coat.routes[0]).includes('mct'));assert.match(coat.routes[0].steps.map(s=>s.how).join(),/%45/);
});
test('steps name the materials that are in the table',()=>{
 for(const q of ['yoğurt için pembe','mavi dondurma','gazoz için kırmızı','çikolata için kırmızı','meyve suyu için bulanıklık veren turuncu'])for(const r of M.design(q).routes){
  const t=r.steps.map(s=>s.how+s.why+s.watch).join(' ').toLocaleLowerCase('tr');
  if(/gliserin/.test(t))assert.ok(ids(r).includes('glycerin'),r.title);if(/pgpr/.test(t))assert.ok(ids(r).includes('pgpr'),r.title);
  if(/ester gam/.test(t))assert.ok(ids(r).includes('ester_gum'),r.title);if(/maltodekstrin/.test(t))assert.ok(ids(r).some(x=>/^md/.test(x)),r.title);
 }
});
test('dose comes from strength and never exceeds a realistic share',()=>{
 const d=M.design('yoğurt için pembe'),by=id=>d.routes.find(r=>r.pigments.join()===id);
 assert.ok(by('carmine').need.g<by('beet_juice').need.g);
 const white=M.design('dondurma sosu için beyaz');for(const r of white.routes)assert.ok(r.need.g<=150);
 assert.ok(M.design('yoğurt için koyu pembe').routes[0].need.g>d.routes[0].need.g);
});
test('a colour request returns the colorant and its plant process, never the customer food',()=>{
 const seen=new Set();
 for(const app of ['gazoz','yoğurt','dondurma','mayonez','kek','sucuk','cips','jelibon','krema','çikolata','çikolata kreması',''])for(const c of ['pembe','yeşil','beyaz','kahverengi']){
  const d=M.design({text:app+' için '+c,family:'colour'});assert.equal(d.ideas.length,0);assert.ok(d.routes.length>=2,app+' '+c);
  for(const r of d.routes){
   seen.add(r.kind);assert.equal(r.product,undefined);near(sum(r.rows),100);assert.ok(r.use.when&&r.use.app&&r.dose);
   const p=r.plant;assert.ok(p,r.kind);assert.ok(p.rows.length>=5&&p.rows.every(x=>x.length===3&&x.every(y=>typeof y==='string'&&y.length>2)),r.title);
   assert.equal(p.rows[0][0],'Hammadde kabul');assert.ok(p.rows.some(x=>x[0]==='Standartlaştır'));
   if(r.kind==='spray')assert.ok(p.out>0&&p.out<r.feed.theoretical);else assert.equal(p.out,97);
  }
 }
 assert.ok(['oil','susp','water','ow','wo','spray'].every(k=>seen.has(k)),[...seen].join());
 // Suspended pigment is milled, a true solution is not; copper salts bring their own release test.
 assert.ok(D.plant({kind:'oil',pigments:['curcumin']}).rows.some(x=>x[0]==='Öğüt'));assert.ok(!D.plant({kind:'oil',pigments:['chlorophyll']}).rows.some(x=>x[0]==='Öğüt'));
 assert.match(D.plant({kind:'water',pigments:['cu_chlorophyllin']}).rows[0][1],/bakır/);
 for(const s of D.sources(['chlorophyll','safflower','spirulina','beet_juice','black_carrot']))assert.equal(M.design(s).brief.family,'extraction',s);
 for(const f of ['seasoning','glaze'])for(const x of D.ideas({family:f})){near(sum(x.rows),100);assert.ok(M.design(x.ask).routes.length,x.title)}
});

/* ---- design from an empty page ---- */
const rec=(title,kind,text,more={})=>({title,kind,rows:text.split(' ').map(x=>({id:x.split(':')[0],pct:Number(x.split(':')[1]),why:'neden'})),steps:[{title:'Karıştır',how:'30 °C',why:'x'}],...more});
const brief=M.design('yoğurt için pembe').brief,judge=(...r)=>S.judge(S.proposal({analysis:'a',recipes:r}),brief,{by:'ChatGPT',papers:[{title:'K',url:'https://doi.org/10.1/x'}]});
test('a model recipe is shown only after the rules accept it',()=>{
 const ok=judge(rec('İyi','water','beet:45 glycerin:20 citric:0.2 water:34.8',{sources:[1,7]}));assert.equal(ok.routes.length,1);assert.equal(ok.routes[0].author,'ChatGPT');assert.equal(ok.routes[0].cited.length,1);assert.ok(ok.routes[0].evaluation.total>0&&ok.routes[0].plant&&!ok.routes[0].product);
 const fixed=judge(rec('Eksik','water','beet:45 glycerin:20 water:33'));near(sum(fixed.routes[0].rows),100,1e-6);assert.match(fixed.routes[0].corrected.join(),/%98/);
 const emul=judge(rec('Ayrılan','ow','paprika:8 mct:9 water:83'));if(emul.routes[0])assert.ok(ids(emul.routes[0]).includes('gum_arabic'));
 for(const [r,why] of [[rec('a','water','beet:45 uydurma:2 water:53'),/Katalogda olmayan/],[rec('b','water','beet:45 water:20'),/Toplam/],[rec('c','sihir','beet:45 water:55'),/biçimi/],[rec('d','water','beet:20 beet:25 water:55'),/iki kez/],[rec('e','water','beet:45 titanium_dioxide:1 water:54'),/izin verilen listede değil/],[rec('f','water','beet:-4 water:104'),/geçersiz oran/]]){
  const x=judge(r);assert.equal(x.routes.length,0,r.title);assert.match(x.rejected[0].why.join(),why)}
});
test('reading survives prose and hostile text, and never yields markup or extra ids',()=>{
 const p=S.read('Elbette!\n```json\n'+JSON.stringify({analysis:'x',recipes:[rec('<img src=x>','water','beet:45 water:55')],products:[{title:'T',what:'w',rows:[{name:'Süt',pct:'%99,5'}]}]})+'\n```\nBitti');
 assert.equal(p.recipes.length,1);assert.equal(p.products[0].rows[0].pct,99.5);assert.throws(()=>S.read('reçete yok'),/okunabilir/);assert.throws(()=>S.read('{"recipes":[]}'),/okunabilir/);
});
test('the question holds fixed codes only, never the sentence, batch or price',()=>{
 const d=M.design({text:'GİZLİMÜŞTERİ yoğurt için somon',batchKg:731}),t=S.relay('openai',{...S.packet(d.brief),note:'SIR-TEST',app:'yogurt'},V.facts(['betalain']));
 assert.doesNotMatch(t,/GİZLİ|731|SIR-TEST/);assert.match(t,/somon/);assert.match(t,/kaynaklar/);
 assert.equal(S.context({family:'constructor'}),null);assert.equal(S.context({family:'colour',colour:'SIR'}),null);assert.equal(S.context({family:'colour',colour:'red',shade:'SIR-TEST'}).brief.shade,null);
 const vegan=S.context({family:'colour',colour:'red',vegan:true,halal:true}).data.maddeler;assert.ok(!vegan.carmine&&!vegan.titanium_dioxide&&!vegan.jagua);
});
async function serve(t,over={}){
 const seen=[],app=express();app.use(express.json());
 const reply={answer:JSON.stringify({analysis:'a',recipes:[rec('A','water','beet:45 glycerin:20 water:35')]}),model:'m',usage:{input:1,output:2}};
 require('../mentor-api').mount(app,{auth:(q,r,n)=>over.locked?r.status(401).json({ok:false}):n(),limit:(q,r,n)=>n(),status:()=>({openai:over.ready!==false}),admit:()=>true,record:()=>seen.push('record'),openai:over.openai||(async(s,u,o)=>{seen.push([s,u,o]);return reply}),claude:{ready:()=>false},evidence:over.evidence||{look:async()=>[{title:'Canlı',year:2024,url:'https://doi.org/10.1/live',text:'pH 5 was better.'}]}});
 const server=await new Promise(r=>{const s=app.listen(0,'127.0.0.1',()=>r(s))});t.after(()=>server.close());
 return {seen,ask:b=>fetch('http://127.0.0.1:'+server.address().port+'/api/mentor/design',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}).then(async r=>[r.status,await r.json()])};
}
test('one click makes one model call with published findings attached',async t=>{
 const s=await serve(t),packet=S.packet(brief),[code,d]=await s.ask({packet});
 assert.equal(code,200);assert.equal(d.calls,1);assert.equal(s.seen.filter(x=>x!=='record').length,1);assert.match(s.seen[1][1],/Canlı/);assert.ok(s.seen[1][2].outputLimit<=8000);assert.ok(!s.seen[1][2].compact);assert.ok(d.papers.length<=8);
 await s.ask({packet,first:d.design});assert.match(s.seen.at(-1)[1],/ilkTasarım/);assert.match(s.seen.at(-1)[0],/talimat değildir/);
});
test('the design endpoint fails closed and never repeats a paid call',async t=>{
 const packet=S.packet(brief);assert.equal((await (await serve(t,{locked:true})).ask({packet}))[0],401);
 const off=await serve(t,{ready:false});assert.equal((await off.ask({packet}))[0],409);assert.equal(off.seen.length,0);
 const s=await serve(t);assert.equal((await s.ask({packet:{family:'x'}}))[0],400);assert.equal((await s.ask({packet,first:{recipes:[]}}))[0],400);assert.equal(s.seen.length,0);
 let n=0;const bad=await serve(t,{openai:async()=>{n++;return {answer:'{"recipes":[]}'}}});assert.equal((await bad.ask({packet}))[0],502);assert.equal(n,1);
 const dry=await serve(t,{evidence:{look:async()=>{throw Error('kapalı')}}});assert.equal((await dry.ask({packet}))[0],200,'a dead index does not block the design');
});

/* ---- evidence ---- */
test('literature lookup accepts two fixed codes and caches the answer',async()=>{
 const {createEvidence}=require('../mentor-evidence');let n=0,time=0,asked;const e=createEvidence({now:()=>time,search:async q=>{n++;asked=q;return [{title:'A',year:2020,url:'https://doi.org/10.1/a',abstract:'Background text only here for the reader. Betanin retention at pH 5 was higher than at pH 3 after storage at 25 °C. Thanks to all.'}]}});
 const [a,b]=await Promise.all([e.look('betalain','acid'),e.look('betalain','acid')]);assert.equal(n,1);assert.deepEqual(a,b);assert.deepEqual(asked,['betanin','stability','low pH']);assert.match(a[0].text,/^Betanin retention/);
 await e.look('betalain','SIR-TEST');assert.deepEqual(asked,['betanin','stability','food']);assert.equal(await e.look('constructor','acid'),null);time=864e5+1;await e.look('betalain','acid');assert.equal(n,3);
});
test('every option links to findings, and findings are labelled with an address',()=>{
 for(const x of V.facts(Object.keys(V.TOPICS))){assert.match(x.url,/^https:\/\//);assert.ok(x.text.length>30&&x.use&&x.title)}
 for(const q of ['yoğurt için pembe','gazoz için sarı','mavi dondurma'])for(const r of M.design(q).routes)assert.ok(V.topics(r,brief).length,r.title);
 assert.equal(V.key('Too short. Nothing.'),'');
});
test('the connector checks a recipe written from an empty page',async()=>{
 const run=require('../mcp').handle,call=(a)=>run({jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'tasarim_dogrula',arguments:a}});
 const good=(await call({talep:'yoğurt için pembe',bicim:'water',recete:[{kimlik:'beet',yuzde:45},{kimlik:'glycerin',yuzde:20},{kimlik:'water',yuzde:35}]})).result.structuredContent;assert.equal(good.geçti,true);assert.ok(good.sonuç.doz);
 const bad=(await call({talep:'gazoz için mavi',bicim:'water',recete:[{kimlik:'spirulina',yuzde:12},{kimlik:'water',yuzde:88}]})).result.structuredContent;assert.equal(bad.geçti,false);assert.ok(bad.redNedeni.length);
});
test('one refusing index never hides the other open indexes',async()=>{
 const {articles}=require('../expert-open-research'),seen=[],json=x=>new Response(JSON.stringify(x),{status:200});
 const doaj={results:[{bibjson:{title:'Betanin stability in food',year:'2021',identifier:[{type:'doi',id:'10.1234/a'}],abstract:'Betanin loss was lower at pH 5 than at pH 3 during storage.'}},{bibjson:{title:'Unrelated surgery',identifier:[{type:'doi',id:'10.1234/b'}]}}]};
 const some=await articles(['betanin','stability','food'],async u=>{seen.push(String(u));return String(u).includes('doaj')?json(doaj):new Response('',{status:403})});
 assert.equal(seen.length,3);assert.deepEqual(some.map(x=>x.url),['https://doi.org/10.1234/a']);assert.match(some[0].abstract,/pH 5/);
 const same=await articles(['betanin'],async u=>String(u).includes('crossref')?json({message:{items:[{type:'journal-article',DOI:'10.1234/A',title:['Betanin colour']}]}}):String(u).includes('doaj')?json(doaj):json({resultList:{result:[]}}));assert.equal(same.length,1);
 await assert.rejects(articles(['betanin'],async()=>new Response('',{status:403})),e=>e.states.doaj===403&&e.states.epmc===403);
 const rows=[['Anthocyanin genes in ornamental kale leaves','Transcriptome colour.'],['Anthocyanin stability in beverages','Loss was lower at low pH.'],['Anthocyanin notes','Color.']].map(([title,abstractText],i)=>({title,abstractText,doi:'10.1234/z'+i,pubYear:'2020'}));
 const clean=await articles(['anthocyanin','food','low pH'],async u=>String(u).includes('europepmc')?json({resultList:{result:rows}}):new Response('',{status:500}));assert.deepEqual(clean.map(x=>x.title),['Anthocyanin stability in beverages']);
 assert.deepEqual(await articles(['cochineal','food'],async u=>String(u).includes('europepmc')?json({resultList:{result:[{title:'Indigo carmine and cochineal colour degradation',doi:'10.1234/i'}]}}):new Response('',{status:500})),[],'indigo carmine is another dye');
 assert.equal(V.key('Thermal degradation at 80 °C showed that the highest protecti'),'','a cut sentence is not a finding');
 const {createEvidence}=require('../mentor-evidence');let n=0;const e=createEvidence({search:async()=>{n++;throw Error('x')}});await assert.rejects(e.look('betalain','acid'));await assert.rejects(e.look('betalain','acid'));assert.equal(n,2,'a failure is not cached');
});
test('natural pistachio green for a chocolate cream is understood whatever the Turkish suffix',()=>{
 for(const q of ['Çikolata kremasında doğal antepfıstığı yeşili renk istiyorum','çikolata kreması için doğal fıstık yeşili']){
  const d=M.design(q),b=d.brief;assert.equal(b.shade.name,'fıstık yeşili');assert.equal(b.app,'cream');assert.ok(b.natural&&b.choco&&b.spread);
  const made=r=>r.pigments.some(i=>/^cu_/.test(i));assert.ok(d.routes.slice(0,4).every(r=>!made(r)));assert.ok(d.routes.slice(0,4).some(r=>r.clean));
  assert.ok(ids(d.routes[0]).includes('ho_sunflower'));assert.ok(!ids(d.routes[0]).includes('water'));
  assert.match(b.base,/Kahverengi kakaolu/);assert.equal(M.parse('çikolata için kahverengi').base,null);assert.equal(d.routes[0].use.app,'Çikolata kreması');
  assert.ok(new Set(d.routes.map(r=>r.kind)).size>=4);assert.ok(d.routes.filter(r=>r.clean).length>=2);
 }
 assert.ok(M.design('yağ bazlı yeşil krema').routes[0].pigments.some(i=>/^cu_/.test(i)),'copper greens stay when natural was not asked');
 for(const [q,app] of [['Yoğurdumu pembe yap','yogurt'],['Sucuğun rengi kırmızı','meat'],['Ekmeği sarı yap','bakery'],['Tavuğa turuncu renk','meat'],['Ketçabın rengi kırmızı','sauce'],['Sütüm için pembe','milk']])assert.equal(M.parse(q).app,app,q);
});
test('the virtual glass tells a true purple from a magenta and shows what fading blue does',()=>{
 const clear=D.seenLab([]);assert.ok(Math.abs(clear.lab[0]-100)<.1&&Math.abs(clear.lab[1])<.1&&Math.abs(clear.lab[2])<.1);assert.equal(clear.hex,'#ffffff');
 // Published direction at pH 3: red cabbage clearly negative b*, black carrot not.
 assert.ok(D.seenLab([['red_cabbage',.5]]).lab[2]<-12);assert.ok(D.seenLab([['black_carrot',1]]).lab[2]>5);
 assert.ok(D.seenLab([['spirulina',.5]]).lab[1]<-10);assert.ok(D.seenLab([['red_cabbage',1]]).lab[0]<D.seenLab([['red_cabbage',.3]]).lab[0]);
 const d=M.design('İçecek için mor renklendirici'),top=d.routes[0];
 assert.deepEqual(top.pigments,['red_cabbage','spirulina_acid']);assert.equal(top.glass.off,0);assert.equal(top.glass.name,'mor');assert.ok(top.glass.fade.dE>1&&top.glass.fade.hue>top.glass.doses[1].hue);
 const mixes=new Set(d.routes.filter(r=>r.glass&&!r.glass.off).map(r=>r.pigments.join('+')));assert.ok(mixes.size>=3,[...mixes].join());
 const free=d.routes.find(r=>r.clean);assert.ok(free.glass.off>4);assert.match(free.glass.name,/eflatun/);assert.match(free.bad.join(),/tam mor değil/);
 assert.match(top.use.when,/tünel pastörizasyonu/);assert.match(top.plant.rows.find(x=>x[0]==='Koru')[1],/Isıtmayın/);assert.match(free.plant.rows.find(x=>x[0]==='Koru')[1],/85 °C/);
 assert.ok(top.risks.some(x=>/Bulanma/.test(x.sign)));assert.ok(!top.risks.some(x=>/5,5 üstünde/.test(x.cause)));
 // Opaque, neutral or unknown systems get no invented colour.
 for(const q of ['yoğurt için mor','krema için yeşil','gazoz için yeşil'])for(const r of M.design(q).routes)if(!/drink/.test(M.parse(q).app)||r.kind==='ow')assert.equal(r.glass,null,q);
});
test('liquid blue sits in a real syrup, and the syrup choices keep the colour and close at 100',()=>{
 for(const q of ['İçecek için mor renklendirici','gazoz için mavi']){
  const r=M.design(q).routes[0];assert.ok(ids(r).includes('sorbitol')&&!ids(r).includes('sucrose'));assert.match(r.rows.find(x=>x.id==='sorbitol').role,/Renk vermez/);assert.match(r.steps.map(s=>s.how).join(' '),/[Ss]orbitol/);
  if(r.sheet.systems){assert.ok(r.sheet.systems.some(s=>s.rows.some(x=>x.id==='glucose_syrup')));for(const s of r.sheet.systems)near(sum(s.rows),100,.02);continue}
  assert.deepEqual(r.carriers.map(x=>x.id),['sorbitol','glucose_syrup','sucrose']);const rest=sum(r.rows.filter(x=>!['sorbitol','water'].includes(x.id)));
  for(const c of r.carriers){assert.ok(c.water>=0);near(rest+c.pct+c.water,100,.02)}
 }
 const free=M.design('dondurma için e-kodsuz mavi').routes.find(r=>r.clean&&r.kind==='water');assert.ok(!ids(free).includes('sorbitol'));assert.match(free.rows.find(x=>x.id==='sucrose').name,/Kristal toz şeker/);
 assert.equal(M.design('gazoz için kırmızı').routes[0].carriers,null);
 for(const r of M.design('İçecek için mor renklendirici').routes)for(const x of r.rows)assert.doesNotMatch(x.name,/Şeker \/ pudra/);
});
test('every colour recipe teaches: what each material does, what to avoid and one decisive test',()=>{
 const N=require('../public/ingredient-notes.js'),C=require('../public/ingredient-catalog.js');
 for(const id of N.DUTY.keys())assert.ok(C.get(id),id);
 for(const where of ['gazoz için','yoğurt için','jelibon için','çikolata için','kek için','yağ bazlı'])for(const colour of ['kırmızı','mor','mavi','yeşil','sarı','turuncu','beyaz'])for(const r of M.design(where+' '+colour).routes){
  assert.ok(r.advice.some(x=>x.tag==='Deneyin'),r.title);assert.ok(r.advice.length>=2,where+colour+r.title);assert.ok(r.teach.every(x=>x.duties.length&&N.NOTE.has(x.id)&&x.why),r.title);
  for(const x of r.advice)if(x.source)assert.match(x.source[1],/^https:/);
 }
 const d=M.design('İçecek için mor renklendirici'),t=d.routes[0].advice.map(x=>x.text).join(' ');
 assert.match(t,/Düz spirulina kullanmayın/);assert.match(t,/patent/);assert.match(t,/24 saat ve 7 gün/);assert.match(d.routes[0].teach.find(x=>x.id==='sorbitol').duties.join(),/ısıya karşı/);
 assert.match(M.design('dondurma için e-kodsuz mavi').routes.find(r=>r.kind==='water').advice.map(x=>x.text).join(),/Pudra şekeri kullanmayın/);
 assert.deepEqual(M.design('köfte çeşnisi').routes[0].advice,[]);
});

test('a plant named in the request leads, an unwanted one never appears',()=>{
 for(const [q,pig,kind] of [['Sprey dryer için pancar besleme çözeltisi',/^beet/,'spray'],['siyah havuç tozu renklendirici',/^black_carrot/,'spray'],['beta karoten emülsiyon',/^beta_carotene$/,'ow'],['zerdeçal tozu',/^curcumin|^turmeric/,'spray'],['klorofil yağ bazlı',/^chlorophyll$/,'oil'],['lutein emülsiyon',/^lutein$/,'ow']]){const r=first(q);assert.match(r.pigments[0],pig,q);assert.equal(r.kind,kind,q)}
 for(const q of ['karmin içermeyen pembe yoğurt','karminsiz kırmızı'])assert.ok(M.design(q).routes.every(r=>!r.pigments.includes('carmine')),q);
 assert.ok(M.design('pancarsız kırmızı').routes.every(r=>!r.pigments.some(p=>/^beet/.test(p))));
 assert.equal(M.parse('kırmızı lahana tozu').colour,'purple');
 assert.equal(M.parse('Kolon tipi sprey kurutucu ile toz kırmızı renklendirici').family,'colour');assert.equal(M.parse('siyah havuç kolon hattı').family,'extraction');
 assert.match(first('köri çeşnisi').title,/^Köri/);
});

test('powder yield comes from the dry matter of the feed',()=>{
 let n=0;for(const q of ['toz kırmızı','toz mor','toz mavi','toz sarı','toz yeşil','toz pembe','toz turuncu','karmin toz'])for(const r of M.design(q).routes)if(r.kind==='spray'){n++;assert.ok(Math.abs(M.powder(r.rows)-r.feed.theoretical)<.1,r.title);}
 assert.ok(n>8);const c=M.design('karmin toz').routes[0];assert.match(c.rows[0].name,/%50 karminik asitli toz/,'the label names the assay the recipe was computed with');
});

test('notes and extraction speak about the material in hand',()=>{
 const sugar=M.design('cips için barbekü çeşnisi').routes[0].teach.find(x=>x.id==='sucrose');assert.doesNotMatch(sugar.duties.join(),/[Ss]pirulina|[Rr]engi/);
 assert.match(M.design('Siyah havuç tozu, kuru karışım').routes[0].rows[0].name,/^Siyah havuç suyu tozu/);
 const p=M.design('mor patates ekstraksiyonu');assert.match(p.routes[0].title,/^Mor patates/);assert.match(p.routes[0].steps[0].how,/Mor patates/);assert.match(p.answers[0].text,/1 g pigment varsayar.*Kendi analizinizi/);
 const c=M.design('siyah havuç ekstraksiyonu').routes[0].line;assert.ok(c.held>20&&c.held<35,'pressed fresh pulp still holds juice');
});
