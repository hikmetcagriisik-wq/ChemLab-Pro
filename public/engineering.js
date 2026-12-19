'use strict';

(function(root){
  // CIEDE2000, kL = kC = kH = 1. Only for CIELAB pairs under the same conditions.
  function deltaE00(first,second) {
    for(const p of [first,second]){
      if(!Array.isArray(p)||p.length!==3||!p.every(Number.isFinite)||p[0]<0||p[0]>100)
        throw new RangeError('Geçersiz CIELAB koordinatları');
    }
    const [[L,a,b],[l,x,y]]=[first,second];
    const rad=Math.PI/180;
    const ratio=c=>c===0?0:1/Math.sqrt(1+(25/c)**7);
    const gain=1+(1-ratio((Math.hypot(a,b)+Math.hypot(x,y))/2))/2;
    const c1=Math.hypot(a*gain,b),c2=Math.hypot(x*gain,y);
    const hue=(u,v)=>(Math.atan2(v,u*gain)/rad+360)%360;
    const h1=c1===0?0:hue(a,b),h2=c2===0?0:hue(x,y);
    const achromatic=c1*c2===0, diff=h2-h1;
    const wrap=Math.abs(diff)>180+1e-12;
    const dh=achromatic?0:wrap?diff-360*Math.sign(diff):diff;
    const H=achromatic?h1+h2:(h1+h2+(wrap?(h1+h2<360?360:-360):0))/2;
    const C=(c1+c2)/2;
    const cos=d=>Math.cos(rad*d);
    const T=1-0.17*cos(H-30)+0.24*cos(2*H)+0.32*cos(3*H+6)-0.2*cos(4*H-63);
    const rt=-2*ratio(C)*Math.sin(60*rad*Math.exp(-(((H-275)/25)**2)));
    const D=((L+l)/2-50)**2;
    const dl=(l-L)/(1+0.015*D/Math.sqrt(20+D));
    const dc=(c2-c1)/(1+0.045*C);
    const dH=2*Math.sqrt(c1*c2)*Math.sin(rad*dh/2)/(1+0.015*C*T);
    return Math.sqrt(dl*dl+dc*dc+dH*dH+rt*dc*dH);
  }

  // All masses in kg, moisture on wet basis. Potencies refer to whole material.
  function spray({water,dry,moisture,feedStrength,retention,collection,powder,powderMoisture,powderStrength}){
    const valid=(n,max=Infinity)=>Number.isFinite(n)&&n>=0&&n<=max;
    if(!valid(water)||!valid(dry)||dry===0||!valid(moisture)||moisture>=100)
      throw Error('Besleme suyu, pozitif kuru madde ve %0–100 arası hedef nem girin (%100 hariç).');
    if([feedStrength,powder,powderStrength].some(n=>n!=null&&!valid(n))||
      [retention,collection,powderMoisture].some(n=>n!=null&&!valid(n,100))||powderMoisture===100)
      throw Error('Negatif kütle, negatif potens veya aralık dışı yüzde girilemez.');
    const feed=water+dry;
    const theoretical=dry/(1-moisture/100);
    if(!Number.isFinite(feed)||!Number.isFinite(theoretical))throw Error('Kütle değerleri hesaplama aralığı dışında.');
    const excess=(a,b)=>a-b>16*Number.EPSILON*Math.max(a,b);
    if(excess(theoretical,feed))throw Error('Hedef nem beslemedekinden fazla su gerektiriyor.');
    const result={feed,solids:dry/feed*100,theoretical,evaporated:Math.max(0,feed-theoretical),
      estimate:collection==null?null:theoretical*collection/100,
      potency:feedStrength==null||retention==null?null:feedStrength*feed/theoretical*retention/100,
      dryRecovery:null,colourRecovery:null,retained:null,recoveredDry:null,powderWater:null,uncollectedDry:null,unaccountedWater:null};
    if(powder!=null && excess(powder,feed))throw Error('Toplanan toz besleme kütlesini aşıyor.');
    if(powder!=null && powderMoisture!=null){
      const recovered=powder*(1-powderMoisture/100);
      const wet=powder*(powderMoisture/100);
      if(excess(recovered,dry)||excess(wet,water))
        throw Error('Toplanan kuru madde veya su beslemedekinden fazla. Tartım ve nemi kontrol edin.');
      result.recoveredDry=recovered;
      result.powderWater=wet;
      result.uncollectedDry=Math.max(0,dry-recovered);
      result.unaccountedWater=Math.max(0,water-wet);
      result.dryRecovery=recovered/dry*100;
    }
    if(feedStrength>0&&powderStrength!=null&&powder!==0){
      if(powder!=null)result.colourRecovery=powderStrength*powder/(feedStrength*feed)*100;
      if(powderMoisture!=null&&powder!==0)
        result.retained=powderStrength/(1-powderMoisture/100)/(feedStrength*feed/dry)*100;
    }
    if(Object.values(result).some(v=>v!=null&&!Number.isFinite(v)))throw Error('Hesaplama aralığı aşıldı. Birimleri doğrulayın.');
    return result;
  }

  // Unweighted least squares. x = standard concentration (mg/L), y = net absorbance.
  function absorbanceWindow(input){
    if(input==null)return null;
    const {instrument,low,high}=input;
    if(typeof instrument!=='string'||!instrument.trim()||instrument.length>60||
      !Number.isFinite(low)||!Number.isFinite(high)||low<0||high<=low)
      throw Error('Cihaz ve yöntem kodu ile artan iki net absorbans sınırı girin.');
    return {instrument:instrument.trim(),low,high};
  }
  function checkAbsorbance(value,window,label='Numune'){
    const range=absorbanceWindow(window);
    if(!Number.isFinite(value)||value<0)throw Error(label+' için geçerli net absorbans gerekli.');
    if(range){
      const eps=Number.EPSILON*8*Math.max(Math.abs(value),range.high);
      if(value<range.low-eps||value>range.high+eps)
        throw Error(label+' net absorbansı ('+Number(value.toPrecision(10))+') doğrulanmış aralığın dışında ('+range.low+'–'+range.high+'). Hazırlığı ve seyreltmeyi kontrol edip yeniden ölçün.');
    }
    return range;
  }
  function calibrate(pairs,window){
    if(!Array.isArray(pairs)||pairs.length<3||pairs.length>100||pairs.some(p=>
      !Array.isArray(p)||p.length!==2||!p.every(n=>Number.isFinite(n)&&n>=0)))
      throw Error('3–100 adet geçerli standart ve net absorbans çifti girin.');
    const n=pairs.length;
    if(window!=null)pairs.forEach((pair,i)=>checkAbsorbance(pair[1],window,'Standart '+(i+1)));
    const concentrations=pairs.map(p=>p[0]);
    if(new Set(concentrations).size<3)throw Error('En az üç ayrı derişim düzeyi gerekir.');
    const xMean=pairs.reduce((s,p)=>s+p[0],0)/n;
    const yMean=pairs.reduce((s,p)=>s+p[1],0)/n;
    let xx=0,xy=0,yy=0;
    for(const [x,y] of pairs){
      xx+=(x-xMean)**2;xy+=(x-xMean)*(y-yMean);yy+=(y-yMean)**2;
    }
    const slope=xy/xx;
    const intercept=yMean-slope*xMean;
    if(!(slope>0&&Number.isFinite(slope)&&Number.isFinite(intercept)&&yy>0))throw Error('Pozitif eğimli kalibrasyon doğrusu kurulamadı.');
    const sorted=pairs.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
    for(let i=1;i<n;i++){
      if(sorted[i][0]!==sorted[i-1][0]&&sorted[i][1]<=sorted[i-1][1])
        throw Error('Artan derişimlerde yanıt artmıyor. Standartları ve doğrusal aralığı inceleyin.');
    }
    const residuals=pairs.map(([x,y])=>y-(slope*x+intercept));
    const ss=residuals.reduce((v,r)=>v+r*r,0);
    const r2=1-ss/yy;
    const sy=Math.sqrt(ss/(n-2));
    if(![r2,sy].every(Number.isFinite))throw Error('Ölçüm büyüklüklerini doğrulayın.');
    return {slope,intercept,r2,sy,residuals,low:sorted[0][0],high:sorted.at(-1)[0],
      minY:Math.min(...pairs.map(p=>p[1])),maxY:Math.max(...pairs.map(p=>p[1]))};
  }
  function concentration(curve,abs,df,massG,volumeMl){
    if(![abs,df,massG,volumeMl].every(Number.isFinite)||abs<0||df<1||massG<=0||volumeMl<=0)
      throw Error('Ölçüm, seyreltme, tartım ve hacmi doğrulayın.');
    const x=(abs-curve.intercept)/curve.slope;
    const eps=Number.EPSILON*16*Math.max(curve.high,1);
    if(abs<curve.minY||abs>curve.maxY||x<curve.low-eps||x>curve.high+eps)
      throw Error('Numune kalibrasyon aralığı dışında. Ekstrapolasyon yapılmadı.');
    const measured=Math.max(curve.low,Math.min(curve.high,x));
    const prepared=measured*df,mgKg=prepared*volumeMl/massG;
    if(![measured,prepared,mgKg].every(Number.isFinite))throw Error('Derişim hesaplanamadı.');
    return {measured,prepared,mgKg};
  }
  function parseStandards(raw){
    const lines=raw.trim().split(/\r?\n/).filter(s=>s.trim());
    return lines.map((s,i)=>{
      const p=s.trim().split(/\s*;\s*|\s+/);
      if(p.length!==2||!p.every(v=>/^(?:\d+([.,]\d+)?|[.,]\d+)$/.test(v)))throw Error((i+1)+'. satırda iki sayı olmalı.');
      return p.map(v=>Number(v.replace(',','.')));
    });
  }
  // The application batch is a finished food mass, never the pigment-production batch.
  function applicationDose(value,unit='pct',finished=''){
    const normalize=v=>String(v??'').trim().replace(',','.').replace(/^\./,'0.');
    const dose=normalize(value),kg=normalize(finished);
    if(!dose&&!kg)return null;
    if(!['pct','ppm','g100'].includes(unit)||!/^\d{1,9}(?:\.\d{1,12})?$/.test(dose))
      throw Error('Nihai ürün için bir doz ve kütle birimi girin.');
    const [whole,part='']=dose.split('.');
    const factor={pct:1n,ppm:10000n,g100:1000n}[unit];
    const raw=BigInt(whole+part.padEnd(12,'0'));
    const scaled=raw/factor;
    if(raw%factor||scaled<=0n||scaled>100000000000000n)
      throw Error('Doz %0 üzerinde, en fazla %100 ve yüzde olarak en çok 12 ondalık basamak olmalı.');
    const decimal=(n,digits)=>{
      const s=n.toString().padStart(digits+1,'0');
      return (s.slice(0,-digits)+'.'+s.slice(-digits)).replace(/\.?0+$/,'');
    };
    const pct=decimal(scaled,12),ppm=decimal(scaled,8),g100=decimal(scaled,9);
    if(kg&&(!/^\d{1,9}(?:\.\d{1,9})?$/.test(kg)||Number(kg)<=0))throw Error('Nihai ürün kütlesini pozitif kg olarak girin.');
    const [a,b='']=kg.split('.');
    const total=kg?BigInt(a+b.padEnd(9,'0')):null;
    const netG=kg?decimal(total*scaled,20):null;
    const baseKg=kg?decimal(total*(100000000000000n-scaled),23):null;
    return {pct,ppm,g100,finishedKg:kg?decimal(total,9):null,netG,baseKg};
  }
  // Dose is the mass fraction retained in finished product. Loss applies to
  // the preparate alone, not batch yield or pigment degradation.
  function evaluateOffers(offers,batchKg){
    if(!Array.isArray(offers)||offers.length<1||offers.length>3)throw Error('En fazla üç aday seçin.');
    if(batchKg!=null&&(!Number.isFinite(batchKg)||batchKg<=0||batchKg>50000))throw Error('Parti miktarı 0–50.000 kg aralığında ve pozitif olmalı.');
    const ids=new Set();
    const rows=offers.map(o=>{
      if(!o?.id||ids.has(o.id))throw Error('Her satırda farklı bir ticari form seçin.');
      ids.add(o.id);
      if(!['pct','ppm','g100'].includes(o.unit)||!Number.isFinite(o.dose)||o.dose<=0)throw Error('Pozitif doz ve geçerli kütle birimi girin.');
      const fraction=o.dose/({pct:100,ppm:1000000,g100:100000})[o.unit];
      if(fraction>1)throw Error('Nihai ürün kütlesini aşan doz girildi.');
      if(o.price!=null&&(!Number.isFinite(o.price)||o.price<=0))throw Error('Birim fiyatı kontrol edin.');
      if(o.loss!=null&&(!Number.isFinite(o.loss)||o.loss<0||o.loss>=100))throw Error('Hazırlama kaybı %0 ile %100 arasında olmalı (%100 hariç).');
      const netCost=o.price==null?null:fraction*o.price;
      const gross=o.loss==null?null:fraction/(1-o.loss/100);
      const cost=gross==null||o.price==null?null:gross*o.price;
      const r={id:o.id,pct:fraction*100,ppm:fraction*1000000,netCost,cost,
        retainedKg:batchKg==null?null:batchKg*fraction,
        requiredKg:batchKg==null||gross==null?null:batchKg*gross,
        batchCost:batchKg==null||cost==null?null:batchKg*cost};
      if(Object.entries(r).some(([k,v])=>k!=='id'&&v!=null&&!Number.isFinite(v)))throw Error('Büyüklükleri ve birimleri kontrol edin.');
      return r;
    });
    const comparable=rows.length>=2&&rows.every(r=>r.cost!=null)&&offers.every(o=>o.equivalent===true);
    if(comparable){
      const base=rows[0].cost;
      for(const row of rows)row.changePct=(row.cost/base-1)*100;
    }
    return {rows,comparable};
  }
  // Piecewise interpolation only within the measured, ordered series.
  function titration(x){
    const positive=n=>Number.isFinite(n)&&n>0;
    const checkPh=n=>Number.isFinite(n)&&n>=0&&n<=14;
    const sign=x.type==='acid'?-1:x.type==='base'?1:0;
    if(!sign||!checkPh(x.start)||!positive(x.sample)||!positive(x.batch)||
      !positive(x.assay)||x.assay>100||!['L','kg'].includes(x.basis)||!['active','g','ml'].includes(x.unit))
      throw Error('Başlangıç, stok saflığı, numune ve parti esasını kontrol edin.');
    if((x.density!=null&&!positive(x.density))||(x.unit==='ml'&&!positive(x.density)))throw Error('mL için aynı stokun ölçülen yoğunluğu gerekir.');
    const data=String(x.points||'').trim().split(/\r?\n/);
    if(data.length<3||data.length>100)throw Error('Başlangıç dahil 3–100 ölçüm girin.');
    const series=data.map((line,i)=>{
      const pair=line.trim().split(/\s*;\s*/);
      if(pair.length!==2||!pair.every(v=>/^\d+([,.]\d+)?$/.test(v)))throw Error((i+1)+'. satırda kümülatif miktar ve pH girin.');
      const [amount,ph]=pair.map(v=>Number(v.replace(',','.')));
      if(!Number.isFinite(amount)||!checkPh(ph))throw Error('Geçersiz miktar veya pH.');
      return {amount,ph};
    });
    if(series[0].amount!==0||series[0].ph!==x.start)throw Error('İlk satır 0 ilave ve ölçülen başlangıç pH olmalı.');
    for(let i=1;i<series.length;i++){
      const a=series[i-1],b=series[i];
      if(b.amount<=a.amount||sign*(b.ph-a.ph)<=0)throw Error('Kümülatif miktar artmalı ve pH seçilen yönde ilerlemeli. Tekrarlı ve ters noktaları inceleyin.');
    }
    const forward=x.mode==='forward';
    if(!['forward','inverse'].includes(x.mode))throw Error('Hesap yönünü seçin.');
    const value=p=>forward?p.amount:p.ph*sign;
    const target=forward?x.addition:x.target*sign;
    if(!(forward?Number.isFinite(x.addition):checkPh(x.target))||target<value(series[0])||target>value(series.at(-1)))
      throw Error('Hedef ölçüm aralığının dışında. Aralık dışına tahmin yapılmaz.');
    const i=Math.max(1,series.findIndex(p=>value(p)>=target)),a=series[i-1],b=series[i];
    const fraction=(target-value(a))/(value(b)-value(a));
    const amount=forward?x.addition:fraction===1?b.amount:a.amount+(b.amount-a.amount)*fraction;
    const ph=forward?(fraction===1?b.ph:a.ph+(b.ph-a.ph)*fraction):x.target;
    const per=x.unit==='active'?1:x.assay/100*(x.unit==='ml'?x.density:1);
    const scale=1000/x.sample;
    const factor=(b.amount-a.amount)*per*scale/Math.abs(b.ph-a.ph);
    const active=amount*per*scale;
    const stockG=active*x.batch/(x.assay/100);
    const volume=x.density==null?null:stockG/x.density;
    if(!positive(factor)||![active,stockG,volume??0].every(Number.isFinite))throw Error('Ölçüm ölçeğini kontrol edin.');
    return {ph,amount,active,stockG,volume,factor,interval:[a.ph,b.ph],exact:fraction===0||fraction===1};
  }
  // Only accept labelled, single-valued targets. Leave ranges and alternatives for review.
  function salesDoses(note){
    const text=String(note??'').toLowerCase().replace(/i\u0307/g,'i').replace(/ı/g,'i');
    const read=(pattern)=>{
      const hits=[...text.matchAll(pattern)];
      if(hits.length!==1)return null;
      const tail=text.slice(hits[0].index+hits[0][0].length);
      if(/^\s*(?:[-–—/+<>≈]|\d|ile\b|veya\b|ya da\b|or\b|değil|arali|civari|altinda|üstünde|kadar|to\b)/.test(tail))return null;
      return hits[0];
    };
    const acid=read(/\b(?:askorbik(?:\s+asit)?|ascorbic acid|c\s*vitamini|vitamin\s*c)(?:\s+dozu)?\s*[:=]?\s*(\d+(?:[.,]\d+)?)\s*(?:ppm|mg\/kg)\b/g);
    const dose=read(/\b(?:preparat|renklendirici|colorant|colourant)(?:\s+(?:dozu|dose))?\s*[:=]?\s*(%?)\s*(\d+(?:[.,]\d+)?)\s*(ppm\b|mg\/kg\b|g\/100\s*kg\b|%)?/g);
    const mass=read(/\b(?:nihai ürün|son ürün|finished product)\s*[:=]?\s*(\d+(?:[.,]\d+)?)\s*kg\b/g);
    let doseInput=null;
    if(dose && Boolean(dose[1])!==Boolean(dose[3])){
      const unit=dose[1]||dose[3];
      doseInput={value:dose[2],unit:unit==='%'?'pct':unit.startsWith('g/')?'g100':'ppm',kg:mass?.[1]||''};
    }
    return {doseInput,ascorbicPpm:acid?Number(acid[1].replace(',','.')):null};
  }

  // Mass-basis water adjustment. Apparent extract Brix is a pilot proxy only.
  function brix(data){
    if(!data||!['sucrose','extract'].includes(data.basis))throw Error('Şeker çözeltisi veya sulu ekstrakt seçin.');
    const {basis,mass,start,target,actualMass=null,actualBrix=null}=data;
    const method=typeof data.method==='string'?data.method.trim():'';
    if(!method||method.length>80||/[\r\n]/.test(method))throw Error('Ölçüm yöntemi ve cihaz rumuzunu girin.');
    if(data.confirmed!==true)throw Error('Su esasını ve aynı referans sıcaklığındaki ölçüm yöntemini doğrulayın.');
    const positive=n=>Number.isFinite(n)&&n>0;
    if(!positive(mass)||!positive(start)||!positive(target)||start>=100||target>=100)
      throw Error('Pozitif tartım ve 0 ile 100 arasında başlangıç ve hedef °Bx girin. Uç değerler dahil değildir.');
    const input={basis,method,mass,start,target,confirmed:true,actualMass,actualBrix};
    const equivalent=mass*(start/100);
    const finalMass=start===target?mass:mass*(start/target);
    if(!positive(finalMass)||!positive(equivalent)||finalMass<=equivalent)throw Error('Kütle hesabı aralık dışında.');
    const change=finalMass-mass;
    let observed=null;
    if(actualMass!=null||actualBrix!=null){
      if(!positive(actualMass)||!Number.isFinite(actualBrix)||actualBrix<0||actualBrix>=100)
        throw Error('Ölçülen son kütle ve son °Bx birlikte girilmelidir. Kütle pozitif, okuma 0 ile 100 arasında olmalı (100 hariç).');
      observed={massGap:actualMass-finalMass,offset:actualBrix-target,equivalentGap:actualMass*(actualBrix/100)-equivalent};
    }
    return {input,equivalent,finalMass,change,observed};
  }
  function brixLines(data){
    const {input:i,equivalent,finalMass,change,observed:o}=brix(data);
    const n=x=>Number(x.toPrecision(8)).toLocaleString('tr-TR',{maximumSignificantDigits:8}),
      kg=x=>n(x)+' kg',bx=x=>n(x)+' °Bx';
    const lines=['Brix · '+(i.basis==='extract'?'Sulu ekstrakt · görünür değer':'Sakkaroz ve su')+' · '+i.method+' · 20 °C referansı',
      'Başlangıç '+kg(i.mass)+' · '+bx(i.start)+' → hedef '+bx(i.target)+' · Sakkaroz eşdeğeri '+kg(equivalent),
      'Teorik son kütle '+kg(finalMass)+' · '+(change>0?'Eklenecek su '+kg(change):change<0?'Uzaklaştırılacak su '+kg(-change):'Su değişimi yok')];
    if(o)lines.push('Ölçülen son durum '+kg(i.actualMass)+' · '+bx(i.actualBrix),
      'Ölçüm eksi hedef · '+kg(o.massGap)+' · '+bx(o.offset)+' · Başlangıca göre eşdeğer farkı '+kg(o.equivalentGap));
    else lines.push('Son tartım ve Brix ölçümü bekleniyor.');
    if(i.basis==='extract')lines.push('Ekstrakt için pilot tahminidir. Toplam kuru madde veya gerçek şeker miktarını vermez. Matrise özgü ölçümlerle doğrulayın.');
    lines.push('Yalnız su değişimi ve sabit sakkaroz eşdeğeri varsayıldı. Çözünürlük ve proses uygulanabilirliğini doğrulayın.');
    return lines;
  }
  const api={brix,brixLines,salesDoses,applicationDose,absorbanceWindow,checkAbsorbance,titration,deltaE00,spray,calibrate,concentration,parseStandards,evaluateOffers};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.ChemEngineering=api;
})(globalThis);
