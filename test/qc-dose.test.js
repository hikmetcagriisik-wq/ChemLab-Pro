'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {lab,spectrum,fraction,grams}=require('../public/qc-dose');
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' vs '+b);
const net={g:1,base:99,product:.5,reference:.3,confirmed:true,mode:'net'};
const trial={g:1,product:[50,25,-5],reference:[55,20,-5],confirmed:true};
test('fixed base and fixed final mass give distinct fresh trials',()=>{
 const a=spectrum(net),b=spectrum({...net,base:100,total:true});
 near(a.target,99*.006/.994);near(b.target,.6);near(b.percent,-40);
 near(spectrum({...net,total:true,base:null}).target,.6);
 near(spectrum({...net,total:true,base:100,reference:.65}).target,1.3);
 for(const total of [true,false])near(grams(fraction(.6,100,total),100,total),.6);
});
test('reference preparation supplies relative strength without rescaling the measured target twice',()=>{
 const a=spectrum({...net,refG:2,refBase:198});near(a.relative,5/3);near(a.y,.006);
 const b=spectrum({...net,mode:'e1',refG:2,refBase:98,reference:12,product:20});near(b.y,.012);near(b.relative,20/12);
});
test('spectral mismatches and impossible concentrations fail closed',()=>{
 for(const v of [{confirmed:false},{product:0},{reference:0},{reference:100},{mode:'e1'},{base:0},{refG:1},{product:NaN},{base:1,total:true},{mode:'other'}])assert.throws(()=>spectrum({...net,...v}));
});
test('a single colour point only permits trial masses, with optional known darkening direction',()=>{
 assert.deepEqual(lab({g:1,product:trial.product}).trials,[.9,1,1.1]);
 assert.equal(lab(trial).target,undefined);assert.equal(lab({...trial,darker:true}).first,.9);
 assert.equal(lab({...trial,reference:[45,25,-5],darker:true}).first,1.1);
 assert.equal(lab({...trial,reference:trial.product}).delta,0);
});
test('the nearest Lab point is interpolated on the measured segment only',()=>{
 const a=lab({...trial,secondG:.6,second:[60,15,-5]});near(a.target,.8);near(a.percent,-20);near(a.residual,0);
 const b=lab({...trial,secondG:2,second:[60,25,-5]});near(b.target,1.5);near(b.residual,5);
 const c=lab({...trial,secondG:.6,second:[52,23,-5]});assert.ok(c.boundary);near(c.target,.6);assert.ok(c.residual>0);
});
test('invalid calibration never yields a target',()=>{
 for(const v of [{confirmed:false},{secondG:1},{second:trial.product},{second:[null,1,2]},{reference:[105,0,0]},{base:1,total:true}])assert.throws(()=>lab({...trial,secondG:.6,second:[60,15,-5],...v}));
});
