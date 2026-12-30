# 使用临时目录、独立的命名事件和隐藏的宿主窗口，不触碰资源管理器和正在使用的壁纸。
$ErrorActionPreference='Stop'
$id=[guid]::NewGuid().ToString('N')
$dir=Join-Path ([IO.Path]::GetTempPath()) "StarTide-Test-$id"
$src=Join-Path $dir '源码'
$run=Join-Path $dir '星潮初遇-桌面程序'
$log=Join-Path $run 'profile\运行记录.txt'
$bin=Join-Path $run 'Test.exe'
New-Item -ItemType Directory -Path $src,"$run\site","$run\profile" | Out-Null
foreach($f in '编译桌面.ps1','StarTide.ico','PetMotion.cs','PetDiary.cs','PetSurface.cs','DeskPet.cs'){
 Copy-Item -LiteralPath (Join-Path $PSScriptRoot $f) -Destination $src
}
$installed=Join-Path (Split-Path $PSScriptRoot -Parent) '星潮初遇-桌面程序'
Copy-Item -Path "$installed\*.dll" -Destination $run
foreach($f in 'companion.png','companion-126.png','companion-216.png'){
 Copy-Item -LiteralPath "$installed\site\$f" -Destination "$run\site"
}
Set-Content -LiteralPath "$run\site\index.html" -Encoding UTF8 -Value '<script>window.chrome.webview.postMessage("ready")</script>'
Set-Content -LiteralPath "$run\profile\窗边设置.txt" -Encoding Ascii -Value '2,168,0,1,1,300'
$code=Get-Content -LiteralPath "$PSScriptRoot\StarTide.cs" -Raw -Encoding UTF8
$code=$code.Replace('StarTideWall-2a180c64',"StarTide-Test-$id").Replace('Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"StarTideWall"','root,"profile"')
$code=$code.Replace('tray.Visible=true','tray.Visible=false').Replace('notify.Visible=true','notify.Visible=false').Replace('pet.Poll(false,false);','')
$code=$code.Replace('pet.Poll(focus,locked||screenOff);','') # 不在真实桌面显示测试角色
$fake=@'
 static Form host;
 static int delay;
 bool Locate(){
  if(delay>0){delay--;Log(delay>10?"等待期间退出测试":"模拟等待桌面");return false;}
  if(host==null||host.IsDisposed)host=new Form{ShowInTaskbar=false};
  worker=desktop=icons=view=list=host.Handle;raised=false;return true;
 }
 void Simulate(){
  string path=Path.Combine(profile,"故障");
  if(!ready||!File.Exists(path))return;
  string which=File.ReadAllText(path).Trim();File.Delete(path);
  Log("模拟故障 "+which);
  delay=2;
  if(which=="parent")host.Dispose();
  else if(which=="form")Dispose();
  else if(which=="web")web.Dispose();
  else if(which=="layer")view=Z;
  else if(which=="wait"){view=Z;delay=100;}
  else throw new Exception("未知测试场景");
 }
