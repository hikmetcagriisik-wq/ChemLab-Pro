'use strict';
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const { app } = require('../server');
async function run() {
  const server=app.listen(0,'127.0.0.1');
  let browser;
  try {
    await new Promise(resolve=>server.once('listening',resolve));
    const origin='http://127.0.0.1:'+server.address().port;
    browser=await chromium.launch({headless:true,...(process.env.BROWSER_PATH
      ?{executablePath:process.env.BROWSER_PATH}:{channel:'msedge'})});
    for(const [width,height] of [[1440,900],[390,844],[320,680]]) {
      const context=await browser.newContext({viewport:{width,height},serviceWorkers:'block'});
      const page=await context.newPage();
      const errors=[];
      let archiveRequest,studyCalls=0;
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('**/*',route=>{
        const u=new URL(route.request().url());
        if(u.origin===origin&&u.pathname==='/api/ai'){
          const {question}=route.request().postDataJSON();
          const blocked=question.includes('çelişki');
          return route.fulfill({json:{ok:true,answer:'Sentetik teknik görüş',activeProviders:['gemini'],
            technicalAudit:{aiReviewer:{status:blocked?'block':'review'}},
            productDesign:{productFamily:'colorant',productType:'Pilot örnek',targetForm:'liquid',
              feasibility:question.includes('uygunsuz öneri')?'not_recommended':'conditional'}}});
        }
        if(u.origin===origin&&u.pathname==='/api/health')return route.fulfill({json:{
          ok:true,providers:{gemini:true,openai:false},authRequired:true,aiConfigured:true}});
        if(u.origin===origin&&u.pathname==='/api/ai/usage'){
          if(route.request().headers().authorization!=='Bearer synthetic-session')return route.fulfill({status:401});
          return route.fulfill({json:{ok:true,providers:{gemini:{requests:2,responsesWithUsage:0,requestsWithoutUsage:2}},
            limits:{gemini:{minuteLeft:0,rpm:2,dayLeft:8,rpd:10,retryAt:Date.now()+60000}}}});
        }
        if(u.origin===origin&&u.pathname==='/api/research'){
          studyCalls++;
          assert.deepEqual(route.request().postDataJSON(),{query:'Siyah havuç Stabilite'});
          return route.fulfill({json:{ok:true,query:'black carrot stability',sources:[{title:'Sentetik yayın',year:2025,url:'https://doi.org/10.1234/test'},{title:'XSS',url:'javascript:alert(1)'}]}});
        }
        if(u.origin===origin&&u.pathname==='/api/archive'){
          archiveRequest=route.request().postDataJSON();
          if(archiveRequest.action==='status')return route.fulfill({json:{ok:true,workbookCount:5,sheetCount:null}});
          return route.fulfill({json:{ok:true,count:3,similarity:'bands',terms:['siyah havuç'],
            evidence:{ref:'AG-SYNTHETIC',ticket:'test-only',checks:['Sentetik kontrol']}}});
        }
        if(u.origin!==origin||u.pathname.startsWith('/api/')&&u.pathname!=='/api/health')return route.abort();
        return route.continue();
      });
      page.setDefaultTimeout(4000);
      await page.addInitScript(()=>localStorage.setItem('chemlab_access_token','synthetic-expired'));
      await page.goto(origin);
      assert.equal(await page.evaluate(()=>localStorage.getItem('chemlab_access_token')),null);
      await page.locator('#btnToggleApiConfig').click();
      await page.locator('#apiAccessToken').fill('synthetic-session');
      await page.locator('#btnSaveApiBase').click();
      assert.equal(await page.evaluate(()=>sessionStorage.getItem('chemlab_access_token')),'synthetic-session');
      assert.equal(await page.evaluate(()=>localStorage.getItem('chemlab_access_token')),null);
      await page.waitForFunction(()=>document.getElementById('dashboardAiDetails').textContent.includes('8/10'));
      assert.match(await page.locator('#dashboardAiDetails').textContent(),/Token bilgisi yok.*0\/2.*Bekleme sonu/);
      await page.locator('#btnResetApiBase').click();
      await page.locator('#btnCloseApiConfig').click();
      if(process.env.CHEMLAB_CHECK_IMAGE==='1')await page.screenshot({path:'../local-'+width+'.png'});
      const nav=page.locator('.nav-tab[data-tab]');
      const tabs=await nav.evaluateAll(nodes=>nodes.map(n=>n.dataset.tab));
      assert.ok(tabs.length>=13);
      async function fill(values){
        for(const [id,v] of Object.entries(values))await page.locator('#'+id).fill(String(v));
      }
      const content=id=>page.locator('#'+id).textContent();
      for(const tab of tabs) {
        await page.locator('.nav-tab[data-tab="'+tab+'"]').click();
        await page.locator('#tab-'+tab).waitFor({state:'visible'});
        if(tab==='dashboard'){
          await fill({universalBrief:'Berrak mor içecek, pH 23'});
          assert.equal(await page.locator('#acceptBrief').isDisabled(),true);
          await fill({universalBrief:'Berrak mor içecek pH 3,4 · 85 °C · 30 sn · parti 250 kg'});
          assert.match(await content('briefReview'),/kırmızıya kayma/);
          await page.locator('#acceptBrief').click();
          await page.locator('#tab-design').waitFor({state:'visible'});
          for(const [id,v] of Object.entries({designPh:'3.4',designTemp:'85',designBatch:'250'}))
            assert.equal(await page.locator('#'+id).inputValue(),v);
          await page.locator('.nav-tab[data-tab="dashboard"]').click();
        }
        if(tab==='catalog'){
          const mode=page.locator('#globalAiStrategy'),prev=await mode.inputValue();
          await mode.selectOption('local');
          await page.locator('#studySearch').click();
          assert.equal(studyCalls,0);
          await mode.selectOption('gemini');
          await page.locator('#studySearch').click();
          await page.locator('#studyResults summary').click();
          assert.equal(await page.locator('#studyResults a').count(),1);
          await page.locator('#studyResults button').click();
          const form=page.locator('#studyRecord');
          for(const name of ['claim','scope','reliability'])await form.locator('[name="'+name+'"]').fill('PRIVATE');
          await form.locator('button').click();
          assert.match(await content('studyStatus'),/kaynak kontrolü/);
          await form.locator('[name=checked]').check();
          await form.locator('button').click();
          assert.match(await content('studyNotes'),/Sentetik yayın/);
          const notesDownload=page.waitForEvent('download');
          await page.locator('#studyExport').click();
          const notesFile=await notesDownload;
          const notes=JSON.parse(require('node:fs').readFileSync(await notesFile.path(),'utf8')).notes;
          assert.equal(notes[0].url,'https://doi.org/10.1234/test');
          assert.equal(notes[0].claim,'PRIVATE');
          await notesFile.delete();
          await page.locator('#studySearch').click();
          assert.equal(studyCalls,1);
          await mode.selectOption(prev);
        }
        if(tab==='sales'){
          const review=page.locator('#salesReview details').first();
          await review.locator('summary').click();
          await review.locator('select').first().selectOption('Üst sınır');
          assert.equal(await review.locator('input[id$="dose"]').inputValue(),'');
          const inputFor=k=>review.locator('input[id$="'+k+'"]').first();
          await review.locator('select[id$="basis"]').selectOption('Analit');
          await review.locator('select[id$="unit"]').selectOption('mg/kg');
          for(const [k,value] of Object.entries({country:'Test',category:'01',identity:'TEST',purpose:'TEST',reference:'TEST',date:'2025-01-01',source:'A',dose:'0,12',assay:'5',limit:'100'})){
            const el=inputFor(k);
            if(await el.isEditable())await el.fill(value);
          }
          await review.getByText('Aynı analit için kaynak ekle').click();
          for(const [k,value] of Object.entries({source:'B',dose:'0,05',assay:'8'}))await review.locator('input[id$="Source1'+k+'"]').fill(value);
          await inputFor('checked').check();
          assert.match(await review.locator('summary').innerText(),/Tam sınırda · 100 mg/);
          assert.equal(await review.locator('li').count(),2);
          const reportDownload=page.waitForEvent('download');
          await review.getByText('Ön incelemeyi cihaza indir (JSON)').click();
          const reportFile=await reportDownload;
          const report=JSON.parse(require('node:fs').readFileSync(await reportFile.path(),'utf8'));
          assert.equal(report.calculation.total,'100');
          assert.deepEqual(report.calculation.contributions.map(c=>c.value),['60','40']);
          assert.equal(report.pending.length,3);
          await reportFile.delete();
          await review.getByText('Kaynağı kaldır').click();
          assert.equal(await inputFor('checked').isChecked(),false);
          assert.equal(await review.locator('li').count(),0);
          await review.locator('select[id$="rule"]').selectOption('Yasak');
          await page.locator('#btnTransferToRnd').click();
          assert.match(await content('toast'),/Aktarım durdu.*yasak/);
          await review.locator('select[id$="rule"]').selectOption('Belirsiz');
          await review.locator('summary').click();
          await page.locator('#offerDesk summary').click();
          await page.locator('#offerAMaterial').selectOption('starter_black_carrot_liquid');
          await page.locator('#offerBMaterial').selectOption('starter_black_carrot_powder');
          await page.locator('#offerSync').click();
          assert.equal(await page.locator('#offerBatch').inputValue(),'250');
          await page.locator('#offerBUnit').selectOption('ppm');
          await fill({offerADose:0.1,offerAPrice:12.34,offerALoss:0,offerBDose:1000,offerBPrice:10,offerBLoss:0});
          await page.locator('#offerAEquivalent').check();await page.locator('#offerBEquivalent').check();
          assert.match(await content('offerResult'),/kullanıcıya/);
          page.once('dialog',d=>d.accept());
          await page.locator('#offerCandidates button').first().click();
          assert.equal(await page.locator('#universalDose').inputValue(),'0.1');
          assert.doesNotMatch(await page.locator('#universalBrief').inputValue(),/12[,.]34/);
          assert.equal(await page.locator('#universalMaterialSelection').inputValue(),'starter_black_carrot_liquid');
          await page.locator('[data-tab="sales"]').click();
          await page.locator('#offerCurrency').selectOption('EUR');
          assert.equal(await page.locator('#offerAPrice').inputValue(),'');
        }
        if(tab==='rnd'){
          const query=page.locator('#rndAiQuery');
          const run=page.locator('#btnRunRndAi');
          const apply=page.locator('#rndAiOutput [data-review-apply]');
          const product=page.locator('#universalProduct');
          const before=await product.inputValue();
          await query.fill('Paprika çelişki');
          await run.click();
          await page.waitForFunction(()=>document.getElementById('rndAiOutput').textContent.includes('aktarımı durduruldu'));
          assert.equal(await apply.count(),0);
          assert.equal(await product.inputValue(),before);
          const editProduct=async value=>{
            await page.locator('[data-tab="dashboard"]').click();
            if(!await product.isVisible())await page.locator('#editConditions').click();
            await product.fill(value);
            await page.locator('[data-tab="rnd"]').click();
          };
          await editProduct('');
          await query.fill('Paprika');
          await run.click();
          await apply.waitFor();
          assert.equal(await product.inputValue(),'');
          await fill({rndBatchKg:12});
          await apply.click();
          assert.match(await apply.textContent(),/değişti/);
          assert.equal(await product.inputValue(),'');
          await run.click();
          await apply.click();
          assert.match(await apply.textContent(),/aktarıldı/);
          assert.equal(await product.inputValue(),'Pilot örnek');
          await editProduct(before);
          await page.locator('#rndBatchKg').fill('');
          await page.locator('[data-tab="knowledge"]').click();
          await page.locator('#rawMaterialName').fill('Pilot sulu form');
          await page.locator('#rawMaterialPigment').selectOption('anthocyanin');
          await page.locator('#rawMaterialSolubility').selectOption('water_soluble');
          await page.locator('#btnSaveRawMaterial').click();
          await page.locator('#rawMaterialName').fill('Pilot yağ formu');
          await page.locator('#rawMaterialPigment').selectOption('paprika');
          await page.locator('#rawMaterialForm').selectOption('oleoresin');
          await page.locator('#rawMaterialSolubility').selectOption('oil_soluble');
          await page.locator('#btnSaveRawMaterial').click();
          await page.locator('[data-tab="rnd"]').click();
          assert.doesNotMatch(await content('rndGrade'),/Pilot yağ formu/);
          await page.locator('#rndModePills [data-mode="powder_sd"]').click();
          await fill({rndActivePct:10});
          assert.equal(await page.locator('#rndCarrier').inputValue(),'');
          const save=page.locator('#btnSaveRecipeLib');
          await save.click();
          assert.match(await content('savedRecipeCount'),/^0 /);
          await page.locator('#rndCarrier').selectOption('gum_arabic');
          await page.locator('#rndGrade').selectOption('starter_black_carrot_powder');
          assert.match(await content('gradeInfo'),/90 /);
          assert.doesNotMatch(await content('rndGrade'),/pancar/);
          await save.click();
          await fill({rndActivePct:20});
          await save.click();
          assert.match(await content('savedRecipeCount'),/^2 /);
          await page.locator('#blendDesk summary').click();
          await page.locator('#blendA').selectOption({index:1});
          await page.locator('#blendB').selectOption({index:2});
          await fill({blendShare:25});
          assert.match(await content('blendPreview'),/12\.5000/);
          await page.locator('#saveBlend').click();
          const recipes=await page.evaluate(()=>JSON.parse(localStorage.getItem('chemlab_saved_recipes_v10')));
          assert.equal(recipes.length,3);
          assert.equal(recipes[0].rows[0].pct,12.5);
          const upload=items=>page.locator('#recipeBackupFile').setInputFiles({
            name:'synthetic.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({schemaVersion:1,recipes:items}))});
          await upload([{...recipes[0],id:'bad',data:{...recipes[0].data,primaryKey:'invalid'}}]);
          await page.waitForFunction(()=>document.getElementById('toast').textContent.includes('aktarılamadı'));
          assert.match(await content('savedRecipeCount'),/^3 /);
          await upload(recipes);
          await page.waitForFunction(()=>document.getElementById('toast').textContent.includes('içe aktarıldı'));
          assert.match(await content('savedRecipeCount'),/^3 /);
          await page.locator('#recipeBackupMode').selectOption('replace');
          page.once('dialog',dialog=>dialog.accept());
          await upload(recipes.slice(1));
          await page.waitForFunction(()=>document.getElementById('savedRecipeCount').textContent.startsWith('2 '));
          await page.locator('#undoRestore').click();
          assert.match(await content('savedRecipeCount'),/^3 /);
          await page.locator('#savedRecipeList [data-load]').last().click();
          assert.match(await content('rndRecipeBody'),/12\.50%/);
          await page.locator('#rndModePills [data-mode="liquid"]').click();
          await page.locator('#rndCarrier').selectOption('ro_water');
          await fill({rndActivePct:20,rndBatchKg:40,rndTargetPh:3.3,rndProcessTemp:81});
          await page.locator('#rndClear').check();
          assert.match(await content('rndValidationBox'),/Berrak çözelti için suda/);
          await page.locator('#btnSyncRndToProd').click();
          assert.equal(await page.locator('#rndClear').isVisible(),true);
          await page.locator('#rndClear').uncheck();
          await page.locator('#rndSecondaryDye').selectOption('paprika');
          await fill({rndBlendPct:75});
          await page.locator('#rndGradeB').selectOption('starter_paprika_oleoresin');
          assert.match(await content('rndRecipeBody'),/Paprika oleoresin/);
          assert.match(await content('rndValidationBox'),/B · Sulu bazda/);
          await page.locator('#rndSecondaryDye').selectOption('none');
          await page.locator('#rndModePills [data-mode="anhydrous"]').click();
          await page.locator('#rndCarrier').selectOption('mct_oil');
          assert.equal(await page.locator('#rndTargetPh').isDisabled(),true);
          assert.match(await content('rndValidationBox'),/Yağda çözünür ticari/);
          await page.locator('#rndPrimaryDye').selectOption('paprika');
          const pilotId=await page.locator('#rndGrade option').filter({hasText:'Pilot yağ formu'}).getAttribute('value');
          await page.locator('#rndGrade').selectOption(pilotId);
          assert.doesNotMatch(await content('rndValidationBox'),/Aktarım durdu/);
          await page.locator('#rndPrimaryDye').selectOption('anthocyanin');
          await page.locator('#rndGrade').selectOption('starter_black_carrot_powder');
          await page.locator('#rndModePills [data-mode="liquid"]').click();
          await page.locator('#rndCarrier').selectOption('ro_water');
          await fill({rndTargetPh:3.3});
          await page.locator('#btnSyncRndToProd').click();
          assert.match(await content('toast'),/berrak çözelti/);
          await page.locator('#rndClear').check();
          const soluble=await page.locator('#rndGrade option').filter({hasText:'Pilot sulu form'}).getAttribute('value');
          await page.locator('#rndGrade').selectOption(soluble);
          const market=page.locator('#rndReview details').first();
          await market.locator('summary').click();
          await market.locator('select[id$="rule"]').selectOption('Üst sınır');
          await market.locator('select[id$="unit"]').selectOption('mg/kg');
          await market.locator('select[id$="basis"]').selectOption('Preparat');
          await market.locator('input[id$="dose"]').fill('0,1');
          await market.locator('input[id$="limit"]').fill('999');
          await page.locator('#btnSyncRndToProd').click();
          assert.match(await content('toast'),/sınır aşıldı/);
          assert.ok(await page.locator('#tab-rnd').isVisible());
          await market.locator('select[id$="rule"]').selectOption('Belirsiz');
          await page.locator('#btnSyncRndToProd').click();
          assert.match(await content('prodStepsContainer'),/Yalnız pilot planlama/);
          assert.match(await content('prodStepsContainer'),/bulanıklık/);
          assert.match(await content('prodStepsContainer'),/Isıl işlem 30 sn/);
          assert.match(await content('prodSyncSummary'),/40 kg/);
          await page.locator('[data-tab="rnd"]').click();
          await fill({rndBatchKg:100,rndTargetPh:5.1});
          await page.locator('[data-tab="prod"]').click();
          assert.match(await content('prodSyncSummary'),/40 kg/);
          await page.locator('#btnSyncProdToQc').click();
          assert.match(await page.locator('#qcAiQuery').inputValue(),/40 kg.*3\.3/);
          await page.locator('[data-tab="report"]').click();
          assert.match(await content('erpReportContent'),/Prosese aktarılan formül/);
          assert.doesNotMatch(await content('erpReportContent'),/Satış Hedefi/);
          await page.locator('[data-tab="rnd"]').click();
        }
        if(tab==='food'){
          await page.locator('#pilotProfile').selectOption('mayo');
          await page.locator('#pilotUnit').selectOption('g');
          await fill({foodProductBrief:'Pilot sos',foodProductBatch:1,pilotOutput:'0,96'});
          const amounts=page.locator('#pilotRows [data-field=value]');
          for(const [i,v] of ['150','80','730','39'].entries())await amounts.nth(i).fill(v);
          assert.equal(await page.locator('#pilotApply').isDisabled(),true);
          await amounts.nth(3).fill('40');
          assert.match(await content('pilotSummary'),/96.00/);
          await page.locator('#pilotApply').click();
          await page.locator('#tab-prod').waitFor({state:'visible'});
          assert.match(await content('prodProjectContext'),/Mayonez tipi sos/);
          assert.match(await content('qcProjectContext'),/Damlacık|damlacık/);
          assert.match(await content('prodSyncSummary'),/Mayonez tipi sos.*1 kg/);
          assert.match(await content('prodStepsContainer'),/rotor-stator/);
          await page.locator('#costPanel summary').click();
          assert.equal(await page.locator('#costOutput').inputValue(),'0.96');
          const rowPrices=page.locator('#costRows input');
          assert.equal(await rowPrices.count(),4);
          for(const input of await rowPrices.all())await input.fill('12');
          await fill({costMinutes:30,costHourly:24,costExtras:0,costTarget:20});
          assert.match(await content('costResult'),/25 TRY\/kg/);
          assert.match(await content('costResult'),/%100 verimde dahi/);
          await page.locator('#costEquivalent').check();
          await page.locator('#costSave').click();
          await fill({costMinutes:15});
          assert.equal(await page.locator('#costEquivalent').isChecked(),false);
          await page.locator('#costEquivalent').check();
          await page.locator('#costSave').click();
          assert.match(await content('costList'),/En düşük gider/);
          await page.locator('#costCurrency').selectOption('USD');
          assert.equal(await rowPrices.first().inputValue(),'');
          await page.locator('#costClear').click();
          assert.equal(await content('costList'),'');
          await page.locator('#costPanel summary').click();
          await page.locator('#btnSyncProdToQc').click();
          assert.match(await page.locator('#qcAiQuery').inputValue(),/Mayonez tipi sos.*1 kg/);
          assert.doesNotMatch(await page.locator('#qcAiQuery').inputValue(),/Pigment/);
          await page.locator('[data-tab="report"]').click();
          assert.match(await content('erpReportContent'),/Mayonez tipi sos/);
          assert.doesNotMatch(await content('erpReportContent'),/Satış Hedefi/);
          await page.locator('#reportScope').selectOption('pigment');
          assert.doesNotMatch(await content('erpReportContent'),/Mayonez tipi sos/);
          assert.match(await content('erpReportContent'),/Satış Hedefi/);
          const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('chemlab_workspace_revisions_v1')));
          const prior=await saved();
          assert.equal(prior[0].snapshot.sharedProject.productRecipe.ingredients[2].percent,73);
          assert.equal(prior[0].snapshot.sharedProject.batchKg,1);
          await page.locator('[data-tab="food"]').click();
          await amounts.nth(2).fill('');
          assert.equal(await page.locator('#pilotApply').isDisabled(),true);
          assert.deepEqual(await saved(),prior);
          page.once('dialog',dialog=>dialog.accept());
          await page.locator('#pilotRestore').click();
          assert.equal(await amounts.nth(2).inputValue(),'730');
          assert.equal(await page.locator('#pilotApply').isDisabled(),false);
          assert.deepEqual(await saved(),prior);
        }
        if(tab==='extract'){
          await fill({exRawMaterial:'Siyah havuç',exTarget:'Antosiyanin',exRawKg:10,exRatio:3,exCycles:2,
            measure_feedKg:50,measure_feedSolids:20,measure_productKg:10,measure_productSolids:40,
            measure_feedMarker:500,measure_productMarker:400,measure_liquidKg:60,measure_cakeKg:35,measure_recycleKg:65});
          assert.match(await content('exObserved'),/kapanışı · veri bekliyor/);
          await fill({measure_otherKg:0});
          assert.match(await content('exObserved'),/kapanışı · 100 %/);
          await page.locator('#btnSaveExtraction').click();
          await fill({measure_productMarker:600});
          await page.locator('#btnExtractionToProcess').click();
          assert.equal(await page.locator('#tab-extract').isVisible(),true);
          await page.locator('#btnExtractionToQc').click();
          assert.match(await content('qcProjectContext'),/Belirteç %100 üzerinde/);
          await page.locator('[data-tab="extract"]').click();
          await page.locator('#exSavedProjects button').first().click();
          assert.equal(await page.locator('#measure_productMarker').inputValue(),'400');
          await page.locator('#btnExtractionToProcess').click();
          assert.match(await content('prodProjectContext'),/Belirteç geri kazanımı · 80 %/);
          assert.match(await content('prodSyncSummary'),/Kuru hammadde · 10 kg/);
          await page.locator('[data-tab="report"]').click();
          assert.match(await content('erpReportContent'),/Belirteç geri kazanımı · 80 %/);
          assert.doesNotMatch(await content('erpReportContent'),/Satış Hedefi|Mayonez tipi sos/);
          await page.locator('[data-tab="extract"]').click();
        }
        if(tab==='archive'){
          await page.locator('#btnArchiveStatus').click();
          await page.waitForFunction(()=>document.getElementById('archiveStatusText').textContent.includes('bildirilmedi'));
          await page.locator('#compareRoles').check();
          await fill({archiveSearchQuery:'siyah havuç'});
          await page.locator('#btnSearchArchive').click();
          await page.locator('#archiveSearchResults p').first().waitFor();
          assert.deepEqual(archiveRequest.profile,{carrier:4,pigment:3});
          assert.match(await content('archiveSearchResults'),/kütle payı aralıkları eşleşiyor/);
          assert.equal(await page.locator('#archiveApprove').isChecked(),false);
          await page.locator('#archiveIncludeReport').check();
          await page.locator('[data-tab="report"]').click();
          assert.match(await content('erpReportContent'),/AG-SYNTHETIC/);
          await page.locator('[data-tab="archive"]').click();
          await fill({archiveSearchQuery:'paprika'});
          assert.equal(await page.locator('#archiveEvidenceBox').isVisible(),false);
          assert.doesNotMatch(await content('erpReportContent'),/AG-SYNTHETIC/);
        }
        if(tab==='prod'){
          await page.locator('#phaseTrial summary').click();
          await page.locator('#phaseType').selectOption('O/W');
          await fill({phaseOil:1,phaseWater:4});
          assert.match(await content('phaseResult'),/20.00.*bekleniyor/);
          await fill({phaseTotal:80,phaseLayer:90,phaseHours:48,phaseTemp:4,phaseLimit:2});
          assert.match(await content('phaseResult'),/yükseklik/);
          await fill({phaseLayer:4});
          assert.match(await content('phaseResult'),/5\.000.*aşıldı/);
          await fill({sdDryMatterKg:40,sdWaterKg:60,sdTargetMoisture:5});
          assert.match(await content('sdResults'),/42\.11 kg/);
          assert.match(await content('sdResults'),/geri kazanımı veri eksik/);
          await fill({sdLiquidColorStrength:10,sdMeasured0:40,sdMeasured1:10,sdMeasured2:18});
          assert.match(await content('sdResults'),/90\.00 %.*80\.00 %.*72\.00 %/);
        }
        if(tab==='qc'){
          const standard=page.locator('#qualityEvidenceStandard');
          const hazard=page.locator('[data-quality-id="hazard"][data-quality-field="status"]');
          await hazard.selectOption('follow_up');
          for(const ref of ['haccp','ghp','gmp','fssc','iso22000_2018']){
            await standard.selectOption(ref);
            assert.equal(await hazard.inputValue(),'not_reviewed');
            assert.ok((await content('qualityEvidenceFocus')).length>50);
          }
          await standard.selectOption('brcgs_issue9');
          assert.equal(await hazard.inputValue(),'follow_up');
          await fill({labL1:50,labA1:2.6772,labB1:-79.7751,labL2:50,labA2:0,labB2:-82.7485});
          assert.match(await content('coaOutput'),/ΔE00 .*2\.0425/);
          await page.locator('#qcSpace').selectOption('hunter');
          assert.equal(await page.locator('#labA1').inputValue(),'');
          await fill({labL1:50,labA1:-2,labB1:-4,labL2:50,labA2:1,labB2:0});
          assert.match(await content('coaOutput'),/Hunter Lab .*5\.00/);
          assert.doesNotMatch(await content('coaOutput'),/ΔE00/);
          await fill({qcWeight:1,qcPrepVolume:100,qcSolvent:'Su',qcPathLength:1,qcMeasuredNm:520,
            qcBlank:0.1,qcDilution:2,qcAbs:0.5,qcAbs420:0.2,qcBbiFormula:'A420/A520'});
          assert.match(await content('qcSpectroResult'),/0\.5000/);
          assert.match(await content('coaOutput'),/520 nm.*0\.80/);
          await page.locator('#qcCalibration summary').click();
          await fill({qcStandards:'0;0,1\n2,5;0,35\n5;0,6',qcStandardMethod:'Referans A'});
          await page.locator('#qcMatched').check();
          assert.match(await content('coaOutput'),/600\.00 mg\/kg/);
          assert.equal(await page.locator('#qcPlot circle').count(),4);
          await fill({qcAbs:0.9});
          assert.match(await content('qcConcentration'),/aralığı dışında/);
          assert.doesNotMatch(await content('coaOutput'),/600\.00 mg\/kg/);
          await fill({qcAbs:0.5,qcMeasuredNm:515});
          assert.equal(await page.locator('#qcMatched').isChecked(),false);
          assert.match(await content('coaOutput'),/515 nm/);
          assert.doesNotMatch(await content('qcSpectroResult'),/0\.5000/);
          await fill({qcDilution:''});
          assert.match(await content('qcSpectroResult'),/seyreltme/);
        }
        if(tab==='projects'){
          const submit=async n=>{
            await page.locator('#projectSubmit').click();
            await page.waitForFunction(seq=>document.getElementById('projectFeedback').textContent.includes('#'+seq+' '),n);
          };
          const op=async kind=>page.locator('#projectOp').selectOption(kind);
          const first=async name=>page.locator('#project_'+name).selectOption({index:1});
          await fill({project_title:'Deneme',project_account:'Test-01'});
          await submit(1);
          const id=await page.locator('#projectPick').inputValue();
          assert.ok(id);
          let stale;
          if(width===1440){
            stale=await page.context().newPage();
            await stale.route('**/*',route=>{
              const url=new URL(route.request().url());
              return url.origin===origin&&!url.pathname.startsWith('/api/')?route.continue():route.abort();
            });
            await stale.goto(origin);
            await stale.locator('[data-tab="projects"]').click();
            await stale.locator('#projectPick').selectOption(id);
          }
          await op('sample');
          await first('recipeId');
          await fill({project_code:'N1',project_lot:'P1',project_owner:'QC',project_due:'2027-01-10',project_acceptance:'Örnek ölçüt',project_maxDelta:2,project_minRetention:95});
          await submit(2);
          if(stale){
            await stale.locator('#projectSubmit').click();
            await stale.waitForFunction(()=>document.getElementById('projectFeedback').textContent.includes('başka sekmede'),null,{timeout:4000});
            await stale.close();
          }
          await op('observation');await first('sampleId');
          await page.locator('#projectPhase').click();
          assert.match(await page.locator('#project_result').inputValue(),/5\.000.*aşıldı/);
          assert.doesNotMatch(await content('projectHistory'),/Yükseklik oranı/);
          await fill({project_owner:'QC'});
          await submit(3);
          await op('issue');await first('sampleId');
          await page.locator('#project_kind').selectOption('separation');
          assert.match(await content('projectHint'),/viskozite/);
          await fill({project_finding:'Ayrışma',project_owner:'QC',project_due:'2027-01-11',project_containment:'İnceleme'});
          await submit(4);
          await op('plan');await first('issueId');
          await fill({project_owner:'Ar-Ge',project_due:'2027-01-12',project_cause:'Neden',project_proof:'Karşılaştırma',project_corrective:'Düzeltme',project_preventive:'Önleme'});
          await submit(5);
          await op('verify');await first('issueId');
          await page.locator('#project_effective').selectOption('yes');
          await fill({project_owner:'Kalite',project_evidence:'Doğrulama'});
          await submit(6);
          await op('stability');await first('sampleId');
          await fill({project_method:'D65',project_storage:'Karanlık',project_L:50,project_A:2.6772,project_B:-79.7751,project_strength:100,project_owner:'KK'});
          await submit(7);
          await first('sampleId');
          await fill({project_day:10,project_L:50,project_A:0,project_B:-82.7485,project_strength:90,project_owner:'KK'});
          await submit(8);
          assert.match(await content('projectTrends'),/Gün 10 .*90\.0 %.*ΔE00 sınırı aşıldı.*hedefin altında/);
          assert.match(await content('trackedProjectReport'),/Gün 10 .*hedefin altında/);
          await op('observation');await first('sampleId');
          await page.locator('#projectSpectro').click();
          assert.match(await content('projectFeedback'),/geçerli bir spektrofotometre/);
          await page.locator('[data-tab="qc"]').click();
          await fill({qcDilution:2,qcMeasuredNm:520,qcAbs:0.5});
          await page.locator('#qcMatched').check();
          await page.locator('[data-tab="projects"]').click();
          await page.locator('#projectSpectro').click();
          assert.match(await page.locator('#project_method').inputValue(),/520 nm/);
          assert.match(await page.locator('#project_result').inputValue(),/600\.00 mg\/kg/);
          assert.doesNotMatch(await content('projectHistory'),/600\.00 mg\/kg/);
          await fill({project_owner:'KK'});await submit(9);
          await page.locator('[data-tab="qc"]').click();
          page.once('dialog',d=>d.accept());
          await page.locator('#openInspection').click();
          await first('sampleId');
          await fill({project_specId:'R1',project_certId:'C1',project_metric:'Nem',project_coaLot:'P1',project_specUnit:'%',
            project_labUnit:'g',project_specMethod:'M',project_labMethod:'M',project_high:'4,0',project_measured:'4.01',project_owner:'QC'});
          assert.match(await content('projectFieldsForm'),/Birim eksik veya farklı/);
          await fill({project_labUnit:'%'});
          assert.match(await content('projectFieldsForm'),/aralığı dışında/);
          await submit(10);
          assert.match(await content('dashboardTracking'),/1 işlem bekleyen COA/);
          page.once('dialog',d=>d.accept());
          await page.locator('#projectHistory [data-inspection]').click();
          assert.equal(await page.locator('#project_kind').inputValue(),'supplier');
          await fill({project_owner:'QC',project_due:'2027-01-10',project_containment:'İnceleme'});
          await submit(11);
          assert.match(await content('dashboardTracking'),/0 işlem bekleyen COA/);
          page.once('dialog',d=>d.accept());
          await page.locator('#projectHistory [data-recheck]').click();
          assert.equal(await page.locator('#project_measured').inputValue(),'');
          assert.equal(await page.locator('#project_high').inputValue(),'4,0');
          await fill({project_certId:'C2',project_coaLot:'P1',project_labUnit:'%',project_labMethod:'M',project_measured:'4,0',
            project_owner:'QC',project_reason:'Yeni belge'});
          await submit(12);
          await op('sample');
          await fill({project_code:'N2',project_lot:'P2',project_owner:'QC',project_due:'2027-01-11',project_acceptance:'Pilot'});
          await submit(13);
          await op('consume');
          await first('inputId');
          await page.locator('#project_sampleId').selectOption({index:2});
          await fill({project_kg:0.45,project_owner:'QC'});
          await submit(14);
          await page.locator('#traceDesk summary').click();
          await page.locator('#traceOrigin').selectOption('P1');
          assert.match(await content('traceResult'),/Etkilenebilecek partiler · P2/);
          assert.match(await content('traceResult'),/0,45 kg/);
          await page.locator('#traceOrigin').selectOption('P2');
          assert.match(await content('traceResult'),/Kaynak partiler · P1/);
          assert.match(await content('traceResult'),/Açık uygunsuzluk/);
          assert.match(await content('projectHistory'),/Tekrar kontrol · #10 · Yeni belge/);
          assert.match(await content('trackedProjectReport'),/COA kontrolü #10 .*Uygunsuzluk #11/);
          assert.match(await content('trackedProjectReport'),/Ölçüm #9 .*600\.00 mg\/kg/);
          await op('brief');
          await page.locator('[data-tab="catalog"]').click();
          const noteForm=page.locator('#studyRecord');
          if(!await noteForm.isVisible())await page.locator('#studyDesk details:has(#studyRecord) summary').click();
          await noteForm.locator('[name=kind]').selectOption('Deneysel tahmin');
          for(const [key,value] of Object.entries({topic:'Test',title:'N1 pilot',scope:'Pilot',claim:'Deneysel bulgu',reliability:'Tek ölçüm'}))
            await noteForm.locator('[name="'+key+'"]').fill(value);
          await noteForm.locator('button').click();
          const studyEntry=page.locator('#studyNotes details').last();
          await studyEntry.locator('summary').click();
          await studyEntry.locator('button').click();
          await page.locator('#tab-projects').waitFor({state:'visible'});
          assert.match(await content('projectHint'),/Deneysel bulgu/);
          assert.doesNotMatch(await content('projectHistory'),/Deneysel bulgu/);
          await first('briefId');await fill({project_owner:'AR'});await submit(15);
          await page.locator('[data-tab="sales"]').click();
          const desk=page.locator('#salesReview details').first();
          if(!await desk.evaluate(el=>el.open))await desk.locator('summary').click();
          for(const [key,value] of Object.entries({country:'Test',category:'01',identity:'TEST',purpose:'TEST',reference:'Kaynak ABC',date:'2025-01-01'})){
            const el=desk.locator('input[id$="'+key+'"]').first();
            if(await el.isEditable())await el.fill(value);
          }
          await desk.locator('select[id$="rule"]').selectOption('GMP');
          await desk.locator('input[id$="checked"]').check();
          await desk.getByText('Proje kaydını hazırla').click();
          await first('briefId');await fill({project_owner:'QC'});await submit(16);
          assert.match(await content('trackedProjectReport'),/İnceleme #16 .*Kaynak ABC/);
          if(width===1440){
            await page.locator('#tab-projects details:has(#projectPassword) summary').click();
            await fill({projectPassword:'synthetic-project-test'});
            const download=page.waitForEvent('download');
            await page.locator('#exportProject').click();
            const file=await download;
            assert.match(file.suggestedFilename(),/\.clp$/);
            assert.equal(await page.locator('#projectPassword').inputValue(),'');
            const dst=await browser.newContext();
            const other=await dst.newPage();
            await other.route('**/*',route=>{
              const u=new URL(route.request().url());
              return u.origin===origin&&!u.pathname.startsWith('/api/')?route.continue():route.abort();
            });
            await other.goto(origin);
            await other.locator('[data-tab="projects"]').click();
            await other.locator('#tab-projects details:has(#projectPassword) summary').click();
            other.on('dialog',dialog=>dialog.accept());
            await other.locator('#projectPassword').fill('synthetic-project-test');
            await other.locator('#projectFile').setInputFiles(await file.path());
            await other.waitForFunction(()=>document.getElementById('projectBackupStatus').textContent.includes('geri yüklendi'),null,{timeout:5000});
            assert.match(await other.locator('#projectHistory').textContent(),/Etkinlik doğrulandı/);
            assert.match(await other.locator('#projectHistory').textContent(),/Deneysel bulgu/);
            assert.match(await other.locator('#trackedProjectReport').textContent(),/Kaynak ABC/);
            assert.match(await other.locator('#trackedProjectReport').textContent(),/Kullanım #14 · P1 → P2/);
            assert.match(await other.locator('#trackedProjectReport').textContent(),/COA kontrolü #10 .*Uygunsuzluk #11/);
            assert.match(await other.locator('#trackedProjectReport').textContent(),/600\.00 mg\/kg/);
            await other.locator('#projectPassword').fill('synthetic-project-test');
            await other.locator('#projectFile').setInputFiles(await file.path());
            await other.waitForFunction(()=>document.getElementById('projectBackupStatus').textContent.includes('korundu'),null,{timeout:5000});
            await dst.close();
          }
          await page.reload();
          await page.locator('[data-tab="projects"]').click();
          await page.locator('#projectPick').selectOption(id);
          assert.match(await content('projectHistory'),/Etkinlik doğrulandı/);
          assert.match(await content('projectHistory'),/Reçete v/);
          await page.locator('[data-tab="report"]').click();
          await page.locator('#reportScope').selectOption('tracking');
          assert.equal(await page.locator('#trackedProjectReport').isVisible(),true);
          assert.equal(await content('erpReportContent'),'');
          assert.match(await content('trackedProjectReport'),/2 numune · 1 açık uygunsuzluk/);
          await page.locator('[data-tab="projects"]').click();
        }
        const diff=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
        if(diff>1)errors.push(tab+' overflow '+diff);
      }
      await page.locator('[data-tab="dashboard"]').click();
      if(!await page.locator('#universalProduct').isVisible())await page.locator('#editConditions').click();
      await fill({universalProduct:'',universalMatrix:'',universalBrief:'Susuz yağ paprika renklendirici',universalPh:'',universalTemp:35,universalBatch:15});
      await page.locator('#universalFamily').selectOption('colorant');
      await page.locator('#universalBase').selectOption('oil');
      await page.locator('#universalSolubility').selectOption('oil_soluble');
      await page.locator('#universalForm').selectOption('auto');
      page.once('dialog',d=>d.accept());
      await page.locator('#acceptBrief').click();
      await page.locator('#tab-design').waitFor({state:'visible'});
      assert.equal(await page.locator('#designForm').inputValue(),'anhydrous');
      await page.locator('#btnApplyDesignBrief').click();
      await page.locator('#tab-rnd').waitFor({state:'visible'});
      assert.equal(await page.locator('#rndTargetPh').isDisabled(),true);
      assert.equal(await page.locator('#rndCarrier').inputValue(),'');
      await page.locator('#rndPrimaryDye').selectOption('paprika');
      const oilId=await page.locator('#rndGrade option').filter({hasText:'Pilot yağ formu'}).getAttribute('value');
      await page.locator('#rndGrade').selectOption(oilId);
      await page.locator('#rndCarrier').selectOption('mct_oil');
      await fill({rndActivePct:8});
      await page.locator('#btnSyncRndToProd').click();
      await page.locator('#tab-prod').waitFor({state:'visible'});
      assert.match(await content('prodSyncSummary'),/15 kg/);
      assert.match(await content('prodStepsContainer'),/artık nem/);
      await page.locator('#tankTrial summary').click();
      await page.locator('#tankImport').click();
      assert.equal(await page.locator('#tankKg').inputValue(),'15');
      assert.equal(await page.locator('#tankDensity').inputValue(),'');
      await fill({tankDensity:0.9,tankMinL:9,tankMaxL:10});
      assert.match(await content('tankOutput'),/asgari/);
      await fill({tankMinL:6,tankFlow:5,tankPasses:3,tankFixed:2});
      assert.match(await content('tankOutput'),/2 eşit çevrim.*7,5 kg.*Toplam 14 dk/);
      await page.locator('#costPanel summary').click();
      assert.equal(await page.locator('#costOutput').inputValue(),'');
      assert.equal(await page.locator('#costCurrency').inputValue(),'TRY');
      await page.locator('#costCurrency').selectOption('USD');
      await page.locator('#costTiming').selectOption('plan');
      for(const input of await page.locator('#costRows input').all())await input.fill('10');
      await fill({costHourly:60,costExtras:0});
      assert.match(await content('costResult'),/Toplam 164.*[\s\S]*Birim maliyet ve verim bilinmiyor/);
      await fill({costOutput:10});
      assert.match(await content('costResult'),/16,4 USD\/kg/);
      const privateAmount='243.75691';
      await page.locator('#costHourly').fill(privateAmount);
      const request=page.waitForRequest(r=>new URL(r.url()).pathname==='/api/ai');
      await page.locator('#prodAiQuery').fill('Proses');
      await page.locator('#btnRunProdAi').click();
      assert.ok(!(await request).postData().includes(privateAmount));
      assert.ok(!await page.evaluate(v=>JSON.stringify(localStorage).includes(v),privateAmount));
      await fill({tankKg:25});
      assert.match(await content('costResult'),/Aynı sıvı/);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      assert.doesNotMatch(await content('prodStepsContainer'),/Proses suyu|Isıl işlem 30 sn/);
      await page.reload();
      await page.locator('[data-tab="sales"]').click();
      const askSales=async text=>{
        await fill({salesAiQuery:text});
        await page.locator('#btnRunSalesAi').click();
      };
      const acceptSales=page.locator('#salesAiOutput [data-review-apply]');
      await askSales('uygunsuz öneri');
      await page.waitForFunction(()=>document.getElementById('salesAiOutput').textContent.includes('Önerilmeyen ürün'));
      assert.equal(await acceptSales.count(),0);
      await askSales('Paprika');
      await acceptSales.waitFor();
      await fill({salesAiQuery:'Pancar'});
      await acceptSales.click();
      assert.match(await acceptSales.textContent(),/yenileyin/);
      await askSales('Paprika');
      await acceptSales.click();
      assert.match(await acceptSales.textContent(),/projeye aktarıldı/);
      await fill({salesAiQuery:'Değişti'});
      await page.locator('#btnSalesToProcess').click();
      assert.equal(await page.locator('#tab-sales').isVisible(),true);
      await fill({salesAiQuery:'Paprika'});
      for(const [button,target] of [['Formulation','rnd'],['Process','prod'],['Qc','qc'],['ProductDesk','dashboard']]){
        await page.locator('[data-tab="sales"]').click();
        await page.locator('#btnSalesTo'+button).click();
        assert.ok(await page.locator('#tab-'+target).isVisible(),target);
      }
      assert.equal(await page.locator('#universalProduct').inputValue(),'Pilot örnek');
      assert.deepEqual(errors,[],width+'px '+errors.join(', '));
      console.log(width+'px OK, '+tabs.length+' panels');
      await context.close();
    }
    const pwa=await browser.newContext({viewport:{width:390,height:844}});
    await pwa.route('**/*',route=>{
      const u=new URL(route.request().url());
      return u.origin!==origin?route.abort():route.continue();
    });
    const page=await pwa.newPage();
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(origin);
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:6000});
    const cached=await page.evaluate(async()=>{
      const keys=await caches.keys();
      return (await Promise.all(keys.map(async k=>(await (await caches.open(k)).keys()).map(r=>new URL(r.url).pathname)))).flat().sort();
    });
    assert.deepEqual(cached,['/','/batch-cost.js','/brief.js','/engineering.js','/extraction-balance.js','/food-lab.js','/formulation.js','/icon.svg','/manifest.webmanifest','/market-review.js','/offers.js','/production.js','/project-panel.js','/project-sync.js','/projects.js','/research-desk.js','/role-profile.js']);
    await pwa.setOffline(true);
    await page.reload({timeout:6000});
    await page.locator('#universalBrief').fill('Berrak mor içecek pH 3,1');
    assert.match(await page.locator('#briefReview').textContent(),/kırmızıya kayma/);
    assert.equal(await page.evaluate(()=>fetch('/api/health').then(()=>true,()=>false)),false);
    assert.deepEqual(errors,[]);
    console.log('Offline shell OK, local triage available and API excluded');
    await pwa.close();
  } finally {
    await browser?.close();
    server.close();
  }
}
run().catch(e=>{console.error(e.message);process.exitCode=1});
