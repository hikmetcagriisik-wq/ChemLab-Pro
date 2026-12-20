'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {runDeliberationSmoke}=require('../ai-live-smoke');
test('live deliberation smoke requires token and does not call without one',async()=>{
  assert.deepEqual(await runDeliberationSmoke({port:10000,token:'',fetchImpl:()=>assert.fail('request must not run')}),{ok:false,status:'access_not_configured'});
});
test('live deliberation smoke evaluates actual endpoint without logging payload or token',async()=>{
  const recipe={rows:[{name:'secret-synthetic-name',pct:100}],processSteps:['mix'],qualityChecks:['measure']};
  const data={ok:true,reviewRecipe:recipe,alternatives:[recipe],deliberation:{joint:{recommended:false},rounds:[{}],unresolved:[{}]}};
  const result=await runDeliberationSmoke({port:10000,token:'secret-synthetic-token',fetchImpl:async(url,opts)=>{
    assert.equal(url,'http://127.0.0.1:10000/api/deliberate');assert.equal(opts.redirect,'error');
    assert.equal(opts.headers.Authorization,'Bearer secret-synthetic-token');
    assert.equal(JSON.parse(opts.body).context.parameters.batchKg,1);
    return {ok:true,status:200,json:async()=>data};
  }});
  assert.deepEqual(result,{ok:true,httpStatus:200,approved:false,recipeRows:1,balanced:true,alternatives:1,balancedAlternatives:1,processSteps:1,qualityChecks:1,rounds:1,unresolved:1});
  assert.doesNotMatch(JSON.stringify(result),/secret/);
});
test('live smoke reports only status for a failed upstream request',async()=>{
  assert.deepEqual(await runDeliberationSmoke({port:10000,token:'x',fetchImpl:async()=>({ok:false,status:429,json:()=>assert.fail('must not read failed bodies')})}),{ok:false,httpStatus:429});
});

test('expert smoke requests a minimal extraction brief and logs counts only',async()=>{
 const {runExpertSmoke}=require('../ai-live-smoke');
 const r=await runExpertSmoke({port:10000,token:'secret',fetchImpl:async(url,opts)=>{
  assert.equal(url,'http://127.0.0.1:10000/api/expert');const b=JSON.parse(opts.body);assert.equal(b.mode,'ensemble');assert.ok(!b.known);
  return {ok:true,status:200,json:async()=>({ok:true,brief:{extraction:true,known:{},basisSource:'reference'},report:{parameters:[{}],formulations:[{}],process:[{}],quality:[{}],verification:[{}],alternatives:[{}]},audit:{verdict:'approve'},providers:['openai','gemini'],balanced:true})};
 }});
 assert.equal(r.ok,true);assert.equal(r.knownFields,0);assert.equal(r.modelCount,2);assert.doesNotMatch(JSON.stringify(r),/secret|Black carrot/);
});
