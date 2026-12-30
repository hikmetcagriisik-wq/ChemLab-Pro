'use strict';

function initProjectPanel({capture,captureSpectro,captureClarity,capturePhase,captureDrying,captureAssay,restore,recipes,navigate}) {
  const {repository,summarize,guidance,tests}=ChemProjects;
  const db=repository(window.indexedDB);
  const el=id=>document.getElementById(id);
  const status=el('projectFeedback');
  const form=el('projectAction');
  const select=el('projectPick');
  const operation=el('projectOp');
  const fields=el('projectFieldsForm');
  const labels={brief:'Talep sürümü',offerTrial:'Teknik teklif denemesi',reference:'Araştırma, pazar, titrasyon veya Brix kaydı',sample:'Numune planı',consume:'Parti kullanımını kaydet',unlink:'Parti bağlantısını iptal et',inspection:'Hammadde · COA kontrolü',specification:'Ürün spesifikasyonu · Belge sürümü',marketLink:'Pazar incelemesini numuneye bağla',marketUnlink:'Pazar bağlantısını ayır',assay:'Aktif madde · Parti karşılaştırması',observation:'Ölçüm / bulgu',stability:'Stabilite ve renk takibi',phase:'Faz ayrılması takibi',drying:'Sprey kurutma denemesi',issue:'Uygunsuzluk',plan:'Kök neden ve CAPA',verify:'Etkinlik kontrolü'};
  const names={code:'Numune',lot:'Parti',due:'Termin',owner:'Sorumlu',acceptance:'Kabul ölçütü',date:'Ölçüm tarihi',
    method:'Yöntem',result:'Sonuç',finding:'Bulgu',containment:'İlk önlem',cause:'Kök neden',proof:'Kanıt',
    corrective:'Düzeltici faaliyet',preventive:'Önleyici faaliyet',evidence:'Etkinlik kanıtı'};
  const today=()=>new Date().toLocaleDateString('sv-SE');
  let list=[],current=null;
  function node(type,label,cls){
    const n=document.createElement(type);
    n.textContent=label||'';
    if(cls)n.className=cls;
    return n;
  }
  function options(menu,values,value){
    menu.replaceChildren(...values.map(([k,v])=>new Option(v,k)));
    if(value!=null&&values.some(([k])=>k===value))menu.value=value;
  }
  function baselineText(ref){
    const lines=[];
    const t=ref.target,c=ref.clarity;
    if(t)lines.push('Hedef '+t.code+' · CIELAB '+t.lab.join(' / ')+' · '+(t.limit==null?'Hedef toleransı yok':'Hedef ΔE00 ≤ '+t.limit));
    if(c)lines.push('Başlangıç berraklığı · '+c.method+' · '+c.before+' → '+c.after+' NTU · Üst sınır '+c.limit+' NTU · Doz %'+c.dose+' · pH '+c.ph);
    return lines;
  }
  function field(name,label,kind='text',values){
    const box=node('div',null,'field');
    const input=node(values?'select':kind==='area'?'textarea':'input',null,'input');
    if(values)options(input,values);
    else if(kind!=='area')input.type=kind;
    if(kind==='area'){box.className+=' full';input.rows=2;input.maxLength=500}
    input.id='project_'+name;
    input.name=name;
    input.required=!['account','recipeId'].includes(name);
    const title=node('label',label);
    title.htmlFor=input.id;
    box.append(title,input);fields.append(box);
    return input;
  }
  function targets(s){
    return [s.maxDelta!=null?'ΔE00 ≤ '+s.maxDelta:'',s.minRetention!=null?'Retansiyon ≥ %'+s.minRetention:''].filter(Boolean).join(' · ');
  }
  function certificateText(e){
    return ['COA '+e.certId+' · Parti '+(e.coaLot||'—')+' · '+e.metric+(e.assayBasis?' · '+ChemAssay.bases[e.assayBasis]:''),
      'Spesifikasyon '+e.specId+' · '+(e.low||'—')+' … '+(e.high||'—')+' '+(e.specUnit||'—')+' · '+(e.specMethod||'—'),
      'Belge sonucu '+(e.measured||'—')+' '+(e.labUnit||'—')+' · '+(e.labMethod||'—'),e.label].join(' | ');
  }
  const phaseValue=n=>Number(n.toPrecision(8)).toLocaleString('tr-TR',{maximumSignificantDigits:8});
  function phaseComparison(source,next){
    const before=ChemProjects.phaseResult(source.reading).separation;
    const {separation,exceeds}=ChemProjects.phaseResult(next.reading);
    return [ChemProjects.phaseBands[source.band],source.reading.hours+' saat',source.reading.temp+' °C',
      '%'+phaseValue(before)+' → %'+phaseValue(separation),'Fark '+phaseValue(separation-before)+' yüzde puan',
      'İç sınır %'+phaseValue(source.reading.limit),exceeds?'Sınır aşıldı':'Sınır içinde'].join(' · ');
  }
  function phaseDecision(event,project){
    const get=id=>project.events.find(e=>e.id===id);
    const issue=get(event.issueId),plan=get(event.planId);
    const summary=['Faz etkinlik kontrolü #'+event.seq,'Uygunsuzluk #'+issue.seq,'Plan #'+plan.seq];
    if(event.phaseTiming){
      const source=get(issue.stabilityId),next=get(event.followUpId);
      const name=e=>'#'+e.seq+' · '+get(e.sampleId).code+' / '+get(e.sampleId).lot;
      summary.push(name(source)+' → '+name(next),source.method,phaseComparison(source,next),
        'Faaliyet '+event.phaseTiming.implementedAt,'Ölçüm '+event.phaseTiming.observedAt);
    }else summary.push('Metin kanıtı · Bağlı tekrar ölçümü yok');
    summary.push(event.effective?'Etkinlik doğrulandı':'Etkin değil',event.owner,event.evidence);
    return summary.join(' · ');
  }
  function dryingDetails(reading){
    return ChemDrying.lines(ChemDrying.trial(reading)).map(([name,value])=>name+' · '+value);
  }
  function marketHistory(event,project){
    const find=id=>project.events.find(e=>e.id===id);
    const link=event.type==='marketLink'?event:find(event.linkId);
    const reference=find(link.referenceId);
    const label='Pazar bağlantısı #'+link.seq+' · '+find(link.sampleId).code+' · '+reference.note.region+' · İnceleme #'+reference.seq;
    return event===link?label:label+' · Ayrıldı #'+event.seq+' · '+event.reason;
  }
  function eventText(event,project){
    const lines=['#'+event.seq+' · '+labels[event.type]+' · '+new Date(event.at).toLocaleString('tr-TR')];
    lines.push('Kayıt kimliği · '+event.id);
    const sample=project.events.find(s=>s.id===event.sampleId);
    if(sample)lines.push('Numune '+sample.code+' · Parti '+sample.lot);
    if(event.type==='brief'){
      const d=event.data;
      lines.push([d.product,d.matrix,d.color,d.brief].filter(Boolean).join(' · '));
      lines.push(conditions(d));
    }
    if(event.briefId)lines.push('Talep #'+project.events.find(e=>e.id===event.briefId).seq);
    if(event.type==='offerTrial')lines.push(...trialDetails(event.record));
    if(event.type==='reference')lines.push(...ChemProjects.evidenceLines(event.note));
    if(event.type==='marketLink'||event.type==='marketUnlink')
      lines.push(marketHistory(event,project));
    if(event.test)lines.push(tests[event.test]);
    if(targets(event))lines.push(targets(event));
    if(event.recipe)lines.push('Reçete v'+event.recipe.version+' · '+event.recipe.mode+' · '+event.recipe.id);
    if(event.type==='drying')lines.push('Kurutma denemesi '+event.runCode,...(event.studio?ChemDrying.sprayReport(event.studio):dryingDetails(event.reading)));
    if(event.type==='phase'){
      const data=ChemProjects.phaseResult(event.reading);
      lines.push(ChemProjects.phaseBands[event.band],data.method,data.result);
      if(event.startId)lines.push('İlk gözlem #'+project.events.find(e=>e.id===event.startId).seq);
    }
    if(event.type==='stability'){
      lines.push(...baselineText(event));
      lines.push(event.storage+' · gün '+event.day+' · CIELAB '+event.lab.join(' / '));
      if(event.strength!=null)lines.push('E1% · '+event.strength+(event.spectrum?' · '+spectrumText(event.spectrum):' · Elle girildi'));
      if(event.ph!=null)lines.push('Ölçülen pH · '+event.ph);
    }
    if(event.type==='consume')lines.push('Giriş '+project.events.find(e=>e.id===event.inputId).lot+' → '+sample.lot+' · '+event.kg+' kg');
    if(event.type==='unlink')lines.push('İptal · #'+project.events.find(e=>e.id===event.linkId).seq+' · '+event.reason);
    if(event.type==='inspection')lines.push(certificateText(event));
    if(event.type==='specification'){
      lines.push(event.reference+' · '+event.date);
      if(event.previousId)lines.push('Önceki belge #'+project.events.find(e=>e.id===event.previousId).seq);
      for(const [k,v] of Object.entries(event.properties))lines.push(ChemProjects.specLabels[k]+' · '+v);
    }
    if(event.type==='assay')lines.push(...ChemAssay.history(project.events,event));
    if(event.recheckOf)lines.push('Tekrar kontrol · #'+project.events.find(e=>e.id===event.recheckOf).seq+' · '+event.reason);
    if(event.stabilityId){
      const source=project.events.find(e=>e.id===event.stabilityId);
      if(source.type==='phase')lines.push('Faz ölçümü #'+source.seq+' · '+source.reading.hours+' saat · '+source.method+' · '+ChemProjects.phaseBands[source.band]);
      else lines.push('Stabilite #'+source.seq+' · Gün '+source.day+' · '+source.method+' · '+source.storage+' · '+
        ({delta:'Başlangıca göre ΔE00',target:'Hedefe göre ΔE00',retention:'Retansiyon',clarity:'Berraklık'})[event.criterion]);
    }
    if(event.trialId)lines.push('Pilot denemesi #'+project.events.find(e=>e.id===event.trialId).seq+' · '+event.readingAt);
    if(event.phaseTiming)lines.push(phaseDecision(event,project));
    else if(event.followUpId)lines.push('Etkinlik ölçümü · deneme #'+project.events.find(e=>e.id===event.followUpId).seq);
    if(event.inspectionId)lines.push('COA kontrolü #'+project.events.find(e=>e.id===event.inspectionId).seq);
    if(event.kind)lines.push(guidance[event.kind][0]);
    if(event.issueId)lines.push('Uygunsuzluk #'+project.events.find(e=>e.id===event.issueId).seq);
    for(const [k,label] of Object.entries(names))if(event[k])lines.push(label+' · '+event[k]);
    if(event.type==='verify')lines.push(event.effective?'Etkinlik doğrulandı':'Etkin değil, yeni plan gerekli');
    return lines.join('\n');
  }
  function conditions(d){
    return [d.ph!=null?'pH '+d.ph:'',d.temp!=null?d.temp+' °C':'',d.seconds!=null?d.seconds+' sn':'',
      d.batchKg!=null?d.batchKg+' kg':'',d.dosePct!=null?'Doz %'+d.dosePct:'',d.equipment].filter(Boolean).join(' · ');
  }
  let linkedInspection=null,recheck=null,prepared=null,linkedSpectrum=null,linkedClarity=null;
  function checkedSpectro(id,series=false){
    const data=captureSpectro(series);
    const sample=current.events.find(e=>e.type==='sample'&&e.id===id);
    if(!data.spectrum.sampleCode)throw Error('Kalite ekranında spektrofotometre numune kodunu belirtin.');
    if(!sample||data.spectrum.sampleCode!==sample.code)throw Error('Spektrofotometre numune kodu seçilen numuneyle uyuşmuyor.');
    if(data.spectrum.pigment==='caramel'&&!data.spectrum.caramelClass)
      throw Error('Seriye bağlamadan önce karamel sınıfını seçin.');
    return data;
  }
  function spectrumText(s){
    const result=ChemProjects.spectrum(s);
    return [s.pigment,s.caramelClass,s.methodCode,s.dryBasis?'Kuru baz':'Tartılan numune',
      s.solids!=null?'KM %'+s.solids:'',result.colourIntensity!=null?'Karamel yoğunluğu (%0,1 KM) '+Number(result.colourIntensity.toPrecision(8)):'',
      s.window?s.window.instrument+' · Net A '+s.window.low+'–'+s.window.high:'Cihaz aralığı belirtilmedi',
      result.calibration?s.calibration.reference+' · '+s.calibration.points.length+' standart · R² '+result.calibration.r2.toFixed(5)+' · '+Number(result.calibration.mgKg.toPrecision(8))+' mg/kg (tartılan numune)':'',
      s.wavelength+' nm',s.solvent,s.pathLength+' cm',s.massG+' g / '+s.prepVolume+' mL',
      'DF '+s.df,'A '+s.abs,'Blank '+s.blank,s.a700!=null?'A700 '+s.a700:''].filter(Boolean).join(' · ');
  }
  let pendingTrial=null,linkedColour=null,linkedStability=null,dryingDraft=null;
  function trialDetails(record){
    const lines=[record.reference,record.trial].map(e=>e.candidate+' · '+e.spectrum.sampleCode+' · '+e.commercialForm+
      ' · Ortam pH '+e.ph+' · Tartım bazında E1% '+Number(e.asIs.toPrecision(8))+' · Doz %'+e.dosePct);
    for(const c of [...record.previousColours,record.colour]){
      lines.push(c.referenceCode+' → '+c.sampleCode+' · '+c.method+' · '+c.metric+' '+Number(c.distance.toPrecision(8))+
        ' · Sınır '+c.limit+' · '+(c.within?'Sınır içinde':'Sınır aşıldı')+' · '+new Date(c.recordedAt).toLocaleString('tr-TR'));
    }
    lines.push(record.performanceDeclared?'Performans kullanıcı tarafından beyan edildi.':'Eşdeğer performans beyanı yok.');
    return lines;
  }
  function prepareTrial(input){
    const record=ChemProjects.offerRecord(input);
    if((pendingTrial||current&&operation.value!=='brief')&&!confirm('Açık işlem taslağından çıkıp yeni denemeyi hazırlamak istiyor musunuz?'))return;
    pendingTrial=record;
    navigate('projects');
    if(current){
      operation.value='offerTrial';renderForm();
      el('projectHint').scrollIntoView({block:'center'});
    }else{
      status.textContent='Deneme hazır. Bir proje seçin veya oluşturun. Ardından Teknik teklif denemesi işlemini seçin.';
      select.focus();
    }
  }
  function trialForm(){
    const file=field('trialFile','Yerel deneme dosyası aç (JSON)','file');
    file.accept='.json';file.required=false;
    file.onchange=async()=>{
      const item=file.files[0];
      if(!item)return;
      const selected=current;
      el('projectSubmit').disabled=true;
      try{
        if(item.size>1048576)throw Error('Dosya 1 MiB sınırını aşıyor.');
        const data=await item.text();
        if(current!==selected||!file.isConnected||file.files[0]!==item)return;
        const parsed=ChemProjects.offerRecord(JSON.parse(data));
        if(pendingTrial&&!confirm('Hazırlanan deneme yerine dosyadaki kayıt incelensin mi?')){renderForm();return}
        pendingTrial=parsed;status.textContent='';renderForm();
      }catch(error){
        if(!file.isConnected)return;
        status.textContent=error instanceof SyntaxError?'JSON dosyası okunamadı.':error.message;
        file.value='';
        if(pendingTrial)status.textContent+=' Önceki taslak korunuyor. Devam etmek için işlemi yeniden seçin.';
      }
    };
    const hint=el('projectHint');
    el('projectSubmit').disabled=true;
    if(!pendingTrial){
      hint.textContent='Teknik tekliften renk ölçümü yapılmış bir denemeyi buraya aktarın veya deneme dosyasını seçin.';
      return;
    }
    const reset=node('button','Taslağı kaldır','btn btn-sm');
    reset.type='button';reset.onclick=()=>{pendingTrial=null;renderForm()};
    fields.append(reset);
    const lines=['Seçili proje · '+current.title,...trialDetails(pendingTrial)];
    try{
      const links=ChemProjects.trialLinks(current.events,pendingTrial);
      const get=id=>current.events.find(e=>e.id===id);
      const brief=get(links.briefId).data;
      lines.push('Talep #'+get(links.briefId).seq+' · '+[brief.product,brief.matrix,brief.brief].filter(Boolean).join(' · '),
        'Numune ve partiler · '+links.linkedIds.map(id=>get(id).code+' / '+get(id).lot).join(' · '),
        'Ham ölçümler özel proje geçmişine ve açıksa şifreli eşitlemeye dahil edilir. Kaydetmeden önce kod ve partileri kontrol edin.');
      field('owner','Sorumlu rumuzu').maxLength=80;
      el('projectSubmit').disabled=false;
    }catch(e){lines.push(e.message)}
    hint.textContent=lines.join('\n');
  }
  function prepareNote(input){
    const note=ChemProjects.evidenceSnapshot(input);
    if(current && (operation.value!=='brief'||prepared) && !confirm('Açık proje işlem taslağı kapatılsın mı? Kaydedilmiş geçmiş korunur.'))return;
    prepared=note;
    navigate('projects');
    if(current){
      operation.value='reference';renderForm();
      el('project_briefId').focus();
    }else{
      status.textContent='İnceleme hazır. Önce proje seçin veya oluşturun. Ardından araştırma veya pazar incelemesi işlemini seçin.';
      select.focus();
    }
  }
  function assayCost(event){
    const area=node('details','','assayCost');
    area.append(node('summary','Eşit aktif miktarında maliyeti karşılaştır'));
    try{ChemAssay.plan(current.events,event.assay)}catch(e){
      area.append(node('p',e.message,'callout callout-warn'));return area;
    }
    area.append(node('p','Yalnız preparat ve dengeleme girdisi karşılaştırılır. Diğer girdiler, proses ve verim aynı varsayılır. Fiyatlar kaydedilmez.','muted'));
    const grid=node('div',null,'form-grid'),values={};
    const currency=node('select',null,'input'),currencyBox=node('label','Para birimi','field');
    options(currency,['TRY','EUR','USD'].map(k=>[k,k]));
    currencyBox.append(currency);grid.append(currencyBox);
    for(const [key,title] of [['source','Referans'],['candidate','Aday'],['balance','Dengeleme']]){
      const label=node('label',title+' · kg fiyatı','field');
      const input=values[key]=node('input',null,'input');
      input.autocomplete='off';input.type='number';input.inputMode='decimal';input.step='any';input.min=0;
      input.dataset.price=key;label.append(input);grid.append(label);
    }
    const output=node('div',null,'callout callout-info'),clear=node('button','Fiyatları temizle','btn btn-sm');
    output.setAttribute('role','status');clear.type='button';
    function update(){
      output.replaceChildren();
      try{
        const prices=Object.fromEntries(Object.entries(values).map(([key,el])=>[key,el.valueAsNumber]));
        const r=ChemAssay.cost(current.events,event.assay,prices);
        const money=n=>n.toLocaleString('tr-TR',{maximumSignificantDigits:8})+' '+currency.value;
        const add=s=>output.append(node('div',s));
        add('İki girdinin gideri · Referans '+money(r.reference)+' · Aday '+money(r.alternative));
        add('Aday − referans · '+money(r.difference)+' · '+money(r.perKg)+'/kg parti · '+money(r.perActive)+'/kg aktif');
        add(r.breakEven==null?'Aday bedelsiz olsa bile dengeleme maliyeti referansı aşıyor.':'Adayın başabaş fiyatı '+money(r.breakEven)+'/kg');
      }catch(e){output.textContent=e.message}
    }
    function reset(){
      for(const input of Object.values(values))input.value='';
      update();
    }
    for(const input of Object.values(values))input.oninput=update;
    currency.onchange=reset;clear.onclick=reset;
    area.ontoggle=()=>{if(!area.open)reset()};
    area.append(grid,output,clear);update();
    return area;
  }
  let readAssay=null;
  function assayForm(){
    const checks=current.events.filter(e=>e.type==='inspection'&&e.status==='inside'&&e.assayBasis);
    const title=e=>'#'+e.seq+' · '+e.coaLot+' · '+e.metric+' · '+e.measured+' '+e.labUnit+' · '+ChemAssay.bases[e.assayBasis];
    const list=[['','COA seçin'],...checks.filter(e=>e.assayBasis!=='solids').map(e=>[e.id,title(e)])];
    const pick=(key,label)=>{
      const menu=field(key+'Id',label,'select',list);
      const solids=field(key+'Solids',label+' · Kuru madde kontrolü','select',[]);
      function update(){
        const c=checks.find(e=>e.id===menu.value);
        const dry=c?.assayBasis==='dry';
        solids.parentElement.hidden=!dry;solids.required=dry;solids.disabled=!dry;
        options(solids,[['','KM seçin'],...checks.filter(x=>dry&&x.assayBasis==='solids'&&x.sampleId===c.sampleId).map(e=>[e.id,title(e)])]);
      }
      update();menu.addEventListener('input',update);
      return {menu,solids};
    };
    const guide=node('p','Önce aynı talep sürümündeki iki partiyi ayrı numuneler olarak kaydedin. COA kontrolünde aktif maddeyi ve analiz esasını belirtin. Kuru baz için aynı numunenin toplam kuru madde kontrolü de gerekli.','card-sub full');
    fields.append(guide);
    const a=pick('source','Referans parti'),b=pick('alternative','Aday parti');
    const origin=field('origin','Tartımları al','select',[['manual','Manuel giriş'],['primary','Formülasyon · Ana pigment A'],['secondary','Formülasyon · İkincil pigment B']]);
    const message=node('p','','muted full');fields.append(message);
    const masses={};
    for(const [key,label] of [['batch','Referans parti'],['amount','Referans preparat'],['balance','Aktif içermeyen dengeleme bileşeni'],['target','Hedef parti']]){
      const control=masses[key]=field(key,label+' (kg)','number');
      control.min=0;control.max=50000;control.step='any';
    }
    field('owner','Sorumlu rumuzu').maxLength=80;
    const confirm=field('confirmed','Aynı aktif, uyumlu ticari form ve uygun dengeleme bileşeni','select',[['','Kontrol bekliyor'],['yes','Doğruladım · Taslak olarak kaydet']]);
    const box=node('div',null,'callout full');box.style.whiteSpace='pre-line';box.setAttribute('role','status');fields.append(box);
    let snapshot=null;
    function useFormula(){
      snapshot=null;message.textContent='';
      for(const k of ['batch','amount','balance']){
        masses[k].readOnly=origin.value!=='manual';masses[k].value='';
      }
      if(origin.value==='manual')return;
      try{
        snapshot=captureAssay(origin.value);
        for(const k of ['batch','amount','balance'])masses[k].value=snapshot[k];
        message.textContent=snapshot.labels;
      }catch(e){message.textContent=e.message}
    }
    readAssay=()=>{
      if(origin.value!=='manual'){
        const next=captureAssay(origin.value);
        if(!snapshot||snapshot.key!==next.key)throw Error('Formülasyon değişti. Tartım kaynağını tekrar seçin.');
      }
      const input={origin:origin.value,sourceId:a.menu.value,alternativeId:b.menu.value,
        sourceSolids:a.solids.value||null,alternativeSolids:b.solids.value||null};
      for(const [k,v] of Object.entries(masses))input[k]=v.valueAsNumber;
      return ChemAssay.plan(current.events,input);
    };
    function preview(){
      confirm.value='';
      try{
        box.textContent=ChemAssay.lines(readAssay()).join('\n');box.className='callout callout-info full';
      }catch(e){box.className='callout callout-warn full';box.textContent=e.message}
    }
    origin.addEventListener('input',useFormula);
    for(const control of [a.menu,b.menu,a.solids,b.solids,origin,...Object.values(masses)])control.addEventListener('input',preview);
    preview();
  }
  function renderForm(){
    readAssay=null;
    dryingDraft=null;
    linkedStability=null;linkedColour=null;linkedInspection=null;recheck=null;linkedSpectrum=null;linkedClarity=null;
    fields.replaceChildren();
    const type=operation.value;
    el('projectHint').textContent='';
    el('projectSubmit').disabled=false;
    el('projectSubmit').textContent=current?'Kayda ekle':'Proje oluştur';
    if(type==='brief'){
      if(!current){
        field('title','Anonim proje adı').maxLength=90;
        field('account','Müşteri rumuzu (isteğe bağlı)').maxLength=50;
      }
      try{
        const data=capture();
        el('projectHint').textContent='Proje masasından kaydedilecek · '+[data.product,data.matrix,data.brief,conditions(data)].filter(Boolean).join(' · ');
      }catch(e){el('projectHint').textContent=e.message}
      return;
    }
    if(type==='offerTrial')return trialForm();
    const {samples,open,briefs}=summarize(current);
    if(type==='reference'){
      if(!prepared){
        el('projectHint').textContent='Araştırma defteri, pazar incelemesi, titrasyon veya Brix hesabından bir kayıt hazırlayın.';
        el('projectSubmit').disabled=true;
        return;
      }
      const versions=briefs.reverse().map(e=>[e.id,'#'+e.seq+' · '+[e.data.product||e.data.matrix||e.data.brief,e.data.market].filter(Boolean).join(' · ').slice(0,120)]);
      const target=field('briefId','Bağlanacak talep sürümü','select',[['','Talep seçin'],...versions]);
      if(['titration','brix'].includes(prepared.category)){
        const sample=field('sampleId',prepared.category==='brix'?'Brix numunesi':'Titrasyon numunesi','select',[['','Önce talep seçin']]);
        target.onchange=()=>{
          const candidates=samples.filter(s=>s.briefId===target.value);
          options(sample,[['',candidates.length?'Numune seçin':'Önce bu talebe numune ekleyin'],...candidates.map(s=>[s.id,s.code+' · '+s.lot])]);
        };
      }
      field('owner','Sorumlu rumuzu').maxLength=80;
      el('projectHint').textContent=['Seçili proje · '+current.title,'Bu kopya özel proje geçmişine ve açıksa şifreli eşitlemeye dahil olur. Gizli adları kaydetmeyin.',...ChemProjects.evidenceLines(prepared)].join('\n');
      const cancel=node('button','Hazırlanan kopyayı bırak','btn btn-sm');
      cancel.type='button';cancel.onclick=()=>{prepared=null;renderForm()};
      fields.append(cancel);
      return;
    }
    if(type==='sample'){
      field('briefId','Talep sürümü','select',briefs.reverse().map(e=>[e.id,'#'+e.seq+' · '+(e.data.product||e.data.matrix||e.data.brief).slice(0,60)]));
      const saved=recipes().filter(r=>r.id&&r.version);
      field('recipeId','Yerel formülasyon sürümü','select',[['','Bağlanmadı'],...saved.map(r=>[r.id,r.title+' · v'+r.version])]);
      field('code','Numune kodu');field('lot','Parti rumuzu');field('test','Deneme','select',Object.entries(tests));
      field('acceptance','Deneme koşulu ve kabul ölçütü','area');
      for(const [key,label] of [['maxDelta','En yüksek ΔE00'],['minRetention','En düşük retansiyon (%)']]){
        const input=field(key,label+' · İsteğe bağlı','number');
        input.min=0;input.step='any';input.required=false;
        if(key==='minRetention')input.max=100;
      }
      el('projectHint').textContent='Sayısal hedefler bu numunenin her saklama serisinde başlangıç gününe göre değerlendirilir. Sınırlar iç kontrol içindir.';
    }
    if(type==='drying'||type==='phase'||type==='observation'||type==='issue'||type==='stability'||type==='inspection'||type==='specification'){
      field('sampleId','İlgili numune','select',[['','Numune seçin'],...samples.map(s=>[s.id,s.code+' · '+s.lot])]);
      if(!samples.length)el('projectHint').textContent='Önce bir numune planı ekleyin.';
    }
    if(type==='consume'){
      const choices=[['','Seçin'],...samples.map(s=>[s.id,s.lot+' · '+s.code])];
      field('inputId','Girdi partisi ve numunesi','select',choices);
      field('sampleId','Hedef parti ve numunesi','select',choices);
      const kg=field('kg','Bu hedefe toplam kullanım (kg)','number');kg.step='any';kg.min=0;kg.max=50000;
      field('date','Kullanım tarihi','date').value=today();
      el('projectHint').textContent='Her iki parti için numune kaydı açın. Aynı girdinin bir hedefteki tüm kullanımlarını toplayıp tek kayıt girin.';
    }
    if(type==='unlink'){
      const graph=ChemProjects.lotGraph(current);
      field('linkId','Etkin bağlantı','select',[['','Bağlantı seçin'],...graph.active.map(e=>[e.id,
        '#'+e.seq+' · '+graph.samples.get(e.inputId).lot+' → '+graph.samples.get(e.sampleId).lot+' · '+e.kg+' kg'])]);
      field('reason','İptal gerekçesi','area').maxLength=300;
      el('projectHint').textContent='Önceki bağlantı geçmişte kalır. Doğru kullanım için yeni kayıt ekleyin.';
    }
    if(type==='marketLink'||type==='marketUnlink'){
      const linking=type==='marketLink';
      const choice=field('sampleId','Numune ve parti','select',[['','Numune seçin'],...samples.map(s=>[s.id,s.code+' · '+s.lot])]);
      const selected=field(linking?'referenceId':'linkId',linking?'Kaynak inceleme':'Etkin bağlantı','select',[]);
      const confirmation=linking?field('confirmed','Numune, ticari form, ülke, kategori ve amaç','select',
        [['','Kapsamı kontrol edin'],['yes','İnceleme bu numuneye ait']]):field('reason','Ayırma gerekçesi','area');
      if(!linking)confirmation.maxLength=300;
      const preview=node('div',null,'callout full');preview.style.whiteSpace='pre-line';preview.setAttribute('role','status');fields.append(preview);
      const hint=el('projectHint');
      let entries=[];
      function inspect(){
        confirmation.value='';
        preview.replaceChildren();
        const ref=entries.find(x=>x.key===selected.value)?.reference;
        if(!ref)return;
        const request=briefs.find(e=>e.id===ref.briefId);
        const review=MarketReview.sampleAssessment(ref.note.review,request.data.dosePct);
        preview.className='callout full '+(review.blocked?'callout-stop':review.warnings.length?'callout-warn':'callout-info');
        preview.textContent=['Talep #'+request.seq+' · '+(request.data.product||request.data.matrix||'Ürün')+
          ' · Hedef doz '+(request.data.dosePct==null?'belirtilmedi':'%'+request.data.dosePct),
          ...ChemProjects.evidenceLines(ref.note),...review.lines,...review.warnings,
          'Bağlantı incelemeyi kaydeder. Üretim veya mevzuat onayı vermez.'].join('\n');
      }
      function refresh(){
        const sample=samples.find(s=>s.id===choice.value);
        const active=sample?ChemProjects.marketLinks(current.events,sample.id):[];
        entries=!sample?[]:linking?current.events.filter(e=>e.type==='reference'&&e.note.category==='market'&&
          e.briefId===sample.briefId&&!active.some(x=>x.reference.id===e.id)).map(reference=>({key:reference.id,reference})):
          active.map(x=>({key:x.link.id,reference:x.reference}));
        options(selected,[['','İnceleme seçin'],...entries.map(({key,reference:r})=>[key,
          '#'+r.seq+' · '+r.note.region+' · '+r.note.review.country+' · '+r.note.review.category+' · '+r.note.review.identity])]);
        hint.textContent=!sample?'İnceleme yalnız numunenin talep sürümünden seçilebilir.':
          !entries.length?(linking?'Bağlanabilecek kayıt yok. Satış veya formülasyon incelemesini aynı talep sürümüne kaydedin.':'Bu numunede etkin bağlantı yok.'):
          linking?'Yasak ve sınır aşımı dahil bulgular teknik taslağa yansır. İlgili her pazarı ayrı inceleyin.':
          'Ayırma yalnız numune bağlantısını kaldırır. İnceleme ve gerekçe proje geçmişinde kalır.';
        inspect();
      }
      choice.onchange=refresh;selected.onchange=inspect;refresh();
    }
    if(type==='specification'){
      const choice=el('project_sampleId');
      const ref=field('reference','Belge rumuzu ve sürümü');ref.maxLength=100;
      const issued=field('date','Belge tarihi','date');
      const prior=field('previousId','Önceki sürüm','hidden');
      prior.parentElement.hidden=true;prior.required=false;
      const props=Object.entries(ChemProjects.specLabels).map(([k,label])=>{
        const c=field('spec_'+k,label);c.maxLength=240;c.required=false;
        return c;
      });
      function refresh(){
        const last=current.events.filter(e=>e.type==='specification'&&e.sampleId===choice.value).at(-1);
        prior.value=last?.id||'';
        for(const input of [ref,issued,...props])input.value='';
        el('projectHint').textContent=(last?'Son belge #'+last.seq+' · '+last.reference+' · '+last.date+'\n':'')+
          'Yalnız kaynak belgede belirtilen özellikleri girin. Yeni sürüm tüm alanların yerini alır. En az bir özellik gereklidir. Müşteri, tedarikçi ve fiyat bilgisi girmeyin.';
      }
      choice.onchange=refresh;refresh();
    }
    if(type==='assay')return assayForm();
    if(type==='inspection'){
      const basis=field('assayBasis','Analiz esası · Aktif madde hesabı için','select',[['','Diğer özellik'],...Object.entries(ChemAssay.bases)]);
      basis.required=false;
      field('date','Kontrol tarihi','date').value=today();
      const entries=[['specId','Spesifikasyon rumuzu ve revizyon'],['certId','COA rumuzu'],
        ['metric','Kontrol edilen özellik'],['coaLot','COA parti rumuzu'],
        ['specUnit','Şartname birimi'],['labUnit','Belge birimi'],
        ['specMethod','Şartname yöntem kodu'],['labMethod','Belge yöntem kodu'],
        ['low','Alt sınır · dahil'],['high','Üst sınır · dahil'],['measured','Belgedeki sonuç']];
      const inputs=entries.map(([name,label])=>{
        const control=field(name,label);
        control.maxLength=100;
        control.required=['specId','certId','metric'].includes(name);
        return control;
      });
      inputs.push(basis);
      const warning=node('div',null,'callout full');warning.setAttribute('role','status');fields.append(warning);
      function preview(){
        const sample=samples.find(s=>s.id===el('project_sampleId').value);
        try{
          const check=ChemProjects.inspectCertificate(Object.fromEntries(inputs.map(c=>[c.name,c.value])),sample);
          warning.textContent=check.label;
        }catch(e){warning.textContent=e.message}
      }
      for(const control of [...inputs,el('project_sampleId')])control.addEventListener('input',preview);
      preview();
      el('projectHint').textContent='Bir özellik için bir kayıt açın. Birimler ve yöntem kodları harf duyarlıdır. Binlik ayırıcı kullanmayın. Eksik veri ve < veya > ile bildirilen sonuçlar incelemeye kalır. Bu kayıt ürün kabul kararı vermez.';
    }
    if(type==='stability'){
      const selection=el('project_sampleId');
      const method=field('method','Metot, ışık kaynağı, gözlemci ve dalga boyu');
      const storage=field('storage','Sıcaklık, ambalaj ve saklama koşulu');
      const day=field('day','Deneme günü (başlangıç 0)','number');
      day.min=0;day.max=36500;
      for(const [key,label] of [['L','Numune L*'],['A','Numune a*'],['B','Numune b*'],['strength','E1% 1 cm (isteğe bağlı)']]){
        const input=field(key,label,'number');input.step='any';
        if(key==='strength'){input.required=false;input.min=0}
      }
      const ph=field('ph','Ölçülen pH (isteğe bağlı)','number');
      ph.min=0;ph.max=14;ph.step='any';ph.required=false;
      const standard=node('details',null,'field full');
      standard.append(node('summary','Başlangıç · Hedef renk ve berraklık (isteğe bağlı)'));
      const group=node('div',null,'form-grid');
      const reuse=node('select','','input');
      reuse.id='reuseTarget';
      const reuseLabel=node('label','Aynı talepteki standardı kullan','field');
      reuseLabel.append(reuse);
      standard.append(reuseLabel,group);
      function refreshStandards(){
        const selected=samples.find(s=>s.id===selection.value);
        const items=current.events.filter(e=>e.type==='stability'&&e.day===0&&e.target&&selected&&
          samples.some(s=>s.id===e.sampleId&&s.briefId===selected.briefId));
        reuseLabel.hidden=!items.length;
        options(reuse,[['','Standart ve koşul seçin'],...items.map(e=>[e.id,
          '#'+e.seq+' · '+e.target.code+' · '+e.method+' · '+e.storage])]);
      }
      refreshStandards();
      const controls=[];
      for(const [key,label] of [['targetCode','Standardın kodu'],['targetL','Hedef L*'],['targetA','Hedef a*'],['targetB','Hedef b*'],['targetLimit','Hedef ΔE00 üst sınırı (isteğe bağlı)']]){
        const input=field(key,label,key==='targetCode'?'text':'number');
        input.required=false;
        if(key==='targetCode')input.maxLength=64;
        else input.step='any';
        if(key==='targetLimit')input.min=0;
        group.append(input.parentElement);
        controls.push(input);
      }
      reuse.onchange=()=>{
        const source=current.events.find(e=>e.id===reuse.value);
        reuse.value='';
        if(!source?.target)return;
        const values=[source.target.code,...source.target.lab,source.target.limit??'',source.method,source.storage];
        const inputs=[...controls,method,storage];
        if(inputs.some((i,k)=>i.value!==''&&i.value!==String(values[k]))&&
            !confirm('Hedef renk, yöntem ve saklama koşulu seçilen seriyle değiştirilsin mi?'))return;
        inputs.forEach((i,k)=>i.value=values[k]);
        status.textContent='Hedef ve koşullar #'+source.seq+' kaydından alındı. Yeni numunenin kendi ölçümlerini kullanın.';
      };
      const fromQC=node('button','Kaliteden hedef CIELAB değerlerini al','btn btn-sm');
      const attach=node('button','Berraklık deneyini bağla','btn btn-sm');
      const info=node('p','','muted');
      fromQC.type=attach.type='button';
      fromQC.id='linkTarget';attach.id='linkClarity';
      standard.append(fromQC,attach,info);
      fields.append(standard);
      function clearTrial(){
        if(linkedClarity)ph.value='';
        linkedClarity=null;ph.readOnly=false;info.textContent='';attach.textContent='Berraklık deneyini bağla';
      }
      function toggleBaseline(){
        standard.hidden=day.value===''||Number(day.value)!==0;
        if(standard.hidden){
          controls.forEach(i=>i.value='');
          clearTrial();
        }
      }
      day.addEventListener('input',toggleBaseline);
      toggleBaseline();
      fromQC.onclick=()=>{
        const coords=['L','A','B'].map(k=>el('lab'+k+'1').value);
        if(el('qcSpace').value!=='cie'||coords.some(v=>v==='')){
          status.textContent='Önce kalite ekranında CIELAB standardının üç değerini girin.';return;
        }
        if(controls.slice(1,4).some(i=>i.value)&&!confirm('Hedef koordinatları değiştirilsin mi?'))return;
        coords.forEach((v,i)=>controls[i+1].value=v);
        status.textContent='Standart kodunu girin. Aydınlatıcı ve gözlemci dahil ölçüm koşullarını numuneyle karşılaştırın.';
      };
      attach.onclick=()=>{
        if(linkedClarity){clearTrial();return}
        try{
          const c=captureClarity();
          const sample=samples.find(s=>s.id===selection.value);
          if(!sample||c.sample!==sample.code)throw Error('Berraklık deneyi numune kodu eşleşmiyor.');
          if(ph.value!==''&&Number(ph.value)!==c.ph)throw Error('Numune pH değeri deneyle uyuşmuyor.');
          linkedClarity={sample:c.sample,method:c.method,ph:c.ph,before:c.before,after:c.after,limit:c.limit,dose:c.dose};
          ph.value=c.ph;ph.readOnly=true;
          info.textContent=sample.code+' · '+baselineText({clarity:linkedClarity})[0]+' · '+c.status.replace('failed','İnceleme gerekli').replace('screened','Ön tarama')+' · Parti ve yöntemi doğrulayın.';
          attach.textContent='Berraklık bağlantısını kaldır';
        }catch(e){status.textContent=e.message}
      };
      const strength=el('project_strength');
      const take=node('button','Kaliteden E1% ve ham ölçümü al','btn btn-sm');
      const detach=node('button','Ham ölçümü kaldır','btn btn-sm');
      const description=node('p','','field full');
      take.type=detach.type='button';take.id='linkSpectrum';detach.id='unlinkSpectrum';detach.hidden=true;
      function clearSpectrum(){
        linkedSpectrum=null;strength.value='';strength.readOnly=false;detach.hidden=true;description.textContent='';
      }
      take.onclick=()=>{
        try{
          if(!selection.value)throw Error('Önce numune seçin.');
          const data=ChemProjects.spectrum(checkedSpectro(selection.value,true).spectrum);
          if(strength.value!==''&&!confirm('E1% değeri yeni ölçümle değiştirilsin mi?'))return;
          linkedSpectrum=data.raw;
          strength.value=String(data.strength);strength.readOnly=true;detach.hidden=false;
          description.textContent=spectrumText(data.raw);
          status.textContent='Ölçüm kopyalandı. Numune kimliğini ve yöntemi doğrulayıp kayda ekleyin.';
        }catch(e){status.textContent=e.message}
      };
      detach.onclick=clearSpectrum;
      fields.append(take,detach,description);
      const copy=node('button','Kalite ekranından CIELAB değerlerini al','btn btn-sm');
      copy.type='button';copy.onclick=()=>{
        if(el('qcSpace').value!=='cie'){status.textContent='Bu seri yalnız CIELAB ölçümleri içindir.';return}
        const keys=['L','A','B'];
        const values=keys.map(k=>el('lab'+k+'2').value);
        if(values.some(v=>v==='')){status.textContent='Kalite ekranında numune ölçümü eksik.';return}
        keys.forEach((k,i)=>el('project_'+k).value=values[i]);
        status.textContent='Numune ve cihaz koşullarının seriyle aynı olduğunu doğrulayın.';
      };
      fields.append(copy);
      selection.onchange=()=>{
        clearSpectrum();ph.value='';
        const last=current.events.filter(e=>e.type==='stability'&&e.sampleId===selection.value).at(-1);
        method.value=last?.method||'';storage.value=last?.storage||'';
        day.value=last?'':'0';
        controls.forEach(i=>i.value='');clearTrial();refreshStandards();toggleBaseline();
        for(const key of ['L','A','B','strength'])el('project_'+key).value='';
      };
      el('projectHint').textContent='Aynı numune, yöntem ve saklama koşulunda 0. güne göre ΔE00 ve renk retansiyonu hesaplanır. Farklı bir koşul ayrı bir seri başlatır. Ölçümler raf ömrü garantisi sağlamaz.';
    }
    if(type==='phase')phaseForm(open);
    if(type==='drying'){
      const pick=el('project_sampleId');
      const code=field('runCode','Kurutma deneme kodu');code.maxLength=60;
      field('date','Deneme tarihi','date').value=today();
      const method=field('method','Kurutucu, proses koşulları ve analiz yöntemi','area');
      const confirmed=field('confirmed','Numune, tartım ve analiz esasları','select',
        [['','Doğrulama bekleniyor'],['yes','Verileri ve ölçüm esaslarını kontrol ettim']]);
      const hint=el('projectHint');
      const refresh=node('button','Proses ekranından yeniden al','btn btn-sm');
      refresh.type='button';refresh.id='refreshDrying';
      const back=node('button','Kurutma hesabına dön','btn btn-sm');
      back.type='button';back.onclick=()=>{navigate('prod');el('sdMode').focus()};
      fields.append(refresh,back);
      function update(){
        dryingDraft=null;confirmed.value='';el('projectSubmit').disabled=true;
        if(!samples.length){hint.textContent='Önce bir numune planı oluşturun.';return}
        try{
          const {reading}=captureDrying();
          hint.textContent=['Proses ekranından alınan taslak · Ölçüm yoksa sonuçlar eksik kalır.',
            ...dryingDetails(reading),...ChemDrying.allocations(current.events,reading).map(x=>x.message),
            'Renk hesabında aynı yöntem ve olduğu haliyle numune esası gerekir.'].join('\n');
          dryingDraft=reading;
          el('projectSubmit').disabled=false;
        }catch(err){hint.textContent='Proses ekranında kurutma hesabını tamamlayın. '+err.message}
      }
      pick.onchange=()=>{
        confirmed.value='';code.value='';method.value='';
        status.textContent=pick.value?'Kurutma taslağının bu numune ve partiye ait olduğunu kontrol edin.':'';
      };
      refresh.onclick=update;update();
    }
    if(type==='observation'){
      field('date','Ölçüm tarihi','date').value=today();
      const method=field('method','Yöntem ve ölçüm koşulları','area');
      const result=field('result','Sonuç, birim ve bulgu','area');
      for(const [id,label,read] of [['projectSpectro','Son spektrofotometre ölçümünü getir',captureSpectro],
          ['projectPhase','Emülsiyon pilotunu getir',capturePhase]]){
        const copy=node('button',label,'btn btn-sm');
        copy.type='button';copy.id=id;
        copy.onclick=()=>{
          const sample=el('project_sampleId');
          try{
            if(!sample.value)throw Error('Önce ölçümün ait olduğu numuneyi seçin.');
            const data=id==='projectSpectro'?checkedSpectro(sample.value):read();
            if((method.value||result.value)&&!confirm('Düzenlenen alanlar yeni ölçümle değiştirilsin mi?'))return;
            method.value=data.method;result.value=data.result;
            status.textContent='Ölçüm taslağı · '+sample.selectedOptions[0].textContent+' · Tarih, yöntem ve numune kimliğini kontrol edip kayda ekleyin.';
          }catch(e){status.textContent=e.message}
        };
        fields.append(copy);
      }
      const pick=el('project_sampleId');
      let previous=pick.value;
      pick.onchange=()=>{
        if((method.value||result.value)&&!confirm('Numune değiştiğinde ölçüm taslağı temizlenir. Devam edilsin mi?')){
          pick.value=previous;return;
        }
        previous=pick.value;method.value='';result.value='';status.textContent='';
      };
    }
    if(type==='issue'){
      const kind=field('kind','Bulgu türü','select',Object.entries(guidance).map(([id,v])=>[id,v[0]]));
      function guide(){
        const [,cause,check,correct,prevent]=guidance[kind.value];
        el('projectHint').textContent=['Olası neden · '+cause,'Doğrulama · '+check,'İlk değerlendirme · '+correct,'Önleme · '+prevent].join('\n');
      }
      kind.onchange=guide;guide();
      field('finding','Sapma veya şikâyet','area');
      field('containment','Gerçekleştirilen ilk önlem ve etkilenen kapsam','area');
    }
    if(type==='plan'||type==='verify'){
      const available=open.filter(e=>type==='plan'||current.events.filter(a=>a.issueId===e.id).at(-1)?.type==='plan');
      field('issueId','Açık uygunsuzluk','select',[['','Kayıt seçin'],...available.map(e=>[e.id,'#'+e.seq+' · '+e.finding.slice(0,70)])]);
      if(!available.length)el('projectHint').textContent=type==='plan'?'Açık uygunsuzluk bulunmuyor.':'Etkinlik kontrolü bekleyen plan yok.';
      if(type==='plan'){
        field('cause','Doğrulanan kök neden');field('proof','Doğrulama yöntemi ve kanıt');
        field('corrective','Düzeltici faaliyet','area');field('preventive','Önleyici faaliyet','area');
      }else{
        field('effective','Etkinlik kararı','select',[['','Karar seçin'],['no','Etkin değil, yeniden planla'],['yes','Etkinlik doğrulandı']]);
        field('evidence','Kontrol yöntemi, tarih ve etkinlik kanıtı','area');
        const issue=el('project_issueId');
        const follow=field('followUpId','Faaliyet sonrası renk denemesi','select',[]);
        follow.required=false;follow.parentElement.hidden=true;
        const applied=field('implementedAt','Faaliyetin uygulandığı tarih ve saat · yerel','datetime-local');
        const observed=field('observedAt','Tekrar ölçüm tarihi ve saati · yerel','datetime-local');
        const comparison=node('div','','field full callout callout-info');
        comparison.id='phaseComparison';comparison.setAttribute('role','status');fields.append(comparison);
        let matches=[];
        const decision=el('project_effective');
        function selectMeasurement(){
          const match=matches.find(x=>x.event.id===follow.value);
          for(const input of [applied,observed]){
            input.step=1;input.value='';input.required=!!match;input.disabled=!match;
            input.parentElement.hidden=!match;
          }
          decision.value='';decision.querySelector('[value=yes]').disabled=!!match&&!match.within;
          el('project_evidence').value='';
          comparison.hidden=!match;
          comparison.textContent=match?phaseComparison(match.source,match.event)+' · Kayıt '+new Date(match.event.at).toLocaleString('tr-TR'):'';
          comparison.className='field full callout '+(match&&!match.within?'callout-warn':'callout-info');
        }
        follow.onchange=selectMeasurement;
        selectMeasurement();
        issue.onchange=()=>{
          el('project_effective').value='';el('project_evidence').value='';
          const item=available.find(e=>e.id===issue.value);
          const phase=item?.criterion==='separation';
          follow.parentElement.hidden=!item?.trialId&&!phase;
          follow.parentElement.querySelector('label').textContent=phase?'Faaliyet sonrası faz ölçümü':'Faaliyet sonrası renk denemesi';
          const plan=current.events.filter(e=>e.issueId===item?.id).at(-1);
          matches=ChemProjects.phaseFollowUps(current.events,item,plan);
          follow.value='';
          selectMeasurement();
          if(phase){
            options(follow,[['','Harici kanıtı metinde belirtin'],...matches.map(m=>[m.event.id,
              '#'+m.event.seq+' · '+m.sample.code+' / '+m.sample.lot+' · %'+phaseValue(m.after)+' · '+(m.within?'Sınır içinde':'Sınır aşıldı')])]);
            const ref=current.events.find(e=>e.id===item.stabilityId);
            el('projectHint').textContent='Plan #'+plan.seq+' · '+new Date(plan.at).toLocaleString('tr-TR')+
              ' · '+ref.method+' · '+ref.reading.hours+' saat · '+ref.reading.temp+' °C. '+
              'Aynı talep sürümünde plan sonrası açılan yeni numuneyi kullanın. Faz ayrılması takibinde bu planın koşullarını seçin. '+
              'Etkinlik için uygulamadan itibaren tam bekleme süresini doğrulayın. Bağlı ölçüm yoksa harici kanıtı ve tarihini belirtin.';
            return;
          }
          const choices=ChemProjects.followUpTrials(current.events,item,plan);
          options(follow,[['','Ayrı kanıtı metinde belirtin'],...choices.map(e=>{
            const c=e.record.colour;
            return [e.id,'#'+e.seq+' · '+c.sampleCode+' · '+c.metric+' '+Number(c.distance.toPrecision(7))+' · '+(c.within?'Sınır içinde':'Sınır aşıldı')];
          })]);
          el('projectHint').textContent=item?.trialId?'Aynı talep, kontrol, yöntem ve sınırla plan sonrasında yapılan ölçümler listelenir. Karar için uygulanan faaliyeti ve kanıtı açıklayın.':'';
        };
      }
    }
    field('owner','Sorumlu rol / rumuz');
    if(['sample','plan','issue'].includes(type))field('due','Termin','date');
  }
  function phaseValues(){
    const reading={type:el('project_direction').value};
    for(const k of ['oil','water','total','layer','hours','temp','limit']){
      const input=el('project_'+k);
      reading[k]=input.value===''&&!input.validity.badInput?null:input.valueAsNumber;
    }
    return reading;
  }
  function phaseForm(open){
    const sample=el('project_sampleId');
    const start=field('startId','Deneme serisi','select',[['','Yeni seri']]);
    start.required=false;
    const method=field('method','Tüp ve yöntem kodu');method.maxLength=100;
    const band=field('band','Tek tabakanın konumu ve niteliği','select',[['','Seçin'],...Object.entries(ChemProjects.phaseBands)]);
    const direction=field('direction','Hedef emülsiyon','select',[['','Seçin'],['O/W','O/W · Sürekli su'],['W/O','W/O · Sürekli yağ']]);
    const repeatPlans=open.flatMap(issue=>{
      if(issue.criterion!=='separation')return [];
      const plan=current.events.filter(e=>e.issueId===issue.id).at(-1);
      const context=ChemProjects.phaseContext(current.events,issue,plan);
      return context?[{...context,plan}]:[];
    });
    const values={};
    for(const [k,label] of Object.entries({oil:'Yağ ön karışımı (kg)',water:'Su ön karışımı (kg)',total:'Tüp dolum yüksekliği (mm)',
      temp:'Saklama sıcaklığı (°C)',limit:'İç üst sınır (%) · isteğe bağlı',hours:'Toplam bekleme (saat)',layer:'Tabaka yüksekliği (mm)'})){
      const input=values[k]=field(k,label,'number');
      input.step='any';input.min=k==='temp'?-60:0;
      if(k==='limit'){input.max=100;input.required=false}
    }
    const verifyInputs=field('confirmPhase','Tekrar denemesi koşulları','select',[
      ['','Koşulları kontrol edin'],['yes','Tüp, yöntem ve deney koşullarını doğruladım']]);
    verifyInputs.parentElement.hidden=true;verifyInputs.disabled=true;
    const copy=node('button','Proses ekranındaki pilotu getir','btn btn-sm');
    copy.type='button';copy.id='phaseImport';
    const output=node('div','','field full callout callout-info');output.id='phasePreview';
    output.setAttribute('role','status');fields.append(copy,output);
    function preview(){
      try{
        const data=ChemProjects.phaseResult(phaseValues());
        output.textContent=data.result;
        output.className='field full callout '+(data.exceeds?'callout-warn':'callout-info');
      }catch(err){output.className='field full callout callout-info';output.textContent=err.message}
    }
    function loadReading(r,repeat){
      direction.value=r?.type??'';
      for(const [k,input] of Object.entries(values)){
        const variable=k==='hours'||k==='layer';
        input.readOnly=repeat&&!variable;
        input.value=repeat&&variable?'':r?.[k]??'';
      }
      preview();
    }
    for(const input of [direction,...Object.values(values)])input.addEventListener('input',preview);
    copy.onclick=()=>{
      try{
        if(!sample.value)throw Error('Önce numuneyi seçin.');
        const {reading}=capturePhase();
        if((direction.value||Object.values(values).some(x=>x.value!==''))&&!confirm('Girdiğiniz ölçümler pilot verileriyle değiştirilsin mi?'))return;
        loadReading(reading,false);
        status.textContent='Taslak · '+sample.selectedOptions[0].textContent+' · Numune, tüp ve tabaka kimliğini kaydetmeden önce kontrol edin.';
      }catch(err){status.textContent=err.message}
    };
    start.onchange=()=>{
      const linked=repeatPlans.find(x=>'plan:'+x.plan.id===start.value);
      const ref=linked?.source||current.events.find(e=>e.type==='phase'&&e.id===start.value);
      verifyInputs.parentElement.hidden=verifyInputs.disabled=!linked;
      verifyInputs.value='';
      direction.disabled=band.disabled=method.readOnly=copy.hidden=!!ref;
      method.value=ref?.method??'';band.value=ref?.band??'';
      loadReading(ref?.reading,!!ref);
      values.hours.readOnly=!!linked;
      if(linked){
        values.hours.value=ref.reading.hours;
        status.textContent='Plan #'+linked.plan.seq+' · Önceki koşullar getirildi. Yeni numunenin tabaka yüksekliğini ölçüp kaydedin. Etkinlik kontrolünde bu ölçümü ayrıca seçin.';
        preview();return;
      }
      status.textContent=ref?'İlk gözlem '+ref.reading.hours+' saat. Aynı tüp için toplam bekleme süresini ve yeni yüksekliği girin.':'';
    };
    sample.onchange=()=>{
      const refs=current.events.filter(e=>e.type==='phase'&&!e.startId&&e.sampleId===sample.value);
      const planned=repeatPlans.filter(x=>x.samples.some(s=>s.id===sample.value)&&
        !refs.some(e=>e.method===x.source.method&&e.band===x.source.band));
      options(start,[['','Yeni seri'],...planned.map(x=>['plan:'+x.plan.id,'Plan #'+x.plan.seq+' · Tekrar · '+x.source.method+' · '+
        ChemProjects.phaseBands[x.source.band]+' · '+x.source.reading.hours+' saat']),...refs.map(e=>[e.id,'#'+e.seq+' · '+e.method+' · '+ChemProjects.phaseBands[e.band]+' · '+e.reading.temp+' °C'])]);
      start.onchange();
    };
    el('projectHint').textContent='Sabit kesitli tüpte aynı tabakayı izleyin. Ayrılma gözlenmediyse 0 mm girin. Oran = 100 × tabaka / dolum yüksekliği. İç sınırı deney planından alın. Bu ölçüm raf ömrü veya kök neden göstermez.';
    preview();
  }
  const sync=ChemSync.mount({selected:()=>current,store:db,reload:load,form});
  function renderTrace(){
    const menu=el('traceOrigin'),output=el('traceResult');
    const graph=current?ChemProjects.lotGraph(current):null;
    const lots=[...new Set([...(graph?.samples.values()||[])].map(s=>s.lot))];
    const selected=menu.dataset.project===current?.id?menu.value:'';
    menu.dataset.project=current?.id||'';
    options(menu,[['','Parti seçin'],...lots.map(lot=>[lot,lot])],selected);
    menu.onchange=()=>{
      const origin=menu.value;
      if(!origin||!graph){output.textContent='Kullanım kaydı eklemek için önce projede numune oluşturun.';return}
      const inputs=graph.inputs(origin),outputs=graph.outputs(origin);
      const lines=['Kaynak partiler · '+(inputs.join(', ')||'Kayıt yok'),
        'Etkilenebilecek partiler · '+(outputs.join(', ')||'Kayıt yok')];
      const outgoing=graph.forward.get(origin)||[];
      if(outgoing.length)lines.push('Doğrudan kullanılan toplam · '+outgoing.reduce((n,e)=>n+e.link.kg,0).toLocaleString('tr-TR',{maximumSignificantDigits:10})+' kg');
      const {open,pending}=summarize(current);
      const tracked=new Set([origin,...inputs,...outputs]);
      for(const e of graph.active){
        const from=graph.samples.get(e.inputId).lot,to=graph.samples.get(e.sampleId).lot;
        if(tracked.has(from)&&tracked.has(to))lines.push('#'+e.seq+' · '+from+' → '+to+' · '+e.kg+' kg · '+e.date);
      }
      for(const issue of [...open,...pending]){
        const s=graph.samples.get(issue.sampleId);
        if(tracked.has(s.lot))lines.push(s.lot+' · #'+issue.seq+' · '+(issue.type==='issue'?'Açık uygunsuzluk':'Bekleyen COA kontrolü'));
      }
      output.textContent=lines.join('\n');
    };
    menu.onchange();
  }
  let selectedRuns=null;
  function dryingComparison(trends,report,samples){
    const records=new Map(samples.map(s=>[s.id,s]));
    const groups=new Map();
    for(const run of current.events.filter(e=>e.type==='drying')){
      const revision=records.get(run.sampleId).briefId;
      if(!groups.has(revision))groups.set(revision,[]);
      groups.get(revision).push(run);
    }
    const revisions=current.events.filter(e=>e.type==='brief'&&groups.get(e.id)?.length>=2).reverse();
    if(!revisions.length)return;
    const panel=node('section','','storagePair');
    panel.id='dryerCompare';
    const title='Kurutma denemelerini karşılaştır';
    panel.append(node('h3',title,'card-title'),
      node('p','Aynı talep sürümünden iki kayıt seçin. Seçili çift takip raporuna yansır.','muted'));
    const pick=(key,label)=>{
      const wrap=node('label',label,'field'),menu=node('select','','input');
      menu.id='dryer'+key;
      wrap.append(menu);panel.append(wrap);return menu;
    };
    const group=pick('Revision','Talep sürümü'),a=pick('Left','A · Referans'),b=pick('Right','B · Karşılaştırma');
    const output=node('div'),copy=node('span');
    output.id='dryerComparison';output.setAttribute('role','status');
    panel.append(output);trends.append(panel);report.append(copy);
    const remember=selectedRuns?.project===current.id?selectedRuns:null;
    options(group,revisions.map(r=>[r.id,'Talep #'+r.seq+' · '+groups.get(r.id).length+' deneme']),remember?.revision);
    const name=e=>'#'+e.seq+' · '+e.runCode+' · '+records.get(e.sampleId).code+' · '+e.date;
    const choices=()=>groups.get(group.value).map(e=>[e.id,name(e)]);
    function draw(){
      selectedRuns={project:current.id,revision:group.value,left:a.value,right:b.value};
      const pair=ChemDrying.compareTrials(current.events,a.value,b.value);
      const summary=[title+' · Talep #'+revisions.find(r=>r.id===group.value).seq];
      output.replaceChildren();
      function note(s,style){
        output.append(node('p',s,style));summary.push(s);
      }
      for(const [label,t] of [['A',pair.a],['B',pair.b]]){
        const details=ChemDrying.lines(t).filter(([k])=>['Taşıyıcı','Kuru bileşenler','Görünür viskozite','Cam geçişi','Taşıyıcı incelemesi','Nem deneyi'].includes(k));
        note(label+' · '+name(t.run)+' · '+t.run.method+' · Besleme KM %'+t.result.solids.toFixed(2)+' · '+
          details.map(([k,v])=>k+' '+v).join(' · '),'muted');
      }
      const fmt=v=>v==null?'—':v.toLocaleString('tr-TR',{maximumSignificantDigits:5});
      const row=(...cells)=>{
        const line=node('div',null,'comparison');
        cells.forEach((s,i)=>line.append(node(i?'span':'strong',s)));
        output.append(line);summary.push(cells.join(' · '));
      };
      row('Ölçüt','A (%)','B (%)','B − A (puan)');
      for(const [key,label] of [['dryRecovery','Kuru madde geri kazanımı'],['retained','Kuru bazda renk retansiyonu'],
        ['colourRecovery','Toplanan renk payı'],['massChange','Nem deneyinde kütle değişimi']]){
        const value=t=>key==='massChange'?t.assessment?.massChange:t.result[key];
        if(key==='massChange'&&value(pair.a)==null&&value(pair.b)==null)continue;
        row(label,fmt(value(pair.a)),fmt(value(pair.b)),fmt(pair.delta[key]));
      }
      if(pair.reason)note('Renk farkı hesaplanmadı. '+pair.reason,'callout callout-warn');
      for(const msg of pair.notices)note(msg,'callout callout-info');
      note('— Eksik veya karşılaştırılamayan ölçüm. Farklar yüzde puandır. Taşıyıcı etkisini ayırmak için diğer proses koşullarını sabit tutun.','muted');
      copy.textContent='\\n\\n'+summary.join('\\n');
    }
    function setB(prefer){
      const rest=choices().filter(([id])=>id!==a.value);
      options(b,rest,prefer||rest.at(-1)[0]);draw();
    }
    function reset(saved){
      options(a,choices(),saved?.left);setB(saved?.right);
    }
    group.onchange=()=>reset(null);
    a.onchange=()=>setB(b.value);
    b.onchange=draw;
    reset(remember);
  }
  function compareStandards(trends,lines){
    const groups=ChemProjects.compareTargets(current);
    if(!groups.length)return;
    const panel=node('section','','storagePair');
    panel.id='targetComparison';
    const title='Aynı renk standardına göre numuneler';
    const hint='Hedefe en yakın üç ölçüme kadar gösterilir. Sıralama yalnız renk farkına göredir. Doz, pH ve kabul ölçütlerini ayrıca inceleyin.';
    panel.append(node('h3',title,'card-title'),node('p',hint,'muted'));
    lines.push(title,hint);
    const fmt=v=>v==null?'eksik':Number(v.toFixed(4)).toLocaleString('tr-TR',{maximumFractionDigits:4});
    for(const group of groups){
      const revision=current.events.find(e=>e.id===group.briefId);
      const heading=['Talep #'+revision.seq,group.target.code,group.method,group.storage,'Gün '+group.day,
        group.items.length+' / '+group.count+' numune'].join(' · ');
      panel.append(node('strong',heading));lines.push(heading);
      for(const {sample,point,offset,initial} of group.items){
        const name=sample.code+' · '+sample.lot+(sample.recipe?' · Reçete v'+sample.recipe.version:'');
        const result=[name,'Hedef ΔE00 '+fmt(point.targetDelta),'Başlangıca göre ΔE00 '+fmt(point.delta),
          'Numune − hedef (ΔL*, Δa*, Δb*) '+offset.map(fmt).join(' / '),
          'pH '+fmt(point.ph),'Retansiyon '+(point.retention===null?'eksik':'%'+fmt(point.retention)),
          initial?'Başlangıç %'+fmt(initial.dose)+' · '+fmt(initial.after)+' NTU / üst sınır '+fmt(initial.limit):'Başlangıç NTU deneyi yok',
          ...point.flags].join(' · ');
        panel.append(node('p',result));lines.push(result);
      }
    }
    trends.append(panel);
  }
  function comparePanel(trends,refs){
    if(refs.length<2)return;
    const groups=new Map();
    for(const ref of refs){
      const key=JSON.stringify([ref.sampleId,ref.method,ChemProjects.opticalKey(ref)]);
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push(ref);
    }
    const pairs=[...groups.values()].filter(g=>g.length>1);
    if(!pairs.length){
      trends.append(node('p','Karşılaştırma için aynı numune ve ölçüm yöntemiyle ikinci saklama koşulunu girin.','muted'));
      return;
    }
    const panel=node('div','','storagePair');
    panel.append(node('h3','Saklama koşullarını karşılaştır','card-title'));
    const select=label=>{
      const wrap=node('label',label,'field'),menu=node('select','','input');
      wrap.append(menu);panel.append(wrap);return menu;
    };
    const group=select('Numune ve yöntem'),left=select('A koşulu'),right=select('B koşulu');
    group.id='storageGroup';left.id='storageLeft';right.id='storageRight';
    const metric=select('Grafik ölçütü');
    metric.id='storageMetric';
    options(metric,[['delta','Başlangıca göre ΔE00'],['retention','E1% retansiyonu (%)'],['ph','Ölçülen pH']]);
    const result=node('div');result.id='storageComparison';result.setAttribute('role','status');panel.append(result);
    options(group,pairs.map(([a],i)=>{
      const sample=current.events.find(s=>s.id===a.sampleId);
      return [String(i),sample.code+' · '+a.method+(a.spectrum?' · '+a.spectrum.wavelength+' nm':' · Elle giriş')];
    }));
    function draw(){
      const {paired,unmatched}=ChemProjects.compareStorage(current,left.value,right.value);
      result.replaceChildren();
      const fmt=v=>v==null?'ölçüm yok':v.toLocaleString('tr-TR',{maximumFractionDigits:4});
      result.append(node('p','Her koşul kendi 0. gününe göre hesaplanır. Sadece ortak günler gösterilir. Eşleşmeyen ölçüm sayısı '+unmatched+'.'));
      if(paired.length===1)result.append(node('strong','Ortak takip günü yok. Yalnız başlangıç ölçümü mevcut.'));
      const scale=paired.reduce((m,row)=>Math.max(m,row.left[metric.value]??0,row.right[metric.value]??0),metric.value==='ph'?14:metric.value==='retention'?100:0);
      for(const row of paired){
        const item=node('div');
        item.append(node('strong','Gün '+row.day+' · Koşullar arası ΔE00 '+fmt(row.between)));
        for(const [label,data,color] of [['A',row.left,'#118579'],['B',row.right,'#5783d3']]){
          const v=data[metric.value];
          item.append(node('div',label+' · '+fmt(v)+(v!==null&&metric.value==='retention'?' %':'')));
          if(v!==null){
            const bar=node('div','','pairBar'),fill=node('span');
            fill.style.width=(scale?v/scale*100:0)+'%';fill.style.background=color;bar.append(fill);item.append(bar);
          }
        }
        item.append(node('p',row.retentionGap===null?'Retansiyon farkı hesaplanamadı.':'A − B retansiyon farkı '+fmt(row.retentionGap)+' yüzde puan','muted'));
        result.append(item);
      }
      result.append(node('small','Gözlemlerden raf ömrü veya nedensellik çıkarılmaz.'));
    }
    function chooseRight(){
      options(right,pairs[group.value].filter(e=>e.id!==left.value).map(e=>[e.id,e.storage]),right.value);
      draw();
    }
    group.onchange=()=>{
      options(left,pairs[group.value].map(e=>[e.id,e.storage]));
      chooseRight();
    };
    left.onchange=chooseRight;right.onchange=metric.onchange=draw;
    group.onchange();
    trends.prepend(panel);
  }
  let sheetProject=null,returnToSheet=null;
  function showSheet(sample){
    navigate('report');
    el('reportScope').value='tds';
    el('reportScope').dispatchEvent(new Event('change'));
    renderSheet(sample);
    el('tdsBrief').focus();
  }
  function openRecheck(event,confirmed=false){
    if(!confirmed&&!confirm('Açık işlem formunun yerine aynı numune için yeni bir kontrol hazırlansın mı?'))return;
    operation.value='inspection';renderForm();recheck=event;
    for(const k of ['sampleId','metric','specId','specUnit','specMethod','low','high'])el('project_'+k).value=event[k];
    el('project_assayBasis').value=event.assayBasis||'';
    el('project_metric').readOnly=true;
    field('reason','Tekrar kontrol gerekçesi','area').maxLength=300;
    el('project_sampleId').dispatchEvent(new Event('input'));
    el('project_certId').focus();
  }
  el('backToSheet').onclick=()=>{
    const sample=current?.events.find(e=>e.type==='sample'&&e.id===returnToSheet?.sample);
    if(sample&&current.id===returnToSheet.project)showSheet(sample);
  };
  function sheetStep(step,selected,project){
    if(project!==current)return;
    const {kind,id}=step;
    const view=['trace','record','reading'].includes(kind);
    if(!view&&operation.value!=='brief'&&!confirm('Açık işlem taslağı yerine seçili inceleme adımı hazırlansın mı?'))return;
    returnToSheet={project:project.id,sample:selected.id};
    const back=el('backToSheet');
    back.textContent=selected.code+' · Teknik veri sayfasına dön';back.hidden=false;
    navigate('projects');
    if(kind==='trace'){
      const menu=el('traceOrigin');
      el('traceDesk').open=true;menu.value=selected.lot;menu.onchange();menu.focus();
      return;
    }
    if(view){
      const row=[...el('tab-projects').querySelectorAll('[data-reading],[data-entry]')]
        .find(r=>kind==='reading'?r.dataset.reading===id:r.dataset.entry===id);
      if(row){row.tabIndex=-1;row.focus();row.scrollIntoView({block:'center'})}
      return;
    }
    if(kind==='recheck')return openRecheck(project.events.find(e=>e.id===id),true);
    operation.value=kind;renderForm();
    const issue=kind==='plan'||kind==='verify';
    const pick=el(issue?'project_issueId':'project_sampleId');
    pick.value=issue?id:selected.id;
    pick.dispatchEvent(new Event('input'));pick.dispatchEvent(new Event('change'));
    const focus={specification:'reference',inspection:'specId',plan:'cause',verify:'effective',
      marketLink:'referenceId',marketUnlink:'linkId'}[kind];
    el('project_'+focus).focus();
  }
  function renderSheet(target=null){
    const revision=el('tdsBrief'),sample=el('tdsSample'),sheet=el('tdsSheet'),status=el('tdsStatus');
    const same=sheetProject===current?.id;
    const previousRevision=target?.briefId||(same?revision.value:'');
    const previousSample=target?.id||(same?sample.value:'');
    sheetProject=current?.id;
    sheet.replaceChildren();sheet.hidden=true;el('tdsActions').replaceChildren();
    el('btnCopyReport').disabled=true;el('btnPrintReport').disabled=true;
    const events=current?.events||[];
    options(revision,[['','Talep seçin'],...events.filter(e=>e.type==='brief').reverse().map(e=>
      [e.id,'#'+e.seq+' · '+(e.data.product||e.data.matrix||'Talep')])],previousRevision);
    const samples=events.filter(e=>e.type==='sample'&&e.briefId===revision.value);
    options(sample,[['','Numune seçin'],...samples.map(s=>[s.id,s.code+' · '+s.lot])],previousSample);
    revision.disabled=!current;sample.disabled=!samples.length;
    status.textContent=!current?'Önce bir takip projesi seçin.':!revision.value?'Proje · '+current.title+' · Talep sürümünü seçin.':
      !samples.length?'Bu sürüme bir numune bağlayın.':'Belgeyi paylaşmadan önce içerik ve gizliliği inceleyin. İç kullanım için taslaktır.';
    if(!current||!sample.value)return null;
    try{
      const project=current;
      const selected=samples.find(s=>s.id===sample.value);
      const result=ChemProjects.technicalSheet(project,revision.value,sample.value);
      for(const step of result.actions){
        const btn=node('button',step.label,'btn btn-sm');
        btn.type='button';btn.dataset.step=step.kind;btn.onclick=()=>sheetStep(step,selected,project);
        el('tdsActions').append(btn);
      }
      sheet.append(node('h2',result.title,'card-title'),node('div',result.identity,'sheetIdentity'),
        node('p',result.notice,'callout callout-info'));
      const grid=node('div',null,'sheetSections');
      for(const {heading,rows} of result.sections){
        const part=node('section');part.append(node('h3',heading));
        for(const row of rows)part.append(node('p',row));
        grid.append(part);
      }
      sheet.append(grid);
      if(result.warnings.length){
        const warn=node('div',null,'callout callout-warn'),list=node('ul');
        for(const w of result.warnings)list.append(node('li',w));
        warn.append(node('strong','İnceleme gerekenler'),list);sheet.append(warn);
      }
      sheet.hidden=false;
      el('btnCopyReport').disabled=false;el('btnPrintReport').disabled=false;
      return result;
    }catch(e){status.textContent=e.message;return null}
  }
  el('tdsBrief').onchange=()=>{el('tdsSample').value='';renderSheet()};
  el('tdsSample').onchange=()=>renderSheet();
  function render(){
    if(current?.id!==returnToSheet?.project){returnToSheet=null;el('backToSheet').hidden=true}
    if(el('reportScope').value==='tds')renderSheet();
    sync.changed();
    renderTrace();
    options(select,[['','Yeni proje'],...list.map(p=>[p.id,p.title+' · '+(p.account||'İç çalışma')])],current?.id||'');
    const saved=operation.value;
    options(operation,current?Object.entries(labels):[['brief','Yeni talep']],saved);
    const history=el('projectHistory');
    history.replaceChildren();
    const trends=el('projectTrends');
    trends.replaceChildren();
    el('exportProject').disabled=!current;
    const counts=list.map(summarize);
    const open=counts.flatMap(p=>p.open);
    const late=open.filter(i=>{
      const parent=list.find(p=>p.events.includes(i));
      const plan=parent.events.filter(e=>e.issueId===i.id&&e.type==='plan').at(-1);
      return (plan?.due||i.due)<today();
    }).length;
    const metrics=[list.length,counts.reduce((a,c)=>a+c.samples.length,0),open.length,late];
    const summary=metrics.map((v,i)=>v+' '+['proje','numune','açık uygunsuzluk','gecikmiş takip'][i]).join(' · ');
    const queue=counts.reduce((n,group)=>n+group.pending.length,0);
    const colourQueue=counts.reduce((n,group)=>n+group.exceptions.filter(x=>!x.issue).length,0);
    const stabilityQueue=counts.reduce((n,x)=>n+x.review.pending,0);
    const missing=counts.reduce((n,x)=>n+x.review.missing,0);
    const pending=[queue+' işlem bekleyen COA kontrolü',colourQueue+' incelenecek pilot renk sapması',
      stabilityQueue+' incelenecek stabilite sapması',missing+' hesaplanamayan retansiyon'];
    const tracking=el('dashboardTracking');
    tracking.replaceChildren();
    for(const value of [...summary.split(' · '),...pending]){
      const stat=document.createElement('span');
      stat.textContent=value;
      if(tracking.childElementCount>=2&&!value.startsWith('0 '))stat.className='needs-review';
      tracking.append(stat);
    }
    el('projectMetrics').replaceChildren(...metrics.map((value,i)=>{
      const card=node('div',null,'kpi-box');
      card.append(node('span',['Projeler','Numuneler','Açık uygunsuzluk','Gecikmiş takip'][i],'muted'),node('div',String(value),'kpi-val'));
      return card;
    }));
    const report=el('trackedProjectReport');
    report.textContent='';
    if(current){
      const {latest,samples,open,exceptions,review}=counts[list.indexOf(current)]||summarize(current);
      const stabilityLines=[];
      const allocations=ChemDrying.allocations(current.events);
      for(const group of allocations){
        if(group.status!=='within')trends.append(node('p',group.message,'callout callout-warn'));
      }
      const references=current.events.filter(e=>e.type==='stability'&&e.day===0);
      compareStandards(trends,stabilityLines);
      comparePanel(trends,references);
      function renderChecks(box,sample,point,time,method,condition){
        for(const check of point.checks){
          if(check.status==='inside')continue;
          const missing=check.status==='missing';
          const decision=missing?'Ölçümü kontrol edin':check.issueId?
            (check.closed?'Etkinlik doğrulandı':'Uygunsuzluk açık')+' #'+check.issueSeq:'İnceleme bekliyor';
          const value=missing?'hesaplanamadı':String(check.value).replace('.',',');
          const rule=check.label+' · '+value+' · Koşul '+(check.lower?'≥ ':'≤ ')+String(check.limit).replace('.',',');
          const row=node('div',null,missing?'callout callout-info':'callout callout-warn');
          row.dataset.reading=point.id;
          row.append(node('div',rule+' · '+decision));
          stabilityLines.push(time+' · '+rule+' · '+decision);
          if(!missing&&!check.issueId){
            const button=node('button','Uygunsuzluk hazırla · '+check.label,'btn btn-sm');
            button.type='button';button.dataset.stability=point.id;button.dataset.criterion=check.key;
            button.style.whiteSpace='normal';
            button.onclick=()=>{
              if(!confirm('İşlem formu bu ölçüm için hazırlansın mı? Kaydetmeden önce kapsamı ve ilk önlemi belirtin.'))return;
              operation.value='issue';renderForm();
              linkedStability={stabilityId:point.id,criterion:check.key,sampleId:sample.id,kind:check.key==='separation'?'separation':check.key==='clarity'?'clarity':'colour'};
              const pick=el('project_sampleId'),kind=el('project_kind');
              pick.value=sample.id;kind.value=linkedStability.kind;kind.onchange();
              pick.disabled=true;kind.disabled=true;
              el('project_finding').value=[sample.code,time,rule,method,condition].join(' · ').slice(0,500);
              el('project_containment').focus();
            };
            row.append(button);
          }
          box.append(row);
        }
      }
      for(const ref of current.events.filter(e=>e.type==='phase'&&!e.startId)){
        const sample=samples.find(s=>s.id===ref.sampleId);
        const origin=current.events.find(e=>e.id===sample.briefId);
        const r=ref.reading,band=ChemProjects.phaseBands[ref.band];
        const box=node('div',null,'kpi-box');
        const title=['Faz ayrılması',sample.code,sample.lot,'Talep #'+origin.seq,ref.method,band].join(' · ');
        const conditions=[r.type,'Yağ ön karışımı '+r.oil+' kg','Su ön karışımı '+r.water+' kg',
          r.temp+' °C',r.limit==null?'İç sınır girilmedi':'İç üst sınır %'+r.limit].join(' · ');
        const note='Sabit kesitli tüpte tabaka / dolum yüksekliği. İlk gözlemden fark yüzde puan olarak gösterilir.';
        box.append(node('strong',title),node('p',conditions),node('p',note,'muted'));
        stabilityLines.push(title,conditions,note);
        const fmt=v=>Number(v.toPrecision(8)).toLocaleString('tr-TR',{maximumSignificantDigits:8});
        for(const point of review.byStart.get(ref.id)){
          const time=point.hours+' saat';
          const delta=point.id===ref.id?'İlk gözlem':'Fark '+fmt(point.change)+' yüzde puan';
          const inside=point.checks[0]?.status==='inside'?' · Sınır içinde':'';
          const line=time+' · '+point.layer+' / '+point.total+' mm · %'+fmt(point.separation)+' · '+delta+inside;
          box.append(node('p',line));stabilityLines.push(line);
          renderChecks(box,sample,point,time,ref.method,band+' · '+r.temp+' °C');
        }
        trends.append(box);
      }
      for(const ref of references){
        const series=review.byStart.get(ref.id);
        const box=node('div',null,'kpi-box');
        const sample=samples.find(s=>s.id===ref.sampleId);
        box.append(node('strong',sample.code+' · '+ref.storage),node('p',ref.method,'muted'));
        const origin=current.events.find(e=>e.id===sample.briefId);
        const context=[sample.code,'talep #'+origin.seq,origin.data.matrix,ref.method,ref.storage,targets(sample)].filter(Boolean).join(' · ');
        const basis=ref.spectrum?spectrumText(ref.spectrum):'Elle girilen E1% için yöntem eşleşmesini doğrulayın.';
        box.append(node('p',context,'muted'),node('p',basis,'muted'));
        stabilityLines.push(context,basis);
        for(const item of baselineText(ref)){box.append(node('p',item));stabilityLines.push(item)}
        for(const point of series){
          const ratio=point.retention===null?'ölçüm eksik veya başlangıç sıfır':point.retention.toFixed(1)+' %';
          const line=['Gün '+point.day,'Başlangıca göre ΔE00 '+point.delta.toFixed(3),...(point.targetDelta==null?[]:['Hedefe göre ΔE00 '+point.targetDelta.toFixed(3)]),'Retansiyon '+ratio,...point.flags].join(' · ');
          const measured=point.ph===null?'':' · pH '+point.ph+(point.phChange===null?'':' · ΔpH '+Number(point.phChange.toFixed(4)));
          const concentration=point.mgKg==null?'':' · '+point.reference+' · '+Number(point.mgKg.toPrecision(8))+' mg/kg referans eşdeğeri (tartılan numune)'+
            (point.day>0&&point.mgKgChange!==null?' · Başlangıçtan fark '+Number(point.mgKgChange.toPrecision(8))+' mg/kg':'');
          box.append(node('p',line+measured+concentration));stabilityLines.push(line+measured+concentration);
          renderChecks(box,sample,point,'Gün '+point.day,ref.method,ref.storage);
        }
        trends.append(box);
      }
      for(const event of current.events.slice().reverse()){
        const entry=node('div',null,'kpi-box');
        if(event.studio)entry.dataset.sprayRun=event.id;
        entry.dataset.entry=event.id;
        entry.append(node('div',eventText(event,current)));
        if(event.type==='assay')entry.append(assayCost(event));
        if(event.type==='sample'){
          const button=node('button','Teknik veri sayfasını aç','btn btn-sm');
          button.type='button';button.dataset.sheet=event.id;
          button.onclick=()=>showSheet(event);
          entry.append(button);
        }
        if(event.type==='offerTrial'){
          const details=node('details');
          details.append(node('summary','Ham ölçümler ve numune partileri'));
          const record=event.record;
          for(const x of [record.reference,record.trial])details.append(node('p',x.spectrum.sampleCode+' · '+spectrumText(x.spectrum)));
          for(const c of [...record.previousColours,record.colour])details.append(node('p',c.referenceCode+' '+c.standard.join(' / ')+' → '+c.sampleCode+' '+c.sample.join(' / ')));
          for(const id of event.linkedIds){
            const s=samples.find(item=>item.id===id);
            details.append(node('p',s.code+' · Parti '+s.lot+' · '+s.acceptance));
          }
          entry.append(details);
          for(const item of exceptions.filter(x=>x.trial.id===event.id)){
            const {sample,reading:c,issue}=item;
            const finding=sample.code+' · '+c.metric+' '+Number(c.distance.toPrecision(8))+' > '+c.limit+' · '+c.method;
            entry.append(node('p',finding+' · '+item.state+(issue?' #'+issue.seq:'')));
            if(issue)continue;
            const link=node('button',sample.code+' için renk uygunsuzluğu hazırla','btn btn-sm');
            link.type='button';link.dataset.trialIssue=event.id;
            link.onclick=()=>{
              if(!confirm('İşlem formu bu sapma için hazırlansın mı? Kaydetmeden önce kapsamı ve ilk önlemi belirtin.'))return;
              operation.value='issue';renderForm();linkedColour=item;
              const pick=el('project_sampleId'),kind=el('project_kind');
              pick.value=sample.id;kind.value='colour';kind.onchange();
              pick.disabled=true;kind.disabled=true;
              el('project_finding').value=finding;
              el('project_containment').focus();
            };
            entry.append(link);
          }
        }
        if(event.spectrum?.calibration){
          const {points,reference}=event.spectrum.calibration;
          const {calibration}=ChemProjects.spectrum(event.spectrum);
          const detail=node('details',null,'calibrationHistory');
          detail.append(node('summary','Kalibrasyon noktaları · '+reference),
            node('p','Eğim '+calibration.slope.toPrecision(6)+' · Kesişim '+calibration.intercept.toPrecision(6)+
              ' · R² '+calibration.r2.toFixed(5)+' · Küvette '+calibration.measured.toPrecision(6)+' mg/L'));
          const table=node('table'),head=node('tr');
          head.append(node('th','Standart (mg/L)'),node('th','Net A'));
          table.append(head);
          for(const [x,y] of points){
            const row=node('tr');
            row.append(node('td',String(x)),node('td',String(y)));table.append(row);
          }
          detail.append(table);entry.append(detail);
        }
        const latestCheck=event.type==='inspection'&&!current.events.some(e=>e.recheckOf===event.id);
        if(latestCheck){
          const retry=node('button','Tekrar kontrolü hazırla','btn btn-sm');
          retry.type='button';retry.dataset.recheck=event.id;
          retry.onclick=()=>openRecheck(event);
          entry.append(retry);
        }
        if(latestCheck&&event.status!=='inside'&&!current.events.some(e=>e.inspectionId===event.id)){
          const action=node('button','Tedarikçi uygunsuzluğu hazırla','btn btn-sm');
          action.type='button';action.dataset.inspection=event.id;
          action.onclick=()=>{
            if(!confirm('Açık işlem formunun yerine bu kontrol için uygunsuzluk taslağı hazırlansın mı?'))return;
            operation.value='issue';renderForm();linkedInspection=event;
            el('project_sampleId').value=event.sampleId;
            el('project_kind').value='supplier';el('project_kind').onchange();
            el('project_finding').value=('COA '+event.certId+' · '+event.metric+' · '+event.label).slice(0,500);
            el('project_containment').focus();
          };
          entry.append(action);
        }
        if(event.type==='brief'){
          const btn=node('button','Proje masasına getir','btn btn-sm');
          btn.type='button';
          btn.onclick=()=>{if(confirm('Proje masasındaki alanlar bu talep sürümüyle değiştirilsin mi? Kayıtlı reçeteler korunur.'))restore(event.data)};
          entry.append(btn);
        }
        history.append(entry);
      }
      const d=latest.data;
      report.textContent=['Seçili takip projesi · '+current.title+' · talep #'+latest.seq,
        'İç proje raporu · Tüm sürümler',
        ...current.events.filter(e=>e.type==='marketLink'||e.type==='marketUnlink').map(e=>marketHistory(e,current)),
        ...current.events.filter(e=>e.type==='specification').map(e=>'Spesifikasyon #'+e.seq+' · Talep #'+
          current.events.find(v=>v.id===e.briefId).seq+' · '+samples.find(s=>s.id===e.sampleId).code+' · '+e.reference+' · '+e.date),
        'Uygulama · '+(d.matrix||'belirtilmedi')+' · '+(d.product||'ürün açık'),
        'Hedefler · '+(conditions(d)||'ölçüm koşulları bekleniyor'),
        'Hedef renk ve alt ton · '+([d.color,d.undertone].filter(Boolean).join(' ')||'açık'),
        'Etiket ve alerjen gereksinimi · '+([d.dietary,d.allergens].filter(Boolean).join(' / ')||'doğrulanmadı'),
        'Pazar · '+(d.market||'açık')+' · kategori ve izinler doğrulanmalı',
        samples.length+' numune · '+open.length+' açık uygunsuzluk',
        ...samples.map(s=>'Numune '+s.code+' · '+tests[s.test]+' · talep #'+current.events.find(e=>e.id===s.briefId).seq+' · '+s.acceptance+(targets(s)?' · '+targets(s):'')),
        ...current.events.filter(e=>e.type==='offerTrial'&&e.briefId===latest.id).flatMap(e=>['Teknik teklif denemesi #'+e.seq,...trialDetails(e.record)]),
        ...exceptions.map(x=>'Renk sapması · Deneme #'+x.trial.seq+' · '+x.sample.code+' · '+x.state+(x.issue?' #'+x.issue.seq:'')),
        ...ChemProjects.lotGraph(current).active.map(e=>'Kullanım #'+e.seq+' · '+samples.find(s=>s.id===e.inputId).lot+
          ' → '+samples.find(s=>s.id===e.sampleId).lot+' · '+e.kg+' kg · '+e.date),
        ...current.events.filter(e=>e.type==='assay').flatMap(e=>['Aktif madde karşılaştırması #'+e.seq+' · '+e.owner,
          ...ChemAssay.history(current.events,e)]),
        ...allocations.map(group=>group.message),
        ...current.events.filter(e=>e.type==='drying').flatMap(e=>{
          const sample=samples.find(s=>s.id===e.sampleId);
          return ['Sprey kurutma #'+e.seq+' · '+e.runCode+' · '+sample.code+' / '+sample.lot+
            ' · Talep #'+current.events.find(b=>b.id===sample.briefId).seq+' · '+e.date+' · '+e.owner,
            e.method,...(e.studio?ChemDrying.sprayReport(e.studio):dryingDetails(e.reading))];
        }),
        ...stabilityLines,
        ...current.events.filter(e=>e.type==='verify'&&current.events.some(i=>i.id===e.issueId&&i.criterion==='separation'))
          .map(e=>phaseDecision(e,current)),
        ...current.events.filter(e=>e.type==='reference').map(e=>{
          const origin=current.events.find(b=>b.id===e.briefId);
          const sample=samples.find(s=>s.id===e.sampleId);
          return ['İnceleme #'+e.seq,'Talep #'+origin.seq+(sample?' · Numune '+sample.code+' · Parti '+sample.lot:''),origin.id===latest.id?'Güncel talep':'Önceki talep',e.owner,e.at.slice(0,10),
            ...ChemProjects.evidenceLines(e.note)].join(' · ');
        }),
        ...current.events.filter(e=>e.type==='inspection').map(e=>{
          const sample=samples.find(s=>s.id===e.sampleId);
          const related=current.events.find(x=>x.inspectionId===e.id);
          return ['COA kontrolü #'+e.seq,sample.code,e.date,certificateText(e),
            e.recheckOf?'Tekrar kontrol · #'+current.events.find(r=>r.id===e.recheckOf).seq+' · '+e.reason:'',
            related?'Uygunsuzluk #'+related.seq:''].filter(Boolean).join(' · ');
        }),
        ...current.events.filter(e=>e.type==='observation').map(e=>{
          const sample=samples.find(s=>s.id===e.sampleId);
          return 'Ölçüm #'+e.seq+' · '+sample.code+' · Talep #'+current.events.find(b=>b.id===sample.briefId).seq+' · '+e.date+' · '+e.method+' · '+e.result;
        }),
        'Performans, raf ömrü ve uygunluk için onaylı TDS, COA ve pilot kanıtı gerekir.'].join('\n');
      dryingComparison(trends,report,samples);
    }
    renderForm();
  }
  async function load(id){
    list=await db.all();
    current=list.find(p=>p.id===id)||null;
    render();
  }
  el('openDrying').onclick=()=>{
    if(current&&operation.value!=='brief'&&!confirm('Açık işlem taslağı kapatılıp kurutma kaydı hazırlansın mı?'))return;
    navigate('projects');
    if(!current){
      status.textContent='Proje seçin ve Sprey kurutma denemesi işlemini açın.';select.focus();return;
    }
    operation.value='drying';renderForm();
    if(el('project_sampleId').options.length>1)el('project_sampleId').focus();
    else operation.focus();
  };
  el('openPhase').onclick=()=>{
    if(current&&operation.value!=='brief'&&!confirm('Açık işlem taslağı kapatılıp faz ölçümü hazırlansın mı?'))return;
    navigate('projects');
    if(!current){
      status.textContent='Bir proje seçin. Faz ayrılması takibi işleminde numuneyi seçip pilotu aktarın.';
      select.focus();return;
    }
    operation.value='phase';renderForm();
    const pick=el('project_sampleId');
    if(pick.options.length<2){
      status.textContent='Bu proje için önce numune planı oluşturun.';operation.focus();return;
    }
    status.textContent='Ölçüm taslağı için pilotun ait olduğu numuneyi seçin.';
    pick.addEventListener('change',()=>{if(pick.value)el('phaseImport').click()},{once:true});
    pick.focus();
  };
  el('openAssay').onclick=()=>{
    if(current&&operation.value!=='brief'&&!confirm('Açık işlem taslağı kapatılsın mı?'))return;
    navigate('projects');
    if(!current){status.textContent='Bir proje seçip Aktif madde · Parti karşılaştırması işlemini açın.';select.focus();return}
    operation.value='assay';renderForm();
    el('project_origin').value='primary';el('project_origin').dispatchEvent(new Event('input'));
    el('project_sourceId').focus();
  };
  el('openInspection').onclick=()=>{
    navigate('projects');
    if(!current){
      status.textContent='Bir takip projesi seçin. Ardından Hammadde · COA kontrolü işlemini açın.';select.focus();return;
    }
    if(operation.value!=='brief'&&operation.value!=='inspection'&&!confirm('Açık işlem taslağı kapatılıp COA kontrolü açılsın mı?'))return;
    if(operation.value!=='inspection'){operation.value='inspection';renderForm();}
    el('project_sampleId').focus();
  };
  select.onchange=()=>{current=list.find(p=>p.id===select.value)||null;status.textContent='';render()};
  operation.onchange=()=>{status.textContent='';renderForm()};
  form.onsubmit=async event=>{
    event.preventDefault();
    const action=Object.fromEntries(new FormData(form));
    action.type=operation.value;
    const submit=el('projectSubmit');
    submit.disabled=true;
    try{
      if(action.type==='brief')action.data=capture();
      if(action.type==='reference')action.note=prepared;
      if(action.type==='marketLink')action.confirmed=action.confirmed==='yes';
      if(action.type==='specification'){
        action.previousId=action.previousId||null;
        action.properties=Object.fromEntries(Object.keys(ChemProjects.specLabels).map(k=>[k,action['spec_'+k]]));
      }
      if(action.type==='offerTrial'){
        if(!pendingTrial)throw Error('Önce deneme seçin.');
        delete action.trialFile;
        Object.assign(action,ChemProjects.trialLinks(current.events,pendingTrial),{record:pendingTrial});
      }
      if(action.type==='consume')action.kg=action.kg===''?null:Number(action.kg);
      if(action.type==='assay'){
        try{action.assay=readAssay().raw}catch(e){el('project_confirmed').value='';throw e}
        action.confirmed=action.confirmed==='yes';
      }
      if(action.type==='inspection'&&recheck)action.recheckOf=recheck.id;
      if(action.type==='issue'&&linkedInspection)action.inspectionId=linkedInspection.id;
      if(action.type==='issue'&&linkedStability)Object.assign(action,linkedStability);
      if(action.type==='issue'&&linkedColour)Object.assign(action,{kind:'colour',sampleId:linkedColour.sample.id,
        trialId:linkedColour.trial.id,readingAt:linkedColour.reading.recordedAt});
      if(action.type==='sample')for(const key of ['maxDelta','minRetention'])
        action[key]=action[key]===''?null:Number(action[key]);
      if(action.type==='sample'&&action.recipeId){
        action.recipe=recipes().find(r=>r.id===action.recipeId);
        if(!action.recipe)throw Error('Reçete artık bulunamıyor. Listeyi yenileyin.');
      }
      if(action.type==='drying'){
        if(!dryingDraft||JSON.stringify(dryingDraft)!==JSON.stringify(captureDrying().reading)){
          el('project_confirmed').value='';
          throw Error('Kurutma hesabı değişti. Proses ekranından yeniden alın ve numuneyi doğrulayın.');
        }
        action.confirmed=action.confirmed==='yes';
        action.reading=dryingDraft;
      }
      if(action.type==='phase'){
        if(action.startId?.startsWith('plan:')){
          if(action.confirmPhase!=='yes')throw Error('Tekrar denemesinin koşullarını kontrol edin.');
          action.startId=null;
        }else action.startId=action.startId||null;
        action.band=el('project_band').value;
        action.reading=phaseValues();
      }
      if(action.type==='stability'){
        action.lab=[action.L,action.A,action.B].map(v=>v===''?NaN:Number(v));
        action.strength=action.strength===''?null:Number(action.strength);
        action.day=action.day===''?NaN:Number(action.day);
        action.ph=action.ph===''?null:Number(action.ph);
        if(linkedSpectrum)action.spectrum=linkedSpectrum;
        if(linkedClarity)action.clarity=linkedClarity;
        if([action.targetCode,action.targetL,action.targetA,action.targetB,action.targetLimit].some(v=>v!=='')){
          action.target={code:action.targetCode,lab:[action.targetL,action.targetA,action.targetB].map(v=>v===''?NaN:Number(v)),
            limit:action.targetLimit===''?null:Number(action.targetLimit)};
        }
      }
      if(action.type==='verify'){
        if(action.implementedAt||action.observedAt){
          const iso=value=>{
            const date=new Date(value);
            if(!Number.isFinite(date.getTime()))throw Error('Uygulama ve ölçüm zamanlarını girin.');
            return date.toISOString();
          };
          action.phaseTiming={implementedAt:iso(action.implementedAt),observedAt:iso(action.observedAt)};
        }
        if(!['yes','no'].includes(action.effective))throw Error('Etkinlik kararı seçin.');
        action.effective=action.effective==='yes';
      }
      const updated=await db.save(current,action);
      if(action.type==='offerTrial'&&action.record===pendingTrial){pendingTrial=null;operation.value='brief'}
      if(action.type==='reference'&&action.note===prepared){prepared=null;operation.value='brief'}
      await load(updated.id);
      sync.saved();
      status.textContent='Kayıt #'+updated.version+' eklendi.';
    }catch(e){status.textContent=e.message}
    finally{submit.disabled=false}
  };
  window.addEventListener('chemlab-show-spray',async({detail})=>{
    try{
      if(!detail?.id||!detail.active())return;
      if(current&&operation.value!=='brief'&&!confirm('Açık formdan çıkıp kurutma projesini açmak istiyor musunuz?'))return;
      const items=await db.all(),selected=items.find(p=>p.id===detail.id);
      if(!detail.active()||!selected?.events.some(x=>x.type==='drying'&&x.studio))return;
      if(detail.run&&!selected.events.some(e=>e.id===detail.run.id&&JSON.stringify(e)===JSON.stringify(detail.run))){
        status.textContent='Kurutma kaydı değişti. Deney hafızasını yenileyin.';return;
      }
      list=items;current=selected;operation.value='brief';render();
      if(detail.run){
        const entry=[...el('projectHistory').querySelectorAll('[data-spray-run]')].find(e=>e.dataset.sprayRun===detail.run.id);
        if(entry){
          for(let p=entry.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;
          entry.tabIndex=-1;entry.classList.add('linkedRun');entry.focus();entry.scrollIntoView({block:'center'});
          status.textContent='Deneyin bağlı olduğu kurutma kaydı açıldı.';return;
        }
      }
      status.textContent='Kurutma projesi açıldı. Şifreli geçmişi indirmek için bir yedek parolası girin.';
      el('projectPassword').focus();
    }catch(e){status.textContent=e.message}
  });
  el('refreshProjects').onclick=()=>load(current?.id).catch(e=>status.textContent=e.message);
  const backupStatus=el('projectBackupStatus');
  const password=el('projectPassword');
  el('chooseBackup').onclick=()=>el('projectFile').click();
  el('exportProject').onclick=async()=>{
    if(!current)return;
    try{
      const selected=current;
      const pending=ChemProjects.encrypt(selected,password.value);
      password.value='';
      const bytes=await pending;
      const link=node('a');
      link.href=URL.createObjectURL(new Blob([bytes],{type:'application/octet-stream'}));
      link.download='proje-'+selected.id+'.clp';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000);
      backupStatus.textContent='Şifreli yedek hazırlandı. İndirme klasörünü kontrol edin.';
    }catch(e){backupStatus.textContent=e.message}
  };
  el('projectFile').onchange=async event=>{
    const file=event.target.files[0];
    event.target.value='';
    if(!file)return;
    try{
      if(file.size>8388700)throw Error('Yedek dosyası çok büyük.');
      const pending=ChemProjects.decrypt(new Uint8Array(await file.arrayBuffer()),password.value);
      password.value='';
      const project=await pending;
      if(!confirm('Doğrulanan '+project.version+' kayıt proje listesine eklensin mi?'))return;
      const saved=await db.restore(project);
      await load(saved.id);
      backupStatus.textContent='Proje geçmişi geri yüklendi.';
    }catch(e){backupStatus.textContent=e.message}
    finally{password.value=''}
  };
  document.querySelectorAll('[data-projects]').forEach(btn=>btn.onclick=()=>navigate('projects'));
  load(null).catch(()=>{status.textContent='Proje deposu açılamadı. Tarayıcı izinlerini ve depolamayı kontrol edin.'});
  return {prepareTrial,renderSheet,protectRecipes:async(current,next)=>ChemForm.protectLinks(current,next,await db.all()),prepareNote,refresh:()=>{if(operation.value==='brief')renderForm()}};
}
