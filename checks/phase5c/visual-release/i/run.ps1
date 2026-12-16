param([switch]$Verify,[switch]$Quick)
$ErrorActionPreference='Stop'
$base=(Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../../../..')).Path
$folder=Join-Path $base '.local/visual-release/i'
if ($Verify) {
    $samples=Join-Path $PSScriptRoot 'evidence'
    $report=Get-Content -Raw -Encoding utf8 -LiteralPath (Join-Path $samples 'summary.json') | ConvertFrom-Json
    foreach ($file in $report.samples.PSObject.Properties) {
        if ($file.Name -notmatch '^[a-z0-9-]+\.png$') {throw 'Unexpected filename'}
        if ((Get-FileHash -LiteralPath (Join-Path $samples $file.Name)).Hash -ne $file.Value.sha256) {throw $file.Name}
    }
    $localCount=0
    foreach ($row in $report.meta.PSObject.Properties) {
        if ($row.Name -notmatch '^[a-z0-9-]+$') {throw 'Unexpected label'}
        $raw=Join-Path $folder "$($row.Name)/report.json"
        if (Test-Path -LiteralPath $raw) {
            if ((Get-FileHash -LiteralPath $raw).Hash -ne $row.Value.sha256) {throw $raw}
            $localCount++
        }
    }
    Write-Output "Verified $(@($report.samples.PSObject.Properties).Count) screenshots and $localCount optional raw reports."
    $report.counts | ConvertTo-Json
    return
}
$before=@($env:TEMP,$env:TMP,$env:PW)
$tag='-'+(Get-Date -Format 'yyyyMMdd-HHmmss-fff')
$pack="originals$tag"
$views='844x390,667x375,568x320,480x320,320x568,390x844'
function Invoke-ZaoIReview([string]$Tool,[string[]]$Options) {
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
    Invoke-ZaoIReview 'browser' @($pack)
    if ($Quick) {
        $id="exit$tag"
        Invoke-ZaoIReview 'check' @($id,'offline',$pack,'667x375','deck','exit')
        $report=Get-Content -Raw -Encoding utf8 -LiteralPath (Join-Path $folder "$id/report.json") | ConvertFrom-Json
        if ($report.cases[0].afterExit.full -ne 'inline') {throw 'Could not exit'}
        Invoke-ZaoIReview 'comparison' @("pair$tag",'320x568','story')
        $report=Get-Content -Raw -Encoding utf8 -LiteralPath (Join-Path $folder "pair$tag/report.json") | ConvertFrom-Json
        if ($report.cases[0].head.sides.canvas.visible -ne 100) {throw 'Check comparison canvases'}
        Invoke-ZaoIReview 'first' @("home$tag",'480x320','library')
        Write-Output "Quick check passed for $tag"
        return
    }
    Invoke-ZaoIReview 'check' @("online$tag",'forge',$pack,$views)
    Invoke-ZaoIReview 'check' @("pack$tag",'offline',$pack,$views)
    Invoke-ZaoIReview 'check' @("leaveweb$tag",'forge',$pack,'667x375,844x390,568x320','deck,story','exit')
    Invoke-ZaoIReview 'check' @("leavepack$tag",'offline',$pack,'667x375,844x390,568x320','deck,story','exit')
    Invoke-ZaoIReview 'comparison' @("portrait$tag",'320x568,390x844')
    Invoke-ZaoIReview 'comparison' @("landscape$tag",'667x375,480x320,844x390')
    Invoke-ZaoIReview 'first' @("small$tag",'320x568,390x844')
    Invoke-ZaoIReview 'first' @("wide$tag",'480x320,667x375,844x390')
    Invoke-ZaoIReview 'first' @("desktop$tag",'1440x900')
    Invoke-ZaoIReview 'gesture' @("swipe$tag",$pack)
    Invoke-ZaoIReview 'gesture' @("labeltouch$tag",$pack,'label')
    Invoke-ZaoIReview 'archive' @($tag)
} finally {
    $env:TEMP=$before[0]
    $env:TMP=$before[1]
    $env:PW=$before[2]
}
