'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {validateRows,validateImport,compare,merge}=require('../public/formulation');
const record=(id,pct)=>({id,title:'Pilot',mode:'liquid',data:{mode:'liquid',primaryKey:'a',carrier:'base',activePct:pct},
  rows:[{name:'A',fn:'Pigment',pct},{name:'B',fn:'Baz',pct:100-pct}]});

test('blend mass balance respects ratios and keeps sources independent',()=>{
  const a=record('1',20),b=record('2',10);
  assert.deepEqual(compare(a,b,25).map(r=>r.pct),[12.5,87.5]);
  assert.equal(a.rows[0].pct,20);
  for(const share of [0,100,'',NaN])assert.throws(()=>compare(a,b,share));
  assert.throws(()=>compare(a,a,50));
});
test('blend refuses mismatched commercial forms, carriers and processes',()=>{
  for(const key of ['primaryGrade','mode','carrier','primaryKey','emulsifier']){
    const a=record('1',20),b=record('2',10);
    a.data[key]='different';
    assert.throws(()=>compare(a,b,50));
  }
});
test('strict mass check never silently normalizes a deficit or an invalid unit',()=>{
  for(const pct of [-1,NaN,99.99,100.01,'100 kg',null])
    assert.throws(()=>validateRows([{name:'A',fn:'test',pct}]));
});
test('restore rejects incompatible items as a group and prevents ambiguous identities',()=>{
  const allowed={mode:['liquid'],primaryKey:['a']};
  const a=record('1',20),b=record('2',10);
  assert.equal(validateImport([a,b],allowed).length,2);
  assert.throws(()=>validateImport([a,a],allowed));
  for(const key of ['__proto__','constructor','prototype']){
    const c=record('3',5);
    c.data=JSON.parse(JSON.stringify({...c.data,[key]:{}}));
    assert.throws(()=>validateImport([a,c],allowed));
  }
  assert.throws(()=>validateImport([a,{...b,mode:'powder_sd'}],allowed));
  assert.throws(()=>validateImport([a,{...b,title:'<script>'}],allowed));
  assert.throws(()=>validateImport([a,{...b,data:{...b.data,activePct:-1}}],allowed));
});
test('merging a repeated backup is idempotent and conflicting revisions fail closed',()=>{
  const a=record('1',20);
  assert.equal(merge([a],[a]).length,1);
  assert.throws(()=>merge([a],[record('1',25)]));
  assert.throws(()=>merge(Array.from({length:100},(_,i)=>record(String(i),20)),[record('new',15)]));
});
