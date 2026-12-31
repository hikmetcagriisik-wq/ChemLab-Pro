'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {prepare,mount}=require('../expert');
const {runSpecialists,validateReviews}=require('../expert-specialists');
const {compare,menu,routes}=require('../expert-decisions');
const connectors=require('../expert-connectors');
const input={mode:'openai',question:'PRIVATE Berrak mor içecek, pH 3,4, 85 °C, 30 sn, 250 kg',consult:true,aim:'idea'};
const source={id:'L1',title:'Sentetik kaynak',url:'https://example.org/',excerpt:'Test',liveStatus:'retrieved'};
const limit=(low,high,extra={})=>({metric:'ph',unit:'pH',stage:'application',kind:'boundary',low,high,...extra});
const review=(role,ranges=[],extra={})=>({role,findings:['Bulguyu kontrol et'],tests:['Kontrol örneği'],sourceIds:['L1'],limitations:'Ölçüm gerekli.',disposition:'test',ranges,...extra});
const validated=(rows,roles=rows.map(x=>x.role))=>validateReviews(JSON.stringify({reviews:rows}),roles,[source]);
const idea={id:'P1',decision:'test',why:'Sentetik yaklaşım',trial:'Karşılaştırma deneyi',risk:'Renk değişimi',sourceIds:['L1']};
test('like-for-like limits conflict; independent experiments and different process steps never create false bounds',()=>{
 const result=compare(validated([
  review('quality',[limit(3,4),limit(8,9,{kind:'experiment'})]),
  review('process',[limit(4,5),limit(6,7,{stage:'preparation'})])
 ]),{ph:4});
 assert.equal(result.state,'test');assert.equal(result.tests.length,1);
 assert.equal(result.comparisons.length,2);assert.equal(result.experiments.length,1);
 assert.equal(result.comparisons[1].target,null);
 const outside=compare(validated([review('process',[limit(4,5)])]),{ph:3.4});
 assert.equal(outside.comparisons[0].state,'outside');assert.equal(outside.state,'hold');
 const clash=compare(validated([review('process',[limit(3,4)]),review('quality',[limit(5,6)])]));
 assert.equal(clash.comparisons[0].state,'conflict');assert.equal(clash.state,'hold');
 assert.equal(clash.comparisons[0].target,null);
});
test('invalid scopes, mixed units, duplicate roles, missing decisions and invented sources keep review open',()=>{
 const r=validated([review('chemistry',[limit(1,3,{unit:'°C'}),limit(2,1),limit(2,15),limit(1,2,{metric:'batchKg',unit:'kg'})],{sourceIds:['NOT-READ']}),review('quality',[],{disposition:null})]);
 const c=compare(r);assert.equal(c.state,'review');assert.equal(c.dropped,4);
 assert.equal(c.comparisons.length,0);assert.deepEqual(r[0].sourceIds,[]);
 assert.equal(validated([review('quality'),review('quality')],['quality'])[0].status,'incomplete');
 assert.equal(compare(validated([review('safety',[],{disposition:'hold'})])).state,'hold');
 assert.equal(compare([]).state,'review');
});
test('only public, selectable templates are linked and only by ID',()=>{
 const brief=prepare(input),options=menu(brief);
 assert.equal(brief.known.batchKg,250);assert.ok(brief.terms.includes('new product development'));
 assert.ok(options.length>=1);assert.equal(options[0].id,'P1');
 assert.doesNotMatch(JSON.stringify(options),/PRIVATE|price|rows|stock|lotCode/);
 for(const raw of [[{...idea,id:'P100'}],[{...idea,patch:{}}],[{...idea,sourceIds:['L9']}],[idea,idea],[{...idea,decision:'release'}]]){
  assert.deepEqual(routes(raw,options,{sources:[source]}),[]);
 }
 assert.equal(routes([idea],options,{sources:[source]})[0].title,options[0].title);
 assert.deepEqual(routes([idea],options,{sources:[{...source,citationStatus:'excluded'}]}),[]);
});
test('coordination sees unresolved limits before its own review and panel progress is preserved',async()=>{
 const checkpoints=[];let final;
 const result=await runSpecialists({brief:prepare(input),evidence:{sources:[source]},checkpoint:p=>checkpoints.push(p),call:async(_,text)=>{
  const body=JSON.parse(text);if(body.comparison)final=body;
  assert.ok(!text.includes('PRIVATE'));
  return {answer:JSON.stringify({reviews:body.roles.map(r=>review(r.role,r.role==='process'?[limit(4,5)]:[]))})};
 }});
 assert.equal(checkpoints.length,3);assert.ok(checkpoints[1].completed>checkpoints[0].completed);
 assert.equal(final.comparison.state,'hold');assert.equal(result.decision.state,'hold');
 assert.equal(result.completed,result.requested);
});
async function scenario(t,body,mode){
 const keys=['CHEMLAB_OPENAI_WEB_RESEARCH','CHEMLAB_FACTORY_RD','CHEMLAB_SPECIALIST_AGENTS'];
 const old=keys.map(k=>process.env[k]);keys.forEach((k,i)=>process.env[k]=String(i!==0));
 t.after(()=>keys.forEach((k,i)=>{if(old[i]===undefined)delete process.env[k];else process.env[k]=old[i]}));
 t.mock.method(connectors,'collectConnectors',async()=>{});
 let request;const calls=[],reservations=[];
 mount({get(){},post(path,...args){if(path==='/api/expert')request=args.at(-1)}},{
  status:()=>({openai:true}),admit:()=>true,reserveProvider:p=>reservations.push(p),research:async()=>({sources:[source]}),
  openai:async(_,text)=>{
   const x=JSON.parse(text);calls.push(x);assert.ok(!text.includes('PRIVATE'));
   if(mode==='quota')throw Object.assign(Error('quota'),{status:429});
   if(x.roles&&mode==='missing'&&x.roles[0].role==='independent')return {answer:JSON.stringify({reviews:[review('independent')]})};
   if(x.roles)return {answer:JSON.stringify({reviews:x.roles.map(({role})=>({...review(role,mode==='hold'&&role==='process'?[limit(6,7)]:mode==='dose'&&role==='quality'?[limit(.01,.1,{metric:'dosePct',unit:'% k/k'})]:[]),...require('../scripts/peer-fixture.cjs')(x,role)}))})};
   return {answer:JSON.stringify({answer:'Öneri',ideas:[idea]})};
  }
 });
 const res={once(){},status(code){this.code=code;return this},json(data){this.data=data}};
 await request({body},res);
 assert.equal(calls.length,reservations.length);
 return {calls,res};
}
test('a consistent idea becomes a validated card with no extra model call or raw question',async t=>{
 const {res,calls}=await scenario(t,input,'ok');
 assert.equal(res.code,200);assert.equal(calls.length,5);
 assert.equal(calls[4].comparison.state,'test');assert.equal(calls[4].known.batchKg,250);
 assert.equal(res.data.ideas[0].id,'P1');assert.equal(res.data.targets.ph,3.4);
});
test('no synthesis is charged when all local idea dose series fail the specialist boundary',async t=>{
 const {res,calls}=await scenario(t,input,'dose');
 assert.equal(res.code,200);assert.equal(calls.length,4);
 assert.equal(res.data.evidence.specialists.decision.state,'test');
 assert.deepEqual(res.data.ideas,[]);assert.equal(res.data.doseExclusions.length,2);
 for(const x of res.data.doseExclusions)assert.match(x.reason,/yüksek 0,2 % k\/k/);
 assert.doesNotMatch(JSON.stringify(res.data),/PRIVATE/);
});
test('a specialist conflict prevents further design or recipe calls',async t=>{
 const {res,calls}=await scenario(t,{...input,consult:false},'hold');
 assert.equal(calls.length,4);assert.equal(res.data.status,'hold');assert.equal(res.data.audit.verdict,'reject');
 assert.deepEqual(res.data.report.formulations,[]);assert.equal(res.data.factory.providerCalls,0);
});
test('quota stops all panels, consolidation and reservations without automatic retry',async t=>{
 const {res,calls}=await scenario(t,input,'quota');
 assert.equal(res.code,429);assert.equal(calls.length,1);
});

