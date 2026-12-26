'use strict';
// Explicit operator-only startup smoke. No secrets or response content are logged.
async function runDeliberationSmoke({port,token,fetchImpl=globalThis.fetch}){
  if(!String(token||'').trim())return {ok:false,status:'access_not_configured'};
  try{
    const response=await fetchImpl('http://127.0.0.1:'+port+'/api/deliberate',{
      method:'POST',redirect:'error',signal:AbortSignal.timeout(155000),
      headers:{'Content-Type':'application/json',Authorization:'Bearer '+String(token).trim()},
      body:JSON.stringify({question:'Berrak asidik içecek için doğal mor renklendirici; siyah havuç antosiyanin; pilot formülasyon, alternatif, proses ve kalite kontrol.',context:{parameters:{ph:3.2,temp:85,color:'mor',phase:'su',form:'sıvı',batchKg:1}}})
    });
    if(!response.ok)return {ok:false,httpStatus:response.status};
    const data=await response.json();
    const recipe=data?.reviewRecipe||data?.productRecipe;
    const rows=Array.isArray(recipe?.rows)?recipe.rows:[];
    const alternatives=Array.isArray(data?.alternatives)?data.alternatives:[];
    const balanced=a=>Array.isArray(a?.rows)&&a.rows.length>0&&a.rows.every(r=>Number.isFinite(r?.pct)&&r.pct>0&&r.pct<=100)&&Math.abs(a.rows.reduce((sum,r)=>sum+r.pct,0)-100)<1e-6;
    const count=a=>Array.isArray(a)?a.length:0;
    const approved=data?.deliberation?.joint?.recommended===true;
    return {ok:data?.ok===true&&rows.length>0&&count(recipe?.processSteps)>0&&count(recipe?.qualityChecks)>0&&alternatives.length>0,
      httpStatus:response.status,approved,
      recipeRows:rows.length,balanced:balanced(recipe),alternatives:alternatives.length,
      balancedAlternatives:alternatives.filter(balanced).length,processSteps:count(recipe?.processSteps),
      qualityChecks:count(recipe?.qualityChecks),rounds:count(data?.deliberation?.rounds),unresolved:count(data?.deliberation?.unresolved)};
  }catch(e){return {ok:false,status:e?.name==='TimeoutError'||e?.name==='AbortError'?'timeout':'request_failed'};}
}
function metrics(d={}){
 const rows=Array.isArray(d.activity?.calls)?d.activity.calls:[];
 const total=k=>rows.length&&rows.every(x=>Number.isSafeInteger(x?.[k])&&x[k]>=0)?rows.reduce((s,x)=>s+x[k],0):null;
 return {calls:rows.length,completed:rows.filter(x=>x.status==='completed').length,
  input:total('input'),output:total('output'),web:total('web'),
  models:[...new Set(rows.map(x=>x.model).filter(x=>/^gpt-[a-z0-9.-]{1,45}$/.test(x)))],
  specialists:d.evidence?.specialists?.completed??null,requested:d.evidence?.specialists?.requested??null};
}
async function runExpertSmoke({port,token,progress=()=>{},question='Black carrot antosiyanin ekstraksiyonu yapmak istiyorum.',mode='ensemble',fetchImpl=globalThis.fetch}){
  if(!String(token||'').trim())return {ok:false,status:'access_not_configured'};
  try{
    const url='http://127.0.0.1:'+port+'/api/expert';
    const headers={'Content-Type':'application/json',Authorization:'Bearer '+String(token).trim()};
    if(mode==='openai')headers['X-Expert-Job']=require('node:crypto').randomBytes(16).toString('hex');
    let response=await fetchImpl(url,{method:'POST',redirect:'error',signal:AbortSignal.timeout(mode==='openai'?25000:250000),headers,body:JSON.stringify({mode,question})});
    // The HTTP client closes an idle response after ~300s. Poll the asynchronous job,
    // exactly as the Studio does; never replay the billable generation request.
    const deadline=Date.now()+2150000;
    let countStarted=-1;
    while(mode==='openai'&&response.status===202&&Date.now()<deadline){
      const current=metrics(await response.json());
      if(current.calls!==countStarted){countStarted=current.calls;progress(current)}
      await require('node:timers/promises').setTimeout(3000);
      response=await fetchImpl(url+'/status',{method:'GET',redirect:'error',signal:AbortSignal.timeout(20000),headers});
    }
    if(response.status===202)return {ok:false,status:'timeout'};
    if(!response.ok){
      const data=await response.json().catch(()=>({}));
      return {ok:false,httpStatus:response.status,reason:/^(http_\d{3}|credit|rate|limit|timeout|cancelled|connection|json|fields|empty)$/.test(data.code)?data.code:'error',...metrics(data)};
    }
    const d=await response.json(),r=d.report||{};
    const recipes=r.formulations||[],rows=recipes.flatMap(x=>x.rows||[]);
    const count=a=>Array.isArray(a)?a.length:0;
    return {...metrics(d),ok:d.ok===true&&count(r.parameters)>0&&count(r.process)>0&&count(r.quality)>0&&count(r.verification)>0,
      httpStatus:response.status,extraction:d.brief?.extraction===true,knownFields:Object.keys(d.brief?.known||{}).length,
      intentPhase:d.brief?.intent?.phase,intentApplication:d.brief?.intent?.app,recipePhases:recipes.map(x=>x.targetPhase||''),phaseChecks:recipes.filter(x=>x.phaseCheck?.ok===true).length,rejectedRecipes:count(r.rejectedFormulations),basisKg:d.brief?.basisKg,manufacturingTarget:d.brief?.manufacturingTarget,preparationCount:recipes.filter(x=>['colorant_preparation','spray_feed'].includes(x.kind)).length,customerRecipeCount:recipes.filter(x=>x.kind==='finished_food').length,completeRecipes:recipes.filter(x=>x.complete).length,ownProcessCount:recipes.filter(x=>x.manufacturingSteps?.length).length,ownQualityCount:recipes.filter(x=>x.quality?.length).length,teachingRows:rows.filter(x=>x.why&&x.effect&&x.substitutes?.length).length,rowCount:rows.length,codedRows:rows.filter(x=>x.identity?.status==='candidate').length,recipeDosages:recipes.filter(x=>x.applicationDose).length,
      referenceBasis:d.brief?.basisSource==='reference',parameters:count(r.parameters),formulations:count(r.formulations),
      balanced:d.balanced===true,processSteps:count(r.process),qualityChecks:count(r.quality),verification:count(r.verification),
      alternatives:count(r.alternatives),application:Boolean(r.application?.name),dosages:count(r.dosages),literature:d.evidence?.literatureFound||0,legalFetched:d.evidence?.legalFetched||0,industryFetched:d.evidence?.industryFetched||0,sourceNotes:count(r.sourceNotes),audit:d.audit?.verdict||null,corrected:!!d.audit?.corrected,modelCount:count(d.providers),...(d.factory?{factory:d.factory,webFound:d.evidence?.webFound||0}: {})};
  }catch(e){return {ok:false,status:e?.name==='TimeoutError'||e?.name==='AbortError'?'timeout':'request_failed'};}
}
module.exports={runDeliberationSmoke,runExpertSmoke};
