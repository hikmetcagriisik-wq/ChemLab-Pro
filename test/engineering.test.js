'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {deltaE00,spray}=require('../public/engineering');
const close=(a,b)=>assert.ok(Math.abs(a-b)<0.00005,a+' ≠ '+b);

test('CIEDE2000 Sharma, Wu & Dalal reference pairs including neutral and hue wrap',()=>{
  // https://www.hajim.rochester.edu/ece/sites/gsharma/ciede2000/
  for(const row of [
    [50,2.6772,-79.7751,50,0,-82.7485,2.0425],
    [50,0,0,50,-1,2,2.3669],
    [50,2.49,-0.001,50,-2.49,0.0009,7.1792],
    [50,2.49,-0.001,50,-2.49,0.001,7.1792],
    [50,2.49,-0.001,50,-2.49,0.0011,7.2195],
    [50,-0.001,2.49,50,0.0011,-2.49,4.7461],
    [50,2.5,0,73,25,-18,27.1492],
    [2.0776,0.0795,-1.135,0.9033,-0.0636,-0.5514,0.9082]
  ]){
    const a=row.slice(0,3),b=row.slice(3,6);
    close(deltaE00(a,b),row[6]);
    close(deltaE00(b,a),row[6]);
    close(deltaE00(a,a),0);
  }
  assert.throws(()=>deltaE00([100.5,0,0],[50,1,1]));
});

test('spray mass balance does not invent recovery, colour or carrier',()=>{
  const r=spray({water:30,dry:70,moisture:5});
  close(r.theoretical,70/0.95);
  close(r.theoretical+r.evaporated,100);
  for(const k of ['dryRecovery','colourRecovery','retained','estimate','potency'])assert.equal(r[k],null);
});

test('spray distinguishes collection losses from dry basis potency retention',()=>{
  const r=spray({water:60,dry:40,moisture:5,feedStrength:10,retention:80,collection:90,
    powder:40,powderMoisture:10,powderStrength:18});
  close(r.estimate,40/0.95*0.9);
  close(r.potency,19);
  close(r.dryRecovery,90);
  close(r.retained,80);
  close(r.colourRecovery,72);
});

test('spray rejects impossible mass or percentages and preserves zero',()=>{
  const base={water:10,dry:90,moisture:5};
  for(const bad of [{dry:0},{moisture:11},{powder:95,powderMoisture:2},
      {powder:60,powderMoisture:30},{retention:101},{water:NaN},{collection:-1}])
    assert.throws(()=>spray({...base,...bad}));
  assert.equal(spray({...base,powder:0,powderMoisture:4}).dryRecovery,0);
});

const {calibrate,concentration,parseStandards}=require('../public/engineering');
test('inverse calibration fits the intercept and scales the measured concentration once',()=>{
  const fit=calibrate(parseStandards('0;0,1\n2,5;0,35\n5\t0.6'));
  close(fit.slope,0.1);close(fit.intercept,0.1);close(fit.r2,1);close(fit.sy,0);
  const x=concentration(fit,0.4,2,0.5,100);
  close(x.measured,3);close(x.prepared,6);close(x.mgKg,1200);
  assert.throws(()=>concentration(fit,0.61,2,0.5,100));
  assert.throws(()=>concentration(fit,0.09,2,0.5,100));
  assert.throws(()=>concentration(fit,0.35,0,0.5,100));
});
test('no fit on insufficient, ambiguous or nonmonotonic standards',()=>{
  for(const pairs of [[[0,0],[1,0.1],[1,0.2]],[[0,1],[1,1],[2,1]],[[0,0],[1,0.6],[2,0.4]],[[0,0],[1,0.3],[2,Infinity]]])
    assert.throws(()=>calibrate(pairs));
  for(const text of ['1;','1;0.2;0.3','1,2,3','1 mg 0.2','2;NaN'])
    assert.throws(()=>parseStandards(text));
  const fit=calibrate([[0,0],[1,0.21],[1,0.19],[2,0.4]]);
  assert.ok(fit.r2<1&&fit.sy>0);
  close(fit.slope,0.2);
});

