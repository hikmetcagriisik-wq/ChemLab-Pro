const test=require('node:test'),a=require('node:assert/strict'),E=require('../expert'),R=require('../public/rd-engine');
test('manufacturing starts from carbohydrate while standardisation stays separate',()=>{
 for(const question of ['E150 A sıvı karamel nasıl üretirim','E150-B','E150C','E150d üretimi','Kajun','E163','E162','E100','E160c','E160d','E161b']){
  const b=E.prepare({question}),d=R.localReport(b.intent);
  a.ok(b.terms.length);a.equal(d.report.formulations.length,3,question);
  for(const f of d.report.formulations){
   a.ok(f.balanced);a.ok(f.manufacturingSteps.length);
   if(question.includes('150')){a.ok(f.feedOnly);a.doesNotMatch(f.rows[0].name,/karamel/i)}
  }
 }
 a.equal(R.intent('E150a hazır karamel seyreltme').makeCaramel,false);
});
test('AI commentary cannot replace a feed with purchased colour',async()=>{
 let run;
 E.mount({post:(path,...args)=>{if(path==='/api/expert')run=args.at(-1)}},{status:()=>({openai:true}),admit:()=>true,reserveProvider:()=>{},openai:async()=>({answer:JSON.stringify({advice:'Kontrol',formulations:[]})})});
 let out;
 await run({body:{mode:'openai',question:'E150D'}},{once(){},status(){return this},json(x){out=x}});
 a.equal(out.report?.advice,'Kontrol',out.error);a.equal(out.report.formulations.length,3);a.ok(out.report.formulations.every(f=>f.feedOnly));
});
