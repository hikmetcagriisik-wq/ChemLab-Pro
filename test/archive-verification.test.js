
'use strict';
process.env.SUPABASE_URL='https://aaaaaaaaaaaaaaaaaaaa.supabase.co';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const {randomUUID}=require('node:crypto');
const {matchKey,loadVerification}=require('../archive-verification');
function fixture(t){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'verification-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const file=path.join(dir,'list.json');
  const salt=randomUUID();
  const pages=[5,11,19].map(v=>({source_workbook:'Private\\Set\\Sample.xlsx',sheet_name:'Güneş'+v,
    rows:[['Sample','black carrot'],['Ingredient','%'],['Black carrot',v],['Water',100-v],['Total',100]]}));
  const matches=pages.map(page=>matchKey(salt,page));
  fs.writeFileSync(file,JSON.stringify({version:2,salt,matches}));
  return {file,pages};
}
test('source gate binds workbook, NFC sheet, column and value type to a complete page',t=>{
  const {file,pages}=fixture(t),[first]=pages;
  const gate=loadVerification(file);
  assert.equal(gate.mode,'matched');
  const other={...first,source_workbook:'Set/Sample.xlsx',sheet_name:first.sheet_name.normalize('NFD'),
    rows:[[],...first.rows,[null,'']]};
  const rejected=[{rows_truncated:true},{total_rows:99},{sheet_name:'Other'},{source_workbook:'set/Sample.xlsx'},
    {rows:first.rows.map(row=>({row}))},{rows:first.rows.map(row=>[null,...row])},
    {rows:first.rows.map(row=>row.map(String))},{rows:[...first.rows,[true]]},{rows:Array(121).fill([])}];
  assert.deepEqual(gate.filter([...pages,other,...rejected.map(x=>({...first,...x}))]),[...pages,other]);
});
test('configured missing or malformed catalogue closes search and never disables local tools',async t=>{
  const {file,pages}=fixture(t);
  const legacy=JSON.parse(fs.readFileSync(file));
  fs.writeFileSync(file,JSON.stringify({...legacy,version:1}));
  assert.equal(loadVerification(file).mode,'unavailable');
  fs.writeFileSync(file,'{}');
  for(const invalid of ['',file,file+'-missing',__filename]){
    const gate=loadVerification(invalid);
    assert.equal(gate.mode,'unavailable');
    assert.deepEqual(gate.filter(pages),[]);
  }
  assert.equal(loadVerification().mode,'unchecked');
  const call=await api(t,file,()=>assert.fail('upstream must stay idle'));
  const res=await call();
  assert.equal(res.status,503);
  assert.doesNotMatch(await res.text(),/list\.json|verification-/);
});
async function api(t,file,fetchArchive){
  const old=process.env,local=global.fetch;
  process.env={...old,CHEMLAB_ACCESS_TOKEN:'test-only',CHEMLAB_ARCHIVE_TOKEN:'fake',CHEMLAB_ARCHIVE_VERIFIED_FILE:file};
  const serverPath=require.resolve('../server');
  delete require.cache[serverPath];
  const server=require('../server').app.listen(0,'127.0.0.1');
  t.after(()=>{global.fetch=local;process.env=old;server.close();delete require.cache[serverPath]});
  await new Promise(resolve=>server.once('listening',resolve));
  global.fetch=fetchArchive;
  return (options={})=>local('http://127.0.0.1:'+server.address().port+'/api/archive',{
    method:'POST',headers:{Authorization:'Bearer test-only','Content-Type':'application/json'},
    body:JSON.stringify({query:'siyah havuç',profile:{carrier:4,pigment:3},...options})});
}
test('source filtering precedes summaries, similarity and consent tickets without leaking private keys',async t=>{
  const {file,pages}=fixture(t);
  const call=await api(t,file,async()=>Response.json({results:pages}));
  const full=await (await call()).json();
  assert.equal(full.sourceCheck,'matched');
  assert.equal(full.count,3);
  assert.ok(full.evidence?.ticket);
  assert.doesNotMatch(JSON.stringify(full),/Private|Sample|Güneş|[a-f0-9]{64}/);
  pages[0].rows[0][0]='Changed';
  const partial=await (await call()).json();
  assert.equal(partial.count,2);
  assert.deepEqual(partial.terms,[]);
  assert.equal(partial.similarity,'insufficient');
  assert.equal(partial.evidence,null);
});

test('one capped candidate batch fills gaps without exceeding the requested result limit',async t=>{
  const {file,pages}=fixture(t);
  const calls=[];
  const rejected={...pages[0],rows_truncated:true};
  let list=[...Array(12).fill(rejected),...pages];
  const search=await api(t,file,async(url,opts)=>{
    calls.push(JSON.parse(opts.body));
    return Response.json({results:list});
  });
  const result=await (await search()).json();
  assert.equal(calls.length,1);
  assert.equal(calls[0].limit,15);
  assert.equal(result.count,3);
  assert.ok(result.evidence);
  const narrow=await (await search({limit:2})).json();
  assert.equal(narrow.count,2);
  assert.equal(narrow.evidence,null);
  list.unshift(rejected);
  const capped=await (await search()).json();
  assert.equal(capped.count,2);
  assert.equal(capped.evidence,null);
  assert.equal(calls.length,3);
});
test('status keeps original inventory counts and reports a broken source gate separately',async t=>{
  const {file}=fixture(t);
  const send=await api(t,file+'.missing',async(url,opts)=>{
    assert.deepEqual(JSON.parse(opts.body),{action:'status'});
    return Response.json({workbookCount:4,sheetCount:7});
  });
  const status=await (await send({action:'status'})).json();
  assert.equal(status.sourceCheck,'unavailable');
  assert.equal(status.sheetCount,7);
  assert.equal((await send()).status,503);
});
