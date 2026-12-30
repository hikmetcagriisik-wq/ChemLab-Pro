'use strict';
(function(root){
 const Coach=typeof module==='object'?require('./stage-coach'):root.StageCoach;
 const Trace=typeof module==='object'?require('./claim-trace'):root.ClaimTrace;
 const fail=()=>{throw Error('Öneri, kaynak ve deney bağlantısı doğrulanamadı. Önceki kayıtlar korunuyor.')};
 const need=x=>{if(!x)fail()};
 const keys=(x,list)=>need(x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===list.length&&list.every(k=>Object.hasOwn(x,k)));
 const fields=['scope','candidate','kg','mode','project','revision'];
 const matches=(x,y)=>fields.every(k=>x[k]===y[k]);
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const clean=s=>s.replace(/\s+/g,' ').trim();
 const label=p=>Coach.tasks.find(t=>t.id===p.review.stage).label;
 const describe=a=>['OpenAI önerisi',a.experiment,a.method,a.criterion,a.passage].map(clean).join(' · ');
 const text=(s,n)=>typeof s==='string'&&s.trim()&&s.length<=n&&!/[\u0000-\u001f]/.test(s);
 function publicSource(s){
  // Keep just enough of the returned excerpt for ClaimTrace's 800-character window.
  return {id:s.id,url:s.url,title:clean(String(s.title||s.id)).slice(0,240)||s.id,
   year:Number.isInteger(s.year)?s.year:null,liveStatus:s.liveStatus,excerpt:s.excerpt.trim().slice(0,801)};
 }
 function verify(plan){
  keys(plan,['v','id','position','context','review','advice','sources','passage']);
  const {v,id,position,context,review,advice,sources,passage}=plan;
  need(v===1&&typeof id==='string'&&/^[a-f0-9-]{36}$/.test(id)&&Number.isSafeInteger(position)&&position>=0&&position<100);
  keys(context,fields);
  need(text(context.candidate,360)&&Array.isArray(sources)&&sources.length>0&&sources.length<=3);
  Coach.request(review);need(review.stage!=='law');
  for(const s of sources){
   keys(s,['id','url','title','year','liveStatus','excerpt']);
   need(text(s.title,240)&&text(s.url,2048)&&/^https:\/\/[^\s\\]+$/i.test(s.url)&&
    typeof s.excerpt==='string'&&s.excerpt.length<=801&&(s.year===null||Number.isInteger(s.year)&&s.year>0&&s.year<10000));
   const url=new URL(s.url);
   need(!url.username&&!url.password&&url.protocol==='https:');
  }
  const found=Coach.check(advice,review,sources);
  need(advice.metric!=='other'&&found&&same(passage,found)&&same(advice.sourceIds,sources.map(s=>s.id)));
  return plan;
 }
 function create(context,link,d){
  need(link.kind==='stage'&&d.provider==='openai'&&d.evidence?.specialists?.assessment?.state==='test');
  const {stageAdvice:advice}=d,sources=d.evidence.sources;
  const passage=Coach.check(advice,link.review,sources);
  return verify({v:1,id:crypto.randomUUID(),position:link.position,
   context:Object.fromEntries(fields.map(k=>[k,context[k]])),review:structuredClone(link.review),
   advice:structuredClone(advice),sources:advice.sourceIds.map(id=>publicSource(sources.find(s=>s.id===id))),passage});
 }
 function validate(row){
  const plan=verify(row.stagePlan);
  need(row.metric===plan.advice.metric&&matches(row,plan.context)&&row.test===describe(plan.advice)&&row.retest===undefined&&
   row.referenceId===undefined&&row.investigation===undefined);
 }
 function consistency(rows){
  const plans=new Map();
  for(const x of rows){
   if(x.stagePlan===undefined)continue;
   const p=x.stagePlan,old=plans.get(p.id);
   if(old)need(same(old,p));
   else plans.set(p.id,p);
  }
 }
 // A retest belongs to the original deviation. It cannot inflate the number
 // of first observations or erase an out-of-range reading.
 function results(rows,issues,context,stage){
  const cases=new Map(issues.map(i=>[i.first.id,i])),out=[];
  for(const row of rows){
   const p=row.stagePlan;if(!p)continue;
   if(context&&(!matches(row,context)||p.position!==context.position)||stage&&stage!==p.review.stage)continue;
   const issue=cases.get(row.id);
   out.push({row,plan:p,issue});
  }
  return out;
 }
 const options=new WeakMap(),forms=new WeakMap();
 function choice(select){return options.get(select.selectedOptions[0])}
 function attach(select,plan){
  const ctx=forms.get(select);
  need(ctx&&matches(ctx,plan.context)&&ctx.position===plan.position);
  verify(plan);
  const title=describe(plan.advice);
  let option=Array.from(select.options).find(o=>options.get(o)?.id===plan.id);
  if(!option){
   option=new Option(title,title);options.set(option,plan);select.add(option);
  }
  option.selected=true;
  select.dispatchEvent(new Event('input',{bubbles:true}));
  select.dispatchEvent(new Event('change',{bubbles:true}));
 }
 function capture(select,link,d){
  const context=forms.get(select);need(context);
  attach(select,create(context,link,d));
 }
 function append(parent,tag,text,cls){
  const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;parent.append(n);return n;
 }
 function details(p,title,cls){
  const box=append(p,'details',null,cls);append(box,'summary',title);return box;
 }
 function evidence(parent,p){
  const a=p.advice;
  append(parent,'p',Coach.metrics[a.metric]+' · '+a.answer);
  for(const [name,value] of [['Gerekçe',a.reason],['Risk',a.risk],['Deney',a.experiment],['Önerilen yöntem',a.method],['Önerilen ölçüt',a.criterion]])
   append(parent,'p',name+' · '+value);
  Trace.render(parent,p.passage,a.sourceIds,p.sources,800);
  for(const s of p.sources)if(s.id!==p.passage.id){
   const link=append(parent,'a',s.id+' · '+s.title);
   link.href=s.url;link.rel='noopener noreferrer';link.target='_blank';
  }
  append(parent,'small','Yerel kaynak kopyası. Öneri ve kaynak eşleşmesi, sonucu veya resmî kabulü doğrulamaz.');
 }
 function form(select,context){
  forms.set(select,context);
  const box=details(select.closest('details'),'Seçilen önerinin dayanağı','stageEvidence');
  select.closest('label').after(box);box.hidden=true;
  const content=append(box,'div');
  select.addEventListener('change',()=>{
   content.replaceChildren();const p=choice(select);box.hidden=!p;
   if(p){box.querySelector('summary').textContent=label(p)+' · Önerinin dayanağı';evidence(content,p)}
  });
 }
 const status={inside:'İçinde',outside:'Dışında',unknown:'Belirsizlik eksik',overlap:'Sınırda'};
 const review={awaiting:'İnceleme bekliyor',reviewed:'İncelendi',reopened:'Yeniden açıldı',open:'Açık sapma'};
 const fmt=n=>n.toLocaleString('tr-TR',{maximumSignificantDigits:8});
 const reading=x=>fmt(x.value)+(x.uncertainty===null?'':' ± '+fmt(x.uncertainty))+' '+x.unit;
 function history(host,rows,issues,context,stage,reuse){
  const all=results(rows,issues,context,stage);if(!all.length)return;
  const box=details(host,'Uzman önerilerinin sonuçları · '+all.length,'stageHistory');
  const body=append(box,'div'),filter=append(body,'select');filter.setAttribute('aria-label','Öneri aşaması');
  filter.add(new Option('Tüm aşamalar',''));
  for(const task of Coach.tasks)if(all.some(x=>x.plan.review.stage===task.id))filter.add(new Option(task.label,task.id));
  filter.hidden=!!stage;
  const search=append(body,'input');search.type='search';search.placeholder='Numune, proje veya yöntem';search.setAttribute('aria-label',search.placeholder);
  const summary=append(body,'p');summary.setAttribute('role','status');
  const list=append(body,'div');
  const more=append(body,'button','Daha fazla sonuç','btn');more.type='button';
  function paint(){
   const q=search.value.trim().toLocaleLowerCase('tr');
   const subset=all.filter(({row:x,plan:p})=>(!filter.value||filter.value===p.review.stage)&&
    [x.sample,x.project,x.candidate,x.method,x.lot,x.revision].some(v=>v&&v.toLocaleLowerCase('tr').includes(q)));
   summary.textContent=subset.length+' ilk ölçüm · '+Object.entries(status).map(([k,s])=>s+' '+subset.filter(x=>x.row.state===k).length).join(' · ');
   list.replaceChildren();
   append(list,'small','Her numunenin kendi hedef aralığı esas alınır. Tekrarlar ayrı sayılmaz. Bu sayılar model doğruluğunu ölçmez.');
   let offset=0;
   function next(){
    for(const {row:x,plan:p,issue} of subset.slice(offset,offset+8)){
     const card=details(list,label(p)+' · '+x.sample+' · '+status[x.state],'stageReading');
     append(card,'p',[x.project,x.revision==='local'?'Yerel tasarım':x.revision,x.candidate,fmt(x.kg)+' kg',x.lot,x.method].filter(Boolean).join(' · '));
     append(card,'p','Ölçülen '+reading(x)+' · Hedef '+fmt(x.low)+'–'+fmt(x.high)+' '+x.unit);
     append(card,'small',new Date(x.at).toLocaleString('tr-TR')+' · '+x.owner+(x.forecastId?' · Ölçüm öncesi tahmin var':''));
     if(issue){
      append(card,'p',review[issue.stage]+' · '+(issue.chain.length-1)+' tekrar');
      for(const y of issue.chain.slice(1))append(card,'p',y.sample+' · '+reading(y)+' · '+status[y.state]+' · '+y.retest.change);
     }
     evidence(card,p);
     if(reuse&&x.state==='inside'){
      const b=append(card,'button','Aynı planla yeni numune','btn'),msg=append(card,'p');
      b.type='button';msg.setAttribute('role','status');
      b.onclick=()=>{
       try{reuse(p,x);msg.textContent='Öneri seçildi. Yeni numuneye ait alanları doldurun.'}
       catch(e){msg.textContent=e.message}
      };
     }
    }
    offset+=8;more.hidden=offset>=subset.length;
   }
   more.onclick=next;next();
  }
  filter.onchange=search.oninput=paint;
  box.addEventListener('toggle',()=>{if(box.open&&!list.childElementCount)paint()});
 }
 function repeat(test,plan){
  const article=test.closest('[data-trial]');
  need(article);
  if([...article.querySelectorAll('input,textarea')].some(el=>!el.closest('.stageHistory')&&el.value.trim()))
   throw Error('Önce açık ölçümü tamamlayın veya boş bir deney kartı açın.');
  attach(test,plan);
  test.focus();test.scrollIntoView({block:'center'});
 }
 const api={repeat,create,verify,validate,consistency,results,describe,capture,choice,form,history,evidence};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.StageMemory=api;
})(globalThis);
