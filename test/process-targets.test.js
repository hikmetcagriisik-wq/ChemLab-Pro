'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {targets,analyse}=require('../public/brief');
const {intent}=require('../public/rd-engine');
const {prepare,mount}=require('../expert');
const {publicBrief}=require('../technical-context');
const {append}=require('../public/projects');
const express=require('express'),{once}=require('node:events');

test('Signed, scaled and combined targets agree from local brief to specialist input',()=>{
 for(const [question,expected] of [
  ['Dondurma −18 °C 2 dk 30 sn 250 kg',{temp:-18,seconds:150,batchKg:250}],
  ['Dondurma -18,5°C,0,5 dk,parti 250 g',{temp:-18.5,seconds:30,batchKg:0.25}],
  ['Berrak mor içecek pH 3,4 85°C 30 sn, parti 0,25 ton',{ph:3.4,temp:85,seconds:30,batchKg:250}],
  ['Sos 0 ℃, 1 saat 2 dk 3,5 saniye, parti 100 kg',{temp:0,seconds:3723.5,batchKg:100}],
  ['pH 4 ve 85 °C, parti 5 kilogram. 1 dk, 60 sn',{ph:4,temp:85,batchKg:5,seconds:60}],
  ['Sos pH 4, pH 4, 0,07 dk, 4200 gram şeker',{ph:4,seconds:4.2}]
 ]){
  const form=analyse({brief:question}),server=prepare({question,consult:true,aim:'idea'});
  assert.deepEqual(form.errors,[],question);
  assert.deepEqual(intent(question).requested,expected,question);
  assert.deepEqual(server.known,expected,question);
  assert.deepEqual(server.intent.requested,expected,question);
  for(const [k,v] of Object.entries(expected))assert.equal(form[k],v);
 }
});
test('Ranges, partial numbers, invalid scales and separate steps cannot become single targets',()=>{
 for(const [key,items] of Object.entries({
  temp:['1234 °C','−51 °C','80–85 °C','80-85 °C','−20 ile −18 °C','en az 80 °C','85 °C, 20 °C','85 ± 2 °C'],
  ph:['pH 15','pH −1','pH 3,4–4,2','pH 2 ve pH 4','pH 3.5.6','pH > 5'],
  seconds:['0 sn','1 dk 90 sn','-30 sn','30–40 sn','1 dk, 30 sn','5 sn sonra 10 sn','2,5 dk 30 sn'],
  batchKg:['parti 50001 kg','parti 0 kg','parti 5–10 kg','parti 12 500 kg','parti −25 kg','parti 2 kg, parti 1 kg']
 })){
  for(const question of items){
   const result=targets(question);
   assert.ok(result.errors.length,question);
   assert.equal(result.known[key],undefined,question);
   assert.ok(prepare({question}).targetErrors.length);
  }
 }
 for(const text of ['5 kg şeker','10 kg hammadde ve 50 kg','3 g/kg, 2 kg','Sos doz 2 kg','Numune 5 g','2 kg/saat','Sos 1 kg, 5 kg']){
  assert.equal(targets(text).known.batchKg,undefined,text);
 }
});
test('A follow-up replaces its prior duration and keeps the original project untouched',()=>{
 const known={batchKg:250,temp:80,minutes:1,ph:4};
 const b=prepare({question:'Sos −5 °C, 1 dk 45 sn',followUp:true,known});
 assert.deepEqual(b.known,{batchKg:250,temp:-5,seconds:105,ph:4});
 assert.deepEqual(known,{batchKg:250,temp:80,minutes:1,ph:4});
 assert.deepEqual(b.intent.requested,b.known);
 assert.equal(prepare({question:'Sos pH 3,5',known}).known.ph,4);
 assert.equal(analyse({brief:'Sos pH 3,5',ph:4}).warnings.some(w=>w.includes('form değeri')),true);
});
test('Negative temperatures survive project history and the anonymized technical context',()=>{
 const data={temp:-18,brief:'Dondurma',customer:'PRIVATE',batchKg:250,seconds:60};
 const project=append(null,{type:'brief',title:'Pilot',data},'p1');
 assert.equal(project.events[0].data.temp,-18);
 const safe=publicBrief('PRIVATE',{universal:data,sales:{temp:-51}});
 assert.equal(safe.context.universal.temp,-18);
 assert.equal(safe.context.sales,undefined);
 assert.doesNotMatch(JSON.stringify(safe),/PRIVATE/);
});
test('Invalid requests stop at preview and submit before Windows approval, research or model calls',async t=>{
 const previous=process.env.CHEMLAB_FACTORY_RD;process.env.CHEMLAB_FACTORY_RD='true';
 t.after(()=>{if(previous==null)delete process.env.CHEMLAB_FACTORY_RD;else process.env.CHEMLAB_FACTORY_RD=previous});
 const app=express(),next=(_q,_s,n)=>n();app.use(express.json());
 let work=0;
 const unexpected=()=>{work++;return false};
 app.locals.windowsApi={confirm:unexpected,view:unexpected,preview:unexpected};
 mount(app,{auth:next,limit:next,status:()=>({openai:true}),admit:unexpected,reserveProvider:unexpected,research:unexpected,openai:unexpected});
 const server=app.listen(0,'127.0.0.1');await once(server,'listening');t.after(()=>server.close());
 for(const path of ['/api/expert','/api/expert/preview']){
  for(const payload of [{question:'Sos PRIVATE 80-85 °C'},{question:'Sos PRIVATE',known:{temp:500}},{question:'Sos PRIVATE '+'a'.repeat(4000)}]){
   const r=await fetch('http://127.0.0.1:'+server.address().port+path,{method:'POST',
    headers:{'Content-Type':'application/json','X-Expert-Job':'a'.repeat(32)},body:JSON.stringify({...payload,mode:'openai'})});
   assert.equal(r.status,422);
   const reply=await r.json();
   assert.equal(reply.code,'invalid_targets');assert.doesNotMatch(JSON.stringify(reply),/PRIVATE/);
  }
 }
 assert.equal(work,0);
});
