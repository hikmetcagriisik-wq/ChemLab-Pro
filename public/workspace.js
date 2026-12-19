
'use strict';
(() => {
  const byId=id=>document.getElementById(id);
  const dialog=byId('labFinder'),query=byId('toolQuery'),list=byId('toolMatches');
  const status=byId('aiStatusLabel');
  const reflect=()=>{
    byId('connectionSummary').textContent=status.textContent;
    status.closest('.ai-pill-group').title=status.textContent;
    byId('btnToggleApiConfig').title=status.textContent;
  };
  new MutationObserver(reflect).observe(status,{childList:true,subtree:true,characterData:true});
  reflect();
  const nav=Array.from(document.querySelectorAll('.nav-tab[data-tab]'));
  const shortcuts=Array.from(document.querySelectorAll('[data-jump]'));
  const fold=value=>value.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/ı/g,'i').replace(/[^a-z0-9]+/g,' ').trim();
  const records=[...shortcuts,...nav,byId('floatingAiToggle')].map(button=>({
    button,
    text:fold([button.querySelector('strong')?.textContent,button.querySelector('small')?.textContent,button.textContent,button.dataset.terms,
      button.id==='floatingAiToggle'?'AI Gemini OpenAI sohbet':''].join(' '))
  }));
  function jump(button){
    const field=byId(button.dataset.jump);
    const tab=nav.find(n=>n.dataset.tab===button.dataset.section);
    if(!field||!tab)return;
    tab.click();
    for(let parent=field.parentElement;parent;parent=parent.parentElement){
      if(parent.tagName==='DETAILS')parent.open=true;
    }
    field.focus({preventScroll:true});
    field.scrollIntoView({block:'center',behavior:'instant'});
  }
  for(const button of shortcuts)button.addEventListener('click',()=>jump(button));
  function search(){
    const terms=fold(query.value).split(' ');
    list.replaceChildren();
    for(const {button,text} of records){
      if(!terms.every(t=>text.includes(t)))continue;
      const item=document.createElement('button');
      item.type='button';
      const icon=button.querySelector('svg');
      if(icon)item.append(icon.cloneNode(true));
      item.append((button.querySelector('strong')||button).textContent.trim());
      const hint=document.createElement('small');
      hint.textContent=button.dataset.jump?'Araç':button.dataset.tab?'Bölüm':'Asistan';
      item.append(hint);
      item.onclick=()=>{
        dialog.close();
        if(button.id==='floatingAiToggle'&&!byId('floatingAiPanel').classList.contains('hidden'))return;
        button.click();
        if(button.dataset.tab)byId('deskTitle').focus({preventScroll:true});
      };
      list.append(item);
    }
    list.scrollTop=0;
    byId('toolCount').textContent=list.childElementCount?list.childElementCount+' sonuç':'Eşleşme yok. Başka bir araç adı deneyin.';
  }
  function openFinder(){
    query.value='';
    search();
    dialog.showModal();
    query.focus();
  }
  byId('findTool').onclick=openFinder;
  byId('closeFinder').onclick=()=>dialog.close();
  query.oninput=search;
  dialog.addEventListener('keydown',event=>{
    const current=document.activeElement;
    if(event.key==='Enter'&&current===query){
      event.preventDefault();list.firstElementChild?.click();
    }
    if(!['ArrowUp','ArrowDown'].includes(event.key))return;
    event.preventDefault();
    const up=event.key==='ArrowUp';
    const next=current===query?(up?list.lastElementChild:list.firstElementChild):
      (up?current.previousElementSibling:current.nextElementSibling);
    (list.contains(next)?next:query).focus();
  });
  document.addEventListener('keydown',e=>{
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){
      e.preventDefault();
      if(!dialog.open)openFinder();
    }
  });
})();
