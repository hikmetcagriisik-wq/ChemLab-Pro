'use strict';
// PowerShell and browser fixtures share the same synthetic workbook.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const assert=require('node:assert/strict'),{spawnSync}=require('node:child_process');
const {example}=require('./browser-folder.cjs');
const {audit}=require('../public/archive-health');
const root=path.resolve(process.argv[2]||'.'),scratch=fs.mkdtempSync(path.join(os.tmpdir(),'chem-audit-'));
const book=path.join(scratch,'SYNTHETIC.xlsx'),report=path.join(scratch,'review.json');
try{
 const original=example();
 fs.writeFileSync(book,original,{flag:'wx'});
 const r=spawnSync('pwsh',['-NoProfile','-File',path.join(root,'scripts/archive-review.ps1'),'-Folders',scratch,'-OutputFile',report],
   {windowsHide:true,timeout:60000,encoding:'utf8'});
 assert.equal(r.status,0);
 const text=fs.readFileSync(report,'utf8'),data=JSON.parse(text);
 assert.doesNotMatch(text,/SYNTHETIC|IGNORE_PRICE|havuç|\.xlsx/i);
 assert.doesNotThrow(()=>audit(data));
 assert.deepEqual(data.coverage.inventory,{checked:4,balanced:2,profiles:2,unclassified:0,repeated:0,excluded:2,
  compositions:2,duplicatePages:0,duplicateGroups:0,reorderedGroups:0,variantGroups:1,onlyTechnical:1,onlyLocal:0,ambiguous:0,formula:1});
 assert.equal(data.coverage.hiddenSheets,2);assert.equal(data.coverage.unresolvedSheets,1);
 assert.equal(data.coverage.rejectedSheets,1);
 assert.equal(Buffer.compare(original,fs.readFileSync(book)),0);
 console.log('Synthetic read-only workbook · hidden data, cached inputs, external links, variants, no cell data in summary OK');
}finally{
 for(const f of [book,report])if(fs.existsSync(f))fs.unlinkSync(f);
 fs.rmdirSync(scratch);
}
