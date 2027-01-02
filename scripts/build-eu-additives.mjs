// Rebuilds public/eu-additives.json from the European Commission's open download of the EU food additive database
// (Annex II of Regulation (EC) No 1333/2008). Usage: node scripts/build-eu-additives.mjs [downloaded-file]
import fs from 'node:fs';
const URL_='https://api.datalake.sante.service.ec.europa.eu/food-additives/download?format=json&api-version=v2.0';
const raw=process.argv[2]?fs.readFileSync(process.argv[2],'utf8'):await (await fetch(URL_,{signal:AbortSignal.timeout(300000)})).text();
const rows=raw.split('\n').filter(l=>l.trim()).map(l=>JSON.parse(l));
if(rows.length<10000)throw Error('İndirme eksik: '+rows.length+' satır');
const clean=s=>String(s??'').replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&#39;|&rsquo;/g,'’').replace(/\s+/g,' ').trim();
const num=id=>Number(String(id).split('-').pop());
const codeOf=s=>{const c=clean(s).replace(/^E\s*/i,'').replace(/\s+/g,'').toLowerCase();return c||null};
const items=new Map();for(const r of rows)if(!items.has(r.policy_item_code))items.set(r.policy_item_code,r);
const isGroup=r=>r.additive_is_a_group==='YES';
const groupKey=r=>/^group /i.test(clean(r.additive_e_code))?clean(r.additive_e_code).split(' ')[1]:codeOf(r.additive_e_code);
const groups={},byId=new Map();
for(const r of items.values())if(isGroup(r)&&r.additive_e_code){const k=groupKey(r);groups[k]={n:clean(r.additive_name),r:[]};byId.set(num(r.policy_item_code),k)}
// Members that only exist inside a group have no rows of their own; Annex II Part C names them by E number.
const EXTRA={'150b':['150a-d','150a,b,d','II'],'150d':['150a-d','150a,b,d','II'],'132':['III'],'343':['338-341,e343ande450-452'],'474':['473-474'],'481':['481-482'],'482':['481-482'],'491':['491-495'],'494':['491-495'],'495':['491-495']};
const add=(codes,key)=>codes.forEach(c=>(EXTRA[c]??=[]).includes(key)||EXTRA[c].push(key));
add(['202'],'200-202');add(['202'],'200-202;214-219');add(['202'],'200-213');add(['202'],'200-219');
add(['210','211','212','213'],'210-213');add(['210','211','212','213'],'200-213');add(['210','211','212','213'],'200-219');
add(['214','215','218','219'],'200-202;214-219');add(['214','215','218','219'],'200-219');
add(['220','221','222','223','224','226','227','228'],'220-228');add(['249','250'],'249-250');add(['251','252'],'251-252');add(['280','281','282','283'],'280-283');
add(['310','319','320'],'310-320');add(['310','319','320'],'310-321');add(['355','356','357'],'355-357');add(['432','433','434','435','436'],'432-436');
add(['521','522','523'],'520-523');add(['535','536','538'],'535-538');add(['620','621','622','623','624','625'],'620-625');add(['626','627','628','629','630','631','632','633','634','635'],'626-635');
add(['420','953','965','966','967'],'IV');
add(['351','352','417','425','462','469','508','513','514','515','516','529','570','574','1103','620','621','622','623','624','625','626','627','628','629','630','631','632','633','634','635'],'I');
const additives={},text=[],textAt=new Map(),cats={};
const t=s=>{const v=clean(s);if(!v||v==='None')return null;if(!textAt.has(v)){textAt.set(v,text.length);text.push(v)}return textAt.get(v)};
const idOfGroup=new Map([...byId]);
for(const r of items.values()){
 if(isGroup(r))continue;const c=codeOf(r.additive_e_code);if(!c||c==='none'||c.includes('–'))continue;
 const a=additives[c]??={n:clean(r.additive_name),g:[],r:[]};
 for(const id of String(r.member_of_groups??'').split(',').filter(Boolean)){const k=idOfGroup.get(num(id));if(k&&!a.g.includes(k))a.g.push(k)}
}
for(const r of items.values()){
 if(!isGroup(r)||!r.additive_e_code)continue;const k=groupKey(r);
 for(const id of String(r.group_members??'').split(',').filter(Boolean)){const m=items.get('POL-FAD-IMPORT-'+num(id));const c=m&&codeOf(m.additive_e_code);if(c&&additives[c]&&!additives[c].g.includes(k))additives[c].g.push(k)}
}
for(const [c,list] of Object.entries(EXTRA)){const a=additives[c]??={n:null,g:[],r:[]};for(const k of list){if(!groups[k])throw Error('Bilinmeyen grup '+k);if(!a.g.includes(k))a.g.push(k)}}
const seen=new Set();let latest='';
// Dated conditions: a period that has ended is dropped, a start date that has passed is no longer worth showing.
const MONTHS=['january','february','march','april','may','june','july','august','september','october','november','december'];
const day=(d,m,y)=>y+'-'+String(MONTHS.indexOf(m.toLowerCase())+1).padStart(2,'0')+'-'+d.padStart(2,'0');
const TODAY=new Date().toISOString().slice(0,10),DATE='(\\d{1,2})\\s+('+MONTHS.join('|')+')\\s+(\\d{4})';
const ended=v=>{const m=clean(v).match(new RegExp('period of application\\s*:\\s*[^.;]*?\\b(?:until|to)\\s+'+DATE,'i'));return !!m&&day(m[1],m[2],m[3])<TODAY};
const current=v=>clean(v).replace(new RegExp('\\s*period of application\\s*:\\s*(?:from|form)\\s+'+DATE+'[’\';.]*','i'),(all,d,m,y)=>day(d,m,y)<=TODAY?'':all).trim();
for(const r of rows){
 const cat=clean(r.food_category_level);if(!cat||cat==='None')continue;cats[cat]??=clean(r.food_category);
 const d=String(r.legislation_pub_date??'').split('/').reverse().join('-');if(d>latest)latest=d;
 const target=isGroup(r)?groups[groupKey(r)]:additives[codeOf(r.additive_e_code)];if(!target)continue;
 if(ended(r.restriction_comment)||ended(r.restriction_note))continue;
 const row=[cat,r.restriction_type==='quantum satis'?0:r.restriction_type==='ML'?1:2,r.restriction_value===null||r.restriction_value==='None'?null:clean(r.restriction_value),['mg/kg','mg/l','mg/dm²'].indexOf(r.restriction_unit),t(current(r.restriction_comment)),t(current(r.restriction_note))];
 const key=r.policy_item_code+JSON.stringify(row);if(!seen.has(key)){seen.add(key);target.r.push(row)}
}
const out={source:'European Commission · Food and Feed Information Portal, food additives database',url:URL_,licence:'© European Union, CC BY 4.0',retrieved:new Date().toISOString().slice(0,10),latestAct:latest,cats,text,additives,groups};
fs.writeFileSync('public/eu-additives.json',JSON.stringify(out));
console.log('katkı',Object.keys(additives).length,'grup',Object.keys(groups).length,'kategori',Object.keys(cats).length,'metin',text.length,'son mevzuat',latest,'boyut',fs.statSync('public/eu-additives.json').size);
