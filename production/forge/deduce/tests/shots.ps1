# PowerShell 7. An isolated Edge profile, local HTML and no listening port.
$ErrorActionPreference='Stop'
$dir=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../../../../.local/forge-deduce'))
$evidence=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../evidence'))
$exe='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
if(-not (Test-Path -LiteralPath $exe)){ throw '本机未找到 Edge，请用本地浏览器打开 play.html 复核。' }
function Save-DeduceScreen {
  param([string]$Name, [int]$Width, [int]$Height, [string[]]$Setup)
  $script=Join-Path $PSScriptRoot $Setup[0]
  $more=@($Setup | Select-Object -Skip 1)
  node $script @more
  if ($LASTEXITCODE -ne 0) { throw "页面准备失败 $Name" }
  $uri=([uri](Get-Item -LiteralPath (Join-Path $dir capture.html)).FullName).AbsoluteUri
  $temp=Join-Path $dir "$Name-$([guid]::NewGuid().ToString('N')).png"
  $argv=@('--headless=new','--disable-background-networking','--disable-sync',
    '--disable-component-update','--disable-extensions','--disable-gpu','--no-default-browser-check',
    '--no-first-run','--disable-features=msEdgeFirstRunExperience',
    "--user-data-dir=$dir/profile","--window-size=$Width,$Height",'--force-device-scale-factor=1',
    '--hide-scrollbars',"--screenshot=$temp",$uri)
  $p=Start-Process -FilePath $exe -ArgumentList $argv -WindowStyle Hidden -PassThru
  if(-not $p.WaitForExit(18000)){throw '隔离浏览器未正常返回'}
  for($i=0;$i -lt 60 -and -not (Test-Path -LiteralPath $temp);$i++){Start-Sleep -Milliseconds 100}
  $destination=Join-Path $evidence "$Name.png"
  Copy-Item -LiteralPath $temp -Destination $destination
  Get-Item -LiteralPath $destination | Select-Object Name,Length
}
node (Join-Path $PSScriptRoot 'build.mjs') --check
if($LASTEXITCODE -ne 0){throw '请先更新 play.html'}
Save-DeduceScreen -Name 'desktop' -Width 1024 -Height 800 -Setup @('browser.mjs','desktop')
Save-DeduceScreen -Name 'narrow' -Width 640 -Height 920 -Setup @('browser.mjs')
Save-DeduceScreen -Name 'scenes' -Width 1280 -Height 720 -Setup @('visual.mjs','2','640','0,1,2,3')
Save-DeduceScreen -Name 'progress' -Width 640 -Height 360 -Setup @('visual.mjs','2','320','4,5,6,7','hud')
Save-DeduceScreen -Name 'clock' -Width 960 -Height 180 -Setup @('visual.mjs','3','320','8,9,10')
