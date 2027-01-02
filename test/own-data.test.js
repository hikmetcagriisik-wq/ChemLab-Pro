'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const O=require('../public/own-data.js'),M=require('../public/mentor.js'),X=require('../public/dossier.js'),P=require('../mcp.js');
const near=(a,b,t=1e-6)=>assert.ok(Math.abs(a-b)<=t,a+' ≠ '+b);
const spray=(powderKg,powderE1)=>({kind:'spray',feedKg:100,feedSolids:32,feedE1:4,powderKg,moisture:4,powderE1,date:'2030-01-02'});

test('own raw material: newest entry wins, wrong units are caught',()=>{
 let own=O.blank();own=O.add(own,{id:'curcumin',power:90,lot:'A-1'});own=O.add(own,{id:'curcumin',power:93,lot:'A-2'});
 assert.equal(O.assay(own).curcumin,93);assert.equal(own.mats.length,2);
 own=O.add(own,{id:'curcumin',power:92,lot:'A-2'});assert.equal(own.mats.length,2,'same lot is corrected, not repeated');assert.equal(O.assay(own).curcumin,92);
 assert.throws(()=>O.material({id:'curcumin',power:120}),/100/);assert.throws(()=>O.material({id:'yok',power:5}),/listeden/);assert.throws(()=>O.material({id:'curcumin',power:0}),/renk gücü/i);
 assert.match(O.material({id:'paprika',power:40}).note,/Birimi/);
});
test('own strength changes the recipe and the answer says so',()=>{
 const own=O.add(O.blank(),{id:'curcumin',power:80}),d=M.design({text:'Berrak limonata için %8 kurkumin WS',...O.forDesign(own)}),r=d.routes[0];
 near(r.rows.find(x=>x.id==='curcumin').pct,10,.01);assert.ok(d.answers.some(a=>a.ask==='Kendi ham maddeniz'&&/80/.test(a.text)));
 near(r.rows.reduce((a,x)=>a+x.pct,0),100,1e-6);
 assert.ok(!M.design('Berrak limonata için %8 kurkumin WS').answers.some(a=>a.ask==='Kendi ham maddeniz'));
});
test('plant numbers: middle of the last five batches, used by the spray and the column design',()=>{
 let own=O.blank();for(const kg of [20,28,27,29,28.5,28.2])own=O.record(own,spray(kg,11));
 const k=O.learn(own);assert.equal(k.spray.n,5,'the oldest odd batch has left');near(k.spray.collected,28.2/(32/.96)*100,.01);near(k.spray.kept,11/12*100,.05);
 const d=M.design({text:'dondurma için pancar sprey toz',...O.forDesign(own)});assert.ok(d.answers.some(a=>a.ask==='Kendi kurutucunuz'&&/Son 5/.test(a.text)));
 own=O.record(own,{kind:'column',pigment:'anthocyanin',rawKg:100,rawPower:2,outKg:10,outPower:13});near(O.learn(own).column.anthocyanin.recovery,65);
 const e=M.design({text:'100 kg siyah havuç kolon ekstraksiyonu',...O.forDesign(own)}).routes[0];assert.ok(e.spec.some(([n,v])=>/kendi 1 partiniz/.test(n)&&v==='%65'));
 assert.throws(()=>O.record(own,{kind:'column',pigment:'anthocyanin',rawKg:10,rawPower:2,outKg:10,outPower:13}),/çok renk/);
 assert.throws(()=>O.run({kind:'column',pigment:'anthocyanin'}),/sıfırdan büyük/);
});
test('a record above 100 percent within measuring error never breaks the design',()=>{
 const own=O.record(O.blank(),{kind:'column',pigment:'anthocyanin',rawKg:100,rawPower:2,outKg:10,outPower:20.3});
 assert.ok(M.design({text:'100 kg siyah havuç kolon ekstraksiyonu',...O.forDesign(own)}).routes.length);
});
test('lot trace finds raw material, product and customer; the trace text stays on the device',()=>{
 const d=X.create(M.design('İçecek için mor renklendirici'),0,{market:'TR'});d.lots.push({no:'P-7',type:'pilot',raw:'konsantre K-12, asit S-4',to:'MÜŞTERİ-9',out:'20'});
 assert.equal(O.trace([d],'k-12')[0].no,'P-7');assert.deepEqual(O.trace([d],'müşteri-9')[0].where,['müşteri']);assert.equal(O.trace([d],'zzz').length,0);assert.throws(()=>O.trace([d],'k'),/iki harf/);
 assert.ok(!/K-12|MÜŞTERİ-9/.test(JSON.stringify(X.snapshot(d))),'snapshot for models and connectors');
 const src=require('node:fs').readFileSync(require.resolve('../mcp.js'),'utf8');assert.ok(!/lotFields\(d\):/.test(src)&&(src.match(/lotFields\(d\)\.filter/g)||[]).length===2);
 assert.ok(!X.lot({...d,data:{...d.data,lab:{e1:'10',std:'50 20 -10'}}},{no:'1',kg:'10',out:'9'}).say.join(' ').match(/ham madde lotları|Kime gitti/),'trace fields are optional');
});
test('full backup leaves keys out and never overwrites silently',()=>{
 const p=O.pack([['chemlab_dossiers','[1]'],['rdJournal','x'],['chemlab_access_token','gizli'],['baska','y'],['chemlab_own_v1','{}']]);
 assert.deepEqual(Object.keys(p.data).sort(),['chemlab_dossiers','chemlab_own_v1','rdJournal']);
 const u=O.unpack({...p,data:{...p.data,chemlab_access_token:'gizli',baska:'z'}},k=>({chemlab_dossiers:'[2]',rdJournal:'x'})[k]??null);
 assert.deepEqual(u.add,[['chemlab_own_v1','{}']]);assert.deepEqual(u.differ,[['chemlab_dossiers','[1]']]);assert.equal(u.same,1);
 assert.throws(()=>O.unpack({type:'x'},()=>null),/tam yedeği değil/);
});
test('a damaged record is read as far as it is sound',()=>{
 const own=O.valid({mats:[{id:'curcumin',power:90},{id:'yok',power:3},null],runs:[{kind:'spray',collected:80,kept:95},{kind:'column',pigment:'anthocyanin',recovery:400},7]});
 assert.equal(own.mats.length,1);assert.equal(own.runs.length,1);assert.deepEqual(O.valid(null),O.blank());
});
