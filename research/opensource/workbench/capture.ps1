# 仅打开本批新建的本地 HTML，不开端口。新建独立 Edge 临时资料，结束后只清除此脚本新建的目录。
$ErrorActionPreference='Stop'
$root=[IO.Path]::GetFullPath($PSScriptRoot)
$exe='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
node (Join-Path $root 'build.mjs') --check
if ($LASTEXITCODE) {throw '先重建 index.html'}
$tag='browser-'+[guid]::NewGuid().ToString('N')
$dir=Join-Path $root $tag
$null=New-Item -ItemType Directory -Path $dir -ErrorAction Stop
function Save-WorkbenchFrame($page,$size,$label,$query="") {
  $uri=([uri](Get-Item -LiteralPath $page).FullName).AbsoluteUri+$query
  $temp=Join-Path $dir "$label.png"
  $argv=@('--headless=new','--disable-background-networking','--disable-sync','--disable-component-update',
    '--disable-extensions','--disable-gpu','--no-default-browser-check','--no-first-run',
    '--disable-features=msEdgeFirstRunExperience',"--user-data-dir=$dir/profile","--window-size=$size",
    '--force-device-scale-factor=1','--hide-scrollbars','--virtual-time-budget=4000',"--screenshot=$temp",$uri)
  $p=Start-Process -FilePath $exe -ArgumentList $argv -WindowStyle Hidden -PassThru
  if(-not $p.WaitForExit(20000)){throw '浏览器未按时退出'}
  for($i=0;$i -lt 60 -and -not (Test-Path -LiteralPath $temp);$i++){Start-Sleep -Milliseconds 100}
  if($p.ExitCode -or -not (Test-Path -LiteralPath $temp)){throw '截图失败'}
  Copy-Item -LiteralPath $temp -Destination (Join-Path $root "$label.png")
}
try {
  node (Join-Path $root 'legacy.mjs') $tag
  if($LASTEXITCODE){throw '生成旧页验证失败'}
  Save-WorkbenchFrame (Join-Path $dir 'legacy.html') '1080,1280' 'outcomes'
  Add-Type -AssemblyName System.Drawing
  function Test-WorkbenchBadge($label,$x,$y){
    $bmp=[Drawing.Bitmap]::FromFile((Join-Path $root "$label.png"))
    try {if($bmp.GetPixel($x,$y).Name -ne 'ff147256'){throw "未通过，见 $label.png ($x,$y)"}} finally {$bmp.Dispose()}
  }
  Test-WorkbenchBadge 'outcomes' 6 6
  Write-Output '通过 11 页原始实验复核'
  Save-WorkbenchFrame (Join-Path $root 'index.html') '1290,1010' 'desktop'
  Save-WorkbenchFrame (Join-Path $root 'index.html') '1150,1010' 'priority' '?engine=construct&pattern=pulse'
  node (Join-Path $root 'visual.mjs') $tag
  if($LASTEXITCODE){throw '生成窄屏检查失败'}
  Save-WorkbenchFrame (Join-Path $dir 'mobile.html') '1104,1234' 'mobile'
  foreach($x in @(5,331,697)){Test-WorkbenchBadge 'mobile' $x 6}
  Write-Output '三种宽度检查通过'
  # 两个真实 file:// 目标页单独渲染，路径与节点测试中的入口相同，不读浏览器配置。
  Save-WorkbenchFrame (Join-Path $root '../modulators/play/leap.html') '1140,900' 'landing-jump'
  Save-WorkbenchFrame (Join-Path $root '../horizons/lab.html') '1140,900' 'landing-horizons'
} finally {
  $resolved=(Resolve-Path -LiteralPath $dir).Path
  if(([IO.Path]::GetDirectoryName($resolved) -eq $root) -and ([IO.Path]::GetFileName($resolved) -eq $tag) -and $tag -match '^browser-[a-f0-9]{32}$'){
    for($j=0;$j -lt 6;$j++){
      Start-Sleep -Milliseconds 700
      if(Get-ChildItem -LiteralPath $resolved -Recurse -Attributes ReparsePoint){throw '临时资料含重解析点，停止清理'}
      try{Remove-Item -LiteralPath $resolved -Recurse -ErrorAction Stop;break}
      catch{if($j -eq 5){throw}}
    }
  }
}