const test=require('node:test'),assert=require('node:assert/strict'),vault=require('../public/archive-vault');
test('device archive is round-trippable without keeping plaintext, with randomized records',async()=>{
 const raw=JSON.stringify({workbooks:[{sheets:[{name:'Şeker',rows:[['Su',100]]}]}]}),pass='unique-twelve-character';
 const a=await vault.seal(raw,pass),b=await vault.seal(raw,pass);
 assert.equal(await vault.open(a,pass),raw);
 assert.notDeepEqual(a.salt,b.salt);assert.notDeepEqual(a.iv,b.iv);assert.notDeepEqual(a.ciphertext,b.ciphertext);
 assert.equal(Object.keys(a).sort().join(','),'ciphertext,iv,salt,version');
 assert.equal(Buffer.from(a.ciphertext).includes(Buffer.from('Şeker')),false);
 await assert.rejects(vault.open(a,'incorrect-password'),/Parola yanlış/);
 const altered=structuredClone(a);altered.ciphertext[0]^=1;
 await assert.rejects(vault.open(altered,pass),/Parola yanlış/);
});
test('device vault rejects insufficient passwords, invalid format and oversize input',async()=>{
 await assert.rejects(vault.seal('archive','short'),/12 karakter/);
 await assert.rejects(vault.open({version:2},'valid-length-password'),/geçersiz/);
 await assert.rejects(vault.seal('x'.repeat(vault.maxBytes+1),'valid-length-password'),/20 MB/);
});
