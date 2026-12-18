'use strict';

function initOffers({materials,workspace,apply,family,measure,navigate,prepareTrial}){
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
    const evidence=document.createElement('div');
    evidence.className='card-sub';evidence.id='offer'+letter+'Evidence';evidence.style.overflowWrap='anywhere';
    const trial=document.createElement('button');
    trial.type='button';trial.className='btn btn-sm';trial.id='offer'+letter+'Trial';trial.hidden=true;
    const clear=document.createElement('button');
    clear.type='button';clear.className='btn btn-sm';clear.textContent='Ölçüm bağını kaldır';clear.hidden=true;
    const save=document.createElement('button');
    save.type='button';save.className='btn btn-sm';save.id='offer'+letter+'SaveTrial';
    save.textContent='Deneme ve ölçüm kodlarını indir';save.hidden=true;
    const verify=document.createElement('button');
    verify.type='button';verify.className='btn btn-sm';verify.id='offer'+letter+'Verify';verify.hidden=true;
    verify.textContent='Son üründe renk kontrolü';
    verify.onclick=()=>{
      navigate('qc');el('qcTrialColour').open=true;
      el('trialCandidate').value=letter;
      el('qcSpace').scrollIntoView({block:'center'});
    };
    const attach=document.createElement('button');
    attach.type='button';attach.className='btn btn-sm';attach.id='offer'+letter+'Attach';attach.hidden=true;
    attach.textContent='Denemeyi projeye bağla';
    entry.append(evidence,trial,verify,attach,save,clear);
    const row={letter,material,dose,unit,price,loss,equivalent,output,choose,evidence,trial,clear,save,verify,attach};
    rows.push(row);
    clear.onclick=()=>{unlink(row);update()};
    material.addEventListener('change',()=>{unlink(row);targets()});
    for(const field of [dose,unit])field.addEventListener('input',()=>{
      row.derived=false;row.colour=null;
      if(letter==='A')invalidateTrials();
    });
    el('offerCandidates').append(entry);
  }
  const target=el('qcOfferTarget'),status=el('qcOfferStatus');
  function invalidateTrials(){
    for(const row of rows)if(row.derived){
      row.derived=false;row.colour=null;row.dose.value='';row.equivalent.checked=false;
    }
  }
  function unlink(row){
    if(row===rows[0])invalidateTrials();
    if(row.derived)row.dose.value='';
    row.derived=false;row.colour=null;row.measurement=null;row.equivalent.checked=false;
  }
  function targets(){
    target.replaceChildren(new Option('Aday seçin',''));
    const select=el('trialCandidate');
    select.replaceChildren(new Option('Deneme seçin',''));
    for(const r of rows)if(r.derived)select.add(new Option(r.letter+' · %'+r.dose.value.replace('.',','),r.letter));
    el('trialStatus').textContent='';
    for(const row of rows)if(row.material.value){
      const item=materials().find(m=>m.id===row.material.value);
      if(item)target.add(new Option(row.letter+' · '+item.name,item.id));
    }
    status.textContent='';
  }
  el('offerLab').onclick=()=>{
    navigate('qc');el('qcOfferLink').open=true;
    el('qcPigment').scrollIntoView({block:'center'});
  };
  el('qcReturnOffers').onclick=()=>{
    navigate('sales');panel.open=true;panel.scrollIntoView({block:'start'});
  };
  el('trialReturn').onclick=el('qcReturnOffers').onclick;
  el('qcSpace').addEventListener('change',()=>{
    el('trialLimit').value='';
    el('trialLimitLabel').textContent=(el('qcSpace').value==='cie'?'CIELAB ΔE00':'Hunter Lab Öklid')+' üst sınırı';
  });
  el('trialRecord').onclick=()=>{
    const info=el('trialStatus');
    try{
      const r=rows.find(x=>x.letter===el('trialCandidate').value&&x.derived);
      if(!r)throw Error('Teknik tekliften eş güç denemesi seçin.');
      const lab=n=>['L','A','B'].map(c=>number(el('lab'+c+n)));
      const reading=ChemProjects.trialColour({space:el('qcSpace').value,standard:lab(1),sample:lab(2),
        referenceCode:el('trialControl').value,sampleCode:el('trialCode').value,
        limit:number(el('trialLimit')),method:el('trialProtocol').value});
      const other=rows.find(x=>x!==r&&x.colour)?.colour;
      if(other&&(['space','referenceCode','method','limit'].some(k=>other[k]!==reading[k])||
          other.standard.some((v,i)=>v!==reading.standard[i])||other.sampleCode.toUpperCase()===reading.sampleCode.toUpperCase()))
        throw Error('Aynı kontrol, ölçüm yöntemi ve sınırla ayrı pilot kodu kullanın.');
      const summary=reading.metric+' '+fmt(reading.distance)+' · Sınır '+fmt(reading.limit)+' · '+(reading.within?'Sınır içinde':'Sınır aşıldı');
      if(!confirm('Kontrol A '+rows[0].dose.value+' '+labels[rows[0].unit.value]+' ve '+r.letter+' %'+r.dose.value+' aynı uygulamada ölçüldü mü? '+summary+
          (r.colour?' Önceki ölçüm bu denemenin geçmişinde saklanacak. Yeni kaydı uygula?':'')))return;
      if(r.colour)r.past=[...(r.past||[]),r.colour];
      r.colour={...reading,recordedAt:new Date().toISOString()};r.equivalent.checked=false;update();
      info.textContent=r.letter+' · '+summary+'. Bu kontrol yalnız renk farkını kapsar.';
      el('trialCode').value='';
    }catch(error){info.textContent=error.message}
  };
  el('qcBindOffer').onclick=()=>{
    try{
      const match=rows.filter(r=>r.material.value===target.value);
      if(!target.value||match.length!==1)throw Error('Satışta farklı ticari formlar seçin ve burada ilgili adayı işaretleyin.');
      const row=match[0],item=materials().find(m=>m.id===target.value);
      const result=measure();
      if(!result?.spectrum)throw Error('Önce spektrofotometre ölçümünü kontrol edin.');
      const m=ChemProjects.offerMeasurement({spectrum:result.spectrum,ph:number(el('qcOfferPh')),materialId:item.id,pigment:family(item)});
      if(rows.some(r=>r!==row&&r.measurement?.spectrum.sampleCode.toUpperCase()===m.spectrum.sampleCode.toUpperCase()))
        throw Error('Bu numune kodu başka bir adaya bağlı.');
      if(!confirm(m.spectrum.sampleCode+' numunesi '+item.name+' ticari formuna ait mi? Bağlama önceki ölçümü ve buna bağlı deneme dozlarını sıfırlar.'))return;
      unlink(row);row.measurement=m;
      status.textContent=row.letter+' · '+m.spectrum.sampleCode+' bağlandı. Tartılan numune E1% '+fmt(m.asIs);
      target.value='';el('qcOfferPh').value='';update();
    }catch(e){status.textContent=e.message}
  };
  function reviewTrial(row){
    const a=rows[0],m=row.measurement;
    row.clear.hidden=!m;row.trial.hidden=true;row.trial.onclick=null;
    row.attach.hidden=true;row.attach.onclick=null;
    row.save.hidden=true;row.save.onclick=null;row.verify.hidden=!row.derived;
    row.equivalent.disabled=!!row.derived&&!row.colour?.within;
    if(row.equivalent.disabled)row.equivalent.checked=false;
    row.evidence.textContent='';
    if(!m)return;
    const s=m.spectrum;
    row.evidence.textContent=[s.sampleCode,s.methodCode,s.wavelength+' nm',s.solvent,'pH '+fmt(m.ph),
      'Tartılan numune E1% '+fmt(m.asIs),row.derived?'Pilot doz · performans ayrıca doğrulanmalı':''].filter(Boolean).join(' · ');
    if(row.colour){
      const c=row.colour;
      row.evidence.textContent+=' · '+c.metric+' '+fmt(c.distance)+' / '+fmt(c.limit)+' · '+(c.within?'Renk sınır içinde':'Renk sınırı aşıldı. Seçim kapalı.');
    }
    if(row===a||!a.measurement)return;
    try{
      const dose=ChemProjects.offerTrial(a.measurement,m,a.dose.value,a.unit.value);
      row.trial.hidden=!!row.derived;
      if(row.derived){
        row.save.hidden=false;
        const snapshot=()=>{
          const entry=(r,amount)=>{
            const {spectrum,ph,asIs}=ChemProjects.offerMeasurement(r.measurement);
            return {candidate:r.letter,commercialForm:materials().find(x=>x.id===r.material.value)?.commercialForm,
              spectrum,ph,asIs,dosePct:amount};
          };
          return {schema:'chemlab.offer-trial.v2',colour:row.colour??null,previousColours:row.past||[],exportedAt:new Date().toISOString(),
            basis:'E1% / tartılan numune',formula:'aday % = A % × E1(A) / E1(aday)',
            assumptions:'Homojen sulu ölçüm, doğrusal aralık ve karşılaştırılabilir hazırlama kullanıcı tarafından beyan edildi.',
            reference:entry(a,ChemEngineering.applicationDose(a.dose.value,a.unit.value).pct),
            trial:entry(row,dose.pct),performanceDeclared:row.equivalent.checked,
            status:'Laboratuvar denemesi. Üretim veya mevzuat onayı içermez.'};
        };
        row.attach.hidden=!row.colour;
        row.attach.onclick=()=>prepareTrial(snapshot());
        row.save.onclick=()=>{
          const record=snapshot();
          const url=URL.createObjectURL(new Blob([JSON.stringify(record,null,2)],{type:'application/json'}));
          const link=document.createElement('a');
          link.href=url;link.download='deneme-A-'+row.letter+'.json';link.click();
          setTimeout(()=>URL.revokeObjectURL(url),1000);
        };
      }
      row.trial.textContent='A ile eş güç · %'+dose.pct.replace('.',',')+' dene';
      row.trial.onclick=()=>{
        if(!confirm('Her iki ölçüm de homojen sulu ortamda, doğrulanmış doğrusal aralıkta ve karşılaştırılabilir numune hazırlığıyla mı yapıldı? Onaylarsanız pilot doz uygulanır. Performans ayrıca doğrulanmalıdır.'))return;
        row.dose.value=dose.pct;row.unit.value='pct';row.derived=true;row.colour=null;row.past=[];
        row.equivalent.checked=false;update();
      };
    }catch(error){row.evidence.textContent+=' · '+error.message}
  }
  function update(){
    rows.forEach(reviewTrial);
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
        if(row.colour&&!row.colour.within)return;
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
      if(selected&&old!==r.material.selectedOptions[0]?.dataset.version){r.material.onchange();unlink(r)}
    }
    targets();update();
  }
  el('offerCurrency').addEventListener('change',()=>{rows.forEach(r=>r.price.value='');update()});
  el('offerSync').onclick=()=>{
    invalidateTrials();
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
