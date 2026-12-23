'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {policy,createBudget}=require('../provider-budget');
test('OpenAI-only mode blocks Gemini even when its key, model and limits remain configured',()=>{
 const env={GEMINI_MODEL:'gemini-test',GEMINI_API_KEY:'fake-gemini-key',CHEMLAB_GEMINI_FREE_MODEL:'gemini-test',CHEMLAB_GEMINI_RPM:'10',CHEMLAB_GEMINI_RPD:'100',CHEMLAB_GEMINI_ENABLED:'false',OPENAI_MODEL:'gpt-test',OPENAI_API_KEY:'fake-openai-key',CHEMLAB_OPENAI_ENABLED:'true'};
 assert.equal(policy('gemini',env).ready,false);
 assert.equal(policy('openai',env).ready,true);
 const budget=createBudget(()=>1000,env);
 assert.equal(budget.check(['gemini'],true).code,409);
 assert.equal(budget.check(['openai','gemini'],true).code,409);
 assert.equal(budget.check(['openai'],true),null);
 delete env.CHEMLAB_GEMINI_ENABLED;
 assert.equal(policy('gemini',env).ready,true);
});
