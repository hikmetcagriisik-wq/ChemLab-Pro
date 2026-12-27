#Requires -Version 7.0
[CmdletBinding()]
param(
  [Parameter(Mandatory)][string[]]$Folders,
  [Parameter(Mandatory)][string]$OutputFile,
  [ValidateRange(1,10000000)][int]$Target=413
)
$ErrorActionPreference='Stop'
try {
  $file=[IO.Path]::GetFullPath($OutputFile,(Get-Location).Path)
  $repo=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))+[IO.Path]::DirectorySeparatorChar
  if($file.StartsWith($repo,[StringComparison]::OrdinalIgnoreCase) -or [IO.Path]::GetExtension($file) -ne '.json'){throw 'Output'}
  if(Test-Path -LiteralPath $file){throw 'Output'}
  $structure= & (Join-Path $PSScriptRoot 'archive-audit.ps1') -Folders $Folders |ConvertFrom-Json
  $coverage= & (Join-Path $PSScriptRoot 'archive-coverage.ps1') -Folders $Folders |ConvertFrom-Json
  if(!$structure -or !$coverage -or $structure.files -ne $coverage.files){throw 'Invalid'}
  $report=[ordered]@{format='chemlab.archive-review.1';checkedAt=(Get-Date).ToString('o');target=$Target
    structure=($structure|Select-Object files,unique,copies,readable,locked,invalid)
    coverage=$coverage}
  $json=ConvertTo-Json -InputObject $report -Depth 8 -Compress
  $validator=Join-Path $PSScriptRoot '../public/archive-health.js'
  $json | & node -e 'const data=require("fs").readFileSync(0,"utf8").replace(/^\uFEFF/,"");try{require(process.argv[1]).audit(JSON.parse(data))}catch{process.exitCode=1}' $validator
  if($LASTEXITCODE -ne 0){throw 'Invalid'}
  $stream=[IO.File]::Open($file,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write,[IO.FileShare]::None)
  try{$data=[Text.UTF8Encoding]::new($false).GetBytes($json);$stream.Write($data,0,$data.Length)}finally{$stream.Dispose()}
  Write-Output 'Yerel tarama özeti hazır. Dosyayı ChemLab Pro reçete arşivinde açın.'
}catch{
  if($_.Exception.Message -eq 'Output'){throw 'Uygulama klasörünün dışında, kullanılmamış bir JSON çıktı yolu seçin.'}
  throw 'Yerel tarama doğrulanamadı. Kaynak klasörlere erişimi ve Node.js kurulumunu kontrol edin.'
}
