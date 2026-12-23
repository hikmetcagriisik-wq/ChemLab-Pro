'use strict';
// Required technical questions, not a generic additive shopping list. Model
// decisions are claims, checked against retained mass-balance rows when possible.
const plain=v=>String(v||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/ı/g,'i');
const item=(id,label,question,ingredient,required=false)=>({id,label,question,ingredient,required});
function plan(b={}){
 const i=b.intent||{},target=b.manufacturingTarget||i.target;
 const common=[
  item('inputs','Hammadde ve miktar temeli','Ticari form, kuru madde/aktif madde, lot, saflık ve 100 kg hesabı; alternatif hammaddeyi kıyasla.'),
  item('endpoint','Proses ve son nokta','Ekleme sırası, ürün sıcaklığı/süre, ekipman, kritik ölçüm, durdurma ve düzeltme; kontrol numunesiyle kıyasla.'),
  item('safety','Güvenlik, mevzuat ve raf ömrü','Gıda tipi uygunluk, sınıf/kategori, mikrobiyoloji, kontaminant, personel/tesis güvenliği ve gerçek stabilite ölçümü.')
 ];
 let specific=[];
 if(i.makeCaramel){
  specific=[
   item('caramel_base','Karbonhidrat ve kontrol','Yardımcısız kontrol; şeker türü, kuru madde ve DE etkisi; sınıfın izin verdiği reaktanları ayır.'),
   ...(String(i.caramel||'150a').toLowerCase()==='150a'?[
    item('caramel_acid','Sitrik asit destekli rota','Gıda tipi sitrik asidin inversiyon/reaksiyon ve ton üzerindeki etkisi, asitsiz kontrole göre fayda/riski; güvenli doz/ekleme ve son pH ölçümü. Reaksiyon ile son pH ayarını ayır.',/sitrik|citric|\be\s*330\b/,true),
    item('caramel_alkali','Sodyum hidroksit destekli rota','Gıda tipi NaOH ile reaksiyon pH/renk kinetiği; alkalin bozunma, koroziflik, viskozite, saflık ve son pH. Güvenli konsantrasyon/ekleme doğrulanmadan miktar uydurma.',/sodyum hidroksit|sodium hydroxide|\bnaoh\b|\be\s*524\b/,true)
   ]: [item('caramel_reactants','Sınıfa özgü reaktan ve pH','Sınıfın zorunlu ve yasak reaktanlarını, pH kontrolünü ve kalıntı analizlerini ayrı değerlendir.')] ),
   item('caramel_salts','Diğer reaktanlar ve proses yardımcıları','İzinli asit, alkali ve tuzların işlevi; E150a ise amonyum ve sülfit dışlanır. Gereksiz yardımcı ekleme; farklı sınıfa geçme.'),
   item('caramel_rg','Renk gücü ve verim','Eşit seyreltme/yöntem ile RG ve ton, görünür Brix/KM ayrımı, şarj ve gerçek ürün çıkışı, pH, viskozite ve sınıf spesifikasyonu.')
  ];
 }else if(target==='extraction'){
  specific=[item('solvent','Çözücü, pH ve seçicilik','Su/etanol ve uygun pH düzenleme; iyonik güç, çözücü saflığı, kolon/yatak ve solvent miktarı; farklı rota.'),item('separation','Ayırma ve konsantrasyon','Katı-sıvı ayırma, filtrasyon, evaporasyon, solvent geri kazanımı ve marker kütle dengesi.'),item('stability','Pigment koruma','Oksidasyon, ışık, sıcaklık, pH ve uygun stabilizatör/antioksidan; kalıntı, geri kazanım ve renk kaybı.')];
 }else if(target==='seasoning'||target==='beverage_powder'){
  specific=[item('sensory','Tat ve temel taşıyıcı','Tuz, şeker/asit, baharat/aroma ve umami dengesi; duyusal hedef ve alternatifler.'),item('powder','Akış ve taşıyıcı','Taşıyıcı, topaklanma önleyici, nem/aw, partikül boyutu ve segregasyon; etikete uygun seçenekler.'),item('stability','Oksidasyon ve ambalaj','Yağ/aroma oksidasyonu, uygun antioksidan ve ambalaj, nem ve alerjen kontrolü.')];
 }else if(target==='sauce'||target==='glaze'||target==='finished_food'){
  specific=[item('functional','İşlevsel girdiler',target==='glaze'?'Film oluşturucu, yağ/mum, parlaklık, yayılma, yapışma ve işleme uyumu.':'Tat, asitlik, kıvam verici, stabilizatör, tuz/şeker ve ürün dokusu.'),item('phase','Faz ve fiziksel stabilite','Gerçek çözünürlük, emülsiyon gerekliliği, homojenizasyon, faz ayrılması ve viskozite.'),item('preservation','Koruma ve raf ömrü','pH, aw, ısı geçmişi, uygun koruyucu ve alternatif koruma; doğrulanmış mikrobiyal güvenlik, oksidasyon ve ambalaj.')];
 }else{
  specific=[item('ph','pH düzenleme ve tampon','Asit/baz, tampon ve pH-renk ilişkisi; susuz yağda pH uygulanmaz, su fazı var ise ayrı değerlendir.'),item('phase','Faz, taşıyıcı ve emülgatör','Su/yağ çözünürlüğü, pigment formu, çözücü, dispersan, PGPR/uygun O/W ve W/O; sadece uygun fazda.'),item('stability','Antioksidan ve stabilizasyon','Isı, ışık, oksijen, metal, uygun antioksidan/şelatör ve ambalaj; gereksizleri çıkar.'),item('preservation','Koruyucu ve fiziksel dayanım','Sulu ürün için mikrobiyoloji, pH/aw ve koruyucu gereği; yağ/toz için oksidasyon/nem; uygun stabilizatör ve QC.')];
 }
 if(i.form==='powder_sd')specific.push(item('drying','Kurutma ve taşıyıcı','Taşıyıcı alternatifleri, besleme KM/viskozite, atomizasyon ve hava sıcaklığı, renk retansiyonu, nem/aw ve gerçek verim.'));
 return [...specific,...common];
}
const schema=[['topic_id','included|conditional|excluded|not_applicable','somut neden, fayda/risk ve varsa reçete adı','ölçüm/uygulama koşulu']];
function instructions(b){
 return ' ZORUNLU KAPSAM TARAMASI: '+JSON.stringify(plan(b).map(({id,label,question})=>({id,label,question})))+
 '. Her konu için coverage dizisinde [topic_id, disposition, rationale, verification] yaz. included = adayda uygulanmış; conditional = hangi veri/deney sonrası mümkün; excluded = neden faydasız/uyumsuz/yasak; not_applicable = fiziksel gerekçesi. Her konuya somut fayda/zarar, şart ve ölçüm yaz; genel "gerekli değil" yeterli değil. E150a sitrik asit ve NaOH ayrı ayrı zorunlu kıyas; uygun, kanıtlı, güvenli miktar belirlenebiliyorsa ayrı tam %100 aday; değilse koşullu yol ve güvenli doğrulama, uydurma doz yok. Amonyum/sülfit E150a dışında. Reaksiyon yardımcıları ile son ürün pH ayarını ayır. Gereksiz yardımcı kullanma. Aynı şeker türü değişikliği tek başına tüm teknoloji kapsamı değildir. Konsantre korozif reaktan ve sıcak şarj için tesis/SDS, titrasyon ve güvenli deneme koşulu gerekli. Kaynak notları ile deneysel destek, pilot varsayım veya veri boşluğunu açıkça ayır.';
}
function normalize(input){
 return (Array.isArray(input)?input:[]).slice(0,150).flatMap(x=>{
  const [id,disposition,rationale,verification]=Array.isArray(x)?x:[x?.id,x?.disposition,x?.rationale,x?.verification];
  if(typeof id!=='string'||!['included','conditional','excluded','not_applicable'].includes(disposition)||typeof rationale!=='string'||rationale.trim().length<12||typeof verification!=='string'||verification.trim().length<12)return [];
  return [{id,disposition,rationale:rationale.trim().slice(0,800),verification:verification.trim().slice(0,800)}];
 });
}
function evaluate(b,decisions,recipes=[]){
 const names=recipes.flatMap(f=>(f.rows||[]).filter(r=>Number.isFinite(r.pct)&&r.pct>0).map(r=>plain(r.name)));
 const normalized=normalize(decisions);
 const rows=plan(b).map(t=>{
  const candidates=normalized.filter(x=>x.id===t.id);
  const actual=t.ingredient?names.some(n=>t.ingredient.test(n)):null;
  // Never label an absent material "included", or an actually present one as excluded.
  const valid=candidates.filter(x=>!(t.required&&x.disposition==='not_applicable')&&
    (actual===null||((x.disposition==='included')===actual)));
  const chosen=valid.find(x=>x.disposition==='included')||valid.find(x=>x.disposition==='conditional')||valid[0];
  if(!chosen)return {id:t.id,label:t.label,disposition:'missing',rationale:actual===false&&candidates.some(x=>x.disposition==='included')?'Bu madde elde kalan tartım reçetelerinde yok; önceki dahil etme iddiası geçersiz.':'Teknik değerlendirme alınamadı veya elde kalan reçetelerle uyuşmuyor.',verification:t.question};
  return {...chosen,label:t.label};
 });
 return {complete:rows.every(x=>x.disposition!=='missing'),rows};
}
module.exports={plan,schema,instructions,normalize,evaluate};
