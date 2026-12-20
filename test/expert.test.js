'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {prepare,normalize,mount}=require('../expert');
test('one sentence extraction works with no numeric data, only safe terms',()=>{
 const b=prepare({question:'Black carrot antosiyanin ekstraksiyonu yapmak istiyorum. Gizli müşteri ABC-123.'});
 assert.equal(b.extraction,true);assert.equal(b.basisKg,100);assert.equal(b.basisSource,'reference');
 assert.deepEqual(b.known,{});assert.ok(b.terms.includes('black carrot'));assert.ok(b.terms.includes('anthocyanin'));
 assert.doesNotMatch(JSON.stringify(b),/ABC|Gizli/);
});
test('glucose and a simple goal work without fill-in fields; user facts preserved',()=>{
 const b=prepare({question:'Glikoz ile berrak içecek pH 3,2, 85 °C, 30 sn',known:{ph:3.5,batchKg:2},technicalContext:'sıvı, sitrik asit; özel kod ABC'});
 assert.ok(b.terms.includes('glucose'));assert.equal(b.known.ph,3.5);assert.equal(b.known.temp,85);assert.equal(b.known.seconds,30);
 assert.equal(b.basisKg,100);assert.doesNotMatch(JSON.stringify(b),/ABC/);
});
const report=()=>({title:'Pilot',summary:'Önce test et',recommendation:'Sulu pilot',parameters:[{name:'pH',value:'pilot aralık',reason:'gerekçe',verify:'ölç'}],process:[{step:'Hazırla',equipment:'tank',settings:'pilot',reason:'gerekçe',check:'ölç'}],quality:[{test:'pH',method:'kalibre cihaz',target:'pilot hedef'}],verification:['ölç'],formulations:[{title:'pilot',rows:[{name:'Su',role:'çözücü',pct:90},{name:'Ekstrakt',role:'pigment',pct:10}]}]});
test('reference formula grams calculated only for balanced actual percentage rows',()=>{
 const b=prepare({question:'mor içecek'});const r=normalize(report(),b);assert.equal(r.formulations[0].rows[1].grams,10000);
 const broken=report();broken.formulations[0].rows[1].pct=8;assert.equal(normalize(broken,b).formulations[0].rows[0].grams,null);
});
test('dual expert endpoint calls both models without asking for missing fields and preserves review status',async()=>{
 let handler;const calls=[];mount({post(path,...fns){assert.equal(path,'/api/expert');handler=fns.at(-1)}},{status:()=>({openai:true,gemini:true}),admit:()=>true,reserveProvider:p=>calls.push(p),openai:async(_s,input)=>{assert.match(input,/extraction/);return {answer:JSON.stringify(report())}},gemini:async()=>({answer:JSON.stringify({verdict:'revise',summary:'Pilot ayarı gerekli',findings:[{issue:'pH',action:'ölç'}]})})});
 const out={once(){},status(n){this.code=n;return this},json(d){this.data=d}};
 await handler({body:{question:'Black carrot antosiyanin ekstraksiyonu',mode:'ensemble'}},out);
 assert.deepEqual(calls,['openai','gemini']);assert.equal(out.data.ok,true);assert.equal(out.data.reviewed,false);assert.equal(out.data.audit.verdict,'revise');assert.equal(out.data.brief.basisSource,'reference');
});
test('missing provider blocks before calls; no implicit paid path',async()=>{
 let handler;mount({post(path,...fns){handler=fns.at(-1)}},{status:()=>({openai:false,gemini:true}),admit:()=>true,reserveProvider:()=>assert.fail('must not reserve')});
 const out={status(n){this.code=n;return this},json(d){this.data=d}};
 await handler({body:{question:'glikoz',mode:'ensemble'}},out);assert.equal(out.code,409);
 await handler({body:{question:'glikoz',mode:'local'}},out);assert.equal(out.code,400);
});

test('known dry feed and ratio compute theoretical solvent, not extract yield',()=>{
 const b=prepare({question:'siyah havuç ekstraksiyonu',known:{rawKg:10,ratio:8,cycles:2}});
 assert.deepEqual(b.charge,{perCycleKg:80,totalKg:160});assert.equal(b.basisKg,100);assert.equal(b.basisSource,'reference');
});
