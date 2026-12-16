param([switch]$Verify,[switch]$Quick)
$ErrorActionPreference = 'Stop'
$base = (Resolve-Path (Join-Path $PSScriptRoot '../../../..')).Path
$evidence = Join-Path $PSScriptRoot 'evidence'
if ($Verify) {
    $record = Get-Content -Raw -Encoding utf8 -LiteralPath (Join-Path $evidence 'summary.json') | ConvertFrom-Json
    foreach ($file in $record.archive.PSObject.Properties) {
        if ($file.Name -notmatch '^[a-z0-9-]+\.png$') { throw 'Unexpected image name' }
        if ((Get-FileHash -LiteralPath (Join-Path $evidence $file.Name)).Hash -ne $file.Value.sha256) { throw $file.Name }
    }
    if ((Get-FileHash -LiteralPath (Join-Path $PSScriptRoot 'compact.css')).Hash -ne $record.candidate) { throw 'Candidate changed' }
    Write-Output 'Archived samples and candidate CSS verified'
    $record.primary
    return
}
$tag = '-' + (Get-Date -Format 'yyyyMMdd-HHmmss-fff')
$local = Join-Path $base '.local/visual-release/g'
$before = @($env:TEMP,$env:TMP,$env:PW)
$exports = "originals$tag"
function Invoke-ZaoGCheck([string]$File,[string[]]$Options) {
    & node (Join-Path $PSScriptRoot $File) @Options
    if ($LASTEXITCODE -ne 0) { throw "Failed in $File, inspect $local" }
}
try {
    if (-not $env:PW) {
        $installed = Join-Path $env:USERPROFILE '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'
        if (Test-Path -LiteralPath $installed) { $env:PW=$installed }
    }
    $env:TEMP = Join-Path $local 'tmp'
    $env:TMP = $env:TEMP
    New-Item -ItemType Directory -Force -Path $env:TEMP | Out-Null
    Invoke-ZaoGCheck 'browser.mjs' @($exports)
    if ($Quick) {
        Invoke-ZaoGCheck 'check.mjs' @("base$tag",'feed',$exports,'667x375','story')
        Invoke-ZaoGCheck 'check.mjs' @("top$tag",'offline',$exports,'320x568','story','upper')
        Invoke-ZaoGCheck 'check.mjs' @("menu$tag",'offline',$exports,'480x320','deck','edge')
        foreach ($prefix in @('base','top','menu')) {
            $d = Get-Content -LiteralPath (Join-Path $local "$prefix$tag/report.json") -Raw -Encoding utf8 | ConvertFrom-Json
            $c = $d.cases[0]
            Write-Output "$prefix$tag start=$($c.ready.score) accidental=$($c.accidental) ready-reset=$($c.atReset.status) closed=$($c.closed.unmounted) exit-visible=$($c.ready.buttons.full.visible)%"
        }
        return
    }
    foreach ($mode in @('forge','offline','feed')) {
        $edge = if ($mode -eq 'offline') { '480x320,539x320,540x320,426x240,320x240' } else { '480x320' }
        Invoke-ZaoGCheck 'check.mjs' @("$mode$tag",$mode,$exports)
        Invoke-ZaoGCheck 'check.mjs' @("upper-$mode$tag",$mode,$exports,'320x568,360x780','story','upper')
        Invoke-ZaoGCheck 'check.mjs' @("edge-$mode$tag",$mode,$exports,$edge,'deck,story','edge')
        Invoke-ZaoGCheck 'check.mjs' @("shield-$mode$tag",$mode,$exports,'320x568,360x780','story','compact-upper')
        Invoke-ZaoGCheck 'check.mjs' @("fix-$mode$tag",$mode,$exports,$edge,'deck,story','compact')
    }
    Invoke-ZaoGCheck 'check.mjs' @("flow$tag",'offline',$exports,'320x240,480x320,426x240,320x568','deck,story,settle','compact-flow')
    Invoke-ZaoGCheck 'archive.mjs' @($tag)
} finally {
    $env:TEMP,$env:TMP,$env:PW=$before
}
