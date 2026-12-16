# 俯视生存 091 · 你想晚一点闪，还是闪过就拐回来？

给创作者的建议是并排放两段。先看[晚闪](screens-IW3RQu/delayed.png)，两边都吃到两枚，柔和转向多留一心。再看[闪完就左转](screens-IW3RQu/quickTurn.png)，同样两枚，这次急停转向多留一心。两种手感都有代价。[离线双屏复演](compare.html)可切换四段输入、拖动时间查看转折。要自己试，打开[柔和版](flow.html)或[急停版](snap.html)，从转弯前接手。

## 复现按法

用第 91 条的公开配方从第 0 步起跑。两边角色都在 (480,275)，两心、零分，初始敌人、能量和护盾相同。始终向右走 1.5 秒，然后直接切向上。下表从切向上的瞬间计时。闪避时方向保持向上，空格按住 50 毫秒。转左后一直按到整局第 3 秒。表中数字为第 180 步剩余心数。

|操作|向上多久按闪避|向上多久改按左|柔和 flow|急停 snap|两版各得|
|---|---:|---:|---:|---:|---:|
|[晚闪](screens-IW3RQu/delayed.png)|267 ms|400 ms|2|1|2 枚|
|[只把闪避提前 7 步](screens-IW3RQu/recover.png)|150 ms|400 ms|2|2|2 枚|
|[闪过就拐](screens-IW3RQu/quickTurn.png)|100 ms|200 ms|1|2|2 枚|
|[多向上走 0.2 秒](screens-IW3RQu/holdUp.png)|100 ms|400 ms|2|2|2 枚|
|同路线不闪|无|400 ms|1|1|1 枚|
|从起点全程不动|无|无|1|1|0 枚|

每步 1/60 秒。四条主路线每步都有位移，每版只闪一次，均取得两枚风能，仍在游戏中。晚闪时急停版第 104 步遇袭，第 107 步才按到闪避。提前约 117 毫秒保住了第二心。急拐时柔和版第 147 步遇袭，稍晚转左就能避开。原地和不闪均为负对照。

固定向上 24 步、空格持续 3 步，穷举按空格前向上走 0 至 21 步。保住两心且取得两枚风能的间隔，柔和为 0 至 20 步，急停为 0 至 13 步。另将起步向右时长逐一换成 86 至 94 步，末尾向左时长等量补偿，9 个起步时长都复现了表中前四行的心数和风能。这里刻意寻找了有分岔的路线，不能据此推断所有场景的反应窗口、胜率或真人偏好。

## 总控导入

- [原始配方](original.recipe.json)来自公开的 `clip-91`，三槽为 `steam-2163330`、`steam-1139900`、`G7`。[改编配方](edited.recipe.json)只新增 `options.picks = [null, null, "~snap.standard"]`。手选 `~flow.standard` 能还原玩法，仍标为手选。要恢复资料来源，使用未加 picks 的原配方。
- 配置固定 `engine=survive, world=neon, pattern=sweep, seed=103, difficulty=hard, target=5`，仅 `feel` 从 `flow` 变成 `snap`。手感同时影响起步、移速、拾取圈与闪避参数，不能把差异单独归因于一项数值。未测参考原作。
- [事实表](facts.json)格式 `zaochang/survive-choice/1`。读取 `original`、`edited` 各自的 `recipe`、`config`、`path`、`point`、`atTurn`。工作台地址为本机服务加 `path`。直接导入工作台用对应的 recipe 文件。每个 `trials[]` 的 `input` 是成对的 [按键位掩码, 持续步数]，左 1、右 2、上 4、下 8、动作 16，按位合并。两版的 `events` 以第 1 步为首个执行步。另有 `delayScan`、`sensitivities` 和引擎摘要。
- 从零比较用完整 input。两份离线接手文件已各自复演向右 90 步并通过 54 步安全检查，打开后直接按上。此时两版都一枚、两心、无盾，横坐标已分别为 713.937 和 760.853。接手点不可跨版互用，验证中检查了拒绝混用。没有注入位置或分数。

## 内部复验

从项目根目录执行，使用已安装依赖。

```powershell
Set-Location -LiteralPath '.'
node checks/phase6/survive-choice17/verify.mjs
node checks/phase6/survive-choice17/capture.mjs
```

[逐步复核](verify.mjs)通过。[计算代码](study.mjs)复用上轮公开输入复演，逐步调用生产场景，检查配方往返、恢复、分支和反例。[浏览器取证](capture.mjs)使用现有 127.0.0.1:47361，每次生成新的 screens 目录。离线部分可单用 `--offline`。本轮完整记录仅取 [screens-IW3RQu/report.json](screens-IW3RQu/report.json)，其余目录为分段调试。

- Chrome 159，360 × 740 模拟视口，离线触摸切换四段复演，逐项核对两版结果。两份便携版用键盘接手，见[柔和晚闪](screens-IW3RQu/flow-delayed.png)、[急停晚闪](screens-IW3RQu/snap-delayed.png)、[急停早闪](screens-IW3RQu/snap-recover.png)。三次画面均在 2/5，红心像素跨度为 25、9、23。浏览器计时存在调度误差，截图仅作画面旁证，精确心数与步数取自固定步长复演。
- 通过各自的工作台路径载入并触摸导出，重新解析后与两版配方分别一致。见[原版工作台](screens-IW3RQu/studio-flow.png)和[改版工作台](screens-IW3RQu/studio-snap.png)。
- 起始 Git 版本 `2108f87`，共享工作区并行更新。实拍文件已保留，复验时共享播放器增加其他玩法控制说明，当前重打包与留存版整包字节不一致。常规验证分别检查留存文件 SHA-256、当前嵌入的游戏模块、全部 JSON 配置和接力点。严格整包检查 `verify.mjs --exact-pack` 在该差异下会失败。未验收变动后外壳的全部行为。
- 全程为内部自动化演练。没有真人试玩、实体手机或通关结论。只在本目录交付，未接入主站。
