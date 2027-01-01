'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const E=require('../public/evaluation'),M=require('../public/mentor'),C=require('../public/ingredient-catalog'),N=require('../public/ingredient-notes'),L=require('../public/column-line');
const total=rows=>rows.reduce((a,r)=>a+r.pct,0),row=(id,pct)=>({id,name:C.get(id).name,pct,kg:0,group:C.get(id).group});
const options={pigments:M.choices,rebuild:()=>null};
const brief=(x={})=>({family:'colour',colour:'green',tone:null,ph:6.5,temp:null,vegan:false,halal:false,batchKg:1,...x});

test('a red pigment never survives in a pistachio green and the log names it',()=>{
 const b=brief({tone:E.tone('fistik yesili')}),route={kind:'dry',title:'x',pigments:['safflower','spirulina','red_radish'],rows:[row('safflower',25),row('spirulina',8),row('red_radish',7),row('md10',60)],steps:[]};
 assert.ok(E.hue(route.rows,b).some(x=>x.level==='stop'&&x.ids.includes('red_radish')));
 const x=E.correct(route,b,M.audit,options);assert.equal(x.ok,true);assert.ok(!x.route.rows.some(r=>r.id==='red_radish'));assert.match(x.log.join(),/hedef tona|Hedef tona/i);assert.ok(Math.abs(total(x.route.rows)-100)<1e-6);
 assert.equal(route.rows.length,4,'the input is not changed');
 assert.equal(E.hue([row('safflower',26),row('spirulina',14)],b).length,0,'yellow and blue make green');
});
test('planted faults are repaired with a balanced recipe or withheld',()=>{
 const fix=(rows,kind,x={})=>E.correct({kind,title:'x',pigments:[],rows,steps:[]},brief(x),M.audit,options);
 const split=fix([row('cu_chlorophyll',5),row('mct',15),row('water',80)],'ow');assert.equal(split.ok,true);assert.ok(split.route.rows.some(r=>r.id==='gum_arabic'));assert.ok(Math.abs(total(split.route.rows)-100)<1e-6);
 const wrong=fix([row('cu_chlorophyll',5),row('mct',15),row('pgpr',3),row('water',77)],'ow');assert.equal(wrong.ok,true);assert.ok(!wrong.route.rows.some(r=>r.id==='pgpr'));
 const sum=fix([row('spinach',40),row('md10',50)],'dry');assert.equal(sum.ok,true);assert.ok(Math.abs(total(sum.route.rows)-100)<1e-6);
 const dose=fix([row('spinach',40),row('md10',50),row('silica',10)],'dry');assert.equal(dose.ok,true);assert.ok(dose.route.rows.find(r=>r.id==='silica').pct<=C.get('silica').pilot[1]);
 const gate=E.gate([{kind:'dry',title:'yalnız kırmızı',pigments:['carmine'],rows:[row('carmine',10),row('md10',90)],steps:[]}],brief(),{audit:M.audit,options});
 assert.equal(gate.routes.length,0);assert.match(gate.rejected[0].why.join(),/yeşil/);
});
test('no shown option carries a red flag, and every one is balanced, scored and explained',()=>{
 const seen=new Set();
 for(const colour of ['kırmızı','pembe','mor','mavi','fıstık yeşili','nane yeşili','sarı','turuncu','kahverengi','siyah','beyaz'])for(const app of ['gazoz','yoğurt','dondurma','kek','krema',''])for(const o of [{},{vegan:true,halal:true},{clean:true}]){
  const d=M.design({text:(app?app+' için ':'')+colour,...o});assert.ok(d.routes.length>=3,colour+app);
  for(const r of d.routes){
   assert.notEqual(r.evaluation.level,'stop',r.title);assert.ok(Math.abs(total(r.rows)-100)<1e-6,r.title);
   assert.deepEqual(r.evaluation.scores.map(x=>x.id),['form','stab','law','proc']);assert.ok(r.evaluation.scores.every(x=>x.score>=0&&x.score<=100));
   assert.equal(r.evaluation.dialogue.length,3);assert.ok(r.evaluation.why.length&&r.evaluation.better);assert.ok(r.evaluation.solutions.every(x=>x.risk&&x.fix));
   assert.equal(r.teach.length,r.rows.length);assert.ok(r.teach.every(x=>x.what&&x.why&&x.low&&x.high&&x.job));
   if(/E-kodsuz/.test(r.title))assert.equal(r.clean,true,r.title);
   if(r.clean)assert.ok(r.rows.every(x=>!C.get(x.id).code),r.title);
   if(o.vegan)assert.ok(r.rows.every(x=>!C.animal.has(x.id)),r.title);
   seen.add(r.kind);
  }
 }
 for(const k of ['water','ow','wo','oil','susp','spray','dry','solubil'])assert.ok(seen.has(k),k);
});
test('alternatives differ in pigment and a no-E option is offered where the chemistry allows',()=>{
 for(const text of ['yoğurt için pembe','gazoz için kırmızı','kek için kahverengi','dondurma için sarı','krema için fıstık yeşili','mavi dondurma']){const d=M.design(text);assert.ok(d.routes.some(r=>r.clean),text)}
 for(const text of ['yoğurt için pembe','gazoz için kırmızı','dondurma için sarı'])assert.ok(new Set(M.design(text).routes.map(r=>r.pigments.join())).size>=3,text);
 for(const text of ['peynir çeşnisi','tavuk çeşnisi','draje parlatıcısı'])assert.ok(M.design(text).routes.some(r=>r.clean),text);
 assert.ok(M.design('siyah kek').routes.every(r=>!r.clean),'no invented clean black');
 const wo=M.design('mayonez için W/O pembe');assert.equal(wo.brief.system,'wo');assert.equal(wo.routes[0].kind,'wo');assert.ok(wo.routes[0].spec.some(([k])=>/PGPR/.test(k)));
 const ow=M.design('içecek için O/W turuncu').routes[0];assert.equal(ow.kind,'ow');assert.ok(ow.spec.some(([k])=>/damlacık/.test(k)));
 assert.match(M.design('O/W pembe').assumed.join(),/O\/W emülsiyon gerekmez/);
});
test('acid purple warns about tone and the acid stable blue blend keeps a caution',()=>{
 const d=M.design('gazoz için mor'),juice=d.routes.find(r=>r.pigments.join()==='purple_potato_juice'),mix=d.routes.find(r=>r.pigments.includes('spirulina_acid'));
 assert.equal(juice.evaluation.level,'warn');assert.match(juice.evaluation.solutions.map(x=>x.risk).join(),/Ton/);
 assert.ok(mix);assert.equal(mix.clean,false);assert.equal(mix.evaluation.level,'warn');
 assert.ok(!d.routes.some(r=>r.pigments.includes('spirulina')),'plain spirulina falls out at pH 3,2');
});
test('every extraction pigment gets alternatives inside the screening limits',()=>{
 for(const id of Object.keys(L.PIGMENTS)){
  const d=M.design({text:'',family:'extraction',pigment:id});assert.ok(d.routes.length>=2,id);
  for(const r of d.routes){assert.notEqual(r.evaluation.level,'stop');assert.ok(r.line.feed.feedSolids>=15&&r.line.feed.feedSolids<=50);assert.ok(r.products.length===3);assert.ok(r.steps.length>=5)}
  for(const key of Object.keys(L.VARIANTS[id]||{}))assert.ok(d.routes.some(r=>r.line.variant===key),id+key);
 }
 assert.throws(()=>L.design({pigment:'betanin',variant:'yok'}),/yöntem/);
 for(const r of M.design({text:'',family:'extraction',pigment:'betanin'}).routes)for(const p of r.products)assert.ok(M.design(p.ask).routes.length);
});
test('teaching notes exist for known materials only and read as short facts',()=>{
 for(const [id,n] of N.NOTE){assert.ok(C.get(id),id);assert.ok(n.what&&n.low&&n.high,id)}
 for(const id of Object.keys(E.HUE))assert.ok(C.get(id)?.group==='colour',id);
 for(const id of Object.keys(E.GUARD))assert.ok(C.get(id),id);
});

