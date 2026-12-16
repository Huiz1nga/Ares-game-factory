param([switch]$Quick,[switch]$Verify)
$ErrorActionPreference = 'Stop'
$base = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../../..')).Path
$evidence = Join-Path $PSScriptRoot 'evidence'
if ($Verify) {
    $data = Get-Content -Raw -Encoding utf8 -LiteralPath (Join-Path $evidence 'summary.json') | ConvertFrom-Json
    foreach ($item in $data.proof.PSObject.Properties) {
        if ($item.Name -notmatch '^[a-z0-9-]+\.png$') { throw 'Unexpected image name' }
        $file = Join-Path $evidence $item.Name
        if ((Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash -ne $item.Value.sha256) { throw $file }
    }
    Write-Output 'Archived PNG hashes verified'
    $data.matrix
    $data.comparisons
    return
}
$tag = '-' + (Get-Date -Format 'yyyyMMdd-HHmmss-fff')
$local = Join-Path $base '.local/visual-release'
$tempDir = Join-Path $local 'tmp'
$pwBefore = $env:PW
$tempBefore = $env:TEMP
$tmpBefore = $env:TMP
function Invoke-ZaoVisualPass([string]$File,[string[]]$Options) {
    & node (Join-Path $PSScriptRoot $File) @Options
    if ($LASTEXITCODE -ne 0) { throw "Audit stage failed. See $local" }
}
try {
    if (-not $env:PW) {
        $installed = Join-Path $env:USERPROFILE '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'
        if (Test-Path -LiteralPath $installed) { $env:PW = $installed }
    }
    New-Item -ItemType Directory -Force -Path $tempDir | Out-Null
    $env:TEMP = $tempDir
    $env:TMP = $tempDir
    if ($Quick) {
        Invoke-ZaoVisualPass 'review.mjs' @("--out=repeat$tag",'--double','--widths=667','--modes=story,deck,settle')
        Invoke-ZaoVisualPass 'review.mjs' @("--out=offset$tag",'--offset','--double','--widths=667','--modes=story,deck,settle')
        foreach ($label in @('repeat','offset')) {
            $report = Get-Content -LiteralPath (Join-Path $local "$label$tag/review.json") -Raw -Encoding utf8 | ConvertFrom-Json
            foreach ($c in $report.cases) {
                if ($c.failure) { throw $c.failure }
                $actions = @($c.repeat.inputs | Where-Object role -EQ 'key').Count
                Write-Output "$label $($c.engine) double-action=$actions $($c.repeat.hint) $($c.intended.hint)"
            }
        }
        return
    }
    $sizes = '--widths=360,1440,390,780,844'
    Invoke-ZaoVisualPass 'review.mjs' @("--out=live$tag",$sizes)
    Invoke-ZaoVisualPass 'review.mjs' @("--out=extra$tag",'--extras',$sizes)
    Invoke-ZaoVisualPass 'review.mjs' @("--out=small$tag",'--widths=667,640,568','--modes=logic,deck,settle,story,drive,workshop,merge')
    Invoke-ZaoVisualPass 'review.mjs' @("--out=terminal$tag",'--terminal','--widths=667,360,1440','--modes=logic')
    Invoke-ZaoVisualPass 'review.mjs' @("--out=scroll$tag",'--inline','--extras','--widths=667,568,844,1440,360','--modes=story,workshop,settle')
    Invoke-ZaoVisualPass 'review.mjs' @("--out=repeat$tag",'--double','--widths=667,568,844,360,1440','--modes=story,deck,settle')
    Invoke-ZaoVisualPass 'review.mjs' @("--out=offset$tag",'--offset','--double','--widths=667,568,844','--modes=story,deck,settle')
    foreach ($label in @('live','extra','small')) { Invoke-ZaoVisualPass 'sheets.mjs' @("$label$tag") }
    Invoke-ZaoVisualPass 'summarize.mjs' @($tag)
    Invoke-ZaoVisualPass 'matrix.mjs' @($tag)
} finally {
    $env:PW = $pwBefore
    $env:TEMP = $tempBefore
    $env:TMP = $tmpBefore
}