const {evaluateOffers}=require('../public/engineering');
test('equal retained dose in ppm, mass percent and g per 100 kg; loss applied once',()=>{
  const offers=[['pct',0.1],['ppm',1000],['g100',100]].map(([unit,dose],i)=>({id:String(i),unit,dose,price:10,loss:20,equivalent:true}));
  offers[1].price=8;
  const result=evaluateOffers(offers,200);
  assert.equal(result.comparable,true);
  for(const row of result.rows){close(row.retainedKg,0.2);close(row.requiredKg,0.25);close(row.ppm,1000)}
  close(result.rows[0].batchCost,2.5);
  close(result.rows[1].changePct,-20);
});
test('sales comparison cannot invent missing prices, equivalence, process loss or batch',()=>{
  const a={id:'a',unit:'pct',dose:0.3,price:6,loss:0,equivalent:true};
  const b={...a,id:'b'};
  const result=evaluateOffers([a,{...b,loss:null}]);
  assert.equal(result.comparable,false);
  assert.equal(result.rows[0].batchCost,null);
  assert.equal(result.rows[1].cost,null);
  assert.equal(evaluateOffers([a,{...b,equivalent:false}]).comparable,false);
  assert.equal(evaluateOffers([{...a,price:null}]).rows[0].netCost,null);
  for(const x of [{id:'a'},{dose:0},{unit:'mL'},{dose:101},{loss:100},{price:-1}])
    assert.throws(()=>evaluateOffers([a,{...b,...x}]));
});

const {titration}=require('../public/engineering');
const curve={mode:'inverse',basis:'L',unit:'g',type:'acid',start:6,target:4.5,sample:100,batch:10,assay:20,
  points:'0;6\n0,1;5\n0,5;4'};
test('Local titration slope follows the two bracketing points without double purity correction',()=>{
  const result=titration(curve);
  assert.deepEqual(result.interval,[5,4]);
  assert.ok(Math.abs(result.factor-0.8)<1e-10);
  assert.ok(Math.abs(result.stockG-30)<1e-10);
  assert.equal(result.volume,null);
  assert.equal(result.exact,false);
  assert.equal(titration({...curve,target:5}).exact,true);
  assert.equal(titration({...curve,mode:'forward',addition:0.3}).ph,4.5);
  assert.equal(titration({...curve,target:6}).stockG,0);
  const base={...curve,type:'base',basis:'kg',points:'0;6\n1;6.5\n2;7',target:6.75,unit:'ml',density:1.2};
  assert.ok(Math.abs(titration(base).volume-150)<1e-9);
  assert.ok(Math.abs(titration({...base,unit:'active'}).stockG-750)<1e-9);
});
test('Reject extrapolation, wrong direction, nonmonotone or ambiguous readings and missing density',()=>{
  for(const change of [{target:3.9},{target:null},{mode:'forward',addition:0.51},{type:'base'},{points:'0;6\n1;5'},
    {points:'1;6\n2;5\n3;4'},{points:'0;6\n1;5\n1;4'},{points:'0;6\n1;5\n2;5.2'},
    {unit:'ml'},{unit:'kg'},{density:0},{basis:'mL'},{assay:0},{sample:null},{batch:Infinity},{start:5}])
    assert.throws(()=>titration({...curve,...change}));
});


test('application dose converts mass units without using the pigment batch or rounding the percentage',()=>{
  const {applicationDose}=require('../public/engineering');
  const expected={pct:'0.125',ppm:'1250',g100:'125',finishedKg:'200',netG:'250',baseKg:'199.75'};
  for(const [value,unit] of [['0,125','pct'],[1250,'ppm'],[125,'g100']])
    assert.deepEqual(applicationDose(value,unit,'200.00'),expected);
  assert.equal(applicationDose('0.1','ppm','0.2').netG,'0.00002');
  assert.equal(applicationDose('100','pct','5').baseKg,'0');
  assert.equal(applicationDose('1','ppm').netG,null);
  assert.equal(applicationDose(''),null);
  for(const bad of [['','pct',20],[-1],[0],['0.2','ml'],['2e-3'],[100.001],[1000001,'ppm'],[1,'pct','-5']])
    assert.throws(()=>applicationDose(...bad));
});


test('Sales targets remain distinct from ascorbic acid and active strength',()=>{
  const {salesDoses}=require('../public/engineering');
  assert.deepEqual(salesDoses('Preparat dozu 1250 ppm, C vitamini 75 ppm, nihai ürün 200 kg'),
    {doseInput:{value:'1250',unit:'ppm',kg:'200'},ascorbicPpm:75});
  assert.equal(salesDoses('renklendirici %0,125').doseInput.value,'0,125');
  assert.equal(salesDoses('colorant dose 125 g/100 kg').doseInput.unit,'g100');
  assert.equal(salesDoses('preparat 900 ppm, askorbik asit var').ascorbicPpm,null);
  for(const note of ['aktif %5','preparat -5 ppm','preparat 100–200 ppm','preparat 5 ppm veya 7 ppm','preparat 4 ppm, preparat 9 ppm'])
    assert.equal(salesDoses(note).doseInput,null);
});
