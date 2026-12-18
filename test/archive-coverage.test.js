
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
