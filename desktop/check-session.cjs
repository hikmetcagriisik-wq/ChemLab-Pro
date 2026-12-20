'use strict';
const assert=require('node:assert/strict'),{createPlan,stream}=require('./plan');
(async()=>{
 let clock=0,scope='',allowed=true,identity='test1',status=200,refresh=0;
 const request=async(url,opts)=>{
  if(status!==200)return new Response('',{status});
  if(url.endsWith('openid-configuration'))return Response.json({revocation_endpoint:'https://auth.openai.com/synthetic-revoke'});
  if(url.endsWith('/models'))return Response.json({models:allowed?[{slug:'test',visibility:'list'}]:[]});
  if(url.endsWith('/token')){
   if(opts.body.get('grant_type')==='refresh_token')refresh++;
   return Response.json({access_token:'synthetic',refresh_token:'synthetic',id_token:'test',scope,expires_in:80});
  }
  return Response.json({});
 };
 const p=createPlan({hostId:crypto.randomUUID(),redirect:'http://127.0.0.1:10001/auth/callback',enabled:true,request,clock:()=>clock,verifyToken:async()=>identity});
 const login=()=>p.callback({code:'synthetic',client_id:'oaiapp_test',state:new URL(p.start()).searchParams.get('state')});
 await login();assert.ok(p.info().signed&&!p.info().granted);
 scope='resource.invoke chatgpt.tokens.use.direct';await login();assert.ok(p.info().granted);
 clock+=60000;assert.ok(await p.validate('test'));assert.equal(refresh,1);
 allowed=false;assert.equal(await p.validate('test'),false);allowed=true;
 identity='test2';await assert.rejects(login);identity='test1';await login();
 status=401;await assert.rejects(()=>p.validate('test'));assert.ok(!p.info().signed);
 status=200;await login();await p.disconnect();assert.ok(!p.info().granted);
 await assert.rejects(()=>stream(new Response('data: {"type":"response.output_text.delta","delta":"X"}\n')));
 assert.equal((await stream(new Response('data: {"type":"response.output_text.delta","delta":"X"}\ndata: {"type":"response.completed","response":{"status":"completed"}}\n'))).answer,'X');
 console.log('Synthetic session checks passed');
})().catch(err=>{console.error(err);process.exitCode=1});
