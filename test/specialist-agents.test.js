'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {selectRoles,validateReviews,runSpecialists}=require('../expert-specialists');
const {collectConnectors,mcpCall,publicSubject}=require('../expert-connectors');
const brief={terms:['sucrose','caramel','process'],intent:{makeCaramel:true,caramel:'150a',phase:'water'},manufacturingTarget:'colorant',archiveChecks:['private company check not for external research'],question:'secret customer and recipe'};
test('specialists select relevant concrete roles and omit irrelevant process roles',()=>{
 const r=selectRoles(brief);assert.ok(r.includes('chemistry')&&r.includes('quality')&&r.includes('coordinator'));assert.ok(!r.includes('drying')&&!r.includes('emulsion'));
 const e=selectRoles({terms:['extraction','spray drying','emulsion'],intent:{target:'extraction',form:'powder_sd',emulsion:'o_w'}});for(const id of ['extraction','drying','emulsion'])assert.ok(e.includes(id));
});
test('independent panels validate role outputs and source IDs; no fake completed status',async()=>{
 let calls=0;const seen=new Set();const result=await runSpecialists({brief,evidence:{sources:[{id:'L1',excerpt:'public summary',liveStatus:'retrieved'},{id:'L2',excerpt:'bad',citationStatus:'excluded'}]},call:async(system,body)=>{calls++;const d=JSON.parse(body);for(const role of d.roles)seen.add(role.role);return{answer:JSON.stringify({reviews:d.roles.map(x=>({role:x.role,findings:['pilot finding'],tests:['measure'],limitations:'not validated',sourceIds:['L1','L2','FAKE']}))})};}});
 assert.equal(calls,4);assert.equal(result.completed,result.requested);assert.equal(seen.size,result.requested);assert.ok(result.reviews.every(r=>r.sourceIds.join()==='L1'));
 assert.equal(validateReviews('{"reviews":[]}', ['science'],[])[0].status,'incomplete');
});
test('provider returns 429: no additional specialist calls billed',async()=>{let calls=0;const result=await runSpecialists({brief,evidence:{sources:[]},call:async()=>{calls++;throw Object.assign(Error('quota'),{status:429})}});assert.equal(calls,1);assert.equal(result.completed,0)});
test('public connectors retrieve records, audit citation identity and do not transmit private company fields',async()=>{
 const evidence={sources:[{id:'L1',type:'literature',title:'Some paper',url:'https://doi.org/10.1234/a',excerpt:'old evidence',liveStatus:'retrieved'}]};
 const requests=[];const fetchImpl=async(url,opts={})=>{requests.push({url:String(url),body:opts.body||''});if(String(url).includes('scholar-sidekick.com'))return new Response(JSON.stringify({ok:true,entries:[{verdict:'mismatch',retraction:{doi:'10.1234/a',isRetracted:false}}]}));return new Response(JSON.stringify({data:{name:'Sucrose',canonical_url:'https://chemicalcentury.com/articles/sucrose/',short_answer:'public chemical record'}}));};
 const mcp=async(name,tool,args)=>{requests.push({name,body:JSON.stringify(args)});assert.equal(name,'consensus');return {content:[{type:'text',text:JSON.stringify([{title:'Caramel research',doi:'10.1234/b',abstract:'abstract'}])}]}};
 await collectConnectors(brief,evidence,{fetchImpl,mcp,env:{},openResearch:async()=>[]});assert.equal(evidence.sources[0].citationStatus,'excluded');assert.equal(evidence.sources[0].excerpt,'');assert.ok(evidence.sources.some(x=>x.provider==='Consensus'));assert.ok(evidence.sources.some(x=>x.provider==='Chemical Century'));assert.ok(evidence.connectors.some(x=>x.name==='Elicit'&&x.state==='authorization_required'));assert.ok(!JSON.stringify(requests).includes('private company')&&!JSON.stringify(requests).includes('secret customer'));assert.match(publicSubject(brief),/150a/);
});
test('remote MCP sends exactly initialized read-only tool with session and no unknown argument',async()=>{
 const seen=[];const fakeFetch=async(url,options)=>{const r=JSON.parse(options.body);seen.push({r,headers:options.headers});if(r.method==='notifications/initialized')return new Response(null,{status:202});let result=r.method==='initialize'?{protocolVersion:'2025-03-26'}:r.method==='tools/list'?{tools:[{name:'search',inputSchema:{properties:{query:{type:'string'}},required:['query']}}]}:{content:[{type:'text',text:'[]'}]};return new Response(JSON.stringify({jsonrpc:'2.0',id:r.id,result}),{headers:{'mcp-session-id':'test-session','Content-Type':'application/json'}});};
 await mcpCall('consensus','search',{query:'food caramel',privateValue:'discard'},{fetchImpl:fakeFetch});assert.deepEqual(seen.map(x=>x.r.method),['initialize','notifications/initialized','tools/list','tools/call']);assert.deepEqual(seen.at(-1).r.params.arguments,{query:'food caramel'});assert.equal(seen.at(-1).headers['Mcp-Session-Id'],'test-session');await assert.rejects(mcpCall('consensus','delete_collection',{}, {fetchImpl:fakeFetch}));
});
