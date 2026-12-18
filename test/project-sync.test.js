'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const fs=require('node:fs/promises');
const os=require('node:os');
const path=require('node:path');
const express=require('express');
const {syncRouter,vaultSettings}=require('../project-sync');
const {append,encrypt,decrypt,canExtend}=require('../public/projects');
const {reconcile}=require('../public/project-sync');
const id=crypto.randomUUID(), pass='synthetic-passphrase';
const start=append(null,{type:'brief',title:'Synthetic',data:{brief:'SYNTHETIC_DATA'}},id);
const sample={type:'sample',code:'N1',briefId:id,lot:'L1',test:'pilot',acceptance:'test',owner:'QC',due:'2027-01-10'};
const project=append(start,sample,'sample');
const record={type:'observation',sampleId:'sample',method:'Synthetic',result:'one',date:'2026-12-01',owner:'QC'};
const a=append(project,record,'a');
const b=append(project,{...record,result:'two'},'b');
test('parallel observations converge by ID and preserve each original history',()=>{
  const plan=reconcile(a,b);
  assert.equal(plan.added,1);assert.equal(plan.sent,1);
  assert.ok(canExtend(a,plan.pull));assert.ok(canExtend(b,plan.push));
  assert.deepEqual(plan.pull.events.map(e=>e.id),[id,'sample','a','b']);
  assert.deepEqual(plan.push.events.map(e=>e.id),[id,'sample','b','a']);
  assert.deepEqual(reconcile(plan.pull,plan.push),{pull:null,push:null,added:0,sent:0});
  assert.equal(reconcile(a,null).sent,3);
  assert.equal(reconcile(null,a).added,3);
  assert.equal(reconcile(project,a).sent,0);
});
test('divergent briefs, duplicate samples, changed IDs and competing CAPA actions fail closed',()=>{
  assert.throws(()=>reconcile(a,append(project,{...record,result:'edited'},'a')),/kimliğinde/);
  assert.throws(()=>reconcile(a,append(start,sample,'duplicate')),/kullanılmış/);
  const version={type:'brief',data:{product:'v2'}};
  assert.throws(()=>reconcile(append(a,version,'c'),append(b,version,'d')),/talep/);
  const issue=append(a,{type:'issue',sampleId:'sample',kind:'separation',finding:'test',owner:'QC',containment:'test',due:'2027-01-10'},'issue');
  const plan={type:'plan',issueId:'issue',cause:'test',proof:'test',corrective:'test',preventive:'test',owner:'QC',due:'2027-01-10'};
  assert.throws(()=>reconcile(append(issue,plan,'x'),append(issue,plan,'y')),/uygunsuzlukta/);
});
test('server disabled without valid config, authorizes isolated spaces and cannot overwrite a revision',async t=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'chem-sync-'));
  const env={CHEMLAB_SYNC_DIRECTORY:dir};
  assert.equal(vaultSettings(env),null);
  const app=express();app.use('/sync',syncRouter(env));
  const server=app.listen(0,'127.0.0.1');
  await new Promise(resolve=>server.once('listening',resolve));
  t.after(async()=>{server.close();await fs.rm(dir,{recursive:true,force:true})});
  const base='http://127.0.0.1:'+server.address().port+'/sync/';
  const secret=()=>crypto.randomBytes(32).toString('hex');
  const [writer,reader,other]=[secret(),secret(),secret()];
  const access=(key,space,mode)=>({sha256:crypto.createHash('sha256').update(key).digest('hex'),space,mode});
  const permissions=[access(writer,'alpha','write'),access(reader,'alpha','read'),access(other,'beta','write')];
  const get=(token=writer,suffix=id,known='')=>fetch(base+suffix,{headers:{Authorization:'Bearer '+token,'X-Known-Revision':known}});
  const send=(data,n,key=writer)=>fetch(base+id,{method:'POST',headers:{Authorization:'Bearer '+key,
    'Content-Type':'application/octet-stream','X-Base-Revision':String(n)},body:data});
  assert.equal((await get()).status,503);
  env.CHEMLAB_SYNC_ACCOUNTS=JSON.stringify(permissions);
  assert.equal((await get(secret())).status,401);
  assert.equal((await get(writer,'wrong-id')).status,400);
  assert.equal((await get()).status,404);
  const bytes=await encrypt(a,pass),otherBytes=await encrypt(b,pass);
  assert.equal((await send(bytes,0,reader)).status,403);
  assert.equal((await send(Buffer.from('bad'),0)).status,400);
  assert.equal((await send(bytes,1)).status,409);
  assert.equal((await send(bytes,0)).status,201);
  assert.equal((await get(other)).status,404);
  const file=await get(reader);
  assert.equal(file.headers.get('cache-control'),'no-store');
  assert.equal(file.headers.get('x-project-revision'),'1');
  assert.deepEqual(new Uint8Array(await file.arrayBuffer()),bytes);
  assert.equal((await get(writer,id,'1')).status,204);
  const race=await Promise.all([send(bytes,1),send(otherBytes,1)]);
  assert.deepEqual(race.map(r=>r.status).sort(),[201,409]);
  assert.equal((await get()).headers.get('x-project-revision'),'2');
  const old=await get(reader,id+'?revision=1');
  assert.deepEqual(await decrypt(new Uint8Array(await old.arrayBuffer()),pass),a);
  const location=path.join(dir,'space-alpha',id);
  assert.deepEqual((await fs.readdir(location)).sort(),['1.clp','2.clp']);
  assert.ok(!(await fs.readFile(path.join(location,'1.clp'))).includes('SYNTHETIC_DATA'));
  env.CHEMLAB_SYNC_ACCOUNTS=JSON.stringify([permissions[0],permissions[0]]);
  assert.equal((await get()).status,503);
  env.CHEMLAB_SYNC_ACCOUNTS=JSON.stringify(permissions);
  env.CHEMLAB_SYNC_DIRECTORY=path.resolve(__dirname,'../public');
  assert.equal((await get()).status,503);
});

