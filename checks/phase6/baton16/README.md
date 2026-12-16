# 第十六轮 · 接力与交付复验

在造场平台独立项目根目录操作。下列首项仅核对已经保存的文件、摘要、原抽题、回执和交接中的本地链接。不会启动浏览器，也不代表真人验收。

```powershell
node checks/phase6/baton16/verify-delivery.mjs
```

## 从源文件复现

本轮使用 Node 24、桌面 Edge 和 Playwright。Playwright 由本机模块提供，必要时用环境变量 `PW` 指向安装目录。浏览器演练使用单独上下文。产物落到 `.local/p16`，与正式交付文件分开。以下检查保留时间线与玩法索引，未加写入开关。

```powershell
node checks/phase6/baton16/cuts.mjs
node --test checks/phase6/baton16/test.mjs
node library/choice-actions16/build.mjs
node studio/highlights/season15/verify.mjs
node checks/phase6/episode-index.mjs --season=15
node checks/phase6/baton16/samples.mjs
node checks/phase6/baton16/showcase-build.mjs
node checks/phase6/baton16/showcase-ui.mjs "output/交付/第16轮/造场-下一步你来.html"
```

三款各核验三种窗口宽度、两种分支、下载一致、真实输入、目标修改和另一独立页面重新加载。改为三目标后须从 0/3 开始且没有上一局的接力数据。若源文件已经变化，最后一步的文件摘要可能不同。先比对改动，去掉最后的路径参数可单独复测新生成的演示。

## 从片库到下一位

第一条需要本机造场平台服务，第二条指向解压后实际含有 `index.html` 的目录。两条各验证独立的 22 份下载。运行时会更新本机临时回执。不要把电脑模拟触控当成手机实测。

```powershell
$env:ZC_BASE='http://127.0.0.1:47361'
node checks/phase6/baton16/ui.mjs
node checks/phase6/baton16/ui.mjs ".local/weave/archives/16/造场-离线创作套件"
```

## 同一批百题

先按原选、固定玩法、模拟重排、官方推荐的顺序复测各自的浏览器成品。四组严格分表，记录每次生成的运行编号。下方复审台命令使用本机第十六轮原编号。若重新跑了四批，换成本次各批的编号。归档在 [round16](../../../docs/pm/evidence/round16/)。

```powershell
$env:ZC_REVIEW_EDITION='16'
node checks/phase5c/first100.mjs --historical
node checks/phase6/priority-replay.mjs
node checks/phase5d/arrangement-replay.mjs
node checks/phase5c/first100.mjs --smoke
node checks/phase6/strict-intent15/audit.mjs
node checks/phase6/review-desk/build.mjs 20261215090753911 20261215090955889 20261215091210021 20261215091350596
```

已有 16 轮交付，不要重复覆盖归档。验证严格复算时不加 `--record`。计算中的角色互换不会自动写回用户原选。跟进后续变化时，同时比较玩法依据、通过子集占比、同规则与同输入反应。
