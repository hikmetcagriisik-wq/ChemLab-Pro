'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {compare,materials,amount}=require('../public/feasibility');
const engine=require('../public/rd-engine');
const formulations=()=>engine.rankedOptions(engine.localReport(engine.intent('Berrak mor içecek pH 3,4 250 kg'))).filter(e=>e.selectable).map(e=>e.f);
function config(routes){
 return {kg:'250',market:'TR',category:'unknown',machines:[{code:'PRIVATE',kind:'Karıştırıcı',capacity:120,minimum:30,resolution:1,rate:50,setup:10}],kind:'Karıştırıcı',
  inputs:materials(routes).map(()=>({price:'1,6',stock:250})),
  scenarios:routes.map(()=>({net:200,other:100,sale:4,demand:500,investment:2250}))};
}
test('commercial scenarios reuse actual formulation weights and equipment without persisting input',()=>{
 const f=formulations(),p=config(f),before=JSON.stringify([f,p]),result=compare(f,p);
 assert.equal(result.length,2);assert.equal(p.inputs.length,3);
 for(const r of result){
  assert.equal(r.material,400);assert.equal(r.total,500);assert.equal(r.unit,2.5);
  assert.equal(r.contribution,1.5);assert.equal(r.monthly,750);assert.equal(r.payback,3);
  assert.equal(r.station.count,3);assert.equal(r.station.minutes,330);assert.equal(r.market,'pending');
  assert.ok(r.checks.some(x=>x.includes('şarj')));assert.equal(r.stops.length,0);
 }
 assert.doesNotMatch(JSON.stringify(result),/PRIVATE/);assert.equal(before,JSON.stringify([f,p]));
});
test('stock is independent between pilots, shared within a pilot and separated by commercial form',()=>{
 const item=(pct,form)=>({name:'A',pct,form}),f={balanced:true,complete:true,title:'A',rows:[item(20,'toz'),item(30,'toz'),item(50,'sıvı')]};
 const routes=[f,f],p=config(routes);assert.equal(p.inputs.length,2);
 p.inputs[0].stock=100;p.inputs[1].stock=125;
 for(const r of compare(routes,p)){
  assert.deepEqual(r.gaps,[{label:'A · toz',kg:25,purchase:40}]);
  assert.equal(r.stockLimit,200);assert.deepEqual(r.bottlenecks,['A · toz']);
  assert.equal(r.purchase,40);assert.equal(r.monthly,null);assert.equal(r.payback,null);
 }
 p.inputs[1].price=null;p.inputs[1].stock=100;
 const first=compare(routes,p)[0];assert.equal(first.purchase,null);assert.equal(first.bottlenecks.length,2);
 p.inputs[0].stock='';assert.equal(compare(routes,p)[0].stockLimit,null);
 f.rows[1].form='';assert.equal(materials(routes).length,4);
});
test('missing data is not zero and zero demand or losses cannot repay a positive investment',()=>{
 const routes=formulations(),p=config(routes);
 p.inputs[0].stock='';p.inputs[0].price='';
 for(const r of compare(routes,p)){
  assert.equal(r.missing.length,1);for(const k of ['material','total','unit','contribution','monthly','payback'])assert.equal(r[k],null);
 }
 p.inputs[0].price=0;p.scenarios[0].demand=0;p.scenarios[1].sale=0;
 const [a,b]=compare(routes,p);assert.equal(a.monthly,0);assert.ok(b.monthly<0);
 assert.equal(a.payback,null);assert.equal(b.payback,null);
});
test('local market stop and physical capacity block cannot be removed by a positive sales assumption',()=>{
 const routes=formulations(),p=config(routes);p.category='tr_restricted';p.machines[0].minimum=110;
 for(const r of compare(routes,p)){
  assert.equal(r.station.state,'blocked');assert.equal(r.market,'blocked');assert.equal(r.stops.length,2);assert.equal(r.contribution,null);assert.equal(r.payback,null);
 }
 p.kind='';p.machines=[];p.category='unknown';p.scenarios[0].net=null;
 const [first]=compare(routes,p);assert.equal(first.station,null);assert.equal(first.unit,null);
});
test('invalid mass basis, unbalanced formulations, invalid numbers and stale price lists fail closed',()=>{
 const routes=formulations(),p=config(routes);
 for(const value of ['1e3',-1,'Infinity',true,{},NaN,'1.200,50'])assert.throws(()=>amount(value));
 for(const patch of [{kg:0},{market:'constructor'},{category:'valueOf'},{inputs:[]},{kind:'Filtre'}])assert.throws(()=>compare(routes,{...p,...patch}));
 p.scenarios[0].net=251;assert.throws(()=>compare(routes,p));p.scenarios[0].net=200;
 for(const patch of [{complete:false},{balanced:false},{feedOnly:true}])assert.throws(()=>compare([{...routes[0],...patch},routes[1]],p));
 routes[0].rows[0].pct++;assert.throws(()=>compare(routes,p));
});
