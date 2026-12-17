# PowerShell 7+ and Node. Local read-only coverage check. No raw data on stdout.
[CmdletBinding()]
param([Parameter(Mandatory)][string[]]$Folders)
$ErrorActionPreference='Stop'
$settings=[System.Xml.XmlReaderSettings]::new()
$settings.DtdProcessing=[System.Xml.DtdProcessing]::Prohibit
$settings.XmlResolver=$null
$settings.MaxCharactersInDocument=32000000
function Read-WorkbookPart($entry){
  if(!$entry -or $entry.Length -gt 32000000){throw 'Invalid workbook part'}
  $inputStream=$entry.Open()
  $reader=[System.Xml.XmlReader]::Create($inputStream,$settings)
  try{
    $doc=[System.Xml.XmlDocument]::new()
    $doc.XmlResolver=$null
    $doc.Load($reader)
    return $doc
  }finally{$reader.Dispose();$inputStream.Dispose()}
}
function Convert-Worksheet($entry,$strings){
  $xml=Read-WorkbookPart $entry
  $result=[Collections.Generic.List[object]]::new()
  foreach($row in $xml.GetElementsByTagName('row')){
    $values=[object[]]::new(128)
    $last=0
    foreach($c in $row.GetElementsByTagName('c')){
      if(!$c.v -and !$c.is){continue}
      if($c.r -notmatch '^([A-Z]{1,3})[0-9]+$'){throw 'Invalid reference'}
      $num=0
      foreach($ch in $Matches[1].ToCharArray()){$num=$num*26+[int]$ch-64}
      if($num -lt 1 -or $num -gt 128){throw 'Unsupported column'}
      $v=[string]$c.v
      if($c.t -eq 's'){
        if($v -notmatch '^\d+$' -or [int]$v -ge $strings.Count){throw 'Invalid string index'}
        $v=$strings[[int]$v].InnerText
      }elseif($c.t -eq 'inlineStr'){$v=$c.is.InnerText}
      $values[$num-1]=$v
      $last=[math]::Max($last,$num)
    }
    if($last){$result.Add($values[0..($last-1)])}
    if($result.Count -gt 120){throw 'Long sheet'}
  }
  return $result.ToArray()
}
$files=@(foreach($dir in $Folders){
  if(!(Test-Path -LiteralPath $dir -PathType Container)){throw 'Source unavailable'}
  Get-ChildItem -LiteralPath $dir -Recurse -File -Filter '*.xlsx' -Force -ErrorAction Stop|Where-Object {!$_.Name.StartsWith('~$')}
})
$seen=@{}
$skipped=0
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
const {parseSheet}=require('../archive-profile');
const keys=new Set();
let checked=0,accepted=0,failed=0;
const input=require('node:readline').createInterface({input:process.stdin});
input.on('line',line=>{
  try{
    const result=parseSheet(JSON.parse(line));
    checked++;
    if(result){keys.add(result.key);accepted++}
  }catch{failed++}
});
input.on('close',()=>console.log(JSON.stringify({checked,accepted,distinct:keys.size,failed})));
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
      $null=Read-WorkbookPart $zip.GetEntry('xl/workbook.xml')
      $strings=@()
      $entry=$zip.GetEntry('xl/sharedStrings.xml')
      if($entry){$strings=(Read-WorkbookPart $entry).GetElementsByTagName('si')}
      $lines=[Collections.Generic.List[string]]::new()
      foreach($sheet in $zip.Entries){
        if($sheet.FullName -notmatch '^xl/worksheets/sheet\d+\.xml$'){continue}
        $rows=@(Convert-Worksheet $sheet $strings)
        $lines.Add((ConvertTo-Json -InputObject @{rows=$rows} -Depth 5 -Compress -WarningAction Stop))
      }
      foreach($line in $lines){$p.StandardInput.WriteLine($line)}
    }catch{$skipped++}finally{if($zip){$zip.Dispose()}}
  }
  $p.StandardInput.Close()
  $counts=$p.StandardOutput.ReadToEnd()|ConvertFrom-Json
  $p.WaitForExit()
  if($p.ExitCode -ne 0 -or !$counts){throw 'Local check failed'}
  [ordered]@{sheets=[int]$counts.checked;eligible=[int]$counts.accepted;patterns=[int]$counts.distinct;parseErrors=[int]$counts.failed;skippedWorkbooks=$skipped}|ConvertTo-Json -Compress
}finally{$p.StandardInput.Dispose();$p.Dispose()}
