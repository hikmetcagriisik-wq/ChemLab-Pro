'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {prepare,normalizeDosages,normalize,mount}=require('../expert');
const {collectEvidence,epmcRecords}=require('../expert-evidence');
test('minimal application names cover user product families without requiring numeric inputs',()=>{
 for(const [q,term] of [['mor gazlı içecek','carbonated beverage'],['mavi fırıncılık ürünü','bakery'],['sıvı renklendirici','liquid colorant'],['mor toz renklendirici','powder colorant'],['toz çeşni','seasoning'],['sos','sauce'],['parlatıcı','glaze'],['siyah havuç ekstraksiyonu','extraction'],['sprey kurutucu besleme','feed solution']]){
  const b=prepare({question:q});assert.ok(b.terms.includes(term),q);assert.deepEqual(b.known,{});assert.equal(b.basisKg,100);
 }
});
test('follow-up retains only public topics and does not leak private strings',()=>{
 const b=prepare({question:'Neden bu sıcaklık?',followUp:true,priorTerms:['carbonated beverage','purple','PRIVATE COMPANY']});
 assert.ok(b.followUp);assert.ok(b.terms.includes('carbonated beverage'));assert.doesNotMatch(JSON.stringify(b),/PRIVATE/);
});
test('dose uses commercial-preparation mass percent and exact unit conversion',()=>{
 const valid={material:'Pilot preparat',application:'İçecek',lowPct:.01,startPct:.025,highPct:.05};
 assert.equal(normalizeDosages([valid])[0].mgPerKg,250);
 assert.deepEqual(normalizeDosages([{...valid,startPct:.5},{...valid,lowPct:-1},{...valid,startPct:'0.025'}]),[]);
});
test('evidence retrieval falls back and preserves source type/availability and DOI',async()=>{
 const records=epmcRecords({resultList:{result:[{title:'Research',doi:'10.1234/test',pubYear:'2024',abstractText:'<p>Abstract</p>'},{title:'Retracted paper',doi:'10.1234/invalid'}]}});
 assert.equal(records.length,1);
 const b=prepare({question:'mor gazlı içecek PRIVATE'});
 const e=await collectEvidence(b,{searchLiterature:async(q)=>{assert.doesNotMatch(q,/PRIVATE/);throw Error('unavailable')},fallback:async()=>records,searchRegulatory:async()=>[{id:'TR-TGK-ADDITIVES',title:'Rule',url:'https://example.org/legal',liveStatus:'link_only',excerpts:['Do not treat as fetched']}],industry:async()=>[{title:'Vendor',url:'https://example.org/vendor',liveStatus:'fetched',excerpt:'Public claim'}]});
 assert.equal(e.literatureFound,1);assert.equal(e.legalFetched,0);assert.equal(e.industryFetched,1);assert.equal(e.sources[1].excerpt,'');
 const r=normalize({summary:'Pilot',recommendation:'Trial',parameters:[{name:'pH',value:'pilot'}],process:[{step:'Mix'}],quality:[{test:'pH'}],verification:['Test'],sourceNotes:[{id:'L1',note:'Relevant'},{id:'R1',note:'Unfetched legal claim'},{id:'FAKE',note:'Invented'}]},b,e);
 assert.deepEqual(r.sourceNotes,[{id:'L1',note:'Relevant'}]);
});
test('dual provider receives retrieved evidence, Gemini correction is applied without claiming final approval',async()=>{
 let handler;const calls=[];
 const report={summary:'Pilot',recommendation:'Initial',parameters:[{name:'pH',value:'pilot'}],process:[{step:'Mix'}],quality:[{test:'pH'}],verification:['Test'],formulations:[{kind:'colorant_preparation',rows:[{name:'Water',role:'Carrier',pct:100}]}]};
 mount({post(_path,...fns){handler=fns.at(-1)}},{status:()=>({openai:true,gemini:true}),admit:()=>true,reserveProvider:p=>calls.push(p),research:async()=>({sources:[{id:'L1',type:'literature',liveStatus:'retrieved',excerpt:'Paper evidence'}]}),openai:async(_s,input)=>{assert.match(input,/Paper evidence/);return {answer:JSON.stringify(report)}},gemini:async(_s,input)=>{assert.match(input,/Paper evidence/);return {answer:JSON.stringify({verdict:'revise',summary:'Fix',findings:[],corrections:{recommendation:'Revised recommendation'}})}}});
 const out={once(){},status(n){this.code=n;return this},json(v){this.data=v}};
 await handler({body:{question:'mor gazlı içecek',mode:'ensemble'}},out);
 assert.deepEqual(calls,['openai','gemini']);assert.equal(out.data.audit.corrected,true);assert.equal(out.data.report.recommendation,'Revised recommendation');assert.equal(out.data.reviewed,false);
});
