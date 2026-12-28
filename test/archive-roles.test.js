'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {analyze,propose}=require('../public/archive-roles'),local=require('../public/archive-local');
const vault=require('../public/archive-vault');
const sheet=(title,pct=85,name='SYN A')=>({title,text:'siyah havuc',rows:[['Ad','%'],['Siyah havuç',100-pct],[name,pct],['Toplam',100]]});
const papers=[sheet('A'),sheet('B',81),sheet('C',86),sheet('D',85,'SYN A Toz')];
const add=(pages,log=[],ids=['0.1'],role='carrier')=>propose(analyze(pages,log),log,ids,role,'SYN-TDS-2');
test('role approval belongs to exact occurrences and can be withdrawn without changing weights',()=>{
 const copy=structuredClone(papers);
 const first=analyze(papers);
 assert.deepEqual(first.groups.map(g=>g.pending),[3,1]);assert.equal(first.after,0);
 const log=add(papers,[],['0.1','2.1']);
 const next=analyze(papers,log);
 assert.equal(next.after,2);assert.equal(next.before,0);assert.equal(next.assigned,2);
 assert.equal(next.byId.get('1.1').choice,null);
 const revoked=add(papers,log,['0.1'],null);
 assert.equal(analyze(papers,revoked).after,1);assert.equal(revoked.length,3);
 assert.deepEqual(papers,copy);
});
test('pilot comparison uses local roles while external signals and raw pilot stay untouched',()=>{
 const log=add(papers,[],['0.1','1.1','2.1']);
 const state=analyze(papers,log);
 const pilot=[{name:'Siyah havuç',pct:15},{name:'Su',pct:85}];
 assert.equal(local.comparePages(papers,pilot)[0].roles,0);
 const hit=local.comparePages(papers,pilot,state.profiles)[0];assert.equal(hit.roles,2);
 assert.equal(hit.lines.find(x=>x.name==='SYN A').localRole,'carrier');
 assert.deepEqual(local.signals(papers,'siyah havuç'),[]);
 const onlyCarrier=[{name:'SYN A',pct:85},{name:'Kakao',pct:15}];
 assert.equal(local.comparePages(papers,onlyCarrier,state.profiles).length,0);
});
test('failed balance, missing cache, repeated labels, low mass or single role cannot be promoted',()=>{
 const p=[sheet('A'),sheet('B',50),{...sheet('C'),unverifiedCache:true},sheet('D',50,'Siyah havuç'),sheet('E')];
 p[0].rows[1][1]=1;p[1].rows.splice(2,1,['SYN A',20],['SYN B',30]);
 const a=analyze(p);assert.equal(a.sheets.size,2);
 const log=add(p,add(p,[],['1.1']),['4.1'],'pigment');
 assert.equal(analyze(p,log).after,0);
 assert.throws(()=>add(p,log,['1.0']));assert.throws(()=>add(p,log,['2.1']));
});
test('exact binding checks reject changed scope, unknown role, reordered or stale events',()=>{
 const log=add(papers);
 for(const patch of [{name:'SYN B'},{pct:1},{title:'Z'},{role:'__proto__'},{revision:2},{reference:''},{at:'x'},{command:'x'}])
  assert.throws(()=>analyze(papers,[{...log[0],...patch}]));
 assert.throws(()=>add(papers,[],['0.1','3.1']));
 assert.throws(()=>add(papers,[],['0.1','0.1']));
 assert.throws(()=>add(papers,log));
 assert.throws(()=>add(papers,[],['0.1'],null));
 assert.throws(()=>analyze(papers.slice().reverse(),log));
});
test('private role decisions round-trip through the existing sealed archive only',async()=>{
 const password='synthetic-archive-pass',roleLog=add(papers);
 const sealed=await vault.seal(JSON.stringify({roleLog}),password);
 const bytes=vault.pack(sealed);assert.equal(Buffer.from(bytes).includes('SYN-TDS'),false);
 const restored=JSON.parse(await vault.open(vault.unpack(bytes),password));
 assert.equal(analyze(papers,restored.roleLog).after,1);
});
test('vault comparison rejects a new encryption or changed ciphertext',async()=>{
 const x=await vault.seal('SYN','synthetic-archive-pass'),y=structuredClone(x);
 assert.ok(vault.sameRecord(x,y));assert.ok(vault.sameRecord(undefined,undefined));
 assert.equal(vault.sameRecord(x,undefined),false);
 for(const key of ['iv','salt','ciphertext']){
  const copy=structuredClone(x);copy[key][0]^=1;assert.equal(vault.sameRecord(x,copy),false);
 }
});
