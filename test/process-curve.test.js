'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {analyze,parse,columns,validate,merge,save,crossing}=require('../public/process-curve');
const {estimate,mergeBackup}=require('../public/factory-lab');
const start=Date.UTC(2022,0,1);
const points=[[0,10,32,22,6,null],[5,12,33,25,5.5,null],[10,14,34,28,5,null]];
const run=(n=10,data={})=>({project:'P',revision:'V1',batch:'SYN-'+n,scope:'SYN-1',stage:'caramel',equipment:'E1',
 route:'A',method:'M',metric:'strength',unit:'CU',target:16,kg:10,start:start+n*86400000,closed:false,points,...data});
const old=(n,t=16)=>run(n,{closed:true,points:structuredClone(points).concat([[t,16,35,30,5,null]])});
const six=Array.from({length:6},(_,i)=>old(i));
test('Renk, Brix, süre ve bilinmeyenler ayrı hesaplanır',()=>{
 const a=analyze(run());
 assert.equal(a.remaining,5);assert.equal(a.eta,15);assert.equal(a.colour.rate,.4);
 assert.equal(a.brixEnd,35);assert.equal(a.mae,null);assert.equal(a.learned,null);
 const p=parse('0;10;;;;\n5;12;;;;\n10;14;;;;','strength');
 assert.equal(analyze(run(1,{points:p})).brixEnd,null);
 assert.equal(analyze(run(1,{points:p.slice(0,2)})).remaining,null);
 assert.equal(analyze(run(1,{target:25})).remaining,null);
 assert.equal(analyze(run(1,{target:14})).remaining,null);
 assert.match(analyze(run(1,{target:13})).reason,/aşıldı/);
 for(const x of [12,11,16]){
  const q=structuredClone(points);q[2][1]=x;
  assert.equal(analyze(run(1,{points:q})).remaining,null);
 }
 const b=structuredClone(points);b[2][2]=99;assert.equal(analyze(run(1,{points:b})).brixEnd,null);
});
test('Konsantrasyon, ekstraksiyon ve kesikli kurutmada hedef yönü korunur',()=>{
 const b={stage:'concentration',metric:'brix',unit:'°Bx',target:35};
 assert.equal(analyze(run(1,b)).remaining,5);
 assert.equal(analyze(run(1,{stage:'extraction'})).remaining,5);
 const d={stage:'drying',metric:'moisture',unit:'% yaş baz',target:5,points:parse('0;;;;;11\n10;;;;;9\n20;;;;;7','moisture')};
 const a=analyze(run(2,d),[run(1,{...d,closed:true,points:d.points.concat([[35,null,null,null,null,4]])})]);
 assert.equal(a.eta,30);assert.equal(a.obs.rate,-.2);assert.equal(a.mae,0);
 assert.deepEqual(a.prior[0].label,{at:30,from:20,to:35,exact:false});
 assert.throws(()=>validate(run(1,{...d,unit:'CU'})));
 assert.throws(()=>validate(run(1,{...b,stage:'caramel'})));
});
test('Gelecek ölçüm yalnız etiket oluşturur, ara değer veya eğitim sızıntısı yok',()=>{
 const r=run(),a=analyze(r,six.slice().reverse());
 assert.equal(a.n,6);assert.equal(a.mae,1);assert.equal(a.bias,-1);
 assert.equal(a.paired,3);assert.equal(a.correctedMae,0);assert.equal(a.pairedMae,1);
 assert.equal(a.useHistory,true);assert.equal(a.eta,16);assert.equal(a.brixEnd,35.2);
 assert.equal(a.prior[2].corrected,null);assert.equal(a.prior[3].corrected,16);
 const b=analyze(r,[...six.slice(0,5),old(5,21)]);
 assert.equal(b.prior[5].estimate,15);assert.equal(b.prior[5].corrected,16);assert.equal(b.prior[5].error,-6);
 const c=analyze(r,six.slice(0,5));assert.equal(c.eta,15);assert.equal(c.learned,6);
 const missing=old(1);missing.points[2]=[11,14,34,28,5,null];
 assert.equal(analyze(r,[missing]).excluded.missing,1);
 const rows=p=>p.map(x=>x.slice(0,2));
 assert.equal(estimate(rows(points),16,[rows(missing.points)]).count,0);
 const overlap={...old(3),start:old(2).start+30000};
 assert.equal(analyze(r,[...six.slice(0,3),overlap]).paired,0);
});
test('Hedefe ulaşmayanlar, kapanmamış, farklı, eşzamanlı ve aynı parti ayrı sayılır',()=>{
 const different=['scope','kg','equipment','route','method','target','unit'].map((k,i)=>old(i));
 const history=different.map((x,i)=>({...x,...[{scope:'S2'},{kg:20},{equipment:'E2'},{route:'B'},{method:'N'},{target:17},{unit:'A'}][i]}));
 const incomplete=run(8,{closed:true});
 const a=analyze(run(),[...history,run(7),incomplete,old(9),old(10),old(11)]);
 assert.deepEqual(a.excluded,{other:7,open:1,time:1,missing:0});
 assert.equal(a.n,1);assert.equal(a.prior.length,2);assert.equal(crossing(incomplete),null);
 assert.equal(a.prior[0].error,null);
});
test('Aynı dakikada sıcaklık ve pH sapması öğrenilmiş düzeltmeyi durdurur',()=>{
 const q=structuredClone(points);q[2][3]=33;q[2][4]=4;
 const a=analyze(run(10,{points:q}),six);
 assert.deepEqual(a.bands.filter(x=>x.outside).map(x=>x.name),['Sıcaklık','pH']);
 assert.equal(a.learned,null);assert.equal(a.useHistory,false);
 assert.equal(analyze(run(),six.slice(0,2)).bands.length,0);
 const worse=analyze(run(),[...six.slice(0,3),old(3,12),old(4,12),old(5,12)]);
 assert.ok(worse.correctedMae>worse.pairedMae);assert.equal(worse.useHistory,false);
});
test('CSV başlığı, ondalık virgül, sıfır ve boşluk korunur, yanlış satırlar reddedilir',()=>{
 assert.deepEqual(parse('\uFEFF'+columns+'\r\n0;0;0;0;0;0\r\n1;0,1;;;;','strength'),[[0,0,0,0,0,0],[1,.1,null,null,null,null]]);
 for(const s of ['','0;1','-1;1;;;;','0;=1;;;;','0;1;101;;;','0;1;;-300;;','0;1;;;15;','0;1;;;;-1','0;;;;;','1;1;;;;\n1;2;;;;','1;1;;;;\n0;2;;;;','1;NaN;;;;','1;1e3;;;;','1;1;;;;;','x'.repeat(100001)])assert.throws(()=>parse(s,'strength'));
 for(const x of [{method:''},{kg:0},{batch:' '},{stage:'__proto__'},{extra:'X'},{points:[[0,NaN,1,1,1,1]]},{target:-1},{start:'2025'}])assert.throws(()=>validate(run(1,x)));
});
test('Parti yalnız eklenerek sürdürülür, tarihi ilerletme ve eski sekme engellenir',()=>{
 const first=run(1),next=old(1);
 const book=save([],first);
 assert.throws(()=>save(book,next));
 assert.throws(()=>save(book,next,first,start));
 const closed=save(book,next,first);
 assert.throws(()=>save(closed,next,next));assert.throws(()=>save(book,run(2),first));
 assert.deepEqual(merge(closed,book),closed);assert.deepEqual(merge(book,closed),closed);
 assert.throws(()=>merge([first,first],[]));assert.throws(()=>merge(null,[]));
 assert.throws(()=>merge(closed,[old(1,20)]));
 assert.throws(()=>merge(closed,[{...next,project:'X'}]));
 assert.throws(()=>merge([{...first,closed:true}],closed));
});
test('Eski tesis yedeği korunur, bozuk, çatallı veya değişmiş ölçümler yazılmaz',()=>{
 const empty={version:1,records:[]},prior={...empty,processRuns:[run(1)]},fresh={...empty,processRuns:[old(1)]};
 assert.deepEqual(mergeBackup(empty,empty),empty);
 assert.deepEqual(mergeBackup(prior,fresh),fresh);assert.deepEqual(mergeBackup(fresh,prior),fresh);
 const altered=structuredClone(fresh);altered.processRuns[0].points[0][2]=0;
 assert.throws(()=>mergeBackup(prior,altered));assert.equal(prior.processRuns[0].points[0][2],32);
 assert.throws(()=>mergeBackup(empty,{...empty,processRuns:[{...run(),closed:'false'}]}));
});

test('Geçmiş aralığı yalnız ortak dakikalarda ve ölçülen özelliklerde kurulur',()=>{
 const q=structuredClone(points);q[1][3]=null;
 const a=analyze(run(10,{points:q}),six);
 assert.deepEqual(a.reference.map(x=>x.minute),[0,5,10]);
 assert.equal(a.reference[1].bands.some(x=>x.i===3),false);
 assert.equal(a.reference[0].bands.find(x=>x.i===1).median,10);
 const sparse=structuredClone(six);sparse[0].points[1][0]=6;
 assert.equal(analyze(run(),sparse).reference[1].bands[0].n,5);
});

test('Eski avantaj son üç ortak sınamada kaybolunca düzeltme askıya alınır',()=>{
 const history=Array.from({length:14},(_,i)=>old(i,i<12?16:12));
 const a=analyze(run(15),history);
 assert.ok(a.correctedMae<a.pairedMae);
 assert.ok(a.recentCorrectedMae>a.recentMae);
 assert.equal(a.degraded,true);assert.equal(a.useHistory,false);assert.equal(a.eta,15);
});
