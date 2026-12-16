# 燃雪山脊 · 全山接力

最新六赛制入口见[山地创作室](../lineup/README.md)。下文保留本阶段独立版本的复验方法。

[试玩](../../../output/交付/第22轮-雪山演示/燃雪山脊-全山接力.html) · [即刻接手](../../../output/交付/第22轮-雪山演示/翼装三环-从高光接手.html) · [评审记录](../../../docs/pm/tour-22.md)

本目录在造场平台内独立维护。输入为平台收到的[原技术联调包](../../../output/交付/技术对齐-1216/燃雪山脊-技术联调.zip)。build.py 先验 ZIP 的 SHA-256，只读其中 v1 的源码和评审意见，校验路径后在 .local/p22 下生成临时工程。不会回写单项游戏仓库。原版还原、带补丁构建和重复构建分别使用不同目录。

## 怎么改

- edits.json 存放固定输入版本的定点改动。只在对应输入散列一致时应用。meet.js 注入入口，exchange.js 负责接手、继承和另存，relay-world.js 管控换装地标与画面提示，traverse.css 包含界面和小屏适配。
- src/tour.js 是纯规则，规定五段装备、任务、线路与转场。pass.js 根据记录的操作还原局面。接收方重演至所选时刻，不接收任意 DOM 快照或外部地址。
- 每段起点携带当前速度、朝向、接触、过门与罚时。切换时油门和蓄力清空。三门练习与全程电脑竞赛分开，最后不足三门时明确退到最后三门。
- 单页内嵌不活动的导出模板，另存时填入经过格式、边界和回放验证的挑战。生成的 HTML 可以再次导出。重开以原有输入为准，不能把客户端成绩用于可信排行榜。

## 本地回归

在平台根目录运行。已验环境为 Python 3.11、Node 24、esbuild 0.28.2、Playwright、Edge 和 Chrome。ZC_ESBUILD 指向已安装的 esbuild/lib/main.js，PW 指向 Playwright 模块目录，GAME_CHROME 指向浏览器程序。打片另需 ffmpeg、ffprobe。不要使用 Python -O，校验依赖断言。

```powershell
$src = 'production/mountain/traverse'
$out = '.local/p22/traverse-trial'
$ref = '.local/p22/traverse-control'
python -B -X utf8 "$src/build.py" traverse-control --reference
python -B -X utf8 "$src/build.py" traverse-trial
node "$src/rules.mjs" $out $ref
node "$src/compare.mjs" $out $ref
node "$src/smoke.mjs" $out smoke
node "$src/moment.mjs" $out
node "$src/mobile.mjs" $out
node "$src/run.mjs" $out lap1 ski sunset
node "$src/run.mjs" $out lap2 bike blue
node "$src/run.mjs" $out idle ski sunset --idle
```

另换浏览器重跑 smoke，改用另一目录名。对照图和接手分叉使用固定时钟。全程驾驶和下方的连跑使用桌面真实时钟。录像为游戏内 AI 重播，不能计作真人操作。

```powershell
node "$src/movie.mjs" $out record 1600
python -B -X utf8 "$src/preview.py" traverse-trial/record
python -B -X utf8 "$src/pack.py" traverse-trial
node "$src/portal.mjs" $out "$out/preview" guide
node "$src/session.mjs" "$out/preview" "$out/endurance"
```

最后一项持续操控至少 600 秒，查看本局回放并回到大厅，再换装备和光照。重跑只写新的试验目录。第 22 轮的原收件测试直接从离线 ZIP 解压件运行。

## 核对已交付件

```powershell
python -B -X utf8 production/mountain/traverse/verify.py
```

默认只读，核对两次构建、来源、原五赛制、六种新配置、动作分叉、浏览器录像、解压后重开、两套浏览器和每个文件散列。--seal 与 --received 仅用于第一次封存本轮。不对新改版重复使用本轮编号。程序通过不替代新版本的实机审美、实体手机、扬声器和对外发布验收。
