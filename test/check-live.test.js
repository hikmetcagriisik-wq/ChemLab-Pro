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
test('the guide names this release and every scenario is in its contents',()=>{
 const {readFileSync}=require('node:fs'),page=readFileSync(require('node:path').join(__dirname,'../public/kilavuz.html'),'utf8'),cache=readFileSync(require('node:path').join(__dirname,'../public/sw.js'),'utf8');
 assert.equal(/Sürüm (\d+)/.exec(page)[1],/shell-v(\d+)/.exec(cache)[1]);
 const ids=[...page.matchAll(/<article class="sc[^"]*" id="(s\d+)"/g)].map(x=>x[1]);assert.equal(ids.length,22);assert.match(page,/yirmi iki iş/);for(const id of ids)assert.ok(page.includes('href="#'+id+'"'),id);
});
