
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
  // Keep the original tab elements, their IDs, data attributes and listeners.
  const groups=[
    {name:'Ürün geliştirme',tabs:['design','rnd','food']},
    {name:'Üretim ve kalite',tabs:['prod','extract','qc']},
    {name:'Bilgi ve arşiv',tabs:['catalog','knowledge','archive']},
    {name:'Müşteri ve proje',tabs:['sales','projects','report']}
  ];
  const rail=nav[0]?.parentElement;
  const allGrouped=groups.flatMap(g=>g.tabs);
  if(location.hash!=='#laboratuvar'&&rail&&nav.length===allGrouped.length+1&&allGrouped.every(id=>nav.some(n=>n.dataset.tab===id))){
    rail.querySelectorAll('.nav-label').forEach(n=>n.remove());
    rail.classList.add('groupedNavigation');
    const sections=[];
    for(const g of groups){
      const group=document.createElement('details'),title=document.createElement('summary');
      group.className='navGroup';title.textContent=g.name;group.append(title);
      for(const id of g.tabs)group.append(nav.find(n=>n.dataset.tab===id));
      rail.append(group);sections.push(group);
    }
    function syncSection(){
      const active=nav.find(n=>n.classList.contains('active'));
      const owner=active?.closest('.navGroup');
      for(const g of sections){g.classList.toggle('containsActive',g===owner);if(g===owner)g.open=true;}
    }
    new MutationObserver(syncSection).observe(rail,{subtree:true,attributes:true,attributeFilter:['class']});
    syncSection();
  }
  const finder=byId('findTool');
  finder.querySelector('span').textContent='Bölümler ve araçlar';
  const fold=value=>value.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/ı/g,'i').replace(/[^a-z0-9]+/g,' ').trim();
  const records=[...shortcuts,...nav,byId('floatingAiToggle')].map(button=>({
    button,
    text:fold([button.querySelector('strong')?.textContent,button.querySelector('small')?.textContent,button.textContent,button.dataset.terms,
      button.id==='floatingAiToggle'?'AI OpenAI sohbet':button.dataset.tab==='dashboard'?'stüdyo genel bakış yeni çalışma':''].join(' '))
  }));
  function jump(button){
    const field=byId(button.dataset.jump);
    const tab=nav.find(n=>n.dataset.tab===button.dataset.section);
    if(!field||!tab)return;
    if(window.ChemExpert?.openTool)window.ChemExpert.openTool(tab.dataset.tab,field.id);else tab.click();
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
    const matching=records.filter(r=>terms.every(t=>r.text.includes(t)));
    const ordered=query.value.trim()? [{name:'',entries:matching}]:[
      {name:'Çalışma stüdyosu',entries:matching.filter(r=>r.button.dataset.tab==='dashboard')},
      ...groups.map(g=>({name:g.name,entries:matching.filter(r=>g.tabs.includes(r.button.dataset.tab))})),
      {name:'Hesap araçları',entries:matching.filter(r=>r.button.dataset.jump)},
      {name:'Danışman',entries:matching.filter(r=>r.button.id==='floatingAiToggle')},
      {name:'Diğer',entries:matching.filter(r=>!r.button.dataset.jump&&r.button.dataset.tab&&r.button.dataset.tab!=='dashboard'&&!allGrouped.includes(r.button.dataset.tab))}
    ];
    let count=0;
    for(const section of ordered){
      if(!section.entries.length)continue;
      if(section.name){const heading=document.createElement('h3');heading.className='finderGroup';heading.textContent=section.name;list.append(heading);}
      for(const {button} of section.entries){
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
        if(button.dataset.tab==='dashboard'&&location.hash!=='#laboratuvar'&&document.querySelector('.rdHeaderStudio'))document.querySelector('.rdHeaderStudio').click();
        else if(button.dataset.tab&&window.ChemExpert?.openTool)window.ChemExpert.openTool(button.dataset.tab);
        else button.click();
        if(button.dataset.tab&&button.dataset.tab!=='dashboard')byId('deskTitle').focus({preventScroll:true});
      };
      list.append(item);count++;
      }
    }
    list.scrollTop=0;
    byId('toolCount').textContent=count?count+' sonuç':'Eşleşme yok. Başka bir araç adı deneyin.';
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
      event.preventDefault();list.querySelector('button')?.click();
    }
    if(!['ArrowUp','ArrowDown'].includes(event.key))return;
    event.preventDefault();
    const up=event.key==='ArrowUp';
    const buttons=[...list.querySelectorAll('button')],i=buttons.indexOf(current);
    const next=current===query?(up?buttons.at(-1):buttons[0]):buttons[i+(up?-1:1)];
    (next||query).focus();
  });
  document.addEventListener('keydown',e=>{
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){
      e.preventDefault();
      if(!dialog.open)openFinder();
    }
  });
})();
