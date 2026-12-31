'use strict';
/* Ticari girdi formunu, hedef preparat formundan ve müşteri matrisinden ayırır.
   Metindeki her form adı tek bir rol alır. Bilinmeyen rol girdi sayılmaz.
   Çıktı yalnız sabit kodlardır. Kullanıcı yazısı saklanmaz veya iletilmez. */
(function(root){
const names=Object.freeze({
 extract_powder:'Ekstrakt tozu',powder:'Standart toz',liquid_concentrate:'Sıvı konsantre',liquid_extract:'Sıvı ekstrakt',
 oleoresin:'Oleoresin',extract:'Ekstrakt · sıvı veya toz belirtilmedi',concentrate:'Konsantre · sıvı veya toz belirtilmedi'
});
const has=id=>typeof id==='string'&&Object.hasOwn(names,id);
const liquids=['liquid_concentrate','liquid_extract','oleoresin'];
const solids=['powder','extract_powder'];
const vague=['extract','concentrate'];
// A general word can be narrowed by a more precise one. Different forms are never merged.
const narrower={extract:['extract_powder','liquid_extract'],concentrate:['liquid_concentrate']};

// Input text is lower case with dotted i only (see rd-engine lower()).
const END='(?![\\p{L}\\d])',START='(?<![\\p{L}\\d])';
const SUFFIX='(?:l[ae]r)?(?:[sy]?[iu])?(?:n?[dt][ae]n|n?[dt][ae]|n[iu]n|n[ae]|n[iu]|y?l[ae]|l[iu]|[ae]|n)?';
const DRIED='(?:sprey|püskürtmeli|dondurarak)\\s+kurutulmuş|liyofilize|(?:spray|freeze)[ -]dried';
const DRY='toz|powdered|powder|kuru|dry|'+DRIED;
const WET='sivi|sulu|likit|liquid|aqueous';
const NOUN='(?<extract>ekstrakt|ekstre|extracts?)|(?<concentrate>konsantre|konsantrat|concentrate[sd]?)|(?<oleoresin>oleore[sz]in)';
const POWDER='toz|powders?|powdered';
const mention=new RegExp(START+'(?:(?:(?<adj>'+DRY+'|'+WET+')\\s+)?(?:'+NOUN+')(?:'+
 '(?:[iu])?\\s+(?<tail>'+POWDER+')(?<s1>'+SUFFIX+')|(?<s2>'+SUFFIX+'))(?:\\s*\\(\\s*(?<note>toz|sivi|powder|liquid)\\s*\\))?|'+
 '(?:standart|standard)?\\s*(?<bare>'+POWDER+')(?<s3>'+SUFFIX+'))'+END,'gu');
const isDry=s=>new RegExp('^(?:'+DRY+')$','u').test(s||'');
const isWet=s=>new RegExp('^(?:'+WET+')$','u').test(s||'');

function identify(g,extra={}){
 const words=[g.adj,g.note,extra.prefix].filter(Boolean);
 const dry=!!g.tail||!!g.bare||words.some(isDry),wet=words.some(isWet)||extra.juice===true&&!dry;
 if(dry&&wet)return 'conflict';
 if(g.oleoresin)return dry?'conflict':'oleoresin';
 if(g.bare)return 'powder';
 if(g.extract)return dry?'extract_powder':wet?'liquid_extract':'extract';
 return dry?'powder':wet?'liquid_concentrate':'concentrate';
}

const NEG=/^\s*(?:değil|degil|yerine|hariç|haric|dişinda|disinda|olmadan|olmasin|olmayan|olmamali|istemiyorum|istemiyoruz|istenmiyor|içermeyen|icermeyen|içermesin|eklemeden|ekleme|kullanma(?:dan|yin|yiniz|yalim|yacağim|yacağiz)?|kullanilmasin|kullanilmayacak|kullanilmadan)(?!\p{L})/u;
const NEG_BEFORE=/(?:^|[^\p{L}])(?:not|no|without|instead of|rather than|excluding|exclude|avoid)\s+(?:an?\s+|the\s+|any\s+|from\s+|using\s+)*$/u;
const SPARE=/^\s*(?:ikame|alternatif|yedek|substitute|as an? (?:alternative|substitute|backup))/u;
const SPARE_BEFORE=/(?:ikame|alternatif|yedek|substitute|alternative|backup)(?:si|i)?\s*(?:olarak|girdi|as|is|:|=)?\s*$/u;
const MEASURE=/^\s*(?:renk gücü|rengi|nemi|nem|tutma|tutuculu|akiş|yoğunlu|partikül|tane|ölçüm|ölçül|ölç|analiz|spesifikasyon|coa|numune|örneğ|absorbans|kalinti|partisi|lotu|moisture|assay|sample|measurement|colou?r strength|particle)/u;
const LINK=/^\s*(?:ile|kullan|suda|suyla|suya|yağda|çöz|dispers|seyrelt|karişt|ekle|içeren|bazli|esasli|girdi|hammadde|for\b|to (?:make|produce|create|prepare)|as (?:the |an? )?(?:input|raw)|with\b|in water|in oil|dissolv)/u;
const LINK_BEFORE=/(?:^|[^\p{L}])(?:from|using|use|with|of)\s+(?:an?\s+|the\s+|our\s+)?$/u;
const TAG_BEFORE=/(?:girdi|girdisi|hammadde|hammaddesi|ham madde|ticari form|input|raw material)(?:\s+formu?)?\s*(?:[:=]|olarak|is)?\s*$/u;
// A powder outside the catalogue that is itself meant to give the colour.
const COLOURS=/^\s*(?:ile|kullanarak|kullanip)\s+(?:\p{L}+\s+){0,2}(?:renk|pigment|boya|colou?r)/u;
const PRODUCT=/^\s+(?:halinde\s+|formunda\s+|bir\s+)?(?:renk|pigment|boya|ürün|karişim|preparat|form|colou?r|product|blend|dye)/u;
const MAKE=/^\s*(?:üret|elde|hazirla|yap|geliştir|tasarla|istiyor|reçete|olsun|olacak|haline|formuna)/u;
const CONVERT=/^\s*(?:dönüş|çevir|kurut|geç)/u;
const POINTER=/(?:^|[^\p{L}])(?:bu|şu|o|ayni|this|that|same|the)\s*$/u;
const JOIN=/(?:veya|ve|ya da|yahut|or|and|\/|,|yerine|değil|degil|not|instead)\s*$/u;
const FILL='(?:\\s+(?:suyu|suyunun|juice|kökü|root|sivi|liquid|sulu|toz|antosiyanin|anthocyanins?|pigmenti?|kirmizisi|betanin|renk|natural|doğal|standart|standard|gida|food|grade|çiçeği|kabuğu|meyvesi|yapraği|yaprağinin|flower|petal|peel|skin|fruit|leaf))';

const matchers=new WeakMap();
function sourceMatchers(catalogue){
 if(!matchers.has(catalogue))matchers.set(catalogue,catalogue.map(c=>({id:c.id,
  before:new RegExp(START+'(?:'+c.pattern.source+')(?:root|in|n|ği)?(?<fill>'+FILL+'{0,3})\\s*$','u')})));
 return matchers.get(catalogue);
}
function boundSource(before,catalogue){
 for(const {id,before:pattern} of sourceMatchers(catalogue)){
  const m=before.match(pattern);
  if(!m)continue;
  const lead=before.slice(0,m.index),prefix=lead.match(new RegExp(START+'(?<word>'+DRY+'|'+WET+')\\s+$','u'));
  return {id,start:prefix?prefix.index:m.index,sourceStart:m.index,prefix:prefix?.groups.word,juice:/suyu|juice/.test(m.groups.fill)};
 }
 return null;
}
const caseOf=s=>/[dt][ae]n$/.test(s)?'from':/l[ae]$/.test(s)?'with':/(?:n[iu]n|^[iu]n)$/.test(s)?'of':/^(?:l[iu])$/.test(s)?'having':
 /^(?:[iu]n)?[ae]$|n[ae]$/.test(s)?'to':/n[iu]$|^yi$/.test(s)?'object':'';

function roleOf({g,suffix,before,lead,after,source,previous}){
 const relation=caseOf(suffix);
 if(NEG.test(after)||NEG_BEFORE.test(lead))return 'excluded';
 if(SPARE.test(after)||SPARE_BEFORE.test(lead))return 'spare';
 const label=TAG_BEFORE.test(lead);
 if(label)return 'input';
 if(relation==='of'||MEASURE.test(after))return 'measured';
 if(!source&&POINTER.test(before))return 'pointer';
 if(relation==='to'&&CONVERT.test(after))return 'product';
 const plain=!!g.bare&&suffix===''&&!/^powder/.test(g.bare);
 const other=!source&&!!g.bare&&/^[iu]/.test(suffix)&&/\p{L}\s*$/u.test(before)&&!JOIN.test(before);
 if(relation==='having'||other)return source?'input':'other';
 const linked=['from','with'].includes(relation)||LINK.test(after)||LINK_BEFORE.test(lead);
 if(linked&&!(plain&&PRODUCT.test(after)))return 'input';
 if(MAKE.test(after))return 'product';
 if(plain)return 'product';
 if(source)return 'input';
 if(previous&&JOIN.test(before)&&!PRODUCT.test(after))return 'input';
 return 'product';
}

const NOUNS='renk|pigment|boya|ürün|preparat|colou?r|product|dye|form';
const NOT_PRODUCT='(?:için|for|toz|powder|powdered|ile|with|içecek|içecekte|beverage|drink|sos|sauce|süt|milk|matris)'+END;
const liquidProduct=new RegExp(START+'(?:sivi|likit|liquid)(?:\\s+(?!'+NOT_PRODUCT+')\\p{L}+){0,3}\\s+(?:'+NOUNS+')','u');
const liquidLabel=/(?:ürün|hedef|preparat|output|target)(?:\s+form\p{L}*)?\s*[:=]\s*(?:sivi|liquid)/u;
const liquidVerb=new RegExp(START+'(?:sivi|liquid)\\s+(?:olarak|halde|halinde|olsun|olacak|üret|hazirla|istiyor|yap)','u');
const powderWord=new RegExp(START+'(?:'+POWDER+')'+SUFFIX+END,'u');
const dryBlend=new RegExp(START+'(?:kuru\\s+(?:renk\\s+)?(?:karişim|harman)|dry\\s+(?:colou?r\\s+)?(?:blend|mix))'+SUFFIX+'(?!\\p{L})(?!\\s+(?:için|içinde|uygulamasi))','u');
const refused=new RegExp(START+'(?:toz|powder|sivi|liquid)'+SUFFIX+'(?:\\s+(?:'+NOUNS+'|karişim)\\p{L}*)?\\s+(?:değil|degil|yerine|hariç|olmadan|olmasin|olmayan|olmamali|istemiyorum|istenmiyor)'+END,'gu');
const refusedEnglish=/(?:^|[^\p{L}])(?:not|no|without|instead of|rather than)\s+(?:an?\s+|the\s+)?(?:powder(?:ed)?|liquid)(?!\p{L})/gu;
// The customer's own dry or liquid food is a matrix, not the preparation we make.
const matrixFood='(?:içecek|çorba|sos|çeşni|kek|puding|tatli|dondurma|yoğurt|süt|gida|krema|beverage|drink|soup|sauce|seasoning|cake|pudding|milk|food)';
const matrix=new RegExp(START+'(?:toz|kuru|sivi)\\s+'+matrixFood+'\\p{L}*(?:\\s+\\p{L}+)?\\s+(?:için|içinde|uygulamasi)|for\\s+(?:an?\\s+|the\\s+)?(?:powdered|dry|liquid)\\s+'+matrixFood,'gu');
const blank=(text,from,to)=>text.slice(0,from)+' '.repeat(to-from)+text.slice(to);
const wipe=(text,pattern)=>text.replace(pattern,m=>' '.repeat(m.length));

function read(text,catalogue){
 let output=text,sourceText=text;
 const inputs=[],excluded=[],dropped=[];
 let previous=false,conflict=false,unlisted=false;
 for(const m of text.matchAll(mention)){
  const g=m.groups,suffix=g.s1??g.s2??g.s3??'',before=text.slice(0,m.index),after=text.slice(m.index+m[0].length);
  const source=boundSource(before,catalogue),lead=source?before.slice(0,source.start):before;
  const form=identify(g,source||{}),role=roleOf({g,suffix,before,lead,after,source,previous});
  if(role==='product')continue;
  output=blank(output,m.index,m.index+m[0].length);
  if(source?.prefix)output=blank(output,source.start,source.sourceStart);
  if(role==='excluded'||role==='spare'){
   if(role==='excluded')excluded.push({raw:source?.id||'',form});
   if(source)dropped.push({raw:source.id,from:source.start,to:m.index+m[0].length});
   previous=true;continue;
  }
  if(role==='other'&&COLOURS.test(after))unlisted=true;
  if(role!=='input')continue;
  previous=true;
  if(form==='conflict'){conflict=true;continue}
  inputs.push({raw:source?.id||'',form});
 }
 // "Instead of A powder, use B powder" must not leave A as the requested source.
 for(const x of dropped)if(inputs.some(i=>i.raw&&i.raw!==x.raw)&&!inputs.some(i=>i.raw===x.raw))sourceText=blank(sourceText,x.from,x.to);
 const replaced=dropped.filter(x=>inputs.some(i=>i.raw&&i.raw!==x.raw)&&!inputs.some(i=>i.raw===x.raw)).map(x=>x.raw);
 const product=wipe(wipe(wipe(output,refused),refusedEnglish),matrix);
 return {inputs,excluded,replaced:[...new Set(replaced)],conflict,unlisted,sourceText,output:product,
  liquid:liquidProduct.test(product)||liquidLabel.test(product)||liquidVerb.test(product),powder:powderWord.test(product)||dryBlend.test(product)};
}

function narrow(ids){
 const set=new Set(ids);
 for(const [general,list] of Object.entries(narrower))if(set.has(general)&&list.some(x=>set.has(x)))set.delete(general);
 return [...set];
}
// Bind every requested form to the selected source. One material, one commercial form.
function resolve(parsed,raw,catalogue){
 const fields={},known=catalogue.some(c=>c.id===raw),byRaw=new Map();
 for(const {raw:id,form} of parsed.inputs){
  const key=id||(known?raw:'');
  byRaw.set(key,[...(byRaw.get(key)||[]),form]);
 }
 const refusedForms=[...new Set(parsed.excluded.filter(x=>has(x.form)&&(!x.raw||x.raw===raw)).map(x=>x.form))];
 for(const [key,list] of byRaw)byRaw.set(key,narrow(list).filter(f=>key!==raw||!refusedForms.includes(f)));
 if(refusedForms.length&&known)fields.refusedForms=refusedForms;
 const own=byRaw.get(raw)||[],unnamed=byRaw.get('')||[];
 const other=[...byRaw].filter(([key,list])=>key&&key!==raw&&list.length);
 if(parsed.conflict||parsed.unlisted&&!known||own.length>1||unnamed.length||other.some(([,list])=>list.length>1)){
  fields.inputUnclear=true;
  if(own.length>1)fields.inputChoices=own;
  else if(unnamed.length===1)fields.inputPending=unnamed[0];
 }else if(own.length===1){
  fields.inputForm=own[0];
 }
 if(!fields.inputUnclear&&other.length)fields.otherInputs=other.map(([id,[form]])=>({raw:id,form}));
 return fields;
}
// Identity of one recipe row. Only its own name and form are read, never substitutes or notes.
function rowForm(name,form){
 const found=[];
 for(const text of [name,form]){
  for(const m of text.matchAll(mention)){
   const juice=/(?:suyu|juice)\s*$/.test(text.slice(0,m.index).replace(new RegExp('(?:'+WET+')\\s*$','u'),''));
   found.push(identify(m.groups,{juice}));
  }
 }
 const words=(name+' '+form).split(/[^\p{L}-]+/u),wet=words.some(isWet),dry=words.some(w=>w==='toz'||/^powder/.test(w));
 const ids=new Set(found);
 if(ids.has('extract')&&(ids.has('powder')||dry)){ids.delete('extract');ids.delete('powder');ids.add('extract_powder')}
 if(ids.has('extract')&&wet){ids.delete('extract');ids.add('liquid_extract')}
 if(ids.has('concentrate')&&wet){ids.delete('concentrate');ids.add('liquid_concentrate')}
 if(ids.has('concentrate')&&(ids.has('powder')||dry)){ids.delete('concentrate');ids.add('powder')}
 if(ids.has('extract_powder'))ids.delete('powder');
 const list=narrow(ids);
 return list.length===1?list[0]:list.length?'conflict':'';
}
const api={names,has,liquids,solids,vague,narrower,read,resolve,rowForm};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.MaterialForm=api;
})(globalThis);
