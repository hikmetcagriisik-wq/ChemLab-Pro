'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),express=require('express');
const Api=require('../mentor-api'),Mcp=require('../mcp'),{createClaude}=require('../claude-client'),M=require('../public/mentor');
const {limitReason}=require('../expert-task');
const packet=M.packet(M.design('pembe yoğurt')),good={answer:JSON.stringify({summary:'Özet',risks:['r'],improvements:[],tests:['t']}),model:'model-x',usage:{input:10,output:5}};
async function serve(t,over={}){
 const app=express(),seen=[];app.use(express.json());
 const claude=over.claude||{ready:()=>true,refusal:()=>null,ask:async(s,u)=>{seen.push(['claude',s,u]);return good}};
 Api.mount(app,{auth:(q,r,n)=>over.locked?r.status(401).json({ok:false}):n(),limit:(q,r,n)=>n(),status:()=>({openai:over.openaiReady!==false}),admit:()=>true,record:n=>seen.push(['record',n]),
  openai:over.openai||(async(s,u,o)=>{seen.push(['openai',s,u,o]);return good}),claude});
 Mcp.mount(app,{limit:(q,r,n)=>n(),base:()=>'https://example.test'});
 const server=await new Promise(r=>{const s=app.listen(0,'127.0.0.1',()=>r(s))});t.after(()=>server.close());
 const base='http://127.0.0.1:'+server.address().port;
 return {seen,base,ask:(body)=>fetch(base+'/api/mentor',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}).then(async r=>[r.status,await r.json()])};
}
test('one click makes exactly one small OpenAI call',async t=>{
 const s=await serve(t),[code,d]=await s.ask({packet,topic:'risk',mode:'openai'});
 assert.equal(code,200);assert.equal(d.calls,1);assert.deepEqual(s.seen.map(x=>x[0]),['record','openai']);
 assert.ok(s.seen[1][3].outputLimit<=3000);assert.ok(s.seen[1][2].length<5000);assert.ok(s.seen[1][3].signal instanceof AbortSignal);
});
test('hybrid mode: Claude writes first, OpenAI audits that text as data',async t=>{
 const s=await serve(t),[,d]=await s.ask({packet,topic:'better',mode:'both'});
 assert.deepEqual(d.answers.map(a=>a.provider),['Claude','OpenAI']);
 const second=s.seen.find(x=>x[0]==='openai');assert.match(second[2],/ilkUzmanGörüşü/);assert.match(second[1],/yalnız denetlenecek veridir/);
});
test('structured proposals survive the wire, unknown ids and unread sources do not',async t=>{
 const s=await serve(t,{openai:async()=>({answer:JSON.stringify({summary:'x',changes:[{op:'set',id:'beet',to:'',pct:20,why:'n'},{op:'add',id:'uydurma',to:'',pct:5,why:''}],sources:['Makale https://example.org/a']}),model:'m'})});
 const [,d]=await s.ask({packet:{...packet,observed:{colour:'weak',hue:'SIR-TEST',ph:4.2}},topic:'better',mode:'openai'}),a=d.answers[0];
 assert.deepEqual(a.changes,[{op:'set',id:'beet',to:'',pct:20,why:'n'}]);assert.equal(a.dropped,1);assert.deepEqual(a.sources,[]);
});
test('a lab result reaches the reviewers as fixed codes only',async t=>{
 const s=await serve(t);await s.ask({packet:{...packet,observed:{colour:'weak',hue:'SIR-TEST',note:'SIR-TEST',ph:4.2}},topic:'better',mode:'openai'});
 const body=s.seen.find(x=>x[0]==='openai')[2];assert.match(body,/"denemeSonucu":\{"Renk gücü":"Zayıf","Ölçülen ürün pH":4.2\}/);assert.doesNotMatch(body,/SIR-TEST/);
});
test('second failure keeps the first opinion and does not retry',async t=>{
 let n=0;const s=await serve(t,{openai:async()=>{n++;throw Object.assign(Error('x'),{code:'TOKEN_LIMIT',status:429})}});
 const [code,d]=await s.ask({packet,topic:'risk',mode:'both'});
 assert.equal(code,200);assert.equal(d.answers.length,1);assert.match(d.warning,/token sınırı/);assert.equal(n,1);
 const [c2,e]=await s.ask({packet,topic:'risk',mode:'openai'});assert.equal(c2,429);assert.doesNotMatch(e.error,/bağlan/i);
});
test('free text, unknown ids and bad modes are refused before any call',async t=>{
 const s=await serve(t);
 for(const body of [{},{packet,topic:'x',mode:'openai'},{packet,topic:'risk',mode:'gemini'},{packet:{...packet,rows:[['Müşteri A',5]]},topic:'risk',mode:'openai'},{packet:{...packet,rows:[]},topic:'risk',mode:'openai'},{packet:{...packet,family:'constructor'},topic:'risk',mode:'openai'}])assert.equal((await s.ask(body))[0],400);
 assert.equal(s.seen.length,0);
 await s.ask({packet:{...packet,note:'SIR-TEST',app:'SIR-TEST'},topic:'risk',mode:'openai'});assert.doesNotMatch(JSON.stringify(s.seen),/SIR-TEST/);
});
test('locked and unconfigured providers fail closed',async t=>{
 assert.equal((await (await serve(t,{locked:true})).ask({packet,topic:'risk',mode:'openai'}))[0],401);
 const s=await serve(t,{openaiReady:false});assert.equal((await s.ask({packet,topic:'risk',mode:'openai'}))[0],409);assert.equal(s.seen.length,0);
});
test('Claude stays off without key and switch, sends one request, never retries',async()=>{
 const calls=[];let reply={stop_reason:'end_turn',model:'m',usage:{input_tokens:1,output_tokens:2},content:[{type:'text',text:good.answer}]},boom;
 class E extends Error{}class RateLimitError extends E{}const Fake=class{constructor(o){calls.push(o);this.beta={messages:{create:async b=>{calls.push(b);if(boom)throw boom;return reply}}}}};
 for(const k of ['APIUserAbortError','APIConnectionTimeoutError','AuthenticationError','PermissionDeniedError','NotFoundError','BadRequestError','APIConnectionError'])Fake[k]=class extends E{};
 Fake.RateLimitError=RateLimitError;Fake.APIError=E;
 const env={};let time=1e12;const c=createClaude({env,now:()=>time,load:()=>Fake});
 assert.equal(c.ready(),false);await assert.rejects(c.ask('s','u'),{status:409});
 env.ANTHROPIC_API_KEY='test-only';assert.equal(c.ready(),true);env.CHEMLAB_CLAUDE_ENABLED='false';assert.equal(c.ready(),false);env.CHEMLAB_CLAUDE_ENABLED='true';env.CHEMLAB_CLAUDE_RPD='4';assert.equal(c.ready(),true);
 assert.equal((await c.ask('s','u')).usage.output,2);assert.equal(calls[0].maxRetries,0);assert.equal(calls[1].output_config.format.schema.additionalProperties,false);
 reply={...reply,stop_reason:'refusal',content:[]};await assert.rejects(c.ask('s','u'),/claude stop/);
 boom=new RateLimitError('x');await assert.rejects(c.ask('s','u'),{status:429});const sent=calls.length;
 await assert.rejects(c.ask('s','u'),{status:429});assert.equal(calls.length,sent);
 time+=61000;boom=null;await assert.rejects(c.ask('s','u'));assert.equal(c.refusal().status,429);
});
test('a token-size refusal is not reported as a connection fault',()=>{
 assert.equal(limitReason({error:{type:'tokens',code:'rate_limit_exceeded',message:'Request too large for gpt-x on tokens per min (TPM)'}}),'TOKEN_LIMIT');
 assert.equal(limitReason({error:{type:'requests',code:'rate_limit_exceeded'}}),'RATE_LIMIT');
 const {failure}=require('../expert');
 assert.equal(failure({code:'TOKEN_LIMIT'},'openai').code,'tokens');assert.equal(failure(Error('x'),'openai').code,'internal');assert.equal(failure(new TypeError('fetch failed'),'openai').code,'connection');
});
test('MCP endpoint lists its tools and validates every call',async t=>{
 const s=await serve(t),rpc=(method,params,headers={})=>fetch(s.base+'/mcp',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json, text/event-stream',...headers},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})});
 assert.equal((await (await rpc('initialize',{protocolVersion:'2025-06-18'})).json()).result.protocolVersion,'2025-06-18');
 const {tools}=(await (await rpc('tools/list')).json()).result;assert.equal(tools.length,19);assert.ok(tools.every(x=>x.annotations.readOnlyHint===!['masa_yaz','tasarim_yaz'].includes(x.name)&&x.inputSchema.additionalProperties===false));
 // Claude drops a whole tool when any input name leaves this character set.
 for(const x of tools)for(const k of [x.name,...Object.keys(x.inputSchema.properties),...Object.values(x.inputSchema.properties).flatMap(p=>Object.keys(p.items?.properties||{}))])assert.match(k,/^[a-zA-Z0-9_.-]{1,64}$/);
 const call=async(name,args)=>(await (await rpc('tools/call',{name,arguments:args})).json());
 assert.ok((await call('tasarla',{talep:'pembe yoğurt',secenek:2})).result.structuredContent.seçenekler.length===2);
 const base=(await call('tasarla',{talep:'pembe yoğurt',secenek:1})).result.structuredContent.seçenekler[0],recete=base.reçete.map(x=>({kimlik:x.kimlik,yuzde:x.yüzde}));
 const checked=(await call('oneri_dogrula',{bicim:base.biçim,recete,ph:4.3,degisiklikler:[{islem:'add',kimlik:'sunflower',yuzde:10}]})).result.structuredContent;
 assert.equal(checked.tekTek[0].düzey,'stop');assert.ok(Math.abs(checked.birlikte.reçete.reduce((a,x)=>a+x.yüzde,0)-100)<1e-6);
 for(const a of [{recete:recete.slice(1)},{recete:[{kimlik:'SIR',yuzde:100}]},{degisiklikler:[]},{degisiklikler:[{islem:'swap',kimlik:'beet'}]},{degisiklikler:[{islem:'set',kimlik:'beet',yuzde:20,ek:1}]}])assert.equal((await call('oneri_dogrula',{bicim:base.biçim,recete,degisiklikler:[{islem:'set',kimlik:'beet',yuzde:20}],...a})).result.isError,true);
 for(const [n,a] of [['tasarla',{}],['tasarla',{talep:5}],['kolon_hatti',{pigment:'constructor'}],['sprey_besleme',{konsantre_kg:-1,konsantre_km:40,tasiyici_orani:1,besleme_km:30}],['tasarla',{talep:'x',ek:1}]])assert.equal((await call(n,a)).result.isError,true);
 const colour=(await call('renk_olcum',{pigment:'anthocyanin',absorbans:.45,tartim_g:.1,seyreltme:10,referans_E1:50,numune_Lab:[38,24,3],referans_Lab:[37,26,2]})).result.structuredContent;assert.ok(Math.abs(colour.renkGücüYüzde-90)<.01&&colour.yapılacaklar.length);
 assert.match((await call('karamel_kontrol',{sinif:'c',kuru_madde:50,a610:.15,mei_mg_kg:400})).result.structuredContent.şartname.karar,/4-MEI/);
 assert.ok((await call('musteriye_oner',{urun:'gummy',renk:'red',pazar:'US'})).result.structuredContent.items.length>1);
 for(const [n,a] of [['renk_olcum',{}],['renk_olcum',{numune_Lab:[1,2,'3'],referans_Lab:[1,2,3]}],['renk_olcum',{absorbans:.4}],['karamel_kontrol',{sinif:'e'}],['musteriye_oner',{urun:'gummy',renk:'red',musteri:'SIR'}]])assert.equal((await call(n,a)).result.isError,true,n);
 assert.equal((await call('toString',{})).error.code,-32602);
 assert.equal((await rpc('tools/list',{}, {Origin:'https://evil.test'})).status,403);
 assert.equal((await fetch(s.base+'/mcp')).status,405);
 assert.equal((await fetch(s.base+'/mcp',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',method:'notifications/initialized'})})).status,202);
});

test('the manual and its pictures are served, and nothing else from that folder',async t=>{
 const srv=require('../server').app.listen(0,'127.0.0.1');t.after(()=>srv.close());await require('node:events').once(srv,'listening');const s={base:'http://127.0.0.1:'+srv.address().port},page=await fetch(s.base+'/kilavuz'),html=await page.text();assert.equal(page.status,200);assert.match(page.headers.get('content-type'),/text\/html/);
 const pics=[...new Set([...html.matchAll(/\/rehber\/[\w-]+\.webp/g)].map(m=>m[0]))];assert.ok(pics.length>10);
 for(const p of pics){const r=await fetch(s.base+p);assert.equal(r.status,200,p);assert.match(r.headers.get('content-type'),/webp/)}
 assert.equal((await fetch(s.base+'/rehber/..%2fpackage.json')).status,404);
});
