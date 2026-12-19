
'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {createGate}=require('../public/provider-gate');
test('quota response suspends the affected provider and joint requests, without fallback or timers',async()=>{
  let time=1000,calls=0;
  const gate=createGate(()=>time);
  const request=()=>{calls++;return new Response('',{status:429,headers:{'Retry-After':'120'}})};
  assert.equal((await gate.run('gemini',request)).status,429);
  await assert.rejects(gate.run('gemini',request),/120/);
  await assert.rejects(gate.run('ensemble',request),/120/);
  assert.equal(calls,1);
  assert.doesNotThrow(()=>gate.check('openai'));
  assert.throws(()=>gate.check('local'));
  time+=120000;
  await gate.run('ensemble',request);
  assert.equal(calls,2);
  assert.throws(()=>gate.check('openai'));
});
test('concurrent duplicate checks are refused, network errors release the lock and limits expire',async()=>{
  let clock=0;
  const gate=createGate(()=>clock);
  let release;
  const pending=gate.run('ensemble',()=>new Promise((resolve,reject)=>{release=reject}));
  await assert.rejects(gate.run('openai',()=>assert.fail()),/sürüyor/);
  release(Error('offline'));
  await assert.rejects(pending,/offline/);
  gate.observe({gemini:{pausedUntil:20000},openai:{retryAt:30000}});
  assert.throws(()=>gate.check('ensemble'),/30/);
  clock=20000;
  assert.doesNotThrow(()=>gate.check('gemini'));
  assert.throws(()=>gate.check('openai'),/10/);
  clock=30000;
  assert.doesNotThrow(()=>gate.check('ensemble'));
});
