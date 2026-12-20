const {test}=require('node:test'),assert=require('node:assert/strict');
const Pilot=require('../public/pilot'),{analyse}=require('../public/brief'),{brief,merge}=require('../draft');
const input={brief:'Berrak mor içecek pH 3,2 85 °C 30 sn parti 10 kg'};
const b=Pilot.summary(input,analyse(input),'Toz');
const o={title:'Pilot',reason:'Deneme',equipment:'Tank',process:'Karıştır',risk:'Isı',test:'Renk',criterion:'Hedef',
 rows:[{name:'A',role:'Test',form:'Toz',pct:100,grams:1}]};
test('pilot preserves color and controls without copying free text',()=>{
 assert.deepEqual(brief(b),{targetForm:'liquid',matrix:'Berrak içecek',ph:3.2,temp:85,seconds:30,batchKg:10,form:'Toz',color:'mor',phase:'water',family:'colorant'});
 assert.throws(()=>brief({...b,color:'mor private'}));assert.throws(()=>brief({...b,customer:'x'}));
});
test('pilot checks grams, duplicates and shared QC',()=>{
 const r=merge(b,[{name:'gemini',data:{answer:'Pilot',dose:null,alternatives:[o,o]}}]);
 assert.equal(r.alternatives.length,1);assert.equal(r.alternatives[0].rows[0].grams,10000);
 const p=Pilot.project(b,r.alternatives[0],input.brief,'test');
 assert.equal(p.selectedAlternative.qualityChecks[1],'Hedef');assert.equal(p.productRecipe,null);
 assert.throws(()=>Pilot.project(b,{...o,rows:[{...o.rows[0],pct:80}]}));
});
test('food stays separate from pigment preparation',()=>{
 const q={brief:'Mayonez parti 10 kg pH 4'};
 const p=Pilot.project(Pilot.summary(q,analyse(q),'Ekstrakt'),o,q.brief,'test');
 assert.equal(p.productRecipe.productFamily,'sauce');assert.equal(p.productRecipe.ingredients[0].percent,100);
});
test('factorial design includes every corner and three center replicates',()=>{
 const rows=Pilot.design([[3,4],[20,40],[0.1,0.3]]);
 assert.equal(rows.length,11);assert.equal(new Set(rows.map(String)).size,9);
 assert.equal(rows.filter(r=>String(r)==='3.5,30,0.2').length,3);
 assert.throws(()=>Pilot.design([[4,3],[20,40],[0,1]]));
});
test('interpolates measured points only inside a valid bracket',()=>{
 const values=[{dose:1,delta:2},{dose:0,delta:6}];
 assert.equal(Pilot.estimate(values,.5),4);
 for(const x of [1.1,-1,NaN,null,1,0])assert.equal(Pilot.estimate(values,x),null);
 assert.equal(Pilot.estimate([values[0],values[0]],.5),null);
});
test('history scaling keeps method conditions, recomputes mass without editing original',()=>{
 const rows=[{pct:20,grams:5},{pct:80,grams:20}];
 assert.deepEqual(Pilot.scale(rows,10).map(r=>r.grams),[2000,8000]);
 assert.equal(rows[0].grams,5);
 assert.throws(()=>Pilot.scale(rows.slice(1),2));
 assert.ok(Pilot.sameStudy(b,{...b,batchKg:50}));
 for(const k of ['matrix','form','ph','temp','phase','seconds','targetForm','color','family'])assert.ok(!Pilot.sameStudy(b,{...b,[k]:'changed'}));
});
