# 工坊首玩复核 · 第 11 轮 F

2026-12-15 北京时间 02:06–02:11，02:12 快速复测。基线 `1f2755b` 加当时工作区内容，Edge 159.0.4402.55。仅内部合成输入。**单击启动可用。横屏全屏连点会直接执行动作，建议接入前先修这一项。** 生产文件、历史审查和本机服务均未修改。

## 02:13 生产样式更新后抽验

主矩阵使用 `player.css bce9ea20`。交接时他组更新至 `81e4dee0`，`runtime.mjs 5d9c5a1a` 不变。独立抽验故事、组牌、营造、机关在 360、1440、667 的启动、点选、暂停继续共 12/12 通过。内嵌暂停时工具栏原来上移 52 px，新版 8/8 原位。360、1440 再测机关胜负和重开通过。**667 连点仍有 3/3 误触。** 该版本未重跑完整矩阵，以下原结果单列。

[补测记录](evidence/patch.json) · [新版暂停](evidence/patch-story-360-paused.png) · [新版失误](evidence/patch-end-logic-360-lost.png) · [新版连点](evidence/patch-tap-story-667-repeat.png)。原始补测位于 `.local/visual-release/patch*`。

## 先看误触

在 [故事预设](http://127.0.0.1:47361/studio/forge/?mode=story) 以触屏 667×375 打开，点全屏，在 (610,164) 点开始，间隔约 95 ms 再点同处。第二次触摸落在新出现的确认键上，油从 2 变成 1，已经替玩家选了一封信。[准备](evidence/repeat-story-667-ready.png) · [连点后](evidence/repeat-story-667-repeat.png) · [组牌也会直接出牌](evidence/repeat-deck-667-repeat.png)

- 77 个横屏全屏样本的原启动中心都变成动作键。另取故事、组牌、营造，在 568×320、667×375、844×390 实点两次，9/9 触发额外动作。360 竖屏和 1440 鼠标对照 0/6。单点从未发生穿透。
- [隔离候选](offset-only.css) 只在触屏横向、高度至少 320 的全屏准备态加底部留白，使开始中心上移 48 CSS px。9 次同位置连点误触为 0，随后 9 次主动点确认均生效。尚未接入生产，也未覆盖更矮视口。[候选准备](evidence/offset-story-667-ready.png) · [连点后](evidence/offset-story-667-repeat.png) · [主动确认](evidence/offset-story-667-intended.png)

## 真实入口和结果

主矩阵为 21 个公开预设及 7 个自选组合，各跑 360×780、390×844、1440×900、780×360、844×390。另在 667×375、640×320、568×320 跑机关、牌组、营造、故事、驾驶、工坊、消除。自选链接在 [摘要](evidence/summary.json) 的 inputs，原先试选的 B7 当前编译为营造，工坊改用 E4。未完成的探索批次 more 排除在统计外。

| 检查 | 生产结果 |
|---|---|
| 滚动后在横屏点全屏，竖屏和桌面保留内嵌 | 161/161 开始中心命中，每个按钮九点采样均可达，准备提示完整。画布无超过 1 px 的位置或尺寸变化，操作栏和分数提示没有遮盖画面 |
| 操作、暂停、继续 | 133 次触屏键和 28 次键盘输入，161 次暂停显示分数且继续保留。108 次合法画内点选有点击环，圆心与触点偏差最大 0.1 CSS px。仅验证命中和反馈 |
| 机关真实胜负 | 667 横屏、360 竖屏、1440 桌面均先得 1 分暂停，继续绕路用完 32 步失败，重开走 20 步达 5 分，再开回零。[暂停](evidence/terminal-logic-667-paused.png) · [失误](evidence/terminal-logic-360-lost.png) · [完成](evidence/terminal-logic-667-won.png) |

## 滚动和可读性

- 横屏直接打开，77/77 开始和全屏按钮均在首屏下方。另用真实触摸事件上滑，故事、工坊、营造自选各跑 568、667、844。9 次按预设滑距露出开始后立即开局，动作键仍在屏外，再上滑约 100 px 可操作，进出全屏顺利。667 自选故事实测滚动量 0 → 307 → 398 → 498 px。[刚开始](evidence/scroll-story-667-running.png) · [再滑并点确认](evidence/scroll-story-667-reachable.png)。建议横屏在播放器上沿也提供进入全屏入口。
- 桌面生产版 [启动键与操作栏同排](evidence/live-story-1440-ready.png)，28 次准备态首屏都能看到开始。7 个自选开局后操作栏底部超出约 22 px，暂停键仅 49.3% 可见，中心在视口外。滚轮下移 23 px 可恢复。[未自动滚动的截图](evidence/scroll-story-1440-running.png)
- [360 竖屏预设合图](evidence/live-360-run.jpg) · [780 横屏自选合图](evidence/extra-780-run.jpg)。[竖屏卡牌](evidence/live-deck-360-ready.png) 小字约 10 px，[568 营造](evidence/small-settle-568-ready.png) 需细看。19 个样本出现低于 10 CSS px 的画内字，按非旋转 fillText 估算，不涵盖缓存图及图标。模拟器无法证明真机拇指精度、浏览器栏和安全区表现。

## 复验

在项目根目录使用 PowerShell 7。后两条要求本机工坊 47361 已运行、已安装 Edge 与 Playwright，可用 PW 环境变量指定 Playwright 模块路径。

```powershell
pwsh -NoProfile -File checks/phase5c/visual-release/run.ps1 -Verify
pwsh -NoProfile -File checks/phase5c/visual-release/run.ps1 -Quick
pwsh -NoProfile -File checks/phase5c/visual-release/run.ps1
```

依次校验 15 张随附原图、重跑 667 连点生产与候选对照、按时间戳创建全量新批次。[161 行逐例索引](evidence/matrix.tsv) 含截图摘要。原始 483 张生产截图及 27 张候选截图在 `.local/visual-release/{live,extra,small,terminal,scroll,repeat,offset}/`，各有 review.json。逐份核过图像哈希，记录过的同路径非图片响应未见版本分叉。每批只复用本机首次 GET，除 offset 对照外不注入样式。主矩阵截图可滚到完整播放器，首屏依据 firstView 和另行禁用自动滚动的 scroll 组判定。
