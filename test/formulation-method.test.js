
'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {method,saveTarget}=require('../public/formulation');
function entry(id,version,amount,previousRevisionId=null){
  return {id,version,previousRevisionId,title:'Pilot',revisionKey:'pilot',mode:'liquid',
    data:{mode:'liquid',primaryKey:'sample',secondaryKey:'none',carrier:'water'},
    rows:[{name:'A',fn:'Pigment',pct:amount},{name:'B',fn:'Taşıyıcı',pct:100-amount}]};
}
const bank=[entry('v2',2,20,'v1'),entry('v1',1,10)];
test('choose a method using only the explicitly selected sources',()=>{
  const before=JSON.stringify(bank);
  assert.equal(method(bank,'auto').mode,'from_scratch');
  assert.equal(method(bank,'auto','v2').mode,'improve_existing');
  const result=method(bank,'auto','v2','v1');
  assert.equal(result.mode,'blend_archive');
  assert.equal(result.delta,10);
  assert.equal(JSON.stringify(bank),before);
  assert.throws(()=>method(bank,'from_scratch','v2'));
  assert.throws(()=>method(bank,'improve_existing'));
  assert.throws(()=>method(bank,'auto','','v1'));
  assert.throws(()=>method(bank,'blend_archive','v2','v2'));
  assert.throws(()=>method(bank,'auto','missing'));
  assert.throws(()=>method(bank,'other'));
});
test('refuse incompatible grades, unbalanced inputs and stale sources',()=>{
  const changed=structuredClone(bank);
  changed[0].data.primaryGrade={name:'X'};
  assert.throws(()=>method(changed,'blend_archive','v1','v2'),/form/);
  changed[0].rows[0].pct=8;
  assert.throws(()=>method(changed,'improve_existing','v2'),/%100/);
  assert.throws(()=>method(bank,'improve_existing','v1'),/son sürüm/);
  const target=method(bank,'improve_existing','v2');
  assert.equal(saveTarget(bank,target,bank[0].data),'pilot');
  assert.throws(()=>saveTarget(bank,target,{...bank[0].data,primaryKey:'other'}));
  assert.throws(()=>saveTarget([entry('v3',3,30,'v2'),...bank],target,bank[0].data));
  assert.throws(()=>saveTarget([entry('v2',2,16,'v1'),bank[1]],target,bank[0].data));
  assert.throws(()=>saveTarget([],target,bank[0].data));
  assert.throws(()=>saveTarget(bank,method(bank,'auto','v1','v2'),bank[0].data));
});
test('a new study receives an independent key even with the same pigment',()=>{
  const target=method(bank,'from_scratch');
  assert.equal(saveTarget(bank,target,bank[0].data,()=> 'specimen'),'study-specimen');
  assert.equal(saveTarget(bank,null,bank[0].data),undefined);
});
