'use strict';
const Pilot=require('./public/pilot');
const {compareAssessments}=require('./ai-review');
const {checkTexts}=require('./public/archive-local');
const Consensus=require('./consensus');
const modes={gemini:['gemini'],openai:['openai'],ensemble:['openai','gemini'],plan:['plan'],pair:['plan','gemini']};
function shape(o,keys){
 if(!o||typeof o!=='object'||Array.isArray(o)||Object.keys(o).sort().join()!==keys.split(' ').sort().join())throw Error('schema');
}
function text(s){if(typeof s!=='string'||!s.trim()||s.length>800)throw Error('text');return s}
function brief(b){
 shape(b,'matrix ph temp seconds batchKg form color phase family targetForm');
 if(!Pilot.valid(b)||
 !['Belirsiz','Ekstrakt','Toz','Sıvı konsantre','Oleoresin'].includes(b.form))throw Error('type');
 for(const [k,min,max] of [['ph',0,14],['temp',-50,250],['seconds',.001,864000],['batchKg',.001,50000]])
 if(b[k]!==null&&(!Number.isFinite(b[k])||b[k]<min||b[k]>max))throw Error('number');
 return b;
}
function merge(b,results){
 const alternatives=[],checks=[],seen=new Set(),sources=[],conflicts=[];
 for(const {name,data} of results){
  shape(data,Object.hasOwn(data,'ph')?'answer dose alternatives ph':'answer dose alternatives');
  if(data.ph!=null&&(!Number.isFinite(data.ph)||data.ph<0||data.ph>14))throw Error('ph');
  if(data.ph!=null&&b.ph!=null&&data.ph!==b.ph)conflicts.push(name+' pH hedefinden sapıyor.');
  if(!Array.isArray(data.alternatives)||data.alternatives.length>5||data.dose!==null&&(!Number.isFinite(data.dose)||data.dose<0||data.dose>100))throw Error('format');
  sources.push({provider:name,answer:text(data.answer),productDesign:{targetDosePct:data.dose,targetPh:data.ph??null}});
  for(const a of data.alternatives){
   shape(a,'title reason rows equipment process risk test criterion');
   for(const k of Object.keys(a))if(k!=='rows')text(a[k]);
   if(!Array.isArray(a.rows)||!a.rows.length||a.rows.length>60)throw Error('rows');
   let sum=0;const corrections=[];
   const rows=a.rows.map(r=>{
    shape(r,'name form role pct grams');
    [r.name,r.form,r.role].forEach(text);
    if(!Number.isFinite(r.pct)||r.pct<=0||r.pct>100||r.grams!==null&&(!Number.isFinite(r.grams)||r.grams<0))throw Error('range');
    sum+=r.pct;
    const grams=b.batchKg==null?null:Number((b.batchKg*10*r.pct).toFixed(6));
    if(r.grams!==null&&r.grams!==grams)corrections.push(r.name+' · '+r.grams+' g → '+(grams??'bilinmiyor')+' (parti × yüzde)');
    return {...r,grams};
   });
   if(Pilot.gaps(b).length||b.family==='extraction'||Math.abs(sum-100)>1e-7||!b.batchKg||b.form==='Belirsiz'||b.matrix==='Diğer'||
      b.matrix==='Berrak içecek'&&(b.ph==null||b.temp==null||b.seconds==null||b.form==='Oleoresin')){
    checks.push(a.title+' · Denge veya teknik veri yetersiz.');continue;
   }
   const mismatch=Pilot.candidateIssues(b,rows);
   if(mismatch.length){checks.push(a.title+' · '+mismatch.join(' '));continue;}
   if(b.matrix==='Berrak içecek'&&rows.some(r=>/oleoresin|yağda çözünür|oil.soluble/i.test(r.form))){
    checks.push(a.title+' · Berrak sistem için faz uyumu doğrulanmadı.');continue;
   }
   const key=JSON.stringify(rows.map(r=>[r.name.toLowerCase().trim(),r.form,r.pct]).sort());
   if(!seen.has(key)){seen.add(key);alternatives.push({...a,rows,corrections,provider:name})}
  }
 }
 const report=compareAssessments(sources,[],[],[]);
 conflicts.push(...report.findings);
 if(results.length===2&&new Set(results.map(r=>r.data.dose)).size>1)conflicts.push('Doz uyuşmuyor. Pilot doğrulaması gerekli.');
 return {alternatives:alternatives.sort((a,b)=>a.corrections.length-b.corrections.length).slice(0,4),checks,conflicts,notes:sources.map(x=>x.provider+' · '+x.answer)};
}
function mount(app,{auth,limit,status,admit,gemini,openai,research}){
 require('./consensus').install(app,{auth,limit,status,admit,gemini,openai,brief,merge,research});
 const busy=new Set(),recent=new Map();
 app.get('/api/personal',(_req,res)=>res.json(app.locals.plan?.info()||{enabled:false,remote:true}));
 app.post('/api/draft',auth,limit,async(req,res)=>{
  let id,controller,lock;
  try{
   const modern=Object.hasOwn(req.body||{},'pilotAssumptions');
   shape(req.body,'requestId mode brief model depth epoch'+(Object.hasOwn(req.body||{},'archiveChecks')?' archiveChecks':'')+(modern?' pilotAssumptions':''));
   const archiveChecks=checkTexts(req.body.archiveChecks??[]);
   const {requestId,mode,model,epoch,depth}=req.body,b=brief(req.body.brief);
   const assumptions=Pilot.assumptionNotes(b,req.body.pilotAssumptions||[]);
   if(!Object.hasOwn(modes,mode)||!['balanced','detail'].includes(depth)||typeof requestId!=='string'||!/^[a-f0-9-]{36}$/.test(requestId))throw Error('request');
   const plan=app.locals.plan,names=modes[mode],keys=names.filter(k=>k!=='plan');
   if(keys.some(k=>!status()[k])||names.includes('plan')&&(!plan?.info().granted||plan.info().epoch!==epoch||!plan.info().models.includes(model)))return res.sendStatus(409);
   for(const [k,until] of recent)if(until<=Date.now())recent.delete(k);
   if(Pilot.gaps(b).length||b.family==='extraction')return res.status(422).json({error:'Eksik teknik veri'});
   const signature=JSON.stringify([mode,b,model,depth,epoch,archiveChecks]);
   if(typeof model!=='string'||model.length>100||!/^[-a-zA-Z0-9_.:]*$/.test(model)||!(/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(requestId))||epoch!==null&&!Number.isSafeInteger(epoch))throw Error('model');
   if(busy.has(signature)||recent.has(requestId)||busy.has(requestId)||process.env.CHEMLAB_MULTI_INSTANCE==='true')return res.sendStatus(409);
   if(keys.length&&!admit(keys,res,false))return;
   id=requestId;lock=signature;busy.add(lock);busy.add(id);recent.set(id,Date.now()+300000);
   controller=new AbortController();
   res.once('close',()=>controller.abort());
   const signal=AbortSignal.any([controller.signal,AbortSignal.timeout(depth==='detail'?60000:40000)]);
   if(names.includes('plan')){
     try{
       if(!await plan.validate(model)||signal.aborted||plan.info().epoch!==epoch)return res.sendStatus(409);
     }catch(e){return res.sendStatus([401,403,429].includes(e.status)?e.status:502)}
   }
   if(keys.length&&!admit(keys,res,true))return;
   if(modern&&names.length===1){
     const name=names[0];
     const system=Consensus.designPrompt('Tek uzman: ürün talebini çöz, farklı gerçek teknik seçenekler geliştir. Mor berrak içeceğe sıcak tonlu pigment veya standart yağlı dispersiyon önerme; asidik ortamda mavi fikosiyanini uygun kabul etme. Gerekirse yalnız bir makul aday ver. Hedef ton mümkün değilse açıkça belirt.',depth);
     let literature=[],researchNote='';
     if(depth==='detail'&&research){
       try{
         const sources=await research([b.matrix,b.color,b.form,b.targetForm,'stability pH'].join(' '));
         literature=sources.filter(s=>typeof s.title==='string'&&/^https:\/\/(?:doi\.org\/10\.\d{4,9}\/[^\s?#]+|openalex\.org\/W\d+)$/i.test(s.url)).slice(0,3).map((s,i)=>({id:'K'+(i+1),title:s.title.slice(0,240),year:s.year,url:s.url,abstract:String(s.abstract||'').slice(0,600)}));
         researchNote=literature.length?'Açık literatür kaydı · özet taraması; tam metin veya iddia doğrulaması değil.':'Uygun açık kaynak bulunamadı.';
       }catch{researchNote='Literatüre erişilemedi; bilimsel kaynak doğrulaması eksik.'}
     }
     if(signal.aborted)return res.sendStatus(409);
     const input=JSON.stringify({brief:b,pilotAssumptions:assumptions,archiveChecks,...(literature.length?{publicLiterature:literature.map(({id,title,year,abstract})=>({id,title,year,abstract}))}:{})});
     const result=name==='plan'?await plan.review(system+'\n'+input,model,signal,epoch):await (name==='gemini'?gemini:openai)(system,input,{draft:true,signal});
     if(signal.aborted||name==='plan'&&plan.info().epoch!==epoch)return res.sendStatus(409);
     const clean=Consensus.cleanDesign(result.answer,name,b,merge);
     const alternatives=clean.data.alternatives.map((a,i)=>({...a,provider:name,corrections:clean.candidateCorrections[i]||[]}));
     return res.json({requestId,providers:[{name,model:name==='plan'?model:process.env[name.toUpperCase()+'_MODEL'],status:'fulfilled',usage:result.usage||null}],alternatives,checks:[...clean.checks,...clean.corrections],conflicts:clean.conflicts,notes:[clean.data.answer,...assumptions,...(researchNote?[researchNote]:[]),'Tek sağlayıcı görüşü; bağımsız çift AI denetimi yapılmadı.'],review:literature.length?{sources:literature.map(({id,title,year,url})=>({id,title,year,url}))}:null});
   }
   const task='Türkçe pilot inceleme. Mevzuat onayı ve kaynak uydurma. Bilinmeyeni belirt. Hedef renk, faz ve ürün ailesine göre gerekçeyle iki, anlamlı fark varsa en çok dört farklı pilot öner. form hammaddenin ticari formu, targetForm hedef ürün formudur. Girdi fazını, ısıyı, pH değerini, oksijen ve ambalaj riskini incele. Bilinmeyenleri answer içinde belirt. Atıf veya bağlantı yazma. colorant için preparat, diğer gıda ailelerinde nihai ürün tasarla. Ekstraksiyon veya belirsiz ailede reçete üretme. Eksik veri varsa kesin doz verme, alternatives boş olabilir. Sadece JSON. dose yüzde veya null, grams gram veya null. Şema '+JSON.stringify({ph:null,answer:'gerekçe ve varsayım',dose:null,alternatives:[{title:'ad',reason:'fark',equipment:'ekipman',process:'sıra ve koşullar',risk:'kritik risk',test:'yöntem',criterion:'ölçüt',rows:[{name:'madde',form:'ticari form',role:'işlev',pct:100,grams:null}]}]})+' '+(depth==='detail'?'Ayrıntılı risk analizi.':'Kısa analiz.');
   const settled=await Promise.allSettled(names.map(async name=>{
     const system=task+' Sıvı ekstraktlara maltodekstrin otomatik ekleme; biberiye varsayılan değildir. Her ham maddenin işlevi, kullanım sırası ve ikamesini gerekçelendir. Arşiv kaynaklı genel pilot kontrolleri (doz onayı değildir): '+archiveChecks.join(' · ')+(name==='gemini'?' Bağımsız karşı tasarım ve hata taraması.':' Teknik tasarım.');
     const input=JSON.stringify(b);
     const result=name==='plan'?await plan.review(system+'\n'+input,model,signal,epoch):
       await (name==='gemini'?gemini:openai)(system,input,{draft:true,signal});
     const data=JSON.parse(result.answer);
     if(/https?:|doi[ :]|10[.]\d{4,9}\//i.test(result.answer))throw Error('citation');
     merge(b,[{name,data}]);
     return {name,data,usage:result.usage||null};
   }));
   if(signal.aborted||names.includes('plan')&&plan.info().epoch!==epoch)return res.sendStatus(409);
   const ok=settled.filter(x=>x.status==='fulfilled').map(x=>x.value);
   if(!ok.length)return res.sendStatus(settled.some(r=>r.reason?.status===429)?429:502);
   const providers=names.map((name,i)=>({name,model:name==='plan'?model:process.env[name.toUpperCase()+'_MODEL'],errorCode:[401,403,429].includes(settled[i].reason?.status)?settled[i].reason.status:null,status:settled[i].status,usage:ok.find(o=>o.name===name)?.usage||null}));
   const merged=merge(b,ok);
   if(ok.length!==names.length){
     merged.alternatives=[];
     merged.conflicts.push('Ortak inceleme tamamlanmadı: tüm sağlayıcılardan geçerli yanıt alınmalı. Tek model sonucu ortak reçete değildir.');
   }
   res.json({requestId,providers,...merged});
  }catch(e){if(!res.headersSent)res.sendStatus([401,403,429].includes(e?.status)?e.status:422)}
  finally{if(id){busy.delete(id);busy.delete(lock)}}
 });
}
module.exports={brief,merge,mount};