test('a recipe written elsewhere gets the same card, and too many unknown names get none',()=>{
  const M=require('../public/mentor');
  const good=M.score([{name:'Lutein yağda çözünür ticari preparat',pct:4},{name:'Rafine ayçiçek yağı',pct:96}],{kind:'colorant_preparation',phase:'oil',text:'Mayonez için sarı renklendirici',colour:true});
  assert.equal(good.ok,true);assert.equal(good.scores.length,4);assert.notEqual(good.level,'stop');assert.equal(good.teach.length,2);
  const wrong=M.score([{name:'Karmin',pct:10},{name:'RO su',pct:90}],{kind:'colorant_preparation',phase:'water',text:'Krema için fıstık yeşili renklendirici',colour:true});
  assert.equal(wrong.level,'stop');
  const short=M.score([{name:'Tuz',pct:50},{name:'Şeker',pct:40}],{kind:'dry_seasoning'});
  assert.equal(short.level,'stop');
  const partly=M.score([{name:'Tuz',pct:95},{name:'XQZ karışımı',pct:5}],{kind:'dry_seasoning'});
  assert.equal(partly.ok,true);assert.deepEqual(partly.unknown,['XQZ karışımı']);assert.ok(partly.scores.every(s=>!s.notes.some(n=>/^Toplam/.test(n.text))));assert.equal(partly.clean,false);
  const none=M.score([{name:'XQZ',pct:60},{name:'Tuz',pct:40}]);
  assert.equal(none.ok,false);assert.deepEqual(none.unknown,['XQZ']);assert.equal(M.score([]).ok,false);
});

test('spray options fill the dryer tab with streams that close the feed solids',()=>{
  const M=require('../public/mentor');let seen=0;
  for(const text of ['kırmızı 20 kg','mavi 20 kg','sarı 20 kg','pembe 20 kg']){
    const d=M.design({text,family:'colour',form:'spray'});
    d.routes.forEach((r,i)=>{const p=M.fills(d,i).prod;if(r.kind!=='spray'){assert.equal(p,undefined);return}seen++;
      const mass=p.sdExtractMass+p.sdAddedWater+p.sdCarrierMass+(p.sdOtherMass||0),dry=p.sdExtractMass*p.sdExtractPct/100+p.sdCarrierMass*.95+(p.sdOtherMass||0);
      assert.ok(Math.abs(mass-20)<.01,r.title);assert.ok(Math.abs(dry/mass*100-r.feed.solids)<.3,r.title+' '+dry/mass*100);assert.notEqual(p.sdKind,'none');
    });
  }
  assert.ok(seen>=8);
});

test('an E-code-free request opens on an E-code-free option whenever one exists',()=>{
  for(const text of ['mayonez için mor','kek için mor','sert şeker için yeşil','sucuk için kırmızı']){
    const d=M.design({text,family:'colour',clean:true});
    assert.ok(d.routes.some(r=>r.clean),text);assert.equal(d.routes[0].clean,true,text+' '+d.routes[0].title);
  }
});
