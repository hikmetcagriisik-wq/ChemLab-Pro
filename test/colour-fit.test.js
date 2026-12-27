'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {nearest,linked,trialSheet,publicContext,advise}=require('../public/colour-advisor');
const tests=[
 {name:'A',current:1,step:1,lab:[50,10,0]},
 {name:'B',current:2,step:-1,lab:[50,0,10]},
 {name:'C',current:3,step:.5,lab:[60,0,0]}
];
const init={ref:[51.11,2.13,3.27],base:[50,0,0],space:'hunter',tests,carrier:14,confirmed:true};
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,a+' ≠ '+b);
const control={lab:[52.5,2.5,2.5],limit:.25,confirmed:true};
test('three measured steps, unequal fractions, signed masses and independent validation',()=>{
 const r=nearest({...init,control,repeat:[50,.1,0]});
 assert.equal(r.state,'within');near(r.scatter,.1);near(r.best.error,0);near(r.validation.residual,0);
 [1.213,1.673,3.0555].forEach((g,i)=>near(r.best.rows[i].to,g));
 near(r.best.carrier,14.0585);
 for(const x of [r.best,r.centre,...r.alternatives]){
  near(x.weights.reduce((a,b)=>a+b),1);
  near(x.rows.reduce((a,b)=>a+b.to,x.carrier),20);
  assert.ok(x.weights.every(v=>v>=0&&v<=1));
 }
 assert.equal(nearest(init).state,'unchecked');
});
test('oblique response projection is permutation independent and confined to the measured region',()=>{
 const r=nearest({...init,ref:[50,8,8]});assert.equal(r.boundary,true);near(r.best.error,Math.sqrt(18));
 near(r.best.predicted[1],5);near(r.best.predicted[2],5);
 const set=tests.map((t,i)=>({...t,lab:[[49,-4,2],[47,2,2],[54,2,4]][i]}));
 for(const arr of [set,set.slice().reverse()]){
  const result=nearest({...init,tests:arr,ref:[50.7,0,2.2]});
  near(result.best.error,0);
  arr.forEach((row,i)=>near(result.best.weights[i+1],{A:.25,B:.15,C:.35}[row.name]));
 }
});
test('stop on ambiguous calibration, indistinguishable effects, invalid measurements or mass',()=>{
 for(const override of [{space:'net'},{confirmed:false},{carrier:.2},{tests:[...tests,tests[0]]},
  {repeat:[50,10,0]},{control:{...control,confirmed:false}},{control:{...control,limit:0}},
  {control:{...control,lab:[50,0,null]}},{tests:[{...tests[0],step:-2}]},
  {tests:[tests[0],{...tests[1],lab:[50,8,1e-8]}]},
  {tests:[tests[0],{...tests[1],name:' a '}]},{base:[-1,0,0]}])assert.throws(()=>nearest({...init,...override}));
 assert.equal(nearest({...init,ref:[50,-1,-1]}).state,'inconclusive');
 assert.equal(nearest({...init,ref:[50,.01,0],repeat:[50,.05,0],control}).state,'inconclusive');
 assert.equal(nearest({...init,control:{...control,lab:[52.5,2.5,3]}}).state,'outside');
});
test('use pilot mass and percentages without changing other ingredients, reject stale assignments',()=>{
 const rows=['A','B','C','D','E'].map((name,i)=>({name,pct:[1,2,3,14,80][i]}));
 const spec={rows,total:100,indices:[0,1,2],carrier:3};
 const l=linked(rows,100,spec.indices,3);
 near(l.carrier,14);assert.deepEqual(l.tests,tests.map(({name,current})=>({name,current})));
 const best=nearest(init).best;
 const sheet=trialSheet(spec,best);near(sheet[4].to,80);near(sheet[0].pct,1.213);
 near(sheet.reduce((s,x)=>s+x.to,0),100);near(rows[0].pct,1);
 for(const params of [[rows,0,[0],1],[rows,100,[0,0],1],[rows,100,[1],1],[rows.slice(0,4),100,[0],1]])assert.throws(()=>linked(...params));
 assert.throws(()=>trialSheet({...spec,total:500},best));assert.throws(()=>trialSheet(spec,{...best,carrier:0}));
});
test('external advice contains only a known verification state and local rejection overrides dosage',()=>{
 assert.equal(publicContext({calibration:'outside',control,tests}).calibration,'outside');
 assert.equal(publicContext({calibration:['within']}).calibration,'none');
 assert.doesNotMatch(JSON.stringify(publicContext({calibration:{control},tests})),/control|tests|52.5/);
 const v=advise({...init,reference:init.ref,sample:init.base,calibration:'outside',dose:50},'Kaç gram?');
 assert.doesNotMatch(v.actions.join(' '),/45 g|55 g/);assert.match(v.actions.join(' '),/yeniden ölç/);
});

test('OpenAI colour route refuses invalid calibration before reserving a call and retains only safe telemetry',async()=>{
 let handler,count=0;
 require('../colour-advisor-api').mount({post:(_p,_a,_l,h)=>{handler=h}},{
  status:()=>({openai:true}),available:()=>true,admit:()=>true,record:()=>count++,
  providers:{openai:async(_s,json)=>{
   assert.doesNotMatch(json,/private|52.5/);assert.equal(JSON.parse(json).calibration,'within');
   return {model:'synthetic',usage:{input:15,output:7,secret:'private'},answer:'{"advice":["Deneme"]}'};
  }}
 });
 const run=async calibration=>{
  const res={code:200,status(n){this.code=n;return this},json(body){this.body=body}};
  await handler({body:{calibration,control,question:'private'}},res);return res;
 };
 for(const s of ['inconclusive','outside','invalid'])assert.equal((await run(s)).code,422);
 assert.equal(count,0);
 const {body}=await run('within');assert.equal(count,1);assert.equal(body.provider,'OpenAI');
 assert.equal(body.model,'synthetic');assert.deepEqual(body.usage,{input:15,output:7});
});

test('repeat scatter can obscure two large but nearly parallel pigment responses',()=>{
 const pair=[tests[0],{...tests[1],lab:[50,8,.01]}];
 assert.throws(()=>nearest({...init,tests:pair,repeat:[50,.05,0]}),/tekrar farkı/);
 const triple=[...pair,tests[2]];
 assert.throws(()=>nearest({...init,tests:triple,repeat:[50,.05,0]}),/tekrar farkı/);
 assert.equal(nearest({...init,tests:triple,repeat:[50,.001,0],control:{...control,lab:[52.5,4.5,.0025]}}).state,'within');
});
