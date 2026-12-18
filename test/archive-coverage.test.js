
'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {auditSheet,parseSheet}=require('../archive-profile');
const section=[['Ad','%'],['Su',80],['Şeker',20],['Toplam',100]];
test('local coverage assigns a single fixed reason and preserves the matching gate',()=>{
  for(const [rows,reason] of [
    [null,'shape'],[[],'missingHeader'],[section.slice(0,3),'missingTotal'],
    [[...section.slice(0,3),['Total',99]],'unsupportedBase'],
    [[section[0],['Su','?'],section[2],section[3]],'invalidCell'],
    [[section[0],['Su',100],section[3]],'fewRows'],
    [[section[0],['Su',70],section[2],section[3]],'unbalanced'],
    [[section[0],['Private',80],section[2],section[3]],'roleCoverage'],
    [[section[0],section[1],['Water',20],section[3]],'singleRole'],
    [[...section,...section],'ambiguous']
  ]){
    assert.deepEqual(auditSheet({rows}),{result:null,reason});
    assert.equal(parseSheet({rows}),null);
  }
  const item={rows:section};
  const ok=auditSheet(item);
  assert.ok(ok.result);
  assert.equal(ok.reason,null);
  assert.deepEqual(ok.result,parseSheet(item));
});

test('Terminal packaging cost rows cannot become ingredients or change the mass fingerprint',()=>{
  const base=parseSheet({rows:section});
  for(const name of ['Ambalaj','Ambalaj maliyeti','Packaging cost','Packing:']){
    const item={rows:[...section.slice(0,-1),[name,null,17],[],section.at(-1)]};
    const {result}=auditSheet(item);
    assert.equal(result.packaging,true);
    assert.deepEqual(result.ingredients,base.ingredients);
    assert.equal(result.key,base.key);
    assert.doesNotMatch(JSON.stringify(result),/Ambalaj|Packaging cost|Packing:|17\.00/);
  }
  for(const row of [['Ambalaj',2],['Packaging','?'],['Ambalaj malzemesi',null],['Su',null],['Packaging oil',null],['Bilinmeyen',null]])
    assert.equal(parseSheet({rows:[...section.slice(0,-1),row,section.at(-1)]}),null);
  assert.equal(parseSheet({rows:[section[0],section[1],['Ambalaj',null],section[2],section[3]]}),null);
  assert.equal(parseSheet({rows:[section[0],['Su',79],section[2],['Ambalaj',null],section[3]]}),null);
});
test('Binary total noise can normalize to unity or 100 without renormalizing components',()=>{
  for(const base of [1,100]){
    const item=total=>({rows:[section[0],['Su',base*0.8],['Şeker',base*0.2],['Toplam',total]]});
    for(const drift of [-1,1]){
      const near=parseSheet(item(base*(1+drift*Number.EPSILON*4)));
      assert.equal(near.roundedTotal,true);
      assert.equal(near.key,parseSheet(item(base)).key);
      assert.equal(auditSheet(item(base*(1+drift*1e-9))).reason,'unsupportedBase');
    }
  }
});
