
# PowerShell 7+. Compare local workbook values to a private read-only SQL manifest. Never print identifiers, paths or hashes.
[CmdletBinding()]
param([Parameter(Mandatory)][string[]]$Folders,[Parameter(Mandatory)][string]$Manifest,[string]$VerifiedOutput,[string]$SummaryOutput)
if($PSBoundParameters.ContainsKey('VerifiedOutput') -and $PSBoundParameters.ContainsKey('SummaryOutput')){
  throw 'Choose a private verification file or a count summary, never both.'
}
$ErrorActionPreference='Stop'
. (Join-Path $PSScriptRoot 'archive-reader.ps1')
function Get-InventoryKey([string]$Kind,[string]$Value){
  $bytes=[Text.Encoding]::UTF8.GetBytes($salt+':'+$Kind+':'+$Value.Normalize())
  [Convert]::ToHexString([Security.Cryptography.SHA256]::HashData($bytes)).ToLowerInvariant()
}
function Get-TabSignature($entry,$strings,$name){
  $data=Convert-Worksheet $entry $strings -Typed
  $lines=foreach($row in $data.rows){
    $cells=for($i=0;$i -lt $row.Count;$i++){
      if($null -ne $row[$i]){([string]($i+1))+':'+$row[$i]}
    }
    if($cells){$cells -join ','}
  }
  $encoded=[Convert]::ToHexString([Text.Encoding]::UTF8.GetBytes($name.Normalize())).ToLowerInvariant()
  $payload=$encoded+':'+($lines -join '/')
  return @{values=Get-InventoryKey 'values' $payload
    payload=$payload
    visible=$true
    layout=Get-InventoryKey 'layout' ($payload -creplace ':n[0-9a-f]{16}',':n')}
}
function Read-TabList($file){
  $zip=$null
  try{
    $zip=[IO.Compression.ZipFile]::OpenRead($file.FullName)
    $book=Read-WorkbookPart $zip.GetEntry('xl/workbook.xml')
    $links=Read-WorkbookPart $zip.GetEntry('xl/_rels/workbook.xml.rels')
    $targets=@{}
    foreach($link in $links.GetElementsByTagName('Relationship')){
      if($link.Type -notmatch '/worksheet$' -or $link.TargetMode -eq 'External'){continue}
      $part=([string]$link.Target) -replace '^/?xl/', ''
      if($part -match '^worksheets/sheet\d+\.xml$'){$targets[[string]$link.Id]='xl/'+$part}
    }
    $strings=@()
    $shared=$zip.GetEntry('xl/sharedStrings.xml')
    if($shared){$strings=(Read-WorkbookPart $shared).GetElementsByTagName('si')}
    $tabs=@{}
    foreach($sheet in $book.GetElementsByTagName('sheet')){
      $name=$sheet.GetAttribute('name')
      $key=Get-InventoryKey 'sheet' $name
      if(!$name -or $tabs.ContainsKey($key)){throw 'ambiguous'}
      $rid=$sheet.GetAttribute('r:id')
      $tabs[$key]=$null
      if(!$targets.ContainsKey($rid)){continue}
      try{
        $tabs[$key]=Get-TabSignature $zip.GetEntry($targets[$rid]) $strings $name
        $tabs[$key].visible=$sheet.GetAttribute('state') -in '','visible'
      }
      catch{
        $tabs[$key]=$null
        switch($_.Exception.Message){
          'Uncached formula' {$stats.invalidResults++}
          'Cell error' {$stats.invalidResults++}
          'Long sheet' {$stats.outsideBounds++}
          'Unsupported column' {$stats.outsideBounds++}
          default {$stats.unreadableParts++}
        }
      }
    }
    if(!$tabs.Count){throw 'empty'}
    return $tabs
  }catch{return $null}
  finally{if($zip){$zip.Dispose()}}
}
# Diagnostic comparisons are only performed after an exact mismatch. They cannot approve a page.
function Get-DifferenceCategory($payload,$diagnostic){
  if(!$diagnostic){return 'Unclassified'}
  $masked=$payload -creplace ':t[0-9a-f]*',':t'
  $shape=$masked -creplace ':n[0-9a-f]{16}',':n'
  if((Get-InventoryKey 'shape' $shape) -cne $diagnostic.shape){return 'Structure'}
  if((Get-InventoryKey 'numbers' $masked) -cne $diagnostic.numbers){return 'TextAndNumber'}
  $trimmed=$payload -creplace ':t([0-9a-f]*)',{
    $v=[Text.Encoding]::UTF8.GetString([Convert]::FromHexString($_.Groups[1].Value))
    $v=$v.Trim([char[]]@(32,9,10,13,160))
    ':t'+[Convert]::ToHexString([Text.Encoding]::UTF8.GetBytes($v)).ToLowerInvariant()
  }
  if((Get-InventoryKey 'trimmed' $trimmed) -ceq $diagnostic.trimmed){return 'WhitespaceOnly'}
  return 'TextOnly'
}
$verified=[Collections.Generic.HashSet[string]]::new()
function Compare-TabValues($tabs,$record,$prefix){
  for($i=0;$i -lt $record.tabs.Count;$i++){
    $key=$record.tabs[$i]
    if(!$tabs.ContainsKey($key)){continue}
    if(!$tabs[$key]){$stats[$prefix+'Unavailable']++}
    elseif($tabs[$key].values -ceq $record.fingerprints[$i]){
      $stats[$prefix+'Equal']++
      if($prefix -eq 'values'){
        if(!$tabs[$key].visible){$stats.hiddenMatched++;continue}
        if($null -eq $record.diagnostics){$stats.unknownExtent++;continue}
        if(!$record.diagnostics[$i].whole){$stats.outsideSearch++;continue}
        $stats.fullVisible++
        $null=$verified.Add((Get-InventoryKey 'match' ($record.location+$tabs[$key].values)))
      }
    }
    else{
      $stats[$prefix+'Different']++
      if($tabs[$key].layout -ceq $record.layouts[$i]){$stats[$prefix+'NumericOnly']++}
      elseif($prefix -eq 'values'){
        $diag=if($null -ne $record.diagnostics){$record.diagnostics[$i]}
        $category=Get-DifferenceCategory $tabs[$key].payload $diag
        $stats['values'+$category]++
      }
    }
  }
}
try{
  if((Get-Item -LiteralPath $Manifest).Length -gt 16000000){throw 'size'}
  $remote=Get-Content -LiteralPath $Manifest -Raw -Encoding utf8 | ConvertFrom-Json -NoEnumerate -Depth 6
  if($remote -isnot [array] -or !$remote.Count){throw 'shape'}
  $salt=$remote[0].salt
  if($salt -cnotmatch '^[a-f0-9-]{36}$'){throw 'salt'}
  $hash='^[0-9a-f]{64}$'
  foreach($row in $remote){
    if($row.salt -cne $salt -or $row.expected -ne $remote.Count -or $row.rejected -isnot [bool] -or
       $row.location -cnotmatch $hash -or $row.filename -cnotmatch $hash -or $row.tabs -isnot [array] -or
       $row.rejected -ne ($row.tabs.Count -eq 0)){throw 'row'}
    if($row.fingerprints -isnot [array] -or $row.fingerprints.Count -ne $row.tabs.Count){throw 'fingerprints'}
    if($row.layouts -isnot [array] -or $row.layouts.Count -ne $row.tabs.Count){throw 'layouts'}
    foreach($sig in ($row.fingerprints+$row.layouts)){if($sig -cnotmatch $hash){throw 'digest'}}
    if($null -ne $row.diagnostics){
      if($row.diagnostics -isnot [array] -or $row.diagnostics.Count -ne $row.tabs.Count){throw 'diagnostics'}
      foreach($d in $row.diagnostics){
        if($d.whole -isnot [bool] -or $d.trimmed -cnotmatch $hash -or
           $d.numbers -cnotmatch $hash -or $d.shape -cnotmatch $hash){throw 'diagnostic'}
      }
    }elseif($PSBoundParameters.ContainsKey('VerifiedOutput')){throw 'missing extent'}
    $distinct=[Collections.Generic.HashSet[string]]::new()
    foreach($tab in $row.tabs){if($tab -cnotmatch $hash -or !$distinct.Add($tab)){throw 'sheet'}}
  }
}catch{throw 'Invalid, incomplete or mixed inventory export.'}
try{
  $paths=[Collections.Generic.HashSet[string]]::new([StringComparer]::Ordinal)
  $local=@(foreach($folder in $Folders){
    if(!(Test-Path -LiteralPath $folder -PathType Container)){throw 'folder'}
    foreach($file in (Get-ChildItem -LiteralPath $folder -File -Filter '*.xlsx' -Recurse -Force)){
      if($file.Name.StartsWith('~$') -or !$paths.Add($file.FullName)){continue}
      [pscustomobject]@{location=Get-InventoryKey 'path' ($file.Directory.Name+'/'+$file.Name)
        filename=Get-InventoryKey 'file' $file.Name;file=$file}
    }
  })
  if(!$local.Count){throw 'empty'}
}catch{throw 'No accessible local inventory.'}
$stats=[ordered]@{local=$local.Count;remote=$remote.Count;imported=0;issues=0;matchedBooks=0;matchedIssues=0
  remoteTabs=0;unreadableTabs=0;ambiguousTabs=0;contentEqualBooks=0;fullyMatchedBooks=0
  sameTabList=0;differentTabList=0;unreadableIndex=0;sharedTabs=0;localExtraTabs=0;remoteExtraTabs=0
  localUnmatched=0;remoteUnmatched=0;ambiguousLocal=0;ambiguousRemote=0;possibleMoved=0
  valuesNumericOnly=0;candidateNumericOnly=0;invalidResults=0;outsideBounds=0;unreadableParts=0;ambiguousNameCandidates=0
  fullVisible=0;hiddenMatched=0;outsideSearch=0;unknownExtent=0
  valuesUnclassified=0;valuesStructure=0;valuesTextAndNumber=0;valuesWhitespaceOnly=0;valuesTextOnly=0
  valuesEqual=0;valuesDifferent=0;valuesUnavailable=0;candidateEqual=0;candidateDifferent=0;candidateUnavailable=0
  candidateSameTabs=0;candidateSharedTabs=0;candidateDifferentTabs=0;candidateUnreadable=0;remoteUnmatchedTabs=0}
