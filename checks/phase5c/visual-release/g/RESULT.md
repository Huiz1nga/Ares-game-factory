# G 批 · 横屏开局、离线交付与发现页接手

**原横屏中心连点故障已消失。另有两处可复现的首次操作问题。** 竖屏全屏的开始按钮上沿可能把第二下送入故事选项。窄横屏准备页的“重来”可能被透明层截获。生产文件未改，F 批原记录未动。

2026-12-15 北京时间 02:19–02:26。基线 `1f2755b` 加现有工作区，Edge 159.0.4402.55。三条入口全程使用同一版播放器样式 `22b46085`、运行时 `5d9c5a1a`，其他组并行更新了工坊外层及内容映射。逐批指纹和采集时间见 [summary.json](evidence/summary.json)。每例新建隔离上下文，实际打开后再刷新，检查响应内容。仅本机合成输入。

## 建议先处理的两处问题

1. **竖屏全屏上沿连点替用户作出选择。** 在 [故事](http://127.0.0.1:47361/studio/forge/?mode=story) 打开全屏，320×568 点 (128,280) 两次，360×780 点 (148,397) 两次。位置在按钮左侧四分之一处、距顶部 4 px。开始后画布下移 23.5 px，第二次命中信笺，油从 2 降至 1。工坊、断网 HTML、发现接手各测两种尺寸，共 6/6 复现。[准备](evidence/upper-offline-story-320x568-ready.png) · [连点后](evidence/upper-offline-story-320x568-double.png) · [接手连点](evidence/upper-feed-story-360x780-double.png)
2. **短横屏开局前控件换行。** [组牌 480×320](evidence/offline-deck-480x320-ready.png) 点 (378,267) 的“重来”，事件落在 `.zccurtain`，仍为 ready。“退出”仅露出 17 px，点露出的部分可退。故事、组牌三入口实触共 6/6 复现。断网版另比 539×320 和 540×320，前者重来被挡、后者正常。主矩阵中宽度 480、426、320 的横屏共 36 例重来中心被挡、退出未完整显示。开局后按钮恢复正常。

[独立 CSS 候选](compact.css) 将竖屏准备页暂不可用的方向键收起，保留间距。窄横屏准备时隐藏禁用的暂停键，按钮独立排布，缩小遮罩响应范围。竖屏上沿误触 6/6 → 0/6，横屏准备时重来 2/14 → 14/14 成功。另用候选重测 12 例离线启动、画面点选、按键、暂停继续、重开、退出均成功。[竖屏对照](evidence/shield-offline-story-320x568-double.png) · [横屏对照](evidence/fix-offline-deck-480x320-ready.png)。候选只在测试上下文注入，未接入生产。

## 真实页面复验

每条入口测试故事、组牌、营造。触屏全屏 844×390、667×375、568×320、480×320、480×280、426×240、320×240、320×568，另测桌面鼠标及键盘 1440×900。主矩阵共 81 例，[逐行数据](evidence/matrix.tsv)。

- **中心连点**。两次 pointerdown 实际间隔 102–174 ms，81/81 正常开始，没有额外动作。含 63 个横屏触摸样本。[工坊 667](evidence/forge-story-667x375-ready.png) · [断网 568](evidence/offline-settle-568x320-play.png)
- **主动操作**。81 次画内点选收到反馈，指示环中心偏差最大 0.1 CSS px。72 组触屏右键和动作键均记录到按下状态。81/81 暂停继续保分、重来回零。72/72 触屏开局后点“退出”离开全屏。
- **离线导出**。在真实页面点击 `#html` 下载，校验文件名摘要、HTML 字节和内嵌播放器样式，隔离浏览器断网后从 file URL 打开、刷新。02:26 快速重导三份哈希相同。文件在 `.local/visual-release/g/originals/`。
- **发现接手**。实触进度条和“从这儿接手”，按媒体实际时间对照公开时间线。667×375 的 [故事 35](http://127.0.0.1:47361/studio/highlights/?clip=clip-35)、[组牌 37](http://127.0.0.1:47361/studio/highlights/?clip=clip-37)、[营造 41](http://127.0.0.1:47361/studio/highlights/?clip=clip-41) 对应逻辑步 374、278、176，继承 1、2、1 分。27/27 时间线和分数吻合。点关闭时 pointerdown 为 playing、click 已暂停，27/27 仍成功关闭并卸载。[接手](evidence/feed-story-667x375-ready.png) · [操作](evidence/feed-story-667x375-play.png) · [暂停](evidence/feed-deck-667x375-paused.png)

**下限**。320×240 仅作压力样本，画面缩到约 90×51 px，[原暂停层被裁](evidence/offline-deck-320x240-paused.png)。[候选解除暂停裁切](evidence/flow-deck-320x240-paused.png)，游戏画面仍太小，上键与分数、下键与暂停存在局部重叠。建议提示转为竖屏，勿据中心命中率声称该尺寸可正常阅读。未覆盖实机安全区、浏览器栏、其他浏览器和所有触点。

## 复验

项目根目录用 PowerShell 7。第一行仅校验随附 13 张 PNG 和 CSS。后两行需本机 47361 服务、Edge、已有 Playwright，可指定 PW 模块路径。快速模式抽检 667 接手和两个边界问题。全量模式输出独立时间戳目录。

```powershell
pwsh -NoProfile -File checks/phase5c/visual-release/g/run.ps1 -Verify
pwsh -NoProfile -File checks/phase5c/visual-release/g/run.ps1 -Quick
pwsh -NoProfile -File checks/phase5c/visual-release/g/run.ps1
```

全部 355 张已核验截图和各组 report.json 保留于 `.local/visual-release/g/`，以摘要中 batches 为统计范围。初试 bundles 误阻本地封面索引，调整仅允许本机封面 GET 后重新导出。早期 trial 版 CSS 对照也未入表。
