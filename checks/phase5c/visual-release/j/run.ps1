param([switch]$Verify,[switch]$Origin)
$ErrorActionPreference='Stop'
$base=(Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../../../..')).Path
$folder=Join-Path $base '.local/visual-release/j'
if ($Verify) {
    $samples=Join-Path $PSScriptRoot 'evidence'
    $trace=Get-Content -Raw -Encoding utf8 -LiteralPath (Join-Path $samples 'trace.json') | ConvertFrom-Json
    foreach ($asset in $trace.assets.PSObject.Properties) {
        if ($asset.Name -notmatch '^[a-z0-9-]+\.(png|json)$') {throw 'unexpected filename'}
        if ((Get-FileHash -LiteralPath (Join-Path $samples $asset.Name)).Hash -ne $asset.Value.sha256) {throw $asset.Name}
    }
    $count=0
    foreach ($item in $trace.runs.PSObject.Properties) {
        if ($item.Value.label -notmatch '^[a-z0-9-]+$') {throw 'unexpected label'}
        $raw=Join-Path $folder "$($item.Value.label)/report.json"
        if (Test-Path -LiteralPath $raw) {
            if ((Get-FileHash -LiteralPath $raw).Hash -ne $item.Value.reportHash) {throw $raw}
            $count++
        }
    }
    Write-Output "Verified $(@($trace.assets.PSObject.Properties).Count) assets and $count optional raw reports"
    $trace.checks | ConvertTo-Json
    return
}
$previous=@($env:TEMP,$env:TMP,$env:PW)
$tag='-'+(Get-Date -Format 'yyyyMMdd-HHmmss-fff')
function Invoke-ZaoJReview([string]$Tool,[string[]]$Options) {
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
    if ($Origin) {
        Invoke-ZaoJReview 'origin' @('sample',"check$tag")
        return
    }
    $start="walk$tag"
    Invoke-ZaoJReview 'walk' @($start)
    Invoke-ZaoJReview 'offline' @($start,"solo$tag")
    Invoke-ZaoJReview 'return' @($start,"tomorrow$tag")
    Invoke-ZaoJReview 'blocked' @($start,"gap$tag")
    Invoke-ZaoJReview 'origin' @($start,"control$tag")
    Invoke-ZaoJReview 'flight' @($start,"flight$tag")
    Invoke-ZaoJReview 'archive' @($tag)
} finally {
    $env:TEMP=$previous[0]
    $env:TMP=$previous[1]
    $env:PW=$previous[2]
}
