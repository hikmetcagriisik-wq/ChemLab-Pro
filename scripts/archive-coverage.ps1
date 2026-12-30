# PowerShell 7+ and Node. Local read-only coverage check. No raw data on stdout.
[CmdletBinding()]
param([Parameter(Mandatory)][string[]]$Folders)
$ErrorActionPreference='Stop'
. (Join-Path $PSScriptRoot 'archive-reader.ps1')
$files=@(foreach($dir in $Folders){
  if(!(Test-Path -LiteralPath $dir -PathType Container)){throw 'Source unavailable'}
  Get-ChildItem -LiteralPath $dir -Recurse -File -Filter '*.xlsx' -Force -ErrorAction Stop|Where-Object {!$_.Name.StartsWith('~$')}
})
$seen=@{}
$skipped=0
$rejectedSheets=0
$hidden=0
$unavailable=0
$unsupported=0
$uncached=0
$psi=[Diagnostics.ProcessStartInfo]::new()
$psi.FileName='node'
$psi.WorkingDirectory=$PSScriptRoot
$psi.UseShellExecute=$false
$psi.CreateNoWindow=$true
$psi.RedirectStandardInput=$true
$psi.RedirectStandardOutput=$true
$psi.RedirectStandardError=$true
$psi.StandardInputEncoding=[Text.UTF8Encoding]::new($false)
$psi.ArgumentList.Add('-e')
$psi.ArgumentList.Add(@'
const {auditSheet}=require('../archive-profile');
const counter=require('../public/archive-local').createInventory();
const comparison={onlyTechnical:0,onlyLocal:0,ambiguous:0,formula:0};
const excluded={};
const keys=new Set();
let checked=0,accepted=0,failed=0,cached=0,withPackaging=0,withRoundedTotal=0;
const plainKeys=new Set(),direct=new Set();
const dependencies={none:0,total:0,inputs:0};
const input=require('node:readline').createInterface({input:process.stdin});
input.on('line',line=>{
  try{
    const item=JSON.parse(line);
    const {result,reason}=auditSheet(item);
    const formulas=new Set(item.formulaCells.map(([r,c])=>r+':'+c));
    const category=counter.add(item,formulas);
    if(result&&category!=='profile'){
      comparison.onlyTechnical++;
      if(['ambiguous','formula'].includes(category))comparison[category]++;
    }else if(!result&&category==='profile')comparison.onlyLocal++;
    if(reason)excluded[reason]=(excluded[reason]||0)+1;
    checked++;
    if(result){
      keys.add(result.key);accepted++;
      if(result.packaging)withPackaging++;
      if(result.roundedTotal)withRoundedTotal++;
      if(item.cachedFormula)cached++;else plainKeys.add(result.key);
      dependencies[result.cacheDependency]++;
      if(result.cacheDependency!=='inputs')direct.add(result.key);
    }
  }catch{failed++}
});
input.on('close',()=>console.log(JSON.stringify({checked,accepted,withPackaging,withRoundedTotal,excluded,distinct:keys.size,failed,cached,plainDistinct:plainKeys.size,direct:direct.size,dependencies,inventory:{...counter.result().counts,...comparison}})));
'@)
$p=[Diagnostics.Process]::Start($psi)
try{
  foreach($file in $files){
    $zip=$null
    try{
      $hash=(Get-FileHash -LiteralPath $file.FullName -Algorithm SHA256).Hash
      if($seen.ContainsKey($hash)){continue}
      $seen[$hash]=1
      $zip=[IO.Compression.ZipFile]::OpenRead($file.FullName)
      $book=Read-WorkbookPart $zip.GetEntry('xl/workbook.xml')
      $relationships=Read-WorkbookPart $zip.GetEntry('xl/_rels/workbook.xml.rels')
      $targets=@{}
      foreach($link in $relationships.GetElementsByTagName('Relationship')){
        if($link.Type -notmatch '/worksheet$' -or $link.TargetMode -eq 'External'){continue}
        $name=([string]$link.Target) -replace '^/?xl/', ''
        if($name -notmatch '^worksheets/sheet\d+\.xml$'){continue}
        $targets[[string]$link.Id]='xl/'+$name
      }
      $strings=@()
      $entry=$zip.GetEntry('xl/sharedStrings.xml')
      if($entry){$strings=(Read-WorkbookPart $entry).GetElementsByTagName('si')}
      $sheetRefs=$book.GetElementsByTagName('sheet')
      if(!$sheetRefs.Count){throw 'No worksheet references'}
      foreach($ref in $sheetRefs){
        if($ref.state -in 'hidden','veryHidden'){$hidden++;continue}
        $rid=$ref.GetAttribute('r:id')
        if(!$targets.ContainsKey($rid)){$unavailable++;continue}
        try{
          $data=Convert-Worksheet $zip.GetEntry($targets[$rid]) $strings
          $line=ConvertTo-Json -InputObject $data -Depth 5 -Compress -WarningAction Stop
        }catch{
          if($_.Exception.Message -eq 'Hidden data'){$hidden++;continue}
          $rejectedSheets++
          if($_.Exception.Message -in 'Uncached formula','Cell error'){$uncached++}
          elseif($_.Exception.Message -in 'Long sheet','Unsupported column'){$unsupported++}
          continue
        }
        $p.StandardInput.WriteLine($line)
      }
    }catch{$skipped++}finally{if($zip){$zip.Dispose()}}
  }
  $p.StandardInput.Close()
  $counts=$p.StandardOutput.ReadToEnd()|ConvertFrom-Json
  $p.WaitForExit()
  if($p.ExitCode -ne 0 -or !$counts){throw 'Local check failed'}
  $excludedCount=0
  foreach($field in $counts.excluded.PSObject.Properties){$excludedCount+=[int]$field.Value}
  if(($excludedCount+$counts.accepted) -ne $counts.checked){throw 'Audit count mismatch'}
  [ordered]@{files=$files.Count;uniqueWorkbooks=$seen.Count;excluded=$counts.excluded;sheets=[int]$counts.checked;eligible=[int]$counts.accepted;eligibleWithPackaging=[int]$counts.withPackaging;eligibleWithRoundedTotal=[int]$counts.withRoundedTotal;patterns=[int]$counts.distinct;parseErrors=[int]$counts.failed;skippedWorkbooks=$skipped;hiddenSheets=$hidden;unresolvedSheets=$unavailable;rejectedSheets=$rejectedSheets;badFormulaOrCell=$uncached;outsideLimits=$unsupported;eligibleUsingCachedValues=[int]$counts.cached;patternsWithoutFormulas=[int]$counts.plainDistinct;formulaInputs=[int]$counts.dependencies.inputs;formulaTotalOnly=[int]$counts.dependencies.total;directCells=[int]$counts.dependencies.none;patternsWithDirectInputs=[int]$counts.direct;inventory=$counts.inventory}|ConvertTo-Json -Depth 4 -Compress
}finally{$p.StandardInput.Dispose();$p.Dispose()}
