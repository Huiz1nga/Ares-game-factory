# 燃雪山脊 · 六赛制创作室

[看高光，做我的比赛](../../../output/交付/第22轮-山地创作室/燃雪山脊-看高光做我的比赛.html) · [全山接力](../../../output/交付/第22轮-山地创作室/全山接力-直接试玩.html) · [研发接入](技术接入.md) · [试玩记录](../../../docs/pm/tour-22.md) · [交付清单](../../../docs/pm/evidence/round22/tour/studio/receipt.json)

本目录整合原五项赛事、全山接力和实机精选片段，保留前两阶段交付。普通用户只需上面的第一个 HTML。向研发交接时再使用[两版三包](../../../output/交付/第22轮-山地创作室/造场-最新接力创作版-研发联调.zip)。不要把源码包混入播放器。

## 现场怎么试

1. 播放首张精选卡，拖到 14.50 秒。点「接手这段」进入翼装，第 25 至 27 门，源比赛第 2817 步。手动拖动可能停在相邻一帧，接手前以画面显示的门号为准。
2. 玩完下载挑战，另开窗口重试。点「做我的版本」改成单板、夜场、高手，应用后才能导出。重新打开可改版，换成摩托夜场轻松档，另存再恢复。播放器、可改版和短挑战用途各异。
3. 四个单项卡从相应运动的起点开始。合辑按九个镜头的剪辑时间定位，用实际输入记录复算当前状态，末尾不足三门时标出「最后三门」。练习不录正式榜，导出挑战不会修改上一位的文件。

## 只读校验

在造场平台根目录运行 `python -B -X utf8 production/mountain/lineup/shipment.py`。核对七个交付文件、浏览器取回件、校验清单、两版压缩内容、设备记录和脚本覆盖范围。它不重新启动游戏。

## 在新目录重建

环境为 Node 24、Python 3.11、esbuild 0.28.2。PW 指向已有 Playwright 模块，ZC_ESBUILD 指向 esbuild/lib/main.js，GAME_CHROME 指向本机浏览器。依赖已归档的原五赛制、接力和片段实录。构建只读取这些来源。不要复用已留证目录。以下示例以新的批次名执行。

```powershell
$t='bridge-new-run'
$src='production/mountain/lineup'
$bridge='production/mountain/traverse/bridge'
$tmp=".local/p22/$t"
$env:GAME_CHROME='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
python -B -X utf8 "$src/build.py" compile $t
node "$src/anchors.mjs" $t
python -B -X utf8 "$src/build.py" assemble $t
node "$src/watch.mjs" $t watch
node "$src/pass-along.mjs" $t author
node production/mountain/expedition/check.mjs "$tmp/page" all -edge
python -B -X utf8 "$src/versions.py" $t
node "$bridge/check.mjs" $t host developers
python -B -X utf8 "$src/field.py" $t
node "$src/field.mjs" $t long
$env:GAME_CHROME='C:/Program Files/Google/Chrome/Application/chrome.exe'
node "$src/pass-along.mjs" $t chrome
node "$src/watch.mjs" $t filmchrome
node production/mountain/expedition/check.mjs "$tmp/page" all -chrome
node "$src/field.mjs" $t short
```

长测按浏览器时钟进行。只有有效游玩满十分钟才会达标。短测刻意提前结束，验证不满十分钟的记录不会被误收。两项均选桌面设备，不能代替真机评审。需要实体设备记录时使用[设备复测页](../../../output/交付/第22轮-山地创作室/全山接力-设备复测.html)。

## 发行前核对

通过还原工程的本机榜单测试后再封装。发布脚本按批次校验固定输出，拒绝覆盖有差异的旧件。下列操作仅供维护者在新的交付目录执行。新批次先给 shipment.py 的 OUT 和 E 选择独立位置，保留旧回执。

```powershell
$env:GAME_CHROME='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
$env:RANKING_BROWSERS='1'
$hook=(Resolve-Path "$bridge/local-pw.mjs").Path
$env:TMP=$env:TEMP=(Resolve-Path "$tmp/tmp").Path
foreach ($v in 'ski','bike') {
    node --import "$([System.Uri]::new($hook).AbsoluteUri)" --test --test-reporter=tap "$tmp/restored-$v/checks/ranking.test.mjs" *> "$tmp/$v-rank.tap"
    if ($LASTEXITCODE -ne 0) { throw "ranking $v" }
}
python -B -X utf8 "$src/shipment.py" prepare $t
$env:GAME_CHROME='C:/Program Files/Google/Chrome/Application/chrome.exe'
node "$bridge/check.mjs" $t received-chrome receiver
python -B -X utf8 "$src/shipment.py" seal $t
```

## 证据怎么读

- anchors.mjs 检查九段剪辑和 699 个时间位置，覆盖 17 个起始门。规则层按 25 种速度、11 种门宽、3 种出发装备、2 种光照共检查 1,650 组。另验 810 个接手分支。组合数不代表独立游戏数。
- 每个浏览器校验 6 次片段接手导出、11 次两代改版下载、56 次六项赛事和异常输入流程中的文件。两个浏览器均检查导出文件重新打开。浏览器复现不能代表真人意见。
- versions.py 比对原赛、单板夜场、摩托夜场的下载件和复建单页。两版工程各含 49 个文件，改动只在 game/game_config.json。源代码和独立运行页都可复核。
- 练习开始和结果由 ALPINE_PRACTICE 回报。ALPINE_SPORT 保持外层运动名称与当前装备一致。上一代联调文件没有这两项回报，请按版本处理。
