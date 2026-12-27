'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const A=require('../public/archive-local'),B=require('../public/archive-workbook'),V=require('../public/archive-vault');
const rows=[['İçerik','%','Maliyet'],['Su',.7,2],['Siyah havuç tozu',.3,7],['Toplam',1,9]];
test('direct inputs must independently balance, unrelated price formulas have no effect',()=>{
 const ok=A.inspect(rows,false,new Set(['3:1','2:2']));
 assert.ok(ok.cachedTotal);assert.ok(ok.profile);
 assert.deepEqual(ok.values.map(r=>r.pct),[70,30]);
 for(const pos of ['0:1','1:0','2:1','3:0'])assert.equal(A.inspect(rows,false,new Set([pos])).reason,'formula');
 assert.equal(A.inspect([...rows,...rows]).reason,'ambiguous');
 assert.equal(A.inspect(rows.slice(0,3)).reason,'total');
 for(const [value,reason] of [[.5,'balance'],[-.2,'cell'],['2g','cell'],[null,'cell'],[0,'short']]){
  const data=structuredClone(rows);data[1][1]=value;assert.equal(A.inspect(data).reason,reason);
 }
 const data=structuredClone(rows);data[1][0]='Sentetik X';assert.equal(A.inspect(data).profile,null);assert.equal(A.parse(data).length,2);
});
test('malformed central directory, empty selections, overlarge input and cancellation stop the scan',async()=>{
 assert.equal(B.crc(Buffer.from('123456789')),0xcbf43926);
 assert.throws(()=>B.directory(new Uint8Array(55),{bytes:300}));
 await assert.rejects(B.scan([{name:'~$test.xlsx'}]),/size/);
 await assert.rejects(B.scan([{name:'test.xlsx',size:129*1024**2}]),/size/);
 const c=new AbortController();c.abort();
 await assert.rejects(B.scan([{name:'test.xlsx',size:2}],{signal:c.signal}),{name:'AbortError'});
});
test('portable vault round trip, authentication, unsupported version and size guards',async()=>{
 const text='SYNTHETIC_TEST_ONLY',password='test-only-password';
 const bytes=V.pack(await V.seal(text,password));
 assert.equal(Buffer.from(bytes).includes(text),false);
 assert.equal(await V.open(V.unpack(bytes),password),text);
 await assert.rejects(V.open(V.unpack(bytes),password+'!'));
 assert.throws(()=>V.unpack(bytes.slice(0,49)));
 assert.throws(()=>V.unpack(new Uint8Array(55)));
 const tampered=bytes.slice();tampered[34]^=1;
 await assert.rejects(V.open(V.unpack(tampered),password));
 bytes[4]=50;assert.throws(()=>V.unpack(bytes));
});
test('device pilots rank complete names above family resemblance without equating forms or counting copies',()=>{
 const sheet=(name,p=30)=>({rows:[['Ad','%'],[name,p],['Water',100-p],['Toplam',100]]});
 const pilot=[{name:'Siyah havuç tozu',pct:28},{name:'Su',pct:72}];
 const near=sheet('Siyah havuç sıvı konsantresi'),same=sheet('Black carrot powder');
 const items=A.comparePages([near,sheet('Paprika'),same,same,{...same,unverifiedCache:true},sheet('Siyah havuç tozu',15)],pilot);
 assert.equal(items.length,3);assert.equal(items[0].full,true);assert.equal(items[0].lines[0].delta,-2);
 assert.equal(items[2].similar,1);assert.equal(items[2].lines[0].delta,null);
 assert.equal(A.comparePages([same],[{name:'Siyah havuç tozu'}])[0].lines[0].delta,null);
 assert.deepEqual(A.comparePages([same],[{name:'Water',pct:100}]),[]);
});