test('database storage requires dedicated settings and cannot silently select another backend',()=>{
  const env={CHEMLAB_SYNC_ACCOUNTS:JSON.stringify([{space:'qa',mode:'write',sha256:'a'.repeat(64)}]),
    CHEMLAB_SYNC_SUPABASE_SECRET:'sb_secret_'+crypto.randomBytes(24).toString('hex'),
    CHEMLAB_SYNC_SUPABASE_URL:'https://aaaaaaaaaaaaaaaaaaaa.supabase.co'};
  assert.ok(vaultSettings(env).database);
  for(const extra of [{CHEMLAB_SYNC_DIRECTORY:os.tmpdir()},{CHEMLAB_SYNC_SUPABASE_SECRET:''},
    {CHEMLAB_SYNC_SUPABASE_URL:'https://aaaaaaaaaaaaaaaaaaaa.supabase.co.example.invalid'},
    {CHEMLAB_SYNC_SUPABASE_URL:'https://example.invalid',SUPABASE_URL:env.CHEMLAB_SYNC_SUPABASE_URL}]){
    assert.equal(vaultSettings({...env,...extra}),null);
  }
});

test('two devices cannot introduce a cycle or duplicate charge by merging independent records',()=>{
  const base=append(project,{...sample,code:'N2',lot:'L2'},'other');
  const link={type:'consume',inputId:'sample',sampleId:'other',kg:2,date:'2027-01-02',owner:'QC'};
  const local=append(base,link,'local');
  assert.throws(()=>reconcile(local,append(base,link,'remote')),/kayıt var/);
  assert.throws(()=>reconcile(local,append(base,{...link,inputId:'other',sampleId:'sample'},'remote')),/Döngü/);
  const synced=reconcile(local,base);
  assert.equal(synced.push.events.at(-1).inputId,'sample');
});
