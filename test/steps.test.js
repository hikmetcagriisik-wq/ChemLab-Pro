'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const M=require('../public/mentor.js'),C=require('../public/ingredient-catalog.js');

// The process text has to agree with the weigh table next to it.
const REQUESTS=['100 kg siyah havuç kolon ekstraksiyonu','hazır çorba için %8 annatto WS renklendirici','Meyveli sos için kivi yeşili sıvı renk',
 'Dondurma için suda çözünen karamel aroması','Dondurma için suda çözünen nane aroması','Biber konsantresi ile tuzlu biber püresi',
 'Beyaz çikolata için fıstık yeşili yağ bazlı renklendirici','Müşterim surimi üretiyor, monascus WS istiyor','Müşterim köfte üretiyor, paprika %5 WS istiyor'];
const each=(check)=>{for(const q of REQUESTS)for(const r of M.design(q).routes)if(r.rows.length)check(r,q,new Set(r.rows.map(x=>x.id)),r.steps.map(s=>s.how).join(' '))};

test('process sentences are complete and free of broken numbers',()=>{
 for(const q of REQUESTS){const d=M.design(q);d.routes.forEach((r,i)=>{
  assert.doesNotMatch(M.text(d,i),/NaN|undefined|\[object/,q+' · '+r.title);
  for(const s of r.steps){assert.doesNotMatch(s.how,/^\s|  |^(?!pH|°|%)[a-zçğıöşü]/,q+' · '+r.title+' · '+s.how)}
 })}
});

test('a step never adds water or MCT oil that the weigh table does not hold',()=>{
 each((r,q,ids,all)=>{
  if(/MCT yağı/.test(all))assert.ok(ids.has('mct'),q+' · '+r.title);
  if(r.steps.some(s=>/^Suyu /.test(s.title)))assert.ok(ids.has('water'),q+' · '+r.title);
 });
});

test('a water-in-oil route keeps its emulsifier and stays oil-continuous',()=>{
 let seen=0;
 for(const q of REQUESTS)for(const r of M.design(q).routes)if(r.kind==='wo'){
  seen++;
  const pct=f=>r.rows.filter(f).reduce((a,x)=>a+x.pct,0),ids=r.rows.map(x=>x.id);
  assert.ok(ids.includes('pgpr'),q+' · '+ids.join(' '));
  assert.ok(!ids.includes('gum_arabic'),q+' · '+ids.join(' '));
  assert.ok(pct(x=>x.id==='water')<pct(x=>C.get(x.id).phase==='oil'),q);
 }
 assert.ok(seen>1);
});

test('materials that are easy to forget are named in the steps',()=>{
 each((r,q,ids,all)=>{
  if(ids.has('koh'))assert.match(all,/[Pp]otasyum hidroksit/,q+' · '+r.title);
  if(ids.has('xanthan'))assert.match(all,/[Kk]santan/,q+' · '+r.title);
  if(ids.has('k_sorbate'))assert.match(all,/[Ss]orbat/,q+' · '+r.title);
  if(!ids.has('citric'))assert.doesNotMatch(all,/Sitrik asitle pH 4–4,5/,q+' · '+r.title);
 });
});
