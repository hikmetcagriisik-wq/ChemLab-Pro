# ChemLab Pro · Uzman incelemesi v143

## Çalışma kapsamı

CHEMLAB_FACTORY_RD=true ve CHEMLAB_SPECIALIST_AGENTS=true ile yetkili OpenAI üretim ve teknik danışma akışında dört panel çalışır. Aynı panelde birden fazla rol yer alır. Rol sayısı ayrı model ya da ayrı çağrı sayısı değildir. İlk üç panel girdi ve bilim, proses ve ekipman, kalite ve risk alanlarını kapsar. Son panel önceki bulgular, eksikler ve teknik karşılaştırmayla bağımsız inceleme ve koordinasyon yapar. Çağrılar seri yürütülür. Her panelden sonra, sunucuda izlenen iş için tamamlanmış notlar korunur.

POST /api/expert/preview erişim denetimiyle hazırlanan işin teknik terimlerini, hedeflerini, rol adlarını ve olası en yüksek çağrı sayısını gösterir. Özel şirket kayıtlarını okumaz, iş başlatmaz ve model kredisi ayırmaz. Bu istek de hizmetin HTTP hız sınırına tabidir. Web araştırması etkin olduğunda tam kapsamlı fikir danışması en fazla 6 çağrı, yeni tasarım 14, revizyon 13 çağrıdır. Ücret modele ve kullanım miktarına bağlıdır. Önizleme model erişimini garanti etmez.

## Karar ve aktarım

Uygulama, preparat ve besleme için farklı kapsamlar kullanılır. Aynı metrik ve kapsamdaki teknik sınırlar karşılaştırılır. Birbirini dışlayan sınırlar veya aralık dışı açık hedef, tasarım çağrısını durdurur. Duruş nedeni ve doğrulama önerisi saklanır. Farklı deney noktaları tek bir ayara indirgenmez. Serbest metinlerdeki bütün çelişkilerin bulunduğu varsayılmaz. Kaynak kimliğinin varlığı iddiayı doğrulamaz.

Bir fikir yalnız yerel motorun seçilebilir adaylarından birinin kimliğini işaretleyebilir. Özel arşiv reçeteleri, tesis verileri ve kontrol sonuçları seçenek listesine eklenmez. Eşleşmeyen veya reddedilen fikirler pilot açamaz. Mevcut pilotla yeni deney ilişkisi yereldir. Kalıcı üretim ve resmî kabul otomatik yapılmaz.

## Read-only research connectors
- Consensus: public anonymous MCP search; optional `CHEMLAB_CONSENSUS_TOKEN` if a separately authorized account token/key and the plan permit it. Anonymous results may be limited.
- Chemical Century CC INDEX: public REST chemical identity lookup, CC BY 4.0 attribution; not a food-additive approval source.
- Scholar Sidekick: anonymous REST batch citation identity/retraction check; a matched reference does not establish support for a technical claim. Mismatches and retractions are excluded from model evidence.
- Elicit: configured read-only MCP search; requires a valid OAuth bearer access token in `CHEMLAB_ELICIT_TOKEN` and an eligible plan. No automatic upgrade, OAuth token harvesting or paid plan creation.
- Wiley: configured read-only MCP search; requires a separately authorized OAuth bearer token in `CHEMLAB_WILEY_TOKEN`. OAuth authorization/refresh must be obtained from the provider; a ChatGPT app authorization is not reusable.
- ScholarGPT: underlying OpenAlex/Europe PMC data retrieval, not the branded connector.
- Chymia: equivalent local engineering calculations, not direct remote simulator access.

Set secrets only in Render Environment, never GitHub or chat. The app does not copy ChatGPT session tokens. External queries include only public technical terminology, not customer names, private formulation rows, or archive keys. All third-party endpoints are fixed and read-only. No provider account is created, and no paid subscription/autoreload is enabled.

## Verification
Run `node --test test/specialist-agents.test.js` and full CI. Operator-only `CHEMLAB_STARTUP_PROBE=agents-diagnostic` performs connector and authenticated advisor smoke queries, using existing OpenAI credits, logging only aggregate statuses. Reset the probe flag to false after deployment. API health shows configuration, not proof of an individual provider's successful data retrieval.