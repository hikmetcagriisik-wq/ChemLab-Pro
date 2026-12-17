'use strict';
// Optional standalone test using a disposable in-memory PostgreSQL instance.
// No real Supabase, user credentials or network endpoints are used.
const {PGlite}=require('@electric-sql/pglite');
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const fs=require('node:fs/promises');
const path=require('node:path');
const express=require('express');
const {syncRouter}=require('../project-sync');
const {append,encrypt,decrypt}=require('../public/projects');

async function check(){
  const db=new PGlite();
  const local=global.fetch;
  let server;
  try{
    const sql=await fs.readFile(path.resolve(__dirname,'../supabase/migrations/20261210105300_encrypted_project_snapshots.sql'),'utf8');
    await db.exec('create role anon; create role authenticated; create role service_role bypassrls;');
    await db.exec(sql);
    const single=async(q,args=[])=>Object.values((await db.query(q,args)).rows[0])[0];
    assert.ok(await single("select relrowsecurity from pg_class where oid='chemlab_sync.snapshots'::regclass"));
    for(const role of ['anon','authenticated']){
      assert.equal(await single("select has_schema_privilege($1,'chemlab_sync','USAGE')",[role]),false);
      for(const signature of ['chemlab_read_snapshot(text,uuid,integer,integer)','chemlab_write_snapshot(text,uuid,integer,text)']){
        assert.equal(await single("select has_function_privilege($1,$2,'EXECUTE')",[role,signature]),false);
      }
      await db.exec('set role '+role);
      await assert.rejects(()=>db.query("select public.chemlab_read_snapshot('test',gen_random_uuid(),null,null)"),/permission denied/);
      await db.exec('reset role');
    }
    await db.exec('set role service_role');
    for(const permission of ['UPDATE','DELETE','TRUNCATE']){
      assert.equal(await single("select has_table_privilege('chemlab_sync.snapshots',$1)",[permission]),false);
    }
    const id=crypto.randomUUID(),password='sample-password-123';
    const read=(space,revision=null,known=null)=>single('select public.chemlab_read_snapshot($1,$2,$3,$4)',[space,id,revision,known]);
    const write=(space,n,payload)=>single('select public.chemlab_write_snapshot($1,$2,$3,$4)',[space,id,n,payload]);
    assert.equal((await read('one')).revision,0);
    await assert.rejects(()=>write('one',0,Buffer.from('plain').toString('base64')),/constraint/);
    const input=append(null,{type:'brief',data:{product:'Synthetic'},title:'Synthetic'},id);
    const bytes=await encrypt(input,password);
    const token=crypto.randomBytes(32).toString('hex'),key='sb_secret_'+crypto.randomBytes(24).toString('hex');
    const url='https://aaaaaaaaaaaaaaaaaaaa.supabase.co';
    const app=express();
    app.use('/sync',syncRouter({CHEMLAB_SYNC_SUPABASE_URL:url,CHEMLAB_SYNC_SUPABASE_SECRET:key,
      CHEMLAB_SYNC_ACCOUNTS:JSON.stringify([{space:'one',mode:'write',sha256:crypto.createHash('sha256').update(token).digest('hex')}])}));
    server=app.listen(0,'127.0.0.1');await new Promise(resolve=>server.once('listening',resolve));
    const endpoint='http://127.0.0.1:'+server.address().port+'/sync/'+id;
    const headers={Authorization:'Bearer '+token};
    const put=base=>local(endpoint,{method:'POST',headers:{...headers,'Content-Type':'application/octet-stream',
      'X-Base-Revision':String(base)},body:bytes});
    global.fetch=async(target,opts)=>{
      assert.equal(opts.headers.apikey,key);
      assert.equal(opts.redirect,'error');
      assert.ok(!opts.body.includes('Synthetic'));
      const p=JSON.parse(opts.body);
      assert.equal(p.p_project,id);
      if(target===url+'/rest/v1/rpc/chemlab_read_snapshot')
        return Response.json(await read(p.p_space,p.p_revision,p.p_known));
      assert.equal(target,url+'/rest/v1/rpc/chemlab_write_snapshot');
      return Response.json(await write(p.p_space,p.p_base,p.p_payload));
    };
    assert.equal((await put(0)).status,201);
    assert.equal((await put(0)).status,409);
    assert.equal((await put(3)).status,409);
    assert.equal((await put(1)).status,201);
    assert.equal((await read('two')).revision,0);
    assert.equal((await local(endpoint,{headers:{...headers,'X-Known-Revision':'2'}})).status,204);
    const response=await local(endpoint+'?revision=1',{headers});
    assert.equal(response.status,200);
    assert.deepEqual(await decrypt(new Uint8Array(await response.arrayBuffer()),password),input);
    assert.equal((await local(endpoint+'?revision=3',{headers})).status,404);
    assert.equal(await single('select count(*)::integer from chemlab_sync.snapshots'),2);
    console.log('PGlite PostgreSQL · migration, permissions, RLS, RPC, isolation, append, restore OK. PostgREST transport mocked.');
  }finally{
    global.fetch=local;
    server?.close();
    await db.close();
  }
}
check().catch(e=>{console.error(e.message.slice(0,220));process.exitCode=1});

