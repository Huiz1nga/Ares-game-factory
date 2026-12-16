# 仅打开本批新建的本地 HTML，不开端口。新建独立 Edge 临时资料，结束后只清除此脚本新建的目录。
$ErrorActionPreference='Stop'
$root=[IO.Path]::GetFullPath($PSScriptRoot)
$exe='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
node (Join-Path $root 'build.mjs') --check
if ($LASTEXITCODE) {throw '先重建 lab.html'}
$tag='browser-'+[guid]::NewGuid().ToString('N')
$dir=Join-Path $root $tag
$null=New-Item -ItemType Directory -Path $dir -ErrorAction Stop
function Save-TideStationFrame($page,$size,$label) {
  $uri=([uri](Get-Item -LiteralPath $page).FullName).AbsoluteUri
  $temp=Join-Path $dir "$label.png"
  $argv=@('--headless=new','--disable-background-networking','--disable-sync','--disable-component-update',
    '--disable-extensions','--disable-gpu','--no-default-browser-check','--no-first-run',
    '--disable-features=msEdgeFirstRunExperience',"--user-data-dir=$dir/profile","--window-size=$size",
    '--force-device-scale-factor=1','--hide-scrollbars',"--screenshot=$temp",$uri)
  $p=Start-Process -FilePath $exe -ArgumentList $argv -WindowStyle Hidden -PassThru
  if(-not $p.WaitForExit(20000)){throw '浏览器未按时退出'}
  for($i=0;$i -lt 60 -and -not (Test-Path -LiteralPath $temp);$i++){Start-Sleep -Milliseconds 100}
  if($p.ExitCode -or -not (Test-Path -LiteralPath $temp)){throw '截图失败'}
  Copy-Item -LiteralPath $temp -Destination (Join-Path $root "$label.png")
}
try {
  node (Join-Path $root 'visual.mjs') $tag
  if($LASTEXITCODE){throw '生成检查页失败'}
  Save-TideStationFrame (Join-Path $root 'lab.html') '1180,900' 'desktop'
  Save-TideStationFrame (Join-Path $dir 'narrow.html') '996,2660' 'mobile'
  Add-Type -AssemblyName System.Drawing
  $bmp=[Drawing.Bitmap]::FromFile((Join-Path $root 'mobile.png'))
  try {
    foreach ($y in @(9,1339)) {
      foreach ($x in @(9,341,673)) {
        if($bmp.GetPixel($x,$y).Name -ne 'ff147256'){throw "交互检查未通过，见 mobile.png ($x,$y)"}
      }
    }
  } finally {$bmp.Dispose()}
  Write-Output '6 个窄屏交互检查完成'
} finally {
  $resolved=(Resolve-Path -LiteralPath $dir).Path
  if(([IO.Path]::GetDirectoryName($resolved) -eq $root) -and ([IO.Path]::GetFileName($resolved) -eq $tag) -and $tag -match '^browser-[a-f0-9]{32}$'){
    Start-Sleep -Milliseconds 350
    Remove-Item -LiteralPath $resolved -Recurse -Force
  }
}