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
module.exports={runDeliberationSmoke};
