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

(function(root){
 'use strict';
 if(typeof module==='object')return;
 const {options,propose,analyze}=root.ChemArchiveRoles;
 const fmt=n=>n.toLocaleString('tr-TR',{maximumFractionDigits:4});
 function add(p,tag,t,style){
  const n=document.createElement(tag);if(t!=null)n.textContent=t;if(style)n.className=style;p.append(n);return n;
 }
 function button(p,t,click){
  const n=add(p,'button',t,'btn btn-sm');n.type='button';n.onclick=click;return n;
 }
 function input(p,title){
  const n=add(add(p,'label',title),'input',null,'input');
  n.autocomplete='off';n.spellcheck=false;n.maxLength=64;return n;
 }
 const name=r=>r?.role?options[r.role]:'Atanmamış';
 const status=s=>'%'+fmt(s.known)+' tanınan pay · '+s.count+' işlev · '+(s.bins?'profil var':'profil eksik');
 function mount(host,pages,state,log,save,dirty){
  host.replaceChildren();host.hidden=!pages.length;
  if(!pages.length)return;
  add(host,'summary','Hammadde işlevlerini incele · '+(state.occurrences-state.assigned)+' açık satır');
  const line=add(host,'div',null,'roleStats');
  for(const [value,title] of [[state.sheets.size,'Dengeli tablo¹'],[state.before,'Otomatik profil'],[state.after,'İnceleme sonrası']]){
   const item=add(line,'div');add(item,'strong',value);add(item,'span',title);
  }
  add(host,'p','¹ Tekrarsız satır adları ve doğrulanabilir kaynak gerekli. Profil için en az iki işlev ve kütlece %80 tanınan pay aranır. Sayfa sayısı benzersiz reçete sayısını göstermez.');
  if(dirty)add(host,'p','Değişiklik bellekte. Korumak için şifreli cihaz kasasına kaydedin.', 'roleNotice');
  if(log.length){
   const history=add(host,'details');add(history,'summary','Karar geçmişi · '+log.length);
   const list=add(history,'div');let cursor=log.length;
   const more=button(history,'Önceki kararlar',append);
   function append(){
    const stop=Math.max(0,cursor-15);
    while(cursor>stop){
     const r=log[--cursor];
     add(list,'p','#'+r.revision+' · '+new Date(r.at).toLocaleString('tr-TR')+' · '+r.title+' · '+r.name+' · '+name(r)+(r.reference?' · '+r.reference:' · Karar kaldırıldı'));
    }
    more.hidden=cursor===0;
   }
   append();
  }
  if(!state.groups.length){add(host,'p','İşlev bekleyen uygun satır yok.');return}
  add(host,'p','Yalnız cihazdaki pilot karşılaştırması değişir. Belgedeki ticari formu ve ilgili reçetedeki görevi doğrulayın. Seçimler modele gönderilmez.');
  const search=input(host,'Hammadde filtrele');
  const picker=add(add(host,'label','Hammadde ve açık satır sayısı'),'select',null,'input');
  const editor=add(host,'div');
  function filter(){
   const term=search.value.trim().toLocaleLowerCase('tr');
   picker.replaceChildren();
   state.groups.forEach((g,i)=>{
    if(g.name.toLocaleLowerCase('tr').includes(term))add(picker,'option',g.name+' · '+g.pending+' açık').value=String(i);
   });
   picker.disabled=!picker.options.length;
   paint(0);
  }
  function paint(offset){
   editor.replaceChildren();
   const group=state.groups[picker.value];if(!group)return;
   const rows=group.rows.slice(offset,offset+50);
   const selected=new Set();
   add(editor,'strong','Kaynak seçin · '+(offset+1)+'–'+(offset+rows.length)+' / '+group.rows.length);
   const where=add(editor,'div',null,'roleSources');
   for(const row of rows){
    const label=add(where,'label'),check=add(label,'input');check.type='checkbox';
    check.onchange=()=>{if(check.checked)selected.add(row.id);else selected.delete(row.id);clear()};
    const body=add(label,'span');
    add(body,'strong',row.title);add(body,'span','%'+fmt(row.pct)+' · '+name(row.choice));
    add(body,'span',status(state.sheets.get(row.page).current));
   }
   if(offset)button(editor,'Önceki 50',()=>paint(offset-50));
   if(group.rows.length>offset+50)button(editor,'Sonraki 50',()=>paint(offset+50));
   const role=add(add(editor,'label','Belgedeki işlev'),'select',null,'input');
   add(role,'option','İşlev seçin').value='';
   for(const [k,v] of Object.entries(options))add(role,'option',v).value=k;
   if(rows.some(x=>x.choice))add(role,'option','Seçili kararları geri al').value='undo';
   const ref=input(editor,'Belge kodu ve sürümü');
   role.onchange=()=>{ref.disabled=role.value==='undo';clear()};ref.oninput=clear;
   const actions=add(editor,'div');
   button(actions,'Farkları gör',preview);
   const result=add(editor,'div');result.setAttribute('role','status');
   function clear(){result.replaceChildren()}
   function preview(){
    clear();
    try{
     const changes=propose(state,log,[...selected],role.value==='undo'?null:role.value,ref.value.trim());
     const next=analyze(pages,changes);
     add(result,'strong',group.name+' · '+selected.size+' karar');
     for(const id of selected){
      const prior=state.byId.get(id),after=next.byId.get(id);
      add(result,'p',prior.title+' · '+name(prior.choice)+' → '+name(after.choice)+' · '+status(next.sheets.get(prior.page).current));
     }
     add(result,'p','Profil sayısı '+state.after+' → '+next.after+' · Kaynak ve oranlar korunur.');
     button(result,'Seçili satırları onayla',()=>{
      if(!host.contains(result))return;
      try{save(changes,next)}catch(e){result.textContent=e.message}
     });
     button(result,'Vazgeç',clear);
    }catch(e){result.textContent=e.message}
   }
  }
  picker.onchange=()=>paint(0);search.oninput=filter;filter();
 }
 root.ChemArchiveRoles.mount=mount;
})(globalThis);
