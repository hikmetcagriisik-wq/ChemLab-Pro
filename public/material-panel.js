'use strict';
/* Ticari girdi ile hedef ürünü yan yana gösterir. Seçimler sabit kodlardır.
   Bu panel model çağırmaz, ölçüm veya doz üretmez, kayıtlı reçeteyi değiştirmez. */
(function(root){
 const engine=()=>root.ChemRD;
 const add=(host,tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;if(tag==='button')n.type='button';host.append(n);return n};
 const number=v=>{const s=String(v??'').trim();return /^\d{1,7}(?:[.,]\d{1,6})?$/.test(s)?Number(s.replace(',','.')):NaN};
 const show=n=>n.toLocaleString('tr-TR',{maximumFractionDigits:6});
 const step='Form değişirse renk gücü, kuru madde, lot, çözünürlük ve uygulama koşulunu yeniden doğrulayın.';

 function weigh(host){
  const box=add(host,'details',null,'rdWeigh');
  add(box,'summary','Küçük numune tartımı · örnek hesap');
  add(box,'p','İki değeri siz girin. Hesap doz önermez ve ölçüm yerine geçmez.');
  const row=add(box,'div',null,'rdWeighRow'),field=(text,label)=>{
   const l=add(row,'label',text),x=add(l,'input');x.type='text';x.inputMode='decimal';x.autocomplete='off';x.maxLength=14;x.setAttribute('aria-label',label);return x;
  };
  const mass=field('Numune kütlesi (g)','Numune kütlesi gram'),share=field('Ticari girdi payı (% k/k)','Ticari girdi payı yüzde kütle');
  const out=add(box,'p',null,'rdWeighOut');out.setAttribute('role','status');
  const draw=()=>{
   out.textContent='';
   if(!mass.value.trim()||!share.value.trim())return;
   const r=engine().pilotMass(number(mass.value),number(share.value));
   if(!r){out.textContent='Pozitif kütle ve 0 ile 100 arasında bir pay girin.';return}
   const small=r.inputG<.1?' 0,1 g altındaki tartımda terazi çözünürlüğünü doğrulayın veya ön seyreltme hazırlayın.':'';
   out.textContent=show(r.inputG)+' g ticari girdi + '+show(r.balanceG)+' g diğer bileşenler = '+show(r.inputG+r.balanceG)+' g. Kütle esaslı örnek. Yoğunluk ölçülmeden hacme çevirmeyin.'+small;
  };
  mass.oninput=share.oninput=draw;
  return {clear(){mass.value=share.value='';draw()},values:()=>[mass.value,share.value],set(a,b){mass.value=a;share.value=b;draw()}};
 }

 // Composer. onChange invalidates earlier previews and pending answers.
 function mount(host,{question,target,onChange=()=>{}}){
  const rd=engine(),box=add(host,'section',null,'rdMaterial');
  box.id='rdMaterial';box.setAttribute('aria-label','Ticari girdi ve hedef ürün');box.hidden=true;
  const grid=add(box,'div',null,'rdMaterialGrid');
  const card=(id,title,options)=>{
   const c=add(grid,'div',null,'rdMaterialCard'),label=add(c,'label',title),select=add(c,'select');
   select.id=id;label.htmlFor=id;select.setAttribute('data-studio-busy','');
   select.add(new Option('Metinden algıla',''));
   for(const [value,text] of options)select.add(new Option(text,value));
   const reading=add(c,'strong',null,'rdMaterialValue');reading.id=id+'Value';select.setAttribute('aria-describedby',reading.id);
   return {select,reading};
  };
  const input=card('rdInputForm','Ticari girdi',Object.entries(rd.materialNames).filter(([id])=>!['extract','concentrate'].includes(id)));
  const output=card('rdOutputForm','Hedef ürün',['liquid','dry_blend','powder_sd'].map(id=>[id,rd.targetForms[id]]));
  const status=add(box,'p',null,'rdMaterialStatus');status.setAttribute('role','status');
  const asks=add(box,'div',null,'rdMaterialAsk');
  const more=add(box,'details',null,'rdMaterialMore'),head=add(more,'summary');
  const list=add(more,'div');
  const balance=weigh(box);
  let last='',bound='',drawn='';
  const value=()=>{
   if(box.hidden)return undefined;
   const m={...(input.select.value?{input:input.select.value}:{}),...(output.select.value?{output:output.select.value}:{})};
   return Object.keys(m).length?m:undefined;
  };
  function sync(){
   const q=question(),kind=target(),base=q.trim()?rd.intent(q,kind):null;
   box.hidden=!base||base.target!=='colorant'||base.makeCaramel===true;
   // A selection belongs to the source it was made for.
   const source=base&&!box.hidden?base.raw:'';
   if(source!==last){input.select.value='';if(!source)output.select.value='';balance.clear();last=source}
   if(box.hidden){asks.replaceChildren();status.textContent='';drawn='';return}
   const i=rd.applyMaterial(base,value()),labels=rd.materialLabels(i),errors=rd.materialErrors(i),stops=rd.materialStops(i),asked=rd.materialQuestions(i);
   const pair=JSON.stringify([labels.input,labels.target]);
   if(pair!==bound){if(bound)balance.clear();bound=pair}
   input.reading.textContent=labels.input;output.reading.textContent=labels.target;
   box.dataset.state=stops.length?'stop':rd.materialContext(i)?'ready':'open';
   status.textContent=errors.length?errors.join(' '):stops.length?'Yanıtlanması gereken bir soru var. Model çağrısı kapalı.':rd.materialContext(i)?'Girdi ve ürün ayrı koşul olarak kullanılır. '+step:'Ticari form belirtilmedi. Sonuçlar form teyidi ister ve kesin doz sayılmaz.';
   asks.replaceChildren();
   for(const x of asked){
    const row=add(asks,'div',null,'rdMaterialQuestion');row.dataset.blocking=String(x.blocking);
    add(row,'p',x.text);
    if(x.options.length){
     const group=add(row,'div',null,'rdMaterialOptions');
     for(const o of x.options){
      const b=add(group,'button',o.label,'btn');b.setAttribute('data-studio-busy','');
      b.onclick=()=>{(o.field==='input'?input:output).select.value=o.id;changed();(o.field==='input'?input:output).select.focus()};
     }
    }
   }
   const key=JSON.stringify([rd.materialContext(i),stops,i.exclude,i.phase,i.color,i.app]);
   if(key!==drawn){drawn=key;list.replaceChildren();more.open=false}
   const plan=stops.length?null:rd.materialPlan(i);more.hidden=!plan;
   head.textContent='Eleme gerekçeleri ve sonraki deney';
   if(plan&&more.open&&!list.childElementCount)fill(list,rd.localReport(i),plan);
   more.ontoggle=()=>{if(more.open&&!list.childElementCount)fill(list,rd.localReport(rd.applyMaterial(rd.intent(question(),target()),value())),plan)};
  }
  function changed(){balance.clear();sync();onChange()}
  input.select.onchange=output.select.onchange=changed;
  sync();
  return {box,value,sync,reset(){input.select.value=output.select.value='';balance.clear();for(const x of box.querySelectorAll('details'))x.open=false;last='';sync()}};
 }
 function fill(host,d,plan=d.report.materialPlan){
  const out=d.report.materialExcluded||[],kept=d.report.formulations||[];
  add(host,'p',kept.length?kept.length+' yerel aday istenen ticari formla eşleşti.':'İstenen eşleşme için doğrulanmış yerel oran yok. Başka formun dozu kullanılmadı.');
  if(out.length){
   add(host,'strong','Elenen adaylar');
   const ul=add(host,'ul');
   for(const x of out)add(ul,'li',x.title+' · '+x.reason);
  }
  if(plan)steps(host,plan);
 }
 function steps(host,plan){
  add(host,'strong','Sonraki deney');
  const dl=add(host,'dl');
  for(const [k,label] of [['experiment','Deney'],['measure','Ölçüm'],['stop','Durdurma'],['note','Dikkat']]){add(dl,'dt',label);add(dl,'dd',plan[k])}
 }

 // The same pair in every project stage. Nothing is claimed for older records.
 function heading(host,d,{details=false}={}){
  const i=d?.brief?.intent;
  if(!i||i.target!=='colorant'||i.makeCaramel)return null;
  const rd=engine(),labels=rd.materialLabels(i);
  if(!labels.known)return null;
  const box=add(host,'section',null,'rdMaterialLine');box.setAttribute('aria-label','Ticari girdi ve hedef ürün');
  for(const [label,text] of [['Ticari girdi',labels.input],['Hedef ürün',labels.target]]){const item=add(box,'div');add(item,'small',label);add(item,'strong',text)}
  if(details&&rd.materialPlan(i)&&!(d.report?.formulations||[]).length){
   const more=add(host,'section',null,'rdMaterialMore rdMaterialCardBox'),stops=rd.materialStops(i);
   if(stops.length){for(const x of stops)add(more,'p',x);return box}
   fill(more,{report:{...d.report,materialExcluded:d.report.materialExcluded||[]}},rd.materialPlan(i));
  }
  return box;
 }
 const lines=d=>{
  const i=d?.brief?.intent;
  if(!i||i.target!=='colorant')return [];
  const x=engine().materialLabels(i);
  return x.known?['Ticari girdi · '+x.input,'Hedef ürün · '+x.target]:[];
 };
 const api={mount,heading,lines,number};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.MaterialPanel=api;
})(globalThis);
