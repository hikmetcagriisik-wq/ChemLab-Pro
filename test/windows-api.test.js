'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto'),path=require('node:path');
const {create}=require('../desktop/api-session');
const synthetic=require('../scripts/windows-api-fixture.cjs');
const cfg=()=>({key:'sk-'+crypto.randomBytes(25).toString('hex'),consent:'OPENAI API',model:'gpt-synthetic',limit:5});
test('Windows API setup requires a masked input path and explicit consent, model and finite call count',()=>{
 for(const patch of [{limit:0},{limit:1.2},{limit:'5'},{limit:Infinity},{consent:''},{key:''},{model:'unknown'},{model:'gpt-sk-secret'}])
  assert.throws(()=>create({...cfg(),...patch}));
 const a=create(cfg());
 assert.equal(a.preview({q:'A'},6),false);
 assert.equal(a.preview({q:'A'},5),true);
 assert.equal(a.confirm({q:'B'}),false);
 assert.equal(a.confirm({q:'A'}),false);
 assert.equal(a.preview({q:'A'},5),true);a.consume();assert.equal(a.confirm({q:'A'}),false);
 for(let n=0;n<4;n++)a.consume();
 assert.throws(()=>a.consume());assert.equal(a.view().remaining,0);
 a.close();assert.equal(a.key(),'');
});
test('Windows isolated server verifies cookie, origin, generation and review before any Responses work',async t=>{
 const a=await synthetic(path.resolve(__dirname,'..'),25);
 t.after(a.stop);
 assert.equal(require.cache[require.resolve('../desktop/plan')],undefined);
 const req=(p,options)=>a.request(a.origin+p,options);
 const first=await a.request(a.link,{redirect:'manual'}),cookie=first.headers.get('set-cookie').split(';')[0];
 assert.equal(first.status,303);assert.equal((await a.request(a.link,{redirect:'manual'})).status,403);
 const health=async()=>{const h=await (await req('/api/health',{headers:{cookie}})).json();a.check(JSON.stringify(h));return h};
 const h=await health();
 assert.ok(h.deviceSession&&h.openaiOnly&&h.providers.openai&&h.parallelPanels&&!h.providers.gemini);
 assert.equal(process.env.OPENAI_API_KEY,undefined);assert.equal(h.windowsApi.remaining,25);
 const auth='Bearer desktop-'+h.windowsApi.id;
 const headers={cookie,origin:a.origin,authorization:auth,'content-type':'application/json','X-Expert-Job':'a'.repeat(32)};
 const post=(route,data,patch={})=>req('/api/'+route,{method:'POST',headers:{...headers,...patch},body:JSON.stringify(data)});
 for(const patch of [{origin:'https://example.org'},{origin:''},{authorization:''},{authorization:'Bearer desktop-old'},{cookie:''},{'content-type':'text/plain'}])
  assert.equal((await post('expert/preview',{},patch)).status,403);
 for(const p of ['ai','archive','personal/login','research','gemini/catalog','project-sync/push'])
  assert.equal((await post(p,{})).status,403);
 assert.equal((await req('/api/expert',{method:'DELETE',headers:{...headers,origin:''}})).status,403);
 const body={question:'PRIVATE E150A sıfırdan üret',mode:'openai'};
 assert.equal((await post('expert',body)).status,409);
 const plan=await (await post('expert/preview',body)).json();
 assert.ok(plan.available&&plan.plan.windowsApi.fits);assert.equal(a.calls.length,0);
 assert.equal((await post('expert',{...body,question:'ketçap'})).status,409);
 assert.equal((await post('expert',body)).status,409);
 await post('expert/preview',body);
 async function run(q){
  let res=await post('expert',q);
  for(let i=0;i<60&&res.status===202;i++){
   await res.text();await new Promise(r=>setTimeout(r,40));res=await req('/api/expert/status',{headers});
  }
  const data=await res.json();a.check(JSON.stringify(data));return data;
 }
 const result=await run(body);
 assert.equal(result.factory?.reviewed,5);assert.equal(a.calls.length,7);
 assert.ok(result.report.formulations.every(x=>x.balanced&&x.factoryReview.verdict==='pilot'));
 assert.equal((await run(body)).factory.reviewed,5);assert.equal(a.calls.length,7);
 headers['X-Expert-Job']='b'.repeat(32);
 const idea={mode:'openai',aim:'idea',consult:true,question:'PRIVATE berrak mor içecek pH 3,4'};
 await post('expert/preview',idea);assert.equal((await run(idea)).ideas[0].decision,'test');
 assert.equal(a.calls.length,12);
 headers['X-Expert-Job']='c'.repeat(32);
 a.deny(429);await post('expert/preview',idea);await run(idea);
 assert.equal(a.calls.length,13);assert.deepEqual((await health()).quota.paused,['openai']);
 const after=await (await post('expert/preview',idea)).json();
 assert.equal(after.available,false);assert.equal(after.plan.windowsApi.remaining,12);
 assert.equal(a.calls.length,13);
});

test('desktop mask and spending consent start empty and disabled on Windows',()=>{
 if(process.platform==='win32')assert.equal(require('../desktop/api-dialog').request(true),true);
 const src=require('node:fs').readFileSync(require.resolve('../desktop/api-dialog'),'utf8');
 assert.match(src,/UseSystemPasswordChar=\$true/);
 assert.match(src,/\$start\.Enabled=\$false/);
 assert.ok(!src.includes('process.env.OPENAI_API_KEY'));
});
