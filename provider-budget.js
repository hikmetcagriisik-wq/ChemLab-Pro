
'use strict';

// Per-process guard. Never infer a provider balance from an API key.
function policy(name,env=process.env){
  const key='CHEMLAB_'+name.toUpperCase()+'_';
  function read(suffix,max){
    const raw=env[key+suffix];
    if(raw===undefined&&name==='openai')return 1;
    if(!/^[1-9]\d*$/.test(raw||'')||Number(raw)>max)return null;
    return Number(raw);
  }
  const providerManaged=name==='openai'&&env.CHEMLAB_OPENAI_USE_PROVIDER_QUOTA==='true';
  const rpm=providerManaged?null:read('RPM',10000),rpd=providerManaged?null:read('RPD',100000);
  const model=env[name.toUpperCase()+'_MODEL'];
  const valid=typeof model==='string'&&/^[a-z0-9][a-z0-9_.:-]{0,127}$/i.test(model)&&
    model!==env.GEMINI_API_KEY&&model!==env.OPENAI_API_KEY;
  const raw=env[key+'MAX_OUTPUT_TOKENS']??'8192';
  const maxOutput=/^[1-9][0-9]{2,4}$/.test(raw)&&Number(raw)>=512&&
    Number(raw)<=(name==='gemini'?24576:16384)?Number(raw):null;
  const approved=valid&&(name==='gemini'
    ?env.CHEMLAB_GEMINI_ENABLED!=='false'&&env.CHEMLAB_GEMINI_FREE_MODEL===model
    :name==='openai'&&env.CHEMLAB_OPENAI_ENABLED==='true');
  return {approved,ready:Boolean(approved&&(providerManaged||rpm&&rpd)&&maxOutput),rpm,rpd,maxOutput,...(providerManaged?{providerManaged:true}:{})};
}
function createBudget(now=Date.now,env){
  const ledger={gemini:[],openai:[]};
  const minute=60000,day=86400000;
  function status(name,time=now()){
    const config=policy(name,env);
    const history=ledger[name];
    if(!config.ready)return {...config,available:false};
    if(config.providerManaged)return {...config,minuteLeft:null,dayLeft:null,retryAt:0,available:true};
    let first=0;
    while(first<history.length&&history[first]<=time-day)first++;
    if(first)history.splice(0,first);
    let recent=0;
    for(let i=history.length-1;i>=0&&history[i]>time-minute;i--)recent++;
    const minuteLeft=Math.max(0,config.rpm-recent);
    const dayLeft=Math.max(0,config.rpd-history.length);
    const retryAt=Math.max(minuteLeft?0:history[history.length-config.rpm]+minute,
      dayLeft?0:history[history.length-config.rpd]+day);
    return {...config,minuteLeft,dayLeft,retryAt,available:Boolean(minuteLeft&&dayLeft)};
  }
  function check(names,reserve=false){
    const time=now();
    const requested=new Map();
    for(const name of names)requested.set(name,(requested.get(name)||0)+1);
    const states=[...requested].map(([name,n])=>{
      const s=status(name,time);
      if(!s.ready||s.providerManaged||n===1)return s;
      if(n>s.rpm||n>s.rpd)return {...s,ready:false};
      const h=ledger[name];
      const retryAt=Math.max(s.minuteLeft<n?h[h.length-s.rpm+n-1]+minute:0,
        s.dayLeft<n?h[h.length-s.rpd+n-1]+day:0);
      return {...s,retryAt,available:!retryAt};
    });
    if(states.some(s=>!s.ready))return {code:409,error:'Model izni veya istek sınırları tanımlanmadı.'};
    if(states.some(s=>!s.available))return {code:429,retryAt:Math.max(...states.map(s=>s.retryAt)),
      error:'Sunucu istek sınırına ulaşıldı. Yerel hesaplar ve arşiv kullanılabilir.'};
    if(reserve)for(const name of names)if(!policy(name,env).providerManaged)ledger[name].push(time);
    return null;
  }
  return {status,check};
}
module.exports={policy,createBudget};

