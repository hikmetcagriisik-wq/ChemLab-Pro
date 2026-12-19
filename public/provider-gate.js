
'use strict';
(function(root){
  function createGate(now=Date.now){
    const pending=new Set(),until=new Map();
    function observe(limits){
      for(const name of ['gemini','openai']){
        for(const end of [limits?.[name]?.pausedUntil,limits?.[name]?.retryAt]){
          if(Number.isFinite(end)&&end>now())until.set(name,Math.max(end,until.get(name)||0));
        }
      }
    }
    function check(strategy){
      if(!['gemini','openai','ensemble'].includes(strategy))throw Error('Geçerli bir sağlayıcı seçin.');
      const keys=strategy==='ensemble'?['gemini','openai']:[strategy];
      if(keys.some(key=>pending.has(key)))throw Error('Bu sağlayıcıyla bir inceleme sürüyor. Tamamlanmasını bekleyin.');
      const wait=Math.max(...keys.map(k=>until.get(k)||0))-now();
      if(wait>0)throw Error('Kota beklemesi · '+Math.ceil(wait/1000)+' saniye. Yerel araçları kullanabilirsiniz.');
      return keys;
    }
    async function run(strategy,send){
      const keys=check(strategy);
      keys.forEach(k=>pending.add(k));
      try{
        const response=await send();
        if(response.status===429){
          const retry=Number(response.headers.get('retry-after'));
          const pause=Number.isFinite(retry)&&retry>0?retry:60;
          for(const key of keys)until.set(key,Math.max(until.get(key)||0,now()+pause*1000));
        }
        return response;
      }finally{keys.forEach(k=>pending.delete(k));}
    }
    return {observe,check,run};
  }
  if(typeof module!=='undefined'&&module.exports)module.exports={createGate};
  else root.ChemGate=createGate();
})(globalThis);
