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
    if(theoretical>feed+1e-9)throw Error('Hedef nem beslemedekinden fazla su gerektiriyor.');
    const result={feed,solids:dry/feed*100,theoretical,evaporated:Math.max(0,feed-theoretical),
      estimate:collection==null?null:theoretical*collection/100,
      potency:feedStrength==null||retention==null?null:feedStrength*feed/theoretical*retention/100,
      dryRecovery:null,colourRecovery:null,retained:null};
    if(powder!=null && powder>feed)throw Error('Toplanan toz besleme kütlesini aşıyor.');
    if(powder!=null && powderMoisture!=null){
      const recovered=powder*(1-powderMoisture/100);
      if(recovered>dry+1e-9||powder-recovered>water+1e-9)
        throw Error('Toplanan kuru madde veya su beslemedekinden fazla. Tartım ve nemi kontrol edin.');
      result.dryRecovery=recovered/dry*100;
    }
    if(feedStrength>0&&powderStrength!=null){
      if(powder!=null)result.colourRecovery=powderStrength*powder/(feedStrength*feed)*100;
      if(powderMoisture!=null&&powder!==0)
        result.retained=powderStrength/(1-powderMoisture/100)/(feedStrength*feed/dry)*100;
    }
    return result;
  }

  const api={deltaE00,spray};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.ChemEngineering=api;
})(globalThis);
