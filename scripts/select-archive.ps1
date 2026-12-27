#Requires -Version 7.0
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Windows.Forms
$choose=[Windows.Forms.FolderBrowserDialog]::new()
$save=[Windows.Forms.SaveFileDialog]::new()
try{
  $choose.Description='Yalnızca izinli Excel çalışma kitaplarını içeren ana klasörü seçin. Alt klasörler de denetlenir.'
  $choose.UseDescriptionForTitle=$true
  if($choose.ShowDialog() -ne 'OK'){return}
  $save.Filter='Tarama özeti (*.json)|*.json'
  $save.Title='Özeti uygulama dizininin dışında yeni bir dosyaya kaydedin'
  $save.FileName='ChemLab-Arsiv-'+(Get-Date -Format 'yyyyMMdd-HHmmss')+'.json'
  if($save.ShowDialog() -ne 'OK'){return}
  & (Join-Path $PSScriptRoot 'archive-review.ps1') -Folders @($choose.SelectedPath) -OutputFile $save.FileName
  [void][Windows.Forms.MessageBox]::Show('Arşiv bölümünde İçe aktarmadan önce arşivi denetle seçeneğini açın ve özet dosyasını seçin.','ChemLab Pro')
}finally{$choose.Dispose();$save.Dispose()}
