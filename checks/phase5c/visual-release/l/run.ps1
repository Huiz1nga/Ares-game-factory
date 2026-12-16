param([switch]$Verify,[switch]$Quick)
$ErrorActionPreference='Stop'
$base=(Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../../../..')).Path
$folder=Join-Path $base '.local/visual-release/l'
if ($Verify) {
    $samples=Join-Path $PSScriptRoot 'evidence'
    $trace=Get-Content -Raw -Encoding utf8 -LiteralPath (Join-Path $samples 'trace.json') | ConvertFrom-Json
    foreach ($asset in $trace.images.PSObject.Properties) {
        if ($asset.Name -notmatch '^[a-z0-9-]+\.png$') {throw 'unexpected filename'}
        if ((Get-FileHash -LiteralPath (Join-Path $samples $asset.Name)).Hash -ne $asset.Value.sha256) {throw $asset.Name}
    }
    if ((Get-FileHash -LiteralPath (Join-Path $base 'studio/forge/forge.css')).Hash -ne $trace.css) { Write-Warning 'Production CSS changed since this capture. Rerun the live suite.' }
    $count=0
    foreach ($item in $trace.meta.PSObject.Properties) {
        if ($item.Value.label -notmatch '^[a-z0-9-]+$') {throw 'unexpected label'}
        $raw=Join-Path $folder "$($item.Value.label)/report.json"
        if (Test-Path -LiteralPath $raw) {
            if ((Get-FileHash -LiteralPath $raw).Hash -ne $item.Value.sha256) {throw $raw}
            $count++
        }
    }
    Write-Output "Verified $(@($trace.images.PSObject.Properties).Count) screenshots, $count optional raw reports."
    $trace.metrics | ConvertTo-Json -Depth 4 -Compress
    return
}
$previous=@($env:TEMP,$env:TMP,$env:PW)
$tag='-'+(Get-Date -Format 'yyyyMMdd-HHmmss-fff')
function Invoke-ZaoLReview([string]$Tool,[string[]]$Options) {
    & node (Join-Path $PSScriptRoot "$Tool.mjs") @Options
    if ($LASTEXITCODE -ne 0) {throw "$Tool failed, see $folder"}
}
try {
    if (-not $env:PW) {
        $installed=Join-Path $env:USERPROFILE '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'
        if (Test-Path -LiteralPath $installed) {$env:PW=$installed}
    }
    $env:TEMP=Join-Path $folder "tmp$tag"
    $env:TMP=$env:TEMP
    New-Item -ItemType Directory -Path $env:TEMP | Out-Null
    Invoke-ZaoLReview 'probe' @("final$tag")
    $raw=Get-Content -Raw -Encoding utf8 -LiteralPath (Join-Path $folder "final$tag/report.json") | ConvertFrom-Json
    foreach ($sample in $raw.sizes) {if ($sample.problems.Count) {throw $sample.key}}
    if ($raw.steps.long.layout.title.lines -ne 1) {throw 'Title wrapping'}
    if ($Quick) {
        Write-Output "Initial geometry verified at final$tag"
        return
    }
    Invoke-ZaoLReview 'steps' @("portrait$tag",'phone')
    Invoke-ZaoLReview 'steps' @("landscape$tag",'wide')
    Invoke-ZaoLReview 'steps' @("desktop$tag",'large')
    Invoke-ZaoLReview 'catalog' @("catalog$tag")
    foreach ($kind in 'share','answers','player') {Invoke-ZaoLReview 'modes' @("$kind$tag",$kind)}
    Invoke-ZaoLReview 'archive' @($tag)
} finally {
    $env:TEMP=$previous[0]
    $env:TMP=$previous[1]
    $env:PW=$previous[2]
}
