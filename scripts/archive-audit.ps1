# Structural counts only. Never write file names, cell contents, formulas or hashes.
[CmdletBinding()]
param([Parameter(Mandatory)][string[]]$Folders)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$files=@(foreach($folder in $Folders){
  if(!(Test-Path -LiteralPath $folder -PathType Container)){throw 'Source folder unavailable'}
  Get-ChildItem -LiteralPath $folder -Recurse -File -Force -Filter *.xlsx -ErrorAction SilentlyContinue
})
$locks=@($files|Where-Object {$_.Name.StartsWith('~$')}).Count
$files=@($files|Where-Object {!$_.Name.StartsWith('~$')})
$stats=[ordered]@{files=$files.Count;unique=0;copies=0;readable=0;locked=$locks;invalid=0;sheets=0;populated=0;formulaSheets=0;noCachedResults=0;numericSheets=0;noVisibleSheet=0}
$hashes=@{}
$settings=New-Object System.Xml.XmlReaderSettings
$settings.DtdProcessing=[System.Xml.DtdProcessing]::Prohibit
$settings.XmlResolver=$null
$settings.MaxCharactersInDocument=32000000
foreach($file in $files){
  $zip=$null;$before=$null
  try{
    $hash=(Get-FileHash -LiteralPath $file.FullName -Algorithm SHA256).Hash
    if($hashes.ContainsKey($hash)){$stats.copies++;continue}
    $hashes[$hash]=$true
    $stats.unique++
    $zip=[System.IO.Compression.ZipFile]::OpenRead($file.FullName)
    $book=$zip.GetEntry('xl/workbook.xml')
    if(!$book){$stats.invalid++;continue}
    $stream=$book.Open()
    $reader=[System.Xml.XmlReader]::Create($stream,$settings)
    $vis=$false
    try{while($reader.Read()){if($reader.NodeType -eq 'Element' -and $reader.LocalName -eq 'sheet' -and $reader.GetAttribute('state') -notin 'hidden','veryHidden'){$vis=$true}}}finally{$reader.Dispose();$stream.Dispose()}
    if(!$vis){$stats.noVisibleSheet++}
    $before=@{}
    foreach($field in 'sheets','populated','formulaSheets','numericSheets','noCachedResults'){$before[$field]=$stats[$field]}
    $sheets=@($zip.Entries | Where-Object {$_.FullName -match '^xl/worksheets/sheet\d+\.xml$'})
    if(!$sheets.Count){$stats.invalid++;continue}
    foreach($sheet in $sheets){
      $stream=$sheet.Open()
      $reader=[System.Xml.XmlReader]::Create($stream,$settings)
      $hasCells=$false;$hasFormula=$false;$noCache=$false;$number=$false;$formula=$false;$value=$false;$num=$false
      try{
        while($reader.Read()){
          if($reader.NodeType -eq 'Element'){
            if($reader.LocalName -eq 'c'){$formula=$false;$value=$false;$num=$reader.GetAttribute('t') -in $null,'n'}
            if($reader.LocalName -eq 'f'){$formula=$true;$hasFormula=$true}
            if(($reader.LocalName -in 'v','is') -and !$reader.IsEmptyElement){$hasCells=$true;$value=$true;if($num){$number=$true}}
          }elseif($reader.NodeType -eq 'EndElement' -and $reader.LocalName -eq 'c' -and $formula -and !$value){$noCache=$true}
        }
      }finally{$reader.Dispose();$stream.Dispose()}
      $stats.sheets++
      if($hasCells){$stats.populated++}
      if($hasFormula){$stats.formulaSheets++}
      if($number){$stats.numericSheets++}
      if($noCache){$stats.noCachedResults++}
    }
    $stats.readable++
  }catch{
  if($before){foreach($field in $before.Keys){$stats[$field]=$before[$field]}}
  $stats.invalid++
  $k=$_.Exception.GetBaseException().GetType().Name
  if(!$stats.Contains($k)){$stats[$k]=0}
  $stats[$k]++}finally{if($zip){$zip.Dispose()}}
}
$stats|ConvertTo-Json -Compress
