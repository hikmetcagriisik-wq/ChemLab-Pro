'use strict';
// Interactive Windows desktop only. A fixed program creates the dialog.
// User input is never interpolated into a command, environment or file.
const path=require('node:path'),{execFileSync}=require('node:child_process');
const form=String.raw`
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[System.Windows.Forms.Application]::EnableVisualStyles()
$window=New-Object System.Windows.Forms.Form
$window.Text='ChemLab Pro | Windows'
$window.StartPosition='CenterScreen'
$window.Font=New-Object System.Drawing.Font('Segoe UI',10)
$window.ClientSize=New-Object System.Drawing.Size(520,496)
$window.FormBorderStyle='FixedDialog'
$window.MaximizeBox=$false
$window.AutoScaleMode='Dpi'
$window.AutoScaleDimensions=New-Object System.Drawing.SizeF(96,96)
function Add-SessionField($kind,$title,$left,$top,$width,$height){
 $c=New-Object ("System.Windows.Forms."+$kind)
 $c.Text=$title
 $c.SetBounds($left,$top,$width,$height)
 $window.Controls.Add($c)
 return $c
}
$heading=Add-SessionField Label 'OpenAI API oturumu' 24 18 472 38
$heading.Font=New-Object System.Drawing.Font('Segoe UI',16,[System.Drawing.FontStyle]::Bold)
$null=Add-SessionField Label 'ChatGPT planından ayrı ücretlendirilir. Mevcut hesabınızı kullanın. Başlangıçta çağrı yapılmaz. Her görev için onay istenir.' 24 64 472 54
$null=Add-SessionField Label 'Responses model kimliği' 24 126 280 24
$null=Add-SessionField Label 'Çağrı sınırı (1–10000)' 316 126 180 24
$model=Add-SessionField TextBox '' 24 152 276 30
$model.MaxLength=105
$limit=Add-SessionField TextBox '' 316 152 180 30
$limit.MaxLength=5
$null=Add-SessionField Label 'Bu oturuma özel API anahtarı' 24 199 472 24
$key=Add-SessionField TextBox '' 24 226 472 30
$key.UseSystemPasswordChar=$true
$key.MaxLength=515
$null=Add-SessionField Label 'Anahtar dosyaya kaydedilmez. Konsol kapanınca oturum biter. Çağrı adedi bir TL sınırı sağlamaz. Ücret model ve kullanıma bağlıdır.' 24 268 472 62
$agree=Add-SessionField CheckBox 'Bu oturumda ücretli API kullanımına yetkim var ve onaylıyorum.' 24 332 472 48
$errorLabel=Add-SessionField Label '' 24 390 472 34
$errorLabel.ForeColor=[System.Drawing.Color]::DarkRed
$cancel=Add-SessionField Button 'Vazgeç' 188 438 120 38
$cancel.DialogResult='Cancel'
$window.CancelButton=$cancel
$start=Add-SessionField Button 'Oturumu başlat' 320 438 176 38
$start.Enabled=$false
$agree.Add_CheckedChanged({$start.Enabled=$agree.Checked})
$start.Add_Click({
 if(!$agree.Checked -or $model.Text -notmatch '^(gpt-|o[1-9])[\w.:-]{0,100}$' -or $model.Text -match 'sk-' -or $limit.Text -notmatch '^[1-9]\d{0,4}$' -or [int]$limit.Text -gt 10000 -or $key.Text -cnotmatch '^sk-[\w-]{20,512}$'){
  $errorLabel.Text='Model kimliğini, çağrı sınırını ve anahtarı kontrol edin.'
  return
 }
 $window.DialogResult='OK'
})
`;
const interactive=String.raw`
try{
 if($window.ShowDialog() -eq 'OK' -and $agree.Checked){
  [Console]::Out.WriteLine((@{model=$model.Text;limit=[int]$limit.Text;key=$key.Text;consent='OPENAI API'}|ConvertTo-Json -Compress))
 }
}finally{$key.Clear();$window.Dispose()}
`;
const check=String.raw`
if(!$key.UseSystemPasswordChar -or $agree.Checked -or $start.Enabled -or $key.Text -or $model.Text -or $limit.Text -or $window.AcceptButton){throw 'defaults'}
$window.Dispose()
[Console]::Out.WriteLine('OK')
`;
function request(validateOnly=false){
 if(process.platform!=='win32')throw Error('Windows required');
 const bin=path.join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe');
 const data=execFileSync(bin,['-NoProfile','-NonInteractive','-STA','-Command',form+(validateOnly?check:interactive)],
  {stdio:['ignore','pipe','ignore'],encoding:'utf8',windowsHide:true,maxBuffer:8192}).trim();
 if(validateOnly)return data==='OK';
 return data?JSON.parse(data):null;
}
module.exports={request};