test('authenticated plan preparation touches no company records, model, search connector or reservation',()=>{
 let preview;const effects=[];
 const flag=process.env.CHEMLAB_FACTORY_RD;
 try{
  process.env.CHEMLAB_FACTORY_RD='true';
  const access=()=>{},limit=()=>{};
  mount({post(path,...handlers){if(path==='/api/expert/preview'){
   assert.equal(handlers[0],access);assert.equal(handlers[1],limit);preview=handlers.at(-1);
  }}},{auth:access,limit,status:()=>({openai:true}),admit:()=>effects.push('admit'),companyChecks:()=>effects.push('private'),
    reserveProvider:()=>effects.push('reserve'),openai:()=>effects.push('model'),research:()=>effects.push('search')});
  const response={json:x=>x,set(k,v){assert.equal(v,'private, no-store')}};
  const data=preview({body:input},response);
  assert.equal(data.available,true);assert.doesNotMatch(JSON.stringify(data),/PRIVATE/);assert.deepEqual(effects,[]);
  assert.equal(data.plan.targets.batchKg,250);
 }finally{if(flag===undefined)delete process.env.CHEMLAB_FACTORY_RD;else process.env.CHEMLAB_FACTORY_RD=flag}
 const api=require('../expert-specialists');
 const env={CHEMLAB_SPECIALIST_AGENTS:'true',CHEMLAB_FACTORY_RD:'true',CHEMLAB_OPENAI_WEB_RESEARCH:'true'};
 const b=prepare(input);
 assert.equal(api.preview(b,true,env).maxCalls,6);
 assert.equal(api.preview(b,false,env).maxCalls,14);
 assert.equal(api.preview({...b,revision:{}},false,env).maxCalls,13);
 assert.equal(api.preview(b,true,{}).maxCalls,1);
});

for(const consult of [true,false])test('incomplete independent review skips consolidation or production without pretending rejection '+consult,async t=>{
 const {res,calls}=await scenario(t,{...input,consult},'missing');
 assert.equal(calls.length,4);assert.equal(res.code,200);
 const c=res.data.evidence.specialists.decision;
 assert.equal(c.state,'review');assert.ok(c.peer.incomplete);
 if(consult)assert.deepEqual(res.data.ideas,[]);
 else{assert.equal(res.data.audit.verdict,'revise');assert.deepEqual(res.data.report.formulations,[])}
});
