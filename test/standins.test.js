const test=require('node:test'),assert=require('node:assert');
const M=require('../public/mentor'),C=require('../public/ingredient-catalog'),N=require('../public/ingredient-notes');
const HELPERS=['emulsifier','thickener','preservative','acid','antioxidant','aid','carrier','liquid','glaze'];
const sum=rows=>rows.reduce((a,x)=>a+x.pct,0);
test('every helping material has a caution and stand-ins that exist in the catalogue',()=>{
 for(const m of C.items.filter(x=>HELPERS.includes(x.group))){const a=N.ALT[m.id];assert.ok(a&&a[0].length>8,m.id);for(const [to,change] of a[1]){assert.ok(C.get(to)&&to!==m.id,m.id+' '+to);assert.ok(change.length>8,m.id+' '+to)}}
});
test('a recipe lists every helping material with what can replace it',()=>{
 for(const ask of ['Gazoz için doğal kırmızı renklendirici','Yağ bazlı E-kodsuz yeşil renklendirici','İçecek için O/W emülsiyon turuncu renklendirici','Yağlı krema için W/O emülsiyon pembe renklendirici','Pancar tozu sprey kurutma','Cips için peynirli çeşni','Draje çikolata için parlatıcı']){
  const d=M.design(ask),r=d.routes[0],all=M.standIns(d,0);
  const wanted=r.rows.filter(x=>x.id!=='water'&&HELPERS.includes(C.get(x.id).group)&&!(r.pigments||[]).includes(x.id));
  for(const x of wanted){const m=all.find(y=>y.id===x.id);assert.ok(m,ask+' '+x.id);assert.ok(m.care);for(const o of m.options){assert.ok(o.change,ask+' '+x.id);if(o.rows){assert.ok(o.direct);assert.ok(Math.abs(sum(o.rows)-100)<.01);assert.ok(o.rows.some(v=>v.id===o.id))}}}
 }
});
test('a replacement that is not one to one shows no swapped weighing table',()=>{
 const d=M.design('vegan draje parlatıcısı'),bee=M.standIns(d,0).find(x=>x.id==='candelilla').options.find(o=>o.id==='beeswax');
 assert.equal(bee.level,'stop');
});
test('a powder colour in oil says whether it has an emulsifier and offers the lecithin version',()=>{
 const d=M.design('Yağ bazlı E-kodsuz yeşil renklendirici'),bare=d.routes.find(r=>r.kind==='susp'&&!r.rows.some(x=>C.get(x.id).group==='emulsifier'));
 const x=M.dispersant(bare);assert.match(x.title,/emülgatör yok/);assert.ok(Math.abs(sum(x.rows)-100)<.01);
 assert.equal(x.rows.find(v=>v.id==='lecithin_sf').pct,1);assert.match(x.lines.join(' '),/emülsiyon değildir/);
 const all=M.design('Çikolata için kırmızı renklendirici').routes.filter(r=>r.kind==='susp'&&r.rows.some(v=>C.get(v.id).group==='emulsifier'));
 for(const r of all)assert.equal(M.dispersant(r).rows,null);
 assert.equal(M.dispersant(M.design('Gazoz için kırmızı').routes[0]),null);
 assert.match(M.text(d,d.routes.indexOf(bare)),/ELİNİZDE YOKSA|EMÜLGATÖR/);
});
