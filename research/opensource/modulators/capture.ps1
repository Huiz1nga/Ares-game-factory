# 全程只开 file URI。临时浏览器资料与中间截图限本批私有输出，不开端口。
$ErrorActionPreference='Stop'
$dir=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../../../.local/modulators'))
$exe='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
node (Join-Path $PSScriptRoot 'build.mjs') --check
if($LASTEXITCODE){throw '先更新 lab.html'}
node (Join-Path $PSScriptRoot 'visual.mjs')
if($LASTEXITCODE){throw '生成校验页失败'}
function Get-ModulatorCapture($page,$size) {
  $uri=([uri](Get-Item -LiteralPath $page).FullName).AbsoluteUri
  $temp=Join-Path $dir "$([guid]::NewGuid().ToString('N')).png"
  $argv=@('--headless=new','--disable-background-networking','--disable-sync','--disable-component-update',
    '--disable-extensions','--disable-gpu','--no-default-browser-check','--no-first-run',
    '--disable-features=msEdgeFirstRunExperience',"--user-data-dir=$dir/profile","--window-size=$size",
    '--force-device-scale-factor=1','--hide-scrollbars',"--screenshot=$temp",$uri)
  $p=Start-Process -FilePath $exe -ArgumentList $argv -WindowStyle Hidden -PassThru
  if(-not $p.WaitForExit(18000)){throw '浏览器未按时退出'}
  for($i=0;$i -lt 60 -and -not (Test-Path -LiteralPath $temp);$i++){Start-Sleep -Milliseconds 100}
  if($p.ExitCode -or -not (Test-Path -LiteralPath $temp)){throw '截图失败'}
  return $temp
}
$temp=Get-ModulatorCapture (Join-Path $dir 'narrow.html') '996,2320'
Add-Type -AssemblyName System.Drawing
$bmp=[Drawing.Bitmap]::FromFile($temp)
try {
  foreach ($y in @(10,1152,2294)) {
    foreach ($x in @(10,342,674)) {
      if($bmp.GetPixel($x,$y).Name -ne 'ff097067'){throw "校验母版未通过 $temp ($x,$y)"}
    }
  }
} finally {$bmp.Dispose()}
Copy-Item -LiteralPath $temp -Destination (Join-Path $PSScriptRoot 'mobile.png')
$desktop=Get-ModulatorCapture (Join-Path $PSScriptRoot 'lab.html') '1280,820'
Copy-Item -LiteralPath $desktop -Destination (Join-Path $PSScriptRoot 'desktop.png')
Write-Output '6 个单页及合集的窄屏交互校验正常。'
