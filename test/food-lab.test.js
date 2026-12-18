'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {profiles,check}=require('../public/food-lab');
function sample(profile,amounts){
  return {profile,unit:'%',batchKg:2,rows:profiles[profile].rows.map(([name],i)=>({name,value:amounts[i]}))};
}
test('tiramisu and barbecue keep distinct ingredients and powder controls without invented quantities',()=>{
  const blank=check(sample('tiramisu',[]));
  assert.equal(blank.recipe.formulaStatus,'needs_data');
  assert.equal(blank.recipe.ingredients[0].percent,null);
  assert.match(blank.recipe.ingredients[0].name,/kahve/);
  assert.equal(blank.recipe.ingredients[1].name,'Şeker');
  assert.match(blank.recipe.allergenNotes[0],/Süt/);
  const bbq=check(sample('bbq',[20,20,20,20,20]));
  assert.deepEqual(bbq.errors,[]);
  assert.equal(bbq.loss,null);
  assert.match(bbq.recipe.qualityChecks.join(' '),/Homojenlik/);
  assert.equal(bbq.recipe.ingredients.reduce((a,r)=>a+r.kg,0),2);
});
test('mayo O/W and tomato sauce have distinct phase logic, output never changes the incoming percentages',()=>{
  const input=sample('mayo',[300,160,1460,80]);
  input.unit='g';input.outputKg='1,9';
  const m=check(input);
  assert.deepEqual(m.errors,[]);
  assert.equal(m.recipe.targetBase,'o_w');
  assert.equal(m.recipe.ingredients[2].percent,73);
  assert.ok(Math.abs(m.loss-0.1)<1e-10);
  assert.match(m.recipe.assumptions[1],/95.00/);
  const k=check(sample('ketchup',[30,45,15,8,2]));
  assert.equal(k.recipe.targetBase,'water');
  assert.match(k.recipe.processSteps.join(' '),/buharlaşma/);
});
test('bad masses, unsupported units, duplicate forms, fractional shortfalls and missing roles block approval',()=>{
  const d=sample('drink',[99,1]);
  for(const changes of [{outputKg:3},{outputKg:-1},{unit:'g',batchKg:null},{unit:'ml'},{batchKg:0},{rows:[]}]){
    assert.ok(check({...d,...changes}).errors.length);
  }
  for(const value of ['0.999','1kg',null,[],true,0,-1,Infinity])assert.ok(check(sample('drink',[99,value])).errors.length);
  d.rows[0].name=d.rows[1].name;assert.ok(check(d).errors.length);
  const kg=check({...sample('drink',[1.9,0.1]),unit:'kg'});
  assert.deepEqual(kg.errors,[]);
  assert.equal(kg.recipe.ingredients[1].percent,5);
});


test('Tiramisu dry flavour is separate from the application and added sugar is counted once',()=>{
  const input={...sample('tiramisuFlavour',[20,10,10,60]),finalG:500,dosePct:'0,4',sugarG:'30',outputKg:1.9};
  const {errors,recipe}=check(input);
  assert.deepEqual(errors,[]);
  assert.equal(recipe.productFamily,'flavour');
  assert.deepEqual(recipe.application,{finalG:500,dosePct:0.4,premixG:2,baseG:468,sugarG:30,measured:true});
  assert.equal(recipe.ingredients.reduce((s,i)=>s+i.kg,0),2);
  assert.equal(check({...input,sugarG:0}).recipe.application.baseG,498);
  for(const x of [{sugarG:''},{sugarG:498},{finalG:0},{dosePct:100},{outputKg:0.001},{batchKg:''}])
    assert.equal(check({...input,...x}).recipe.formulaStatus,'needs_data');
  const work=require('../public/production').describe({family:'flavour',productRecipe:{...recipe,pilotInput:input}});
  assert.equal(work.kg,2);
  assert.match(work.steps.join(' '),/Tatlı bazı 468 g/);
  input.rows[0].name='Sıvı aroma';
  assert.match(check(input).errors.join(' '),/toz form/);
});
