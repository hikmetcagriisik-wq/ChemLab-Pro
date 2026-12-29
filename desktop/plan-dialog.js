'use strict';
// Inputs arrive on stdin, never inside the PowerShell program.
const path=require('node:path'),{execFileSync}=require('node:child_process');
const form=String.raw`
$ErrorActionPreference='Stop'
[Console]::InputEncoding=[Text.UTF8Encoding]::new($false)
[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)
$data=[Console]::In.ReadToEnd() | ConvertFrom-Json
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[Windows.Forms.Application]::EnableVisualStyles()
$window=New-Object Windows.Forms.Form
$window.Text='ChemLab Pro | Kişisel ChatGPT planı'
$window.Font=New-Object Drawing.Font('Segoe UI',10)
$window.ClientSize=New-Object Drawing.Size(560,355)
$window.StartPosition='CenterScreen'
$window.FormBorderStyle='FixedDialog'
$window.MaximizeBox=$false
function New-PlanField($type,$x,$y,$width,$height,$text){
 $c=New-Object ("Windows.Forms."+$type)
 $c.SetBounds($x,$y,$width,$height)
 $c.Text=$text
 $window.Controls.Add($c)
 return $c
}
$next=New-PlanField 'Button' 220 292 314 42 'Continue with ChatGPT'
$next.Enabled=$false
$cancel=New-PlanField 'Button' 24 292 160 42 'Vazgeç'
$cancel.DialogResult='Cancel'
$window.CancelButton=$cancel
if($data.select){
 $null=New-PlanField 'Label' 24 20 508 60 'Plan izni alındı. Hesabınızda listelenen modeli seçin. Tüm uzmanlar aynı modeli kullanır. Her görev için ayrıca onay istenir.'
 $model=New-PlanField 'ComboBox' 24 88 508 36 ''
 $model.DropDownStyle='DropDownList'
 foreach($m in $data.models){[void]$model.Items.Add([string]$m)}
 $model.SelectedIndex=-1
 $null=New-PlanField 'Label' 24 138 508 32 'Bu oturumda izin verilen toplam model çağrısı (1–10000)'
 $count=New-PlanField 'TextBox' 24 174 154 32 ''
 $count.MaxLength=5
 $null=New-PlanField 'Label' 24 221 508 66 'Çağrı adedi kredi veya TL sınırı değildir. Kalan plan kotası ve gerçek tüketim bilinmiyor. Ücretli API yolu açılmaz.'
 $next.Text='Seçilen modelle stüdyoyu aç'
 $update={ $next.Enabled=($model.SelectedIndex -ge 0 -and $count.Text -cmatch '^[1-9][0-9]{0,4}$' -and [int]$count.Text -le 10000) }
 $model.Add_SelectedIndexChanged($update)
 $count.Add_TextChanged($update)
}else{
 $null=New-PlanField 'Label' 24 20 512 80 'Yalnız kendi yönettiğiniz cihaz ve kendi çalışmalarınız için kullanın. Giriş ve plan izni ayrı doğrulanır. Uygunluğunuzdan emin değilseniz Vazgeç ile çıkıp Baslat.cmd kullanın.'
 $personal=New-PlanField 'CheckBox' 24 106 510 58 'Bu istemcide kişisel kullanım için yetkim var. Hesabımı başka kişilerin istekleri için kullanmıyorum.'
 $credits=New-PlanField 'CheckBox' 24 168 510 55 'Plan dışı kredi tüketiminin ve otomatik yüklemenin kapalı olduğunu kendi hesabımda doğruladım.'
 $null=New-PlanField 'Label' 24 228 510 56 'ChemLab bu ayarları okuyamaz ve sıfır maliyet garantisi vermez. Devam ederseniz resmî OpenAI giriş ekranı açılır.'
 $update={ $next.Enabled=($personal.Checked -and $credits.Checked) }
 $personal.Add_CheckedChanged($update)
 $credits.Add_CheckedChanged($update)
}
$next.Add_Click({if($next.Enabled){$window.DialogResult='OK'}})
try{
 if($data.check){
  if($next.Enabled -or $window.AcceptButton){throw 'defaults'}
  if($data.select){
   if($model.SelectedIndex -ne -1 -or $count.Text){throw 'defaults'}
   $model.SelectedIndex=0;$count.Text='10001';if($next.Enabled){throw 'limit'}
   $count.Text='12'
  }else{
   if($credits.Checked -or $personal.Checked){throw 'defaults'}
   $personal.Checked=$true;if($next.Enabled){throw 'partial'}
   $credits.Checked=$true
  }
  if(!$next.Enabled){throw 'approval'}
  [Console]::WriteLine('true')
 }elseif($window.ShowDialog() -eq 'OK' -and $next.Enabled){
  if($data.select){[Console]::WriteLine((@{index=$model.SelectedIndex;limit=[int]$count.Text}|ConvertTo-Json -Compress))}
  else{[Console]::WriteLine('true')}
 }
}finally{$window.Dispose()}
`;
function ask(models=null,check=false){
 if(process.platform!=='win32')throw Error('Windows required');
 const bin=path.join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe');
 const text=execFileSync(bin,['-NoProfile','-NonInteractive','-STA','-Command',form],{
  encoding:'utf8',windowsHide:true,stdio:['pipe','pipe','ignore'],maxBuffer:8192,
  input:JSON.stringify({select:models!==null,models,check})}).trim();
 return text?JSON.parse(text):null;
}
module.exports={ask};
