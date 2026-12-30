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
function Convert-Worksheet($entry,$strings,[switch]$Typed){
  $xml=Read-WorkbookPart $entry
  # Inventory checks may cover larger report sheets without widening the recipe parser.
  $maxColumns=if($Typed){512}else{128}
  $maxRows=if($Typed){2000}else{120}
  $result=[Collections.Generic.List[object]]::new()
  $hasFormula=$false
  $formulaCells=[Collections.Generic.List[object]]::new()
  if(!$Typed){
    if($xml.DocumentElement.LocalName -ne 'worksheet' -or $xml.GetElementsByTagName('sheetData').Count -ne 1){throw 'Invalid sheet'}
    foreach($col in $xml.GetElementsByTagName('col')){if($col.hidden -in 'true','1'){throw 'Hidden data'}}
  }
  $previous=0
  foreach($row in $xml.GetElementsByTagName('row')){
    if(!$Typed){
      if($row.r -notmatch '^[1-9][0-9]*$' -or [int]$row.r -le $previous -or [int]$row.r -gt 1048576){throw 'Invalid row'}
      $previous=[int]$row.r
      $column=0
    }
    $values=[object[]]::new($maxColumns)
    $last=0
    foreach($c in $row.GetElementsByTagName('c')){
      if(!$Typed){
        if($c.r -notmatch '^([A-Z]{1,3})([1-9][0-9]*)$' -or [int]$Matches[2] -ne $previous){throw 'Invalid reference'}
        $next=0
        foreach($ch in $Matches[1].ToCharArray()){$next=$next*26+[int]$ch-64}
        if($next -le $column -or $c.GetElementsByTagName('v').Count -gt 1 -or $c.GetElementsByTagName('f').Count -gt 1){throw 'Invalid cell'}
        $column=$next
        if($row.hidden -in 'true','1' -and ($c.is -or $c.GetElementsByTagName('v').Count -or $c.GetElementsByTagName('f').Count)){throw 'Hidden data'}
      }
      if($c.GetElementsByTagName('f').Count){
        $hasFormula=$true
        if(!$Typed -and $c.GetElementsByTagName('f')[0].GetAttribute('t') -in 'array','dataTable'){throw 'Unsupported formula'}
        if(!$c.GetElementsByTagName('v').Count -or [string]::IsNullOrWhiteSpace([string]$c.v)){throw 'Uncached formula'}
      }
      if($c.t -eq 'e'){throw 'Cell error'}
      if(!$c.v -and !$c.is){continue}
      if($c.r -notmatch '^([A-Z]{1,3})[0-9]+$'){throw 'Invalid reference'}
      $num=0
      foreach($ch in $Matches[1].ToCharArray()){$num=$num*26+[int]$ch-64}
      if($num -lt 1 -or $num -gt $maxColumns){throw 'Unsupported column'}
      $v=[string]$c.v
      if($c.t -eq 's'){
        if($v -notmatch '^\d+$' -or [int]$v -ge $strings.Count){throw 'Invalid string index'}
        $v=$strings[[int]$v].InnerText
      }elseif($c.t -eq 'inlineStr'){$v=$c.is.InnerText}
      if($c.GetElementsByTagName('f').Count){$formulaCells.Add(@($result.Count,($num-1)))}
      if(!$Typed -and $null -ne $values[$num-1]){throw 'Duplicate cell'}
      if(!$Typed -and $c.t -in 'b','d'){$v='[tip]'}
      if(!$Typed -and $c.t -and $c.t -notin 'n','str','s','inlineStr','b','d'){throw 'Unsupported cell type'}
      if($Typed){
        if($v -eq ''){continue}
        if($c.t -in 's','inlineStr','str'){
          $v='t'+[Convert]::ToHexString([Text.Encoding]::UTF8.GetBytes($v.Normalize())).ToLowerInvariant()
        }elseif(!$c.t -or $c.t -eq 'n'){
          $value=[double]::Parse($v,[Globalization.NumberStyles]::Float,[Globalization.CultureInfo]::InvariantCulture)
          if(![double]::IsFinite($value)){throw 'Invalid value'}
          $bytes=[BitConverter]::GetBytes($value)
          if([BitConverter]::IsLittleEndian){[Array]::Reverse($bytes)}
          $v='n'+[Convert]::ToHexString($bytes).ToLowerInvariant()
        }else{throw 'Unsupported cell type'}
        if($null -ne $values[$num-1]){throw 'Duplicate cell'}
      }
      $values[$num-1]=$v
      $last=[math]::Max($last,$num)
    }
    if($last){$result.Add($values[0..($last-1)])}
    if($result.Count -gt $maxRows){throw 'Long sheet'}
  }
  return @{rows=$result.ToArray();cachedFormula=$hasFormula;formulaCells=$formulaCells.ToArray()}
}
