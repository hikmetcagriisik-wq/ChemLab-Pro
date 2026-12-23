'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {existsSync,readFileSync,mkdtempSync,rmSync}=require('node:fs');
const {execFile}=require('node:child_process');
const {promisify}=require('node:util');
const {tmpdir}=require('node:os');
const {join}=require('node:path');
const express=require('express');
const chrome=process.env.BROWSER_PATH||'/usr/bin/google-chrome';

// Inject only into this loopback test fixture. Test synthetic offline projects.
function scenario(){
 window.addEventListener('load',()=>{
  const result=document.createElement('output');
  document.body.prepend(result);
  const expect=(value,label)=>{if(!value)throw Error(label)};
  try{
   const brief=document.querySelector('#universalBrief');
   brief.value='Siyah havuç ekstraksiyonu';
   brief.dispatchEvent(new Event('input'));
   document.querySelector('.rdActions .rdLocal').click();
   const studio=document.querySelector('#expertProjectOut');
   const el=s=>studio.querySelector(s);
   const stage=n=>{
    const main=[0,1,2,3,4,3,4][n];
    expect(studio.querySelectorAll('.expertStep').length===5,'five groups');
    studio.querySelectorAll('.expertStep')[main].click();
    if(n>4)studio.querySelectorAll('.rdToolLinks button')[1].click();
    if(n===6)expect(studio.textContent.includes('Net maliyet'),'economics');
    if(n===5)expect(studio.textContent.includes('Pazar ve nihai'),'market');
    expect(el('.expertStep.current')===studio.querySelectorAll('.expertStep')[main],'stage '+n);
    expect(document.documentElement.scrollWidth<=innerWidth+2,'overflow '+innerWidth+' stage '+n+' width '+document.documentElement.scrollWidth);
   };
   expect(studio.querySelectorAll('.rdOptionGrid .expertOption').length>=3,'alternatives');
   expect(el('.rdSimple')&&!el('.rdFold').open,'simple');
   stage(0);stage(1);
   studio.querySelectorAll('.rdRecipeChip')[1].click();
   const card=el('.expertRecipe:not([hidden])');
   const table=card.querySelector('.expertTable');
   expect([...table.querySelectorAll('thead th')].map(x=>x.textContent).join('|')==='Hammadde|Oran (%)|Miktar (kg)','compact columns');
   expect([...table.tBodies[0].rows].every(x=>x.cells.length===3&&!x.querySelector('details,small')),'ingredient-only rows');
   expect(table.tFoot.rows[0].cells[1].textContent==='100'&&table.tFoot.rows[0].cells[2].textContent==='100','100 kg default');
   expect([...table.tBodies[0].rows].every(x=>x.cells[1].textContent===x.cells[2].textContent),'100 kg equals percent');
   expect(!card.querySelector('.rdFold').open,'collapsed notes');
   const input=card.querySelector('input');
   input.value='200';input.dispatchEvent(new Event('input'));
   expect(table.tFoot.rows[0].cells[2].textContent==='200','scale total');
   [...card.querySelectorAll('button')].find(x=>x.textContent==='100 kg’a dön').click();
   expect(input.value==='100'&&table.tFoot.rows[0].cells[2].textContent==='100','reset 100 kg');
   input.value='25';input.dispatchEvent(new Event('input'));
   el('.rdDensity').click();
   expect(card.querySelector('.rdFold').open&&input.value==='25','preserve batch');
   el('.rdDensity').click();
   [...card.querySelectorAll('button')].find(x=>x.textContent.includes('prosese geç')).click();
   expect(el('.expertSelected').textContent.includes('25 kg')&&el('.expertSelected').textContent.includes('İki fraksiyon'),'selected batch');
   stage(2);el('.rdRead input').click();stage(3);
   expect(studio.textContent.includes('Üretim föyü'),'sheet');
   const recovery=[...studio.querySelectorAll('details')].find(x=>x.firstElementChild?.textContent.startsWith('Parti kurtarma'));
   const fields=recovery.querySelectorAll('input');fields[0].checked=true;
   [100,15,12,100,125].forEach((v,j)=>fields[j+1].value=v);recovery.querySelector('button').click();
   expect(recovery.textContent.includes('+25 kg'),'pilot correction');
   expect(!el('.rdRead input').checked,'independent QC');
   stage(2);expect(el('.rdRead input').checked,'retain progress');
   for(const n of [4,5,6])stage(n);
   brief.value='Waffle kreması için yağda çözünür Antep fıstığı yeşili';
   brief.dispatchEvent(new Event('input'));
   document.querySelector('.rdActions .rdLocal').click();
   stage(1);
   const change=el('[aria-label="AI değişiklik talebi"]');
   expect(change&&change.closest('details').open,'recipe AI');
   const tools=[...studio.querySelectorAll('details')].find(x=>x.firstElementChild.textContent==='Danışman, renk tonu ve arşiv araçları');
   expect(tools&&!tools.open&&tools.contains(change),'simple recipe and retained AI');tools.open=true;
   const press=label=>[...studio.querySelectorAll('button')].find(x=>x.textContent===label).click();
   press('Daha sarı');expect(change.value.includes('sarı'),'tone chip');
   press('Seç ve renk tonu ayarla');
   expect([...studio.querySelectorAll('details[open]')].some(x=>x.firstElementChild.textContent.includes('Renk danışmanı · ne eklemeliyim?')),'tone shortcut');
   const advisor=el('.colourAdvisor');
   expect(advisor.open&&advisor.textContent.includes('Tarihli referans'),'advisor history');
   advisor.querySelector('textarea').value='Daha sarı olsun';
   [...advisor.querySelectorAll('button')].find(x=>x.textContent==='Danışmana sor · ücretsiz').click();
   expect(advisor.textContent.includes('Lutein ester OS')&&advisor.textContent.includes('Danışman · yerel'),'advisor local oil direction');
   expect(document.documentElement.scrollWidth<=innerWidth+2,'advisor overflow');
   stage(2);expect(el('[aria-label="AI değişiklik talebi"]').closest('details').open,'process AI');
   result.textContent='pass '+innerWidth;
  }catch(e){result.textContent=String(e)+' '+e.stack.slice(0,220)}
  result.id='focus-result';
 });
}

