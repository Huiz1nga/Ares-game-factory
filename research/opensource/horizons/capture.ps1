# 仅本地文件。独立 Edge 临时配置，不开启调试端口。
$ErrorActionPreference='Stop'
$dir=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../../../.local/horizons'))
$exe='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
node (Join-Path $PSScriptRoot 'build.mjs') --check
if($LASTEXITCODE){throw '先更新 lab.html'}
node (Join-Path $PSScriptRoot 'visual.mjs')
if($LASTEXITCODE){throw '生成校验页失败'}
$uri=([uri](Get-Item -LiteralPath (Join-Path $dir 'narrow.html')).FullName).AbsoluteUri
$temp=Join-Path $dir "$([guid]::NewGuid().ToString('N')).png"
$argv=@('--headless=new','--disable-background-networking','--disable-sync','--disable-component-update',
    '--disable-extensions','--disable-gpu','--no-default-browser-check','--no-first-run',
    '--disable-features=msEdgeFirstRunExperience',"--user-data-dir=$dir/profile",'--window-size=1020,2044',
    '--force-device-scale-factor=1','--hide-scrollbars',"--screenshot=$temp",$uri)
$p=Start-Process -FilePath $exe -ArgumentList $argv -WindowStyle Hidden -PassThru
if(-not $p.WaitForExit(18000)){throw '浏览器未按时退出'}
for($i=0;$i -lt 60 -and -not (Test-Path -LiteralPath $temp);$i++){Start-Sleep -Milliseconds 100}
Add-Type -AssemblyName System.Drawing
$bmp=[Drawing.Bitmap]::FromFile($temp)
try {
  foreach ($y in @(10,1032)) {
    foreach ($x in @(10,350,690)) {
      if($bmp.GetPixel($x,$y).Name -ne 'ff097067'){throw "校验母版未通过 $temp"}
    }
  }
} finally {$bmp.Dispose()}
Copy-Item -LiteralPath $temp -Destination (Join-Path $PSScriptRoot 'experiments.png')
Write-Output '6/6 个窄屏交互校验标记正常。'
