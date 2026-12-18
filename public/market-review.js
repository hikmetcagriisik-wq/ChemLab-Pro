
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
  function decimal(x,max) {
    const s=String(x).trim().replace(',','.');
    if(!/^\d{1,9}(\.\d{1,12})?$/.test(s))return null;
    const [a,b='']=s.split('.'), n=BigInt(a+b), d=10n**BigInt(b.length);
    return n>0n && n<=BigInt(max)*d ? {n,d} : null;
  }
  function assess(x) {
    const missing=['country','category','identity','purpose','reference','date'].filter(k=>!String(x[k]||'').trim());
    const today=new Date().toISOString().slice(0,10);
    if(missing.length || !/^\d{4}-\d{2}-\d{2}$/.test(x.date) || x.date>today ||
       !Number.isFinite(Date.parse(x.date)) || new Date(x.date).toISOString().slice(0,10)!==x.date || !x.checked)
      return 'Kaynak, tarih, kapsam ve koşullar doğrulanmalı.';
    if(x.rule==='Yasak')return 'Durdur · Girilen kayda göre kullanım yasak.';
    if(['Quantum satis','GMP'].includes(x.rule))return x.rule+' · Sayısal kıyas yok. Teknolojik ihtiyacı ve en düşük etkili dozu belgeleyin.';
    if(x.rule!=='Üst sınır')return 'İzin durumu belirsiz.';
    const dose=decimal(x.dose,100), limit=decimal(x.limit,999999999);
    if(!dose||!limit||!['mg/kg','mg/L'].includes(x.unit))return 'Nihai doz, pozitif sınır ve birim gerekli.';
    const fraction=x.basis==='Preparat' ? decimal(100,100) : x.basis==='Analit' && decimal(x.assay,100);
    if(!fraction)return 'Sınırın esasını ve gerekiyorsa preparattaki analit yüzdesini doğrulayın.';
    const density=x.unit==='mg/L'?decimal(x.density,999):decimal(1,1);
    if(!density)return 'Nihai ürün yoğunluğu gerekli.';
    const n=dose.n*100n*fraction.n*density.n, d=dose.d*fraction.d*density.d;
    const diff=n*limit.d-limit.n*d;
    const comparison=diff>0n?'Durdur · Girilen sınır aşıldı':diff===0n?'Tam sınırda':'Girilen sınırın altında';
    return comparison+' · '+(Number(n)/Number(d)).toLocaleString('tr-TR',{maximumSignificantDigits:12})+' '+x.unit;
  }
  function mount(id,name,dose,scope) {
    const root=document.getElementById(id);
    const market=document.getElementById('universalMarket').value;
    const key=JSON.stringify([market,name,dose,scope,document.getElementById('universalProduct').value,document.getElementById('universalMatrix').value]);
    if(root.reviewKey===key)return;
    root.reviewKey=key;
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
      function field(k,title,type='text',value='') {
        const label=add(grid,'label',title);
        const select=Array.isArray(type);
        const el=fields[k]=add(label,select?'select':'input');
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
      field('dose','Nihai üründe preparat (% k/k)','decimal',dose??'');
      field('basis','Sınırın esası',['Seçin','Preparat','Analit']);
      field('assay','Preparatta ölçülen analit (% k/k)','decimal');
      field('limit','Üst sınır','decimal');
      field('unit','Sınır birimi',['Seçin','mg/kg','mg/L']);
      field('density','Ürün yoğunluğu (kg/L)','decimal');
      field('checked','Güncel kaynak, kapsam, grup sınırı ve diğer katkı kaynaklarını doğruladım ','checkbox');
      field('label','Etiket kontrolü ','checkbox');
      field('allergen','Alerjen kontrolü ','checkbox');
      field('purity','Saflık, TDS ve COA kontrolü ','checkbox');
      const result=add(box,'p');
      result.setAttribute('aria-live','polite');
      function update(event) {
        if(event && event.target.type!=='checkbox') {
          for(const el of Object.values(fields))if(el.type==='checkbox')el.checked=false;
        }
        const x=Object.fromEntries(Object.entries(fields).map(([k,el])=>[k,el.type==='checkbox'?el.checked:el.value]));
        const numeric=x.rule==='Üst sınır';
        for(const k of ['basis','limit','unit','assay','density'])fields[k].parentElement.hidden=!numeric||(k==='assay'&&x.basis!=='Analit')||(k==='density'&&x.unit!=='mg/L');
        const pending=['label','allergen','purity'].filter(k=>!x[k]).map(k=>fields[k].parentElement.textContent.trim());
        const status=assess(x);
        summary.textContent=region+' · Pazar ve doz incelemesi · '+status;
        result.textContent=status+' · '+(pending.join(' / ')||'Belgeler kullanıcı tarafından işaretlendi. Kalite sorumlusunun onayı gerekir.');
      }
      grid.addEventListener('input',update);
      update();
    }
  }
  return {assess,markets,mount};
})();
if(typeof module!=='undefined')module.exports=MarketReview;