test('studio focus, batch handoff, review progress and mobile layout',{skip:!existsSync(chrome)},async t=>{
 const app=express();
 const html=readFileSync('public/index.html','utf8').replace('</body>',()=>'<script>('+scenario.toString()+')()</script></body>');
 app.get('/case',(_,res)=>res.send(html));
 app.get('/',(req,res)=>res.send('<!doctype html><iframe width="'+Number(req.query.w)+'" height="844" src="/case" onload="document.body.append(this.contentDocument.getElementById(&quot;focus-result&quot;))"></iframe>'));
 app.use(express.static('public'));
 const server=app.listen(0,'127.0.0.1');
 await new Promise(resolve=>server.once('listening',resolve));
 t.after(()=>server.close());
 for(const w of [390,320,1440]){
  const profile=mkdtempSync(join(tmpdir(),'studio-'));
  try{
   const args=['--headless','--disable-gpu','--disable-background-networking','--disable-dev-shm-usage','--no-first-run','--user-data-dir='+profile,'--window-size='+w+',900','--dump-dom','http://127.0.0.1:'+server.address().port+'/?w='+w];
   if(process.env.GITHUB_ACTIONS)args.unshift('--no-sandbox');
   const {stdout}=await promisify(execFile)(chrome,args,{timeout:30000,maxBuffer:12000000});
   const status=stdout.match(/<output id="focus-result">([^<]*)/);
   assert.equal(status?.[1]||'missing output','pass '+w);
   t.diagnostic(status[1]);
  }finally{rmSync(profile,{recursive:true,force:true,maxRetries:3})}
 }
});
