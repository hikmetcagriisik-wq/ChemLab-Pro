
'use strict';
(function(root){
  const engineering=typeof module!=='undefined'&&module.exports?require('./engineering'):root.ChemEngineering;
  function applicationCost(unit,application,loss,output){
    if(!application||unit==null||loss==null)return null;
    if(!Number.isFinite(unit)||unit<0||!Number.isFinite(output)||output<=0)
      throw Error('Preparat maliyetini ve kabul edilen çıkışı kontrol edin.');
    const dose=engineering.applicationDose(application.pct,'pct',application.finishedKg);
    if(!dose)throw Error('Uygulama dozu eksik.');
    const kg=dose.finishedKg==null?null:Number(dose.finishedKg);
    const [row]=engineering.evaluateOffers([{id:'batch',dose:Number(dose.pct),unit:'pct',loss}],kg).rows;
    const perKg=unit*(Number(dose.pct)/100)/(1-loss/100);
    const total=kg==null?null:perKg*kg;
    if(!Number.isFinite(perKg)||(kg!=null&&!Number.isFinite(total)))throw Error('Uygulama maliyeti hesap aralığı dışında.');
    return {perKg,total,loss,pct:dose.pct,requiredKg:row.requiredKg,
      shortage:kg==null?null:Math.max(0,row.requiredKg-output)};
  }
  function source(project){
    const snap=project?.source==='rnd'?project.rndSnapshot:null;
    const food=project?.productRecipe;
    if(snap)return {application:snap.application??null,label:snap.pigment,kg:snap.batchKg,rows:snap.rows.map(({name,pct})=>({name,pct})),
      output:null,liquid:['anhydrous','liquid','oil_emulsion','oil_from_water'].includes(snap.mode)};
    if(project?.source==='extraction'||!food?.pilotInput||food.validation?.status!=='balanced_draft'||
      food.productFamily!==project.family)return null;
    const raw=String(food.pilotInput.outputKg??'').trim();
    return {label:food.productName,kg:food.batchKg,rows:food.ingredients.map(({name,percent})=>({name,pct:percent})),
      output:raw?Number(raw.replace(',','.')):null,liquid:food.productFamily==='sauce'};
  }
  function calculate({kg,rows,output,prices,minutes,hourly,extras,target}){
    const positive=n=>Number.isFinite(n)&&n>0;
    const expense=n=>Number.isFinite(n)&&n>=0;
    if(!positive(kg)||kg>50000)throw Error('Giriş partisi eksik veya geçersiz.');
    if(!Array.isArray(rows)||!rows.length||rows.some(r=>!r?.name||!expense(r.pct)||r.pct>100)||
      Math.abs(rows.reduce((s,r)=>s+r.pct,0)-100)>1e-7)throw Error('Dengeli bir giriş reçetesi gerekli.');
    if(!Array.isArray(prices)||prices.length!==rows.length||rows.some((r,i)=>r.pct>0&&!expense(prices[i])))
      throw Error('Her kullanılan bileşenin kg fiyatını girin. Bedelsiz girdiler için 0 yazın.');
    const costs=rows.map((r,i)=>r.pct>0?kg*(r.pct/100)*prices[i]:0);
    const raw=costs.reduce((s,c)=>s+c,0);
    if(!positive(minutes)||!expense(hourly)||!expense(extras))
      throw Error('Süreyi, saatlik bedeli ve ek gideri girin. Ek gider yoksa 0 yazın.');
    const line=minutes/60*hourly;
    const total=raw+line+extras;
    if(!Number.isFinite(total))throw Error('Maliyet hesap aralığı dışında.');
    if(target!=null&&!positive(target))throw Error('Hedef kg maliyeti pozitif olmalı.');
    const required=target==null?null:total/target;
    if(required!=null&&!Number.isFinite(required))throw Error('Hedef hesap aralığı dışında.');
    if(output!=null&&(!positive(output)||output>kg))throw Error('Kabul edilen net çıkış pozitif olmalı ve girişi aşmamalı.');
    const unit=output==null?null:total/output;
    if(unit!=null&&!Number.isFinite(unit))throw Error('Birim maliyet hesap aralığı dışında.');
    return {raw,costs,line,total,required,unit,yieldPct:output==null?null:output/kg*100,
      attainable:required==null?null:required<=kg,delta:unit==null||target==null?null:unit-target};
  }

  function compare(items){
    if(items.length<2||items.length>3||items.some(x=>x.equivalent!==true||
      !Number.isFinite(x.unit)||x.unit<0||!x.currency||x.currency!==items[0].currency||
      !['plan','observed'].includes(x.timing)||x.timing!==items[0].timing))return null;
    const use=items.some(x=>x.hasDose);
    if(use&&items.some(x=>!x.hasDose||!Number.isFinite(x.use?.perKg)))return null;
    const amounts=items.map(x=>use?x.use.perKg:x.unit);
    const best=Math.min(...amounts);
    return amounts.map(x=>({difference:x-amounts[0],best:x===best}));
  }

  function mount({project,tank}){
    const el=id=>document.getElementById('cost'+id);
    const number=input=>input.value===''&&!input.validity.badInput?null:input.valueAsNumber;
    const fmt=n=>n.toLocaleString('tr-TR',{maximumSignificantDigits:7});
    const node=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n};
    const scenarios=[];
    let current=null,identity='',prices=[],lines=[],latest=null;
    const currency=()=>el('Currency').value;
    function clearInputs(){
      for(const key of ['Hourly','Extras','Target'])el(key).value='';
      prices.forEach(p=>p.value='');
      el('Equivalent').checked=false;
    }
    function update(){
      latest=null;
      el('Save').disabled=true;
      lines.forEach(line=>line.textContent='');
      const info=el('Result');
      if(!current){info.textContent='Önce formülasyon veya reçete atölyesinden giriş partisini prosese aktarın.';return}
      try{
        const timing=el('Timing').value;
        el('Minutes').disabled=timing==='plan';
        let minutes=number(el('Minutes'));
        if(timing==='plan'){
          const plan=tank();
          if(!current.liquid||!plan||plan.kg!==current.kg||plan.minutes==null)
            throw Error('Aynı sıvı partisini tank ekranına aktarın ve süre hesabını tamamlayın.');
          minutes=plan.minutes;
        }
        const output=number(el('Output'));
        const value=calculate({...current,output,prices:prices.map(number),minutes,
          hourly:number(el('Hourly')),extras:number(el('Extras')),target:number(el('Target'))});
        const unit=currency();
        lines.forEach((line,i)=>line.textContent=fmt(value.costs[i])+' '+unit);
        const parts=['Malzeme '+fmt(value.raw)+' · Hat '+fmt(value.line)+' · Toplam '+fmt(value.total)+' '+unit,
          (timing==='plan'?'Planlanan':'Ölçülen')+' süre '+fmt(minutes)+' dk',
          value.unit==null?'Net çıkış girilmedi. Birim maliyet ve verim bilinmiyor.':
            'Kütle verimi %'+fmt(value.yieldPct)+' · '+fmt(value.unit)+' '+unit+'/kg'];
        if(value.required!=null)parts.push(value.attainable?'Hedef için en az '+fmt(value.required)+' kg net çıkış gerekli.':
          'Bu giderlerle %100 verimde dahi hedef aşılır.');
        if(value.delta!=null)parts.push('Hedeften fark '+fmt(value.delta)+' '+unit+'/kg');
        const use=applicationCost(value.unit,current.application,number(el('UseLoss')),output);
        if(current.application&&value.unit!=null&&!use)parts.push('Uygulama kaybı bilinmiyor. Son üründeki gider hesaplanmadı.');
        if(use){
          parts.push('Preparat gideri '+fmt(use.perKg)+' '+unit+'/kg son ürün · Uygulama kaybı %'+fmt(use.loss));
          if(use.total!=null){
            parts.push('Gerekli preparat '+fmt(use.requiredKg)+' kg · Nihai parti için '+fmt(use.total)+' '+unit);
            if(use.shortage>1e-10)parts.push('Net çıkış yetersiz. Eksik preparat '+fmt(use.shortage)+' kg.');
          }
        }
        info.textContent=parts.join('\n');
        if(value.unit!=null){
          latest={use,hasDose:!!current.application,label:current.label,kg:current.kg,output,minutes,unit:value.unit,currency:unit,timing,
            equivalent:el('Equivalent').checked,raw:value.raw,line:value.line,total:value.total};
          el('Save').disabled=scenarios.length>=3;
        }
      }catch(e){info.textContent=e.message}
    }
    function render(){
      const list=el('List');list.replaceChildren();
      const ranks=compare(scenarios);
      scenarios.forEach((s,i)=>{
        const text=[s.label,fmt(s.kg)+' → '+fmt(s.output)+' kg',
          (s.timing==='plan'?'Plan ':'Ölçüm ')+fmt(s.minutes)+' dk',
          'Malzeme '+fmt(s.raw)+' · Hat '+fmt(s.line)+' · Toplam '+fmt(s.total)+' '+s.currency,
          fmt(s.unit)+' '+s.currency+'/kg',s.equivalent?'Eşdeğerlik beyan edildi':'Eşdeğerlik açık'];
        if(s.use)text.push('Doz %'+s.use.pct+' · Kayıp %'+fmt(s.use.loss)+' · '+fmt(s.use.perKg)+' '+s.currency+'/kg son ürün');
        else if(s.hasDose)text.push('Uygulama kaybı eksik');
        if(ranks)text.push('İlk denemeye fark '+fmt(ranks[i].difference)+' '+s.currency+(s.hasDose?'/kg son ürün':'/kg')+(ranks[i].best?' · En düşük gider':''));
        const row=node('div',text.join(' · ')+' ');row.className='kpi-box';
        const remove=node('button','Kaldır');remove.type='button';remove.className='btn btn-sm';
        remove.onclick=()=>{scenarios.splice(i,1);render();update()};
        row.append(remove);list.append(row);
      });
      if(scenarios.length>=2&&!ranks)list.append(node('p','Karşılaştırma için para birimi, süre türü ve eşdeğer performans beyanı eşleşmeli. Dozlu çalışmalarda her adayın dozu ve uygulama kaybı gerekli.'));
    }
    function refresh(){
      const data=source(project());
      const key=JSON.stringify([data,project()?.rndSnapshot?.at]);
      if(key!==identity){
        identity=key;current=data;clearInputs();
        el('UseLabel').hidden=!data?.application;
        el('UseLoss').value='';
        el('Title').textContent=data?data.label+' · Giriş '+(data.kg>0?fmt(data.kg)+' kg':'belirtilmedi'):'';
        el('Rows').replaceChildren();prices=[];lines=[];
        el('Output').value=data?.output??'';el('Minutes').value='';el('Timing').value='observed';
        for(const row of data?.rows||[]){
          const label=node('label',row.name+' · '+(data.kg>0?fmt(data.kg*row.pct/100)+' kg':'%'+fmt(row.pct)));
          label.className='field';
          const input=document.createElement('input');input.className='input';input.type='number';
          input.step='any';input.min=0;input.placeholder='Fiyat / kg';input.autocomplete='off';
          const line=node('small','');label.append(input,line);prices.push(input);lines.push(line);
          el('Rows').append(label);
        }
      }
      update();
    }
    el('Panel').addEventListener('input',e=>{
      if(e.target===el('Currency'))clearInputs();
      if(e.target!==el('Equivalent'))el('Equivalent').checked=false;
      update();
    });
    el('Save').onclick=()=>{
      refresh();
      if(latest&&scenarios.length<3){scenarios.push(latest);el('Equivalent').checked=false;render();update()}
    };
    el('Clear').onclick=()=>{scenarios.length=0;clearInputs();render();update()};
    return {refresh,tankChanged(){if(el('Timing').value==='plan'){el('Equivalent').checked=false;update()}}};
  }
  const api={source,calculate,applicationCost,compare,mount};
  if(typeof module!=='undefined')module.exports=api;
  else root.BatchCost=api;
})(globalThis);
