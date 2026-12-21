'use strict';
// QC-only calculations. All suggestions concern a fresh trial, never update a batch.
(function(root){
 const positive=x=>Number.isFinite(x)&&x>0;
 const requireValue=(ok,message)=>{if(!ok)throw Error(message)};
 function fraction(g,base,total=false){
  requireValue(positive(g)&&positive(base)&&(!total||g<base),'Ürün ve baz tartımlarını kontrol et. Son toplam renklendiriciden büyük olmalı.');
  const x=g/(total?base:base+g);
  requireValue(positive(x)&&x<1,'Kütle kesri hesaplanamadı.');return x;
 }
 function grams(x,base,total){
  requireValue(positive(x)&&x<1&&positive(base),'Hedef doz fiziksel aralığın dışında. Seyreltme ve ölçüm bazını kontrol et.');
  const g=base*x/(total?1:1-x);
  requireValue(positive(g),'Hedef tartım hesaplanamadı.');return g;
 }
 function change(g,target){
  const delta=target-g,percent=delta/g*100;
  requireValue(positive(g)&&positive(target)&&Number.isFinite(percent),'Pozitif ve geçerli tartım gerekli.');
  return {target,delta,percent};
 }
 function spectrum({g,base,total=false,refG,refBase,product,reference,mode,confirmed}){
  requireValue(confirmed,'Aynı koşulları ve yöntemin doğrusal çalışma aralığını teyit et.');
  requireValue(positive(product)&&positive(reference),'Ürün ve hedef için pozitif, karşılaştırılabilir iki ölçüm gerekli.');
  if(base==null&&total&&mode==='net'){
   const target=g*reference/product;
   return {...change(g,target),ref:refG!=null||refBase!=null?fraction(refG,refBase,total):null};
  }
  const x=fraction(g,base,total);
  const ref=refG!=null||refBase!=null?fraction(refG,refBase,total):null;
  requireValue(mode==='net'||mode==='e1','Ölçüm türü seç.');
  if(mode==='e1')requireValue(ref!=null,'E1% ile eş güç için referans dozu gerekli. Tartım bilinmiyorsa hedef net A kullan.');
  // Matched densities, optical paths, background corrections and dilution for net A.
  const y=(mode==='net'?x:ref)*reference/product;
  return {...change(g,grams(y,base,total)),x,y,ref,relative:ref==null?null:ref/y};
 }
 function colour(v){return Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)&&v[0]>=0&&v[0]<=100}
 const sub=(a,b)=>a.map((v,i)=>v-b[i]);
 function lab({g,base,total=false,product,reference,secondG,second,confirmed,response='auto'}){
  requireValue(positive(g),'Üründen tarttığın gramı gir.');
  if(base!=null)fraction(g,base,total);
  const up=total&&base!=null?g+Math.min(g*.1,(base-g)/2):g*1.1;
  const plan={trials:[g*.9,g,up]};
  requireValue(colour(product),'Ürünün üç renk koordinatını gir. L, 0 ile 100 arasında olmalı.');
  if(reference==null)return plan;
  requireValue(colour(reference),'Standart için üç koordinatı da gir. L, 0 ile 100 arasında olmalı.');
  const diff=sub(reference,product),distance=Math.hypot(...diff);
  requireValue(Number.isFinite(distance),'Koordinatları kontrol et.');
  Object.assign(plan,{distance,diff});
  if(distance===0)return {...plan,...change(g,g),residual:0};
  if(secondG==null&&second==null){
   if(diff[0]!==0&&response!=='unknown'){
    const reduce=(diff[0]>0)!==(response==='lighter');
    plan.first=reduce?plan.trials[0]:up;
    plan.response=response;
   }
   return plan;
  }
  requireValue(confirmed,'İkinci ölçümde aynı ürün, baz miktarı ve ölçüm koşullarını teyit et.');
  requireValue(positive(secondG)&&secondG!==g&&colour(second),'İkinci denemede farklı bir pozitif tartım ve üç geçerli koordinat gerekli.');
  if(base!=null)fraction(secondG,base,total);
  const v=sub(second,product),len2=v.reduce((s,z)=>s+z*z,0);
  requireValue(positive(len2),'İki dozda renk değişimi yok. Ölçüm tekrarını ve daha geniş bir doz aralığını dene.');
  // Closest point on the measured segment, using the Euclidean metric of the selected space.
  const projection=diff.reduce((s,z,i)=>s+z*v[i],0)/len2;
  requireValue(Number.isFinite(projection),'Doz eğimi hesaplanamadı.');
  const t=Math.max(0,Math.min(1,projection));
  const residual=Math.hypot(...diff.map((z,i)=>z-t*v[i]));
  const target=g+t*(secondG-g);
  return {...plan,...change(g,target),residual,boundary:projection<0||projection>1};
 }
 const weight=n=>n.toLocaleString('tr-TR',{minimumFractionDigits:3,maximumFractionDigits:9});
 function firstTrial(r,g,base,total,metric){
  const [l,a,b]=r.diff;
  const lines=[];
  if(r.first!=null){
   const {delta,percent}=change(g,r.first);
   const action=delta<0?'azalt':'artır';
   lines.push('İlk deneme · '+weight(g)+' g → '+weight(r.first)+' g',
    weight(Math.abs(delta))+' g '+action+' (%'+fmt(Math.abs(percent))+')',
    'Düşük güven · Tek doz ölçümü. Bu adım yalnız açıklığı sınar.',
    r.response==='auto'?'Varsayım · Doz arttıkça ürün koyulaşıyor.':'Seçilen davranış · Doz arttıkça ürün '+(r.response==='lighter'?'açılıyor.':'koyulaşıyor.'),
    base==null?'Aynı '+(total?'son toplamı':'baz miktarını')+' koru.':
    'Yeni numune · '+weight(total?base-r.first:base)+' g baz + '+weight(r.first)+' g ürün');
  }else{
   lines.push(l===0?'Açıklık aynı. Ton farkından tek başına doz yönü çıkarılamaz.':'Doz yönü bilinmiyor. İki yönde dene.',
    'Tarama · '+r.trials.map(x=>weight(x)+' g').join(' / '));
  }
  lines.push(metric+' '+fmt(r.distance)+(l?' · Numune referanstan '+fmt(Math.abs(l))+' birim daha '+(l>0?'koyu.':'açık.'):''));
  if(a||b){
   const shifts=[a&&'a '+fmt(Math.abs(a))+' birim '+(a>0?'kırmızı':'yeşil'),b&&'b '+fmt(Math.abs(b))+' birim '+(b>0?'sarı':'mavi')].filter(Boolean);
   lines.push('Hedefe doğru · '+shifts.join(', ')+' yönünde değişmeli.',
    'Doz değişimi tonu düzeltmeyebilir. Yeni ölçümde toplam renk farkını karşılaştır.');
  }
  lines.push('Yeni tartımı ve L, a, b değerlerini ikinci doz bölümüne gir.');
  return lines;
 }
 const fmt=n=>n.toLocaleString('tr-TR',{maximumSignificantDigits:6});
 const api={fraction,grams,change,spectrum,lab,firstTrial};
 if(typeof window!=='undefined')window.ChemDose=api;
 if(typeof module!=='undefined'&&module.exports){module.exports=api;return;}
 const el=id=>document.getElementById(id);
 const input=id=>{const e=el(id),v=e.value.trim();return e.validity.badInput?NaN:v===''?null:/^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)(?:e[+-]?\d+)?$/i.test(v)?Number(v.replace(',','.')):NaN};
 function field(id,label){return '<label class="field">'+label+'<input class="input" type="text" inputmode="decimal" autocomplete="off" maxlength="18" id="'+id+'"></label>'}
 function check(id,label){return '<label style="display:block;margin:12px 0"><input type="checkbox" style="width:auto" id="'+id+'"> '+label+'</label>'}
 function mount(kind){
  const optical=kind==='spec',prefix='dose'+kind,by=k=>el(prefix+k),get=k=>input(prefix+k);
  const anchor=el(optical?'qcSpectroResult':'qcHunterResult');if(!anchor||by('Panel'))return;
  const panel=document.createElement('details');panel.id=prefix+'Panel';
  panel.style.cssText='margin:14px 0;padding:14px;border:1px solid var(--border-strong);border-radius:14px;min-width:0;overflow-wrap:anywhere';
  const row=(...fields)=>'<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,142px),1fr));gap:10px;margin:10px 0">'+fields.join('')+'</div>';
  const f=(key,label)=>field(prefix+key,label);
  panel.innerHTML='<summary style="cursor:pointer;font-weight:700">Referansa göre doz ayarla · '+(optical?'Spektro':'Hunter Lab / CIELAB')+'</summary>'+
   '<p class="card-sub">'+(optical?'Referans net absorbansı biliniyorsa referans tartımı isteğe bağlıdır.':'Yukarıdaki Std hedef, Numune ise dozunu değiştireceğin üründür. Referans tartımı isteğe bağlıdır.')+'</p>'+
   '<label class="field">Tartım esası<select class="input" id="'+prefix+'Basis"><option value="base">Sabit baz · renk eklenmeden önce</option><option value="total">Sabit son toplam · renk dahil</option></select></label>'+
   row(f('G','Ürün renklendiricisi (g)'),f('Base','Ürün baz / toplam (g)'))+
   '<details><summary>Referans tartımı'+(optical?' · E1% için gerekli':' · isteğe bağlı')+'</summary>'+row(f('RefG','Referans renklendiricisi (g)'),f('RefBase','Referans baz / toplam (g)'))+'</details>'+
   (optical?'<label class="field">Ölçüm türü<select class="input" id="'+prefix+'Mode"><option value="net">Net absorbans · blank düzeltilmiş</option><option value="e1">E1% 1 cm · tartılan ürün bazında</option></select></label>'+
    row(f('Ref','Hedef net A'),f('Product','Ürün net A'))+
    '<button class="btn btn-sm" type="button" id="'+prefix+'Copy">Üstteki okumadan ürün net A değerini al</button><p class="card-sub" id="'+prefix+'Note"></p>'+
    check(prefix+'Confirm','Aynı dalga boyu, matris, pH ve düzeltme yöntemi ile doğrusal aralığı teyit ettim. Net A için küvet yolu, ek seyreltme ve yoğunluk da eşleşiyor.') :
    '<label class="field">Doz arttığında renk<select class="input" id="'+prefix+'Response"><option value="auto">Otomatik · koyulaştığını varsay</option><option value="lighter">Açılıyor · L artıyor</option><option value="unknown">Yön belirsiz · iki tarafı dene</option></select></label>'+
    '<details><summary>İkinci doz ölçümüyle gramı hesapla</summary><p class="card-sub">Aynı ürünle farklı dozda yeni numune hazırla. Seçtiğin baz veya son toplam sabit kalsın. İki ölçüm arasında doğrusal yaklaşım kullanılır.</p>'+
    row(f('SecondG','İkinci doz (g)'),f('L','İkinci L'),f('A','İkinci a'),f('B','İkinci b'))+
    check(prefix+'Confirm','İki dozda ürün, baz miktarı, pH, renk uzayı, aydınlatıcı ve cihaz koşulları aynı.')+'</details>')+
   '<div class="callout callout-info" style="margin-top:12px;white-space:pre-line" role="status" id="'+prefix+'Out"></div>'+
   '<p class="card-sub">Yeni laboratuvar numunesi için pilot tartım. Mevcut karışımdan renklendirici çıkarılamaz. Aynı koşullarda yeniden ölç ve uygulama sınırlarını kontrol et.</p>';
  anchor.after(panel);
  const values=ids=>{const a=ids.map(input);return a.every(x=>x==null)?null:a};
  const out=by('Out');
  function update(){
   const g=get('G'),base=get('Base'),total=by('Basis').value==='total',refG=get('RefG'),refBase=get('RefBase');
   const lines=[];
   try{
    if(base!=null&&g!=null)lines.push('Ürün dozu %'+fmt(100*fraction(g,base,total)));
    if(refG!=null||refBase!=null)lines.push('Referans dozu %'+fmt(100*fraction(refG,refBase,total)));
    const confirmed=by('Confirm').checked;
    if(optical){
     const net=by('Mode').value==='net';
     for(const key of ['Product','Ref'])by(key).parentNode.firstChild.nodeValue=(key==='Ref'?'Hedef ':'Ürün ')+(net?'net A':'E1% 1 cm');
     by('Copy').hidden=!net;
     if(!positive(g)||(!positive(base)&&!(base==null&&total&&net)))throw Error('Ürün ve baz miktarını gir. Yalnız ürün gramı ve net A varsa sabit son toplamı seç.');
     if(net){
      const lo=el('qcWindowLow'),hi=el('qcWindowHigh');
      if(lo.value!==''||hi.value!==''){
       const a=input(lo.id),b=input(hi.id);
       requireValue(a!=null&&a>=0&&b>a&&[get('Product'),get('Ref')].every(n=>n>=a&&n<=b),'Net A değerleri üstteki cihaz aralığında olmalı. Sınırları ve okumaları kontrol et.');
      }
     }
     const result=spectrum({g,base,total,refG,refBase,confirmed,mode:by('Mode').value,product:get('Product'),reference:get('Ref')});
     if(result.y!=null)lines.push('Hedef kütle dozu %'+fmt(100*result.y));else lines.push('Aynı son kütleye tamamla. Toplam bilinmediği için hedef gramın sığdığını kontrol et.');
     if(result.relative!=null)lines.push('Ürünün referansa göre görünür sinyal gücü '+fmt(result.relative)+' kat.');
     advice(result);
     lines.push('Bu eşleşme tek dalga boyundaki sinyale yöneliktir. Tonu ayrıca renk ölçümüyle kontrol et.');
    }else{
     const result=lab({g,base,total,confirmed,response:by('Response').value,product:values(['labL2','labA2','labB2']),reference:values(['labL1','labA1','labB1']),secondG:get('SecondG'),second:values(['L','A','B'].map(x=>prefix+x))});
     const metric=el('qcSpace').value==='cie'?'ΔE76':'Hunter Lab uzaklığı';
     if(result.target!=null){
      advice(result);
      lines.push(metric+' '+fmt(result.distance)+' → tahmini '+fmt(result.residual));
      if(result.boundary)lines.push('En yakın ölçülmüş uç seçildi. Bu aralığın dışında tahmin yapılmadı.');
      if(result.residual>1e-6)lines.push('Kalan renk farkı için pigment oranı, matris ve pH’ı incele. Dozu tek başına değiştirmek yetmeyebilir.');
     }else{
      if(result.distance==null){
       lines.push('Hedef okuma yok. Yön için yukarıya referans koordinatlarını gir.',
        'Tarama tartımları · '+result.trials.map(x=>weight(x)+' g').join(' / '));
      }else lines.unshift(...firstTrial(result,g,base,total,metric));
     }
    }
    function advice(r){
     lines.unshift(Math.abs(r.percent)<1e-8?'Dozu koru · '+fmt(g)+' g':(r.delta<0?'Azalt':'Artır')+' · '+fmt(g)+' g → '+fmt(r.target)+' g\n'+fmt(Math.abs(r.delta))+' g '+(r.delta<0?'daha az':'daha fazla')+' (%'+fmt(Math.abs(r.percent))+')');
     if(base!=null)lines.push('Yeni tartımda '+fmt(total?base-r.target:base)+' g baz + '+fmt(r.target)+' g ürün.');
     else lines.push('Öncekiyle aynı '+(total?'son toplamı':'baz miktarını')+' kullan.');
    }
   }catch(e){lines.push(e.message);}
   if(!optical&&lines[0]?.startsWith('İlk deneme')){
    const heading=document.createElement('strong');
    heading.textContent=lines.splice(0,2).join('\n');
    out.replaceChildren(heading,'\n\n'+lines.join('\n'));
   }else out.textContent=lines.join('\n');
  }
  panel.addEventListener('input',update);panel.addEventListener('change',update);
  by('Basis').addEventListener('change',()=>{by('Confirm').checked=false;update()});
  const reset=document.createElement('button');
  reset.type='button';reset.className='btn btn-sm';reset.textContent='Hedefi koru · ürün tartımını temizle';
  reset.onclick=()=>{
   for(const key of optical?['G','Base','Product']:['G','Base','SecondG','L','A','B'])by(key).value='';
   by('Confirm').checked=false;
   if(optical)by('Note').textContent='';
   else by('Response').value='auto';
   update();by('G').focus();
  };
  panel.append(reset);
  reset.title='Yalnız doz panelindeki ürün ve ikinci deneme alanlarını temizler. Üst ölçüm alanları korunur.';
  if(optical){
   by('Mode').onchange=()=>{for(const key of ['Ref','Product'])by(key).value='';by('Confirm').checked=false;by('Note').textContent='';update()};
   by('Copy').onclick=()=>{
    const a=input('qcAbs'),blank=input('qcBlank'),nm=input('qcMeasuredNm'),beet=el('qcPigment').value==='betalain'&&nm===536&&el('qcAbs700').value!=='';
    const scatter=beet?input('qcAbs700'):0;
    by('Confirm').checked=false;by('Product').value='';
    if(![a,blank,scatter].every(v=>Number.isFinite(v)&&v>=0)||!positive(nm)||!positive(a-blank-scatter)){
     by('Note').textContent='Ham A, blank, dalga boyu ve varsa A700 düzeltmesini kontrol et.';
    }else{
     by('Product').value=String(Number((a-blank-scatter).toPrecision(12)));
     by('Note').textContent=nm+' nm · blank'+(beet?' ve A700':'')+' çıkarıldı. Hazırlama hacmi mL, baz gramına dönüştürülmedi.';
    }update();
   };
   for(const id of ['qcWindowLow','qcWindowHigh','qcAbs','qcBlank','qcAbs700','qcMeasuredNm','qcPigment','qcDilution','qcPathLength','qcSolvent','qcWeight','qcPrepVolume','qcMethodCode']){
    el(id).addEventListener('input',()=>{if(by('Note').textContent){by('Product').value='';by('Note').textContent='Üst ölçüm değişti. Güncel okumayı tekrar al.';}by('Confirm').checked=false;update()});
   }
   by('Product').addEventListener('input',()=>{by('Note').textContent=''});
  }else{
   for(const id of ['labL1','labA1','labB1','labL2','labA2','labB2'])el(id).addEventListener('input',update);
   el('qcSpace').addEventListener('change',()=>{for(const key of ['SecondG','L','A','B'])by(key).value='';by('Confirm').checked=false;update()});
  }
  update();
 }
 function boot(){mount('lab');mount('spec')}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})(globalThis);
