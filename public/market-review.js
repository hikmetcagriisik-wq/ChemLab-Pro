
'use strict';
const MarketReview = (() => {
  const links = {
    TGK:'https://www.tarimorman.gov.tr/GKGM/Belgeler/Duyurular/Kodeks_Calismalari/mevzuat-listesi-23.10.2026.pdf#page=3',
    AB:'https://food.ec.europa.eu/food-safety/food-improvement-agents/additives/database_en',
    FDA:'https://www.fda.gov/food/color-additives-information-consumers/color-additives-foods',
    Codex:'https://www.fao.org/gsfaonline/additives/search.html'
  };
  function markets(value) {
    return ({'Türkiye / TGK':['TGK'],'AB / EFSA':['AB'],'ABD / FDA':['FDA'],'Türkiye + AB':['TGK','AB']})[value] || ['Diğer'];
  }
  // Compare decimal products without rounding the displayed concentration first.
  const scale=10n**12n;
  function decimal(x,max) {
    const s=String(x).trim().replace(',','.');
    if(!/^\d{1,9}(\.\d{1,12})?$/.test(s))return null;
    const [a,b='']=s.split('.');
    const n=BigInt(a+b.padEnd(12,'0'));
    return n>0n && n<=BigInt(max)*scale ? n : null;
  }
  function display(n) {
    const digits=n.toString().padStart(37,'0');
    const fraction=digits.slice(-36).replace(/0+$/,'');
    return BigInt(digits.slice(0,-36)).toLocaleString('tr-TR')+(fraction?','+fraction:'');
  }
  function calculate(x) {
    const limit=decimal(x.limit,999999999);
    if(!limit||!['mg/kg','mg/L'].includes(x.unit))return {error:'Nihai doz, pozitif sınır ve birim gerekli.'};
    const density=x.unit==='mg/L'?decimal(x.density,999):scale;
    if(!density)return {error:'Nihai ürün yoğunluğu gerekli.'};
    const extra=x.sources===undefined?[]:x.sources;
    if(!Array.isArray(extra)||extra.some(row=>!row||typeof row!=='object'))return {error:'Ek kaynak listesi geçersiz.'};
    if(extra.length && x.basis!=='Analit')return {error:'Ek kaynaklar için aynı analit esasını seçin veya ek satırları kaldırın.'};
    const seen=new Set(), contributions=[];
    let total=0n, weight=0n;
    for(const row of [x,...extra]){
      const name=String(row.source??'').trim();
      const key=name.normalize('NFKC').replace(/\s+/g,' ').toLocaleLowerCase('tr-TR');
      if(extra.length && (!key||seen.has(key)))return {error:'Her kaynak için benzersiz bir hammadde veya satır kodu gerekli.'};
      seen.add(key);
      const dose=decimal(row.dose,100);
      if(!dose)return {error:'Nihai doz her kaynakta pozitif ve en fazla %100 olmalı.'};
      weight+=dose;
      if(weight>100n*scale)return {error:'Kaynakların toplam kütlesi nihai ürünün %100 sınırını aşıyor.'};
      const fraction=x.basis==='Preparat'?100n*scale:x.basis==='Analit' && decimal(row.assay,100);
      if(!fraction)return {error:'Sınırın esasını ve her preparattaki analit yüzdesini doğrulayın.'};
      // % w/w × 10 000 mg/kg × assay/100 × kg/L (only for volume limits).
      const n=dose*100n*fraction*density;
      total+=n;
      contributions.push({source:name||'Ana preparat',value:display(n),unit:x.unit});
    }
    const diff=total-limit*scale*scale;
    const comparison=diff>0n?'Durdur · Girilen sınır aşıldı':diff===0n?'Tam sınırda':'Girilen sınırın altında';
    return {exceeded:diff>0n,contributions,total:display(total),unit:x.unit,status:comparison+' · '+display(total)+' '+x.unit};
  }
  function evidenceReady(x) {
    const missing=['country','category','identity','purpose','reference','date'].filter(k=>!String(x[k]||'').trim());
    const today=new Date().toISOString().slice(0,10);
    if(missing.length || !/^\d{4}-\d{2}-\d{2}$/.test(x.date) || x.date>today ||
       !Number.isFinite(Date.parse(x.date)) || new Date(x.date).toISOString().slice(0,10)!==x.date || !x.checked)
      return false;
    return true;
  }
  function assess(x) {
    if(!evidenceReady(x))return 'Kaynak, tarih, kapsam ve koşullar doğrulanmalı.';
    if(x.rule==='Yasak')return 'Durdur · Girilen kayda göre kullanım yasak.';
    if(['Quantum satis','GMP'].includes(x.rule))return x.rule+' · Sayısal kıyas yok. Teknolojik ihtiyacı ve en düşük etkili dozu belgeleyin.';
    if(x.rule!=='Üst sınır')return 'İzin durumu belirsiz.';
    const calculation=calculate(x);
    return calculation.error||calculation.status;
  }
  // Return only general control messages. References and free text stay out of process and AI fields.
  function handoff(entries,dose){
    const blocks=[],checks=[];
    for(const {region,x} of entries){
      const tag=region+' · ';
      if(x.rule==='Yasak'){
        blocks.push(tag+'Kullanım yasak olarak işaretli. Kaynağı ve kapsamı inceleyin.');
        continue;
      }
      if(x.rule==='Üst sınır'){
        const result=calculate(x);
        if(result.error){blocks.push(tag+result.error);continue}
        if(result.exceeded){blocks.push(tag+'Girilen üst sınır aşıldı. Nihai dozu gözden geçirin.');continue}
        if(dose!==''&&dose!=null&&decimal(dose,100)!==decimal(x.dose,100)){
          blocks.push(tag+'İnceleme dozu ile ürünün kullanım dozu farklı.');continue;
        }
        if(!evidenceReady(x)){blocks.push(tag+'Sayısal sınır için kaynak ve kapsam kontrolü gerekli.');continue}
        if(dose==null||dose==='')checks.push(tag+'Ürün dozu tanımsız. İnceleme dozu yalnız senaryodur.');
        checks.push(tag+'Doz karşılaştırması · '+result.status+' · Üretim öncesi yeniden doğrulayın.');
      }else if(x.rule==='Belirsiz'||!evidenceReady(x)){
        checks.push(tag+'Pazar ve izin koşulları doğrulanmadı. Yalnız pilot planlama.');
      }else checks.push(tag+'Teknolojik gereksinimi ve en düşük etkili dozu belgeleyin.');
      if(!x.label||!x.allergen||!x.purity)checks.push(tag+'Etiket, alerjen veya saflık belgeleri eksik.');
    }
    return {blocks,checks};
  }
  // Sample-specific desk review, never a regulatory approval or an update to the source.
  function sampleAssessment(x,dose){
    const lines=[],warnings=[];
    let blocked=false;
    const ready=evidenceReady(x);
    if(!ready)warnings.push('Kaynak, tarih ve kapsam kontrolü eksik.');
    const missing=['label','allergen','purity'].filter(k=>!x[k])
      .map(k=>({label:'etiket',allergen:'alerjen',purity:'saflık ve belgeler'})[k]);
    if(missing.length)warnings.push('Bekleyen kontroller · '+missing.join(', '));
    const target=typeof dose==='number'&&dose>0&&dose<=100&&Number(dose.toFixed(12))===dose?
      dose.toFixed(12).replace(/0+$/,'').replace(/\.$/,''):null;
    const recorded=decimal(x.dose,100);
    if(!target)warnings.push('Geçerli talep dozu yok. İnceleme yalnız senaryodur.');
    if(!recorded)warnings.push('İnceleme dozu eksik veya geçersiz.');
    const mismatch=!!(target&&recorded&&decimal(target,100)!==recorded);
    if(mismatch)warnings.push('İnceleme ve talep dozları farklı. Kaydı güncel koşullarda doğrulayın.');
    if(x.rule==='Yasak'){
      blocked=true;warnings.push('Durdur · Kullanım yasak olarak işaretlendi.');
    }else if(x.rule==='Üst sınır'){
      const initial=calculate(x);
      if(initial.error){blocked=true;warnings.push(initial.error)}
      else{
        lines.push(x.basis+' · Girilen sınır '+x.limit+' '+x.unit+(x.unit==='mg/L'?' · Yoğunluk '+x.density+' kg/L':''));
        lines.push('İnceleme dozu %'+x.dose+' · '+initial.status);
        if(initial.exceeded){warnings.push('Durdur · İnceleme dozunda girilen sınır aşıldı.');blocked=true}
        if(mismatch){
          const revised=calculate({...x,dose:target});
          if(revised.error){warnings.push(revised.error);blocked=true}
          else{
            lines.push('Talep dozunda %'+target+' · '+revised.status);
            if(revised.exceeded){blocked=true;warnings.push('Durdur · Talep dozunda girilen sınır aşıldı.')}
          }
        }
        if(x.sources?.length)lines.push('Diğer kaynak sayısı '+x.sources.length+' · Katkıları sabit tutuldu.');
      }
    }else if(['Quantum satis','GMP'].includes(x.rule)){
      lines.push(x.rule+' · Sayısal kıyas yok.'+(recorded?' İnceleme dozu %'+x.dose:''));
      warnings.push('Teknolojik ihtiyacı ve en düşük etkili dozu belgeleyin.');
    }else warnings.push('Kullanım izni belirsiz.');
    return {lines,warnings,blocked};
  }
  function mount(id,name,dose,scope,prepareNote) {
    const root=document.getElementById(id);
    const market=document.getElementById('universalMarket').value;
    const key=JSON.stringify([market,name,dose,scope,document.getElementById('universalProduct').value,document.getElementById('universalMatrix').value]);
    if(root.reviewKey===key)return;
    root.reviewKey=key;
    const entries=new Map();
    root.transferReview=()=>handoff(entries.values(),dose);
    root.replaceChildren();
    function add(parent,tag,label) {
      const el=document.createElement(tag);
      el.textContent=label||'';
      parent.append(el);
      return el;
    }
    for(const region of markets(market)) {
      const box=add(root,'details');
      box.className='callout';
      box.style.marginTop='12px';
      const summary=add(box,'summary');
      summary.style.cursor='pointer';
      add(box,'p',name+' · Tek madde için oturumluk ön inceleme. Ürün veya formül değişince girişler sıfırlanır. Sonuç uygunluk onayı değildir.');
      for(const k of [...(links[region]?[region]:[]),'Codex']){
        const link=add(box,'a',k==='Codex'?'Codex GSFA (referans)':k==='TGK'?'TGK dizini (23.10.2026)':k+' kaynağı');
        link.href=links[k];link.target='_blank';link.rel='noopener noreferrer';link.style.marginRight='12px';
      }
      const grid=add(box,'div');
      grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,185px),1fr));gap:10px;margin:12px 0';
      const fields={};
      function field(k,title,type='text',value='',parent=grid,target=fields) {
        const label=add(parent,'label',title);
        const select=Array.isArray(type);
        const el=target[k]=add(label,select?'select':'input');
        el.id=id+region+k;
        if(select)for(const item of type)el.add(new Option(item,item));
        else if(type==='decimal')el.inputMode='decimal';
        else el.type=type;
        if(type!=='checkbox')el.className='input';
        if(value!=='')el.value=value;
        el.autocomplete='off';
      }
      field('country','Hedef ülke','text',({TGK:'Türkiye',FDA:'ABD'})[region]);
      if(region==='TGK'||region==='FDA')fields.country.readOnly=true;
      field('category','Gıda kategorisi ve kodu');
      field('identity','Katkı kimliği ve formu');
      field('purpose','Kullanım amacı');
      field('reference','Düzenleme, madde ve istisna');
      field('date','Kaynak kontrol tarihi','date');
      field('rule','Kaynaktaki koşul',['Belirsiz','Yasak','Üst sınır','Quantum satis','GMP']);
      field('source','Ana preparat kodu veya adı','text',name);
      field('dose','Nihai üründe preparat (% k/k)','decimal',dose??'');
      field('basis','Sınırın esası',['Seçin','Preparat','Analit']);
      field('assay','Preparatta ölçülen analit (% k/k)','decimal');
      field('limit','Üst sınır','decimal');
      field('unit','Sınır birimi',['Seçin','mg/kg','mg/L']);
      field('density','Ürün yoğunluğu (kg/L)','decimal');
      const sources=add(grid,'div');
      sources.style.gridColumn='1 / -1';
      add(sources,'p','Yalnız aynı analiti içeren bağımsız girdileri ekleyin. Bir karışımı ve alt bileşenlerini birlikte saymayın. Her doz nihai ürün kütlesine göre girilir.');
      const list=add(sources,'div');
      const rows=new Map();
      let counter=0;
      const plus=add(sources,'button','Aynı analit için kaynak ekle');
      plus.type='button';plus.className='btn btn-sm';
      plus.onclick=()=>{
        const row=add(list,'div'), controls={};
        row.style.cssText=grid.style.cssText;
        row.id=id+region+'Source'+(++counter);
        rows.set(row,controls);
        field('source','Ek kaynak kodu veya adı','text','',row,controls);
        field('dose','Nihai üründe doz (% k/k)','decimal','',row,controls);
        field('assay','Girdide ölçülen analit (% k/k)','decimal','',row,controls);
        for(const [k,el] of Object.entries(controls))el.id=row.id+k;
        const remove=add(row,'button','Kaynağı kaldır');
        remove.type='button';remove.className='btn btn-sm';
        remove.onclick=()=>{rows.delete(row);row.remove();update({target:remove})};
        update({target:plus});
        controls.source.focus();
      };
      field('checked','Güncel kaynak, kapsam, grup sınırı ve diğer katkı kaynaklarını doğruladım ','checkbox');
      field('label','Etiket kontrolü ','checkbox');
      field('allergen','Alerjen kontrolü ','checkbox');
      field('purity','Saflık, TDS ve COA kontrolü ','checkbox');
      const result=add(box,'p');
      result.setAttribute('aria-live','polite');
      const breakdown=add(box,'ul');
      breakdown.style.overflowWrap='anywhere';
      const attach=add(box,'button','Proje kaydını hazırla');
      attach.type='button';attach.className='btn btn-sm';
      const save=add(box,'button','Ön incelemeyi cihaza indir (JSON)');
      save.type='button';save.className='btn btn-sm';
      add(box,'small',' Yalnız bu pazarın girdilerini içerir. Dosyayı yetkili ortamda saklayın.');
      function update(event) {
        if(event && event.target.type!=='checkbox') {
          for(const el of Object.values(fields))if(el.type==='checkbox')el.checked=false;
        }
        const x=Object.fromEntries(Object.entries(fields).map(([k,el])=>[k,el.type==='checkbox'?el.checked:el.value]));
        const numeric=x.rule==='Üst sınır';
        sources.hidden=!numeric || (x.basis!=='Analit' && !rows.size);
        plus.disabled=x.basis!=='Analit';
        x.sources=Array.from(rows.values(),controls=>Object.fromEntries(Object.entries(controls).map(([k,el])=>[k,el.value])));
        for(const k of ['basis','limit','unit','assay','density'])fields[k].parentElement.hidden=!numeric||(k==='assay'&&x.basis!=='Analit')||(k==='density'&&x.unit!=='mg/L');
        const pending=['label','allergen','purity'].filter(k=>!x[k]).map(k=>fields[k].parentElement.textContent.trim());
        entries.set(region,{region,x});
        const gate=handoff([{region,x}],dose);
        const status=assess(x);
        breakdown.replaceChildren();
        const calculation=numeric && evidenceReady(x) ? calculate(x) : null;
        for(const part of calculation?.contributions||[])add(breakdown,'li',part.source+' · '+part.value+' '+part.unit);
        attach.onclick=()=>prepareNote({category:'market',region,material:name,review:x});
        save.onclick=()=>{
          const review={...x};
          if(!numeric)for(const k of ['basis','assay','limit','unit','density','sources'])delete review[k];
          if(x.unit!=='mg/L')delete review.density;
          if(x.basis!=='Analit')delete review.assay;
          const evidence={version:1,savedAt:new Date().toISOString(),region,material:name,review,status,pending,calculation:calculation||null,notice:'Ön inceleme. Uygunluk onayı değildir.'};
          const url=URL.createObjectURL(new Blob([JSON.stringify(evidence,null,2)],{type:'application/json'}));
          const a=document.createElement('a');
          a.href=url;a.download='pazar-incelemesi-'+region+'.json';a.click();
          setTimeout(()=>URL.revokeObjectURL(url),30000);
        };
        summary.textContent=region+' · Pazar ve doz incelemesi · '+(gate.blocks.length?'Aktarım durdu · '+gate.blocks[0]:status);
        result.textContent=[status,...gate.blocks,...gate.checks].join(' · ')+' · '+(pending.join(' / ')||'Belgeler kullanıcı tarafından işaretlendi. Kalite sorumlusunun onayı gerekir.');
      }
      grid.addEventListener('input',update);
      update();
    }
  }
  return {assess,calculate,markets,mount,handoff,sampleAssessment};
})();
if(typeof module!=='undefined')module.exports=MarketReview;
