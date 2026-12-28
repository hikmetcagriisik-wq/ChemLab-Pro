/* Device-only encrypted archive. No network or plaintext persistence. */
(function(root,factory){
 const api=factory(typeof module==='object'&&module.exports?require('node:crypto').webcrypto:root.crypto);
 if(typeof module==='object'&&module.exports)module.exports=api;else root.ChemArchiveVault=api;
})(globalThis,function(crypto){
 'use strict';
 const maxBytes=20000000,iterations=600000,encoder=new TextEncoder(),decoder=new TextDecoder('utf-8',{fatal:true});
 const aad=encoder.encode('ChemLab private archive v1');
 const checkPassword=p=>{if(typeof p!=='string'||p.length<12||p.length>1024)throw Error('En az 12 karakterli arşiv parolası girin.');};
 const bytes=(v,n)=>v instanceof Uint8Array&&v.byteLength===n;
 async function key(password,salt,usage){
  checkPassword(password);
  const base=await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations},base,{name:'AES-GCM',length:256},false,[usage]);
 }
 async function seal(text,password){
  if(typeof text!=='string'||text.length>maxBytes)throw Error('Arşiv 20 MB sınırını aşıyor.');
  const data=encoder.encode(text);
  if(data.byteLength>maxBytes||!data.byteLength)throw Error('Arşiv boyutu desteklenmiyor.');
  const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
  const ciphertext=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad},await key(password,salt,'encrypt'),data));
  return {version:1,salt,iv,ciphertext};
 }
 function validate(record){
  if(record?.version!==1||!bytes(record.salt,16)||!bytes(record.iv,12)||!(record.ciphertext instanceof Uint8Array)||record.ciphertext.byteLength<17||record.ciphertext.byteLength>maxBytes+16)throw Error('Şifreli arşiv biçimi geçersiz.');
 }
 const magic=encoder.encode('CLAV1');
 function pack(record){
  validate(record);
  const data=new Uint8Array(33+record.ciphertext.length);
  data.set(magic);data.set(record.salt,5);data.set(record.iv,21);data.set(record.ciphertext,33);
  return data;
 }
 function unpack(data){
  if(!(data instanceof Uint8Array)||!magic.every((b,i)=>data[i]===b))throw Error('Kasa dosyası tanınmadı.');
  const record={version:1,salt:data.subarray(5,21),iv:data.subarray(21,33),ciphertext:data.subarray(33)};
  validate(record);return record;
 }
 async function open(record,password){
  validate(record);
  checkPassword(password);
  try{return decoder.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:record.iv,additionalData:aad},await key(password,record.salt,'decrypt'),record.ciphertext));}
  catch{throw Error('Parola yanlış veya şifreli arşiv bozuk.');}
 }
 async function storage(mode,action){
  if(!globalThis.indexedDB)throw Error('Tarayıcı cihaz kasasını desteklemiyor.');
  const db=await new Promise((resolve,reject)=>{
   const req=indexedDB.open('chemlab-private-vault',1);
   req.onupgradeneeded=()=>req.result.createObjectStore('encrypted');
   req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
   req.onblocked=()=>reject(Error('Arşiv kasası başka bir sekmede açık.'));
  });
  try{return await new Promise((resolve,reject)=>{
   const tx=db.transaction('encrypted',mode),req=action(tx.objectStore('encrypted'));
   tx.oncomplete=()=>resolve(req.result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('Kasa işlemi iptal edildi.'));
  });}finally{db.close();}
 }
 // Compare and replace in the same IndexedDB transaction. A second tab may
 // have saved a newer archive during password derivation or review.
 function sameRecord(expected,current){
  if(!current||!expected)return current===expected;
  validate(expected);validate(current);
  return ['iv','salt','ciphertext'].every(k=>current[k].length===expected[k].length&&current[k].every((v,i)=>v===expected[k][i]));
 }
 async function replace(expected,next){
  if(next)validate(next);
  let stale=false;
  try{
   await storage('readwrite',s=>{
    const req=s.get('archive');
    req.onsuccess=()=>{
     const current=req.result;
     if(!sameRecord(expected,current)){
      stale=true;s.transaction.abort();return;
     }
     if(next)s.put(next,'archive');else s.delete('archive');
    };
    return req;
   });
  }catch(e){if(stale)throw Error('Kasa başka sekmede değişti. Güncel kasayı açın.');throw e}
 }
 return {maxBytes,seal,open,pack,unpack,replace,sameRecord,read:()=>storage('readonly',s=>s.get('archive')),write:r=>storage('readwrite',s=>s.put(r,'archive')),remove:()=>storage('readwrite',s=>s.delete('archive'))};
});
