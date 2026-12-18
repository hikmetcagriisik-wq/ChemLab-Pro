'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {profile,role,valid}=require('../public/role-profile');
const {parseSheet,compareProfiles}=require('../archive-profile');

const make=(a,base=100)=>({rows:[['Ingredient','% mass'],['water',(100-a)*base/100],['black carrot',a*base/100],['Total',base]]});
const target={carrier:4,pigment:3};
test('role bins ignore arbitrary personal names and ambiguous roles',()=>{
  assert.deepEqual(profile([{name:'Su',pct:82},{name:'Siyah havuç',pct:18}]),target);
  assert.equal(profile([{name:'PRIVATE',pct:82},{name:'Siyah havuç',pct:18}]),null);
  assert.equal(profile([{name:'Su',pct:90},{name:'Siyah havuç',pct:18}]),null);
  assert.equal(role('water + anthocyanin'),null);
  assert.equal(role('polysorbate 80'),'emulsifier');
  assert.equal(role('curcumin'),'pigment');
  assert.equal(valid({carrier:4,pigment:3,PRIVATE:3}),false);
  assert.equal(valid({carrier:4,pigment:2.1}),false);
});
test('sheet classifier requires explicit header, total, coverage and balance',()=>{
  assert.deepEqual(parseSheet(make(30)).bins,target);
  const decimal=make(30,1);
  decimal.rows[1][1]='0,70';
  assert.equal(parseSheet(decimal).key,parseSheet(make(30)).key);
  assert.equal(parseSheet({...decimal,rows_truncated:true}),null);
  for(const header of ['price %','% dry','% purity','', 'kg']){
    const item=make(25);item.rows[0][1]=header;
    assert.equal(parseSheet(item),null);
  }
  for(const v of ['???',-1,29.9,Infinity]){
    const invalid=make(30);invalid.rows[2][1]=v;
    assert.equal(parseSheet(invalid),null);
  }
  assert.equal(parseSheet({rows:[...make(10).rows,...make(25).rows]}),null);
});
test('three distinct normalized contributions required for a group comparison',()=>{
  assert.equal(compareProfiles(target,[make(12),make(12,1),make(30)]),'insufficient');
  assert.equal(compareProfiles(target,[make(12),make(20),make(30)]),'bands');
  assert.equal(compareProfiles(target,[make(2),make(3),make(4)]),'functions');
  assert.equal(compareProfiles({acid:2,flavour:3},[make(2),make(3),make(4)]),'inconclusive');
});

test('spreadsheet scientific notation and zero placeholders keep the same profile',()=>{
  const x=make(20,1);
  x.rows[1][1]='8.0E-1';
  x.rows.splice(2,0,['',0]);
  assert.deepEqual(parseSheet(x).bins,target);
  x.rows[2][1]=0.0001;
  assert.equal(parseSheet(x),null);
});

test('coverage separates cached totals and ingredient input formulas from unrelated cells',()=>{
  const item=make(19);
  assert.equal(parseSheet(item).cacheDependency,undefined);
  assert.equal(parseSheet({...item,formulaCells:[[2,4]]}).cacheDependency,'none');
  assert.equal(parseSheet({...item,formulaCells:[[3,1]]}).cacheDependency,'total');
  for(const cell of [[1,0],[1,1],[0,1],[2,1]]){
    assert.equal(parseSheet({...item,formulaCells:[[3,1],cell]}).cacheDependency,'inputs');
  }
});

test('an explicitly selected pigment keeps its function without exposing its trade name',()=>{
  const rows=[{name:'Synthetic 01',pct:20},{name:'Water',pct:80}];
  assert.equal(profile(rows),null);
  rows[0].pigmentRow=true;
  assert.deepEqual(profile(rows),{carrier:4,pigment:3});
});

test('Generic language variants remain distinct from ambiguous ingredient blends',()=>{
  const {topics}=require('../technical-context');
  for(const name of ['KOH','NaOH','Potasyum hidroksit','Sodium hydroxide'])assert.equal(role(name),'alkali');
  for(const name of ['Red-Beet','Beetroot powder','Beet red','Purple_carrot','Mor havuç','Caramel colour','Lütein'])assert.equal(role(name),'pigment');
  for(const name of ['Caramel','KOH + water','beetroot sugar','caramel flavour','aspirin','alkOHol','beetle'])assert.notEqual(role(name),'pigment');
  assert.equal(role('KOH + water'),null);
  assert.ok(topics('Mor havuç').includes('black carrot'));
  assert.ok(topics('Red-beet').includes('red beet'));
  assert.ok(!topics('beetle').includes('red beet'));
});
