'use strict';
// Colour quality control. Answers four questions of a colour laboratory:
//  1. Is the difference between a lot and its reference in strength, in tone, or in both?
//  2. Which mix of lots and carrier brings it to the reference?
//  3. How strong should a spray-dried powder be, and how much colour did the dryer lose?
//  4. What colour does a spectrum or an L, a, b reading look like?
// Pure functions, no network. Absorbances are additive (Beer–Lambert), so mixtures are solved on A, never on ratios.
(function(root){
 const node=typeof module!=='undefined'&&module.exports;
 const D=node?require('./designer.js'):root.CLDesigner;
 const f=(v,d=2)=>Number(v).toLocaleString('tr-TR',{maximumFractionDigits:d}),ok=v=>typeof v==='number'&&Number.isFinite(v),pos=v=>ok(v)&&v>0,need=(v,text)=>{if(!v)throw Error(text)};
 const sig=(v,n=3)=>f(Number(v.toPrecision(n)),6);

 /* ---------- colour spaces ---------- */
 const WHITE=[95.047,100,108.883],KA=172.3,KB=67.2; // D65, 2° observer; HunterLab constants for that pair
 const g=t=>t>.008856?Math.cbrt(t):7.787*t+16/116,inv=t=>t>.206893?t**3:(t-16/116)/7.787;
 const labOf=([X,Y,Z])=>{const [x,y,z]=[X/WHITE[0],Y/WHITE[1],Z/WHITE[2]].map(g);return [116*y-16,500*(x-y),200*(y-z)]};
 const xyzOf=([L,a,b])=>{const y=(L+16)/116;return [inv(y+a/500)*WHITE[0],inv(y)*WHITE[1],inv(y-b/200)*WHITE[2]]};
 const hunterOf=([X,Y,Z])=>{const y=Y/WHITE[1],r=Math.sqrt(Math.max(y,1e-9));return [100*r,KA*(X/WHITE[0]-y)/r,KB*(y-Z/WHITE[2])/r]};
 const xyzHunter=([L,a,b])=>{const r=L/100,y=r*r;return [(a*r/KA+y)*WHITE[0],y*WHITE[1],(y-b*r/KB)*WHITE[2]]};
 const hexOf=xyz=>{const [X,Y,Z]=xyz.map(v=>v/100);return '#'+[3.2406*X-1.5372*Y-.4986*Z,-.9689*X+1.8758*Y+.0415*Z,.0557*X-.204*Y+1.057*Z].map(v=>{const c=Math.min(1,Math.max(0,v));return Math.round(255*(c<=.0031308?12.92*c:1.055*c**(1/2.4)-.055)).toString(16).padStart(2,'0')}).join('')};
 const HUES=[[12,'pembemsi kırmızı'],[38,'kırmızı'],[62,'turuncu'],[82,'sarımsı turuncu'],[108,'sarı'],[135,'sarımsı yeşil'],[185,'yeşil'],[235,'mavimsi yeşil'],[285,'mavi'],[318,'mor'],[345,'kırmızımsı mor'],[361,'pembemsi kırmızı']];
 // Everyday words for a reading. Brown is dark orange, so it needs lightness as well as hue.
 function words([L,a,b]){
  const C=Math.hypot(a,b),h=(Math.atan2(b,a)*180/Math.PI+360)%360;if(C<4)return L>90?'beyaza yakın':L<20?'siyaha yakın':'gri';
  const hue=h>=35&&h<85&&L<52&&C<50?'kahverengi':HUES.find(x=>h<x[0])[1];
  return [L<28?'çok koyu':L<45?'koyu':L>80?'açık':'',C>50?'canlı':C<15?'mat':'',hue].filter(Boolean).join(', ').replace(/, ([^,]*)$/,' $1');
 }
 function colour(v,space='cielab'){
  need(Array.isArray(v)&&v.length===3&&v.every(ok)&&v[0]>=0&&v[0]<=100&&Math.abs(v[1])<=150&&Math.abs(v[2])<=150,'L, a ve b değerlerini girin. L 0–100 arasındadır.');need(['cielab','hunter'].includes(space),'Renk ölçeğini seçin.');
  const xyz=space==='hunter'?xyzHunter(v):xyzOf(v),lab=space==='cielab'?v.slice():labOf(xyz);
  return {lab,hunter:space==='hunter'?v.slice():hunterOf(xyz),hue:(Math.atan2(lab[2],lab[1])*180/Math.PI+360)%360,chroma:Math.hypot(lab[1],lab[2]),hex:hexOf(xyz),name:words(lab)};
 }
 // What the solution in the cell looks like. `scale` changes the thickness or the dose: 2 means twice as much colour.
 function seen(points,scale=1){
  need(Array.isArray(points)&&points.length>=20,'Rengi göstermek için 400–700 nm taraması gerekli.');need(pos(scale)&&scale<=1000,'Kalınlık çarpanı geçersiz.');
  const p=points.slice().sort((a,b)=>a[0]-b[0]);need(p[0][0]<=400&&p.at(-1)[0]>=690,'Tarama 400–700 nm aralığını kapsamıyor.');
  const at=w=>{const i=p.findIndex(q=>q[0]>=w);if(i<0)return p.at(-1)[1];if(!i||p[i][0]===w)return p[i][1];const [a,b]=[p[i-1],p[i]];need(b[0]-a[0]<=20,'Taramada '+a[0]+'–'+b[0]+' nm arası eksik.');return a[1]+(b[1]-a[1])*(w-a[0])/(b[0]-a[0])};
  const t=[0,0,0];for(const [w,x,y,z] of D.OBSERVER){const T=10**-Math.max(0,at(w)*scale);t[0]+=x*T;t[1]+=y*T;t[2]+=z*T}
  const w=D.OBSERVER.reduce((s,o)=>[s[0]+o[1],s[1]+o[2],s[2]+o[3]],[0,0,0]),xyz=t.map((v,i)=>v/w[i]*WHITE[i]);return colour(labOf(xyz));
 }

 /* ---------- 1. strength or tone? ---------- */
 const TONES={brown:['Kahve indeksi','A420'],blue:['Mavi indeks','A580'],tone:['Ton oranı','A480']};
 const FIX={brown:{up:'Taze, az ısı görmüş lot veya kırmızı turp ekleyin. Kahve indeksi ancak seyrelir, yok olmaz.',down:'Kahve indeksi daha yüksek bir lot veya siyah havuç suyu ekleyin.'},
  blue:{up:'Kırmızı turp gibi mavi indeksi düşük bir pigment ekleyin. Önce pH’ın aynı olduğunu doğrulayın.',down:'Mavi indeksi yüksek bir pigment ekleyin: mor patates, kırmızı lahana veya asitli üründe aside dayanıklı spirulina. Önce pH’ın aynı olduğunu doğrulayın.'},
  tone:{up:'Sarı pigmenti (betaksantin) daha az olan pancar lotu ekleyin.',down:'Sarı pigmenti daha yüksek pancar lotu veya çok az aspir ekleyin.'}};
 function diagnose({measured=null,hunter=null,tolerance=5,toneTolerance=5}={}){
  need(measured||hunter,'Spektrofotometre veya Hunter ölçümlerinden en az birini girin.');need(pos(tolerance)&&tolerance<=50&&pos(toneTolerance)&&toneTolerance<=50,'Kabul payları 0–50 arasında olmalı.');
  const S=measured?.strength??null,now=measured?.index||{},ref=measured?.reference?.index||{},why=[],todo=[];
  const shifts=Object.keys(TONES).filter(k=>pos(now[k])&&pos(ref[k])).map(k=>({key:k,name:TONES[k][0],now:now[k],ref:ref[k],change:(now[k]/ref[k]-1)*100})).map(x=>({...x,moved:Math.abs(x.change)>toneTolerance}));
  let strength=S===null?null:Math.abs(S-100)<=tolerance?'ok':S<100?'weak':'strong',tone=shifts.length?shifts.some(x=>x.moved):null,guess=false;
  if(hunter){
   const {L,C,H}=hunter.d,big=Math.max(.5,hunter.limit/2);
   if(strength===null&&(Math.abs(L)>=big||Math.abs(C)>=big)){guess=true;strength=L>=big&&C<=.5?'weak':L<=-big&&C>=-.5?'strong':null}
   if(tone===null&&(S===null||strength==='ok')&&!hunter.pass)tone=H>=hunter.limit||H>=big&&H>=.6*Math.max(Math.abs(L),Math.abs(C));
   if(tone===null&&hunter.pass)tone=false;if(strength===null&&hunter.pass&&!measured)strength='ok';
  }
  const off=strength==='weak'||strength==='strong';let where=off&&tone?'both':off?'strength':tone?'tone':strength===null&&tone===null||strength===null&&!hunter?.pass||tone===null&&!hunter?'unknown':'none';
  if(where==='none'&&hunter&&!hunter.pass)where='look';
  const title={look:'Renk maddesi aynı, görünüm farklı',strength:'Fark renk gücünde',tone:'Fark tonda',both:'Hem güç hem ton farklı',none:'Anlamlı fark yok',unknown:'Farkın yeri belli değil'}[where];
  if(S!==null)why.push('Güç: referansın %'+f(S,1)+' kadarı'+(strength==='ok'?', ±%'+f(tolerance,1)+' payın içinde.':strength==='weak'?'. Lot zayıf.':'. Lot güçlü.'));
  else if(guess)why.push(strength==='weak'?'Numune daha açık ve daha mat. Bu, renk gücünün düşük olduğunu düşündürür.':strength==='strong'?'Numune daha koyu ve daha canlı. Bu, renk gücünün yüksek olduğunu düşündürür.':'L ve C birlikte anlamlı bir güç farkı göstermiyor.');
  for(const x of shifts)why.push(x.name+': '+f(x.now,3)+', referans '+f(x.ref,3)+' (%'+f(Math.abs(x.change),0)+(x.change>0?' fazla':' az')+')'+(x.moved?{brown:x.change>0?'. Renk esmerleşmiş.':'. Referanstan daha az kahve.',blue:x.change>0?'. Ton mora kaymış.':'. Ton kırmızıya kaymış.',tone:x.change>0?'. Ton sarıya kaymış.':'. Ton mora kaymış.'}[x.key]:'. Aynı sayılır.'));
  if(shifts.length)why.push('İndeksler oran olduğu için tartım ve seyreltmeden etkilenmez. Değiştiyse renk tonu gerçekten değişmiştir.');
  if(hunter)why.push(hunter.say+' Renk farkı '+f(hunter.value,2)+', sınırınız '+f(hunter.limit,2)+'.');
  const factor=S?100/S:null;
  if(where==='none')todo.push('Lotu kabul edin, şahit numune ayırın ve sonucu lot numarasıyla kaydedin.');
  if(off&&!tone&&factor)todo.push(strength==='weak'?'Aynı renk için dozu '+f(factor,3)+' ile çarpın: 100 g yerine '+f(100*factor,1)+' g. Ton aynı olduğu için bu yeterlidir.':'Taşıyıcıyla standart güce indirin: 100 kg ürüne '+f(100*(S/100-1),1)+' kg taşıyıcı. Ton değişmez.');
  if(off&&!factor)todo.push('Önce gücü eşitleyin: numuneyi '+(strength==='weak'?'%5’er artırarak':'%5’er azaltarak')+' L değeri referansla aynı olana kadar yeniden okuyun.','L eşitlendiğinde a ve b hâlâ farklıysa kalan fark tondur. Doz onu düzeltmez.','Kesin kat sayı için iki lotu spektrofotometrede birlikte okuyun, “Lotu ölç” bölümü hesaplar.');
  if(tone&&!(guess&&off)){todo.push('Doz değiştirmek çözmez, çünkü fark tonda. İki lotu aynı pH ve aynı çözücüyle yeniden ölçüp farkın gerçek olduğunu doğrulayın.');for(const x of shifts.filter(x=>x.moved))todo.push(FIX[x.key][x.change>0?'up':'down']);if(!shifts.some(x=>x.moved))todo.push('Hangi yöne karıştıracağınızı bulmak için 420, 520 ve 580 nm okumalarını ekleyin.')}
  if(where==='look')todo.push('Güç ve indeksler aynı. Farkı tane boyutu, nem, taşıyıcı, bulanıklık veya numune kalınlığı yapıyor olabilir.','İki lotu aynı elekten geçirip aynı kapta, aynı kalınlıkta yeniden okuyun. Çözeltide fark yoksa müşterinin sulu ürününde de fark beklenmez.');
  if(where==='both'&&!guess)todo.push('Sıra önemlidir: önce lotları karıştırıp tonu, sonra taşıyıcıyla gücü ayarlayın. Tersini yaparsanız güç yeniden kayar.');
  if(tone&&shifts.some(x=>x.moved))todo.push('“Eşitle” bölümüne elinizdeki lotları yazın, kaç kilo koyacağınızı hesaplarım.');
  if(hunter&&off&&factor)todo.push('L, a, b farkının bir bölümü güçten gelir. Numuneden '+f(factor,3)+' kat koyup L, a, b’yi yeniden okuyun. Kalan fark tondur.');
  if(where==='unknown')todo.push('Referans lotu aynı gün, aynı çözücüde ölçün. Güç için tepe dalga boyu, ton için 420 ve 580 nm gerekir.');
  return {where,title,strength,tone,factor,shifts,guess,why,todo};
 }

 /* ---------- 2. bring lots to the target ---------- */
 const solveLinear=(A,y)=>{const n=y.length,M=A.map((r,i)=>[...r,y[i]]);for(let c=0;c<n;c++){let p=c;for(let r=c+1;r<n;r++)if(Math.abs(M[r][c])>Math.abs(M[p][c]))p=r;if(Math.abs(M[p][c])<1e-10)return null;[M[c],M[p]]=[M[p],M[c]];for(let r=0;r<n;r++)if(r!==c){const q=M[r][c]/M[c][c];for(let k=c;k<=n;k++)M[r][k]-=q*M[c][k]}}return M.map((r,i)=>r[n]/r[i])};
 // Least squares on shares x (0 ≤ x ≤ cap, sum ≤ room) by trying every active set; at most six lots.
 function leastSquares(V,t,cap,room,fullOnly=false){
  const n=V.length,m=t.length;let best=null;
  const error=x=>t.reduce((s,ty,j)=>s+(x.reduce((a,v,i)=>a+v*V[i][j],0)-ty)**2,0);
  for(let code=0;code<3**n;code++){
   const st=[];for(let i=0,c=code;i<n;i++,c=Math.floor(c/3))st.push(c%3);
   if(st.some((s,i)=>s===2&&!Number.isFinite(cap[i])))continue;
   const free=st.map((s,i)=>s===1?i:-1).filter(i=>i>=0),x=st.map((s,i)=>s===2?cap[i]:0),used=x.reduce((a,b)=>a+b,0);if(used>room+1e-12)continue;
   const y=t.map((ty,j)=>ty-x.reduce((a,v,i)=>a+v*V[i][j],0));
   for(const full of [false,true]){
    if(fullOnly&&!full)continue;
    if(!free.length){if(!full||Math.abs(used-room)<1e-9)keep(x);continue}
    const k=free.length,A=free.map(i=>free.map(j=>V[i].reduce((a,v,q)=>a+v*V[j][q],0))),B=free.map(i=>V[i].reduce((a,v,q)=>a+v*y[q],0));
    if(full){A.forEach(r=>r.push(1));A.push([...Array(k).fill(1),0]);B.push(room-used)}else if(k>m)continue;
    const s=solveLinear(A,B);if(!s)continue;const z=x.slice();free.forEach((i,q)=>{z[i]=s[q]});if(z.every((v,i)=>v>=-1e-9&&v<=cap[i]+1e-9)&&z.reduce((a,b)=>a+b,0)<=room+1e-9)keep(z.map(v=>Math.max(0,v)));
   }
  }
  function keep(x){const e=error(x),c=x.filter(v=>v>1e-6).length;if(!best||e<best.e-1e-9||e<best.e+1e-9&&c<best.c)best={x:x.slice(),e,c}}
  return best;
 }
 // lots: [{name,e1,brown,blue,tone,kg}], the first one is the lot that has to be corrected. kg = what is in stock (optional).
 function equalise({lots,target,kg=100,tolerance=5,toneTolerance=5}={}){
  need(Array.isArray(lots)&&lots.length>=1&&lots.length<=6,'1–6 lot girin.');need(pos(target?.e1),'Hedef renk gücünü (E1%) girin.');need(pos(kg)&&kg<=1e6,'Parti miktarını girin.');need(pos(tolerance)&&tolerance<=50&&pos(toneTolerance)&&toneTolerance<=50,'Kabul payları 0–50 arasında olmalı.');
  lots=lots.map((l,i)=>({...l,name:String(l.name||(i+1)+'. lot').slice(0,60)}));for(const l of lots){need(pos(l.e1)&&l.e1<1e6,l.name+' için renk gücünü girin.');need(l.kg==null||ok(l.kg)&&l.kg>=0,l.name+' stok miktarı geçersiz.')}
  const keys=Object.keys(TONES).filter(k=>pos(target[k])&&lots.every(l=>pos(l[k]))),missing=Object.keys(TONES).filter(k=>pos(target[k])&&!keys.includes(k));
  // First row: strength. Other rows: index error, written so that it is zero when the tone is right at any strength.
  const cap=lots.map(l=>l.kg==null?Infinity:l.kg/kg),top=Math.max(...lots.map(l=>l.e1)),thin=top<target.e1&&cap.reduce((a,b)=>a+b,0)>=1,w=thin?.3:10,t=[w,...keys.map(()=>0)],V=lots.map(l=>[w*l.e1/target.e1,...keys.map(k=>l.e1/target.e1*(l[k]/target[k]-1))]);
  const read=x=>{const A=x.reduce((a,v,i)=>a+v*lots[i].e1,0),out={e1:A};for(const k of keys)out[k]=A?x.reduce((a,v,i)=>a+v*lots[i].e1*lots[i][k],0)/A:0;return out};
  const judge=x=>{const p=read(x),dev={e1:(p.e1/target.e1-1)*100};for(const k of keys)dev[k]=(p[k]/target[k]-1)*100;return {predicted:p,dev,ok:Math.abs(dev.e1)<=tolerance&&keys.every(k=>Math.abs(dev[k])<=toneTolerance),near:Math.abs(dev.e1)<=tolerance/2+1e-9&&keys.every(k=>Math.abs(dev[k])<=toneTolerance/2+1e-9)}};
  const show=x=>{const used=x.reduce((a,b)=>a+b,0),j=judge(x);return {rows:x.map((v,i)=>({name:lots[i].name,pct:v*100,kg:v*kg})).filter(r=>r.pct>.005),carrier:{pct:Math.max(0,1-used)*100,kg:Math.max(0,1-used)*kg},...j,factor:target.e1/j.predicted.e1}};
  const fit=leastSquares(V,t,cap,1,thin),best=show(fit.x);
  // How much of the first lot can be hidden in the batch while the result stays well inside the tolerance?
  let rescue=null;
  if(lots.length>1||judge([1]).near){
   const first=s=>{const c=V[0].map(v=>v*s);if(lots.length===1)return [s];const r=leastSquares(V.slice(1),t.map((v,j)=>v-c[j]),cap.slice(1),1-s);return r?[s,...r.x]:null};
   let lo=best.near?fit.x[0]:0,hi=Math.min(1,cap[0]);const good=s=>{const x=first(s);return x&&judge(x).near?x:null};
   if(good(hi))lo=hi;else for(let i=0;i<22;i++){const mid=(lo+hi)/2;if(good(mid))lo=mid;else hi=mid}
   if(lo>.005){const x=good(Math.floor(lo*1000)/1000)||good(lo);if(x)rescue=show(x)}
  }
  const notes=[];
  if(top<target.e1*(1-tolerance/100))notes.push('En güçlü lotunuz '+sig(top)+', hedef '+sig(target.e1)+'. Karıştırarak bu güce çıkılamaz. Daha güçlü bir lot ekleyin veya dozu '+f(best.factor,2)+' katına çıkarın.');
  for(const k of keys){const v=lots.map(l=>l[k]),lo=Math.min(...v),hi=Math.max(...v),q=target[k];if(lo>q*(1+toneTolerance/100))notes.push(TONES[k][0]+' hedefi '+f(q,3)+', elinizdeki en düşük '+f(lo,3)+'. Bu lotlarla hedefe inilemez. '+FIX[k].up);else if(hi<q*(1-toneTolerance/100))notes.push(TONES[k][0]+' hedefi '+f(q,3)+', elinizdeki en yüksek '+f(hi,3)+'. Bu lotlarla hedefe çıkılamaz. '+FIX[k].down)}
  for(const k of missing)notes.push(TONES[k][0]+' bazı lotlarda yazılmadığı için hesaba katılmadı.');
  if(!keys.length)notes.push('Yalnız renk gücü eşitlendi. Tonu da eşitlemek için bütün lotların kahve ve mavi indeksini yazın.');
  const short=lots.filter((l,i)=>l.kg!=null&&fit.x[i]>=cap[i]-1e-9&&!best.ok);if(short.length)notes.push(short.map(l=>l.name).join(', ')+' stokta yetmiyor. Partiyi küçültün veya yeni lot ekleyin.');
  const todo=best.ok?['Önce 100 g’lık deneme karışımı yapın, aynı yöntemle güç ve indeksleri ölçün.','Sonuç payın içindeyse büyük partiyi aynı oranla karıştırın, üç noktadan numune alın.','L, a, b farkını müşterinin ürününde, aynı dozda doğrulayın.']:['Bu lotlarla hedef tutmuyor. Yukarıdaki nedeni giderin, sonra yeniden hesaplayın.'];
  return {kg,keys,target:{...target},best,rescue:rescue&&Math.abs((rescue.rows.find(r=>r.name===lots[0].name)?.pct||0)-(best.rows.find(r=>r.name===lots[0].name)?.pct||0))>1?rescue:null,notes,todo};
 }

 /* ---------- 3. spray-dried powder ---------- */
 // Drying removes water only, so the colour per kg of dry matter must stay the same.
 function powder({feedE1,feedSolids,moisture=5,feedKg,powderKg,powderE1}={}){
  need(pos(feedE1),'Besleme çözeltisinin renk gücünü (E1%) girin.');need(pos(feedSolids)&&feedSolids<90,'Besleme kuru maddesini (%) girin.');need(ok(moisture)&&moisture>=0&&moisture<20,'Toz nemi 0–20 arasında olmalı.');
  const expected=feedE1/(feedSolids/100)*(1-moisture/100),out={expected,concentration:(100-moisture)/feedSolids,theoreticalKg:null,collected:null,kept:null,overall:null,level:'ok',title:'Teorik toz rengi '+sig(expected),why:['Kuruturken yalnız su gider. '+sig(feedE1)+' güçlü, %'+f(feedSolids,1)+' kuru maddeli besleme, %'+f(moisture,1)+' nemli tozda '+sig(expected)+' olmalı.'],todo:[]};
  if(feedKg!=null){need(pos(feedKg),'Besleme miktarı geçersiz.');out.theoreticalKg=feedKg*feedSolids/(100-moisture);out.waterKg=feedKg-out.theoreticalKg;out.why.push(f(feedKg,1)+' kg beslemeden en çok '+f(out.theoreticalKg,1)+' kg toz çıkar, '+f(out.waterKg,1)+' kg su uçar.')}
  if(powderKg!=null){need(pos(powderKg)&&out.theoreticalKg,'Toz miktarı için besleme kilosunu da girin.');out.collected=powderKg/out.theoreticalKg*100;out.why.push('Toplama verimi %'+f(out.collected,1)+'.');if(out.collected>102){out.level='stop';out.title='Toz, beslemedeki kuru maddeden fazla';out.todo.push('Kuru madde, nem veya tartım hatalı. Üçünü yeniden ölçün.')}else if(out.collected<80){out.level='warn';out.todo.push('Toz duvarda veya siklonda kalıyor. Çıkış sıcaklığını 5 °C düşürün, taşıyıcıyı artırın veya DE 10 maltodekstrine geçin.')}}
  if(powderE1!=null){
   need(pos(powderE1),'Tozun renk gücü geçersiz.');out.kept=powderE1/expected*100;if(out.collected)out.overall=out.kept*out.collected/100;
   out.why.push('Tozda ölçülen '+sig(powderE1)+', teorinin %'+f(out.kept,1)+' kadarı.'+(out.overall?' Beslemedeki rengin %'+f(out.overall,1)+' kadarı çuvala girdi.':''));
   if(out.level==='stop');
   else if(out.kept>105){out.level='stop';out.title='Toz teoriden güçlü çıktı';out.todo.push('Bu mümkün değildir. Besleme kuru maddesi, toz nemi, tartım veya seyreltmede hata var. Beslemeyi ve tozu aynı gün, aynı çözücüde yeniden ölçün.')}
   else if(out.kept>=95){if(out.level==='ok')out.title='Kurutma rengi korudu';out.todo.push('Bu ayarları parti kartına yazın ve sonraki partide tekrarlayın.')}
   else{out.level=out.kept<88?'stop':'warn';out.title='Kurutmada %'+f(100-out.kept,1)+' renk kaybı';out.todo.push('Kahve indeksini besleme ve tozda karşılaştırın. Yükseldiyse kayıp ısıdandır: çıkış sıcaklığını 5 °C düşürün.','İndeks aynıysa beslemenin bekleme süresini, pH’ını ve tozun tam çözünüp çözünmediğini denetleyin.','Çözelti bulanıksa 0,45 µm süzüp yeniden okuyun.')}
  }else out.todo.push('Tozu 0,1 g / 100 mL çözüp aynı dalga boyunda okuyun, sonucu buraya yazın. Kurutmada ne kadar renk kaybettiğinizi söylerim.');
  return out;
 }
 // The feed that gives a wanted powder. parts: [{name,e1,solids,share}] shares of the coloured raw materials.
 function feed({target,parts,moisture=5,loss=3,feedSolids=30,kg=100,carrierDry=95}={}){
  need(pos(target),'Hedef toz gücünü girin.');need(Array.isArray(parts)&&parts.length>=1&&parts.length<=4,'1–4 renk kaynağı girin.');need(ok(moisture)&&moisture>=0&&moisture<20&&ok(loss)&&loss>=0&&loss<60&&pos(feedSolids)&&feedSolids<=60&&pos(kg),'Nem, kayıp, kuru madde veya miktar geçersiz.');
  const sum=parts.reduce((a,p)=>a+(p.share??1),0);for(const p of parts)need(pos(p.e1)&&pos(p.solids)&&p.solids<=100&&pos(p.share??1),'Her renk kaynağının gücünü ve kuru maddesini girin.');
  const mixE1=parts.reduce((a,p)=>a+p.e1*(p.share??1)/sum,0),mixDry=parts.reduce((a,p)=>a+p.solids*(p.share??1)/sum,0),per=target/(1-loss/100)/mixE1,dry=1-moisture/100,colourDry=per*mixDry/100;
  const maxTarget=dry/(mixDry/100)*mixE1*(1-loss/100);need(colourDry<dry,'Bu konsantreyle en çok '+sig(maxTarget)+' güçte toz olur, taşıyıcıya yer kalmaz. Daha güçlü konsantre seçin.');
  const carrier=(dry-colourDry)/(carrierDry/100),total=dry/(feedSolids/100),water=total-per-carrier;need(water>=0,'Konsantrenin kendi suyu beslemeyi %'+f(dry/(per+carrier)*100,0)+' kuru maddeye indiriyor. Besleme kuru maddesini düşürün.');
  const scale=kg/total,carrierShare=(dry-colourDry)/dry*100,rows=[...parts.map((p,i)=>({name:p.name||(i+1)+'. renk',kg:per*(p.share??1)/sum*scale})),{name:'Taşıyıcı (maltodekstrin)',kg:carrier*scale},{name:'Su',kg:water*scale}].map(r=>({...r,pct:r.kg/kg*100}));
  return {rows,kg,powderKg:scale,feedE1:mixE1*per/total,feedSolids,carrierShare,maxTarget,notes:[carrierShare<35?'Taşıyıcı kuru maddenin yalnız %'+f(carrierShare,0)+' kadarı. Şekerli konsantrede toz duvara yapışabilir. Hedef gücü düşürün veya saflaştırılmış konsantre kullanın.':'Taşıyıcı kuru maddenin %'+f(carrierShare,0)+' kadarı.','Beslemeyi kurutucuya vermeden okuyun: renk gücü '+sig(mixE1*per/total)+', kuru madde %'+f(feedSolids,1)+' olmalı.','Hesaba %'+f(loss,1)+' kurutma kaybı katıldı.']};
 }
 // How many grams to weigh so that the reading lands in the reliable range.
 function weigh({e1,volMl=100,df=1,aim=.5}){need(pos(e1)&&pos(volMl)&&pos(df)&&pos(aim),'Beklenen renk gücünü girin.');return {grams:aim*df*volMl/(100*e1),range:[.2,.8].map(a=>a*df*volMl/(100*e1))}}

 // Small bench sums that the quality desk does all day.
 const brix=({value,from,to})=>{need(pos(value)&&pos(from)&&pos(to)&&from<=100&&to<=100,'Değeri ve iki Brix’i yazın.');return value*to/from};
 const loss=({start,end})=>{need(pos(start)&&typeof end==='number'&&end>=0,'Başlangıç ve son değeri yazın.');return (start-end)/start*100};
 // kg of colour for a batch: wanted strength × batch ÷ strength in stock.
 const need4=({target,power,kg})=>{need(pos(target)&&pos(power)&&pos(kg),'İstenen gücü, elinizdeki gücü ve parti miktarını yazın.');need(target<=power,'İstenen güç elinizdekinden yüksek, seyreltmeyle ulaşılamaz. Daha güçlü ham madde gerekir.');return {colour:kg*target/power,rest:kg-kg*target/power}};
 const salt=rows=>{const v=rows.filter(r=>pos(r.pct)&&typeof r.salt==='number'&&r.salt>=0);need(v.length,'En az bir satır yazın.');return v.reduce((a,r)=>a+r.pct*r.salt/100,0)};
 const api={brix,loss,need4,salt,colour,seen,words,diagnose,equalise,powder,feed,weigh,TONES,FIX,labOf,xyzOf,hunterOf,xyzHunter};
 if(node)module.exports=api;else root.CLColourLab=api;
})(globalThis);
