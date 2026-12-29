'use strict';
// Only the server constructs this state. The browser holds the job capability and
// confirms a one-use challenge. It cannot supply a prior prompt, report or step.
const crypto=require('node:crypto');
const copy=value=>JSON.parse(JSON.stringify(value));
const signature=()=>JSON.stringify([3,process.env.RENDER_GIT_COMMIT||'',process.env.OPENAI_MODEL||'',
 process.env.CHEMLAB_FACTORY_RD,process.env.CHEMLAB_SPECIALIST_AGENTS,process.env.CHEMLAB_OPENAI_WEB_RESEARCH]);
const enabled=()=>process.env.CHEMLAB_MULTI_INSTANCE!=='true'&&process.env.CHEMLAB_FACTORY_RD==='true'&&process.env.CHEMLAB_SPECIALIST_AGENTS==='true';
function create(brief,topic=null){
 if(!enabled())return;
 return {signature:signature(),ticket:crypto.randomBytes(16).toString('hex'),brief:copy(brief),
  topic:topic?copy({topic:topic.topic,previous:topic.previous,ideation:topic.ideation}):null,
  panels:[],factory:[]};
}
function offer(job,now=Date.now()){
 const work=job?.continuity;
 if(!enabled()||!work?.ticket||!work.evidence||work.signature!==signature()||
    !Number.isSafeInteger(job.until)||job.until-now<60000||
    ![409,502,504].includes(job.code)||
    !['interrupted','timeout','connection','http_500','http_502','http_503','http_504'].includes(job.data.code))return;
 const calls=job.task?.summary()?.calls||job.data.activity?.calls||[];
 // A completed but invalid response may leave a gap. Never silently repeat that work.
 const panels=work.panels.filter(Boolean).length,steps=work.factory.length;
 const web=process.env.CHEMLAB_OPENAI_WEB_RESEARCH==='true'?1:0;
 if(calls.filter(x=>x.status==='completed').length>web+panels+steps)return;
 if(calls.some(row=>/^http_4/.test(row.status)||row.status==='cancelled')||
    job.data.code==='connection'&&!(work.parallel?calls.some(x=>x.status==='failed'):calls.at(-1)?.status==='failed'))return;
 if(work.panels.length>4)return;
 // Research (including optional web search) is complete. Never repeat it.
 const maxCalls=4-panels+(work.topic?1:work.brief.revision?8:9)-steps;
 if(maxCalls<1||panels>4||steps>9)return;
 return {ticket:work.ticket,until:job.until,panels,steps,maxCalls,
  terms:work.brief.terms||[],targets:work.brief.known||{},
  ...(work.parallel&&panels===1?{retainedPanel:work.panels[0]?'design':'process'}:{}),
  sources:work.evidence.sources.length,stage:work.parallel&&panels<2?'Eşzamanlı teknik inceleme':job.data.stage||job.data.activity?.stages?.at(-1)?.name||job.task?.summary()?.stages.at(-1)?.name||'Teknik inceleme',
  mode:work.topic?(work.topic.ideation?'idea':'consult'):'design'};
}
// Applications write a consumed record before starting a second attempt.
// The original expiry, access identity, technical inputs and prior usage are preserved.
function consume(job){
 const activity=job.task?.summary()||job.data.activity;
 return {work:copy(job.continuity),until:job.until,activity,checkpoint:job.checkpoint||job.data.checkpoint};
}
// Reuse only normalized outputs of a matching step. No raw provider response is cached.
function replay(records=[],persist=()=>{}){
 let index=0;
 return function step(kind,body){
  const key=crypto.createHash('sha256').update(JSON.stringify([kind,body])).digest('hex');
  const position=index++,prior=records[position];
  if(prior){
   if(prior.key!==key)throw Object.assign(Error('checkpoint mismatch'),{status:409});
   return {value:copy(prior.value)};
  }
  return {save(value){
   if(records.length!==position)return; // a malformed earlier answer left a gap
   records.push({key,value:copy(value)});persist();
  }};
 };
}
module.exports={enabled,create,offer,consume,replay,copy};
