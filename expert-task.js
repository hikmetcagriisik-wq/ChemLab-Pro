'use strict';
// Kept in the authenticated job, never in public health information or logs.
function createTask(invoke,model) {
 const controller=new AbortController(),calls=[],stages=[];
 let blocked,stage='Başlangıç';
 const progress=name=>{
  if(controller.signal.aborted)return;
  if(name!==stage)stages.push({name,at:Date.now()});
  stage=name;
 };
 const check=()=>{
  controller.signal.throwIfAborted();
  if(blocked)throw blocked;
 };
 async function openai(system,body,options={}) {
  check();
  options.signal?.throwIfAborted();
  const row={stage,model:model||null,status:'pending',input:null,output:null,web:null};
  const start=Date.now();
  calls.push(row);
  try {
   const result=await invoke(system,body,{...options,signal:options.signal?
    AbortSignal.any([options.signal,controller.signal]):controller.signal});
   if(result.model)row.model=result.model;
   for(const key of ['input','output','web']){
    const value=result.usage?.[key];
    if(Number.isSafeInteger(value)&&value>=0)row[key]=value;
   }
   check();
   row.status='completed';
   return result;
  }catch(error){
   row.status=controller.signal.aborted?'cancelled':Number.isInteger(error.status)?'http_'+error.status:'failed';
   if(error.status||error.name==='AbortError'||error.name==='TimeoutError'||error instanceof TypeError)blocked=error;
   throw error;
  }finally{row.ms=Date.now()-start}
 }
 return {openai,check,progress,signal:controller.signal,cancel:()=>controller.abort(),
  summary:()=>({stages:stages.slice(),calls:calls.map(x=>({...x})),cost:null})};
}
module.exports={createTask};
