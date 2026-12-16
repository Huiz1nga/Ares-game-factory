$ErrorActionPreference='Stop'
$root=Resolve-Path -LiteralPath 'output/交付/第20轮'
$source=Join-Path $root '挑玩法与接力'
$target=Join-Path $root '造场-挑玩法与接力.zip'
$receipt=Get-Content -LiteralPath '.local/p20/plus/install-release.json' -Raw | ConvertFrom-Json
$check=Join-Path $PWD '.local/p20/unpacked-plus'
if($receipt.rows.Count -ne 10){throw 'Unexpected file count'}
foreach ($item in $receipt.rows) {
  if ([IO.Path]::GetFileName($item.name) -cne $item.name) {throw 'Unexpected child name'}
  $path=Join-Path $source $item.name
  if((Get-FileHash -Algorithm SHA256 -LiteralPath $path).Hash -ne $item.sha256){throw $item.name}
}
if(-not (Test-Path -LiteralPath $target)){
  $pending=Join-Path (Resolve-Path '.local/p20/plus') ([guid]::NewGuid().ToString('n')+'.zip')
  $a=[IO.Compression.ZipFile]::Open($pending,[IO.Compression.ZipArchiveMode]::Create)
  try{
    foreach($item in $receipt.rows){
      $e=[IO.Compression.ZipFileExtensions]::CreateEntryFromFile($a,(Join-Path $source $item.name),('挑玩法与接力/'+$item.name),[IO.Compression.CompressionLevel]::Optimal)
    }
  }finally{$a.Dispose()}
  [IO.File]::Copy($pending,$target,$false)
}
$z=[IO.Compression.ZipFile]::OpenRead($target)
try{
  if($z.Entries.Count -ne $receipt.rows.Count){throw 'Entry count mismatch'}
  foreach ($item in $receipt.rows) {
    $e=$z.GetEntry('挑玩法与接力/'+$item.name)
    if($null -eq $e -or $e.Length -ne $item.bytes){throw $item.name}
    $s=$e.Open()
    try{
      if([Convert]::ToHexString([Security.Cryptography.SHA256]::HashData($s)) -ne $item.sha256){throw $item.name}
    }finally{$s.Dispose()}
  }
}finally{$z.Dispose()}
if(-not (Test-Path -LiteralPath $check)){
  [IO.Compression.ZipFile]::ExtractToDirectory($target,$check)
}
foreach($item in $receipt.rows){
  $p=Join-Path (Join-Path $check '挑玩法与接力') $item.name
  if((Get-FileHash -Algorithm SHA256 -LiteralPath $p).Hash -ne $item.sha256){throw $item.name}
}
Write-Output ([ordered]@{archive=[IO.Path]::GetFileName($target);bytes=(Get-Item -LiteralPath $target).Length;sha256=(Get-FileHash -Algorithm SHA256 -LiteralPath $target).Hash.ToLowerInvariant();files=$receipt.rows.Count;extractMatch=$true}|ConvertTo-Json)
