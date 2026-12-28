'use strict';
// Synthetic provider only. Test every requested role against the same interface.
const topic={formulation:'Matris',process:'Isıl yük',quality:'Yöntem',safety:'Girdi uygunluğu',regulatory:'Ürün kategorisi',colour:'Ton'};
module.exports=(q,role)=>{
 const name=topic[role]||role;
 const coordinator=role==='coordinator';
 return {findings:[name+' için referans karşılaştırması gerekli.'],
  ...(q.focus?{checks:q.focus.map(({role})=>({
   role,state:'test',reason:(topic[role]||role)+(coordinator?' için eşleştirilmiş kontrol seçildi.':' için tek ölçüm yeterli olmayabilir.'),
   trial:(topic[role]||role)+(coordinator?' için kontrol ve deneme farkını kaydet.':' için aynı koşulda tekrarı incele.')
  }))}:{})};
};
