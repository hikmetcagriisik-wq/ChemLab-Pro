'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),express=require('express');
const {mount}=require('../draft'),P=require('../public/pilot'),B=require('../public/brief');
function prepare(brief){return P.prepare(P.summary({brief},B.analyse({brief}),'Belirsiz'));}
test('short clear purple beverage makes labeled pilot assumptions, never real customer values',()=>{
 const {brief,assumed}=prepare('Müşteri berrak soda içeceğinde mor renk');
 assert.deepEqual([brief.color,brief.matrix,brief.ph,brief.temp,brief.seconds,brief.batchKg],['mor','Berrak içecek',3.2,20,1800,1]);
 assert.deepEqual(P.gaps(brief),[]);
 assert.ok(['ph','temp','seconds','batchKg'].every(k=>assumed.includes(k)));
 assert.match(P.assumptionNotes(brief,assumed).join(' '),/pastörizasyon reçetesi değildir/);
 const known=prepare('Berrak mor soda, pH 6, 85 °C, 45 sn, parti 50 kg');
 assert.deepEqual([known.brief.ph,known.brief.temp,known.brief.seconds,known.brief.batchKg],[6,85,45,50]);
 assert.ok(!known.assumed.includes('ph'));
 assert.ok(B.analyse({brief:'berrak mor soda pH 3,2 pH 6'}).errors.length);
 assert.throws(()=>P.assumptionNotes(brief,['PRIVATE']));
});
test('target and continuous phase preserved; Turkish inflections and missing colour handled',()=>{
 const green=prepare('Fıstık yeşili');assert.equal(green.brief.color,'yeşil');assert.equal(green.brief.matrix,'Sulu faz');assert.ok(green.assumed.includes('matrix'));
 const mayo=prepare('Mayonez için yağ bazlı renklendirici');assert.equal(mayo.brief.targetForm,'liquid_os');assert.equal(mayo.brief.phase,'o_w');assert.ok(mayo.assumed.includes('color'));
 assert.equal(prepare('Ketçap için su bazlı kırmızı renklendirici').brief.family,'colorant');
});
test('purple clear guard excludes incompatible colour and oil/dispersions regardless of model',()=>{
 const {brief}=prepare('Berrak mor soda');
 for(const name of ['Paprika','Kurkumin','Beta karoten','Lutein','Spirulina','Ayçiçek yağı','Paprika + siyah havuç'])assert.ok(P.candidateIssues(brief,[{name,form:'Ekstrakt'}]).length,name);
 assert.ok(P.candidateIssues(brief,[{name:'Pigment X',form:'Suda dağılabilir'}]).length);
 assert.deepEqual(P.candidateIssues(brief,[{name:'Siyah havuç',form:'Suda çözünür ekstrakt'}]),[]);
 assert.ok(P.candidateIssues({...brief,ph:6},[{name:'Paprika'}]).length);
});
test('Gemini-only modern request runs one real protocol invocation, no OpenAI, wrong candidate filtered and grams verified (mock)',async t=>{
 const app=express();app.use(express.json());let calls=0;
 const {brief,assumed}=prepare('Müşteri berrak soda içeceğinde mor renk');
 const option=(name,form='Ekstrakt')=>({title:name,reason:'Pilot aday',equipment:'Tank',process:'Kontrollü karıştırma',risk:'Ton değişebilir',test:'Renk ve bulanıklık',criterion:'Referans',rows:[{name,form,role:'Renk',pct:100,grams:1,explain:{why:'Pilot renk',amount:'Başlangıç varsayımı',instead:'Karşılaştırmalı pilot',risk:'Ölçüm gerektirir'}}]});
 const gemini=async(system,input)=>{calls++;assert.match(system,/Mor berrak içeceğe/);const body=JSON.parse(input);assert.equal(body.brief.ph,3.2);assert.match(body.pilotAssumptions.join(' '),/müşteri verisi değil/);return {answer:JSON.stringify({answer:'Pilot',ph:3.2,dose:null,alternatives:[option('Paprika'),option('Siyah havuç'),option('Kırmızı lahana')]})}};
 const pass=(_q,_r,next)=>next();
 mount(app,{auth:pass,limit:pass,status:()=>({gemini:true,openai:false}),admit:()=>true,gemini,openai:()=>assert.fail('OpenAI must not be called')});
 const srv=app.listen(0,'127.0.0.1');await new Promise(r=>srv.once('listening',r));t.after(()=>srv.close());
 const send=mode=>fetch('http://127.0.0.1:'+srv.address().port+'/api/draft',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({requestId:crypto.randomUUID(),mode,brief,pilotAssumptions:assumed,archiveChecks:[],model:'',depth:'balanced',epoch:null})});
 assert.equal((await send('ensemble')).status,409);
 const r=await send('gemini');assert.equal(r.status,200);const data=await r.json();assert.equal(calls,1);assert.equal(data.providers.length,1);assert.equal(data.providers[0].name,'gemini');
 assert.deepEqual(data.alternatives.map(a=>a.title),['Siyah havuç','Kırmızı lahana']);assert.ok(data.alternatives.every(a=>a.rows[0].grams===1000));assert.match(data.checks.join(' '),/Paprika/);
 assert.match(data.notes.join(' '),/Tek sağlayıcı/);assert.equal(data.conflicts.length,0);
 const a=P.project(brief,data.alternatives[0],'sentetik',crypto.randomUUID(),assumed);assert.match(a.pilotAssumptions.join(' '),/müşteri verisi değil/);
});
