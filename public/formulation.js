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

  function compare(a,b,share){
    if(!a?.id||!b?.id||a.id===b.id)throw Error('İki farklı yerel sürüm seçin.');
    if(!Number.isFinite(share)||share<=0||share>=100)throw Error('A payı %0 ile %100 arasında olmalı.');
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
    const rows=[...map.values()].map(r=>({...r,pct:(r.a*share+r.b*(100-share))/100}));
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
      for(const [key,min,max] of [['batchKg',0.001,50000],['targetPh',0,14],['processTemp',0,250],
        ['targetE1',0,Number.MAX_VALUE],...['activePct','emulsifierPct','preservativePct','bufferPct','blendPct'].map(k=>[k,0,100])]){
        if(typeof d[key]==='string'&&/^\d+(?:\.\d+)?$/.test(d[key]))d[key]=Number(d[key]);
        if(d[key]!=null&&(!Number.isFinite(d[key])||d[key]<min||d[key]>max))reject();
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
  const api={validateRows,compare,validateImport,merge};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.ChemForm=api;
})(globalThis);
