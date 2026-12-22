const test=require('node:test'),assert=require('node:assert/strict');
const e=require('../expert'),rd=require('../public/rd-engine');
test('Product-only requests resolve to balanced pilot candidates',()=>{
 for(const [question,target] of Object.entries({'ranch':'sauce','aioli':'sauce','ketçap':'sauce','barbekü sos':'sauce','tavuk çeşnisi':'seasoning','draje parlatıcı':'glaze','siyah havuç':'extraction','mor içecek':'colorant','waffle kreması fıstık yeşili':'colorant'})){
  const b=e.prepare({question});
  assert.equal(b.manufacturingTarget,target);assert.ok(b.terms.length);
  const fs=rd.localReport(b.intent).report.formulations;
  assert.ok(fs.length>=3&&fs.every(x=>x.balanced),question);
  if(target==='sauce')assert.ok(fs[2].rows.some(x=>x.name==='Ksantan gam'));
 }
});
test('Advisor filters private input and calls exactly one provider',async()=>{
 let run,calls=0;
 e.mount({post:(path,...args)=>{if(path==='/api/expert')run=args.at(-1)}},{status:()=>({openai:true,gemini:true}),admit:()=>true,reserveProvider:()=>{},openai:async(_,input)=>{
 calls++;assert.ok(!input.includes('PRIVATE'));return {answer:'{"answer":"Pilot"}'};
 }});
 const res={status(){return this},json(x){return x}};
 const body={mode:'ensemble',consult:true,question:'PRIVATE neden emülgatör?',history:['PRIVATE tuz'],followUp:true,revise:['PRIVATE gliserin']};
 assert.equal((await run({body},res)).answer,'Pilot');assert.equal(calls,1);
 assert.equal((await run({body:{...body,question:'PRIVATE'}},res)).ok,false);assert.equal(calls,1);
});
test('Revision preserves only supported exclusions',()=>{
 const b=e.prepare({question:'daha açık',followUp:true,keep:['Gliserin kullanma','PRIVATE'],revise:['gliserin']});
 assert.ok(b.revision.goals.includes('Gliserin kullanma'));assert.ok(!JSON.stringify(b).includes('PRIVATE'));
});
