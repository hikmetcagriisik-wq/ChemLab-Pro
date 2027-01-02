'use strict';
// Two customer-style requests for every product family the factory makes. Used by the front desk as ready examples
// and by the tests as the standing acceptance list. Generic words only.
(function(root){
 const SAMPLES=[
  ['Su bazlı renklendirici',['Müşterim gazoz için siyah havuçtan 12 CU su bazlı kırmızı istiyor','Meyveli yoğurt için pancardan su bazlı pembe, sıvı']],
  ['Berrak, suda çözünen (WS)',['Berrak limonata için %8 kurkumin WS','Hardallı sos için %4 paprika WS']],
  ['Yağ bazlı (OS)',['Margarin için %5 beta-karoten OS','Beyaz çikolata için yağda çözünen %1 bakırlı klorofil']],
  ['Yağda öğütülmüş',['Sakız için yağda öğütülmüş pancar, pembe','Gofret kreması için yağ bazlı siyah havuç']],
  ['Emülsiyon O/W',['Portakallı içecek için beta-karotenli O/W emülsiyon','Dondurma için paprikalı O/W emülsiyon, turuncu']],
  ['Emülsiyon W/O',['Yağlı dolgu için pancardan W/O emülsiyon','Beyaz çikolata için siyah havuçtan W/O emülsiyon']],
  ['Sprey kurutma: besleme ve toz',['Toz içecek için siyah havuç 6 CWD sprey toz','Hazır çorba için %1 beta-karoten sprey toz, suda dağılan']],
  ['Kuru karışım',['Cips için tuz üzerine paprika','Kek karışımı için kırmızı toz paçal, kuru karışım']],
  ['Karamel renk',['Kola için E150d karamel rengi','Ekmek için E150a karamel rengi']],
  ['Cips ve sos çeşnisi',['MSG içermeyen mango ve acı biberli cips çeşnisi','Cheddar peynir sosu tozu']],
  ['Et ve tavuk çeşnisi',['Soya ve gluten içermeyen köfte çeşnisi','Limonlu ve kekikli tavuk çeşnisi']],
  ['Çerez kaplama ve özel tat',['Ayçekirdeği kaplama sosu tozu','Cips için acılı taco çeşnisi']],
  ['Parlatıcı',['Çikolata draje için parlatıcı','Jelibon için yapışma önleyen yağ bazlı parlatıcı']],
  ['Meyve tozu ve biber püresi',['Toz içecek için vişne tozu, sprey kurutma','Biber konsantresi ile tuzlu biber püresi']],
  ['Aroma verici',['Gazoz için suda çözünen limon aroması','Kraker için yağda çözünen soğan aroması']],
  ['Kolon ekstraksiyonu',['100 kg siyah havuç kolon ekstraksiyonu','50 kg aspir çiçeği ekstraksiyonu']]
 ];
 if(typeof module!=='undefined'&&module.exports)module.exports=SAMPLES;else root.CLSamples=SAMPLES;
})(globalThis);
