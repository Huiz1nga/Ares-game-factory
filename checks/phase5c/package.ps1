param([Parameter(Mandatory)][ValidatePattern('^\d+[a-z]?$')][string]$Edition)
$ErrorActionPreference="Stop"
$project=[System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../..'))
$release=Join-Path $project '.local/releases'
if ($env:ZC_RELEASE_DIR) { $release=[System.IO.Path]::GetFullPath($env:ZC_RELEASE_DIR,$project) }
$name="造场-离线创作套件"
$source=Join-Path $release $name
$target=Join-Path $release "$name-第$Edition`轮.zip"
$folder=Join-Path $project ".local/weave/archives/$Edition"
if ((Test-Path -LiteralPath $target) -or (Test-Path -LiteralPath $folder)) { throw "这个版本已有存档，请使用新的版本名。" }
$manifest=Join-Path $source 'SHA256SUMS.txt'
if (!(Test-Path -LiteralPath $manifest)) { throw "请先生成并校验套件。" }
[void][System.IO.Directory]::CreateDirectory($folder)
Copy-Item -LiteralPath (Join-Path $release '造场-离线工作台.html') -Destination (Join-Path $release "造场-离线工作台-第$Edition`轮.html")
[System.IO.Compression.ZipFile]::CreateFromDirectory($source,$target,[System.IO.Compression.CompressionLevel]::Fastest,$true,[System.Text.Encoding]::UTF8)
[System.IO.Compression.ZipFile]::ExtractToDirectory($target,$folder,[System.Text.Encoding]::UTF8)
$unpacked = Join-Path $folder $name
$paths = [System.IO.Directory]::GetFiles($source,'*',[System.IO.SearchOption]::AllDirectories)
foreach ($path in $paths) {
  $destination=Join-Path $unpacked ([System.IO.Path]::GetRelativePath($source,$path))
  if ((Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash -ne (Get-FileHash -LiteralPath $destination -Algorithm SHA256).Hash) {throw "文件校验有差异。$destination"}
}
if ($paths.Count -ne [System.IO.Directory]::GetFiles($unpacked,'*',[System.IO.SearchOption]::AllDirectories).Count) {throw "文件数不一致"}
[ordered]@{archive=(Split-Path $target -Leaf);files=$paths.Count;sha256=(Get-FileHash -LiteralPath $target -Algorithm SHA256).Hash.ToLowerInvariant();bytes=(Get-Item -LiteralPath $target).Length;extractMatch=$true} | ConvertTo-Json | Tee-Object -FilePath (Join-Path $folder 'receipt.json')
