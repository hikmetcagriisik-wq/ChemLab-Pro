
'use strict';
// Optional offline regression test. No external database or user files.
const {PGlite}=require('@electric-sql/pglite');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const os=require('node:os');
const {loadVerification}=require('../archive-verification');
const {spawnSync}=require('node:child_process');
function run(folder,script){
  const result=spawnSync('pwsh',['-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from("$ErrorActionPreference='Stop'\n"+script,'utf16le').toString('base64')],
    {cwd:folder,encoding:'utf8',env:{...process.env,INVENTORY_TEST:path.join(__dirname,'archive-reconcile.ps1')}});
  if(result.error)throw result.error;
  return result;
}
async function check(){
  const temp=await fs.mkdtemp(path.join(os.tmpdir(),'inventory-test-'));
  const db=new PGlite();
  try{
    const sample=run(temp,String.raw`
function New-TestSheet($folder,$name,$sheet,$value,$column='C'){
  $null=New-Item -Path $folder -ItemType Directory -Force
  $zip=[IO.Compression.ZipFile]::Open((Join-Path $folder $name),'Create')
  function Add-Xml($part,$xml){
    $writer=[IO.StreamWriter]::new($zip.CreateEntry($part).Open())
    try{$writer.Write($xml)}finally{$writer.Dispose()}
  }
  try{
    Add-Xml 'xl/workbook.xml' ('<workbook xmlns:r="urn:r"><sheets><sheet r:id="r1" name="'+$sheet+'"/></sheets></workbook>')
    Add-Xml 'xl/_rels/workbook.xml.rels' '<Relationships><Relationship Type="urn:t/worksheet" Id="r1" Target="worksheets/sheet1.xml"/></Relationships>'
    Add-Xml 'xl/sharedStrings.xml' '<sst><si><t>Güneş</t></si></sst>'
    Add-Xml 'xl/worksheets/sheet1.xml' ('<worksheet><sheetData><row><c r="A1" t="s"><v>0</v></c><c r="'+$column+'1"><f>1/10</f><v>'+$value+'</v></c></row></sheetData></worksheet>')
  }finally{$zip.Dispose()}
}
New-TestSheet a alpha.xlsx Test 0.1
New-TestSheet a beta.xlsx Test 0.2
New-TestSheet a delta.xlsx Test 0.1 B
New-TestSheet b gamma.xlsx Test 0.1
New-TestSheet a rejected.xlsx Test 0.1
New-TestSheet a missing.xlsx Other 0.1
New-TestSheet a bad.xlsx Test ''
New-TestSheet a '~$temp.xlsx' Test 0.1
`);
    assert.equal(sample.status,0,sample.stderr);
    await db.exec('create table recipe_archive_sheets(source_archive text,source_workbook text,sheet_name text,sheet_index int,rows jsonb);create table recipe_archive_import_issues(source_archive text,source_file text)');
    for(const name of ['alpha','beta','delta','gamma','missing','bad']){
      await db.query('insert into recipe_archive_sheets values ($1,$2,$3,0,$4::jsonb)',
        ['Test','Root\\a\\'+name+'.xlsx','Test',JSON.stringify([['Güneş'.normalize('NFD'),null,0.1]])]);
    }
    await db.query('insert into recipe_archive_import_issues values ($1,$2)',['Test','a/rejected.xlsx']);
    const sql=await fs.readFile(path.join(__dirname,'archive-inventory.sql'),'utf8');
    const {rows}=await db.query(sql);
    assert.doesNotMatch(JSON.stringify(rows),/Güneş|xlsx|alpha/);
    assert.notEqual(rows[0].salt,(await db.query(sql)).rows[0].salt);
    async function compare(records,output=false){
      await fs.writeFile(path.join(temp,'local.json'),JSON.stringify(records));
      return run(temp,"& $env:INVENTORY_TEST -Folders @('a','b') -Manifest local.json"+(output?" -VerifiedOutput (Join-Path $PWD 'verified.json')":""));
    }
    const result=await compare(rows,true);
    assert.equal(result.status,0,result.stderr);
    assert.doesNotMatch(result.stdout,/Güneş|xlsx|alpha|[a-f0-9]{64}/);
    const out=JSON.parse(result.stdout);
    assert.deepEqual([out.local,out.remote,out.matchedIssues,out.matchedBooks,out.sameTabList,out.differentTabList],[7,7,1,5,4,1]);
    assert.deepEqual([out.valuesEqual,out.valuesDifferent,out.valuesUnavailable,out.candidateEqual],[1,2,1,1]);
    assert.equal(out.valuesNumericOnly,1);
    const file=path.join(temp,'verified.json');
    const doc=await fs.readFile(file,'utf8');
    assert.doesNotMatch(doc,/alpha|xlsx|Güneş|Test/);
    assert.equal(JSON.parse(doc).matches.length,1);
    const filter=loadVerification(file);
    assert.equal(filter.mode,'matched');
    const ok={source_workbook:'Root\\a\\alpha.xlsx',sheet_name:'Test',rows:[['Güneş',null,0.1]]};
    assert.deepEqual(filter.filter([ok,{...ok,rows:[['Güneş',null,0.2]]},
      ...['beta','delta','gamma','missing','bad','rejected'].map(name=>({...ok,source_workbook:'a/'+name+'.xlsx'}))]),[ok]);
    assert.notEqual((await compare(rows,true)).status,0);
    assert.equal(await fs.readFile(file,'utf8'),doc);
    const duplicates=await compare([...rows,...rows].map(row=>({...row,expected:2*rows.length})));
    assert.equal(duplicates.status,0,duplicates.stderr);
    const conflict=JSON.parse(duplicates.stdout);
    assert.equal(conflict.ambiguousLocal,6);
    assert.equal(conflict.ambiguousRemote,12);
    assert.equal(conflict.ambiguousNameCandidates,1);
    assert.equal(conflict.possibleMoved,0);
    assert.notEqual((await compare(rows.slice(1))).status,0);
    assert.notEqual((await compare([{...rows[0],salt:'invalid'},...rows.slice(1)])).status,0);
    console.log('Offline inventory SQL, XLSX, typed values, missing sheets, ambiguity, moved candidate and incomplete manifest checks passed.');
  }finally{
    await db.close();
    await fs.rm(temp,{recursive:true,force:true});
  }
}
check().catch(e=>{console.error(e.message.slice(0,420));process.exitCode=1});
