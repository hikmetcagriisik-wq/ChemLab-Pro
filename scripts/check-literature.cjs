
'use strict';
// Explicit opt-in. Only the hard-coded public topic goes to the literature service.
const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
async function run(){
  if(!process.argv.includes('--live'))throw Error('Use --live to check external public sources');
  const token=randomUUID();
  process.env.CHEMLAB_ACCESS_TOKEN=token;
  const {app}=require('../server');
  const server=app.listen(0,'127.0.0.1');
  try{
    await new Promise((resolve,reject)=>server.once('listening',resolve).once('error',reject));
    const response=await fetch('http://127.0.0.1:'+server.address().port+'/api/research',{
      method:'POST',redirect:'error',signal:AbortSignal.timeout(16000),
      headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
      body:JSON.stringify({query:'Antosiyanin pH'})
    });
    assert.equal(response.status,200);
    const data=await response.json();
    assert.equal(data.query,'anthocyanin pH');
    assert.equal(data.ok,true);
    const articles=data.sources;
    console.log(JSON.stringify({articles:articles.length,doiFields:articles.filter(s=>s.doi).length,
      officialTextResponses:data.regulatorySources.filter(s=>s.liveStatus==='fetched').length,
      references:data.regulatorySources.length,warning:data.researchWarning}));
    // The endpoint now combines OpenAlex with three other catalogues.
    const bounds={OpenAlex:8,Crossref:10,DOAJ:10,'Europe PMC':12};
    const counts={OpenAlex:0,Crossref:0,DOAJ:0,'Europe PMC':0};
    assert.ok(articles.length>0);
    assert.equal(new Set(articles.map(a=>a.url)).size,articles.length);
    for(const a of articles){
      const source=a.provider||'OpenAlex';
      assert.ok(Object.hasOwn(bounds,source));
      counts[source]++;
      assert.ok(counts[source]<=bounds[source]);
      assert.ok(a.title && /^https:\/\/(doi\.org\/10\.|openalex\.org\/W|europepmc\.org\/articles\/PMC\d+)/i.test(a.url));
      if(source==='OpenAlex')assert.equal(a.isOpenAccess,true);
      else{
        assert.ok(['link_only','retrieved','fetched'].includes(a.liveStatus));
        if(a.liveStatus!=='link_only')assert.ok(a.abstract?.length>0);
        if(a.liveStatus==='fetched')assert.equal(source,'Europe PMC');
      }
    }
    console.log(JSON.stringify(counts));
  }finally{server.close()}
}
run().catch(e=>{console.error(e.message);process.exitCode=1});
