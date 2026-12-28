'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const B=require('../public/batch-review'),P=require('../public/process-curve'),F=require('../public/factory-lab');
const checks=()=>Object.fromEntries(Object.keys(B.gates).map(k=>[k,true]));
const stock=(lot,v,kg=100,price=null)=>({lot,kg,price,values:[[v,v===0?0:.1]],approved:true,run:null});
const input=(over={})=>({mode:'strength',classification:'analytical',checks:checks(),permit:'QC-1',method:'M',unit:'CU',lot:'SYN-A',
 kg:100,pilot:100,capacity:125,values:[[15,.1]],targets:[[11,12,13]],stocks:[stock('SYN-B',0)],run:null,detail:null,...over});
const approach=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,JSON.stringify([a,b]));
const run={scope:'T',stage:'caramel',equipment:'E',route:'S',method:'M',kg:250,metric:'strength',unit:'CU',target:16,
 project:'P',revision:'V1',batch:'SYN-A',start:Date.UTC(2022,1,1),points:[[0,10,25,null,null,null],[5,15,30,null,null,null]],closed:true};
const linked=()=>input({run:P.id(run)});
const review=()=>({v:1,id:'ID',at:'2023-01-01T00:00:00.000Z',project:'P',revision:'V1',scope:'T',input:linked(),choice:0,versions:[]});
const result=()=>({id:'N',at:'2023-01-02T00:00:00.000Z',parent:'ID',sample:'N1',method:'M',values:[[12,.2]],lab:null});
test('Güvenlik, mevzuat, kalite kararı, doğrulama ve lot kodu gerektiğinde hesap durur',()=>{
 for(const classification of ['','safety','legal','unknown','not-safe',false])assert.throws(()=>B.plan(input({classification})),/DUR/);
 for(const k of Object.keys(checks()))assert.throws(()=>B.plan(input({checks:{...checks(),[k]:false}})),/eksik/);
 for(const bad of [{lot:''},{permit:''},{values:[[15,0]]},{values:[[15,null]]},{values:[[13.1,.3]]},{method:' '},
  {unit:'kg'},{kg:0},{kg:-1},{capacity:80},{pilot:100001},{targets:[[11,13,12]]},{detail:{}},{bad:1},
  {stocks:[stock('syn-a',1)]},{stocks:[{...stock('B',1),approved:false}]},{stocks:[stock('C',1,-1)]},{stocks:[stock('C',1,2,-1)]}])
  assert.throws(()=>B.plan(input(bad)));
});
test('Yüksek güçte baz, düşük güçte ek stok ve yararlı alternatifler ayrılır',()=>{
 const [a]=B.plan(input()).options;
 assert.equal(a.total,125);assert.equal(a.added,25);assert.equal(a.cost,null);assert.deepEqual(a.pilot,[25]);
 assert.deepEqual(a.metrics,[[12,.08]]);
 const low=input({values:[[10,.1]],stocks:[stock('B',20,100,10),stock('C',16,80,1)],capacity:200});
 const candidates=B.plan(low).options;assert.equal(candidates.length,2);
 assert.deepEqual(candidates[0].amounts,[25,0]);assert.equal(candidates[0].cost,250);
 assert.deepEqual(candidates[1].amounts,[0,50]);assert.equal(candidates[1].cost,50);
 assert.equal(B.plan({...low,stocks:[stock('B',20),stock('C',16,80,1)]}).priced,false);
});
test('Stok, yön, ölçüm payı ve kapasite kısıtları birlikte korunur',()=>{
 for(const bad of [{capacity:124.999},{stocks:[stock('C',0,24.99)]},{stocks:[stock('C',14)]},
  {values:[[15,1.9]]},{targets:[[11.99,12,12.01]]}]){
  const r=B.plan(input(bad));assert.equal(r.options.length,0);assert.match(r.reason,/bulunamadı/);
 }
 const split=B.plan(input({stocks:[stock('C',0,9),stock('D',0,16)]})).options;
 assert.deepEqual(split[0].amounts,[9,16]);
});
test('İki nominal hedef ve birbirinden bağımsız belirsizlikler aynı anda çözülür',()=>{
 const x=input({mode:'joint',values:[[15,.1],[30,.2]],targets:[[11,12,13],[31,32,33]],capacity:200,stocks:[
  {...stock('B',0),values:[[0,0],[20,.2]]},{...stock('C',10),values:[[10,.2],[60,.2]]}
 ]});
 const r=B.plan(x).options[0];assert.ok(r);const [b,c]=r.amounts;
 approach(r.total,100+b+c);approach((1500+10*c)/r.total,12);approach((3000+20*b+60*c)/r.total,32);
 approach(r.metrics[1][1],.2);assert.ok(b>0&&c>0);
 assert.equal(B.plan({...x,stocks:x.stocks.slice(0,1)}).options.length,0);
 assert.equal(B.plan({...x,targets:[[11,12,13],[31.9,32,32.1]]}).options.length,0);
 const same=B.plan({...x,values:[[15,.1],[30,.2]],targets:[[11,12,13],[23,24,25]],stocks:[{...stock('W',0),values:[[0,0],[0,0]]}]});
 assert.equal(same.options[0].added,25);
});
test('Aynı anda dört stok sınıra dayanabilir, ek bedel sadece bilinen fiyatla',()=>{
 const all=[stock('B',0,5,2),stock('C',0,10,1),stock('D',0,2,3),stock('E',0,8,4)];
 const r=B.plan(input({stocks:all})).options[0];
 assert.deepEqual(r.amounts,[5,10,2,8]);assert.equal(r.cost,58);
 assert.throws(()=>B.plan(input({stocks:[...all,stock('F',1)]})));
});
test('Brix mevcut su dengesiyle sınırlanır, son cihaz kapasitesi ve pay denetlenir',()=>{
 const x=input({mode:'brix',unit:'°Bx',values:[[30,.1]],targets:[[23,24,25]],stocks:[],detail:{basis:'extract',water:'W'}});
 assert.equal(B.plan(x).options[0].pilotChange,25);
 assert.throws(()=>B.plan({...x,detail:{basis:'extract',water:null}}));
 assert.equal(B.plan({...x,capacity:110}).options.length,0);
 const r=B.plan({...x,values:[[12,.1]],detail:{basis:'sucrose',water:null}}).options[0];
 assert.equal(r.change,-50);assert.equal(r.metrics[0][1],.2);
});
test('pH aritmetik ortalama kullanmaz, yalnız stokla ölçülen eğri içindeki numuneyi hesaplar',()=>{
 const x=input({mode:'ph',unit:'pH',values:[[4,.01]],targets:[[3.2,3.4,3.6]],stocks:[],
  detail:{type:'acid',stock:'K',assay:10,points:'0;4\n0,1;3,6\n0,3;3,2'}});
 const r=B.plan(x).options[0];approach(r.pilotStock,.2);assert.equal(r.exact,false);assert.equal(r.total,undefined);
 assert.throws(()=>B.plan({...x,targets:[[2,2.5,3]]}),/dışında/);
 assert.throws(()=>B.plan({...x,detail:{...x.detail,points:'0;4\n1;3\n2;4'}}),/yönde/);
});
test('Renk, ölçülmüş CIELAB çiftinin ΔE00 değeridir, pigment dozu türetilmez',()=>{
 const detail={reference:[50,0,0],current:[50,-4,-2]},v=B.delta(detail.reference,detail.current);
 const x=input({mode:'tone',unit:'ΔE00',values:[[v,.1]],targets:[[0,0,1]],stocks:[],detail});
 const r=B.plan(x).options[0];assert.deepEqual(r.offset,[0,4,2]);assert.ok(r.distance>1);
 assert.throws(()=>B.plan({...x,values:[[8,.2]]}));
 assert.equal(B.testResult({...review(),input:x},{...result(),lab:detail.reference,values:[[0,.1]]}),'inside');
});
test('Farklı yerel projelerin aynı lot zincirindeki açık işlemleri ve COA sonuçları engeldir',()=>{
 const sample=(id,lot)=>({type:'sample',id,lot}),edge={type:'consume',id:'L',sampleId:'2',inputId:'1'};
 const first={id:'P',version:3,events:[sample('1','RAW'),sample('2','Syn-A'),edge]};
 const second={id:'Q',version:2,events:[sample('S','raw'),{type:'issue',sampleId:'S',id:'I'}]};
 assert.throws(()=>B.evaluate(input(),'T',[],[first,second]),/Açık uygunsuzluk/);
 second.events.push({type:'verify',issueId:'I',effective:true});second.version++;
 const v=B.evaluate(input(),'T',[],[first,second]);assert.equal(v.trace.upstream,1);assert.equal(v.trace.matched,1);
 second.events.push({type:'inspection',sampleId:'S',id:'C',status:'outside'});
 assert.throws(()=>B.evaluate(input(),'T',[],[first,second]),/COA/);
 second.events.push({type:'inspection',sampleId:'S',id:'D',status:'inside',recheckOf:'C'});
 assert.equal(B.evaluate(input(),'T',[],[first,second]).options.length,1);
 first.events.push({type:'unlink',linkId:'L'});second.events.pop();
 assert.equal(B.evaluate(input(),'T',[],[first,second]).trace.upstream,0);
 assert.throws(()=>B.evaluate(input(),'T',[],null));
});
test('Yalnız kapanmış kaydın son ölçümü aktarılır, giriş kütlesi net ürün olmaz',()=>{
 assert.deepEqual(B.source(run,'joint'),{lot:'SYN-A',method:'M',unit:'CU',values:[15,30]});
 assert.throws(()=>B.source({...run,closed:false},'strength'));
 assert.equal(B.evaluate(linked(),'T',[run],[]).options[0].total,125);
 for(const over of [{method:'M2'},{unit:'A'},{lot:'B'},{values:[[16,.1]]}])assert.throws(()=>B.evaluate({...linked(),...over},'T',[run],[]));
 assert.throws(()=>B.evaluate(linked(),'X',[run],[]));
});
test('Eklemeli şifreli tesis yedeği bağlantıları ve bağımsız tekrarlar korunur',()=>{
 const x=review(),y=result(),empty={version:1,records:[]},book={...empty,processRuns:[run],batchReviews:[x,y]};
 assert.deepEqual(F.mergeBackup(empty,book),book);assert.deepEqual(F.mergeBackup(book,book),book);
 assert.equal(B.testResult(x,y),'inside');assert.equal(B.testResult(x,{...y,values:[[11,.5]]}),'overlap');
 assert.equal(B.testResult(x,{...y,values:[[14,.5]]}),'outside');
 assert.throws(()=>F.mergeBackup(empty,{...empty,batchReviews:[x]}));
 for(const patch of [{parent:'NONE'},{sample:x.input.lot},{method:'X'},{values:[[12,0]]},{extra:'X'}])
  assert.throws(()=>B.merge([run],[],[x,{...y,...patch}]));
 assert.throws(()=>B.merge([run],[x,y],[{...x,revision:'bad'}]));
 assert.throws(()=>B.merge([run],[x,y],[{...y,id:'z'}]));
});

test('Pilot tartımında bölüntü, ağırlık uçları ve ölçüm payı hedefi bozarsa aday elenir',()=>{
 const pass=B.plan(input({detail:{step:.1}})).options[0];
 assert.equal(pass.pilot[0],25);assert.equal(pass.realized[0].nominal,12);
 assert.ok(pass.realized[0].min<11.92&&pass.realized[0].max>12.08);
 const exact=input({targets:[[11.9,12,12.1]],detail:{step:5}});
 assert.equal(B.plan(exact).options.length,0);assert.match(B.plan(exact).reason,/terazi/);
 const tiny=input({pilot:1,detail:{step:1}});assert.equal(B.plan(tiny).options.length,0);
 const rounded=B.plan(input({pilot:101,detail:{step:1}})).options[0];
 assert.equal(rounded.ideal[0],25.25);assert.equal(rounded.pilot[0],25);
 assert.equal(rounded.total,125);approach(rounded.realized[0].nominal,1515/126);
 for(const step of [-1,3,0,null])assert.throws(()=>B.plan(input({detail:{step}})));
});
