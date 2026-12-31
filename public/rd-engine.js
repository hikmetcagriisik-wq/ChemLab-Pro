'use strict';
/* Shared deterministic pilot rules (browser and server). All numeric templates are
   experimental engineering starting points, never validated commercial recipes. */
(function(root){
// "Kara havuç" and the ASCII spelling name the same botanical source.
const lower=s=>String(s||'').toLocaleLowerCase('tr').replace(/ı/g,'i').replace(/\u0307/g,'')
 .replace(/(?<!\p{L})(siyah|mor|kara)(\s+)havu[cç]/gu,(_,word,gap)=>(word==='kara'?'siyah':word)+gap+'havuç');
const Material=typeof module!=='undefined'&&module.exports?require('./material-form'):root.MaterialForm;
// Only fixed, public color descriptors leave the device; fruit/food names in a
// shade are not a request for that botanical raw material.
function targetTone(q){
 const t=lower(q);
 const shades=[
 ['green','Antep fıstığı yeşili',/antep\s*fisti|fistik yeşil|fistiği yeşil|pistachio/],
 ['green','Zümrüt yeşili',/zümrüt/],['red','Vişne kırmızısı',/vişne/],['red','Bordo',/bordo/],
 ['purple','Böğürtlen moru',/böğürtlen.{0,12}mor/],['pink','Somon pembesi',/somon.{0,12}pembe/],
 ['pink','Çilek pembesi',/çilek.{0,12}pembe/],['yellow','Limon sarısı',/limon.{0,12}sari/],
 ['orange','Kiremit turuncusu',/kiremit.{0,12}turuncu/],['blue','Gökyüzü mavisi',/gökyüzü.{0,12}mavi/],
 ['blue','Turkuaz',/turkuaz/],['brown','Karamel kahverengisi',/karamel.{0,12}kahverengi/]];
 const named=shades.find(x=>x[2].test(t));
 if(named)return {color:named[0],shade:named[1]};
 const families=[['green','Yeşil',/yeşil|green/],['purple','Mor',/mor(?!tal)|purple/],['blue','Mavi',/mavi|blue/],['orange','Turuncu',/turuncu|orange/],['yellow','Sarı',/sari|yellow/],['pink','Pembe',/pembe|pink/],['red','Kırmızı',/kirmizi|red/],['brown','Kahverengi',/kahverengi|brown|karamel/]];
 const match=families.find(x=>x[2].test(t));
 if(!match)return {color:'unknown',shade:''};
 const modifier=/pastel/.test(t)?'Pastel':/koyu/.test(t)?'Koyu':/açik/.test(t)?'Açık':/canli|parlak/.test(t)?'Canlı':'';
 return {color:match[0],shade:modifier?modifier+' '+match[1].toLocaleLowerCase('tr'):match[1]};
}
function autoPigment(i){
 return !!i&&['colorant','extraction'].includes(i.target)&&i.color!=='unknown'&&i.raw==='unspecified'&&i.pigment==='unknown'&&!i.explicitCaramel;
}
function colorCandidates(i){
 if(!autoPigment(i))return [];
 const ids={green:['chlorophyll','safflower','spirulina'],purple:['black_carrot','red_cabbage','purple_potato','beet','spirulina'],blue:['spirulina'],orange:['carrot','annatto','paprika'],yellow:['safflower','marigold','turmeric','carrot'],pink:['beet','black_carrot','red_radish','pitaya'],red:['red_radish','black_carrot','beet','paprika','tomato'],brown:[]}[i.color]||[];
 return ids.filter(id=>!i.exclude?.includes(id)&&!i.exclude?.includes(catalogue.find(x=>x.id===id)?.family)).map(id=>{const c=catalogue.find(x=>x.id===id);return {id,name:c.name,pigment:c.pigment,route:c.route};});
}
function colorGuidance(i){
 if(!autoPigment(i))return '';
 const hint={purple:'Asidik matriste mor garanti değil. Fikosiyanin paçalı yalnız uygun soğuk, pH ve berraklık denemesinde; karamel mavi pigment değildir.',green:'Yağ çözeltisi ile sulu pigmentli W/O farklıdır. Fıstık tonu için sarı alt tonu karşılaştır.',blue:'Fikosiyanin asit ve ısı riski; gerçek koşullar uygun değilse zorla reçete üretme.',orange:'Karotenoid yağ çözeltisi, CWD ve O/W dispersiyonu ayrı; berraklık şartında O/W uygun olmayabilir.',yellow:'Suda çözünen aspir ve yağ uyumlu karotenoid/kurkumin rotalarını ayır.',pink:'Betalain ve antosiyanin profillerini gerçek pH, ısı ve tonla karşılaştır.',red:'Sulu antosiyanin/betalain ve yağ uyumlu paprika/likopen rotalarını ayır.',brown:'E150a/b/c/d sınıflarını yük, matris ve pazar koşuluna göre karşılaştır; birbirinin otomatik ikamesi değil.'}[i.color];
 return 'Pigment seçimi otomatik; hedef '+(i.shade||i.color)+'. '+(i.app==='unknown'?'Müşteri matrisi bilinmiyor; tüm öneriler koşullu. ':'')+hint+' Ticari form ve renk gücüyle pilot doğrula.';
}
// Distinguish explicit manufacture from preparation; a rejected route is not a requested route.
function caramelTask(q){
 const t=lower(q).replace(/e[ -]*150[ -]*([abcd])\b/g,'e150$1');
 const request=t.replace(/(?:hazir\s+(?:karamel|e150[abcd])\b|seyrelt[\p{L}]*|standardiz[\p{L}]*|preparat\b|dozaj\b)[^.!?;,:]{0,85}?\s+(?:değil|degil|istemiyorum|istenmiyor|yapilmasin|olmasin)\b/gu,' ');
 const manufacture=/üret|uret|imal|nasil yap|sifirdan|şekerden|sekerden|glikozdan|hammaddeden|manufactur/.test(request);
 const fromRaw=/sifirdan|(?:şeker|seker|sakkaroz|glikoz|dekstroz|karbonhidrat)(?:den|dan|ten|tan|\s+hammaddesi(?:nden)?|\s+kullanarak)|hammaddeden/.test(request);
 const negativeManufacture=/(?:üret|uret|imal)[\p{L}]*\s+(?:istemiyorum|istemiyoruz|değil|degil|istenmiyor)\b/u.test(request);
 if(negativeManufacture||/seyrelt|standardiz|hazir karamel|hazir e|dozaj|ile renklendir/.test(request))return 'preparation';
 if(/preparat|uygula|kullanarak/.test(request)&&!(manufacture&&fromRaw))return 'preparation';
 if(manufacture||/^\s*(?:sivi |karamel )?(?:e\s*)?150\s*[abcd](?:\s+(?:sivi|karamel|toz|renklendiricisi|renklendirici|reçete\w*))*\s*[?.!]*$/.test(request))return 'manufacture';
 return 'unspecified';
}
// Controlled exclusions are independent of trade names and never assert label compliance.
const exclusions=[
 ['black_carrot','Siyah havuç',/(?:siyah|mor) havuç|black carrot/],
 ['red_cabbage','Kırmızı lahana',/kirmizi lahana|red cabbage/],
 ['spirulina','Spirulina / fikosiyanin',/spirulina|fikosiyanin|phycocyanin/],
 ['beet','Pancar',/(?:kirmizi )?pancar|beet(?:root)?|betanin|e[ -]?162/],
 ['turmeric','Zerdeçal / kurkumin',/zerdeçal|turmeric|kurkumin|curcumin|e[ -]?100/],
 ['paprika','Paprika',/paprika|kirmizi biber|capsanthin|e[ -]?160c/],
 ['anthocyanin','Antosiyanin',/antosiyan(?:in)?|anthocyanins?|e[ -]?163/],
 ['chlorophyll','Klorofil',/klorofil|chlorophyll|e[ -]?14[01]/],
 ['sugar','Şeker',/şeker|seker|sugar|sakkaroz|sükroz|sucrose|dekstroz|dextrose|glikoz|glukoz|glucose|fruktoz|fructose/],
 ['maltodextrin','Maltodekstrin',/malto[ -]?(?:dekstrin|dextrin)/],
 ['gum','Gam arabik',/gam arabik|arap zamki|gum arabic|acacia gum|e[ -]?414/],
 ['glycerol','Gliserin',/gliserin|gliserol|glycer(?:ol|in|ine)|e[ -]?422/],
 ['osa','OSA',/osa|oktenil süksinat|octenyl succinate|e[ -]?1450/],
 ['pgpr','PGPR',/pgpr|poligliserol polirisinoleat|polyglycerol polyricinoleate|e[ -]?476/],
 ['polysorbate','Polisorbat 80',/polisorbat 80|polysorbate 80|tween 80|e[ -]?433/],
 ['spray','Sprey kurutma',/sprey kurutma|püskürtmeli kurutma|spray[ -]drying/],
 ['w_o','W/O',/w\s*[-/]\s*o|yağ içinde su|water[ -]in[ -]oil/],
 ['o_w','O/W',/o\s*[-/]\s*w|su içinde yağ|oil[ -]in[ -]water/],
 ['clear','Berraklık',/berrak|şeffaf|seffaf|clear/]
].map(([id,label,pattern])=>{
 const word='(?:'+pattern.source.replaceAll(' ',String.raw`\s+`)+')';
 const begin=String.raw`(?<![\p{L}\d])`,end=String.raw`(?![\p{L}\d])`;
 const suffix=String.raw`(?:['’ -]?(?:siz|süz|suz)|[ -]free|\s+(?:olmasin|olmadan|istemiyorum|hariç|kullanma(?:dan|yin|yiniz)?|değil|degil|yerine|ekleme|eklemeden))`;
 const prefix=String.raw`(?:without|exclude|no|not)\s+`;
 return {id,label,word,hit:new RegExp(begin+word+end,'u'),negative:new RegExp(begin+'(?:'+word+suffix+'|'+prefix+word+')'+end,'gu')};
});
function excludeCodes(ids){
 return exclusions.filter(x=>Array.isArray(ids)&&ids.includes(x.id)).map(x=>x.id);
}
function excludedLabels(i){
 const ids=excludeCodes(i?.exclude);
 return exclusions.filter(x=>ids.includes(x.id)).map(x=>x.label);
}
const listWord='(?:'+exclusions.map(x=>x.word).join('|')+')';
const groupedExclusion=new RegExp(String.raw`(?<![\p{L}\d])`+listWord+String.raw`(?:\s+(?:ve|veya|ya da)\s+`+listWord+String.raw`){1,5}\s+(?:istemiyorum|olmasin|hariç|kullanma(?:dan|yin|yiniz)?|ekleme)(?![\p{L}\d])`,'gu');
function requirements(input){
 const raw=String(input||''),ids=[];
 let clean=lower(raw).replace(groupedExclusion,group=>{
  for(const x of exclusions)if(x.hit.test(group))ids.push(x.id);
  return ' ';
 });
 for(const x of exclusions){
  clean=clean.replace(x.negative,()=>{ids.push(x.id);return ' '});
 }
 return {positive:ids.length?clean:raw,exclude:excludeCodes(ids)};
}
function blockedIngredient(name,ids){
 const t=lower(name);
 return exclusions.some(x=>ids.includes(x.id)&&x.hit.test(t));

}
function violations(f,i){
 const ids=excludeCodes(i?.exclude);
 if(!ids.length)return [];
 const rows=(f.rows||[]).map(r=>lower(r.name));
 const steps=(f.manufacturingSteps||[]).map(s=>lower([s.step,s.equipment].join(' ')));
 const bad=exclusions.filter(x=>ids.includes(x.id)&&(
  rows.some(name=>x.hit.test(name))||
  x.id==='spray'&&(f.kind==='spray_feed'||f.targetForm==='powder_sd'||steps.some(s=>x.hit.test(s)||/spray dryer|sprey kurutucu/.test(s)))||
  x.id==='o_w'&&(f.targetPhase==='o_w'||f.targetForm==='oil_emulsion')||
  x.id==='w_o'&&(f.targetPhase==='w_o'||f.targetForm==='oil_from_water')
 ));
 return bad.map(x=>'Talepte hariç tutuldu · '+x.label);
}
function restrict(f,i){
 const ids=excludeCodes(i.exclude);
 if(!ids.length)return f;
 return {...f,rows:f.rows.map(r=>({...r,
  substitutes:(r.substitutes||[]).filter(s=>!blockedIngredient(s.name,ids)),
  ...(r.stock?{stock:r.stock.filter(s=>!blockedIngredient(s.name,ids))}:{})
 }))};
}
function exclusionPrompt(i){
 const labels=excludedLabels(i),material=materialContext(i);
 const binding=material?' Ticari hammadde '+material.name+' · '+material.label+'. Ürün hedefi · '+material.target+'. '+(material.others||[]).map(x=>'Birlikte istenen girdi '+x.name+' · '+x.label+'. ').join('')+'Hammadde ve ticari formu aynı satırda açıkça belirt. Diğer formların renk gücünü, kuru maddesini veya dozunu eşitleme. ':'';
 return binding+(labels.length?' Kullanıcı bunları hariç tutuyor: '+labels.join(', ')+'. Örnekler ve stoklar bu kısıtı değiştirmez. Reçete, ikame ve proses önerilerinde kullanma. Uygun yol yoksa duruş ve gerekçe bildir. Etiket uygunluğu varsayma. ':'');
}
// Keep commercial identity separate from the customer's desired preparation.
const materialNames=Material.names;
const targetForms={liquid:'Sıvı',dry_blend:'Kuru karışım',powder_sd:'Sprey kurutulmuş toz',anhydrous:'Susuz'};
const sourceOf=id=>catalogue.find(c=>c.id===id);
// Every material that must be matched in a recipe. Codes only, never the user's words.
function requestedInputs(i){
 const extra=Array.isArray(i?.otherInputs)?i.otherInputs.slice(0,4):[];
 return [{raw:i?.raw,form:i?.inputForm},...extra].filter((x,n,all)=>x&&sourceOf(x.raw)&&Material.has(x.form)&&all.findIndex(y=>y?.raw===x.raw)===n);
}
function targetOf(i){
 return i?.form==='powder_sd'?'powder_sd':i?.form==='dry_blend'?'dry_blend':i?.outputLiquid?'liquid':i?.form==='anhydrous'?'anhydrous':'';
}
function materialContext(i){
 const [main,...others]=requestedInputs(i);
 if(!main)return null;
 const form=targetOf(i);
 return {raw:main.raw,name:sourceOf(main.raw).name,inputForm:main.form,label:materialNames[main.form],target:targetForms[form]||'Belirtilmedi',targetForm:form,
  ...(others.length?{others:others.map(x=>({raw:x.raw,name:sourceOf(x.raw).name,inputForm:x.form,label:materialNames[x.form]}))}:{})};
}
// Readable pair for every screen and report. Missing sides stay visibly missing.
function materialLabels(i){
 const list=requestedInputs(i),source=sourceOf(i?.raw);
 return {input:list.length?list.map(x=>sourceOf(x.raw).name+' · '+materialNames[x.form]).join(' + '):source?source.name+' · form belirtilmedi':'Belirtilmedi',
  target:targetForms[targetOf(i)]||'Belirtilmedi',known:list.length>0||!!targetOf(i)};
}
function materialErrors(i){
 const errors=[],list=requestedInputs(i);
 if(i?.formConflict==='input')errors.push('Yazılı ticari form ile seçilen ticari girdi farklı. Birini düzeltin.');
 if(i?.formConflict==='output')errors.push('Yazılı ürün formu ile seçilen hedef ürün farklı. Birini düzeltin.');
 if(i?.inputUnclear)errors.push(i.inputChoices?.length?'Tek bir ticari girdi formu seçin · '+i.inputChoices.filter(Material.has).map(x=>materialNames[x]).join(' / ')+'.':
  'Bir pigment kaynağı ve tek bir ticari girdi formu belirtin.');
 if(i?.outputLiquid&&['dry_blend','powder_sd'].includes(i.form))errors.push('Hedef ürün formunu netleştirin. Sıvı ve toz birlikte seçilemez.');
 if(i?.form==='dry_blend'&&list.some(x=>Material.liquids.includes(x.form)))
  errors.push('Sıvı girdiden doğrudan kuru karışım önerilemez. Kurutma yöntemini ve kuru maddeyi doğrulayın veya toz girdi seçin.');
 return errors;
}
// At most three concrete questions. An option carries a code the form can submit.
function materialQuestions(i){
 const out=[],list=requestedInputs(i),option=(field,id,label)=>({field,id,label:label||materialNames[id]||targetForms[id]});
 if(i?.target!=='colorant')return out;
 if(i.inputUnclear){
  if(i.inputChoices?.length)out.push({id:'form',blocking:true,text:'Hangi ticari girdi kullanılacak?',options:i.inputChoices.filter(Material.has).map(x=>option('input',x))});
  else out.push({id:'source',blocking:true,text:'Pigment kaynağı nedir? Kaynağı ve ticari formu yan yana yazın. Örneğin siyah havuç ekstrakt tozu.',options:[]});
 }
 const open=list.find(x=>Material.vague.includes(x.form));
 if(open)out.push({id:'state',blocking:true,text:sourceOf(open.raw).name+(open.form==='extract'?' ekstraktı':' konsantresi')+' sıvı mı, toz mu? Etiket veya analiz belgesine bakın.',
  options:open.raw===i.raw?(open.form==='extract'?['liquid_extract','extract_powder']:['liquid_concentrate','powder']).map(x=>option('input',x)):[]});
 if(i.form==='dry_blend'&&list.some(x=>Material.liquids.includes(x.form)))out.push({id:'drying',blocking:true,text:'Sıvı girdi nasıl toza dönüşecek?',options:[option('output','powder_sd','Sprey kurutma')]});
 if((list.length||i.inputUnclear)&&!targetOf(i))out.push({id:'target',blocking:false,text:'Hedef ürün sıvı mı, toz mu olacak?',options:['liquid','dry_blend','powder_sd'].map(x=>option('output',x))});
 if(list.length&&!open&&!i.inputUnclear){
  out.push({id:'strength',blocking:false,text:'Lotun kuru maddesi ve renk gücü nedir? Yöntemi ve birimi analiz belgesinden yazın.',options:[]});
  if(i.app==='unknown')out.push({id:'matrix',blocking:false,text:'Hangi gıdada kullanılacak? pH, ısı ve süreyi ekleyin.',options:[]});
 }
 return out.slice(0,3);
}
// A next step without an invented dose. Used when no template matches the commercial form.
function materialPlan(i){
 const list=requestedInputs(i);
 if(!list.length)return null;
 const target=targetOf(i),wet=list.some(x=>Material.liquids.includes(x.form)),dry=list.some(x=>Material.solids.includes(x.form));
 const oil=/^oil/.test(i.phase)||list.some(x=>x.form==='oleoresin');
 const plan=target==='powder_sd'?['Besleme kuru maddesini gravimetrik ölçün. Taşıyıcısız kontrol ile tek taşıyıcılı beslemeyi eş kuru maddede kurutun.','Tozda nem, su aktivitesi ve kuru bazda renk gücünü beslemeyle karşılaştırın.','Duvarda yapışma, erime veya renk kaybı görülürse durun.']:
  target==='dry_blend'?['Aynı lottan küçük bir ön karışım ve taşıyıcısız kontrol hazırlayın.','Üç noktadan alınan numunelerde renk gücü, nem ve elek dağılımını karşılaştırın.','Topaklanma veya numuneler arasında ton farkı varsa ölçek büyütmeyin.']:
  oil?['Aynı girdiyi iki farklı yağ taşıyıcıda, ısıtmayı kademeli artırarak karşılaştırın.','Berraklığı, 24 saat sonra tortuyu ve soğukta kristallenmeyi kaydedin.','Çözünmeyen kalıntı veya koku değişimi görülürse durun.']:
  dry?['Aynı lottan artan derişimde küçük bir çözünme serisi ve pigmentsiz kontrol hazırlayın. Tozu suya karıştırarak ekleyin.','Çözünme süresi, pH, tortu, bulanıklık ve absorbansı hemen ve 24 saat sonra ölçün.','Topaklanma, tortu veya ton kayması görülen derişimi elemeden ölçek büyütmeyin.']:
  ['Konsantreyi hedef matriste artan derişimde seyreltip pigmentsiz kontrolle karşılaştırın.','pH, kuru madde, bulanıklık ve absorbansı ısıl işlemden önce ve sonra ölçün.','Çökelme veya ton kayması görülürse durun.'];
 return {experiment:plan[0],measure:plan[1],stop:plan[2],
  note:(wet&&dry?'Sıvı ve toz girdilerin':'Farklı ticari formların')+' renk gücü ve kuru maddesi eşit değildir. Form değişince güç, kuru madde, lot, çözünürlük ve uygulama koşulunu yeniden doğrulayın.'};
}
const rowMaterial=row=>Material.rowForm(lower(row?.name),lower(row?.form));
function inputIssues(f,i){
 const issues=materialErrors(i);
 if(i?.outputLiquid&&(f.kind==='spray_feed'||[f.targetPhase,f.targetForm].some(v=>['dry_blend','powder','powder_sd'].includes(v))))issues.push('Sıvı ürün hedefi için toz aday kullanılamaz.');
 for(const {raw,form} of requestedInputs(i)){
  const source=sourceOf(raw),rows=(f.rows||[]).filter(r=>source.pattern.test(lower(r.name)));
  if(!rows.length)issues.push('Aday '+source.name+' içermiyor. İstenen girdi · '+materialNames[form]+'.');
  else if(rows.some(r=>rowMaterial(r)!==form))issues.push(source.name+' için istenen ticari form doğrulanamadı. Beklenen girdi · '+materialNames[form]+'.');
 }
 const source=sourceOf(i?.raw),refusedForms=Array.isArray(i?.refusedForms)?i.refusedForms:[];
 if(source&&refusedForms.length&&(f.rows||[]).some(r=>source.pattern.test(lower(r.name))&&refusedForms.includes(rowMaterial(r))))
  issues.push(source.name+' için hariç tutulan ticari form kullanılmış.');
 return issues;
}
// The same stop rule runs in the browser and on the server, before any model call.
// A dialogue about an existing pilot stops only on a direct contradiction.
function materialStops(i,purpose='design'){
 if(purpose!=='design')return i?.formConflict?materialErrors({formConflict:i.formConflict}):[];
 const errors=materialErrors(i),covered=errors.length>0;
 return [...errors,...(covered?[]:materialQuestions(i).filter(x=>x.blocking).map(x=>x.text))];
}
const inputForms=Object.keys(materialNames),outputForms=['liquid','dry_blend','powder_sd'];
// Explicit form controls. They may complete or narrow the text, never silently override it.
function applyMaterial(i,choice){
 if(!choice||i.target!=='colorant')return i;
 const next={...i},{input,output}=choice;
 if(inputForms.includes(input)){
  const allowed=!i.inputForm&&!i.inputUnclear||i.inputForm===input||i.inputChoices?.includes(input)||i.inputPending===input||
   Material.narrower[i.inputForm]?.includes(input)||i.inputForm==='concentrate'&&input==='powder';
  if(!allowed||i.refusedForms?.includes(input))next.formConflict='input';
  else if(sourceOf(i.raw)){next.inputForm=input;delete next.inputUnclear;delete next.inputChoices;delete next.inputPending}
  else next.inputUnclear=true;
 }
 if(outputForms.includes(output)){
  const now=targetOf(i);
  if(output==='liquid'){if(['dry_blend','powder_sd'].includes(now))next.formConflict='output';else next.outputLiquid=true}
  else if(i.outputLiquid||now==='anhydrous'||now==='powder_sd'&&output==='dry_blend')next.formConflict='output';
  else next.form=output;
 }
 return next;
}
// A revision keeps the commercial form only while it still names the same source.
function inheritMaterial(i,prior){
 if(!prior||i.target!=='colorant')return i;
 const next={...i},same=sourceOf(i.raw)&&prior.raw===i.raw;
 if(same&&i.inputPending&&i.inputUnclear){next.inputForm=i.inputPending;delete next.inputPending;delete next.inputUnclear}
 else if(same&&!i.inputForm&&!i.inputUnclear&&Material.has(prior.inputForm)&&!i.refusedForms?.includes(prior.inputForm)){
  next.inputForm=prior.inputForm;
  const others=requestedInputs({otherInputs:prior.otherInputs}).filter(x=>x.raw!==i.raw);
  if(!i.otherInputs&&others.length)next.otherInputs=others;
 }
 if(same&&!i.refusedForms&&!next.inputForm&&Array.isArray(prior.refusedForms)){
  const kept=prior.refusedForms.filter(Material.has);if(kept.length)next.refusedForms=kept;
 }
 if(i.outputLiquid!==true&&prior.outputLiquid===true&&['auto','anhydrous'].includes(i.form))next.outputLiquid=true;
 return next;
}
// Client-side copy of what the server must confirm before any model call.
function previewMaterial(body){
 let i=intent(body?.question,body?.manufacturingTarget),prior=body?.followUp===true?body.priorIntent:null;
 if(prior&&typeof prior==='object'&&i.target==='colorant'){
  if(i.raw==='unspecified'&&sourceOf(prior.raw)&&!i.exclude?.includes(prior.raw))i={...i,raw:prior.raw};
  if(i.form==='auto'&&!i.outputLiquid&&['powder_sd','dry_blend','anhydrous'].includes(prior.form))i={...i,form:prior.form};
  i=inheritMaterial(i,prior);
  if(excludeCodes(prior.exclude).includes(i.raw)){i={...i,raw:'unspecified'};delete i.inputForm}
 }
 return applyMaterial(i,body?.material);
}
function pilotMass(massG,sharePct){
 if(!Number.isFinite(massG)||massG<=0||!Number.isFinite(sharePct)||sharePct<=0||sharePct>=100)return null;
 const inputG=massG*(sharePct/100),balanceG=massG-inputG;
 return inputG>0&&balanceG>0?{inputG,balanceG}:null;
}
function intent(q,explicit){
 const {positive,exclude}=requirements(q),{replaced=[],...i}=positiveIntent(positive,explicit);
 const all=excludeCodes([...exclude,...replaced]);
 return all.length?{...i,exclude:all}:i;
}
function positiveIntent(q,explicit){
 const code=lower(q).match(/\be[ -]*(163|162|100|160c|160d|161b)\b/);
 if(code&&(!explicit||explicit==='extraction')&&(!lower(q).replace(code[0],'').trim()||/üret|uret|nasil yap|sifirdan|ekstraksiyon/.test(lower(q)))&&!/hazir|seyrelt|preparat|kullanarak/.test(lower(q))){
  const selected=catalogue.find(c=>c.pattern.test(lower(q))&&({163:['black_carrot','grape','red_cabbage','purple_potato','red_radish','elderberry'],162:['beet'],100:['turmeric'],'160c':['paprika'],'160d':['tomato'],'161b':['marigold']})[code[1]].includes(c.id));
  const source=selected||catalogue.find(c=>c.id===({163:'black_carrot',162:'beet',100:'turmeric','160c':'paprika','160d':'tomato','161b':'marigold'})[code[1]]);
  return {...intent(source.name+' ekstraksiyonu '+lower(q).replace(code[0],''),'extraction'),sourceCode:'E'+code[1]};
 }
 const t=lower(q).replace(/e[ -]*150[ -]*([abcd])\b/g,'e150$1'),has=r=>r.test(t),tone=targetTone(q);
 const target=explicit|| (has(/ekstraksiyon|ekstrakte|extraction|ekstrakt (?:üret|elde)|(?:havuç|havuc|hibiskus|lahana|pancar)(?:tan|dan|ten|den).{0,24}(?:pigment|antosiyan|ekstrakt|renk)|perkolasyon|percolation|kolon(?:da|lu| tipi|u)?\b|column extract|pigment (?:çikar|elde)|antosiyanin (?:elde|çikar)|^(?:siyah havuç|black carrot|hibiskus|mor havuç)\s*$/) ? 'extraction' :
  has(/parlatici|glazur|glazür|glaze|kaplama preparat/) && !has(/için.{0,20}(renk|pigment)/) ? 'glaze' :
  (has(/çeşni|cesni|seasoning|baharat karisimi|tiramisu|cajun|kajun|taco/) || (has(/bbq|barbekü/)&&!has(/sos|sauce/))) && !has(/renklendirici|pigment|renk verici/) ? 'seasoning' :
  has(/sos|sauce|ketçap|mayonez|ketchup|mayonnaise|ranch|aioli|sriracha|buffalo|teriyaki|pesto|tzatziki/)&&!has(/renklendirici|pigment|renk|için/)&&tone.color==='unknown' ? 'sauce':'colorant');
 const pureOil=has(/yağda\s*(?:gerçek\s*)?(?:çözün|cozun)|yağ\s*çözün|oil[ -]soluble|susuz\s*(?:yağ|renk)|anhydrous/);
 const oilDisp=has(/yağda\s*(?:dispers|dağil)|w\s*\/\s*o|yağ\s*baz|oil[ -]based/);
 const waterSoluble=has(/suda\s*(?:gerçek\s*)?(?:çözün|cozun)|su\s*çözün|water[ -]soluble/);
 const waterDisp=has(/suya dağil|suda dispers|o\s*\/\s*w|water dispers|su\s*baz/);
 const fatCream=has(/waffle|wafer|gofret|fistik.{0,20}krem|krema.{0,20}fistik|yağli dolgu|çikolata|chocolate|fat filling/);
 const bev=has(/soda|gazoz|gazli|karbonatli|içecek|beverage|limonata|aromali su/);
 const app=fatCream?'fat_filling':has(/mayonez|mayonnaise|ranch|aioli/)?'mayonnaise':has(/ketçap|ketchup|domates sos/)?'tomato_sauce':has(/uht|süt|yoğurt|dondurma|dairy/)?'dairy':bev?'beverage':has(/firin|kek|bisküvi|bakery/)?'bakery':has(/jelibon|şekerleme|candy/)?'confectionery':has(/çeşni|seasoning|cips|snack/)?'snack':'unknown';
 const clearBev=bev&&has(/berrak|şeffaf|seffaf|clear/);
 const emulsion=has(/w\s*[-/]\s*o\b|yağ içinde su/)?'w_o':has(/o\s*[-/]\s*w\b|su içinde yağ/)?'o_w':'';
 const pistachio=has(/antep\s*fisti|fistik yeşil|fistiği yeşil|pistachio/);
 const noCode=has(/\be[ -]?kod(?:u)?\s*(?:suz|olmasin|istemiyorum)|e numarasiz|no e[ -]?number/);
 const phase=pureOil?'oil_solution':waterSoluble||clearBev?'water_solution':emulsion==='o_w'?'water_continuous':oilDisp||emulsion==='w_o'?'oil_continuous':waterDisp?'water_continuous':fatCream||pistachio&&app==='unknown'?'oil_continuous':bev||target==='colorant'&&['mayonnaise','dairy','tomato_sauce'].includes(app)?'water_continuous':'auto';
 const color=tone.color;
 const oldRaw=has(/black carrot|siyah havuç|mor havuç/)?'black_carrot':has(/kirmizi lahana|red cabbage/)?'red_cabbage':has(/pancar|beet/)?'beet':has(/spirulina|fikosiyan|phycocyan/)?'spirulina':'unspecified';
 const oldPigment=has(/black carrot|siyah havuç|mor havuç|antosiyan|anthocyan/)?'anthocyanin':has(/pancar|beet|betanin/)?'beet':has(/spirulina|fikosiyan|phycocyan/)?'spirulina':has(/klorofil|chlorophyll/)?'chlorophyll':has(/paprika|oleoresin/)?'paprika':has(/kurkumin|curcumin|zerdeçal/)?'curcumin':has(/karoten|carotene/)?'carotene':has(/aspir|safflower/)?'safflower':'unknown';
 const parsed=target==='colorant'?Material.read(t,catalogue):null,named=parsed?.sourceText??t;
 const matched=catalogue.find(c=>c.pattern.test(named)&&(target==='extraction'||!(c.id==='tomato'&&app==='tomato_sauce'&&color!=='unknown'&&!has(/likopen|lycopene|domates ekstrakt|tomato extract/))));const raw=matched?.id||oldRaw;const pigment=matched?.family||oldPigment;const caramel=t.match(/(?:e\s*)?150\s*([abcd])\b/i)?.[0].replace(/[^a-d0-9]/gi,'').toLowerCase()||'150a';
 const flavor=target==='seasoning'&&has(/cajun|kajun/)?'cajun':target==='sauce'&&has(/ranch|aioli/)?(has(/ranch/)?'ranch':'aioli'):has(/tiramisu|kahve.*kakao/)?'tiramisu':has(/tavuk|chicken/)?'chicken':has(/bbq|barbekü/)?'bbq':has(/peynir|cheese/)?'cheese':has(/acı|aci|hot|chili/)?'hot':has(/sari[mn]sak|garlic/)?'garlic':'unknown';
 const fields=parsed?Material.resolve(parsed,raw,catalogue):{};
 if(parsed?.liquid)fields.outputLiquid=true;
 if(parsed?.replaced.length)fields.replaced=parsed.replaced;
 const outputText=parsed?parsed.output:t.split(/girdi\s*:/)[0];const form=/sprey|spray[ -]dr|püskürtmeli kurut/.test(outputText)?'powder_sd':(parsed?parsed.powder:/toz|powder/.test(outputText))?'dry_blend':pureOil?'anhydrous':'auto';
 const makeCaramel=target==='colorant'&&/150\s*[abcd]\b/.test(t)&&caramelTask(t)==='manufacture';
 return {...fields,makeCaramel,...(clearBev&&!/bulanık|bulanik|cloudy|berrak (?:değil|olmasın|olmasin)|not clear/.test(t)?{clearBeverage:true}:{}),...(/(?:e\s*)?150\s*[abcd]\b/i.test(t)?{caramelCode:caramel}:{}),...(target==='extraction'?{column:columnIntent(t)}:{}),requestBlueBlend:color==='purple'&&has(/spirulina|fikosiyan|phycocyan/),requestGreenPair:has(/spirulina|fikosiyan/)&&has(/safflower|aspir/),target,app,phase,pistachio,noCode,emulsion,shade:target==='extraction'&&matched&&matched.color!==tone.color?'':tone.shade,explicitCaramel:/(?:e\s*)?150\s*[abcd]\b|karamel (?:ekstrakt|konsantre|renklendirici)/i.test(t),requested:explicitConditions(q),restricted:/^(?:baklava|tahin|kaymak|pastirma kaplamasi)(?:\s+(?:için|renklendirici|renk|mor|sari|yeşil|kirmizi)|$)/.test(t),color:target==='extraction'&&matched?matched.color:color==='unknown'?(matched?.color||(/150\s*[abcd]|karamel/.test(t)?'brown':'unknown')):color,pigment,raw,caramel,flavor,form,conflict:!!((pureOil||oilDisp)&&(waterSoluble||clearBev)||emulsion&&(pureOil||waterSoluble||clearBev))};
}
// Deterministic audit is deliberately conservative; unknown commercial forms are not proven.
function rowPhase(name,form,phase){
 const n=lower(name+' '+(form||'')),p=lower(phase);
 if(/\bcwd\b|water.dispersible|suda dispers|suya dağil/.test(n)&&/karoten|carotene|lutein|kurkumin|curcumin|paprika/.test(n))return 'dispersion';
 if(/klorofilin|chlorophyllin|e141\s*\(?ii|spirulina|fikosiyan|phycocyan|antosiyan|anthocyan|black carrot|siyah havuç|pancar|betanin|aspir|safflower/.test(n))return 'water';
 if(/yağda çözün|oil.soluble|\bos\b|oleoresin|susuz yağ/.test(n))return 'oil';
 if(/suda çözün|water.soluble|\bws\b|klorofilin|chlorophyllin|spirulina|fikosiyan|phycocyan|antosiyan|anthocyan|black carrot|siyah havuç|pancar|betanin|aspir|safflower/.test(n))return 'water';
 if(/^(?:ro\s*)?su(?:\s|$)|^water(?:\s|$)|gliserin|glycerin|sitrik asit|citric acid/.test(n))return 'water';
 if(/pgpr|polyglycerol polyricinoleate|polisorb|polysorb|lesitin|lecithin|gam arabik|gum arabic|\bosa\b/.test(n))return 'emulsifier';
 if(/yağ|oil|\bmct\b|klorofil(?!in)|chlorophyll(?!in)|lutein|karoten|carotene|kurkumin|curcumin/.test(n))return 'oil';
 if(/\bwater\b|sulu|su faz/.test(p))return 'water';if(/\boil\b|yağ faz/.test(p))return 'oil';return 'unknown';
}
function phaseAudit(f,i){
 const issues=[...violations(f,i),...inputIssues(f,i)],warnings=[],rows=f.rows||[],rp=rows.map(r=>rowPhase(r.name,r.form,r.phase)),phase=f.targetPhase||'';
 const hasWater=rp.includes('water'),hasOil=rp.includes('oil'),wo=phase==='w_o'||f.targetForm==='oil_from_water',ow=phase==='o_w'||f.targetForm==='oil_emulsion';
 const waterPigment=rows.some((r,n)=>rp[n]==='water'&&/pigment|renk|color|colour/.test(lower(r.role+' '+r.name)));
 const pgpr=rows.some(r=>/pgpr|poligliserol polirisinoleat|polyglycerol polyricinoleate/.test(lower(r.name)));
 const owEm=rows.some(r=>/\bosa\b|oktenil|polisorb|polysorb|gam arabik|gum arabic|lesitin|lecithin|yumurta sarisi/.test(lower(r.name)));
 if(i.target==='colorant'&&i.emulsion&&phase!==i.emulsion)issues.push('İstenen emülsiyon yönü korunmalı.');
 if(i.target==='colorant'&&i.noCode)issues.push('E kodsuz hedef için ticari bileşim ve katkı statüsü belgelenmeden reçete onaylanamaz.');
 if(i.target==='colorant'&&i.pistachio&&i.color==='green'&&rows.some(r=>/klorofil|chlorophyll|e14[01]/i.test(r.name))&&!rows.some(r=>/lute|karoten|caroten|aspir|safflower|kurkumin|curcumin|annatto|biksin|e16[01]|sarı|yellow/i.test(r.name)))issues.push('Tek klorofil yalnız kontrol. Fıstık alt tonu için uyumlu sarı pigmenti ayrıca değerlendir.');
 const formulation=i.target==='colorant'&&f.kind==='colorant_preparation';
 if(i.target==='colorant'&&i.form==='dry_blend'&&phase!=='dry_blend'&&phase!=='powder')issues.push('Toz ürün talebi sıvı reçete ile karşılanmaz.');
 if(i.target==='colorant'&&i.form==='powder_sd'&&f.kind!=='spray_feed')issues.push('Sprey kurutma talebi yaş besleme şarjı ve kurutma prosesi gerektirir.');
 if(i.target==='colorant'&&i.phase==='oil_solution'&&f.kind==='spray_feed')issues.push('Sprey beslemesi gerçek yağ çözeltisi değildir.');
 if(i.conflict)issues.push('Talepte su ve yağ çözünürlük koşulları çelişiyor.');
 if(formulation&&i.phase==='oil_solution'){
  if(phase!=='oil'||f.targetForm!=='anhydrous'&&f.targetForm!=='liquid_os')issues.push('Gerçek yağ çözeltisi için susuz tek yağ fazı gerekir.');
  if(hasWater||rp.includes('dispersion')||wo||ow||f.targetForm==='dispersion')issues.push('Sulu bileşen/emülsiyon, gerçek yağ çözeltisi şartını karşılamaz.');
  if(rows.some((r,n)=>rp[n]==='unknown'&&/pigment|renk|color|colour/.test(lower(r.role))))warnings.push('Pigmentin yağ çözünürlüğü TDS ile doğrulanmalı.');
 }
 if(formulation&&i.phase==='oil_continuous'){
  if(!['oil','w_o'].includes(phase))issues.push('Yağ sürekli faz gerekir; sulu preparat doğrudan aktarılamaz.');
  if(hasWater&&!wo)issues.push('Suda çözünen bileşen için açık W/O sistemi gerekir.');
 }
 if(formulation&&i.phase==='water_solution'&&i.form!=='dry_blend'){
  if(phase!=='water'||wo||ow||hasOil||rp.includes('dispersion'))issues.push('Gerçek sulu çözeltiye lipofilik faz ya da emülsiyon önerilemez.');
 }
 if(formulation&&i.phase==='water_continuous'&&(phase==='oil'||wo))issues.push('Sulu aplikasyona doğrudan yağ çözeltisi verilemez; O/W dispersiyonu değerlendir.');
 if(wo&&(!hasWater||!hasOil||!pgpr))issues.push('W/O için iki faz ve düşük HLB/PGPR emülgatör sistemi açıkça kurulmalı.');
 if(ow&&(!hasWater||!hasOil||!owEm))issues.push('O/W için iki faz ve uygun sulu faz emülgatörü açıkça kurulmalı.');
 if(wo&&waterPigment)warnings.push('W/O dağılımı moleküler yağ çözünürlüğü değildir; kremanın su toleransı doğrulanmalı.');
 if((wo||ow)&&!(f.manufacturingSteps||[]).some(x=>/homojen|homogen|rotor|kesme|shear|emüls/i.test(x.step+' '+x.equipment+' '+x.settings)))issues.push('Emülsifikasyon ekipmanı, ekleme sırası ve kesme koşulu eksik.');
 return {ok:!issues.length,issues,warnings};
}
const R=(name,pct,role,why,effect,alt,condition,form='',phase='')=>({name,pct,role,why,effect,substitutes:[{name:alt,condition}],form,phase});
const S=(step,equipment,settings,reason,check)=>({step,equipment,settings,reason,check});
const Q=(test,method,target)=>({test,method,target});
const sources={
 identity:{id:'K1',type:'regulatory',title:'AB katkı spesifikasyonları 231/2012 — kimlik ve saflık',url:'https://eur-lex.europa.eu/eli/reg/2012/231/oj/eng',liveStatus:'reference',excerpt:'Kimlikler, saflık kriterleri; kategori izni ayrı kontrol edilir.'},
 law:{id:'K2',type:'regulatory',title:'AB katkı maddeleri 1333/2008 — kategori ve kullanım koşulu',url:'https://eur-lex.europa.eu/eli/reg/2008/1333/oj/eng',liveStatus:'reference',excerpt:'Güncel konsolide metin ve kategori ayrımı gerekir.'},
 oil:{id:'K3',type:'industry',title:'Yağda çözünür bakır klorofil teknik örneği (E141(i))',url:'https://www.andreagallo.it/wp-content/uploads/gst/files/53133730/tds/clorofilla_rameica_e141i_sol_15_821870_tds_en_2025.02.pdf',liveStatus:'reference',excerpt:'Örnek ticari ürün yağda çözünür, suda çözünmez; farklı ticari ürün eşdeğer değildir.'},
 emulsion:{id:'K4',type:'literature',title:'Emulsion-Based Nanostructures for Delivery of Active Ingredients in Foods',url:'https://doi.org/10.3389/fsufs.2018.00079',liveStatus:'reference',excerpt:'Hidrofilik maddenin iç su fazında enkapsülasyonu ile lipofilik madde yağ fazında taşınabilir.'},
 extract:{id:'K5',type:'literature',title:'Increasing anthocyanin content in black carrot juice by enzyme assisted process',url:'https://doi.org/10.17470/NF-016-1021-1',liveStatus:'reference',excerpt:'Enzim destekli siyah havuç suyu araştırmasında koşul optimizasyonu yapılmıştır; farklı enzime aktivite eşitliği uygulanamaz.'},
 drying:{id:'K6',type:'literature',title:'Microencapsulation of anthocyanin pigments of black carrot by spray drier',url:'https://doi.org/10.1016/j.jfoodeng.2006.07.009',liveStatus:'reference',excerpt:'Çalışma 20% besleme katısı ile maltodekstrin ve sıcaklık etkisini incelemiş; yüksek sıcaklıkta kayıp artmıştır.'},
 beet:{id:'K8',type:'literature',title:'Study on efficiency of betacyanin extraction from red beetroots',url:'https://doi.org/10.1111/j.1365-2621.2009.02037.x',liveStatus:'reference',excerpt:'Sulu ekstraksiyonda pH, solvent oranı, sıcaklık ve öğütme süresi karşılaştırılmış; koşullar matrise özel.'},
 spirulina:{id:'K9',type:'literature',title:'Phycocyanin from Spirulina: review of extraction methods and stability',url:'https://doi.org/10.1016/j.foodres.2021.110314',liveStatus:'reference',excerpt:'Nötr pH ve 50°C altındaki koşullar önerilir; yöntem saflığı ve verimi etkiler.'},
 mixing:{id:'K7',type:'literature',title:'Powder mixing in the production of food powders',url:'https://www.sciencedirect.com/science/article/abs/pii/B9780323988209000673',liveStatus:'reference',excerpt:'Toz karışımda karıştırma ve segregasyon kontrolü gerekir.'}
};
const oilCarrier=p=>R('MCT yağı',p,'Taşıyıcı','Yağda çözünür ticari pigmenti seyreltir','Kremaya yağ fazıyla dağılır','Rafine ayçiçek yağı','Oksidasyon ve viskoziteyi yeniden karşılaştır','gıda sınıfı yağ','oil');
const sunflower=p=>R('Rafine ayçiçek yağı',p,'Taşıyıcı','Yağ fazı ve maliyet alternatifi','Yağlı dolguya kolay dozlama','MCT yağı','Tat, akış ve oksidasyon kontrolü','gıda sınıfı yağ','oil');
const chlor=p=>R('Bakır klorofil E141(i) yağda çözünür ticari preparat',p,'Yeşil pigment','Sürekli yağ fazına uyumlu yeşil başlangıç','Yeşil renk, güç lota bağlı','Yağda çözünür klorofil E140(i)','TDS, ton, ısı/ışık ve yasal kategori kontrolü','oil-soluble','oil');
const beta=p=>R('Beta karoten yağda çözünür preparat',p,'Sarı-turuncu pigment','Sarı alt ton ayarı','Fıstık yeşilini sıcak tona kaydırabilir','Yağda çözünür lutein preparatı','Aktif ve renk gücünü eşitleme; ton testi','oil-soluble','oil');
const oilQC=[Q('Yağ çözünürlüğü','1:10 taşıyıcıda 24 saat, mikroskop/filtre','Serbest su, görünür tortu veya faz ayrımı yok; berraklık hedefe göre'),Q('Renk gücü ve ton','TDS dalga boyu, L*a*b* gerçek kremada','Parti referansı ile tolerans belirle; eşit doz farklı güç olabilir'),Q('Oksidasyon ve stabilite','Peroksit, ışık/ısı kontrolü, ambalaj ve 24 h/7 gün karşılaştırması','Renk kayması ve koku müşteri kriterlerine göre'),Q('Su ve saflık','Karl Fischer / CoA, pazar kategori kontrolü','Susuz hedef; nem ve mevzuat gerçek spesifikasyon')];
const oilSteps=[S('Tartım ve CoA','Kalibre terazi','20–25°C; yağ uyumlu lotlar, kütle toplamı 100 kg','Ticari hazırlığın gerçek formunu koru','Su bazlı lotu reddet'),S('Taşıyıcıyı hazırlama','Kapalı karıştırıcılı tank','25–35°C pilot; düşük kesme, hava sürükleme yok','Viskoziteyi azaltarak kontrollü çözme','Oksidasyon ve sıcaklık kaydı'),S('Pigment ön çözme','Küçük ön karışım kabı','Taşıyıcının bir kısmında seçili pigmenti yavaş ekle; 10–15 dk pilot','Topakları önle','Filtre/mikroskop ile çözünürlük kontrolü'),S('Paçal ve standardizasyon','Tank + kontrollü karıştırıcı','İkinci pigment varsa ayrı ön çöz; 15–25 dk pilot; ısıtma gereksizse yok','Ton ve renk gücü ayarı','3 farklı nokta numunesi; dozu ölçüme göre ayarla'),S('Soğutma ve ambalaj','Kapalı tank, opak ambalaj','20–25°C dolum denemesi; hava ve ışığı kısıtla','Oksidasyon ve ışık riskini azalt','Faz/tortu kontrolü, lot izlenebilirliği')];
const dose=(title,app,lo,st,hi,reason)=>({material:title,application:app,lowPct:lo,startPct:st,highPct:hi,mgPerKg:st*10000,reason,method:'Aynı bazda üç ayrı doz + pigmentsiz kontrol; renk ve stabilite ölç, TDS/izinli kategoriye göre ayarla.'});
function recipe(o){const rows=o.rows.map(r=>({...r,grams:r.pct*1000}));const total=rows.reduce((a,r)=>a+r.pct,0);return {...o,rows,balanced:Math.abs(total-100)<1e-7,complete:Math.abs(total-100)<1e-7,basis:o.kind==='extraction_charge'?'100 kg toplam giriş şarjı (ekstrakt çıkışı değil)':o.kind==='spray_feed'?'100 kg yaş besleme (toz çıkışı değil)':'100 kg pilot preparat',risks:o.risks||[],advantages:o.advantages||[],disadvantages:o.disadvantages||[],useConditions:o.useConditions||[],critical:o.critical||[]};}
const pistachioTone='Fıstık yeşili · Tek klorofili çimen yeşili kontrolü olarak ayır. Aynı dolgu, sıcaklık ve kalınlıkta hedefi ölç. Fazla soğuk yeşilde sarı payını yükselt, fazla turuncuda beta karoteni azalt. Toplam pigment preparatı kütlesini sabit tutarak sarı payının 0,8 / 1 / 1,2 katını dene, farkı yeşilden dengele. Ticari güçleri eşit sayma. L*, a*, b* ve ΔE76 ile taze ve 24 saatlik numuneleri karşılaştır.';
function warmGreens(i){
 const [gold,lemon]=oilGreen(i);
 const lutein=p=>({...lemon.rows[1],pct:p});
 const olive=recipe({...gold,title:'Zeytine yakın fıstık · klorofil + lutein + beta karoten',
  rows:[chlor(3.5),lutein(.65),beta(.1),oilCarrier(95.75)],
  reason:'Lutein sarı zemini, düşük beta karoten payı sıcaklığı ayrı ayarlamayı sağlar.',
  colorStrategy:'Kremanın kendi sarılığı düşükse üçlü paçalı dene. Turunculaşmada önce beta karoteni düşür.',
  disadvantages:['Üç ticari gücü lot bazında eşleştir. Turuncuya kayma riski.'],
  applicationDose:dose('Üçlü sıcak paçal','Yağlı dolgu',.01,.04,.08,'Referansa karşı uygulama taraması')});
 const leaf=recipe({...lemon,title:'Bakır kompleksi içermeyen rota · klorofil + lutein',
  rows:[R('Klorofil E140(i) yağda çözünür preparat',3,'Yeşil pigment','Bakır kompleksi kullanmadan yeşil zemin','Zeytin alt tonunu karşılaştır','Başka yağ uyumlu E140(i) lotu','Renk gücü ve ısı dayanımını ölç','oil-soluble','oil'),lutein(.45),sunflower(96.55)],
  colorStrategy:'Daha yumuşak sarı-yeşil için doğal klorofil ve lutein. E kodlu katkı adayı.',
  reason:'Bakırlı ve bakırsız klorofilin ışık ve ısı sonrası tonunu karşılaştır.',
  disadvantages:['Işıkta solma ve asit temasında zeytinleşme riski.'],
  applicationDose:dose('E140(i) + lutein','Yağlı dolgu',.02,.05,.1,'Pigment kuvveti ve solmayı doğrula')});
 return [lemon,gold,olive,leaf].map(f=>({...f,quality:[...f.quality,Q('Fıstık alt tonu','Aynı kremada üç paçal, sabit toplam doz','Referans ΔE76 ve duyusal toleransı birlikte sağla')],critical:[...f.critical,'Yağ süspansiyonunu çözünür sayma. Soğukta kristal, tortu ve filtre kalıntısı varsa tek faz iddiasını durdur.']}));
}
function greenOW(i){
 const base=owColors({...i,color:'yellow',raw:'unspecified',pigment:'unknown'})[0];
 return warmGreens(i).map(x=>{
  const pigments=x.rows.slice(0,-1),p=round(15-pigments.reduce((s,r)=>s+r.pct,0));
  return recipe({...base,title:'O/W · '+x.title,rows:[...pigments,oilCarrier(p),...base.rows.slice(2)],
   colorStrategy:x.colorStrategy,reason:'Yağda taşınan paçalı OSA ile su sürekli, opak kremaya dağıt.',
   critical:['Susuz dolguya ekleme. Yağ fazı 15 kg, OSA ve su 85 kg. Faz yönü, damlacık dağılımı, mikrobiyoloji ve aw doğrulanmalı.']});
 });
}
function greenWO(i){
 const base=woGreen(i)[0];
 const variants=[[3,4],[2,5],[4,3]].map(([blue,yellow])=>recipe({...base,
  title:'W/O · Spirulina + Safflower (aspir) + PGPR · mavi / sarı '+blue+' / '+yellow+' kg',
  rows:base.rows.map((r,n)=>n<2?{...r,pct:n?yellow:blue}:r),
  reason:'İç su fazı 20 kg sabit. Fikosiyanin ve aspir oranını değiştirerek sarı-yeşil yönünü tara. Isı ve pH hassasiyetini ölç.'}));

 const ref=variants[0];
 const helper=R('Ayçiçek lesitini',.3,'Yardımcı emülgatör','Arayüz ve akış etkisini PGPR kontrolüne karşı ölç','Damlacık boyutu ve viskozite değişebilir','Yalnız PGPR','Lesitini çıkar ve MCT ile tamamla','yağ uyumlu','oil');
 variants.push(recipe({...ref,title:'W/O · Spirulina + Safflower + PGPR ve ayçiçek lesitini',
  reason:'PGPR miktarını koru. Lesitinin akış ve ayrışmaya etkisini aynı pigment dozuyla karşılaştır.',
  rows:[...ref.rows.slice(0,4),helper,oilCarrier(77.7)],
  manufacturingSteps:ref.manufacturingSteps.map(x=>x.step==='PGPR yağ fazı'?{...x,settings:x.settings+'. Lesitini ayrılan MCT içinde dağıtıp PGPR fazına kat. Topak ve hava kalmasın.'}:x),
  quality:[...ref.quality,Q('Lesitin etkisi','Aynı sıcaklıkta PGPR kontrolüyle viskozite ve damlacık dağılımını karşılaştır','Ayrışma veya akış bozulursa kontrol sistemine dön')]}));
 return variants;
}
function foodRoute(){
 return recipe({foodCandidate:true,kind:'colorant_preparation',title:'E kodsuz hedef · fıstık ezmesiyle gıda bazı',targetPhase:'oil',targetForm:'dispersion',
  rows:[R('Sade Antep fıstığı ezmesi',85,'Renk, tat ve gövde','Bütün içten öğütülmüş, katkısız lot adayı','Doğal ton ve aroma, partikül içerir','Daha açık lot','Alerjen ve renk onayı gerekir','ezme','oil'),sunflower(15)],
  reason:'Fıstık içeriği ve aroması kabul ediliyorsa bütün gıda bileşeni ile dene.',
  colorStrategy:'Partiküllü gıda bazı. E kodsuz beyanı otomatik verilmez. Saf renklendirici yerine bire bir ikame edilmez.',
  advantages:['Renk ve aroma birlikte gelir'],disadvantages:['Fıstık alerjeni, tat, partikül, yağ ayrışması ve maliyet'],
  critical:['Alerjen yönetimi, aflatoksin, mikrobiyolojik güvenlik ve tedarikçi belgesini kontrol et.'],
  useConditions:['Uygulamada eşit miktarda baz yerine %1 / 3 / 5 pilot dene. Yağ dengesini ve tadı yeniden değerlendir.'],
  manufacturingSteps:[S('Lot seç','Renk ölçer','Aynı kalınlıkta açık ve koyu lotu ölç','Doğal değişkenlik','Gıda güvenliği onaylı lot'),S('Ön karışım','Paletli tank','20–25 °C pilot, yağı ezmeye kademeli ekle','Akış ve dağılım','Serbest yağ ve topak kontrolü'),S('İnceltme','Gıda tipi rafinör','Tek geçişle başla, çıkış sıcaklığını izle','Kumlu hissi azalt','Partikül ve akış hedefini kontrol et')],
  quality:[Q('Ton','L*a*b*','Referans kremaya göre'),Q('Ayrışma','24 saat ve 7 gün gözlem','Serbest yağ izleme'),Q('Duyusal','Onaylı numunede karşılaştırma','Tat ve kumluluk toleransı')]});
}
function greenDesign(i){
 return i.target==='colorant'&&i.color==='green'&&!i.conflict&&!['dry_blend','powder_sd'].includes(i.form)&&(i.pistachio||i.app==='fat_filling'||!!i.emulsion);
}
function routeCards(i){
 if(!greenDesign(i))return [];
 const routes=[];
 if(i.phase!=='water_solution'&&i.emulsion!=='w_o'&&!i.noCode)routes.push(['W/O · yağ sürekli','Yalnız su kabul eden dolgu. İç su fazı ve PGPR gerektirir. Susuz şartını karşılamaz.',greenWO(i)[0],'oil_continuous']);
 if(i.emulsion!=='o_w'&&!i.noCode)routes.push(['O/W · su sürekli','Ancak müşteri su sürekli opak kremaya geçerse. Yağlı gofret dolgusuna doğrudan ekleme.',greenOW(i)[0],'water_continuous']);
 routes.push(['E kodsuz hedef · gıda bileşeni','Fıstık alerjeni var. Aroma, partikül ve gıda bileşeni kabulü şart. Ülke, kullanım amacı, tedarikçi bileşimi ve etiketi doğrula. Gerçek yağ çözeltisi değildir.',foodRoute(),'oil_continuous']);
 return routes.map(([title,note,raw,phase])=>{
  const f=enrich(raw);
  return {title,note,f:{...f,rows:f.rows.map(r=>({...r,identity:localIdentity(r.name)})),phaseCheck:phaseAudit(f,{target:'colorant',phase})}};
 }).filter(x=>x.f.phaseCheck.ok&&x.f.balanced);
}

function oilGreen(i){return [
 recipe({title:'Yağ çözünür fıstık yeşili · klorofil + beta karoten',kind:'colorant_preparation',targetPhase:'oil',targetForm:'anhydrous',colorStrategy:'Yeşil klorofil ve sıcak sarı alt ton; ticari güçler eşit varsayılmaz.',reason:'Susuz yağlı dolgu için birinci deneme.',rows:[chlor(5),beta(0.5),oilCarrier(94.5)],manufacturingSteps:oilSteps,quality:oilQC,applicationDose:dose('Klorofil + beta karoten preparatı','Yağlı dolgu',0.01,0.05,0.1,'Yalnız tarama; ticari pigment gücü bilinmiyor.'),advantages:['Tek yağ fazı; ilave su ve W/O emülgatörü gerekmez','Sıcak alt ton ayrı ayarlanabilir'],disadvantages:['Bakır klorofil kimliği ve kategori kısıtları; ışık ve oksidasyon riski'],useConditions:['Kremanın yağ fazına düşük sıcaklıkta ilave et','TDS, E kodu, renk gücü ve pazar iznini kontrol et'],critical:['E141(i) ile suda çözünür E141(ii) aynı değildir.']}),
 recipe({title:'Daha sıcak sarı-yeşil · yağ klorofili + lutein',kind:'colorant_preparation',targetPhase:'oil',targetForm:'anhydrous',colorStrategy:'Yeşil/sarı oranı ayrı bir tarama; hedef rengi L*a*b* ile doğrula.',reason:'Farklı alt ton ve taşıyıcı maliyetini incele.',rows:[chlor(3),R('Lutein yağda çözünür ticari preparat',1,'Sarı pigment','Sarı-yeşil eğilimi','Sıcak fıstık tonu adayı','Beta karoten OS','Güç ve ton eşleştir','oil-soluble','oil'),sunflower(96)],manufacturingSteps:oilSteps,quality:oilQC,applicationDose:dose('Klorofil + lutein preparatı','Yağlı dolgu',0.02,0.06,0.12,'İlk formülden farklı güçte; yalnız başlangıç taraması.'),advantages:['Farklı sarı pigmentle ton kontrolü'],disadvantages:['Taşıyıcı oksidasyonu ve yağlı krema ile duyusal uyum'],useConditions:['Işık bariyerli ambalaj, gerçek yağlı matrikste dene'],critical:['Lutein ester/aktif oranı ve yağ çözünür formu CoA/TDS ile kontrol.']}),
 recipe({title:'Tek pigment yağ klorofili · referans kontrol',kind:'colorant_preparation',targetPhase:'oil',targetForm:'anhydrous',colorStrategy:'Yeşilin kendi tonu; paçal etkisini ayıran kontrol.',reason:'Karışım etkisini ölçmek için referans.',rows:[chlor(5),oilCarrier(95)],manufacturingSteps:oilSteps.filter(x=>x.step!=='Paçal ve standardizasyon').concat(S('Güç standardizasyonu','Tank','15 dk; 20–35°C','Tek pigment kontrolü','Renk gücünü ölç')),quality:oilQC,applicationDose:dose('Tek klorofil preparatı','Yağlı dolgu',0.01,0.05,0.1,'Güç ve tonu önce ölç.'),advantages:['En sade reçete; renk gücü karşılaştırması'],disadvantages:['Fıstık alt tonu doğrudan tutmayabilir'],useConditions:['Aynı krema ve doz serisi'],critical:['Renklendirici mevzuat kategorisini doğrula.']})
];}
const water=p=>R('RO su',p,'Çözücü','Suda çözünür preparatı seyreltme','Dozlama ve çözünme','Gıda sınıfı deiyonize su','Mikrobiyoloji ve sertlik kontrolü','su','water');
const glycer=p=>R('Gliserol',p,'Taşıyıcı','Viskozite ve taşıma profili','Su aktivitesini etkileyebilir; koruyucu garantisi değil','RO su','aw, viskozite ve güç tekrar değerlendir','gıda sınıfı','water');
const anth=(p,name='Siyah havuç antosiyanin sıvı konsantresi')=>R(name,p,'Renk pigmenti','Suda çözünür antosiyanin; ton pH ile değişir','Berrak sulu matriste kırmızı/mor aday','Kırmızı lahana uygun sulu ekstraktı','Aynı güç varsayma; pH/renk/ısıl test','water-soluble','water');
const waterQC=[Q('pH ve Brix','Kalibrasyonlu pH metre ve refraktometre, 20°C referans','Ölçülen pH ve görünür Brix rapor; hedef ton pilotla'),Q('Renk ve berraklık','UV-Vis, L*a*b*, NTU','Kontrol ile karşılaştır; pH serisinde renk ve tortu'),Q('Stabilite ve mikrobiyoloji','Isı/ışık/oksijen, mikrobiyolojik panel','Tesis/ürün kategorisine göre kabul; raf ömrü iddia edilmez')];
const waterSteps=[S('CoA ve tartım','Terazi','20–25°C, 100 kg toplam','Güç ve formu ayır','TDS/CoA, su kalitesi'),S('Sulu taşıyıcı hazırlığı','Kapalı tank','20–30°C, 5–10 dk','Hava ve gereksiz ısıyı azalt','Sertlik, pH ölç'),S('Pigment ilavesi','Düşük kesmeli tank','10–20 dk pilot, 20–30°C; pigmentleri ayrı seyrelterek ekle','Homojen renk','Köpük ve çözünmeyen madde kontrolü'),S('Standardizasyon','pH metre ve numune','pH ve güç ölç; asit gerekiyorsa küçük numunede titre et, değiştirdiğin miktarı sudan düş','Ton ve gerçek doz','pH renk serisi; kesin asit miktarı bilinmiyor'),S('Filtrele ve paketle','Uygun filtre, opak ambalaj','Pilot filtrasyon; mikrobiyal kontrol ve soğuk saklama koşulu doğrula','Çökelti ve ışık','Kütle ve pigment kaybı, filtrat NTU')];
function aqueousGreen(i){
 if(i.app==='beverage')return []; // Acidic beverage green cannot be promised from these generic grades.
 const green=p=>R('Bakır klorofilin E141(ii) suda çözünür ticari preparat',p,'Yeşil pigment','Sürekli su fazına uygun belgeli ticari tuz','Yeşil renk; gerçek pH ve metal iyonları etkili','Farklı suda çözünür klorofilin grade','TDS ve renk gücü; pH çökelme kontrolü','water-soluble','water');
 return [recipe({title:'Sulu yeşil klorofilin preparatı',kind:'colorant_preparation',targetPhase:'water',targetForm:'liquid_ws',colorStrategy:'Suda çözünen yeşil form; yağda çözünür E141(i) değil.',reason:'Nötre yakın sulu matriste ilk pilot.',rows:[green(5),water(95)],manufacturingSteps:waterSteps,quality:waterQC,applicationDose:dose('Sulu klorofilin preparatı','Sulu nötre yakın uygulama',0.02,0.05,0.1,'Güç, pH ve kategori ile yeniden dozla'),advantages:['Tek su fazı'],disadvantages:['Asidik pH çökelme veya renk değişimi; pazar kategori kısıtı'],useConditions:['pH 5.5–7.0 kontrollü laboratuvar taraması; müşteri pH değiştirilmez'],critical:['E141(ii) kimlik ve saflık doğrulanmalı.']}),
 recipe({title:'Aspir sarısı + fikosiyanin sulu paçal',kind:'colorant_preparation',targetPhase:'water',targetForm:'liquid_ws',colorStrategy:'Sarı ve mavi pigment ayrı güç ve alt ton; pH nötre yakın koşul adayı.',reason:'Farklı teknik ve etiket alternatifi; yalnız uygun matris.',rows:[R('Aspir sarısı suda çözünen fraksiyon',6,'Sarı pigment','Sarı renk ve sıcak alt ton','Mavi ile yeşil aday','Belgeli suda çözünür sarı','Güç ve ton testi','water-soluble','water'),R('Spirulina fikosiyanin suda çözünen preparat',4,'Mavi pigment','Sarı ile paçal','Yeşil ton; ısı hassas','Belgeli suda çözünen mavi','TDS ve izin, sıcaklık ve pH','water-soluble','water'),water(90)],manufacturingSteps:waterSteps,quality:waterQC,applicationDose:dose('Sarı + mavi paçal','Soğuk, nötre yakın sulu matriks',0.05,0.1,0.2,'İki gücü ayrı ölç; asitli veya sıcak matris için önerme.'),advantages:['İki pigmentle farklı ton deneyi'],disadvantages:['Fikosiyanin ısı/asit hassasiyeti; ikili statü kontrolü'],useConditions:['Soğuk, pH 5.5–6.5 tarama; gerçek pH ve ısı işlemi uygun olmalı'],critical:['Asidik gazlı içecekte otomatik olarak uygun kabul edilmez.']})];
}
function purpleDrink(i){
 return i?.target==='colorant'&&i.app==='beverage'&&i.color==='purple'&&i.form==='auto'&&!i.emulsion&&i.phase?.startsWith('water');
}
function purplePlan(i){
 const {ph,temp}=i.requested||{};
 const cold=ph>=5.5&&ph<=6&&temp!=null&&temp<=40;
 const context=(ph==null?'Varsayım: pH 3,2. Model bazda 3,0 / 3,5 / 4,0 karşılaştır.':'Hedef pH '+ph+'.')+
 (temp==null?' Isı bilinmiyor. Gerçek çevrim öncesi ve sonrası ölç.':' Uygulama '+temp+' °C.')+
 ' Asitte antosiyanin kırmızıya kayabilir. Karamel kahverengi gölge verir, mavi eklemez. Renk için ürünün güvenlik pH’ını değiştirme.';
 return {cold,context};
}
function violetTrials(i){
 const blue=R('Spirulina fikosiyanin sıvı ekstraktı',5,'Mavi pigment','Kırmızı bileşenin yanına mavi ekler','Mor yönünü b* ile izle','Belgeli fikosiyanin tozu','Güç ve çözünme ile yeniden dozla','sıvı','water');
 const beet=R('Pancar kırmızısı sıvı konsantresi',15,'Kırmızı pigment','Maviyle pembe-kırmızı tabanı karşılaştır','Isı sonrası tonu kontrol et','Siyah havuç','pH tepkisi farklı','sıvı','water');
 const cabbage=p=>({...anth(p,'Kırmızı lahana antosiyanin sulu ekstraktı'),substitutes:[{name:'Siyah havuç',condition:'Ton ve gücü yeniden ölç'}]});
 const trials=[
 ['Kırmızı lahana + siyah havuç',[cabbage(10),anth(10)],'İki antosiyanin profilini eşit kütlede karşılaştır. Asitte kırmızı-mor çıkabilir.'],
 ['Kırmızı lahana kontrolü',[cabbage(20)],'Havuçsuz kontrol ile kırmızıya kaymayı ve bitkisel kokuyu karşılaştır.'],
 ['Spirulina + siyah havuç',[anth(15),blue],'Mavi ile moru tara. Havuç konsantresinin asidi fikosiyanini çöktürebilir.'],
 ['Spirulina + kırmızı pancar',[beet,blue],'Pembe-kırmızı ile mavi dengesi. Isı sonrası mavi kaybı pembeye kaydırabilir.']
 ];
 return trials.map(([title,parts,reason],n)=>{
  const pc=n>=2;
  const condition=pc?'Yalnız ayrı soğuk modelde pH 5,5–6,0. Asit veya ısıda mavi kaybı ve tortu riski.':'Gerçek pH’ta dene. Lahana ekstraktı için tedarik ve koku kontrolü gerekiyor.';
  return recipe({title,kind:'colorant_preparation',targetPhase:'water',targetForm:'liquid_ws',reason,colorStrategy:condition,
   rows:[...parts,water(80)],manufacturingSteps:[waterSteps[0],
    S('Ayrı ön karışım','İki kap ve pH metre','20–25 °C, reçete suyunu pigmentlere paylaştır. Her birini 5 dk ayrı karıştır.','Lokal asit yükünü sınırla','Her kabın pH ve berraklığını ölç'),
    S('Ton denemesi','Düşük kesmeli karıştırıcı',pc?'Maviyi en son küçük bir alt numunede dene. 5 dk karıştır.':'10 dk karıştır, eşit dozda kontrolle kıyasla.','Ton ile koyuluğu ayır',pc?'Paçal pH aralığı dışındaysa veya çökelti varsa dur.':'Koku, NTU ve ton sapmasında dur'),waterSteps[4]],
   quality:[...waterQC,Q('Ton ve berraklık','Kör baz, tek pigmentler ve paçalı aynı koşullarda ölç','Isı öncesi/sonrası ve 24 saatte ΔE76, h°, C* ve NTU karşılaştır. Ton yanlışsa dozu artırma.')],
   applicationDose:dose(title,'Model içecek',.05,.1,.2,'Deney noktaları. Lot gücü ve kategori doğrulanmalı.'),
   advantages:[reason],disadvantages:[condition],useConditions:[condition],critical:['Pilot oranlar ölçülmüş optimum değildir. Mikrobiyoloji ve ticari formu doğrula.']});
 });
}
function reviewTrial(i,f){
 const names=lower(f.rows.map(r=>r.name).join(' '));
 const purple=purpleDrink(i),blue=/spirulina|fikosiyan|phycocyan/.test(names);
 const caramel=purple&&/karamel|caramel|150[abcd]/.test(names);
 const cold=purple&&purplePlan(i).cold;
 const risk=purple&&(caramel||blue&&!cold);
 const step=f.manufacturingSteps?.find(x=>/kurutma|evaporasyon|ekstraksiyon|homojenizasyon|karıştırma|kaplama|ton denemesi|paçal|pigment ön|harman/i.test(x.step))||f.manufacturingSteps?.[1];
 const check=f.quality?.[0];
 const focus=f.kind==='spray_feed'?'Yaş besleme ve kuru çıkışı ayır. KM, viskozite, çıkış sıcaklığı ve nemi izle.':
 f.kind==='extraction_charge'?'Şarj ile çıkış farklıdır. Filtrat, posa, solvent ve renk geri kazanımını ölç.':
 f.targetPhase==='dry_blend'?'Mikro girdileri ön karıştır. Üç noktadan homojenlik ve topaklanma kontrolü yap.':
 i.target==='glaze'?'Kaplama miktarı, yapışkanlık ve parlaklığı aynı yüzeyde karşılaştır.':
 i.target==='sauce'?'Faz ayrılması, pH ve viskoziteyi gerçek işlem sonrası ölç.':
 f.targetPhase==='oil'?'Yağ çözünürlüğü, tortu ve oksidasyonu kontrol et.':
 ['o_w','w_o'].includes(f.targetPhase)?'Sürekli fazı, damlacık boyutunu ve ayrışmayı doğrula.':'Gerçek bazda renk, tortu ve ısı sonrası değişimi ölç.';
 return {risk,focus:caramel?'Karamel yalnız koyulaştırma kontrolü. Mor ton kaynağı olarak seçme.':purple&&blue?'Soğuk pH 5,5–6,0 modelinde tara. Asit ve ısıda mavi kaybı riski.':focus,
  process:step?.settings,check:check&&[check.test,check.target].filter(Boolean).join(' · '),
  priority:purple?(caramel?9:blue?(cold?0:5):/lahana|cabbage/.test(names)?2:3):0};
}
function aqueous(i){
 if(purpleDrink(i)&&['unspecified','black_carrot','beet','spirulina','red_cabbage'].includes(i.raw))return violetTrials(i);
 if(i.color==='green'||i.pigment==='chlorophyll')return aqueousGreen(i);
 if(i.app==='beverage'&&(i.color==='blue'||i.pigment==='spirulina'))return [];
 const source=catFor(i);const pigment=source?.id==='spirulina'?'Spirulina fikosiyanin sıvı ekstraktı':source?.id==='safflower'?'Aspir sarısı suda çözünen ticari toz (120 veya 100 CU ayrı deneme)':source?.id==='red_radish'?'Kırmızı turp antosiyanin ekstrakt tozu':source&&source.route!=='oil'?source.name+' '+source.pigment+' suda çözünen ticari sıvı konsantresi':(i.pigment==='beet'||i.color==='pink')?'Pancar kırmızısı sıvı konsantresi':i.color==='blue'||i.pigment==='spirulina'?'Spirulina fikosiyanin suda çözünen preparat':i.color==='yellow'||i.pigment==='safflower'?'Aspir sarısı suda çözünen ticari toz':i.color==='brown'?caramelFor(i).name+' ticari sulu konsantresi':'Siyah havuç antosiyanin sıvı konsantresi';
 if(source?.route==='oil'||i.color==='green'||i.color==='orange'||i.pigment==='chlorophyll'||i.pigment==='carotene'||i.pigment==='curcumin'||i.pigment==='paprika'||(i.color==='unknown'&&i.pigment==='unknown'))return [];
 const pick=p=>R(pigment,p,'Renk pigmenti','Belirtilen pigment ailesinin ticari suda çözünen formu','Renk gücü, pH ve ısıya bağlı','Aynı pigmentin farklı tedarikçi formu','TDS ve renk gücü ile yeniden dozla','water-soluble','water');
 const out=[recipe({title:'Sulu taşıyıcılı preparat · '+pigment,kind:'colorant_preparation',targetPhase:'water',targetForm:'liquid_ws',colorStrategy:'Tek pigment ilk renk standardı.',reason:'Doğrudan sulu matriste tarama.',rows:[pick(20),water(80)],manufacturingSteps:waterSteps,quality:waterQC,applicationDose:dose('Sulu renk preparatı','Sulu matriks',0.03,0.1,0.2,'Pilot doz, gerçek güç ile yeniden hesaplanır.'),advantages:['Basit sulu sistem'],disadvantages:['Buzdolabı/koruma ve pH hassasiyeti; su eklenmesi mikrobiyoloji riski'],useConditions:['pH, berraklık ve ısıl stabilite deneyi'],critical:['Raf ömrü validasyonu; asit titrasyonu']}),
 recipe({title:'Gliserol taşıyıcılı farklı güçte preparat',kind:'colorant_preparation',targetPhase:'water',targetForm:'liquid_ws',colorStrategy:'Farklı pigment konsantrasyonu ve taşıyıcı',reason:'Akış ve ticari doz karşılaştırması.',rows:[pick(35),glycer(20),water(45)],manufacturingSteps:waterSteps,quality:waterQC,applicationDose:dose('Gliserol taşıyıcılı preparat','Sulu matriks',0.02,0.06,0.12,'Gliserol ve pigment gücü değişir; tat ve mevzuat kontrol.'),advantages:['Farklı güç ve viskozite'],disadvantages:['Gliserol miktarı nihai kullanım kategorisi ve duyusal etki ile sınırlanır'],useConditions:['Taşıyıcı ve ürün pH uyumu'],critical:['Koruyucusuz raf ömrü garantisi yok.']})];
 if((i.color==='purple'||i.color==='red')&&/antosiyanin/i.test(pigment)&&(!source||source.id==='black_carrot'))out.push(recipe({title:'İki farklı antosiyanin profili · siyah havuç + kırmızı lahana',kind:'colorant_preparation',targetPhase:'water',targetForm:'liquid_ws',colorStrategy:'Farklı antosiyanin profilini karşılaştır; asidik pH moru kırmızıya kaydırabilir.',reason:'Ton optimizasyonu; uygun mor garanti değildir.',rows:[anth(15),anth(10,'Kırmızı lahana antosiyanin sulu ekstraktı'),water(75)],manufacturingSteps:waterSteps,quality:waterQC,applicationDose:dose('İkili antosiyanin preparatı','Sulu matriks',0.03,0.1,0.2,'Ton ve güç ayrı ölç.'),advantages:['Farklı antosiyanin profili'],disadvantages:['Asidik matrikste mor garanti değil; lahana duyusal etkisi'],useConditions:['pH 3.0/3.5/4.0 laboratuvar serisi; müşteri güvenlik pH hedefi değiştirilemez'],critical:['Berraklık ve ısı tekrarı.']}));
 // Compare different pigment sources only when the brief leaves the choice open.
 if(!source&&i.pigment==='unknown'&&['purple','red'].includes(i.color)&&!i.emulsion){
  const red=i.color==='red';
  const radish=R('Kırmızı turp antosiyanin ekstrakt tozu',2,'Renk pigmenti','Ayrı kırmızı ton taraması, ticari toz gücünü ölç','Sıcak kırmızı yönü','Kırmızı lahana antosiyanini','Gücü eşitle ve tonu yeniden ölç','WS toz','water');
  const trial=recipe({kind:'colorant_preparation',targetPhase:'water',targetForm:'liquid_ws',
   title:red?'Kırmızı turp · tozdan sıvı standardizasyon':'Kırmızı lahana · tek kaynaklı mor ton taraması',
   reason:red?'Havuçtan farklı kırmızı alt tonu ve duyusal etkiyi karşılaştır.':'Havucun kırmızı katkısını ayır. Asitli ortamda mor yerine kırmızı çıkabilir.',
   colorStrategy:'Aynı matriste eşit renk şiddetinde h° ve ΔE76 karşılaştır. Hedef tonu tutmazsa yalnız dozu artırma.',
   rows:red?[radish,water(98)]:[{...anth(20,'Kırmızı lahana antosiyanin sulu ekstraktı'),substitutes:[{name:'Siyah havuç konsantresi',condition:'Ton ve gücü yeniden ölç'}]},water(80)],
   manufacturingSteps:red?[waterSteps[0],S('Tozu ön çöz','Karıştırıcılı kap','98 kg sudan 18 kg ayır. 2 kg tozu 20–25 °C’de yavaşça dağıt.','Topaklanmayı önle','Çözünmeyen kalıntıda dur, berraklığı doğrula'),S('Kalan suyu ekle','Kapalı tank','80 kg RO su ile 100 kg girişe tamamla, 5 dk pilot karıştır.','Tekdüze renk','Üst ve alt numunelerde absorbansı karşılaştır'),...waterSteps.slice(-2)]:waterSteps,
   quality:[...waterQC,Q('Ton kayması','Hedef pH ve gerçek ısı çevrimi öncesi/sonrası L*a*b*','Referans toleransı ve berraklığı doğrula')],
   advantages:[red?'Toz stoktan küçük tartımla deneme':'Tek kaynakla ton sapmasını izleme'],
   disadvantages:['Bitkisel koku ve pH bağımlılığı. Tedarik ve ticari form doğrulanmalı.'],
   useConditions:['Laboratuvar taraması. Başlangıç oranını lot gücüyle yeniden ayarla.'],
   critical:['Tortu, koku, ışık ve ısı sonrası renk kaybı ile mikrobiyal güvenliği kontrol et.'],
   applicationDose:dose('Sulu antosiyanin pilotu','Sulu matris',0.03,0.1,0.2,'Yalnız renk taraması. Tedarikçi spesifikasyonu ve kategori sınırları önce doğrulanmalı.')});
  out.splice(red?0:1,0,trial);
 }
 return out;
}
const pgpr=p=>R('PGPR',p,'W/O emülgatör','Düşük HLB; iç su damlacığı ile yağ arayüzünü stabil tutma','Gerçek yağ çözünürlüğü sağlamaz','PGPR + ayçiçek lesitini denemesi','PGPR korunur. Lesitin tek başına ikame edilmez. Faz yönü, izin ve akışı doğrula','gıda sınıfı','oil');
function woGreen(i){return [recipe({title:'Koşullu W/O yeşil dispersiyon · sadece su toleranslı dolgu',kind:'colorant_preparation',targetPhase:'w_o',targetForm:'oil_from_water',colorStrategy:'Hidrofilik sarı+mavi iç sulu faz; tek fazlı OS değildir.',reason:'Sadece yağ sürekli fazı kabul eden, fakat su toleransı doğrulanmış uygulamada.',rows:[R('Spirulina fikosiyanin suda çözünür preparat',4,'Mavi pigment','İç su fazında mavi','Sarı ile yeşil aday','Farklı WS fikosiyanin','pH/ısı, güç ve izin kontrolü','WS','water'),R('Aspir sarısı suda çözünür fraksiyon',3,'Sarı pigment','İç su fazında sarı','Maviyle yeşil aday','Uygun WS sarı pigment','Ton ve pH deneyi','WS','water'),water(13),pgpr(2),oilCarrier(78)],manufacturingSteps:[S('Fazları ayrı tart','İki tank','İç faz 20 kg, yağ fazı 80 kg; 20–30°C','Sulu pigmenti yağda çözmeye çalışma','Yağ sürekli faz hedefi'),S('Sulu pigmentleri çöz','Düşük kesmeli tank','10 dk, 20–25°C; pH ölç','Fikosiyanin hassasiyetini koru','Çökelti ve renk'),S('PGPR yağ fazı','Karıştırıcı','PGPR TDS sıcaklığına göre dağıt; 30–40°C başlangıç denemesi','Arayüz filmi','Tam dağılım'),S('W/O emülsifikasyon','Rotor-stator','Yağ fazına iç su fazını yavaş besle; 3–5 dk pilot; sıcaklığı 35°C altında hedefle','Su damlacıklarını yağ içinde dağıt','İletkenlik, damlacık ölçümü ve faz yönü'),S('Ambalaj ve stabilite','Kapalı tank / opak ambalaj','Soğut, 24 h + 7 gün pilot','Su içeren emülsiyonun stabilitesi','Ayrışma, aw ve mikrobiyal doğrulama')],quality:[...oilQC.slice(1,3),Q('İç su fazı','pH, su aktivitesi ve mikrobiyoloji','Ürün spesifikasyonu ve güvenlik planına göre doğrula'),Q('Faz yönü ve damlacık','İletkenlik, mikroskop, santrifüj','W/O doğrula; ayrışma yok hedefi')],applicationDose:dose('W/O pigment dispersiyonu','Su toleranslı yağlı dolgu',0.05,0.1,0.2,'İç su fazı müşteri kremasında problem yaratabilir.'),advantages:['Suda çözünen pigmenti yağ sürekli sistemde taşıma'],disadvantages:['Yağda gerçek çözünür değildir; mikrobiyoloji ve ayrışma riski'],useConditions:['Müşteri su toleransı ve PGPR kategori izni açıkça doğrulanır'],critical:['Yağda çözünür şartında bu reçete elenir.']})];}
function otherExtraction(i){
 const pc=i.raw==='spirulina',n=pc?'Kuru spirulina biyokütlesi':'Taze kırmızı pancar';
 const mass=pc?10:20, pct=pc?90:79,raw=R(n,mass,'Pigment kaynağı','Bilinen kuru/yaş baz ile şarj tasarımı','Pigment kaynağı','Aynı tür farklı lot','Nem, renk gücü, kimlik ve gıda sınıfı CoA','ham madde','solid');
 return [0,1].map(j=>{
  const rows=pc?[raw,water(pct)]:[raw,water(pct),R('Sitrik asit %10 sulu stok',1,'pH ayarı','Pilot pH titrasyon başlangıcı','Ekstraksiyon ortamı','Gıda sınıfı farklı derişimde sitrik stok','Kütleye sudan düş, titrasyon','%10 stok','water')];
  const method=pc?(j?'Ultrason destekli soğuk ekstraksiyon':'Soğuk dondur-çöz hücre açma'):(j?'Ilık sulu öğütme':'Daha düşük sıcaklıklı sulu ekstraksiyon');
  const temperature=pc?'10–25°C; ürünü 40°C altında tut':j?'50–60°C; kısa temas':'30–40°C';
  const time=pc?(j?'5–10 dk ultrason taraması; ekipman gücü ayrı kaydet':'1–2 dondur-çöz pilot çevrimi; çözülme soğuk'):(j?'2–5 dk öğütme, sonra 15–30 dk temas':'20–40 dk pilot temas');
  const ph=pc?'5.5–6.5; ölç, gıda sınıfı tampon/titrasyon gerekirse sudan düş':'3–5 pH taraması; ölçülen pH ile karar';
  const concentration=pc?'Membran ultrafiltrasyon / düşük sıcaklıkta vakum alternatif; 10–15 °Bx yalnız tarama, protein/kuru madde ölçümü asıl kriter. Ürün <35°C pilot.':'Vakum evaporasyon; ürün 40–50°C, 40–45 °Bx pilot; renk retansiyonu ve viskoziteye göre ayarla.';
  const process=[S('Hammadde ve şarj','Kalibre terazi ve hijyenik tank','100 kg toplam; '+(pc?'10 kg kuru + 90 kg RO su':'20 kg yaş pancar + 79 kg su + 1 kg %10 sitrik stok'),'Girdi bazını sabitle','Kuru madde, kimlik ve lot'),S('Hammadde açma',pc?(j?'Soğutmalı ultrason':'Soğuk dondurucu ve tank'):'Parçalayıcı / öğütücü',temperature+'; '+time,'Hücreden pigmenti açığa çıkar; ısı kaybını sınırla','Sıcaklık ve gerçek güç/zaman kaydı'),S('Ekstraksiyon','Karıştırıcılı kapalı tank',ph+'; '+temperature,'Pigmentin çözünürlüğü ve stabilitesi','pH ve UV-Vis zaman serisi'),S('Ayırma','Filtre, santrifüj veya membran','Soğuk koşulda kontrollü süzme; parti akımlarını tart','Posa ve bulanıklık uzaklaştırma','Filtrat, posa ve pigment kütle ölçümü'),S('Konsantrasyon','Vakum evaporatörü / membran',concentration,'Isı hassasiyetini yönet','Brix tek başına pigment gücü veya kuru madde değildir; gerçek çıkış ölç'),S('Standardizasyon ve ambalaj','Analiz, kapalı opak ambalaj','Tesis güvenlik prosesi ayrı doğrulanır; düşük sıcaklık ve ışık kontrolü','Ticari güç ve stabilite','pH, UV-Vis, kuru madde ve mikrobiyoloji')];
  return recipe({title:n+' · '+method,kind:'extraction_charge',targetPhase:'water',targetForm:'liquid_ws',reason:'Sulu gıda sınıfı yöntem; alternatif sıcaklık/teknoloji denemesi.',colorStrategy:pc?'Mavi fikosiyanin; asit ve ısı hassasiyeti':'Kırmızı betalain; ısı ve ışık hassasiyeti',rows,manufacturingSteps:process,quality:[...waterQC,Q('Geri kazanım','Giriş/filtrat/posa kütleleri ve UV-Vis/HPLC','Gerçek verim ölçümle hesaplanır; Brix protein veya pigment ölçüsü değil')],advantages:['Gıda sınıfı su ve farklı fiziksel hücre açma yöntemleri'],disadvantages:['Sıvı şarjı yüksek; ısı, saflık ve mikrobiyoloji riski'],useConditions:['Gerçek hammadde kuru maddesi ve ekipmanla pH/sıcaklık serisi'],critical:['100 kg giriş şarjı; konsantre çıkışı ölçümle belirle.'],extractionPlan:{rawBasis:pc?'10 kg kuru biyokütle':'20 kg yaş pancar',solvent:pc?'90 kg RO su':'79 kg RO su + 1 kg sitrik stok',ratio:pc?'9:1 su:kuru':'4:1 ilave çözücü:yaş',pH:ph,temperature,time,separation:'Filtre/santrifüj veya membran',evaporation:concentration,massBalance:'Akımları tart. Yalnız su kaybı varsayımında görünür Brix dengesi örneği hesaplanabilir; gerçek kuru madde ve pigment ayrı ölçüm.'}});
 });
}
function extractRecipes(i){
 if(i.raw==='beet'||i.raw==='spirulina')return otherExtraction(i);
 if(i.raw==='red_cabbage'||i.pigment!=='anthocyanin'&&i.color!=='purple')return [];
 const raw=p=>R('Taze siyah havuç',p,'Pigment kaynağı','Yaş hammadde temelli; kuru baz değil','Antosiyanin kaynağı','Mor havuç lotu','Nem, çeşit, güç ve pestisit ölç','yaş kök','solid');
 const acid=p=>R('Gıda sınıfı sitrik asit %10 sulu stok',p,'Asitlik düzenleyici','Başlangıç tartımı; pH titrasyonu ile ayarlanır','Antosiyanin renk ortamı; pH hedefi ölçülür','Sitrik asit farklı gıda sınıfı stok','Titre edilebilir asitlik; kütle farkını sudan düş','%10 stok','water');
 const enzyme=p=>R('Gıda sınıfı pektinaz / selülaz preparatı',p,'Hücre duvarı enzimi','Ekstraksiyona aday, preparat aktivitesi değişir','Meyve/sebze suyunun filtrasyonunu kolaylaştırabilir','Enzimsiz mekanik pres','TDS aktivitesi ve işlem koşulu; reçete yeniden kurulur','ticari preparat','water');
 const extQC=[Q('Hammadde kuru madde ve pigment','Nem/kuru madde; UV-Vis veya HPLC','Yaş/kuru baz ayrı kaydedilir'),Q('Filtrat ve posa dengesi','Her akımı ayrı tart; pigment ve °Bx ölç','Giriş = filtrat + posa + kayıp; ölçülen değerler'),Q('Konsantre','20°C görünür Brix, pH, UV-Vis L*a*b*','Başlangıç 40–45 °Bx yalnız pilot; renk kaybına göre sonlandır'),Q('Raf ömrü / güvenlik','Mikrobiyoloji, işlem validasyonu, kimyasal kontaminant','Yetkili kalite kontrol; ölçüm olmadan ticari serbest bırakma yok')];
 const steps=(enz,falseArg)=>[S('Ayıklama, yıkama, boyutlandırma','Yıkama ve parçalayıcı','Taze kök; 5–10 mm pilot boyut; hızlı işlem','Yüzey alanını artır, oksidasyonu kısıtla','Yabancı madde, hammadde ağırlığı ve nem'),
 S('Çözücü hazırlama ve şarj','Kapalı karıştırıcılı tank',enz?'79 kg RO su + 0.8 kg %10 sitrik stok; enzim 0.2 kg; 20 kg havuç.':'79 kg RO su + 1 kg %10 sitrik stok; 20 kg havuç.','Su gıda açısından pratik; pH 3.0–3.5 başlangıç hedefini titre et. Stok değişirse sudan düş.','100 kg giriş, yaklaşık 4:1 ilave sıvı/yaş kök. pH ayarını ölç.'),
 S(enz?'Enzim destekli ekstraksiyon':'Asitli sulu ekstraksiyon', 'Ceketli tank',enz?'45–50°C, 45–65 dk pilot; enzim TDS aktivitesi ve pH uygunluğuna göre.':'35–45°C, 45–60 dk; nazik karıştırma, ışık/oksijen kısıtla.','Kütle transferi ve pigment kaybı dengesi','pH, sıcaklık, ekstrakt gücü zaman serisi; koşul validasyonu'),
 S('Presleme ve filtrasyon','Pres / filtre / santrifüj','Sıcaklığı düşük tut; 1–2 filtrasyon basamağı; filtre açıklığı posa yüküne göre','Posa ve bulanıklığı ayır','Filtrat, posa, kayıpları tart; berraklık/pigment'),
 S('Vakum evaporasyon','Vakum evaporatörü','Ürün sıcaklığı 40–50°C başlangıç; vakumu kaynama sıcaklığına göre ayarla; 40–45 °Bx pilot uç nokta, 20°C referansta ölç.','Düşük ürün sıcaklığı ile konsantrasyon; hedef renk gücü ve viskoziteye göre dur','Brix her 5–10 dk; sıcaklık, köpük, pigment retansiyonu; uç nokta gerekirse düşür.'),
 S('Standardizasyon ve ambalaj','Tank, UV-Vis, kapalı ambalaj','Soğut, ölçülen renk gücü ile standardize; dolum ve mikrobiyal güvenlik prosesi ayrı valide','Ürün çıkışını ve gerçek gücü ayır','Toplam çıktı, kayıp, E1%, pH, Brix; raf ömrü onaysız')];
 return [recipe({title:'Asitli su ekstraksiyonu · siyah havuç',kind:'extraction_charge',targetPhase:'water',targetForm:'liquid_ws',reason:'Gıda sınıfı su; yanıcı solvent yok.',colorStrategy:'Antosiyanin konsantresi; pH ton etkisi',rows:[raw(20),water(79),acid(1)],manufacturingSteps:steps(false),quality:extQC,advantages:['Basit solvent ve düşük yanıcılık riski'],disadvantages:['Düşük seçicilik; daha çok su evaporasyonu'],useConditions:['100 kg şarj; pilot pH 3.0–3.5, su:yaş kök yaklaşık 4:1'],critical:['40–45 °Bx pilot; gerçek viskozite, renk gücü, ısı kaybı ile ayarla; Brix kuru madde değildir.'],extractionPlan:{rawBasis:'20 kg yaş kök (kuru kütle ölçülür)',solvent:'79 kg RO su + 1 kg %10 sitrik stok',ratio:'4 kg ilave sulu şarj / kg yaş kök',pH:'3.0–3.5 pilot, titrasyon',temperature:'35–45°C',time:'45–60 dk',separation:'Pres → filtrasyon → santrifüj gerekirse',evaporation:'40–50°C ürün sıcaklığı; 40–45 °Bx pilot hedef',massBalance:'Örnek: 60 kg filtrat 8 °Bx ölçülürse, yalnız su uzaklaşır varsayımıyla 45 °Bx teorik 10.67 kg konsantre; gerçek çıkış ve verim ölçülür.'}}),
 recipe({title:'Enzim destekli sulu ekstraksiyon · karşılaştırma',kind:'extraction_charge',targetPhase:'water',targetForm:'liquid_ws',reason:'Hücre duvarı açılması ile geri kazanımı karşılaştır.',colorStrategy:'Aynı kök; alternatif ekstraksiyon teknolojisi',rows:[raw(20),water(79),acid(0.8),enzyme(0.2)],manufacturingSteps:steps(true),quality:extQC,advantages:['Ekstrakt geri kazanımı ve filtrasyon iyileşebilir'],disadvantages:['Enzim aktivitesi ve maliyeti; kaynak ve kalıntı kontrolü'],useConditions:['TDS ve enzim aktivitesi aksi ise şarjı yeniden hesapla'],critical:['Enzimsiz kontrol ile gerçek pigment verimini karşılaştır.'],extractionPlan:{rawBasis:'20 kg yaş kök',solvent:'79 kg RO su + 0.8 kg %10 sitrik stok + 0.2 kg enzim',ratio:'Yaklaşık 4:1 ilave sıvı/yaş kök',pH:'Enzim TDS pH penceresi ve renk gereksinimine göre titrasyon',temperature:'45–50°C',time:'45–65 dk',separation:'Pres + filtrasyon',evaporation:'40–50°C ürün sıcaklığı; görünür 40–45 °Bx pilot',massBalance:'Filtrat ve posa ayrı tartılır; Brix su dengesi yalnız varsayımsal, pigment geri kazanımı analitik ölçüm.'}})
 ];
}
const dryQC=[Q('Homojenlik','10 farklı noktadan numune, marker veya tuz analizi','CV hedefi pilotta belirle; segregasyon da izlenir'),Q('Nem ve aw','Kalibre nem/aw analizörü','Hedef ambalaj ve risk planı; aw tek başına güvenlik kanıtı değil'),Q('Tane boyu ve akış','Eleme, yığın yoğunluğu, akış testi','Topak ve ayrışma yok hedefi, ekipmana uygunluk'),Q('Duyusal, alerjen ve mikrobiyal','Doz serisi, kör test, hammadde CoA ve izlenebilirlik','Lezzet/etiket ve mevzuat kategori onayı gerçek numune')];
const drySteps=[S('Tartım / eleme','Kalibre terazi, elek','Kuru ortam, 20–25°C; benzer tane boyu hedefi','Segregasyon ve topakları azalt','100 kg; alerjen ayrımı'),S('Mikro bileşen ön karışımı','Küçük kuru karıştırıcı','Ana taşıyıcının 5–10 katı ile geometrik seyreltme; reçeteden düş','Mikro dozların dağılımı','Topak olmaması'),S('Ana karışım','Ribbon blender veya V mikser','Doluluk TDS; 5–15 dk pilot; mikro karışımı son bölümde ekle','Homojenlik, aromayı koru','Süre ve dolum validasyonu'),S('Numune ve ambalaj','Elek, numune aparatı','10 nokta, boşaltım başlangıç/sonu, kuru bariyerli paket','Ayrışmayı tespit et','Nem, aw, marker CV, alerjen etiket')];
const dryRow=(n,p,role,effect,alt)=>R(n,p,role,'Duyusal ve fiziksel pilot dengesi',effect,alt,'Güç, tane boyu, alerjen ve doz yeniden doğrulanır','kuru toz','dry_blend');
function seasonings(i){
 if(i.flavor==='cajun'){
  const ingredients=[['Tatlı paprika','Gövde ve renk','Tatlı biber tozu'],['Tuz','Tuzluluk','Düşük sodyumlu tuz'],['Sarımsak tozu','Keskin nota','Sarımsak granül'],['Soğan tozu','Tatlı taban','Kavrulmuş soğan'],['Karabiber','Bitiş','Beyaz biber'],['Kekik','Ot notası','Mercanköşk'],['Acı biber','Acılık','Standardize biber'],['Kimyon','Sıcak nota','Kişniş']];
  return [[32,25,14,12,6,5,4,2],[35,15,14,17,6,6,4,3],[29,22,14,12,7,4,10,2]].map((p,j)=>recipe({title:'Cajun · '+['dengeli','daha az tuzlu','acı'][j],kind:'dry_seasoning',targetPhase:'dry_blend',targetForm:'dry_blend',rows:ingredients.map(([name,role,alt],k)=>dryRow(name,p[k],role,role,alt)),reason:'Paprika gövdesi, aromatik taban ve acılık ayrı ayarlanır. Ticari karışım gerekmez.',colorStrategy:'Paprika lot gücü ve acılığını ayrı karşılaştır.',manufacturingSteps:[S('Baharat kabulü','Elek ve kapalı tartım','Mikrobiyolojik uygunluğu doğrulanmış baharatları tart. Toz emişini kontrol et.','Kuru karışım patojen gidermez','Alerjen, tane dağılımı, nem ve acılık'),S('Ön dağıtım','Kapalı mikser','Kimyon ve acı biberi eşit kütlede reçete paprikasıyla karıştır. Kalan paprikayı kademeli ekle.','Yerel acılık farkını önle','Farklı noktalardan renk ve tat kontrolü'),...drySteps],quality:dryQC,advantages:['Aroma ve tuz ayrı ayarlanır'],disadvantages:['Tane farkı segregasyon yaratabilir'],critical:['Baharat güvenliği ve homojenliği doğrula'],useConditions:['Aynı baz ve dozda kör tadım'],applicationDose:dose('Cajun','Atıştırmalık',0.5,1,1.5,'Pilot tarama')}));
 }
 const names=i.flavor==='tiramisu'?[[35,24,18,12,8,3],[25,25,25,15,7,3]]:i.flavor==='chicken'?[[33,24,12,11,10,7,3],[26,27,15,10,12,7,3]]:i.flavor==='bbq'?[[30,25,15,12,10,5,3],[24,30,12,14,12,5,3]]:i.flavor==='garlic'?[[28,32,20,12,5,3],[20,40,17,15,5,3]]:i.flavor==='cheese'?[[25,30,20,15,7,3],[20,27,30,13,7,3]]:i.flavor==='hot'?[[30,25,15,12,10,5,3],[24,23,18,15,12,5,3]]:null;
 if(!names){if(i.flavor==='unknown')return seasonings({...i,flavor:'garlic'}).map(f=>({...f,title:'Genel tuzlu çeşni pilotu · '+f.title,reason:'Tat profili belirtilmedi; sebze/sarımsak bazlı başlangıç varsayımı. '+f.reason}));return [];}
 const descriptors=i.flavor==='tiramisu'?[['Şeker','Tat ve hacim','Kahve acılığını dengele','Dekstroz'],['Çözünür kahve','Kahve aroması','Kavrulmuş nota','Kahve tozu'],['Kakao tozu','Kakao gövdesi','Renk ve bitter bitiş','Az yağlı kakao'],['Krema tozu','Kremamsı gövde','Süt notası, alerjen','Süt içermeyen toz yağ preparatı'],['Maltodekstrin','Taşıyıcı','Dağılım','Pirinç unu'],['Ticari tiramisu aroması tozu','Aroma','Profil tamamlama','Kahve/kakao aromaları']]:i.flavor==='cheese'?[['Tuz','Tuzluluk','Tat','Düşük sodyumlu tuz'],['Maltodekstrin','Taşıyıcı','Kuru dağılım','Pirinç unu'],['Peynir tozu','Ana aroma','Peynir ve süt notası','Diğer peynir tozu'],['Peynir altı suyu tozu','Gövde','Sütlü ağız hissi','Süt tozu'],['Soğan tozu','Gövde','Kavrulmuş sebze','Soğan granül'],['Paprika tozu','Renk ve tat','Sıcak ton','Domates tozu']]:i.flavor==='hot'?[['Tuz','Tat','Tuzluluk','Düşük sodyumlu tuz'],['Maltodekstrin','Taşıyıcı','Akış','Pirinç unu'],['Acı kırmızı biber tozu','Acılık','Kapsaisin ve renk','Daha düşük acılı biber'],['Tatlı paprika','Renk/gövde','Acılığı dengeler','Domates tozu'],['Soğan tozu','Gövde','Kavrulmuş sebze','Soğan granül'],['Sarımsak tozu','Aroma','Üst nota','Granül sarımsak'],['Şeker','Tat dengesi','Tatlılık','Dekstroz']]:i.flavor==='garlic'?[['Tuz','Tat','Tuzluluk','Düşük sodyumlu tuz'],['Sarımsak tozu','Ana aroma','Kavrulmuş sarımsak','Granül sarımsak'],['Soğan tozu','Gövde','Tatlı sebze','Pırasa tozu'],['Maltodekstrin','Taşıyıcı','Dağılım','Pirinç unu'],['Şeker','Denge','Tatlılık','Dekstroz'],['Kuru ot karışımı','Üst nota','Bitkisel aroma','Maydanoz']]:i.flavor==='chicken'?[['Tuz','Tuzluluk','Lezzet','Düşük sodyumlu tuz'],['Maltodekstrin','Taşıyıcı','Akış ve hacim','Pirinç unu'],['Soğan tozu','Gövde','Kavrulmuş sebze','Soğan granül'],['Sarımsak tozu','Aroma','Sarımsak notası','Granül sarımsak'],['Tatlı kırmızı biber','Renk ve lezzet','Sıcak kırmızı ton','Domates tozu'],['Şeker','Denge','Tat dengesi','Dekstroz'],['Karabiber ve kuru ot karışımı','Baharat','Üst nota','Beyaz biber ve ot']]:[['Tuz','Lezzet','Tuzluluk','Düşük sodyumlu tuz'],['Şeker','Tat','Tatlılık','Dekstroz'],['Tatlı paprika tozu','Renk ve lezzet','Kırmızı sıcak nota','Domates tozu'],['Soğan tozu','Gövde','Kavrulmuş sebze','Soğan granül'],['Domates tozu','Umami ve asit tat','Gövde','Kurutulmuş domates'],['Sarımsak tozu','Aroma','Kavrulmuş nota','Granül sarımsak'],['Karabiber','Baharat','Bitiş notası','Beyaz biber']];
 return names.map((p,j)=>recipe({title:(i.flavor==='tiramisu'?'Tiramisu kuru karışımı':i.flavor==='chicken'?'Tavuk çeşnisi':i.flavor==='garlic'?'Sarımsak çeşnisi':i.flavor==='cheese'?'Peynir çeşnisi':i.flavor==='hot'?'Acı biber çeşnisi':'BBQ çeşnisi')+(j?' · yoğun profil':' · dengeli profil'),kind:'dry_seasoning',targetPhase:'dry_blend',targetForm:'dry_blend',reason:'Tam 100 kg duyusal deneme; hazır ticari ürün iddiası değil.',colorStrategy:'Lezzet hedefi; pigment gerekirse kategoriye göre ayrı deneme.',rows:descriptors.map((x,k)=>dryRow(x[0],p[k],x[1],x[2],x[3])),manufacturingSteps:drySteps,quality:dryQC,applicationDose:dose('Kuru çeşni','Nihai gıda',i.flavor==='tiramisu'?1:0.5, i.flavor==='tiramisu'?3:1.5,i.flavor==='tiramisu'?5:3,'Duyusal ve tuz/şeker yükü taraması; tedarikçi aroma dozu ayrıca.'),advantages:[j?'Daha yoğun ana aroma':'Dengeli tat ve akış'],disadvantages:['Tuz, aroma gücü, alerjen ve tane dağılımı ölçülmedikçe kesin lezzet yok'],useConditions:['Gerçek bazda kör duyusal test ve müşteri hedefi'],critical:['Ticari aroma dozu TDS’ye göre; 3% yalnız pilot başlangıç, güç bilinmiyorsa küçük deneme.']}));
}
function sauce(i){
 const mayo=i.app==='mayonnaise',tomato=i.app==='tomato_sauce'||['hot','bbq'].includes(i.flavor);if(!mayo&&!tomato)return sauce({...i,flavor:'hot',app:'tomato_sauce'}).map(f=>({...f,title:'Genel sos pilotu · '+f.title,reason:'Sos türü belirtilmedi; domates bazlı başlangıç varsayımı. '+f.reason}));
 const liquid=(n,p,role,effect,alt,phase)=>R(n,p,role,'Pilot kütle ve duyusal dengesi',effect,alt,'TDS, alerjen, asitlik ve gerçek proses tekrar doğrulanır','ticari gıda',phase);
 const steps=mayo?[S('Sulu faz','Hijyenik tank','20–25°C; su, sirke, tuz/şeker ön karışımı','Sürekli sulu faz','pH ve tuz ölç'),S('Emülgatör','Tank','Pastörize yumurta sarısı sulu fazda 5 dk','O/W arayüz sistemi','Alerjen ve lot doğrula'),S('Yağ besleme','Rotor-stator','Yağı yavaş ver, 5–15 dk pilot; 20–30°C','O/W damlacık dağılımı','Viskozite, faz yönü, kesme ve sıcaklık'),S('Ambalaj','Hijyenik dolum','Soğuk pilot; raf ömrü/ısıl proses ayrı validasyon','Güvenlik ve izlenebilirlik','Denge pH, mikrobiyoloji ve ayrışma')]:[S('Sulu faz ve salça','Ceketli tank','20–40°C dağıtım','Gövdeyi homojenleştir','Brix, lif ve topak'),S('Çözünenler ve kıvam','Karıştırıcılı tank','Şeker/tuz ve kıvam vericiyi ön disperse et','Kıvam ve tat','Akış ölçümü'),S('Pilot ısı ve konsantrasyon','Ceketli tank','60–80°C teknik viskozite taraması; süre/ısı güvenliği ayrıca valide','Karışım hidrasyonu; üretim pastörizasyon garantisi değil','Kütle kaybı ölç; 100 kg giriş / çıkış farklı'),S('Asit standardizasyonu ve dolum','pH metre, hijyenik dolum','Sirke dozunu titre et; değişen miktarı su ile dengele; soğutma/dolum prosesi valide','Denge pH ve güvenlik','Mikrobiyoloji, akış, pH, Brix')];
 const quality=[Q('Denge pH ve asitlik','Kalibre pH, titrasyon','Kategorinin onaylı güvenlik planı; değer tek başına güvenlik sağlamaz'),Q('Faz / kıvam','Viskozimetre, ayrışma ve akış','Stabilite ve müşteri toleransı'),Q('Mikrobiyoloji ve duyusal','Risk planı, soğuk/ısı testleri','Yetkili kalite ekibi validasyonu')];
 return [0,1,2].map(j=>{const rows=mayo?[liquid('Bitkisel yağ',j?65:70,'Yağ fazı','Gövde','Rafine alternatif yağ','oil'),liquid('Pastörize yumurta sarısı',8,'Emülgatör','O/W arayüz','TDS onaylı bitkisel emülgatör sistemi','water'),liquid('Sirke',6,'Asitlik','Denge pH, tadı','Sitrik asit stok','water'),liquid('Tuz',1.5,'Tat','Tuzluluk','Sodyumu azaltılmış tuz','water'),liquid('Şeker',1.5,'Tat','Denge','Dekstroz','water'),water(j?18:13)]:[liquid('Domates salçası',j?32:28,'Gövde','Lif/renk','Farklı Brix salça','water'),liquid('Şeker',12,'Tat','Tatlılık','Dekstroz','water'),liquid('Sirke',7,'Asit','Asitlik ve tat','Gıda sınıfı asit stoku','water'),liquid('Tuz',2,'Tat','Tuzluluk','Düşük sodyumlu tuz','water'),liquid('Acı biber tozu',j?2:1,'Baharat','Acılık/renk','Tatlı paprika','water'),water(j?45:50)];let style=mayo?'Mayonez tipi sos':'Domates bazlı acı sos';
 const spices=(label,amount)=>{rows[rows.length-1].pct-=amount;rows.splice(-1,0,liquid(label,amount,'Aroma','Ürüne özgü duyusal profil','Standardize baharat karışımı','water'))};
 if(mayo&&['aioli','ranch'].includes(i.flavor)){
  style=i.flavor==='aioli'?'Aioli tipi sarımsaklı sos':'Ranch tipi otlu sos';
  spices('Sarımsak tozu',i.flavor==='aioli'?1.2:0.5);
  if(i.flavor==='ranch'){spices('Dereotu kurusu',0.3);spices('Soğan tozu',0.7)}
 }else if(!mayo&&i.flavor==='bbq'){
  style='Barbekü sos';spices('Soğan tozu',1);spices('Tütsülenmiş paprika',0.6);
 }else if(!mayo&&i.app==='tomato_sauce'&&i.flavor==='unknown'){
  style='Ketçap tipi sos';const pepper=rows.splice(-2,1)[0];rows.at(-1).pct+=pepper.pct;spices('Soğan tozu',0.5);
 }
 if(j===2){spices('Ksantan gam',0.15);Object.assign(rows.at(-2),{role:'Kıvam',effect:'Akış ve askıda tutma',why:'Kıvam denemesi, viskozite ile doğrula',substitutes:[{name:'Guar gam',condition:'Hidrasyon ve doz yeniden taranır'}]})}
 return recipe({title:style+(j===2?' · ksantan ile kıvam denemesi':j?' · alternatif':' · referans'),kind:'sauce',targetPhase:mayo?'o_w':'water',targetForm:mayo?'oil_emulsion':'liquid_ws',reason:'Başlangıç 100 kg giriş formülü; güvenli proses validasyonu şart.',colorStrategy:'Renk ve duyusal profil ayrı ölçülür.',rows,manufacturingSteps:j===2||rows.some(x=>x.role==='Aroma')?[steps[0],S('Baharat dağıtımı','Karıştırıcı',j===2?'Ksantanı reçetedeki şekerle ön karıştır. Ayrılan suda topaksız hidrate et. Baharatları dağıtıp ana faza kat. Viskoziteyi dinlendirme sonrası ölç.':'Kontrollü baharatları ayrılan sulu fazla ön ıslatıp ana faza karıştır','Topaklanmayı azalt','Mikrobiyolojik uygunluk, homojenlik ve denge pH'),...steps.slice(1)]:steps,quality,advantages:['Farklı gövde ve duyusal deneme'],disadvantages:['Güvenlik, pH ve raf ömrü valide edilmeden üretime geçilmez'],useConditions:['Gerçek ekipman ve hammadde CoA ile pilot deneme'],critical:['Mikrobiyal güvenlik için kesin ısıl işlem şartı belirlenmedi.']})});
}
function glazes(i){
 if(i.noCode)return [recipe({
  title:'Mumsuz yüzey kontrolü · tek bileşenli yağ filmi',kind:'glaze',targetPhase:'oil',targetForm:'anhydrous',foodCandidate:true,
  reason:'Karnauba ve balmumu yerine yalnız yağ kabul eden yüzeyde parlaklık kontrolü. Sert mum filmiyle eşdeğer değildir.',
  colorStrategy:'Parlaklığı çıplak yüzey ve ticari referansla aynı geometride karşılaştır.',
  rows:[R('Rafine ayçiçek yağı',100,'Referans yağ filmi','Katkılı sistemi varsaymadan yüzey etkisini ayırır.','Geçici parlaklık. Yağ göçü ve duyusal risk.','Gıda tipi alternatif bitkisel yağ','Bileşim, etiket ve raf ömrü yeniden incelenmeli','Sıvı gıda yağı','oil')],
  manufacturingSteps:[
   S('Belge kontrolü','Spesifikasyon ve CoA','Tam bileşimi kontrol et','Taşınan katkıları ve işlevi belirle','İçerik ve kullanım belgesi yoksa dur'),
   S('Kontrol ve tartım','Kalibre terazi','Kaplamasız ve yağ filmi örneklerini ayır','Yüzey farkını ölç','Aynı ürün ve yüzey alanı'),
   S('Yüzey karşılaştırması','Uygun pilot kaplama cihazı','Onaylı deneme koşulunda ince film','Yüzey ıslanmasını izle','Serbest yağ ve yapışma varsa dur'),
   S('Karşılaştır','Parlaklık ölçer','Aynı açı, süre ve ambalaj','Kalıcı etkiyi değerlendir','Referans, migrasyon ve duyusal sonuçları kaydet')],
  quality:[Q('Kaplama kütlesi','Önce ve sonra tartım','Yüzey alanına göre karşılaştır'),Q('Parlaklık','Sabit geometri','Referansla kıyasla'),Q('Göç','Ambalaj ve duyusal takip','Yağ transferini kaydet')],
  advantages:['Tek bileşenli kontrol'],disadvantages:['Mum sertliği veya bariyer performansı beklenmez'],
  useConditions:['Yalnız yağ uyumlu ürün ve doğrulanmış kategori'],critical:['E kodsuz beyanını belge olmadan kullanma'],risks:['Yağ transferi ve oksidasyon']
 })];
 const wax=(p,n)=>R(n,p,'Parlatıcı/film oluşturucu','Yüzeyde ışık yansıtma ve ince film','Kaplama ve yağlı yüzey uyumu','Gıda sınıfı başka izinli mum','Erime, etiket, kategori ve taşıyıcı uyumunu doğrula','gıda sınıfı mum','oil');
 const quality=[Q('Erime ve akış','DSC veya tedarikçi TDS, viskozite','Homojen sıcak kaplama pilotu'),Q('Parlaklık ve kaplama kütlesi','Glossmeter, tartım ve görünüm','Kontrol ile karşılaştır, film ve yapışma'),Q('Soğuma, migrasyon ve etiket','Bekleme, ambalaj ve mevzuat dosyası','Yağ salma/kristal, yasal kategori doğrulaması')];
 const steps=[S('Tartım','Kalibre terazi','100 kg giriş; gıda sınıfı susuz bileşenler','Kimlik ve kütle','Mum sınıfı ve etiketi'),S('Mumu erit','Ceketli eritme tankı','Mum TDS erime aralığının 5–10°C üstü pilot; sıcaklık sınırı tesis ve yağ oksidasyonuyla belirlenir','Homojen erime, su katma','Serbest su ve aşırı ısınma yok'),S('Yağ ile homojenleştir','Kapalı tank','TDS sıcaklığı; 10–15 dk kontrollü karıştırma; soğudukça kristallenmeyi izle','Film ve taşıyıcı uyumu','Homojenlik ve kristal kontrolü'),S('Kaplama denemesi ve ambalaj','Tambur/kaplama ekipmanı','TDS’ye göre akışkan sıcaklık; düşük–orta–yüksek doz serisi','İnce film ve parlaklık','Yağ salma, yapışma ve kaplama yüzeyi')];
 return [recipe({title:'Karnauba mumlu yağ bazlı parlatıcı',kind:'glaze',targetPhase:'oil',targetForm:'anhydrous',reason:'Susuz, yağ taşıyıcılı kaplama denemesi.',colorStrategy:'Parlaklık hedefi; pigment eklenmedikçe renk değil.',rows:[wax(10,'Karnauba mumu'),oilCarrier(90)],manufacturingSteps:steps,quality,applicationDose:dose('Karnauba yağ preparatı','Kaplama yüzeyi',0.05,0.1,0.2,'Yalnız yüzey taraması; kategori izni ve gerçek film miktarı.'),advantages:['Bitkisel mum, farklı parlaklık adayı'],disadvantages:['Yüksek erime ve kristallenme; uygulama sıcaklığı TDS bağımlı'],useConditions:['İzinli kategori ve ekipman; soğuma kontrolü'],critical:['Karnauba E903 kimliği kullanım izni değildir.']}),
 recipe({title:'Balmumu bazlı yumuşak film parlatıcı',kind:'glaze',targetPhase:'oil',targetForm:'anhydrous',reason:'Farklı mum ve film davranışı.',colorStrategy:'Mum değişimi; lezzet ve görünüm kontrolü.',rows:[wax(8,'Balmumu'),sunflower(92)],manufacturingSteps:steps,quality,applicationDose:dose('Balmumu yağ preparatı','Kaplama yüzeyi',0.05,0.1,0.2,'Duyusal ve yüzey film taraması.'),advantages:['Farklı erime ve film davranışı'],disadvantages:['Hayvansal kaynak, vegan/etiket uyumu; izinli kategori gerekli'],useConditions:['TDS erime aralığı ve müşteri etiket şartı'],critical:['Balmumu E901; kategori onayı kontrol.']})];
}
// Oil and water are distinct; oil solutions for yellow/orange/red only use documented oil grades.
function oilColors(i){
 const kind=i.color==='yellow'||i.color==='orange'||i.pigment==='carotene'||i.pigment==='curcumin'?'yellow':i.color==='red'||i.pigment==='paprika'?'red':'unknown';
 if(kind==='unknown')return [];if(catFor(i)&&catFor(i).route!=='oil')return [];
 const pig=(name,p)=>R(name,p,'Renk pigmenti','Yağda çözünür belgeli ticari form','Hedef sıcak ton','Diğer yağ uyumlu pigment','Renk gücü ve çözünebilirlik yeniden ölç','oil-soluble','oil');
 const source=catFor(i);const names=source?.route==='oil'?[source.name+' '+source.pigment+' belgeli yağda çözünür ticari preparat',source.name+' '+source.pigment+' belgeli yağda çözünür ticari preparat']:kind==='yellow'?['Beta karoten yağda çözünür preparat','Lutein yağda çözünür preparat']:['Paprika oleoresin yağda çözünür preparat','Likopen yağda çözünür preparat'];
 return names.map((n,j)=>recipe({title:n+' · yağlı preparat',kind:'colorant_preparation',targetPhase:'oil',targetForm:'anhydrous',reason:'Yağ fazında doğrudan uygulanır; ticari form ön koşulu.',colorStrategy:'Alternatif pigment ailesi; kesin renk numunede.',rows:[pig(n,j?8:10),oilCarrier(j?92:90)],manufacturingSteps:oilSteps,quality:oilQC,applicationDose:dose(n,'Yağ fazı',0.01,0.05,0.1,'Pilot doz; CoA/izin ve renk gücü gerekli.'),advantages:['Doğrudan yağ uyumlu form'],disadvantages:['Isı ve oksidasyon, tedarikçi formu'],useConditions:['Işık ve gerçek uygulama testleri'],critical:['Ticari yağda çözünürlük belgesi şart.']}));
}
function owColors(i){
 if(!['yellow','orange','red'].includes(i.color)&&!['paprika','carotene','curcumin','lycopene','lutein','annatto'].includes(i.pigment))return [];
 const source=catFor(i);const pig=source?.route==='oil'?source.name+' '+source.pigment+(source.id==='paprika'?' oleoresin':'')+' yağda çözünür belgeli preparat':i.pigment==='curcumin'?'Kurkumin yağda çözünür belgeli preparat':i.color==='red'||i.pigment==='paprika'?'Paprika oleoresin':'Beta karoten yağda çözünür preparat';
 const dye=p=>R(pig,p,'Yağda çözünür renk','Hidrofobik pigmenti yağda çöz','O/W damlacıkları ile sulu matrise dağıt','Uygun yağda çözünür karotenoid','Güç/ton ve TDS ölç','oil-soluble','oil');
 const emuls=(n,p)=>R(n,p,'O/W emülgatör','Sürekli su fazında arayüz filmi','Damlacık stabilizasyonu, berraklık garantisi değil','Polysorbate 80 (E433) adayı','Kategori izni gerek. Bire bir ikame etme. Viskozite ve damlacık dağılımına göre yeniden dozla','gıda sınıfı','water');
 const steps=[S('Su fazı','Karıştırıcılı tank','20–40°C, OSA/gamı tedarikçi hidrasyon koşuluyla dağıt','Sürekli su fazını hazırla','Topaklar yok'),S('Yağ fazı','Ön karışım tankı','25–35°C yağda pigmenti dağıt','Yağ uyumlu pigment çözünürlüğü','TDS yağ formu'),S('Ön emülsiyon','Rotor-stator','Yağı su fazına kontrollü 3–5 dk besle','O/W damlacık oluşumu','Kesme, sıcaklık, iletkenlik'),S('Homojenizasyon','Yüksek basınç homojenizatör','Ekipman TDS; 1–2 geçiş pilot, basıncı damlacık hedefiyle belirle','Damlacık dağılımı','Faz yönü, mikroskop, partikül boyu'),S('Soğutma, paketleme','Hijyenik tank','20–25°C numune; dolum güvenliği valide','Stabilite','Ayrışma ve mikrobiyoloji')];
 return ['OSA nişastası','Gam arabik'].map((n,j)=>recipe({title:'Suya dağılabilir O/W '+(j?'gam arabik':'OSA')+' · '+pig,kind:'colorant_preparation',targetPhase:'o_w',targetForm:'oil_emulsion',reason:'Su sürekli fazda taşıma; gerçek çözünürlük değil.',colorStrategy:'Hidrofobik pigment için iki farklı arayüz sistemi',rows:[dye(5),oilCarrier(10),emuls(n,j?20:15),water(j?65:70)],manufacturingSteps:steps,quality:[...waterQC,Q('Emülsiyon','Mikroskop, faz yönü ve ayrışma','O/W doğrula; santrifüj ve depolama karşılaştır')],applicationDose:dose('O/W renk preparatı','Bulanık/sulu matriks',0.02,0.1,0.2,'Berraklık koşulunda O/W aday uygun olmayabilir.'),advantages:['Sulu uygulamada yağda çözünür pigmentin dispersiyonu'],disadvantages:['Bulanıklık, kremalaşma ve oksidasyon'],useConditions:['Müşteri berraklık şartı olmayan sulu sistem'],critical:['Damlacık boyu ve yasal emülgatör koşulu.']}));
}
function spray(i){
 if(i.pigment!=='anthocyanin'&&i.color!=='red'&&i.color!=='purple')return [];
 const steps=[S('Konsantreyi ölç','Terazi, refraktometre ve kuru madde','Konsantre gerçek kuru maddesini gravimetrik ölç; varsayım 40% kuru madde','Brix otomatik kuru madde değildir','Pigment gücü, viskozite, katı'),S('Taşıyıcıyı hazırla','Tank','RO su ile maltodekstrin/gamı 20–40°C TDS koşullarında çöz','Besleme akışı ve film','Topak, gerçek kuru madde'),S('Besleme karışımı','Tank + filtre','Konsantreyi düşük ısıda ekle, 15–20 dk karıştır; hedef 20–25% katı pilot','Atomizasyon ön koşulu','Viskozite, filtre, sıcaklık'),S('Sprey kurutma','Pilot spray dryer','Giriş 150–160°C, çıkış 70–85°C tarama; debi/nozul cihazla ayarla, ürün sıcaklığı ayrı ölç','Duvar yapışması ve pigment kaybı dengesi','Çıkış sıcaklığını besleme hızı ile kontrol; aşırı yapışma/renk kaybında dur'),S('Toplama ve ambalaj','Siklon, filtre, kuru paket','Soğut ve nem bariyerli paket','Higroskopisiteyi azalt','Gerçek toz kütlesi, nem ve güç; verim ölçülmeden uydurma')];
 return [0,1].map(j=>recipe({title:'Siyah havuç sprey kurutma · '+(j?'gam arabik karşılaştırma':'maltodekstrin'),kind:'spray_feed',targetPhase:'powder',targetForm:'powder_sd',reason:'100 kg yaş besleme; toz çıkışı ölçülür.',colorStrategy:'Antosiyanin, taşıyıcı ve ısı retansiyonu karşılaştırması',rows:[anth(30),R(j?'Gam arabik':'Maltodekstrin DE 10–20',10,'Kurutma taşıyıcısı','Yapışma, film oluşumu; sıvı ekstrakta zorunlu değil','Toz akışı, renk gücü seyrelmesi','Diğer izinli kurutma taşıyıcısı','Tg, katı, aw, verim ve güç karşılaştır','kuru toz','solid'),water(60)],manufacturingSteps:steps,quality:[...waterQC,Q('Toz nem / aw / verim','Gravimetrik ve aw, kuru madde dengesi','Gerçek verim, renk retansiyonu, topaklanma hedefi')],advantages:['Farklı taşıyıcı ve toz stabilitesi denemesi'],disadvantages:['Taşıyıcı renk gücünü seyreltir, ısı kaybı ve yapışma'],useConditions:['Gerçek besleme kuru maddesini ölç, nozul/ekipman uygunluğu'],critical:['Varsayılan konsantre %40 KM ile teorik besleme %22 KM; buna göre ayarlama. Toz kütlesi çıkış değildir.']}));
}
function dryColor(i){
 const source=catFor(i);if(source?.route==='oil'){return [20,35,50].map(p=>recipe({title:source.pigment+' · '+p+'% belgeli ticari toz',kind:'colorant_preparation',targetPhase:'dry_blend',targetForm:'dry_blend',reason:'Önceden kapsüllenmiş ticari tozla kuru karışım; ham oleoresin değil.',colorStrategy:source.pigment,rows:[R(source.pigment+' belgeli kapsüllenmiş ticari toz',p,'Renk pigmenti','Önceden kurutulmuş ve uygun dispersiyon formu; '+p+'% pilot.','Renk ve doz; gerçek güç CoA ile.','Aynı pigmentin belgeli kapsüllenmiş tozu','TDS, kuru madde, yağ/su dispersiyonu, renk gücü ve kategori uygunsa.','kuru toz','solid'),R('Maltodekstrin DE 10–20',100-p,'Taşıyıcı','Mikro dağılım ve hacim.','Akış, renk gücünün seyrelmesi.','Gıda sınıfı dekstroz','Partikül boyutu, nem, tat ve gücü yeniden ölç.','kuru toz','solid')],manufacturingSteps:drySteps,quality:[...dryQC,Q('Dispersiyon ve renk','Gerçek matris ve spektrofotometre','Kapsül formu ve güç doğrula')],advantages:['Kuru doz kolaylığı'],disadvantages:['Yağda gerçek çözünürlük veya suda berraklık garanti değil'],useConditions:['TDS, izinli kategori ve gerçek dispersiyon testi']}));}const base=aqueous(i);if(!base.length)return [];
 const pigment=i.color==='brown'?caramelFor(i).name+' belgeli ticari kuru toz preparatı':base[0].rows[0].name.replace(/(?:suda çözünen ticari )?sıvı konsantresi/,'toz ekstraktı').replace(/suda çözünen preparat/,'suda çözünen toz preparat');
 return [20,50].map((pct,j)=>recipe({title:'Kuru renk karışımı · '+pigment+' · '+(j?'yüksek güç':'düşük güç'),kind:'colorant_preparation',targetPhase:'dry_blend',targetForm:'dry_blend',reason:'Ticari toz pigmentle kuru karışım; spray dryer üretimi değil.',colorStrategy:'İki farklı güç; pigment aktif oranı CoA ile ölçülür.',rows:[R(pigment,pct,'Toz pigment','Belgeli kuru ticari form','Sulu veya kuru matriste renk','Aynı pigmentin farklı toz gücü','TDS çözünürlük, nem, güç ve doz','kuru toz','dry_blend'),R('Maltodekstrin DE 10–20',100-pct,'Kuru taşıyıcı','Kuru mikro dağılım ve hacim','Akış ve dozlama; pigment gücünü seyreltir','Gıda sınıfı dekstroz','Tat, tane boyu ve renk gücü değişir','kuru toz','dry_blend')],manufacturingSteps:drySteps,quality:[...dryQC,Q('Renk gücü ve rehidrasyon','UV-Vis, L*a*b*, gerçek matriste çözünürlük','Tortu ve güç karşılaştır')],applicationDose:dose('Toz renk preparatı','Müşteri matrisi',0.02,0.08,0.2,'Ticari toz gücü ve gerçek matris doğrulanır.'),advantages:['Kuru dozlama ve farklı güç seçenekleri'],disadvantages:['Toz segregasyonu, renk gücü seyrelmesi'],useConditions:['Kuru pigment TDS; müşteride çözünme ve dağılım'],critical:['Sıvı ekstrakt doğrudan kuru mikserde kullanılamaz.']}));
}
function localIdentity(name){
 const n=lower(name);if(/^(?:taze|kuru|kurutulmuş|ham)\s/.test(n)&&!/ekstrakt|preparat|konsantre|pigment/.test(n))return {code:'—',status:'ingredient',note:'Ham bitkisel/biyolojik gıda girdisi; renklendirici katkı kimliği değildir.'};const items=[[/bakir klorofil(?!in)/,'E141(i)'],[/bakir klorofilin/,'E141(ii)'],[/klorofil(?!in)/,'E140(i)'],[/klorofilin/,'E140(ii)'],[/beta karoten|beta carotene/,'E160a'],[/lutein/,'E161b'],[/paprika oleoresin/,'E160c'],[/likopen/,'E160d'],[/antosiyanin|black carrot|siyah havuç|kirmizi lahana/,'E163'],[/pancar kirmizisi|betanin/,'E162'],[/sitrik asit/,'E330'],[/gliserol|gliserin/,'E422'],[/pgpr/,'E476'],[/lesitin|lecithin/,'E322'],[/pol[yi]sorb(?:ate|at)\s*80/,'E433'],[/pol[yi]sorb(?:ate|at)\s*60/,'E435'],[/osa nişasta/,'E1450'],[/gam arabik/,'E414'],[/balmumu/,'E901'],[/karnauba/,'E903'],[/e\s*150a/,'E150a'],[/e\s*150b/,'E150b'],[/e\s*150c/,'E150c'],[/e\s*150d/,'E150d'],[/kurkumin|curcumin/,'E100'],[/annatto|biksin/,'E160b'],[/karn(a|e)uba/,'E903']];
 const hit=items.find(x=>x[0].test(n));
 return hit?{code:hit[1],status:'candidate',note:'Kimlik adayı; ticari form, katkı/renklendirici gıda ayrımı, saflık ve pazar kategorisi doğrulanmalı.',source:sources.identity.url}:{code:/spirulina|aspir/.test(n)?'Statü doğrulanmalı':'—',status:'check',note:'Otomatik E kodu yok; ticari bileşim ve kimlik kontrolü.'};
}
function automaticTrials(i,recipes){
 if(!autoPigment(i)||i.conflict||i.noCode||i.emulsion||greenDesign(i)||purpleDrink(i)||i.column)return recipes;
 const candidates=colorCandidates(i);
 let extra=[];
 if(i.target==='extraction')extra=candidates.filter(c=>catalogue.find(x=>x.id===c.id).color===i.color).map(c=>catalogExtraction({...i,raw:c.id})[0]);
 else if(i.color==='brown'&&i.form==='auto')extra=caramelClasses.map(c=>caramelRecipes({...i,caramel:c.id})[0]);
 else for(const c of candidates){
  const chosen={...i,raw:c.id,pigment:catalogue.find(x=>x.id===c.id).family};
  // Candidates outside the target hue are for blends only, not stand-alone recipes.
  if(i.color!==catalogue.find(x=>x.id===c.id).color&&!(['pink','red'].includes(i.color)&&['beet','black_carrot','red_radish','red_cabbage'].includes(c.id))&&!(i.color==='yellow'&&c.id==='carrot')&&!(i.color==='orange'&&c.id==='paprika'))continue;
  if(i.form==='powder_sd')extra.push(sprayCatalogue(chosen)[0]);
  else if(i.form==='dry_blend')extra.push(dryColor(chosen)[0]);
  else if(['oil_solution','oil_continuous'].includes(i.phase)){if(c.route==='oil')extra.push(oilColors(chosen)[0]);}
  else if(c.route==='oil'){if(i.phase!=='water_solution')extra.push(owColors(chosen)[0]);}
  else extra.push(aqueous(chosen)[0]);
 }
 // Keep existing first pilot, but prioritize chemically distinct alternatives over
 // carrier-only repetitions. No more than four generated choices; never bypass phase audit.
 const seen=new Set(),out=[];
 for(const f of [recipes[0],...extra,...recipes.slice(1)]){
  if(!f||!f.balanced||!phaseAudit(f,i).ok)continue;
  const key=f.kind+'|'+f.targetPhase+'|'+f.rows.filter(r=>/pigment|ana renk|renk pigmenti|yağda çözünür renk|pigment kaynağı/i.test(r.role)).map(r=>r.name).sort().join('|');
  if(seen.has(key))continue;
  seen.add(key);out.push(f);
  if(out.length>=4)break;
 }
 return out.length>=2||!recipes.length?out:recipes;
}
// Templates that would have been offered without the commercial-form condition.
// They are listed only as eliminated names with a reason, never with quantities.
function materialExcluded(i){
 if(i.target!=='colorant'||i.makeCaramel||i.inputUnclear||!requestedInputs(i).length&&!i.outputLiquid)return [];
 const {inputForm,otherInputs,outputLiquid,refusedForms,...open}=i,out=[];
 for(const f of localReport(open).report.formulations){
  const issues=inputIssues(f,i);
  if(issues.length&&!out.some(x=>x.title===f.title))out.push({title:f.title,reason:issues.join(' ')});
 }
 return out.slice(0,4);
}
function localReport(i){
 let recipes=i.conflict||i.noCode&&i.target==='colorant'?[]:greenDesign(i)&&i.phase!=='water_solution'?
  (i.emulsion==='w_o'?greenWO(i):i.phase==='water_continuous'?greenOW(i):warmGreens(i).concat(i.phase==='oil_continuous'?greenWO(i):[])):i.target==='extraction'?catalogExtraction(i):i.target==='seasoning'?seasonings(i):i.target==='sauce'?sauce(i):i.target==='glaze'?glazes(i):i.target==='colorant'?(i.form==='powder_sd'?sprayCatalogue(i):i.form==='dry_blend'?dryColor(i):i.color==='brown'?caramelRecipes(i):i.phase==='oil_solution'||i.phase==='oil_continuous'?(i.color==='green'||i.pigment==='chlorophyll'?oilGreen(i).concat(i.phase==='oil_continuous'?woGreen(i):[]):oilColors(i)):i.phase==='water_continuous'&&((['yellow','orange'].includes(i.color)&&i.pigment==='unknown')||['paprika','carotene','curcumin','lycopene','lutein','annatto'].includes(i.pigment))?owColors(i):aqueous(i)):[];
 if(i.makeCaramel)recipes=i.conflict||i.noCode||/^oil/.test(i.phase)?[]:caramelFeed(i);
 else recipes=automaticTrials(i,recipes);
 if(i.target!=='extraction'&&i.form!=='powder_sd')recipes=thirdTrial(recipes);
 recipes=recipes.map(enrich).map(f=>({...f,rows:f.rows.map(r=>({...r,identity:localIdentity(r.name),stock:stockCandidates(r)})),phaseCheck:phaseAudit(f,i)})).filter(f=>f.balanced&&f.phaseCheck.ok).map(f=>restrict(f,i));
 const first=recipes[0];
 const appNames={fat_filling:'Yağlı waffle/gofret/dolgu kreması',mayonnaise:'Mayonez',tomato_sauce:'Domates bazlı sos',dairy:'Sütlü matris',beverage:'Sulu içecek',bakery:'Fırıncılık',confectionery:'Şekerleme',snack:'Atıştırmalık',unknown:'Belirtilmeyen müşteri matrisi'};
 const phaseNames={oil_solution:'Gerçek yağ çözeltisi (susuz)',oil_continuous:'Yağ sürekli faz; W/O ancak su toleransıyla',water_solution:'Gerçek suda çözünür',water_continuous:'Sulu sürekli faz',auto:'Pilot form doğrulaması'};
 const app={name:appNames[i.app],matrix:phaseNames[i.phase],targetColor:i.color==='unknown'?'Belirtilmedi':({green:'Yeşil',purple:'Mor',blue:'Mavi',yellow:'Sarı',orange:'Turuncu',red:'Kırmızı',pink:'Pembe',brown:'Kahverengi'}[i.color]),ph:i.phase==='oil_solution'?'Susuz fazın pH’ı ölçülmez; müşterinin su fazı varsa ayrı ölçülür.':i.app==='beverage'?'Asidik içecek için pH 3.0–4.0 tarama varsayımı; ürün gerçek pH değeri ve güvenlik planı değiştirilemez.':'Sulu faz varsa pH ölçülecek; müşteri ürünü üretim prosesi değildir.',thermal:i.app==='fat_filling'?'Yağlı kremaya ekleme 20–35°C deneme; müşterinin fırınlama ve dolgu adımları ayrı.':'Isı geçmişini gerçek matriste karşılaştır; pastörizasyon güvenliği ayrı valide.',form:phaseNames[i.phase],constraints:'Ticari güç, hedef pazar, gerçek renk ve stabilite laboratuvarda doğrulanmalıdır.'};
 if(i.shade)app.targetColor=i.shade;
 if(autoPigment(i))app.constraints+=' '+colorGuidance(i);
 if(i.requested?.ph!=null)app.ph='Talepte verilen hedef pH '+i.requested.ph+'; ölçüm değil. '+app.ph;if(i.requested?.temp!=null)app.thermal='Talepte verilen '+i.requested.temp+' °C'+(i.requested.seconds!=null?' / '+i.requested.seconds+' sn':'')+'; müşteri koşulu, preparat üretim sıcaklığı değil. '+app.thermal;
 const available=Object.values(sources).filter(s=>[sources.identity,sources.law].includes(s)||(i.target==='extraction'&&((s===sources.extract&&i.raw!=='beet'&&i.raw!=='spirulina')||(s===sources.beet&&i.raw==='beet')||(s===sources.spirulina&&i.raw==='spirulina')))||(i.form==='powder_sd'&&s===sources.drying)||(i.target==='seasoning'&&s===sources.mixing)||(['oil_solution','oil_continuous'].includes(i.phase)&&s===sources.oil)||((i.phase==='oil_continuous'||i.phase==='water_continuous')&&s===sources.emulsion));
 if(i.target==='extraction'||i.form==='powder_sd')available.push(...extendedSources.slice(0,2));if(i.color==='brown')available.push(extendedSources[2]);
 let title=i.noCode&&i.target==='colorant'?'E kodsuz hedef · belge kontrolü':first?({colorant:'Renklendirici geliştirme',extraction:'Pigment ekstraksiyonu',seasoning:'Çeşni geliştirme',glaze:'Parlatıcı geliştirme',sauce:'Sos geliştirme'}[i.target]||'Ürün geliştirme'):'Bu hedef için çevrimdışı doğrulanmış şablon yok';
 const report={title,summary:first?'Yerel kaynaklı mühendislik başlangıç planı · her seçenek ayrı %100 giriş reçetesidir.':'Uygun olmayan reçeteyi zorlamak yerine hedefi koruyoruz. Seçilen ürün için çevrimdışı reçete kapsamı henüz yok.',recommendation:first?first.reason:'Çevrimiçi uzman incelemesi açılabilir; desteklenmeyen rengi veya hammaddeyi mevcut şablonla değiştirme.',application:app,formulations:recipes,parameters:[],process:first?.manufacturingSteps||[],quality:first?.quality||[],dosages:recipes.map(x=>x.applicationDose).filter(Boolean),alternatives:[...recipes.map(x=>({title:x.title,why:x.reason,tradeoff:x.disadvantages.join('; ')})),...purpleScreen(i)],verification:['Tüm sayılar pilot başlangıç önerisidir. Ticari güç/aktivite, ekipman, gerçek pH ve güvenlik validasyonu gereklidir.','Her alternatifin kontrol numunesiyle renk, stabilite ve duyusal karşılaştırmasını kaydet.'],questions:[],regulatory:[{market:'Türkiye / AB',issue:'Kimlik, ürün kategorisi, kullanım miktarı, taşınma ve spesifikasyon güncel resmi metinle doğrulanmalıdır.',sourceId:'K2'}],sourceNotes:[],formulationNote:recipes.length>1?'Alternatifler bağımsız pilot reçeteleridir.':'Bu hedef için uygun farklı reçete sayısı sınırlı.'};
 if(purpleDrink(i)){
  app.ph=purplePlan(i).context;
  available.push(sources.spirulina,{id:'V1',type:'literature',title:'Fikosiyanin, pH ve sıcaklık',url:'https://doi.org/10.1016/j.procbio.2012.01.010',liveStatus:'reference',excerpt:'Fikosiyanin stabilitesi. Paçal dozlarını doğrulamaz.'});
 }
 if(bedAllowed(i))available.push({id:'COL1',type:'industry',title:'NIOSH · Etil alkol tehlikeleri',url:'https://www.cdc.gov/niosh/npg/npgd0262.html',liveStatus:'reference',excerpt:'Ekipman ve maruziyet değerlendirmesi. Pilot oranlarını doğrulamaz.'});
 if(i.makeCaramel){
  const c=caramelFor(i);
  report.title=c.name+' · şekerden üretim';
  report.summary=c.identity+'. '+(first?'Yüzdeler 100 kg başlangıç beslemesine aittir. Reaksiyon yardımcıları, buhar kaybı ve son standardizasyon ayrı kaydedilir. Net ürün miktarı ölçülür.':'Faz veya etiket hedefiyle çelişki var. Şekerden üretim için yağ çözeltisi ya da E kodsuz beyan seçme.');
  report.formulationNote='Örnek besleme hesabı · üretim talimatı veya hedef renk garantisi değildir.';
  if(c.id==='150a'){
   report.coverageReview={complete:false,rows:[
    {id:'caramel_base',label:'Yardımcısız kontrol',disposition:'included',rationale:'Yerel tablolar yalnız şeker ve su başlangıç şarjlarını kıyaslar.',verification:'Eşit KM, ölçüm yöntemi, pH, RG ve ton ile kontrol.'},
    {id:'caramel_acid',label:'Sitrik asit destekli rota',disposition:'conditional',rationale:'Asit katalizli inversiyon ve renk kinetiği potansiyeli; asitsiz kontrolle kıyaslanmalı. Yerel şablon bu rotanın dozunu doğrulamaz; tartım tablosuna dahil değil.',verification:'Gıda tipi CoA, reaktör güvenliği, uygun derişim, pilot titrasyon, nihai pH, RG/ton ve spesifikasyon.'},
    {id:'caramel_alkali',label:'Sodyum hidroksit destekli rota',disposition:'conditional',rationale:'Alkalin reaksiyon yolunu etkileyebilir; koroziflik, bozunma ve renk/ton riski nedeniyle yerel doz uydurulmadı. Tartım tablosuna dahil değil.',verification:'Yetkili tesis güvenlik değerlendirmesi, uygun derişim ve kontrollü deney; pH, RG/ton, viskozite ve saflık.'},
    {id:'caramel_salts',label:'Diğer reaktanlar',disposition:'conditional',rationale:'Uygun gıda tipi asit, alkali ve tuzlar için sınıfa özgü kaynak ve doz incelemesi; amonyum ve sülfit E150a için dışlanır.',verification:'JECFA/AB kimlik, saflık, gıda tipi reaktan ve gerçek proses doğrulaması.'}
   ]};
   report.formulationNote+=' Asit/alkali rotaları koşullu karşılaştırma olarak gösterilir; canlı teknik araştırma ve ölçüm olmadan dahil edilmedi.';
  }

  Object.assign(app,{name:c.name,matrix:'Karbonhidrat beslemesi',ph:'Besleme ve soğutulmuş numunede ölç',thermal:'Kontrollü ısı profili · reaktör doğrulaması gerekli',constraints:c.note,form:'Sıvı ara ürün'});
  available.push({id:'SC1',type:'literature',title:'Quintas vd. · sakkarozda renk gelişimi',url:'https://doi.org/10.1016/j.jfoodeng.2007.03.036',liveStatus:'reference',excerpt:'Nötr model çözelti. Endüstriyel proses validasyonu değildir.'});
  if(i.caramel==='150d')available.push({id:'SC2',type:'industry',title:'WO2010002723A1 · Sınıf IV patent örneği',url:'https://patents.google.com/patent/WO2010002723A1/en',liveStatus:'reference',excerpt:'Teknik örnek, üretim izni veya fabrika reçetesi değildir.'});
 }
 if(i.column)report.summary=columnNote(i)+(bedAllowed(i)&&!recipes.length?' Stok, hedef, asit veya oran dengesi mümkün değil. Değerleri kontrol edin.':'');
 if(i.sourceCode){
  report.title=i.sourceCode+' · '+catFor(i).name+' kaynaklı üretim adayı';
  report.summary='Ekstraksiyon ara ürünü için başlangıç. E kodu için kaynak, izinli çözücü, saflaştırma, kalıntı ve saflık analizini ayrıca doğrula. '+report.summary;
 }
 if(i.exclude?.length){
  const note='Hariç tutulanlar · '+excludedLabels(i).join(', ')+'. ';
  report.summary=note+(recipes.length?'Ticari bileşimi ve taşıyıcıları ayrıca doğrulayın. '+report.summary:'Kısıtlara uyan doğrulanabilir yerel taslak bulunamadı. Alternatif bileşen, form ve işlevi belirtin.');
 }
 if(materialContext(i)||materialErrors(i).length){
  report.materialExcluded=materialExcluded(i);
  report.materialPlan=materialPlan(i);
  if(!recipes.length&&!i.exclude?.length&&!i.conflict){
   const labels=materialLabels(i);
   report.title='Ticari girdi ve hedef ürün · deney planı gerekli';
   report.summary=labels.input+' → '+labels.target+'. Bu eşleşme için doğrulanmış yerel şablon yok. Başka bir ticari formun oranı veya dozu kullanılmadı.';
   report.recommendation=report.materialPlan?report.materialPlan.experiment:materialErrors(i).join(' ');
  }
 }
 return {ok:true,brief:{manufacturingTarget:i.target,basisKg:100,basisSource:'reference',intent:i,known:{},terms:[],extraction:i.target==='extraction'},report,evidence:{sources:available,literatureFound:0,legalFetched:0,industryFetched:0,offlineReferences:available.length},audit:null,providers:[],balanced:recipes.length>0&&recipes.every(f=>f.balanced),reviewed:false,complete:false,status:'offline-pilot'};
}
// Data-driven public pigment catalogue. Numeric bands below are explicitly
// experimental screening proposals, not published optimums or specifications.
const catalogue=[
 ['black_carrot','Siyah havuç','Antosiyanin','anthocyanin','purple',/black carrot|siyah havuç|mor havuç/,'fresh',12,'acid',3.2,40,50,45,40],
 ['red_cabbage','Kırmızı lahana','Antosiyanin','anthocyanin','purple',/kirmizi lahana|red cabbage/,'fresh',10,'acid',3.2,35,45,35,30],
 ['purple_potato','Mor tatlı patates','Antosiyanin','anthocyanin','purple',/mor tatli patates|purple sweet potato/,'fresh',25,'acid',3.2,40,45,40,35],
 ['red_radish','Kırmızı turp','Antosiyanin','anthocyanin','red',/kirmizi turp|red radish/,'fresh',8,'acid',3.2,35,45,35,30],
 ['grape','Üzüm kabuğu','Antosiyanin','anthocyanin','purple',/üzüm|grape/,'fresh',25,'acid',3.2,40,45,40,35],
 ['hibiscus','Hibiskus','Antosiyanin','anthocyanin','red',/hibiskus|hibiscus|roselle/,'dry',90,'acid',3.2,35,30,35,30],
 ['elderberry','Mürver','Antosiyanin','anthocyanin','purple',/mürver|elderberry/,'fresh',18,'acid',3.2,35,45,35,30],
 ['berry','Yaban mersini','Antosiyanin','anthocyanin','purple',/yaban mersini|blueberry|aronya|chokeberry/,'fresh',15,'acid',3.2,35,45,35,30],
 ['beet','Kırmızı pancar','Betalain / betanin','beet','red',/pancar|beet|betanin/,'fresh',12,'water',4.5,35,30,40,35],
 ['pitaya','Kırmızı pitaya','Betalain','beet','pink',/pitaya|dragon fruit|ejder meyve/,'fresh',12,'water',4.5,30,30,30,25],
 ['spirulina','Spirulina','Fikosiyanin','spirulina','blue',/spirulina|fikosiyan|phycocyan/,'dry',90,'protein',6,20,60,null,15],
 ['safflower','Aspir çiçeği','Sarı suda çözünür pigmentler','safflower','yellow',/aspir|safflower/,'dry',90,'water',5.5,35,40,35,30],
 ['gardenia','Gardenya meyvesi','Krosin fraksiyonu','crocin','yellow',/gardenya|gardenia/,'dry',90,'water',5.5,35,40,30,25],
 ['turmeric','Zerdeçal','Kurkumin / kurkuminoidler','curcumin','yellow',/zerdeçal|turmeric|kurkumin|curcumin/,'dry',90,'oil',null,45,60,null,null],
 ['paprika','Paprika / kırmızı biber','Kapsantin / kapsorubin','paprika','red',/paprika|kirmizi biber|capsanthin/,'dry',90,'oil',null,40,60,null,null],
 ['marigold','Kadife çiçeği','Lutein esterleri','lutein','yellow',/kadife çiçe|marigold|tagetes|lutein/,'dry',90,'oil',null,40,60,null,null],
 ['carrot','Turuncu havuç','Beta karoten','carotene','orange',/turuncu havuç|orange carrot|beta karoten|beta carotene/,'dry',90,'oil',null,40,60,null,null],
 ['tomato','Domates','Likopen','lycopene','red',/domates|tomato|likopen|lycopene/,'dry',90,'oil',null,40,60,null,null],
 ['annatto','Annatto / Bixa','Biksin','annatto','orange',/annatto|bixa|biksin|bixin/,'dry',90,'oil',null,40,60,null,null],
 ['chlorophyll','Ispanak / yeşil yaprak','Klorofil','chlorophyll','green',/ispanak|spinach|klorofil|chlorophyll/,'dry',90,'oil',null,35,45,null,null],
 ['saffron','Safran','Krosin','crocin','yellow',/safran|saffron|krosin|crocin/,'dry',90,'water',5.5,30,30,30,25]
].map(([id,name,pigment,family,color,pattern,basis,rawKM,route,ph,temp,minutes,brix,concentrateKM])=>({id,name,pigment,family,color,pattern,basis,rawKM,route,ph,temp,minutes,brix,concentrateKM}));
const caramelClasses=[
 {id:'150a',name:'E150a · Sade karamel',identity:'Sade karamel; amonyum ve sülfit reaktanı kullanılmaz',note:'Daha açık kahverengi; sınıf, yük ve renk gücü lot ile doğrulanır.'},
 {id:'150b',name:'E150b · Sülfit karamel',identity:'Sülfit prosesi; amonyum reaktanı yok',note:'Sülfit, saflık ve etiket kontrolü; kullanım kategorisi ayrı.'},
 {id:'150c',name:'E150c · Amonyak karameli',identity:'Amonyum prosesi; sülfit reaktanı yok',note:'Pozitif yük davranışı ürün matrisiyle karşılaştırılır; 4-MEI ve THI dahil sınıf spesifikasyonlarını kontrol et.'},
 {id:'150d',name:'E150d · Sülfit-amonyak karameli',identity:'Sülfit ve amonyum prosesi',note:'Asidik içeceklerde ticari grade seçimi; sülfit ve 4-MEI dahil sınıf saflık kontrolü.'}
];
const catFor=i=>catalogue.find(x=>x.id===i.raw)||catalogue.find(x=>x.family===i.pigment);
const caramelFor=i=>caramelClasses.find(x=>x.id===i.caramel)||caramelClasses[0];
const round=n=>Math.round(n*10000)/10000;
function brixBalance(m,b,t){if(![m,b,t].every(Number.isFinite)||m<=0||b<=0||b>100||t<b||t>100)return null;return {concentrate:round(m*b/t),evaporated:round(m-m*b/t)}}
function solidsBalance(m,km,target){return brixBalance(m,km,target)}
// Only a direct wet charge shares a weighing table with the drying plan.
// An extraction charge is upstream and may have an independent downstream plan.
function sprayRecipe(f,batch=100){
 const fail=reason=>({ok:false,reason});
 const p=f?.powderPlan,rows=f?.rows;
 if(f?.kind!=='spray_feed'||f.targetForm!=='powder_sd'||f.targetPhase!=='powder'||!p||
    !Array.isArray(rows)||!rows.length||rows.length>60)return fail('Sprey besleme tablosu, toz hedefi veya kurutma hesabı eksik.');
 if(!Number.isFinite(batch)||batch<0.001||batch>50000)return fail('Besleme kütlesi 0,001–50000 kg olmalı.');
 const positive=x=>Number.isFinite(x)&&x>0&&x<=100;
 if(!positive(p.extractKg)||!positive(p.extractKM)||!Number.isFinite(p.carrierKg)||p.carrierKg<0||
   (p.carrierKg>0?!positive(p.carrierKM):p.carrierKM!=null&&p.carrierKM!==0)||
   typeof p.carrier!=='string'||!p.carrier.trim()||!Number.isFinite(p.addedWater)||p.addedWater<0)
  return fail('Konsantre, taşıyıcı, ek su ve kuru madde değerlerini doğrulayın.');
 if(rows.some(r=>typeof r?.name!=='string'||!r.name.trim()||!positive(r.pct))||
    Math.abs(rows.reduce((s,r)=>s+r.pct,0)-100)>1e-6)return fail('Yaş besleme yüzdeleri 100 olmalı.');
 const label=s=>lower(s).normalize('NFC').trim().replace(/\s+/g,' ');
 const carrier=label(p.carrier);
 const none=/^(?:taşiyicisiz|yok|none|no carrier)$/.test(carrier);
 if((p.carrierKg===0)!==none)return fail('Taşıyıcı adı ve kütlesi uyuşmuyor. Taşıyıcısız denemeyi açıkça belirtin.');
 const waterName=s=>/^(?:(?:saf|ro|proses|ar[ıi]t[ıi]lm[ıi]ş|deiyonize|distile|purified|deionized|distilled|process) )?(?:su|suyu|water)$/.test(s);
 const explicit=p.components!==undefined;
 if(explicit&&(!Array.isArray(p.components)||p.components.length!==rows.length))
  return fail('Kuru madde tablosu her besleme satırını bir kez içermeli.');
 const sum={extract:0,carrier:0,water:0},solids={extract:0,carrier:0,water:0},parts=[],names=[];
 for(const [index,r] of rows.entries()){
  const name=label(r.name),water=waterName(name);
  const auto=water?['water',0]:name===carrier?['carrier',p.carrierKM]:['extract',p.extractKM];
  const item=explicit?p.components[index]:auto;
  if(!Array.isArray(item)||item.length!==2||!['extract','carrier','water'].includes(item[0]))
   return fail('Besleme satırının grubu veya kuru madde biçimi eksik.');
  const [group,km]=item;
  if(water!==(group==='water')||(water?km!==0:!positive(km)))
   return fail('Ek su yalnız ayrı su satırıdır. Diğer girdilerde pozitif kuru madde gerekir.');
  if(group==='carrier')names.push(name);
  sum[group]+=r.pct;solids[group]+=r.pct*km/100;
  parts.push({name:r.name,group,km,kg:r.pct*batch/100,dryKg:r.pct*batch*km/10000});
 }
 if(!none&&names.join(' + ')!==carrier)return fail('Kurutma taşıyıcısının adı reçete satırlarıyla uyuşmuyor.');
 if(!explicit&&parts.filter(x=>x.group==='extract').length>1&&
    !(p.extractKM===100&&parts.every((x,n)=>x.group!=='extract'||rows[n].phase==='oil')))
  return fail('Birden çok ana girdi için satır bazında kuru madde ve grup gerekli.');
 for(const [group,value,title] of [['extract',p.extractKg,'Ana girdiler'],['carrier',p.carrierKg,'Taşıyıcı'],['water',p.addedWater,'İlave su']]){
  if(Math.abs(sum[group]-value)>1e-6)return fail(title+' için reçete '+round(sum[group])+' kg, kurutma planı '+round(value)+' kg gösteriyor. 100 kg referansı düzeltin.');
 }
 // Group percentages can be rounded in the provider response. Always use row masses.
 if(Math.abs(solids.extract-sum.extract*p.extractKM/100)>0.0001||
    Math.abs(solids.carrier-sum.carrier*(p.carrierKM??0)/100)>0.0001)
  return fail('Satırların kuru madde toplamı kurutma planıyla uyuşmuyor.');
 const factor=batch/100,extract=solids.extract*factor,carrierDry=solids.carrier*factor,dry=extract+carrierDry;
 if(!Number.isFinite(p.moisture)||p.moisture<0||p.moisture>=100)return fail('Hedef nem geçersiz.');
 const theoretical=dry/(1-p.moisture/100);
 if(!Number.isFinite(theoretical)||!Number.isFinite(dry)||dry<=0||theoretical-batch>1e-10*batch||
    (p.recovery!=null&&(!Number.isFinite(p.recovery)||p.recovery<0||p.recovery>100)))
  return fail('Hedef nem, geri kazanım veya su dengesi geçersiz.');
 return {ok:true,parts,batch,moisture:p.moisture,extractKg:sum.extract*factor,carrierKg:sum.carrier*factor,addedWater:sum.water*factor,
  dryKg:dry,waterKg:Math.max(0,batch-dry),feedKM:dry*100/batch,carrierDryShare:carrierDry*100/dry,
  theoreticalPowder:theoretical,theoreticalWaterRemoval:Math.max(0,batch-theoretical),
  collectedScenario:p.recovery==null?null:theoretical*p.recovery/100};
}
function powderBalance(extractKg,extractKM,carrierKg,carrierKM,addedWater,moisture,recovery){
 if(carrierKg===0&&carrierKM==null)carrierKM=0;
 if(![extractKg,extractKM,carrierKg,carrierKM,addedWater,moisture,recovery??0].every(Number.isFinite)||extractKg<0||carrierKg<0||addedWater<0||[extractKM,carrierKM,recovery??0].some(x=>x<0||x>100)||moisture<0||moisture>=100)return null;
 const total=extractKg+carrierKg+addedWater,dry=extractKg*extractKM/100+carrierKg*carrierKM/100;if(total<=0||dry<=0)return null;
 const theoretical=dry/(1-moisture/100),collected=theoretical*recovery/100;
 if(![total,dry,theoretical].every(n=>Number.isFinite(round(n)))||theoretical>total+1e-8)return null;
 return {feedKg:round(total),dryKg:round(dry),feedKM:round(dry/total*100),waterKg:round(total-dry),theoreticalPowder:round(theoretical),collectedScenario:recovery==null?null:round(collected),uncollectedDry:recovery==null?null:round(dry*(1-recovery/100)),carrierDryShare:round(carrierKg*carrierKM/100/dry*100),theoreticalWaterRemoval:round(total-theoretical)};
}
function makeDryPlan(c,j,exKg=30,sourceKM=c.concentrateKM||30,recovery=80){
 const isProtein=c.route==='protein',oil=c.route==='oil';
 if(oil)return null; // solvent/oil extracts must first have a validated encapsulation feed.
 const target=isProtein?[15,18,20][j]:[20,25,22][j],carrierKM=95,carrierNames=['Maltodekstrin DE 10–15','Gam arabik','Maltodekstrin + gam arabik ön karışımı'];
 const carrierKg=round((target-exKg*sourceKM/100)/(carrierKM/100)),waterKg=round(100-exKg-carrierKg);if(carrierKg<0||waterKg<0)return null;
 const calc=powderBalance(exKg,sourceKM,carrierKg,carrierKM,waterKg,4,recovery);
 return {extractKg:exKg,extractKM:sourceKM,carrierKg,carrierKM,carrier:carrierNames[j],addedWater:waterKg,moisture:4,recovery,...calc,
  inlet:isProtein?'120–140°C':'145–165°C',outlet:isProtein?'55–65°C':'65–80°C',note:'100 kg referansta hedef nem %4 varsayılmıştır. '+(recovery==null?'Geri kazanım ölçülmedi.':'Kuru madde geri kazanımı %'+recovery+' senaryodur.')+' Hedef besleme KM, viskozite ve renk retansiyonu ile deneysel ayarlanır; hava ve ürün sıcaklığı ayrı.'};
}
const extendedSources=[
 {id:'K10',type:'literature',title:'Green Solvents for Extraction of Natural Food Colorants from Plants: Selectivity and Stability Issues (2024)',url:'https://doi.org/10.3390/foods13040605',liveStatus:'reference',excerpt:'Polar ve lipofilik pigmentlerin çözücü seçimi farklıdır; kaynak, pigment ve stabiliteye göre yöntem taranır. Bu katalogdaki rakamlar doğrulanmış optimum değildir.'},
 {id:'K11',type:'literature',title:'Impact of extraction and processing conditions on betalains (2017)',url:'https://doi.org/10.1016/j.foodres.2016.08.034',liveStatus:'reference',excerpt:'Betalainlerde matris, ekstraksiyon ve stabilite koşulları farklıdır.'},
 {id:'K12',type:'regulatory',title:'FAO/JECFA Caramel Colours, Monographs 11',url:'https://www.fao.org/4/i2358e/i2358e00.pdf',liveStatus:'reference',excerpt:'Dört karamel sınıfının kimliği ve saflık kriterleri; kullanım izni ve kategori ayrıca.'}
];
function columnIntent(t){
 const get=re=>{const m=t.match(re);return m?Number(m[1].replace(',','.')):null};
 if(/reçine|recine|adsorp|elüsyon|resin column/.test(t))return {mode:'resin'};
 if(/asitsiz|(?:sitrik|asit)\s*(?:yok|olmasin|istemiyorum|kullanma)|metanol|izoprop|aseton|hekzan/.test(t))return {mode:'other'};
 if(/alkols[uü]z|etanols[uü]z|(?:alkol|etanol|ethanol)\s*(?:yok|olmasin|istemiyorum|kullanma)|sadece su|yalnizca su/.test(t))return {mode:'water'};
 if(!/kolon|perkol|percolat|packed bed|column extract/.test(t))return null;
 if(/(?:^|\s)(?!1\s*[:/])\d+(?:[.,]\d+)?\s*[:/]\s*\d/.test(t))return {mode:'units'};
 const p={mode:'bed',ratio:get(/(?:^|[^\d.,])1\s*[:/]\s*(\d+(?:[.,]\d+)?)/),target:get(/hedef\s*(?:etanol|alkol|etil alkol)\s*%\s*(\d+(?:[.,]\d+)?)/),stock:get(/(?:alkol|etanol)\s*sto[kğ]u?\s*%\s*(\d+(?:[.,]\d+)?)/),acid:get(/sitrik(?: asit)?\s*(?:sto[kğ]u|çözeltisi)?\s*%\s*(\d+(?:[.,]\d+)?)/)};
 if(/v\s*\/\s*v|hacimce|abv|derece alkol|°\s*(?:alkol|etanol)|kg\s*\/\s*l\b/.test(t)||t.includes('%')&&(!/w\s*\/\s*w|kütlece|ağirlikça|m\/m/.test(t)||t.split('%').length-1!==[p.target,p.stock,p.acid].filter(x=>x!=null).length))p.mode='units';
 return p;
}
function columnMass(raw,r,stock,target,acid,active){
 if(![raw,r,stock,target,acid,active].every(x=>Number.isFinite(x)&&x>0)||r>100||stock>100||acid>100||target>=stock||active>=acid)return null;
 const liquid=raw*r,alcohol=liquid*target/stock,citric=liquid*active/acid,water=liquid-alcohol-citric;
 return water>=0&&Number.isFinite(raw+liquid)?{raw,liquid,alcohol,citric,water,total:raw+liquid,pure:liquid*target/100}:null;
}
function columnNote(i){
 const p=i.column;if(!p)return '';
 if(p.mode==='water')return 'Alkolsüz talep öncelikli. Etanol profili kapalı. Katalog yöntemlerini ayrıca doğrulayın.';
 if(p.mode==='resin')return 'Reçine kolonu algılandı. Reçine tipi, kapasite ve elüsyon verileri gerekir. Bitkisel yatak reçetesi uygulanmaz.';
 if(p.mode==='units')return 'Derişim veya birim belirsiz. Hacim yüzdesini kütle yüzdesi olarak kullanmayın. Örnek yazım “kütlece etanol stoku %95, hedef etanol %40, sitrik asit stoku %10”.';
 if(p.mode==='other')return 'Çözücü kısıtı bu kolon profiline uygun değil. Asit ve solvent seçimini doğrulayın.';
 if(!bedAllowed(i))return 'Bu kaynağa asitli etanol kolonu otomatik uygulanmaz. Varsa katalog seçenekleri farklı ekipman içindir. Antosiyanin için örneğin siyah havuç seçin.';
 return 'Bitkisel sabit yatak varsayımı · 100 kg toplam giriş. Yüzdeler kütlece, hedef derişimler ilave sıvı bazındadır. Belirtilmeyen oranlar örnek pilot değeridir. Stokları ve tesis uygunluğunu doğrulayın.';
}
function bedAllowed(i){return i.column?.mode==='bed'&&catalogue.some(c=>c.id===i.raw&&c.family==='anthocyanin')}
function bedRecipes(i,c){
 const p=i.column,stock=p.stock??95,acid=p.acid??10,target=p.target??40,base=c.basis==='dry'?'Kuru ':'Taze ';
 const guard='Yanıcı solvent. Yalnız yetkili, kapalı, patlayıcı ortam için uygun tesis ve doğrulanmış geri kazanım hattı. Açık ısıtma veya doğrudan sprey kurutma yok.';
 return [0,1,2].flatMap(n=>{
  const ratio=p.ratio??(c.basis==='dry'?[8,10,6]:[4,5,3])[n],x=columnMass(100/(1+ratio),ratio,stock,target,acid,.1);
  if(!x)return [];
  const mode=['Tek geçiş','İki fraksiyon','Devridaim'][n];
  const detail=['Tek geçişte çıkış renk gücünü yatak hacmine göre izle.','Çözücüyü iki eşit kısma ayır. İlk ve son fraksiyonu ayrı analiz et. İkinci kısım ilave solvent değildir.','Aynı sıvıyı yeniden dolaştır. Devridaimi yeni çözücü tüketimine ekleme. Isınma ve renk kaybını izle.'][n];
  const a=round(x.raw),e=round(x.alcohol),s=round(x.citric),w=round(100-a-e-s),ph=i.requested?.ph??c.ph;
  if(Math.min(a,e,s,w)<=0)return [];
  const solvent=e+' kg %'+stock+' etanol stoku + '+s+' kg %'+acid+' sitrik asit çözeltisi + '+w+' kg su';
  const rows=[
   R(base+c.name,a,'Pigment kaynağı',c.pigment+' için lot KM ve marker analizi.','Hammadde suyu yataktaki alkol derişimini değiştirir.','Başka lot','Nem, boyut ve gücü eşleştir.','ham','solid'),
   R('Gıda sınıfı denatüre edilmemiş etanol · kütlece %'+stock,e,'Çözücü','İlave sıvıda %'+target+' etanol hedefi.','Seçicilik ve kalıntıyı karşılaştır.','Sulu kontrol','Ayrı reçete ve verim testi.','sıvı','water'),
   R('Sitrik asit sulu stoku · kütlece %'+acid,s,'Asitlik ayarı','İlave sıvıda %0,1 aktif asit örneği.','pH garantisi yok. Titrasyonla doğrula.','Farklı stok','Aktif miktarı ve suyu yeniden hesapla.','sıvı','water'),
   R('RO su',w,'Dengeleyici','Stoklardan gelen suyu hesaba kat.','Çözücü kompozisyonunu dengeler.','Proses suyu','İyon ve mikrobiyoloji kontrolü.','sıvı','water')];
  const evaporation='Önce kapalı solvent geri kazanımı ve kalıntı analizi. Etanol varken Brix ile uç nokta belirleme. Sonra %'+c.concentrateKM+' KM adayını gravimetrik doğrula. Brix için matrise özgü korelasyon gerekir.';
  const steps=[
   S('Hat uygunluğu','Kapalı kolon ve geri kazanım sistemi',guard,'Yangın ve maruziyet riskini yönet.','Yetkili ekipman onayı yoksa dur.'),
   S('Yatak hazırlığı','Elek, filtre ve dağıtıcı','Lot nemi, parçacık dağılımı ve dolu yatak hacmini kaydet.','İnce partikül tıkanma, boşluklar kanallanma yaratabilir.','Yatak bütünlüğü ve basınç farkı sınırı.'),
   S('Çözücü bilançosu','Kapalı tartım sistemi',solvent+' · 100 kg referans. Gerçek parti için ölçekli tabloyu kullan.','Aktif asit ve saf etanolü ayrı izle.','CoA ve kütle bazını doğrula.'),
   S('Asit kontrolü','Uygun elektrot','pH '+ph+' adayını tanımlı yöntemle kontrol et.','Hidroalkolik ortamda görünür pH yönteme bağlıdır.','Titrasyon sonrası toplamı tekrar kapat.'),
   S(mode,'Kolon ve debimetre',detail,'Geri kazanım ve solvent tüketimini karşılaştır.','Debi ve basınç farkı tesis sınırını aşarsa durdur.'),
   S('Fraksiyon kararı','Terazi ve UV-Vis','Her kesitte kg ve aynı metotla marker ölç.','Son fraksiyondaki ek kazanımı ölç.','Renk kaybı, bulanıklık ve posa tutunması.'),
   S('Solvent ayırma','Onaylı kapalı geri kazanım',evaporation,'Solventi sudan ayrı takip et.','Kalıntı geçmeden kurutucuya aktarma.'),
   S('Standardizasyon','QC laboratuvarı','Kalıntı, KM, renk gücü, pH ve mikrobiyolojiyi kaydet.','Son ürünü başlangıç şarjından ayır.','Şartname dışı lotu beklet.')];
  const corrections=['Hat onayı eksikse şarjı başlatma.','Basınç farkı artıyorsa akışı zorlamadan tesisteki güvenli duruş prosedürünü uygula. Yatak dağılımını kontrol et.','Stok gücü farklıysa karışımı ayır, aktif madde ve su dengesini yeniden hesapla.','Hedef dışındaysa elektrot ve metodu kontrol et. Ayrı numunede titrasyonu tekrarla.','Renk erken düşüyorsa kanallanmayı ve debi kaydını incele. Son kesiti ayrı tut.','Seyrek fraksiyonu ana ürüne katmadan maliyet ve renk kazanımını karşılaştır.','Kalıntı doğrulanmadıysa partiyi beklet. Kurutma yapma.','Kütle veya renk bilançosu kapanmazsa numune, posa ve hat kayıplarını araştır.'];
  steps.forEach((x,k)=>x.correction=corrections[k]);
  return [recipe({title:'Kolon · '+c.name+' · '+mode,kind:'extraction_charge',targetPhase:'water',targetForm:'liquid_ws',column:{stock,target,acid,ratio,raw:a,active:.1,ph},reason:detail+' '+['1:'+ratio+' kütle oranı','%'+stock+' etanol stoku','%'+target+' etanol hedefi','%'+acid+' sitrik stok'].map((label,k)=>label+([p.ratio,p.stock,p.target,p.acid][k]==null?' (örnek)':' (talep)')).join(' · '),colorStrategy:c.pigment+' · '+c.name,rows,manufacturingSteps:steps,quality:[Q('Kalıntı etanol','Doğrulanmış GC yöntemi','Hedef pazar ve ürün limitini belgeleyin.'),Q('Marker geri kazanımı','Giriş ve fraksiyonlarda aynı analiz','Kütle bazında karşılaştırın.'),Q('KM ve renk','Gravimetri, UV-Vis ve L*a*b*','Lot standardı, mikrobiyoloji ve stabilite.')],advantages:[['Sade referans','Seyrek son kesiti ayrı tutar','Yeni solvent tüketmeden ikinci temas'][n]],disadvantages:[['Yatakta pigment kalabilir','Ek analiz ve tank gerekir','Pompa ısısı ve oksidasyon riski'][n]],critical:[guard],risks:['Kanal oluşumu, tıkanma, posa ve hat kaybı.'],useConditions:[guard],extractionPlan:{rawBasis:a+' kg '+base+c.name,solvent,ratio:'1:'+ratio+' · hammadde / çözücü (kg/kg)',pH:String(ph)+' · ölçerek doğrula',temperature:'Tesis prosedürü gerekli. Isı kontrolü olmadan başlatma.',time:'Yatak hacmi ve debiden nominal süreyi hesapla. Kesit analizi ile doğrula.',separation:'Kolon çıkışı ve posa ayrı tartılır.',evaporation,massBalance:'Toplam giriş 100 kg. Çıkış ve kalıntı ölçülmeli.'}})];
 });
}

function catalogExtraction(i){
 if(bedAllowed(i))return bedRecipes(i,catalogue.find(x=>x.id===i.raw));
 if(['units','resin','other'].includes(i.column?.mode))return [];
 const c=catalogue.find(x=>x.id===i.raw);if(!c)return [];
 const oil=c.route==='oil',protein=c.route==='protein',acid=c.route==='acid',base=c.basis==='dry';
 return [0,1,2].map(j=>{
  const rawKg=base?(oil?[15,20,10][j]:[10,15,8][j]):[20,25,30][j],acidKg=acid?[1,0.8,1.2][j]:0;
  const enzymeKg=c.id==='black_carrot'&&j===1?.2:0;const solventKg=round(100-rawKg-acidKg-enzymeKg),rawName=(base?'Kuru ':'Taze ')+c.name;
  const method=oil?['Ilık yağ maserasyonu','Daha yoğun yağ maserasyonu','Düşük sıcaklıkta uzun temas'][j]:protein?['Soğuk dondur-çöz ve santrifüj','Soğutmalı mekanik hücre açma','Daha seyreltik soğuk ekstraksiyon + membran'][j]:['Karıştırmalı sulu ekstraksiyon','Yüksek katı yüküyle mekanik pres','Düşük sıcaklıkta uzatılmış sulu temas'][j];
  const temp=Math.max(10,c.temp+(j===2?-10:j===1?5:0)),minutes=c.minutes+(j===2?30:j===1?-10:0),ph=c.ph;
  const rows=[R(rawName,rawKg,'Pigment kaynağı','Yaş/kuru baz açık; '+rawKg+' kg ile solvent yükü ve kütle transferini karşılaştır.','Hedef '+c.pigment+'; gerçek marker içeriği lot analizine bağlı.','Aynı tür farklı hasat/lot','Kimlik, KM, renk gücü ve yabancı madde/kalıntı analizi; farklı tür aynı pigment profili değildir.',base?'kuru hammadde':'yaş hammadde','solid'),oil?oilCarrier(solventKg):water(solventKg)];
  if(acidKg)rows.push(R('Gıda sınıfı sitrik asit %10 sulu stok',acidKg,'pH düzenleyici','Antosiyanin asidik ortamda renklenir; stok miktarı yalnız ilk deneme.','pH ve ekstraksiyon kararlılığı; titre et.','Farklı derişimde gıda sınıfı sitrik stok','Aktif asit eşdeğeri ve titrasyonla yeniden belirle; farkı RO sudan düş.','%10 stok','water'));
  const phStr=oil?'Susuz yağda pH anlamlı değildir':ph+' civarı pilot; gerçek pH ölç, uygun tampon/asit ile küçük titrasyon; kütleyi dengele';
  const evap=oil?'Yağ taşıyıcı buharlaştırılmaz; görünür °Bx uygulanmaz. Konsantre oleoresin/izole pigment hedefi için yetkili tesisin valide solvent/CO₂ prosesi gerekir.':protein?'Soğuk ultrafiltrasyon; ürün ≤35°C pilot; hedef gravimetrik %'+c.concentrateKM+' KM taraması, protein saflığı ve viskozite ile dur; °Bx protein KM değildir.':('Vakum evaporasyon, ürün '+(c.family==='beet'?'35–45':'40–50')+'°C pilot; görünür '+(c.brix===45?'40–45':(c.brix-5)+'–'+c.brix)+' °Bx; ayrı gravimetrik KM hedefi %'+c.concentrateKM+' taraması. Renk kaybı/viskozite artarsa önce dur; Brix ≠ KM.');
  // Independent illustrative calibration; chosen extraction solubles never exceed assumed raw dry mass.
  const rawDry=rawKg*c.rawKM/100,filtrateKg=round((100-rawKg)*.8),assumedDry=round(rawDry*.5),startKM=round(100*assumedDry/filtrateKg);
  const km=oil?null:solidsBalance(filtrateKg,startKM,c.concentrateKM);
  const calc=oil?null:{rawKg,rawKM:c.rawKM,filtrateKg,startKM,targetKM:c.concentrateKM,targetBrix:c.brix,initialBrix:c.brix?round(startKM*.8):null,...km,assumptions:'Senaryo: hammadde KM varsayımı, yaş/kuru baz; filtrata geçen bitkisel KM payı örnek %50, filtrat kütlesi örnek; sitrik stok katısı ihmal edilmiştir. Gerçek filtrat KM, Brix ve kütleyi ölçerek değiştir. Bu pigment verimi değildir.'};
  const process=[
   S('Hammadde kabul ve numune','Terazi, numune alma ve elek','100 kg giriş; '+rawKg+' kg '+(base?'kuru':'yaş')+' kaynak + '+solventKg+' kg '+(oil?'gıda sınıfı yağ':'RO su')+(acidKg?' + '+acidKg+' kg asit stoku':'')+(enzymeKg?' + '+enzymeKg+' kg enzim preparatı':'')+'. Hammadde KM varsayımı %'+c.rawKM+'; ölçümle değiştir.','Hedef '+c.pigment+' ve doğru bazı doğrula; giriş kuru kütlesi solvent tüketimini etkiler.','CoA kimliği, nem, marker ve kontaminantlar; uygunsuz lotu ayır.'),
   S(base?'Eleme ve hücre hazırlığı':'Yıkama, ayıklama ve kesim',base?'Elek, soğutmalı öğütücü':'Sebze yıkama, kesici','Temiz ve uygun parçacık boyu; '+(base?'ince tozun filtreyi tıkamasını önle; toz emişi':'5–10 mm pilot parçalar; yıkama sonrası süzdür')+'.','Yüzey alanı ve çözücü erişimini artır; gereksiz oksidasyonu önle.','Partikül ve yabancı madde; kayda alınmamış kütle ilave etme.'),
   S('Çözücü hazırlama','Ceketli hijyenik tank',solventKg+' kg '+(oil?'yağ':'RO su')+'; '+phStr+'; '+temp+'°C pilot.',oil?'Lipofilik fraksiyonun yağda taşınması; bu yöntem saf katkı izolasyonu değildir.':protein?'Proteini sulu, ılımlı pH ortamında koru.':'Polar pigmenti çözücüye al; iyonik ortam ve pH ton/stabiliteyi etkiler.','Solvent kalitesi, sıcaklık ve pH (sadece sulu sistem) kaydı.'),
   S('Şarj ve ekstraksiyon','Kapalı karıştırıcı / '+(protein&&j===0?'soğuk dondurucu':'mekanik karıştırıcı'),method+'; '+temp+'°C · '+minutes+' dk tarama; '+(protein?'soğuk zincir, ürün <40°C':'düşük hava sürükleme; hız tank/impeller ile pilot belirlenir')+'.','Çözünme ve kütle transferini artır, ısı ve oksidasyon kaybını sınırlamaya çalış.','0/15/30 dk ve bitiş numuneleri: renk, pH, sıcaklık; güç düşerse dur, soğut.'),
   S('Katı/sıvı ayırma','Pres, santrifüj ve uygun filtre','Ön kaba ayırma ardından ince filtrasyon; '+(protein?'soğuk membran ön filtrasyonu':'filtre açıklığını tortu ve verime göre seç')+'; posa/filtrat/kayıp ayrı tart.','Katı yükü, tortu ve bulanıklığı azalt; pigmentin filtreye adsorpsiyonunu kontrol et.','Filtrat gücü, posa gücü, kütle kapanışı; filtreyi gerekirse değiştir.'),
   S('Konsantrasyon ve uç nokta',oil?'Kapalı tank, filtre':protein?'Ultrafiltrasyon / soğuk tank':'Vakum evaporatör',evap,'Su uzaklaştırmayı pigment geri kazanımından ayrı değerlendir; gereksiz ısı ve maliyeti sınırlamak.','KM, Brix (uygunsa), ürün sıcaklığı, renk gücü, köpük, viskozite; analitik trend kötüleşirse işlem durdur.'),
   S('Güç standardizasyonu ve kalite','UV-Vis / HPLC, terazi, pH/KM ölçümü','Numuneyi soğut; standart seyreltme, blank ve aynı ölçüm koşuluyla gücü karşılaştır. Gerekirse aynı grade taşıyıcı ile yeniden dengeli reçete kur.','Sıvı konsantre ile marker/aktif değerini ve nihai kullanım dozunu ayır.','Ölçülen kütle, marker ve kuru madde, etikete uygunluk; mikrobiyolojik güvenlik validasyonu.'),
   S('Son ürün ve ambalaj','Hijyenik dolum veya ayrı kurutma hattı',oil?'Kapalı opak ambalaj; yağlı maceratın filtrasyonu. Toza çevirmek için ön emülsiyon ayrı tasarlanır.':'Sıvı konsantreyi ışık/oksijenden koru; istenirse aşağıdaki ayrı sprey besleme senaryosuna geç.','Konsantreyi formu bozmadan koru; kurutucuda taşıyıcı eklemek ayrı üretim basamağıdır.','Gerçek raf ömrü, proses güvenliği ve paket sızdırmazlığı valide edilmeden satış yok.')
  ];
  if(enzymeKg){rows.push(R('Gıda sınıfı pektinaz preparatı',.2,'Hücre duvarı enzimi','Pektinli kökte filtrasyon ve geri kazanımı incelemek için aktiviteye bağlı pilot.','Posa yapısı ve filtrat verimi; aktiviteye bağlı.','Enzimsiz mekanik pres','Enzim aktivitesi/TDS ile koşulları doğrula; enzimsiz kontrolde farkı su ile dengele.','enzim preparatı','water'));process[3].settings+=' Pektinaz 0,2 kg yalnız aktiviteye göre tarama; TDS pH/sıcaklık ve inaktivasyon şartları öncelikli.';}
  const solventActual=rows[1].pct;
  return recipe({title:method+' · '+c.name,kind:'extraction_charge',targetPhase:oil?'oil':'water',targetForm:oil?'liquid_os':'liquid_ws',reason:'Hedef '+c.pigment+'; '+(oil?'yağ maceratı pilotu, izole pigment değil':j===0?'temel kontrol':j===1?'daha yüksek katı yükünü ve ayırmayı değerlendir':'daha düşük ısının renk retansiyonuna etkisini karşılaştır')+'.',colorStrategy:c.pigment+' · '+c.name,rows,manufacturingSteps:process,quality:[Q('Hammadde KM ve marker','Gravimetrik kuru madde; '+(protein?'fikosiyanin A620 ve saflık oranı':'UV-Vis veya HPLC uygun yöntem'),'Gerçek değerler; varsayım yerine ölçüm'),Q('Giriş/çıkış dengesi','Terazi, filtrat ve posa; marker konsantrasyonu','Kapanış ve marker geri kazanımı ayrı, ölçümle'),Q('Konsantre','Renk gücü, '+(oil?'peroksit ve yağ çözünürlüğü':'pH, KM, Brix uygunsa, viskozite'), 'Pilot uç nokta ve renk kaybı karşılaştır'),Q('Güvenlik ve stabilite','Mikrobiyal risk, ışık/ısı, kontaminant, CoA','Gıda sınıfı kalite kriteri ve validasyon')],advantages:[j===0?'Referans yöntem; kolay kıyas':j===1?'Daha yoğun şarj; daha az sıvı tüketimi olasılığı':'Daha düşük ısı yükü; renk korunması olasılığı'],disadvantages:[oil?'Saflaştırılmış pigment veya oleoresin değildir; yağla seyrelir.':'Ekipman, solvent tüketimi, gerçek filtre verimi ve pigment retansiyonu ölçülmeli.'],useConditions:['Gerçek hammadde lotu, pilot ekipman ve yetkili kalite prosedürü; '+phStr],critical:[oil?'Üretim alanında yanıcı solvent veya süperkritik CO₂ işlemi özel tesis/proses ister.':'KM ve görünür Brix ayrı ölçülür; solvent/marker kütleleri karıştırılmaz.'],extractionPlan:{rawBasis:rawKg+' kg '+(base?'kuru':'yaş')+' '+c.name+'; %'+c.rawKM+' KM senaryo',solvent:solventActual+' kg '+(oil?'gıda sınıfı yağ':'RO su')+(acidKg?' + '+acidKg+' kg %10 sitrik stok':'')+(c.id==='black_carrot'&&j===1?' + 0,2 kg enzim':''),ratio:round((100-rawKg)/rawKg)+' kg ilave faz / kg '+(base?'kuru':'yaş')+' hammadde',pH:phStr,temperature:temp+'°C pilot',time:minutes+' dk tarama',separation:'Ön ayırma → filtrasyon → uygun santrifüj/membran; tüm akımları tart',evaporation:evap,massBalance:calc?'Aşağıdaki düzenlenebilir KM ve Brix senaryosu; pigment verimi değildir.':'Yağ/posa/filtrat kütlesi ve marker analizi; Brix ve sulu kurutma hesabı uygulanmaz.'},extractionCalc:calc,powderPlan:oil?null:makeDryPlan(c,j)});
 });
}
function sprayCatalogue(i){
 const c=catFor(i)||(i.color==='brown'?{name:caramelFor(i).name,pigment:'Belgeli karamel sınıfı',route:'water',concentrateKM:40}:((i.color==='purple'||i.color==='red')?catalogue[0]:null));
 if(!c)return [];if(c.route==='oil')return oilSpray(c);
 return [0,1,2].map(j=>{
  const p=makeDryPlan(c,j,30,c.concentrateKM||30,null);if(!p)return null;
  const rows=[R(c.name+' '+c.pigment+' sulu konsantresi',p.extractKg,'Ana pigment','Varsayılan %'+p.extractKM+' KM konsantre ile beslemede pigment kuru kütlesini planla.','Renk; ekstrakt gücü ve kuru madde birbirinden farklıdır.','Aynı pigmentin sulu konsantresi','Lot KM/marker değişirse taşıyıcı ve su kütlesini yeniden hesapla.','sulu konsantre','water'),R(p.carrier,p.carrierKg,'Kurutma taşıyıcısı','Hedef %'+p.feedKM+' yaş besleme KM için hesaplanan tartım; cam geçişi ve yapışmayı değerlendir.','Toz akışı ve kapsülleme; renk gücü seyrelir.','Diğer gıda sınıfı kurutma taşıyıcısı','KM, Tg, viskozite, rehidrasyon, maliyet ve kategori kontrolü.','kuru toz','solid'),water(p.addedWater)];
  const steps=[S('Konsantre kabul','Terazi, gravimetrik KM, UV-Vis','Besleme tablosundaki konsantreyi kullan. %'+p.extractKM+' KM yalnız senaryo. Ölçülen Brix ayrı kaydet.','Gerçek kurutulabilir katı miktarı ve renk gücünü ayır.','Gerçek KM ile hesabı yenile; çözünürlük ve kontaminant kontrolü. '),S('Taşıyıcı hidrasyonu','Ceketli tank, karıştırıcı','Tablodaki suyun bir kısmına '+p.carrier+' girdisini tartım planına göre yavaş ekle; 20–40°C ve tedarikçi hidrasyon süresi, ısı hassas pigmenti ayrı tut.','Taşıyıcı topaklarını önle; viskozite ve film oluşturmayı ayarla.','Tam hidratasyon, köpük/tortu ve gerçek katı kontrolü.'),S('Pigment beslemesi','Kapalı tank, düşük kesme','Konsantreyi soğutulmuş taşıyıcıya yavaş ver; 10–20 dk pilot; kalan suyla seçilen giriş kütlesine tamamla.','Pigment ısı kaybını azalt ve denemeleri aynı bazda karşılaştır.','pH, KM, viskozite, renk gücü; uygun olmayan viskozitede su/KM dengesiyle tekrar tasarla.'),S('Ön filtrasyon ve homojen besleme','Filtre, besleme tankı ve pompa','Nozul açıklığına uygun filtre; hava almayan kontrollü karıştırma, debi ve damlacık boyutunu ekipman verisine göre ayarla.','Nozul tıkanması ve değişken damlacıkları azalt.','Basınç, debi, besleme sıcaklığı, tortu; anormal basınçta güvenli durdur.'),S('Sprey kurutma','Pilot sprey kurutucu','Giriş '+p.inlet+' · çıkış '+p.outlet+' başlangıç taraması; ekipman nozul/atomizasyon kapasitesi ve çıkış sıcaklığına göre besleme hızını düzenle.','Isı, yapışma ve nemin dengesini bul; hava sıcaklığı ürün sıcaklığı değildir.','Ürün sıcaklığı, duvar yapışması, renk kaybı, gerçek toz nemi; kötü trendde ayarı düşür/durdur.'),S('Siklon ve toplama','Siklon / filtre / kuru toplama','Kurutucu güvenli işletme prosedürü; toplama kütlesini tart, toz emişi ve patlayıcı toz riskini tesis planıyla yönet.','Kuru madde kapanışı, kayıp ve renk retansiyonunu ayrı hesapla.','Ölçülen toz, nem, aw, renk gücü, duvar birikimi.'),S('Soğutma ve paketleme','Kuru ortam, opak nem bariyerli ambalaj','Tozu ortam nemine maruz bırakmadan soğut; ambalaj ve sızdırmazlığı kontrol.','Topaklanma, ışık ve oksidasyon kaybını azalt.','Nem/aw, akış, rehidrasyon, stabilite ve mikrobiyolojik validasyon.')];
  return recipe({title:c.name+' sprey beslemesi · '+p.carrier,kind:'spray_feed',targetPhase:'powder',targetForm:'powder_sd',reason:'Farklı taşıyıcı ve besleme KM; 100 kg yaş giriş, toz çıkışı değil.',colorStrategy:c.pigment,rows,manufacturingSteps:steps,quality:[Q('Besleme','Gravimetrik KM, viskozite, pH, tane boyu','Hedef KM '+p.feedKM+'% taraması; nozul ve ekipman şartı'),Q('Toz','Nem, aw, akış ve yığın yoğunluğu','%4 nem hesap senaryosu; gerçek ürün spesifikasyonu ayrıca'),Q('Renk retansiyonu','Aynı analitik metot ve kuru baz düzeltmesi','Ölçülen retansiyon ve kuru madde geri kazanımı'),Q('Güvenlik','Toz güvenliği, mikrobiyoloji ve ambalaj','Tesis validasyonu')],advantages:['Kurutma taşıyıcısı ve katı oranı karşılaştırması'],disadvantages:['Seyrelme, ısı kaybı, viskozite ve yapışma'],useConditions:['Ticari ekstrakt CoA, kurutucu kapasitesi, güvenlik ve kalite planı'],critical:['KM senaryosu ölçüm değildir; Brix yalnız optik referans.'],powderPlan:p});
 }).filter(Boolean);
}
function oilSpray(c){
 return ['OSA nişastası','Gam arabik','OSA nişastası + gam arabik ön karışımı'].map((carrier,j)=>{
 const pigmentKg=[5,5,5][j],oilKg=[5,5,5][j],carrierKg=[20,25,22][j],waterKg=100-pigmentKg-oilKg-carrierKg;
 const pig=R(c.name+' '+c.pigment+' belgeli yağ uyumlu preparat',pigmentKg,'Pigment yağı','Ticari yağ uyumlu konsantre ile kapsülleme pilotu.','Renk gücü tedarikçi formuna bağlı.','Aynı pigmentin belgeli yağ konsantresi','Aktif ve gerçek kuru maddeyi ölç, aynı doz kabul etme.','oil-soluble','oil');
 const em=R(carrier,carrierKg,'O/W arayüz ve kurutma taşıyıcısı','Yağ/su damlacıklarını korur, kurutma duvar materyali oluşturur.','Kapsülleme ve suya dispersiyon; gerçek moleküler çözünürlük değil.','Belgelendirilmiş diğer O/W duvar materyali','Hidrasyon, arayüz stabilitesi, viskozite, kategori ve kuru madde yeniden hesaplanmalı.','kuru toz','water');
 const p={extractKg:pigmentKg+oilKg,extractKM:100,carrierKg,carrierKM:95,carrier,addedWater:waterKg,moisture:4,recovery:null,...powderBalance(pigmentKg+oilKg,100,carrierKg,95,waterKg,4,null),inlet:'145–165°C',outlet:'65–80°C',note:'100 kg O/W yaş besleme; yağ + pigment susuz varsayımıyla su dışı kütle hesabı. Yağlı aktif ve gravimetrik KM aynı değildir; gerçek CoA ölç. %4 nem bir senaryodur. Geri kazanım ölçülmedi.'};
 const steps=[S('Pigment ve taşıyıcı kabul','Terazi, CoA','Pigment, MCT, '+carrier+' ve su için seçili parti tablosunu kullan.','Yağ kütlesi ve gerçek aktif gücü ayrılır.','KM, yağ/su formu, marker ve izin.'),S('Sulu faz hidrasyonu','Ceketli tank','20–40°C; suya taşıyıcı yavaş ver; TDS hidrasyon süresi.','Arayüz filmi ve kurutma duvarı.','Tortu ve viskozite.'),S('Yağ fazı ön karışım','Kapalı tank','25–35°C; MCT içinde pigmenti kontrollü karıştır.','Pigmenti yağ fazına al; ışık ve oksijeni azalt.','Solubilite ve homojenlik.'),S('O/W ön emülsiyon','Rotor-stator','Yağ fazını su fazına yavaş besle, 3–5 dk pilot.','Damlacıkları sulu sürekli faza dağıt.','İletkenlik, faz yönü ve damlacık.'),S('Homojenizasyon ve filtre','Pilot homojenizatör','1–2 geçiş, TDS basıncı; nozul uygunluğu ve besleme viskozitesini ölç.','Damlacık boyu ve atomizasyon.','Ayrışma, yüzey yağ ve basınç.'),S('Sprey kurutma','Pilot kurutucu / siklon',p.inlet+' giriş, '+p.outlet+' çıkış pilot; debi ve atomizasyon ekipmana göre.','Film oluşumu, duvar kaybı ve retansiyon dengesi.','Çıkış sıcaklığı, yapışma, gerçek nem, toz güvenliği.'),S('Soğutma, ambalaj ve analiz','Kuru toplama ve nem bariyerli paket','Toplanan kütleyi tart; ışık ve oksijen kontrolü.','Yağ oksidasyonu, toz topaklaşması ve renk kaybını sınırla.','Nem, aw, yüzey yağı, rehidrasyon, renk, mikrobiyoloji.')];
 return recipe({title:c.pigment+' O/W kapsüllü toz · '+carrier,kind:'spray_feed',targetPhase:'powder',targetForm:'powder_sd',reason:'Yağ uyumlu pigment ayrı O/W emülsifiye besleme ile kurutulur; gerçek su çözünürlüğü değil.',colorStrategy:c.pigment,rows:[pig,oilCarrier(oilKg),em,water(waterKg)],manufacturingSteps:steps,quality:[Q('Besleme','KM, viskozite, damlacık','Ölçülen besleme ve O/W faz doğrulaması'),Q('Toz','Nem, aw, yüzey yağ ve rehidrasyon','Pilot ve gerçek spesifikasyon kıyas'),Q('Renk ve oksidasyon','UV-Vis ve uygun yağ analizi','Retansiyon ve stabilite'),Q('Güvenlik','Toz sistemi, mikrobiyoloji','Tesis validasyonu')],advantages:['Yağ rengini toz preparata dönüştürür; taşıyıcı karşılaştırması'],disadvantages:['Güç seyrelmesi, yüzey yağı, oksidasyon ve yapışma; berraklık garanti değil'],useConditions:['Belgeli yağ konsantresi, O/W arayüz ve ekipman uygunluğu'],critical:['Yağ maceratından doğrudan spray besleme yapılmaz; önce pigment/yağ içeriğini analiz et.'],powderPlan:p});
 });
}
function caramelFeed(i){
 const c=caramelFor(i),a=c.id==='150a',sulf=['150b','150d'].includes(c.id),amm=['150c','150d'].includes(c.id);
 const control=[amm?'4-MEI':'',c.id==='150c'?'THI':'',sulf?'kalıntı SO₂':'','renk şiddeti ve saflık'].filter(Boolean).join(', ');
 const route=({ '150a':'Yardımcısız nötr sakkaroz serisini kontrol olarak kullan. Quintas çalışmasındaki %16,32 su ve 100–160 °C izotermal aralık model deneyidir. Bu aralığı kazan ayarı olarak kullanma.',
 '150b':'Sülfit kaynağı olarak gıda tipi sodyum sülfit seçeneğini incele. Amonyum ekleme. SO₂ maruziyeti ve kalıntı kontrolünü doğrula.',
 '150c':'Gıda tipi amonyum karbonat veya amonyum hidroksiti ayrı pilotlarda azot kaynağı olarak değerlendir. Sülfit kullanma. NH₃ kontrolü ile THI ve 4-MEI analizini birlikte planla.',
 '150d':'Amonyum bisülfit iki kaynağı birlikte sağlar. Alternatif olarak izinli amonyum ve sülfit kaynaklarını ayrı değerlendir. Asit dayanımını ve 4-MEI ile SO₂ kalıntısını doğrula.'})[c.id];
 return [0,1,2].map(j=>{
  const solids=a&&j===0?83.68:70;
  const syrup=80;
  const charge=j===1?Math.round(solids/syrup*100000)/1000:solids;
  const name=['Sakkaroz','Glikoz şurubu · %'+syrup+' KM varsayımı','Susuz dekstroz'][j];
  const why=['Saflık ve renk başlangıcı izlenebilir','Pompa ile besleme kolaylığı. DE değeri reaksiyonu etkiler','İndirgen şeker davranışını tek başına karşılaştır'][j];
  const base=recipe({title:c.name+' · '+name,kind:'colorant_preparation',targetPhase:'water',targetForm:'liquid_ws',
   reason:why+'. '+c.identity+'. '+route,colorStrategy:'Kuru madde farkını normalize ederek renk gelişimi, koku ve akışı karşılaştır.',
   rows:[R(name,charge,'Karbonhidrat',why,'Isıyla renk öncülü',j?'Sakkaroz':'Dekstroz','Eşit kuru maddeye getirip ısı profilini yeniden belirle',j===1?'şurup':'kuru','water'),water(+(100-charge).toFixed(3))],
   manufacturingSteps:[
    S('Beslemeyi hesapla','Terazi ve kuru madde tayini','Hedef %'+solids+' KM. Girdi kg = hedef kuru kg / ölçülen KM kesri. Kalanı suyla tamamla.','Farklı şekerleri eşit KM ile karşılaştır','Şurup KM hedeften düşükse bu hesapla su ekleme. Yeniden tasarla.'),
    S('Beslemeyi hazırla','Ceketli karıştırıcı','Su ve karbonhidratı kademeli karıştır. Kristal kalmadığını ve pompa akışını kontrol et.','Yerel yanmayı sınırla','Başlangıç pH, KM, viskozite ve lotu kaydet.'),
    S('Sınıf ve ekipman kontrolü','Uygun reaktör, gaz kontrolü ve emniyet sistemi',route,'Sınıf kimliği ve maruziyet kontrolü',a?'Sülfit ve amonyum girişini dışla.':'Yardımcı saflığı, miktarı, besleme sırası ve gaz tahliyesi tesisçe doğrulanmadan ısıtmaya geçme.'),
    S('Renk gelişimini izle','Sıcaklık, basınç ve tork kayıtlı reaktör','Doğrulanmış ısı programında süre ve ürün sıcaklığını kaydet. Güvenli örnekleme ile soğutulmuş numuneleri eşit kuru bazda karşılaştır.','Sabit süre farklı şekerlerde eşit renk sağlamaz','Hedef absorbans ve ton aralığında onaylı soğutmaya geç. Köpürme, basınç veya tork sapmasında tesis durdurma prosedürünü uygula.'),
    S('Soğut ve standardize et','Isı değiştirici ve filtre','Sıcak konsantreye doğrudan su verme. Güvenli sıcaklığa indikten sonra kuru madde ve renk gücünü ölç, kontrollü seyreltme denemesi yap, filtrele ve tart.','Isıl sürüklenme ve sıçrama riskini düşür','Besleme + yardımcı + son su − buhar − kayıplar = net çıkış. Uygunsuz saflığı seyrelterek düzeltme.')],
   quality:[Q('Ton ve güç','Aynı seyreltme ve yol uzunluğunda A610, A510 ve L*a*b*','Lot standardı ve müşteri hedefi'),Q('Sınıf doğrulama','Yetkili laboratuvar · '+control,'Güncel pazar spesifikasyonları sağlanana kadar karantinada tut'),Q('Uygulama','Gerçek matriste pH, ısı ve bekletme sonrası flok, tortu ve renk','Referansla karşılaştır')],
   advantages:[why],disadvantages:[['Çözünme ve kristal kontrolü gerekir','DE, KM ve viskozite lota bağlı','Hızlı koyulaşma ve acılaşma riski'][j]],critical:[route,control],useConditions:['100 kg besleme karşılaştırması. Reaktör doğrulaması olmadan ölçekleme yapma.']});
  return {...base,basis:'100 kg karbonhidrat beslemesi · net çıkış ölçülür',feedOnly:true};
 });
}
function caramelRecipes(i){
 const c=caramelFor(i);if(i.phase==='oil_solution'||i.phase==='oil_continuous')return [];
 return [0,1,2].map(j=>{const mass=[70,85,95][j],glycerol=[0,0,2][j];
 const caramel=R(c.name+' sıvı ticari preparatı',mass,'Ana renk','Sınıfı koruyarak farklı konsantrasyon ve akış taraması; gerçek kuru madde/güç CoA ile.','Kahverengi ton ve sınıfa özgü kolloidal davranış.','Aynı '+c.name+' farklı belgeli lot','Başka sınıf otomatik ikame değildir; renk gücü, yük, çökelme, saflık ve mevzuat kontrolü.','sulu konsantre','water');
 return recipe({title:c.name+' · '+['standart akış','yüksek güç','yüksek konsantrasyon'][j],kind:'colorant_preparation',targetPhase:'water',targetForm:'liquid_ws',reason:c.identity+'. Bu 100 kg standardizasyon reçetesi, şekerden karamel sentezi değildir.',colorStrategy:c.note,rows:[caramel,...(glycerol?[glycer(glycerol)]:[]),water(100-mass-glycerol)],manufacturingSteps:[S('Sınıf ve lot doğrulaması','CoA, terazi',c.identity+'; '+mass+' kg aynı sınıf ticari preparat.','Sınıf değişimi yük ve saflık davranışını değiştirir.','JECFA/AB spesifikasyonu, E150 sınıfı, renk gücü ve KM kaydı.'),...waterSteps.slice(1,4),S('Karamel güç ve faz kontrolü','UV-Vis, pH/KM, stabilite','Aynı yöntem ve kuru bazda renk gücü; kullanım matrisiyle flok ve tortu kontrolü.','Konsantrasyon ve renk yoğunluğunu ayır.','pH, E1%, sınıf spesifikasyonu ve stabilite.'),waterSteps[4]],quality:[...waterQC,Q('Karamel sınıfı ve saflık','JECFA/AB sınıf yöntemleri; sınıfa göre sülfit, 4-MEI, THI ve diğer kriterler','Güncel sınıf ve gıda kategorisine göre CoA doğrulaması')],applicationDose:dose(c.name,'Kahverengi hedefli sulu matris',.02,.1,.2,'Belgeli ticari güç, sınıf ve kategori bağımlı pilot taraması.'),advantages:['Aynı sınıf korunur; farklı akış ve yoğunluk'],disadvantages:['Sınıf, gerçek renk gücü ve kolloidal uyum ölçülmeden eşdeğer kabul edilmez.'],useConditions:[c.note],critical:['Şekerden E150a–d üretimi basınç/reaktör, gıda sınıfı reaktan, kontrollü reaksiyon ve spesifikasyon validasyonu gerektirir. Bu standardizasyon reçetesini reaktör sentezi olarak kullanma.']});
 });
}
// Complete existing two-variant families with a third independently balanced
// midpoint trial; same-family strength/ratio comparison, not fictional new technology.
function thirdTrial(recipes){
 if(recipes.length!==2)return recipes;
 const [a,b]=recipes;
 if(a.kind!==b.kind||a.targetPhase!==b.targetPhase||!a.rows?.length)return recipes;
 const combined=new Map();
 for(const [f,w] of [[a,.5],[b,.5]])for(const r of f.rows){const key=r.name+'|'+r.form+'|'+r.phase;const old=combined.get(key);combined.set(key,{...r,pct:round((old?.pct||0)+r.pct*w)})}
 const rows=[...combined.values()].map(r=>({...r,why:r.why+' Bu orta nokta pilotunda '+r.pct+' kg/100 kg ile iki referans seçeneğin düzeyleri arasında deneme.'}));
 if(rows.length>16)return recipes;
 // Only mixing/standardization variants sharing a compatible technology.
 const c=recipe({...a,applicationDose:null,title:'Orta nokta / paçal karşılaştırması · '+a.title,reason:'İki uyumlu referans sistemin 50:50 giriş-bazlı orta noktası; yeni yöntem iddiası değil.',rows,manufacturingSteps:a.manufacturingSteps.map(x=>({...x,settings:x.settings+' Tartımlar seçili orta nokta reçetesinden, ekleme sırası her faza göre uygulanır.'})),advantages:['Ara güç/kompozisyon ve üretim davranışı karşılaştırması'],disadvantages:['Yeni kombinasyonun uyumu, duyusal özellikleri ve stabilitesi ayrıca doğrulanır.'],colorStrategy:'Orta nokta deney tasarımı: eşit renk gücü, pH veya etki varsayılmaz.'});
 return [...recipes,c];
}
function enrich(f){
 const rows=f.rows.map(r=>({...r,why:(r.why||r.role||'İşlevi pilotta doğrula')+' Tartım: '+r.pct+' kg / 100 kg giriş; oran bir başlangıç denemesi, analitik güç veya mevzuat limiti değildir.',substitutes:(r.substitutes||[]).map(s=>({...s,condition:(s.condition||'Uyumu kontrol et')+' İkameyi önce küçük ayrı denemede karşılaştır; aynı kütle eşit işlev/güç anlamına gelmez. Toplam 100 kg için yalnız uyumlu dengeleme girdisini ayarla.'}))}));
 const steps=f.manufacturingSteps.map((s,index)=>({...s,execution:'Sıra '+(index+1)+' — '+s.settings,correction: s.correction||(/filtr|ayır|santrif/i.test(s.step)?'Tortu veya basınç farkı artarsa durdur; uygun filtreyi kontrol edip kütle ve renk kaybını kaydet.':/ıs|kurut|evapor|konsantr|homojen|emül/i.test(s.step)?'Sıcaklık, akış veya faz hedef dışına çıkarsa beslemeyi durdur/azalt; yeniden ölçüm ve ekipman prosedürüyle devam et.':'Kütle, sıra veya kontrol sonucu saparsa bu adımı durdur; girdileri ve ekipmanı yeniden kontrol et, uygunsuz numuneyi ayrı tut.'),record:'Başlama/bitiş, ekipman, lot, gerçek koşul, ölçüm, sapma ve düzeltici işlem.'}));
 if(!['extraction_charge','spray_feed'].includes(f.kind)){
  const amounts=rows.map(r=>r.name+' '+r.pct+' kg').join('; ');
  steps.unshift({step:'Üretim öncesi reçete, ekipman ve lot hazırlığı',equipment:'Kalibre terazi, temizlenmiş parti ekipmanı ve kayıt formu',settings:'100 kg referans: '+amounts+'. Ölçek farklıysa seçilen tablodaki kg kullanılmalı; form ve lotu onayla.',reason:'Tartım, yanlış form, çapraz bulaşma ve parti karışıklığını önle.',check:'Toplam %100, doğru hammadde/lot, hat temizlik ve alerjen kontrolü.',execution:'Tartılan tüm girdileri parti kartına göre işaretle, fazlara veya kuru/sıvı gruplara ayır.',correction:'Yanlış tartım veya lot tespitinde şarj etme; uygunsuz girdiyi ayır ve reçeteyi yeniden doğrula.',record:'Tartım, lot, operatör, temizlik ve ekipman kontrolü.'});
  steps.push({step:'Parti kapanışı ve numune karşılaştırması',equipment:'Terazi, uygun analitik cihazlar ve saklama numunesi',settings:'Dolum öncesi homojen partiden temsili numune; giriş, net çıkış, numune, filtre/hat kaybı ayrı tart.',reason:'Giriş reçetesi ile üretim çıkışını ayır, gücü doğrula ve sonraki denemeyi planla.',check:'Kütle kapanışı, kalite planındaki testler, referans ve kontrol numunesi; şart dışı parti serbest bırakılmaz.',correction:'Sapmayı kaydet, karantinada tut ve ölçümle revizyon planla.',record:'Net çıkış, kayıp, numune kodu, analiz, sapma ve karar.'});
 }
 return {...f,rows,manufacturingSteps:steps};
}

// User-provided stock labels: values without analytical units are not converted.
const inventory=[
 ['bc12','Black carrot / siyah havuç','Sıvı konsantre','12 (birim/metot teyidi)','water',/black carrot|siyah havuç/],
 ['bc90','Black carrot / siyah havuç','Ekstrakt tozu','90 (birim/metot teyidi)','water',/black carrot|siyah havuç/],
 ['beet5','Red beet / kırmızı pancar','Sıvı konsantre','5 (birim/metot teyidi)','water',/red beet|pancar|betanin/],
 ['beet6','Red beet / kırmızı pancar','Ekstrakt tozu','6 (birim/metot teyidi)','water',/red beet|pancar|betanin/],
 ['sp18','Spirulina / fikosiyanin','Sıvı ekstrakt','18 (birim/metot teyidi)','water',/spirulina|fikosiyan|phycocyan/],
 ['sp90','Spirulina / fikosiyanin','Ekstrakt tozu','E90 (ticari güç kodu)','water',/spirulina|fikosiyan|phycocyan/],
 ['sp70','Spirulina / fikosiyanin','Ekstrakt tozu','E70 (ticari güç kodu)','water',/spirulina|fikosiyan|phycocyan/],
 ['lut40','Lutein ester','Sıvı ester preparatı','%40 ester; serbest lutein değil','oil',/lutein/],
 ['bcwd20','Beta-karoten CWD','Suda dispers toz','%20 aktif (CoA teyidi)','dispersion',/beta.?karoten|beta.?carotene/],
 ['bos30','Beta-karoten OS','Yağda çözünür preparat','%30 aktif (CoA teyidi)','oil',/beta.?karoten|beta.?carotene/],
 ['saf120','Safflower / aspir','Toz','120 CU','water',/safflower|aspir/],
 ['saf100','Safflower / aspir','Toz','100 CU','water',/safflower|aspir/],
 ['pap100k','Paprika','Oleoresin','100.000 CU','oil',/paprika/],
 ['cur95','Curcumin / kurkumin','Toz pigment','%95 aktif (CoA teyidi)','oil',/curcumin|kurkumin/],
 ['chlorOS','Klorofil / bakır klorofil','Yağ çözünür ticari preparat','Güç ve kesin E kimliği teyidi','oil',/klorofil(?!in)|chlorophyll(?!in)/],
 ['chlorWS','Klorofilin','Sulu ticari preparat','Güç, tuz ve kesin E kimliği teyidi','water',/klorofilin|chlorophyllin/],
 ['rad90','Red radish / kırmızı turp','Ekstrakt tozu','90 (birim/metot teyidi)','water',/red radish|kirmizi turp/],
 ['carA','Karamel E150a','Karamel sınıfı I; form CoA','Güç ve KM teyidi','water',/e?150\s*a\b/],
 ['carC','Karamel E150c','Karamel sınıfı III; form CoA','Güç ve KM teyidi','water',/e?150\s*c\b/],
 ['carD','Karamel E150d','Karamel sınıfı IV; form CoA','Güç ve KM teyidi','water',/e?150\s*d\b/],
].map(([id,name,form,strength,phase,pattern])=>({id,name,form,strength,phase,pattern}));
const auxiliaries=['PGPR','Polysorbate 60/80','Tocobiol 60/80 (ticari bileşim/aktif ve izin teyidi)','Askorbik asit','MPG','Gliserin','MCT','Ayçiçek yağı','OSA starch','Gam arabik (nadir; gerekçeyle)'];
// Suppliers sell water-borne pigment liquids as either extract or concentrate. Strength is
// confirmed per lot, so this wording alone is not a different stock form. Powders stay strict.
const liquidPigment=new Set(['liquid_extract','liquid_concentrate']);
const otherForm=(a,b)=>!!a&&!!b&&a!==b&&!(liquidPigment.has(a)&&liquidPigment.has(b));
function stockCandidates(row){
 const n=lower(row.name),f=lower(row.name+' '+(row.form||''));if(/^(taze|kuru|kurutulmuş|ham)\s/.test(n)&&!/(ekstrakt|preparat|konsantre|pigment)/.test(n))return [];
 const identity=rowMaterial(row);
 const expected=rowPhase(row.name,row.form,row.phase),powder=/toz|powder|\bcwd\b/.test(f),liquid=/konsantre|sivi|liquid|oleoresin/.test(f)&&!powder;
 return inventory.filter(x=>x.pattern.test(n)).map(({pattern,...x})=>({...x,fit:(otherForm(identity,rowMaterial({name:x.form}))||(expected==='oil'&&x.phase!=='oil')||(expected==='dispersion'&&x.phase!=='dispersion')||(expected==='water'&&x.phase==='oil')||(expected==='water'&&x.phase==='dispersion'&&!/dispers|dağil|cwd/.test(f))||(powder&&!/toz/i.test(x.form))||(liquid&&/toz/i.test(x.form)))?'different':'candidate'}));
}
const briefTools=typeof module!=='undefined'&&module.exports?require('./brief'):root.ChemBrief;
function explicitConditions(q){return briefTools.targets(q).known;}
const markets={
 TR:{name:'Türkiye',url:'https://www.tarimorman.gov.tr/Sayfalar/Detay.aspx?TermId=fb841593-eb13-4a7b-90e6-762d1dc46795&TermSetId=2d27772a-6e08-4899-8453-5694a9eb6e6e&TermStoreId=368e785b-af33-487d-a98d-c11d5495130b&UrlSuffix=6053',basis:'TGK Gıda Katkı Maddeleri Yönetmeliği; ulusal kategori ve yasaklar'},
 EU:{name:'AB',url:'https://eur-lex.europa.eu/eli/reg/2008/1333/2026-08-18/eng',basis:'1333/2008, Ek II; 18.08.2026 konsolide metin'},
 US:{name:'ABD',url:'https://www.ecfr.gov/current/title-21/chapter-I/subchapter-A/part-73/subpart-A/section-73.530',basis:'FDA 21 CFR 73.530; spirulina kimliği ve kullanım koşulu'},
 UK:{name:'Birleşik Krallık',url:'https://www.legislation.gov.uk/eur/2008/1333/annex/II/table/34/group/11/2025-02-27?view=plain',basis:'FSA katkı izinleri (GB); Kuzey İrlanda ayrı AB kontrolü'},
 CA:{name:'Kanada',url:'https://www.canada.ca/en/health-canada/services/food-nutrition/food-safety/food-additives/lists-permitted/3-colouring-agents.html',basis:'Health Canada izinli renklendirici listesi, S.5 / C.3 / S.4'},
 AU:{name:'Avustralya / Yeni Zelanda',url:'https://www.legislation.gov.au/F2015L00439/2026-04-30/2026-04-30/text/original/epub/OEBPS/document_1/document_1.html',basis:'FSANZ Schedule 15 kategori 14.1.3; Schedule 16 renk grupları'}
};
const marketCategories={unknown:'Kesin kategori seçilmedi',flavoured_beverage:'Aromalı alkolsüz içecek (su bazlı; standart dışı)',tomato_sauce:'Domates bazlı sos',fat_filling:'Yağlı dolgu / krema',bakery:'Fırıncılık',dairy:'Sütlü ürün',confectionery:'Şekerleme',snack:'Çeşni / atıştırmalık',mayonnaise:'Mayonez',tr_restricted:'TR: baklava / tahin / kaymak / pastırma kaplaması'};
function marketCategory(i){return i?.restricted?'tr_restricted':i?.app==='beverage'?'unknown':marketCategories[i?.app]?i.app:'unknown'}
function marketReview(recipe,market,category){
 const info=markets[market]||markets.TR,cat=marketCategories[category]?category:'unknown';
 const rows=(recipe?.rows||[]).filter(r=>r.pct>0).map(r=>{
  const n=lower(r.name),code=localIdentity(r.name).code,spir=/spirulina|fikosiyan|phycocyan/.test(n),pigment=/pigment|renk|colour|color|karamel|chlorophyll|klorofil|antosiyan|pancar|paprika|lutein|karoten|kurkumin|safflower|aspir/.test(lower(r.role+' '+r.name))||spir;
  const groupII=/^E(?:150[abcd]|163|162|140\([i]+\)|141\([i]+\)|160[ac])$/.test(code);
  let status='pending',note='Bu kategori ve tam katkı kimliği için yerel doğrulanmış hüküm yok. Resmî listeyi, bileşimi, nihai doz ve taşınmayı kontrol et.';
  if(!pigment&&/^(?:(?:ro )?su|water|mct yaği|rafine ayçiçek yaği)$/.test(n)){status='ingredient';note='Genel gıda/taşıyıcı girdisi; katkı renklendirici izni olarak değerlendirilmez. Gıda sınıfı ve kategori koşulu ayrı.'}
  else if(market==='TR'&&cat==='tr_restricted'&&pigment){status='blocked';note='2023 TGK ulusal kısıtları: belirtilen geleneksel kategoriler için katkı/renklendirici yasağı kontrol edilmeli. Satış ve kullanım öne sürülmez.';}
  else if(market==='EU'&&cat==='tomato_sauce'&&groupII){status='blocked';note='Ek II 12.6 grup II genel izin satırı domates bazlı sosları hariç tutar. Bu genel izne dayanma; varsa kimliğe özgü ayrı hüküm doğrulanmalı.';}
  else if(['EU','UK'].includes(market)&&cat==='flavoured_beverage'&&groupII){status='conditional';note='Ek II 14.1.4 grup II genel renk izni adayı (quantum satis); dipnot 74, alt kategori, çikolatalı süt/malt istisnası, spesifikasyon ve teknolojik ihtiyaç kontrolü zorunlu. UK: GB; NI için AB kontrolü.';}
  else if(market==='US'&&cat==='flavoured_beverage'&&spir){status='conditional';note='21 CFR 73.530 kapsamındaki spirulina extract için GMP; tam kimlik, saflık, standart/istisna ve nihai gıdadaki kullanım koşulu doğrulanmalı.';}
  else if(market==='CA'&&cat==='flavoured_beverage'&&spir){status='conditional';note='S.5(f) standart dışı alkolsüz içeceklerde GMP spirulina extract; kimlik ve standart dışı statü doğrulanmalı.';}
  else if(market==='CA'&&cat==='flavoured_beverage'&&/^E150[abcd]$/.test(code)){status='conditional';note='C.3(g) standart dışı gıdalarda caramel GMP; ürün standardı, istisna ve tam bileşim teyidi gereklidir.';}
  else if(market==='CA'&&cat==='flavoured_beverage'&&/sodyum bakir klorofilin|sodium copper chlorophyllin/.test(n)){status='blocked';note='S.4 sodyum bakır klorofilin izinli kategorileri arasında bu içecek eşleşmiyor. İzin varsayma.';}
  else if(market==='AU'&&cat==='flavoured_beverage'&&/^E(?:150[abcd]|163)$/.test(code)){status='conditional';note='Schedule 15 14.1.3 renkler GMP ve Schedule 16 kimlik grubu açısından aday; fiilî içecek kategorisi ve özel şartlar kontrol edilmeli.';}
  if(recipe?.kind==='extraction_charge'&&/^(taze|kuru|kurutulmuş|ham)\s/.test(n)){status='pending';note='Ham şarj girdisi. Nihai ekstraktın seçiciliği, kimliği, solvent kalıntısı ve yasal statüsü ayrı değerlendirilir.';}
  return {name:r.name,code,status,note};
 });
 const scope=rows.some(r=>r.status==='blocked')?'blocked':rows.some(r=>r.status==='pending')?'pending':rows.length?'conditional':'pending';
 return {market:info.name,category:marketCategories[cat],status:scope,rows,source:info.url,basis:info.basis,checked:'2026-12-21',note:'Ön tarama; lisans veya ürün serbest bırakma kararı değildir. GMP/QS sayısal doz garantisi değildir. Taşıyıcı, yardımcı, alerjen, ekstraksiyon solventi ve nihai aktif mg/kg ayrı doğrulanır.'};
}
function purpleScreen(i){return i.app==='beverage'&&i.color==='purple'?[{title:'Spirulina + siyah havuç / kırmızı pancar · koşullu tarama',why:'Mavi fikosiyanin + kırmızı/mor pigment paçalı teorik ton seçeneği; siyah havuç düşük pH’da kırmızılaşır, pancar pembe-kırmızı katkı verir.',tradeoff:'pH 3,2 ve ısı fikosiyanini destabilize edebilir; berraklık ve mor ton garanti değildir. Ana reçete olarak aktarma; yalnız soğuk küçük numunede pigmentsiz kontrol + her pigment tek başına + üç paçal, gerçek pH/NTU/L*a*b*/ısı sonrası karşılaştır. pH’ı renk uğruna güvenlik planı dışına çıkarma.'}]:[];}

// Structured archive template; import is local, formulas and ambiguous totals rejected.
function csvRows(text){
 if(typeof text!=='string'||text.length>2000000)throw Error('Dosya çok büyük.');
 text=text.replace(/^\uFEFF/,'');const first=text.split(/\r?\n/,1)[0];const sep=first.includes(';')?';':first.includes('\t')?'\t':',';
 const rows=[];let row=[],cell='',quote=false;
 for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(quote&&text[i+1]==='"'){cell+='"';i++;}else if(quote||cell==='')quote=!quote;else throw Error('CSV tırnak biçimi geçersiz.');}else if(!quote&&(c===sep||c==='\n')){row.push(cell.replace(/\r$/,''));cell='';if(c==='\n'){rows.push(row);row=[];}}else cell+=c;if(rows.length>5000||row.length>30||cell.length>1000)throw Error('Tablo sınırı aşıldı.');}
 if(quote)throw Error('CSV kapanmamış tırnak.');if(row.length||cell)rows.push([...row,cell.replace(/\r$/,'')]);return rows;
}
function archiveRecipes(rows){
 if(!Array.isArray(rows)||rows.length>5000||rows.length<2)throw Error('Başlık ve veri satırları gerekli.');
 const norm=v=>lower(v).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').trim();
 const head=rows[0].map(norm),r=head.findIndex(x=>['recete','recipe','urun','product'].includes(x)),h=head.findIndex(x=>['hammadde','ingredient','material'].includes(x)),p=head.findIndex(x=>['yuzde','pct','%','percent'].includes(x)),st=head.findIndex(x=>['durum','status'].includes(x));
 if([r,h,p].some(v=>v<0))throw Error('Başlıklar: reçete;hammadde;yüzde;durum. Her girdi ayrı satır.');
 const groups=new Map();
 for(const row of rows.slice(1)){if(row.every(v=>String(v??'').trim()===''))continue;const title=String(row[r]??'').trim(),name=String(row[h]??'').trim(),value=String(row[p]??'').trim().replace(',','.');
  const pct=/^\d+(?:\.\d+)?$/.test(value)?Number(value):NaN;if(!title||!name||title.length>160||name.length>160||!Number.isFinite(pct)||pct<=0||pct>100)throw Error('Eksik/geçersiz girdi veya yüzde: '+title.slice(0,60));
  if(!groups.has(title))groups.set(title,{title,rows:[],declaredVerified:st>=0});const x=groups.get(title);x.rows.push({name,pct});x.declaredVerified=x.declaredVerified&&['dogrulandi','validated','verified'].includes(norm(row[st]));
 }
 if(groups.size>250)throw Error('En fazla 250 reçete.');
 return [...groups.values()].map(x=>({...x,total:Math.round(x.rows.reduce((s,r)=>s+r.pct,0)*1e6)/1e6,validated:false})).map(x=>({...x,balanced:Math.abs(x.total-100)<1e-6}));
}
function archiveMatches(recipes,query,filter='all'){
 const tokens=s=>[...new Set(lower(s).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/black carrot/g,'siyah havuc').replace(/red beet/g,'kirmizi pancar').replace(/phycocyanin|fikosiyanin/g,'spirulina').split(/[^a-z0-9]+/).filter(x=>x.length>2&&!['icin','renk','hedef','parti'].includes(x)))];
 const q=tokens(query);return recipes.filter(x=>filter==='all'||(filter==='validated'?x.validated:!x.validated)).map(x=>({...x,similarity:q.length?q.filter(t=>tokens(x.title+' '+x.rows.map(r=>r.name).join(' ')).includes(t)).length/q.length:0})).filter(x=>!q.length||x.similarity>0).sort((a,b)=>b.similarity-a.similarity);
}