$localByPath=$local|Group-Object location -AsHashTable -AsString
$remoteByPath=$remote|Group-Object location -AsHashTable -AsString
$localMissing=@{}
foreach($row in $local){
  $k=$row.location
  if(!$remoteByPath.ContainsKey($k)){$stats.localUnmatched++;$localMissing[$row.filename]++;continue}
  if($localByPath[$k].Count -ne 1 -or $remoteByPath[$k].Count -ne 1){$stats.ambiguousLocal++}
}
$remoteMissing=@{}
foreach($row in $remote){
  $stats.remoteTabs+=$row.tabs.Count
  if($row.rejected){$stats.issues++}else{$stats.imported++}
  $k=$row.location
  if(!$localByPath.ContainsKey($k)){$stats.remoteUnmatched++;$stats.remoteUnmatchedTabs+=$row.tabs.Count;$remoteMissing[$row.filename]++;continue}
  if($localByPath[$k].Count -ne 1 -or $remoteByPath[$k].Count -ne 1){$stats.ambiguousRemote++;$stats.ambiguousTabs+=$row.tabs.Count;continue}
  $item=$localByPath[$k][0]
  if($item.filename -cne $row.filename){throw 'Inconsistent inventory keys.'}
  if($row.rejected){$stats.matchedIssues++;continue}
  $stats.matchedBooks++
  $tabs=Read-TabList $item.file
  if(!$tabs){$stats.unreadableIndex++;$stats.unreadableTabs+=$row.tabs.Count;continue}
  $beforeEqual=$stats.valuesEqual
  $beforeFull=$stats.fullVisible
  Compare-TabValues $tabs $row 'values'
  $shared=0
  foreach($key in $row.tabs){if($tabs.ContainsKey($key)){$shared++}}
  $stats.sharedTabs+=$shared
  $stats.localExtraTabs+=($tabs.Count-$shared)
  $stats.remoteExtraTabs+=($row.tabs.Count-$shared)
  if($shared -eq $tabs.Count -and $shared -eq $row.tabs.Count){
    $stats.sameTabList++
    if($stats.valuesEqual-$beforeEqual -eq $shared){$stats.contentEqualBooks++}
    if($stats.fullVisible-$beforeFull -eq $shared){$stats.fullyMatchedBooks++}
  }
  else{$stats.differentTabList++}
}
# Never promote a moved-file candidate to an exact match, even if all the sheet names agree.
$localByName=$local|Group-Object filename -AsHashTable -AsString
$remoteByName=$remote|Group-Object filename -AsHashTable -AsString
foreach($key in $localMissing.Keys){
  if(!$remoteMissing.ContainsKey($key)){continue}
  if($localMissing[$key] -ne 1 -or $remoteMissing[$key] -ne 1 -or
     $localByName[$key].Count -ne 1 -or $remoteByName[$key].Count -ne 1){
    $stats.ambiguousNameCandidates+=$localMissing[$key];continue
  }
  $candidate=$remoteByName[$key][0]
  if($candidate.rejected){continue}
  $stats.possibleMoved++
  $tabs=Read-TabList $localByName[$key][0].file
  if(!$tabs){$stats.candidateUnreadable++;continue}
  if($tabs.Count -eq $candidate.tabs.Count -and !($candidate.tabs|Where-Object {!$tabs.ContainsKey($_)})){
    Compare-TabValues $tabs $candidate 'candidate'
    $stats.candidateSameTabs++
    $stats.candidateSharedTabs+=$tabs.Count
  }else{$stats.candidateDifferentTabs++}
}
if($PSBoundParameters.ContainsKey('VerifiedOutput') -or $PSBoundParameters.ContainsKey('SummaryOutput')){
  try{
    $summary=$PSBoundParameters.ContainsKey('SummaryOutput')
    if($summary){$VerifiedOutput=$SummaryOutput}
    if(![IO.Path]::IsPathFullyQualified($VerifiedOutput) -or
        [IO.Path]::GetExtension($VerifiedOutput) -ne '.json'){throw 'path'}
    $parent=Get-Item -LiteralPath (Split-Path -Parent $VerifiedOutput)
    $root=(Get-Item -LiteralPath (Join-Path $PSScriptRoot '..')).FullName
    while($parent){
      if($parent.FullName -eq $root -or $parent.LinkType){throw 'location'}
      $parent=$parent.Parent
    }
    if($summary){
      $doc=[ordered]@{format='chemlab.archive-comparison.1';checkedAt=[DateTime]::UtcNow.ToString('o');counts=$stats}|ConvertTo-Json -Compress
      $validator=Join-Path $PSScriptRoot '../public/archive-health.js'
      $doc | & node -e 'try{require(process.argv[1]).audit(JSON.parse(require("fs").readFileSync(0,"utf8").replace(/^\uFEFF/,"")))}catch{process.exitCode=1}' $validator
      if($LASTEXITCODE -ne 0){throw 'counts'}
    }else{$doc=@{version=2;salt=$salt;matches=@($verified)}|ConvertTo-Json -Compress}
    $stream=[IO.File]::Open($VerifiedOutput,'CreateNew','Write','None')
    try{$stream.Write([Text.Encoding]::UTF8.GetBytes($doc))}finally{$stream.Dispose()}
  }catch{throw 'Cannot create archive report. Use a new absolute JSON path in a private directory outside the repository.'}
}
$stats|ConvertTo-Json -Compress
