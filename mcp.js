'use strict';
// MCP endpoint (stateless Streamable HTTP). Pure local calculations: no model call, no private archive.
// Only masa_yaz writes, and only into a short-lived anonymous room the person opened in the app.
const C=require('./public/ingredient-catalog'),L=require('./public/column-line'),M=require('./public/mentor'),H=require('./public/hybrid'),R=require('./room'),S=require('./public/studio'),W=require('./team'),V=require('./public/evidence'),F=require('./public/factory'),X=require('./public/dossier.js'),G=require('./public/guide'),A=require('./public/aroma');
const VERSIONS=['2025-11-25','2025-06-18','2025-03-26'];
const NOTE='Genel başlangıç taslağıdır. Laboratuvar denemesi, lot analizi ve resmî mevzuat kontrolü gerekir.';
const str=(description,extra={})=>({type:'string',description,maxLength:4000,...extra}),num=(description,minimum,maximum)=>({type:'number',description,minimum,maximum});
const obj=(properties,required=[])=>({type:'object',properties,required,additionalProperties:false});
const list=(description)=>({type:'array',description,minItems:0,maxItems:6,items:{type:'string',maxLength:700}});
const arr=(description,properties,required,minItems,maxItems)=>({type:'array',description,minItems,maxItems,items:obj(properties,required)});
const strip=r=>({ad:r.title,uyum:r.fit,eKodsuz:r.clean,değerlendirme:{genel:r.evaluation.total,puanlar:Object.fromEntries(r.evaluation.scores.map(s=>[s.name,s.score])),nedenOnaylandı:r.evaluation.why,riskVeÇözüm:r.evaluation.solutions.map(x=>({risk:x.risk,çözüm:x.fix}))},teknikDeğerler:Object.fromEntries(r.spec||[]),...r.sheet?.strengthText?{renkGücü:{güç:r.sheet.strengthText,hesap:r.sheet.math,hamMadde:r.sheet.raw,dereceler:(r.sheet.grades||[]).map(x=>({ad:x.name,güç:x.strength,doz_g_kg:x.dose})),başkaTaşıyıcılar:(r.sheet.systems||[]).filter(x=>!x.now).map(x=>({ad:x.name,neZaman:x.when,reçete:x.rows.map(y=>({madde:y.name,yüzde:y.pct}))})),...r.sheet.keeping?{dayanım:{suAktivitesi:Number(r.sheet.keeping.aw.toFixed(2)),açıklama:r.sheet.keeping.text}}:{},...r.sheet.read?{spektrofotometre:r.sheet.read.text}:{}}}:{},...r.own?{konsantredenÜrün:{ad:r.own.title,güç:r.own.strength,reçete:r.own.rows.map(y=>({madde:y.name,yüzde:y.pct})),not:r.own.note}}:{},artılar:r.good,uyarılar:r.bad,biçim:r.kind,doz:r.dose,...r.glass?{bardaktaTahminiRenk:{ton:r.glass.name,hedefUzaklığı:r.glass.off,lab:r.glass.doses.map(x=>({g_kg:x.g,lab:x.lab})),...r.glass.fade?{maviYüzde30Solarsa:r.glass.fade.name}:{},not:'Hesap tahmini, ölçüm değil'}}:{},...r.use?{müşteriKullanımı:{kullanımYeri:r.use.app,eklemeAnı:r.use.when}}:{},...r.plant?{üretimProsesi:r.plant.rows.map(([a,b,c])=>({aşama:a,ayar:b,kabul:c})),beklenenÇıktı:r.plant.out+' kg, '+r.plant.loss}:{},reçete:r.rows.map(x=>({kimlik:x.id,madde:x.name,yüzde:x.pct,kg:Number(x.kg.toPrecision(6)),işlev:x.role})),...r.advice?.length?{uzmanNotları:r.advice.map(x=>({konu:x.tag,not:x.text,...x.source?{kaynak:x.source[1]}:{}}))}:{},maddelerNeİşeYarar:(r.teach||[]).map(x=>({madde:x.name,nedir:x.what,görevleri:x.duties,nedenBuOran:x.why,azOlursa:x.low,çokOlursa:x.high})),adımlar:r.steps,ekipman:r.equipment,riskler:r.risks,kontroller:r.checks,doz:r.dose,denetim:r.review.map(a=>({uzman:a.name,düzey:a.level,notlar:a.notes.map(n=>n.text)}))});
// Stateless: the whole dossier travels with the conversation, nothing is stored on the server.
function dossier(a){
 let d;
 if(a.dosya){let raw;try{const s=a.dosya;raw=JSON.parse(s.slice(s.indexOf('{'),s.lastIndexOf('}')+1))}catch{}d=X.restore(raw);if(!d)throw Error('DOSYA metni okunamadı. Son yanıttaki metni eksiksiz verin.')}
 else{if(!a.talep)throw Error('Yeni ürün için talep, devam için dosya gerekli.');const m=M.design(a.talep),i=(a.secenek||1)-1;if(m.brief.family!=='colour')throw Error('Ürün dosyası renklendirici içindir. Rengi ve kullanılacağı ürünü yazın.');if(!Number.isInteger(i)||!m.routes[i])throw Error('Bu seçenek yok. 1 ile '+m.routes.length+' arasında seçin.');d=X.create(m,i,{market:a.pazar||'TR'})}
 if(a.dosya&&a.pazar&&a.pazar!==d.market){d.market=a.pazar;delete d.data.rule}
 if(a.olcumler){
  if(!a.asama)throw Error('Ölçümlerin aşamasını yazın.');const lot=['pilot','lot'].includes(a.asama),q=lot?X.lotFields(d).filter(x=>!x.opt):X.fields(d,a.asama),o=lot?{}:{...d.data[a.asama]};
  for(const m of a.olcumler){const k=q.find(x=>x.key===m.alan);if(!k)throw Error('Bilinmeyen alan: '+m.alan.slice(0,40)+'. Kullanılabilir: '+q.map(x=>x.key).join(', '));
   if(k.type==='pick'&&!k.options.some(x=>x[0]===m.deger))throw Error(m.alan+' için seçenekler: '+k.options.map(x=>x[0]).filter(Boolean).join(', '));if(k.type==='num'&&X.num(m.deger)===null||k.type==='lab'&&!X.lab(m.deger)||k.type==='series'&&!X.series(m.deger))throw Error(m.alan+' değeri okunamadı.');o[m.alan]=k.type==='text'&&!lot?'yazıldı':m.deger}
  if(lot){if(a.asama==='lot'&&!X.decide(d).production.ok)throw Error('Üretim kararı çıkmadan üretim lotu yazılamaz. Pilot partiyi asama: pilot ile yazın.');const no=String(d.lots.length+1);o.no=no;const r=X.lot(d,o);if(r.state==='part')throw Error(r.say.join(' '));d.lots.push({...o,type:a.asama,version:d.version});d.last={karar:r.name,bulgu:r.say,yapılacak:r.todo}}else d.data[a.asama]=o;
 }
 const last=d.last;delete d.last;
 let colour=X.result(d,'colour'),applied=null;if(a.duzeltmeyi_uygula){if(colour.rows){applied=colour.why;d=X.revise(d,colour.rows,colour.why)}else if(colour.doses){applied='Yeni dozlar: '+colour.doses.join(' – ')+' g/kg';d=X.redose(d,colour.doses)}else throw Error('Uygulanacak bir düzeltme yok.');colour=X.result(d,'colour')}
 const r=X.decide(d),n=r.now,ask=n&&n.id!=='price'?(n.id==='pilot'?X.lotFields(d).filter(q=>q.key!=='no'&&!q.opt):X.fields(d,n.id).filter(q=>!q.limit)).map(q=>({alan:q.key,soru:q.label,...q.opt?{isteğeBağlı:true}:{},...q.options?{seçenekler:Object.fromEntries(q.options.filter(x=>x[0]))}:{},...q.hint?{örnek:q.hint}:{}})):[];
 return {...X.facts(X.snapshot(d)),uygulananDüzeltme:applied,önerilenDüzeltme:colour.rows?colour.why:colour.doses?'Dozları '+colour.doses.join(' – ')+' g/kg yap':null,sonLot:last||null,
  sıradaki:n&&{aşama:n.id,ad:n.name,bulgu:n.say,yapılacak:[...n.todo,...n.id==='price'?['Maliyet ve fiyatı ChemLab uygulamasındaki ürün dosyasında hesaplayın, fiyat sohbete yazılmaz.']:n.guide],sorulacaklar:ask},aynıAndaSürenler:r.also,satışKararı:r.sale.ok?'uygun':'hazır değil',satışEksikleri:r.sale.missing,DOSYA:JSON.stringify(X.snapshot(d)),not:'Yeni DOSYA metnini sonraki çağrıda aynen kullanın ve konuşma bitince kullanıcıya verin. '+NOTE};
}
const TOOLS={
 tasarla:{title:'Ürün tasarla',description:'Tek cümleden renklendirici, çeşni, aroma verici, parlatıcı veya ekstraksiyon için tam deneme reçeteleri, üretim prosesi, riskler ve uzman denetimi üretir. Renklendirici talebinde yazılan gıda müşterinin ürünüdür, yalnız renklendirici reçetesi verin. Şirket adı veya gizli reçete göndermeyin.',
  schema:obj({talep:str('Örnek: gazoz için koyu mor sıvı renklendirici'),secenek:num('Kaç seçenek dönsün (1-8)',1,8),hammadde_gucu:num('İsteğe bağlı: ilk seçenekteki renk ham maddesinin analiz gücü (% pigment veya CU)',.001,1e6),urun_gucu:num('İsteğe bağlı: istenen ürün renk gücü (aynı birim)',.0001,1e6)},['talep']),
  run:a=>{const d=M.design(a.talep);if(a.hammadde_gucu||a.urun_gucu)d.routes[0]=M.rework(d,0,{assay:a.hammadde_gucu,target:a.urun_gucu});return {istediğinizinCevabı:d.answers.map(x=>({konu:x.ask,durum:x.tone==='ok'?'uygun':'dikkat',cevap:x.text})),varsayımlar:d.assumed,elenenler:d.rejected.slice(0,6).map(x=>({ad:x.title,neden:x.why[0]})),seçenekler:d.routes.slice(0,Math.round(a.secenek||3)).map(strip),...d.ideas.length?{alternatifÜrünler:d.ideas.map(x=>({ürün:x.title,nedir:x.what,nedenİyi:x.better,dikkat:x.watch,reçete:x.rows.map(y=>({malzeme:y.name,yüzde:y.pct}))}))}:{},bulgular:V.facts([...new Set(d.routes.slice(0,3).flatMap(r=>V.topics(r,d.brief)))].slice(0,4)).map(x=>({bulgu:x.text,kaynak:x.url,düzey:'özet, tam metin okunmadı'})),not:NOTE}}},
 tasarim_dogrula:{title:'Kendi tasarımını doğrula',description:'Sizin boş sayfadan kurduğunuz reçeteyi ürün hedefine göre denetler: ton, pH, ısı, faz, emülgatör, doz, izin ve toplam %100. Düzeltilebilen hatayı düzeltir, kalanını nedeniyle reddeder, doz ve ürün denemesi hesaplar. Reçeteyi kullanıcıya yazmadan önce çağırın. Kimlikleri hammadde_ara verir. Gizli reçete göndermeyin.',
  schema:obj({talep:str('Hedef cümle, örnek: yoğurt için pembe renklendirici'),ad:str('Tasarımın kısa adı',{maxLength:90}),bicim:{type:'string',enum:['water','ow','solubil','wo','oil','susp','dry','glaze-water','glaze-oil','glaze-emulsion','glaze-dry','spray']},recete:arr('Reçete, toplam 100',{kimlik:str('Madde kimliği'),yuzde:num('Yüzde k/k',0,100),neden:str('Kısa neden',{maxLength:300})},['kimlik','yuzde'],1,20)},['talep','bicim','recete']),
  run:a=>{const d=M.parse(a.talep);if(d.family==='extraction')throw Error('Ekstraksiyon için kolon_hatti aracını kullanın.');const p=S.proposal({recipes:[{title:a.ad||'Tasarım',kind:a.bicim,rows:a.recete.map(x=>({id:x.kimlik,pct:x.yuzde,why:x.neden}))}]}),j=S.judge(p,d,{by:'Öneri'}),r=j.routes[0];
   return {geçti:!!r,varsayımlar:d.assumed,...r?{düzeltilenler:r.corrected||[],sonuç:strip(r)}:{redNedeni:j.rejected.flatMap(x=>x.why)},not:NOTE}}},
 hammadde_ara:{title:'Hammadde ara',description:'Genel gıda hammaddesi kataloğunda işlev, pH, ısı, deneme aralığı ve izin uyarılarını arar.',
  schema:obj({sorgu:str('Ad, E kodu veya işlev'),grup:{type:'string',enum:Object.keys(C.GROUPS)}},['sorgu']),
  run:a=>{const hit=C.search(a.sorgu,{group:a.grup||'',limit:25}),one=G.find(a.sorgu)||hit.length===1&&G.material(hit[0].id);return {...one?{rehber:G.brief(one)}:{},sonuçlar:hit.map(x=>({id:x.id,ad:x.name,kod:x.code,grup:C.GROUPS[x.group],pH:x.ph,enYüksekC:x.maxC,denemeYüzde:x.pilot,izin:C.EU[x.eu],işlev:x.role,dikkat:x.watch})),not:NOTE}}},
 kolon_hatti:{title:'Kolon hattı hesapla',description:'Doğal pigment için kolon ekstraksiyonu, reçine, evaporasyon ve sprey kurutma beslemesini kütle dengesiyle hesaplar.',
  schema:obj({pigment:{type:'string',enum:Object.keys(L.PIGMENTS)},hammadde_kg:num('Ham madde kg',.01,1e6),oran_L_kg:num('Sıvı oranı L/kg',.5,60),evaporator_kg_saat:num('Evaporatör kapasitesi',.1,1e6)},['pigment']),
  run:a=>{const o=L.design({pigment:a.pigment,rawKg:a.hammadde_kg,ratio:a.oran_L_kg,evapRate:a.evaporator_kg_saat});const {profile,steps,warnings,...numbers}=o;return {pigment:profile.name,hesap:numbers,adımlar:steps,spreyAdımları:L.sprayLesson(o),uyarılar:warnings,hat:L.LINE,not:NOTE}}},
 sprey_besleme:{title:'Sprey besleme hesapla',description:'Konsantreden sprey kurutucu besleme çözeltisi, toz ve uçacak su miktarını hesaplar.',
  schema:obj({konsantre_kg:num('Konsantre kg',1e-6,1e7),konsantre_km:num('Kuru madde %',.1,99.9),tasiyici_orani:num('Kuru taşıyıcı / kuru ekstrakt',0,50),besleme_km:num('Hedef besleme kuru maddesi %',5,60),toz_nemi:num('Toz nemi %',.1,20)},['konsantre_kg','konsantre_km','tasiyici_orani','besleme_km']),
  run:a=>({...L.sprayFeed({concentrateKg:a.konsantre_kg,solids:a.konsantre_km,ratio:a.tasiyici_orani,feed:a.besleme_km,moisture:a.toz_nemi}),not:NOTE})},
 recete_denetle:{title:'Reçete denetle',description:'Her satırı “madde miktar” olan reçeteyi kural tabanlı denetler. Gizli reçeteyi göndermeyin, uygulamanın cihaz içi denetimini kullanın.',
  schema:obj({recete:str('Satır satır madde ve miktar'),ph:num('Ürün pH',1,13),sicaklik:num('En yüksek °C',0,250),kuru:{type:'boolean'},vegan:{type:'boolean'}},['recete']),
  run:a=>{const r=M.checkRecipe(a.recete,{kind:a.kuru?'dry':'',ph:a.ph??null,temp:a.sicaklik??null,vegan:a.vegan===true});return {satırlar:r.rows,okunamayan:r.errors.length,sonuç:r.level,bulgular:r.findings,not:NOTE}}},
 oneri_dogrula:{title:'Öneriyi doğrula',description:'Bir reçete için önerilen değişiklikleri tek tek dener: toplamı 100’e dengeler, çözünürlük, pH, emülsiyon, koruyucu ve doz kurallarını denetler. Kimlikleri tasarla veya hammadde_ara verir. Reçete önermeden önce kullanın. Gizli reçete göndermeyin.',
  schema:obj({bicim:{type:'string',enum:['water','wo','oil','susp','ow','solubil','dry','spray','glaze-oil','glaze-water','glaze-emulsion','glaze-alcohol','glaze-dry'],description:'tasarla sonucundaki biçim'},recete:arr('Mevcut reçete, toplam 100',{kimlik:str('Madde kimliği'),yuzde:num('Yüzde k/k',0,100)},['kimlik','yuzde'],1,40),
   degisiklikler:arr('Denenecek değişiklikler',{islem:{type:'string',enum:H.OPS,description:'set: oranı değiştir, add: ekle, remove: çıkar, swap: yerine koy'},kimlik:str('Değişecek madde'),yerine:str('swap için yeni madde kimliği'),yuzde:num('Son yüzde',0,100)},['islem','kimlik'],1,5),
   ph:num('Ürün pH',1,13),sicaklik:num('En yüksek °C',0,250),vegan:{type:'boolean'},helal:{type:'boolean'}},['bicim','recete','degisiklikler']),
  run:a=>{
   const rows=a.recete.map(x=>{const m=C.get(x.kimlik);if(!m)throw Error('Bilinmeyen madde kimliği: '+x.kimlik.slice(0,40));return {id:m.id,name:H.named(m.id),pct:x.yuzde,kg:x.yuzde/100,role:m.role,group:m.group}});
   if(new Set(rows.map(r=>r.id)).size!==rows.length)throw Error('Aynı madde iki kez yazılmış.');
   if(Math.abs(rows.reduce((s,r)=>s+r.pct,0)-100)>.05)throw Error('Reçete toplamı 100 olmalı.');
   const family=rows.some(r=>r.group==='colour')?'colour':a.bicim.startsWith('glaze')?'glaze':rows.some(r=>r.group==='aroma')?'aroma':'seasoning',route={kind:a.bicim,rows},brief={family,ph:a.ph??null,temp:a.sicaklik??null,vegan:a.vegan===true,halal:a.helal===true};
   const c=H.changes(a.degisiklikler.map(x=>({op:x.islem,id:x.kimlik,to:x.yerine,pct:x.yuzde??0})));if(c.dropped)throw Error('Bir değişiklik geçersiz. Kimlik, yerine ve yüzde alanlarını denetleyin.');
   const one=H.verify(route,brief,[{provider:'öneri',changes:c.list}]),all=H.compose(route,brief,c.list);
   return {tekTek:one.map(x=>({değişiklik:x.label,düzey:x.level,notlar:x.notes.map(n=>n.text)})),birlikte:{düzey:all.level,hatalar:all.errors,notlar:all.notes.map(n=>n.text),reçete:all.rows.map(r=>({kimlik:r.id,madde:r.name,yüzde:r.pct}))},not:'stop düzeyindeki öneriyi kullanmayın. ok, bilinen bir kural ihlali bulunmadı demektir, doğruluk kanıtı değildir. '+NOTE}}},
 renk_olcum:{title:'Renk ölçümünü yorumla',description:'Spektrofotometre (E1%, pigment yüzdesi, renk gücü, kahve ve mavi indeks) ve Hunter/CIELAB farkını hesaplar, tek karar ve yapılacakları verir. Lot, müşteri veya firma adı göndermeyin.',
  schema:obj({pigment:{type:'string',enum:Object.keys(F.PIGMENTS)},absorbans:num('Pigmentin tepe dalga boyundaki absorbans',0,6),tartim_g:num('Numune g',1e-6,1000),hacim_mL:num('Hacim mL',.01,1e5),seyreltme:num('Seyreltme katı',1,1e6),a420:num('A420',0,6),a480:num('A480, pancar tonu',0,6),a580:num('A580',0,6),a700:num('A700',0,6),referans_E1:num('Referans lotun E1% değeri',1e-6,1e5),referans_kahve:num('Referansın kahve indeksi',1e-6,20),referans_mavi:num('Referansın mavi indeksi',1e-6,20),referans_ton:num('Pancarda referansın A480/A535 oranı',1e-6,20),
   numune_Lab:{type:'array',description:'L, a, b',minItems:3,maxItems:3,items:{type:'number',minimum:-150,maximum:150}},referans_Lab:{type:'array',description:'L, a, b',minItems:3,maxItems:3,items:{type:'number',minimum:-150,maximum:150}},dE_siniri:num('Kabul edilen renk farkı',.1,20)}),
  run:a=>{const raw={kind:'measure',...a.absorbans!=null?{measure:{pigment:a.pigment,sample:{a:a.absorbans,massG:a.tartim_g,volMl:a.hacim_mL??100,df:a.seyreltme??1,extra:{420:a.a420,480:a.a480,580:a.a580,700:a.a700}},...a.referans_E1?{reference:{e1:a.referans_E1,index:Object.fromEntries(Object.entries({brown:a.referans_kahve,blue:a.referans_mavi,tone:a.referans_ton}).filter(x=>x[1]!=null))}}:{}}}:{},...a.numune_Lab&&a.referans_Lab?{hunter:{sample:a.numune_Lab,reference:a.referans_Lab,limit:a.dE_siniri??2}}:{}},m=raw.measure?F.measure(raw.measure):null,h=raw.hunter?F.hunter(raw.hunter):null;return {...F.facts(raw),yapılacaklar:F.colourDecision({measured:m,hunter:h}).todo,not:NOTE}}},
 renk_esitle:{title:'Lotları karıştırıp referans renge eşitle',description:'Referansa uymayan renklendirici lotunu başka lotlarla ve taşıyıcıyla hedef renk gücüne (E1%, CU) ve tona (kahve, mavi indeks) getirir. Kaç kilo konacağını ve hedef tutmuyorsa nedenini verir. Lot adı yerine A, B, C yazın.',
  schema:obj({lotlar:arr('İlk sıradaki, düzeltilecek lottur',{ad:str('A, B, C gibi kısa ad',{maxLength:20}),E1:num('Renk gücü E1%',1e-6,1e5),kahve:num('A420/A520',1e-6,20),mavi:num('A580/A520',1e-6,20),ton:num('Pancarda A480/A535',1e-6,20),stok_kg:num('Eldeki kg',0,1e7)},['ad','E1'],1,6),hedef_E1:num('Hedef renk gücü E1%',1e-6,1e5),hedef_kahve:num('Hedef kahve indeksi',1e-6,20),hedef_mavi:num('Hedef mavi indeks',1e-6,20),hedef_ton:num('Pancarda hedef A480/A535',1e-6,20),parti_kg:num('Parti kg',1e-3,1e6),pay:num('Kabul payı ±%',.5,50)},['lotlar','hedef_E1']),
  run:a=>{const K=F.LAB,r=K.equalise({lots:a.lotlar.map(l=>({name:l.ad,e1:l.E1,brown:l.kahve,blue:l.mavi,tone:l.ton,kg:l.stok_kg})),target:{e1:a.hedef_E1,brown:a.hedef_kahve,blue:a.hedef_mavi,tone:a.hedef_ton},kg:a.parti_kg??100,tolerance:a.pay??5,toneTolerance:a.pay??5}),n=v=>Number(v.toFixed(3)),mix=x=>({karışım:[...x.rows.map(y=>({lot:y.name,kg:n(y.kg),yüzde:n(y.pct)})),...x.carrier.kg>.005?[{lot:'taşıyıcı',kg:n(x.carrier.kg),yüzde:n(x.carrier.pct)}]:[]],beklenen:Object.fromEntries(Object.entries(x.predicted).map(([k,v])=>[{e1:'E1',brown:'kahve',blue:'mavi',tone:'ton'}[k],n(v)]))});return {hedefTutuyor:r.best.ok,...mix(r.best),ilkLottanEnÇok:r.rescue&&mix(r.rescue),uyarılar:r.notes,yapılacaklar:r.todo,not:NOTE}}},
 toz_rengi:{title:'Teorik toz rengi ve kurutma kaybı',description:'Besleme çözeltisinin renk gücünden sprey tozun teorik gücünü, teorik toz kilosunu, toplama verimini ve kurutmada kaybolan rengi hesaplar.',
  schema:obj({besleme_E1:num('Beslemenin renk gücü E1%',1e-6,1e5),besleme_km:num('Besleme kuru maddesi %',.5,89),toz_nemi:num('Toz nemi %',0,19),besleme_kg:num('Besleme kg',1e-3,1e7),toz_kg:num('Çıkan toz kg',1e-3,1e7),toz_E1:num('Tozun ölçülen E1% değeri',1e-6,1e5)},['besleme_E1','besleme_km']),
  run:a=>{const r=F.LAB.powder({feedE1:a.besleme_E1,feedSolids:a.besleme_km,moisture:a.toz_nemi??5,feedKg:a.besleme_kg,powderKg:a.toz_kg,powderE1:a.toz_E1}),n=v=>v==null?null:Number(v.toFixed(3));return {sonuç:r.title,teorikTozE1:n(r.expected),teorikTozKg:n(r.theoreticalKg),toplamaVerimiYüzde:n(r.collected),korunanRenkYüzde:n(r.kept),çuvalaGirenRenkYüzde:n(r.overall),neden:r.why,yapılacaklar:r.todo,not:NOTE}}},
 karamel_kontrol:{title:'Karamel E150 denetle',description:'E150a, b, c veya d için renk gücü, ton indeksi, EBC, 4-MEI ve azot-kükürt şartname kontrolü ile proses adımlarını verir. Analizleri ürünün kendisi üzerinden girin.',
  schema:obj({sinif:{type:'string',enum:['a','b','c','d']},kuru_madde:num('Kuru madde %',1,100),a610:num('1 g/L çözeltide A610',0,6),a510:num('1 g/L çözeltide A510',0,6),mei_mg_kg:num('4-MEI mg/kg',0,1e5),thi_mg_kg:num('THI mg/kg',0,1e5),so2:num('SO2 %',0,20),azot:num('Toplam azot %',0,50),kukurt:num('Toplam kükürt %',0,50),amonyak_azotu:num('Amonyak azotu %',0,50),dea:num('DEAE selüloza bağlanan renk %',0,100)},['sinif']),
  run:a=>{const c=a.a610?F.caramelColour({type:a.sinif,a610:a.a610,a510:a.a510,solids:a.kuru_madde}):null,k=a.kuru_madde?F.caramelCheck({type:a.sinif,solids:a.kuru_madde,values:Object.fromEntries(Object.entries({ci:c?.ci,mei:a.mei_mg_kg,thi:a.thi_mg_kg,so2:a.so2,n:a.azot,s:a.kukurt,nh3:a.amonyak_azotu,dea:a.dea}).filter(x=>x[1]!=null))}):null,x=F.CARAMEL[a.sinif];return {sınıf:x.code+' '+x.name,tanım:x.made,yük:x.charge,kullanım:x.use,renk:c&&{üründeA610:c.asIs,renkYoğunluğu:c.ci,tonİndeksi:c.hue,EBC:c.ebc,uyarılar:c.warnings},şartname:k&&{karar:k.title,satırlar:k.rows.map(r=>({ad:r.name,ölçülen:r.raw??null,yasalBazda:r.value??null,enAz:r.min,enÇok:r.max,birim:r.unit,durum:r.state}))},adımlar:F.PROCESS[a.sinif].map(s=>s.join(' | ')),güvenlik:F.SAFE,kaynaklar:F.PROCESS_SRC[a.sinif].concat('eu').map(s=>F.SRC[s]),not:NOTE}}},
 musteriye_oner:{title:'Müşteriye ürün öner',description:'Müşterinin ürettiği gıda, istenen renk ve pazar için uygun doğal renkleri, dozu, pazar durumunu ve sorulacak soruları verir. Müşteri adı göndermeyin.',
  schema:obj({urun:{type:'string',enum:F.CUSTOMERS.map(x=>x[0])},renk:{type:'string',enum:M.COLOURS.map(c=>c.id)},pazar:{type:'string',enum:F.MARKETS.map(m=>m[0])},e_kodsuz:{type:'boolean'},vegan:{type:'boolean'},helal:{type:'boolean'}},['urun','renk']),
  run:a=>({...F.offer({app:a.urun,colour:a.renk,market:a.pazar||'TR',clean:a.e_kodsuz===true,vegan:a.vegan===true,halal:a.helal===true}),not:NOTE})},
 urun_dosyasi:{title:'Ürün dosyası: sıradaki iş ve karar',description:'Bir renklendiriciyi laboratuvardan satışa adım adım götürür. Yeni ürün için talep verin. Devam için son yanıttaki DOSYA metnini aynen verin, kullanıcının söylediği ölçümleri asama ve olcumler ile ekleyin. Sıradaki işi kullanıcıya sade dille anlatın, yalnız istenen ölçümleri sorun. Ölçüm uydurmayın, üretim ve satış kararını yalnız bu aracın sonucundan söyleyin. Müşteri, firma, lot adı ve fiyat göndermeyin.',
  schema:obj({talep:str('Yeni dosya için istek, örnek: içecek için mor renklendirici',{maxLength:300}),secenek:num('Kaçıncı renklendirici, 1 önerilen',1,20),pazar:{type:'string',enum:F.MARKETS.map(m=>m[0])},dosya:str('Son yanıttaki DOSYA metni',{maxLength:30000}),asama:{type:'string',enum:[...X.STAGES.map(s=>s[0]).filter(s=>s!=='price'),'lot'],description:'Ölçümlerin ait olduğu aşama. pilot: deneme partisi, lot: üretim lotu'},
   olcumler:arr('Kullanıcının verdiği ölçümler',{alan:str('sorulacaklar listesindeki alan adı',{maxLength:60}),deger:str('Değer. L* a* b* için “62 12 -20”, saklama için her satıra “gün L a b”',{maxLength:800})},['alan','deger'],1,40),duzeltmeyi_uygula:{type:'boolean',description:'Kullanıcı kabul ettiyse önerilen formül veya doz düzeltmesini uygular'}},[]),
  run:dossier},
 masa_oku:{title:'Ortak masayı oku',description:'ChemLab uygulamasında açılan ortak masadaki taslağı ve karşı uzmanın görüşünü verir. Sıra sizde değilse bekle_sn kadar karşı uzmanı bekler. Masa kodunu kullanıcı verir.',
  schema:obj({kod:str('Masa kodu, örnek ABCD-EFGH-JKLM',{maxLength:20}),uzman:{type:'string',enum:['claude','chatgpt'],description:'Siz hangi uygulamasınız'},bekle_sn:num('Karşı uzmanı bekleme süresi, saniye',0,R.MAX_WAIT)},['kod','uzman']),
  run:a=>R.rooms.read(a.kod,a.uzman,a.bekle_sn||0)},
 masa_yaz:{title:'Ortak masaya görüş yaz',write:true,description:'Görüşünüzü ortak masaya ekler. ChemLab her değişikliği hemen hesapla sınar ve sonucu döndürür. Karşı uzman bu görüşü okur. Şirket adı, müşteri veya gizli reçete yazmayın.',
  schema:obj({kod:str('Masa kodu',{maxLength:20}),uzman:{type:'string',enum:['claude','chatgpt']},ozet:str('2-4 cümle değerlendirme',{maxLength:1800}),riskler:list('En çok 4 risk'),iyilestirmeler:list('Proses ve uygulama önerileri'),denemeler:list('Yapılacak denemeler'),itirazlar:list('Karşı uzmana itirazlar ve nedeni'),
   degisiklikler:arr('Önerilen değişiklikler, gerek yoksa boş',{islem:{type:'string',enum:H.OPS},kimlik:str('Madde kimliği'),yerine:str('swap için yeni kimlik'),yuzde:num('Son yüzde',0,100),neden:str('Kısa neden',{maxLength:400})},['islem','kimlik'],0,5),
   karar:{type:'string',enum:['revizyon','onay'],description:'Karşı uzmanla tam uzlaştıysanız onay'}},['kod','uzman','ozet']),
  run:a=>{const x=R.rooms.write(a.kod,a.uzman,{summary:a.ozet,risks:a.riskler,improvements:a.iyilestirmeler,tests:a.denemeler,objections:a.itirazlar,changes:(a.degisiklikler||[]).map(c=>({op:c.islem,id:c.kimlik,to:c.yerine,pct:c.yuzde??0,why:c.neden}))},a.karar);
   return {kaydedildi:true,karar:x.verdict,kuralMotoru:x.checks,durum:x.state,sonraki:x.state==='sürüyor'?'Şimdi masa_oku aracını bekle_sn 40 ile çağırıp karşı uzmanı bekleyin.':'Masa tamamlandı. Kullanıcıya ortak kararı özetleyin ve ChemLab ekranına dönmesini söyleyin.'}}},
 tasarim_oku:{title:'Tasarım görevini oku',description:'ChemLab uygulamasının açtığı tasarım masasındaki görevi, hedefi ve kullanılabilir maddeleri verir. Kodu kullanıcı verir, T harfiyle başlar.',
  schema:obj({kod:str('Tasarım kodu',{maxLength:20})},['kod']),run:a=>W.deskTask(a.kod)},
 tasarim_yaz:{title:'Tasarımı ChemLab’e yaz',write:true,description:'Tasarladığınız reçeteleri ChemLab ekranına gönderir. Kurallar hemen denetler, reddedilenin nedenini döndürür. Her reçetenin toplamı 100 olmalı. Şirket adı, müşteri veya gizli reçete yazmayın.',
  schema:obj({kod:str('Tasarım kodu',{maxLength:20}),analiz:str('Ürünün asıl zorluğu ve seçtiğiniz yol',{maxLength:1400}),
   receteler:arr('Bir ile üç reçete',{ad:str('Kısa ad',{maxLength:90}),bicim:{type:'string',enum:['water','ow','solubil','wo','oil','susp','dry','spray','glaze-water','glaze-oil','glaze-emulsion','glaze-dry']},satirlar:arr('Maddeler, toplam 100',{kimlik:str('Madde kimliği',{maxLength:40}),yuzde:num('Yüzde k/k',0,100),neden:str('Kısa neden',{maxLength:300})},['kimlik','yuzde'],1,20),
    adimlar:arr('Üretim adımları',{baslik:str('Adım',{maxLength:80}),nasil:str('Sıcaklık, süre ve sıra',{maxLength:500}),neden:str('Neden',{maxLength:300})},['baslik','nasil'],0,10),ne_zaman:str('Hangi koşulda en iyi',{maxLength:300}),
    riskler:arr('Riskler',{belirti:str('Belirti',{maxLength:160}),cozum:str('Çözüm',{maxLength:240})},['belirti','cozum'],0,5)},['ad','bicim','satirlar'],1,3),
   urunler:arr('Aynı hedefe ulaşan alternatif ticari biçimler. Renklendiricide gıda reçetesi yazmayın',{ad:str('Ürün',{maxLength:90}),nedir:str('Nedir',{maxLength:240}),satirlar:arr('Deneme reçetesi',{madde:str('Madde',{maxLength:80}),yuzde:num('Yüzde',0,100)},['madde','yuzde'],0,16),neden:str('Neden ilginç',{maxLength:300}),dikkat:str('En önemli risk',{maxLength:240})},['ad','nedir'],0,3)},['kod','analiz','receteler']),
  run:a=>W.deskWrite(a.kod,{analysis:a.analiz,recipes:a.receteler.map(r=>({title:r.ad,kind:r.bicim,rows:r.satirlar.map(x=>({id:x.kimlik,pct:x.yuzde,why:x.neden})),steps:(r.adimlar||[]).map(x=>({title:x.baslik,how:x.nasil,why:x.neden})),better:r.ne_zaman,risks:(r.riskler||[]).map(x=>({sign:x.belirti,fix:x.cozum}))})),products:(a.urunler||[]).map(p=>({title:p.ad,what:p.nedir,rows:(p.satirlar||[]).map(x=>({name:x.madde,pct:x.yuzde})),why:p.neden,watch:p.dikkat}))})},
 search:{title:'Bilgi ara',description:'Katalog ve kolon rehberinde arar. Sonuç kimliğini fetch ile açın.',schema:obj({query:str('Arama')},['query']),
  run:(a,base)=>({results:[...C.search(a.query,{limit:15}).map(x=>({id:'madde:'+x.id,title:x.name,url:base+'/kilavuz'})),...Object.entries(L.PIGMENTS).filter(([,p])=>C.fold(p.name+' '+p.raw).includes(C.fold(a.query))).map(([id,p])=>({id:'kolon:'+id,title:p.name+' · kolon hattı',url:base+'/kilavuz'}))]})},
 fetch:{title:'Kaydı aç',description:'search sonucundaki kaydın tam metnini verir.',schema:obj({id:str('Kayıt kimliği')},['id']),
  run:(a,base)=>{const [kind,id]=a.id.split(':');
   if(kind==='madde'&&C.get(id)){const x=C.get(id);return {id:a.id,title:x.name,text:[x.role,x.watch,C.EU[x.eu],x.pilot?'Deneme aralığı %'+x.pilot.join('–'):'',x.ph?'pH '+x.ph.join('–'):'','En yüksek '+x.maxC+' °C',NOTE].filter(Boolean).join('\n'),url:base+'/kilavuz',metadata:{kod:x.code||''}}}
   if(kind==='kolon'&&Object.hasOwn(L.PIGMENTS,id||'')){const o=L.design({pigment:id});return {id:a.id,title:o.profile.name,text:[...o.steps.map((s,i)=>(i+1)+'. '+s.title+': '+s.how),...o.warnings,NOTE].join('\n'),url:base+'/kilavuz',metadata:{}}}
   throw Error('Kayıt bulunamadı.')}}
};
function valid(schema,args){
 if(!args||typeof args!=='object'||Array.isArray(args))return 'Girdi nesne olmalı.';
 for(const k of schema.required)if(args[k]===undefined)return k+' gerekli.';
 for(const [k,v] of Object.entries(args)){
  const p=Object.hasOwn(schema.properties,k)?schema.properties[k]:null;if(!p)return 'Bilinmeyen alan: '+k.slice(0,40);
  if(p.type==='array'){
   if(!Array.isArray(v)||v.length<p.minItems||v.length>p.maxItems)return k+' geçersiz.';
   if(p.items.type==='string'){if(v.some(x=>typeof x!=='string'||x.length>p.items.maxLength))return k+' geçersiz.';continue}
   if(p.items.type==='number'){if(v.some(x=>!(Number.isFinite(x)&&x>=p.items.minimum&&x<=p.items.maximum)))return k+' geçersiz.';continue}
   for(const x of v){const bad=valid(p.items,x);if(bad)return k+': '+bad}
   continue;
  }
  if(typeof v!==p.type||p.type==='number'&&!(Number.isFinite(v)&&v>=p.minimum&&v<=p.maximum)||p.enum&&!p.enum.includes(v)||p.maxLength&&v.length>p.maxLength)return k+' geçersiz.';
 }
 return null;
}
function handle(message,base=''){
 const {id,method,params}=message&&typeof message==='object'&&!Array.isArray(message)?message:{};
 const error=(code,text)=>({jsonrpc:'2.0',id:id??null,error:{code,message:text}}),ok=result=>({jsonrpc:'2.0',id,result});
 if(message?.jsonrpc!=='2.0'||typeof method!=='string')return error(-32600,'Geçersiz istek.');
 if(id===undefined)return null;
 if(!['string','number'].includes(typeof id))return error(-32600,'Geçersiz kimlik.');
 if(method==='initialize')return ok({protocolVersion:VERSIONS.includes(params?.protocolVersion)?params.protocolVersion:VERSIONS[0],capabilities:{tools:{}},serverInfo:{name:'chemlab-pro',title:'ChemLab Pro Danışman',version:'1.3.0'},instructions:'Gıda Ar-Ge hesapları ve genel deneme taslakları. Şirket adı, müşteri veya gizli reçete göndermeyin. '+NOTE});
 if(method==='ping')return ok({});
 if(method==='tools/list')return ok({tools:Object.entries(TOOLS).map(([name,t])=>({name,title:t.title,description:t.description,inputSchema:t.schema,annotations:{title:t.title,readOnlyHint:!t.write,destructiveHint:false,idempotentHint:!t.write,openWorldHint:false}}))});
 if(method==='tools/call'){
  const t=Object.hasOwn(TOOLS,params?.name||'')?TOOLS[params.name]:null;if(!t)return error(-32602,'Araç bulunamadı.');
  const args=params.arguments??{},bad=valid(t.schema,args),refused=e=>ok({content:[{type:'text',text:String(e.message||'Hesap yapılamadı.').slice(0,300)}],isError:true});
  try{
   if(bad)throw Error(bad);
   const data=t.run(args,base),done=d=>ok({content:[{type:'text',text:JSON.stringify(d)}],structuredContent:d});
   return data instanceof Promise?data.then(done,refused):done(data);
  }catch(e){return refused(e)}
 }
 return error(-32601,'Desteklenmeyen yöntem.');
}
const ORIGINS=new Set(['https://claude.ai','https://claude.com','https://chatgpt.com','https://chat.openai.com']);
function mount(app,{limit,base=()=>''}){
 app.all('/mcp',limit,async(req,res)=>{
  res.set('Cache-Control','no-store');
  const origin=req.get('origin');
  if(origin&&!ORIGINS.has(origin)&&origin!==base())return res.status(403).json({jsonrpc:'2.0',id:null,error:{code:-32600,message:'Kaynak reddedildi.'}});
  if(req.method!=='POST'){res.set('Allow','POST');return res.status(405).json({jsonrpc:'2.0',id:null,error:{code:-32000,message:'Yalnız POST desteklenir.'}})}
  const v=req.get('mcp-protocol-version');
  if(v&&!VERSIONS.includes(v))return res.status(400).json({jsonrpc:'2.0',id:null,error:{code:-32600,message:'Protokol sürümü desteklenmiyor.'}});
  const out=await handle(req.body,base());
  out?res.json(out):res.status(202).end();
 });
}
module.exports={mount,handle,TOOLS};
