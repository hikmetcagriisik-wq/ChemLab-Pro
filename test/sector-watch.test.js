'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {create,mount,parse,urls,text,link,date,HOSTS}=require('../sector-watch');
const Brief=require('../public/sector-brief');
// Fictional records in the public response formats. No live request is made.
const now=Date.parse('2026-03-10T09:00:00Z');
const bodies={
 fda:{results:[{recall_number:'F-0123-2026',recalling_firm:'Örnek Gıda A',product_description:'Sentetik sos',reason_for_recall:'Undeclared Yellow 5',classification:'Class I',report_date:'20260301'},{recall_number:'bad',product_description:'x',report_date:'20260301'}]},
 fsa:{items:[{'@id':'http://data.food.gov.uk/food-alerts/id/FSA-PRIN-01-2026',title:'Synthetic recall of a colour blend',created:'2026-03-02',alertURL:'https://www.food.gov.uk/news-alerts/alert/fsa-prin-01-2026',problem:[{riskStatement:'Contains undeclared dye.'}]},{'@id':'http://data.food.gov.uk/x',title:'Unrelated toy',created:'2026-03-02',alertURL:'https://www.food.gov.uk/a'}]},
 register:{results:[{title:'Listing of Color Additives; Synthetic',publication_date:'2026-02-20',abstract:'Proposed rule.',html_url:'https://www.federalregister.gov/documents/2026/02/20/x'}]},
 efsa:'<?xml version="1.0"?><rss><channel><item><title><![CDATA[Food colour <b>opinion</b> &amp; data]]></title><link>https://www.efsa.europa.eu/en/news/x</link><pubDate>Mon, 02 Mar 2026 10:00:00 +0100</pubDate><description>Pigment study</description></item></channel></rss>',
 news:{articles:[{url:'https://example.org/a',title:'Synthetic maker launches natural colour range',seendate:'20260305T101500Z',domain:'example.org'},{url:'javascript:alert(1)',title:'bad',seendate:'20260305T101500Z'}]}
};
const sourceOf=url=>Object.keys(HOSTS).find(k=>url.startsWith(HOSTS[k]));
function setup(over={}){
 const calls=[],waits=[];let time=now;
 const fetchImpl=async(url,o)=>{
  assert.equal(o.redirect,'error');assert.equal(o.headers.Authorization,undefined);assert.doesNotMatch(JSON.stringify(o.headers),/@/);
  calls.push(url);const k=sourceOf(url);
  const x=over[k]??bodies[k];
  if(x instanceof Error)throw x;
  if(typeof x==='number')return new Response('',{status:x});
  return new Response(typeof x==='string'?x:JSON.stringify(x));
 };
 const watch=create({fetchImpl,clock:()=>time,wait:async ms=>{waits.push(ms);time+=ms}});
 return {watch,calls,waits,move:ms=>{time+=ms}};
}
const signal=()=>AbortSignal.timeout(5000);
test('a scan sends only fixed constants and approved names, once per source',async()=>{
 const {watch,calls,waits}=setup(),r=await watch.collect({topic:'colour',companies:['Örnek Renk A.Ş','Acme-Colours & Co']},signal());
 assert.equal(calls.length,7);assert.deepEqual(waits,[6000]);
 assert.deepEqual(r.sources.map(s=>[s.source,s.state]),[['fda','ok'],['fsa','ok'],['register','ok'],['efsa','ok'],['news','ok'],['company','ok'],['company','ok']]);
 assert.equal(new Set(calls.map(u=>new URL(u).origin)).size,5);
 const named=calls.filter(u=>decodeURIComponent(u).includes('Acme'));
 assert.deepEqual(named.map(sourceOf).sort(),['fda','news']);
 assert.ok(r.rows.every(x=>x.url.startsWith('https://')));
 assert.ok(!r.rows.some(x=>/toy|bad/.test(x.title)));assert.equal(r.rows.find(x=>x.source==='fda').level,'1');
 assert.equal(r.rows.find(x=>x.source==='efsa').title,'Food colour opinion & data');
 await watch.collect({topic:'colour',companies:['Örnek Renk A.Ş','Acme-Colours & Co']},signal());
 assert.equal(calls.length,7,'short cache');
});
test('free text, operators and extra fields never become a query',async()=>{
 const {watch,calls}=setup();
 for(const companies of [['a" OR "b'],['x'],['A OR B'],['mail@example.org'],['http://example.org'],['123456789'],[''],[null],[' Boşluklu Ad'],Array(7).fill('Acme Renk'),'Acme'])
  await assert.rejects(watch.collect({topic:'colour',companies},signal()),e=>e.status===422);
 await assert.rejects(watch.collect({topic:'benim gizli reçetem'},signal()),e=>e.status===422);
 assert.equal(calls.length,0);
 let handler;const seen=[];mount({post(path,...h){assert.equal(path,'/api/sector');assert.equal(h.length,3);handler=h.at(-1)}},{auth(){},limit(){},watch:{collect:async x=>{seen.push(x);return {rows:[]}}}});
 const send=async body=>{const res={set(){},once(){},code:200,status(c){this.code=c;return this},json(d){this.data=d}};await handler({body},res);return res};
 assert.equal((await send({topic:'colour',question:'PRIVATE'})).code,422);assert.equal(seen.length,0);
 assert.equal((await send({topic:'colour'})).code,200);assert.deepEqual(seen[0],{topic:'colour',companies:[]});
});
test('one failed or malformed source stays visible and is not retried',async()=>{
 const {watch,calls}=setup({fda:500,efsa:'<html>login</html>',news:429,register:Error('network')});
 const r=await watch.collect({topic:'colour',companies:['Acme Renk']},signal());
 assert.deepEqual(Object.fromEntries(r.sources.map(s=>[s.source,s.state])),{fda:'unavailable',fsa:'ok',register:'unavailable',efsa:'unavailable',news:'quota',company:'unavailable'});
 assert.equal(r.sources.find(s=>/GDELT · izlenen/.test(s.label)).state,'quota');
 assert.equal(calls.filter(u=>sourceOf(u)==='news').length,1,'a quota answer pauses the index');
 assert.equal(calls.length,6);assert.equal(r.rows.length,1);
 assert.equal((await setup({fda:404}).watch.collect({topic:'spice'},signal())).sources[0].state,'ok');
 const big=setup({fsa:'"'+'x'.repeat(2000100)+'"'});
 assert.equal((await big.watch.collect({topic:'colour'},signal())).sources[1].state,'unavailable');
});
test('links, dates and text are normalised without trusting the source',()=>{
 for(const v of ['javascript:alert(1)','https://user:pw@example.org/','https://example.org:8443/','ftp://example.org','https://localhost/',null])assert.equal(link(v),'');
 assert.equal(link('http://www.food.gov.uk/a#x','food.gov.uk'),'https://www.food.gov.uk/a');
 assert.equal(link('https://food.gov.uk.example.org/a','food.gov.uk'),'');
 assert.equal(date('20260231',now),'');assert.equal(date('2027-01-01',now),'');assert.equal(date('20260301T000000Z',now),'2026-03-01');assert.equal(date('yakında',now),'');
 assert.equal(text('a&#60;script&#62;b<i>c</i>\u202e',50),'a b c');
 assert.deepEqual(parse.news({articles:'x'},now),[]);assert.deepEqual(parse.fda(null,now),[]);
 for(const t of Brief.topics)for(const u of Object.values(urls(t,now)))assert.equal(new URL(u).protocol,'https:');
});
test('classification and order are explainable and never claim verification',()=>{
 const r=(title,x={})=>({source:'news',title,url:'https://example.org/'+encodeURIComponent(title),date:'2026-03-08',...x});
 for(const [title,kind] of [['Firm acquires spice maker','rival'],['Paprika price rises after poor harvest','supply'],['New product range unveiled','launch'],['Study on anthocyanin stability','science'],['EU regulation on colours','law'],['Important urban garden','other'],['Market lead for plant-based snacks','other'],['Baharatta taklit bulgusu','safety']])
  assert.equal(Brief.kindOf(r(title)),kind,title);
 assert.equal(Brief.kindOf({source:'fda',title:'x'}),'safety');
 const first=Brief.merge(null,[r('Firm acquires spice maker'),r('Study on anthocyanin stability'),{title:'bozuk'}],now);
 assert.equal(first.first,true);assert.equal(first.rows.length,2);assert.equal(Brief.brief(first,{now}).fresh,0);
 const second=Brief.merge(first,[r('Study on anthocyanin stability'),{source:'fda',title:'Recall',url:'https://api.fda.gov/food/enforcement.json?x',date:'2026-03-09',level:'1'}],now+86400000);
 const b=Brief.brief(second,{now,project:'Açık proje · Kalite'});
 assert.equal(b.fresh,1);assert.equal(b.top[0].kind,'safety');assert.equal(b.tasks[0],'Açık proje · Kalite');assert.ok(b.tasks.length<=3);
 assert.equal(second.rows.length,3,'older records stay');
 const file=Brief.toText(Brief.topics[0],{...second,sources:[{label:'openFDA',state:'unavailable',records:0}]},b);
 assert.match(file,/erişilemedi/);assert.match(file,/doğrulanmış bulgu değildir/);
});
test('the daily run is due once per local day and never in the past',()=>{
 assert.equal(Brief.due(null,now),true);assert.equal(Brief.due({at:now},now+60000),false);
 assert.equal(Brief.due({at:now},now+86400000),true);assert.equal(Brief.due({at:now+9e8},now),false);
});
