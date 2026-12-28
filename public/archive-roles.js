'use strict';
// Decisions belong to the open, private workbook snapshot. Never consume them in provider signals.
(function(root){
 const node=typeof module==='object'&&module.exports;
 const local=node?require('./archive-local'):root.ChemArchiveLocal;
 const roles=node?require('./role-profile'):root.ChemRoles;
 const options=Object.freeze({pigment:'Renklendirici',carrier:'Taşıyıcı',emulsifier:'Emülgatör',stabilizer:'Stabilizatör',
  alkali:'Baz',acid:'Asit',antioxidant:'Antioksidan',preservative:'Koruyucu',sweetener:'Tatlandırma',
  flavour:'Aroma ve lezzet',seasoning:'Çeşni'});
 const need=(x,msg='İşlev kayıtları kaynak sayfayla uyuşmuyor.')=>{if(!x)throw Error(msg)};
 const shape=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join(' ')===keys;
 const clean=v=>typeof v==='string'&&v.trim()===v&&v.length>0&&v.length<=64&&!/[\u0000-\u001f]/.test(v);
 function describe(rows){
  let known=0;
  const masses=new Map();
  for(const row of rows){
   const role=row.choice?.role||row.inferred;
   if(!role)continue;
   known+=row.pct;masses.set(role,(masses.get(role)||0)+row.pct);
  }
  const selected=new Map(rows.map(r=>[r.name,r.choice?.role||r.inferred]));
  const bins=roles.profileWith(rows,name=>selected.get(name));
  return {known,count:masses.size,bins};
 }
 function analyze(pages,log=[]){
  need(Array.isArray(log)&&log.length<=10000,'En çok 10.000 işlev kararı saklanabilir.');
  const byId=new Map(),sheets=new Map(),groups=new Map(),profiles=new WeakMap();
  let before=0,after=0,assigned=0,occurrences=0;
  pages.forEach((p,i)=>{
   const values=local.parse(p.rows,p.truncated||p.unverifiedCache);
   if(!values)return;
   const unique=new Set(values.map(v=>v.name));
   if(unique.size!==values.length)return;
   const rows=values.map((v,j)=>{
    const row={...v,id:i+'.'+j,page:i,title:p.title,inferred:roles.role(v.name),choice:null};
    byId.set(row.id,row);return row;
   });
   sheets.set(i,{rows,original:describe(rows)});
  });
  for(const [index,item] of log.entries()){
   need(shape(item,'at id name pct reference revision role title')&&item.revision===index+1&&typeof item.at==='string'&&
    Number.isFinite(Date.parse(item.at))&&new Date(item.at).toISOString()===item.at);
   const row=byId.get(item.id);
   need(row&&!row.inferred&&row.name===item.name&&row.pct===item.pct&&row.title===item.title);
   if(item.role===null)need(row.choice&&item.reference==='');
   else need(typeof item.role==='string'&&Object.hasOwn(options,item.role)&&clean(item.reference)&&row.choice?.role!==item.role);
   row.choice=item.role?item:null;
  }
  for(const [i,s] of sheets){
   s.current=describe(s.rows);
   if(s.original.bins)before++;
   if(s.current.bins)after++;
   const manual=new Map();
   for(const r of s.rows){
    if(r.inferred)continue;
    occurrences++;
    if(r.choice){manual.set(r.name,r.choice.role);assigned++}
    if(!groups.has(r.name))groups.set(r.name,{name:r.name,rows:[],pending:0,priority:0});
    const g=groups.get(r.name);g.rows.push(r);
    if(!r.choice){g.pending++;if(!s.current.bins)g.priority+=r.pct}
   }
   if(manual.size)profiles.set(pages[i],{manual,bins:s.current.bins});
  }
  return {sheets,byId,profiles,assigned,occurrences,before,after,
   groups:[...groups.values()].sort((a,b)=>b.priority-a.priority||b.pending-a.pending||a.name.localeCompare(b.name,'tr'))};
 }
 function propose(state,log,ids,role,reference,at=new Date().toISOString()){
  need(Array.isArray(ids)&&ids.length&&ids.length<=50&&new Set(ids).size===ids.length,'1–50 ayrı satır seçin.');
  need(role===null||typeof role==='string'&&Object.hasOwn(options,role),'Belgedeki işlevi seçin.');
  need(role===null||clean(reference),'Belge kodu ve sürümü gerekli.');
  const name=state.byId.get(ids[0])?.name;
  const events=ids.map((id,i)=>{
   const row=state.byId.get(id);
   need(row&&row.name===name&&!row.inferred);
   need(role===null?row.choice:role!==row.choice?.role,'Seçilen satırda değişiklik yok.');
   return {revision:log.length+i+1,id,name,pct:row.pct,title:row.title,at,role,reference:role===null?'':reference};
  });
  return log.concat(events);
 }
 const api={analyze,propose,options};
 if(node)module.exports=api;else root.ChemArchiveRoles=api;
})(globalThis);
