'use strict';
// The source is a frozen, reviewed series of first readings. It never
// substitutes for a new measurement, lot identity or production decision.
(function(root){
 function create({need,text,stamp,exact,seriesKey,measure}){
  const clean=s=>s.trim().normalize().toLocaleUpperCase('tr-TR');
  const scopeKey=x=>JSON.stringify([x.scope,x.kg]);
  const protocol=['scope','kg','candidate','method','test','metric','unit','low','high'];
  const title=x=>text(x.candidate,360)&&text(x.lot,60);
  const name=['v','id','at','owner','reason','action'];
  function merge(a=[],b=[]){
   need([a,b].every(v=>Array.isArray(v)&&v.length<=5000),'Referans defteri sınırı aşıldı.');
   const map=new Map();
   for(const x of [...a,...b]){
    need(x?.v===1&&text(x.id,64)&&stamp(x.at)&&Date.parse(x.at)<=Date.now()&&text(x.owner,48)&&text(x.reason,300),'Referans tarihi, inceleyen rumuzu ve gerekçe gerekli.');
    if(x.action==='adopt'){
     need(exact(x,[...name,'document','level','trials'])&&['lab','plant'].includes(x.level)&&text(x.document,80)&&
      Array.isArray(x.trials)&&x.trials.length>=2&&x.trials.length<=500&&x.trials.every(id=>text(id,64))&&new Set(x.trials).size===x.trials.length,
      'Ayrı numuneler, belge rumuzu ve kaynak türü gerekli.');
    }else need(x.action==='withdraw'&&exact(x,[...name,'source'])&&text(x.source,64),'Geri çekme kaydı geçersiz.');
    if(map.has(x.id))need(JSON.stringify(x)===JSON.stringify(map.get(x.id)),'Referans kimliği çakıştı.');
    map.set(x.id,x);
   }
   need(map.size<=5000,'Referans defteri sınırı aşıldı.');
   return [...map.values()].sort((a,b)=>b.at.localeCompare(a.at)||a.id.localeCompare(b.id));
  }
  function scan(rows,issues,events=[]){
   const journal=merge(events),byId=new Map(rows.map(y=>[y.id,y]));
   const groups=new Map(),links=new Map(),withdrawn=new Map(),blocked=new Set();
   for(const i of issues)if(i.stage!=='reviewed')blocked.add(scopeKey(i.first));
   for(const x of rows){
    if(x.retest||!title(x))continue;
    const key=seriesKey(x);
    if(!groups.has(key))groups.set(key,{first:x,rows:[],reviews:[]});
    groups.get(key).rows.push(x);
   }
   for(const g of groups.values()){
    g.hold=blocked.has(scopeKey(g.first));
    g.eligible=!g.hold&&g.rows.length>=2&&g.rows.length<=500&&g.rows.every(x=>x.state==='inside'&&x.uncertainty>0)&&
     new Set(g.rows.map(x=>clean(x.sample))).size===g.rows.length;
   }
   for(const e of journal){
    need(!byId.has(e.id),'Referans ve ölçüm kimliği çakıştı.');
    if(e.action==='withdraw'){
     need(!withdrawn.has(e.source),'Referans daha önce geri çekilmiş.');
     withdrawn.set(e.source,e);continue;
    }
    const values=e.trials.map(id=>byId.get(id)),first=values[0];
    need(first&&title(first),'Kaynak seri bulunamadı.');
    const key=seriesKey(first),g=groups.get(key);
    need(g&&values.every(y=>y&&!y.retest&&y.at<e.at&&y.state==='inside'&&y.uncertainty>0&&seriesKey(y)===key)&&
     new Set(values.map(y=>clean(y.sample))).size===values.length,'Referansın sürüm, lot, tarih veya ölçümleri uyuşmuyor.');
    const record={event:e,first,values,links:[],low:Math.min(...values.map(y=>y.value-y.uncertainty)),high:Math.max(...values.map(y=>y.value+y.uncertainty))};
    links.set(e.id,record);g.reviews.push(record);
   }
   for(const [id,w] of withdrawn){
    const ref=links.get(id);
    need(ref&&w.at>ref.event.at,'Geri çekilen referans bulunamadı veya tarih hatalı.');
    ref.withdrawal=w;
   }
   for(const g of groups.values()){
    let next;
    for(const r of g.reviews){
     need(!next||r.withdrawal&&r.withdrawal.at<next.event.at,'Çakışan referans kararı var. Önce eskisini geri çekin.');
     r.status=r.withdrawal?'withdrawn':g.hold?'held':g.eligible&&g.rows.length===r.values.length?'active':'changed';
     next=r;
    }
   }
   for(const y of rows){
    if(y.referenceId===undefined)continue;
    const r=links.get(y.referenceId);
    need(r&&y.at>r.event.at&&Date.parse(y.at)<=Date.now()&&(!r.withdrawal||y.at<r.withdrawal.at)&&
     !y.retest&&y.forecastId===undefined&&title(y)&&clean(y.lot)!==clean(r.first.lot)&&
     protocol.every(k=>y[k]===r.first[k])&&r.values.every(x=>clean(x.sample)!==clean(y.sample)),
     'Yeni lot, protokol veya referans zamanı uyuşmuyor.');
    r.links.push(y);
   }
   return {journal,groups:[...groups.values()],reviews:[...links.values()]};
  }
  function compare(ref,y){
   const state=measure(y),u=y.uncertainty;
   if(u===null)return {state,position:'unknown'};
   const low=y.value-u-ref.high,high=y.value+u-ref.low;
   const tol=8*Number.EPSILON*Math.max(1,Math.abs(ref.high),Math.abs(ref.low),Math.abs(y.value),u);
   return {state,low,high,position:low>tol?'above':high< -tol?'below':'overlap'};
  }
  function matches(x,context){
   return !context||x.scope===context.scope&&x.kg===context.kg&&x.candidate===context.candidate;
  }
  function follow(ref,context,input){
   need(ref?.status==='active'&&matches(ref.first,context),'Referans etkin değil veya çalışma değişti.');
   const {scope,kg,candidate,method,test,metric,unit,low,high}=ref.first;
   const {project,revision,mode}=context;
   const {id,at,owner,sample,lot,value,uncertainty}=input;
   need(text(lot,60)&&clean(lot)!==clean(ref.first.lot)&&text(sample,60)&&text(owner,48),'Farklı lot, yeni numune ve ölçen rumuzu gerekli.');
   const x={v:1,id,at,scope,kg,candidate,method,test,metric,unit,low,high,project,revision,mode,owner,sample,lot,value,uncertainty,referenceId:ref.event.id};
   return {...x,state:measure(x)};
  }
  return {merge,scan,compare,matches,follow};
 }
 if(typeof module==='object'&&module.exports)module.exports=create;
 else root.LotReference=create;
})(globalThis);
