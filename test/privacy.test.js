'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {publicBrief,archiveSummary,memoizeSearch}=require('../technical-context');

test('summaries suppress rare terms, file names, raw rows, ratios and identifiers',()=>{
  const results=[1,2,3].map(i=>({name:'PRIVATE',rows:[['siyah havuç',98.76,i],['PRIVATE',i===1?'paprika':'MCT']]}));
  assert.deepEqual(archiveSummary({results},'search'),{ok:true,count:3,terms:['black carrot']});
  assert.deepEqual(archiveSummary({rowCount:'PRIVATE',owner:5},'status'),
    {ok:true,workbookCount:null,rowCount:null,sheetCount:null,unreadableCount:null});
  assert.throws(()=>archiveSummary({},'search'));
});

test('context canonicalization drops unknown fields and forged numeric values',()=>{
  const b=publicBrief('PRIVATE mor içecek',{sales:{ph:3.5,product:'PRIVATE',market:'PRIVATE',temp:600},
    food:{family:'PRIVATE',batchKg:'PRIVATE'},archive:[{secret:'PRIVATE'}]});
  assert.deepEqual(b.context,{sales:{ph:3.5}});
  assert.equal(b.question,'beverage, purple');
});

test('technical queries coalesce, expire and recover from errors',async()=>{
  let n=0,now=0;
  const search=memoizeSearch(async s=>{if(++n===1)throw Error();return s},()=>now);
  await assert.rejects(search('PRIVATE paprika'));
  assert.deepEqual(await Promise.all([search('paprika'),search('PRIVATE paprika')]),['paprika','paprika']);
  assert.equal(n,2);
  now+=3600001;
  await search('paprika');
  assert.equal(n,3);
  assert.deepEqual(await search('PRIVATE'),[]);
});

test('HTTP proxy redacts prompt, blocks partial ensemble and pauses after quota',async t=>{
  const real=global.fetch;
  process.env.CHEMLAB_ACCESS_TOKEN='test-only';
  process.env.GEMINI_API_KEY='test-only';
Object.assign(process.env,{GEMINI_MODEL:'gemini-lab-test',CHEMLAB_GEMINI_FREE_MODEL:'gemini-lab-test',OPENAI_MODEL:'gpt-lab-test',CHEMLAB_GEMINI_RPM:'50',CHEMLAB_GEMINI_RPD:'100',CHEMLAB_OPENAI_RPM:'50',CHEMLAB_OPENAI_RPD:'100'});
  delete process.env.OPENAI_API_KEY;
  const {app}=require('../server');
  const server=app.listen(0,'127.0.0.1');
  t.after(()=>{global.fetch=real;server.close()});
  await new Promise(resolve=>server.once('listening',resolve));
  const bodies=[];
  global.fetch=async (url,init)=>{
    if(init.method==='POST')bodies.push(init.body);
    else assert.equal(require('../server').REGULATORY_HTML_SOURCES.some(s=>s.url===url),true);
    return new Response('PRIVATE upstream error',{status:429});
  };
  async function post(strategy){
    const result=await real('http://127.0.0.1:'+server.address().port+'/api/ai',{
      method:'POST',headers:{Authorization:'Bearer test-only','Content-Type':'application/json'},
      body:JSON.stringify({strategy,question:'PRIVATE paprika',context:{sales:{customer:'PRIVATE'}}})});
    assert.doesNotMatch(await result.text(),/PRIVATE/);
    return result.status;
  }
  assert.equal(await post('ensemble'),409);
  assert.equal(await post('gemini'),429);
  assert.equal(await post('gemini'),429);
  assert.equal(bodies.length,1);
  assert.doesNotMatch(bodies[0],/PRIVATE/);
});

test('archive shares only repeated, distinct, technically relevant matches',()=>{
  const {archiveQuery}=require('../technical-context');
  assert.equal(archiveQuery('PRIVATE 42 siyah havuç'),'siyah havuç black carrot');
  assert.equal(archiveQuery('black carrot'),'siyah havuç black carrot');
  assert.equal(archiveQuery('PRIVATE 42'),'');
  const a={rows:[['black carrot','sugar',1]]};
  const b={rows:[['siyah havuç','şeker',2]]};
  const c={rows:[['black carrot','şeker',3]]};
  const unrelated={rows:[['PRIVATE','paprika']]};
  const search=results=>archiveSummary({results},'search','black carrot sugar');
  assert.deepEqual(search([a,a,b,unrelated]),{ok:true,count:2,terms:[],shared:[],multi:false});
  assert.deepEqual(search([a,b,c]).shared,['siyah havuç','şeker']);
  assert.equal(search([a,b,c]).multi,true);
});

test('Research desk topics stay allowlisted, notes do not enter search, links reject executable schemes',async()=>{
  const desk=require('../public/research-desk');
  const {topics}=require('../technical-context');
  const search=memoizeSearch(async key=>key);
  for(const label of [...desk.topics,...desk.subjects]){
    assert.ok(topics(label).length);
    assert.equal(await search('PRIVATE 42 '+label),topics(label).join(' '));
  }
  for(const url of ['data:text/html,example','javascript:alert(1)','https://name@host.test','http://example.org'])assert.equal(desk.safeLink(url),'');
  assert.equal(desk.safeLink('https://doi.org/10.1234/test'),'https://doi.org/10.1234/test');
});


test('archive grade expansion accepts only public bilingual forms and omits conflicting matrix cues',()=>{
  const {archiveQuery}=require('../technical-context');
  assert.equal(archiveQuery('black carrot PRIVATE 13','PRIVATE'),'');
  assert.equal(archiveQuery('PRIVATE','extract'),'');
  assert.equal(archiveQuery('black carrot oleoresin PRIVATE 13','extract powder'),
    'siyah havuç black carrot ekstrakt toz extract powder');
});

