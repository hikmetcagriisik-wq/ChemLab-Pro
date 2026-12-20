'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {parseBrief,validateDraft,deliberate,mount}=require('../deliberation');
const complete=()=>({answer:'Pilot taslak',productRecipe:{title:'A',rows:[{name:'siyah havuç',pct:10},{name:'su',pct:90}],processSteps:['Karıştır ve pilot doğrula'],qualityChecks:['pH ve bulanıklık ölçümü']},alternatives:[{title:'B',rows:[{name:'siyah havuç',pct:5},{name:'su',pct:95}]}]});
test('missing and comma decimal values are not defaulted into batch and pH',()=>{
 assert.deepEqual(parseBrief('renk',{ph:'3,2',temp:'85',batchKg:'',phase:''}),{ph:3.2,temp:85,request:'renk'});
});
test('both primary and alternative formulas must have valid 100% balances',()=>{
 const d=complete();assert.equal(validateDraft(d,{ph:3.2}).errors.length,0);
 d.productRecipe.rows[0].pct=-1;d.productRecipe.rows[1].pct=101;
 assert.ok(validateDraft(d,{}).errors.some(e=>e.code==='ROW'));
 d.productRecipe.rows=[];assert.ok(validateDraft(d,{}).errors.some(e=>e.code==='ROW'));
 d.productRecipe=null;assert.ok(validateDraft(d,{}).errors.some(e=>e.code==='RECIPE'));
});
test('auditor reject with zero objections cannot count as agreement',async()=>{
 const result=await deliberate({brief:{},draft:async()=>complete(),audit:async()=>({verdict:'reject',objections:[]}),revise:async()=>complete(),validate:validateDraft,maxRounds:0});
 assert.equal(result.joint.recommended,false);assert.ok(result.unresolved.some(e=>e.code==='VERDICT'));
});
test('route performs real adapters independently, counts each call, returns validated recipe and grams',async()=>{
 let handler;const calls=[];const reserved=[];
 const app={post(path,...fns){assert.equal(path,'/api/deliberate');handler=fns.at(-1)}};
 const draft=complete();
 const adapters={openai:async()=>{calls.push('openai');return {answer:JSON.stringify(draft)}},gemini:async(system)=>{calls.push('gemini');return {answer:JSON.stringify(system.includes('GÖRMEDEN')?{assessment:'pilot gerekli'}:{verdict:'approve',objections:[]})}}};
 mount(app,{...adapters,status:()=>({gemini:true,openai:true}),admit:()=>true,reserveProvider:n=>reserved.push(n),filterQuestion:()=> 'siyah havuç renklendirici',maxRounds:0});
 let result;const res={status(n){this.statusCode=n;return this},json(x){result=x}};
 await handler({body:{question:'teknik istek',context:{parameters:{ph:'3,2',temp:'85',batchKg:'2',color:'mor'}}}},res);
 assert.equal(result.ok,true);assert.equal(result.deliberation.joint.recommended,true);
 assert.deepEqual(calls,['openai','gemini','gemini']);assert.deepEqual(reserved,calls);
 assert.equal(result.productRecipe.rows[0].grams,200);assert.ok(result.productRecipe.processSteps.length);
});
test('missing provider returns useful 409 before any model request',async()=>{
 let handler;const app={post(path,...fns){handler=fns.at(-1)}};
 mount(app,{status:()=>({gemini:true,openai:false}),openai:async()=>assert.fail('should not call')});
 const res={status(n){this.statusCode=n;return this},json(x){this.body=x}};
 await handler({body:{question:'renklendirici'}},res);
 assert.equal(res.statusCode,409);assert.match(res.body.error,/OpenAI/);
});
