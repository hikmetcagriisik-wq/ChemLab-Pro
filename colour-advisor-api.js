'use strict';
const {publicContext}=require('./public/colour-advisor');
const SYSTEM='Türkçe kısa bir gıda renklendirici Ar-Ge danışmanı olarak yanıt ver. Girdi sadece anonim teknik kategorilerdir, ölçüm, şirket reçetesi veya tarih içermez. Önce ilgili konuyu değerlendir, hangi uyumlu pigment/yardımcı formunun hangi yönde denenebileceğini, nedenini, riskini ve bir sonraki ölçümü ver. Mevcut pigmenti ve fazı koru; su bazlı pigment gerçek yağ çözeltisine girmez, W/O farklı teknoloji ve su toleransı ister. Berrak çözeltide opak emülsiyon önerme. Asitli/sıcak fikosiyanin riskini ve antosiyanin pH davranışını göz önünde tut. Ton için tek absorbans yeterli değildir. Tarihli kayıt değişimi neden veya raf ömrü kanıtı değildir. Kesin yeni pigment gramı, doz, pH düzeltmesi, yasal izin, proses güvenliği ya da doğrulanmış kaynak uydurma. Sayısal tartım yerel ölçüm hesabına aittir. calibration=unchecked ise ayrı kontrol bekleniyor, within ise sadece bir kontrol hatası kullanıcı sınırında. Bunlar ürün kabulü değildir. Farklı üretim teknolojileri gerekirse açık koşuluyla anlat. Kullanıcıya kısa, eyleme dönük 3–5 cümle ver. Yalnız JSON: {"advice":["...","..."]}';
function mount(app,{auth,limit,status,available,admit,record,providers}){
 let busy=false;
 app.post('/api/colour-advisor',auth,limit,async(req,res)=>{
  if(busy)return res.status(409).json({ok:false,error:'Başka renk danışmanı isteği sürüyor.'});
  const context=publicContext(req.body);
  if(['outside','inconclusive','invalid'].includes(context.calibration))return res.status(422).json({ok:false,error:'Önce ölçüm kontrolünü tekrarlayın.'});
  const configured=['gemini','openai'].filter(p=>status()[p]);
  const provider=configured.find(p=>available(p));
  if(!provider)return res.status(configured.length?429:409).json({ok:false,error:configured.length?'AI kotası beklemede. Yerel ölçüm planını kullan.':'AI sağlayıcısı yapılandırılmadı.'});
  if(!admit([provider],res,false))return;
  busy=true;
  try{
   record(provider);
   const d=await providers[provider](SYSTEM,JSON.stringify(context),{draft:true,compact:true,outputLimit:1200,signal:AbortSignal.timeout(55000)});
   const obj=JSON.parse(d.answer);
   const advice=Array.isArray(obj.advice)?obj.advice.filter(x=>typeof x==='string'&&x.trim()).slice(0,6).map(x=>x.slice(0,800)):[];
   if(!advice.length)throw Error('invalid');
   const count=n=>Number.isSafeInteger(n)&&n>=0?n:null;
   const model=typeof d.model==='string'&&/^[a-zA-Z0-9._:-]{1,80}$/.test(d.model)?d.model:null;
   return res.json({ok:true,provider:provider==='gemini'?'Gemini':'OpenAI',model,usage:{input:count(d.usage?.input),output:count(d.usage?.output)},advice});
  }catch(e){
   const status=[401,403,429,503].includes(e?.status)?e.status:e?.name==='TimeoutError'||e?.name==='AbortError'?504:502;
   res.status(status).json({ok:false,error:(provider==='gemini'?'Gemini':'OpenAI')+' · '+({401:'API erişimi reddedildi',403:'Model erişimi reddedildi',429:'Kota veya hız sınırı',503:'Servis geçici olarak kullanılamıyor',504:'Yanıt süresi doldu',502:'Rapor alınamadı'})[status]+'. Otomatik tekrar yok.'});
  }finally{busy=false}
 });
}
module.exports={mount};
