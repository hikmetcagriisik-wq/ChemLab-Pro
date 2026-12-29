#Requires -Version 7.0
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Windows.Forms
$choose=[Windows.Forms.FolderBrowserDialog]::new()
$save=[Windows.Forms.SaveFileDialog]::new()
$inventory=[Windows.Forms.OpenFileDialog]::new()
try{
  $mode=[Windows.Forms.MessageBox]::Show('Yetkili envanterle karşılaştırmak için Evet, yalnız yerel tarama için Hayır seçin.','ChemLab Pro · Arşiv denetimi','YesNoCancel','Question')
  if($mode -eq 'Cancel'){return}
  if($mode -eq 'Yes'){
    $inventory.Title='Özel envanteri seçin. Bu dosya yalnız yerel karşılaştırma aracında kullanılır.'
    $inventory.Filter='Envanter (*.json)|*.json'
    if($inventory.ShowDialog() -ne 'OK'){return}
  }
  $choose.Description='Yalnızca izinli Excel çalışma kitaplarını içeren ana klasörü seçin. Alt klasörler de denetlenir.'
  $choose.UseDescriptionForTitle=$true
  if($choose.ShowDialog() -ne 'OK'){return}
  $save.Filter='Tarama özeti (*.json)|*.json'
  $save.Title='Özeti uygulama dizininin dışında yeni bir dosyaya kaydedin'
  $save.FileName='ChemLab-Arsiv-'+(Get-Date -Format 'yyyyMMdd-HHmmss')+'.json'
  if($save.ShowDialog() -ne 'OK'){return}
  if($mode -eq 'Yes'){
    $null=& (Join-Path $PSScriptRoot 'archive-reconcile.ps1') -Folders @($choose.SelectedPath) -Manifest $inventory.FileName -SummaryOutput $save.FileName
  }else{
    & (Join-Path $PSScriptRoot 'archive-review.ps1') -Folders @($choose.SelectedPath) -OutputFile $save.FileName
  }
  [void][Windows.Forms.MessageBox]::Show('Arşiv bölümünde İçe aktarmadan önce arşivi denetle seçeneğini açın ve özet dosyasını seçin.','ChemLab Pro')
}catch{
  [void][Windows.Forms.MessageBox]::Show('Özet oluşturulamadı. Kaynakları, envanter biçimini ve yeni çıktı yolunu kontrol edin.','ChemLab Pro')
  exit 1
}finally{$choose.Dispose();$save.Dispose();$inventory.Dispose()}
