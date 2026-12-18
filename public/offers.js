'use strict';

function initOffers({materials,workspace,apply}){
  const el=id=>document.getElementById(id);
  const panel=el('offerDesk');
  const rows=[];
  const fmt=n=>n==null?'—':n.toLocaleString('tr-TR',{maximumSignificantDigits:6,useGrouping:false});
  const number=input=>input.validity.badInput?NaN:input.value===''?null:Number(input.value);
  const labels={pct:'% kütle',ppm:'ppm (mg/kg)',g100:'g / 100 kg'};
  const result=el('offerResult'),draft=el('offerDraft');
  for(const letter of ['A','B','C']){
    const entry=document.createElement('div');
    entry.className='kpi-box';
    entry.innerHTML='<div class="card-title">Aday '+letter+'</div>';
    function add(name,label,kind='number'){
      const box=document.createElement('div');box.className='field';
      const input=document.createElement(kind==='select'?'select':'input');
      if(kind!=='select')input.type=kind;
      if(kind==='number'){input.step='any';input.min='0';input.inputMode='decimal'}
      const legend=document.createElement('label');
      input.id='offer'+letter+name;legend.htmlFor=input.id;legend.textContent=label;
      input.className='input';
      box.append(legend,input);entry.append(box);return input;
    }
    const material=add('Material','Kütüphane kaydı','select');
    const dose=add('Dose','Nihai üründeki doz');
    const unit=add('Unit','Doz birimi','select');
    Object.entries(labels).forEach(([id,label])=>unit.add(new Option(label,id)));
    const price=add('Price','Birim fiyat / kg');
    const loss=add('Loss','Preparat kaybı (%)');
    const marker=document.createElement('label');
    const equivalent=document.createElement('input');equivalent.type='checkbox';equivalent.style.width='auto';equivalent.id='offer'+letter+'Equivalent';
    marker.append(equivalent,' Aynı uygulamada hedef performans doğrulandı');
    entry.append(marker);
    const output=document.createElement('div');output.className='card-sub';output.style.whiteSpace='pre-line';
    const choose=document.createElement('button');choose.type='button';choose.className='btn btn-sm';choose.textContent='Talep için seç';
    entry.append(output,choose);
    material.onchange=()=>{price.value='';dose.value='';loss.value='';equivalent.checked=false};
    for(const field of [dose,unit])field.addEventListener('input',()=>{equivalent.checked=false});
    rows.push({letter,material,dose,unit,price,loss,equivalent,output,choose});
    el('offerCandidates').append(entry);
  }
  function update(){
    draft.textContent='';
    const chosen=rows.filter(r=>r.material.value);
    for(const r of rows){r.output.textContent='';r.choose.disabled=true;r.choose.onclick=null}
    if(!chosen.length){result.textContent='Aday seçin. Bilinmeyen fiyat, kayıp veya parti miktarını boş bırakın.';return}
    try{
      const batch=number(el('offerBatch'));
      const currency=el('offerCurrency').value;
      const inputs=chosen.map(r=>({id:r.material.value,dose:number(r.dose),unit:r.unit.value,price:number(r.price),loss:number(r.loss),equivalent:r.equivalent.checked}));
      const calculation=ChemEngineering.evaluateOffers(inputs,batch);
      calculation.rows.forEach((value,i)=>{
        const row=chosen[i],material=materials().find(m=>m.id===row.material.value);
        if(!material)throw Error('Kütüphane kaydı bulunamadı.');
        const application=ChemEngineering.applicationDose(row.dose.value,row.unit.value,el('offerBatch').value);
        const lines=['Doz %'+application.pct.replace('.',',')+' · '+application.ppm.replace('.',',')+' ppm',
          'Net miktar '+fmt(value.retainedKg)+' kg · Hazırlanacak '+fmt(value.requiredKg)+' kg',
          'Net bileşen gideri '+fmt(value.netCost)+' '+currency+'/kg ürün',
          'Kayıp dahil '+fmt(value.cost)+' '+currency+'/kg ürün',
          'Parti gideri '+fmt(value.batchCost)+' '+currency];
        if(calculation.comparable&&i)lines.push(chosen[0].letter+' adayına göre maliyet farkı %'+fmt(value.changePct));
        row.output.textContent=lines.join('\n');
        row.choose.disabled=false;
        row.choose.onclick=()=>{
          if(!confirm('Proje masasındaki hammadde seçimi, doz ve nihai ürün miktarı bu adayla güncellensin mi? Boş miktar önceki nihai kütleyi temizler. Fiyat ve maliyet aktarılmaz.'))return;
          const proposal=['Teknik teklif taslağı · Aday '+row.letter,
            'Preparat dozu %'+application.pct.replace('.',',')+' ('+application.ppm.replace('.',',')+' ppm)',
            batch==null?'Parti miktarı belirtilmedi.':'Nihai ürün '+application.finishedKg.replace('.',',')+' kg · net preparat '+application.netG.replace('.',',')+' g',
            'Ön koşullar · TDS, COA, etiket ve pazar kontrolü',
            'Pilot planı · Kontrol numunesiyle hedef renk, duyusal etki ve stabiliteyi aynı koşullarda karşılaştırın.'];
          draft.textContent=proposal.join('\n');
          apply(material,application,proposal.join('\n'));
        };
      });
      result.textContent=calculation.comparable?'Kayıp dahil maliyet farkları ilk seçilen aday bazında hesaplandı. Performans beyanı kullanıcıya aittir.':
        'Maliyet farkı için en az iki adayda fiyat, kayıp ve eşdeğer performans doğrulaması gerekir. Üretim giderleri hariçtir.';
    }catch(e){result.textContent=e.message}
  }
  function refresh(){
    const list=materials();
    for(const r of rows){
      const selected=r.material.value;
      const old=r.material.selectedOptions[0]?.dataset.version;
      r.material.replaceChildren(new Option('Seçin',''));
      for(const m of list){
        const option=new Option(m.name+' · '+(m.strength||'güç açık'),m.id);
        option.dataset.version=m.updatedAt||'initial';
        r.material.add(option);
      }
      r.material.value=selected;
      if(selected&&old!==r.material.selectedOptions[0]?.dataset.version)r.material.onchange();
    }
    update();
  }
  el('offerCurrency').addEventListener('change',()=>{rows.forEach(r=>r.price.value='');update()});
  el('offerSync').onclick=()=>{
    const w=workspace();
    el('offerBatch').value=w.finishedKg??'';
    rows[0].dose.value=w.dosePct??'';rows[0].unit.value='pct';
    rows.forEach(r=>r.equivalent.checked=false);
    update();
  };
  panel.addEventListener('input',update);
  panel.addEventListener('change',update);
  panel.ontoggle=()=>{if(panel.open)refresh()};
  refresh();
  return {refresh};
}
