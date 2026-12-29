'use strict';
(function(root){
  function validateRows(rows){
    if(!Array.isArray(rows)||rows.length<1||rows.length>200)throw Error('1–200 reçete satırı gerekir.');
    let total=0;
    for(const row of rows){
      if(!row||typeof row.name!=='string'||!row.name.trim()||row.name.length>240||
        typeof row.fn!=='string'||!row.fn.trim()||row.fn.length>300||
        !Number.isFinite(row.pct)||row.pct<0||row.pct>100)throw Error('Satır adı, işlevi veya yüzde geçersiz.');
      total+=row.pct;
    }
    if(Math.abs(total-100)>1e-7)throw Error('Toplam %'+total.toFixed(6)+'. %100 olmalı. Otomatik normalizasyon yapılmadı.');
    return rows;
  }

  function sourceRows(a,b){
    if(!a?.id||!b?.id||a.id===b.id)throw Error('İki farklı yerel sürüm seçin.');
    if(a.data.mode!==b.data.mode||a.data.primaryKey!==b.data.primaryKey||a.data.secondaryKey!==b.data.secondaryKey)
      throw Error('Proses veya pigmentler uyuşmuyor. Ayrı pilot çalışma gerekiyor.');
    if(['carrier','emulsifier','buffer','preservative','equipment'].some(k=>a.data[k]!==b.data[k]))
      throw Error('Taşıyıcı, ekipman veya yardımcı maddeler farklı. Ortak proses ayrıca değerlendirilmelidir.');
    if(Boolean(a.data.clearSolution)!==Boolean(b.data.clearSolution)||
        ['primaryGrade','secondaryGrade'].some(k=>JSON.stringify(a.data[k]||null)!==JSON.stringify(b.data[k]||null)))
      throw Error('Ticari form veya hammadde özellikleri farklı. Güçleri eşit kabul ederek harmanlanamaz.');
    const map=new Map();
    for(const [source,key] of [[a,'a'],[b,'b']]){
      for(const row of validateRows(source.rows)){
        // Distinct functions, grades and spelling remain separate unless identical.
        const id=JSON.stringify([row.name,row.fn,row.grade||null]);
        if(!map.has(id))map.set(id,{name:row.name,fn:row.fn,grade:row.grade||null,a:0,b:0});
        map.get(id)[key]+=row.pct;
      }
    }
    return [...map.values()];
  }
  function compare(a,b,share){
    const inputs=sourceRows(a,b);
    if(!Number.isFinite(share)||share<=0||share>=100)throw Error('A payı %0 ile %100 arasında olmalı.');
    const rows=inputs.map(r=>({...r,pct:(r.a*share+r.b*(100-share))/100}));
    return validateRows(rows);
  }

  function validateImport(records,allowed){
    if(!Array.isArray(records)||!records.length||records.length>100)throw Error('Yedek kayıt sayısı geçersiz.');
    const ids=new Set();
    function reject(){throw Error('Geçersiz veya desteklenmeyen reçete kaydı. Hiçbir kayıt yüklenmedi.');}
    function inspect(value,depth=0){
      if(depth>8)reject();
      if(value&&typeof value==='object'){
        for(const [k,v] of Object.entries(value)){
          if(['__proto__','constructor','prototype'].includes(k))reject();
          inspect(v,depth+1);
        }
      }else if(typeof value==='string'&&(value.length>5000||/[<>]/.test(value)))reject();
      else if(typeof value==='number'&&!Number.isFinite(value))reject();
    }
    for(const item of records){
      inspect(item);
      const d=item?.data;
      if(!d||Array.isArray(d)||typeof d!=='object'||typeof item.title!=='string'||!item.title.trim()
        ||item.title.length>240||item.mode!==d.mode)reject();
      if(item.batchKg!=null&&(!Number.isFinite(item.batchKg)||item.batchKg<=0||item.batchKg>50000))reject();
      if(item.id!=null){
        if(typeof item.id!=='string'||!item.id||item.id.length>100||ids.has(item.id))reject();
        ids.add(item.id);
      }
      if(item.version!=null&&(!Number.isSafeInteger(item.version)||item.version<1))reject();
      for(const [key,values] of Object.entries(allowed))if(!values.includes(d[key]))reject();
      for(const [key,min,max] of [['batchKg',0.001,50000],['targetPh',0,14],['processTemp',-50,250],['holdSeconds',0.001,864000],
        ['targetE1',0,Number.MAX_VALUE],...['activePct','emulsifierPct','preservativePct','bufferPct','blendPct'].map(k=>[k,0,100])]){
        if(typeof d[key]==='string'&&/^\d+(?:\.\d+)?$/.test(d[key]))d[key]=Number(d[key]);
        if(d[key]!=null&&(!Number.isFinite(d[key])||d[key]<min||d[key]>max))reject();
      }
      for(const grade of [d.primaryGrade,d.secondaryGrade]){
        if(grade?.heat==null)continue;
        const engine=typeof module!=='undefined'&&module.exports?require('./production'):root.Production;
        engine.heatLimits(grade.heat);
      }
      if(!d.aiFormulaOverride && !(d.activePct>0&&d.activePct<=80&&d.carrier))reject();
      if(d.aiFormulaOverride!=null){
        if(!Array.isArray(d.aiFormulaOverride))reject();
        validateRows(d.aiFormulaOverride.map(r=>({name:r?.ingredient,fn:r?.function||'Bileşen',pct:r?.percent})));
      }
      if(item.rows!=null){
        validateRows(item.rows);
        if(d.aiFormulaOverride&&(item.rows.length!==d.aiFormulaOverride.length||item.rows.some((r,i)=>
          r.name!==d.aiFormulaOverride[i].ingredient||r.pct!==d.aiFormulaOverride[i].percent)))reject();
      }
    }
    return records;
  }

  function merge(current,imported){
    const result=current.slice();
    for(const item of imported){
      const prior=result.find(r=>item.id?r.id===item.id:JSON.stringify(item)===JSON.stringify(r));
      if(!prior)result.push(item);
      else if(JSON.stringify(item)!==JSON.stringify(prior))throw Error('Aynı sürüm kimliği farklı içerik taşıyor. Kayıtlar korunuyor.');
    }
    if(result.length>100)throw Error('100 kayıt sınırı aşıldı.');
    return result;
  }
  const group=r=>String(r.revisionKey||((r.title||'').trim()+'|'+r.mode)).trim().toLocaleLowerCase('tr-TR');
  function history(records){
    if(!Array.isArray(records)||records.length>100)throw Error('Kütüphane biçimi veya kayıt sayısı geçersiz.');
    const ids=new Map(),versions=new Set(),links=new Map();
    for(const r of records){
      if(!r?.data||Array.isArray(r.data)||typeof r.data!=='object'||typeof r.title!=='string'||!r.title.trim())
        throw Error('Eksik reçete kaydı. Özgün veriler korundu.');
      if(r.id!=null){
        if(typeof r.id!=='string'||!r.id.trim()||ids.has(r.id))throw Error('Geçersiz veya tekrarlı sürüm kimliği.');
        ids.set(r.id,r);
      }
      if(r.version!=null){
        const key=JSON.stringify([group(r),r.version]);
        if(!r.id||!Number.isSafeInteger(r.version)||r.version<1||versions.has(key))
          throw Error('Aynı reçete için çakışan veya geçersiz sürüm.');
        versions.add(key);
      }
    }
    for(const r of records){
      const parents=[];
      if(r.previousRevisionId!=null||r.version>1){
        const prev=ids.get(r.previousRevisionId);
        if(!prev||prev===r||group(prev)!==group(r)||(prev.version??1)+1!==r.version)
          throw Error('Önceki reçete sürümü eksik veya bağlantı geçersiz.');
        parents.push(prev);
      }
      const sources=r.data.blendSources;
      if(sources!=null){
        if(!Array.isArray(sources)||sources.length!==2||sources.some(s=>!ids.has(s?.id)||!Number.isFinite(s.share)||s.share<=0||s.share>=100)||
           sources[0].id===sources[1].id||Math.abs(sources[0].share+sources[1].share-100)>1e-8)
          throw Error('Harman kaynakları veya payları geçersiz.');
        const [a,b]=sources.map(s=>ids.get(s.id));
        const expected=compare(a,b,sources[0].share);
        if(!Array.isArray(r.rows)||expected.length!==r.rows.length||expected.some((v,i)=>{
          const row=r.rows[i];
          return v.name!==row?.name||v.fn!==row.fn||!Number.isFinite(row.pct)||Math.abs(v.pct-row.pct)>1e-7;
        }))throw Error('Harman bileşimi kaynak sürümleriyle uyuşmuyor.');
        parents.push(a,b);
      }
      links.set(r,parents);
    }
    const path=new Set(),done=new Set();
    function visit(r){
      if(path.has(r))throw Error('Sürüm geçmişinde döngü var.');
      if(done.has(r))return;
      path.add(r);
      for(const parent of links.get(r))visit(parent);
      path.delete(r);done.add(r);
    }
    records.forEach(visit);
    return records;
  }
  function protectLinks(current,next,projects){
    const saved=new Map(current.filter(r=>r.id).map(r=>[r.id,r]));
    const proposed=new Map(next.filter(r=>r.id).map(r=>[r.id,r]));
    for(const [id,record] of proposed)if(saved.has(id)&&JSON.stringify(record)!==JSON.stringify(saved.get(id)))
      throw Error('Aynı sürüm kimliği farklı içerik taşıyor. Kayıtlar korunuyor.');
    for(const project of projects)for(const e of project.events){
      const id=e.recipe?.id;
      if(id&&saved.has(id)&&!proposed.has(id))throw Error('Numuneye bağlı reçete sürümü kaldırılamaz.');
    }
    return history(next);
  }
  function revisionDiff(records,id){
    const after=records.find(r=>r.id===id);
    const before=records.find(r=>r.id&&r.id===after?.previousRevisionId);
    if(!after||!before||before.id===after.id||(before.version??1)+1!==after.version)
      throw Error('Önceki sürüm eksik veya sürüm bağı geçersiz.');
    const conditions=[];
    for(const [k,label] of [['batchKg','Parti (kg)'],['targetPh','Hedef pH'],['processTemp','Proses (°C)'],['holdSeconds','Bekletme (sn)'],
      ['equipment','Ekipman'],['targetE1','Hedef E1%'],['clearSolution','Berraklık şartı'],
      ['primaryGrade','A ticari formu'],['secondaryGrade','B ticari formu'],['carrier','Taşıyıcı']]){
      const read=r=>r.data[k]??(k==='batchKg'?r.batchKg:null)??null;
      const a=read(before),b=read(after);
      if(JSON.stringify(a)!==JSON.stringify(b)){
        const describe=v=>typeof v==='object'&&v?[v.name,v.commercialForm,v.strength,v.solubility,
          'KM %'+(v.dryMatterPercent??'?'),'Aktif %'+(v.activePercent??'?'),'pH '+(v.phMin??'?')+'–'+(v.phMax??'?'),v.heat?('Isı '+v.heat.maxC+' °C / '+v.heat.maxSeconds+' sn · '+v.heat.reference):''].filter(Boolean).join(' · '):v;
        conditions.push({key:k,label,from:describe(a),to:describe(b)});
      }
    }
    if(!Array.isArray(before.rows)||!Array.isArray(after.rows))return {conditions,rows:null};
    const index=new Map();
    for(const [r,side] of [[before,'from'],[after,'to']]){
      for(const row of validateRows(r.rows)){
        const grade=row.fn==='Ana Pigment (A)'?r.data.primaryGrade:row.fn==='İkincil Pigment (B)'?r.data.secondaryGrade:null;
        const key=JSON.stringify([row.name,row.fn,row.grade??grade??null]);
        if(!index.has(key))index.set(key,{name:row.name,fn:row.fn,from:0,to:0});
        index.get(key)[side]+=row.pct;
      }
    }
    const mass=(r,pct)=>{
      const kg=r.data.batchKg??r.batchKg;
      return Number.isFinite(kg)&&kg>0?kg*pct/100:null;
    };
    const rows=[...index.values()].map(row=>{
      const first=mass(before,row.from),last=mass(after,row.to);
      return {...row,points:row.to-row.from,kg:first===null||last===null?null:last-first};
    }).filter(r=>Math.abs(r.points)>1e-10||Math.abs(r.kg)>1e-10);
    return {conditions,rows};
  }
  function method(records,choice,left='',right=''){
    history(records);
    const mode=choice==='auto'?(right?'blend_archive':left?'improve_existing':'from_scratch'):choice;
    if(mode==='from_scratch'){
      if(left||right)throw Error('Yeni çalışma için kaynak seçimlerini temizleyin.');
      return {mode};
    }
    const a=left&&records.find(x=>x.id===left);
    const b=right&&records.find(x=>x.id===right);
    if(mode==='blend_archive'){
      if(!a||!b)throw Error('Harman için A ve B kaynaklarını seçin.');
      // Compare composition only. Never infer a blend share from the two sources.
      const rows=sourceRows(a,b);
      const delta=rows.reduce((sum,r)=>sum+Math.abs(r.a-r.b),0)/2;
      return {mode,left,right,delta};
    }
    if(mode!=='improve_existing'||!a||right)throw Error('İyileştirme için yalnızca kaynak A seçin.');
    validateRows(a.rows);
    if(!a.version||records.some(x=>group(x)===group(a)&&x.version>a.version))
      throw Error('İyileştirme için bu reçetenin son sürümünü seçin.');
    return {mode,left,snapshot:JSON.stringify(a),version:a.version};
  }

  function saveTarget(records,target,data,idFactory=()=>globalThis.crypto.randomUUID()){
    if(!target)return undefined;
    if(target.mode==='from_scratch'){
      const key='study-'+idFactory().toLowerCase();
      if(records.some(x=>group(x)===key))throw Error('Çalışma kimliği kullanımda.');
      return key;
    }
    if(target.mode!=='improve_existing')throw Error('Harmanı kaynak karşılaştırmasından kaydedin.');
    const current=method(records,target.mode,target.left);
    if(current.snapshot!==target.snapshot)throw Error('Kaynak değişti. Güncel sürümü yeniden açın.');
    const source=records.find(x=>x.id===target.left);
    if(['mode','primaryKey','secondaryKey'].some(k=>data[k]!==source.data[k]))
      throw Error('Proses tipi veya pigment değişti. Mevcut taslakla ayrı bir çalışma başlatın.');
    return group(source);
  }
  const api={method,saveTarget,validateRows,compare,validateImport,merge,history,protectLinks,revisionDiff};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.ChemForm=api;
})(globalThis);
