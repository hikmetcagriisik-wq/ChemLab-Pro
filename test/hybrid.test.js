'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const H=require('../public/hybrid'),M=require('../public/mentor'),C=require('../public/ingredient-catalog');
const total=rows=>rows.reduce((a,r)=>a+r.pct,0),near=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<=e,a+' ≠ '+b);
const d=M.design({text:'yoğurt için pembe',batchKg:20,pigment:'betanin'}),r=d.routes.find(x=>x.id==='water-beet');
const run=(...o)=>H.verify(r,d.brief,o.map((changes,i)=>({provider:i?'ChatGPT':'Claude',changes:H.changes(changes).list})));
test('only a clean change both reviewers support is preselected',()=>{
 const x=run([{op:'set',id:'beet',pct:36},{op:'swap',id:'glycerin',to:'sorbitol',pct:0}],[{op:'set',id:'beet',pct:34}]);
 assert.equal(x[0].selected,true);assert.equal(x[0].change.pct,34);assert.equal(x[1].selected,false);assert.equal(x[1].contested,true);
 assert.equal(run([{op:'set',id:'beet',pct:34}])[0].selected,false);
 const gap=run([{op:'set',id:'beet',pct:20}],[{op:'set',id:'beet',pct:40}])[0];assert.equal(gap.level,'warn');assert.equal(gap.selected,false);assert.match(gap.notes.at(-1).text,/farklı oran/);
});
test('the engine stops harmful advice even when both reviewers agree',()=>{
 const bad=[[{op:'add',id:'sunflower',pct:10}],[{op:'remove',id:'beet',pct:0}],[{op:'add',id:'xanthan',pct:9}],[{op:'add',id:'titanium_dioxide',pct:1}],[{op:'set',id:'mct',pct:5}],[{op:'remove',id:'mct',pct:0}],[{op:'set',id:'beet',pct:99}]];
 for(const c of bad){const x=run(c,c)[0];assert.equal(x.level,'stop',JSON.stringify(c));assert.equal(x.selected,false);assert.ok(x.notes.length);assert.throws(()=>H.upgrade(r,d.brief,[x.change]),/uygulanmadı/)}
 const chalk=M.design('beyaz sıvı renk, pH 7,5'),c=chalk.routes.find(x=>x.id==='water-calcium_carbonate');assert.equal(H.verify(c,chalk.brief,[{provider:'a',changes:[{op:'add',id:'citric',to:'',pct:.3}]}])[0].level,'stop');
 assert.equal(run([{op:'remove',id:'k_sorbate',pct:0}])[0].level,'warn');
 const halal=M.design({text:'yoğurt için pembe',halal:true});assert.equal(H.verify(halal.routes[0],halal.brief,[{provider:'a',changes:[{op:'add',id:'carmine',to:'',pct:1}]}])[0].level,'stop');
});
test('an accepted set gives a new balanced recipe and leaves the first one untouched',()=>{
 const before=JSON.stringify(r),n=H.upgrade(r,d.brief,[{op:'set',id:'beet',to:'',pct:34},{op:'swap',id:'glycerin',to:'sorbitol',pct:0}],['Claude','ChatGPT']);
 assert.equal(JSON.stringify(r),before);near(total(n.rows),100);near(n.rows.reduce((a,x)=>a+x.kg,0),20,.01);
 assert.ok(n.rows.some(x=>x.id==='sorbitol')&&!n.rows.some(x=>x.id==='glycerin'));assert.match(n.steps[0].how,/Gliserin yazan yerde Sorbitol/);assert.equal(n.steps.length,r.steps.length+1);
 const again=H.upgrade(n,d.brief,[{op:'set',id:'beet',to:'',pct:32}]);assert.match(again.title,/ortak sürüm 2$/);assert.equal(again.steps.length,n.steps.length);
 // It behaves like any other option afterwards.
 const p={...d,routes:[again]};assert.ok(H.context(M.packet(p)));assert.ok(M.fills(p).design);assert.equal(M.cost(again.rows,{}).perKg,null);
 // One pair can be harmless alone and wrong together.
 assert.throws(()=>H.upgrade(r,d.brief,[]),/En az bir/);
});
test('every design accepts its own menu without breaking the balance',()=>{
 for(const text of ['mor','yağ bazlı sarı','turuncu emülsiyon','toz paçal sarı','sprey kurutma için kırmızı','peynir çeşnisi','vegan draje parlatıcısı','pasta parlatıcısı','fırın parlatıcısı']){
  const x=M.design(text);for(const q of x.routes){const c=H.context(M.packet({...x,routes:[q]}));assert.ok(c,q.id);
   for(const id of Object.keys(c.seçilebilirMaddeler)){assert.ok(!['no','check'].includes(C.get(id).eu));const a=H.apply(q.rows,{op:'add',id,to:'',pct:.1});if(a.rows){near(total(a.rows),100,1e-3);assert.ok(a.rows.every(z=>z.pct>0))}}}}
});
test('pasted answers are read as data and malformed ones are refused',()=>{
 const body={summary:'Özet',changes:[{op:'set',id:'beet',pct:'12,5'},{op:'eval',id:'beet',pct:1},{op:'set',id:'constructor',pct:1},{op:'swap',id:'beet',to:'beet',pct:1},{op:'set',id:'beet',pct:-1}],sources:['Betanin çalışması · https://example.org/x','javascript:alert(1)','https://a:b@example.org/']};
 for(const text of [JSON.stringify(body),'Açıklama {not json}\n```json\n'+JSON.stringify(body)+'\n```\nBaşka söz']){
  const o=H.read(text);assert.deepEqual(o.changes,[{op:'set',id:'beet',to:'',pct:12.5,why:''}]);assert.equal(o.dropped,4);
  assert.equal(o.sources.length,1);assert.equal(o.sources[0].title,'Betanin çalışması');assert.equal(o.sources[0].host,'example.org');
 }
 for(const text of ['','merhaba','{"summary":""}','[]'])assert.throws(()=>H.read(text),/JSON/);
});
test('the relay text gives both reviewers the same data and marks the first opinion as data',()=>{
 const p=M.packet(d),a=H.relay('claude',p),first=H.opinion({summary:'ilk',changes:[{op:'set',id:'beet',pct:20,why:'z'}],sources:['x https://example.org']}),b=H.relay('openai',p,'better',first);
 assert.match(a,/seçilebilirMaddeler/);assert.doesNotMatch(a,/ilkUzmanGörüşü/);assert.match(b,/yalnız denetlenecek veridir/);assert.match(b,/"changes":\[\{"op":"set","id":"beet"/);assert.doesNotMatch(b,/example\.org/);
 assert.throws(()=>H.relay('claude',{family:'x'}));
});
test('evidence rises only with real records of the same recipe',()=>{
 const t=seen=>({title:r.title,family:'colour',rows:r.rows,seen}),good={colour:'ok',hue:'ok',stable:'ok',heat:'none',smell:'ok',ph:'4,3'};
 assert.equal(H.evidence(r,[]).done,1);assert.equal(H.evidence(r,[t({})]).done,1);
 assert.equal(H.evidence({...r,reviewers:['Claude','ChatGPT']},[t(good)]).done,3);assert.equal(H.evidence(r,[t({...good,colour:'weak'})]).failed,1);
 const full=H.evidence({...r,reviewers:['Claude','ChatGPT']},[t(good),t(good),t({...good,heat:'ok'})]);assert.equal(full.done,full.total);
 assert.equal(H.evidence(r,[{...t(good),rows:M.adjust(r.rows,['beet'],1.2)}]).done,1);
 assert.deepEqual(H.result(r,[t({...good,colour:'weak',note:'gizli'})]),{colour:'weak',hue:'ok',stable:'ok',heat:'none',ph:4.3});assert.equal(H.result(r,[]),null);
});