// Keep recipe indices stable for history, transfers and model audit records.
function codeSummary(f){
 const codes=new Set();
 for(const row of f.rows||[]){
  const declared=String(row.name).match(/\bE\s*\d{3,4}[a-d]?(?:\(i+\))?(?!\w)/gi);
  const values=declared||[row.identity?.code&&/^E\d/.test(row.identity.code)?row.identity.code:localIdentity(row.name).code];
  for(const code of values)if(/^E\s*\d{3,4}/i.test(code))codes.add(code.replace(/\s/g,'').replace(/^e/,'E'));
 }
 return codes.size?'E kodlu aday · '+[...codes].join(', '):f.foodCandidate?'E kodsuz aday · bileşim belgesi gerekli':'E durumu belirsiz · ticari bileşimi doğrula';
}
// Use the same decision in the compact and detailed views, including older saved reports.
function reviewBarrier(d){
 const panel=d?.evidence?.specialists,decision=panel?.decision,assessment=panel?.assessment;
 if(decision?.state==='hold'||decision?.holds?.length||assessment?.state==='hold'||d?.status==='hold')
  return 'Teknik duruş var. Duruş gerekçesini ve doğrulama deneyini inceleyin.';
 if(assessment&&assessment.state!=='test'||decision&&(decision.state!=='test'||decision.peer?.incomplete||decision.gaps?.length))
  return 'Uzman incelemesi açık. Pilot seçmeden önce eksik kontrolleri tamamlayın.';
 return '';
}
// Compare final food, mass/mass only. A trial point is never a boundary.
// No inference from the weighing table, a batch mass or an ingredient percentage.
function doseAudit(f,decision,target){
 const panel=panelDose(f,decision);
 if(panel?.state==='blocked'||target==null)return panel;
 const dose=f?.applicationDose;
 const points=[dose?.lowPct,dose?.startPct,dose?.highPct];
 if(!Number.isFinite(target)||target<0||target>100||
    !points.every(n=>Number.isFinite(n)&&n>0&&n<=100)||points[0]>points[1]||points[1]>points[2])
  return {state:'blocked',reason:'Son ürün doz hedefiyle karşılaştırılabilir bir seri gerekli. Preparat ve doz bazını kontrol edin.'};
 if(target<points[0]||target>points[2])
  return {state:'blocked',reason:'Hedef doz '+String(target).replace('.',',')+' % k/k adayın deneme aralığı dışında. Seri değiştirilmedi. Yeni bir deney tasarlayın.'};
 return {...panel,state:panel?'inside':'target',target};
}
function panelDose(f,decision){
 const stop=reason=>({state:'blocked',reason});
 const bad=()=>stop('Son ürün doz sınırı doğrulanamadı. Aşamayı ve % k/k birimini inceleyin.');
 if(!decision||decision.comparisons==null)return null;
 if(!Array.isArray(decision.comparisons))return bad();
 const groups=decision.comparisons.filter(x=>x?.metric==='dosePct');
 if(!groups.length)return null;
 if(groups.length!==1)return bad();
 const g=groups[0];
 if(g.stage!=='application'||g.unit!=='% k/k'||!Array.isArray(g.list)||!g.list.length)return bad();
 let min=0,max=100;
 for(const r of g.list){
  if(r?.kind!=='boundary'||r.stage!==g.stage||r.metric!==g.metric||r.unit!==g.unit||
    !Number.isFinite(r.low)||!Number.isFinite(r.high)||r.low<0||r.low>r.high||r.high>100)return bad();
  min=Math.max(min,r.low);max=Math.min(max,r.high);
 }
 if(min>max)return stop('Son ürün için ortak doz aralığı yok. Sınırları ortalamayın.');
 const number=n=>String(n).replace('.',',');
 const range=(min===max?number(min):number(min)+'–'+number(max))+' % k/k';
 const intro='Son ürün · uzmanların ortak doz aralığı '+range+'. ';
 const dose=f?.applicationDose;
 if(!dose){
  if(['sauce','finished_food','extraction_charge','spray_feed'].includes(f?.kind))return null;
  return stop(intro+'Adayın doz serisi eksik. Ticari formu ve uygulama yöntemini doğrulayın.');
 }
 const points=[dose.lowPct,dose.startPct,dose.highPct];
 if(!points.every(n=>Number.isFinite(n)&&n>0&&n<=100)||points[0]>points[1]||points[1]>points[2])
  return stop(intro+'Düşük, başlangıç ve yüksek dozu aynı bazda yeniden kontrol edin.');
 const outside=points.flatMap((n,i)=>n<min||n>max?[['düşük','başlangıç','yüksek'][i]+' '+number(n)+' % k/k']:[]);
 if(outside.length)return stop(intro+'Aralık dışında kalan noktalar · '+outside.join(' · ')+'. Seri değiştirilmedi. Formu ve doz bazını doğrulayın.');
 return {state:'inside',min,max,range};
}
function rankedOptions(d){
 const i=d.brief.intent||{}, market=d.market||'TR', category=d.marketCategory||marketCategory(i);
 const options=(d.report.formulations||[]).map((f,index)=>({f,index}));
 const routes=i.makeCaramel||d.factory?[]:routeCards(i);
 if(!d.factory&&i.noCode&&greenDesign(i)&&i.phase!=='water_solution'){
  const other={...i,noCode:false};
  const compare=other.emulsion==='w_o'?greenWO(other):other.phase==='water_continuous'?greenOW(other):[...warmGreens(other),...greenWO(other)];
  for(const raw of compare){
   const f=enrich(raw);
   routes.push({note:'E kodsuz hedefi karşılamaz. Sadece karşılaştırma.',f:{...f,rows:f.rows.map(r=>({...r,identity:localIdentity(r.name)})),phaseCheck:phaseAudit(f,i)}});
  }
 }
 const wo=routes.find(r=>r.f.targetPhase==='w_o');
 if(wo&&!i.noCode)for(const trial of greenWO(i).slice(1)){
  const f=enrich(trial);
  routes.push({...wo,f:{...f,rows:f.rows.map(r=>({...r,identity:localIdentity(r.name)})),phaseCheck:phaseAudit(f,{target:'colorant',phase:'oil_continuous'})}});
 }
 for(const route of routes){
  if(violations(route.f,i).length)continue;
  route.f=restrict(route.f,i);
  if(route.f.targetPhase==='w_o'&&options.some(o=>o.index>=0&&o.f.targetPhase==='w_o'&&/spirulina|fikosiyan/i.test(o.f.rows.map(r=>r.name).join(' '))&&/safflower|aspir/i.test(o.f.rows.map(r=>r.name).join(' '))))continue;
  options.push({...route,index:-1-routes.indexOf(route)});
 }
 return options.map(o=>{
  const {f,index,note}=o,why=[],names=lower(f.rows.map(r=>r.name).join(' '));
  const legal=marketReview(f,market,category);
  const issues=[...new Set([...(f.phaseCheck?.issues||[]),...violations(f,i),...inputIssues(f,i)])];
  if(f.kind==='spray_feed'){
   const balance=sprayRecipe(f);
   if(!balance.ok)issues.push(balance.reason);
  }
  if(i.column?.mode==='bed'&&!f.column)issues.push('Kolon profili doğrulanmadı. Bu farklı yöntemi seçmek için katalog moduna geçin.');
  if(!f.balanced||!f.complete)issues.push('Reçete veya kontroller eksik.');
  const doseCheck=doseAudit(f,d.evidence?.specialists?.decision,d.brief?.known?.dosePct??i.requested?.dosePct);
  if(doseCheck?.state==='blocked')issues.push(doseCheck.reason);
  const barrier=reviewBarrier(d);
  if(barrier)issues.push(barrier);
  if(d.audit?.verdict==='reject')issues.push('Model denetimi reddetti.');
  if(d.factory&&f.factoryReview?.verdict!=='pilot')issues.push('OpenAI teknik denetimi tamamlanmadı; yalnız inceleme.');
  if(legal.status==='blocked')issues.push('Pazar veya kategori kısıtı.');
  const required=purpleDrink(i)&&({black_carrot:/siyah havuç|black carrot/,spirulina:/spirulina|fikosiyan/,beet:/pancar|beet/,red_cabbage:/lahana|cabbage/})[i.raw];
  const otherSource=required&&!required.test(names)||purpleDrink(i)&&i.requestBlueBlend&&!/spirulina|fikosiyan|phycocyan/.test(names);
  if(otherSource)why.push('İstenen kaynağı içermez. Yalnız kıyas için.');
  const mismatch=index<0||i.noCode||otherSource;
  if(note)why.push(note);
  const waterRisk=f.targetPhase==='w_o';
  if(waterRisk)why.push('Su toleransı, akış, su aktivitesi ve ayrışma testi gerekli.');
  if(f.targetPhase==='o_w')why.push('Opaklık ve damlacık boyunu doğrula.');
  const trial=reviewTrial(i,f);if(trial.risk)why.push(trial.focus);
  const sensitive=/spirulina|fikosiyan|phycocyan/.test(names)&&(i.requested?.ph<5||i.requested?.temp>=50);
  const unknownMatrix=autoPigment(i)&&i.app==='unknown'&&i.target==='colorant';
  if(unknownMatrix)why.push('Müşteri uygulaması belirtilmedi; faz ve renk performansı varsayımsal.');
  if(sensitive)why.push('Fikosiyanin için pH veya ısı riski yüksek. İşlem öncesi ve sonrası tonu ölç.');
  const stockMismatch=f.rows.some(r=>{const a=stockCandidates(r);return a.length&&!a.some(x=>x.fit==='candidate')});
  if(stockMismatch)why.push('Stok formu uyuşmuyor. Tedarik ve güç teyidi gerekli.');
  const favored=i.pistachio&&/lutein/.test(names)&&!/karoten/.test(names);
  if(favored)why.push('Lutein ile sıcak sarı alt ton kontrollü ayarlanabilir.');
  const requested=i.requestGreenPair&&/spirulina|fikosiyan/.test(names)&&/aspir|safflower/.test(names);
  if(requested)why.push('Talep edilen iki pigment birlikte.');
  const otherPair=i.requestGreenPair&&!requested&&i.target==='colorant';
  if(otherPair)why.push('Talepteki pigment ikilisi yerine farklı pigment kullanır.');
  if(!issues.length&&index>=0&&i.noCode)issues.push('E kodsuz beyan için belge eksik.');
  const blocked=issues.length>0||f.phaseCheck?.ok===false;
  const tier=blocked?4:trial.risk?2:otherPair&&!mismatch?2:mismatch?(i.noCode&&f.foodCandidate?1:f.foodCandidate||f.targetPhase==='o_w'&&i.app==='fat_filling'?3:2):/^Orta nokta/.test(f.title)||unknownMatrix||sensitive||stockMismatch||waterRisk&&!i.emulsion?1:0;
  const status=['Öncelikli pilot','Koşullu pilot','Şart değişirse','Farklı uygulama','Durdur'][tier];
  return {...o,tier,status,trial,doseCheck,selectable:!trial.risk&&!blocked&&!mismatch&&!otherPair,codes:codeSummary(f),market:legal.market+' · '+({pending:'doğrulama gerekli',blocked:'kısıt',conditional:'koşullu'}[legal.status]),
   why:[...issues,...why,f.reason].filter(Boolean).join(' '),
   priority:trial.priority*10+(requested?0:1)*4+(favored?0:1)*2+(f.localSupplement?1:0)};
 }).sort((a,b)=>a.tier-b.tier||(d.factory?((b.f.factoryReview?.score??-1)-(a.f.factoryReview?.score??-1)):0)||a.priority-b.priority);
}

