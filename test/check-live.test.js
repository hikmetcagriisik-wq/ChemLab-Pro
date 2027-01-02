'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
test('canlı sürüm denetimi geçiş sırasındaki tek doğru yanıta kanmaz',async()=>{
 const {judge,read,FILES}=await import('../scripts/check-live.mjs'),now='b'.repeat(40),old='a'.repeat(40),expected=Object.fromEntries(FILES.map(f=>[f,'yeni'])),good={commit:now,files:expected};
 assert.equal(judge([good,good,good],now,expected),null);
 assert.match(judge([good,{commit:old,files:expected}],now,expected),/Canlı sürüm aaaaaaa, beklenen bbbbbbb/);
 assert.match(judge([{commit:now,files:{...expected,'mentor.js':'eski'}}],now,expected),/mentor\.js/);
 assert.match(judge([good,{error:'timeout'}],now,expected),/timeout/);assert.match(judge([],now,expected),/yanıt alınamadı/);
 const r=await read('https://example.test',async u=>u.pathname==='/api/health'?{json:async()=>({gitCommit:now})}:{arrayBuffer:async()=>new TextEncoder().encode(u.pathname)});
 assert.equal(r.commit,now);assert.deepEqual(Object.keys(r.files),FILES);
});
