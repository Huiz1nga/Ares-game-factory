param(
  [string]$OutputPath = './.local/releases/造场-接手挑战.mp4'
)

$ErrorActionPreference = 'Stop'
$root = '.'
$work = Join-Path $root '.local/social-cut'
$reels = Join-Path $root 'studio/highlights/reels'
$ffmpeg = (Get-Command ffmpeg -ErrorAction Stop).Source
$ffprobe = (Get-Command ffprobe -ErrorAction Stop).Source

[void](New-Item -ItemType Directory -Force -Path $work)
[void](New-Item -ItemType Directory -Force -Path (Split-Path -Parent $OutputPath))

# Every clip remains fully visible in a 16:9 foreground frame. The same source
# fills the vertical background only as a blurred, darkened field.
$font = "fontfile='C\:/Windows/Fonts/msyh.ttc'"
$segments = @(
  @{ Id='clip-01'; Seconds='4.8'; Caption='这个弯，居然过了。'; Hint='夜班副驾 · 看完别急着学'; Number='01 / 05' },
  @{ Id='clip-02'; Seconds='4.1'; Caption='脚还没沾地，星星先打卡。'; Hint='落脚点名册 · 实机回放'; Number='02 / 05' },
  @{ Id='clip-03'; Seconds='4.7'; Caption='谁拿飞机绣十字绣呢？'; Hint='散装塔台 · 先穿环再嘴硬'; Number='03 / 05' },
  @{ Id='clip-10'; Seconds='4.8'; Caption='山水画里修了条公路，谁批的。'; Hint='风景受害者 · 别看错弯'; Number='04 / 05' },
  @{ Id='clip-12'; Seconds='2.2'; Caption='现在，轮到你接手。'; Hint='点中段 · 直接接管这局'; Number='05 / 05' }
)

$built = @()
for ($i = 0; $i -lt $segments.Count; $i++) {
  $part = $segments[$i]
  $source = Join-Path $reels ($part.Id + '.mp4')
  if (-not (Test-Path -LiteralPath $source)) { throw "缺少实机片段 $source" }
  $destination = Join-Path $work ('part-' + $i.ToString('00') + '.mp4')
  $caption = $part.Caption.Replace("'", "\\'")
  $hint = $part.Hint.Replace("'", "\\'")
  $number = $part.Number
  $filter = "[0:v]split=2[blur][front];" +
    "[blur]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=18:3,eq=brightness=-0.20:saturation=0.72[bg];" +
    "[front]scale=1000:562:force_original_aspect_ratio=decrease[fg];" +
    "[bg][fg]overlay=40:596:shortest=1," +
    "drawbox=x=27:y=583:w=1026:h=588:color=white@0.38:t=3," +
    "drawbox=x=52:y=70:w=976:h=208:color=0x081321@0.72:t=fill," +
    "drawbox=x=52:y=1255:w=976:h=278:color=0x081321@0.91:t=fill," +
    "drawbox=x=72:y=194:w=92:h=6:color=0xBDF69A@1:t=fill," +
    "drawtext=${font}:text='造场':x=70:y=104:fontsize=52:fontcolor=white:shadowcolor=0x081321:shadowx=2:shadowy=3," +
    "drawtext=${font}:text='造场出品  ·  实机回放':x=70:y=218:fontsize=27:fontcolor=0xD7E4EC," +
    "drawtext=${font}:text='$number':x=w-text_w-72:y=116:fontsize=28:fontcolor=0xD7E4EC," +
    "drawtext=${font}:text='$caption':x=(w-text_w)/2:y=1298:fontsize=48:fontcolor=white:shadowcolor=0x000000:shadowx=2:shadowy=3," +
    "drawtext=${font}:text='$hint':x=(w-text_w)/2:y=1380:fontsize=28:fontcolor=0xBDF69A," +
    "drawtext=${font}:text='从这儿接手  ↗':x=(w-text_w)/2:y=1450:fontsize=36:fontcolor=white[out]"
  & $ffmpeg -hide_banner -loglevel error -y -ss 0 -t $part.Seconds -i $source -filter_complex $filter -map '[out]' -an -r 30 -c:v libx264 -preset veryfast -crf 20 -pix_fmt yuv420p -movflags +faststart $destination
  if ($LASTEXITCODE -ne 0) { throw "渲染 $($part.Id) 失败" }
  $built += $destination
}

$concat = Join-Path $work 'concat.txt'
[IO.File]::WriteAllLines($concat, @($built | ForEach-Object { "file '$($_.Replace("'", "''"))'" }), [Text.UTF8Encoding]::new($false))
& $ffmpeg -hide_banner -loglevel error -y -f concat -safe 0 -i $concat -map 0:v:0 -an -c:v libx264 -preset veryfast -crf 20 -pix_fmt yuv420p -movflags +faststart $OutputPath
if ($LASTEXITCODE -ne 0) { throw '合并竖屏短片失败' }

$probe = & $ffprobe -v error -show_entries stream=codec_name,width,height,avg_frame_rate:format=duration -of json $OutputPath | ConvertFrom-Json
if ($probe.streams[0].width -ne 1080 -or $probe.streams[0].height -ne 1920) { throw '成片尺寸不是 9:16' }
if ([double]$probe.format.duration -lt 15 -or [double]$probe.format.duration -gt 25) { throw '成片时长不在 15 到 25 秒范围内' }
Write-Output ('已生成 ' + $OutputPath)
Write-Output ('时长 ' + $probe.format.duration + ' 秒，尺寸 1080x1920，静音 H.264')
