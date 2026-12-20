'use strict';
const MAX_ROUNDS = 2;
const PIGMENT_RULES = [
  { id:'anthocyanin', aliases:/anthocyanin|antosiyanin|black.?carrot|siyah havu[cç]|mor havu[cç]|red cabbage|k[ıi]rm[ıi]z[ıi] lahana|hibiskus|e163/i, ph:[1.5,4.0], heatMaxC:null, sol:'su', note:'Asidik şeffaf içeceklerde birincil; açillenmiş kaynaklar ısıya daha dayanıklı.' },
  { id:'phycocyanin', aliases:/phycocyanin|fikosiyanin|spirulina/i, ph:[4.5,7.5], heatMaxC:45, sol:'su', note:'Asidik + ısıl işlemli şeffaf üründe uygun değil; soğuk nötr matrisler.' },
  { id:'curcumin', aliases:/curcumin|kurkumin|zerde[cç]al|turmeric|e100/i, ph:[2,7], heatMaxC:null, sol:'yağ', note:'Suda emülsifiye form/polysorbate gerekir; pH>7 kırmızı-kahve; ışıkta solar.' },
  { id:'chlorophyll', aliases:/chlorophyll|klorofil|chlorophyllin|klorofilin|e14[01]/i, ph:[6,9], heatMaxC:null, sol:'yağ', note:'Asidikte feofitinleşme; bakır klorofilin mevzuatı ülke/kategori bazlı doğrulanmalı.' },
  { id:'betalain', aliases:/betalain|betanin|beet|pancar|e162/i, ph:[3,7], heatMaxC:70, sol:'su', note:'Pastörizasyon üstü ısıl bozunma.' },
  { id:'carotenoid', aliases:/carotene|karoten|paprika|lycopene|likopen|annatto|bixin|oleoresin|e160/i, ph:[2,9], heatMaxC:null, sol:'yağ', note:'pH stabil; oksidasyona hassas; su fazı emülsiyon ister.' },
  { id:'safflower', aliases:/safflower|aspir|carthamus/i, ph:[2,8], heatMaxC:null, sol:'su', note:'Suda sarı, ısı/ışık dayanımlı; ABD renk katkısı onayı yok — pazar doğrulaması.' }
];
const EMULSIFIER=/polysorbate|tween|emülg|emulg|lesitin|lecithin|akasya|acacia|gum arabic|osa|quillaja|quilaja/i;
const ruleFor=name=>PIGMENT_RULES.find(r=>r.aliases.test(String(name||'')));
function rowsOf(alt){const rows=alt?.rows??alt?.formula??alt?.ingredients;return Array.isArray(rows)?rows:[];}
function pctOf(r){const v=r?.pct??r?.percent;return typeof v==='number'?v:typeof v==='string'&&v.trim()?Number(v.replace(',','.')):NaN;}
function validateDraft(draft,brief,extraValidate){
  const errors=[],warnings=[];
  const alts=Array.isArray(draft?.alternatives)?draft.alternatives:[];
  if(!alts.length)errors.push({code:'BOS',msg:'Alternatif reçete yok.'});
  if(!draft?.productRecipe)errors.push({code:'RECIPE',msg:'Ana reçete eksik.'});
  for(const a of [...(draft?.productRecipe?[draft.productRecipe]:[]),...alts]){
    const rows=rowsOf(a);
    const sum=rows.reduce((s,r)=>s+pctOf(r),0);
    if(!rows.length||rows.some(r=>!String(r?.name||'').trim()||!Number.isFinite(pctOf(r))||pctOf(r)<=0||pctOf(r)>100))errors.push({code:'ROW',alt:a?.title||a?.id,msg:'Reçete satırları eksik veya geçersiz.'});
    if(rows.length&&Math.abs(100-sum)>1e-6)errors.push({code:'KUTLE',alt:a.title||a.id,msg:`Kütle dengesi %${sum.toFixed(2)} — %100 olmalı.`});
    const hasEmul=rows.some(r=>EMULSIFIER.test(r.name||''));
    for(const r of rows){
      const rule=ruleFor(r.name);if(!rule)continue;
      if(brief.ph!=null&&(brief.ph<rule.ph[0]||brief.ph>rule.ph[1]))errors.push({code:'PH',alt:a.title||a.id,msg:`${r.name} (${rule.id}) pH ${brief.ph} aralık dışı [${rule.ph}]. ${rule.note}`});
      if(brief.temp!=null&&rule.heatMaxC!=null&&brief.temp>rule.heatMaxC)errors.push({code:'ISI',alt:a.title||a.id,msg:`${r.name}: ${brief.temp}°C > ~${rule.heatMaxC}°C ısıl dayanım (motor sezgisi).`});
      if(rule.sol==='yağ'&&brief.phase==='su'&&!hasEmul&&!/emüls|dispers|emuls/i.test(r.name||''))errors.push({code:'FAZ',alt:a.title||a.id,msg:`${r.name} yağda çözünür; su fazında emülgatör/dispersiyon gerekli.`});
    }
  }
  if(typeof extraValidate==='function'){const ex=extraValidate(draft,brief)||{};if(Array.isArray(ex.errors))errors.push(...ex.errors);if(Array.isArray(ex.warnings))warnings.push(...ex.warnings);}
  return {errors,warnings};
}
function adjudicateObjection(o,brief,draft){
  const txt=((o.reason||'')+' '+(o.fix||'')).toLowerCase();
  for(const rule of PIGMENT_RULES){
    if(!rule.aliases.test(txt))continue;
    if(rule.sol==='yağ'&&/(suda\s*çözünür|water.?soluble)/.test(txt))return {reject:true,reason:`Motor kuralı: ${rule.id} yağda çözünür (${rule.note}). Eleştiri bilimsel olarak hatalı.`};
    if(rule.sol==='su'&&/(yağda\s*çözünür|oil.?soluble)/.test(txt))return {reject:true,reason:`Motor kuralı: ${rule.id} suda çözünür. Eleştiri bilimsel olarak hatalı.`};
    const m=txt.match(/ph\s*(\d+(?:[.,]\d+)?)[^.]{0,40}stabil/);
    if(m){const v=parseFloat(m[1].replace(',','.'));if(v<rule.ph[0]||v>rule.ph[1])return {reject:true,reason:`Motor kuralı: ${rule.id} pH ${v}'de stabil değil (${rule.note}).`};}
  }
  if(/polysorbate|emülgatör|emulsifier/.test(txt)&&/(gereksiz|çıkar|kaldır|remove)/.test(txt)){
    const needs=(draft?.alternatives||[]).some(a=>rowsOf(a).some(r=>ruleFor(r.name)?.sol==='yağ')&&brief.phase==='su');
    if(needs)return {reject:true,reason:'Motor kuralı: yağda çözünen pigmentin su fazı dispersiyonu için emülgatör zorunludur; kaldırılamaz.'};
  }
  return null;
}
async function deliberate({brief,draft,independent,audit,revise,validate,maxRounds=MAX_ROUNDS,onRound}){
  const rounds=[];let current=await draft(brief);
  const indep=typeof independent==='function'?await independent(brief):null;
  let engine=validate(current,brief);let verdict=null;
  for(let round=0;round<=maxRounds;round++){
    const review=await audit({brief,draft:current,independent:indep})||{};
    const objections=(Array.isArray(review.objections)?review.objections:[]).map(o=>({...o,status:'open'}));
    for(const o of objections){const adj=adjudicateObjection(o,brief,current);if(adj&&adj.reject){o.status='rejected';o.adjudication=adj.reason;}}
    const openCritical=objections.filter(o=>o.status==='open'&&o.severity!=='minor');
    const blocked=engine.errors.length>0;
    rounds.push({round,objections,engine,responses:current.objectionResponses||[]});
    if(typeof onRound==='function')onRound({round,openCritical:openCritical.length,engineErrors:engine.errors.length});
    verdict=review.verdict||null;
    if(!blocked&&!openCritical.length&&review.verdict==='approve')break;
    if(round===maxRounds)break;
    current=await revise({brief,draft:current,objections,engine});
    engine=validate(current,brief);
  }
  const last=rounds[rounds.length-1];
  const unresolved=[...((last&&last.objections)||[]).filter(o=>o.status==='open'&&o.severity!=='minor').map(o=>({source:'gemini',...o})),...engine.errors.map(e=>({source:'motor',...e}))];
  const clean=engine.errors.length===0;if(verdict!=='approve')unresolved.push({source:'gemini',code:'VERDICT',msg:'Gemini açık onay vermedi.'});
  const recommended=clean&&unresolved.length===0&&verdict==='approve';
  return {draft:current,independent:indep,rounds,unresolved,verdict,joint:{recommended,status:'ar-ge-taslak',confidence:unresolved.length?'low':(clean?'medium':'low'),decision:recommended?'Ortak teknik karar: taslak motor doğrulamasından geçti ve Gemini itirazı kalmadı. Deneysel/pilot doğrulama ZORUNLU.':(clean?`Taslak öneriliyor; ${unresolved.length} çözülmemiş nokta açıkça listelendi.`:'Motor hataları giderilemedi; taslak uygulanamaz. Çelişkiler gizlenmedi.'),disclaimer:'Çift model uzlaşması tek başına bilimsel kanıt değildir; laboratuvar, stabilite, mikrobiyoloji ve pilot doğrulaması gerekir.'}};
}
function qwenClient({apiKey,baseUrl,model,fetchImpl,tracker}={}){
  const base=(baseUrl||'https://dashscope-intl.aliyuncs.com/compatible-mode/v1').replace(/\/$/,'');
  const f=fetchImpl||((...a)=>globalThis.fetch(...a));let models=null;
  async function listModels(){if(models)return models;const r=await f(base+'/models',{headers:{authorization:'Bearer '+apiKey}});if(!r.ok){const e=new Error('Qwen model listesi HTTP '+r.status);e.status=r.status;throw e;}const d=await r.json();models=(d.data||[]).map(m=>m.id);return models;}
  function pick(task){const ms=(models||[]).filter(id=>/qwen/i.test(id)&&!/embed|rerank|audio|vl|ocr|math|coder/i.test(id));const score=id=>{const l=id.toLowerCase();if(task==='reasoning')return /max/.test(l)?100:(/plus/.test(l)?60:20);if(task==='light')return /turbo|flash/.test(l)?100:20;return /plus/.test(l)?80:(/max/.test(l)?60:30);};return model?[model]:ms.sort((a,b)=>score(b)-score(a));}
  async function chat(system,user,{json=true,task='standard',signal}={}){
    try{await listModels();}catch(e){if(!model)throw e;}
    const cands=pick(task).slice(0,3);if(!cands.length)throw new Error('Erişilebilir Qwen modeli yok.');
    let last;
    for(const m of cands){
      const body={model:m,messages:[{role:'system',content:system},{role:'user',content:user}],temperature:0.3};
      if(json)body.response_format={type:'json_object'};
      const post=b=>f(base+'/chat/completions',{method:'POST',headers:{authorization:'Bearer '+apiKey,'content-type':'application/json'},body:JSON.stringify(b),signal});
      try{
        let r=await post(body);
        if(!r.ok&&r.status===400&&json){delete body.response_format;r=await post(body);}
        if(!r.ok){const t=await r.text().catch(()=> '');const e=new Error('Qwen HTTP '+r.status+': '+t.slice(0,150));e.status=r.status;throw e;}
        const d=await r.json();if(tracker&&tracker.record)tracker.record('qwen',m,d.usage,task);
        return {answer:(d.choices&&d.choices[0]&&d.choices[0].message&&d.choices[0].message.content)||'',model:m,usage:d.usage};
      }catch(e){last=e;if(e.status===429)throw e;if(e.status===404||/model/i.test(e.message))continue;throw e;}
    }
    throw last||new Error('Qwen çağrısı başarısız.');
  }
  async function test(){const t0=Date.now();await listModels();const r=await chat('Bağlantı testi.','Yalnızca OK yaz.',{json:false,task:'light'});return {ok:true,provider:'qwen',model:r.model,latencyMs:Date.now()-t0};}
  return {chat,test,listModels,pick};
}
async function deliberate3({brief,draft,independentG,independentQ,auditG,auditQ,revise,innovate,validate,maxRounds=MAX_ROUNDS,onRound}){
  const safe=async(fn,arg)=>{if(typeof fn!=='function')return null;try{return await fn(arg);}catch(e){return {__error:e.message||'sağlayıcı hatası'};}};
  const warnings=[];
  let current=await draft(brief);
  const indG=await safe(independentG,brief);
  const indQ=await safe(independentQ,brief);if(indQ&&indQ.__error)warnings.push('Qwen bağımsız görüş alınamadı: '+indQ.__error);
  let engine=validate(current,brief);const rounds=[];
  for(let round=0;round<=maxRounds;round++){
    const revG=await safe(auditG,{brief,draft:current,independent:indG})||{};
    const revQ=await safe(auditQ,{brief,draft:current,independent:indQ})||{};
    if(revQ.__error)warnings.push('Qwen denetimi alınamadı (çekimser): '+revQ.__error);
    const objections=[];
    for(const [src,rev] of [['gemini',revG],['qwen',revQ]]){
      if(!rev||rev.__error)continue;
      for(const o of (Array.isArray(rev.objections)?rev.objections:[])){
        const oo={...o,source:src,status:'open'};const adj=adjudicateObjection(oo,brief,current);
        if(adj&&adj.reject){oo.status='rejected';oo.adjudication=adj.reason;}
        objections.push(oo);
      }
    }
    const openCritical=objections.filter(o=>o.status==='open'&&o.severity!=='minor');
    const blocked=engine.errors.length>0;
    const votes={gemini:revG.verdict||null,qwen:(revQ&&!revQ.__error)?(revQ.verdict||null):'abstain',motor:blocked?'reject':'approve'};
    rounds.push({round,objections,engine,votes,responses:current.objectionResponses||[]});
    if(typeof onRound==='function')onRound({round,openCritical:openCritical.length,engineErrors:engine.errors.length,votes});
    const approves=['gemini','qwen'].filter(k=>votes[k]==='approve').length;
    if(!blocked&&!openCritical.length&&approves>=1)break;
    if(round===maxRounds)break;
    current=await revise({brief,draft:current,objections,engine});
    engine=validate(current,brief);
  }
  const last=rounds[rounds.length-1];
  const unresolved=[...((last&&last.objections)||[]).filter(o=>o.status==='open'&&o.severity!=='minor').map(o=>({source:o.source,...o})),...engine.errors.map(e=>({source:'motor',...e}))];
  const clean=engine.errors.length===0;
  const lastVotes=(last&&last.votes)||{};
  const approves=['gemini','qwen'].filter(k=>lastVotes[k]==='approve').length;
  const recommended=clean&&unresolved.length===0&&approves>=1;
  const innov=await safe(innovate,{brief,draft:current});
  if(innov&&innov.__error)warnings.push('Qwen innovasyon önerisi alınamadı: '+innov.__error);
  const innovations=(innov&&!innov.__error)?innov:null;
  const consensusLevel=approves===2?'full':(approves===1?'partial':'none');
  return {draft:current,independents:{gemini:(indG&&!indG.__error)?indG:null,qwen:(indQ&&!indQ.__error)?indQ:null},rounds,unresolved,votes:lastVotes,innovations,warnings,
    joint:{recommended,consensusLevel,status:'ar-ge-taslak',confidence:unresolved.length?'low':(consensusLevel==='full'?'medium':'low'),
      decision:recommended?`Üçlü ortak karar (${consensusLevel==='full'?'tam uzlaşma':'kısmi uzlaşma'}): taslak motor doğrulamasından geçti. Deneysel/pilot doğrulama ZORUNLU.`:(clean?`Taslak öneriliyor; ${unresolved.length} çözülmemiş nokta açıkça listelendi.`:'Motor hataları giderilemedi; taslak uygulanamaz. Çelişkiler gizlenmedi.'),
      disclaimer:'Üç model uzlaşması tek başına bilimsel kanıt değildir; laboratuvar, stabilite, mikrobiyoloji ve pilot doğrulaması gerekir.'}};
}
const EXPERT_ROLES='kıdemli gıda mühendisi, gıda kimyası, doğal renklendirici, Ar-Ge/innovasyon, formülasyon, proses/üretim, ekstraksiyon, emülsiyon/dispersiyon, sprey kurutma, kalite kontrol, gıda güvenliği, mevzuat ve bilimsel araştırmacı';
const SCHEMA='{"answer":"kısa teknik özet","productDesign":{"targetPh":0,"targetForm":"sıvı|toz","solubility":"...","application":"...","shelfLifeExpectation":"...","regulatoryApproach":"...","productionRoute":"...","advantages":[],"limitations":[],"customerTrialProtocol":"..."},"productRecipe":{"title":"...","rows":[{"name":"...","form":"...","role":"...","pct":0}],"processSteps":["sıra, ekipman, koşul, süre, gerekçe"],"criticalParameters":["..."],"qualityChecks":["ölçüm, yöntem, kabul ölçütü"],"stabilityPlan":["..."],"assumptions":["..."]},"alternatives":[{"title":"...","reason":"...","approach":"...","rows":[{"name":"...","form":"...","role":"...","pct":0}],"why":["..."],"alt":["..."],"risks":["..."],"processSteps":["..."],"qualityChecks":["..."]}],"sectorIdeas":[{"title":"...","idea":"...","benefit":"..."}]}';
const COMMON='Yalnızca geçerli JSON döndür (kod bloğu yok). Şema: '+SCHEMA+'. Kurallar: her formülasyon %100 kütle dengesi (q.s. su sayısal); pct≠aktif pigment≠renk gücü; proses sırası, ekipman, pilot parametreleri ve QC doğrulamasını her reçete için belirt; renk preparatı ile nihai gıda reçetesini karıştırma; her hammadde için why/alt/risks kısa; ekipman modeli bilinmiyorsa kesin parametre uydurma (aralık + pilot doğrulama); ekstraksiyon verimi bilinmiyorsa literatür aralığı/pilot hedefi; sahte DOI/makale yasak, emin değilsen verified:false; mevzuat doğrulanamıyorsa belirsiz yaz, ülke/kategori bazlı; QC hedefleri doğrulanmamışsa ai-onerisi; 2-4 gerçekten farklı alternatif (uygunsuz alternatif üretme, tek geçerliyse gerekçe); sectorIdeas 2-3 sektörel fikir; tüm çıktı Ar-Ge TASLAĞIDIR, deneysel doğrulama listesi ekle. Türkçe yaz.';
const AUDIT_SCHEMA='{"objections":[{"id":"O1","severity":"critical|major|minor","target":"...","reason":"...","fix":"...","alternative":"..."}],"approvals":[],"verdict":"approve|revise|reject"}';
const INNOV_SCHEMA='{"productIdeas":[{"title":"...","concept":"...","targetMarket":"...","why":"..."}],"processAlternatives":[{"title":"...","change":"...","benefit":"...","risk":"..."}],"sectorIdeas":[{"title":"...","idea":"...","benefit":"..."}]}';
function parseBrief(question,p){
  const b={};
  const ph=p.ph==null||p.ph===''?NaN:Number(String(p.ph).replace(',','.'));if(Number.isFinite(ph)&&ph>=2&&ph<=9)b.ph=ph;
  const temp=p.temp==null||p.temp===''?NaN:Number(String(p.temp).replace(',','.'));if(Number.isFinite(temp)&&temp>=20&&temp<=145)b.temp=temp;
  const kg=p.batchKg==null||p.batchKg===''?NaN:Number(String(p.batchKg).replace(',','.'));if(Number.isFinite(kg)&&kg>0&&kg<=100000)b.batchKg=kg;
  if(['sıvı','toz'].includes(p.form))b.form=p.form;
  if(['kırmızı','turuncu','sarı','yeşil','mavi','mor','pembe','kahverengi','siyah'].includes(p.color))b.color=p.color;
  if(['su','yağ','su+yağ','toz'].includes(p.phase))b.phase=p.phase;
  const q=String(question||'').replace(/(?:müşteri|customer|firma|company|fiyat|price|teklif|quote)[^\n,;]*/gi,'').replace(/\b\d+[.,]?\d*\s*(?:usd|eur|try|tl|\$|€|£)\b/gi,'').slice(0,1500).trim();
  if(q)b.request=q;
  return b;
}
function mount(app,deps){
  const {auth,limit,status,admit,reserveProvider,filterQuestion,gemini,openai,qwen,validateRecipe,reviewAlt,checkTexts,maxRounds=MAX_ROUNDS}=deps||{};
  const noop=(_q,_s,n)=>n();let busy=false;
  const parse=t=>{const s=String(t||'').trim().replace(/^```(?:json)?/i,'').replace(/```$/,'').trim();const a=s.indexOf('{'),b=s.lastIndexOf('}');return JSON.parse(a>=0&&b>a?s.slice(a,b+1):s);};
  app.post('/api/deliberate',auth||noop,limit||noop,async(req,res)=>{
    const ctx=req.body?.context&&typeof req.body.context==='object'?req.body.context:{};
    const brief=parseBrief(typeof filterQuestion==='function'?filterQuestion(req.body?.question,ctx):req.body?.question,ctx.parameters&&typeof ctx.parameters==='object'?ctx.parameters:{});
    if(!brief.request&&!brief.color)return res.status(400).json({ok:false,error:'Teknik brief gerekli (renk/parametre veya talep).'});
    let archiveChecks=[];
    if(typeof checkTexts==='function'&&Array.isArray(ctx.archiveChecks)){const c=checkTexts(ctx.archiveChecks);if(!c.ok)return res.status(400).json({ok:false,error:'Arşiv doğrulaması genel teknik terim listesi dışında.'});archiveChecks=c.checks;}
    const st=typeof status==='function'?status():{};
    if(!st.gemini||!st.openai)return res.status(409).json({ok:false,error:'Ortak AI için eksik sağlayıcı: '+[!st.gemini?'Gemini':null,!st.openai?'OpenAI':null].filter(Boolean).join(', ')+'. API Ayarı bölümünü kontrol edin.',providers:st});
    if(busy)return res.status(409).json({ok:false,error:'Başka bir deliberasyon sürüyor.'});
    if(typeof admit==='function'&&!admit(['gemini','openai'],res,false))return;
    if(typeof reserveProvider!=='function'&&typeof admit==='function'&&!admit(['gemini','openai'],res,true))return;
    busy=true;const signal=typeof AbortSignal!=='undefined'&&AbortSignal.timeout?AbortSignal.timeout(150000):undefined;
    const payload=JSON.stringify({brief,archiveChecks});
    const trio=typeof qwen==='function';
    const call=async(name,fn,...args)=>{if(typeof reserveProvider==='function')reserveProvider(name);return fn(...args);};
    try{
      const draft=async()=>parse((await call('openai',openai,'Sen ChemLab Pro ana uzmanısın: '+EXPERT_ROLES+'. Uygulanabilir reçete/proses/hesap üret. '+COMMON,payload,{draft:true,signal})).answer);
      const independentG=async()=>parse((await call('gemini',gemini,'Sen bağımsız bilimsel denetçisin (Gemini). ChatGPT cevabını GÖRMEDEN talebi değerlendir. Yalnızca JSON: {"assessment":"...","keyRisks":[],"suggestedApproach":"...","mustVerify":[]}. '+COMMON,payload,{draft:true,signal})).answer);
      const auditG=async({draft,independent})=>parse((await call('gemini',gemini,'Sen bağımsız bilimsel denetçisin (Gemini). Önce kendi görüşün: '+JSON.stringify(independent)+'. Şimdi ChatGPT taslağını DENETLE (formülasyon, hammadde uyumu, pH/ısı/ışık/oksidasyon, faz, emülsiyon, doz, proses, ekipman, kütle dengesi, QC, gıda güvenliği, mikrobiyoloji, mevzuat, üretilebilirlik, daha iyi alternatif). Hata varsa neden+düzeltme+alternatif; açıkça itiraz et. Yalnızca JSON: '+AUDIT_SCHEMA,JSON.stringify({brief,draft}),{draft:true,signal})).answer);
      const revise=async({draft,objections,engine})=>parse((await call('openai',openai,'Sen ChemLab Pro ana uzmanısın: '+EXPERT_ROLES+'. Taslağı revize et. '+COMMON+' Aynı şema + "objectionResponses":[{"objectionId":"O1","position":"accept|reject","justification":"bilimsel gerekçe"}]. Motor hataları formülasyon gerçekten düzeltilmeden kapanmaz; hatalı eleştiriyi gerekçeyle reddet.',JSON.stringify({brief,draft,objections,engine}),{draft:true,signal})).answer);
      const validate=(d,b)=>validateDraft(d,b,(dd)=>{const errors=[],warnings=[];if(typeof validateRecipe==='function'&&dd.productRecipe){const v=validateRecipe(dd.productRecipe);if(v&&v.validation?.status!=='balanced_draft')errors.push({code:'RECIPE',msg:v.validation?.issues?.join('; ')||'reçete doğrulaması başarısız'});}if(typeof reviewAlt==='function')for(const a of dd.alternatives||[]){const r=reviewAlt(a,b);if(r&&Array.isArray(r.blockers))warnings.push(...r.blockers.map(x=>({code:'REVIEW',msg:String(x)})));}return {errors,warnings};});
      let r;
      if(trio){
        const independentQ=async()=>parse((await qwen('Sen bağımsız bilimsel doğrulayıcısın (Qwen). ChatGPT cevabını GÖRMEDEN talebi değerlendir. Yalnızca JSON: {"assessment":"...","keyRisks":[],"suggestedApproach":"...","mustVerify":[]}. '+COMMON,payload,{json:true})).answer);
        const auditQ=async({draft,independent})=>parse((await qwen('Sen bağımsız bilimsel doğrulayıcısın (Qwen). Önce kendi görüşün: '+JSON.stringify(independent)+'. Şimdi ChatGPT taslağını DENETLE; Gemini ile aynı kapsamda ama bağımsız. Hata varsa neden+düzeltme+alternatif; açıkça itiraz et. Yalnızca JSON: '+AUDIT_SCHEMA,JSON.stringify({brief,draft}),{json:true})).answer);
        const innovate=async({draft})=>parse((await qwen('Sen gıda Ar-Ge innovasyon uzmanısın (Qwen). Mevcut taslağa dayanarak YENİ ürün önerileri, alternatif prosesler ve sektörel fikirler üret. Bilimsel uygunsuz öneri verme. Yalnızca JSON: '+INNOV_SCHEMA,JSON.stringify({brief,draft}),{json:true})).answer);
        r=await deliberate3({brief,draft,independentG,independentQ,auditG,auditQ,revise,innovate,validate,maxRounds});
      }else{
        r=await deliberate({brief,draft,independent:independentG,audit:auditG,revise,validate,maxRounds});
        r={...r,independents:{gemini:r.independent,qwen:null},votes:{gemini:r.verdict,qwen:'abstain',motor:r.joint.recommended?'approve':'reject'},innovations:null,warnings:[],joint:{...r.joint,consensusLevel:r.joint.recommended?'partial':'none'}};
      }
      const recipeRows=a=>rowsOf(a).map(x=>({name:x.name,form:x.form||'belirsiz',role:x.role||'belirsiz',pct:Number.isFinite(pctOf(x))?pctOf(x):null,grams:brief.batchKg&&Number.isFinite(pctOf(x))?Number((brief.batchKg*10*pctOf(x)).toFixed(6)):null}));
      const alts=(r.draft.alternatives||[]).map(a=>({...a,rows:recipeRows(a)}));
      const main=r.draft.productRecipe?{...r.draft.productRecipe,rows:recipeRows(r.draft.productRecipe)}:null;
      const narrative=[r.joint.decision,'',r.draft.answer||'','',`Deliberasyon: ${r.rounds.length} tur, uzlaşma=${r.joint.consensusLevel}, çözülmemiş=${r.unresolved.length}.`,'Gemini bağımsız: '+((r.independents&&r.independents.gemini&&r.independents.gemini.assessment)||'—'),'Qwen bağımsız: '+((r.independents&&r.independents.qwen&&r.independents.qwen.assessment)||'—'),'',r.joint.disclaimer].join('\n');
      res.json({ok:true,strategy:trio?'deliberation-trio':'deliberation',answer:narrative,alternatives:alts,
        productDesign:r.draft.productDesign||null,
        productRecipe:r.joint.recommended?main:null,
        reviewRecipe:main,
        productRecipes:r.joint.recommended&&main?[main]:[],
        technicalAudit:{aiReviewer:{mode:trio?'deliberation-trio':'deliberation',status:r.joint.recommended?'agreed_after_deliberation':'unresolved',findings:r.unresolved,rounds:r.rounds.length},deliberation:{rounds:r.rounds,unresolved:r.unresolved,votes:r.votes,independents:r.independents}},
        warnings:[...(r.warnings||[]),...r.unresolved.map(u=>`[${u.source}] ${u.msg||u.reason}`)],
        status:'ar-ge-taslak',deliberation:{trio,rounds:r.rounds,unresolved:r.unresolved,votes:r.votes,joint:r.joint,independents:r.independents,innovations:r.innovations}});
    }catch(e){const code=e?.status===429?429:502;const detail=typeof e?.status==='number'?'Sağlayıcı HTTP '+e.status:e?.name==='TimeoutError'||e?.name==='AbortError'?'İnceleme zaman sınırına ulaştı.':'Geçerli model yanıtı alınamadı.';res.status(code).json({ok:false,error:'Ortak inceleme tamamlanamadı: '+detail});}
    finally{busy=false;}
  });
  return app;
}
const api={MAX_ROUNDS,PIGMENT_RULES,ruleFor,validateDraft,adjudicateObjection,deliberate,deliberate3,qwenClient,mount,parseBrief};
if(typeof module==='object'&&module.exports)module.exports=api;else (typeof self!=='undefined'?self:this).ChemDeliberation=api;

