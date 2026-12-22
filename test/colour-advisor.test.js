'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {delta,advise,age,record,historyCompare,sameMethod,nearest,publicContext}=require('../public/colour-advisor');
const {mount}=require('../colour-advisor-api');
const base={space:'cie',reference:[51,13,23],sample:[50,10,20],confirmed:true,phase:'water_solution',matrix:'beverage',pigment:'anthocyanin',ph:3.2,temp:85,dose:.1};
test('signed directions, Delta E and no false equivalence to dose',()=>{
 const d=delta('cie',base.reference,base.sample);
 assert.deepEqual(d.d,[1,3,3]);assert.ok(Math.abs(d.de-Math.sqrt(19))<1e-12);assert.deepEqual(d.directions,['light','red','yellow']);
 const advice=advise(base,'Kaç gram değiştireyim?');assert.match(advice.messages.join(' '),/ΔE76/);assert.match(advice.actions.join(' '),/tek ölçümden belirlenemez/);assert.match(advice.actions.join(' '),/0,09 g ile azaltarak/);
 assert.match(advise({...base,space:'hunter'}).messages.join(' '),/Hunter Lab uzaklığı/);
 assert.match(advise({...base,confirmed:false}).messages.join(' '),/teyit/);
 assert.deepEqual(advise({...base,confirmed:false}).dirs,[]);
});
test('fat matrix and acid hot beverages have different directional candidates',()=>{
 const oil=advise({phase:'oil_solution',matrix:'fat_filling',pigment:'chlorophyll'},'Daha sarı olsun');
 assert.match(oil.actions.join(' '),/Lutein ester OS/);
 assert.doesNotMatch(oil.actions.join(' '),/Aspir sarısı WS/);
 const blue=advise({...base,reference:[50,10,15]},'Spirulina ekleyelim mi?');
 assert.match(blue.actions.join(' '),/önceliklendirme/);assert.doesNotMatch(blue.actions.join(' '),/Spirulina fikosiyanin WS · soğuk/);
 assert.match(advise({phase:'oil_solution'},'Daha mavi').actions.join(' '),/doğrudan kullanılamaz/);
 assert.match(advise({phase:'unknown'},'Daha kırmızı').actions.join(' '),/Faz bilinmiyor/);
});
test('spectro same final mass and linear range only; E1 is not tone',()=>{
 const c={...base,space:'net',reference:.6,sample:.5};
 assert.match(advise({...c,linear:true}).actions.join(' '),/0,12 g/);
 assert.doesNotMatch(advise(c).actions.join(' '),/0,12 g/);
 assert.match(advise({...c,space:'e1'}).messages.join(' '),/renk tonunu belirlemez/);
 assert.deepEqual(advise({...c,space:'e1'}).dirs,[]);
});
test('dates and comparable same-lot history only',()=>{
 const r=record({kind:'sample',space:'cie',value:[50,4,5],date:'2026-01-01',production:'2026-01-01',series:'synthetic',method:'method A',phase:'water_solution',matrix:'beverage',pigment:'beet'});
 const now=record({...r,date:'2026-01-11',value:[51,4,5]});
 assert.equal(age(r.date,now.date),10);assert.equal(age('2026-02-30',now.date),null);
 assert.equal(historyCompare([r],now).change.de,1);assert.equal(historyCompare([{...r,series:'other'}],now),null);assert.equal(historyCompare([{...r,production:'2025-12-31'}],now),null);assert.equal(historyCompare([{...r,method:'other'}],now),null);assert.equal(sameMethod(r,{...now,method:'other'}),false);
 assert.throws(()=>record({...now,production:'2026-01-12'}));
 assert.match(advise({...base,history:historyCompare([r],now),ageMismatch:true},'Geçmiş ölçüm').actions.join(' '),/farklı yaşta/);
});
test('two independent pigment changes add and remove, with residual and carrier balance',()=>{
 const res=nearest({ref:[50,1,1],base:[50,0,0],confirmed:true,carrier:10,tests:[{name:'A',current:0,step:1,lab:[50,4,0]},{name:'B',current:2,step:-1,lab:[50,0,4]}]});
 assert.equal(res.best.error,0);assert.equal(res.best.rows[0].to,.25);assert.equal(res.best.rows[1].to,1.75);assert.equal(res.best.carrier,10);
 const bound=nearest({ref:[50,6,0],base:[50,0,0],confirmed:true,carrier:10,tests:[{name:'A',current:0,step:1,lab:[50,4,0]}]});
 assert.equal(bound.best.rows[0].to,1);assert.equal(bound.best.error,2);
 assert.throws(()=>nearest({ref:[50,1,1],base:[50,0,0],confirmed:true,carrier:0,tests:[{name:'A',current:0,step:1,lab:[50,4,0]}]}));
});
test('only enumerated technical categories go to external model',()=>{
 const c=publicContext({phase:['oil_solution'],matrix:'beverage',pigment:'beet',topic:'process',directions:['red',['blue'],'private','red','__proto__'],date:'private',reference:[50,1,1],question:'private',recipe:'private'});
 assert.equal(c.phase,'unknown');assert.deepEqual(c.directions,['red']);assert.doesNotMatch(JSON.stringify(c),/private|reference|recipe|date/);
});
test('AI advisor reserves one request, short output and no retry on provider error',async()=>{
 let handler,calls=0,records=0,fail=false,available=true;
 mount({post:(path,auth,limit,h)=>{assert.equal(path,'/api/colour-advisor');handler=h}},{auth:()=>{},limit:()=>{},status:()=>({gemini:true,openai:true}),available:()=>available,admit:()=>true,record:()=>records++,providers:{gemini:async(_system,body,opts)=>{calls++;assert.equal(opts.outputLimit,1200);assert.doesNotMatch(body,/private/);if(fail)throw Object.assign(Error('private'),{status:503});return {answer:'{"advice":["Pilot"]}'}},openai:async()=>{throw Error('no fallback')}}});
 const run=async()=>{const res={code:200,status(c){this.code=c;return this},json(o){this.body=o;return this}};await handler({body:{topic:'ingredient',question:'private'}},res);return res};
 assert.equal((await run()).body.provider,'Gemini');fail=true;assert.equal((await run()).code,503);available=false;assert.equal((await run()).code,429);assert.equal(records,2);assert.equal(calls,2);
});