'@
$code=[regex]::Replace($code,'(?ms)^ bool Locate\(\)\{.*?^ \}', $fake)
$code=$code.Replace('void MonitorState(){','void MonitorState(){ Simulate();')
if($code.Contains('StarTideWall') -or $code.Contains('Child(Z,"Progman")') -or !$code.Contains('Simulate();') -or !$code.Contains('worker=desktop=icons=view=list=host.Handle')){throw '未完成测试隔离'}
Set-Content -LiteralPath "$src\StarTide.cs" -Value $code -Encoding UTF8
& "$src\编译桌面.ps1" -OutFile $bin
function Wait-LogCount([string]$pattern,[int]$count){
 $limit=(Get-Date).AddSeconds(15)
 do{
  Start-Sleep -Milliseconds 150
  if((Test-Path -LiteralPath $log) -and @(Select-String -LiteralPath $log -Pattern $pattern -Encoding UTF8).Count -ge $count){return}
 }while(!$proc.HasExited -and (Get-Date) -lt $limit)
 throw "没有等到第 $count 次 $pattern"
}
function Send-TestAction([string]$action){
 $msg=Start-Process -FilePath $bin -ArgumentList "/$action" -WindowStyle Hidden -PassThru
 if(!$msg.WaitForExit(3000)){throw "命令超时 $action"}
}
$proc=Start-Process -FilePath $bin -WorkingDirectory $run -WindowStyle Hidden -PassThru
try{
 $n=1
 Wait-LogCount '网页已就绪' $n
 Wait-LogCount '系统恢复已登记 /restorewall' 1
 foreach($which in 'parent','form','web','layer'){
  $n++
  Set-Content -LiteralPath "$run\profile\故障" -Value $which -Encoding Ascii
  Wait-LogCount '网页已就绪' $n
  Send-TestAction 'inspect'
  Wait-LogCount '联动 模式=2' ($n-1)
  "通过 $which 故障后恢复，并保留只留壁纸模式"
 }
 Send-TestAction 'solo'
 Wait-LogCount '启动独立桌宠' 1
 Wait-LogCount '系统恢复已登记 /restoresolo' 1
 Send-TestAction 'restorewall'
 Start-Sleep -Milliseconds 850
 if(@(Select-String -LiteralPath $log -Pattern '开始运行' -Encoding UTF8).Count -ne $n){throw '迟到的系统恢复覆盖了独立桌宠模式'}
 if(@(Select-String -LiteralPath $log -Pattern '网页已就绪' -Encoding UTF8).Count -ne $n){throw '主动切换桌宠时误拉起壁纸'}
 Send-TestAction 'start'
 Wait-LogCount '网页已就绪' ($n+1)
 Wait-LogCount '系统恢复已登记 /restorewall' 2
 # 从独立桌宠主动打开联动会选择“跟随桌面”。再选“只留壁纸”，检查恢复不会改成联动。
 Send-TestAction 'home'
 # 退出、检查和设置等指令分开排队，等实际设置生效后再读取，避免同一轮先处理检查。
 $limit=(Get-Date).AddSeconds(5)
 while((Get-Content -LiteralPath "$run\profile\窗边设置.txt" -Raw -Encoding UTF8) -notmatch '^2,'){
  if($proc.HasExited -or (Get-Date) -gt $limit){throw '没有切换到只留壁纸'}
  Start-Sleep -Milliseconds 80
 }
 Send-TestAction 'inspect'
 Wait-LogCount '联动 模式=2' $n
 Send-TestAction 'exit'
 if(!$proc.WaitForExit(5000)){throw '主动退出后残留进程'}
 '通过独立桌宠切换和主动退出'
 $proc=Start-Process -FilePath $bin -ArgumentList '/restoresolo' -WorkingDirectory $run -WindowStyle Hidden -PassThru
 Wait-LogCount '启动独立桌宠' 2
 Wait-LogCount '系统恢复启动 .*模式=solo' 1
 Send-TestAction 'exit'
 if(!$proc.WaitForExit(4000)){throw '恢复独立桌宠后无法退出'}
 $proc=Start-Process -FilePath $bin -ArgumentList '/restorewall' -WorkingDirectory $run -WindowStyle Hidden -PassThru
 Wait-LogCount '网页已就绪' ($n+2)
 Wait-LogCount '系统恢复启动 .*模式=start' 1
 Send-TestAction 'inspect'
 Wait-LogCount '联动 模式=2' ($n+1)
 '通过恢复两种运行模式、保留个人设置、忽略迟到恢复请求'
 Set-Content -LiteralPath "$run\profile\故障" -Value 'wait' -Encoding Ascii
 Wait-LogCount '等待期间退出测试' 1
 Send-TestAction 'exit'
 if(!$proc.WaitForExit(4000)){throw '桌面未就绪时无法退出'}
 if(Select-String -LiteralPath $log -Pattern 'System\.\w+Exception:|未将对象引用|无法访问已释放' -Encoding UTF8){throw '检测到未处理的异常'}
 '通过等待时退出及异常检查'
}catch{
 if(Test-Path -LiteralPath $log){Get-Content -LiteralPath $log -Tail 30 -Encoding UTF8}
 throw
}finally{
 if(!$proc.HasExited -and $proc.Path -eq $bin){Stop-Process -InputObject $proc -Force; $null=$proc.WaitForExit(3000)}
 $path=(Resolve-Path -LiteralPath $dir).Path
 if($path -eq [IO.Path]::GetFullPath((Join-Path ([IO.Path]::GetTempPath()) "StarTide-Test-$id"))){
  for($i=0;$i -lt 16 -and (Test-Path -LiteralPath $path);$i++){
   Start-Sleep -Milliseconds 500
   Remove-Item -LiteralPath $path -Recurse -Force -ErrorAction SilentlyContinue
  }
 }
}
