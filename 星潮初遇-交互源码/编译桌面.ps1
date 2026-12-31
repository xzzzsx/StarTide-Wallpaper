param([string]$OutFile = '', [switch]$RebuildPet)
$ErrorActionPreference='Stop'
$here=$PSScriptRoot
$run=Join-Path (Split-Path $here -Parent) '星潮初遇-桌面程序'
$fw=Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319'
$refs=@('System.dll','System.Drawing.dll','Accessibility.dll','System.Windows.Forms.dll','System.Core.dll','System.Web.Extensions.dll',"$fw\WPF\UIAutomationClient.dll","$fw\WPF\UIAutomationTypes.dll","$fw\WPF\WindowsBase.dll","$run\Microsoft.Web.WebView2.Core.dll","$run\Microsoft.Web.WebView2.WinForms.dll") | ForEach-Object {"/reference:$_"}
if(!$OutFile){$OutFile=Join-Path $run 'StarTide.exe'}
if($RebuildPet -or !(Test-Path -LiteralPath "$run\site\companion.png") -or !(Test-Path -LiteralPath "$run\site\companion-216.png") -or !(Test-Path -LiteralPath "$run\site\companion-126.png")){ & "$here\桌宠图集.ps1" }
$source=@('StarTide.cs','PetMotion.cs','PetDiary.cs','PetSurface.cs','DeskPet.cs') | ForEach-Object {Join-Path $here $_}
& "$fw\csc.exe" /nologo /target:winexe /platform:x64 /optimize+ /codepage:65001 "/win32icon:$here\StarTide.ico" "/out:$OutFile" $refs $source
if($LASTEXITCODE -ne 0){throw '编译桌面程序未成功'}
