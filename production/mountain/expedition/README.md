# 一山四项 · 赛事工坊

最新六赛制入口见[山地创作室](../lineup/README.md)。下文保留本阶段独立版本的复验方法。

[单页试玩和编辑](../../../output/交付/第22轮/燃雪山脊-一山四项.html)。先看团队实机片段，选择从头试玩或先改赛制。导出游戏只保留可玩的单页。可改版还保留可编辑的设置，接收方可以继续改版和还原。赛事工坊当前支持原来五项赛制。要对照新增的实时接力和三门挑战，见[第六项](../traverse/README.md)。

在平台根目录使用 Python 3.11、Node 24、Playwright 和本机 Chrome 或 Edge。build.py 用输出目录内已交接的工坊、团队素材和模板，验证来源后内联到独立页面。不会更改原始项目。设置 PW 指向 Playwright 模块目录、GAME_CHROME 指向浏览器可执行文件，使用新的本地输出路径。

```powershell
python -B -X utf8 production/mountain/expedition/build.py .local/p22/alpine-trial
node production/mountain/expedition/preview.mjs .local/p22/alpine-trial
node production/mountain/expedition/check.mjs .local/p22/alpine-trial
node production/mountain/expedition/contrast.mjs .local/p22/alpine-trial
node production/mountain/expedition/pace.mjs .local/p22/alpine-trial
```

固定地形、动作与速度，单独把门宽从 16 改为 9。无转向从 8/8 变成 3/8，第二门后短按右转可到 5/8。先验结果差异，再用导出的可改版恢复参数，核对 HTML 内容。短片和编辑链路分别在两套桌面浏览器核过。移动端为模拟。参见[交付摘要](../../../docs/pm/evidence/round22/release.json)。
