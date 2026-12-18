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

test('Library history checks previous versions, source weights, calculated rows and sample references',()=>{
  const {history,protectLinks}=require('../public/formulation');
  const a={...record('a',20),version:1},b={...record('b',10),version:2,previousRevisionId:'a'};
  const c={...record('c',15),title:'Harman',version:1};
  c.data.blendSources=[{id:'a',share:50},{id:'b',share:50}];
  assert.deepEqual(history([b,a,c]),[b,a,c]);
  assert.throws(()=>history([b]),/Önceki/);
  assert.throws(()=>history([a,b,{...b,id:'d'}]),/çakışan/);
  assert.throws(()=>history([a,c]),/kaynak/);
  assert.throws(()=>history([a,b,{...c,rows:record('d',14).rows}]),/bileşimi/);
  const incomplete=structuredClone(c);
  incomplete.data.blendSources[1].share=10;
  assert.throws(()=>history([a,b,incomplete]),/payları/);
  assert.throws(()=>protectLinks([a,b],[a],[{events:[{recipe:{id:'b'}}]}]),/Numuneye/);
  assert.throws(()=>protectLinks([a],[{...a,title:'Değişti'}],[]),/farklı içerik/);
  assert.deepEqual(protectLinks([a,b,c],[a,b],[]),[a,b]);
});

test('Revision comparison distinguishes percentage points from changed batch mass and grade',()=>{
  const {revisionDiff}=require('../public/formulation');
  const a={...record('a',20),version:1,batchKg:50},b={...record('b',10),version:2,batchKg:100,previousRevisionId:'a'};
  const changes=revisionDiff([b,a],'b');
  assert.equal(changes.rows[0].points,-10);
  assert.equal(changes.rows[0].kg,0);
  assert.equal(changes.rows[1].kg,50);
  assert.equal(changes.conditions[0].key,'batchKg');
  a.rows[0].grade='A1';
  b.batchKg=null;
  const split=revisionDiff([a,b],'b');
  assert.equal(split.rows.length,3);
  assert.ok(split.rows.every(c=>c.kg===null));
  assert.equal(revisionDiff([{...a,rows:null},b],'b').rows,null);
  assert.throws(()=>revisionDiff([b],'b'));
});


test('recipe import rechecks thermal limits without requiring fields on older grades',()=>{
  const old=record('a',15);
  const current=record('b',10);
  const heat={maxC:130,maxSeconds:5,reference:'TEST'};
  current.data.primaryGrade={pigment:'a',heat};
  current.data.holdSeconds=5;
  assert.equal(validateImport([old,current],{}).length,2);
  for(const patch of [{holdSeconds:-1},{holdSeconds:0},{holdSeconds:'foo'},
    {primaryGrade:{heat:{...heat,reference:''}}},{secondaryGrade:{heat:{...heat,maxC:null}}}]){
    assert.throws(()=>validateImport([old,{...current,data:{...current.data,...patch}}],{}));
  }
});

