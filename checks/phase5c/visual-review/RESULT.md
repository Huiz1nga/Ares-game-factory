# 工坊 21 类首玩审查

**优先修横屏启动。** 在 844 × 390 全屏，21 个公开示例有 13 个点“开始试玩”中心按到了下方向键。7 个自选变体另有 6 个复现。原版共 19 次用键盘 Enter 才继续取证。独立候选保留画布原尺寸，133 次中心点按全部启动。正式界面、引擎和端口均未改动。

[本机逐帧对照页](../../../.local/visual-review/paired-index.html) 可选玩法、视口、准备或运行状态，离线打开。 [统计与组件 SHA-256](evidence/metrics.json) 和下列 7 对原图随审查目录保留。浏览器内部合成演练，未计真人，未读任何留出或固定题。

## 先看三处

1. **横屏操作区挡开始按钮。** 打开 [推箱示例](http://127.0.0.1:47361/studio/forge/?mode=logic)，触屏模拟 844 × 390，准备态点全屏，再点开始按钮中心。按钮约在 x 146 至 254，y 277 至 316。实点 (200,297) 收到 down，仍为 ready。780 × 360 的中心落在缝隙，点中可启，九个点只有三个命中。两种尺寸都实点了交叠处，分别 13/21 仍为 ready。[原版](evidence/logic-844-ready.png) · [候选](evidence/logic-844-ready-candidate.png)
2. **进局前遮掉第一选项。** 360 宽时故事首选标题绘制框被盖 100%，代价行约 92%。作坊、组牌、队伍、放置、建造、空间机关和电路也有文字交叠。自选踏板甚至遮住 1 号。桌面作坊计时同样被挡。[故事原版](evidence/story-360-ready.png) · [候选](evidence/story-360-ready-candidate.png) · [踏板原版](evidence/logic-360-ready.png) · [候选](evidence/logic-360-ready-candidate.png) · [桌面作坊](evidence/workshop-1440-ready.png) · [候选](evidence/workshop-1440-ready-candidate.png)
3. **首步说明和数值互相争位置。** 两种竖屏和两种触屏横屏的 21 类原版都隐藏了外壳操作说明，11 类已有直接点选功能却看不到这条提示。运行中横屏方向键盖住作坊倒计时、组牌抽牌数、建造说明，360 宽分数牌碰到节奏连击数。[组牌原版](evidence/deck-780-run.png) · [候选](evidence/deck-780-run-candidate.png) · [节奏原版](evidence/pulse-360-run.png) · [候选](evidence/pulse-360-run-candidate.png) · [建造原版](evidence/settle-390-ready.png) · [候选](evidence/settle-390-ready-candidate.png)

## 原版对照

每行均为 21 个公开示例。数字按出现问题的玩法数计。两种横屏指全屏模式，其他为工坊内嵌。候选在表内各尺寸的中心失败、准备文字交叠、运行文字交叠均为 0，操作说明可见 21/21。

| 视口 | 画布宽 | 中心启动失败 | 准备压字 | 运行压字 | 开始前有外壳说明 |
|---|---:|---:|---:|---:|---:|
| 360 × 780 | 312.4 | 0 | 8 | 1 | 0 |
| 390 × 844 | 340.6 | 0 | 7 | 0 | 0 |
| 1440 × 900 | 866.9 | 0 | 4 | 0 | 21 |
| 780 × 360 | 547.5 | 0 | 6 | 3 | 0 |
| 844 × 390 | 600.9 | 13 | 5 | 3 | 0 |

**画布自身字号仍需单独处理。** 360 宽的操作后采样帧中，58 次含汉字的直接绘制有 51 次等效字号小于 12 CSS 像素，涉及 13 类。390 宽是 32 次、11 类。12 像素是本次复核标记，不能直接推断真人读不清。建议优先在画布外给出当前选项、代价和下一步，手机只保留一个主要动作和一个关键条件。候选未改变画布内部字号。

| 首玩可读性判断 | 涉及的公开示例 | 实际观察 |
|---|---|---|
| 较清楚 | drive、jump、fly、sport、duel、aim | 车道、缺口、飞行环、射门箭头、亮台和取景框都有直接视觉参照。驾驶在两档竖屏都出现双行提示。 |
| 需要解释 | traverse、survive、stealth、pulse | 分岔、护盾、投信、命中区需说明。生存道具文字在 360 宽仅约 5.2 像素，节奏已有圈内提示，避免再盖住连击。 |
| 看得清对象，需指明第一步 | circuit、tactics、collect、merge、logic | 格子、青点、摆件和角色可辨。开始按钮遮部分棋盘，玩家难提前分清选格、交换、推送。 |
| 首屏优先改 | story、workshop、deck、quest、idle、settle | 选择代价、库存、抽牌和建造条件最容易被压。建议显示触屏可直接点选，并明确点一次是选择还是执行。 |

横屏启动问题和画面清晰度分别判断。13 个受影响的四向示例为 fly、traverse、survive、circuit、workshop、tactics、deck、collect、stealth、merge、settle、logic、aim。额外 7 组由公开 `?ids=` 入口组合，包含故事换路、木工作坊、地盘战术、归位整理、顺序踏板、庭院经营和同级合并。完整链接在对照页可见。

## 总控接入建议

- 最小修复为非 playing 状态隐藏触屏方向区并停止其命中。只提高开始按钮层级仍会遮挡画面和开局选择。
- [candidate.css](candidate.css) 在共享样式之后加载，[touch-copy.mjs](touch-copy.mjs) 在每次播放器挂载后调用 `touchCopy(root)`，root 为 `.zcplay`。配套函数将 canvas 和点按反馈圈放在同一个定位容器，触屏说明使用按钮实际名称。横屏两侧放方向键、动作和提示，内嵌的开始按钮和 HUD 排到画布下面。此为隔离候选，未接入正式文件。
- 注意桌面自选链接含额外提示条，候选的 7 个自选案例均有约 22 像素工具行落在首屏下方，滚动可见，开始按钮仍在首屏。建议收紧预览区上沿间距。横屏还需在真实设备复验边缘手势区、刘海安全区、暂停和结算。点按反馈仅核对容器几何，未逐格验证命中或游玩至结局。

## 取证和复跑

北京时间 2026-12-15 01:56:43 至 01:58:48，基线 `1f2755b` 加当时未提交工作区，Edge 159.0.4402.55。每批原版、候选使用两个隔离上下文，共用首次读取的本机 GET 响应，逐模块记录摘要。播放器 runtime 为 `e342d7910a8b`，player.css 为 `6a73d1325449`。最终 105 对公开、28 对自选，每侧均开局并派发一次键盘或触屏操作，核验 532 张截图的 SHA-256。对照页保留每帧时间。早期试验曾因截图自动滚动导致坐标失准，最终采用拍摄后重新测量的点位。

命中为开始按钮横纵 20%、50%、80% 的九点 DOM 测试，另真实派发模拟触屏到交叠处和中心。文字交叠按当前帧 Canvas `fillText` 的正向无旋转字形外接框与控件矩形交集超过 11% 且超过 1 平方像素计，未计位图文字、图标和旋转文字。动态帧有微小时差。按钮栏可达性检查使用当前视口内的按钮中心。截图文件均截取播放器，尺寸指浏览器视口。

在项目根目录、既有 47361 服务可用时运行以下命令。使用本机 Playwright 与 Edge，不启动服务。每次用新的目录名，原始文件写入 `.local/visual-review/`。各批 `review.json` 有时间、URL、控件几何和输入事件。

```powershell
$env:PW = (Resolve-Path "$env:USERPROFILE/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright").Path
New-Item -ItemType Directory -Force -Path '.local/visual-review/tmp' | Out-Null
$env:TEMP = (Resolve-Path ".local/visual-review/tmp").Path
$env:TMP = $env:TEMP
$run = Get-Date -Format 'yyyyMMdd-HHmmss'
$dir = 'checks/phase5c/visual-review'
node "$dir/review.mjs" --paired "--out=$run" --widths=844,780,360,390,1440
node "$dir/review.mjs" --paired --extras "--out=$run-extra" --widths=1440,360,844,390
node "$dir/summarize.mjs" $run "$run-extra"
```

新对照页在 `.local/visual-review/<run>-index.html`。原始两组目录为 `paired`、`chosen` 和各自的 `-candidate`。可选用 `node "$dir/sheets.mjs" $run` 输出按尺寸排列的联络图。
