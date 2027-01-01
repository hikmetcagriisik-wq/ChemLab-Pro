'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),express=require('express');
const R=require('../room'),M=require('../public/mentor'),{handle,TOOLS}=require('../mcp');
const d=M.design({text:'GİZLİFİRMA yoğurt için pembe',pigment:'betanin'}),route=d.routes.find(r=>r.id==='water-beet'),packet=M.packet({...d,routes:[route]});
const say=(summary,changes=[])=>({summary,changes});
const call=(name,args)=>handle({jsonrpc:'2.0',id:1,method:'tools/call',params:{name,arguments:args}});

test('two readers take turns, each change is checked and agreement needs both',()=>{
 const s=R.create(),code=s.open(packet);assert.match(code,/^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
 const first=s.write(code,'claude',say('Pancar oranını düşür.',[{op:'set',id:'beet',pct:34}]),'onay');
 assert.equal(first.verdict,'revizyon','nobody can approve before the other reader wrote');assert.notEqual(first.checks[0].level,'stop');
 assert.throws(()=>s.write(code,'claude',say('Yine ben.')),/Sıra karşı uzmanda/);
 const bad=s.write(code,'chatgpt',say('Yağ ekle.',[{op:'add',id:'sunflower',pct:10}]),'onay');assert.equal(bad.checks[0].level,'stop');assert.equal(bad.verdict,'revizyon','a blocked change cannot be approved');
 s.write(code,'claude',say('Yağ ayrışır, çıkar.',[{op:'set',id:'beet',pct:34}]),'onay');
 const end=s.write(code,'chatgpt',say('Katılıyorum.',[{op:'set',id:'beet',pct:34}]),'onay');assert.equal(end.state,'uzlaştı');
 assert.throws(()=>s.write(code,'claude',say('Devam')),/tamamlandı/);assert.equal(s.view(code,0).messages.length,4);assert.equal(s.view(code,3).messages.length,1);assert.equal(s.view(code,0).turn,null);
});
test('a room keeps no free text from the request, expires and refuses bad input',async()=>{
 let t=Date.now();const s=R.create({now:()=>t}),code=s.open({...packet,note:'GİZLİFİRMA'});
 assert.doesNotMatch(JSON.stringify(await s.read(code,'claude')),/GİZLİ/);
 assert.throws(()=>s.open({family:'x'}),/geçersiz/);assert.throws(()=>s.write(code,'başka',say('x')),/claude veya chatgpt/);assert.throws(()=>s.write(code,'claude',{summary:''}),/Özet boş/);
 t+=3*60*60*1000;assert.throws(()=>s.find(code),/süresi doldu/);assert.equal(s.size(),0);
});
test('the talk stops at the round limit',()=>{
 const s=R.create(),code=s.open(packet);for(let i=0;i<R.ROUNDS;i++){s.write(code,'claude',say('a'+i));s.write(code,'chatgpt',say('b'+i))}
 assert.equal(s.view(code,0).state,'tur sınırı');assert.throws(()=>s.write(code,'claude',say('x')),/tamamlandı/);
});
test('waiting returns as soon as the other reader writes',async()=>{
 const s=R.create(),code=s.open(packet),from=Date.now(),wait=s.read(code,'chatgpt',20);setTimeout(()=>s.write(code,'claude',say('Hazır.')),30);
 const x=await wait;assert.ok(Date.now()-from<2000);assert.equal(x.sıra,'ChatGPT');assert.equal(x.görüşler[0].özet,'Hazır.');
});
test('connector tools run the same desk and declare what they write',async()=>{
 const code=R.rooms.open(packet),read=await call('masa_oku',{kod:code,uzman:'claude'});assert.equal(read.result.structuredContent.sıra,'Claude');assert.ok(read.result.structuredContent.taslak.seçilebilirMaddeler);
 const w=await call('masa_yaz',{kod:code,uzman:'claude',ozet:'Öneri.',degisiklikler:[{islem:'set',kimlik:'beet',yuzde:34,neden:'daha akışkan'}]});assert.equal(w.result.structuredContent.kaydedildi,true);assert.equal(w.result.structuredContent.kuralMotoru.length,1);
 const late=await call('masa_yaz',{kod:code,uzman:'claude',ozet:'Tekrar.'});assert.equal(late.result.isError,true);
 const none=await call('masa_oku',{kod:'AAAA-AAAA-AAAA',uzman:'claude'});assert.equal(none.result.isError,true);assert.match(none.result.content[0].text,/yeni masa/);
 assert.equal((await call('masa_yaz',{kod:code,uzman:'chatgpt',ozet:'x',riskler:[1]})).result.isError,true);
 const tools=handle({jsonrpc:'2.0',id:2,method:'tools/list'}).result.tools;assert.deepEqual(tools.filter(t=>!t.annotations.readOnlyHint).map(t=>t.name),['masa_yaz','tasarim_yaz']);assert.equal(tools.length,Object.keys(TOOLS).length);
});
test('the page opens a room, adds a pasted answer and polls new messages',async t=>{
 const app=express();app.use(express.json());const pass=(q,s,n)=>n();R.mount(app,{limit:pass,readLimit:pass,store:R.create()});const server=app.listen(0);t.after(()=>server.close());
 const url='http://127.0.0.1:'+server.address().port+'/api/room',post=(p,b)=>fetch(url+p,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)});
 const {code}=await (await post('',{packet})).json();assert.ok(code);
 const ok=await (await post('/'+code,{who:'claude',text:'```json\n{"summary":"Yapıştırılan","changes":[]}\n```'})).json();assert.equal(ok.messages[0].opinion.summary,'Yapıştırılan');assert.equal(ok.turn,'chatgpt');
 assert.equal((await post('/'+code,{who:'chatgpt',text:'merhaba'})).status,400);assert.equal((await fetch(url+'/YOK')).status,404);assert.equal((await post('',{packet:{}})).status,400);
 assert.equal((await (await fetch(url+'/'+code+'?after=1')).json()).messages.length,0);
});
test('connector sign-in discovery answers 404 JSON, never the web page',async t=>{
 const server=require('../server').app.listen(0,'127.0.0.1');t.after(()=>server.close());await new Promise(r=>server.listening?r():server.once('listening',r));
 for(const p of ['/.well-known/oauth-protected-resource','/.well-known/oauth-protected-resource/mcp','/.well-known/oauth-authorization-server','/.well-known/openid-configuration','/authorize','/token','/register']){
  const r=await fetch('http://127.0.0.1:'+server.address().port+p);assert.equal(r.status,404,p);assert.match(r.headers.get('content-type'),/json/,p);await r.json();
 }
});
