'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {lab,spectrum,fraction,grams,firstTrial}=require('../public/qc-dose');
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
test('a single colour point only permits trial masses, with automatic first step',()=>{
 assert.deepEqual(lab({g:1,product:trial.product}).trials,[.9,1,1.1]);
 assert.equal(lab(trial).target,undefined);assert.equal(lab({...trial}).first,.9);
 assert.equal(lab({...trial,reference:[45,25,-5]}).first,1.1);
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
test('automatic pilot displays difference and mass without claiming a match',()=>{
 const r=lab({g:.1,base:49.99,product:[50,10,5],reference:[51,13,8]});
 near(r.first,.09);near(r.distance,Math.sqrt(19));assert.equal(r.target,undefined);
 const report=firstTrial(r,.1,49.99,false,'ΔE76').join(' ');
 for(const term of ['0,090 g','0,010 g azalt (%10)','4,3589','kırmızı','sarı','Düşük güven','49,990 g baz'])assert.ok(report.includes(term),report);
});
test('reverse response, uncertain direction, unchanged lightness and fixed final mass',()=>{
 near(lab({...trial,response:'lighter'}).first,1.1);
 assert.equal(lab({...trial,response:'unknown'}).first,undefined);
 assert.equal(lab({...trial,reference:[50,15,5]}).first,undefined);
 const r=lab({...trial,reference:[40,25,-5],total:true,base:1.04});
 near(r.first,1.02);
 assert.match(firstTrial(r,1,1.04,true,'Hunter').join(' '),/0,020 g artır .*0,020 g baz/);
});
