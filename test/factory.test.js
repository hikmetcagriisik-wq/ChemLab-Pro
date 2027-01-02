'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const F=require('../public/factory');
const near=(a,b,t=1e-6)=>assert.ok(Math.abs(a-b)<=t,a+' ≠ '+b);
const s=(o={})=>({a:.5,massG:.1,volMl:100,df:1,...o});

test('E1%, pigment content and strength follow Beer–Lambert by hand',()=>{
 const m=F.measure({pigment:'anthocyanin',sample:s({df:10,extra:{420:.2,580:.25,700:.01}}),solids:95});
 near(m.e1,50);near(m.e10,500);near(m.active,50/300*100,1e-9);near(m.dry,50/.95,1e-9);near(m.index.brown,.4);near(m.index.blue,.5);near(m.index.blueBrown,1.25);
 assert.equal(m.strength,null);near(F.measure({pigment:'curcumin',sample:s(),reference:{e1:10}}).strength,50);
 // Same solution, other cell and dilution: the result may not move.
 near(F.measure({pigment:'betanin',sample:s({a:.25,path:.5})}).e1,F.measure({pigment:'betanin',sample:s()}).e1);
 near(F.measure({pigment:'paprika',sample:s({extra:{460:.5}})}).asta,5*16.4,1e-9);
 assert.equal(F.measure({pigment:'safflower',sample:s()}).active,null,'no invented pure value');
});
test('phycocyanin percentage uses concentration in the cuvette',()=>{
 const m=F.measure({pigment:'phycocyanin',sample:s({a:.6,df:5,extra:{620:.6,652:.1,280:1}})});
 near(m.index.pc,(.6-.0474)/5.34,1e-9);near(m.active,m.index.pc*5*100/100*100,1e-9);near(m.index.purity,.6);assert.ok(m.warnings.some(w=>/0,7/.test(w.text)));
 const no=F.measure({pigment:'phycocyanin',sample:s({extra:{620:.1,652:.5,280:1}})});assert.equal(no.active,null);assert.equal(F.colourDecision({measured:no}).level,'stop');
});
test('impossible or weak measurements are said, not hidden',()=>{
 assert.ok(F.measure({pigment:'anthocyanin',sample:s({a:1.9})}).warnings[0].text.includes('3,8 kat'));
 const bad=F.measure({pigment:'carmine',sample:s({df:1000})});assert.equal(bad.warnings.at(-1).level,'stop');assert.equal(F.colourDecision({measured:bad}).level,'stop');
 for(const x of [{pigment:'x'},{pigment:'anthocyanin',sample:{}},{pigment:'anthocyanin',sample:s({df:.5})},{pigment:'anthocyanin',sample:s({massG:0})},{pigment:'anthocyanin',sample:s(),solids:120}])assert.throws(()=>F.measure(x));
});
test('device files are read with either decimal mark and never silently misread',()=>{
 for(const t of ['nm;Abs\n400;0,10\n410;0,30\n420;0,20','400\t0.10\n410\t0.30\n420\t0.20','400,0.10\n410,0.30\n420,0.20','420,00;0,20\n410,00;0,30\n400,00;0,10']){const p=F.spectrum(t);assert.deepEqual(p.map(x=>x[0]),[400,410,420]);near(F.at(p,405),.2,1e-9);assert.equal(F.peak(p),410)}
 assert.throws(()=>F.spectrum('400,0,512\n410,0,612\n420,0,500'),/ayrac/);assert.throws(()=>F.spectrum('merhaba'));assert.throws(()=>F.spectrum('400;1\n400;2\n410;1\n420;1'),/tek numune/);
 assert.equal(F.at([[400,1],[500,2],[510,1]],450),null);
});
test('Hunter words follow the sign and the reference colour',()=>{
 const h=F.hunter({sample:[45,20,12],reference:[50,25,8]});assert.deepEqual(h.words,['daha koyu','daha az kırmızı','daha sarı']);near(h.dE,Math.sqrt(25+25+16));assert.equal(h.pass,false);assert.ok(h.e00>0&&h.e00<h.dE);
 near(F.hunter({sample:[50,25,8],reference:[50,25,8]}).value,0);assert.equal(F.hunter({sample:[50,0,0],reference:[49,0,0],space:'hunter'}).e00,null);
 assert.ok(F.hunter({sample:[50,-10,5],reference:[50,-20,5]}).words.includes('daha az yeşil'));assert.throws(()=>F.hunter({sample:[150,0,0],reference:[50,0,0]}));
});
test('one decision: weak lot is dosed up, browned lot is not',()=>{
 const ref=s({a:.5,extra:{420:.2,580:.2}}),weak=F.measure({pigment:'anthocyanin',sample:s({a:.45,extra:{420:.18,580:.18}}),reference:ref}),d=F.colourDecision({measured:weak});
 assert.equal(d.level,'warn');assert.ok(d.todo.some(x=>x.includes('1,111')));
 const brown=F.colourDecision({measured:F.measure({pigment:'anthocyanin',sample:s({a:.4,extra:{420:.25,580:.16}}),reference:ref})});assert.equal(brown.level,'stop');assert.match(brown.title,/dozla düzeltmeyin/);assert.ok(!brown.todo.some(x=>/çarpın/.test(x)),'no contradicting advice');
 assert.equal(F.colourDecision({measured:F.measure({pigment:'anthocyanin',sample:ref,reference:ref}),hunter:F.hunter({sample:[50,1,1],reference:[50,1,1]})}).level,'ok');
 assert.match(F.colourDecision({hunter:F.hunter({sample:[50,20,20],reference:[50,28,0]})}).todo.join(),/Doz değiştirmek çözmez/);assert.throws(()=>F.colourDecision({}));
});
test('standardising keeps colour units constant',()=>{
 const a=F.standardise({kg:100,e1:60,target:50});near(a.add,20);near(100*60,a.total*50);const b=F.standardise({kg:100,e1:40,target:50,strongE1:70});near(100*40+b.add*70,b.total*50);assert.throws(()=>F.standardise({kg:100,e1:40,target:50}));
});
test('caramel strength, hue and EBC',()=>{
 const c=F.caramelColour({type:'E150d',a610:.2,a510:.6,a560:.35,gl:2,solids:50});near(c.asIs,.1);near(c.ci,.2);near(c.hue,10*Math.log10(3));near(c.ebc,.1*20000/.085,1e-6);near(c.tp,.175);
 assert.equal(F.caramelColour({type:'b',a610:.2}).ebc,null,'no published factor, no number');assert.throws(()=>F.caramelColour({type:'z',a610:.2}));
});
test('caramel limits are compared on the equivalent colour basis',()=>{
 // 400 mg/kg on a 50 % solids product of intensity 0.4 → 800 on solids → 200 equivalent.
 const r=F.caramelCheck({type:'c',solids:50,values:{ci:.3,mei:400}}),m=r.rows.find(x=>x.key==='mei');near(m.value,800*.1/.3,1e-9);assert.equal(m.state,'bad');assert.equal(r.level,'stop');
 const good=F.caramelCheck({type:'d',solids:65,values:{ci:.3,mei:100,dea:80,nh3:.5,so2:.1,n:3,s:4}});assert.equal(good.level,'ok',JSON.stringify(good.rows));
 assert.equal(F.caramelCheck({type:'d',solids:65,values:{ci:.3}}).level,'warn');assert.equal(F.caramelCheck({type:'d',solids:65,values:{mei:100}}).rows.find(x=>x.key==='mei').state,'missing');
 assert.equal(F.caramelCheck({type:'d',solids:65,values:{ci:.3,dea:40}}).level,'stop');assert.equal(F.caramelCheck({type:'a',solids:65,values:{ci:.05,n:.05,s:.1,dea:30}}).level,'ok');
});
test('4-MEI per serving',()=>{near(F.mei({mg:100,doseGkg:1,servingG:330}).ug,33);assert.equal(F.mei({mg:100,doseGkg:1,servingG:330}).level,'warn');assert.equal(F.mei({mg:10,doseGkg:1,servingG:330}).level,'ok')});
test('reactor: energy balance, steam pressure and quench',()=>{
 const r=F.reactor({kg:1000,brix:75,from:25,to:130,jacket:160,area:5,coolTo:60,coolant:20,quenchKg:100});
 near(r.heatKwh,1000*r.cp*105/3600,1e-6);assert.ok(r.barG>1.6&&r.barG<1.75);assert.ok(r.quench.to<130&&r.quench.to>60);near(r.quench.brix,750/1100*100,1e-9);assert.ok(r.heatMin>0&&r.coolMin>0);
 assert.ok(F.reactor({kg:1000,brix:75,to:130,jacket:180,area:5}).heatMin<r.heatMin);near(F.reactor({kg:1,brix:1,to:100,jacket:120,area:1}).barG,0,.01);
 assert.throws(()=>F.reactor({kg:1000,brix:75,to:130,jacket:120,area:5}),/Ceket/);const d=F.dilute({kg:100,asIs:.12,target:.1,solids:60});near(d.water,20,1e-9);near(d.solids,50,1e-9);
});
test('customer offers fit the product and the market',()=>{
 for(const [app] of F.CUSTOMERS)for(const colour of ['red','green','brown','yellow','purple'])for(const market of ['TR','US']){const o=F.offer({app,colour,market});assert.ok(o.items.length,app+' '+colour+' '+market);for(const i of o.items){assert.ok(i.dose&&i.market.length);assert.ok(i.market.every(m=>m.state!=='no'))}}
 for(const {id} of require('../public/mentor').COLOURS)for(const clean of [false,true]){const o=F.offer({app:'choco',colour:id,market:'TR',clean});assert.ok(o.items.every(i=>!['water','ow','solubil','wo'].includes(i.kind)),'water in chocolate '+id)}
 assert.deepEqual(F.offer({app:'cola',colour:'brown'}).items[0].ids,['caramel_d']);assert.deepEqual(F.offer({app:'beer',colour:'brown'}).items[0].ids,['caramel_c']);assert.ok(F.offer({app:'cola',colour:'brown',clean:true}).items.every(i=>i.clean&&!['wo','oil'].includes(i.kind)));assert.match(F.offer({app:'drink',colour:'blue',clean:true}).short,/E-kodsuz/);assert.ok(F.offer({app:'gummy',colour:'red'}).items.some(i=>i.powder));
 assert.ok(F.offer({app:'choco',colour:'green'}).items.length);assert.equal(F.offer({app:'choco',colour:'black',market:'US'}).items.some(i=>i.ids.includes('vegetable_carbon')),false);
 assert.equal(F.exportStatus('cu_chlorophyllin','US').state,'limited');assert.equal(F.exportStatus('titanium_dioxide','EU').state,'no');
 assert.ok(F.offer({app:'gummy',colour:'red',vegan:true}).items.every(i=>!i.ids.includes('carmine')));assert.throws(()=>F.offer({app:'x',colour:'red'}));
});
test('a sentence opens the right tool and leaves recipes to the designer',()=>{
 const S=require('../public/solver'),u=q=>S.understand(q);
 for(const [q,tool] of [['Müşterim jelibon için kırmızı istiyor','customer'],['Kola için karamel rengi','customer'],['E150d karamel kontrolü','caramel'],['Renk gücü ölçümü','measure'],['Pancarda kahve indeksi','measure'],['Çeşni kalite planı','quality'],['Karmini Amerika’ya satabilir miyim','export'],['Bana spektrofotometreyi öğret','learn']])assert.equal(u(q).tool,tool,q);
 for(const q of ['Gazoz için koyu mor','Köfte çeşnisi','Jelibon parlatıcısı','Yoğurt için pembe','Siyah havuç ekstraksiyonu'])assert.equal(u(q).intent,'design',q);
 assert.equal(u('E150d neden çöküyor').intent,'trouble');assert.equal(u('Bu ürüne uygun müşteri bul').intent,'market');assert.equal(u('E150d karamel kontrolü').pre.type,'d');
});
test('plans, lessons and model facts are complete and free of text input',()=>{
 for(const q of Object.values(F.QUALITY)){assert.ok(q.rows.length>=6&&q.limits.length);assert.ok(q.rows.every(r=>r.stage&&r.what&&r.how&&r.when&&r.action))}
 for(const l of F.LESSONS)assert.ok(l.choices[l.answer]&&l.why);for(const k of 'abcd')assert.equal(F.PROCESS[k].length,5);
 const x=F.facts({kind:'measure',note:'GİZLİ',measure:{pigment:'anthocyanin',sample:s(),name:'GİZLİ'},hunter:{sample:[50,1,1],reference:[50,1,2]}});assert.doesNotMatch(JSON.stringify(x),/GİZLİ/);
 assert.equal(F.facts({kind:'caramel',type:'d'}).sınıf,'E150d Amonyum sülfit karamel');assert.ok(F.facts({kind:'customer',app:'gummy',colour:'red'}).uygulamaÖnerileri.length);assert.equal(F.facts({kind:'x'}),null);
});
