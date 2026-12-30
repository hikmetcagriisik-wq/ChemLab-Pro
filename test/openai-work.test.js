'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {summary}=require('../public/openai-work');
function sample(){
 const plans=[['consult',5],['product',13],['revision',12]].map(([kind,maxCalls])=>({kind,maxCalls,panels:4,web:false}));
 return {ok:true,startedAt:new Date().toISOString(),limits:{openai:{access:{blocked:false},available:true,minuteLeft:6,dayLeft:12}},
  providers:{openai:{requests:3,responsesWithUsage:2,requestsWithoutUsage:1,inputTokens:30,outputTokens:10}},
  work:{plans,version:1,channel:'server-api',configured:true,factory:true,multi:false,model:'test'}};
}
test('server cost is unknown, usage is partial and no reservation is claimed',()=>{
 const data=sample(),v=summary(data);
 assert.deepEqual(v.entries.map(p=>p.state),['check','warn','warn']);
 assert.match(v.note,/kısmidir/);assert.equal(v.input,'30');
 assert.match(v.answer,/Henüz/);assert.match(v.listed,/kaydı yok/);
 data.providers.openai.responsesWithUsage=0;
 assert.equal(summary(data).input,'—');
 data.limits.openai.access.blocked=true;
 assert.ok(summary(data).entries.every(p=>p.state==='blocked'));
 data.limits.openai.access.blocked=false;data.work.multi=true;
 assert.match(summary(data).stopped,/ortak kota/);
});
test('plan listing and previous completion are separate from current authorization',()=>{
 const data=sample(),d={id:'device',model:'test',personal:true,connected:true,used:1,remaining:5,limit:6};
 Object.assign(data.work,{channel:'plan',session:d,catalog:{state:'visible'},last:null});
 assert.match(summary(data,d).listed,/katalogda/);
 assert.match(summary(data,d).answer,/Henüz/);
 assert.deepEqual(summary(data,d).entries.map(p=>p.state),['check','short','short']);
 d.connected=false;data.work.last={state:'completed'};
 assert.match(summary(data,d).answer,/tamamlandı/);assert.match(summary(data,d).stopped,/kapalı/);
 for(const change of [{id:'other'},{personal:false},{model:'other'}])assert.throws(()=>summary(data,{...d,...change}));
 assert.throws(()=>summary(data));
 d.used=2;assert.throws(()=>summary(data,d));
});
test('reject inconsistent task descriptions, credentials, unknown modes and mixed sessions',()=>{
 const data=sample();
 for(const diff of [{version:0},{channel:'__proto__'},{session:{}},{model:'sk-test'},{plans:[]},
  {plans:[...data.work.plans.slice(1),data.work.plans[2]]},{plans:[{kind:'consult',maxCalls:-1,web:false,panels:0}]}]){
  assert.throws(()=>summary({...data,work:{...data.work,...diff}}));
 }
 assert.throws(()=>summary(data,{personal:true}));
});
