'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const E=require('../company-evidence');
const common={title:'Synthetic reference',source:{doc:'A',page:1},families:['chlorophyll'],colors:['green'],targets:['colorant'],notes:['synthetic'],checks:['phase']};
const ref=(id,phase,rows)=>({...common,id,phases:[phase],ingredients:['A','B'],steps:['Synthetic step'],status:'table',basis:'synthetic 100',rows});
const rows=[{name:'A',pct:20},{name:'B',pct:80}];
const pack={version:1,materials:[],methods:[],references:[ref('a','oil',rows),ref('b','dispersion',rows),ref('c','w_o',rows)]};
test('private pack validates and rejects inconsistent or partial weights',()=>{
 assert.equal(E.validate(pack),pack);
 assert.throws(()=>E.validate({...pack,references:[ref('bad','oil',[{name:'A',pct:25},{name:'B',pct:80}])]}));
 assert.throws(()=>E.validate({...pack,references:[{...pack.references[0],status:'pattern'}]}));
});
test('true oil solution does not match dispersion or W/O',()=>{
 assert.deepEqual(E.matches(pack,{target:'colorant',color:'green',phase:'oil_solution'}).references.map(r=>r.id),['a']);
 assert.deepEqual(E.matches(pack,{target:'colorant',color:'green',phase:'oil_continuous',emulsion:'w_o'}).references.map(r=>r.id),['c']);
 assert.equal(E.matches(pack,{target:'colorant',color:'purple'}).references.length,0);
});
test('only generic rules reach AI; pack absent is safe',()=>{
 assert.deepEqual(E.checksFor({target:'colorant',color:'green'},pack),['Faz yönü, ticari form ve ayrışmayı pilotta doğrula.']);
 assert.equal(E.matches(null,{}).configured,false);
 assert.equal(E.getPack('not-json'),null);
});
