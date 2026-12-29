'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {collectOpenResearch,publicTopics,crossrefRecords,doajRecords,epmcRows,methodPassages,ccLicense}=require('../expert-open-research');
const {collectConnectors}=require('../expert-connectors');
const b={terms:['caramel','sucrose','process','PRIVATE CUSTOMER'],intent:{makeCaramel:true,caramel:'150a'},question:'secret batch',archiveChecks:['private formula'],known:{batchKg:487.1}};
const doi='10.1234/TEST';
const xml=(license='https://creativecommons.org/licenses/by/4.0/')=>`<article><front><article-meta><permissions><license xlink:href="${license}"><license-p>licence</license-p></license></permissions></article-meta></front><body><sec><title>Materials and methods</title><p>The caramelized sucrose solution was heated at 120 °C for 30 min and stirred during preparation.</p><p>The pH was 4.1 during the caramel color measurement.</p></sec><sec><title>Results</title><p>Colour intensity was determined at 610 nm.</p></sec><sec><title>References</title><p>A different paper heated caramel at 280 °C for 80 min.</p></sec></body></article>`;
const response=x=>new Response(JSON.stringify(x),{headers:{'content-type':'application/json'}});
test('public topic construction excludes customer identifiers, formula, batch and raw question',()=>{
 const t=publicTopics(b);assert.match(t.query,/caramel colour/);assert.match(t.query,/sucrose/);assert.ok(!JSON.stringify(t).includes('PRIVATE')&&!JSON.stringify(t).includes('487.1')&&!JSON.stringify(t).includes('secret'));
 assert.deepEqual(t.chemicalKeys,['sucrose','citric acid','sodium hydroxide']);
 assert.deepEqual(publicTopics({...b,intent:{makeCaramel:true,caramel:'150d'}}).chemicalKeys,['sucrose']);
 assert.equal(publicTopics({terms:['unknown client']}).query,'food colourant food stability');
});
test('bibliographic sources are not full text, DOI is normalized and retractions excluded',()=>{
 const rows=crossrefRecords({message:{items:[{type:'journal-article',title:['Caramel'],DOI:doi,issued:{'date-parts':[[2020]]}},{type:'journal-article',title:['Retracted: caramel'],DOI:'10.1234/retracted'},{type:'posted-content',title:['Preprint caramel'],DOI:'10.1234/preprint'}]}});
 assert.equal(rows.length,1);assert.equal(rows[0].url,'https://doi.org/10.1234/test');assert.equal(rows[0].liveStatus,'link_only');assert.equal(rows[0].excerpt,'');
 assert.equal(doajRecords({results:[{bibjson:{title:'Caramel colour analysis',identifier:[{type:'issn',id:'1234-1234'},{type:'doi',id:doi}],abstract:'A study.'}}]})[0].url,rows[0].url);
 assert.equal(epmcRows({resultList:{result:[{title:'Retraction caramel',doi:'10.1234/foo',pmcid:'PMC123'}]}}).length,0);
});
test('only compatible explicit article licence and numeric methods/results are extracted',()=>{
 const t=publicTopics(b),p=methodPassages(xml(),t);assert.ok(p);assert.match(p.excerpt,/120 °C/);assert.match(p.excerpt,/30 min/);assert.ok(!p.excerpt.includes('280 °C'));assert.equal(p.license,'https://creativecommons.org/licenses/by/4.0/');
 assert.equal(methodPassages(xml('https://creativecommons.org/licenses/by-nc/4.0/'),t),null);
 assert.equal(methodPassages(xml('https://creativecommons.org/licenses/by-nd/4.0/'),t),null);
 assert.equal(ccLicense('<article><body>https://creativecommons.org/licenses/by/4.0/</body></article>'),'');
});
test('all four public providers join evidence; stronger paper preserves old id and metadata never becomes a process source',async()=>{
 const seen=[];const fetchImpl=async(url,o)=>{seen.push(String(url));assert.equal(o.redirect,'error');assert.equal(o.headers.Authorization,undefined);const u=String(url);
 if(u.includes('api.crossref'))return response({message:{items:[{type:'journal-article',title:['Caramel colour study'],DOI:doi,abstract:'Summary'},{type:'journal-article',title:['Caramel manufacturing title only'],DOI:'10.1234/meta'}]}});
 if(u.includes('doaj.org'))return response({results:[{bibjson:{title:'Caramel quality analysis',identifier:[{type:'doi',id:'10.1234/doaj'}],abstract:'Caramel and food quality.'}}]});
 if(u.includes('fullTextXML'))return new Response(xml());
 if(u.includes('europepmc'))return response({resultList:{result:[{title:'Caramel colour study',doi:doi,pmcid:'PMC12345',isOpenAccess:'Y',abstractText:'caramel food',pubYear:'2025'}]}});
 if(u.includes('pubchem'))return response({PropertyTable:{Properties:[{CID:5988,Title:'Sucrose',MolecularFormula:'C12H22O11',MolecularWeight:'342.30',IUPACName:'sucrose'}]}});
 throw Error('unexpected host');
 };
 const e={literatureFound:1,sources:[{id:'L1',type:'literature',url:'https://doi.org/10.1234/TEST',title:'Caramel colour study',liveStatus:'retrieved',excerpt:'Summary'}]};
 await collectOpenResearch(b,e,{fetchImpl});assert.equal(e.sources.filter(x=>/10.1234\/test/i.test(x.url)).length,1);assert.equal(e.sources[0].id,'L1');assert.equal(e.sources[0].liveStatus,'fetched');assert.match(e.sources[0].excerpt,/120 °C/);
 assert.ok(e.sources[0].passages>0);
 const digest=require('../public/expert-panel').buildResearchDigest({evidence:e});
 assert.deepEqual(digest.methods.map(s=>s.id),['L1']);
 const trace=require('../public/claim-trace');
 assert.ok(trace.resolve('L1:1',['L1'],trace.index(e.sources),1000));
 assert.ok(e.sources.some(x=>x.provider==='PubChem'&&x.excerpt.includes('342.3')));assert.ok(e.sources.some(x=>x.provider==='DOAJ'));assert.ok(e.sources.some(x=>x.provider==='Crossref'&&x.liveStatus==='link_only'));
 assert.equal(e.openResearch.filter(x=>x.state==='retrieved').length,5);
 const urls=seen.join(' ');assert.ok(!urls.includes('PRIVATE')&&!urls.includes('secret')&&!urls.includes('487.1'));
});
test('provider failure or ambiguous compound is explicit and not fabricated',async()=>{
 const fake=async(url)=>String(url).includes('pubchem')?response({PropertyTable:{Properties:[{CID:1},{CID:2}]}}):new Response('',{status:429});
 const e={sources:[]};await collectOpenResearch(b,e,{fetchImpl:fake});assert.equal(e.sources.length,0);
 assert.equal(e.openResearch.find(x=>x.name==='Crossref').state,'rate_limited');assert.equal(e.openResearch.find(x=>x.name==='PubChem').state,'empty');
});
test('new literature participates in citation auditing before being passed to expert panels',async()=>{
 const e={sources:[]};let audit=false;
 const fetchImpl=async(url,o)=>{if(String(url).includes('scholar-sidekick')){audit=true;assert.ok(JSON.parse(o.body).claims.some(x=>x.doi==='10.1234/new'));return response({ok:true,entries:[{verdict:'matched',retraction:{doi:'10.1234/new',isRetracted:false}}]})}return response({});};
 await collectConnectors(b,e,{fetchImpl,env:{},mcp:async()=>({}),openResearch:async(_,ev)=>{ev.sources.push({id:'O1',type:'literature',title:'Caramel study',url:'https://doi.org/10.1234/new',liveStatus:'fetched',excerpt:'120 °C'});return [{name:'Crossref',state:'retrieved',records:1}]}});
 assert.ok(audit);assert.equal(e.sources[0].citationStatus,'identity_matched');assert.ok(e.connectors.some(x=>x.name==='Crossref'));
});
