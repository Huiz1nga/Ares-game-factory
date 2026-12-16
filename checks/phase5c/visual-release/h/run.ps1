param([switch]$Verify,[switch]$Quick)
$ErrorActionPreference='Stop'
$base=(Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../../../..')).Path
$folder=Join-Path $base '.local/visual-release/h'
if ($Verify) {
    $samples=Join-Path $PSScriptRoot 'evidence'
    $record=Get-Content -Raw -Encoding utf8 -LiteralPath (Join-Path $samples 'summary.json') | ConvertFrom-Json
    foreach ($file in $record.samples.PSObject.Properties) {
        if ($file.Name -notmatch '^[a-z0-9-]+\.png$') { throw 'Unexpected image name' }
        if ((Get-FileHash -LiteralPath (Join-Path $samples $file.Name)).Hash -ne $file.Value.sha256) { throw $file.Name }
    }
    foreach ($file in @('goals.css','compare.css')) {
        if ((Get-FileHash -LiteralPath (Join-Path $PSScriptRoot $file)).Hash -ne $record.css.$file) { throw $file }
    }
    Write-Output 'PNG and CSS hashes verified'
    $record.overview | ConvertTo-Json
    return
}
$before=@($env:TEMP,$env:TMP,$env:PW)
$tag='-'+(Get-Date -Format 'yyyyMMdd-HHmmss-fff')
$exports="exports$tag"
$engines='story,deck,idle,workshop'
function Invoke-ZaoHReview([string]$Tool,[string[]]$Options) {
    & node (Join-Path $PSScriptRoot "$Tool.mjs") @Options
    if ($LASTEXITCODE -ne 0) {throw "$Tool failed, see $folder"}
}
try {
    if (-not $env:PW) {
        $installed=Join-Path $env:USERPROFILE '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'
        if (Test-Path -LiteralPath $installed) {$env:PW=$installed}
    }
    $env:TEMP=Join-Path $folder 'tmp'
    $env:TMP=$env:TEMP
    New-Item -ItemType Directory -Force -Path $env:TEMP | Out-Null
    Invoke-ZaoHReview 'browser' @($exports)
    if ($Quick) {
        foreach ($probe in @('exit','candidate-exit')) {
            $id="$probe$tag"
            Invoke-ZaoHReview 'check' @($id,'offline',$exports,'667x375','deck',$probe)
            $r=Get-Content -Raw -Encoding utf8 -LiteralPath (Join-Path $folder "$id/report.json") | ConvertFrom-Json
            Write-Output "$id -> $($r.cases[0].afterExit.full)"
        }
        Invoke-ZaoHReview 'comparison' @("pair$tag",'320x568','story')
        $r=Get-Content -Raw -Encoding utf8 -LiteralPath (Join-Path $folder "pair$tag/report.json") | ConvertFrom-Json
        $c=$r.cases[0]
        Write-Output "B visible=$($c.head.sides[1].canvas.visible)% adopted=$($c.adopted.roles[1]) undo=$($c.undone.roles[1])"
        return
    }
    Invoke-ZaoHReview 'check' @("oldtap$tag",'forge',$exports,'320x568,360x780','story','old-upper')
    Invoke-ZaoHReview 'check' @("oldbar$tag",'forge',$exports,'480x320,539x320,540x320','deck,story','old-edge')
    Invoke-ZaoHReview 'check' @("build$tag",'forge',$exports)
    Invoke-ZaoHReview 'check' @("local$tag",'offline',$exports)
    Invoke-ZaoHReview 'check' @("candidate$tag",'offline',$exports,'844x390,667x375,568x320,480x320',$engines,'candidate')
    Invoke-ZaoHReview 'check' @("fixedlive$tag",'forge',$exports,'667x375,844x390,480x320,568x320',$engines,'candidate')
    foreach ($mode in @('forge','offline')) {
        $surface=if ($mode -eq 'forge') {'live'} else {'pack'}
        $role=if ($mode -eq 'forge') {'online'} else {'offline'}
        Invoke-ZaoHReview 'check' @("exit-$surface$tag",$mode,$exports,'667x375,844x390','deck,story','exit')
        Invoke-ZaoHReview 'check' @("fix-exit-$surface$tag",$mode,$exports,'667x375,844x390','deck,story','candidate-exit')
        Invoke-ZaoHReview 'goals' @("growth-$role$tag",$mode,$exports)
    }
    Invoke-ZaoHReview 'guard' @("guard$tag",$exports)
    foreach ($axis in @('portrait','land')) {
        $sizes=if ($axis -eq 'portrait') {'320x568,390x844'} else {'667x375,480x320,844x390'}
        Invoke-ZaoHReview 'comparison' @("$axis-v2$tag",$sizes)
        Invoke-ZaoHReview 'comparison' @("test$axis$tag",$sizes,$engines,'css')
    }
    Invoke-ZaoHReview 'comparison' @("feel$tag",'320x568,667x375',$engines,'plain','feel')
    Invoke-ZaoHReview 'browser' @("fresh$tag")
    Invoke-ZaoHReview 'check' @("shipped$tag",'offline',"fresh$tag",'667x375,320x568',$engines)
    Invoke-ZaoHReview 'guard' @("latest-guard$tag","fresh$tag")
    Invoke-ZaoHReview 'archive' @($tag)
}finally{
    $env:TEMP,$env:TMP,$env:PW=$before
}
