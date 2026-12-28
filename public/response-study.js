(function(root){
 'use strict';
 const need=(ok,msg)=>{if(!ok)throw Error(msg)};
 const equal=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
 const shape=(v,keys)=>need(v&&typeof v==='object'&&!Array.isArray(v)&&equal(Object.keys(v).sort(),keys.split(' ').sort()),'Deney alanları geçersiz.');
 const label=(v,max=64)=>typeof v==='string'&&v.trim()===v&&v.length>0&&v.length<=max&&!/[\u0000-\u001f]/.test(v);
 const date=t=>typeof t==='string'&&Number.isFinite(Date.parse(t))&&new Date(t).toISOString()===t;
 const inRange=(n,min,max)=>Number.isFinite(n)&&n>=min&&n<=max;
 const center=[0,0],corners=[[-1,-1],[-1,1],[1,-1],[1,1]],axes=[[0,-1],[0,1],[-1,0],[1,0]];
 function shuffle(points){
  const copy=points.slice();
  for(let i=copy.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1));
   [copy[i],copy[j]]=[copy[j],copy[i]];
  }
  return copy;
 }
 function create(spec){
  return validate({...spec,id:crypto.randomUUID(),version:1,at:new Date().toISOString(),
   plan:[center,...shuffle(corners),center,...shuffle(axes),center],samples:[]});
 }
 function validate(s){
  shape(s,'id version at scope equipment lot method rpm seconds maxDelta minYield plan samples');
  need(s.version===1&&label(s.id)&&date(s.at)&&label(s.scope,60000),'Seri sürümü veya reçete eksik.');
  need([s.equipment,s.lot,s.method].every(v=>label(v)),'Cihaz, lot ve yöntem kodları gerekli.');
  for(const range of [s.rpm,s.seconds]){
   need(Array.isArray(range)&&range.length===2&&range.every(n=>Number.isInteger(n)&&inRange(n,1,1000000))&&
    range[1]>range[0]&&(range[1]-range[0])%8===0,'Pozitif tam sayı girin. Üst ve alt sınır farkı 8’in katı olmalı.');
  }
  need(inRange(s.maxDelta,0,200)&&inRange(s.minYield,0,100),'ΔE00 üst sınırı 0–200, verim alt sınırı %0–100 olmalı.');
  const p=s.plan;
  const matches=(pts,ref)=>ref.every(t=>pts.some(q=>equal(q,t)));
  need(Array.isArray(p)&&p.length===11&&[0,5,10].every(i=>equal(p[i],center))&&
   matches(p.slice(1,5),corners)&&matches(p.slice(6,10),axes),'Deney sırası doğrulanamadı.');
  need(Array.isArray(s.samples)&&s.samples.length<=12,'Ölçüm listesi geçersiz.');
  const ids=new Set();
  for(const [i,m] of s.samples.entries()){
   shape(m,'at code point delta yield uDelta uYield');
   need(label(m.code)&&!ids.has(m.code.toLocaleUpperCase('tr'))&&date(m.at),'Benzersiz numune kodu ve tarih gerekli.');
   ids.add(m.code.toLocaleUpperCase('tr'));
   need(inRange(m.delta,0,200)&&inRange(m.yield,0,100)&&inRange(m.uDelta,0,200)&&m.uDelta>0&&
    inRange(m.uYield,0,100)&&m.uYield>0,'ΔE00 ve verim aralığını kontrol edin. İki belirsizlik de pozitif olmalı.');
   const target=i<11?p[i]:calculate({...s,samples:s.samples.slice(0,11)}).candidate?.point;
   need(target&&equal(target,m.point),'Numune beklenen deneyle eşleşmiyor.');
  }
  return s;
 }
 function merge(left=[],right=[]){
  const map=new Map();
  for(const list of [left,right]){
   need(Array.isArray(list)&&list.length<=500,'Deney arşivi geçersiz veya 500 seri sınırını aşıyor.');
   for(const s of list){
    validate(s);
    const old=map.get(s.id);
    if(old){
     const n=Math.min(old.samples.length,s.samples.length);
     const prefix=v=>({...v,samples:v.samples.slice(0,n)});
     need(equal(prefix(s),prefix(old)),'Aynı seri için farklı ölçüm veya plan var. Birleştirme durdu.');
     if(old.samples.length>=s.samples.length)continue;
    }
    map.set(s.id,s);
   }
  }
  need(map.size<=500,'En fazla 500 seri saklanabilir.');
  return [...map.values()];
 }
 function settings(s,point){
  return [s.rpm,s.seconds].map(([lo,hi],i)=>lo+(hi-lo)*(point[i]+1)/2);
 }
 const basis=([a,b])=>[1,a,b,a*b,a*a,b*b];
 const sum=xs=>xs.reduce((v,x)=>v+x,0);
 const dot=(x,y)=>sum(x.map((v,i)=>v*y[i]));
 // Invert the fixed 11 by 6 design's Gram matrix with partial pivoting.
 function inverse(matrix){
  const n=matrix.length;
  const rows=matrix.map((row,i)=>row.concat(matrix.map((_,j)=>Number(i===j))));
  for(let i=0;i<n;i++){
   let best=i;
   for(let j=i+1;j<n;j++)if(Math.abs(rows[j][i])>Math.abs(rows[best][i]))best=j;
   [rows[best],rows[i]]=[rows[i],rows[best]];
   const pivot=rows[i][i];
   need(Math.abs(pivot)>1e-10,'Yüzey hesaplanamıyor.');
   rows[i]=rows[i].map(v=>v/pivot);
   for(let j=0;j<n;j++)if(i!==j){
    const scale=rows[j][i];rows[j]=rows[j].map((v,k)=>v-scale*rows[i][k]);
   }
  }
  return rows.map(r=>r.slice(n));
 }
 function fit(samples,key,error){
  const x=samples.map(m=>basis(m.point)),y=samples.map(m=>m[key]);
  const cols=x[0].map((_,j)=>x.map(row=>row[j]));
  const inv=inverse(cols.map(a=>cols.map(b=>dot(a,b))));
  const coef=inv.map(row=>dot(row,cols.map(col=>dot(col,y))));
  const reps=[y[0],y[5],y[10]],mean=sum(reps)/3;
  const pure=sum(reps.map(v=>(v-mean)**2));
  const rss=sum(x.map((r,i)=>(dot(r,coef)-y[i])**2));
  const sd=Math.sqrt(pure/2),lack=Math.sqrt(Math.max(0,rss-pure)/3);
  const maxU=Math.max(...samples.map(m=>m[error]));
  return {coef,sd,lack,weak:lack>2*Math.max(sd,maxU)||sd>2*maxU,predict(point){
   const row=basis(point),v=inv.map(r=>dot(r,row)),w=x.map(r=>dot(r,v));
   return {value:dot(row,coef),margin:sum(w.map((a,i)=>Math.abs(a)*samples[i][error]))+sd+lack,
    leverage:dot(row,v)};
  }};
 }
 function assess(s,m){
  const upper=m.delta+m.uDelta,lower=m.yield-m.uYield;
  const state=upper<=s.maxDelta&&lower>=s.minYield?'inside':
   m.delta-m.uDelta>s.maxDelta||m.yield+m.uYield<s.minYield?'outside':'overlap';
  return {...m,upper,lower,state};
 }
 function pareto(rows){
  const eligible=rows.filter(x=>x.state==='inside');
  return eligible.filter(x=>!eligible.some(y=>y.upper<=x.upper&&y.lower>=x.lower&&(y.upper<x.upper||y.lower>x.lower)));
 }
 function calculate(s){
  const rows=s.samples.map(m=>assess(s,m)),front=pareto(rows);
  if(rows.length<11)return {rows,front,next:s.plan[rows.length]};
  const data=rows.slice(0,11),color=fit(data,'delta','uDelta'),net=fit(data,'yield','uYield');
  const grid=[];
  for(let j=4;j>=-4;j--)for(let i=-4;i<=4;i++){
   const point=[i/4,j/4],a=color.predict(point),b=net.predict(point);
   const physical=inRange(a.value,0,200)&&inRange(b.value,0,100);
   grid.push({...assess(s,{point,delta:a.value,yield:b.value,uDelta:a.margin,uYield:b.margin}),
    measured:data.some(m=>equal(m.point,point)),physical,leverage:a.leverage});
  }
  const weak=color.weak||net.weak;
  const baseline=pareto(data);
  const options=weak?[]:pareto(grid.filter(p=>!p.measured&&p.physical))
   .filter(p=>!baseline.some(m=>m.upper<=p.upper&&m.lower>=p.lower));
  // Equal weights on the two conservative spans. Higher leverage breaks ties.
  function scale(key){
   const values=options.map(p=>p[key]),min=Math.min(...values),span=Math.max(...values)-min;
   return p=>span<1e-9?0:(p[key]-min)/span;
  }
  const d=scale('upper'),y=scale('lower');
  const candidate=options.sort((a,b)=>(d(a)-y(a))-(d(b)-y(b))||b.leverage-a.leverage)[0];
  const check=rows[11];
  const confirmed=check&&check.state==='inside'&&Math.abs(check.delta-candidate.delta)<=check.uDelta+candidate.uDelta&&
   Math.abs(check.yield-candidate.yield)<=check.uYield+candidate.uYield;
  return {rows,front,color,net,grid,weak,candidate,confirmed,next:!check?candidate?.point:undefined};
 }
 const analyze=s=>calculate(validate(s));
 const api={create,validate,merge,settings,analyze};
 if(typeof module==='object'){module.exports=api;return}
 root.ResponseStudy=api;
})(globalThis);
