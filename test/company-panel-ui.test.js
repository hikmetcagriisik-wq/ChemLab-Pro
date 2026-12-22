'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
class Element{
 constructor(tag){this.tag=tag;this.children=[];this.style={};this.value='';this.isConnected=true;this._text='';}
 append(...items){this.children.push(...items)}
 add(item){this.append(item)}
 replaceChildren(...items){this.children=items;this._text=''}
 get textContent(){return this._text+this.children.map(c=>c.textContent||'').join(' ')}
 set textContent(v){this._text=String(v);this.children=[]}
 querySelector(tag){return this.find(n=>n.tag===tag)}
 find(fn){for(const c of this.children){if(fn(c))return c;const nested=c.find?.(fn);if(nested)return nested}return null}
 scrollIntoView(){}
}
function fixture(){
 const handlers={},reference={id:'synthetic',title:'Synthetic record',source:{doc:'A',page:1},status:'table',basis:'synthetic input',phases:['water'],ingredients:['Curcumin powder','Water'],rows:[{name:'Curcumin powder',pct:10},{name:'Water',pct:90}],steps:['Synthetic process step'],notes:['Synthetic note']};
 const data={configured:true,references:[reference],materials:[],methods:[{title:'Synthetic method',source:{doc:'A',page:2},steps:['Synthetic measurement'],notes:[]}]};
 let token='synthetic-token',fetches=0;
 const ctx=vm.createContext({document:{createElement:t=>new Element(t),getElementById:()=>({value:''}),addEventListener:(n,f)=>handlers[n]=f},sessionStorage:{getItem:()=>token},fetch:async()=>{fetches++;return {ok:true,json:async()=>data}},AbortSignal,Option:class extends Element{constructor(label,value){super('option');this.textContent=label;this.value=value}},queueMicrotask});
 vm.runInContext(fs.readFileSync(require.resolve('../public/company-panel'),'utf8'),ctx);
 return {ui:ctx.ChemCompany,handlers,reference,fetches:()=>fetches,clearToken:()=>{token='';handlers.change({target:{id:'apiAccessToken'}})}};
}
test('private pilot opens once, follows the same project, shows process and QC, and clears on token change',async()=>{
 const F=fixture(),project={},intent={target:'colorant',color:'yellow'},recipe={targetPhase:'water',rows:F.reference.rows,title:'Synthetic candidate'};
 const open=async(stage,p=project)=>{const parent=new Element('section');await F.ui.open(parent,intent,recipe,stage,100,p,[recipe]);return parent};
 const a=await open(0);assert.match(a.textContent,/Doğrudan incelenebilen arşiv referansı/);
 const choose=a.find(n=>n.tag==='button'&&n.textContent==='Arşiv reçetesiyle ayrı pilot aç');assert.ok(choose);choose.onclick();
 assert.match(a.textContent,/Arşivden seçili pilot/);assert.match(a.textContent,/Önerilen üç noktalı pilot/);
 const b=await open(1);assert.match(b.textContent,/Arşivden seçili pilot/);assert.match(b.textContent,/Seçili pilotla yüzde farkı/);
 const amount=b.find(n=>n.tag==='input'&&n.value==='100');amount.value='2.5';amount.oninput();assert.match(b.textContent,/2,5 kg/);
 const c=await open(2);assert.match(c.textContent,/Synthetic process step/);assert.match(c.textContent,/Arşivden seçili pilot/);
 const d=await open(3);assert.match(d.textContent,/Synthetic measurement/);
 assert.equal(F.fetches(),1);
 const other=await open(1,{});assert.doesNotMatch(other.textContent,/Arşivden seçili pilot/);
 F.clearToken();assert.doesNotMatch(d.textContent,/Synthetic record/);assert.match(d.textContent,/Erişim değişti/);
 const locked=await open(1);assert.match(locked.textContent,/erişim anahtarını gir/);
});
