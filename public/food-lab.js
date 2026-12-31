'use strict';
(function(root){
  const dry=[
    'Eleme ve tartım öncesinde tozların tane dağılımını, nemini ve yığın yoğunluğunu karşılaştırın.',
    'Düşük oranlı bileşenleri ana kuru bileşenin bir bölümüyle kademeli ön karıştırın. Toplam kütleye ikinci kez eklemeyin.',
    'Kuru karıştırıcıda doluluk ve süreyi kaydedin. Farklı noktalardan ve boşaltım boyunca örnek alın. Nakliye sonrasında ayrışmayı tekrar inceleyin.'
  ];
  const powderQC=['Homojenlik için işaret bileşen dağılımı','Nem, su aktivitesi, akış, topaklanma ve ambalaj bariyeri'];
  const profiles={
    bbq:{
      title:'Barbekü çeşnisi',family:'seasoning',base:'dry_blend',
      rows:[
        ['Tuz','Tat dengesi ve tuzluluk'],
        ['Şeker','Tatlılık ve asit dengesinin kurulması'],
        ['Toz kırmızı biber','Baharat gövdesi ve renk'],
        ['Soğan tozu','Kavrulmuş sebze notası'],
        ['Domates tozu','Meyvemsi asitlik ve gövde']
      ],steps:dry,checks:[...powderQC,'Uygulama yüzdesinde tuzluluk ve tatlılık, renk, kavrulmuş profil. Duman aroması düşünülürse pazar ve kullanım iznini ayrıca doğrulayın.'],
      alternative:'Acı veya tatlı biber seçimi acılığı ve renk yoğunluğunu birlikte değiştirir.'
    },
    tiramisuFlavour:{
      title:'Tiramisu aroması · toz ön karışım',family:'flavour',base:'dry_blend',
      rows:[
        ['Toz kahve aroması','Kavrulmuş kahve profili'],
        ['Toz krema aroması','Kremamsı orta nota'],
        ['Toz kakao aroması','Kakao bitişi'],
        ['Kuru taşıyıcı','Dağılım ve dozlama için seçilen taşıyıcı']
      ],
      steps:[...dry,'Uygulama numunesini ayrı tartın. İlave şekeri ve ön karışımı baz kütlesinden düşün. Aynı tatlı bazında aromasız kontrol ile karşılaştırın.'],
      checks:[...powderQC,'Ticari aroma ve taşıyıcıların formunu, tedarikçi doz aralıklarını ve hedef gıda kategorisini belgeleyin.',
        'Aynı sıcaklık ve bekleme süresinde kahve, kakao, krema, tatlılık ve istenmeyen son tadı kör değerlendirin.'],
      allergen:'Süt, yumurta, taşıyıcı içeriği ve çapraz temas beyanlarını her ticari form için doğrulayın.',
      alternative:'Kuru aroma yerine sıvı kullanmak farklı bir taşıyıcı ve proses gerektirir. Sıvı formu bu kuru pilotta kullanmayın.'
    },
    tiramisu:{
      title:'Tiramisu aromalı kuru karışım',family:'seasoning',base:'dry_blend',
      rows:[
        ['Çözünür kahve','Kavrulmuş nota ve acılık'],
        ['Şeker','Acılığı dengeleme ve hacim'],
        ['Kakao tozu','Kakao bitişi ve renk'],
        ['Krema tozu','Kremamsı gövde ve ağız hissi']
      ],steps:dry,checks:[...powderQC,'Hedef tatlı matrisinde kahve, kakao ve krema dengesini inceleyin. Kakao dispersiyonunu ve tortuyu ölçün.'],
      allergen:'Süt içeriğini ve çapraz teması doğrulayın. Yumurta içeren alternatifleri ayrı değerlendirin.',
      alternative:'Krema tozu yerine doğrulanmış toz aroma denenirse yağ, gövde ve kullanım dozunu yeniden çalışın. Bu çalışma saf aroma konsantresi değildir.'
    },
    mentorDry:{
      title:'Danışman çeşnisi · kuru karışım',family:'seasoning',base:'dry_blend',rows:[],
      steps:dry,checks:powderQC,alternative:'Oranlar danışman taslağıdır. Tadım ve analiz sonrası güncelleyin.'
    },
    mayo:{
      title:'Mayonez tipi sos',family:'sauce',base:'o_w',
      rows:[
        ['Su','Sürekli sulu faz'],
        ['Pastörize yumurta sarısı','Damlacık arayüzünde emülsiyon stabilizasyonu'],
        ['Bitkisel yağ','Dağılmış yağ fazı ve gövde'],
        ['Sirke','Asitlik ve tat']
      ],
      steps:['Sulu fazı ve emülgatörü hazırlayın. Asit ekleme sırasını formül ve doğrulanmış prosesle belirleyin.',
        'Yağı kontrollü besleyerek rotor-stator ile O/W ön emülsiyonu değerlendirin. Besleme debisi, kesme, hava sürüklenmesi ve sıcaklığı kaydedin.',
        'Faz yönünü ve damlacıkları kontrol edin. Eş koşullarda kıvam ve faz ayrılmasını zaman boyunca karşılaştırın.'],
      checks:['Sürekli faz, damlacık boyutu dağılımı, yağ salma ve viskozite','Denge pH ölçümü, titre edilebilir asitlik ve ayrı mikrobiyolojik doğrulama'],
      allergen:'Yumurta alerjeni, pastörizasyon belgesi ve depolama koşullarını doğrulayın.',
      alternative:'Yumurta yerine bitkisel emülgatör denemesi yeni bir ürün tasarımı gerektirir. Arayüz stabilitesini, adı ve etiketi tekrar değerlendirin.'
    },
    ketchup:{
      title:'Ketçap tipi sos',family:'sauce',base:'water',
      rows:[
        ['Domates salçası','Domates kuru maddesi ve kıvam'],
        ['Su','Sürekli faz ve kuru madde ayarı'],
        ['Şeker','Tat ve çözünür kuru madde'],
        ['Sirke','Asitlik ve tat'],
        ['Tuz','Lezzet dengesi']
      ],
      steps:['Salçanın kuru maddesi ve lif yapısını kontrol edin. Karıştırıcılı tankta suyla dağıtın.',
        'Çözünenleri ekleyin. Isıtma ve konsantrasyon denemesinde giriş, son kütle ve buharlaşmayı ölçün.',
        'Asit standardizasyonu, dolum ve soğutma sırasını tesis validasyonuyla kesinleştirin. Soğutulan örneğin akışını ölçün.'],
      checks:['Çözünür kuru madde, denge pH, titre edilebilir asitlik','Aynı sıcaklıkta akış mesafesi, serum ayrılması ve renk'],
      alternative:'Farklı kuru maddeli salçada suyu kütle dengesiyle yeniden hesaplayın. Aynı çözünür kuru madde aynı akışı garanti etmez.'
    },
    drink:{
      title:'Toz içecek',family:'beverage_powder',base:'dry_blend',
      rows:[['Şeker','Tat ve hacim'],['Toz aroma','Hedef lezzet profili']],
      steps:dry,checks:[...powderQC,'Porsiyon, eklenen su miktarı ve sıcaklığıyla birlikte pH, çözünme, tortu ve lezzeti kaydedin.'],
      alternative:'Şekersiz seçenekte kaybolan hacim ve tatlılık ayrı tasarlanır. Eşit kütleyle ikame yapmayın.'
    }
  };
  function number(v){
    if(typeof v==='number')return Number.isFinite(v)?v:null;
    if(typeof v!=='string'||!/^\d+(?:[.,]\d+)?$/.test(v.trim()))return null;
    const n=Number(v.replace(',','.'));return Number.isFinite(n)?n:null;
  }
  function check(input){
    const p=Object.hasOwn(profiles,input.profile)?profiles[input.profile]:null;
    if(!p)throw Error('Ürün tipini seçin.');
    const errors=[],names=new Set();
    const batch=number(input.batchKg),hasBatch=batch!==null&&batch>=0.001&&batch<=50000;
    if(!hasBatch&&input.batchKg!=null&&input.batchKg!=='')errors.push('Giriş partisi 0,001–50.000 kg aralığında olmalı.');
    if(!['%','kg','g'].includes(input.unit))errors.push('Birim seçin.');
    if(input.unit!=='%'&&!hasBatch)errors.push('Kütleyle giriş için parti miktarı gereklidir.');
    const rows=Array.isArray(input.rows)?input.rows:[];
    if(!rows.length||rows.length<p.rows.length||rows.length>100)errors.push('Gerekli bileşenleri kontrol edin. En fazla 100 satır kullanılabilir.');
    const ingredients=rows.map((r,i)=>{
      const [role,fn]=p.rows[i]||['',String(r?.function||'').trim()];
      const form=String(r?.name||'').trim(),key=form.toLocaleLowerCase('tr-TR');
      if(!form||form.length>120||!fn||fn.length>300||names.has(key))errors.push((i+1)+'. satırda farklı bir hammadde ve işlev belirtin.');
      names.add(key);
      const amount=number(r?.value);
      const percent=amount===null?null:input.unit==='%'?amount:hasBatch?amount*(input.unit==='g'?0.1:100)/batch:null;
      if(!(percent>0&&percent<=100))errors.push((i+1)+'. satır miktarı eksik veya geçersiz.');
      return {name:role&&role!==form?role+' · '+form:form,role,form,function:fn,percent,
        kg:hasBatch&&percent>0&&percent<=100?batch*percent/100:null};
    });
    const total=ingredients.reduce((a,r)=>a+(r.percent||0),0);
    if(!Number.isFinite(total)||Math.abs(total-100)>1e-7)errors.push('Toplam %100 olmalı. Oranlar otomatik düzeltilmez.');
    const out=number(input.outputKg);
    if(input.outputKg!=null&&input.outputKg!==''&&(!hasBatch||!(out>0&&out<=batch)))errors.push('Ölçülen çıkış sıfırdan büyük olmalı ve toplam girişi aşmamalı.');
    const loss=hasBatch&&out>0&&out<=batch?batch-out:null;
    let trial=null;
    if(input.profile==='tiramisuFlavour'){
      const finalG=number(input.finalG),dose=number(input.dosePct),sugarG=number(input.sugarG);
      if(!hasBatch)errors.push('Ön karışım giriş partisini belirtin.');
      if(ingredients.some(i=>/\b(liquid|oil)\b|sıvı|şurup|oleoresin/i.test(i.form)))errors.push('Kuru ön karışımda yalnız toz formları kullanın.');
      if(!(finalG>0&&finalG<=50000000&&dose>0&&dose<100&&sugarG!==null&&sugarG>=0))
        errors.push('Nihai numune, kullanım dozu ve ilave şeker miktarını girin. Eklenmiyorsa şeker için 0 girin.');
      else{
        const premixG=finalG*dose/100,baseG=finalG-premixG-sugarG;
        if(!(baseG>0))errors.push('Aroma ve ilave şeker sonrasında tatlı bazı için kütle kalmalı.');
        if(hasBatch&&premixG>(out??batch)*1000)errors.push('Numune için gereken aroma mevcut ön karışım miktarını aşıyor.');
        if(!errors.length)trial={finalG,dosePct:dose,premixG,baseG,sugarG,measured:loss!==null};
      }
    }
    const recipe={productName:p.title,productFamily:p.family,targetBase:p.base,batchKg:hasBatch?batch:null,
      variant:'Pilot · giriş kütlesi',ingredients,processSteps:p.steps,qualityChecks:p.checks,
      criticalParameters:['Ekipman, süre, sıcaklık ve karıştırma hızı pilotta kaydedilmelidir.',p.alternative],
      allergenNotes:[p.allergen||'Alerjenleri ve çapraz teması tedarikçi belgeleriyle doğrulayın.'],
      regulatoryNotes:['Pazar, kategori, katkı izinleri ve etiket için yetkili inceleme gerekir.'],
      assumptions:['Yüzdeler işlem öncesi girdilere aittir. Kayıp bileşimi bilinmeden nihai konsantrasyon hesaplanmaz.',
        loss===null?'Ölçülen çıkış yok. Verim bilinmiyor.':'Ölçülen çıkış '+out+' kg · fark '+Number(loss.toPrecision(8))+' kg · kütle verimi %'+(out/batch*100).toFixed(2)],
      formulaStatus:errors.length?'needs_data':'draft',
      validation:{status:errors.length?'needs_data':'balanced_draft',totalPercent:total,issues:errors}};
    if(trial){
      const g=n=>Number(n.toPrecision(10)).toLocaleString('tr-TR',{maximumSignificantDigits:10})+' g';
      recipe.application=trial;
      const line='Nihai numune '+g(trial.finalG)+' · Tatlı bazı '+g(trial.baseG)+' + ilave şeker '+g(trial.sugarG)+' + aroma ön karışımı '+g(trial.premixG)+' (%'+trial.dosePct+').';
      recipe.processSteps=[...p.steps,line];
      recipe.assumptions.push(line,'Şeker miktarı yalnız ilave şekerdir. Baz ve ticari aroma içindeki miktarlar bilinmiyor.',
        trial.measured?'Ölçülen çıkış miktarıyla karşılaştırıldı.':'Kullanılabilir çıkış bilinmiyor. Uygulama öncesi tartın.');
    }
    return {recipe,total,loss,errors};
  }
  function mount(apply){
    const get=id=>document.getElementById(id);
    const profile=get('pilotProfile'),batch=get('foodProductBatch'),unit=get('pilotUnit'),
      rows=get('pilotRows'),measured=get('pilotOutput'),summary=get('pilotSummary'),button=get('pilotApply');
    const trialFields={finalG:get('trialFinalG'),dosePct:get('trialDosePct'),sugarG:get('trialSugarG')};
    let current='',lastUnit=unit.value;
    for(const [key,p] of Object.entries(profiles))profile.add(new Option(p.title,key));
    function field(text,value,kind){
      const label=document.createElement('label'),input=document.createElement('input');
      label.textContent=text;
      input.className='input';input.dataset.field=kind;input.value=value;input.maxLength=kind==='function'?300:120;
      if(kind==='value')input.inputMode='decimal';
      label.append(input);return label;
    }
    function add(name='',fn='',optional=false){
      const row=document.createElement('div');
      row.className='pilotRow';
      const role=field(optional?'İşlev':fn,optional?fn:name,optional?'function':'name');
      const dose=field('Miktar ('+unit.value+')','','value');
      if(optional)row.append(field('Hammadde ve form',name,'name'));
      row.append(role,dose,document.createElement('output'));
      if(optional){
        const del=document.createElement('button');
        del.type='button';del.className='btn btn-sm';del.textContent='Kaldır';
        del.onclick=()=>{row.remove();refresh()};row.append(del);
      }
      rows.append(row);
    }
    function read(){
      const extra=current==='tiramisuFlavour'?Object.fromEntries(Object.entries(trialFields).map(([k,el])=>[k,el.value])):{};
      return {...extra,profile:current,batchKg:batch.value,unit:unit.value,outputKg:measured.value,
        rows:Array.from(rows.children,(row,i)=>({
          name:row.querySelector('[data-field=name]').value,
          function:row.querySelector('[data-field=function]')?.value||profiles[current].rows[i]?.[1],
          value:row.querySelector('[data-field=value]').value
        }))};
    }
    function refresh(){
      get('btnRunFoodProductAi').textContent=get('foodProductFamily').value==='flavour'?'Aroma pilotunu değerlendir':'AI ile reçete oluştur';
      if(!current)return;
      const {recipe,total,errors}=check(read());
      if(get('foodProductFamily').value!==recipe.productFamily)errors.unshift('Ürün ailesini seçtiğiniz pilotla eşleştirin.');
      if(batch.validity.badInput)errors.unshift('Parti değeri geçersiz.');
      const fmt=v=>Number(v.toPrecision(8)).toLocaleString('tr-TR',{maximumSignificantDigits:8});
      recipe.ingredients.forEach((r,i)=>{
        const output=rows.children[i].querySelector('output');
        output.textContent=r.kg!==null?'%'+fmt(r.percent)+' · '+fmt(r.kg*1000)+' g':'—';
      });
      summary.textContent='Toplam %'+fmt(total)+' · '+(errors.length?errors[0]+' ('+errors.length+' kontrol)':recipe.assumptions[1]);
      if(recipe.application&&!errors.length)summary.textContent+=' '+recipe.assumptions.slice(2).join(' ');
      button.disabled=errors.length!==0;
      return recipe;
    }
    function load(){
      current=profile.value;rows.replaceChildren();measured.value='';
      get('pilotBody').hidden=!current;
      get('trialApplication').hidden=current!=='tiramisuFlavour';
      for(const el of Object.values(trialFields))el.value='';
      if(!current)return;
      const p=profiles[current];
      get('foodProductFamily').value=p.family;
      p.rows.forEach(([name,fn])=>add(name,fn));
      get('pilotPlan').textContent=[...p.steps,...p.checks,p.alternative,p.allergen].filter(Boolean).join('\n');
      refresh();
    }
    profile.onchange=()=>{
      if(current&&read().rows.some(r=>r.value)&&!confirm('Girilen miktarlar temizlensin ve yeni taslak açılsın mı?')){profile.value=current;return}
      load();
    };
    unit.onchange=()=>{
      if(current&&read().rows.some(r=>r.value)&&!confirm('Birim değişince girilen miktarlar temizlenecek. Devam edilsin mi?')){unit.value=lastUnit;return}
      lastUnit=unit.value;
      rows.querySelectorAll('[data-field=value]').forEach(input=>{
        input.value='';input.parentNode.firstChild.textContent='Miktar ('+unit.value+')';
      });refresh();
    };
    get('pilotAdd').onclick=()=>{if(rows.children.length<100){add('','',true);refresh()}};
    for(const el of [batch,measured,rows,get('foodProductFamily'),...Object.values(trialFields)])el.addEventListener('input',refresh);
    button.onclick=()=>{
      const recipe=refresh();
      if(!button.disabled&&recipe){
        recipe.pilotInput=read();
        apply(recipe,get('foodProductBrief').value.trim()||recipe.productName);
      }
    };
    function restore(input,brief){
      const p=profiles[input?.profile];
      if(!p||!Array.isArray(input.rows)||input.rows.length>100||check(input).errors.length)throw Error('Sürüm kontrolü başarısız.');
      if(current&&read().rows.some(r=>r.value)&&!confirm('Çalışma alanına seçilen sürüm kopyalansın mı?'))return;
      profile.value=input.profile;
      unit.value=lastUnit=input.unit;
      batch.value=input.batchKg??'';
      get('foodProductBrief').value=brief||p.title;
      load();
      measured.value=input.outputKg??'';
      if(current==='tiramisuFlavour')for(const [k,el] of Object.entries(trialFields))el.value=input[k]??'';
      input.rows.forEach((row,i)=>{
        if(i>=p.rows.length)add(row.name,row.function,true);
        const el=rows.children[i];
        el.querySelector('[data-field=name]').value=row.name;
        el.querySelector('[data-field=value]').value=row.value;
      });
      refresh();
    }
    return {refresh,restore};
  }
  const api={profiles,check,mount};
  if(typeof module!=='undefined')module.exports=api;
  else root.FoodLab=api;
})(globalThis);

