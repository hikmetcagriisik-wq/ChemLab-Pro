const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const R=require('../public/rd-engine');
function render(d){
 class Node {
   constructor(tag){this.tag=tag;this.children=[];this.textContent='';this.id='';this.attributes={};}
   setAttribute(name,value){this.attributes[name]=String(value);}
   append(...children){this.children.push(...children);}
   replaceChildren(...children){this.children=children;}
 }
 const context={window:{},document:{readyState:'loading',addEventListener(){},createElement:tag=>new Node(tag)},ChemRD:R};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../public/expert-panel.js'),'utf8'),context);
 const node=new Node('root');context.window.ChemExpert.render(node,d,'all',1);
 const find=(n,tag)=>[...(n.tag===tag?[n]:[]),...n.children.flatMap(c=>find(c,tag))];
 const text=n=>[String(n.textContent),...n.children.map(text)].join(' ');
 return {node,find,text};
}
const format=n=>Number(n.toPrecision(8)).toLocaleString('tr-TR',{maximumSignificantDigits:8});
test('compact results show all ranked 100 kg recipes, even when active batch differs',()=>{
 for(const q of ['E150A','E150B','E150C','E150D','Cajun çeşnisi','Gazoz için koyu mor']){
  const d=R.localReport(R.intent(q));d.brief.basisKg=250;
  const ranked=R.rankedOptions(d),{node,find,text}=render(d),tables=find(node,'table');
  assert.equal(tables.length,ranked.length,q);assert.ok(tables.length>0,q);
  for(const [idx,table] of tables.entries()){
   const f=ranked[idx].f,head=table.children[0].children[0];
   assert.deepEqual(head.children.map(c=>c.textContent),['Hammadde','Oran (%)','Miktar (kg)']);
   assert.equal(table.children[1].children.length,f.rows.length);
   const total=table.children[2].children[0].children;
   assert.equal(total[2].textContent,ranked[idx].selectable?'100':'—',q);
   for(const [j,row] of f.rows.entries()){
    const cells=table.children[1].children[j].children;
    assert.equal(cells[0].textContent,row.name);
    assert.equal(cells[1].textContent,format(row.pct));
    assert.equal(cells[2].textContent,ranked[idx].selectable?format(row.pct):'—');
   }
  }
  assert.equal(find(node,'section').filter(s=>s.attributes['aria-label']==='Araştırma özeti').length,1,q);
  assert.match(text(node),/Çevrimdışı çalışma · canlı araştırma yapılmadı/);
  assert.doesNotMatch(text(node),/Neden kullanılır\?|Üretim adımlarını incele|Reaktör kütle dengesi/);
  if(q.startsWith('E150'))assert.match(text(node),/nihai ürün reçetesi değil/);
 }
});
test('compact view does not treat unbalanced or rejected drafts as usable',()=>{
 const d=R.localReport(R.intent('Cajun çeşnisi'));d.report.formulations[0].balanced=false;d.audit={verdict:'reject'};
 const {node,text,find}=render(d);
 assert.match(text(node),/Denetim reddetti/);
 const invalid=find(node,'table').find(t=>t.children[2].children[0].children[2].textContent==='—');
 assert.ok(invalid);
 assert.ok(invalid.children[1].children.every(r=>r.children[2].textContent==='—'));
});
