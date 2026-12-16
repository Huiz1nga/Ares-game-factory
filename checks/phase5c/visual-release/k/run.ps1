param([switch]$Verify,[switch]$Quick)
$ErrorActionPreference='Stop'
$base=(Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../../../..')).Path
$folder=Join-Path $base '.local/visual-release/k'
if ($Verify) {
    $samples=Join-Path $PSScriptRoot 'evidence'
    $trace=Get-Content -Raw -Encoding utf8 -LiteralPath (Join-Path $samples 'trace.json') | ConvertFrom-Json
    foreach ($asset in $trace.images.PSObject.Properties) {
        if ($asset.Name -notmatch '^[a-z0-9-]+\.png$') {throw 'unexpected filename'}
        if ((Get-FileHash -LiteralPath (Join-Path $samples $asset.Name)).Hash -ne $asset.Value.sha256) {throw $asset.Name}
    }
    if ((Get-FileHash -LiteralPath (Join-Path $PSScriptRoot 'title.css')).Hash -ne $trace.css) {throw 'title.css'}
    $count=0
    foreach ($item in $trace.meta.PSObject.Properties) {
        if ($item.Value.label -notmatch '^[a-z0-9-]+$') {throw 'unexpected label'}
        $raw=Join-Path $folder "$($item.Value.label)/report.json"
        if (Test-Path -LiteralPath $raw) {
            if ((Get-FileHash -LiteralPath $raw).Hash -ne $item.Value.sha256) {throw $raw}
            $count++
        }
    }
    Write-Output "Verified $(@($trace.images.PSObject.Properties).Count) screenshots, title.css, $count optional raw reports."
    $trace.checks | ConvertTo-Json
    return
}
$previous=@($env:TEMP,$env:TMP,$env:PW)
$tag='-'+(Get-Date -Format 'yyyyMMdd-HHmmss-fff')
function Invoke-ZaoKReview([string]$Tool,[string[]]$Options) {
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
    Invoke-ZaoKReview 'journey' @("main$tag")
    if ($Quick) {
        $raw=Get-Content -Raw -Encoding utf8 -LiteralPath (Join-Path $folder "main$tag/report.json") | ConvertFrom-Json
        foreach ($check in $raw.checks.PSObject.Properties) {if (!$check.Value) {throw $check.Name}}
        Write-Output "Primary journey verified at main$tag"
        return
    }
    Invoke-ZaoKReview 'return' @("main$tag","revisit$tag")
    Invoke-ZaoKReview 'recipient' @("main$tag","offline$tag")
    Invoke-ZaoKReview 'layout' @("layout$tag")
    Invoke-ZaoKReview 'style' @("layout$tag","main$tag","styled$tag")
    Invoke-ZaoKReview 'title' @("balanced$tag")
    Invoke-ZaoKReview 'archive' @($tag)
} finally {
    $env:TEMP=$previous[0]
    $env:TMP=$previous[1]
    $env:PW=$previous[2]
}
