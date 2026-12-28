'use strict';
// Synthetic inverse problems. Build the targets independently from known weights,
// then recover the two additions and repeat with a deliberately infeasible cap.
const assert=require('node:assert/strict');
const B=require('../public/batch-review');
let accepted=0,rejected=0,maxError=0;
function stock(lot,a,b){return {lot,kg:250,run:null,values:[[a,.01],[b,.02]],price:null,approved:true}}
for(const m of [5,25,50,100,250])for(const left of [.11,.15,.2,.25,.3])
 for(const right of [.1,.2,.3,.4,.5])for(const reverse of [false,true]){
  const a=left*m,b=right*m,end=m+a+b;
  const strength=(15*m+10*b)/end,brix=(30*m+20*a+60*b)/end;
  const stocks=[stock('B',0,20),stock('C',10,60)];
  const x={classification:'analytical',checks:Object.fromEntries(Object.keys(B.gates).map(k=>[k,true])),
   permit:'DEMO',lot:'A',kg:m,method:'SYN',unit:'CU',mode:'joint',pilot:100,capacity:end+2,run:null,
   values:[[15,.01],[30,.02]],targets:[strength,brix].map(t=>[t-.25,t,t+.25]),
   stocks:reverse?stocks.reverse():stocks,detail:{step:.01}};
  const results=B.plan(x).options;
  assert.equal(results.length,1);
  const r=results[0];
  const error=Math.max(Math.abs(r.total-end),Math.abs(r.amounts[reverse?1:0]-a),Math.abs(r.amounts[reverse?0:1]-b));
  assert.ok(error<1e-7);maxError=Math.max(error,maxError);accepted++;
  assert.equal(B.plan({...x,capacity:end-.1}).options.length,0);rejected++;
  const scarce=x.stocks.map(s=>s.lot==='B'?{...s,kg:a-.05}:s);
  assert.equal(B.plan({...x,stocks:scarce}).options.length,0);rejected++;
 }
console.log(JSON.stringify({accepted,rejected,maxErrorKg:maxError}));
