'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {create,merge,settings,analyze}=require('../public/response-study');
const spec={scope:'synthetic',lot:'SYN-L',method:'SYN-M',equipment:'SYN-E',rpm:[100,900],seconds:[20,100],maxDelta:5,minYield:85};
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8);
function sample(point,i){
 const [a,b]=point;
 return {at:new Date().toISOString(),point,code:'SYN-'+i,delta:1+(a-.5)**2+(b+.25)**2+.2*a*b,
  yield:95-3*(a+.25)**2-(b-.5)**2,uDelta:.02,uYield:.05};
}
function complete(){
 const s=create(spec);s.samples=s.plan.map(sample);return s;
}
test('eleven shots stay bounded and have three independent centers',()=>{
 const s=create(spec);
 assert.equal(new Set(s.plan.map(String)).size,9);
 assert.deepEqual([0,5,10].map(i=>settings(s,s.plan[i])),Array(3).fill([500,60]));
 assert.deepEqual(settings(s,[-1,1]),[100,100]);
 for(let i=0;i<11;i++){
  const a=analyze(s);assert.deepEqual(a.next,s.plan[i]);assert.equal(a.grid,undefined);
  s.samples.push(sample(s.plan[i],i));
 }
});
test('quadratic recovers curvature, interaction, pure error and bounded independent candidate',()=>{
 const s=complete(),a=analyze(s);
 [1.3125,-1,.5,.2,1,1].forEach((v,i)=>close(a.color.coef[i],v));
 close(a.net.sd,0);close(a.color.lack,0);
 assert.equal(a.grid.length,81);assert.equal(a.grid.filter(p=>p.measured).length,9);
 assert.equal(a.candidate.measured,false);
 for(const p of a.grid){
  close(p.delta,sample(p.point,0).delta);assert.ok(p.uDelta>0&&p.uYield>0&&p.leverage>0);
  assert.ok(settings(s,p.point).every(Number.isInteger));
 }
 assert.ok(a.front.length>0&&a.front.length<11);
 for(const x of a.front)assert.ok(!a.rows.some(y=>y.lower>x.lower&&y.upper<=x.upper));
 s.samples.push(sample(a.next,11));
 assert.equal(analyze(s).confirmed,true);assert.equal(analyze(s).next,undefined);
 s.samples[11].yield=50;assert.equal(analyze(s).confirmed,false);
 assert.deepEqual(analyze(s).net.coef,a.net.coef);
});
test('measurement uncertainty, lack of fit, dispersion and unreachable targets suppress suggestions',()=>{
 const s=complete();s.maxDelta=s.samples[0].delta;
 assert.equal(analyze(s).rows[0].state,'overlap');
 s.maxDelta=0;assert.equal(analyze(s).next,undefined);assert.equal(analyze(s).front.length,0);
 s.maxDelta=5;s.samples[3].delta+=8;
 assert.ok(analyze(s).weak);assert.equal(analyze(s).next,undefined);
 const t=complete();t.samples[5].delta+=3;
 assert.ok(analyze(t).color.sd>1);assert.equal(analyze(t).next,undefined);
});
test('no unknown fields, impossible ranges, repeated codes, forged order or confirmation',()=>{
 for(const patch of [{rpm:[0,8]},{seconds:[10,15]},{method:''},{minYield:100.1},{scope:null},{extra:true}])
  assert.throws(()=>create({...spec,...patch}));
 for(const patch of [{uDelta:0},{yield:101},{delta:-1},{code:'syn-1'},{uYield:NaN},{point:[1,1]},{note:'x'}]){
  const s=complete();Object.assign(s.samples[0],patch);assert.throws(()=>merge([s]));
 }
 const s=complete();s.samples.push(sample([1,1],11));assert.throws(()=>analyze(s));
 s.samples.pop();s.plan[3]=s.plan[2];assert.throws(()=>analyze(s));
});
test('only append-only series merge; concurrent edits and foreign scopes cannot overwrite',()=>{
 const s=complete(),short={...s,samples:s.samples.slice(0,3)};
 assert.deepEqual(merge([short],[s]),[s]);assert.deepEqual(merge([s],[short]),[s]);
 const diff=structuredClone(short);diff.samples[0].delta++;
 assert.throws(()=>merge([s],[diff]));assert.throws(()=>merge([s],[{...short,scope:'another'}]));
 assert.throws(()=>merge(null));assert.deepEqual(merge(),[]);
});
test('facility restore adds a series or newer prefix without touching unrelated data',()=>{
 const {mergeBackup}=require('../public/factory-lab');
 const v={version:1,records:[]},s=complete();
 const updated=mergeBackup({...v,profile:{kg:8},studies:[{...s,samples:[]}]},{...v,studies:[s]});
 assert.deepEqual(updated.studies,[s]);assert.equal(updated.profile.kg,8);
 assert.deepEqual(mergeBackup(updated,v),updated);
 assert.throws(()=>mergeBackup(v,{...v,studies:[{...s,plan:[]}]}));
});
test('a known measurement that wins on both criteria rules out needless confirmation',()=>{
 const s=complete();
 for(const m of s.samples){m.delta=1;m.yield=90}
 const result=analyze(s);
 assert.equal(result.weak,false);assert.equal(result.candidate,undefined);
});