function autoDraft(d,eligible=()=>true){
 const i=d.brief.intent||{};
 if(autoPigment(i)&&i.app==='unknown'&&i.target==='colorant')return null;
 if(d.audit?.verdict==='reject'||d.audit?.verdict==='revise'||i.column&&i.column.mode!=='water'&&!bedAllowed(i))return null;
 const pick=rankedOptions(d).find(x=>x.selectable&&x.tier===0&&x.f.complete&&x.f.balanced&&(!bedAllowed(i)||x.f.column)&&eligible(x.f));
 return pick?.index??null;
}
function columnRun(bed,flow,liquid,density){
 if(![bed,flow,liquid,density].every(x=>x>0&&Number.isFinite(x)))return null;
 return {bv:flow/bed,ebct:60*bed/flow,hours:liquid/density/flow};
}
const api={lower,materialNames,targetForms,targetOf,rowMaterial,requestedInputs,materialContext,materialLabels,materialErrors,materialQuestions,materialStops,materialPlan,applyMaterial,inheritMaterial,previewMaterial,inputIssues,pilotMass,doseAudit,exclusionPrompt,requirements,excludeCodes,excludedLabels,violations,restrict,blockedIngredient,sprayRecipe,reviewBarrier,caramelTask,targetTone,autoPigment,colorCandidates,colorGuidance,purpleDrink,purplePlan,reviewTrial,autoDraft,columnRun,columnNote,bedAllowed,columnMass,rankedOptions,codeSummary,greenDesign,routeCards,pistachioTone,csvRows,archiveRecipes,archiveMatches,inventory,auxiliaries,stockCandidates,explicitConditions,markets,marketCategories,marketCategory,marketReview,purpleScreen,intent,phaseAudit,rowPhase,localReport,sources,catalogue,caramelClasses,brixBalance,solidsBalance,powderBalance,makeDryPlan};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ChemRD=api;
})(globalThis);
