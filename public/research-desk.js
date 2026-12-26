
'use strict';
const ResearchDesk=(()=>{
  const topics=['Siyah havuç','Antosiyanin','Pancar','Paprika','Beta karoten','Kurkumin','Spirulina','Klorofil','Annatto','Karamel','Maltodekstrin','Gam arabik','Kahve','Kakao','Mayonez','Ketçap'];
  const subjects=['Stabilite','pH','Absorbans','Sprey kurutma','Emülsiyon','Ekstrakt','Homojenizasyon','Kapsülleme','Mevzuat'];
  function safeLink(value){
    try{
      const u=new URL(value);
      return u.protocol==='https:'&&!u.username&&!u.password&&!u.port?u.href:'';
    }catch{return ''}
  }
  function mount(root,token,prepareNote) {
    const byId=id=>root.querySelector('#'+id);
    const theme=byId('studyTopic'),subject=byId('studySubject'),button=byId('studySearch');
    const message=byId('studyMessage'),results=byId('studyResults'),record=byId('studyRecord');
    const cache=new Map(),notes=[];
    let controller;
    for(const item of topics)theme.add(new Option(item,item));
    for(const item of subjects)subject.add(new Option(item,item));
    function clear(){
      controller?.abort();
      results.replaceChildren();
      message.textContent='';
      button.disabled=false;
    }
    theme.onchange=subject.onchange=clear;
    function node(parent,tag,text){
      const e=document.createElement(tag);
      e.textContent=text;
      parent.append(e);
      return e;
    }
    function render(data){
      results.replaceChildren();
      message.textContent=[data.query,data.researchWarning,data.regulatoryWarning,'Arama zamanı '+data.date].filter(Boolean).join(' · ');
      const entries=[...(data.sources||[]),...(data.regulatorySources||[])];
      if(!entries.length)node(results,'p','Sonuç bulunamadı.');
      for(const item of entries){
        const url=safeLink(item.url);
        if(!url)continue;
        const details=node(results,'details','');
        details.style.cssText='margin:10px 0;overflow-wrap:anywhere';
        const title=String(item.title||item.id||url),date=String(item.publicationDate||item.year||'');
        const summary=node(details,'summary',title+' · '+(date||'tarih eksik'));
        summary.style.cursor='pointer';
        const state=item.liveStatus==='fetched'?'Metin kesiti alındı. Uygulanabilirlik doğrulanmadı.':item.abstract?'Kayıt veya özet alındı. Yöntem ve tam metin ayrıca incelenmeli.':'Künye ve bağlantı. Metin incelenmedi.';
        node(details,'p',state);
        if(item.abstract)node(details,'p',item.abstract);
        const a=node(details,'a',item.doi||'Kaynağı aç');
        a.href=url;a.target='_blank';a.rel='noopener noreferrer';
        const use=node(details,'button','İnceleme formuna al');
        use.type='button';use.className='btn btn-sm';
        use.onclick=()=>{
          record.reset();
          for(const [k,v] of Object.entries({topic:data.query,title,date,url}))record.elements.namedItem(k).value=v;
          record.parentElement.open=true;
          record.elements.namedItem('claim').focus();
        };
      }
    }
    button.onclick=async()=>{
      clear();
      const query=theme.value+' '+subject.value;
      if(!topics.includes(theme.value)||!subjects.includes(subject.value))return;
      const hit=cache.get(query);
      if(hit&&hit.until>Date.now())return render(hit.data);
      if(document.getElementById('globalAiStrategy').value==='local'||!navigator.onLine){
        message.textContent='Yerel veya çevrimdışı kullanımda yalnız kayıtlı sonuçlar açılır.';return;
      }
      const request=controller=new AbortController();
      const headers={'Content-Type':'application/json'},access=token();
      if(access)headers.Authorization='Bearer '+access;
      button.disabled=true;
      message.textContent='Kaynaklar aranıyor…';
      try{
        const response=await fetch('/api/research',{method:'POST',headers,redirect:'error',mode:'same-origin',signal:request.signal,body:JSON.stringify({query})});
        const data=await response.json();
        if(request.signal.aborted)return;
        if(!response.ok||!data.ok){
          message.textContent=response.status===429?'Kota doldu. Otomatik tekrar yapılmaz.':'Kaynaklara erişilemedi. Uygulama erişim anahtarını kontrol edin.';
          return;
        }
        data.date=new Date().toISOString();
        if(!data.researchWarning){
          if(cache.size>=24)cache.delete(cache.keys().next().value);
          cache.set(query,{until:Date.now()+3600000,data});
        }
        render(data);
      }catch{if(!request.signal.aborted)message.textContent='Arama tamamlanamadı. Yerel notlar kullanılabilir.'}
      finally{if(!request.signal.aborted)button.disabled=false}
    };
    const status=byId('studyStatus'),save=byId('studyExport');
    record.onsubmit=event=>{
      event.preventDefault();
      const item=Object.fromEntries(Array.from(new FormData(record),([k,v])=>[k,v.trim()]));
      if(!item.topic||!item.title||!item.claim||!item.scope||!item.reliability){
        status.textContent='Konu, kaynak, bulgu, güvenilirlik ve uygulanabilirlik gerekçesi gerekli.';return;
      }
      if(item.url&&!safeLink(item.url)){status.textContent='Geçerli bir HTTPS bağlantısı girin.';return}
      if(item.kind==='Bilimsel kaynak'&&(!item.url||!item.date||!item.checked)){
        status.textContent='Bilimsel kayıt için tarih, bağlantı ve kaynak kontrolü gerekli.';return;
      }
      if(item.kind==='Bilimsel kaynak' && !/\b(?:1[5-9]\d{2}|20\d{2})\b/.test(item.date)){
        status.textContent='Yayın yılı veya yıl içeren bir yayın tarihi girin.';return;
      }
      item.savedAt=new Date().toISOString();
      item.id='K-'+crypto.randomUUID().slice(0,8);
      notes.push(item);
      const row=node(byId('studyNotes'),'details','');
      node(row,'summary',item.kind+' · '+item.topic+' · '+item.title);
      for(const value of [item.date,item.url,item.claim,item.reliability,item.scope,item.checked?'Kaynak kullanıcı tarafından kontrol edildi.':'Doğrulanmadı.'])if(value)node(row,'p',value);
      if(item.kind==='Bilimsel kaynak'&&item.checked){
        const use=node(row,'button','Teknik taslağa yerel kaynak ekle');
        use.type='button';use.className='btn btn-sm';
        use.onclick=()=>{window.dispatchEvent(new CustomEvent('pilot-evidence',{detail:item}));use.disabled=true;use.textContent='Eklendi · '+item.id};
      }
      const attach=node(row,'button','Proje kaydını hazırla');
      attach.type='button';attach.className='btn btn-sm';
      attach.onclick=()=>prepareNote({...item,category:'study',checked:item.checked==='on'});
      save.disabled=false;
      record.reset();
      status.textContent=notes.length+' oturum kaydı. Sayfayı kapatmadan dosyayı indirin.';
    };
    save.onclick=()=>{
      const a=document.createElement('a');
      a.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,notes},null,2)],{type:'application/json'}));
      a.download='arastirma-notlari.json';a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    };
    return ()=>{clear();cache.clear()};
  }
  return {mount,safeLink,topics,subjects};
})();
if(typeof module!=='undefined')module.exports=ResearchDesk;
